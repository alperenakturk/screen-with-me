import type { Member, QueueItem, ServerMessage } from '@swm/shared/protocol';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBlocks } from '@swm/shared/blocks';
import { createEvenings, type Evening } from '@swm/shared/evenings';
import { createRoomStore } from './room-store.ts';

const ROOM = 'friday123';
const me: Member = { id: 'm1', name: 'Kim', avatar: 'fairy' };
const sam: Member = { id: 's1', name: 'Sam', avatar: 'detective', pk: 'sam' };
const alex: Member = { id: 'a1', name: 'Alex', avatar: 'robot', pk: 'alex' };
const video = (id: string, title: string | null = `Video ${id}`, short = false) => ({ id, title, media: { kind: 'youtube', id: `yt${id}xxxxx`, ...(short ? { short: true } : {}) } }) as unknown as QueueItem;

function setup() {
  const kept = new Map<string, string>();
  const plain = { get: (k: string) => kept.get(k) ?? null, set: (k: string, v: string) => void kept.set(k, v), clear: () => kept.clear() };
  const evenings = createEvenings(plain, Date.now);
  return { kept, plain, evenings, enter: (list = evenings) => go(list, plain) };
}
/** I go into the room; what happens there is steered from here. */
function go(evenings: ReturnType<typeof createEvenings>, plain: ReturnType<typeof setup>['plain']) {
  const blocks = createBlocks(plain).room(ROOM);
  const store = createRoomStore(Date.now, blocks);
  const send = (m: object) => store.receive(m as ServerMessage);
  const state = { item: null as QueueItem | null, paused: true, position: 0, rate: 1, updatedAt: 0 };
  let table: string | null = null;
  const leave = evenings.watch(ROOM, store, () => table);
  store.link('open');
  send({ t: 'welcome', you: 'm1', members: [me], hostId: 'm1', chat: [], queue: [], state, settings: { waitForAll: true, name: 'Friday crew' } });
  return {
    blocks, leave, link: store.link, send,
    people: (...members: Member[]) => send({ t: 'members', members: [me, ...members], hostId: 'm1' }),
    play: (item: QueueItem) => send({ t: 'state', state: { ...state, item, paused: false }, action: 'load', by: sam }),
    pause: (item: QueueItem) => send({ t: 'state', state: { ...state, item, paused: true }, action: 'pause', by: sam }),
    sit(id: string | null) { table = id; },
  };
}
const minutes = (n: number) => vi.advanceTimersByTime(n * 60_000);

const told = (name: string, facts: object[]) => ({ id: 'r1', from: 0, to: 0, watchSec: 0, videoSec: 0, videos: 0, titles: ['Night Train'], peak: 2, chat: 31, reactions: 12, pins: 0, pauses: 0, seeks: 0, emojis: [], people: [{ name }], facts });
const show = (name: string) => ({ t: 'recap-show', show: { id: 'show1', by: 's1', at: 0, facts: [{ kind: 'talker', person: { name, chat: 20, reactions: 0, pins: 0, pauses: 0, seeks: 0, sad: 0, laugh: 0 } }], recap: told(name, []) } });

