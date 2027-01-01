/**
 * Card TICKET1: writes down an evening while it goes on (when, with whom, how long, what was on), for the ticket on the
 * home page (ui/tickets.ts). It stays in this browser; the rules are the app's (`@swm/shared/evenings`). Lazy: loaded
 * once somebody else is in the room. Never on a film page: its copy of our storage is another one, the room tab writes.
 */
import { createEvenings, type Evening, type EveningRoom, type Evenings } from '@swm/shared/evenings';
import type { QueueItem, RoomSettings } from '@swm/shared/protocol';
import { load, save, sessionSave } from '../storage.ts';
import type { CardRoom } from './idle-card.ts';

export interface EveningTab {
  /** This tab is in the room and the room hears it. */
  here(): boolean;
  blocked(m: CardRoom['members'][number]): boolean;
  settings(): RoomSettings;
  /** The video's own title, if it is known. */
  title(item: QueueItem): string | null;
}

/** A tab nobody looks at is woken once a minute; the room itself gives a silent one up after 150 s. */
const ASLEEP_MS = 150_000;
/** So often it looks how things stand in the room. */
const LOOK_MS = 1000;
/** On this tab's home page: the ticket to open by itself, once. */
export const SHOW_KEY = 'ticket';

/** The Test Lab lets time pass (`evening.now`, "wait 12"). */
let ahead = 0;
let lab: { look(): void; turn(): void } | null = null;

export const evenings = (): Evenings => createEvenings({ get: load, set: save }, () => Date.now() + ahead, { tabs: true, asleep: ASLEEP_MS });

export function start(roomId: string, room: () => CardRoom, tab: EveningTab): void {
  const mine = () => room().members.find((m) => m.id === room().me);
  const get = (): EveningRoom => {
    const { me, members, state } = room();
    const item = state?.item;
    return {
      place: 'in', link: tab.here() ? 'open' : '', me, members, blocked: members.filter(tab.blocked).map((m) => m.id), settings: tab.settings(),
      playback: item ? { ...state!, item: { ...item, title: tab.title(item) } } : state,
    };
  };
  const write = () => {
    let look = () => {};
    const subscribe = (listener: () => void) => {
      look = listener;
      const timer = setInterval(listener, LOOK_MS);
      return () => clearInterval(timer);
    };
    const begin = () => evenings().watch(roomId, { get, subscribe }, () => mine()?.table ?? null);
    let leave = begin();
    const end = () => {
      const ticket = leave();
      if (ticket && tab.here()) sessionSave(SHOW_KEY, ticket.id);
    };
    addEventListener('pagehide', end);
    addEventListener('pageshow', (event) => { if (event.persisted) leave = begin(); });
    lab = { look: () => look(), turn: () => { end(); leave = begin(); } };
  };
  // Two tabs of mine in one room are one evening: the first one writes, the next goes on when that one is closed.
  const locks = navigator.locks as LockManager | undefined;
  if (locks) locks.request(`evening:${roomId}`, () => new Promise<void>(write)).catch(write);
  else write();
}

/** Test Lab: lets `minutes` pass as if everything stayed as it is, and says what is written down. */
export function eveningLab(roomId: string, minutes: number): object {
  if (!lab) return { writing: false };
  for (let left = minutes * 2; left > 0; left--) {
    ahead += 30_000;
    lab.look();
  }
  lab.turn();
  const all = JSON.parse(load('evenings') ?? '[]') as Evening[];
  const one = all.find((e) => e.room === roomId);
  return { writing: true, ...(one ? { minutes: Math.round(one.ms / 60_000), people: one.people.map((p) => p.name), videos: one.videos, shorts: one.shorts, games: one.games, best: one.best?.title ?? null } : {}) };
}
