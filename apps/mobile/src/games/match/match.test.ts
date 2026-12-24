import { describe, expect, it } from 'vitest';
import type { GameClientMessage, GamePerson, GameServerMessage } from '@swm/shared/games/protocol';
import { ROLL } from '@swm/shared/games/backgammon';
import { newGame, play } from '@swm/shared/games/xox';
import type { Line, LineOptions } from '../line.ts';
import { createMatch, type MatchOptions } from './match-session.ts';
import { bottomSide, canPlay, createMatchStore, freeSeat, momentOf, sideOf, type MatchState } from './match-store.ts';

const person = (id: string, name: string, part: Partial<GamePerson> = {}): GamePerson => ({ id, name, online: true, ...part });
const alex = person('a', 'Alex');
const sam = person('s', 'Sam');
type State = Extract<GameServerMessage, { t: 'state' }>;
const table = (part: Partial<State> = {}): State => ({ t: 'state', kind: 'xox', game: newGame(), seats: [alex, sam], watchers: [], score: { X: 0, O: 0, draw: 0 }, classics: true, chosen: true, started: false, ...part });

function match(part: Partial<MatchOptions> = {}) {
  const sent: GameClientMessage[] = [];
  let line!: LineOptions<GameClientMessage, GameServerMessage>;
  let up = true;
  const session = createMatch({
    origin: 'https://example.test', table: 't1', name: 'Alex', avatar: 'astronaut', cid: 'c'.repeat(32), kind: 'xox', shelf: true, ...part,
    connect: (options) => {
      line = options;
      return { connect() {}, send: (m) => { if (up) sent.push(m); return up; }, away() {}, retry() {}, close() {} } satisfies Line<GameClientMessage>;
    },
  });
  const says = (m: GameServerMessage) => line.onMessage(m);
  const open = (state = table()) => { line.onState('open'); says({ t: 'welcome', you: 'a', game: 'xox' }); says(state); };
  return { session, sent, says, open, line: () => line, cut: () => { up = false; } };
}

