import { t } from '../i18n.ts';
import { isPttEvent, pttLabel } from './ptt-key.ts';

/**
 * Card PTT1: the talk window. Browsers never give keys to a tab that isn't in front (Discord's web app has the same
 * limit), so a friend who switched tabs could not push-to-talk any more. Chrome, Edge, Brave and Opera on a computer
 * can open a small always-on-top window from our page (Document Picture-in-Picture): it holds one big button (hold to
 * talk with push-to-talk, else mute / unmute), and the push-to-talk key works while it has focus. It needs a click
 * to open, shows only our own button, needs no extension and no permission. Only a top-level page may open one, so
 * the film page's overlay (an iframe) doesn't offer it.
 *
 * Card NX2: a page has one such window, so it holds *parts*: the talk button (`talk`) and the film remote (`film`,
 * ui/hand-sync.ts) of a film page watched in a window. Opening either part also shows the other when it can show now
 * (in voice; a film page in the room), and the window closes when no part is left.
 */
export interface TalkWindowState {
  active: boolean;
  ptt: boolean;
  mic: boolean;
  talking: boolean;
  deaf: boolean;
}

export interface TalkWindowHooks {
  state: () => TalkWindowState;
  talk: (on: boolean) => void;
  toggleMic: () => void;
}

interface PipApi {
  requestWindow(options?: { width?: number; height?: number }): Promise<Window>;
  window: Window | null;
}

function pipApi(): PipApi | null {
  const api = (window as unknown as { documentPictureInPicture?: PipApi }).documentPictureInPicture;
  return api && window.top === window ? api : null;
}

/** Can this browser and this page open the talk window? */
export function canTalkWindow(): boolean {
  return pipApi() !== null;
}

const CSS = `
:root { color-scheme: dark; }
body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #14121c; color: #f4f1ff;
  font: 14px/1.3 system-ui, sans-serif; user-select: none; overflow: hidden; }
.parts { display: grid; gap: 4px; width: 100%; }
.box { display: grid; gap: 8px; justify-items: center; padding: 10px; text-align: center; }
.box + .box { border-top: 1px solid #3a3452; }
button { min-width: 140px; min-height: 64px; padding: 10px 16px; border-radius: 14px; border: 2px solid #5b5378;
  background: #2a2540; color: inherit; font: 600 16px/1.2 system-ui, sans-serif; cursor: pointer; touch-action: none; }
button:focus-visible { outline: 3px solid #ffd479; outline-offset: 2px; }
button.on { background: #1f7a4a; border-color: #43d18a; }
button.muted { background: #5a2230; border-color: #ff6b81; }
button:disabled { opacity: 0.55; cursor: default; }
.note { color: #c9c2e6; font-size: 12px; max-width: 240px; margin: 0; }
.hand-status { font-size: 15px; font-weight: 600; margin: 0; max-width: 260px; }
.hand-n { font-size: 44px; font-weight: 800; line-height: 1; color: #ffd479; }
.hand-row { display: flex; gap: 6px; flex-wrap: wrap; justify-content: center; }
.hand-row button { min-width: 0; min-height: 44px; padding: 8px 12px; font-size: 14px; }
`;

/** One part of the window: builds its box once per window, redraws on `update`, `wanted` = may show now. */
export interface PipPart {
  build: (doc: Document) => HTMLElement;
  update: () => void;
  wanted: () => boolean;
  height: number;
  /** The window went away (closed by its ✕, or the page). */
  gone?: () => void;
}

const ORDER = ['talk', 'film'] as const;
type PartKey = (typeof ORDER)[number];
const parts = new Map<PartKey, PipPart>();
const mounted = new Map<PartKey, HTMLElement>();
let win: Window | null = null;
let list: HTMLElement | null = null;

function size(keys: Iterable<PartKey>): number {
  let h = 0;
  for (const k of keys) h += parts.get(k)?.height ?? 0;
  return h;
}

function mount(key: PartKey): void {
  const part = parts.get(key);
  if (!win || !list || !part || mounted.has(key)) return;
  const box = part.build(win.document);
  box.classList.add('box');
  box.dataset.part = key;
  mounted.set(key, box);
  // Talk first, film below it (the order of ORDER).
  const after = ORDER.slice(ORDER.indexOf(key) + 1)
    .map((k) => mounted.get(k))
    .find(Boolean);
  list.insertBefore(box, after ?? null);
  part.update();
}

function unmount(key: PartKey): void {
  mounted.get(key)?.remove();
  mounted.delete(key);
}

function fit(): void {
  if (!win) return;
  try {
    win.resizeTo(win.outerWidth, Math.max(150, size(mounted.keys()) + (win.outerHeight - win.innerHeight)));
  } catch {
    // Some versions refuse to resize without a click: the part still fits (the window scrolls nothing, it clips).
  }
}

function closeWindow(): void {
  const w = win;
  win = list = null;
  mounted.clear();
  w?.close();
}

