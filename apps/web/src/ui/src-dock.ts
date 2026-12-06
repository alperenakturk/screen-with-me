/**
 * Card SRC-DOCK (owner, 6 Dec 2026): while "What are we watching?" covers the video's place on a computer, the video
 * that was there sits in the lower part of the side panel (under the Chat / Queue / People tabs and the messages, above
 * the message box; on an upright tablet, above the chat column's message box), full panel width, 16:9, and keeps playing
 * in sync. Layout only: the player node (`#player`, its
 * iframe or `<video>`) is never moved in the page (a moved iframe reloads); an empty spot (`.src-dock`) is put in the
 * panel and `#player` is drawn over it with `position: fixed` (each frame while open: a tab, a new message or a resize
 * moves the spot). Nothing of ours covers it. A player in a frame (YouTube and the other embeds) keeps at least
 * 200 × 200 (YouTube's minimum): the spot grows taller than 16:9 there, the picture letterboxed. `start` says false
 * when the dock can't be kept (a full screen, the Shorts view, a side panel narrower than 200 px): the picker then
 * takes today's place. Part of the picker's lazy chunk (sources-pop.ts).
 */
const MIN = 200;

let spot: HTMLElement | null = null;
let frame = 0;
let player: HTMLElement | null = null;

/** Where the spot goes: above the message box while the chat shows (the side panel's chat tab, or a tablet's chat
 * column), else under the side panel's open tab. Null: no visible place at least 200 px wide. */
function where(): { before: HTMLElement } | { into: HTMLElement } | null {
  const form = document.querySelector<HTMLElement>('.room > .side #chat-form');
  if (form && form.offsetWidth >= MIN) return { before: form };
  const card = document.querySelector<HTMLElement>('.room > .side .tabs-card');
  return card && card.offsetWidth >= MIN ? { into: card } : null;
}
function placeSpot(): boolean {
  const at = where();
  if (!at) return false;
  if ('before' in at) {
    if (spot!.nextElementSibling !== at.before) at.before.before(spot!);
  } else if (spot!.parentElement !== at.into || spot!.nextElementSibling) at.into.append(spot!);
  return true;
}

/** The spot's height for this width (16:9; at least 200 px for a player in a frame). */
const heightFor = (width: number, framed: boolean) => Math.round(Math.max(width * (9 / 16), framed ? MIN : 0));

/** Draws `#player` over the spot (fixed; corrected by what it really got, in case an ancestor is its frame). */
function follow(): void {
  if (!spot || !player) return;
  placeSpot();
  const framed = !!player.querySelector('.slot:not(.spare) iframe');
  spot.style.height = `${heightFor(spot.clientWidth, framed)}px`;
  const r = spot.getBoundingClientRect();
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

/** True when the video now sits in the side panel. */
export function startDock(): boolean {
  if (spot) return true;
  const room = document.querySelector<HTMLElement>('.room');
  player = document.getElementById('player');
  if (!room || !player || !where() || document.fullscreenElement || room.classList.contains('shorts') || !player.querySelector('.slot:not(.spare) > *')) return false;
  spot = document.createElement('div');
  spot.className = 'src-dock';
  spot.setAttribute('aria-hidden', 'true');
  placeSpot();
  player.classList.add('docked');
  document.documentElement.classList.add('src-docked');
  follow();
  return true;
}

export function stopDock(): void {
  cancelAnimationFrame(frame);
  spot?.remove();
  spot = null;
  if (player) {
    player.classList.remove('docked');
    for (const prop of ['left', 'top', 'width', 'height'] as const) player.style[prop] = '';
  }
  document.documentElement.classList.remove('src-docked');
}

/** Test Lab (`sources.dock`): the spot and the player's box, the same node as before. */
export function dockState(): Record<string, unknown> {
  const p = document.getElementById('player');
  const box = (e: Element | null | undefined) => {
    const r = e?.getBoundingClientRect();
    return r ? { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) } : null;
  };
  return { docked: !!spot, spot: box(spot), player: box(p), media: box(p?.querySelector('.slot:not(.spare) > *')) };
}
