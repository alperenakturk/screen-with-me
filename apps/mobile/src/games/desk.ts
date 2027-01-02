import { DRAW_MAX_PLAYERS } from '@swm/shared/games/draw';
import { DUEL_MAX_SEATS } from '@swm/shared/games/duel';
import type { BotLevel, GameKind } from '@swm/shared/games/protocol';
import { QUIZ_MAX_PLAYERS } from '@swm/shared/games/quiz';
import { SEA_MAX_SEATS } from '@swm/shared/games/sea';
import type { Avatar, ClientMessage, Member, RoomGame, RoomGameKind } from '@swm/shared/protocol';
import type { RoomState } from '../core/room-store.ts';
import { createSilent } from '@swm/shared/silent';
import type { DrawSession } from './draw/draw-session.ts';
import type { DuelSession } from './duel/duel-session.ts';
import type { MatchSession } from './match/match-session.ts';
import type { QuizSession } from './quiz/quiz-session.ts';
import type { SeaSession } from './sea/sea-session.ts';
import type { Solo, SoloGame } from './solo/solo.ts';

/** What somebody can pick: a board (they all share one kind of table), or a game with a table of its own. */
export type Pick = GameKind | OwnTable;
type OwnTable = 'draw' | 'quiz' | 'duel' | 'sea';
const OWN: readonly string[] = ['draw', 'quiz', 'duel', 'sea'] satisfies OwnTable[];
export const isBoard = (game: Pick): game is GameKind => !OWN.includes(game);
/** The computer can take the other seat. */
export const hasBot = (game: Pick): boolean => isBoard(game) || game === 'sea';
export interface Start { game: Pick; bot?: BotLevel }

/** The table I am at. It lives here, outside the screens: going back to the room does not get me up from it. */
export type Table = { readonly id: string; readonly kind: RoomGameKind } & (
  | { readonly what: 'match'; readonly session: MatchSession }
  | { readonly what: 'draw'; readonly session: DrawSession }
  | { readonly what: 'quiz'; readonly session: QuizSession }
  | { readonly what: 'duel'; readonly session: DuelSession }
  | { readonly what: 'sea'; readonly session: SeaSession });

export interface DeskState {
  table: Table | null;
  /** A game I play alone. It is only ever in front: closing it loses nothing. A table may wait behind it. */
  solo: Solo | null;
  /** The table, or a game alone, fills the window; else the room does and the table waits behind it. */
  front: boolean;
  /** The room has been asked for a table and has not answered yet. */
  opening: boolean;
  /** A table I was at is gone, or the room did not give me one; `key` changes each time. */
  news: { key: number; what: 'closed' | 'full' | 'own' | 'failed' } | null;
  /** The names under which a table may know the people I have blocked: what they write there is left out. */
  silent: ReadonlySet<string>;
}

export interface Desk {
  get(): DeskState;
  subscribe(listener: () => void): () => void;
  start(start: Start): void;
  join(table: RoomGame): void;
  /** Opens a game for me alone. Nobody hears of it. */
  alone(game: SoloGame): void;
  /** Back to the room; the game goes on behind it. */
  back(): void;
  front(): void;
  /** Gets up. A table I opened and nobody else is at is cleared away. */
  leave(): void;
  /** Closes a table for everybody who is at it (`mayShut`). */
  shut(id: string): void;
  /** The phone is locked, or back. */
  away(on: boolean): void;
  /** The room itself was left. */
  close(): void;
}

export interface Who { name: string; avatar: Avatar; cid: string }
/** The part of the room's session the desk uses. */
export interface Room {
  store: { get(): RoomState & { blocked?: readonly string[] }; subscribe(listener: () => void): () => void };
  send(message: ClientMessage): boolean;
}
export interface DeskOptions {
  room: Room;
  /** Sits down at a table; `begin`: I have just opened it. */
  sit(table: RoomGame, begin?: Start): Table;
  /** Opens a game alone. */
  play(game: SoloGame): Solo;
}

/** Kinds of tables this app can show. The others stay on the website. */
export const PLAYED: readonly RoomGameKind[] = ['classics', 'xox', 'four', 'draw', 'quiz', 'duel', 'sea'];
export const canSit = (table: RoomGame): boolean => PLAYED.includes(table.kind);
const SEATS: Partial<Record<RoomGameKind, number>> = { draw: DRAW_MAX_PLAYERS, quiz: QUIZ_MAX_PLAYERS, duel: DUEL_MAX_SEATS, sea: SEA_MAX_SEATS };
/** Everybody who can play there is there already: whoever comes now watches. */
export const isFull = (table: RoomGame, people: readonly Member[]): boolean => people.length >= (SEATS[table.kind] ?? 2);
/** The server asks the same: the host, or whoever opened it. */
export const mayShut = (table: RoomGame, { me, hostId }: { me: string | null; hostId: string | null }): boolean => me !== null && (me === hostId || me === table.by.id);
export const tableKind = (game: Pick): RoomGameKind => (isBoard(game) ? 'classics' : game);
export const peopleAt = (members: readonly Member[], table: string): Member[] => members.filter((m) => m.table === table);

