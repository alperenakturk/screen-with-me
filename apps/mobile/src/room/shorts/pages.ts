import { isShortMedia, type QueueItem } from '@swm/shared/protocol';
import type { RoomState, Way } from '../../core/room-store.ts';

/**
 * Shorts lie under each other like pages, each at its number. The player lies on the page the room is at, the pages beside
 * it show their Short's picture, and the window looks at one of them. My own move turns the page at once; the player comes
 * to it when the room has answered, before it loads anything: YouTube's player never plays where nobody can see it, and
 * nothing ever lies over it.
 */
export interface Pages {
  /** Where the window looks. */
  at: number;
  /** Where the room is, and with it the player. The same, except while the room has yet to answer. */
  here: number;
  /** The Shorts this phone knows by their page: what was seen, and so the way back. */
  shorts: ReadonlyMap<number, Short>;
  /** The item at `here`. */
  on: string | null;
}
interface Short { id: string; video: string }

export const NO_PAGES: Pages = { at: 0, here: 0, shorts: new Map(), on: null };
/** From something that is no Short to a Short is no turning of a page: the window jumps there. */
const APART = 10;

const shortOf = (item: QueueItem | null | undefined): Short | null => (item?.media.kind === 'youtube' && isShortMedia(item.media) ? { id: item.id, video: item.media.id } : null);

/** Does this phone know what comes when one goes back? */
export const sureBack = ({ here, shorts }: Pick<Pages, 'here' | 'shorts'>): boolean => shorts.has(here - 1);

/** After every change in the room. */
export function turned(pages: Pages, { playback, player }: Pick<RoomState, 'playback' | 'player'>): Pages {
  const item = playback?.item ?? null;
  const short = shortOf(item);
  const on = item?.id ?? null;
  let { here, shorts } = pages;
  if (!short) return pages.on === on && pages.at === here ? pages : { ...NO_PAGES, at: here, here, on };
  if (on !== pages.on) {
    if (shorts.has(here)) {
      const seen = [...shorts].find(([, s]) => s.id === on)?.[0];
      // My own move says which way; for anybody else's, what this phone has seen does.
      const back = pages.at !== here || player.moving ? pages.at < here || player.moving === 'prev' : seen !== undefined && seen < here;
      here += back ? -1 : 1;
    } else here += APART;
    // Whoever goes back and then on from there takes another way: what was ahead is forgotten.
    shorts = new Map([...shorts].filter(([page]) => page < here)).set(here, short);
  }
  // Back to where this phone has not been: the page turns when the room says that there is one.
  const at = here + (on !== pages.on || !player.moving ? 0 : player.moving === 'next' ? 1 : sureBack({ here, shorts }) ? -1 : 0);
  return at === pages.at && here === pages.here && on === pages.on ? pages : { at, here, shorts, on };
}

/** The pictures to be seen now or while a finger pulls: the window's page and its neighbours, except where the player lies. */
export function pictures({ at, here, shorts }: Pages, queue: readonly QueueItem[]): { page: number; video: string }[] {
  if (!shorts.has(here)) return [];
  const video = (page: number) => (page === here + 1 ? shortOf(queue[0])?.video : page < here ? shorts.get(page)?.video : undefined);
  return [at - 1, at, at + 1].flatMap((page) => { const v = video(page); return v ? [{ page, video: v }] : []; });
}

/** So far the finger must have gone, or so fast. Short, light swipes count (measured with the test app). */
const FAR = 16;
const QUICK = 500;
const LEAST = 5;
/** A swipe on the strip: up is on, down is back. */
export function swipeOf(dy: number, velocity: number): Way | null {
  const quick = Math.abs(velocity) >= QUICK;
  const same = Math.sign(velocity) === Math.sign(dy);
  // Pulled back before letting go: a change of mind.
  if (quick ? !same || Math.abs(dy) < LEAST : Math.abs(dy) < FAR) return null;
  return dy < 0 ? 'next' : 'prev';
}
