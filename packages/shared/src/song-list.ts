/**
 * Card MUS3: a pasted song list ("Artist – Title" lines, "Title by Artist", numbered lists, a table copied from a
 * music app) → song lines the room finds on YouTube one at a time. Pure and small: the room's lazy song chunk, the
 * server and the tests use it. No AI, no network.
 */
import type { SearchResult } from './youtube-search.ts';

/** At most this many songs from one paste (the room's queue holds 100). */
export const SONG_LIST_MAX = 50;
/** The longest song line kept ("Artist – Title"), in characters. */
export const SONG_TEXT_MAX = 120;
/** A song length the room trusts (seconds); longer is a mix or an album, not a song. */
export const SONG_LEN_MAX = 3600;
/** Per room and UTC day: songs the room may search on YouTube (cache hits are free). YTQ1 raises it later. */
export const SONG_DAY_CAP = 40;
/** "Wrong song?" walks this many results of the one search (the same cached page, no new search). */
export const SONG_PICKS = 5;

/** One song as the room keeps it: the text (`q`) and its length when the source gave one. */
export interface SongLine {
  q: string;
  len?: number;
}

const URL_LIKE = /(https?:\/\/|www\.)\S/i;
const DURATION = /^(?:(\d{1,2}):)?(\d{1,2}):(\d{2})$/;
/** A line is cut to this many characters before any matching (every pattern below then runs on a short string). */
const LINE_MAX = 300;
// The patterns run after spaces are collapsed to one, so each needs at most one space (CodeQL: no polynomial regex).
/** A leading "1.", "01 -", "#3", "1)", "•", "-", "*" (a numbered or bulleted list). */
const LEAD = /^(?:#?\d{1,3} ?[.):-]? |[•·*\-–—▶►] ?)/;
/** " - ", " – ", " — " between artist and title. */
const DASH = / [-–—] /;
/** A length at the end: "… 3:45" or "… (3:45)". */
const TAIL = / ?\(?(\d{1,2}:\d{2}(?::\d{2})?)\)?$/;

function seconds(text: string): number | null {
  const m = text.trim().match(DURATION);
  if (!m) return null;
  const total = Number(m[1] ?? 0) * 3600 + Number(m[2]) * 60 + Number(m[3]);
  return total > 0 && total <= SONG_LEN_MAX ? total : null;
}

/** One pasted line → a song, or null for an empty line, a link, a header or a bare number. */
export function songFromLine(raw: string): SongLine | null {
  let len: number | undefined;
  // A table copied from a music app: tab-separated columns. Numbers and lengths are dropped, the first two text
  // columns (title, artist or the other way round) make the song; a third (album, date) is left out.
  let line = raw.slice(0, LINE_MAX);
  if (line.includes('\t')) {
    const cols: string[] = [];
    for (const col of line.split('\t').map((c) => c.trim())) {
      const s = seconds(col);
      if (s !== null) len ??= s;
      else if (col && !/^#?\d{1,4}$/.test(col) && !/^\d{4}-\d{2}-\d{2}/.test(col)) cols.push(col);
    }
    line = cols.slice(0, 2).join(' – ');
  }
  line = line.replace(/\s+/g, ' ').trim().replace(LEAD, '').trim();
  const tail = line.match(TAIL);
  if (tail && tail.index! > 0) {
    const s = seconds(tail[1]!);
    if (s !== null) {
      len ??= s;
      line = line.slice(0, tail.index).trim();
    }
  }
  if (!line || URL_LIKE.test(line) || !/\p{L}/u.test(line)) return null;
  if (/^(title|artist|album|song|şarkı|sanatçı|başlık)s?$/i.test(line)) return null;
  // "Title by Artist" → "Artist – Title" (the order YouTube's art tracks use).
  const by = DASH.test(line) ? -1 : line.toLowerCase().lastIndexOf(' by ');
  if (by > 0 && by + 4 < line.length) line = `${line.slice(by + 4)} – ${line.slice(0, by)}`;
  else line = line.replace(DASH, ' – ');
  const q = Array.from(line).slice(0, SONG_TEXT_MAX).join('').trim();
  if (q.length < 2 || q.split(' ').length > 20) return null;
  return len === undefined ? { q } : { q, len };
}

/**
 * The parsing entry point the add box calls on paste (and MUS5's screenshot reader with its lines): the text's songs,
 * or null when it doesn't look like a song list. A list is two or more song lines, no links, and either most lines
 * have an "Artist – Title" shape or every line is short. Same songs twice are kept once; at most SONG_LIST_MAX.
 */
export function songLinesFrom(text: string): SongLine[] | null {
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  if (lines.length < 2 || lines.some((l) => URL_LIKE.test(l))) return null;
  const songs: SongLine[] = [];
  const seen = new Set<string>();
  let shaped = 0;
  for (const raw of lines) {
    const song = songFromLine(raw);
    if (!song) continue;
    if (song.q.includes(' – ') || song.len !== undefined) shaped++;
    const key = songKey(song.q);
    if (seen.has(key)) continue;
    seen.add(key);
    songs.push(song);
  }
  if (songs.length < 2) return null;
  const short = songs.every((s) => s.q.length <= 80 && s.q.split(' ').length <= 12);
  if (shaped * 2 < songs.length && !short) return null;
  return songs.slice(0, SONG_LIST_MAX);
}

/**
 * The cache key of a song: lower case, accents and punctuation gone, "(Official Video)", "[Lyrics]", "feat. …" and
 * "remastered" removed, so "Queen - Bohemian Rhapsody (Remastered 2011)" and "queen – bohemian rhapsody" are one song.
 */
export function songKey(q: string): string {
  return q
    .slice(0, 300)
    .toLocaleLowerCase('en')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/ı/g, 'i')
    .replace(/[([{][^)\]}]*(official|video|audio|lyric|remaster|visuali[sz]er|hd|4k)[^)\]}]*[)\]}]/g, ' ')
    .replace(/\s(feat|ft|featuring)\.?\s.*$/, ' ')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .slice(0, 200);
}

