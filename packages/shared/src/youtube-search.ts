/**
 * YouTube search inside the app (link box: type words instead of a link). The Worker calls the YouTube Data API with
 * the key that only it knows (`/api/youtube/search`); this file holds the pure parts both sides share: query
 * cleanup, the answer's shape and turning the API's JSON into it.
 */

/** Longest query we accept (YouTube's own box allows more, nobody needs it). */
export const SEARCH_QUERY_MAX = 100;
/** Results per search (search.list costs 100 units however many come back; 12 fit two rows of the list). */
export const SEARCH_RESULTS = 12;
/** Shorts feed (0.9.91): results per page (same 100 units as 12, so take the most YouTube gives). */
export const FEED_RESULTS = 25;
/** A Short is at most this long (YouTube allows up to 3 minutes since 2024). */
export const SHORT_MAX_SECONDS = 180;

export interface SearchResult {
  /** 11-character video id; the thumbnail is built from it (`i.ytimg.com`), no URL from the API reaches the page. */
  id: string;
  title: string;
  channel: string;
  /** Seconds; null when unknown (or a live stream). */
  duration: number | null;
  live: boolean;
  /** A YouTube Short (0.9.91.12): an upright video of at most `SHORT_MAX_SECONDS`; it opens in the Shorts view. */
  short?: boolean;
}

/**
 * - `quota`: today's searches are used up (YouTube resets the quota at midnight Pacific time).
 * - `off`: the server has no API key (local development, CI).
 * - `busy`: this address searched too often in the last minute.
 * - `failed`: anything else (network, YouTube error).
 */
export type SearchError = 'quota' | 'off' | 'busy' | 'failed';

/** `next`: the token for the following page (Shorts feed: "more of the same" without repeating). */
export type SearchAnswer = { items: SearchResult[]; next?: string } | { error: SearchError };

const PAGE_TOKEN = /^[A-Za-z0-9_-]{1,100}$/;
/** A page token as YouTube sends it (letters, digits, - and _); anything else is null. */
export function cleanPageToken(value: unknown): string | null {
  return typeof value === 'string' && PAGE_TOKEN.test(value) ? value : null;
}

/** Only real Shorts: known duration up to `SHORT_MAX_SECONDS`, not live. */
export function shortsOnly(items: SearchResult[]): SearchResult[] {
  return items.filter((item) => !item.live && item.duration !== null && item.duration <= SHORT_MAX_SECONDS);
}

/** Card SH2: the ▶ video feed's picks: not live, not a Short, longer than a Short can be. */
export function videosOnly(items: SearchResult[]): SearchResult[] {
  return items.filter((item) => !item.live && !item.short && item.duration !== null && item.duration > SHORT_MAX_SECONDS);
}

/** Same words → same cache entry: trimmed, inner spaces collapsed, lower case. Null when nothing is left. */
export function normalizeQuery(raw: string): string | null {
  const text = raw.replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().toLocaleLowerCase('tr');
  if (!text) return null;
  return Array.from(text).slice(0, SEARCH_QUERY_MAX).join('');
}

/** ISO 8601 duration as YouTube sends it (`PT1H2M3S`, `P1DT2H`) → seconds; null if it doesn't parse or is 0. */
export function parseIsoDuration(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const match = value.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/);
  if (!match) return null;
  const [, d, h, m, s] = match.map((part) => Number(part ?? 0));
  const total = d! * 86400 + h! * 3600 + m! * 60 + s!;
  return total > 0 ? total : null;
}

/** `1:02:03` / `4:05`. */
export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'" };

/** search.list returns titles HTML-escaped (`Rock &amp; Roll`); the page writes them as text, so decode once. */
export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+|#39);/gi, (whole, name: string) => {
    const lower = name.toLowerCase();
    if (lower in ENTITIES) return ENTITIES[lower]!;
    const code = lower.startsWith('#x') ? parseInt(lower.slice(2), 16) : lower.startsWith('#') ? Number(lower.slice(1)) : NaN;
    return Number.isInteger(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
  });
}

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

