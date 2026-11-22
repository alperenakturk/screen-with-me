import { cleanText } from './protocol.ts';

/**
 * Card FILM1 (Research LB1, `docs/internal/research/film-data.md`): film details from TMDB, only when the host asks
 * ("🔎 Find film details", off by default). The Worker holds the `TMDB_TOKEN` secret and is the only one that talks to
 * TMDB (`/api/film/search`, `/api/film/movie`); TMDB sees our server and a film's name, never a person. This file holds
 * the pure parts both sides share: cleaning a page title into a search, the TMDB calls' addresses, turning TMDB's JSON
 * into our small answers (every text through `cleanText`, posters only as TMDB image paths) and a fake answer for the
 * Test Lab and local test servers.
 */

/** Search results the host can pick from. */
export const FILM_RESULTS = 5;
/** "Next time? 3 films like this". */
export const FILM_SIMILAR = 3;
/** TMDB allows caching its data for at most 6 months; we keep answers 30 days. */
export const FILM_CACHE_S = 30 * 24 * 3600;
/** Longest search text after cleaning. */
export const FILM_QUERY_MAX = 100;
/** The raw page title a client may send (the POST body is capped at this plus the form's own bytes). */
export const FILM_RAW_MAX = 300;
/** Posters come only from TMDB's image host (the page's CSP allows exactly this host). */
export const TMDB_IMAGE_HOST = 'image.tmdb.org';
const TITLE_MAX = 120;
const GENRE_MAX = 30;

/** A TMDB movie id: a positive whole number. */
export function isFilmId(x: unknown): x is number {
  return typeof x === 'number' && Number.isInteger(x) && x > 0 && x < 1e9;
}

/** A TMDB image path such as `/kqjL17yufvn9OVLyXYpvtyrFfak.jpg` (never a full address from an answer). */
const POSTER = /^\/[A-Za-z0-9_-]{4,64}\.(jpg|png)$/;
export function isPosterPath(x: unknown): x is string {
  return typeof x === 'string' && POSTER.test(x);
}
export function posterUrl(path: string, size: 'w92' | 'w185' | 'w342' = 'w185'): string {
  return `https://${TMDB_IMAGE_HOST}/t/p/${size}${path}`;
}
/** The film's page on TMDB (each card's credit and suggestion links there). */
export function tmdbPage(id: number): string {
  return `https://www.themoviedb.org/movie/${id}`;
}

export interface FilmHit {
  id: number;
  title: string;
  year?: number;
  /** A TMDB image path (`posterUrl` makes the address). */
  poster?: string;
}

export interface FilmDetails extends FilmHit {
  genres: string[];
  /** Minutes. */
  runtime?: number;
  /** Up to FILM_SIMILAR films like this one (TMDB's recommendations). */
  similar: FilmHit[];
}

/**
 * - `off`: the server has no `TMDB_TOKEN` yet: the dialog says "not available yet".
 * - `busy`: this address looked up too often in the last minute (shared with the other searches).
 * - `failed`: anything else (network, a TMDB error, an unknown id).
 */
export type FilmError = 'off' | 'busy' | 'failed';
export type FilmSearchAnswer = { query: string; items: FilmHit[] } | { error: FilmError };
export type FilmDetailsAnswer = { film: FilmDetails } | { error: FilmError };

export type FilmLang = 'en' | 'tr';
const tmdbLang = (lang: FilmLang) => (lang === 'tr' ? 'tr-TR' : 'en-US');

/** Words around a film's name on a film page or in a file name that are not the name. */
const NOISE = [
  /\b(watch|stream|streaming)( (the )?(full )?(movie|film))?( online)?( free)?( in hd)?\b/gi,
  /\b(full (movie|film)|online|free|hd|uhd|4k|2160p|1080p|720p|480p|360p|bluray|blu-ray|brrip|bdrip|webrip|web-dl|webdl|web|hdrip|dvdrip|hdtv|x264|x265|h264|h265|hevc|aac|ac3|dts|10bit|remux|proper|repack|extended|unrated|dubbed|subbed|subtitles?|eng|multi)\b/gi,
  /\b(izle|full izle|hd izle|türkçe dublaj|turkce dublaj|altyazılı|altyazili|tek parça|tek parca|film izle)\b/gi,
];

/**
 * A page's title (or a file name) → the words to search and the year, if one is in it. "Watch The Film (2019) – Site"
 * → `{title:'The Film', year:2019}`. Returns null when nothing is left to search for.
 */
