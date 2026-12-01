// P-LEGAL-D (LEGAL2 review §3): a deletion request (KVKK article 11 / GDPR article 17) is answered at once instead of
// waiting for the room to delete itself (24 hours empty, 30 days for a saved room). The owner calls
//   POST /api/admin/wipe/<room id>   with the header  X-Wipe-Token: <the Worker secret WIPE_TOKEN>
// and the room object deletes everything it stored (runbook: docs/internal/breach-plan.md "Deleting one room").
// Without the secret (or with one shorter than WIPE_TOKEN_MIN) the route is refused, like `/api/youtube/usage`.
import { ROOM_ID_PATTERN } from '@swm/shared/protocol';
import { sameText } from './usage.ts';

/** A `WIPE_TOKEN` shorter than this is treated as missing (a weak secret must not delete rooms). */
export const WIPE_TOKEN_MIN = 32;

export async function wipeRoom(request: Request, env: Env, roomId: string, ipKey: () => Promise<string>): Promise<Response> {
  await request.body?.cancel().catch(() => {});
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  // Guesses are limited (the saved-room lookups' limit, its own key), and a short secret never counts.
  if (env.ROOM_INFO_LIMIT && !(await env.ROOM_INFO_LIMIT.limit({ key: `wipe:${await ipKey()}` })).success) {
    return new Response('Too many requests', { status: 429 });
  }
  const given = (request.headers.get('X-Wipe-Token') ?? '').trim();
  const key = (env.WIPE_TOKEN ?? '').trim();
  if (key.length < WIPE_TOKEN_MIN || !(await sameText(given, key))) return new Response('Forbidden', { status: 403 });
  if (!ROOM_ID_PATTERN.test(roomId)) return new Response('Invalid room id', { status: 400 });
  // A fresh request: only the path and the Worker's own header reach the room (no client header, no body).
  const stub = env.ROOMS.get(env.ROOMS.idFromName(roomId));
  const answer = await stub.fetch('https://room/__wipe', { method: 'POST', headers: { 'X-SWM-Wipe': '1' } });
  console.log(`[wipe] room deleted on request (${answer.status})`);
  return new Response(answer.body, { status: answer.status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
}
