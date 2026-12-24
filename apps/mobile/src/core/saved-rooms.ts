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
}

export interface SavedRooms {
  /** Newest first. */
  list(): SavedRoom[];
  seen(room: SavedRoom): void;
  forget(id: string): void;
  /** The phone has been wiped. */
  clear(): void;
}

const KEY = 'rooms';
const MOST = 20;
/** Rooms I host stay longer: "Delete my Moviemigo data" has to know them. */
const MOST_MINE = 40;
const MEMBER_ID = /^[\w-]{1,64}$/;

/** Newest first; what is too much goes from the end, other people's rooms before mine. */
function cut(rooms: SavedRoom[]): SavedRoom[] {
  const kept = [...rooms].sort((a, b) => b.at - a.at);
  for (let i = kept.length - 1; i >= 0 && kept.length > MOST; i--) if (!kept[i]!.mine) kept.splice(i, 1);
  return kept.slice(0, MOST_MINE);
}

function read(plain: PlainStore): SavedRoom[] {
  let data: unknown;
  try { data = JSON.parse(plain.get(KEY) ?? '[]'); } catch { return []; }
  if (!Array.isArray(data)) return [];
  return cut(data.flatMap((raw: unknown): SavedRoom[] => {
    if (typeof raw !== 'object' || raw === null) return [];
    const { id, name, at, me, face, mine } = raw as Record<string, unknown>;
    if (typeof id !== 'string' || !ROOM_ID_PATTERN.test(id) || typeof at !== 'number' || !Number.isFinite(at)) return [];
    return [{
      id, at, name: cleanRoomName(name),
      ...(typeof me === 'string' && MEMBER_ID.test(me) ? { me } : {}),
      ...(isAvatar(face) ? { face } : {}),
      ...(mine === true ? { mine } : {}),
    }];
  }));
}

export function savedRooms(plain: PlainStore): SavedRooms {
  let rooms = read(plain);
  const keep = (next: SavedRoom[]) => {
    rooms = next;
    // A full phone: the list counts until the app is closed.
    try { plain.set(KEY, JSON.stringify(next)); } catch { /* see above */ }
  };
  return {
    list: () => rooms,
    seen: (room) => keep(cut([room, ...rooms.filter((r) => r.id !== room.id)])),
    forget: (id) => keep(rooms.filter((r) => r.id !== id)),
    clear() { rooms = []; },
  };
}
