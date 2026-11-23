/**
 * CAM5 (owner, 23 Nov 2026): the cameras can take the video's place ("the frame"). Only one thing owns the frame at a
 * time (the video, a game, the cameras); the frame slot model (another lane's work, "frame slot model") decides and,
 * when the cameras claim it, stops and unloads my video for me only (the others keep watching).
 *
 * This file is the camera side's only contact with that model (lane A, card SLOT1, `ui/frame-owner.ts`:
 * `const release = frameOwner.claim('camera', onLost)` stops and unloads my video and returns the release; `onLost` runs
 * when a game, a stream, "Join in" or "Close the video" takes the frame). Until SLOT1 reaches main, the stand-in below
 * kept the same shape; since SLOT1 `camFrame()` is the real model.
 */
import { frameOwner } from './frame-owner.ts';

export interface CamFrame {
  /** Ask for the frame; false = it can't be had right now (the cameras stay in their window). */
  claim(): boolean;
  /** Give the frame back (the video or whatever owned it before comes back). */
  release(): void;
  /** Called when something else took the frame (a game opened, a video was started). */
  onLost(callback: () => void): void;
}

/** SLOT1: the real frame owner (`ui/frame-owner.ts`) behind the same shape. */
export function camFrame(): CamFrame {
  let release: (() => void) | null = null;
  const lost: (() => void)[] = [];
  return {
    claim() {
      // Shorts view: free frames only (SLOT1 rule 4), the cameras stay in their window.
      if (document.documentElement.classList.contains('shorts-view')) return false;
      release ??= frameOwner.claim('camera', () => {
        release = null;
        for (const callback of lost) callback();
      });
      return true;
    },
    release() {
      const r = release;
      release = null;
      r?.();
    },
    onLost(callback) {
      lost.push(callback);
    },
  };
}