function clean(value: unknown, max: number): string {
  if (typeof value !== 'string') return '';
  const text = decodeEntities(value).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim();
  return Array.from(text).slice(0, max).join('');
}

/**
 * search.list JSON (+ durations from videos.list) → our results. Anything unexpected is skipped, never trusted:
 * only well-formed video ids survive, texts are cut and cleaned.
 */
export function parseSearchItems(
  search: unknown,
  durations: Map<string, number | null> = new Map(),
  limit = SEARCH_RESULTS,
  /** Ids of upright videos (from videos.list `player`): with a Short's length they are marked `short`. */
  upright: ReadonlySet<string> = new Set(),
): SearchResult[] {
  const items = typeof search === 'object' && search !== null ? (search as { items?: unknown }).items : null;
  if (!Array.isArray(items)) return [];
  const results: SearchResult[] = [];
  const seen = new Set<string>();
  for (const raw of items) {
    if (typeof raw !== 'object' || raw === null) continue;
    const item = raw as { id?: { videoId?: unknown }; snippet?: { title?: unknown; channelTitle?: unknown; liveBroadcastContent?: unknown } };
    const id = item.id?.videoId;
    if (typeof id !== 'string' || !VIDEO_ID.test(id) || seen.has(id)) continue;
    seen.add(id);
    const live = item.snippet?.liveBroadcastContent === 'live';
    const duration = live ? null : (durations.get(id) ?? null);
    const short = !live && upright.has(id) && duration !== null && duration <= SHORT_MAX_SECONDS;
    results.push({
      id,
      title: clean(item.snippet?.title, 200) || id,
      channel: clean(item.snippet?.channelTitle, 100),
      duration,
      live,
      ...(short ? { short: true } : {}),
    });
    if (results.length >= limit) break;
  }
  return results;
}

/**
 * videos.list (`part=player` with `maxWidth`) JSON → ids of upright videos. The API has no "is a Short" field, but
 * with a `maxWidth` it sizes the embed to the video's shape: taller than wide = upright (Shorts are upright). The
 * sizes may come as strings (int64 in Google's JSON). Same call as the durations, so it costs nothing extra.
 */
export function parseUpright(videos: unknown): Set<string> {
  const upright = new Set<string>();
  const items = typeof videos === 'object' && videos !== null ? (videos as { items?: unknown }).items : null;
  if (!Array.isArray(items)) return upright;
  for (const raw of items) {
    if (typeof raw !== 'object' || raw === null) continue;
    const item = raw as { id?: unknown; player?: { embedWidth?: unknown; embedHeight?: unknown } };
    const w = Number(item.player?.embedWidth);
    const h = Number(item.player?.embedHeight);
    if (typeof item.id === 'string' && VIDEO_ID.test(item.id) && w > 0 && h > w) upright.add(item.id);
  }
  return upright;
}

/** videos.list (`part=contentDetails`) JSON → id → seconds. */
export function parseDurations(videos: unknown): Map<string, number | null> {
  const map = new Map<string, number | null>();
  const items = typeof videos === 'object' && videos !== null ? (videos as { items?: unknown }).items : null;
  if (!Array.isArray(items)) return map;
  for (const raw of items) {
    if (typeof raw !== 'object' || raw === null) continue;
    const item = raw as { id?: unknown; contentDetails?: { duration?: unknown } };
    if (typeof item.id === 'string' && VIDEO_ID.test(item.id)) map.set(item.id, parseIsoDuration(item.contentDetails?.duration));
  }
  return map;
}

/** YouTube error JSON → is it "the daily quota is used up"? (403 with reason `quotaExceeded` / `dailyLimitExceeded`). */
export function isQuotaError(body: unknown): boolean {
  const errors = typeof body === 'object' && body !== null ? (body as { error?: { errors?: unknown } }).error?.errors : null;
  if (!Array.isArray(errors)) return false;
  return errors.some((e) => {
    const reason = typeof e === 'object' && e !== null ? (e as { reason?: unknown }).reason : null;
    return reason === 'quotaExceeded' || reason === 'dailyLimitExceeded' || reason === 'rateLimitExceeded';
  });
}

