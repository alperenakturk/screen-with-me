import { cleanTitle } from '@swm/shared/protocol';
import type { Film } from '../player/film-page.ts';
import { watchPage } from './playable.ts';

/** `gone`: there is no such video; `locked`: private, or its owner allows it only at the service itself; `unknown`: could not be found out. */
export type LinkAnswer = { kind: 'there'; title: string; picture?: string } | { kind: 'gone' | 'locked' | 'unknown' };
export type Ask = (address: string) => Promise<{ status: number; text(): Promise<string> }>;

/** Nobody waits longer for it: the video can be added without an answer. */
const WAIT_MS = 4000;

const PICTURE = /^https:\/\/i\.vimeocdn\.com\/[\w./?=&%-]{1,400}$/;

/** Asks YouTube's own public address about one video, before it is added for everybody. */
export const checkVideo = (id: string, ask: Ask): Promise<LinkAnswer> => look(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`, ask);
/** The same at Vimeo. */
export const checkFilm = async (film: Film, ask: Ask): Promise<LinkAnswer> => (film.kind === 'vimeo' ? look(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent(watchPage(film)!)}`, ask) : { kind: 'unknown' });

async function look(address: string, ask: Ask): Promise<LinkAnswer> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<LinkAnswer>((done) => { timer = setTimeout(() => done({ kind: 'unknown' }), WAIT_MS); });
  const asked = (async (): Promise<LinkAnswer> => {
    const answer = await ask(address);
    if (answer.status === 400 || answer.status === 404) return { kind: 'gone' };
    if (answer.status === 401 || answer.status === 403) return { kind: 'locked' };
    if (answer.status !== 200) return { kind: 'unknown' };
    const { title: words, thumbnail_url: picture } = JSON.parse(await answer.text()) as { title?: unknown; thumbnail_url?: unknown };
    const title = cleanTitle(words);
    if (!title) return { kind: 'unknown' };
    return { kind: 'there', title, ...(typeof picture === 'string' && PICTURE.test(picture) ? { picture } : {}) };
  })().catch((): LinkAnswer => ({ kind: 'unknown' }));
  return Promise.race([asked, late]).finally(() => clearTimeout(timer));
}
