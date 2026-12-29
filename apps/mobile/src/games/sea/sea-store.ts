import { knownEmpty, nextAlive, SEA_MAX_SEATS, shipCells, sunkShips, type SeaPlayer, type SeaServerMessage, type ShipPlace } from '@swm/shared/games/sea';
import type { LineState } from '../line.ts';

export type SeaTable = Extract<SeaServerMessage, { t: 'state' }>;

/** A sea battle as the screen sees it: the table's own words, and what this phone knows more. */
export interface SeaState {
  link: LineState;
  me: string | null;
  /** `null` until the table has answered. */
  table: SeaTable | null;
  /** Where my ships stand while placing: as I have put them, before the table says so too. */
  fleet: readonly ShipPlace[] | null;
  /** The table has not said yes to `fleet`. */
  moved: boolean;
  /** My shot on its way to the table. */
  sent: { target: number; cell: number } | null;
  /** With three or more: what whoever shoots points at. */
  aim: { by: number; target: number; cell: number | null } | null;
  /** The sea I have asked to see, until the turn goes on. */
  look: number | null;
  /** Whose sea I shoot at, once I have chosen. */
  target: number | null;
  /** When the turn passes on, by this phone's clock; `null`: nobody waits. */
  turnEndsAt: number | null;
  /** The table's last "no"; `key` changes each time. */
  no: { key: number; code: string } | null;
}

export interface SeaStore {
  get(): SeaState;
  receive(message: SeaServerMessage): void;
  link(link: LineState): void;
  place(fleet: readonly ShipPlace[]): void;
  /** The table lays out a new fleet: whatever it says next counts. */
  shuffled(): void;
  sent(target: number, cell: number): void;
  look(seat: number): void;
  subscribe(listener: () => void): () => void;
}

export interface Ship {
  cells: readonly number[];
  sunk: boolean;
}

export const myself = ({ table }: SeaState): SeaPlayer | null => (table && table.seat >= 0 ? table.players[table.seat] ?? null : null);
export const seatedAt = (table: SeaTable): { seat: number; player: SeaPlayer }[] => table.players.flatMap((player, seat) => (player ? [{ seat, player }] : []));
/** Who still has ships afloat, by seat. */
const afloat = (table: SeaTable): boolean[] => table.players.map((p) => p !== null && !p.out && p.left > 0);
export const mayPlace = (state: SeaState): boolean => state.link === 'open' && state.table?.phase === 'place' && myself(state)?.ready === false;
export const mayReady = (state: SeaState): boolean => state.table?.phase === 'place' && myself(state) !== null;
/** A free seat, Stub's, or that of somebody who has gone; between two games also a new one. */
export const maySit = ({ table }: SeaState): boolean =>
  table !== null && table.seat < 0 && (table.players.some((p) => p === null || p.bot !== undefined || !p.online) || (table.phase !== 'play' && table.players.length < SEA_MAX_SEATS));
/** The table waits for me: my shot, or my fleet while somebody else is ready. */
export function waitsForMe(state: SeaState): boolean {
  const { table } = state;
  if (table?.phase !== 'place') return myTurn(state);
  return myself(state)?.ready === false && seatedAt(table).some(({ seat, player }) => seat !== table.seat && player.ready);
}
/** Leaving now gives up a running game against people. */
export const playing = (state: SeaState): boolean => {
  const { table } = state;
  const me = myself(state);
  return table?.phase === 'play' && me !== null && !me.out && seatedAt(table).some(({ seat, player }) => seat !== table.seat && !player.bot && !player.out);
};

/** Whose sea my next shot is for: the one I chose while it floats, else the next one around the table. */
export function targetOf({ table, target }: SeaState): number | null {
  if (!table || table.seat < 0) return null;
  const alive = afloat(table);
  if (target !== null && target !== table.seat && alive[target]) return target;
  const next = nextAlive(alive.map((on, i) => on && i !== table.seat), table.seat);
  return next === table.seat ? null : next;
}