/** The client checks the server's answer the same way the server checks clients: unknown shapes become `failed`. */
export function parseSearchAnswer(body: unknown, limit = SEARCH_RESULTS): SearchAnswer {
  if (typeof body !== 'object' || body === null) return { error: 'failed' };
  const error = (body as { error?: unknown }).error;
  if (error === 'quota' || error === 'off' || error === 'busy' || error === 'failed') return { error };
  const items = (body as { items?: unknown }).items;
  if (!Array.isArray(items)) return { error: 'failed' };
  const results: SearchResult[] = [];
  for (const raw of items) {
    if (typeof raw !== 'object' || raw === null) continue;
    const item = raw as Partial<Record<keyof SearchResult, unknown>>;
    if (typeof item.id !== 'string' || !VIDEO_ID.test(item.id)) continue;
    results.push({
      id: item.id,
      title: clean(item.title, 200) || item.id,
      channel: clean(item.channel, 100),
      duration: typeof item.duration === 'number' && Number.isFinite(item.duration) && item.duration > 0 ? item.duration : null,
      live: item.live === true,
      ...(item.short === true ? { short: true } : {}),
    });
  }
  const next = cleanPageToken((body as { next?: unknown }).next);
  return next ? { items: results.slice(0, limit), next } : { items: results.slice(0, limit) };
}

/**
 * Discover (0.9.91.17, "🎲 Keşfet"): Shorts without a topic. Each kind is one shared pool per language and day on the
 * server (`/api/youtube/pool`): the most watched Shorts of the last `POOL_DAYS` days in a YouTube category, so a
 * whole day of rooms costs one search per pool page. `popular` has no category filter.
 */
export const POOL_KINDS = ['popular', 'music', 'gaming', 'comedy', 'animals', 'sports'] as const;
export type PoolKind = (typeof POOL_KINDS)[number];
/** YouTube video category ids (the same in TR and US). */
export const POOL_CATEGORY: Record<PoolKind, string | null> = { popular: null, music: '10', gaming: '20', comedy: '23', animals: '15', sports: '17' };
/** A pool page is one search (100 units) whatever its size: take the most YouTube gives. */
export const POOL_RESULTS = 50;
export const POOL_DAYS = 14;

export function isPoolKind(value: unknown): value is PoolKind {
  return typeof value === 'string' && (POOL_KINDS as readonly string[]).includes(value);
}

/** The same day for every room (UTC): the pool's cache key and the start of its time window. */
export function poolWindow(now: number): { day: string; publishedAfter: string } {
  const day = new Date(now).toISOString().slice(0, 10);
  const start = new Date(`${day}T00:00:00Z`).getTime() - POOL_DAYS * 86_400_000;
  return { day, publishedAfter: new Date(start).toISOString().replace('.000Z', 'Z') };
}

export function isVideoId(value: unknown): value is string {
  return typeof value === 'string' && VIDEO_ID.test(value);
}

/**
 * videos.list JSON (`snippet`, `contentDetails`, `player` with `maxWidth`) → our results ("More like this" reads a
 * channel's uploads this way). Same cleaning as search results.
 */
export function parseVideoItems(videos: unknown, limit = POOL_RESULTS): SearchResult[] {
  const items = typeof videos === 'object' && videos !== null ? (videos as { items?: unknown }).items : null;
  if (!Array.isArray(items)) return [];
  const durations = parseDurations(videos);
  const upright = parseUpright(videos);
  const asSearch = {
    items: items.map((raw) => {
      const item = (typeof raw === 'object' && raw !== null ? raw : {}) as { id?: unknown; snippet?: unknown };
      return { id: { videoId: item.id }, snippet: item.snippet };
    }),
  };
  return parseSearchItems(asSearch, durations, limit, upright);
}

/**
 * Words for "more like this" when the channel has no more Shorts: the first few words of the title, without
 * hashtags, mentions or punctuation. Null when nothing useful is left.
 */
