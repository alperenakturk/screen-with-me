import { camFill } from '@swm/shared/cam-grid';
import { lang, t } from '../i18n.ts';
import { avatarNode } from './avatar.ts';
import { icon, type IconName } from './icons.ts';

/**
 * The call window (card CAM12, owner 30 Nov 2026: "like Google Meet"; it grew from CAM5 bug c and ALT4's "faces on
 * top"). A Document Picture-in-Picture window that floats over every tab while I am in voice: a tile for everyone in
 * voice (their camera, or their avatar with the speaking glow when the camera is off), my own tile too, and a bar with
 * my mic and camera (they work in place: voice stays in the room tab) and the cameras' places (frame / free window /
 * full screen), which bring the room tab to the front and act there. A click on a tile also goes back to the room.
 *
 * Chrome opens it by itself when I switch to another tab during a call (`enterpictureinpicture`, the automatic
 * picture-in-picture for video calls, set up by `cam-float.ts` while I am in voice and the setting allows it), or by
 * "Pop out" in the cameras' ⋯ menu / ALT4's room-tab buttons. Chrome draws the site's address in the window's title bar
 * and a page cannot hide it (design note `docs/internal/design/cam-pip-meet.md`). The tiles' own videos in the room
 * have `disablePictureInPicture`, so the browser never offers its one-person window.
 */
interface PipApi {
  requestWindow(options?: { width?: number; height?: number }): Promise<Window>;
  window: Window | null;
}
export const pipApi = (): PipApi | null => (window as unknown as { documentPictureInPicture?: PipApi }).documentPictureInPicture ?? null;

/** One person in the call window. */
export interface CallPerson {
  /** Stable per person (member id, or a Test Lab drawn camera's key). */
  key: string;
  name: string;
  me: boolean;
  avatar?: string;
  speaking: boolean;
  /** Their microphone is on. */
  mic: boolean;
  /** Their camera picture, or null (the avatar shows). */
  stream: MediaStream | null;
  /** A Test Lab drawn camera's colours (no stream). */
  paint?: string;
  /** CAM11: my own picture shown as a mirror (a front camera or a webcam). */
  mirror?: boolean;
}

/** The bar's buttons: my mic and camera act in place, the places go back to the room tab first. */
export interface CallControls {
  mic(): { shown: boolean; on: boolean };
  pressMic(): void;
  cam(): { shown: boolean; on: boolean };
  pressCam(): void;
  /** Where the cameras are in the room tab, or null when there is no camera / no frame there. */
  place(): 'frame' | 'free' | null;
  toFrame(): void;
  toFree(): void;
  /** Full screen in the room tab (the cameras when any are on, else the video). */
  fullscreen(): void;
}

