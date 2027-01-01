import type { Media } from './protocol.ts';

/**
 * Card VIDEO-WHY: why a video of the room does not play here. `refused`: its owner or its service keeps it on their own
 * site; `gone`: removed or private; `stuck`: it does not start; `file`: the file itself; `here`: the player only says
 * that something is wrong.
 */
export type Fault = 'refused' | 'gone' | 'stuck' | 'file' | 'here';

/** What a player's error means. Not `sure`: some players say so and play on. */
export function faultOf(kind: Media['kind'], code?: number): { why: Fault; sure: boolean } {
  if (kind === 'html5' || kind === 'radio') return { why: 'file', sure: true };
  if (kind !== 'youtube') return { why: 'here', sure: false };
  if (code === 101 || code === 150) return { why: 'refused', sure: true };
  if (code === 2 || code === 100) return { why: 'gone', sure: true };
  return { why: 'stuck', sure: false };
}

/** `locked`: private, or its owner allows it only on the service's own site; `unknown`: could not be found out. */
export type LinkAnswer = 'there' | 'gone' | 'locked' | 'unknown';

/** What the service's public address about one video answers with. */
export function linkAnswer(status: number): LinkAnswer {
  if (status === 200) return 'there';
  if (status === 400 || status === 404) return 'gone';
  return status === 401 || status === 403 ? 'locked' : 'unknown';
}

/** Fed with the player's time a few times a second: true once it plays (a jump to another place is not playing). */
export function movesOn(): (time: number) => boolean {
  let last: number | null = null;
  let steps = 0;
  return (time) => {
    const by = last === null ? 0 : time - last;
    last = time;
    steps = by > 0 && by < 2 ? steps + 1 : 0;
    return steps >= 2;
  };
}
