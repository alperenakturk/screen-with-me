import { BOTH_MAX, type Both, type BothCard } from './both.ts';
import { isShortMedia, type Member, type QueueItem } from './protocol.ts';
import type { SearchResult } from './youtube-search.ts';

/** The round as one person sees it. `mine`: what I said, a letter for every card (`null`: I do not take part). */
export interface MyBoth { round: Both; mine: string | null }

/**
 * Where I am while the room chooses a video in secret (the phone app and the site). `start`: nothing runs. `join`: others
 * choose, I do not yet. `cards`: some of mine have no answer. `all`: mine all do. `over`: everybody's, and nothing they
 * all want.
 */
export type BothView = { kind: 'start' } | { kind: 'join'; who: Member[] } | { kind: 'cards'; others: Member[] } | { kind: 'all'; others: Member[] } | { kind: 'over' };

export function bothView({ both, members, me, blocked = [] }: { both: MyBoth | null; members: readonly Member[]; me: string | null; blocked?: readonly string[] }): BothView {
  if (!both) return { kind: 'start' };
  const { round, mine } = both;
  const others = members.filter((m) => m.id !== me && round.in.includes(m.id) && !blocked.includes(m.id));
  if (mine === null) return round.over || others.length === 0 ? { kind: 'start' } : { kind: 'join', who: others };
  if (round.over) return { kind: 'over' };
  return { kind: mine.includes('-') ? 'cards' : 'all', others };
}

/** The next card without an answer, from this one on; behind the last one it begins again with the first. */
export function nextCard(mine: string, from = 0): number | null {
  const on = mine.indexOf('-', from);
  const at = on >= 0 ? on : mine.indexOf('-');
  return at < 0 ? null : at;
}

/** What I said, with this answer in its place. */
export const answered = (mine: string, at: number, yes: boolean): string => mine.slice(0, at) + (yes ? 'y' : 'n') + mine.slice(at + 1);

/** The cards I said yes to, and where they lie. */
export const wanted = (cards: readonly BothCard[], mine: string): (BothCard & { at: number })[] => cards.flatMap((card, at) => (mine[at] === 'y' ? [{ ...card, at }] : []));

const card = (id: string, title: string, seconds: number | null): BothCard => ({ id, title, ...(seconds ? { seconds } : {}) });
export const cardsOf = (items: readonly SearchResult[]): BothCard[] => items.filter((item) => !item.live && !item.short).slice(0, BOTH_MAX).map((item) => card(item.id, item.title, item.duration));

/** What waits in the queue, as cards. */
export function queueCards(queue: readonly QueueItem[]): BothCard[] {
  const found = new Map<string, BothCard>();
  for (const { media, title } of queue) if (media.kind === 'youtube' && !isShortMedia(media) && title && !found.has(media.id)) found.set(media.id, card(media.id, title, null));
  return [...found.values()].slice(0, BOTH_MAX);
}
