import { COUNTDOWN_MS, countdownMedia, type Member, type PlaybackState } from '@swm/shared/protocol';

/** 3, 2, 1, or 'load': it is about to start, everybody's player is still loading. */
export type Count = number | 'load';

/**
 * What is left until the room starts a video for everybody. The server puts the start a little ahead (`updatedAt`); alone,
 * and before a Short, that is only time to load and nobody needs to hear of it.
 */
export function countOf(playback: PlaybackState | null, members: readonly Member[], now: number): Count | null {
  if (!playback?.item || playback.paused || !countdownMedia(playback.item.media)) return null;
  if (members.filter((m) => !m.tv && !m.away).length < 2) return null;
  const left = playback.updatedAt - now;
  return left <= 0 ? null : left > COUNTDOWN_MS ? 'load' : Math.ceil(left / 1000);
}

/** In how many ms that changes; `null`: it does not any more. */
export function nextLook(playback: PlaybackState | null, now: number): number | null {
  const left = playback && !playback.paused ? playback.updatedAt - now : 0;
  return left <= 0 ? null : left > COUNTDOWN_MS ? left - COUNTDOWN_MS : left % 1000 || 1000;
}
