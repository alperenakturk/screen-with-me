import { expectedPosition, isShortMedia, type Member, type PlaybackAction, type PlaybackState } from './protocol.ts';

/** Cards APP18 and FROM-APP. Somebody moved the video for everybody; `from`: where it would be without that. */
export interface Jump { by: Member; from: number; to: number; /** When, on the room's clock. */ at: number; /** Too small to offer a way back, but the next step of the same person adds to it. */ small?: true }

/** What plays, and what was done last (`by`: `null` = nobody we know of). */
export interface JumpRoom { playback: PlaybackState | null; last: { action: PlaybackAction; by: Member | null } | null }

/** So long the way back is offered. */
export const JUMP_MS = 7000;
/** Less than this (seconds) is nobody's mistake. (An arrow key moves the video by 5, give or take the clocks' difference.) */
const SMALL = 6;

/** The jump that has just happened; `null`: one that needs no way back, `undefined`: none at all. `before`: the last one, for `JUMP_MS`. */
export function jumpOf(was: JumpRoom, is: JumpRoom, before: Jump | null, now: number): Jump | null | undefined {
  if (is.playback === was.playback || is.last?.action !== 'seek') return undefined;
  const [old, next] = [was.playback, is.playback];
  const by = is.last.by;
  if (!old?.item || !next?.item || !by || old.item.id !== next.item.id || isShortMedia(next.item.media)) return null;
  const to = next.position;
  const open = before !== null && now - before.at < JUMP_MS ? before : null;
  // Back to where the last one began: that was the way back.
  if (open && !open.small && Math.abs(to - open.from) < SMALL) return null;
  const from = open && open.by.id === by.id ? open.from : expectedPosition(old, now);
  return { by, from, to, at: now, ...(Math.abs(to - from) < SMALL ? { small: true } : {}) };
}
