import { personOf, type Member } from './protocol.ts';
import { describe, expect, it, vi } from 'vitest';
import { createBlocks, fromNames, quiet } from './blocks.ts';

const plainStore = () => {
  const data = new Map<string, string>();
  return { data, get: (key: string) => data.get(key) ?? null, set: (key: string, value: string) => void data.set(key, value), clear: () => data.clear() };
};
const sam: Member = { id: 's1', name: 'Sam', avatar: 'elf', pk: 'pk-sam' };
const kim: Member = { id: 'k1', name: 'Kim', pk: 'pk-kim' };
const setup = (plain = plainStore()) => { let at = 0; const blocks = createBlocks(plain, () => ++at); return { plain, blocks, room: blocks.room('friday123') }; };

describe('blocks', () => {
  it('knows whom I blocked, in this room only, also after the app was closed', () => {
    const { plain, blocks, room } = setup();
    expect(room.has(sam)).toBe(false);
    room.add(sam);
    expect([room.has(sam), room.has(kim), blocks.room('other1234').has(sam)]).toEqual([true, false, false]);
    expect(blocks.list()).toMatchObject([{ room: 'friday123', name: 'Sam', avatar: 'elf', at: 1 }]);
    expect(createBlocks(plain).room('friday123').has(sam)).toBe(true);
    room.remove(sam);
    expect([room.has(sam), blocks.list()]).toEqual([false, []]);
    expect(createBlocks(plain).list()).toEqual([]);
  });

  it('stays with them when they change their name, and when they come back with it', () => {
    const { plain, room } = setup();
    room.add(sam);
    // Another name, still the same place in the room.
    room.meet([kim, { ...sam, name: 'Nobody', pk: 'pk-nobody' }]);
    const later = { id: 's2', name: 'Nobody', pk: 'pk-nobody' };
    expect(room.has(later)).toBe(true);
    expect(room.has(kim)).toBe(false);
    // Back with the first name and in a new place, then renamed there.
    room.meet([{ ...sam, id: 's3' }]);
    room.meet([{ id: 's3', name: 'Third', pk: 'pk-third' }]);
    expect(createBlocks(plain).room('friday123').has({ id: 'x', name: 'Third', pk: 'pk-third' })).toBe(true);
  });

  it('blocks once, whatever name they have now', () => {
    const { blocks, room } = setup();
    room.add(sam);
    room.add({ ...sam, name: 'Nobody', pk: 'pk-nobody' });
    expect(blocks.list()).toHaveLength(1);
    expect(blocks.list()[0]!.name).toBe('Nobody');
    room.remove({ ...sam });
    expect(blocks.list()).toEqual([]);
  });

  it('goes by name and face where an old server sends no person key', () => {
    const { room } = setup();
    room.add({ id: 'a', name: 'Alex', avatar: 'chef' });
    expect(room.has({ id: 'b', name: 'Alex', avatar: 'chef' })).toBe(true);
    expect(room.has({ id: 'c', name: 'Alex', avatar: 'elf' })).toBe(false);
  });

  it('tells whoever listens, and only when something changed', () => {
    const { blocks, room } = setup();
    const here = vi.fn();
    const all = vi.fn();
    const stop = room.subscribe(here);
    blocks.subscribe(all);
    room.add(sam);
    room.meet([sam, kim]);
    expect([here.mock.calls.length, all.mock.calls.length]).toEqual([1, 1]);
    blocks.room('other1234').add(kim);
    expect([here.mock.calls.length, all.mock.calls.length]).toEqual([1, 2]);
    blocks.remove(blocks.list().find((b) => b.name === 'Sam')!);
    expect(here).toHaveBeenCalledTimes(2);
    expect(room.has(sam)).toBe(false);
    stop();
    room.add(sam);
    expect(here).toHaveBeenCalledTimes(2);
  });

  it('lifts a block from the list also when it has learned a new name since', () => {
    const { blocks, room } = setup();
    room.add(sam);
    const seen = blocks.list()[0]!;
    room.meet([{ ...sam, name: 'Nobody', pk: 'pk-nobody' }]);
    blocks.remove(seen);
    expect(blocks.list()).toEqual([]);
  });

  it('never blocks the room itself', () => {
    const { blocks, room } = setup();
    room.add({ id: 'system', name: '' });
    expect(blocks.list()).toEqual([]);
  });

  it('keeps the newest 200, and of one person not every name they ever had', () => {
    const { plain, blocks, room } = setup();
    for (let i = 0; i < 210; i++) room.add({ id: `m${i}`, name: `N${i}`, pk: `p${i}` });
    expect(blocks.list()).toHaveLength(200);
    expect([blocks.list()[0]!.name, room.has({ id: 'm0', name: 'N0', pk: 'p0' })]).toEqual(['N209', false]);
    for (let i = 0; i < 300; i++) room.meet([{ id: 'm209', name: `Z${i}`, pk: `z${i}` }]);
    expect(room.has({ id: 'other', name: 'Z299', pk: 'z299' })).toBe(true);
    expect(room.has({ id: 'other', name: 'N209', pk: 'p209' })).toBe(true);
    expect(plain.data.get('blocks')!.length).toBeLessThan(60_000);
  });

  it('reads nothing strange back, and survives a full or broken phone store', () => {
    const plain = plainStore();
    for (const text of ['no json', 'null', '{}', '7', '[1,null,{"room":"../x","name":"A","at":1,"keys":["p:1"]},{"room":"good1","name":"A","at":1,"keys":[]},{"room":"good1","name":7,"at":1,"keys":["p:1"]}]']) {
      plain.data.set('blocks', text);
      expect(createBlocks(plain).list(), text).toEqual([]);
    }
    plain.data.set('blocks', '[{"room":"good1","name":"Alex","avatar":"nobody","at":5,"keys":["p:1",7],"extra":1}]');
    expect(createBlocks(plain).list()).toEqual([{ room: 'good1', name: 'Alex', avatar: null, at: 5, keys: ['p:1'] }]);
    const broken = { get: () => { throw new Error('x'); }, set: () => { throw new Error('x'); }, clear: () => {} };
    const room = createBlocks(broken).room('friday123');
    room.add(sam);
    expect(room.has(sam)).toBe(true);
  });

  it('forgets everything with the phone', () => {
    const { blocks, room, plain } = setup();
    room.add(sam);
    plain.clear();
    blocks.clear();
    expect([blocks.list(), room.has(sam)]).toEqual([[], false]);
  });
});

