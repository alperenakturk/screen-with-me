import { QUEUE_MAX_LENGTH, type ClientMessage } from '@swm/shared/protocol';
import type { Video } from './links.ts';

/** So far apart many videos go into the queue: the room takes about four of them a second (the site does the same). */
export const POUR_GAP_MS = 300;

export type Pourable = Video & { title?: string | null };

/** How many of them the queue still takes. The one that starts now needs no place in it. */
export const fits = (waiting: number, count: number, how: 'load' | 'enqueue'): number => Math.max(0, Math.min(count, QUEUE_MAX_LENGTH - waiting + (how === 'load' ? 1 : 0)));

/** Puts them in one after the other. While the line is away it waits; the answer stops it. */
export function pour(videos: readonly Pourable[], how: 'load' | 'enqueue', send: (message: ClientMessage) => boolean): () => void {
  let next = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const step = () => {
    const video = videos[next];
    if (!video) return;
    const { id, short, title } = video;
    if (send({ t: next === 0 && how === 'load' ? 'load' : 'enqueue', media: { kind: 'youtube', id, ...(short ? { short: true } : {}) }, ...(title ? { title } : {}) })) next++;
    if (next < videos.length) timer = setTimeout(step, POUR_GAP_MS);
  };
  step();
  return () => clearTimeout(timer);
}
