import { isValidMedia, type Media } from './protocol.ts';

const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

const TIKTOK_HOSTS = new Set(['tiktok.com', 'www.tiktok.com', 'm.tiktok.com']);
/** Short share links (`vm.tiktok.com/ZMxxxx/`): only the server can follow them to the video (`/api/tiktok/resolve`). */
const TIKTOK_SHORT_HOSTS = new Set(['vm.tiktok.com', 'vt.tiktok.com']);

/**
 * A TikTok video link → `{kind:'tiktok'}` (0.9.91.18): `tiktok.com/@user/video/<id>`, `/v/<id>(.html)`,
 * `/embed/v2/<id>`, `/player/v1/<id>`. Null for anything else (profiles, short links, photo posts).
 */
export function parseTikTok(url: URL): Media | null {
  if (!TIKTOK_HOSTS.has(url.hostname.toLowerCase())) return null;
  const video = url.pathname.match(/^\/@([A-Za-z0-9._]{1,40})\/video\/(\d{8,25})\b/);
  if (video) return { kind: 'tiktok', id: video[2]!, user: video[1]! };
  const other = url.pathname.match(/^\/(?:v|embed\/v2|embed|player\/v1)\/(\d{8,25})\b/);
  return other ? { kind: 'tiktok', id: other[1]! } : null;
}

const VIMEO_HOSTS = new Set(['vimeo.com', 'www.vimeo.com', 'player.vimeo.com']);

/**
 * A Vimeo video link → `{kind:'vimeo'}` (card P1): `vimeo.com/<id>`, `vimeo.com/<id>/<hash>` (unlisted),
 * `vimeo.com/channels/<name>/<id>`, `/groups/<name>/videos/<id>`, `/showcase/<n>/video/<id>`, `/album/<n>/video/<id>`,
 * `player.vimeo.com/video/<id>?h=<hash>`. Null for anything else (profiles, showcases, live events).
 */
export function parseVimeo(url: URL): Media | null {
  const host = url.hostname.toLowerCase();
  if (!VIMEO_HOSTS.has(host)) return null;
  const path = url.pathname.replace(/\/+$/, '');
  const match =
    host === 'player.vimeo.com'
      ? path.match(/^\/video\/(\d{1,12})()$/)
      : path.match(/^\/(?:channels\/[\w-]+\/|groups\/[\w-]+\/videos\/|(?:showcase|album)\/\d+\/video\/)?(\d{1,12})(?:\/([0-9a-f]{6,20}))?$/i);
  if (!match) return null;
  const hash = match[2] || url.searchParams.get('h') || '';
  const media: Media = /^[0-9a-f]{6,20}$/i.test(hash) ? { kind: 'vimeo', id: match[1]!, hash } : { kind: 'vimeo', id: match[1]! };
  return isValidMedia(media) ? media : null;
}

const SOUNDCLOUD_HOSTS = new Set(['soundcloud.com', 'www.soundcloud.com', 'm.soundcloud.com']);
/** First path parts that are SoundCloud's own pages, never a user's. */
const SOUNDCLOUD_PAGES = new Set(['discover', 'search', 'you', 'stream', 'upload', 'charts', 'stations', 'pages', 'tags', 'people', 'settings']);
/** Second path parts that are a user's lists, not a track. */
const SOUNDCLOUD_LISTS = new Set(['sets', 'tracks', 'likes', 'reposts', 'albums', 'popular-tracks', 'followers', 'following', 'comments']);

/**
 * A SoundCloud track link → `{kind:'soundcloud'}` (card SRC3): `soundcloud.com/<user>/<track>` and a private track's
 * `soundcloud.com/<user>/<track>/s-<key>`. Null for anything else (profiles, sets / playlists, likes, SoundCloud's own
 * pages): a set would play its tracks one after another inside the widget, where the room can't follow.
 */
