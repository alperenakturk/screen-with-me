import { describe, expect, it } from 'vitest';
import type { DuelClientMessage, DuelPlayer, DuelServerMessage } from '@swm/shared/games/duel';
import type { Mark } from '@swm/shared/games/five-frames';
import type { Line, LineOptions } from '../line.ts';
import { createDuel, type DuelOptions } from './duel-session.ts';
import { keyMarks, maySet, maySit, mayType, momentOf, myself, notReady, playing, rivals } from './duel-store.ts';

type State = Extract<DuelServerMessage, { t: 'state' }>;
const M: Record<string, Mark> = { '+': 'hit', '~': 'near', '-': 'miss' };
/** "+-~--": the marks of one guess. */
const row = (signs: string): Mark[] => [...signs].map((c) => M[c]!);
const player = (id: string, name: string, part: Partial<DuelPlayer> = {}): DuelPlayer => ({ id, name, online: true, ready: false, wins: 0, marks: [], solved: false, out: false, points: 0, ...part });
const alex = (part: Partial<DuelPlayer> = {}) => player('a', 'Alex', { words: [], ...part });
const sam = (part: Partial<DuelPlayer> = {}) => player('s', 'Sam', part);
const table = (part: Partial<State> = {}): State => ({
  t: 'state', phase: 'wait', lang: 'en', daily: null, players: [alex(), sam()], seat: 0, winner: null, draw: false, round: 0, bestOf: 1, hard: false, time: 180, level: 'medium',
  match: { games: 0, wins: [0, 0], over: true, winner: null }, watchers: [], ...part,
});
const race = (part: Partial<State> = {}): State => table({ phase: 'play', round: 1, daily: 54, left: 180_000, ...part });

function duel(part: Partial<DuelOptions> = {}) {
  const sent: DuelClientMessage[] = [];
  let line!: LineOptions<DuelClientMessage, DuelServerMessage>;
  let up = true;
  let now = 1000;
  const session = createDuel({
    origin: 'https://example.test', table: 't1', name: 'Alex', avatar: 'astronaut', cid: 'c'.repeat(32), lang: 'en', now: () => now, ...part,
    connect: (options) => {
      line = options;
      return { connect() {}, send: (m) => { if (up) sent.push(m); return up; }, away() {}, retry() {}, close() {} } satisfies Line<DuelClientMessage>;
    },
  });
  const says = (m: DuelServerMessage) => line.onMessage(m);
  const open = (state: State = table()) => { line.onState('open'); says({ t: 'welcome', you: 'a', now: 0 }); says(state); };
  const type = (word: string) => { for (const letter of word) session.type(letter); };
  return { session, sent, says, open, type, get: () => session.store.get(), hello: () => line.hello(), link: (s: Parameters<typeof line.onState>[0]) => line.onState(s), cut: (on: boolean) => { up = !on; }, at: (ms: number) => { now = ms; } };
}

