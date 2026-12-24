import {
  drawTargetEnd, normalizeGuess, type DrawEnd, type DrawErrorCode, type DrawLang, type DrawPhase, type DrawPlayer, type DrawRounds, type DrawServerMessage, type DrawTarget,
  type DrawTopic, type Stroke,
} from '@swm/shared/games/draw';
import type { Feel } from '../feel.ts';
import type { LineState } from '../line.ts';
import { createPaper, type Picture } from './paper.ts';

/** One line of the talk at the table. `drew` and `word` are the table's own. */
export interface TalkLine {
  key: number;
  kind: 'guess' | 'right' | 'drew' | 'word';
  /** Who, and whether that is me. */
  name: string;
  mine: boolean;
  text: string;
  points?: number;
  /** My guess was nearly the word. */
  close?: boolean;
  /** Only those who know the word see it. */
  secret?: boolean;
}

/** Draw & Guess as the screen sees it. Nothing here knows a phone. */
export interface DrawState {
  link: LineState;
  me: string | null;
  phase: DrawPhase;
  players: readonly DrawPlayer[];
  drawer: string | null;
  /** The word's letters, `_` for a hidden one, a space between two words. */
  letters: readonly string[];
  /** The word itself: for who draws, and for everybody when the turn is over. */
  word: string | null;
  /** My own right guess: the table does not send me the word before the turn is over. */
  known: string | null;
  /** Who has drawn so far, turn by turn, as far as I was there. */
  turns: readonly (string | null)[];
  /** The table's clock (`left` of the session turns it into time left). */
  endsAt: number | null;
  round: number;
  lang: DrawLang;
  rounds: DrawRounds;
  topic: DrawTopic;
  /** 0: the game ends after the rounds. */
  target: DrawTarget;
  end: DrawEnd | null;
  host: string | null;
  choices: readonly string[];
  picture: Picture;
  mayUndo: boolean;
  mayRedo: boolean;
  talk: readonly TalkLine[];
  /** My last guess was nearly it; `key` changes each time. */
  close: { key: number; text: string } | null;
  notice: { key: number; code: DrawErrorCode } | null;
}

/** What I do to my own drawing. The table answers none of it, or with the whole drawing. */
export type Mark = { t: 'stroke'; s: Stroke } | { t: 'undo' } | { t: 'redo' } | { t: 'clear' };

export interface DrawStore {
  get(): DrawState;
  receive(message: DrawServerMessage): void;
  link(link: LineState): void;
  /** My guess is on its way. */
  guessed(text: string): void;
  /** My own mark, seen at once. */
  mark(mark: Mark): void;
  subscribe(listener: () => void): () => void;
}

const TALK_MAX = 40;
/** The table keeps as many steps to put back. */
const REDO_MAX = 20;

export const playerOf = (state: Pick<DrawState, 'players'>, id: string | null) => state.players.find((p) => p.id === id) ?? null;
const running = (phase: DrawPhase) => phase === 'choose' || phase === 'draw' || phase === 'reveal';
/** A game goes on and I am in it: leaving asks first. */
export const playing = (state: DrawState): boolean => running(state.phase) && playerOf(state, state.me) !== null;
export const drawing = (state: DrawState): boolean => state.phase === 'draw' && state.me !== null && state.drawer === state.me;
export const mayGuess = (state: DrawState): boolean => state.phase === 'draw' && state.drawer !== state.me && playerOf(state, state.me)?.guessed === false;
export const online = (state: Pick<DrawState, 'players'>): number => state.players.filter((p) => p.online).length;

/** The talk without what these people wrote (I have blocked them). That they knew the word stays: the points come from it. */
export const heard = (talk: readonly TalkLine[], silent: ReadonlySet<string>): readonly TalkLine[] =>
  (silent.size === 0 ? talk : talk.filter((l) => l.kind !== 'guess' || l.mine || !silent.has(l.name)));

/** Best first; equal points share a place. */
export function standing(players: readonly DrawPlayer[]): { player: DrawPlayer; place: number }[] {
  const sorted = [...players].sort((a, b) => b.score - a.score);
  return sorted.map((player) => ({ player, place: sorted.findIndex((p) => p.score === player.score) + 1 }));
}

/** Who draws after this turn, by the table's own rule; 'end': the game is over then. `null`: I was not here all the time, so I cannot know. */
export function nextDrawer(state: Pick<DrawState, 'players' | 'drawer' | 'turns' | 'round' | 'rounds' | 'target'>): DrawPlayer | 'end' | null {
  const { players, target, rounds, round, turns } = state;
  const from = players.findIndex((p) => p.id === state.drawer);
  if (from < 0 || (!target && turns.length !== round)) return null;
  if (drawTargetEnd(players.map((p) => p.score), target, round)) return 'end';
  const drew = (p: DrawPlayer) => turns.filter((id) => id === p.id).length;
  const order = [...players.slice(from + 1), ...players.slice(0, from + 1)];
  return order.find((p) => p.online && (target > 0 || drew(p) < rounds)) ?? 'end';
}

/** What a new state means for the hand. */
export function feelOf(before: DrawState, after: DrawState): Feel | null {
  if (after.close && after.close.key !== before.close?.key) return 'no';
  const knew = playerOf(before, before.me)?.guessed;
  if (after.phase === 'draw' && !knew && playerOf(after, after.me)?.guessed) return 'won';
  if (after.phase !== before.phase) {
    if (after.phase === 'choose' && after.drawer === after.me) return 'turn';
    if (after.phase === 'draw' && mayGuess(after)) return 'turn';
    if (after.phase === 'over' && standing(after.players).some((s) => s.place === 1 && s.player.id === after.me)) return 'won';
  }
  return null;
}

