import { DUEL_MAX_SEATS, type DuelPlayer, type DuelServerMessage } from '@swm/shared/games/duel';
import { ALPHABET, letters, WORD_LENGTH, type Mark } from '@swm/shared/games/five-frames';
import type { LineState } from '../line.ts';

export type DuelTable = Extract<DuelServerMessage, { t: 'state' }>;

/** A duel as the screen sees it: the table's own words, and what this phone knows more: the word I am writing. */
export interface DuelState {
  link: LineState;
  me: string | null;
  /** `null` until the table has answered. */
  table: DuelTable | null;
  /** The letters of the row I am in. */
  typed: string;
  /** They are on their way to the table. */
  sent: boolean;
  /** When the game's time is over, by this phone's clock; `null`: no limit. */
  endsAt: number | null;
  /** Why my last word did not count; `key` changes each time. Gone with the next letter. */
  no: { key: number; code: string; letter?: string; at?: number } | null;
}

export interface DuelStore {
  get(): DuelState;
  receive(message: DuelServerMessage): void;
  link(link: LineState): void;
  type(letter: string): void;
  back(): void;
  sent(): void;
  refuse(code: string): void;
  subscribe(listener: () => void): () => void;
}

export const myself = ({ table }: DuelState): DuelPlayer | null => (table && table.seat >= 0 ? table.players[table.seat] ?? null : null);
export const finished = (player: DuelPlayer): boolean => player.solved || player.out;
export const seated = ({ table }: DuelState): DuelPlayer[] => (table?.players ?? []).filter((p): p is DuelPlayer => p !== null);
export const rivals = (state: DuelState): DuelPlayer[] => (state.table?.players ?? []).filter((p, i): p is DuelPlayer => p !== null && i !== state.table!.seat);
/** Leaving now gives up a running game. */
export const playing = (state: DuelState): boolean => state.table?.phase === 'play' && myself(state) !== null;
/** The game goes on and I still have a row to fill. */
export function writing(state: DuelState): boolean {
  const me = myself(state);
  return state.table?.phase === 'play' && me !== null && !finished(me);
}
export const mayType = (state: DuelState): boolean => state.link === 'open' && writing(state) && !state.sent;
/** Between two matches everybody who sits may choose how it is played. */
export const maySet = (state: DuelState): boolean => state.table !== null && state.table.phase !== 'play' && state.table.match.over && myself(state) !== null;
/** I watch, and between two games a seat can be had: a new one, an empty one, or that of somebody who has gone. */
export const maySit = ({ table }: DuelState): boolean =>
  table !== null && table.seat < 0 && table.phase !== 'play' && (table.players.length < DUEL_MAX_SEATS || table.players.some((p) => p === null || !p.online));
export const notReady = (state: DuelState): DuelPlayer[] => seated(state).filter((p) => !p.ready);

const RANK: Record<Mark, number> = { miss: 0, near: 1, hit: 2 };
/** The best mark every letter has had on my board: what its key wears. */
export function keyMarks(state: DuelState): Map<string, Mark> {
  const best = new Map<string, Mark>();
  const me = myself(state);
  me?.words?.forEach((word, row) => letters(word).forEach((letter, i) => {
    const mark = me.marks[row]?.[i];
    const before = best.get(letter);
    if (mark && (before === undefined || RANK[mark] > RANK[before])) best.set(letter, mark);
  }));
  return best;
}

/** What a new state means for the hand and the ear. */
export type Moment = 'start' | 'row' | 'rival' | 'found' | 'out' | 'won' | 'lost';
export function momentOf(before: DuelState, after: DuelState): Moment | null {
  const [a, b] = [before.table, after.table];
  if (!a || !b) return null;
  if (b.phase === 'play' && (a.phase !== 'play' || a.round !== b.round)) return 'start';
  if (b.phase === 'over' && a.phase === 'play') return b.winner !== null && b.winner === b.seat ? 'won' : 'lost';
  if (b.phase !== 'play') return null;
  const [was, is] = [myself(before), myself(after)];
  if (was && is && !finished(was) && finished(is)) return is.solved ? 'found' : 'out';
  if (was && is && is.marks.length > was.marks.length) return 'row';
  const rows = (state: DuelState) => rivals(state).reduce((sum, p) => sum + p.marks.length, 0);
  return rows(after) > rows(before) ? 'rival' : null;
}

/** The table's "no" that concern the word itself or come too late for it. The rest would tell a person nothing. */
const SAID: readonly string[] = ['short', 'letters', 'unknown', 'repeat', 'hard', 'over', 'time', 'rate'];

export function createDuelStore(now: () => number): DuelStore {
  let state: DuelState = { link: 'connecting', me: null, table: null, typed: '', sent: false, endsAt: null, no: null };
  let count = 0;
  const listeners = new Set<() => void>();
  const change = (part: Partial<DuelState>) => {
    state = { ...state, ...part };
    for (const listener of [...listeners]) listener();
  };

  function told(table: DuelTable) {
    const same = state.table?.round === table.round && state.table.phase === table.phase;
    const part: Partial<DuelState> = { table };
    if (table.phase !== 'play' || table.left === undefined) part.endsAt = null;
    else {
      // A message is always late, so the earliest end it speaks of is the truest. Without a limit it is somebody's minute: a word gives a new one.
      const ends = now() + table.left;
      part.endsAt = same && state.endsAt !== null && table.time > 0 ? Math.min(state.endsAt, ends) : ends;
    }
    const judged = state.typed !== '' && table.seat >= 0 && table.players[table.seat]?.words?.includes(state.typed);
    if (!same || judged) Object.assign(part, { typed: '', sent: false, ...(same ? {} : { no: null }) });
    change(part);
  }

  return {
    get: () => state,
    receive(m) {
      switch (m.t) {
        // Whether a guess that was on its way has arrived says the next state.
        case 'welcome': return change({ me: m.you, sent: false });
        case 'state': return told(m);
        case 'error':
          return change({ sent: false, ...(SAID.includes(m.code) ? { no: { key: ++count, code: m.code, ...(m.letter !== undefined ? { letter: m.letter } : {}), ...(m.at !== undefined ? { at: m.at } : {}) } } : {}) });
        // The clock's answers, and whatever a newer table says.
        default: return;
      }
    },
    link(link) { if (link !== state.link) change({ link }); },
    type(letter) {
      if (!mayType(state) || letters(state.typed).length >= WORD_LENGTH || !ALPHABET[state.table!.lang].includes(letter)) return;
      change({ typed: state.typed + letter, no: null });
    },
    back() { if (mayType(state) && (state.typed || state.no)) change({ typed: letters(state.typed).slice(0, -1).join(''), no: null }); },
    sent() { change({ sent: true, no: null }); },
    refuse(code) { change({ no: { key: ++count, code } }); },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