const CSS = `
:root { color-scheme: dark; }
html, body { margin: 0; height: 100%; background: #202124; color: #e8eaed; overflow: hidden; font: 13px system-ui, sans-serif; }
.pip-grid { position: absolute; left: 6px; right: 6px; top: 6px; }
.pip-tile { position: absolute; overflow: hidden; border-radius: 10px; background: #3c4043; cursor: pointer;
  display: grid; place-items: center; transition: box-shadow 0.12s; }
.pip-tile video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 30%; display: block; }
.pip-tile.mirror video { transform: scaleX(-1); }
.pip-face { display: grid; place-items: center; border-radius: 50%; background: #5f6368; overflow: hidden;
  font-size: var(--face-font, 32px); line-height: 1; transition: box-shadow 0.12s; }
.pip-face img { width: 100%; height: 100%; display: block; }
.pip-tile.speaking .pip-face { box-shadow: 0 0 0 4px #8ab4f8, 0 0 22px 6px rgb(138 180 248 / 0.55); }
.pip-tile.speaking.cam { box-shadow: inset 0 0 0 3px #8ab4f8; }
.pip-name { position: absolute; left: 8px; bottom: 6px; max-width: calc(100% - 40px); overflow: hidden; text-overflow: ellipsis;
  white-space: nowrap; padding: 2px 7px; border-radius: 6px; background: rgb(0 0 0 / 0.5); color: #fff; font-weight: 500; }
.pip-mute { position: absolute; right: 6px; top: 6px; width: 24px; height: 24px; border-radius: 50%; background: rgb(32 33 36 / 0.75);
  display: grid; place-items: center; color: #fff; }
.pip-mute svg { width: 14px; height: 14px; }
.pip-tile.corner { z-index: 1; box-shadow: 0 2px 12px rgb(0 0 0 / 0.6); }
.pip-tile.corner.speaking.cam { box-shadow: inset 0 0 0 3px #8ab4f8, 0 2px 12px rgb(0 0 0 / 0.6); }
.pip-bar { position: absolute; left: 0; right: 0; bottom: 0; height: 56px; display: flex; align-items: center; justify-content: center; gap: 8px; }
.pip-sep { width: 1px; height: 24px; background: #5f6368; margin: 0 2px; }
.pip-btn { width: 40px; height: 40px; border: 0; border-radius: 50%; background: #3c4043; color: #e8eaed; display: grid; place-items: center;
  cursor: pointer; padding: 0; }
.pip-btn:hover { background: #4a4e51; }
.pip-btn:focus-visible { outline: 2px solid #8ab4f8; outline-offset: 2px; }
.pip-btn.off { background: #ea4335; color: #fff; }
.pip-btn.off:hover { background: #d93025; }
.pip-btn.back { width: auto; padding: 0 14px; border-radius: 20px; background: #8ab4f8; color: #202124; font: inherit; font-weight: 600;
  display: inline-flex; gap: 6px; align-items: center; }
.pip-btn.back:hover { background: #aecbfa; }
.pip-btn svg { width: 20px; height: 20px; }
.pip-btn[hidden], .pip-sep[hidden] { display: none; }
@media (max-width: 300px) { .pip-btn.back span { display: none; } .pip-btn.back { width: 40px; padding: 0; justify-content: center; } }
`;

/** CAM12: the window's own texts (this lazy chunk keeps them out of the room's first load). */
const TEXT = {
  en: { back: 'Back to the room', backShort: 'Room', fullscreen: 'Full screen in the room', micOff: 'Microphone off' },
  tr: { back: 'Odaya dön', backShort: 'Oda', fullscreen: 'Odada tam ekran', micOff: 'Mikrofon kapalı' },
};
const tx = (key: keyof (typeof TEXT)['en']) => TEXT[lang() === 'tr' ? 'tr' : 'en'][key];

/** Like Meet (and CAM10 in the frame): with two people the friend fills the window and I sit small in a corner. */
const SELF_SHARE = 0.3;
const SELF_MARGIN = 6;
const BAR_H = 56;
const GAP = 6;

export interface CamPip {
  /** Is the picture-in-picture window possible in this browser? */
  readonly supported: boolean;
  /** Open it (needs a click, or Chrome's own automatic call). */
  open(): Promise<boolean>;
  close(): void;
  /** The people, their pictures or the bar changed: redraw the window if it is open. */
  refresh(): void;
  isOpen(): boolean;
  /** How many tiles the window shows (Test Lab, harness). */
  count(): number;
  /** The tiles' layout now (Test Lab, harness): `corner` = mine small over the friend. */
  layout(): 'corner' | 'grid' | 'none';
  /** Test Lab / harness: what the window shows and the bar's buttons (`click` presses one by its name). */
  lab(click?: string): { tiles: number; cams: number; faces: number; me: boolean; speaking: number; buttons: string[]; kept: boolean };
}

/** `changed` (card ALT4): the window opened or closed (the room tab's note and the film tab's button follow). */
/**
 * `dismissed` (card CAM14): the person closed the window with its ✕ while on another tab (not the room coming back to
 * the front, not voice ending): the room stops opening it by itself.
 */
