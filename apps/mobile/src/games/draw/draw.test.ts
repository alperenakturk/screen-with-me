import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { maskWord, type DrawClientMessage, type DrawPlayer, type DrawServerMessage, type Stroke } from '@swm/shared/games/draw';
import type { Line, LineOptions } from '../line.ts';
import { createDraw } from './draw-session.ts';
import { drawing, feelOf, heard, mayGuess, nextDrawer, playing, standing } from './draw-store.ts';

const player = (id: string, name: string, part: Partial<DrawPlayer> = {}): DrawPlayer => ({ id, name, score: 0, guessed: false, online: true, ...part });
type State = Extract<DrawServerMessage, { t: 'state' }>;
const table = (part: Partial<State> = {}): State => ({
  t: 'state', phase: 'lobby', players: [player('a', 'Alex'), player('s', 'Sam')], drawer: null, hint: '', endsAt: null, round: 0, lang: 'en', rounds: 2, topic: 'mix', host: 'a', ...part,
});
const mine = (part: Partial<State> = {}) => table({ phase: 'draw', drawer: 'a', word: 'house', hint: maskWord('house'), endsAt: 80_000, round: 1, ...part });
const theirs = (part: Partial<State> = {}) => mine({ drawer: 's', word: undefined, ...part });
const piece = (g: number, x = 10): Stroke => ({ c: 0, w: 1, p: [x, 10, x + 10, 20], g });

function draw() {
  const sent: DrawClientMessage[] = [];
  let line!: LineOptions<DrawClientMessage, DrawServerMessage>;
  let up = true;
  const session = createDraw({
    origin: 'https://example.test', table: 't1', name: 'Alex', avatar: 'astronaut', cid: 'c'.repeat(32), lang: 'en',
    connect: (options) => {
      line = options;
      return { connect() {}, send: (m) => { if (up) sent.push(m); return up; }, away() {}, retry() {}, close() {} } satisfies Line<DrawClientMessage>;
    },
  });
  const says = (...all: DrawServerMessage[]) => { for (const m of all) line.onMessage(m); };
  const open = (state = table()) => { line.onState('open'); says({ t: 'welcome', you: 'a', now: 0 }, state); };
  const paths = () => { const { done, open: last } = session.store.get().picture; return [...done, ...(last ? [last] : [])].map((s) => s.path); };
  return { session, sent, says, open, paths, line: () => line, cut: () => { up = false; }, get: session.store.get };
}

beforeEach(() => { vi.useFakeTimers({ now: 0 }); });
afterEach(() => { vi.useRealTimers(); });

