// Card CAM-FILM: the messages of the friends' cameras link between the room tab and the film tab's overlay. Its own
// module (not shell.ts): the room page's chunk then doesn't carry the cleaner, only the lazy ui/film-cams.ts does.

/**
 * Card CAM-FILM: the friends' cameras on the film page. The room tab keeps the ONE voice connection; it forwards the
 * camera pictures it already gets (video only, never a sound) over a local WebRTC link to the film tab's overlay, which
 * shows them as the room's camera tiles. These are that link's messages, carried by the extension (room tab bridge ⇄
 * background ⇄ shell.html ⇄ overlay); nothing goes through our server or leaves the computer.
 * - `hello` (overlay → room): ready to receive; `peer` names this receiving link (a new one after each restart).
 * - `ask` (room → overlay): the room tab (re)started its side: say `hello` again.
 * - `offer` / `answer` / `ice`: the link's own setup.
 * - `map` (room → overlay): which received picture (`mid`) is whose camera (`member`: the room's member id); `me`: my
 *   own camera; `talk`: that person speaks now (the room tab hears the voices, the overlay doesn't).
 * - `shown` (overlay → room): the film tab is in front (`visible`) and shows `tiles` cameras that play.
 * - `bye` (either): this link ends.
 */
/** One forwarded camera in a `map`. */
export interface FilmCamTrack {
  mid: string;
  member: string;
  me?: boolean;
  talk?: boolean;
}

export type FilmCamSignal =
  | { kind: 'hello'; peer: string }
  | { kind: 'ask' }
  | { kind: 'offer' | 'answer'; peer: string; sdp: string }
  | { kind: 'ice'; peer: string; candidate: string; mid: string | null; index: number | null }
  | { kind: 'map'; peer: string; tracks: FilmCamTrack[] }
  | { kind: 'shown'; peer: string; visible: boolean; tiles: number }
  | { kind: 'bye'; peer: string };

/** Limits of a `FilmCamSignal` (a description is a few kB; 64 kB leaves room and still refuses anything odd). */
export const FILM_CAM_MAX_SDP = 65_536;
export const FILM_CAM_MAX_TRACKS = 12;

/** A clean copy of a `FilmCamSignal` from another context, or null (wrong shape, too long). */
export function cleanFilmCamSignal(x: unknown): FilmCamSignal | null {
  if (!x || typeof x !== 'object') return null;
  const v = x as Record<string, unknown>;
  const id = (value: unknown, max = 64): string | null => (typeof value === 'string' && value.length > 0 && value.length <= max && /^[\w.:-]+$/.test(value) ? value : null);
  if (v.kind === 'ask') return { kind: 'ask' };
  const peer = id(v.peer);
  if (!peer) return null;
  switch (v.kind) {
    case 'hello':
    case 'bye':
      return { kind: v.kind, peer };
    case 'offer':
    case 'answer':
      return typeof v.sdp === 'string' && v.sdp.length > 0 && v.sdp.length <= FILM_CAM_MAX_SDP ? { kind: v.kind, peer, sdp: v.sdp } : null;
    case 'ice': {
      if (typeof v.candidate !== 'string' || v.candidate.length > 1024) return null;
      const mid = v.mid === null ? null : id(v.mid, 32);
      if (mid === null && v.mid !== null) return null;
      const index = typeof v.index === 'number' && Number.isInteger(v.index) && v.index >= 0 && v.index < 64 ? v.index : null;
      return { kind: 'ice', peer, candidate: v.candidate, mid, index };
    }
    case 'map': {
      if (!Array.isArray(v.tracks) || v.tracks.length > FILM_CAM_MAX_TRACKS) return null;
      const tracks: FilmCamTrack[] = [];
      for (const item of v.tracks as unknown[]) {
        const t = item && typeof item === 'object' ? (item as Record<string, unknown>) : {};
        const mid = id(t.mid, 32);
        const member = id(t.member);
        if (!mid || !member) return null;
        tracks.push({ mid, member, ...(t.me === true ? { me: true } : {}), ...(t.talk === true ? { talk: true } : {}) });
      }
      return { kind: 'map', peer, tracks };
    }
    case 'shown': {
      const tiles = typeof v.tiles === 'number' && Number.isFinite(v.tiles) ? Math.min(99, Math.max(0, Math.floor(v.tiles))) : 0;
      return { kind: 'shown', peer, visible: v.visible === true, tiles };
    }
  }
  return null;
}