const myTurn = ({ table }: SeaState): boolean => table?.phase === 'play' && table.seat >= 0 && table.turn === table.seat;

/** The sea that matters now: the one being shot at, unless I have asked for another. */
export function seaShown(state: SeaState): number {
  const { table, look, aim } = state;
  if (!table) return 0;
  const mine = Math.max(0, table.seat);
  if (table.phase === 'place') return mine;
  if (look !== null && table.players[look]) return look;
  if (table.phase === 'over') return table.winner !== null && table.winner !== table.seat ? table.winner : table.last?.target ?? targetOf(state) ?? nextOther(table, mine);
  if (myTurn(state)) return targetOf(state) ?? mine;
  const alive = afloat(table);
  if (aim?.by === table.turn && alive[aim.target]) return aim.target;
  if (table.last?.by === table.turn && table.last.target !== undefined && alive[table.last.target]) return table.last.target;
  return table.seat >= 0 && alive[table.seat] ? table.seat : nextAlive(alive.map((on, i) => on && i !== table.turn), table.turn);
}
const nextOther = (table: SeaTable, seat: number): number => nextAlive(table.players.map((p, i) => p !== null && i !== seat), seat);

export const mayFire = (state: SeaState): boolean => state.link === 'open' && myTurn(state) && state.sent === null && seaShown(state) === targetOf(state);

/** Nobody has played for a while and the clock sleeps: I still play and wait for somebody. */
export const mayWake = (state: SeaState): boolean => state.table?.asleep === true && !myTurn(state) && myself(state) !== null && !myself(state)!.out;

/** The squares of my target nobody knows yet. */
export function canShoot(state: SeaState): Set<number> {
  const target = targetOf(state);
  const sea = target === null ? undefined : state.table!.seas[target];
  if (!sea) return new Set();
  const { rules } = state.table!;
  const known = knownEmpty(rules, sea);
  for (const [cell] of sea.shots) known.add(cell);
  return new Set(Array.from({ length: rules.size ** 2 }, (_, i) => i).filter((cell) => !known.has(cell)));
}

/** The ships to draw on a sea: all where the table shows them, else those that have gone under. */
export function shipsOf(state: SeaState, seat: number): Ship[] {
  const { table, fleet } = state;
  const sea = table?.seas[seat];
  if (!table || !sea) return [];
  if (table.phase === 'place' && seat === table.seat && fleet) {
    return fleet.flatMap((place, i) => { const cells = shipCells(table.rules, table.rules.fleet[i]!, place); return cells ? [{ cells, sunk: false }] : []; });
  }
  if (!sea.ships) return sea.sunk.map((cells) => ({ cells, sunk: true }));
  const down = new Set(sunkShips(sea.ships, sea.shots.map(([cell]) => cell)));
  return sea.ships.map((cells, i) => ({ cells, sunk: down.has(i) }));
}

export interface Rank { place: number; seat: number; player: SeaPlayer }
export const ranksOf = ({ table }: SeaState): Rank[] =>
  (table ? seatedAt(table) : []).map(({ seat, player }) => ({ place: table!.ranks?.[seat] ?? 0, seat, player })).filter((r) => r.place > 0).sort((a, b) => a.place - b.place);

/** The shot that made `after` out of `before`. */
export function shotBetween(before: SeaState, after: SeaState): SeaTable['last'] | null {
  const [a, b] = [before.table?.last, after.table?.last];
  if (!b || before.table?.phase === 'place') return null;
  return a && a.by === b.by && a.cell === b.cell && a.target === b.target ? null : b;
}

/** How long the sea just shot at stays, before another one or the result comes. */
export const MISS_HOLD = 900;
export const END_HOLD = 1500;
export function holdFor(before: SeaState, after: SeaState): number {
  if (!shotBetween(before, after)) return 0;
  if (after.table!.phase === 'over') return END_HOLD;
  return seaShown(before) === seaShown(after) ? 0 : MISS_HOLD;
}

