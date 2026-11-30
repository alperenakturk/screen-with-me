// Card VC2 part 2: the parts of the camera quality policy that only run once a camera is on (a lazy chunk for the
// room's JS budget; `voice-p2p.ts` loads it when my camera comes on): reading a friend's link and stepping it, plus the
// numbers the Test Lab and the tests read (picture sizes, traffic per people count).
// VC6: the camera repair ladder's rules ride in this lazy chunk too (only looked at while in voice).
export { freshRepair, stepRepair } from './cam-repair.ts';
import { CAM_CAPTURE, CAM_LEVELS, camGroupLevel, camLevelFor, MAX_DROP, type LinkState } from './cam-quality.ts';

/** One look at a friend's link (from `RTCRtpSender.getStats()`); missing values are unknown. */
export interface LinkSample {
  /** remote-inbound-rtp `fractionLost` (0–1): what the friend says they lost lately. */
  lost?: number;
  /** candidate-pair `availableOutgoingBitrate` (bits/s): the browser's estimate of what this link can carry. */
  available?: number;
  /**
   * outbound-rtp `qualityLimitationReason`. Only 'cpu' counts (a busy computer: every copy costs an encode). 'bandwidth'
   * does not: the browser reports it while its estimate ramps up on every new link, and it already shrinks the picture
   * itself for it; losses and the estimate say when a link is really weak.
   */
  limited?: string;
}

/** Is this look at a link weak at the step `level` (losses, a low estimate, a busy computer)? */
export function linkWeak(sample: LinkSample, level: number): boolean {
  const now = CAM_LEVELS[level]!;
  return (sample.lost ?? 0) > 0.08 || (sample.available !== undefined && sample.available < now.maxBitrate * 0.7) || sample.limited === 'cpu';
}

/**
 * Card VC6: looks a paused link waits before its video is tried again at the floor step, by how many pauses in a row
 * it had: 15 s, 30 s, then every 60 s (looks are LINK_CHECK_MS = 5 s apart). A paused link cannot be measured: no video
 * flows, so the friend's loss report for it is never renewed (a stale `fractionLost` stays above the limit) and the
 * browser's estimate does not climb on voice alone. Before VC6 such a pause could last for good: the friend's picture
 * froze on my last frame with "weak connection" over it until someone left and rejoined voice.
 */
export function pauseLooks(pauses: number): number {
  return Math.min(12, 3 * 2 ** Math.max(0, pauses - 1));
}

/**
 * After a weak look: a step down at once; weak at the last step (CAM7): the video pauses for this friend. After three
 * calm looks in a row: the video starts again, or a step back up. VC6: a pause never lasts for good: after
 * `pauseLooks` looks the video is tried again at the floor step, and that first look after the try is not judged weak
 * (the stats still describe the pause).
 */
export function adaptLink(state: LinkState, sample: LinkSample, group: number): LinkState {
  const level = camLevelFor(group, state.drop);
  const pauses = state.pauses ?? 0;
  const weak = linkWeak(sample, level);
  if (state.paused) {
    const looks = (state.looks ?? 0) + 1;
    const calm = !weak && (sample.lost ?? 0) < 0.02 && (sample.available === undefined || sample.available > CAM_LEVELS[level]!.maxBitrate * 1.5);
    if (calm && state.calm + 1 >= 3) return { drop: state.drop, calm: 0, ...(pauses ? { pauses } : {}) };
    if (looks >= pauseLooks(pauses)) return { drop: state.drop, calm: 0, pauses, grace: 1 };
    return { drop: state.drop, calm: calm ? state.calm + 1 : 0, paused: true, pauses, looks };
  }
  if (weak && state.grace) return { drop: state.drop, calm: 0, ...(pauses ? { pauses } : {}) };
  if (weak) {
    if (level >= CAM_LEVELS.length - 1 || state.drop >= MAX_DROP) return { drop: state.drop, calm: 0, paused: true, pauses: pauses + 1, looks: 0 };
    return { drop: Math.min(MAX_DROP, state.drop + 1, CAM_LEVELS.length - 1 - group), calm: 0, ...(pauses ? { pauses } : {}) };
  }
  if (state.drop === 0) return { drop: 0, calm: 0 };
  const up = CAM_LEVELS[camLevelFor(group, state.drop - 1)]!;
  const calm = (sample.lost ?? 0) < 0.02 && (sample.available === undefined || sample.available > up.maxBitrate * 1.5);
  if (!calm) return { drop: state.drop, calm: 0, ...(pauses ? { pauses } : {}) };
  // A step back up: the link carried the floor again, its earlier pauses are forgiven.
  return state.calm + 1 >= 3 ? { drop: state.drop - 1, calm: 0 } : { drop: state.drop, calm: state.calm + 1, ...(pauses ? { pauses } : {}) };
}