describe('evenings', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 11, 18, 21, 0)); });
  afterEach(() => { vi.useRealTimers(); });

  it('keeps the loud moments of a recap that was shown, and nothing of its videos', () => {
    const { evenings, enter } = setup();
    let room = enter();
    room.people(sam);
    minutes(15);
    room.send(show('Sam'));
    minutes(1);
    room.send({ t: 'recap-show', show: null });
    minutes(1);
    expect(room.leave()!.loud).toEqual([{ kind: 'talker', name: 'Sam', n: 20 }]);
    expect(JSON.stringify(evenings.list())).not.toContain('Night Train');
    // Out and in again: the same evening.
    room = enter();
    room.people(sam);
    minutes(40);
    expect(room.leave()!.loud).toHaveLength(1);
    expect(createEvenings({ ...setup().plain, get: () => JSON.stringify(evenings.list()) }, Date.now).list()[0]!.loud).toHaveLength(1);
  });

  it('keeps no loud moment of somebody I blocked', () => {
    const { enter } = setup();
    const room = enter();
    room.people(sam, alex);
    minutes(15);
    room.send(show('Sam'));
    minutes(1);
    room.blocks.add(sam);
    minutes(1);
    expect(room.leave()!.loud).toBeUndefined();
  });

  it('leaves a ticket: since when, with whom, for how long, what was on', () => {
    const { evenings, enter } = setup();
    const room = enter();
    minutes(5);
    const together = Date.now();
    room.people(sam);
    room.play(video('1'));
    minutes(40);
    room.people(sam, alex);
    room.play(video('2', 'Six scoops, one cone'));
    minutes(62);
    for (const n of [3, 4, 5]) { room.play(video(String(n), null, true)); vi.advanceTimersByTime(20_000); }
    // Swiped away at once: nobody saw it.
    room.play(video('6', null, true));
    vi.advanceTimersByTime(1000);
    const ticket = room.leave()!;
    expect(ticket).toMatchObject({ room: ROOM, name: 'Friday crew', at: together, videos: 2, shorts: 3, games: 0, best: { title: 'Six scoops, one cone', video: 'yt2xxxxx' } });
    expect(Math.round(ticket.ms / 60_000)).toBe(103);
    expect(ticket.people.map((p) => [p.name, p.avatar])).toEqual([['Sam', 'detective'], ['Alex', 'robot']]);
    expect(evenings.list()).toEqual([ticket]);
  });

  it('six minutes, out and back, seven minutes: one evening, and the app may be closed in between', () => {
    const { plain, evenings, enter } = setup();
    const first = enter();
    first.people(sam);
    first.play(video('1', 'Six scoops, one cone'));
    minutes(6);
    expect(first.leave()).toBeNull();
    expect(evenings.list()).toEqual([]);
    minutes(1);
    const again = createEvenings(plain, Date.now);
    const second = enter(again);
    second.people(sam);
    minutes(7);
    const ticket = second.leave()!;
    expect(Math.round(ticket.ms / 60_000)).toBe(13);
    expect(ticket.best?.title).toBe('Six scoops, one cone');
    expect(again.list()).toEqual([ticket]);
  });

  it('a quick look is forgotten: the next evening starts from nothing', () => {
    const { kept, enter } = setup();
    const look = enter();
    look.people(sam);
    minutes(6);
    look.leave();
    minutes(4 * 60);
    const next = enter();
    next.people(alex);
    minutes(9);
    expect(next.leave()).toBeNull();
    expect(kept.get('evenings')).toContain('Alex');
    expect(kept.get('evenings')).not.toContain('Sam');
  });

  it('needs somebody else, ten minutes, and people who are awake', () => {
    const { evenings, enter } = setup();
    const alone = enter();
    alone.play(video('1'));
    minutes(60);
    expect(alone.leave()).toBeNull();
    const short = enter();
    short.people(sam);
    minutes(9);
    expect(short.leave()).toBeNull();
    minutes(4 * 60);
    const asleep = enter();
    asleep.people({ ...sam, away: true }, { ...me, id: 'm2', tv: true } as Member);
    minutes(60);
    expect(asleep.leave()).toBeNull();
    const cut = enter();
    cut.people(sam);
    cut.link('reconnecting');
    minutes(60);
    expect(cut.leave()).toBeNull();
    expect(evenings.list()).toEqual([]);
  });

  it('does not count the time the phone slept', () => {
    const { enter } = setup();
    const room = enter();
    room.people(sam);
    minutes(12);
    // The app stood still for two hours, then hears of the room again.
    vi.setSystemTime(Date.now() + 2 * 3_600_000);
    room.people(sam, alex);
    minutes(1);
    expect(Math.round(room.leave()!.ms / 60_000)).toBe(13);
  });

  it('keeps it when the app is swiped away, and goes on with it for whoever comes back', () => {
    const { plain, enter } = setup();
    const first = enter();
    first.people(sam);
    first.play(video('1'));
    minutes(30);
    // No goodbye: a new start reads what is there.
    const later = createEvenings(plain, Date.now);
    expect(later.list()).toMatchObject([{ videos: 1 }]);
    const begun = later.list()[0]!;
    const second = enter(later);
    second.people(sam);
    second.play(video('1'));
    minutes(15);
    // The same evening, a little longer: kept, but not shown a second time.
    expect(second.leave()).toBeNull();
    expect(later.list()).toMatchObject([{ id: begun.id, at: begun.at, videos: 1 }]);
    expect(Math.round(later.list()[0]!.ms / 60_000)).toBeGreaterThanOrEqual(44);
    const third = enter(later);
    third.people(sam);
    minutes(45);
    expect(third.leave()?.id).toBe(begun.id);
    // The next day it is a new one.
    vi.setSystemTime(Date.now() + 20 * 3_600_000);
    const next = enter(later);
    next.people(sam);
    minutes(15);
    expect(next.leave()!.id).not.toBe(begun.id);
    expect(later.list()).toHaveLength(2);
  });

  it('coming and going without staying changes nothing', () => {
    const { evenings, enter } = setup();
    const room = enter();
    room.people(sam);
    minutes(20);
    const ticket = room.leave();
    expect(enter().leave()).toBeNull();
    expect(evenings.list()).toEqual([ticket]);
  });

  it('knows somebody who changes their name, and leaves out whom I blocked and who only looked in', () => {
    const { enter } = setup();
    const room = enter();
    const guest: Member = { id: 'g1', name: 'Robin', avatar: 'chef', pk: 'robin' };
    room.people(sam, guest);
    vi.advanceTimersByTime(30_000);
    room.people(sam, alex);
    minutes(10);
    room.people({ ...sam, name: 'Samantha', pk: 'new' }, alex);
    minutes(10);
    room.blocks.add(alex);
    minutes(1);
    expect(room.leave()!.people.map((p) => p.name)).toEqual(['Samantha']);
  });

  it('counts the tables I sat at', () => {
    const { enter } = setup();
    const room = enter();
    room.people(sam);
    room.sit('t1');
    minutes(6);
    room.sit('t2');
    minutes(6);
    room.sit(null);
    minutes(1);
    expect(room.leave()).toMatchObject({ games: 2, videos: 0, shorts: 0 });
  });

  it('lets go of YouTube\'s title after 30 days, on the phone too; the ticket stays', () => {
    const { kept, evenings, enter } = setup();
    const room = enter();
    room.people(sam);
    room.play(video('1', 'Six scoops, one cone'));
    minutes(20);
    room.leave();
    vi.setSystemTime(Date.now() + 29 * 86_400_000);
    expect(evenings.list()[0]!.best?.title).toBe('Six scoops, one cone');
    vi.setSystemTime(Date.now() + 2 * 86_400_000);
    expect(evenings.list()).toMatchObject([{ videos: 1 }]);
    expect(evenings.list()[0]!.best).toBeUndefined();
    expect(kept.get('evenings')).not.toContain('scoops');
  });

  it('throws one away, forgets all, and reads nothing it does not understand', () => {
    const { plain, evenings, enter } = setup();
    const room = enter();
    room.people(sam);
    minutes(20);
    const ticket = room.leave()!;
    evenings.forget(ticket.id);
    expect(createEvenings(plain, Date.now).list()).toEqual([]);
    const good: Evening = { ...ticket, id: 'x' };
    plain.set('evenings', JSON.stringify([null, 5, {}, { ...good, room: '../x' }, { ...good, people: [{ name: 3 }] }, { ...good, best: { title: 7 }, videos: 'many' }]));
    expect(createEvenings(plain, Date.now).list()).toMatchObject([{ id: 'x', videos: 0 }]);
    plain.set('evenings', '{');
    const broken = createEvenings(plain, Date.now);
    expect(broken.list()).toEqual([]);
    broken.clear();
    expect(broken.list()).toEqual([]);
  });
});
