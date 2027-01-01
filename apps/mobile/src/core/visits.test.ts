import type { Member, ServerMessage } from '@swm/shared/protocol';
import { describe, expect, it } from 'vitest';
import type { Desk, Who } from '../games/desk.ts';
import { createBlocks } from '@swm/shared/blocks';
import type { Evening } from '@swm/shared/evenings';
import type { RoomSession, RoomSessionOptions } from './room-session.ts';
import { createRoomStore } from './room-store.ts';
import { savedRooms } from './saved-rooms.ts';
import { createVisits } from './visits.ts';

const me: Member = { id: 'm1', name: 'Kim', avatar: 'fairy' };
const sam: Member = { id: 's1', name: 'Sam', avatar: 'detective' };
const kim = { name: 'Kim', avatar: 'fairy' } as const;
const welcome = (members: Member[], name?: string, owner = false) => ({
  t: 'welcome', you: 'm1', owner, members, hostId: 'm1', chat: [], queue: [], state: { item: null, paused: true, position: 0, rate: 1, updatedAt: 0 },
  settings: { waitForAll: true, ...(name ? { name } : {}) },
}) as unknown as ServerMessage;

function setup(cid: (id: string) => Promise<string> = (id) => Promise.resolve(`cid-${id}`)) {
  const kept = new Map<string, string>();
  const plain = { get: (k: string) => kept.get(k) ?? null, set: (k: string, v: string) => void kept.set(k, v), clear: () => kept.clear() };
  const rooms = savedRooms(plain);
  const blocks = createBlocks(plain);
  const ticket = { id: 'the evening' } as Evening;
  const evenings = { watch: () => () => ticket };
  const made: { options: RoomSessionOptions; session: RoomSession; left: boolean; names: string[] }[] = [];
  const desks: { room: RoomSession; who: Who; closed: 'before the room' | 'after the room' | null }[] = [];
  let time = 1000;
  const visits = createVisits({
    origin: 'https://site', rooms, blocks, evenings, cid, feed: async () => ({ items: [] }), now: () => ++time,
    session(options) {
      const names: string[] = [];
      const entry = { options, left: false, names, session: { store: createRoomStore(() => 0), facts: () => ({ offset: 5000 }), leave: () => { entry.left = true; }, rename: (name: string) => void names.push(name) } as unknown as RoomSession };
      made.push(entry);
      return entry.session;
    },
    desk(room, who) {
      const entry: (typeof desks)[number] = { room, who, closed: null };
      desks.push(entry);
      return { close: () => { entry.closed = made.find((m) => m.session === room)!.left ? 'after the room' : 'before the room'; } } as Desk;
    },
  });
  return { rooms, blocks, made, desks, visits, ticket };
}