describe('a table for two', () => {
  it('knows my side, the bottom side and whose turn it is', () => {
    const { session, open } = match();
    open();
    expect(sideOf(session.store.get())).toBe('X');
    expect(canPlay(session.store.get())).toBe(true);
    const watcher = { ...session.store.get(), me: 'w' };
    expect([sideOf(watcher), bottomSide(watcher), canPlay(watcher)]).toEqual([null, 'X', false]);
  });

  it('shows my move at once and takes the table\'s answer', () => {
    const { session, open, sent, says } = match();
    open();
    expect(session.play(4)).toBe(true);
    expect(sent).toEqual([{ t: 'move', cell: 4 }]);
    expect(session.store.get().game!.board[4]).toBe('X');
    // Twice in a hurry: the second one is not sent.
    expect(session.play(0)).toBe(false);
    says(table({ game: play(newGame(), 'X', 4)!, started: true }));
    expect(session.store.get()).toMatchObject({ ahead: false, started: true });
  });

  it('puts the piece back when the table says no, or the line goes', () => {
    for (const no of [(m: ReturnType<typeof match>) => m.says({ t: 'error', code: 'not_your_turn' }), (m: ReturnType<typeof match>) => m.line().onState('reconnecting')]) {
      const m = match();
      m.open();
      m.session.play(4);
      no(m);
      expect(m.session.store.get().game!.board[4]).toBeNull();
    }
  });

  it('plays nothing without a line, out of turn, on a taken square, or before somebody sits opposite', () => {
    const m = match();
    m.open(table({ seats: [alex, null] }));
    expect(m.session.play(4)).toBe(false);
    m.says(table({ game: { ...newGame(), turn: 'O' } }));
    expect(m.session.play(4)).toBe(false);
    m.says(table({ game: { ...play(newGame(), 'X', 4)!, turn: 'X' } }));
    expect(m.session.play(4)).toBe(false);
    m.says(table());
    m.cut();
    expect(m.session.play(4)).toBe(false);
    expect(m.session.store.get().game!.board[4]).toBeNull();
    expect(m.sent).toEqual([]);
  });

  it('leaves the dice to the table', () => {
    const m = match({ kind: 'backgammon' });
    m.open(table({ kind: 'backgammon' }));
    expect(m.session.play(ROLL)).toBe(true);
    expect(m.session.store.get().ahead).toBe(false);
  });

  it('who opens a table puts the board on it and seats Stub, once', () => {
    const m = match({ kind: 'chess', begin: { bot: 1 } });
    expect(m.line().hello()).toMatchObject({ t: 'hello', game: 'chess', classics: true, cid: 'c'.repeat(32) });
    m.open(table({ kind: 'chess', seats: [alex, null], chosen: false }));
    expect(m.sent).toEqual([{ t: 'switch', game: 'chess' }, { t: 'bot', level: 1 }]);
    m.says(table({ kind: 'chess' }));
    expect(m.sent).toHaveLength(2);
  });

  it('comes back to the board that lies there now', () => {
    const m = match({ kind: 'chess' });
    m.open(table({ kind: 'four' }));
    expect(m.line().hello()).toMatchObject({ game: 'four' });
  });

  it('a watcher may take an empty seat or one whose owner has gone, never Stub\'s', () => {
    const m = match();
    m.open(table({ seats: [sam, person('k', 'Kim')], watchers: [alex] }));
    expect(freeSeat(m.session.store.get())).toBeNull();
    m.session.sit();
    m.says(table({ seats: [sam, person('seat-1', 'Kim', { online: false })], watchers: [alex] }));
    m.session.sit();
    m.says(table({ seats: [sam, person('bot-1', 'Stub', { bot: 1 })], watchers: [alex] }));
    expect(freeSeat(m.session.store.get())).toBeNull();
    expect(m.sent).toEqual([{ t: 'sit', seat: 1 }]);
  });

  it('an old table of the site has its one board already', () => {
    const m = match({ shelf: false });
    expect(m.line().hello()).not.toHaveProperty('classics');
    const { classics: _, chosen: __, ...old } = table();
    m.open(old);
    expect(m.session.store.get().chosen).toBe(true);
  });
});

describe('moments', () => {
  const start = createMatchStore('xox');
  start.receive({ t: 'welcome', you: 's', game: 'xox' });
  start.receive(table());
  const on = (state: MatchState, part: Partial<MatchState>): MatchState => ({ ...state, ...part });
  const first = start.get();
  const one = play(newGame(), 'X', 0)!;

  it('says when it becomes my turn, when somebody else has moved, and how it ended', () => {
    expect(momentOf(first, on(first, { game: one }))).toBe('turn');
    expect(momentOf(on(first, { me: 'w' }), on(first, { me: 'w', game: one }))).toBe('landed');
    expect(momentOf(on(first, { game: one }), on(first, { game: play(one, 'O', 1)! }))).toBeNull();
    const won = { ...one, winner: 'O' as const };
    expect(momentOf(first, on(first, { game: won }))).toBe('won');
    expect(momentOf(on(first, { me: 'a' }), on(first, { me: 'a', game: won }))).toBe('lost');
    expect(momentOf(on(first, { me: 'w' }), on(first, { me: 'w', game: won }))).toBe('over');
    expect(momentOf(first, on(first, { game: { ...one, winner: 'draw' } }))).toBe('drawn');
    expect(momentOf(on(first, { game: won }), on(first, { game: won, watchers: [alex] }))).toBeNull();
    expect(momentOf(on(first, { game: won }), first)).toBe('begins');
  });

  it('it is my turn when somebody sits down opposite and I begin', () => {
    const alone = on(first, { me: 'a', seats: [alex, null] });
    expect(momentOf(alone, on(alone, { game: newGame(), seats: [alex, sam] }))).toBe('turn');
  });
});
