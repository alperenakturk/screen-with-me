import { GAME_CLOCK_EVERY } from '@swm/shared/keepalive';
import { SEA_PROTOCOL_VERSION, type SeaBotLevel, type SeaClientMessage, type SeaServerMessage, type ShipPlace } from '@swm/shared/games/sea';
import { createLine, type Line, type LineOptions } from '../line.ts';
import type { Seat } from '../match/match-session.ts';
import { canShoot, createSeaStore, mayFire, mayPlace, mayReady, maySit, mayWake, myself, seatedAt, targetOf, type SeaStore } from './sea-store.ts';

export interface SeaOptions extends Seat {
  /** I have just opened this table; `bot`: against the computer. */
  begin?: { bot?: SeaBotLevel };
  now?(): number;
  connect?(options: LineOptions<SeaClientMessage, SeaServerMessage>): Line<SeaClientMessage>;
}

export interface SeaSession {
  store: SeaStore;
  /** My ships as I have just put them; the caller has checked that they may stand so. */
  place(fleet: readonly ShipPlace[]): void;
  shuffle(): void;
  ready(on: boolean): void;
  bot(level: SeaBotLevel | 0): void;
  /** See this sea; an enemy's is also the one I shoot at next. */
  look(seat: number): void;
  /** Where my finger points; the others at a table of three or more see it. */
  aim(cell: number | null): void;
  /** `false`: not now, or not there. */
  fire(cell: number): boolean;
  again(): void;
  sit(): void;
  /** The clock sleeps: start it for whoever is on turn. */
  wake(): void;
  /** Milliseconds until the turn passes on; 0 while nobody waits. */
  left(): number;
  away(on: boolean): void;
  retry(): void;
  leave(): void;
}

const AIM_EVERY = 160;

export function createSea(options: SeaOptions): SeaSession {
  const { name, avatar, cid, now = Date.now } = options;
  const store = createSeaStore(now);
  let begin = options.begin;
  let aimed: { cell: number | null; at: number } = { cell: null, at: -AIM_EVERY };

  const line = (options.connect ?? createLine<SeaClientMessage, SeaServerMessage>)({
    origin: options.origin, path: 'sea', table: options.table, clockEvery: GAME_CLOCK_EVERY,
    hello: () => ({ t: 'hello', v: SEA_PROTOCOL_VERSION, name, avatar, cid }),
    onState: (state) => store.link(state),
    onMessage(message) {
      store.receive(message);
      const { moved, fleet } = store.get();
      if (message.t === 'welcome' && moved && fleet) line.send({ t: 'place', ships: [...fleet] });
      if (message.t !== 'state' || !begin || message.seat < 0) return;
      const { bot } = begin;
      begin = undefined;
      if (bot && message.phase === 'place') line.send({ t: 'bot', level: bot });
    },
  });
  line.connect();

  return {
    store,
    place(fleet) {
      if (!mayPlace(store.get()) || !line.send({ t: 'place', ships: [...fleet] })) return;
      store.place(fleet);
    },
    shuffle() { if (mayPlace(store.get()) && line.send({ t: 'shuffle' })) store.shuffled(); },
    ready(on) { if (mayReady(store.get())) line.send({ t: 'ready', on }); },
    bot: (level) => void line.send({ t: 'bot', level }),
    look: (seat) => store.look(seat),
    aim(cell) {
      const state = store.get();
      const target = targetOf(state);
      if (cell === aimed.cell || target === null || !mayFire(state) || seatedAt(state.table!).length < 3) return;
      if (cell !== null && now() - aimed.at < AIM_EVERY) return;
      if (line.send({ t: 'aim', target, cell })) aimed = { cell, at: now() };
    },
    fire(cell) {
      const state = store.get();
      const target = targetOf(state);
      if (target === null || !mayFire(state) || !canShoot(state).has(cell) || !line.send({ t: 'shot', cell, target })) return false;
      aimed = { cell: null, at: aimed.at };
      store.sent(target, cell);
      return true;
    },
    again() { if (myself(store.get()) && store.get().table?.phase === 'over') line.send({ t: 'rematch' }); },
    sit() { if (maySit(store.get())) line.send({ t: 'sit' }); },
    wake() { if (mayWake(store.get())) line.send({ t: 'wake' }); },
    left() { const { turnEndsAt } = store.get(); return turnEndsAt === null ? 0 : Math.max(0, turnEndsAt - now()); },
    away: (on) => line.away(on),
    retry: () => line.retry(),
    leave: () => line.close(),
  };
}