describe('a table of Draw & Guess', () => {
  it('says who I am and in which language the words are', () => {
    const { line } = draw();
    expect(line().hello()).toMatchObject({ t: 'hello', name: 'Alex', lang: 'en' });
  });

  it('goes from the lobby through a turn: choosing, drawing, the word', () => {
    const { session, sent, says, open, get } = draw();
    open();
    expect(playing(get())).toBe(false);
    session.start();
    says({ t: 'choices', words: ['house', 'cat', 'sea'] }, mine({ phase: 'choose', word: undefined, hint: '', endsAt: 15_000 }));
    expect(get().choices).toEqual(['house', 'cat', 'sea']);
    expect(playing(get())).toBe(true);
    session.choose(0);
    says(mine());
    expect([drawing(get()), mayGuess(get()), get().choices.length, get().word]).toEqual([true, false, 0, 'house']);
    says(mine({ phase: 'reveal', players: [player('a', 'Alex', { gained: 90 }), player('s', 'Sam', { gained: 300, guessed: true })] }));
    expect(get().talk.map((l) => l.kind)).toEqual(['drew', 'word']);
    expect(sent.map((m) => m.t)).toEqual(['start', 'choose']);
  });

  it('a hidden word is letters and gaps', () => {
    const { open, get } = draw();
    open(theirs({ hint: maskWord('ice cream', [0]) }));
    expect(get().letters).toEqual(['i', '_', '_', ' ', '_', '_', '_', '_', '_']);
  });

  it('shows my line at once and everybody else\'s when it comes', () => {
    const { session, sent, says, open, paths } = draw();
    open(theirs());
    session.mark({ t: 'stroke', s: piece(1) });
    expect(paths()).toEqual([]);
    says({ t: 'stroke', s: piece(7) });
    expect(paths()).toEqual(['M10 10L20 20']);
    says({ t: 'clear' }, mine());
    session.mark({ t: 'stroke', s: piece(1, 50) });
    expect(paths()).toEqual(['M50 10L60 20']);
    expect(sent).toEqual([{ t: 'stroke', s: piece(1, 50) }]);
  });

  it('undo takes a whole press back at once, redo puts it back, and the answers of the table change nothing', () => {
    const { session, says, open, paths, get } = draw();
    open(mine());
    const [a, b1, b2, c] = [piece(1), piece(2, 100), { ...piece(2, 110), p: [110, 20, 200, 200] }, piece(3, 300)];
    for (const s of [a, b1, b2]) session.mark({ t: 'stroke', s });
    const both = paths();
    session.mark({ t: 'undo' });
    expect(paths()).toEqual(['M10 10L20 20']);
    session.mark({ t: 'redo' });
    expect(paths()).toEqual(both);
    session.mark({ t: 'undo' });
    session.mark({ t: 'stroke', s: c });
    expect(get().mayRedo).toBe(false);
    const now = paths();
    // The three answers, late: what I drew after asking is not in them.
    for (const list of [[a], [a, b1, b2], [a]]) { says({ t: 'strokes', list }); expect(paths()).toEqual(now); }
    // Nothing is on its way any more: now the table's word counts.
    says({ t: 'strokes', list: [a] });
    expect(paths()).toEqual(['M10 10L20 20']);
  });

  it('many undos go out as slowly as the table answers, and nothing overtakes them', () => {
    const { session, sent, open } = draw();
    open(mine());
    for (let g = 1; g <= 5; g++) session.mark({ t: 'stroke', s: piece(g) });
    sent.length = 0;
    for (let i = 0; i < 5; i++) session.mark({ t: 'undo' });
    session.mark({ t: 'undo' });
    session.mark({ t: 'stroke', s: piece(9) });
    expect(sent.map((m) => m.t)).toEqual(['undo', 'undo', 'undo']);
    vi.advanceTimersByTime(10_000);
    expect(sent.filter((m) => m.t !== 'ping').map((m) => m.t)).toEqual(['undo', 'undo', 'undo', 'undo', 'undo', 'stroke']);
  });

  it('clear empties the paper for good', () => {
    const { session, open, paths, get } = draw();
    open(mine());
    session.mark({ t: 'stroke', s: piece(1) });
    session.mark({ t: 'clear' });
    expect([paths().length, get().mayUndo, get().mayRedo]).toEqual([0, false, false]);
  });

  it('coming back takes the whole drawing of the table', () => {
    const { session, says, open, paths, line } = draw();
    open(mine());
    session.mark({ t: 'stroke', s: piece(1) });
    session.mark({ t: 'undo' });
    line().onState('reconnecting');
    session.mark({ t: 'stroke', s: piece(2) });
    line().onState('open');
    says({ t: 'welcome', you: 'a', now: 500 }, { t: 'strokes', list: [piece(5, 70)] }, mine());
    expect(paths()).toEqual(['M70 10L80 20']);
  });

  it('guesses: a near one is marked as mine and near, a right one ends my guessing', () => {
    const { session, sent, says, open, get, cut } = draw();
    open(theirs());
    expect(session.guess('hous')).toBe(true);
    says({ t: 'close', text: 'hous' }, { t: 'guess', from: 'a', name: 'Alex', text: 'hous' }, { t: 'guess', from: 's', name: 'Sam', text: 'hous' });
    expect(get().talk.filter((l) => l.kind === 'guess').map((l) => [l.mine, l.close === true])).toEqual([[true, true], [false, false]]);
    says({ t: 'correct', from: 'a', name: 'Alex', points: 320, rank: 1 }, theirs({ players: [player('a', 'Alex', { guessed: true, score: 320 }), player('s', 'Sam')] }));
    expect([mayGuess(get()), session.guess('more')]).toEqual([false, false]);
    expect(get().talk.at(-1)).toMatchObject({ kind: 'right', mine: true, points: 320 });
    expect(sent).toHaveLength(1);
    says(theirs());
    cut();
    expect(session.guess('house')).toBe(false);
  });

  it('what somebody I blocked writes is left out; that they knew the word stays, and so do my own words', () => {
    const { says, open, get } = draw();
    open(theirs({ players: [player('a', 'Alex'), player('s', 'Sam'), player('r', 'Robin')] }));
    says({ t: 'guess', from: 's', name: 'Sam', text: 'rude' }, { t: 'guess', from: 'r', name: 'Robin', text: 'boat' }, { t: 'guess', from: 'a', name: 'Alex', text: 'barn' }, { t: 'correct', from: 's', name: 'Sam', points: 200, rank: 1 });
    const lines = (names: string[]) => heard(get().talk, new Set(names)).filter((l) => l.kind !== 'drew').map((l) => [l.kind, l.name]);
    expect(lines([])).toHaveLength(4);
    expect(lines(['Sam'])).toEqual([['guess', 'Robin'], ['guess', 'Alex'], ['right', 'Sam']]);
    // Somebody blocked has my name.
    expect(lines(['Alex'])).toHaveLength(4);
  });

  it('my right guess tells me the word, though the table does not', () => {
    const { session, says, open, get } = draw();
    open(theirs({ hint: maskWord('gold coins'), players: [player('a', 'Alex'), player('s', 'Sam'), player('r', 'Robin')] }));
    session.guess('silver');
    session.guess(' Gold  COINS ');
    says({ t: 'guess', from: 's', name: 'Sam', text: 'hm' }, { t: 'guess', from: 'a', name: 'Alex', text: 'silver' });
    expect(get().known).toBeNull();
    says({ t: 'correct', from: 'r', name: 'Robin', points: 200, rank: 1 });
    expect(get().known).toBeNull();
    says({ t: 'correct', from: 'a', name: 'Alex', points: 180, rank: 2 });
    expect(get().known).toBe('gold coins');
    says(theirs({ phase: 'reveal', word: 'gold coins' }), theirs({ phase: 'choose', round: 2 }));
    expect(get().known).toBeNull();
  });

  it('knows who draws next, if it saw every turn', () => {
    const { says, open, get } = draw();
    const all = [player('a', 'Alex'), player('s', 'Sam'), player('r', 'Robin')];
    const turn = (drawer: string, round: number, part: Partial<State> = {}) => (['choose', 'draw', 'reveal'] as const).map((phase) => mine({ phase, drawer, round, rounds: 1, players: all, ...part }));
    const next = () => { const n = nextDrawer(get()); return n === null || n === 'end' ? n : n.name; };
    open();
    says(...turn('a', 1));
    expect(next()).toBe('Sam');
    says(...turn('a', 1, { players: [all[0]!, player('s', 'Sam', { online: false }), all[2]!] }));
    expect(next()).toBe('Robin');
    says(...turn('s', 2), ...turn('r', 3));
    expect(next()).toBe('end');
    // To a number of points the turns go round until somebody has them.
    says(...turn('r', 3, { target: 500 }));
    expect(next()).toBe('Alex');
    says(...turn('r', 3, { target: 500, players: [player('a', 'Alex', { score: 510 }), ...all.slice(1)] }));
    expect(next()).toBe('end');
    const late = draw();
    late.open(mine({ phase: 'draw', drawer: 's', round: 2, players: all }));
    expect(nextDrawer(late.get())).toBeNull();
  });

  it('knows the time left by the table\'s clock, and asks when the table sleeps over it', () => {
    const { session, sent, says, line } = draw();
    line().onState('open');
    says({ t: 'welcome', you: 'a', now: 1_000_000 }, theirs({ endsAt: 1_080_000 }));
    vi.advanceTimersByTime(30_000);
    expect(session.left()).toBe(50_000);
    vi.advanceTimersByTime(50_500);
    expect(sent).toEqual([]);
    vi.advanceTimersByTime(2_000);
    expect(sent).toEqual([{ t: 'ping' }]);
    session.leave();
    vi.advanceTimersByTime(60_000);
    expect(sent).toHaveLength(1);
  });

  it('the hand feels my turn, a near guess and a right one', () => {
    const { says, open, get } = draw();
    open();
    const step = (...m: DrawServerMessage[]) => { const before = get(); says(...m); return feelOf(before, get()); };
    expect(step(mine({ phase: 'choose' }))).toBe('turn');
    expect(step(mine())).toBeNull();
    expect(step(theirs({ phase: 'reveal' }))).toBeNull();
    expect(step(theirs())).toBe('turn');
    expect(step({ t: 'close', text: 'hous' })).toBe('no');
    expect(step(theirs({ players: [player('a', 'Alex', { guessed: true }), player('s', 'Sam')] }))).toBe('won');
  });

  it('equal points share a place', () => {
    expect(standing([player('a', 'Alex', { score: 10 }), player('s', 'Sam', { score: 30 }), player('r', 'Robin', { score: 30 })]).map((s) => [s.player.name, s.place])).toEqual([['Sam', 1], ['Robin', 1], ['Alex', 3]]);
  });
});