/** What a new state means for the hand and the ear. */
export type Moment = 'start' | 'turn' | 'miss' | 'hit' | 'sunk' | 'struck' | 'won' | 'lost';
export function momentOf(before: SeaState, after: SeaState): Moment | null {
  const [a, b] = [before.table, after.table];
  if (!a || !b || b.seat < 0) return null;
  if (b.phase === 'over') return a.phase === 'play' ? (b.winner === b.seat ? 'won' : 'lost') : null;
  if (b.phase !== 'play') return null;
  if (a.phase !== 'play') return b.turn === b.seat ? 'turn' : 'start';
  const shot = shotBetween(before, after);
  if (shot?.by === b.seat) return shot.result;
  if (b.turn === b.seat && a.turn !== b.turn) return 'turn';
  return shot && shot.result !== 'miss' && shot.target === b.seat ? 'struck' : null;
}

const same = (a: readonly ShipPlace[] | null, b: readonly ShipPlace[] | undefined): boolean =>
  a !== null && b !== undefined && a.length === b.length && a.every((p, i) => p.at === b[i]!.at && p.down === b[i]!.down);

export function createSeaStore(now: () => number): SeaStore {
  let state: SeaState = { link: 'connecting', me: null, table: null, fleet: null, moved: false, sent: null, aim: null, look: null, target: null, turnEndsAt: null, no: null };
  let count = 0;
  const listeners = new Set<() => void>();
  const change = (part: Partial<SeaState>) => {
    state = { ...state, ...part };
    for (const listener of [...listeners]) listener();
  };

  function told(table: SeaTable) {
    const before = state.table;
    const part: Partial<SeaState> = { table };
    const turned = before?.phase !== table.phase || before.turn !== table.turn;
    if (table.turnLeft === undefined) part.turnEndsAt = null;
    else {
      // A message is always late, so the earliest end it speaks of is the truest, as long as nobody has played.
      const ends = now() + table.turnLeft;
      const waits = !turned && state.turnEndsAt !== null && before?.last?.cell === table.last?.cell && before?.last?.target === table.last?.target;
      part.turnEndsAt = waits ? Math.min(state.turnEndsAt!, ends) : ends;
    }
    if (table.phase !== 'place') Object.assign(part, { fleet: null, moved: false });
    // A place of before my last move is on its way as long as the table has not said my own.
    else if (!state.moved || before?.phase !== 'place' || same(state.fleet, table.places)) Object.assign(part, { fleet: table.places ?? null, moved: false });
    if (turned) Object.assign(part, { look: null });
    if (table.phase === 'place') Object.assign(part, { target: null });
    const { sent, aim } = state;
    if (sent && (turned || table.seas[sent.target]?.shots.some(([cell]) => cell === sent.cell))) part.sent = null;
    if (aim && (turned || table.last !== undefined && (table.last.cell !== before?.last?.cell || table.last.by !== before.last.by))) part.aim = null;
    change(part);
  }

  return {
    get: () => state,
    receive(m) {
      switch (m.t) {
        // Whether a shot that was on its way has arrived says the next state.
        case 'welcome': return change({ me: m.you, sent: null, aim: null });
        case 'state': return told(m);
        case 'aim': return change({ aim: { by: m.by, target: m.target, cell: m.cell } });
        case 'error': return change({ sent: null, no: { key: ++count, code: m.code }, ...(state.moved ? { fleet: state.table?.places ?? null, moved: false } : {}) });
        // The clock's answers, the test panel's, and whatever a newer table says.
        default: return;
      }
    },
    link(link) { if (link !== state.link) change({ link }); },
    place(fleet) { change({ fleet, moved: true, no: null }); },
    shuffled() { change({ moved: false, no: null }); },
    sent(target, cell) { change({ sent: { target, cell }, aim: null, no: null }); },
    look(seat) {
      const { table } = state;
      if (!table?.players[seat] || table.phase === 'place') return;
      const enemy = table.phase === 'play' && table.seat >= 0 && seat !== table.seat && afloat(table)[seat];
      change({ ...(enemy ? { target: seat } : {}), look: enemy && myTurn(state) ? null : seat });
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  };
}
