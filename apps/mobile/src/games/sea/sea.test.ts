import { describe, expect, it } from 'vitest';
import { checkFleet, SEA_RULES, type SeaClientMessage, type SeaPlayer, type SeaServerMessage, type ShipPlace } from '@swm/shared/games/sea';
import type { Line, LineOptions } from '../line.ts';
import { createSea, type SeaOptions } from './sea-session.ts';
import { canShoot, holdFor, mayFire, mayPlace, maySit, mayWake, momentOf, playing, ranksOf, seaShown, shipsOf, targetOf, waitsForMe } from './sea-store.ts';

type State = Extract<SeaServerMessage, { t: 'state' }>;
/** 5, 4, 3, 3, 2 lying in every second row from the left. */
const FLEET: ShipPlace[] = [0, 20, 40, 60, 80].map((at) => ({ at, down: false }));
const player = (id: string, name: string, part: Partial<SeaPlayer> = {}): SeaPlayer => ({ id, name, online: true, ready: false, left: 5, wins: 0, ...part });
const sea = () => ({ shots: [], sunk: [] });
const table = (part: Partial<State> = {}): State => ({
  t: 'state', phase: 'place', players: [player('a', 'Alex'), player('s', 'Sam')], seas: [sea(), sea()], turn: 0, winner: null, seat: 0, places: FLEET, watchers: [],
  rules: { size: 10, fleet: [5, 4, 3, 3, 2], again: true, touch: false }, ...part,
});
const battle = (part: Partial<State> = {}): State => table({ phase: 'play', places: undefined, ...part });
const three = (part: Partial<State> = {}): State => battle({ players: [player('a', 'Alex'), player('s', 'Sam'), player('r', 'Robin')], seas: [sea(), sea(), sea()], ...part });

function game(part: Partial<SeaOptions> = {}) {
  const sent: SeaClientMessage[] = [];
  let line!: LineOptions<SeaClientMessage, SeaServerMessage>;
  let now = 1000;
  const session = createSea({
    origin: 'https://example.test', table: 't1', name: 'Alex', avatar: 'astronaut', cid: 'c'.repeat(32), now: () => now, ...part,
    connect: (options) => { line = options; return { connect() {}, send: (m) => { sent.push(m); return true; }, away() {}, retry() {}, close() {} } satisfies Line<SeaClientMessage>; },
  });
  const says = (m: SeaServerMessage) => line.onMessage(m);
  const open = (state: State = table()) => { line.onState('open'); says({ t: 'welcome', you: 'a', now: 0 }); says(state); };
  return { session, sent, says, open, get: () => session.store.get(), link: (s: Parameters<typeof line.onState>[0]) => line.onState(s), at: (ms: number) => { now = ms; } };
}

describe('placing the fleet', () => {
  it('a ship I have moved stands where I put it, also while the table still speaks of the old place', () => {
    const { session, sent, open, says, get } = game();
    open();
    const next = FLEET.map((p, i) => (i === 4 ? { at: 88, down: false } : p));
    expect(checkFleet(SEA_RULES, next)).not.toBeNull();
    session.place(next);
    expect(sent).toEqual([{ t: 'place', ships: next }]);
    // Sam gets ready in the same moment.
    says(table({ players: [player('a', 'Alex'), player('s', 'Sam', { ready: true })] }));
    expect(get().fleet).toEqual(next);
    says(table({ places: next }));
    says(table({ places: FLEET }));
    expect(get().fleet).toEqual(FLEET);
  });

  it('a fleet the table refuses goes back; one lost with the line is sent again before anything else', () => {
    const { session, sent, open, says, get, link } = game();
    open();
    const next = FLEET.map((p, i) => (i === 4 ? { at: 88, down: false } : p));
    session.place(next);
    says({ t: 'error', code: 'bad_fleet' });
    expect(get().fleet).toEqual(FLEET);
    session.place(next);
    link('reconnecting');
    says({ t: 'welcome', you: 'a', now: 0 });
    expect(sent).toHaveLength(3);
    expect(sent[2]).toEqual({ t: 'place', ships: next });
  });

  it('ready holds the ships, "not yet" frees them; shuffling asks for new ones', () => {
    const { session, sent, open, says, get } = game();
    open();
    expect(mayPlace(get())).toBe(true);
    session.shuffle();
    session.ready(true);
    says(table({ players: [player('a', 'Alex', { ready: true }), player('s', 'Sam')] }));
    expect(mayPlace(get())).toBe(false);
    session.place(FLEET);
    session.shuffle();
    session.ready(false);
    expect(sent).toEqual([{ t: 'shuffle' }, { t: 'ready', on: true }, { t: 'ready', on: false }]);
  });

  it('a table opened against Stub calls it once', () => {
    const { sent, open, says } = game({ begin: { bot: 1 } });
    open(table({ players: [player('a', 'Alex'), null] }));
    says(table({ players: [player('a', 'Alex'), null] }));
    expect(sent).toEqual([{ t: 'bot', level: 1 }]);
  });
});

