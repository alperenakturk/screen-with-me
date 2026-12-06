import { el } from '../dom.ts';
import './video-dock.css';

/**
 * Cards SRC-DOCK + DOCK2 (owner, 6 Dec 2026): one piece for everything that takes the video's place for a while
 * without unloading the video (the Sources picker; a table game in the video's place or in big mode). The loaded video
 * sits in the lower part of the side panel (under the Chat / Queue / People tabs and the messages, above the message
 * box; on an upright tablet, above the chat column's message box), full panel width, 16:9, and keeps playing in sync.
 * With no side panel (big mode, DOCK2) and `corner` allowed, it sits in a small window in the bottom-right corner of
 * the video's place instead. Layout only: the player node (`#player`, its iframe / `<video>` / canvas) is never moved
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
}

let spot: HTMLElement | null = null;
let view: HTMLElement | null = null;
let frame = 0;
let player: HTMLElement | null = null;
let owner = '';
let options: DockOptions = {};
/** The media node when it docked (the Test Lab checks it is never re-created). */
let node: Element | null = null;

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
    const panel = anchor.closest('.tabs-card, .chat-panel')?.getBoundingClientRect();
    if (box.bottom > innerHeight + 1 || (panel && panel.height < sideHeight(anchor.offsetWidth, framed) + 120)) at = null;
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
    // The corner of the video's place (or of the screen), clear of its edges and of the rail beside it.
    const room = document.getElementById('theater')?.getBoundingClientRect();
    const rail = document.getElementById('fs-dock')?.getBoundingClientRect();
    const right = Math.min(innerWidth, room?.right ?? innerWidth, rail && rail.width > 0 ? rail.left : Infinity) - GAP;
    const bottom = Math.min(innerHeight, room?.bottom ?? innerHeight) - GAP;
    const width = Math.max(CORNER, framed ? Math.ceil((MIN * 16) / 9) : 0);
    spot.style.width = `${width}px`;
    view.style.height = `${heightFor(width, framed)}px`;
    spot.style.left = `${Math.round(right - width)}px`;
    spot.style.top = `${Math.round(Math.max(GAP, bottom - spot.offsetHeight))}px`;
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
  return { docked: !!spot, owner, corner: !!spot?.classList.contains('corner'), spot: box(view), player: box(p), media: box(media), sameNode: !!node && node === media };
}
