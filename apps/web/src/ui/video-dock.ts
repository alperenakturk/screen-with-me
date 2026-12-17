import { el } from '../dom.ts';
import './video-dock.css';

/**
 * Cards SRC-DOCK + DOCK2 (owner, 6 Dec 2026): one piece for everything that takes the video's place for a while
 * without unloading the video (the Sources picker; a table game in the video's place or in big mode). The loaded video
 * sits in the lower part of the side panel (under the Chat / Queue / People tabs and the messages, above the message
 * box; on an upright tablet, above the chat column's message box), full panel width, 16:9, and keeps playing in sync.
 * With no side panel (big mode, DOCK2) and `corner` allowed, it sits in a small window in the bottom-right corner of
 * the video's place instead (DOCK-FIX: never over a control of the table, `avoid`, and always on screen). Layout only: the player node (`#player`, its iframe / `<video>` / canvas) is never moved
 * in the page (a moved iframe reloads); an empty spot (`.video-dock`) is put in the panel (or the corner) and `#player`
 * is drawn over its view with `position: fixed`, re-measured every frame while docked (a tab, a new message, a resize
 * or big mode moves the spot). Nothing of ours covers it: an optional bar (a name and ✕, DOCK2) sits above the
 * picture, never on it. A player in a frame (YouTube and the other embeds) keeps at least 200 × 200 (YouTube's
 * minimum): the view grows taller than 16:9 there, the picture letterboxed. One owner at a time (`by`: 'sources',
 * 'game'); only that owner's `undockVideo` puts it back. `dockVideo` says false when the dock can't be kept (a full
 * screen, the Shorts view, nothing loaded, no place): the caller then does what it did before. Loaded with its
 * callers' lazy chunks (sources-pop.ts, games/stage.ts), never with the room page.
 */
const MIN = 200;
/** The corner window's width (a player in a frame: wide enough for 200 px of height at 16:9). */
const CORNER = 320;
const GAP = 12;

export interface DockOptions {
  /** With no side panel, a corner window of the video's place (DOCK2's big mode). */
  corner?: boolean;
  /** A bar above the picture: a name and ✕ (its label, and what it does). */
  bar?: { name: string; close: string; onClose: () => void };
  /**
   * DOCK-FIX: the table's play area (a table's `.game-stage-body`). The corner window keeps inside its box and on
   * screen, and never covers its controls, pictures or words: a free corner (shrunk down to the floor when needed), else the area
   * gives up a strip on its right or at its foot (a margin; the game re-fits to what is left) and the window sits there.
   */
  avoid?: HTMLElement;
}

let spot: HTMLElement | null = null;
let view: HTMLElement | null = null;
let frame = 0;
let player: HTMLElement | null = null;
let owner = '';
let options: DockOptions = {};
/** The media node when it docked (the Test Lab checks it is never re-created). */
let node: Element | null = null;

type Box = { left: number; top: number; right: number; bottom: number };
/** What a person presses or plays on in a table (its board is a canvas or a grid of buttons), and its pictures. */
const CONTROLS = 'button, a[href], input, select, textarea, [role="button"], [tabindex]:not([tabindex="-1"]), canvas, img, svg, video';
/** DOCK-FIX: the corner window's spot (viewport px), the strip the area gave up ('' none), and when it was checked. */
let placed: (Box & { width: number }) | null = null;
let strip: '' | 'right' | 'bottom' = '';
/** The screen and the area's full size the strip was taken for (either changing, e.g. ⤢ big mode, decides again). */
let stripFor = '';
let checkedAt = 0;
const CHECK_MS = 250;
/** DOCK-FIX: the height an upright tablet's table gave up so the chat column holds the docked video (px). */
let tallerChat = 0;
/** Night 17 Dec 2026: the height an upright tablet's chat messages keep beside the docked video (px). */
const CHAT_ROOM = 100;
/** The most height an upright tablet's table gives up to its chat column (px). */
const TALLER_MAX = 400;
/** The clear space the window keeps from what it avoids. */
const CLEAR = 8;
const grow = (b: Box, by: number): Box => ({ left: b.left - by, top: b.top - by, right: b.right + by, bottom: b.bottom + by });
const hit = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/** A box drawn as a panel or a card (its own background or border). */
function drawn(style: CSSStyleDeclaration): boolean {
  const bg = style.backgroundColor;
  if (style.backgroundImage !== 'none' || (bg && bg !== 'transparent' && !/^rgba\(.*,\s*0\)$/.test(bg))) return true;
  return ['top', 'right', 'bottom', 'left'].some((side) => parseFloat(style.getPropertyValue(`border-${side}-width`)) > 0 && style.getPropertyValue(`border-${side}-style`) !== 'none');
}

