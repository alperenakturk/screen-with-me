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

  it('a room of mine does not fall out behind twenty others', () => {
    const plain = plainStore();
    const rooms = savedRooms(plain);
    rooms.seen({ id: 'mine0', name: null, at: 1, mine: true });
    for (let i = 0; i < 25; i++) rooms.seen({ id: `room${i}`, name: null, at: 10 + i });
    const list = savedRooms(plain).list();
    expect([list.length, list.at(-1)!.id, list[0]!.id]).toEqual([21, 'mine0', 'room24']);
    // Even so the list ends somewhere.
    for (let i = 0; i < 60; i++) rooms.seen({ id: `mine${i}`, name: null, at: 100 + i, mine: true });
    expect([rooms.list().length, rooms.list()[0]!.id]).toEqual([40, 'mine59']);
    // The room I am in now is kept, however many are mine.
    rooms.seen({ id: 'friend', name: null, at: 200 });
    expect([rooms.list().length, savedRooms(plain).list()[0]!.id]).toEqual([40, 'friend']);
  });

  it('keeps when the film starts, and that I want to be reminded', () => {
    const plain = plainStore();
    const rooms = savedRooms(plain);
    let heard = 0;
    const stop = rooms.subscribe(() => { heard++; });
    rooms.seen({ id: 'one1', name: null, at: 1, film: 60_000 });
    rooms.remind('one1', true);
    expect(savedRooms(plain).list()[0]).toEqual({ id: 'one1', name: null, at: 1, film: 60_000, remind: true });
    // Another time moves the reminder; no time ends it.
    rooms.seen({ id: 'one1', name: null, at: 2, film: 120_000 });
    expect(rooms.list()[0]).toMatchObject({ film: 120_000, remind: true });
    rooms.seen({ id: 'one1', name: null, at: 3 });
    expect(rooms.list()[0]).toEqual({ id: 'one1', name: null, at: 3 });
    // Without a film there is nothing to be reminded of, and a room that is not there stays away.
    rooms.remind('one1', true);
    rooms.remind('two2', true);
    expect(rooms.list()).toEqual([{ id: 'one1', name: null, at: 3 }]);
    expect(heard).toBe(4);
    rooms.forget('one1');
    rooms.clear();
    expect(heard).toBe(6);
    stop();
    rooms.seen({ id: 'one1', name: null, at: 4 });
    expect(heard).toBe(6);
    plain.set('rooms', JSON.stringify([{ id: 'odd1', at: 1, film: 'soon', remind: true }, { id: 'odd2', at: 0, film: -5 }]));
    expect(savedRooms(plain).list()).toEqual([{ id: 'odd1', name: null, at: 1 }, { id: 'odd2', name: null, at: 0 }]);
  });

  it('keeps which rooms are mine; wiped, nothing comes back', () => {
    const plain = plainStore();
    const rooms = savedRooms(plain);
    rooms.seen({ id: 'one1', name: null, at: 1, mine: true });
    rooms.seen({ id: 'two2', name: null, at: 2 });
    expect(savedRooms(plain).list().map((r) => r.mine)).toEqual([undefined, true]);
    plain.data.clear();
    rooms.clear();
    expect([rooms.list(), savedRooms(plain).list()]).toEqual([[], []]);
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
    plain.data.set('rooms', '[{"id":"good1","at":5,"name":7,"me":{},"face":"nobody","mine":"yes","extra":1}]');
    expect(savedRooms(plain).list()).toEqual([{ id: 'good1', at: 5, name: null }]);
    const broken = { get: () => { throw new Error('x'); }, set: () => { throw new Error('x'); }, clear: () => {} };
    const rooms = savedRooms(broken);
    rooms.seen({ id: 'abcd', name: null, at: 1 });
    expect(rooms.list()).toEqual([{ id: 'abcd', name: null, at: 1 }]);
  });
});