export function camPip(people: () => CallPerson[], controls: CallControls, changed: () => void = () => {}, dismissed: () => void = () => {}): CamPip {
  let win: Window | null = null;
  let grid: HTMLElement | null = null;
  let bar: HTMLElement | null = null;
  const made = new Map<string, HTMLElement>();
  const buttons = new Map<string, HTMLButtonElement>();
  /** CAM14: this page closed the window itself (voice ended, back to the room): not the person's ✕. */
  let byUs = false;
  let layoutNow: 'corner' | 'grid' | 'none' = 'none';

  /** Back to the room tab (Chrome lets the window bring its opener to the front on a click), then `then` there. */
  function back(then?: () => void): void {
    // The action first: bringing the tab up uses up the click's user activation, which full screen needs.
    then?.();
    window.focus();
    // The window's job is done once the room shows (Chrome also closes its own automatic one then).
    setTimeout(() => {
      if (document.visibilityState === 'visible' && document.hasFocus()) close();
    }, 400);
  }

  function button(doc: Document, name: string, run: () => void, extra = ''): HTMLButtonElement {
    const b = doc.createElement('button');
    b.type = 'button';
    b.className = `pip-btn ${extra}`.trim();
    b.dataset.name = name;
    b.addEventListener('click', run);
    buttons.set(name, b);
    return b;
  }
  function setButton(name: string, ico: IconName, label: string, shown = true, off = false): void {
    const b = buttons.get(name);
    if (!b) return;
    b.hidden = !shown;
    b.title = label;
    b.setAttribute('aria-label', label);
    b.classList.toggle('off', off);
    const old = b.querySelector('svg');
    if (!old?.classList.contains(`ico-${ico}`)) {
      const next = icon(ico);
      if (old) old.replaceWith(next);
      else b.prepend(next);
    }
  }

  function makeBar(doc: Document): HTMLElement {
    const box = doc.createElement('div');
    box.className = 'pip-bar';
    const sep = doc.createElement('span');
    sep.className = 'pip-sep';
    sep.dataset.name = 'sep';
    const backButton = button(doc, 'back', () => back(), 'back');
    const backText = doc.createElement('span');
    backButton.append(backText);
    box.append(
      button(doc, 'mic', () => {
        controls.pressMic();
        draw();
      }),
      button(doc, 'cam', () => {
        controls.pressCam();
        draw();
      }),
      sep,
      button(doc, 'frame', () => back(controls.toFrame)),
      button(doc, 'free', () => back(controls.toFree)),
      button(doc, 'fs', () => back(controls.fullscreen)),
      backButton,
    );
    return box;
  }

  function drawBar(): void {
    if (!bar) return;
    const mic = controls.mic();
    const cam = controls.cam();
    const place = controls.place();
    setButton('mic', mic.on ? 'mic' : 'mic-off', t(mic.on ? 'voice.mute' : 'voice.unmute'), mic.shown, !mic.on);
    setButton('cam', cam.on ? 'cam' : 'cam-off', t(cam.on ? 'voice.camOff' : 'voice.camOn'), cam.shown, !cam.on);
    setButton('frame', 'place-stage', t('cam.inFrame'), place === 'free');
    setButton('free', 'place-float', t('cam.outFrame'), place === 'frame');
    setButton('fs', 'fs-enter', tx('fullscreen'));
    const backButton = buttons.get('back');
    if (backButton) {
      backButton.title = tx('back');
      backButton.setAttribute('aria-label', tx('back'));
      backButton.querySelector('span')!.textContent = `↩ ${tx('backShort')}`;
    }
  }

  function face(doc: Document, person: CallPerson): HTMLElement {
    const node = avatarNode(person.avatar, 'pip-face');
    // A drawn avatar's picture: an absolute address (the window's blank page has no address of its own).
    const img = node.querySelector('img');
    if (img) img.src = new URL(img.getAttribute('src') ?? '', location.href).href;
    return doc.adoptNode(node);
  }

  function draw(): void {
    if (!win || !grid) return;
    const doc = win.document;
    drawBar();
    const list = people();
    const keep = new Set<string>();
    const boxes: HTMLElement[] = [];
    for (const person of list) {
      keep.add(person.key);
      let box = made.get(person.key);
      if (!box) {
        box = doc.createElement('div');
        box.className = 'pip-tile';
        box.title = tx('back');
        const name = doc.createElement('span');
        name.className = 'pip-name';
        box.append(name);
        box.addEventListener('click', () => back());
        made.set(person.key, box);
      }
      let video = box.querySelector('video');
      if (person.stream) {
        if (!video) {
          video = doc.createElement('video');
          video.muted = true;
          video.autoplay = true;
          video.playsInline = true;
          box.prepend(video);
        }
        if (video.srcObject !== person.stream) {
          video.srcObject = person.stream;
          void video.play().catch(() => {});
        }
      } else video?.remove();
      box.style.background = person.paint ?? '';
      // No camera (and not a drawn one): the avatar in the middle, glowing while they speak.
      const showFace = !person.stream && !person.paint;
      let faceBox = box.querySelector<HTMLElement>('.pip-face');
      if (showFace && (!faceBox || faceBox.dataset.avatar !== (person.avatar ?? ''))) {
        faceBox?.remove();
        faceBox = face(doc, person);
        faceBox.dataset.avatar = person.avatar ?? '';
        box.prepend(faceBox);
      } else if (!showFace) faceBox?.remove();
      box.querySelector('.pip-name')!.textContent = person.me ? `${person.name} (${t('voice.me')})` : person.name;
      let mute = box.querySelector<HTMLElement>('.pip-mute');
      if (!person.mic && !mute) {
        mute = doc.createElement('span');
        mute.className = 'pip-mute';
        mute.setAttribute('aria-label', tx('micOff'));
        mute.append(icon('mic-off'));
        box.append(mute);
      } else if (person.mic) mute?.remove();
      box.classList.toggle('speaking', person.speaking);
      box.classList.toggle('cam', !showFace);
      box.classList.toggle('mine', person.me);
      box.classList.toggle('mirror', !!person.mirror && !!person.stream);
      box.classList.remove('corner');
      boxes.push(box);
    }
    for (const [key, box] of [...made]) {
      if (keep.has(key)) continue;
      box.remove();
      made.delete(key);
    }
    const put = (box: HTMLElement, b: { x: number; y: number; w: number; h: number }) => {
      box.style.left = `${Math.round(b.x)}px`;
      box.style.top = `${Math.round(b.y)}px`;
      box.style.width = `${Math.round(b.w)}px`;
      box.style.height = `${Math.round(b.h)}px`;
      const f = box.querySelector<HTMLElement>('.pip-face');
      if (f) {
        const size = Math.round(Math.max(36, Math.min(120, Math.min(b.w, b.h) * 0.45)));
        f.style.width = f.style.height = `${size}px`;
        f.style.setProperty('--face-font', `${Math.round(size * 0.6)}px`);
      }
    };
    const width = Math.max(1, win.innerWidth - 2 * GAP);
    const height = Math.max(1, win.innerHeight - BAR_H - GAP);
    grid.style.height = `${height}px`;
    const mine = boxes.length === 2 ? boxes.find((box) => box.classList.contains('mine')) : undefined;
    const big = mine ? boxes.filter((box) => box !== mine) : boxes;
    const fill = camFill(big.length, width, height, { gap: GAP, ratio: 4 / 3, minRatio: 1, maxRatio: 16 / 9 });
    big.forEach((box, i) => {
      const b = fill.boxes[i];
      if (b) put(box, b);
    });
    if (mine) {
      // Like Meet: the friend fills the window, my own tile small in the bottom-right corner of theirs, over them.
      const f = fill.boxes[0] ?? { x: 0, y: 0, w: width, h: height };
      const w = Math.round(Math.max(72, f.w * SELF_SHARE));
      const h = Math.round((w * 3) / 4);
      mine.classList.add('corner');
      put(mine, { x: f.x + f.w - w - SELF_MARGIN, y: f.y + f.h - h - SELF_MARGIN, w, h });
    }
    layoutNow = !boxes.length ? 'none' : mine ? 'corner' : 'grid';
    grid.replaceChildren(...big, ...(mine ? [mine] : []));
  }

  async function open(): Promise<boolean> {
    const api = pipApi();
    if (!api) return false;
    if (win) return true;
    const n = Math.max(1, people().length);
    let w: Window;
    try {
      // Wide enough for two side by side and the bar; Chrome keeps the size the person last gave it.
      w = await api.requestWindow({ width: n > 1 ? 480 : 360, height: n > 2 ? 400 : 320 });
    } catch {
      return false;
    }
    win = w;
    const doc = w.document;
    doc.documentElement.lang = document.documentElement.lang;
    doc.title = document.title;
    const style = doc.createElement('style');
    style.textContent = CSS;
    doc.head.append(style);
    grid = doc.createElement('div');
    grid.className = 'pip-grid';
    bar = makeBar(doc);
    doc.body.append(grid, bar);
    w.addEventListener('resize', draw);
    w.addEventListener('pagehide', () => {
      if (win !== w) return;
      // CAM14: Chrome closes its automatic window when the room tab comes back (the room shows then); a ✕ leaves the
      // room tab hidden. A moment later, so the tab switch that closed it has shown the room.
      if (!byUs) setTimeout(() => document.visibilityState === 'hidden' && dismissed(), 600);
      byUs = false;
      win = null;
      grid = null;
      bar = null;
      made.clear();
      buttons.clear();
      layoutNow = 'none';
      changed();
    });
    draw();
    changed();
    return true;
  }

  function close(): void {
    if (!win) return;
    byUs = true;
    win.close();
  }

  return {
    supported: !!pipApi(),
    open,
    close,
    refresh: draw,
    isOpen: () => !!win,
    count: () => made.size,
    layout: () => layoutNow,
    lab(click) {
      if (click) buttons.get(click)?.click();
      const tiles = [...made.values()];
      return {
        tiles: tiles.length,
        cams: tiles.filter((tile) => tile.classList.contains('cam')).length,
        faces: tiles.filter((tile) => !!tile.querySelector('.pip-face')).length,
        me: tiles.some((tile) => tile.classList.contains('mine')),
        speaking: tiles.filter((tile) => tile.classList.contains('speaking')).length,
        buttons: [...buttons.values()].filter((b) => !b.hidden).map((b) => b.dataset.name ?? ''),
        kept: routeKept(),
      };
    },
  };
}

