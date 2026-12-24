import { cleanName, cleanRoomName, cleanText, isAvatar, ROOM_ID_PATTERN, type Avatar } from '@swm/shared/protocol';
import { FEED_RESULTS, parseSearchAnswer, SEARCH_RESULTS, type SearchAnswer } from '@swm/shared/youtube-search';
import type { Language } from '../texts/index.ts';

/** What a room's ticket shows. Behind a door the server names nobody and only counts. */
export interface RoomInfo {
  name: string | null;
  count: number;
  people: { name: string; avatar: Avatar | null }[];
  playing: string | null;
}

interface Answer { ok: boolean; text(): Promise<string> }
/** The part of `fetch` we use, so the tests need no network. */
export type Fetch = (address: string, init?: { method: string; headers: Record<string, string>; body: string }) => Promise<Answer>;

export interface SearchOptions { short: boolean; language: Language; page?: string }

export interface SiteApi {
  /** `null` = no answer, or a strange one. An empty room answers with a count of 0. */
  info(roomId: string): Promise<RoomInfo | null>;
  search(words: string, options: SearchOptions): Promise<SearchAnswer>;
}

const WAIT_MS = 8000;
const PEOPLE = 3;

/** Two questions to our own server. Its answers are checked and copied like a stranger's. */
export function createSiteApi(origin: string, fetch: Fetch): SiteApi {
  async function ask(...request: Parameters<Fetch>): Promise<unknown> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new Error('late')), WAIT_MS); });
    const asked = fetch(...request).then(async (answer) => (answer.ok ? (JSON.parse(await answer.text()) as unknown) : null));
    try { return await Promise.race([asked, late]); } catch { return null; } finally { clearTimeout(timer); }
  }

  return {
    async info(roomId) {
      if (!ROOM_ID_PATTERN.test(roomId)) return null;
      const data = await ask(`${origin}/api/rooms/${roomId}/info`);
      if (typeof data !== 'object' || data === null) return null;
      const { name, count, people, faces, playing } = data as Record<string, unknown>;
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
      };
    },

    async search(words, { short, language, page }) {
      const address = `${origin}/api/youtube/search?hl=${language}${short ? '&short=1' : ''}${page ? `&page=${encodeURIComponent(page)}` : ''}`;
      // The words go in the body: the server's own lists of requests must never hold them.
      const data = await ask(address, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' }, body: `q=${encodeURIComponent(words.trim())}` });
      const answer = parseSearchAnswer(data, short ? FEED_RESULTS : SEARCH_RESULTS);
      // A search for videos brings Shorts too; they have their own list.
      return 'error' in answer || short ? answer : { ...answer, items: answer.items.filter((item) => !item.short) };
    },
  };
}
