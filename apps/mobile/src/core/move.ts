import { decodeMove, encodeMove, mergeMove, MOVE_CODE, MOVE_KEYS, packMove, type MoveKey, type MoveResult } from '@swm/shared/move';
import { isAvatar } from '@swm/shared/protocol';
import type { Emojis } from './emojis.ts';
import type { Profile } from './profile.ts';
import type { SavedRoom, SavedRooms } from './saved-rooms.ts';
import type { PlainStore } from './stores.ts';

/** What the solo games keep, under the website's own names. */
const GAMES = ['snackBar', 'windowGarden', 'fiveFrames'] as const;
/** No game keeps more than this. */
const GAME_MAX = 50_000;

/** My things on this phone in the website's shape, so that app and website understand each other. What is not one of its keys never leaves. */
export interface Things {
  get(key: MoveKey): string | null;
  /** What of it is worth asking about: nothing this phone would not take. */
  fresh(what: MoveResult): MoveResult;
  /** Writes what arrived; says which of it is really here now. */
  take(what: MoveResult): MoveKey[];
}

export interface ThingsParts {
  rooms: Pick<SavedRooms, 'list' | 'join'>;
  mine: { get(): Profile | null; set(name: string, avatar: Profile['avatar']): Profile | null };
  emojis: Pick<Emojis, 'get' | 'keep'>;
  plain: PlainStore;
  nameOf(room: SavedRoom): string;
}

export function myThings({ rooms, mine, emojis, plain, nameOf }: ThingsParts): Things {
  const list = (text: string): unknown[] => { try { const all: unknown = JSON.parse(text); return Array.isArray(all) ? all : []; } catch { return []; } };
  return {
    get(key) {
      switch (key) {
        case 'name': return mine.get()?.name ?? null;
        case 'avatar': return mine.get()?.avatar ?? null;
        // Who I was in a room, whose face I saw there and a reminder stay here: they are this phone's.
        case 'savedRooms': return rooms.list().length ? JSON.stringify(rooms.list().map((room) => ({ id: room.id, name: nameOf(room), at: room.at, ...(room.mine ? { mine: true } : {}) }))) : null;
        // The website has the newest at the end.
        case 'stickerCollection': return emojis.get().length ? JSON.stringify([...emojis.get()].reverse()) : null;
        default: return plain.get(key);
      }
    },
    fresh({ name, avatar, savedRooms, ...rest }) {
      const here = new Set(rooms.list().map((room) => room.id));
      return {
        ...rest,
        ...(savedRooms !== undefined && (list(savedRooms) as { id: string }[]).some(({ id }) => !here.has(id)) ? { savedRooms } : {}),
        // Name and face belong together here; the app asks for both itself.
        ...(name !== undefined && avatar !== undefined ? { name, avatar } : {}),
      };
    },
    take(what) {
      const took: MoveKey[] = [];
      const { savedRooms, stickerCollection, name, avatar } = what;
      for (const key of GAMES) {
        const save = what[key];
        if (save === undefined || save.length > GAME_MAX) continue;
        try { plain.set(key, save); took.push(key); } catch { /* A full phone: it is not said to be here. */ }
      }
      if (savedRooms !== undefined) {
        rooms.join((list(savedRooms) as { id: string; name: string; at: number }[]).map(({ id, name: called, at }) => ({ id, at, name: called === nameOf({ id, at, name: null }) ? null : called })));
        took.push('savedRooms');
      }
      if (stickerCollection !== undefined) {
        const known = new Set(emojis.get());
        const fresh = (list(stickerCollection) as string[]).filter((one) => !known.has(one));
        for (const one of fresh) emojis.keep(one);
        if (fresh.length) took.push('stickerCollection');
      }
      if (name !== undefined && isAvatar(avatar) && !mine.get() && mine.set(name, avatar)) took.push('name', 'avatar');
      return took;
    },
  };
}

/** What the page shows. `offer`: it is here and waits for a yes; nothing is written before. */
export type Moving =
  | { at: 'start' }
  | { at: 'opening' | 'waiting' | 'asking' | 'sent' | 'refused'; way: 'send'; code: string }
  | { at: 'type' | 'asked'; way: 'get' }
  | { at: 'offer' | 'done'; way: 'get'; keys: readonly MoveKey[] }
  | { at: 'nothing' | 'kept'; way: 'get' }
  | { at: 'over'; way: 'send' | 'get'; why: 'none' | 'busy' | 'refused' | 'expired' | 'failed' | 'bad' };

