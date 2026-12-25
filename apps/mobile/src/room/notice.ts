import type { RoomState } from '../core/room-store.ts';

/** The one thing said above the chat. Only the most urgent one: a second one waits until the first is done. */
export type Notice =
  | { kind: 'lost' }
  /** `more`: how many others stand behind them. */
  | { kind: 'door'; id: string; name: string; more: number }
  /** The phone wants a tap on the video itself before it plays with sound. */
  | { kind: 'sound' }
  /** `by`: `null` = nobody we know of. `mine`: I may start it again (not in a room where only the host steers). */
  | { kind: 'paused'; by: { id: string; name: string } | null; mine: boolean }
  /** The room starts by itself at this moment (the room's clock). `mine`: I may start it now. */
  | { kind: 'film'; at: number; mine: boolean }
  /** The video ended and the room does not go on by itself. */
  | { kind: 'over'; next: boolean; mine: boolean };

/** `lost`: the line has been gone for longer than a moment. */
export function noticeOf(state: RoomState, lost: boolean): Notice | null {
  const { playback, player, last, hostId, me, settings } = state;
  if (lost) return { kind: 'lost' };
  const knock = state.knocks[0];
  if (knock) return { kind: 'door', id: knock.id, name: knock.name, more: state.knocks.length - 1 };
  const film = settings.startsAt;
  if (!playback?.item) return film === undefined ? null : { kind: 'film', at: film, mine: false };
  const mine = settings.hostOnly !== true || hostId === me;
  if (player.over || state.finished) return { kind: 'over', next: state.queue.length > 0, mine };
  if (player.blocked && !playback.paused) return { kind: 'sound' };
  // While the room waits for somebody, their face says so.
  if (!playback.paused || state.waiting.length > 0 || player.problem) return null;
  if (film !== undefined) return { kind: 'film', at: film, mine };
  return { kind: 'paused', by: last?.action === 'pause' ? last.by : null, mine };
}
