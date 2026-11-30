import { debugHooks } from '../debug-lab.ts';
import { load, save } from '../storage.ts';

/**
 * Card CAM11 (owner, 30 Nov 2026; replaces UX7's "my own camera is never a mirror"): like Meet / Zoom, MY OWN preview
 * from the front (user-facing) camera is a mirror: I move right, my picture moves right. The rear camera is not, and
 * what the others get is never mirrored (only my local picture elements flip; the stream and the group photo's PNG stay
 * as the camera sees). Decided per track, whatever the phone's own camera app does: `facingMode`, else the device's
 * name ("back", "rear"…), else front (a laptop webcam). "Mirror my video" in Settings (default on, per browser) turns
 * it off. The room's tiles follow `html[data-swm-self-mirror='1']` (room.css); the voice check's preview its own class.
 */
const KEY = 'opt:camMirror';

/** Is this camera the front (selfie) one? A laptop webcam counts as front. */
export function isFrontCamera(track: MediaStreamTrack | null | undefined): boolean {
  const facing = track?.getSettings?.().facingMode;
  if (facing === 'user') return true;
  if (facing === 'environment') return false;
  return !/\b(back|rear|environment|world)\b|arka/i.test(track?.label ?? '');
}

/** "Mirror my video" (Settings → Sound & camera), on unless turned off in this browser. */
export const mirrorSetting = (): boolean => load(KEY) !== '0';

/** Should my own picture from this camera be shown as a mirror? */
export const mirrorFor = (track: MediaStreamTrack | null | undefined): boolean => !!track && mirrorSetting() && isFrontCamera(track);

let lastTrack: MediaStreamTrack | null = null;

/** My camera now (null: off): the room's own tiles flip with it (called on every camera render and switch). */
export function applySelfMirror(track: MediaStreamTrack | null | undefined): void {
  lastTrack = track ?? null;
  const on = mirrorFor(lastTrack) ? '1' : '';
  if ((document.documentElement.dataset.swmSelfMirror ?? '') !== on) document.documentElement.dataset.swmSelfMirror = on;
}

export function setMirrorSetting(on: boolean): void {
  save(KEY, on ? '1' : '0');
  applySelfMirror(lastTrack);
}

/** My own pictures are mirrored now (the recap photo's live preview, the Test Lab). */
export const selfMirrored = (): boolean => document.documentElement.dataset.swmSelfMirror === '1';

/** Test Lab `cam.mirror`: what decides it and how each of my own pictures is drawn. */
export function mirrorLab(): string {
  const mine = [...document.querySelectorAll<HTMLElement>('.cam-tile.mine video, .seat-cam.mine, .face-cam.mine, .person-cam.mine, .voice-check-video')];
  const others = [...document.querySelectorAll<HTMLElement>('.cam-tile:not(.mine) video, .seat-cam:not(.mine), .face-cam:not(.mine), .person-cam:not(.mine)')];
  return JSON.stringify({
    setting: mirrorSetting(),
    facing: lastTrack?.getSettings?.().facingMode ?? null,
    label: lastTrack ? (isFrontCamera(lastTrack) ? 'front' : 'rear') : null,
    mirrored: selfMirrored(),
    mine: mine.map((v) => getComputedStyle(v).transform),
    others: others.map((v) => getComputedStyle(v).transform),
  });
}

debugHooks.register('selfMirror', () => ({
  commands: [
    {
      id: 'cam.mirror',
      title: { en: 'Camera: is my own picture a mirror?', tr: 'Kamera: kendi görüntüm ayna mı?' },
      help: {
        en: 'Writes the "Mirror my video" setting, which way my camera looks, and the transform of each of my own pictures and of the others\' into the log: from the front camera (or a laptop webcam) mine are flipped, from the rear camera they are not, the others\' never are. "on" / "off" sets the setting first.',
        tr: '"Videomu ayna gibi göster" ayarını, kameramın hangi yöne baktığını ve kendi görüntülerimle diğerlerininkinin dönüşümünü kayda yazar: ön kameradan (ya da dizüstü kamerasından) benimkiler çevrilir, arka kameradan çevrilmez, diğerlerininki hiç çevrilmez. "on" / "off" önce ayarı değiştirir.',
      },
      tab: 'status',
      run: (arg?: string) => {
        if (arg === 'on' || arg === 'off') setMirrorSetting(arg === 'on');
        return mirrorLab();
      },
    },
  ],
}));