/**
 * Card CAM14 (owner, 2 Dec 2026: "with the cameras in the free window beside a playing video, switching tabs shows no
 * cameras"). Chrome runs the page's `enterpictureinpicture` handler only from the frame its media session is routed
 * to: the top-most frame with a playing media player. Voice and camera streams don't count as players there, so with
 * the cameras in the frame (no film) the room page held the session, but a film playing in a YouTube (or any) iframe
 * took it, and the room's handler was never asked. While the call window is armed the room page plays a silent sound
 * of its own (8 kHz, all zeros: nothing is heard, the tab shows no speaker), so the session stays on the room page.
 */
let keeper: HTMLAudioElement | null = null;
export function keepRoute(on: boolean): void {
  if (!on) {
    keeper?.pause();
    return;
  }
  if (keeper && !keeper.paused) return;
  if (!keeper) {
    const rate = 8000;
    const n = rate * 6;
    const wav = new DataView(new ArrayBuffer(44 + n));
    const text = (at: number, s: string) => [...s].forEach((c, i) => wav.setUint8(at + i, c.charCodeAt(0)));
    text(0, 'RIFF');
    wav.setUint32(4, 36 + n, true);
    text(8, 'WAVEfmt ');
    wav.setUint32(16, 16, true);
    wav.setUint16(20, 1, true);
    wav.setUint16(22, 1, true);
    wav.setUint32(24, rate, true);
    wav.setUint32(28, rate, true);
    wav.setUint16(32, 1, true);
    wav.setUint16(34, 8, true);
    text(36, 'data');
    wav.setUint32(40, n, true);
    // 8-bit sound is unsigned: 128 is silence.
    for (let i = 0; i < n; i++) wav.setUint8(44 + i, 128);
    keeper = new Audio(URL.createObjectURL(new Blob([wav], { type: 'audio/wav' })));
    keeper.loop = true;
    keeper.dataset.swmKeeper = '1';
  }
  // Without a click on the page yet the browser may refuse; the next change (a camera, a mic) tries again.
  void keeper.play().catch(() => {});
}

/** Test Lab `cam.call`: is the silent keeper playing? */
export const routeKept = (): boolean => !!keeper && !keeper.paused;