describe('shooting', () => {
  it('one shot at a time, only on my turn, never twice at a square nor at water known to be empty', () => {
    const { session, sent, open, says, get } = game();
    open(battle({ seas: [sea(), { shots: [[0, 1], [1, 1], [55, 0]], sunk: [[0, 1]] }] }));
    expect(targetOf(get())).toBe(1);
    const can = canShoot(get());
    expect([0, 55, 2, 10, 12].map((c) => can.has(c))).toEqual([false, false, false, false, false]);
    expect(can.has(3)).toBe(true);
    expect(session.fire(55)).toBe(false);
    expect(session.fire(3)).toBe(true);
    expect(session.fire(4)).toBe(false);
    expect(sent).toEqual([{ t: 'shot', cell: 3, target: 1 }]);
    expect(get().sent).toEqual({ target: 1, cell: 3 });
    says(battle({ turn: 1, seas: [sea(), { shots: [[0, 1], [1, 1], [55, 0], [3, 0]], sunk: [[0, 1]] }], last: { by: 0, cell: 3, result: 'miss', target: 1 } }));
    expect(get().sent).toBeNull();
    expect(mayFire(get())).toBe(false);
  });

  it('a refused shot, or a line that comes back, frees the hand', () => {
    const { session, open, says, get } = game();
    open(battle());
    session.fire(3);
    says({ t: 'error', code: 'shot_twice' });
    expect(mayFire(get())).toBe(true);
    session.fire(3);
    says({ t: 'welcome', you: 'a', now: 0 });
    expect(mayFire(get())).toBe(true);
  });

  it('with three I choose whose sea, and the table remembers it for my next turn', () => {
    const { session, sent, open, says, get } = game();
    open(three());
    expect(targetOf(get())).toBe(1);
    session.look(2);
    expect([targetOf(get()), seaShown(get())]).toEqual([2, 2]);
    session.fire(7);
    expect(sent.at(-1)).toEqual({ t: 'shot', cell: 7, target: 2 });
    says(three({ turn: 1, last: { by: 0, cell: 7, result: 'miss', target: 2 } }));
    says(three({ turn: 0, last: { by: 2, cell: 7, result: 'miss', target: 1 } }));
    expect(seaShown(get())).toBe(2);
    // Robin's fleet has gone under: somebody who still floats.
    says(three({ turn: 0, players: [player('a', 'Alex'), player('s', 'Sam'), player('r', 'Robin', { left: 0, out: true })] }));
    expect(targetOf(get())).toBe(1);
    // My own sea can be looked at, not shot at.
    session.look(0);
    expect(seaShown(get())).toBe(0);
    expect(session.fire(3)).toBe(false);
  });

  it('the others see where I aim, a few times a second, only with three or more', () => {
    const { session, sent, open, says, at } = game();
    open(battle());
    session.aim(5);
    expect(sent).toEqual([]);
    says(three());
    at(5000); session.aim(5);
    at(5050); session.aim(6);
    at(5400); session.aim(6);
    at(5410); session.aim(null);
    session.aim(null);
    expect(sent).toEqual([{ t: 'aim', target: 1, cell: 5 }, { t: 'aim', target: 1, cell: 6 }, { t: 'aim', target: 1, cell: null }]);
  });
});

