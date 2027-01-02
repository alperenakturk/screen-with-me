import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ClientMessage, Member, RoomGame } from '@swm/shared/protocol';
import type { RoomState } from '../core/room-store.ts';
import type { Solo } from './solo/solo.ts';
import { createDesk, isFull, mayShut, type Start, type Table } from './desk.ts';

const person = (id: string, table?: string) => ({ id, name: id, ...(table ? { table } : {}) }) as Member;
const alex = person('Alex');
const sam = person('Sam');
const game = (id: string, by = sam, kind: RoomGame['kind'] = 'classics'): RoomGame => ({ id, by, kind, at: 1 });

function desk() {
  let state = { link: 'open', place: 'in', me: 'Alex', members: [alex, sam], tables: [], notice: null } as unknown as RoomState;
  const listeners = new Set<() => void>();
  const sent: ClientMessage[] = [];
  const sat: { id: string; begin?: Start; left: number; away: boolean[] }[] = [];
  let up = true;
  const alone: string[] = [];
  const it = createDesk({
alone: {
      open: (what) => { alone.push(`+${what}`); return { what, session: {} } as unknown as Solo; },
      put: ({ what }) => alone.push(`-${what}`), away: (on) => { alone.push(`away ${on}`); }, close: () => { alone.push('end'); },
    },
    room: { store: { get: () => state, subscribe: (l) => { listeners.add(l); return () => void listeners.delete(l); } }, send: (m) => { if (up) sent.push(m); return up; } },
    sit: (table, begin) => {
      const seat = { id: table.id, ...(begin ? { begin } : {}), left: 0, away: [] as boolean[] };
      sat.push(seat);
      return { id: table.id, kind: table.kind, what: 'match', session: { leave: () => { seat.left++; }, away: (on: boolean) => seat.away.push(on) } } as unknown as Table;
    },
  });
  const room = (part: Partial<RoomState> & { blocked?: readonly string[] }) => { state = { ...state, ...part }; for (const l of [...listeners]) l(); };
  return { it, room, sent, sat, alone, cut: (off = true) => { up = !off; } };
}

beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe('a table seen from the room', () => {
  it('is full with two at a board, with eight at the games for many', () => {
    const many = (n: number) => Array.from({ length: n }, (_, i) => person(`p${i}`));
    expect([isFull(game('a'), many(1)), isFull(game('a'), many(2))]).toEqual([false, true]);
    expect([isFull(game('a', sam, 'draw'), many(7)), isFull(game('a', sam, 'draw'), many(8)), isFull(game('a', sam, 'quiz'), many(8))]).toEqual([false, true, true]);
  });
});

describe('whom I have blocked, by the names a table knows them by', () => {
  const zoe = person('Zoe');
  const called = (name: string) => ({ ...sam, name }) as Member;
  const silent = (d: ReturnType<typeof desk>) => [...d.it.get().silent].sort();

  it('nobody, until I block somebody; nobody again when I undo it', () => {
    const d = desk();
    expect(silent(d)).toEqual([]);
    d.room({ blocked: ['Sam'] });
    expect(silent(d)).toEqual(['Sam']);
    d.room({ blocked: [] });
    expect(silent(d)).toEqual([]);
  });

  it('a new name in the room: the table still says the old one', () => {
    const d = desk();
    d.room({ members: [alex, called('Robin')] });
    d.room({ blocked: ['Sam'] });
    expect(silent(d)).toEqual(['Robin', 'Sam']);
    d.room({ members: [alex, called('Casey')] });
    expect(silent(d)).toEqual(['Casey', 'Robin', 'Sam']);
  });

  it('somebody blocked who has left the room stays silent, until somebody I see has that name', () => {
    const d = desk();
    d.room({ blocked: ['Sam'] });
    d.room({ members: [alex, zoe], blocked: [] });
    expect(silent(d)).toEqual(['Sam']);
    d.room({ members: [alex, zoe, { ...sam, id: 'new' } as Member] });
    expect(silent(d)).toEqual([]);
  });

  it('the screens hear of it, and only when it changes', () => {
    const d = desk();
    let told = 0;
    d.it.subscribe(() => { told++; });
    d.room({ blocked: ['Sam'] });
    d.room({ blocked: ['Sam'], members: [alex, sam] });
    expect(told).toBe(1);
  });
});