export function parseSoundCloud(url: URL): Media | null {
  if (!SOUNDCLOUD_HOSTS.has(url.hostname.toLowerCase())) return null;
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length < 2 || parts.length > 3) return null;
  const [user, track, secret] = parts as [string, string, string | undefined];
  if (SOUNDCLOUD_PAGES.has(user.toLowerCase()) || SOUNDCLOUD_LISTS.has(track.toLowerCase())) return null;
  if (secret !== undefined && !/^s-/.test(secret)) return null;
  const media: Media = secret ? { kind: 'soundcloud', user, track, secret } : { kind: 'soundcloud', user, track };
  return isValidMedia(media) ? media : null;
}

/** Twitch / Kick paths that are the site's own pages, never a channel. */
const NOT_CHANNEL = /^(directory|videos|search|settings|subscriptions|inventory|wallet|drops|friends|messages|login|signup|downloads|jobs|turbo|p|store|categories|browse|following|dashboard|video|clips|privacy|terms|community-guidelines)$/i;

/**
 * Twitch (card SRC3): `twitch.tv/videos/<id>` (+ `player.twitch.tv/?video=v<id>`) → a past broadcast;
 * `clips.twitch.tv/<slug>`, `twitch.tv/<channel>/clip/<slug>` → a clip; `twitch.tv/<channel>` (+ `?channel=`) → its
 * live channel. Kick: `kick.com/<channel>` (+ `player.kick.com/<channel>`) → its live channel (Kick has no embed for
 * past broadcasts). Null for anything else.
 */
export function parseStream(url: URL): Media | null {
  const host = url.hostname.toLowerCase().replace(/^(www|m|go)\./, '');
  const parts = url.pathname.split('/').filter(Boolean);
  const q = url.searchParams;
  let media: Media | null = null;
  if (host === 'twitch.tv' || host === 'player.twitch.tv') {
    const video = parts[0] === 'videos' ? parts[1] : q.get('video')?.replace(/^v/, '');
    if (video) media = { kind: 'twitch', video };
    else if (parts[1] === 'clip' && parts[2]) media = { kind: 'twitch', clip: parts[2] };
    else if (parts.length === 1 && !NOT_CHANNEL.test(parts[0]!)) media = { kind: 'live', site: 'twitch', channel: parts[0]! };
    else if (q.get('channel')) media = { kind: 'live', site: 'twitch', channel: q.get('channel')! };
  } else if (host === 'clips.twitch.tv') {
    const clip = parts[0] === 'embed' ? q.get('clip') : parts.length === 1 ? parts[0] : null;
    if (clip) media = { kind: 'twitch', clip };
  } else if ((host === 'kick.com' || host === 'player.kick.com') && parts.length === 1 && !NOT_CHANNEL.test(parts[0]!)) {
    media = { kind: 'live', site: 'kick', channel: parts[0]! };
  }
  return media && isValidMedia(media) ? media : null;
}

/**
 * Card SRC4: a Kick page that is not a live channel (a past broadcast `kick.com/video/<uuid>`,
 * `kick.com/<channel>/videos/<uuid>`, a clip `kick.com/<channel>/clips/<id>` or `?clip=`). Kick's official embed shows
 * only live channels and has no control API, so these stay film pages (the extension syncs them on Kick itself).
 */
export function isKickPage(link: string): boolean {
  try {
    const url = new URL(link);
    return /^(www\.)?kick\.com$/i.test(url.hostname) && /^\/(video\/|[^/]+\/(videos|clips)\/)|[?&]clip=/i.test(url.pathname + url.search);
  } catch {
    return false;
  }
}

/** A Twitch / Kick item's own page on its site ("open on Twitch", the Test Lab). */
export function streamPage(media: { kind: 'twitch'; video: string } | { kind: 'twitch'; clip: string } | { kind: 'live'; site: 'twitch' | 'kick'; channel: string }): string {
  if (media.kind === 'live') return media.site === 'kick' ? `https://kick.com/${media.channel}` : `https://www.twitch.tv/${media.channel}`;
  return 'video' in media ? `https://www.twitch.tv/videos/${media.video}` : `https://clips.twitch.tv/${media.clip}`;
}

/** A SoundCloud track's own page (the widget's `url`, the title lookup and "open on SoundCloud"). */
export function soundcloudPage(media: { user: string; track: string; secret?: string }): string {
  return `https://soundcloud.com/${media.user}/${media.track}${media.secret ? `/${media.secret}` : ''}`;
}

