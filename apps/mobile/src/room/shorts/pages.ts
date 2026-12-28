import { isShortMedia, type Member, type QueueItem } from '@swm/shared/protocol';
import type { RoomState, Way } from '../../core/room-store.ts';

/**
 * Shorts lie under each other like pages, each at its number and with its Short's picture. The player lies on the one the
 * room is at, and the window looks at one of them. My own move turns the page at once; the player comes to it as soon as it
 * has let go of the Short before, and so before anything moves in it: it never plays where nobody can see it, and nothing
 * ever lies over it.
 */
export interface Pages {
  /** Where the player lies: where the room is, as soon as nothing of the video before is to be seen in it any more. */
  lies: number;
  /** Where the window looks. */
  at: number;
  /** Where the room is. The same, except while it has yet to answer. */
  here: number;
  /** The Shorts this phone knows by their page: what was seen, and so the way back. */
  shorts: ReadonlyMap<number, Short>;
  /** The video that waits next, if it is a Short. While my own move is on its way this stays: the room sends its new queue before the new Short. */
  ahead: string | null;
  /** The item at `here`. */
  on: string | null;
  /** Who brought the room to it. `null`: the one before was over, or this phone was not here yet. */
  brought: { by: Member; how: Way | 'pick' } | null;
}
interface Short { id: string; video: string }

export const NO_PAGES: Pages = { lies: 0, at: 0, here: 0, shorts: new Map(), ahead: null, on: null, brought: null };
/** Between a Short and something that is none no page turns: the window jumps. */
const APART = 10;

const shortOf = (item: QueueItem | null | undefined): Short | null => (item?.media.kind === 'youtube' && isShortMedia(item.media) ? { id: item.id, video: item.media.id } : null);

/** Does this phone know what comes when one goes back? */
export const sureBack = ({ here, shorts }: Pick<Pages, 'here' | 'shorts'>): boolean => shorts.has(here - 1);

/** Nobody answers a new Short faster than this. */
const BLINK_MS = 400;
/** Two people swipe at the same moment: the second move was meant for the Short that has just gone, and would skip one nobody has seen. */
export const meantBefore = ({ brought }: Pick<Pages, 'brought'>, me: string | null, since: number): boolean => since < BLINK_MS && brought?.by.id !== me;

/** After every change in the room. */
export function turned(pages: Pages, { playback, player, last, queue }: Pick<RoomState, 'playback' | 'player' | 'last' | 'queue'>): Pages {
  const item = playback?.item ?? null;
  const short = shortOf(item);
  const on = item?.id ?? null;
  let { here, shorts, brought } = pages;
  if (!short) {
    if (pages.on === on && pages.at === here && pages.lies === here) return pages;
    // My move has turned the page already: the film comes to where nothing slides back.
    if (pages.at !== here) here += APART;
    return { ...NO_PAGES, lies: here, at: here, here, on };
  }
  if (on !== pages.on) {
    let back = false;
    if (shorts.has(here)) {
      const seen = [...shorts].find(([, s]) => s.id === on)?.[0];
      // My own move says which way; for anybody else's, what this phone has seen does.
      back = pages.at !== here || player.moving ? pages.at < here || player.moving === 'prev' : seen !== undefined && seen < here;
      here += back ? -1 : 1;
    } else here += APART;
    const how = last?.action === 'next' ? 'next' : last?.action !== 'load' ? null : back ? 'prev' : 'pick';
    brought = last?.by && how ? { by: last.by, how } : null;
    // Whoever goes back and then on from there takes another way: what was ahead is forgotten.
    shorts = new Map([...shorts].filter(([page]) => page < here)).set(here, short);
  }
  // Back to where this phone has not been: the page turns when the room says that there is one.
  const at = here + (on !== pages.on || !player.moving ? 0 : player.moving === 'next' ? 1 : sureBack({ here, shorts }) ? -1 : 0);
  const lies = player.shows === null || player.shows === short.video || player.problem ? here : pages.lies;
  const ahead = player.moving ? pages.ahead : shortOf(queue[0])?.video ?? null;
  return lies === pages.lies && at === pages.at && here === pages.here && on === pages.on && ahead === pages.ahead ? pages : { lies, at, here, shorts, ahead, on, brought };
}

/** The pictures to be seen now or while a finger pulls: the window's page and its neighbours. One lies under the player too, until that has come. */
export function pictures({ at, here, shorts, ahead }: Pages): { page: number; video: string }[] {
  if (!shorts.has(here)) return [];
  const video = (page: number) => (page === here + 1 ? ahead : page <= here ? shorts.get(page)?.video : undefined);
  return [at - 1, at, at + 1].flatMap((page) => { const v = video(page); return v ? [{ page, video: v }] : []; });
}

/** Who turned the page last. My own move counts before the room has said whose it was. */
export const mover = ({ at, here, brought }: Pick<Pages, 'at' | 'here' | 'brought'>, me: Member | null): Pages['brought'] => (at === here || !me ? brought : { by: me, how: at > here ? 'next' : 'prev' });

/** The strip of the roll over a page. `who` went across it last, or would now; 'over': the Short before had ended; 'host': only the host may; `null`: there is nothing to go to. */
export interface Seam { page: number; who: Pages['brought'] | 'over' | 'host' }

/**
 * The strips over the window's page and under it. While the page turns, the one that goes by says who turned it; at rest,
 * where neither is to be seen, both say what my finger would do. `mine`: me, if I may move the room; `waits`: something is queued.
 */
export function seams(pages: Pages, turns: boolean, mine: Member | null, waits: boolean): Seam[] {
  const { at, here, shorts } = pages;
  if (!shorts.has(here)) return [];
  const my = (how: Way, known: boolean): Seam['who'] => (!known ? null : mine ? { by: mine, how } : 'host');
  const went = mover(pages, mine);
  const back = went?.how === 'prev';
  return [
    { page: at, who: turns && !back ? went ?? 'over' : my('prev', shorts.has(at - 1)) },
    { page: at + 1, who: turns && back ? went : my('next', waits) },
  ];
}

/** So far the finger must have gone, or so fast. Short, light swipes count (measured with the test app). */
const FAR = 16;
const QUICK = 500;
const LEAST = 5;
/** A swipe on the strip: up is on, down is back. */
export function swipeOf(dy: number, velocity: number): Way | null {
  'worklet';
  const quick = Math.abs(velocity) >= QUICK;
  const same = Math.sign(velocity) === Math.sign(dy);
  // Pulled back before letting go: a change of mind.
  if (quick ? !same || Math.abs(dy) < LEAST : Math.abs(dy) < FAR) return null;
  return dy < 0 ? 'next' : 'prev';
}
