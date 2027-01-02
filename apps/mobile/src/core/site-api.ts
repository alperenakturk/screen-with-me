import type { Feedback, Report } from '@swm/shared/feedback';
import type { FeedKind, FeedSource } from '@swm/shared/feed';
import { cleanName, cleanRoomName, cleanText, isAvatar, ROOM_ID_PATTERN, type Avatar } from '@swm/shared/protocol';
import { FEED_RESULTS, parseSearchAnswer, POOL_RESULTS, SEARCH_RESULTS, type SearchAnswer } from '@swm/shared/youtube-search';
import { parseRadioAnswer, type RadioAnswer } from '@swm/shared/radio';
import { parseVimeoAnswer, type VimeoAnswer } from '@swm/shared/vimeo-search';
import type { Language } from '../texts/index.ts';

/** What a room's ticket shows. Behind a door the server names nobody and only counts. */
export interface RoomInfo {
  name: string | null;
  count: number;
  people: { name: string; avatar: Avatar | null }[];
  playing: string | null;
  /** A video stands ready and starts when whoever opens the link is in. */
  waits: boolean;
}

interface Answer { ok: boolean; text(): Promise<string> }
/** The part of `fetch` we use, so the tests need no network. */
export type Fetch = (address: string, init?: { method: string; headers: Record<string, string>; body: string }) => Promise<Answer>;

export interface SearchOptions { short: boolean; language: Language; page?: string }

/** `busy`: too many in one hour. `off`: the server takes none at the moment. */
export type Sent = 'sent' | 'busy' | 'off' | 'failed';

export interface SiteApi {
  /** `null` = no answer, or a strange one. An empty room answers with a count of 0. */
  info(roomId: string): Promise<RoomInfo | null>;
  search(words: string, options: SearchOptions): Promise<SearchAnswer>;
  /** Videos at Vimeo that anybody may see and any place may show. */
  vimeo(words: string): Promise<VimeoAnswer>;
  /** Whether our server can search there at all. */
  vimeoOn(): Promise<boolean>;
  /** Radio stations by their name. */
  radio(words: string): Promise<RadioAnswer>;
  /** A YouTube playlist or album, its first 50 videos in their order. */
  playlist(id: string, language: Language): Promise<SearchAnswer>;
  /** The next videos of a row that keeps the queue filled. */
  feed(source: FeedSource, options: { kind: FeedKind; language: Language; page: string | null }): Promise<SearchAnswer>;
  /** A report about a person, or a word to us. */
  send(message: Report | Feedback): Promise<Sent>;
}

const WAIT_MS = 8000;
/** The server passes a message on before it answers, and may itself wait 8 seconds for that. */
const SEND_MS = 20_000;
const PEOPLE = 3;
const PLAYLIST_RESULTS = 50;

/** Where each kind of row is asked for (the same addresses as the site's). */
function feedPath(source: FeedSource, videos: boolean): string {
  const more = (order?: string) => `${videos ? '&videos=1' : ''}${order === 'popular' ? '&order=popular' : ''}`;
  switch (source.kind) {
    case 'pool': return `${videos ? 'chart' : 'pool'}?kind=${source.pool}&region=${source.region ?? 'auto'}`;
    case 'like': return `like?id=${source.id}${more()}`;
    case 'channel': return `channel?c=${encodeURIComponent(source.c)}${more(source.order)}`;
    case 'chanOf': return `channel?of=${source.id}${more(source.order)}`;
    case 'topic': return `search?${videos ? 'long' : 'short'}=1${source.region && source.region !== 'world' ? `&region=${source.region}` : ''}${source.pool ? `&cat=${source.pool}` : ''}`;
  }
}

/** What we ask our own server. Its answers are checked and copied like a stranger's. */
export function createSiteApi(origin: string, fetch: Fetch): SiteApi {
  /** The answer's text, read as JSON; `null` when there is none in time or it is something else. */
  async function talk(wait: number, ...request: Parameters<Fetch>): Promise<{ ok: boolean; data: unknown } | null> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('late')), wait); });
    const asked = fetch(...request).then(async (answer) => ({ ok: answer.ok, data: JSON.parse(await answer.text()) as unknown }));
    try { return await Promise.race([asked, late]); } catch { return null; } finally { clearTimeout(timer); }
  }
  async function ask(...request: Parameters<Fetch>): Promise<unknown> {
    const answer = await talk(WAIT_MS, ...request);
    return answer?.ok ? answer.data : null;
  }

  /** The words go in the body: the server's own lists of requests must never hold them. */
  const words = (q: string) => ({ method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' }, body: `q=${encodeURIComponent(q.trim())}` });

  return {
    async info(roomId) {
      if (!ROOM_ID_PATTERN.test(roomId)) return null;
      const data = await ask(`${origin}/api/rooms/${roomId}/info`);
      if (typeof data !== 'object' || data === null) return null;
      const { name, count, people, faces, playing, waits } = data as Record<string, unknown>;
      if (typeof count !== 'number' || !Number.isInteger(count) || count < 0) return null;
      const face = (i: number) => { const f: unknown = Array.isArray(faces) ? faces[i] : null; return isAvatar(f) ? f : null; };
      return {
        name: cleanRoomName(name),
        count,
        people: (Array.isArray(people) ? people : []).slice(0, PEOPLE).flatMap((raw: unknown, i) => {
          const clean = cleanName(raw);
          return clean ? [{ name: clean, avatar: face(i) }] : [];
        }),
        playing: typeof playing === 'string' ? cleanText(playing, 200) || null : null,
        waits: waits === true,
      };
    },

    async search(q, { short, language, page }) {
      const address = `${origin}/api/youtube/search?hl=${language}${short ? '&short=1' : ''}${page ? `&page=${encodeURIComponent(page)}` : ''}`;
      const answer = parseSearchAnswer(await ask(address, words(q)), short ? FEED_RESULTS : SEARCH_RESULTS);
      // A search for videos brings Shorts too; they have their own list.
      return 'error' in answer || short ? answer : { ...answer, items: answer.items.filter((item) => !item.short) };
    },

    vimeo: async (q) => parseVimeoAnswer(await ask(`${origin}/api/vimeo/search`, words(q))),
    vimeoOn: async () => (await ask(`${origin}/api/vimeo/status`) as { on?: unknown } | null)?.on === true,
    radio: async (q) => parseRadioAnswer(await ask(`${origin}/api/radio/search`, words(q))),

    async playlist(id, language) {
      return parseSearchAnswer(await ask(`${origin}/api/youtube/playlist?list=${encodeURIComponent(id)}&hl=${language}`), PLAYLIST_RESULTS);
    },

    async feed(source, { kind, language, page }) {
      const address = `${origin}/api/youtube/${feedPath(source, kind === 'videos')}&hl=${language}${page ? `&page=${encodeURIComponent(page)}` : ''}`;
      return parseSearchAnswer(await (source.kind === 'topic' ? ask(address, words(source.q)) : ask(address)), POOL_RESULTS);
    },

    async send(message) {
      // The server takes messages from our own pages only and knows them by this line; a web page's browser writes it itself.
      const headers = { 'Content-Type': 'application/json', Origin: origin };
      const answer = await talk(SEND_MS, `${origin}/api/feedback`, { method: 'POST', headers, body: JSON.stringify(message) });
      const { ok, error } = (answer?.data ?? {}) as { ok?: unknown; error?: unknown };
      if (answer?.ok && ok === true) return 'sent';
      return error === 'busy' || error === 'off' ? error : 'failed';
    },
  };
}
