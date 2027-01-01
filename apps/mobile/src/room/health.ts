import type { LinkState, PlayerState } from '../core/room-store.ts';

export type Part = 'line' | 'video' | 'step' | 'sound';
/** What can be done about it here: the line anew, the video opened anew, or back to the video I left. */
export type Fix = 'retry' | 'again' | 'join';
export interface Finding {
  part: Part;
  state: 'good' | 'off' | 'slow' | 'none' | 'refused' | 'stuck' | 'tap' | 'over' | 'left' | 'silent' | 'loading' | 'behind' | 'ahead';
  fix?: Fix;
  /** So far behind or ahead. */
  seconds?: number;
}

export interface Facts {
  link: LinkState;
  /** There and back to the room, in ms. */
  rtt: number | null;
  /** Something is on that this phone can show. */
  playable: boolean;
  paused: boolean;
  video: Pick<PlayerState, 'blocked' | 'problem' | 'over'> & Partial<Pick<PlayerState, 'left'>>;
  /** The second the room is at, and the one this phone's player is at (`null`: there is no page). */
  room: number;
  here: number | null;
  loading: boolean;
  /** The player itself is on "no sound". The phone's own volume nobody tells us. */
  quiet: boolean;
  /** Since the player's page last said something, in ms. */
  wordAgo: number | null;
}

const SLOW_MS = 1000;
/** The page speaks at least once a second. */
const SILENT_MS = 5000;
/** Friends notice from here on. */
const APART_S = 2;

/** "Something is wrong": the line, the video, being together and the sound, in this order, and no further than the first that is wrong, because the rest hangs on it. */
export function healthOf({ link, rtt, playable, paused, video, room, here, loading, quiet, wordAgo }: Facts): Finding[] {
  if (link !== 'open') return [{ part: 'line', state: 'off', fix: 'retry' }];
  const line: Finding = { part: 'line', state: rtt !== null && rtt > SLOW_MS ? 'slow' : 'good' };
  const no = (state: Finding['state'], fix?: Fix): Finding[] => [line, { part: 'video', state, ...(fix ? { fix } : {}) }];
  if (!playable) return no('none');
  if (video.left) return no('left', 'join');
  if (video.problem === 'refused') return no('refused');
  if (video.problem === 'stuck') return no('stuck', 'again');
  if (video.blocked) return no('tap');
  if (video.over) return no('over');
  if (here === null || wordAgo === null || wordAgo > SILENT_MS) return no('silent', 'again');
  if (loading && !paused) return no('loading', 'again');
  const good: Finding[] = [line, { part: 'video', state: 'good' }];
  const apart = here - room;
  if (!paused && Math.abs(apart) > APART_S) return [...good, { part: 'step', state: apart < 0 ? 'behind' : 'ahead', fix: 'again', seconds: Math.round(Math.abs(apart)) }];
  return [...good, { part: 'step', state: 'good' }, { part: 'sound', state: quiet ? 'off' : 'good' }];
}
