import { cleanTitle } from '@swm/shared/protocol';

/** `gone`: there is no such video; `locked`: private, or its owner allows it on YouTube only; `unknown`: could not be found out. */
export type LinkAnswer = { kind: 'there'; title: string } | { kind: 'gone' | 'locked' | 'unknown' };
export type Ask = (address: string) => Promise<{ status: number; text(): Promise<string> }>;

/** Nobody waits longer for it: the video can be added without an answer. */
const WAIT_MS = 4000;

/** Asks YouTube's own public address about one video, before it is added for everybody. */
export async function checkVideo(id: string, ask: Ask): Promise<LinkAnswer> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<LinkAnswer>((done) => { timer = setTimeout(() => done({ kind: 'unknown' }), WAIT_MS); });
  const asked = (async (): Promise<LinkAnswer> => {
    const answer = await ask(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`);
    if (answer.status === 400 || answer.status === 404) return { kind: 'gone' };
    if (answer.status === 401 || answer.status === 403) return { kind: 'locked' };
    if (answer.status !== 200) return { kind: 'unknown' };
    const title = cleanTitle((JSON.parse(await answer.text()) as { title?: unknown }).title);
    return title ? { kind: 'there', title } : { kind: 'unknown' };
  })().catch((): LinkAnswer => ({ kind: 'unknown' }));
  return Promise.race([asked, late]).finally(() => clearTimeout(timer));
}
