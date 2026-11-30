import { load } from '../storage.ts';

/**
 * Card CAM11 (owner, 30 Nov 2026; replaces UX7's "never a mirror"): my own preview from a front camera or a laptop
 * webcam is a mirror, like Meet / Zoom, whatever the phone's own camera app does; a rear camera is not. Decided per
 * track: `getSettings().facingMode` first, then the device's name (the track's label, or the camera picker's choice)
 * for "back" / "rear" words. Settings → "Mirror my video" (`opt:camMirror`, default on, per browser) turns it off. Only
 * my own picture on my screen: what the others get is never mirrored, nor the group photo (a canvas draws the picture
 * as sent, the CSS flip is only on screen).
 */
export function mirrorMine(track: MediaStreamTrack | null | undefined, chosenName?: string | null): boolean {
  if (!track || load('opt:camMirror') === '0') return false;
  const facing = track.getSettings?.().facingMode;
  if (facing === 'environment') return false;
  if (facing === 'user') return true;
  return !/\b(back|rear|environment|world)\b|arka/i.test(`${track.label} ${chosenName ?? ''}`);
}
