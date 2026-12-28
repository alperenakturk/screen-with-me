import type { RoomState } from '../core/room-store.ts';
import type { Count } from './count.ts';
import { noticeOf } from './notice.ts';

/**
 * The lights of the house are on, as in a cinema: somebody paused, the film is over, or it is still to come. Not while the
 * video loads or the room waits for somebody: that is not a pause, and it can come and go within a second.
 */
export function houseLit(state: RoomState, lost: boolean, count: Count | null): boolean {
  const kind = noticeOf({ ...state, knocks: [], both: null }, lost, count)?.kind;
  return kind === 'paused' || kind === 'held' || kind === 'over' || kind === 'film';
}