export function titleWords(title: string, max = 4): string | null {
  const words = title
    .replace(/[#@]\S+/g, ' ')
    .replace(/[^\p{L}\p{N}\s'-]/gu, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 1)
    .slice(0, max);
  return words.length ? words.join(' ') : null;
}

/** "More like this": the page token that switches from the channel's uploads to a search on the title's words. */
export const LIKE_SEARCH_PAGE = 'words';

/**
 * Discover by region (card 10, owner's pick A: the viewer's country, changeable). `auto` = the connection's country as
 * Cloudflare sees it (never stored), `world` = no region filter, or one of these. One pool per kind + region + day.
 */
export const POOL_REGIONS = ['US', 'GB', 'CA', 'AU', 'IN', 'DE', 'FR', 'ES', 'BR', 'MX', 'TR', 'JP'] as const;
export type PoolRegionChoice = 'auto' | 'world' | (typeof POOL_REGIONS)[number];

export function isPoolRegionChoice(value: unknown): value is PoolRegionChoice {
  return value === 'auto' || value === 'world' || (typeof value === 'string' && (POOL_REGIONS as readonly string[]).includes(value));
}

/**
 * Card FC1: a country's main YouTube language. On `search.list`, `regionCode` only means "viewable in that country", so
 * a Japan feed with the page's language (`tr` / `en`) as `relevanceLanguage` was the world's most watched Shorts (often
 * Indian ones). The country's own language is what makes the answer that country's videos. Unknown countries (an
 * `auto` country outside this list) keep the page's language.
 */
export const REGION_LANGUAGE: Record<string, string> = {
  US: 'en', GB: 'en', CA: 'en', AU: 'en', NZ: 'en', IE: 'en', ZA: 'en', NG: 'en', KE: 'en', SG: 'en', PH: 'en',
  IN: 'hi', PK: 'ur', BD: 'bn', DE: 'de', AT: 'de', CH: 'de', FR: 'fr', BE: 'fr', ES: 'es', MX: 'es', AR: 'es',
  CO: 'es', CL: 'es', PE: 'es', BR: 'pt', PT: 'pt', IT: 'it', NL: 'nl', PL: 'pl', RU: 'ru', UA: 'uk', TR: 'tr',
  JP: 'ja', KR: 'ko', TW: 'zh-Hant', HK: 'zh-Hant', CN: 'zh-Hans', VN: 'vi', TH: 'th', ID: 'id', MY: 'ms', SA: 'ar',
  AE: 'ar', EG: 'ar', MA: 'ar', IL: 'he', IR: 'fa', GR: 'el', SE: 'sv', NO: 'no', DK: 'da', FI: 'fi', CZ: 'cs',
  RO: 'ro', HU: 'hu', AZ: 'az',
};

export function regionLanguage(region: string, pageLang: 'en' | 'tr'): string {
  return REGION_LANGUAGE[region] ?? pageLang;
}

/** What a feed asks YouTube for: kind, words, country (resolved: a code or `world`) and a kind chip, combined. */
export interface FeedQuery {
  /** `shorts` (under a minute), `videos` (any length, Shorts dropped later) or `search` (the link box: no filter). */
  shape: 'shorts' | 'videos' | 'search';
  words?: string | null;
  region: string;
  pageLang: 'en' | 'tr';
  pool?: PoolKind | null;
  /** Only the most watched of a recent window (the no-words pool). */
  publishedAfter?: string;
}

/**
 * Card FC1: the `search.list` selection for a feed, every pick combined in one query: words (`q`), the country
 * (`regionCode` + its language as `relevanceLanguage`), a kind chip (`videoCategoryId`; Popular = no category) and the
 * shape. For the world, without words a kind is ordered by views (a chart of that kind) and Popular sorts words' videos
 * by views. Card FC2: with a country it stays in YouTube's relevance order, because `regionCode` only means "viewable
 * in", so view order gave every country the world's most viewed; relevance is what `relevanceLanguage` steers (the
 * pool's recent `publishedAfter` window keeps it fresh). Still one `search.list` call.
 */
export function feedSearchParams(query: FeedQuery): Record<string, string> {
  const words = query.words?.trim() || null;
  const out: Record<string, string> = {
    q: query.shape === 'shorts' ? (words ? `${words} #shorts` : '#shorts') : (words ?? ''),
    relevanceLanguage: query.region === 'world' ? query.pageLang : regionLanguage(query.region, query.pageLang),
  };
  if (query.region !== 'world') out.regionCode = query.region;
  if (query.shape === 'shorts') out.videoDuration = 'short';
  const category = query.pool ? POOL_CATEGORY[query.pool] : null;
  if (category) out.videoCategoryId = category;
  if (query.region === 'world' && (!words || query.pool === 'popular')) out.order = 'viewCount';
  if (query.publishedAfter) out.publishedAfter = query.publishedAfter;
  return out;
}

/**
 * The region a pool is fetched for: an explicit choice, or for `auto` the connection's country when it is a plain
 * two-letter code (YouTube takes any ISO 3166-1 alpha-2 code), else the language's old default (en → US, tr → TR).
 * `world` means no `regionCode`.
 */
export function poolRegion(choice: PoolRegionChoice, country: unknown, lang: 'en' | 'tr'): string {
  if (choice !== 'auto') return choice;
  if (typeof country === 'string' && /^[A-Z]{2}$/.test(country) && country !== 'XX' && country !== 'T1') return country;
  return lang === 'en' ? 'US' : 'TR';
}

/** A channel the ♾ feed can follow (card 10): its id (`UC…`) or its @handle. */
export type ChannelRef = { id: string } | { handle: string };

const CHANNEL_ID = /^UC[A-Za-z0-9_-]{22}$/;
const HANDLE = /^[A-Za-z0-9._-]{3,30}$/;

/**
 * What someone typed into the ♾ window, read as a channel: a channel link (`youtube.com/channel/UC…`,
 * `youtube.com/@name`, also with `/shorts` or `/videos` after it), a bare `@name` or a bare `UC…` id. Anything else
 * (words) stays a topic search, so a plain name is never guessed as a channel. Null when it is not a channel.
 */
export function parseChannelInput(text: string): ChannelRef | null {
  const raw = text.trim();
  if (!raw) return null;
  if (CHANNEL_ID.test(raw)) return { id: raw };
  if (raw.startsWith('@')) return HANDLE.test(raw.slice(1)) ? { handle: raw.slice(1) } : null;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
  } catch {
    return null;
  }
  if (!/^(www\.|m\.)?youtube\.com$/i.test(url.hostname)) return null;
  const [first, second] = url.pathname.split('/').filter(Boolean);
  if (first?.startsWith('@')) {
    const handle = decodeURIComponent(first.slice(1));
    return HANDLE.test(handle) ? { handle } : null;
  }
  if (first === 'channel' && second && CHANNEL_ID.test(second)) return { id: second };
  return null;
}

/** The query value for `/api/youtube/channel?c=…`: `UC…` or `@handle`. */
export function channelParam(ref: ChannelRef): string {
  return 'id' in ref ? ref.id : `@${ref.handle}`;
}

/** Back from the query value (the Worker validates with it). */
export function parseChannelParam(value: unknown): ChannelRef | null {
  if (typeof value !== 'string') return null;
  if (CHANNEL_ID.test(value)) return { id: value };
  if (value.startsWith('@') && HANDLE.test(value.slice(1))) return { handle: value.slice(1) };
  return null;
}

/** Security M6: the largest body a search may send (the words are cut to a short length anyway). */
export const WORDS_BODY_MAX = 2048;

/**
 * Security M6: search words travel in a POST body, never in the address, so the server's request logs never see what
 * someone searched. Other parameters (language, page) stay in the address.
 */
export function wordsRequest(q: string): RequestInit {
  return { method: 'POST', body: new URLSearchParams({ q }) };
}
