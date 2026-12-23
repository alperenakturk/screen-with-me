import { describe, expect, it } from 'vitest';
import { savedRooms } from './saved-rooms.ts';

const plainStore = () => {
  const data = new Map<string, string>();
  return { data, get: (key: string) => data.get(key) ?? null, set: (key: string, value: string) => void data.set(key, value), clear: () => data.clear() };
};

describe('savedRooms', () => {
  it('keeps the newest first, each room once, twenty at most', () => {
    const plain = plainStore();
    const rooms = savedRooms(plain);
    for (let i = 0; i < 25; i++) rooms.seen({ id: `room${i}`, name: null, at: i });
    rooms.seen({ id: 'room10', name: 'Friday crew', at: 100, me: 'm1' });
    const list = savedRooms(plain).list();
    expect(list).toHaveLength(20);
    expect(list[0]).toEqual({ id: 'room10', name: 'Friday crew', at: 100, me: 'm1' });
    expect(list.filter((r) => r.id === 'room10')).toHaveLength(1);
  });

  it('forgets one', () => {
    const rooms = savedRooms(plainStore());
    rooms.seen({ id: 'one1', name: null, at: 1 });
    rooms.seen({ id: 'two2', name: null, at: 2 });
    rooms.forget('two2');
    expect(rooms.list().map((r) => r.id)).toEqual(['one1']);
  });

  it('reads nothing strange back, and survives a full or broken phone store', () => {
    const plain = plainStore();
    for (const text of ['no json', 'null', '{}', '7', '[1,null,{"id":7},{"id":"../x","at":1},{"id":"good1","at":"x"}]']) {
      plain.data.set('rooms', text);
      expect(savedRooms(plain).list(), text).toEqual([]);
    }
    plain.data.set('rooms', '[{"id":"good1","at":5,"name":7,"me":{},"face":"nobody","extra":1}]');
    expect(savedRooms(plain).list()).toEqual([{ id: 'good1', at: 5, name: null }]);
    const broken = { get: () => { throw new Error('x'); }, set: () => { throw new Error('x'); }, clear: () => {} };
    const rooms = savedRooms(broken);
    rooms.seen({ id: 'abcd', name: null, at: 1 });
    expect(rooms.list()).toEqual([{ id: 'abcd', name: null, at: 1 }]);
  });
});