describe('a duel', () => {
  it('a table I have opened asks in my phone\'s language, somebody else\'s keeps its own', () => {
    const mine = duel({ lang: 'tr', begin: true });
    mine.open(table({ players: [alex(), null] }));
    mine.says(table({ players: [alex(), null] }));
    expect(mine.sent).toEqual([{ t: 'lang', lang: 'tr' }]);
    const other = duel({ lang: 'tr' });
    other.open();
    expect(other.sent).toEqual([]);
    expect(other.hello()).toMatchObject({ t: 'hello', v: 1, name: 'Alex' });
  });

  it('I type five letters, no more, and only those of the game\'s language', () => {
    const { session, open, type, get } = duel();
    open(race());
    type('cranes');
    expect(get().typed).toBe('crane');
    session.back();
    session.type('ş');
    expect(get().typed).toBe('cran');
    session.back(); session.back(); session.back(); session.back(); session.back();
    expect(get().typed).toBe('');
  });

  it('a short word never leaves the phone', () => {
    const { session, sent, open, type, get } = duel();
    open(race());
    type('cra');
    session.enter();
    expect(sent).toEqual([]);
    expect(get().no).toMatchObject({ code: 'short' });
    expect(get().typed).toBe('cra');
  });

  it('a guess is sent once and stays where it is until the table has judged it', () => {
    const { session, sent, open, says, type, get } = duel();
    open(race());
    type('crane');
    session.enter();
    session.enter();
    session.back();
    expect(sent).toEqual([{ t: 'guess', word: 'crane' }]);
    expect(mayType(get())).toBe(false);
    // The other one guesses in the same moment: mine is still on its way.
    says(race({ players: [alex(), sam({ marks: [row('-----')] })] }));
    expect(get().typed).toBe('crane');
    expect(mayType(get())).toBe(false);
    says(race({ players: [alex({ words: ['crane'], marks: [row('+-~--')] }), sam({ marks: [row('-----')] })] }));
    expect(get().typed).toBe('');
    expect(mayType(get())).toBe(true);
  });

  it('a refused word costs nothing and stays, to be changed', () => {
    const { session, open, says, type, get } = duel();
    open(race());
    type('qqqqq');
    session.enter();
    says({ t: 'error', code: 'unknown' });
    expect(get()).toMatchObject({ typed: 'qqqqq', sent: false, no: { code: 'unknown' } });
    const { key } = get().no!;
    session.enter();
    says({ t: 'error', code: 'unknown' });
    expect(get().no!.key).not.toBe(key);
    // The next letter takes the words away.
    session.back();
    expect(get().no).toBeNull();
  });

  it('hard mode says which letter, and where', () => {
    const { session, open, says, type, get } = duel();
    open(race({ hard: true }));
    type('crane');
    session.enter();
    says({ t: 'error', code: 'hard', letter: 'o', at: 2 });
    expect(get().no).toMatchObject({ code: 'hard', letter: 'o', at: 2 });
  });

  it('a line that broke while a guess was on its way: the table knows whether it came', () => {
    const { session, open, says, type, get, link } = duel();
    open(race());
    type('crane');
    session.enter();
    link('reconnecting');
    says({ t: 'welcome', you: 'a', now: 0 });
    link('open');
    says(race());
    expect(get()).toMatchObject({ typed: 'crane', sent: false });
    says(race({ players: [alex({ words: ['crane'], marks: [row('-----')] }), sam()] }));
    expect(get().typed).toBe('');
  });

  it('without a line nothing is sent and nothing hangs', () => {
    const { session, open, type, get, cut } = duel();
    open(race());
    type('crane');
    cut(true);
    session.enter();
    expect(get().sent).toBe(false);
  });

  it('the time runs from what the table said was left, and a later message never gives any back', () => {
    const { session, open, says, at } = duel();
    open(race({ left: 60_000 }));
    at(11_000);
    expect(session.left()).toBe(50_000);
    // This one took two seconds on its way.
    at(13_000);
    says(race({ left: 50_000 }));
    expect(session.left()).toBe(48_000);
    says(race({ round: 2, left: 180_000 }));
    expect(session.left()).toBe(180_000);
    says(race({ round: 3, left: undefined, time: 0 }));
    expect(session.left()).toBe(0);
  });

  it('without a limit a minute runs once somebody waits, and a word of mine gives a whole new one', () => {
    const { session, open, says, at } = duel();
    open(race({ time: 0, left: undefined }));
    expect(session.store.get().endsAt).toBeNull();
    says(race({ time: 0, left: 60_000 }));
    at(31_000);
    expect(session.left()).toBe(30_000);
    says(race({ time: 0, left: 60_000 }));
    expect(session.left()).toBe(60_000);
  });

  it('who has found it or has no tries left writes no more; a new game begins empty', () => {
    const { session, open, says, type, get } = duel();
    open(race({ players: [alex(), sam(), player('r', 'Robin')] }));
    type('cra');
    says(race({ players: [alex({ timeUp: true, out: true }), sam(), player('r', 'Robin')] }));
    expect(mayType(get())).toBe(false);
    session.type('n');
    expect(get().typed).toBe('cra');
    says(race({ round: 2 }));
    expect(get().typed).toBe('');
  });
});