/** Redraws the open parts; a part that can't show any more goes, one that can now comes; none left: the window closes. */
export function updatePip(): void {
  if (!win) return;
  let changed = false;
  for (const key of ORDER) {
    const part = parts.get(key);
    const want = !!part && part.wanted();
    if (want && !mounted.has(key)) {
      mount(key);
      changed = true;
    } else if (!want && mounted.has(key)) {
      unmount(key);
      changed = true;
    } else if (want) part!.update();
  }
  if (mounted.size === 0) return closeWindow();
  if (changed) fit();
}

/** Registers a part (once per page); it shows only while the window is open and it is wanted. */
export function setPipPart(key: PartKey, part: PipPart): void {
  parts.set(key, part);
}

/** Opens the window with `key` (and every other part that can show now). Needs a click. */
export async function openPip(key: PartKey): Promise<boolean> {
  const api = pipApi();
  if (!api || !parts.get(key)?.wanted()) return false;
  if (win) {
    mount(key);
    fit();
    return true;
  }
  const keys = ORDER.filter((k) => parts.get(k)?.wanted());
  let w: Window;
  try {
    w = await api.requestWindow({ width: key === 'film' ? 300 : 260, height: Math.max(150, size(keys)) });
  } catch {
    return false;
  }
  win = w;
  const doc = w.document;
  const style = doc.createElement('style');
  style.textContent = CSS;
  doc.head.append(style);
  doc.documentElement.lang = document.documentElement.lang;
  list = doc.createElement('div');
  list.className = 'parts';
  doc.body.append(list);
  for (const k of keys) mount(k);
  w.addEventListener('pagehide', () => {
    if (win !== w) return;
    win = list = null;
    mounted.clear();
    for (const part of parts.values()) part.gone?.();
  });
  return true;
}

export function pipShows(key: PartKey): boolean {
  return win !== null && mounted.has(key);
}

/** Takes one part out (the window closes when it was the last one). */
export function closePip(key: PartKey): void {
  if (!mounted.has(key)) return;
  unmount(key);
  if (mounted.size === 0) closeWindow();
  else fit();
}

export interface TalkWindow {
  open: () => Promise<boolean>;
  close: () => void;
  update: () => void;
  isOpen: () => boolean;
  /** Does the talk window have the focus (the room's window lost it to the talk window, not to another app)? */
  hasFocus: () => boolean;
}

export function createTalkWindow(hooks: TalkWindowHooks): TalkWindow {
  let button: HTMLButtonElement | null = null;
  let note: HTMLElement | null = null;

  const draw = () => {
    if (!button || !note || !win) return;
    const s = hooks.state();
    const label = s.ptt ? (s.talking ? t('voice.talkWinTalking') : t('voice.talkWinHold')) : s.mic ? t('voice.mute') : t('voice.unmute');
    button.textContent = `${s.ptt ? (s.talking ? '🎙' : '🔇') : s.mic ? '🎙' : '🔇'} ${label}`;
    button.classList.toggle('on', s.ptt ? s.talking : s.mic);
    button.classList.toggle('muted', !s.ptt && !s.mic);
    note.textContent = s.deaf ? t('voice.talkWinDeaf') : s.ptt ? t('voice.talkWinKey', { key: pttLabel() }) : t('voice.talkWinNote');
    win.document.title = t('voice.talkWin');
  };

  setPipPart('talk', {
    height: 170,
    wanted: () => hooks.state().active,
    update: draw,
    gone: () => {
      button = note = null;
      hooks.talk(false);
    },
    build: (doc) => {
      const b = doc.createElement('button');
      b.type = 'button';
      button = b;
      note = doc.createElement('p');
      note.className = 'note';
      const box = doc.createElement('div');
      box.append(b, note);
      b.addEventListener('pointerdown', (event) => {
        if (!hooks.state().ptt) return;
        try {
          b.setPointerCapture(event.pointerId);
        } catch {
          // A pointer the window doesn't own (rare): the button's own pointerup still ends talking.
        }
        hooks.talk(true);
      });
      for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) b.addEventListener(type, () => hooks.state().ptt && hooks.talk(false));
      b.addEventListener('click', () => {
        if (!hooks.state().ptt) hooks.toggleMic();
      });
      b.addEventListener('contextmenu', (event) => event.preventDefault());
      // The push-to-talk key works while the talk window is the window in front (and its talk part shows).
      doc.addEventListener('keydown', (event) => {
        if (!pipShows('talk') || !hooks.state().ptt || !isPttEvent(event, true)) return;
        event.preventDefault();
        if (!event.repeat) hooks.talk(true);
      });
      doc.addEventListener('keyup', (event) => {
        if (isPttEvent(event, false)) hooks.talk(false);
      });
      doc.defaultView?.addEventListener('blur', () => hooks.state().ptt && hooks.talk(false));
      return box;
    },
  });

  return {
    open: () => openPip('talk'),
    close: () => closePip('talk'),
    update: updatePip,
    isOpen: () => pipShows('talk'),
    hasFocus: () => win?.document.hasFocus() === true,
  };
}