/** Is this a TikTok short share link (vm. / vt.tiktok.com) the server has to resolve first? */
export function isTikTokShortLink(input: string): boolean {
  try {
    const url = new URL(/^[a-z]+:\/\//i.test(input.trim()) ? input.trim() : `https://${input.trim()}`);
    return TIKTOK_SHORT_HOSTS.has(url.hostname.toLowerCase()) && /^\/[A-Za-z0-9]{5,20}\/?$/.test(url.pathname);
  } catch {
    return false;
  }
}

/** May the server follow a TikTok redirect to this address? Only https on TikTok's own hosts, the default port and
 * no user-info (security review 2, L7). */
export function isTikTokHop(url: URL): boolean {
  return url.protocol === 'https:' && url.port === '' && url.username === '' && url.password === '' && /(^|\.)tiktok\.com$/.test(url.hostname.toLowerCase());
}

/** File extensions the browser's own player plays directly: video files and (card SRC3) audio files. */
const VIDEO_FILE = /\.(mp4|m4v|webm|ogv|ogg|mov|m3u8|mp3|m4a|aac|oga|opus|flac|wav)$/i;
/** Audio-only files among them (card SRC3): the player shows a music card instead of a black video box. */
const AUDIO_FILE = /\.(mp3|m4a|aac|oga|opus|flac|wav)$/i;

/** Is this address an HLS stream (`.m3u8`, card SRC3)? Played by the html5 player, through hls.js where needed. */
export function isHlsUrl(raw: string): boolean {
  try {
    return /\.m3u8$/i.test(new URL(raw).pathname);
  } catch {
    return false;
  }
}

/** Is this address an audio-only file (`.mp3`, `.m4a`, `.flac` …)? */
export function isAudioFileUrl(raw: string): boolean {
  try {
    return AUDIO_FILE.test(new URL(raw).pathname);
  } catch {
    return false;
  }
}

/**
 * Kullanıcının yapıştırdığı metni bir videoya çevirir:
 * - YouTube linkleri (watch, youtu.be, shorts, embed, live) ve çıplak 11 karakterlik ID → sitede oynar
 * - Video dosyası linkleri (.mp4, .webm...) → sitede oynar
 * - Diğer her web adresi → "sayfa": herkes kendi sekmesinde açar, eklenti senkronlar
 */
export function parseMediaInput(input: string): Media | null {
  const text = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(text)) return { kind: 'youtube', id: text };

  let url: URL;
  try {
    url = new URL(/^[a-z]+:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase();
  let youtubeId: string | null = null;
  let short = false;
  if (host === 'youtu.be') {
    youtubeId = url.pathname.split('/')[1] ?? null;
  } else if (YOUTUBE_HOSTS.has(host)) {
    if (url.pathname === '/watch') {
      youtubeId = url.searchParams.get('v');
    } else {
      const match = url.pathname.match(/^\/(shorts|embed|live|v)\/([^/?#]+)/);
      youtubeId = match?.[2] ?? null;
      short = match?.[1] === 'shorts';
    }
  }

  if (youtubeId !== null) {
    // Shorts linki dikey videodur: oda "Shorts görünümüne" geçer.
    const media: Media = short ? { kind: 'youtube', id: youtubeId, short: true } : { kind: 'youtube', id: youtubeId };
    return isValidMedia(media) ? media : null;
  }
  if (YOUTUBE_HOSTS.has(host)) return null;
  // TikTok videos play on our site through TikTok's official embed player (0.9.91.18), not as a film page.
  if (TIKTOK_HOSTS.has(host)) {
    const tiktok = parseTikTok(url);
    return tiktok && isValidMedia(tiktok) ? tiktok : null;
  }
  // Vimeo videos play on our site through Vimeo's own player (card P1); other Vimeo pages stay film pages.
  if (VIMEO_HOSTS.has(host)) {
    const vimeo = parseVimeo(url);
    if (vimeo) return vimeo;
  }
  // SoundCloud tracks play on our site through SoundCloud's own widget (card SRC3); other SoundCloud pages stay pages.
  if (SOUNDCLOUD_HOSTS.has(host)) {
    const soundcloud = parseSoundCloud(url);
    if (soundcloud) return soundcloud;
  }
  // Twitch and Kick (card SRC3): past broadcasts, clips and live channels in their own players.
  const stream = parseStream(url);
  if (stream) return stream;
  // "merhaba" gibi düz metinler adres sayılmasın: alan adında nokta olmalı.
  if (!host.includes('.') && host !== 'localhost') return null;

  const media: Media = { kind: VIDEO_FILE.test(url.pathname) ? 'html5' : 'page', url: url.toString() };
  return isValidMedia(media) ? media : null;
}

/**
 * Card MUS2: a playlist or album link of a music service whose lists can't be read from a link (Spotify's 2026 API
 * rules, no scraping): the service's name, else null. The room shows a card with the ways that work (a screenshot,
 * the song names, a YouTube Music link) instead of opening the service's page. Deezer too: its terms forbid reading its
 * lists for us (MUS4 dropped, 6 Dec 2026).
 */
const MUSIC_LISTS: [RegExp, string][] = [
  [/^(open\.spotify\.com\/(intl-[\w-]+\/)?(playlist|album)\/\w|spotify\.link\/\w|spotify:(playlist|album):\w)/i, 'Spotify'],
  [/^(embed\.)?music\.apple\.com\/([\w-]+\/)?(playlist|album)\//i, 'Apple Music'],
  [/^(listen\.)?tidal\.com\/(browse\/)?(playlist|album)\/\w/i, 'TIDAL'],
  [/^(deezer\.com\/([a-z]{2}\/)?(playlist|album)\/\d|link\.deezer\.com\/\w|deezer\.page\.link\/\w)/i, 'Deezer'],
];
export function musicList(input: string): string | null {
  const text = input.trim().replace(/^https?:\/\/(www\.)?/i, '');
  return /\s/.test(text) ? null : (MUSIC_LISTS.find(([re]) => re.test(text))?.[1] ?? null);
}

/**
 * Card CR2: a YouTube or YouTube Music playlist / album link (`/playlist?list=…`; an album's share link is a playlist
 * of its tracks, `OLAK5uy_…`) → the list id, else null. A `watch?v=…&list=…` link stays that one video, and mixes
 * (`RD…`), "liked" and "watch later" lists (private) are not playlists the API can read.
 */
export function parsePlaylist(input: string): string | null {
  const text = input.trim();
  let url: URL;
  try {
    url = new URL(/^[a-z]+:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null;
  }
  if (!YOUTUBE_HOSTS.has(url.hostname.toLowerCase()) || url.pathname !== '/playlist') return null;
  const list = url.searchParams.get('list');
  return isPlaylistId(list) ? list : null;
}

/** A playlist id the Data API can read (not a mix `RD…`, not `LL` / `WL` / `LM`). */
export function isPlaylistId(list: unknown): list is string {
  return typeof list === 'string' && /^[A-Za-z0-9_-]{13,64}$/.test(list) && !/^(RD|LL|WL|LM)/.test(list);
}

/** At most this many links from one paste go to the queue. */
export const MEDIA_LIST_MAX = 30;
/** At most this many TikTok short share links from one paste (each is one server lookup). */
export const TIKTOK_SHORT_MAX = 8;

/**
 * Many links pasted at once (0.9.90.7, Shorts step 2: "paste many links"): a list of YouTube / video file links,
 * separated by spaces, new lines or commas. Only tokens that really look like links count (a search such as
 * "funny cats" stays a search; an 11-letter word is never taken for a video id here). Film pages are left out (each
 * one moves everyone's tab, they are added one by one). Duplicates are dropped. Fewer than two links: `[]`.
 * TikTok app share links (`vm.` / `vt.tiktok.com`, card SH1 item 4) only the server can follow: they come back in
 * `items` as the link itself, in paste order, at most `TIKTOK_SHORT_MAX` (the Worker's lookup limit is 10 a minute).
 * `media` holds the links that need no lookup; `items` is everything in order.
 */
export function parseMediaList(input: string): { media: Media[]; skipped: number; items: (Media | string)[] } {
  const tokens = input
    .split(/[\s,]+/)
    .filter((token) => /^(https?:\/\/|www\.|youtu\.be\/|(m\.)?youtube\.com\/|(www\.|vm\.|vt\.)?tiktok\.com\/|(www\.)?vimeo\.com\/|(www\.|m\.)?soundcloud\.com\/|(www\.|m\.|clips\.)?twitch\.tv\/|kick\.com\/)/i.test(token));
  if (tokens.length < 2) return { media: [], skipped: 0, items: [] };
  const media: Media[] = [];
  const items: (Media | string)[] = [];
  let skipped = 0;
  let shortLinks = 0;
  for (const token of tokens) {
    if (isTikTokShortLink(token)) {
      if (items.includes(token)) continue;
      if (shortLinks >= TIKTOK_SHORT_MAX || items.length >= MEDIA_LIST_MAX) {
        skipped++;
        continue;
      }
      shortLinks++;
      items.push(token);
      continue;
    }
    const item = parseMediaInput(token);
    if (!item || item.kind === 'page') {
      skipped++;
      continue;
    }
    if (media.some((m) => sameMedia(m, item))) continue;
    if (items.length >= MEDIA_LIST_MAX) {
      skipped++;
      continue;
    }
    media.push(item);
    items.push(item);
  }
  return items.length >= 2 ? { media, skipped, items } : { media: [], skipped: 0, items: [] };
}

export function sameMedia(a: Media | null, b: Media | null): boolean {
  if (a === null || b === null) return a === b;
  if (a.kind === 'youtube' && b.kind === 'youtube') return a.id === b.id;
  if (a.kind === 'tiktok' || b.kind === 'tiktok') return a.kind === 'tiktok' && b.kind === 'tiktok' && a.id === b.id;
  if (a.kind === 'vimeo' || b.kind === 'vimeo') return a.kind === 'vimeo' && b.kind === 'vimeo' && a.id === b.id;
  if (a.kind === 'soundcloud' || b.kind === 'soundcloud') return a.kind === 'soundcloud' && b.kind === 'soundcloud' && a.user === b.user && a.track === b.track;
  if (a.kind === 'twitch' || a.kind === 'live') return JSON.stringify(a) === JSON.stringify(b);
  if (a.kind === 'test' || b.kind === 'test') return a.kind === b.kind;
  if ((a.kind === 'html5' || a.kind === 'page' || a.kind === 'radio') && b.kind === a.kind) return a.url === b.url;
  return false;
}

/**
 * İki adres aynı sayfa mı? Adres çubuğundaki # kısmı ve sondaki / farkı
 * önemsenmez (siteler bunları kendiliğinden değiştirebiliyor).
 */
export function samePage(a: string, b: string): boolean {
  const normalize = (raw: string) => {
    try {
      const url = new URL(raw);
      url.hash = '';
      return url.toString().replace(/\/$/, '');
    } catch {
      return raw;
    }
  };
  return normalize(a) === normalize(b);
}

/** Closing punctuation a shared text may put right after a link. */
const TRAILING = new Set(['.', ',', ';', ':', '!', '?', ')', ']', '}', '»', '”', '’']);

/**
 * PWA1: the link in something shared to the installed app (Android's share sheet sends `url`, `text`, `title`; a
 * YouTube share puts "Title https://youtu.be/…" in `text`). The first http(s) link found, closing punctuation trimmed,
 * at most 2000 characters; null when there is none.
 */
export function sharedLink(...parts: Array<string | null | undefined>): string | null {
  for (const part of parts) {
    // Capped first, and the closing punctuation trimmed with a loop, not a regex (CodeQL: a `[…]+$` on a long run of
    // "!" backtracks in quadratic time).
    const found = typeof part === 'string' ? /https?:\/\/[^\s<>"']+/i.exec(part.slice(0, 4096)) : null;
    if (!found) continue;
    let end = found[0].length;
    while (end > 0 && TRAILING.has(found[0][end - 1]!)) end--;
    const link = found[0].slice(0, end);
    try {
      const url = new URL(link);
      if ((url.protocol === 'http:' || url.protocol === 'https:') && link.length <= 2000) return url.href;
    } catch {
      // Not a real address: look at the next part.
    }
  }
  return null;
}
