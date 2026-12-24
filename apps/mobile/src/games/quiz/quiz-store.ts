import { QUIZ_ROUND_QUESTIONS, tournamentOrder, type QuizErrorCode, type QuizJoker, type QuizPlayer, type QuizServerMessage } from '@swm/shared/games/quiz';
import type { LineState } from '../line.ts';

export type QuizTable = Extract<QuizServerMessage, { t: 'state' }>;

/** A quiz as the screen sees it: the table's own words, and what this phone knows more: my answer, what my jokers did. */
export interface QuizState {
  link: LineState;
  /** Who I am at this table. */
  me: string | null;
  /** `null` until the table has answered. */
  table: QuizTable | null;
  /** What I answered to question `n`; shown before the table has it. */
  mine: { n: number; pick?: number; num?: number } | null;
  /** Fifty-fifty: these two are gone. */
  hidden: { n: number; hide: readonly number[] } | null;
  /** Second chance: this one was wrong, one more try. */
  missed: { n: number; pick: number } | null;
  /** The joker I played on question `n`: one a question. */
  joked: { n: number; kind: QuizJoker } | null;
  /** The table's last "no"; `key` changes each time. */
  notice: { key: number; code: QuizErrorCode } | null;
}

export interface QuizStore {
  get(): QuizState;
  receive(message: QuizServerMessage): void;
  link(link: LineState): void;
  mine(answer: { pick?: number; num?: number }): void;
  joked(kind: QuizJoker): void;
  subscribe(listener: () => void): () => void;
}

export const myself = (state: QuizState): QuizPlayer | null => state.table?.players.find((p) => p.id === state.me) ?? null;
export const isHost = (state: QuizState): boolean => state.me !== null && state.table?.host === state.me;
/** Leaving now takes me out of a running game. */
export const playing = ({ table }: QuizState): boolean => table !== null && table.phase !== 'lobby' && table.phase !== 'over';
/** The table wants two people who are there. */
export const enough = ({ table }: QuizState): boolean => (table?.players.filter((p) => p.online).length ?? 0) >= 2;

export function canAnswer(state: QuizState): boolean {
  const { table, mine, link } = state;
  const me = myself(state);
  return link === 'open' && table?.phase === 'question' && me !== null && !me.answered && mine?.n !== table.n;
}

/** Each joker once a game, one a question, none on a guess. Double also after my answer, until the right one is shown. */
export function mayJoke(state: QuizState, kind: QuizJoker): boolean {
  const { table, joked, missed, link } = state;
  const me = myself(state);
  if (link !== 'open' || table?.phase !== 'question' || table.guess || !me || me.jokers?.includes(kind)) return false;
  if (joked?.n === table.n || missed?.n === table.n) return false;
  return canAnswer(state) ? kind !== 'fifty' || table.options?.length === 4 : kind === 'double';
}

/** `faded`: not chosen, and nothing to choose any more. `missed`: my first try of a second chance. */
export type AnswerLook = 'free' | 'hidden' | 'missed' | 'mine' | 'faded' | 'right' | 'wrong';
export interface Answer {
  text: string;
  look: AnswerLook;
  /** In the reveal: who took it. */
  people: readonly QuizPlayer[];
}

export function answersOf(state: QuizState): Answer[] {
  const { table, mine, hidden, missed } = state;
  if (!table?.options) return [];
  const { n, phase, correct, players } = table;
  const shown = phase === 'reveal';
  const picked = myself(state)?.pick ?? (mine?.n === n ? mine.pick : undefined);
  const free = phase === 'question' && !myself(state)?.answered && mine?.n !== n;
  return table.options.map((text, i) => {
    const look: AnswerLook = shown
      ? i === correct ? 'right' : i === picked ? 'wrong' : 'faded'
      : i === picked ? 'mine' : hidden?.n === n && hidden.hide.includes(i) ? 'hidden' : missed?.n === n && missed.pick === i ? 'missed' : free ? 'free' : 'faded';
    return { text, look, people: shown ? players.filter((p) => p.pick === i && p.guess === undefined) : [] };
  });
}