/**
 * What the window must not cover in the area, near `box`: its controls and pictures, its panels and cards (a
 * background or a border), each one's box, and its words (the lines of each text, not the whole block they sit in, so
 * the empty end of a heading's line is free). Not what fills the area (its ground, a layer over all of it), nor what
 * a person can't see (hidden, see-through, a screen reader's 1 px text).
 */
function content(area: HTMLElement, box: Box): Box[] {
  const out: Box[] = [];
  const whole = area.getBoundingClientRect();
  const seen = (r: DOMRect) => r.width >= 2 && r.height >= 2 && hit(r, box) && hit(r, whole);
  const shown = (e: Element) => {
    for (let x: Element | null = e; x && x !== area; x = x.parentElement) {
      const style = getComputedStyle(x);
      if (style.visibility === 'hidden' || style.opacity === '0') return false;
    }
    return true;
  };
  for (const e of area.querySelectorAll<HTMLElement>('*')) {
    const r = e.getBoundingClientRect();
    if (!seen(r) || (r.width >= whole.width * 0.95 && r.height >= whole.height * 0.95)) continue;
    if ((e.matches(CONTROLS) || drawn(getComputedStyle(e))) && shown(e)) out.push(r);
  }
  const words = document.createTreeWalker(area, NodeFilter.SHOW_TEXT, { acceptNode: (t) => (t.nodeValue?.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT) });
  const range = document.createRange();
  for (let t = words.nextNode(); t; t = words.nextNode()) {
    const parent = t.parentElement;
    if (!parent) continue;
    range.selectNodeContents(t);
    const lines = [...range.getClientRects()].filter(seen);
    if (lines.length && shown(parent)) out.push(...lines);
  }
  return out;
}

/** The rail's left edge when it shows beside the area (else no limit). */
function railLeft(area: DOMRect | undefined): number {
  const rail = document.getElementById('fs-dock')?.getBoundingClientRect();
  return rail && rail.width > 0 && rail.left > (area?.left ?? 0) ? rail.left : Infinity;
}

/** The free box the corner window may use: the avoided area (else the video's place) on screen, clear of the rail. */
function cornerArea(): Box {
  const area = (options.avoid?.isConnected ? options.avoid : document.getElementById('theater'))?.getBoundingClientRect();
  return {
    left: Math.max(0, area?.left ?? 0) + GAP,
    top: Math.max(0, area?.top ?? 0) + GAP,
    right: Math.min(innerWidth, area?.right ?? innerWidth, railLeft(area)) - GAP,
    bottom: Math.min(innerHeight, area?.bottom ?? innerHeight) - GAP,
  };
}

/** The window's height for a width (its bar + the view). */
const cornerHeight = (width: number, framed: boolean) => (options.bar ? 32 : 0) + heightFor(width, framed);

/**
 * DOCK-FIX: where the corner window goes. The bottom-right corner of the area first, at full size, then the other
 * corners, then smaller (to the floor: 200 px wide, a frame player 200 px tall); the spot it had is kept while it is
 * still free. When every corner covers something of the table, the area gives up a strip (right or foot, whichever
 * leaves the game more room) and the window sits in it, outside the game, until the screen or the area's size changes.
 */
