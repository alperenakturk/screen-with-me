/**
 * Card PARTY1 (owner, 25 Dec 2026: "modes with a night-party feel, stylish, sweet, never cluttered"): the room's party
 * lights. Anyone switches them on (`RoomSettings.party`, the server is the truth) and everyone sees soft coloured light
 * drifting behind the room's panels, as if a mirror ball turned in a dark cinema: four gels in front of a warm lamp
 * (gold, rose, teal, plum) and the ball's slow flecks. A layer behind everything (`z-index: -1`, no pointer events),
 * never over a video, a face or a line of text; party.css lets the panels go a little sheer so the light shows in them.
 *
 * Calm on purpose (photosensitive epilepsy): one drift takes 40 s or more, a colour needs at least 10 s to come or go,
 * a fleck needs 6 s to pass a point, and on / off / the paused video's dimming all fade over 6 s.
 * Lazy: loaded when the lights first go on in this page.
 */
import type { Member } from '@swm/shared/protocol';
import { el } from '../dom.ts';
import { lang } from '../i18n.ts';
import { load } from '../storage.ts';
import { avatarNode } from './avatar.ts';
import './party.css';

const TEXT = {
  en: {
    on: '{name} turned the party lights on',
    off: '{name} turned the party lights off',
  },
  tr: {
    on: '{name} parti ışıklarını açtı',
    off: '{name} parti ışıklarını kapattı',
  },
};
const tx = (key: keyof typeof TEXT.en, name: string) => TEXT[lang() === 'tr' ? 'tr' : 'en'][key].replace('{name}', () => name);

/** The fade of the whole layer (party.css `--party-fade`); the layer leaves the page after it. */
const FADE_MS = 6000;
/** How long "Alex turned the party lights on" stays, like the "Alex paused" note. */
const NOTE_MS = 3200;
const root = document.documentElement;

let layer: HTMLElement | null = null;
let gone = 0;
let on = false;
let dim = false;

export interface PartyChange {
  by: Member;
  mine: boolean;
  /** Writes the change into the room's activity (the text is asked again when the language changes). */
  log: (text: (name: string) => string) => void;
}

/** The room's lights as they are now; `change`: someone has just switched them (the room says it once). */
export function drawParty(isOn: boolean, paused: boolean, change?: PartyChange): void {
  on = isOn;
  dim = paused;
  draw();
  if (!change) return;
  const key = isOn ? 'on' : 'off';
  change.log((name) => tx(key, name));
  if (!change.mine) note(change.by, tx(key, change.by.name));
}

function draw(): void {
  // Off for me (Settings → My screen → Party lights), and never on a TV (its video fills the screen).
  const show = on && load('opt:party') !== '0' && !root.classList.contains('tv-mode');
  if (show && !layer) {
    layer = el('div', { class: 'party-lights', 'aria-hidden': 'true' }, el('div', { class: 'party-beams' }, ...['gold', 'rose', 'teal', 'plum'].map((gel) => el('i', { class: `party-gel party-${gel}` })), flecks()));
    document.body.append(layer);
    // The first style has to be "dark" for the fade to start from.
    void layer.offsetWidth;
    hold();
  }
  clearTimeout(gone);
  layer?.classList.toggle('dim', dim);
  layer?.classList.toggle('lit', show);
  root.classList.toggle('party-on', show);
  if (!show && layer) {
    gone = window.setTimeout(() => {
      layer?.remove();
      layer = null;
    }, FADE_MS + 200);
  }
}

/** Nothing moves while the tab is out of sight. */
function hold(): void {
  layer?.classList.toggle('held', document.hidden);
}
document.addEventListener('visibilitychange', hold);
addEventListener('swm-party', draw);

/**
 * The mirror ball's flecks: soft warm spots on the rows a turning ball throws, bigger and flatter towards the screen's
 * edges. Two screens wide with the same spots in both halves, so sliding it by one half never shows a seam. The same
 * spots every time (no random): what one person sees, the others see too.
 */
