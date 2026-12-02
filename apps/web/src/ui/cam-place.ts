/**
 * The camera window's moves that are not needed on every room's first load (a lazy chunk; the room's JS budget):
 * CAM8's "beside the video" move and CAM14's bar that stays under the pointer. `ui/cam-float.ts` hands them a kit.
 */
import { MIN_WIDTH } from './cam-float.ts';

export interface CamPlaceKit {
  box: HTMLElement;
  wrap: HTMLElement;
  theater: HTMLElement;
  /** The window may be moved now (shown, floating on the page, not being pulled). */
  free: () => boolean;
  layoutGrid: () => void;
  remember: () => void;
  onMove: () => void;
}

type Rect = { left: number; top: number; right: number; bottom: number };
const hits = (r: Rect | null, x: Rect) => !!r && x.right > r.left && x.left < r.right && x.bottom > r.top && x.top < r.bottom;

/**
 * CAM8: the window over the video (its saved spot, or the default corner) moves beside it (CAM9b: off an open game's
 * free window too): the column right of the video and its rail (over the side panel), else the strip below, left or
 * above it, shrunk to fit if it must. With no room beside the video (cinema mode on a small screen) it keeps its place.
 * The new place is remembered.
 */
export function offVideo(k: CamPlaceKit): void {
  const { box, wrap, theater } = k;
  if (!k.free()) return;
  const v = wrap.getBoundingClientRect();
  if (v.width < 2 || v.height < 2) return;
  const dockRect = theater.querySelector<HTMLElement>('#fs-dock')?.getBoundingClientRect();
  const dock = dockRect && dockRect.width > 0 && dockRect.height > 0 ? dockRect : null;
  const video = { left: v.left, top: v.top, right: Math.max(v.right, dock?.right ?? 0), bottom: Math.max(v.bottom, dock?.bottom ?? 0) };
  const b = box.getBoundingClientRect();
  // CAM9b: an open game's free window is not covered either.
  const gameRect = document.querySelector<HTMLElement>('#game-stage:not([hidden])')?.getBoundingClientRect();
  const game = gameRect && gameRect.width > 1 && gameRect.height > 1 ? gameRect : null;
  if (!hits(video, b) && !hits(game, b)) return;
  const top0 = Math.max(0, document.querySelector('.topbar')?.getBoundingClientRect().bottom ?? 0);
  const ratio = b.height / Math.max(1, b.width);
  const gap = 8;
  // The column right of the video: down at its foot, just above the chat's message box, so the Together card's buttons
  // (Join voice …) at its top stay free.
  const form = document.getElementById('chat-form')?.getBoundingClientRect();
  const foot = form && form.height > 1 && form.left >= video.right ? form.top - gap : innerHeight - gap;
  // Docked to the side panel's width when it is the column right of the video (no hanging past its edges).
  const panel = document.querySelector<HTMLElement>('.room .side')?.getBoundingClientRect();
  const docked = panel && panel.width > 1 && panel.left >= video.right - 1;
  const spaces = [
    { left: docked ? panel.left : video.right + gap, top: Math.max(top0, video.top), right: docked ? panel.right : innerWidth - gap, bottom: foot, foot: true },
    // Below the video (an upright tablet): at the chat's foot too, above its message box.
    form && form.height > 1 && form.top > video.bottom
      ? { left: Math.max(gap, form.left), top: video.bottom + gap, right: innerWidth - gap, bottom: form.top - gap, foot: true }
      : { left: Math.max(gap, v.left), top: video.bottom + gap, right: innerWidth - gap, bottom: innerHeight - gap },
    { left: gap, top: Math.max(top0, video.top), right: video.left - gap, bottom: innerHeight - gap },
    { left: gap, top: top0 + gap, right: innerWidth - gap, bottom: video.top - gap },
  ];
  for (const s of spaces) {
    const w = Math.min(b.width, s.right - s.left, (s.bottom - s.top) / ratio);
    if (w < MIN_WIDTH) continue;
    box.style.width = `${Math.floor(w)}px`;
    if (box.classList.contains('sized')) box.style.height = `${Math.floor(w * ratio)}px`;
    k.layoutGrid();
    if (box.offsetHeight > s.bottom - s.top + 1) continue;
    const left = Math.round(s.left);
    const top = Math.round('foot' in s ? s.bottom - box.offsetHeight : s.top);
    if (hits(game, { left, top, right: left + box.offsetWidth, bottom: top + box.offsetHeight })) continue;
    box.style.left = `${left}px`;
    box.style.top = `${top}px`;
    k.remember();
    k.onMove();
    return;
  }
  // No room beside it: back to the size it had.
  box.style.width = `${b.width}px`;
  if (box.classList.contains('sized')) box.style.height = `${b.height}px`;
  k.layoutGrid();
}

/**
 * Card CAM14 (owner, 2 Dec 2026: "left to right it works, but right to left the view shrinks and the buttons move, so I
 * can't hit the next one"): a click on a place button (🖼 frame / free window, ⛶ full screen) changes the view, and
 * the bar would land somewhere else (the frame's corner, the free window's spot). So the bar stays where it was: it
 * lifts out of the cameras (fixed, over everything, in the full-screen element while there is one) with the pressed
 * button right under the pointer, until the pointer leaves it (or never came, 2 s), another of its buttons is used, or
 * Esc. Then it goes home into the cameras' box.
 */
