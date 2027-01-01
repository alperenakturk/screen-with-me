import type { HoldWhy, LiveKind, Member } from '@swm/shared/protocol';
import type { RoomState } from '../core/room-store.ts';
import { bothView } from '@swm/shared/both-view';
import type { Jump } from '@swm/shared/jump';
import type { Count } from './count.ts';
import { everyone } from './people.ts';

/** The one thing said above the chat. Only the most urgent one: a second one waits until the first is done. */
export type Notice =
  | { kind: 'lost' }
  /** `more`: how many others stand behind them. */
  /** `first`: this saved room has never seen their phone. */
  | { kind: 'door'; id: string; name: string; more: number; first: boolean }
  /** The phone wants a tap on the video itself before it plays with sound. */
  | { kind: 'sound' }
  /** The video starts for everybody in a moment. */
  | { kind: 'count'; left: Count }
  /** Somebody (and `more` others) chooses a video with cards, and I can too. `by`: `null` = I do already, and cards of mine have no answer. */
  | { kind: 'both'; id: string; by: Member | null; more: number }
  /** A new video stands ready until the friend I have invited is in. */
  | { kind: 'friend'; mine: boolean }
  /** Somebody said why the room stands still. `by`: `null` = not known here any more; the name still is. */
  | { kind: 'held'; why: HoldWhy; by: { id: string; name: string } | null; name: string; mine: boolean }
  /** Somebody moved the video a moment ago (seconds of the video). `mine`: I may take it back. */
  | { kind: 'jumped'; by: { id: string; name: string }; from: number; to: number; mine: boolean }
  /** `by`: `null` = nobody we know of. `mine`: I may start it again (not in a room where only the host steers). `own`: it was me, and I may say why. */
  | { kind: 'paused'; by: { id: string; name: string } | null; mine: boolean; own: boolean }
  /** The room starts by itself at this moment (the room's clock). `mine`: I may start it now. */
  | { kind: 'film'; at: number; mine: boolean }
  /** Somebody shows their screen (or, from the website, a camera) to the room, and I have not answered yet. */
  | { kind: 'shown'; by: { id: string; name: string }; what: LiveKind }
  /** The evening's recap runs. `by`: who shows it (`null`: gone, or it is an earlier evening, of this `day`, that plays for me alone). `open`: it stands on my screen. */
  | { kind: 'recap'; by: Member | null; open: boolean; day: string | null; host: boolean }
  /** To the host: somebody would like to see it. */
  | { kind: 'asked'; key: number; name: string }
  /** My own screen is seen, by so many. */
  | { kind: 'showing'; viewers: number }
  /** The video ended and the room does not go on by itself. */
  | { kind: 'over'; next: boolean; mine: boolean };

/** Shown screens as the room's page knows them. `offer`: one I could watch and have not said "not now" to. `mine`: how many watch mine. */
export interface Show { watching: boolean; offer: { by: { id: string; name: string }; what: LiveKind } | null; mine: number | null }

/** The evening's recap as the room's page knows it. `later`: the question for it I said "not now" to. */
export interface Evening { open: boolean; by: Member | null; day: string | null; later: number | null }

/** Comes before the row with the open table where only one of them has a place: without me it does not go on. */
export const waits = (notice: Notice | null): boolean => notice?.kind === 'lost' || notice?.kind === 'door' || notice?.kind === 'both';

/** `lost`: the line has been gone for longer than a moment. `later`: the round I do not want to choose in. `jump`: the way back is still offered. */
export function noticeOf(state: RoomState, lost: boolean, count: Count | null = null, later: string | null = null, jump: Jump | null = null, show: Show | null = null, evening: Evening | null = null): Notice | null {
  const { playback, player, last, hostId, me, settings, members } = state;
  if (lost) return { kind: 'lost' };
  const knock = state.knocks[0];
  if (knock) return { kind: 'door', id: knock.id, name: knock.name, more: state.knocks.length - 1, first: knock.first === true };
  const film = settings.startsAt;
  const silent = player.blocked && playback?.item != null && !playback.paused;
  if (state.both && state.both.round.id !== later && (show?.watching || (count === null && !silent))) {
    const view = bothView(state);
    if (view.kind === 'join') return { kind: 'both', id: state.both.round.id, by: view.who[0]!, more: view.who.length - 1 };
    if (view.kind === 'cards') return { kind: 'both', id: state.both.round.id, by: null, more: 0 };
  }
  // The film stands still for it, so nothing is said about the film.
  if (state.recap || evening?.open) return { kind: 'recap', by: evening?.by ?? null, open: evening?.open === true, day: evening?.day ?? null, host: evening?.day == null && hostId !== null && hostId === me };
  // The video is not on my screen now, so nothing about it is said either.
  if (show?.watching) return null;
  if (count !== null) return { kind: 'count', left: count };
  if (show?.offer && !silent) return { kind: 'shown', ...show.offer };
  const { asked } = state;
  if (asked && asked.key !== evening?.later && hostId === me) return { kind: 'asked', key: asked.key, name: asked.name };
  if (show != null && show.mine !== null && !silent) return { kind: 'showing', viewers: show.mine };
  if (!playback?.item) return film === undefined ? null : { kind: 'film', at: film, mine: false };
  const mine = settings.hostOnly !== true || hostId === me;
  if (player.over || state.finished) return { kind: 'over', next: state.queue.length > 0, mine };
  if (player.blocked && !playback.paused) return { kind: 'sound' };
  if (jump) return { kind: 'jumped', by: jump.by, from: jump.from, to: jump.to, mine };
  // While the room waits for somebody, their face says so.
  if (!playback.paused || state.waiting.length > 0 || player.problem) return null;
  const by = last?.action === 'pause' ? last.by : null;
  const { hold } = playback;
  if (hold && hold.why !== 'friend') {
    // By person, not by who paused last: after a new line that is not known any more, and a name can repeat.
    const same = (m: Member) => (hold.pk ? m.pk === hold.pk : m.name === hold.by);
    const who = members.find((m) => m.id === me && same(m)) ?? members.find(same) ?? null;
    return { kind: 'held', why: hold.why, by: who, name: hold.by, mine };
  }
  if (film !== undefined) return { kind: 'film', at: film, mine };
  if (hold) return { kind: 'friend', mine };
  return { kind: 'paused', by, mine, own: mine && by !== null && by.id === me && everyone(members, me).some((m) => m.id !== me) };
}