/** "_ _ a _   _ _": every second sign is only the gap. */
const lettersOf = (hint: string) => [...hint].filter((_, i) => i % 2 === 0);

export function createDrawStore(lang: DrawLang): DrawStore {
  const paper = createPaper();
  let undone: Stroke[][] = [];
  /** So many answers with a whole drawing are still to come, and what I have drawn since I asked last. */
  let asked = 0;
  let since: Stroke[] = [];
  let count = 0;
  /** My guesses the table has not answered yet, the oldest first. */
  let sent: string[] = [];
  let state: DrawState = {
    link: 'connecting', me: null, phase: 'lobby', players: [], drawer: null, letters: [], word: null, known: null, turns: [], endsAt: null, round: 0, lang, rounds: 2, topic: 'mix', target: 0, end: null,
    host: null, choices: [], picture: paper.picture(), mayUndo: false, mayRedo: false, talk: [], close: null, notice: null,
  };
  const listeners = new Set<() => void>();
  const change = (part: Partial<DrawState>) => {
    state = { ...state, ...part };
    for (const listener of [...listeners]) listener();
  };
  const drawn = (): Partial<DrawState> => ({ picture: paper.picture(), mayUndo: paper.strokes().length > 0, mayRedo: undone.length > 0 });
  const said = (line: Omit<TalkLine, 'key'>) => ({ talk: [...state.talk, { ...line, key: ++count }].slice(-TALK_MAX) });

  function fresh(strokes: readonly Stroke[]): Partial<DrawState> {
    paper.set(strokes);
    undone = [];
    asked = 0;
    since = [];
    return drawn();
  }

  /** The whole drawing from the table. Mine may be ahead of it: then the last answer counts, and what I drew after asking. */
  function whole(list: readonly Stroke[]): Partial<DrawState> {
    if (!drawing(state) || asked === 0) return fresh(list);
    if (--asked > 0) return {};
    paper.set([...list, ...since]);
    return drawn();
  }

  function took(m: Extract<DrawServerMessage, { t: 'state' }>): Partial<DrawState> {
    const before = state;
    const next: Partial<DrawState> = {
      phase: m.phase, players: m.players, drawer: m.drawer, letters: lettersOf(m.hint), word: m.word ?? null, endsAt: m.endsAt, round: m.round, lang: m.lang, rounds: m.rounds,
      topic: m.topic ?? 'mix', target: m.target ?? 0, end: m.end ?? null, host: m.host,
    };
    if (m.phase !== 'choose') next.choices = [];
    if (m.phase !== 'draw') { next.known = null; sent = []; }
    if (m.phase === 'lobby' || m.phase === 'over') next.turns = [];
    else if (m.round !== before.round || before.turns.length === 0) next.turns = [...(m.round === 1 ? [] : before.turns), m.drawer];
    if (m.phase === before.phase) return next;
    const drawer = playerOf(m, m.drawer);
    const who = { name: drawer?.name ?? '', mine: m.drawer === before.me };
    if (m.phase === 'draw') Object.assign(next, said({ kind: 'drew', ...who, text: '' }), { close: null });
    if (m.phase === 'reveal' && m.word) Object.assign(next, said({ kind: 'word', ...who, text: m.word }));
    return next;
  }

  /** The table's own rule for my drawing (server `apply`), so mine and everybody else's stay the same. */
  function apply(mark: Mark): void {
    if (mark.t === 'stroke') {
      paper.add(mark.s);
      if (asked > 0) since.push(mark.s);
      undone = [];
    } else if (mark.t === 'clear') {
      paper.set([]);
      undone = [];
      asked = 0;
      since = [];
    } else {
      const list = paper.strokes();
      if (mark.t === 'undo') {
        const { g } = list.at(-1) ?? {};
        let from = list.length - 1;
        while (g !== undefined && from > 0 && list[from - 1]!.g === g) from--;
        undone = [...undone, list.slice(from)].slice(-REDO_MAX);
        paper.set(list.slice(0, from));
      } else paper.set([...list, ...undone.pop()!]);
      asked++;
      since = [];
    }
  }

  return {
    get: () => state,
    receive(m) {
      switch (m.t) {
        case 'welcome': return change({ me: m.you });
        case 'state': return change(took(m));
        case 'choices': return change({ choices: m.words });
        case 'stroke': paper.add(m.s); return change(drawn());
        case 'strokes': return change(whole(m.list));
        case 'clear': return change(fresh([]));
        case 'guess': {
          const mine = m.from === state.me;
          if (mine) sent.shift();
          return change(said({ kind: 'guess', name: m.name, mine, text: m.text, ...(m.secret ? { secret: true } : {}), ...(mine && state.close?.text === m.text ? { close: true } : {}) }));
        }
        case 'correct': {
          const mine = m.from === state.me;
          return change({ ...said({ kind: 'right', name: m.name, mine, text: '', points: m.points }), ...(mine ? { known: sent[0] ?? null } : {}) });
        }
        case 'close': return change({ close: { key: ++count, text: m.text } });
        case 'error': sent.shift(); return change({ notice: { key: ++count, code: m.code } });
        // Whatever a newer table says.
        default: return;
      }
    },
    link(link) {
      if (link === state.link) return;
      // A new line begins with the whole drawing; nothing asked on the old one is answered any more.
      asked = 0;
      since = [];
      sent = [];
      change({ link });
    },
    guessed(text) { sent.push(normalizeGuess(text, state.lang)); },
    mark(mark) {
      if ((mark.t === 'undo' && !state.mayUndo) || (mark.t === 'redo' && !state.mayRedo)) return;
      apply(mark);
      change(drawn());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