function cornerSpot(framed: boolean): Box & { width: number } {
  const full = Math.max(CORNER, framed ? Math.ceil((MIN * 16) / 9) : 0);
  const floor = framed ? full : MIN;
  const avoid = options.avoid?.isConnected ? options.avoid : null;
  const r = avoid?.getBoundingClientRect();
  // The area's size with any strip given back: the same while the strip stands, new when big mode or the screen changes.
  const key = r ? `${innerWidth}x${innerHeight}:${Math.round(r.width + (parseFloat(avoid!.style.marginRight) || 0))}x${Math.round(r.height + (parseFloat(avoid!.style.marginBottom) || 0))}` : '';
  if (strip && stripFor !== key) setStrip('');
  const box = cornerArea();
  const at = (left: number, top: number, width: number) => ({ left, top, right: left + width, bottom: top + cornerHeight(width, framed), width });
  if (strip && r) {
    // The strip is outside the (shrunk) area, right of it or under it, a gap from it, clear of the rail and the head.
    const h = cornerHeight(full, framed);
    if (strip === 'bottom') return at(Math.max(r.left + GAP, r.right - GAP - full), r.bottom + GAP, full);
    return at(Math.min(r.right + GAP, railLeft(r) - GAP - full), Math.max(r.top + GAP, r.bottom - GAP - h), full);
  }
  if (!avoid) return at(box.right - full, Math.max(GAP, box.bottom - cornerHeight(full, framed)), full);
  const inside = (b: Box) => b.left >= Math.max(0, box.left - 0.5) && b.top >= Math.max(0, box.top - 0.5) && b.right <= Math.min(innerWidth, box.right + 0.5) && b.bottom <= Math.min(innerHeight, box.bottom + 0.5);
  // The spot it has, while still free (only what is near it is looked at).
  if (placed && placed.width >= floor && inside(placed) && !content(avoid, grow(placed, CLEAR)).length) return placed;
  const taken = content(avoid, grow(box, CLEAR));
  const free = (b: Box) => inside(b) && !taken.some((c) => hit(grow(b, CLEAR), c));
  for (const w of [...new Set([full, Math.round((full + floor) / 2), floor])]) {
    const h = cornerHeight(w, framed);
    for (const b of [at(box.right - w, box.bottom - h, w), at(box.left, box.bottom - h, w), at(box.right - w, box.top, w), at(box.left, box.top, w)]) if (free(b)) return b;
  }
  // No free corner: give the window a strip of its own beside the game.
  const h = cornerHeight(full, framed);
  const W = box.right - box.left;
  const H = box.bottom - box.top;
  setStrip((W - full - GAP) * H >= W * (H - h - GAP) ? 'right' : 'bottom', full, h);
  stripFor = key;
  return cornerSpot(framed);
}

/** Gives up (or back) a strip of the avoided area: a margin, so the game's frame shrinks and re-fits. */
function setStrip(side: '' | 'right' | 'bottom', w = 0, h = 0): void {
  const area = options.avoid;
  strip = side;
  if (!area) return;
  // The window and a gap on each side.
  area.style.marginRight = side === 'right' ? `${w + 2 * GAP}px` : '';
  area.style.marginBottom = side === 'bottom' ? `${h + 2 * GAP}px` : '';
}

/** DOCK-FIX: an upright tablet's table gives up this much height to the chat column below it (0: gives it back). */
function setTallerChat(px: number): void {
  tallerChat = px;
  document.documentElement.style.setProperty('--dock-taller-chat', px ? `${px}px` : '');
  if (!px) document.documentElement.style.removeProperty('--dock-taller-chat');
}

/** Where the spot goes: above the message box while the chat shows (the side panel's chat tab, or a tablet's chat
 * column), else under the side panel's open tab. Null: no visible place at least 200 px wide. */
function where(): { before: HTMLElement } | { into: HTMLElement } | null {
  // The room's full screen shows only the video's place: no side panel there.
  if (document.fullscreenElement) return null;
  const form = document.querySelector<HTMLElement>('.room > .side #chat-form');
  if (form && form.offsetWidth >= MIN) return { before: form };
  const card = document.querySelector<HTMLElement>('.room > .side .tabs-card');
  return card && card.offsetWidth >= MIN ? { into: card } : null;
}
/** Bar + view height for the side panel's width (the bar is 32 px when there is one). */
const sideHeight = (width: number, framed: boolean) => (options.bar ? 32 : 0) + heightFor(width, framed);