/** In the reveal of a guess: everyone from the closest to the farthest, then those who said nothing. */
export function guessesOf({ table }: QuizState): { player: QuizPlayer; off: number | null }[] {
  if (table?.value === undefined) return [];
  const { value } = table;
  const off = (p: QuizPlayer) => (p.guess === undefined ? null : Math.round(Math.abs(p.guess - value) * 100) / 100);
  return table.players
    .map((player) => ({ player, off: off(player) }))
    .sort((a, b) => (a.off === null ? 1 : 0) - (b.off === null ? 1 : 0) || (a.player.rank ?? 99) - (b.player.rank ?? 99) || (a.off ?? 0) - (b.off ?? 0));
}

export function standing({ table }: QuizState): { player: QuizPlayer; place: number }[] {
  if (!table) return [];
  const tournament = table.mode === 'tournament';
  const players = tournament ? tournamentOrder(table.players, table.win ?? 'points') : [...table.players].sort((a, b) => b.score - a.score);
  const equal = (a: QuizPlayer, b: QuizPlayer) => a.score === b.score && (!tournament || (a.wins ?? 0) === (b.wins ?? 0));
  const places: { player: QuizPlayer; place: number }[] = [];
  for (const player of players) {
    const before = places.at(-1);
    places.push({ player, place: before && equal(before.player, player) ? before.place : places.length + 1 });
  }
  return places;
}

/** What the table goes on with after this reveal. */
export function comesNext({ n, total, round = 0, rounds = 0, finale }: QuizTable): 'question' | 'topic' | 'final' | 'result' {
  if (n >= total) return 'result';
  if (!rounds || finale || n % QUIZ_ROUND_QUESTIONS !== 0) return 'question';
  return round === rounds - 1 ? 'final' : 'topic';
}

/** What a new state means for the hand and the ear. */
export type Moment = 'asked' | 'right' | 'wrong' | 'mypick' | 'over' | 'again';
export function momentOf(before: QuizState, after: QuizState): Moment | null {
  if (before.missed !== after.missed && after.missed) return 'again';
  const [a, b] = [before.table, after.table];
  if (!a || !b) return null;
  if (b.phase === 'pick' && b.picker === after.me && (a.phase !== 'pick' || a.round !== b.round)) return 'mypick';
  if (b.phase === 'question' && (a.phase !== 'question' || a.n !== b.n)) return 'asked';
  if (b.phase === 'reveal' && a.phase !== 'reveal') return (myself(after)?.gained ?? 0) > 0 ? 'right' : 'wrong';
  return b.phase === 'over' && a.phase !== 'over' ? 'over' : null;
}

export function createQuizStore(): QuizStore {
  let state: QuizState = { link: 'connecting', me: null, table: null, mine: null, hidden: null, missed: null, joked: null, notice: null };
  let count = 0;
  /** A new line: whether my answer arrived on the old one says the next state. */
  let unsure = false;
  const listeners = new Set<() => void>();
  const change = (part: Partial<QuizState>) => {
    state = { ...state, ...part };
    for (const listener of [...listeners]) listener();
  };

  function told(table: QuizTable) {
    const part: Partial<QuizState> = { table };
    const now = table.players.find((p) => p.id === state.me);
    if (unsure && !now?.answered && state.mine?.n === table.n) part.mine = null;
    // A new game counts from 1 again: nothing of the last one may match.
    if (table.phase === 'lobby' || table.phase === 'over') Object.assign(part, { mine: null, hidden: null, missed: null, joked: null });
    unsure = false;
    change(part);
  }

  return {
    get: () => state,
    receive(m) {
      switch (m.t) {
        case 'welcome':
          unsure = true;
          return change({ me: m.you });
        case 'state': return told(m);
        case 'fifty': return change({ hidden: { n: m.n, hide: m.hide }, joked: { n: m.n, kind: 'fifty' } });
        case 'again': return change({ mine: null, missed: { n: m.n, pick: m.wrong ?? -1 } });
        case 'error': return change({ notice: { key: ++count, code: m.code } });
        // The clock's answers, and whatever a newer table says.
        default: return;
      }
    },
    link(link) { if (link !== state.link) change({ link }); },
    mine(answer) { if (state.table) change({ mine: { n: state.table.n, ...answer } }); },
    joked(kind) { if (state.table) change({ joked: { n: state.table.n, kind } }); },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
