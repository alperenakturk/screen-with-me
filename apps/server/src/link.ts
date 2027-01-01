import { linkAnswer, type LinkAnswer } from '@swm/shared/video-fault';
import { isValidMedia, type Media } from '@swm/shared/protocol';
import { labServer } from './lab.ts';
import { recordUsage } from './usage.ts';

const TIMEOUT_MS = 2000;
/** A local test server never asks the real services: these numbers answer as named, every other one is "unknown". */
const LAB: Record<string, LinkAnswer> = { LabLinkGone: 'gone', LabLinkLock: 'locked', LabLinkGood: 'there' };

/**
 * `GET /api/link?kind=youtube&id=…` or `?kind=vimeo&id=…&hash=…` (card VIDEO-WHY): does this pasted video exist, and may
 * it play on other sites? Asked at the service's public address by the Worker, so the person's browser meets YouTube or
 * Vimeo only once a video plays. `{answer}`; whatever goes wrong is "unknown", and the video is added as before.
 */
export async function askLink(request: Request, url: URL, env: Env, ipKey: () => Promise<string>): Promise<Response> {
  if (request.method !== 'GET') return new Response('Method not allowed', { status: 405 });
  const [kind, id, hash] = ['kind', 'id', 'hash'].map((name) => url.searchParams.get(name) ?? '');
  const media = { kind, id, ...(hash ? { hash } : {}) } as Media;
  if ((media.kind !== 'youtube' && media.kind !== 'vimeo') || !isValidMedia(media)) return new Response('Bad link', { status: 400 });
  const say = (answer: LinkAnswer) => Response.json({ answer }, { headers: { 'Cache-Control': 'no-store' } });
  if (labServer(env, request)) return say(LAB[media.id] ?? 'unknown');
  if (env.LINK_LIMIT && !(await env.LINK_LIMIT.limit({ key: await ipKey() })).success) return say('unknown');
  const page = media.kind === 'youtube' ? `https://www.youtube.com/watch?v=${media.id}` : `https://vimeo.com/${media.id}${media.hash ? `/${media.hash}` : ''}`;
  const service = media.kind === 'youtube' ? 'https://www.youtube.com/oembed?format=json&url=' : 'https://vimeo.com/api/oembed.json?url=';
  try {
    const response = await fetch(service + encodeURIComponent(page), { signal: AbortSignal.timeout(TIMEOUT_MS) });
    await response.body?.cancel().catch(() => undefined);
    return say(linkAnswer(response.status));
  } catch {
    return say('unknown');
  } finally {
    // Card Y3: YouTube's public address counts for the quota form (0 units).
    if (media.kind === 'youtube') void recordUsage(env, 'oembed', { oembed: 1 });
  }
}
