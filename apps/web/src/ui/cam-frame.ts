/**
 * CAM5 (owner, 23 Nov 2026): the cameras can take the video's place ("the frame"). Only one thing owns the frame at a
 * time (the video, a game, the cameras); the frame slot model (another lane's work, "frame slot model") decides and,
 * when the cameras claim it, stops and unloads my video for me only (the others keep watching).
 *
 * This file is the camera side's only contact with that model (lane A, card SLOT1, `ui/frame-owner.ts`:
 * `const release = frameOwner.claim('camera', onLost)` stops and unloads my video and returns the release; `onLost` runs
 * when a game, a stream, "Join in" or "Close the video" takes the frame). Until SLOT1 reaches main, the stand-in below
 * keeps the same shape: a claim always succeeds and is announced as a `swm-frame` event, and another owner's
 * `swm-frame` event takes it back. Swapping in the real model changes only `camFrame()`'s body.
 */
export interface CamFrame {
  /** Ask for the frame; false = it can't be had right now (the cameras stay in their window). */
  claim(): boolean;
  /** Give the frame back (the video or whatever owned it before comes back). */
  release(): void;
  /** Called when something else took the frame (a game opened, a video was started). */
  onLost(callback: () => void): void;
}

type FrameDetail = { owner: string | null };

export function camFrame(): CamFrame {
  let mine = false;
  const lost: (() => void)[] = [];
  addEventListener('swm-frame', (event) => {
    const owner = (event as CustomEvent<FrameDetail>).detail?.owner ?? null;
    if (!mine || owner === 'camera') return;
    mine = false;
    for (const callback of lost) callback();
  });
  const announce = (owner: string | null) => dispatchEvent(new CustomEvent<FrameDetail>('swm-frame', { detail: { owner } }));
  return {
    claim() {
      if (!mine) {
        mine = true;
        announce('camera');
      }
      return true;
    },
    release() {
      if (!mine) return;
      mine = false;
      announce(null);
    },
    onLost(callback) {
      lost.push(callback);
    },
  };
}