/**
 * CAM7: the "📶 weak connection" notice for one link (mine, or a friend's), from one look every few seconds: on after
 * one weak look (the browser's numbers already cover the last seconds), off after three calm looks in a row (~15 s).
 */
export interface NoticeState {
  on: boolean;
  calm: number;
}
export function stepNotice(state: NoticeState, weak: boolean): NoticeState {
  if (weak) return { on: true, calm: 0 };
  if (!state.on) return { on: false, calm: 0 };
  return state.calm + 1 >= 3 ? { on: false, calm: 0 } : { on: true, calm: state.calm + 1 };
}

/** CAM7: counters of a friend's camera coming to me, between two looks. */
export interface InboundCounters {
  lost: number;
  received: number;
  frames: number;
}

/** One look at what reaches me from a friend (their camera): null when nothing can be read. */
export async function sampleInbound(receiver: RTCRtpReceiver): Promise<InboundCounters | null> {
  let out: InboundCounters | null = null;
  try {
    (await receiver.getStats()).forEach((r: Record<string, unknown>) => {
      if (r.type === 'inbound-rtp' && r.kind === 'video') {
        out = { lost: Number(r.packetsLost ?? 0), received: Number(r.packetsReceived ?? 0), frames: Number(r.framesDecoded ?? 0) };
      }
    });
  } catch {
    return null;
  }
  return out;
}

/**
 * CAM7: is a friend's camera reaching me badly between two looks? More than 8 % of its packets lost, or (while packets
 * still come) no new frame. A friend who paused my copy (their link) sends nothing: that is weak too.
 */
export function inboundWeak(before: InboundCounters, now: InboundCounters): boolean {
  const lost = Math.max(0, now.lost - before.lost);
  const got = Math.max(0, now.received - before.received);
  if (lost + got === 0) return true;
  if (lost / (lost + got) > 0.08) return true;
  return now.frames === before.frames;
}

/** The picture size a step sends (from the capture size). */
export function camSize(level: number): { width: number; height: number } {
  const { scale } = CAM_LEVELS[level]!;
  return { width: Math.round(CAM_CAPTURE.width / scale), height: Math.round(CAM_CAPTURE.height / scale) };
}

/**
 * Each person's upload and download for my camera policy when `people` are in voice with `cams` cameras on, every
 * link healthy (bits/s). Everyone sends each other person one copy; download = the cameras of the others.
 */
export function camTraffic(people: number, cams: number): { up: number; down: number } {
  const others = Math.max(0, people - 1);
  const rate = CAM_LEVELS[camGroupLevel(others, cams)]!.maxBitrate;
  return { up: others * rate, down: Math.max(0, cams - 1) * rate };
}

/** One look at a sender's link (null when its stats can't be read). */
export async function sampleLink(sender: RTCRtpSender): Promise<LinkSample | null> {
  const out: LinkSample = {};
  try {
    (await sender.getStats()).forEach((r: Record<string, unknown>) => {
      if (r.type === 'remote-inbound-rtp' && typeof r.fractionLost === 'number') out.lost = r.fractionLost;
      if (r.type === 'candidate-pair' && r.nominated && typeof r.availableOutgoingBitrate === 'number') out.available = r.availableOutgoingBitrate;
      if (r.type === 'outbound-rtp' && typeof r.qualityLimitationReason === 'string' && r.qualityLimitationReason !== 'none') out.limited = r.qualityLimitationReason;
    });
  } catch {
    return null;
  }
  return out;
}
