import { base64url, sha256 } from '@swm/shared/sha256';
import type { Goal } from '../go.ts';
import type { SavedRoom } from './saved-rooms.ts';

/**
 * What the phone shows of us outside the app: the rooms when the app's icon is held, the same rooms when another app shares
 * something, the next film on the home screen, and a word before it starts. All of it is drawn by the phone (modules/phone).
 */
export interface OutsideRoom { key: string; name: string }
export interface OutsideFilm extends OutsideRoom { at: number; remind: boolean }
export interface Outside {
  /** The newest rooms. */
  rooms: OutsideRoom[];
  /** Every room of the list: an icon somebody put on the home screen lives as long as its room is in it. */
  known: string[];
  /** Still to come, the next one first. */
  films: OutsideFilm[];
}
/** Somebody came in from there. `shared`: another app stood behind it, so anybody may have sent it. */
export interface Door { key: string; shared: boolean }

/** The phone shows at most four things when the icon is held: these, and "New room". */
const MOST = 3;
export const NEW = 'new';

const keys = new Map<string, string>();
/** A room outside the app. Its id opens the room for anybody, and home screens can read what stands on them; this tells nothing. */
export function doorKey(roomId: string): string {
  let key = keys.get(roomId);
  if (!key) keys.set(roomId, key = base64url(sha256(new TextEncoder().encode(`door:${roomId}`))).slice(0, 16));
  return key;
}

export function outsideOf(list: readonly SavedRoom[], now: number, nameOf: (room: SavedRoom) => string): Outside {
  const shown = (room: SavedRoom): OutsideRoom => ({ key: doorKey(room.id), name: nameOf(room) });
  return {
    rooms: list.slice(0, MOST).map(shown),
    known: list.map((room) => doorKey(room.id)),
    films: list.flatMap((room) => (room.film !== undefined && room.film > now ? [{ ...shown(room), at: room.film, remind: room.remind === true }] : [])).sort((a, b) => a.at - b.at),
  };
}

/** Where such a door leads. `in`: straight in, it was tapped on this phone. `ticket`: to the room's door. `ask`: first out of the room I am in. */
export function behind({ key, shared }: Door, here: string | null, list: readonly SavedRoom[]): { way: 'in' | 'ticket' | 'ask'; to: Goal } | null {
  const room = list.find((one) => doorKey(one.id) === key)?.id;
  const to = room ? { room } : key === NEW && !shared ? NEW : null;
  if (!to || room === here) return null;
  return { way: here !== null ? 'ask' : shared ? 'ticket' : 'in', to };
}