/** A table the room does not answer for within this time is not coming. */
const OPEN_MS = 6000;
const NO: Partial<Record<string, 'full' | 'own'>> = { tables_full: 'full', table_own: 'own' };

export function createDesk({ room, sit, play }: DeskOptions): Desk {
  let state: DeskState = { table: null, solo: null, front: false, opening: false, news: null, silent: new Set() };
  const silentOf = createSilent();
  let wanted: { start: Start; known: ReadonlySet<string>; notice: number | undefined; timer: ReturnType<typeof setTimeout> } | null = null;
  let news = 0;
  /** The room knows where I sit; said again after every new connection. */
  let said: string | null = null;
  let up = false;
  const listeners = new Set<() => void>();
  const change = (part: Partial<DeskState>) => {
    state = { ...state, ...part };
    for (const listener of [...listeners]) listener();
  };
  const tell = (what: NonNullable<DeskState['news']>['what']) => ({ news: { key: ++news, what } });

  /** Closes the game alone; the state's change is the caller's. */
  const put = () => { state.solo?.session.leave(); return { solo: null }; };

  function say(at: string | null) {
    if (at !== said && room.send({ t: 'at', table: at })) said = at;
  }
  function stopWaiting() {
    if (wanted) clearTimeout(wanted.timer);
    wanted = null;
  }
  function take(table: RoomGame, begin?: Start) {
    stopWaiting();
    if (state.table?.id === table.id) return change({ ...put(), front: true, opening: false });
    getUp();
    const next = sit(table, begin);
    change({ ...put(), table: next, front: true, opening: false, news: null });
    say(table.id);
  }
  /** Leaves the chair without a word to the screens. `shut`: the table goes, whoever is still at it. */
  function getUp(shut = false) {
    const { table } = state;
    if (!table) return;
    table.session.leave();
    const { me, members, tables } = room.store.get();
    const mine = tables.find((t) => t.id === table.id)?.by.id === me;
    const alone = !members.some((m) => m.id !== me && m.table === table.id);
    if (shut || (mine && alone)) room.send({ t: 'table', close: table.id });
    say(null);
    state = { ...state, table: null, front: state.solo !== null };
  }

  function look() {
    const { link, place, me, members, blocked, tables, notice } = room.store.get();
    const silent = silentOf(members, blocked);
    if ([...silent].join('\n') !== [...state.silent].join('\n')) change({ silent });
    const now = link === 'open' && place === 'in';
    if (now && !up) said = null;
    up = now;
    if (place === 'ended') return close();
    if (!now) return;
    if (wanted) {
      const mine = tables.find((t) => t.by.id === me && !wanted!.known.has(t.id));
      if (mine) return take(mine, wanted.start);
      if (notice && notice.key !== wanted.notice) {
        const no = NO[notice.code];
        if (no) { stopWaiting(); change({ opening: false, ...tell(no) }); }
      }
    }
    if (!state.table) return;
    if (tables.some((t) => t.id === state.table!.id)) return say(state.table.id);
    // Closed by whoever opened it, or by the host.
    state.table.session.leave();
    said = null;
    change({ table: null, front: state.solo !== null, ...tell('closed') });
  }
  const unwatch = room.store.subscribe(look);
  look();

  function close() {
    stopWaiting();
    unwatch();
    if (!state.table && !state.solo) return;
    state.table?.session.leave();
    change({ ...put(), table: null, front: false, opening: false });
  }

  return {
    get: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    start(start) {
      if (wanted) return;
      if (state.table) { getUp(); change({}); }
      const { tables, notice } = room.store.get();
      const timer = setTimeout(() => { wanted = null; change({ opening: false, ...tell('failed') }); }, OPEN_MS);
      wanted = { start, known: new Set(tables.map((t) => t.id)), notice: notice?.key, timer };
      if (!room.send({ t: 'table', open: tableKind(start.game) })) {
        stopWaiting();
        return change(tell('failed'));
      }
      change({ opening: true, news: null });
    },
    join: (table) => take(table),
    alone(game) { put(); change({ solo: play(game), front: true }); },
    back: () => change({ ...put(), front: false }),
    front: () => { if (state.table) change({ ...put(), front: true }); },
    leave() { getUp(); change({}); },
    shut(id) {
      if (state.table?.id !== id) return void room.send({ t: 'table', close: id });
      getUp(true);
      change({});
    },
    away(on) { state.table?.session.away(on); state.solo?.session.away(on); },
    close,
  };
}
