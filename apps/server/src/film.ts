import { readCapped } from './fallback.ts';
import { labServer } from './lab.ts';
import {
  cleanFilmTitle,
  fakeFilmDetails,
  fakeFilmSearch,
  FILM_CACHE_S,
  FILM_RAW_MAX,
  isFilmId,
  parseFilmDetails,
  parseFilmSearch,
  tmdbMovieUrl,
  tmdbSearchUrl,
  tmdbSimilarUrl,
  type FilmDetailsAnswer,
  type FilmLang,
  type FilmSearchAnswer,
} from '@swm/shared/film-data';

/**
 * Card FILM1: film details from TMDB, only after the host pressed "🔎 Find film details".
 * - `POST /api/film/search?hl=en|tr` (body `q=<page title>`, security M6: never in the address or the logs) cleans the
 *   title (`cleanFilmTitle`) and asks TMDB's `search/movie`; the host then confirms one result.
 * - `GET /api/film/movie?id=<tmdb id>&hl=en|tr`: one confirmed film's poster, year, genres and 3 films like it.
 * - `GET /api/film/status` → `{on}`.
 * The `TMDB_TOKEN` secret (TMDB's "API Read Access Token") goes only into the header of the call to api.themoviedb.org,
 * never into an answer, a log line or a cache key. TMDB sees our server and a film's name, nothing about a person.
 * Answers are cached 30 days (TMDB allows 6 months); only real calls count against `FILM_LIMIT` (its own bucket, R5-2). Without the secret
 * the answer is `{error:'off'}`, except on a local lab server, which answers from the made-up `FAKE_FILMS`.
 */
const TIMEOUT_MS = 6000;

const cacheKey = (origin: string, path: string) => new Request(`${origin}/__cache/${path}`);
function json(answer: FilmSearchAnswer | FilmDetailsAnswer, maxAge = 0): Response {
  return new Response(JSON.stringify(answer), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': maxAge > 0 ? `public, max-age=${maxAge}` : 'no-store' },
  });
}
const langOf = (url: URL): FilmLang => (url.searchParams.get('hl') === 'tr' ? 'tr' : 'en');

type Source = { token: string } | { fake: true } | null;
function source(request: Request, env: Env): Source {
  const token = env.TMDB_TOKEN?.trim();
  if (token) return { token };
  return labServer(env, request) ? { fake: true } : null;
}

async function callTmdb(address: string, token: string): Promise<{ ok: true; body: unknown } | { ok: false; status: number | 'no answer' }> {
  try {
    const response = await fetch(address, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } });
    const body: unknown = await response.json().catch(() => null);
    if (response.ok) return { ok: true, body };
    return { ok: false, status: response.status };
  } catch {
    return { ok: false, status: 'no answer' };
  }
}
/** Only the call's name and status reach the Worker's logs (never the token, a title or an address). */
const failed = (what: string, status: number | 'no answer') => {
  console.warn(`tmdb: ${what} answered ${status}`);
  return json({ error: status === 429 ? 'busy' : 'failed' });
};

export async function filmSearch(request: Request, url: URL, env: Env, ipKey: () => Promise<string>): Promise<Response> {
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const text = await readCapped(request, FILM_RAW_MAX * 4 + 64).catch(() => null);
  const clean = cleanFilmTitle(text ? (new URLSearchParams(text).get('q') ?? '') : '');
  if (!clean) return new Response('Missing title', { status: 400 });
  const query = clean.year ? `${clean.title} (${clean.year})` : clean.title;
  const src = source(request, env);
  if (!src) return json({ error: 'off' });
  if ('fake' in src) return json({ query, items: fakeFilmSearch(clean.title) });

  const lang = langOf(url);
  const cache = caches.default;
  const key = cacheKey(url.origin, `film-search1?q=${encodeURIComponent(clean.title)}&y=${clean.year ?? ''}&hl=${lang}`);
  const cached = await cache.match(key);
  if (cached) return cached;
  if (env.FILM_LIMIT && !(await env.FILM_LIMIT.limit({ key: await ipKey() })).success) return json({ error: 'busy' });

  let answer = await callTmdb(tmdbSearchUrl(clean.title, lang, clean.year), src.token);
  // A wrong year in a page title should not hide the film: once more without it.
  if (answer.ok && clean.year && parseFilmSearch(answer.body).length === 0) answer = await callTmdb(tmdbSearchUrl(clean.title, lang), src.token);
  if (!answer.ok) return failed('search', answer.status);
  const response = json({ query, items: parseFilmSearch(answer.body) }, FILM_CACHE_S);
  await cache.put(key, response.clone());
  return response;
}

export async function filmMovie(request: Request, url: URL, env: Env, ipKey: () => Promise<string>): Promise<Response> {
  if (request.method !== 'GET') return new Response('Method not allowed', { status: 405 });
  const raw = url.searchParams.get('id') ?? '';
  const id = /^\d{1,9}$/.test(raw) ? Number(raw) : NaN;
  if (!isFilmId(id)) return new Response('Bad id', { status: 400 });
  const src = source(request, env);
  if (!src) return json({ error: 'off' });
  if ('fake' in src) {
    const film = fakeFilmDetails(id);
    return json(film ? { film } : { error: 'failed' });
  }

  const lang = langOf(url);
  const cache = caches.default;
  const key = cacheKey(url.origin, `film-movie1?id=${id}&hl=${lang}`);
  const cached = await cache.match(key);
  if (cached) return cached;
  if (env.FILM_LIMIT && !(await env.FILM_LIMIT.limit({ key: await ipKey() })).success) return json({ error: 'busy' });

  const [movie, similar] = await Promise.all([callTmdb(tmdbMovieUrl(id, lang), src.token), callTmdb(tmdbSimilarUrl(id, lang), src.token)]);
  if (!movie.ok) return failed('movie', movie.status);
  const film = parseFilmDetails(movie.body, similar.ok ? similar.body : null);
  if (!film) return json({ error: 'failed' });
  const response = json({ film }, similar.ok ? FILM_CACHE_S : 0);
  if (similar.ok) await cache.put(key, response.clone());
  return response;
}

/** `GET /api/film/status` → `{on}`: whether film details are set up (the dialog says "not available yet" if not). */
export function filmStatus(request: Request, env: Env): Response {
  return new Response(JSON.stringify({ on: source(request, env) !== null }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