describe('which sea is on the screen', () => {
  it('two players: theirs while I shoot, mine while they do', () => {
    const { open, says, get } = game();
    open();
    expect(seaShown(get())).toBe(0);
    says(battle({ turn: 0 }));
    expect(seaShown(get())).toBe(1);
    says(battle({ turn: 1 }));
    expect(seaShown(get())).toBe(0);
  });

  it('looking somewhere else lasts until the turn goes on', () => {
    const { session, open, says, get } = game();
    open(battle({ turn: 1 }));
    session.look(1);
    expect(seaShown(get())).toBe(1);
    says(battle({ turn: 1, last: { by: 1, cell: 4, result: 'hit', target: 0 } }));
    expect(seaShown(get())).toBe(1);
    says(battle({ turn: 0, last: { by: 1, cell: 5, result: 'miss', target: 0 } }));
    says(battle({ turn: 1, last: { by: 0, cell: 5, result: 'miss', target: 1 } }));
    expect(seaShown(get())).toBe(0);
  });

  it('three: the one somebody aims at, else the one the shooter shot at last', () => {
    const { open, says, get } = game();
    open(three({ turn: 1 }));
    expect(seaShown(get())).toBe(0);
    says({ t: 'aim', by: 1, target: 2, cell: 44 });
    expect(get().aim).toMatchObject({ target: 2, cell: 44 });
    expect(seaShown(get())).toBe(2);
    says(three({ turn: 1, last: { by: 1, cell: 44, result: 'hit', target: 2 } }));
    expect(seaShown(get())).toBe(2);
    expect(get().aim).toBeNull();
  });

  it('a watcher sees the sea being shot at; at the end the winner\'s is of interest to the loser', () => {
    const { open, says, get } = game();
    open(battle({ seat: -1, turn: 1 }));
    expect(seaShown(get())).toBe(0);
    says(battle({ seat: -1, turn: 0 }));
    expect(seaShown(get())).toBe(1);
    says(battle({ phase: 'over', winner: 1 }));
    expect(seaShown(get())).toBe(1);
    says(battle({ phase: 'over', winner: 0 }));
    expect(seaShown(get())).toBe(1);
  });

  it('a splash is seen before the other sea comes', () => {
    const at = (state: State) => { const g = game(); g.open(state); return g.get(); };
    const mine = at(battle({ turn: 0 }));
    const missed = at(battle({ turn: 1, last: { by: 0, cell: 3, result: 'miss', target: 1 } }));
    expect(holdFor(mine, missed)).toBeGreaterThan(500);
    // It stays on the same sea after a hit, and nothing has happened when a game begins.
    expect(holdFor(mine, at(battle({ turn: 0, last: { by: 0, cell: 3, result: 'hit', target: 1 } })))).toBe(0);
    expect(holdFor(at(table()), mine)).toBe(0);
  });
});

