import { parseMediaInput, sharedLink } from '@swm/shared/media';
import { cleanText, ROOM_ID_PATTERN } from '@swm/shared/protocol';

/** What somebody typed or pasted. `other` = an address the app cannot open (another site, a playlist). */
export type Found =
  | { kind: 'room'; id: string }
  | { kind: 'video'; id: string; short: boolean }
  | { kind: 'other' }
  | { kind: 'words'; text: string };

const WORDS_MAX = 100;

export const inviteLink = (origin: string, roomId: string): string => `${origin}/r/${roomId}`;

/** The address in a text: with `https://` anywhere in it, or the whole text without it ("youtu.be/…"). */
function addressIn(text: string): URL | null {
  const bare = text.trim();
  const link = sharedLink(text) ?? (/^[\w-]+(\.[\w-]+)+\/\S*$/.test(bare) && bare.length <= 2000 ? `https://${bare}` : null);
  try { return link === null ? null : new URL(link); } catch { return null; }
}

/** Only our own address counts: other sites have pages under `/r/…` too. */
function roomIn(url: URL, origin: string): string | null {
  if (url.host !== new URL(origin).host) return null;
  const id = /^\/r\/([^/]+)\/?$/.exec(url.pathname)?.[1];
  return id !== undefined && ROOM_ID_PATTERN.test(id) ? id : null;
}

/** For "Join with a link": our link, also in the middle of a message, or only the room's code. */
export function readRoom(text: string, origin: string): string | null {
  const url = addressIn(text);
  if (url) return roomIn(url, origin);
  const code = text.trim();
  return ROOM_ID_PATTERN.test(code) ? code : null;
}

/** For "Find": an address opens, everything else is searched for. */
export function readLink(text: string, origin: string): Found | null {
  const url = addressIn(text);
  if (url) {
    const room = roomIn(url, origin);
    if (room) return { kind: 'room', id: room };
    const media = parseMediaInput(url.href);
    return media?.kind === 'youtube' ? { kind: 'video', id: media.id, short: media.short === true } : { kind: 'other' };
  }
  const words = cleanText(text, WORDS_MAX);
  return words ? { kind: 'words', text: words } : null;
}
