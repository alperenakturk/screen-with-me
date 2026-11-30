// Card VC6 (owner, 30 Nov 2026: on a shaky link a friend's camera froze on the other side, the room said "weak
// connection", and only leaving and rejoining voice brought it back): the repair ladder for one friend's camera
// reaching me. Pure rules (`voice-p2p.ts` runs them every LINK_CHECK_MS look); the steps themselves live there.
//
//   1 'ice'     an ICE restart (new network paths) and the friend's copy of their camera reset (unpaused, sent anew)
//   2 'video'   the video sender restarted (no track for a moment, then the track: a fresh encoder and key frame)
//               and the connection renegotiated
//   3 'rebuild' this pair's connection closed and made again (voice blips for a second; nobody leaves voice)
//
// Each step gets STEP_WAIT_MS to show a new frame. If the last step did not help, the ladder rests (COOLDOWN_MS,
// longer each time) before it may start again: it never loops, and a pair's signals stay far under the server's
// limit (CI11: 40 burst, 6 a second per pair; one step costs an offer, an answer and a few candidates).

export type RepairAction = 'none' | 'ice' | 'video' | 'rebuild' | 'healed' | 'rest';

export interface RepairState {
  /** 0 = not repairing, else the step running now. */
  step: 0 | 1 | 2 | 3;
  /** Stalled looks in a row (a look = LINK_CHECK_MS). */
  stalls: number;
  /** When the current step started. */
  at: number;
  /** Ladders that ran to the end without help (each rests longer). */
  runs: number;
  /** No new ladder before this time. */
  restUntil: number;
}

/** Stalled looks in a row before the ladder starts (two looks: 5–10 s with no new frame). */
export const STALL_LOOKS = 2;
/** How long one step gets to bring a frame back. */
export const STEP_WAIT_MS = 8000;
/** How long the ladder rests after it ran to the end without help: 1 min, 2 min, then every 5 min. */
export const REST_MS = [60_000, 120_000, 300_000] as const;

export const freshRepair = (): RepairState => ({ step: 0, stalls: 0, at: 0, runs: 0, restUntil: 0 });

const ACTIONS = ['none', 'ice', 'video', 'rebuild'] as const;

/**
 * One look at a friend's camera reaching me: `stalled` = their camera is meant to be on and no new frame was decoded
 * since the last look. Returns the next state and what to do now.
 */
export function stepRepair(state: RepairState, stalled: boolean, now: number): { state: RepairState; action: RepairAction } {
  if (!stalled) {
    // A frame came: the picture is back (forget the earlier runs too, the link carried it).
    if (state.step > 0) return { state: { ...freshRepair() }, action: 'healed' };
    return { state: { ...state, stalls: 0 }, action: 'none' };
  }
  const stalls = state.stalls + 1;
  if (state.step === 0) {
    if (stalls < STALL_LOOKS || now < state.restUntil) return { state: { ...state, stalls }, action: 'none' };
    return { state: { ...state, stalls, step: 1, at: now }, action: 'ice' };
  }
  if (now - state.at < STEP_WAIT_MS) return { state: { ...state, stalls }, action: 'none' };
  if (state.step < 3) {
    const step = (state.step + 1) as 2 | 3;
    return { state: { ...state, stalls, step, at: now }, action: ACTIONS[step] };
  }
  const runs = state.runs + 1;
  const rest = REST_MS[Math.min(runs, REST_MS.length) - 1]!;
  return { state: { step: 0, stalls: 0, at: 0, runs, restUntil: now + rest }, action: 'rest' };
}

/**
 * ICE trouble (the connection went "disconnected" or "failed"): the first move is an ICE restart, not a rebuild. Before
 * VC6 a "disconnected" link was closed after 5 s and made again, so every hiccup blipped voice and cameras.
 */
export const ICE_RESTART_AFTER_MS = 2000;
/** An ICE restart that has not brought the connection back this long after is followed by a rebuild. */
export const ICE_RESTART_WAIT_MS = 10_000;
/** A heal asked by the friend while I renegotiated this recently is not renegotiated again (both sides saw it). */
export const HEAL_DEBOUNCE_MS = 3000;