export interface Line { onmessage: ((event: { data?: unknown }) => void) | null; onclose: ((event: { code?: number }) => void) | null; send(text: string): void; close(): void }
export interface MoverOptions {
  origin: string;
  things: Things;
  open(address: string): Line;
  /** Six digits nobody can guess. */
  code(): string;
}
export interface Mover {
  get(): Moving;
  subscribe(listener: () => void): () => void;
  /** Shows a code and waits for the other device. */
  send(): void;
  /** My answer to the device that typed it. */
  answer(yes: boolean): void;
  type(): void;
  ask(code: string): void;
  /** My answer to what arrived. */
  take(yes: boolean): void;
  /** Back to the beginning; the line is closed and the code is worth nothing. */
  stop(): void;
}

const CODE_TRIES = 3;

/**
 * "Move to another phone" (card APP55): this phone's side of the website's own way (`apps/server/src/move-link.ts`). Two people say
 * yes: whoever shows the code before anything leaves, and whoever typed it before anything is written. The server keeps nothing.
 */
export function createMover({ origin, things, open, code: newCode }: MoverOptions): Mover {
  let now: Moving = { at: 'start' };
  let line: Line | null = null;
  let arrived: MoveResult | null = null;
  const listeners = new Set<() => void>();
  const to = (next: Moving) => { now = next; for (const listener of [...listeners]) listener(); };
  const hangUp = () => { const old = line; line = null; if (old) { old.onmessage = old.onclose = null; old.close(); } };
  function dial(code: string, role: 'send' | 'get', heard: (m: Record<string, unknown>) => void, closed: (code: number) => void) {
    hangUp();
    const mine = open(`${origin.replace(/^http/, 'ws')}/api/move/${code}/ws?role=${role}`);
    line = mine;
    mine.onmessage = ({ data }) => {
      let m: unknown;
      try { m = JSON.parse(String(data)); } catch { return; }
      if (typeof m === 'object' && m !== null) heard(m as Record<string, unknown>);
    };
    mine.onclose = ({ code: why }) => { if (line === mine) { line = null; closed(why ?? 0); } };
  }
  const over = (way: 'send' | 'get', why: Extract<Moving, { at: 'over' }>['why']) => { hangUp(); to({ at: 'over', way, why }); };

  function show(tries: number) {
    const code = newCode();
    to({ at: 'opening', way: 'send', code });
    dial(code, 'send', ({ t }) => {
      // Somebody else shows the same one: another is made.
      if (t === 'taken') return tries > 1 ? show(tries - 1) : over('send', 'failed');
      if (t === 'waiting' || t === 'asking') return to({ at: t, way: 'send', code });
      if (t === 'sent') { hangUp(); to({ at: 'sent', way: 'send', code }); }
    }, (why) => over('send', why === 4010 ? 'expired' : 'failed'));
  }

  return {
    get: () => now,
    subscribe(listener) { listeners.add(listener); return () => void listeners.delete(listener); },
    send: () => show(CODE_TRIES),
    answer(yes) {
      if (now.at !== 'asking' || !line) return;
      const { code } = now;
      if (yes) {
        // If the other one has gone meanwhile nobody takes it, and the code goes on waiting.
        to({ at: 'waiting', way: 'send', code });
        return line.send(JSON.stringify({ t: 'send', data: encodeMove(packMove(things.get)) }));
      }
      line.send(JSON.stringify({ t: 'refuse' }));
      hangUp();
      to({ at: 'refused', way: 'send', code });
    },
    type() { hangUp(); to({ at: 'type', way: 'get' }); },
    ask(code) {
      if (!MOVE_CODE.test(code)) return;
      to({ at: 'asked', way: 'get' });
      dial(code, 'get', ({ t, data }) => {
        if (t === 'none' || t === 'busy' || t === 'refused') return over('get', t);
        if (t !== 'blob') return;
        hangUp();
        const blob = decodeMove(data);
        if (!blob) return over('get', 'bad');
        arrived = things.fresh(mergeMove(things.get, blob));
        const keys = MOVE_KEYS.filter((key) => arrived![key] !== undefined);
        to(keys.length ? { at: 'offer', way: 'get', keys } : { at: 'nothing', way: 'get' });
      }, () => over('get', 'failed'));
    },
    take(yes) {
      if (now.at !== 'offer' || !arrived) return;
      const what = arrived;
      arrived = null;
      if (!yes) return to({ at: 'kept', way: 'get' });
      const keys = things.take(what);
      to(keys.length ? { at: 'done', way: 'get', keys } : { at: 'nothing', way: 'get' });
    },
    stop() { hangUp(); arrived = null; to({ at: 'start' }); },
  };
}
