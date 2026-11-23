// Card VC2 part 2: the parts of the camera quality policy that only run once a camera is on (a lazy chunk for the
// room's JS budget; `voice-p2p.ts` loads it when my camera comes on): reading a friend's link and stepping it, plus the
// numbers the Test Lab and the tests read (picture sizes, traffic per people count).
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

/** After a weak look: a step down at once. After three calm looks in a row: a step back up. */
export function adaptLink(state: LinkState, sample: LinkSample, group: number): LinkState {
  const now = CAM_LEVELS[camLevelFor(group, state.drop)]!;
  const weak =
    (sample.lost ?? 0) > 0.08 ||
    (sample.available !== undefined && sample.available < now.maxBitrate * 0.7) ||
    sample.limited === 'cpu';
  if (weak) return { drop: Math.min(MAX_DROP, state.drop + 1, CAM_LEVELS.length - 1 - group), calm: 0 };
  if (state.drop === 0) return { drop: 0, calm: 0 };
  const up = CAM_LEVELS[camLevelFor(group, state.drop - 1)]!;
  const calm = (sample.lost ?? 0) < 0.02 && (sample.available === undefined || sample.available > up.maxBitrate * 1.5);
  if (!calm) return { drop: state.drop, calm: 0 };
  return state.calm + 1 >= 3 ? { drop: state.drop - 1, calm: 0 } : { drop: state.drop, calm: state.calm + 1 };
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
