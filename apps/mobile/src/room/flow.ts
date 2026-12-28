import type { ChannelOrder, FeedInfo, FeedKind, FeedSource } from '@swm/shared/feed';
import { landFlag, readOwnFeed } from '@swm/shared/feed-input';
import type { PoolKind, PoolRegionChoice } from '@swm/shared/youtube-search';

/** What is chosen on the page "Keep it coming". */
export interface Wish {
  kind: FeedKind;
  pool: PoolKind | null;
  /** Words, a channel or a link. They go together with a topic; a channel or a link counts as it is. */
  own: string;
  /** What is on now leads on: videos like it, or its channel. */
  near: 'like' | 'chanOf' | null;
  region: PoolRegionChoice;
  order: ChannelOrder;
}
export interface FlowWords { pool(kind: PoolKind): string; like: string; chanOf: string }

const channelOf = (wish: Wish) => wish.near === 'chanOf' || (wish.near === null && readOwnFeed(wish.own)?.kind === 'channel');
/** Does a country change anything? */
export const hasLand = (wish: Wish): boolean => wish.near === null && (readOwnFeed(wish.own)?.kind ?? 'topic') === 'topic';
/** Does an order? YouTube's own order counts for Shorts. */
export const hasOrder = (wish: Wish): boolean => wish.kind === 'videos' && channelOf(wish);

/** What goes to the room; `null` while nothing is chosen. `playing`: the YouTube video that is on. */
export function flowOf(wish: Wish, playing: string | null, say: FlowWords): { label: string; source: FeedSource } | null {
  const { pool, near, region } = wish;
  const order = hasOrder(wish) && wish.order !== 'newest' ? { order: wish.order } : {};
  if (near) return playing === null ? null : near === 'like' ? { label: say.like, source: { kind: 'like', id: playing } } : { label: say.chanOf, source: { kind: 'chanOf', id: playing, ...order } };
  const own = readOwnFeed(wish.own);
  if (own?.kind === 'channel') return { label: own.name ?? say.chanOf, source: { kind: 'channel', c: own.c, ...order } };
  if (own?.kind === 'like') return { label: say.like, source: own };
  if (own) return { label: [pool && say.pool(pool), own.q, landFlag(region)].filter(Boolean).join(' · '), source: { ...own, region, ...(pool ? { pool } : {}) } };
  return pool && { label: say.pool(pool), source: { kind: 'pool', pool, region } };
}

/** Is that what runs already? The server fills in "my country" where none was named. */
export function runs(feed: FeedInfo | null, { kind }: Wish, flow: ReturnType<typeof flowOf>): boolean {
  const key = ({ ...source }: FeedSource & { region?: string }) => JSON.stringify(Object.entries({ region: 'auto', ...source }).sort(([a], [b]) => a.localeCompare(b)));
  return feed !== null && flow !== null && feed.kind === kind && key(feed.source) === key(flow.source);
}

/** The page begins with what runs. What led on from a video is over: another one is on by now. */
export function wishOf(feed: FeedInfo | null, kind: FeedKind): Wish {
  const source = feed?.source;
  const none: Wish = { kind: feed?.kind ?? kind, pool: null, own: '', near: null, region: 'auto', order: 'newest' };
  switch (source?.kind) {
    case 'topic': return { ...none, own: source.q, pool: source.pool ?? null, region: source.region ?? 'auto' };
    case 'pool': return { ...none, pool: source.pool, region: source.region ?? 'auto' };
    case 'channel': return { ...none, own: source.c, order: source.order ?? 'newest' };
    default: return none;
  }
}
