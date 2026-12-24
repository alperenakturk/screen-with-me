import type { BoardState, Mark } from '@swm/shared/games/board';
import type { GameErrorCode, GameKind, GamePerson, GameScore, GameServerMessage } from '@swm/shared/games/protocol';
import type { LineState } from '../line.ts';

/** A table for two as the screen sees it: the server's messages in, one readable state out. Nothing here knows a phone. */
export interface MatchState {
  link: LineState;
  /** Who I am at this table; new with every connection. */
  me: string | null;
  kind: GameKind;
  /** `null` until the table has answered. */
  game: BoardState | null;
  /** X, then O. */
  seats: readonly [GamePerson | null, GamePerson | null];
  watchers: readonly GamePerson[];
  score: GameScore;
  /** The first move is made. */
  started: boolean;
  /** Somebody has picked the board (a table opened on the website begins at its shelf). */
  chosen: boolean;
  /** My move, shown before the table has said yes. */
  ahead: boolean;
  reacts: readonly { key: number; from: GamePerson; emoji: string }[];
  /** The table's last "no"; `key` changes each time. */
  notice: { key: number; code: GameErrorCode } | null;
}

export interface MatchStore {
  get(): MatchState;
  receive(message: GameServerMessage): void;
  link(link: LineState): void;
  /** Shows my move at once; the table's answer replaces it. */
  ahead(game: BoardState): void;
  subscribe(listener: () => void): () => void;
}

const REACTS_MAX = 6;
export const MARKS: readonly [Mark, Mark] = ['X', 'O'];

/** Which side I play, `null` = I watch. */
export function sideOf(state: Pick<MatchState, 'me' | 'seats'>): Mark | null {
  const seat = state.me === null ? -1 : state.seats.findIndex((s) => s?.id === state.me);
  return MARKS[seat] ?? null;
}
export const personOn = (state: Pick<MatchState, 'seats'>, side: Mark) => state.seats[side === 'X' ? 0 : 1];
/** The side drawn at the bottom: mine; for a watcher X. */
export const bottomSide = (state: Pick<MatchState, 'me' | 'seats'>): Mark => sideOf(state) ?? 'X';

/** It is my move and both sides have somebody. */
export function canPlay(state: MatchState): boolean {
  const side = sideOf(state);
  return state.link === 'open' && !state.ahead && side !== null && state.game !== null && state.game.winner === null && state.game.turn === side && state.seats.every((s) => s !== null);
}
/** A seat somebody watching may take: empty, or its owner has gone. */
export function freeSeat(state: MatchState): 0 | 1 | null {
  if (state.link !== 'open' || sideOf(state) !== null) return null;
  const at = state.seats.findIndex((s) => s === null || (!s.online && !s.bot));
  return at === 0 || at === 1 ? at : null;
}

/** What a new state means for the hand and the ear. `landed`: a piece of the other side came down. */
export type Moment = 'turn' | 'landed' | 'won' | 'lost' | 'drawn' | 'over' | 'begins';
export function momentOf(before: MatchState, after: MatchState): Moment | null {
  if (!before.game || !after.game || before.kind !== after.kind) return null;
  const side = sideOf(after);
  if (after.game.winner !== null) {
    if (before.game.winner !== null) return null;
    return after.game.winner === 'draw' ? 'drawn' : side === null ? 'over' : after.game.winner === side ? 'won' : 'lost';
  }
  if (before.game.winner !== null) return 'begins';
  if (after.game === before.game) return null;
  const mine = side !== null && after.game.turn === side && after.seats.every((s) => s !== null);
  const wasMine = side !== null && before.game.turn === side && before.seats.every((s) => s !== null);
  if (mine && !wasMine) return 'turn';
  return after.game.turn !== before.game.turn && before.game.turn !== side ? 'landed' : null;
}

export function createMatchStore(kind: GameKind): MatchStore {
  let state: MatchState = {
    link: 'connecting', me: null, kind, game: null, seats: [null, null], watchers: [], score: { X: 0, O: 0, draw: 0 }, started: false, chosen: false, ahead: false,
    reacts: [], notice: null,
  };
  let count = 0;
  const listeners = new Set<() => void>();
  const change = (part: Partial<MatchState>) => {
    state = { ...state, ...part };
    for (const listener of [...listeners]) listener();
  };
  /** The table's last own word, to go back to when it refuses my move. */
  let told: BoardState | null = null;
  const back = (): Partial<MatchState> => (state.ahead ? { game: told, ahead: false } : {});

  return {
    get: () => state,
    receive(m) {
      switch (m.t) {
        case 'welcome': return change({ me: m.you });
        case 'state':
          told = m.game;
          return change({
            kind: m.kind, game: m.game, seats: m.seats, watchers: m.watchers, score: m.score, started: m.started === true, chosen: m.classics !== true || m.chosen === true, ahead: false,
          });
        case 'react': return change({ reacts: [...state.reacts, { key: ++count, from: m.from, emoji: m.emoji }].slice(-REACTS_MAX) });
        case 'error': return change({ ...back(), notice: { key: ++count, code: m.code } });
        // Whatever a newer table says.
        default: return;
      }
    },
    link(link) { if (link !== state.link) change({ link, ...back() }); },
    ahead(game) { change({ game, ahead: true }); },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