describe('visits', () => {
  it('keeps the room for the first screen once we are in: name, a friend\'s face, who I was', async () => {
    const { rooms, made, visits } = setup();
    await visits.enter('friday123', kim);
    expect(rooms.list()).toEqual([]);
    made[0]!.session.store.receive(welcome([me, sam], 'Friday crew'));
    expect(rooms.list()).toMatchObject([{ id: 'friday123', name: 'Friday crew', me: 'm1', face: 'detective' }]);
    // The friend goes; the face stays.
    made[0]!.session.store.receive({ t: 'members', members: [me], hostId: 'm1' } as unknown as ServerMessage);
    expect(rooms.list()[0]!.face).toBe('detective');
  });

  it('keeps when the film starts, on this phone\'s clock and to the minute', async () => {
    const { rooms, made, visits } = setup();
    await visits.enter('friday123', kim);
    const { store } = made[0]!.session;
    store.receive(welcome([me]));
    const plan = (startsAt?: number) => store.receive({ t: 'settings', settings: { waitForAll: true, ...(startsAt ? { startsAt } : {}) } } as unknown as ServerMessage);
    let heard = 0;
    // The room's clock is five seconds ahead of the phone's (setup), and known a little better every time.
    plan(6_005_020);
    expect(rooms.list()[0]!.film).toBe(6_000_000);
    rooms.remind('friday123', true);
    rooms.subscribe(() => { heard++; });
    plan(6_004_980);
    expect(heard).toBe(0);
    plan(9_005_000);
    expect(rooms.list()[0]).toMatchObject({ film: 9_000_000, remind: true });
    visits.leave();
    expect(rooms.list()[0]).toMatchObject({ film: 9_000_000, remind: true });
    await visits.enter('friday123', kim);
    made[1]!.session.store.receive(welcome([me]));
    expect(rooms.list()[0]!.film).toBeUndefined();
  });

  it('gives the seat back after the app was closed, but not after leaving', async () => {
    const { rooms, made, visits } = setup();
    rooms.seen({ id: 'friday123', name: null, at: 5, me: 'old' });
    await visits.enter('friday123', kim);
    expect(made[0]!.options.prev).toBe('old');
    made[0]!.session.store.receive(welcome([me]));
    visits.leave();
    expect(made[0]!.left).toBe(true);
    expect(visits.current()).toBeNull();
    expect(rooms.list()).toHaveLength(1);
    expect(rooms.list()[0]!.me).toBeUndefined();
    await visits.enter('friday123', kim);
    expect(made[1]!.options.prev).toBeUndefined();
  });

  it('hands over the ticket of the evening once, to whoever closes the door', async () => {
    const { visits, ticket } = setup();
    expect(visits.leave()).toBeNull();
    await visits.enter('friday123', kim);
    expect(visits.leave()).toBe(ticket);
    expect(visits.leave()).toBeNull();
  });

  it('brings along whom I blocked in this room', async () => {
    const { blocks, made, visits } = setup();
    blocks.room('friday123').add(sam);
    await visits.enter('friday123', kim);
    await visits.enter('other12345', kim);
    expect(made.map((m) => m.options.blocks!.has(sam))).toEqual([true, false]);
  });

  it('is in one room at a time, and twice the same tap is one visit', async () => {
    const { made, visits } = setup();
    const taps = [visits.enter('friday123', kim, 'Cozy Couch'), visits.enter('friday123', kim, 'Cozy Couch')];
    const first = await taps[0];
    expect(await taps[1]).toBe(first);
    expect(await visits.enter('friday123', kim)).toBe(first);
    expect(made[0]!.options).toMatchObject({ create: 'Cozy Couch', cid: 'cid-friday123', name: 'Kim' });
    await visits.enter('other12345', kim);
    expect(made[0]!.left).toBe(true);
    expect(visits.current()!.roomId).toBe('other12345');
  });

  it('a slow phone: only the last tap counts while the id is being read', async () => {
    const waiting: (() => void)[] = [];
    const { made, visits } = setup((id) => new Promise((done) => waiting.push(() => done(`cid-${id}`))));
    const taps = [visits.enter('friday123', kim), visits.enter('friday123', kim), visits.enter('other12345', kim)];
    while (waiting.length) waiting.pop()!();
    expect((await Promise.all(taps)).map((v) => v?.roomId)).toEqual([undefined, undefined, 'other12345']);
    expect(made).toHaveLength(1);
    const late = visits.enter('friday123', kim);
    visits.leave();
    waiting.pop()!();
    expect(await late).toBeNull();
    expect(visits.current()).toBeNull();
    expect(made).toHaveLength(1);
  });

  it('brings a place at the games\' tables along, under the same name and id, and gets up before it leaves the room', async () => {
    const { made, desks, visits } = setup();
    const visit = await visits.enter('friday123', kim);
    expect(desks).toEqual([{ room: made[0]!.session, who: { ...kim, cid: 'cid-friday123' }, closed: null }]);
    expect(visit!.desk).toBe(visits.current()!.desk);
    await visits.enter('other12345', kim);
    expect(desks.map((d) => d.closed)).toEqual(['before the room', null]);
    visits.leave();
    expect(desks[1]!.closed).toBe('before the room');
  });

  it('remembers which rooms I host, until I hand one over', async () => {
    const { rooms, made, visits } = setup();
    await visits.enter('friday123', kim);
    made[0]!.session.store.receive(welcome([me], 'Friday crew', true));
    visits.leave();
    expect(rooms.list()).toMatchObject([{ id: 'friday123', mine: true }]);
    await visits.enter('friday123', kim);
    made[1]!.session.store.receive(welcome([me], 'Friday crew', true));
    made[1]!.session.store.receive({ t: 'owner', value: false } as ServerMessage);
    expect(rooms.list()[0]!.mine).toBeUndefined();
  });

  it('tells the room I am in, and later tables, of another name', async () => {
    const { made, desks, visits } = setup();
    visits.rename({ name: 'Nobody', avatar: 'chef' });
    await visits.enter('friday123', kim);
    visits.rename({ name: 'Kimberly', avatar: 'chef' });
    expect(made[0]!.names).toEqual(['Kimberly']);
    expect(desks[0]!.who).toEqual({ name: 'Kimberly', avatar: 'chef', cid: 'cid-friday123' });
    expect(kim.name).toBe('Kim');
  });

  it('forgets a room that removed me', async () => {
    const { rooms, made, visits } = setup();
    await visits.enter('friday123', kim);
    made[0]!.session.store.receive(welcome([me]));
    made[0]!.session.store.receive({ t: 'error', code: 'kicked' } as ServerMessage);
    expect(rooms.list()).toEqual([]);
  });
});
