import { readWords } from './youtube.ts';
import { RADIO_RESULTS, parseRadioBrowser, type RadioAnswer } from '@swm/shared/radio';
import { normalizeQuery } from '@swm/shared/youtube-search';

/**
 * Web radio (card SRC3): `POST /api/radio/search` (the words in the body, security M6) asks Radio Browser, a free and
 * keyless community directory (`all.api.radio-browser.info` picks one of its servers), for stations by name, most
 * listened first, broken ones left out. Answers are cached for an hour per words and only real calls count against
 * `SEARCH_LIMIT`. Nothing about the person is sent: Radio Browser sees the words and our Worker. The stations' streams
 * are played by the viewers' browsers (`{kind:'radio', url}`); this Worker never opens them.
 */
const TIMEOUT_MS = 6000;
const SEARCH_TTL_S = 3600;
const API = 'https://all.api.radio-browser.info/json/stations/search';

function json(answer: RadioAnswer, maxAge = 0): Response {
  return new Response(JSON.stringify(answer), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': maxAge > 0 ? `public, max-age=${maxAge}` : 'no-store' },
  });
}

export async function radio(request: Request, url: URL, env: Env, ipKey: () => Promise<string>): Promise<Response> {
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  const query = normalizeQuery(await readWords(request));
  if (query === null) return new Response('Missing query', { status: 400 });
  const cache = caches.default;
  const key = new Request(`${url.origin}/__cache/radio-search1?q=${encodeURIComponent(query)}`);
  const cached = await cache.match(key);
  if (cached) return cached;
  if (env.SEARCH_LIMIT && !(await env.SEARCH_LIMIT.limit({ key: await ipKey() })).success) return json({ error: 'busy' });
  try {
    const params = new URLSearchParams({ name: query, limit: String(RADIO_RESULTS * 3), hidebroken: 'true', order: 'clickcount', reverse: 'true' });
    // Radio Browser asks clients to name themselves in the User-Agent.
    const response = await fetch(`${API}?${params}`, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { Accept: 'application/json', 'User-Agent': 'Moviemigo/1.0' } });
    if (!response.ok) return json({ error: 'failed' });
    const answer = json({ items: parseRadioBrowser(await response.json()) }, SEARCH_TTL_S);
    await cache.put(key, answer.clone());
    return answer;
  } catch {
    return json({ error: 'failed' });
  }
}