/** Words that mark another version than the record (unless the song itself asks for it). */
const OTHER_VERSION = /\b(live|cover|karaoke|instrumental|remix|sped up|slowed|nightcore|8d|reaction|tutorial|lesson|1 hour|10 hours)\b/;

/**
 * The search's results, best first, for "Artist – Title" (`len` in seconds when known): YouTube's automatic art-track
 * channels (" - Topic", the studio recording) first, then the artist's own channel; live versions, covers, remixes and
 * hour-long mixes last; with a known length, a video more than 10 s off goes down. Ties keep YouTube's order.
 */
export function rankSongResults(results: readonly SearchResult[], q: string, len?: number): SearchResult[] {
  const wanted = songKey(q);
  const artist = songKey(q.split(' – ')[0] ?? '');
  const score = (r: SearchResult): number => {
    let s = 0;
    const channel = songKey(r.channel.replace(/\s-\sTopic$/, '').replace(/vevo$/i, ''));
    if (/\s-\sTopic$/.test(r.channel)) s += 3;
    if (channel && (wanted.includes(channel) || (artist && channel.includes(artist)))) s += 2;
    const title = songKey(r.title);
    const extra = title.match(OTHER_VERSION);
    if (extra && !wanted.includes(extra[1]!)) s -= 3;
    if (r.live) s -= 10;
    if (r.short) s -= 2;
    if (len !== undefined && r.duration !== null && Math.abs(r.duration - len) > 10) s -= 4;
    if (r.duration !== null && r.duration > 15 * 60) s -= 3;
    return s;
  };
  return results
    .map((r, i) => ({ r, i, s: score(r) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.r)
    .slice(0, SONG_PICKS);
}

/**
 * Card YT-SONG30: YouTube's 30 days for keeping API data (the same as `TITLE_MAX_AGE_MS` in room-logic.ts, a unit test
 * checks it). Its own copy, so the room page's shared chunk doesn't pull room-logic in through this file.
 */
export const SONG_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Card YT-SONG30 (YouTube Developer Policies III.E.4.d): when YouTube gave a cached hit list, read from its body
 * `{ at, hits }`. A copy keeps that time, so the 30 days count from YouTube's answer, not from the copy. Null (look the
 * song up again) for an old body without a time (a bare list), a time in the future, or one more than 30 days ago.
 */
export function songCacheAt(body: unknown, now: number): number | null {
  if (typeof body !== 'object' || body === null || Array.isArray(body)) return null;
  const at = (body as { at?: unknown }).at;
  if (typeof at !== 'number' || !Number.isFinite(at) || at > now + 60_000 || now - at > SONG_MAX_AGE_MS) return null;
  return Math.min(at, now);
}

/**
 * Card YT-SONG30: a room's song memory without the entries YouTube answered more than 30 days ago (or of unknown
 * age). The same object when nothing goes, so a caller writes storage only on a change.
 */
export function freshSongMemory<T extends { at: number }>(memory: Readonly<Record<string, T>>, now: number): Record<string, T> {
  const keep = Object.entries(memory).filter(([, v]) => typeof v?.at === 'number' && Number.isFinite(v.at) && now - v.at <= SONG_MAX_AGE_MS);
  return keep.length === Object.keys(memory).length ? (memory as Record<string, T>) : Object.fromEntries(keep);
}

/** Card YT-SONG30: when the oldest entry of a room's song memory turns 30 days old (null: the memory is empty). */
export function songMemoryDue(memory: Readonly<Record<string, { at: number }>>): number | null {
  const times = Object.values(memory).map((v) => v.at).filter((t) => Number.isFinite(t));
  return times.length ? Math.min(...times) + SONG_MAX_AGE_MS : null;
}