describe('before and after a duel', () => {
  it('settings only between two matches, and only by those who sit', () => {
    const { session, sent, open, says, get } = duel();
    open();
    session.set({ bestOf: 3 });
    session.lang('tr');
    session.lang('en');
    expect(sent).toEqual([{ t: 'settings', bestOf: 3 }, { t: 'lang', lang: 'tr' }]);
    says(table({ phase: 'over', round: 1, bestOf: 3, match: { games: 1, wins: [1, 0], over: false, winner: null } }));
    expect(maySet(get())).toBe(false);
    session.set({ hard: true });
    says(table({ seat: -1 }));
    session.set({ hard: true });
    session.ready(true);
    expect(sent).toHaveLength(2);
  });

  it('ready before the first game, again after one', () => {
    const { session, sent, open, says, get } = duel();
    open();
    session.ready(true);
    says(table({ players: [alex({ ready: true }), sam(), null] }));
    expect(notReady(get()).map((p) => p.name)).toEqual(['Sam']);
    session.ready(false);
    says(table({ phase: 'over', round: 1 }));
    session.again();
    expect(sent).toEqual([{ t: 'ready', on: true }, { t: 'ready', on: false }, { t: 'rematch' }]);
  });

  it('a third one watches and may sit down between two games while a seat can be had', () => {
    const { session, sent, open, says, get } = duel();
    open(race({ seat: -1 }));
    expect([maySit(get()), playing(get()), mayType(get())]).toEqual([false, false, false]);
    session.sit();
    says(table({ seat: -1 }));
    expect(maySit(get())).toBe(true);
    session.sit();
    expect(sent).toEqual([{ t: 'sit' }]);
    const full = (part: Partial<DuelPlayer> = {}) => Array.from({ length: 6 }, (_, i) => player(`p${i}`, `P${i}`, i === 4 ? part : {}));
    says(table({ seat: -1, players: full() }));
    expect(maySit(get())).toBe(false);
    says(table({ seat: -1, players: full({ online: false }) }));
    expect(maySit(get())).toBe(true);
  });
});

describe('what the screen reads from it', () => {
  it('a key wears the best mark its letter has had', () => {
    const { open, get } = duel();
    open(race({ players: [alex({ words: ['eerie', 'crane'], marks: [row('~----'), row('+-~-+')] }), sam()] }));
    expect(Object.fromEntries(keyMarks(get()))).toEqual({ e: 'hit', r: 'miss', i: 'miss', c: 'hit', a: 'near', n: 'miss' });
  });

  it('the others in the order of their seats, without me and without empty chairs', () => {
    const { open, get } = duel();
    open(race({ seat: 1, players: [sam(), alex(), null, player('r', 'Robin')] }));
    expect(rivals(get()).map((p) => p.name)).toEqual(['Sam', 'Robin']);
    expect(myself(get())?.name).toBe('Alex');
  });

  it('says once what has just happened', () => {
    const after = (from: State, to: State) => { const d = duel(); d.open(from); const before = d.get(); d.says(to); return momentOf(before, d.get()); };
    const one = { words: ['crane'], marks: [row('-----')] };
    const found = { words: ['bloom'], marks: [row('+++++')], solved: true };
    const robin = player('r', 'Robin');
    expect(after(table(), race())).toBe('start');
    expect(after(race(), race({ players: [alex(one), sam()] }))).toBe('row');
    expect(after(race(), race({ players: [alex(), sam({ marks: [row('-----')] })] }))).toBe('rival');
    expect(after(race({ players: [alex(), sam(), robin] }), race({ players: [alex(found), sam(), robin] }))).toBe('found');
    expect(after(race(), race({ phase: 'over', winner: 0, players: [alex(found), sam()] }))).toBe('won');
    expect(after(race(), race({ phase: 'over', winner: 1, players: [alex(), sam({ solved: true })] }))).toBe('lost');
    expect(after(race(), race({ phase: 'over', draw: true }))).toBe('lost');
    expect(after(race(), race())).toBeNull();
  });
});