/**
 * Puts the spot in its place for now; false when there is none (no side panel, and no corner allowed). With a corner
 * allowed, a side spot that would end below the screen (an upright tablet's chat column under a tall table) takes the
 * corner instead, so the video stays in sight.
 */
function placeSpot(framed = false): boolean {
  let at = where();
  const s = spot!;
  if (at && options.corner) {
    // The chat's list gives the spot its room, so the message box (or the card's bottom) stays where it is: when
    // that is below the screen (or the panel is too short for the spot), the spot would be too.
    const anchor = 'before' in at ? at.before : at.into;
    const box = anchor.getBoundingClientRect();
    const column = anchor.closest<HTMLElement>('.tabs-card, .chat-panel');
    const panel = column?.getBoundingClientRect();
    // Night 17 Dec 2026 (board ipad1): on an upright tablet the column also holds the message box and "Show room
    // activity" (~150 px), so 120 px left the messages 16 px: they count too, and the messages keep `CHAT_ROOM` (100 px: about three lines).
    const tabletUp = document.documentElement.classList.contains('tablet-up');
    const list = tabletUp ? column?.querySelector<HTMLElement>('#chat-list') : null;
    const others = panel && list ? panel.height - list.offsetHeight - (column!.contains(s) ? s.offsetHeight : 0) : 0;
    const short = panel ? sideHeight(anchor.offsetWidth, framed) + (list ? others + CHAT_ROOM : 120) - panel.height : 0;
    // DOCK-FIX: an upright tablet's chat column is too short for it under a table: the table gives up that height once
    // (tablet.css's box, here as a variable), so the video sits above the chat's box as on a computer, not over the
    // table. Still short after that (the table at its smallest), the corner window takes over.
    // The first guess can fall a little short (the column's parts settle after the table shrinks): it grows, up to
    // TALLER_MAX, before the corner window takes over.
    if (short > 0.5 && tallerChat + short <= TALLER_MAX && options.avoid && box.bottom <= innerHeight + 1 && tabletUp) setTallerChat(Math.ceil(tallerChat + short));
    else if (box.bottom > innerHeight + 1 || short > 0.5) at = null;
  }
  if (!at) {
    if (!options.corner) return false;
    s.classList.add('corner');
    // In the room's full screen only its element shows: the window goes inside it.
    const host = document.fullscreenElement ?? document.body;
    if (s.parentElement !== host) host.append(s);
    return true;
  }
  s.classList.remove('corner');
  if (strip) setStrip('');
  placed = null;
  for (const prop of ['left', 'top', 'width'] as const) s.style[prop] = '';
  if ('before' in at) {
    if (s.nextElementSibling !== at.before) at.before.before(s);
  } else if (s.parentElement !== at.into || s.nextElementSibling) at.into.append(s);
  return true;
}

/** The view's height for this width (16:9; at least 200 px for a player in a frame). */
const heightFor = (width: number, framed: boolean) => Math.round(Math.max(width * (9 / 16), framed ? MIN : 0));

