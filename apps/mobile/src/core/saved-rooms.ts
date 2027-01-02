import { cleanRoomName, isAvatar, ROOM_ID_PATTERN, type Avatar } from '@swm/shared/protocol';
import type { PlainStore } from './stores.ts';

/** A room this phone has been in. Its id opens the room, so the list never leaves the phone (no backup, no log). */
export interface SavedRoom {
  id: string;
  name: string | null;
  /** When we were last in it. */
  at: number;
  /** Who I was there: with it the room gives me my seat back after the app was closed and opened again. */
  me?: string;
  /** Somebody else's face, for the list on the first screen. */
  face?: Avatar;
  /** I was its host when I was last in it. */
  mine?: true;
  /** When its film starts, on this phone's clock; as it was when I was last there. */
  film?: number;
  /** I want a word before the film. */
  remind?: true;
}

export interface SavedRooms {
  /** Newest first. */
  list(): SavedRoom[];
  seen(room: SavedRoom): void;
  /** A word before its film, or not. Nothing without a film. */
  remind(id: string, on: boolean): void;
  forget(id: string): void;
  /** Rooms from my other device. One that is here already keeps what this phone knows of it. */
  join(others: readonly SavedRoom[]): void;
  subscribe(listener: () => void): () => void;
  /** The phone has been wiped. */
  clear(): void;
}

const KEY = 'rooms';
const MOST = 20;
/** Rooms I host stay longer: "Delete my Moviemigo data" has to know them. */
const MOST_MINE = 40;
const MEMBER_ID = /^[\w-]{1,64}$/;

/** Newest first: the last twenty, and behind them only rooms of mine. */
const cut = (rooms: SavedRoom[]): SavedRoom[] =>
  [...rooms].sort((a, b) => b.at - a.at).filter((room, i) => i < MOST || room.mine).slice(0, MOST_MINE);

function read(plain: PlainStore): SavedRoom[] {
  let data: unknown;
  try { data = JSON.parse(plain.get(KEY) ?? '[]'); } catch { return []; }
  if (!Array.isArray(data)) return [];
  return cut(data.flatMap((raw: unknown): SavedRoom[] => {
    if (typeof raw !== 'object' || raw === null) return [];
    const { id, name, at, me, face, mine, film, remind } = raw as Record<string, unknown>;
    if (typeof id !== 'string' || !ROOM_ID_PATTERN.test(id) || typeof at !== 'number' || !Number.isFinite(at)) return [];
    return [{
      id, at, name: cleanRoomName(name),
      ...(typeof me === 'string' && MEMBER_ID.test(me) ? { me } : {}),
      ...(isAvatar(face) ? { face } : {}),
      ...(mine === true ? { mine } : {}),
      ...(typeof film === 'number' && film > 0 && Number.isFinite(film) ? { film, ...(remind === true ? { remind } : {}) } : {}),
    }];
  }));
}

export function savedRooms(plain: PlainStore): SavedRooms {
  let rooms = read(plain);
  const listeners = new Set<() => void>();
  const tell = () => { for (const listener of [...listeners]) listener(); };
  const keep = (next: SavedRoom[]) => {
    rooms = next;
    // A full phone: the list counts until the app is closed.
    try { plain.set(KEY, JSON.stringify(next)); } catch { /* see above */ }
    tell();
  };
  return {
    list: () => rooms,
    seen({ remind: _, ...room }) {
      // Another time takes the reminder along; without a time there is none.
      const remind = room.film !== undefined && rooms.some((r) => r.id === room.id && r.remind);
      keep(cut([{ ...room, ...(remind ? { remind } : {}) }, ...rooms.filter((r) => r.id !== room.id)]));
    },
    remind(id, on) {
      if (!rooms.some((r) => r.id === id && r.film !== undefined)) return;
      keep(rooms.map((r) => {
        if (r.id !== id) return r;
        const { remind: _, ...rest } = r;
        return on ? { ...rest, remind: true } : rest;
      }));
    },
    forget: (id) => keep(rooms.filter((r) => r.id !== id)),
    join(others) {
      const here = new Map(rooms.map((room) => [room.id, room]));
      for (const other of others) {
        const known = here.get(other.id);
        here.set(other.id, known ? { ...known, name: known.name ?? other.name, at: Math.max(known.at, other.at) } : other);
      }
      keep(cut([...here.values()]));
    },
    clear() { rooms = []; tell(); },
    subscribe(listener) { listeners.add(listener); return () => void listeners.delete(listener); },
  };
}