const TINTS = ['lamp', 'amber', 'blush'];
function flecks(): SVGElement {
  const svg = shape('svg', { class: 'party-flecks' });
  for (const tint of TINTS) {
    const lamp = shape('radialGradient', { id: `party-${tint}` });
    for (const [offset, opacity] of [[0, 1], [0.4, 0.72], [0.75, 0.2], [1, 0]]) lamp.append(shape('stop', { class: `party-${tint}`, offset: String(offset), 'stop-opacity': String(opacity) }));
    svg.append(lamp);
  }
  const rows = 7;
  for (let r = 0; r < rows; r++) {
    const lat = (r + 0.5) / rows;
    const count = 5 + (r % 2);
    for (let i = 0; i < count; i++) {
      // A little out of step, as the ball's own small mirrors are.
      const jitter = Math.sin(r * 12.9 + i * 78.2);
      const x = ((i + (r % 2) / 2 + jitter * 0.22 + 1) % count) / count;
      const y = lat + Math.cos(r * 4.1 + i * 9.7) * 0.035;
      const size = 0.8 + 0.5 * Math.abs(lat - 0.5) + 0.3 * Math.abs(jitter);
      const light = 0.55 + 0.45 * Math.abs(Math.sin(r * 3.7 + i * 2.3));
      // A spot on the seam is drawn on both sides of it (and once more past the end).
      for (const half of [-1, 0, 1, 2]) {
        const spot = shape('ellipse', { cx: `${((x + half) * 50).toFixed(2)}%`, cy: `${(y * 100).toFixed(1)}%`, fill: `url(#party-${TINTS[(r * 2 + i) % TINTS.length]})`, opacity: light.toFixed(2) });
        spot.style.setProperty('--s', size.toFixed(2));
        svg.append(spot);
      }
    }
  }
  return svg;
}

function shape(name: string, attrs: Record<string, string>): SVGElement {
  const node = document.createElementNS('http://www.w3.org/2000/svg', name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
}

let noteTimer = 0;
/** Where the note has room without lying on a button or the video: the widest gap of the top bar, the empty ground left
 *  of a Short, or (an upright tablet's Short) the strip over the bottom edge, where the feed's note stands too. */
function place(box: HTMLElement): void {
  const bar = document.querySelector('.topbar');
  const items = [...(bar?.querySelectorAll('a, button, .brand, .room-title') ?? [])].map((n) => n.getBoundingClientRect()).filter((r) => r.width > 0 && r.bottom > 0).sort((a, b) => a.left - b.left);
  let gap = { from: 0, to: 0 };
  let edge = items[0]?.right ?? 0;
  for (const r of items.slice(1)) {
    if (r.left - edge > gap.to - gap.from) gap = { from: edge, to: r.left };
    edge = Math.max(edge, r.right);
  }
  const wrap = document.querySelector('.player-wrap')?.getBoundingClientRect();
  let at = { from: gap.from + 4, to: gap.to - 4 };
  if (at.to - at.from < 180) at = { from: 14, to: root.classList.contains('shorts-view') ? (wrap?.left ?? 0) - 14 : 0 };
  const low = at.to - at.from < 180;
  if (low) at = { from: 8, to: innerWidth - 8 };
  box.classList.toggle('low', low);
  box.style.left = `${Math.round((at.from + at.to) / 2)}px`;
  box.style.maxWidth = `${Math.round(at.to - at.from)}px`;
}

/** "Alex turned the party lights on": the room's small note (never over a video). */
function note(by: Member, text: string): void {
  // A phone's chat shows the room's activity line itself; the film page has no lights to explain.
  if (load('opt:actionNotice') === '0' || root.matches('.shell, .tv-mode, .ph-room, .ph-shorts')) return;
  let box = document.getElementById('party-note');
  if (!box) {
    box = el('div', { id: 'party-note', class: 'action-notice party-note', role: 'status' });
    document.body.append(box);
  }
  const shown = box;
  shown.classList.remove('fade');
  shown.replaceChildren(avatarNode(by.avatar, 'action-notice-avatar'), el('span', {}, text));
  place(shown);
  clearTimeout(noteTimer);
  noteTimer = window.setTimeout(() => {
    shown.classList.add('fade');
    noteTimer = window.setTimeout(() => shown.remove(), 400);
  }, NOTE_MS);
}