describe('the table I am at', () => {
  it('opening: asks the room, sits down at the table it gives me, tells the room where I am', () => {
    const d = desk();
    d.room({ tables: [game('old')] });
    d.it.start({ game: 'chess', bot: 1 });
    expect([d.sent, d.it.get().opening]).toEqual([[{ t: 'table', open: 'classics' }], true]);
    d.room({ tables: [game('old'), game('sams')] });
    expect(d.sat).toEqual([]);
    d.room({ tables: [game('old'), game('sams'), game('mine', alex)] });
    expect(d.sat).toMatchObject([{ id: 'mine', begin: { game: 'chess', bot: 1 } }]);
    expect(d.it.get()).toMatchObject({ front: true, opening: false, table: { id: 'mine' } });
    expect(d.sent.at(-1)).toEqual({ t: 'at', table: 'mine' });
  });

  it('a room that says no, says nothing or cannot be reached is told apart', () => {
    const d = desk();
    d.it.start({ game: 'xox' });
    d.room({ notice: { key: 1, code: 'tables_full' } });
    expect(d.it.get()).toMatchObject({ opening: false, news: { what: 'full' } });
    d.it.start({ game: 'quiz' });
    expect(d.sent.at(-1)).toEqual({ t: 'table', open: 'quiz' });
    vi.advanceTimersByTime(6000);
    expect(d.it.get().news).toMatchObject({ what: 'failed' });
    d.cut();
    d.it.start({ game: 'xox' });
    expect(d.it.get()).toMatchObject({ opening: false, news: { what: 'failed' } });
  });

  it('going back to the room keeps my seat', () => {
    const d = desk();
    d.room({ tables: [game('a')] });
    d.it.join(game('a'));
    d.it.back();
    expect(d.it.get()).toMatchObject({ front: false, table: { id: 'a' } });
    expect(d.sat[0]!.left).toBe(0);
    d.it.front();
    expect(d.it.get().front).toBe(true);
  });

  it('getting up clears away a table of mine only when nobody else is at it', () => {
    const d = desk();
    d.room({ tables: [game('mine', alex)], members: [person('Alex', 'mine'), person('Sam', 'mine')] });
    d.it.join(game('mine', alex));
    d.it.leave();
    expect(d.sent.at(-1)).toEqual({ t: 'at', table: null });
    expect(d.sent.some((m) => m.t === 'table')).toBe(false);
    d.room({ members: [alex, sam] });
    d.it.join(game('mine', alex));
    d.it.leave();
    expect(d.sent.slice(-2)).toEqual([{ t: 'table', close: 'mine' }, { t: 'at', table: null }]);
    expect(d.it.get().table).toBeNull();
  });

  it('closing a table for everybody: the host may, and whoever opened it', () => {
    const room = (me: string | null, hostId: string | null) => mayShut(game('a'), { me, hostId });
    expect([room('Sam', 'Alex'), room('Alex', 'Alex'), room('Kim', 'Alex'), room(null, null)]).toEqual([true, true, false, false]);
  });

  it('a table I close is gone without news; at mine I get up first, also when others are there', () => {
    const d = desk();
    d.room({ tables: [game('a'), game('mine', alex)], members: [person('Alex', 'mine'), person('Sam', 'mine')] });
    d.it.shut('a');
    expect(d.sent).toEqual([{ t: 'table', close: 'a' }]);
    d.it.join(game('mine', alex));
    d.sent.length = 0;
    d.it.shut('mine');
    expect(d.sent).toEqual([{ t: 'table', close: 'mine' }, { t: 'at', table: null }]);
    expect([d.it.get().table, d.sat[0]!.left]).toEqual([null, 1]);
    d.room({ tables: [] });
    expect(d.it.get().news).toBeNull();
  });

  it('a table that is closed sends me back and says so', () => {
    const d = desk();
    d.room({ tables: [game('a')] });
    d.it.join(game('a'));
    d.room({ tables: [] });
    expect(d.it.get()).toMatchObject({ table: null, front: false, news: { what: 'closed' } });
    expect(d.sat[0]!.left).toBe(1);
  });

  it('after a new connection the room hears again where I am', () => {
    const d = desk();
    d.room({ tables: [game('a')] });
    d.it.join(game('a'));
    d.room({ link: 'reconnecting' });
    d.sent.length = 0;
    d.room({ link: 'open' });
    d.room({ lines: [] });
    expect(d.sent).toEqual([{ t: 'at', table: 'a' }]);
  });

  it('leaving the room leaves the table', () => {
    const d = desk();
    d.room({ tables: [game('a')] });
    d.it.join(game('a'));
    d.it.away(true);
    d.room({ place: 'ended' });
    expect(d.sat[0]).toMatchObject({ left: 1, away: [true] });
    d.room({ place: 'in', tables: [] });
    expect(d.it.get().table).toBeNull();
  });
});

describe('a game alone', () => {
  it('opens in front without a word to the room; back closes it', () => {
    const d = desk();
    d.it.alone('word');
    expect(d.it.get()).toMatchObject({ front: true, table: null, solo: { what: 'word' } });
    d.it.away(true);
    d.it.back();
    expect(d.it.get()).toMatchObject({ front: false, solo: null });
    expect([d.alone, d.sent]).toEqual([['+word', 'away true', '-word'], []]);
  });
  it('a table waits behind it, and may go while I play', () => {
    const d = desk();
    d.room({ tables: [game('a')] });
    d.it.join(game('a'));
    d.it.back();
    d.it.alone('word');
    expect(d.it.get()).toMatchObject({ front: true, table: { id: 'a' }, solo: { what: 'word' } });
    d.room({ tables: [] });
    expect(d.it.get()).toMatchObject({ front: true, table: null, solo: { what: 'word' }, news: { what: 'closed' } });
    expect(d.alone).toEqual(['+word']);
  });
  it('sitting down at a table closes it, and so does leaving the room', () => {
    const d = desk();
    d.room({ tables: [game('a')] });
    d.it.alone('word');
    d.it.join(game('a'));
    expect(d.it.get()).toMatchObject({ front: true, table: { id: 'a' }, solo: null });
    d.it.alone('word');
    d.it.front();
    expect(d.it.get()).toMatchObject({ front: true, solo: null });
    d.it.alone('word');
    d.it.close();
    expect(d.it.get()).toMatchObject({ front: false, table: null, solo: null });
    expect(d.alone).toEqual(['+word', '-word', '+word', '-word', '+word', '-word', 'end']);
  });
});