let stuck: { bar: HTMLElement; box: HTMLElement; button: HTMLElement; x: number; y: number; until: number; timer: number; end: () => void } | null = null;
/** How long the view may still change after the click: full screen takes a moment to come or go. */
const settle = (button: HTMLElement) => (button.classList.contains('cam-fs-btn') || document.fullscreenElement ? 1500 : 300);

/** Where the bar is now (Test Lab `cam.stick`, the harness). */
export function stickState(): { stuck: boolean; underPointer: string } {
  if (!stuck) return { stuck: false, underPointer: '' };
  const hit = document.elementFromPoint(stuck.x, stuck.y)?.closest('button');
  return { stuck: true, underPointer: hit && stuck.bar.contains(hit) ? hit.className : '' };
}

export function unstick(): void {
  stuck?.end();
}

/** Keep `button` (in `bar`, which lives in `box`) under the pointer at `x`, `y` while the view changes under it. */
export function stick(bar: HTMLElement, box: HTMLElement, button: HTMLElement, x: number, y: number): void {
  if (stuck && stuck.bar !== bar) stuck.end();
  if (stuck) {
    Object.assign(stuck, { button, x, y, until: Date.now() + settle(button) });
    requestAnimationFrame(put);
    return;
  }
  const hidden = [...bar.querySelectorAll<HTMLElement>(':scope > .cam-grip, :scope > .cam-bar-title')];
  // While the view settles (full screen comes or goes over the bar) a leave is not the pointer's.
  const onLeave = () => {
    if (!stuck) return;
    const wait = stuck.until - Date.now();
    if (wait <= 0) end();
    else setTimeout(() => stuck && !bar.matches(':hover') && Date.now() >= stuck.until && end(), wait + 20);
  };
  const onClick = (event: Event) => {
    const target = (event.target as Element).closest('button');
    // Another of its buttons: home first, so that button acts in its usual place (⋯ opens its menu there).
    if (target && target !== stuck?.button) end();
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') end();
  };
  // A press anywhere else (a drag of the window, a click on the page) is the person moving on.
  const onDown = (event: Event) => {
    if (!bar.contains(event.target as Node)) end();
  };
  const onLayout = () => {
    if (stuck && Date.now() < stuck.until) requestAnimationFrame(put);
  };
  const end = () => {
    if (!stuck) return;
    clearTimeout(stuck.timer);
    stuck = null;
    bar.removeEventListener('pointerleave', onLeave);
    bar.removeEventListener('click', onClick, true);
    removeEventListener('keydown', onKey, true);
    removeEventListener('pointerdown', onDown, true);
    document.removeEventListener('fullscreenchange', onLayout);
    removeEventListener('resize', onLayout);
    bar.removeAttribute('style');
    for (const el of hidden) el.style.display = '';
    box.prepend(bar);
  };
  stuck = { bar, box, button, x, y, until: Date.now() + settle(button), timer: 0, end };
  for (const el of hidden) el.style.display = 'none';
  bar.addEventListener('pointerleave', onLeave);
  bar.addEventListener('click', onClick, true);
  addEventListener('keydown', onKey, true);
  addEventListener('pointerdown', onDown, true);
  // Full screen comes and goes a moment after the click: the bar follows the view until it settles.
  document.addEventListener('fullscreenchange', onLayout);
  addEventListener('resize', onLayout);
  requestAnimationFrame(put);
}

function put(): void {
  if (!stuck) return;
  const { bar, button, x, y } = stuck;
  // Inside the full-screen element while there is one (nothing else shows then), else on the page.
  const parent = document.fullscreenElement ?? document.body;
  if (bar.parentNode !== parent) parent.append(bar);
  Object.assign(bar.style, {
    position: 'fixed',
    zIndex: '2147483000',
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    left: '0px',
    top: '0px',
    right: 'auto',
    bottom: 'auto',
    margin: '0',
    padding: '4px',
    borderRadius: '12px',
    background: 'rgb(0 0 0 / 0.72)',
    boxShadow: '0 6px 20px rgb(0 0 0 / 0.45)',
    opacity: '1',
    pointerEvents: 'auto',
    transition: 'none',
  });
  const b = bar.getBoundingClientRect();
  const r = button.getBoundingClientRect();
  const left = Math.min(Math.max(4, x - (r.left - b.left) - r.width / 2), innerWidth - b.width - 4);
  const top = Math.min(Math.max(4, y - (r.top - b.top) - r.height / 2), innerHeight - b.height - 4);
  bar.style.left = `${Math.round(left)}px`;
  bar.style.top = `${Math.round(top)}px`;
  // The pointer never came over it (a keyboard press, or it had to be moved in from an edge): home after a moment.
  clearTimeout(stuck.timer);
  stuck.timer = window.setTimeout(() => {
    if (stuck && !stuck.bar.matches(':hover')) stuck.end();
  }, 2000);
}
