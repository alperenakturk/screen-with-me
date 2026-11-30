import type { FeedInfo, FeedKind, FeedSource } from '@swm/shared/feed';
import { debugHooks } from '../debug-lab.ts';
import { loadChunk } from './lazy.ts';
import type { FeedOptions, RoomFeed } from './shorts-feed.ts';

/**
 * Card QA5 (JS1's first step): the room's feed runner (`shorts-feed.ts`: paging the Worker, the room's memory, adding to
 * the queue) is a lazy chunk. The room keeps only what it reads at once: the running feed (`info`, from the welcome and
 * `feed` messages), so the Queue's row and the ♾ button draw without the chunk. The chunk loads when a feed runs in the
 * room or someone starts, pauses or stops one; what came before it is handed over then (`set`, `played`).
 */
export function createLazyFeed(opts: FeedOptions) {
  let info: FeedInfo | null = null;
  let played: string[] | null = null;
  let real: RoomFeed | null = null;
  let loading: Promise<RoomFeed | null> | null = null;
  const need = (): Promise<RoomFeed | null> =>
    (loading ??= loadChunk(() => import('./shorts-feed.ts')).then((m) => {
      if (!m) {
        loading = null;
        return null;
      }
      real ??= m.createShortsFeed(opts);
      if (info) real.set(info);
      if (played) real.played(played);
      return real;
    }));
  const later = (fn: (feed: RoomFeed) => void) => void need().then((feed) => feed && fn(feed));

  // Card FC1: Test Lab `feed.region` (its body lives in the chunk).
  debugHooks.register('feedRegion', () => ({
    commands: [{ id: 'feed.region', tab: 'status', run: async () => (await loadChunk(() => import('./shorts-feed.ts')))?.feedRegion(info) ?? 'no chunk' }],
  }));

  return {
    get info(): FeedInfo | null {
      return info;
    },
    /** This tab runs the feed (Test Lab). */
    get runner(): boolean {
      return real?.runner ?? false;
    },
    /** How many played ids this tab knows (Test Lab). */
    get remembered(): number | null {
      return real?.remembered ?? null;
    },
    /** The server's feed (welcome or `feed`). */
    set(next: FeedInfo | null): void {
      info = next;
      if (real) return real.set(next);
      opts.changed();
      if (next) void need();
    },
    played(ids: string[]): void {
      played = ids;
      real?.played(ids);
    },
    start: (kind: FeedKind, label: string, source: FeedSource) => later((feed) => feed.start(kind, label, source)),
    /** The 0.9.91 shortcut: a Shorts feed on these words. */
    startTopic: (words: string) => later((feed) => feed.startTopic(words)),
    pause: (paused: boolean) => later((feed) => feed.pause(paused)),
    stop: () => later((feed) => feed.stop()),
    tick: () => real?.tick(),
  };
}

export type LazyFeed = ReturnType<typeof createLazyFeed>;