describe('on the website', () => {
  it('a block made before (key → name) is read, kept and can be taken back', () => {
    const plain = plainStore();
    plain.set('blocks', fromNames('friday123', JSON.stringify({ [personOf(sam)]: 'Sam', broken: 7 })) ?? '');
    const blocks = createBlocks(plain);
    const room = blocks.room('friday123');
    expect(blocks.list()).toMatchObject([{ name: 'Sam', avatar: null, keys: [personOf(sam)] }]);
    expect([room.has(sam), room.has(kim)]).toEqual([true, false]);
    room.meet([sam]);
    expect(blocks.list()[0]!.keys).toEqual([personOf(sam), 'i:s1']);
    room.remove(sam);
    expect(blocks.list()).toEqual([]);
  });

  it('what is kept the new way, and what is broken, goes through as it is', () => {
    for (const raw of [null, '', 'no', '[]', '[{"room":"friday123"}]', 'null', '7']) expect(fromNames('friday123', raw)).toBe(raw);
  });

  it('whom I blocked is in the room, but neither heard nor seen', () => {
    const { room } = setup();
    const people: Member[] = [{ ...sam, voice: { mic: true, cam: true }, live: 'screen', watching: true }, { ...kim, voice: { mic: true } }];
    expect(quiet(people, room.has)).toEqual(people);
    room.add(sam);
    expect(quiet(people, room.has)).toEqual([sam, people[1]]);
  });
});