export function cleanFilmTitle(raw: string): { title: string; year?: number } | null {
  let text = cleanText(String(raw ?? ''), FILM_RAW_MAX);
  // A file name: no extension; dots and underscores were spaces.
  text = text.replace(/\.(mp4|mkv|webm|m4v|mov|avi|m3u8|mpd)$/i, '');
  if (!/\s/.test(text) && /[._]/.test(text)) text = text.replace(/[._]+/g, ' ');
  // The site's name after a separator ("Name | Site", "Name – Site", "Name - Site"): keep the first part that is more
  // than site words ("Watch online | Name" keeps "Name").
  const parts = text.split(/\s+[|–—·•»]\s+|\s+-\s+|\s*\|\s*/).map((p) => p.trim()).filter((p) => /[\p{L}\p{N}]/u.test(p));
  if (parts.length > 1) text = parts.find((p) => /[\p{L}\p{N}]/u.test(NOISE.reduce((t, n) => t.replace(n, ' '), p))) ?? parts[0]!;
  let year: number | undefined;
  const now = new Date().getFullYear();
  const yearMatch = text.match(/[([]\s*((?:18|19|20)\d{2})\s*[)\]]|\b((?:19|20)\d{2})\b(?!.*\b(?:19|20)\d{2}\b)/);
  if (yearMatch) {
    const y = Number(yearMatch[1] ?? yearMatch[2]);
    if (y >= 1880 && y <= now + 2) year = y;
    // The name ends where the year starts ("Name 2019 1080p …"); a name that is only a year stays as it is.
    const before = text.slice(0, yearMatch.index).trim();
    if (/\p{L}/u.test(before)) text = before;
  }
  for (const noise of NOISE) text = text.replace(noise, ' ');
  text = text
    .replace(/[([][^)\]]*[)\]]/g, ' ')
    .replace(/[^\p{L}\p{N}'’&:!?,.\- ]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s\-:,.]+|[\s\-:,]+$/g, '')
    .trim()
    .slice(0, FILM_QUERY_MAX)
    .trim();
  if (!/\p{L}|\p{N}/u.test(text)) return null;
  return year ? { title: text, year } : { title: text };
}

const API = 'https://api.themoviedb.org/3';
export function tmdbSearchUrl(query: string, lang: FilmLang, year?: number): string {
  const url = new URL(`${API}/search/movie`);
  url.searchParams.set('query', query);
  url.searchParams.set('include_adult', 'false');
  url.searchParams.set('language', tmdbLang(lang));
  url.searchParams.set('page', '1');
  if (year) url.searchParams.set('year', String(year));
  return url.toString();
}
export function tmdbMovieUrl(id: number, lang: FilmLang): string {
  return `${API}/movie/${id}?language=${tmdbLang(lang)}`;
}
export function tmdbSimilarUrl(id: number, lang: FilmLang): string {
  return `${API}/movie/${id}/recommendations?language=${tmdbLang(lang)}&page=1`;
}

function record(x: unknown): Record<string, unknown> | null {
  return x && typeof x === 'object' && !Array.isArray(x) ? (x as Record<string, unknown>) : null;
}

/** One movie of a TMDB answer → our hit (null: not a usable movie, or one for adults). */
export function parseHit(x: unknown): FilmHit | null {
  const m = record(x);
  if (!m || m.adult === true || !isFilmId(m.id)) return null;
  const title = cleanText(typeof m.title === 'string' ? m.title : '', TITLE_MAX).trim();
  if (!title) return null;
  const hit: FilmHit = { id: m.id, title };
  const year = typeof m.release_date === 'string' ? Number(m.release_date.slice(0, 4)) : NaN;
  if (Number.isInteger(year) && year >= 1870 && year < 2200) hit.year = year;
  if (isPosterPath(m.poster_path)) hit.poster = m.poster_path;
  return hit;
}

function hits(body: unknown, max: number, skip?: number): FilmHit[] {
  const list = record(body)?.results;
  if (!Array.isArray(list)) return [];
  const out: FilmHit[] = [];
  for (const item of list) {
    const hit = parseHit(item);
    if (hit && hit.id !== skip && !out.some((h) => h.id === hit.id)) out.push(hit);
    if (out.length >= max) break;
  }
  return out;
}

/** TMDB's `search/movie` answer → our results (adult titles and broken entries dropped). */
export function parseFilmSearch(body: unknown): FilmHit[] {
  return hits(body, FILM_RESULTS);
}

/** TMDB's `movie/{id}` + `movie/{id}/recommendations` answers → our details (null: no usable movie). */
export function parseFilmDetails(movie: unknown, recommendations: unknown): FilmDetails | null {
  const hit = parseHit(movie);
  if (!hit) return null;
  const m = record(movie)!;
  const genres: string[] = [];
  if (Array.isArray(m.genres)) {
    for (const g of m.genres) {
      const name = cleanText(typeof record(g)?.name === 'string' ? (record(g)!.name as string) : '', GENRE_MAX).trim();
      if (name && !genres.includes(name)) genres.push(name);
      if (genres.length >= 3) break;
    }
  }
  const details: FilmDetails = { ...hit, genres, similar: hits(recommendations, FILM_SIMILAR, hit.id) };
  if (Number.isInteger(m.runtime) && (m.runtime as number) > 0 && (m.runtime as number) < 2000) details.runtime = m.runtime as number;
  return details;
}

/** The client's check of a search answer (only the fields above, every text short). */
export function readFilmSearch(x: unknown): FilmSearchAnswer {
  const m = record(x);
  if (!m) return { error: 'failed' };
  if (m.error === 'off' || m.error === 'busy') return { error: m.error };
  if (!Array.isArray(m.items) || typeof m.query !== 'string') return { error: 'failed' };
  return { query: cleanText(m.query, FILM_QUERY_MAX), items: m.items.map(readHit).filter((h): h is FilmHit => h !== null).slice(0, FILM_RESULTS) };
}

function readHit(x: unknown): FilmHit | null {
  const m = record(x);
  if (!m || !isFilmId(m.id) || typeof m.title !== 'string') return null;
  const title = cleanText(m.title, TITLE_MAX).trim();
  if (!title) return null;
  const hit: FilmHit = { id: m.id, title };
  if (Number.isInteger(m.year)) hit.year = m.year as number;
  if (isPosterPath(m.poster)) hit.poster = m.poster;
  return hit;
}

/** The client's check of a details answer. */
export function readFilmDetails(x: unknown): FilmDetailsAnswer {
  const m = record(x);
  if (!m) return { error: 'failed' };
  if (m.error === 'off' || m.error === 'busy') return { error: m.error };
  const f = record(m.film);
  const hit = readHit(f);
  if (!f || !hit) return { error: 'failed' };
  const genres = Array.isArray(f.genres) ? f.genres.filter((g): g is string => typeof g === 'string').map((g) => cleanText(g, GENRE_MAX)).filter(Boolean).slice(0, 3) : [];
  const similar = Array.isArray(f.similar) ? f.similar.map(readHit).filter((h): h is FilmHit => h !== null).slice(0, FILM_SIMILAR) : [];
  const film: FilmDetails = { ...hit, genres, similar };
  if (Number.isInteger(f.runtime)) film.runtime = f.runtime as number;
  return { film };
}

/**
 * The fake TMDB the Test Lab (`film.details`) and local test servers (`SWM_LAB_SERVER`, no `TMDB_TOKEN`) answer from:
 * made-up films, no posters (no real film is named; store screenshots use these too).
 */
export const FAKE_FILMS: FilmDetails[] = [
  { id: 900001, title: 'The Lighthouse Keeper', year: 2019, genres: ['Drama', 'Mystery'], runtime: 112, similar: [] },
  { id: 900002, title: 'The Lighthouse Keeper Returns', year: 2023, genres: ['Drama'], runtime: 104, similar: [] },
  { id: 900003, title: 'Night Train to Harbor', year: 2017, genres: ['Thriller'], runtime: 98, similar: [] },
  { id: 900004, title: 'Paper Moons', year: 2021, genres: ['Comedy', 'Romance'], runtime: 95, similar: [] },
  { id: 900005, title: 'Salt and Static', year: 2015, genres: ['Science Fiction'], runtime: 121, similar: [] },
];
for (const film of FAKE_FILMS) film.similar = FAKE_FILMS.filter((f) => f.id !== film.id).slice(0, FILM_SIMILAR).map(({ id, title, year }) => (year ? { id, title, year } : { id, title }));

const hitOf = ({ id, title, year, poster }: FilmDetails): FilmHit => ({ id, title, ...(year ? { year } : {}), ...(poster ? { poster } : {}) });
export function fakeFilmSearch(query: string): FilmHit[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const match = FAKE_FILMS.filter((f) => words.some((w) => f.title.toLowerCase().includes(w)));
  return (match.length ? match : FAKE_FILMS).slice(0, FILM_RESULTS).map(hitOf);
}
export function fakeFilmDetails(id: number): FilmDetails | null {
  return FAKE_FILMS.find((f) => f.id === id) ?? null;
}
