import { parseMediaInput, parseMediaList, parsePlaylist, sharedLink } from '@swm/shared/media';
import type { Media } from '@swm/shared/protocol';
import { songLinesFrom, type SongLine } from '@swm/shared/song-list';
import { cleanText, ROOM_ID_PATTERN } from '@swm/shared/protocol';
import type { Film } from '../player/film-page.ts';
import { playableOf, watchPage } from './playable.ts';

export interface Video { id: string; short: boolean }

/** What somebody typed or pasted. `other` = an address the app cannot open (another site). `skipped`: links of that sort among the others. */
export type Found =
  | { kind: 'room'; id: string }
  | { kind: 'video'; id: string; short: boolean }
  /** One the app plays although it is not YouTube's. A file's name is its title. */
  | { kind: 'film'; media: Film; title: string | null }
  | { kind: 'many'; videos: Video[]; skipped: number }
  | { kind: 'list'; id: string }
  /** Lines of songs (card APP54); the room finds their videos. */
  | { kind: 'songs'; songs: SongLine[] }
  | { kind: 'other' }
  | { kind: 'words'; text: string };

const WORDS_MAX = 100;

export const inviteLink = (origin: string, roomId: string): string => `${origin}/r/${roomId}`;

/** What a field shows of it: a video's short address, not the words around it or the marks YouTube hangs on its addresses. */
export function tidyLink(text: string, found: Found): string {
  if (found.kind === 'songs') return '';
  if (found.kind === 'film') return found.media.kind === 'html5' ? found.media.url : watchPage(found.media)!;
  return found.kind !== 'video' ? text.trim() : found.short ? `https://youtube.com/shorts/${found.id}` : `https://youtu.be/${found.id}`;
}

function fileName(url: string): string {
  const name = new URL(url).pathname.split('/').pop() ?? '';
  try { return cleanText(decodeURIComponent(name), WORDS_MAX); } catch { return name.slice(0, WORDS_MAX); }
}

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

const videoOf = (media: Media | null): Video | null => (media?.kind === 'youtube' ? { id: media.id, short: media.short === true } : null);

/** For "Find": an address opens, everything else is searched for. */
export function readLink(text: string, origin: string): Found | null {
  const url = addressIn(text);
  if (url) {
    const room = roomIn(url, origin);
    if (room) return { kind: 'room', id: room };
    const links = [...new Set(text.match(/https?:\/\/[^\s,]+/gi))];
    if (links.length > 1) {
      const videos = parseMediaList(text).media.flatMap((media) => videoOf(media) ?? []);
      if (videos.length > 1) return { kind: 'many', videos, skipped: links.length - videos.length };
      if (videos[0]) return { kind: 'video', ...videos[0] };
    }
    const list = parsePlaylist(url.href);
    if (list) return { kind: 'list', id: list };
    const media = parseMediaInput(url.href);
    const video = videoOf(media);
    if (video) return { kind: 'video', ...video };
    const film = playableOf(media)?.film;
    return film ? { kind: 'film', media: film, title: film.kind === 'html5' ? fileName(film.url) : null } : { kind: 'other' };
  }
  const songs = songLinesFrom(text);
  if (songs) return { kind: 'songs', songs };
  const words = cleanText(text, WORDS_MAX);
  return words ? { kind: 'words', text: words } : null;
}

/** Where somebody begins to look around on YouTube itself: its first page, or a search for the words they had typed. */
export function youtubePage(typed: string, origin = ''): string {
  const found = readLink(typed, origin);
  return `https://m.youtube.com/${found?.kind === 'words' ? `results?search_query=${encodeURIComponent(found.text)}` : ''}`;
}
