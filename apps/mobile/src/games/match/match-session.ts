import { ROLL } from '@swm/shared/games/backgammon';
import { TABLE_CLOCK_EVERY } from '@swm/shared/keepalive';
import { GAME_PROTOCOL_VERSION, GAME_RULES, type BotLevel, type GameClientMessage, type GameEmoji, type GameKind, type GameServerMessage } from '@swm/shared/games/protocol';
import type { Avatar } from '@swm/shared/protocol';
import { createLine, type Line, type LineOptions } from '../line.ts';
import { canPlay, createMatchStore, freeSeat, sideOf, type MatchStore } from './match-store.ts';

/** Who sits down, and where the table is. */
export interface Seat {
  origin: string;
  table: string;
  name: string;
  avatar: Avatar;
  /** This phone's id for the room (core/identity.ts): the table keeps my seat by it. */
  cid: string;
}

export interface MatchOptions extends Seat {
  kind: GameKind;
  /** One table for all boards (`classics`); the old tables of the site hold one board only. */
  shelf: boolean;
  /** I opened this table: put this board on it, and Stub on the other seat if asked. */
  begin?: { bot?: BotLevel };
  connect?(options: LineOptions<GameClientMessage, GameServerMessage>): Line<GameClientMessage>;
}

export interface MatchSession {
  store: MatchStore;
  /** `false`: not my turn, not allowed, or no line. The board has not changed. */
  play(move: number): boolean;
  again(): void;
  /** Another board on this table; `end`: also in the middle of a game (ask first). */
  change(kind: GameKind, end?: boolean): void;
  bot(level: 0 | BotLevel): void;
  sit(): void;
  stand(): void;
  react(emoji: GameEmoji): void;
  away(on: boolean): void;
  retry(): void;
  leave(): void;
}

export function createMatch(options: MatchOptions): MatchSession {
  const { name, avatar, cid, shelf } = options;
  const store = createMatchStore(options.kind);
  let begin = options.begin;
  const line = (options.connect ?? createLine<GameClientMessage, GameServerMessage>)({
    origin: options.origin, path: 'games', table: options.table, clockEvery: TABLE_CLOCK_EVERY,
    // Coming back, the board on the table counts, not the one I asked for first.
    hello: () => ({ t: 'hello', v: GAME_PROTOCOL_VERSION, game: store.get().kind, name, avatar, cid, ...(shelf ? { classics: true } : {}) }),
    onState: (state) => store.link(state),
    onMessage(message) {
      store.receive(message);
      if (message.t !== 'state' || !begin || sideOf(store.get()) === null) return;
      const { bot } = begin;
      begin = undefined;
      if (shelf) line.send({ t: 'switch', game: options.kind });
      if (bot) line.send({ t: 'bot', level: bot });
    },
  });
  line.connect();

  return {
    store,
    play(move) {
      const state = store.get();
      const side = sideOf(state);
      if (!canPlay(state) || !side || !state.game) return false;
      // Only the table rolls dice.
      if (state.kind === 'backgammon' && move === ROLL) return line.send({ t: 'move', cell: move });
      const next = GAME_RULES[state.kind].play(state.game, side, move);
      if (!next || !line.send({ t: 'move', cell: move })) return false;
      store.ahead(next);
      return true;
    },
    again: () => void line.send({ t: 'rematch' }),
    change: (kind, end) => void line.send({ t: 'switch', game: kind, ...(end ? { end: true } : {}) }),
    bot: (level) => void line.send({ t: 'bot', level }),
    sit() {
      const seat = freeSeat(store.get());
      if (seat !== null) line.send({ t: 'sit', seat });
    },
    stand: () => void line.send({ t: 'stand' }),
    react: (emoji) => void line.send({ t: 'react', emoji }),
    away: (on) => line.away(on),
    retry: () => line.retry(),
    leave: () => line.close(),
  };
}