describe('what the screen reads', () => {
  it('ships of a sea: all where the table shows them, else only the sunk ones', () => {
    const { open, says, get } = game();
    open(battle({ seas: [{ shots: [], sunk: [], ships: [[0, 1], [20, 30]] }, { shots: [[5, 1], [6, 1]], sunk: [[5, 6]] }] }));
    expect(shipsOf(get(), 0)).toEqual([{ cells: [0, 1], sunk: false }, { cells: [20, 30], sunk: false }]);
    expect(shipsOf(get(), 1)).toEqual([{ cells: [5, 6], sunk: true }]);
    // While placing it is my own arrangement.
    says(table());
    expect(shipsOf(get(), 0).map((s) => s.cells[0])).toEqual([0, 20, 40, 60, 80]);
  });

  it('moments: my shot, a shot at me, the turn, the end', () => {
    const after = (from: State, to: State) => { const g = game(); g.open(from); const before = g.get(); g.says(to); return momentOf(before, g.get()); };
    const last = (by: number, result: 'miss' | 'hit' | 'sunk') => ({ by, cell: 9, result, target: 1 - by });
    const seas = [{ shots: [[9, 0]] as [number, 0][], sunk: [] }, sea()];
    expect(after(table(), battle({ turn: 0 }))).toBe('turn');
    expect(after(table(), battle({ turn: 1 }))).toBe('start');
    expect(after(battle(), battle({ last: last(0, 'hit') }))).toBe('hit');
    expect(after(battle(), battle({ last: last(0, 'sunk') }))).toBe('sunk');
    expect(after(battle(), battle({ turn: 1, last: last(0, 'miss') }))).toBe('miss');
    expect(after(battle({ turn: 1 }), battle({ turn: 1, last: last(1, 'hit') }))).toBe('struck');
    expect(after(battle({ turn: 1 }), battle({ turn: 0, seas, last: last(1, 'miss') }))).toBe('turn');
    expect(after(battle(), battle({ phase: 'over', winner: 0, last: last(0, 'sunk') }))).toBe('won');
    expect(after(battle({ turn: 1 }), battle({ phase: 'over', winner: 1, last: last(1, 'sunk') }))).toBe('lost');
    expect(after(battle(), battle())).toBeNull();
  });

  it('the table waits for my shot, and for my fleet once somebody else is ready', () => {
    const { open, says, get } = game();
    open();
    expect(waitsForMe(get())).toBe(false);
    says(table({ players: [player('a', 'Alex'), player('s', 'Sam', { ready: true })] }));
    expect(waitsForMe(get())).toBe(true);
    says(battle({ turn: 1 }));
    expect(waitsForMe(get())).toBe(false);
    says(battle({ turn: 0 }));
    expect(waitsForMe(get())).toBe(true);
  });

  it('who may sit, whose game is given up by leaving, and the order at the end', () => {
    const { session, sent, open, says, get } = game();
    open(battle({ seat: -1 }));
    expect([maySit(get()), playing(get())]).toEqual([false, false]);
    says(table({ seat: -1, places: undefined }));
    expect(maySit(get())).toBe(true);
    session.sit();
    expect(sent).toEqual([{ t: 'sit' }]);
    says(battle());
    expect(playing(get())).toBe(true);
    says(battle({ players: [player('a', 'Alex'), player('bot-1', 'Stub', { bot: 1 })] }));
    expect(playing(get())).toBe(false);
    // Robin is gone in the middle of a game: the seat can be had.
    says(battle({ seat: -1, players: [player('a', 'Alex'), player('r', 'Robin', { online: false })] }));
    expect(maySit(get())).toBe(true);
    says(three({ phase: 'over', winner: 2, ranks: [2, 3, 1] }));
    expect(ranksOf(get()).map((r) => [r.place, r.player.name])).toEqual([[1, 'Robin'], [2, 'Alex'], [3, 'Sam']]);
  });
});

describe('a turn has a minute while somebody waits', () => {
  const [mine, sams] = [{ turn: 0, turnLeft: 60_000 }, { turn: 1, turnLeft: 60_000 }];
  it('it runs from what the table said was left; a later message about the same turn gives nothing back', () => {
    const { session, open, says, get, at } = game();
    open(battle(mine));
    at(21_000);
    expect(session.left()).toBe(40_000);
    says(battle({ ...mine, turnLeft: 45_000 }));
    expect(session.left()).toBe(40_000);
    says(battle({ ...mine, turnLeft: 30_000 }));
    expect(session.left()).toBe(30_000);
    says(battle(sams));
    expect(session.left()).toBe(60_000);
    says(battle({ turn: 1 }));
    expect(get().turnEndsAt).toBeNull();
    expect(session.left()).toBe(0);
  });
  it('a hit is a new minute though the turn stays', () => {
    const { session, open, says, at } = game();
    open(battle(mine));
    at(41_000);
    says(battle({ ...mine, last: { by: 0, cell: 5, result: 'hit', target: 1 } }));
    expect(session.left()).toBe(60_000);
  });
  it('my turn has passed: the shot on its way is forgotten', () => {
    const { session, open, says, get } = game();
    open(battle(mine));
    session.fire(5);
    says(battle({ ...sams, late: 0 }));
    expect(get().sent).toBeNull();
    expect(mayFire(get())).toBe(false);
  });
  it('the clock sleeps: whoever still plays and is not on turn may start it again', () => {
    const { session, sent, open, says, get } = game();
    open(battle({ turn: 1, asleep: true }));
    expect(mayWake(get())).toBe(true);
    session.wake();
    expect(sent.at(-1)).toEqual({ t: 'wake' });
    const before = sent.length;
    says(battle({ turn: 0, asleep: true }));
    expect(mayWake(get())).toBe(false);
    says(battle({ turn: 1, asleep: true, seat: -1 }));
    expect(mayWake(get())).toBe(false);
    says(battle({ turn: 1, asleep: true, players: [player('a', 'Alex', { left: 0, out: true }), player('s', 'Sam'), player('r', 'Robin')], seas: [sea(), sea(), sea()] }));
    expect(mayWake(get())).toBe(false);
    session.wake();
    expect(sent).toHaveLength(before);
  });
});