/** Draws `#player` over the view (fixed; corrected by what it really got, in case an ancestor is its frame). */
function follow(): void {
  if (!spot || !view || !player) return;
  const framed = !!player.querySelector('.slot:not(.spare) iframe');
  if (placeSpot(framed) && spot.classList.contains('corner')) {
    // DOCK-FIX: a spot inside the table's area that covers none of its content (checked a few times a second),
    // else a strip of its own beside the game; always on screen.
    const now = performance.now();
    if (!placed || now - checkedAt >= CHECK_MS) {
      checkedAt = now;
      placed = cornerSpot(framed);
    }
    spot.style.width = `${placed.width}px`;
    view.style.height = `${heightFor(placed.width, framed)}px`;
    spot.style.left = `${Math.round(Math.max(0, Math.min(placed.left, innerWidth - placed.width)))}px`;
    spot.style.top = `${Math.round(Math.max(0, Math.min(placed.top, innerHeight - spot.offsetHeight)))}px`;
  } else view.style.height = `${heightFor(spot.clientWidth, framed)}px`;
  // Nothing loaded (the room's queue ran out): the spot waits empty, out of sight.
  spot.classList.toggle('empty', !player.querySelector('.slot:not(.spare) > *'));
  const r = view.getBoundingClientRect();
  const set = (left: number, top: number) => {
    player!.style.left = `${left}px`;
    player!.style.top = `${top}px`;
  };
  player.style.width = `${r.width}px`;
  player.style.height = `${r.height}px`;
  set(r.left, r.top);
  const got = player.getBoundingClientRect();
  if (Math.abs(got.left - r.left) > 0.5 || Math.abs(got.top - r.top) > 0.5) set(2 * r.left - got.left, 2 * r.top - got.top);
  frame = requestAnimationFrame(follow);
}

/** True when the video now sits beside for `by` (false: it can't, or another owner has it). */
export function dockVideo(by: string, opts: DockOptions = {}): boolean {
  if (spot) return owner === by;
  const room = document.querySelector<HTMLElement>('.room');
  player = document.getElementById('player');
  if (!room || !player || (!where() && !opts.corner) || document.fullscreenElement || room.classList.contains('shorts') || !player.querySelector('.slot:not(.spare) > *')) return false;
  options = opts;
  owner = by;
  node = player.querySelector('.slot:not(.spare) > *');
  view = el('div', { class: 'video-dock-view', 'aria-hidden': 'true' });
  spot = el('div', { class: 'video-dock', 'data-owner': by }, view);
  if (opts.bar) {
    const close = el('button', { type: 'button', class: 'icon-btn video-dock-close', title: opts.bar.close, 'aria-label': opts.bar.close }, '✕');
    close.addEventListener('click', opts.bar.onClose);
    spot.prepend(el('div', { class: 'video-dock-bar' }, el('span', { class: 'video-dock-name' }, opts.bar.name), close));
  }
  placeSpot();
  player.classList.add('docked');
  document.documentElement.classList.add('video-docked');
  follow();
  return true;
}

/** Puts the video back in its place, when `by` docked it. True when it did. */
export function undockVideo(by: string): boolean {
  if (!spot || owner !== by) return false;
  cancelAnimationFrame(frame);
  spot.remove();
  spot = view = null;
  setStrip('');
  setTallerChat(0);
  placed = null;
  if (player) {
    player.classList.remove('docked');
    for (const prop of ['left', 'top', 'width', 'height'] as const) player.style[prop] = '';
  }
  document.documentElement.classList.remove('video-docked');
  owner = '';
  options = {};
  return true;
}

/** Who has the video docked now ('' = nobody). */
export const dockedBy = (): string => owner;

/** Test Lab (`sources.dock`, `dock.game`): where the video sits, the player's box, the corner or the side panel. */
export function dockState(): Record<string, unknown> {
  const p = document.getElementById('player');
  const box = (e: Element | null | undefined) => {
    const r = e?.getBoundingClientRect();
    return r ? { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) } : null;
  };
  const media = p?.querySelector('.slot:not(.spare) > *');
  // DOCK-FIX: the table's controls, pictures and words the window covers (none, ever) and whether it is all on screen.
  const win = spot?.classList.contains('corner') ? spot.getBoundingClientRect() : null;
  // (Measured as the placement sees the area, plus the table's head above it.)
  const head = document.querySelector<HTMLElement>('#game-stage:not([hidden]) .game-stage-head');
  const covers = win && options.avoid?.isConnected ? content(options.avoid, win).length + (head ? content(head, win).length : 0) : 0;
  const onScreen = !win || (win.left >= 0 && win.top >= 0 && win.right <= innerWidth + 0.5 && win.bottom <= innerHeight + 0.5);
  return { docked: !!spot, owner, corner: !!win, spot: box(view), player: box(p), media: box(media), sameNode: !!node && node === media, covers, onScreen, strip, tallerChat };
}
