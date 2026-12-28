import {
  dateStamp,
  FRAME_H,
  FRAME_W,
  LANTERN_TAG_MAX,
  photoLayout,
  type PhotoDesign,
  type PhotoPose,
  type Spot,
} from '@swm/shared/recap-photo';
import { archPath, glowbeam, logo, plaqueSize, plaqueWide, premiere, PREMIERE_WINDOW, premiereText, rnd, uid, type PhotoText, type PhotoWords } from '@swm/shared/recap-photo-art';

/**
 * Card RC3: the three group photo designs (Premiere, Lantern night, Scrapbook), ported from the design mock-ups
 * (`docs/internal/design/recap-photo/make.mjs`). Each design is drawn in three layers on the 1600 × 900 frame:
 * `base` (an SVG image: everything under the faces), the faces (the chunk draws live cameras or avatars into each
 * spot's clip), and `top` (an SVG image + canvas text: rims, tape, every word). The words are drawn with the canvas
 * (`fillText`) so they use the site's own fonts (an SVG image can't). Never reads the room theme.
 */

export const TITLE = "'Moviemigo Title', 'Bricolage Grotesque', system-ui, sans-serif";
export const BODY = "'Moviemigo Body', Figtree, system-ui, sans-serif";
export const SERIF = "'Moviemigo Poster Title', Fraunces, Georgia, serif";
const STAMP = "'Courier New', ui-monospace, monospace";

export type { PhotoWords };

export interface PhotoFace {
  name: string;
  pose: PhotoPose;
  avatar?: string;
}

export interface Layers {
  design: PhotoDesign;
  spots: Spot[];
  /** Under the faces. */
  base: CanvasImageSource;
  /** Over the faces (rims, tape, words). */
  top: CanvasImageSource;
  /** Avatar backdrop colour per design. */
  avBg: string;
}

const W = FRAME_W;
const H = FRAME_H;

// ---------------------------------------------------------------------------------------------------------------
// Words on the canvas.
// ---------------------------------------------------------------------------------------------------------------
interface TextOpts {
  font?: string;
  size?: number;
  w?: number;
  fill?: string;
  anchor?: 'start' | 'middle' | 'end';
  italic?: boolean;
  ls?: number;
  max?: number;
  /** QA-G2 / G3 / T2: before cutting with "…", the text shrinks down to this size to fit `max`. */
  least?: number;
  stroke?: string;
}
type Ctx = CanvasRenderingContext2D;

function font(o: TextOpts): string {
  return `${o.italic ? 'italic ' : ''}${o.w ?? 600} ${o.size ?? 24}px ${o.font ?? BODY}`;
}

/** QAS-2: every text `fit` had to cut since the list was last emptied (Test Lab `recap.photoCaptions`). */
export const photoCuts: string[] = [];

/** Cuts `s` with "…" until it fits `max` (design units). */
export function fit(ctx: Ctx, s: string, max: number, o: TextOpts): string {
  ctx.font = font(o);
  setSpacing(ctx, o.ls ?? 0);
  if (ctx.measureText(s).width <= max) return s;
  photoCuts.push(s);
  const chars = [...s];
  while (chars.length > 1 && ctx.measureText(`${chars.join('').trimEnd()}…`).width > max) chars.pop();
  return `${chars.join('').trimEnd()}…`;
}

function setSpacing(ctx: Ctx, px: number): void {
  const c = ctx as Ctx & { letterSpacing?: string };
  if ('letterSpacing' in c) c.letterSpacing = `${px}px`;
}

/** The size (≥ `o.least`) at which `s` fits `o.max`; `o.size` when it fits already or nothing may shrink. */
export function shrunk(ctx: Ctx, s: string, o: TextOpts): number {
  const size = o.size ?? 24;
  if (!o.max || !o.least || o.least >= size) return size;
  const wide = measure(ctx, s, o);
  if (wide <= o.max) return size;
  // Text width grows with the size (letter spacing does not, so the result is checked once more).
  let next = Math.max(o.least, Math.floor(((size * o.max) / wide) * 10) / 10);
  while (next > o.least && measure(ctx, s, { ...o, size: next }) > o.max) next = Math.max(o.least, next - 0.5);
  return next;
}

function text(ctx: Ctx, x: number, y: number, s: string, opts: TextOpts = {}): void {
  const o = opts.least ? { ...opts, size: shrunk(ctx, s, opts) } : opts;
  const str = o.max ? fit(ctx, s, o.max, o) : s;
  ctx.font = font(o);
  setSpacing(ctx, o.ls ?? 0);
  ctx.textAlign = o.anchor === 'middle' ? 'center' : o.anchor === 'end' ? 'right' : 'left';
  ctx.textBaseline = 'alphabetic';
  if (o.stroke) {
    ctx.strokeStyle = o.stroke;
    ctx.lineWidth = 1.2;
    ctx.lineJoin = 'round';
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = o.fill ?? '#fff';
  ctx.fillText(str, x, y);
  setSpacing(ctx, 0);
}

function measure(ctx: Ctx, s: string, o: TextOpts): number {
  ctx.font = font(o);
  setSpacing(ctx, o.ls ?? 0);
  const w = ctx.measureText(s).width;
  setSpacing(ctx, 0);
  return w;
}

function stamp(ctx: Ctx, words: PhotoWords, x: number, y: number, size = 30, anchor: TextOpts['anchor'] = 'end'): void {
  text(ctx, x, y, dateStamp(words.at), { font: STAMP, size, w: 700, fill: '#ff8a2a', anchor, ls: 2, stroke: '#7a2a00' });
}

function turned(ctx: Ctx, deg: number, cx: number, cy: number, draw: () => void): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((deg * Math.PI) / 180);
  ctx.translate(-cx, -cy);
  draw();
  ctx.restore();
}

/** "Also with us: Dana, Eli, Finn" on a dark pill at the bottom (13+ people). */
function alsoLine(ctx: Ctx, words: PhotoWords): void {
  if (!words.also) return;
  const o: TextOpts = { size: 18, w: 700, fill: '#fff3d6', anchor: 'middle', max: 900 };
  const s = fit(ctx, words.also, 900, o);
  const w = measure(ctx, s, o) + 36;
  ctx.fillStyle = 'rgb(8 6 26 / 0.82)';
  ctx.beginPath();
  ctx.roundRect(W / 2 - w / 2, H - 40, w, 32, 16);
  ctx.fill();
  text(ctx, W / 2, H - 18, s, o);
}

// ---------------------------------------------------------------------------------------------------------------
// The faces' clip shapes (design units).
// ---------------------------------------------------------------------------------------------------------------
/** Sets the clip to spot `s`'s picture shape (the context is in design units). */
export function clipSpot(ctx: Ctx, s: Spot): void {
  if (s.shape === 'arch') ctx.clip(new Path2D(archPath(s)));
  else if (s.shape === 'circle') {
    const p = new Path2D();
    p.arc(s.cx, s.cy, s.face.w / 2, 0, Math.PI * 2);
    ctx.clip(p);
  } else {
    const cx = s.box.x + s.box.w / 2;
    const cy = s.box.y + s.box.h / 2;
    ctx.translate(cx, cy);
    ctx.rotate((s.rot * Math.PI) / 180);
    ctx.translate(-cx, -cy);
    const p = new Path2D();
    p.rect(s.face.x, s.face.y, s.face.w, s.face.h);
    ctx.clip(p);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Design 1 · Premiere.
// ---------------------------------------------------------------------------------------------------------------
const FACES: Record<PhotoText['face'], string> = { title: TITLE, body: BODY, serif: SERIF, stamp: STAMP };
/** The drawing and its words come from `@swm/shared/recap-photo-art`: the app draws the same picture. */
function premierePhoto(ctx: Ctx, spots: Spot[], faces: PhotoFace[]): { base: string; top: string; words: (c: Ctx, w: PhotoWords) => void } {
  const plaques = spots.map((s, i) => plaqueWide(s.size, measure(ctx, faces[i]!.name, { font: TITLE, w: 800, size: plaqueSize(s.size) })));
  const words = (c: Ctx, wd: PhotoWords) => {
    for (const { x, y, s, face, weight, spacing, turn, ...rest } of premiereText(spots, faces.map((f) => f.name), plaques, wd)) {
      const draw = () => text(c, x, y, s, { ...rest, font: FACES[face], w: weight, italic: face === 'serif', ...(spacing === undefined ? {} : { ls: spacing }) });
      if (turn) turned(c, ...turn, draw);
      else draw();
    }
  };
  return { ...premiere(spots, plaques), words };
}

// ---------------------------------------------------------------------------------------------------------------
// Design 2 · Lantern night.
// ---------------------------------------------------------------------------------------------------------------
const tagOpts = (r: number): TextOpts => ({ font: TITLE, w: 800, size: r * 0.28 * 0.62, fill: '#3a1a10', anchor: 'middle' });
function tagWidth(ctx: Ctx, r: number, name: string): number {
  return Math.min(r * LANTERN_TAG_MAX, Math.max(r * 0.8, measure(ctx, name, tagOpts(r)) + r * 0.42));
}

function lanternBase(ctx: Ctx, s: Spot, name: string, id: string): string {
  const x = s.cx;
  const y = s.cy;
  const r = s.size;
  const rx = r * 1.13;
  const ry = r * 1.2;
  let o = `<circle cx="${x}" cy="${y}" r="${r * 2}" fill="url(#${id}halo)"/>`;
  o += `<rect x="${x - r * 0.5}" y="${y - ry - r * 0.1}" width="${r}" height="${r * 0.2}" rx="${r * 0.05}" fill="#3a2410" stroke="#e9b949" stroke-width="2"/>`;
  o += `<rect x="${x - r * 0.42}" y="${y + ry - r * 0.1}" width="${r * 0.84}" height="${r * 0.18}" rx="${r * 0.05}" fill="#3a2410" stroke="#e9b949" stroke-width="2"/>`;
  o += `<line x1="${x}" y1="${y - ry - r * 0.1}" x2="${x}" y2="${y - ry - r * 0.32}" stroke="#3a2410" stroke-width="3"/><circle cx="${x}" cy="${y - ry - r * 0.36}" r="${r * 0.06}" fill="none" stroke="#e9b949" stroke-width="2"/>`;
  o += `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id}paper)"/>`;
  for (const k of [0.35, 0.7]) o += `<ellipse cx="${x}" cy="${y}" rx="${rx * k}" ry="${ry}" fill="none" stroke="#b3561a" stroke-opacity=".35" stroke-width="2"/>`;
  for (const k of [-0.6, -0.3, 0.3, 0.6]) {
    const yy = y + ry * k;
    const hw = rx * Math.sqrt(1 - k * k);
    o += `<line x1="${x - hw}" y1="${yy}" x2="${x + hw}" y2="${yy}" stroke="#b3561a" stroke-opacity=".22" stroke-width="1.5"/>`;
  }
  const ty = y + ry + r * 0.08;
  o += `<line x1="${x}" y1="${ty}" x2="${x}" y2="${ty + r * 0.18}" stroke="#c8243c" stroke-width="2.5"/>`;
  const tw = tagWidth(ctx, r, name);
  const th = r * 0.28;
  const tx = x - tw / 2;
  const tY = ty + r * 0.18;
  o += `<path d="M${tx + th * 0.35} ${tY} H${tx + tw - th * 0.35} L${tx + tw} ${tY + th * 0.35} V${tY + th} H${tx} V${tY + th * 0.35} Z" fill="#fff3d6" stroke="#c28a2a" stroke-width="1.5"/>`;
  return o;
}

function town(): string {
  let back = `M0 ${H - 150}`;
  for (let x = 0; x <= W; x += 80) {
    const h = 120 + rnd(x) * 70;
    back += ` L${x} ${H - h} L${x + 40} ${H - h - 30} L${x + 80} ${H - h}`;
  }
  back += ` L${W} ${H} L0 ${H} Z`;
  let s = `<path d="${back}" fill="#2a1f52" opacity=".9"/>`;
  let x = -20;
  let i = 0;
  while (x < W + 20) {
    const w = 90 + rnd(i * 7) * 90;
    const h = 70 + rnd(i * 11) * 70;
    const base = H;
    const centre = x < W / 2 + 40 && x + w > W / 2 - 40;
    const hh = centre ? 120 : h;
    const tp = base - hh;
    s += `<rect x="${x}" y="${tp}" width="${w}" height="${hh}" fill="#151033"/>`;
    if (!centre) s += `<path d="M${x - 6} ${tp} L${x + w / 2} ${tp - 34 - rnd(i) * 20} L${x + w + 6} ${tp} Z" fill="#151033"/>`;
    if (!centre && rnd(i * 3) > 0.5) s += `<rect x="${x + w * 0.7}" y="${tp - 40}" width="14" height="36" fill="#151033"/>`;
    for (let wy = tp + 18; wy < base - 24; wy += 34) {
      for (let wx = x + 14; wx < x + w - 24; wx += 30) {
        if (rnd(wx * 3 + wy) > 0.55) s += `<rect x="${wx}" y="${wy}" width="14" height="18" rx="2" fill="#ffc65a" opacity="${0.55 + rnd(wx + wy) * 0.4}"/>`;
      }
    }
    x += w + 6;
    i++;
  }
  return s;
}

function lanterns(ctx: Ctx, spots: Spot[], faces: PhotoFace[]): { base: string; top: string; words: (c: Ctx, w: PhotoWords) => void } {
  const id = uid();
  let s = `<defs>
    <linearGradient id="${id}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0a2a"/><stop offset=".5" stop-color="#1f1650"/><stop offset=".82" stop-color="#46265e"/><stop offset="1" stop-color="#7a3a55"/></linearGradient>
    <radialGradient id="${id}halo"><stop offset=".35" stop-color="#ffb84d" stop-opacity=".42"/><stop offset="1" stop-color="#ffb84d" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}paper" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#ffe7a8"/><stop offset=".6" stop-color="#ffb24d"/><stop offset="1" stop-color="#e5662a"/></radialGradient>
    <radialGradient id="${id}warm" cx=".5" cy=".5" r=".5"><stop offset=".6" stop-color="#ffb060" stop-opacity="0"/><stop offset="1" stop-color="#ffb060" stop-opacity=".35"/></radialGradient>
    <radialGradient id="${id}moon" cx=".5" cy=".5" r=".5"><stop offset=".25" stop-color="#fff3d6" stop-opacity=".5"/><stop offset="1" stop-color="#fff3d6" stop-opacity="0"/></radialGradient>
  </defs><rect width="${W}" height="${H}" fill="url(#${id}sky)"/>`;
  s += `<ellipse cx="${W * 0.55}" cy="${H * 0.3}" rx="${W * 0.7}" ry="90" transform="rotate(-14 ${W * 0.55} ${H * 0.3})" fill="#c9b8ff" opacity=".06"/>`;
  for (let i = 0; i < 150; i++) s += `<circle cx="${rnd(i) * W}" cy="${rnd(i + 500) * H * 0.7}" r="${0.6 + rnd(i + 900) * 1.4}" fill="#fff3d6" opacity="${0.25 + rnd(i + 77) * 0.6}"/>`;
  for (let i = 0; i < 9; i++) {
    const x = rnd(i + 3000) * W;
    const y = rnd(i + 3100) * H * 0.55;
    const r = 5 + rnd(i + 3200) * 6;
    s += `<path d="M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z" fill="#fff3d6" opacity=".85"/>`;
  }
  s += `<circle cx="1420" cy="120" r="150" fill="url(#${id}moon)"/><circle cx="1420" cy="120" r="58" fill="#fff3d6"/><circle cx="1402" cy="108" r="10" fill="#e8d6ad" opacity=".6"/><circle cx="1436" cy="138" r="7" fill="#e8d6ad" opacity=".6"/><circle cx="1440" cy="100" r="4" fill="#e8d6ad" opacity=".6"/>`;
  s += town();
  const hand = [W / 2 + 8, H - 160] as const;
  for (const sp of spots) {
    const ty = sp.cy + sp.size * 1.2 + sp.size * 0.46;
    s += `<path d="M${sp.cx} ${ty + sp.size * 0.3} Q${(sp.cx + hand[0]) / 2 + (sp.cx < hand[0] ? -40 : 40)} ${(ty + hand[1]) / 2 + 50} ${hand[0]} ${hand[1]}" stroke="#ffd98a" stroke-opacity=".55" stroke-width="2" fill="none"/>`;
  }
  spots.forEach((sp, i) => (s += lanternBase(ctx, sp, faces[i]!.name, id)));
  s += glowbeam(W / 2 - 74, H - 220, 2.3, 'happy');
  const bx = 40;
  const by = H - 112;
  const bw = 560;
  const bh = 76;
  s += `<path d="M${bx - 26} ${by + 14} L${bx} ${by + 14} L${bx} ${by + bh + 8} L${bx - 26} ${by + bh + 8} L${bx - 14} ${by + bh / 2 + 11} Z" fill="#a81c30"/><path d="M${bx} ${by} H${bx + bw} V${by + bh} H${bx} Z" fill="#c8243c"/><path d="M${bx} ${by + bh} L${bx + 14} ${by + bh + 8} L${bx} ${by + bh + 8} Z" fill="#6e0f1e"/>`;
  // a dark plate behind the logo and the date stamp, so the town's lit windows never run into them
  s += `<rect x="${W - 214}" y="${H - 114}" width="200" height="100" rx="16" fill="#151033" opacity=".9"/>`;
  s += logo(W - 196, H - 104, 0.6);
  let top = `<defs><radialGradient id="${id}warm2" cx=".5" cy=".5" r=".5"><stop offset=".6" stop-color="#ffb060" stop-opacity="0"/><stop offset="1" stop-color="#ffb060" stop-opacity=".35"/></radialGradient></defs>`;
  for (const sp of spots) {
    const x = sp.cx;
    const y = sp.cy;
    const r = sp.size;
    const rx = r * 1.13;
    const ry = r * 1.2;
    top += `<circle cx="${x}" cy="${y}" r="${r * 0.86}" fill="url(#${id}warm2)"/><circle cx="${x}" cy="${y}" r="${r * 0.86}" fill="none" stroke="#fff3d6" stroke-width="${Math.max(3, r * 0.05)}"/>`;
    top += `<path d="M${x - rx * 0.72} ${y - ry * 0.55} Q${x - rx * 0.5} ${y - ry * 0.9} ${x - rx * 0.1} ${y - ry * 0.95}" stroke="#fff" stroke-opacity=".45" stroke-width="${r * 0.05}" fill="none" stroke-linecap="round"/>`;
  }
  const words = (c: Ctx, wd: PhotoWords) => {
    text(c, 64, 92, wd.room, { font: TITLE, w: 800, size: 60, least: 38, fill: '#fff3d6', ls: -1, max: 560 });
    text(c, 66, 138, wd.remembers, { font: SERIF, italic: true, w: 500, size: 32, fill: '#ffc65a', max: 560 });
    text(c, bx + 22, by + 32, `${wd.date} · ${wd.together}`, { font: SERIF, italic: true, w: 500, size: 21, least: 15, fill: '#fff3d6', max: bw - 40 });
    text(c, bx + 22, by + 60, wd.watched, { font: BODY, w: 600, size: 17, least: 13, fill: '#ffe3c0', max: bw - 40 });
    stamp(c, wd, W - 40, H - 30, 30);
    text(c, W - 196 + 64 * 0.6 + 9, H - 104 + 64 * 0.6 * 0.7, 'Moviemigo', { font: TITLE, w: 800, size: 64 * 0.6 * 0.62, fill: '#fff3d6' });
    spots.forEach((sp, i) => {
      const r = sp.size;
      const tY = sp.cy + r * 1.2 + r * 0.08 + r * 0.18;
      const th = r * 0.28;
      text(c, sp.cx, tY + th * 0.78, faces[i]!.name, { ...tagOpts(r), max: tagWidth(c, r, faces[i]!.name) - r * 0.3 });
    });
  };
  return { base: s, top, words };
}

// ---------------------------------------------------------------------------------------------------------------
// Design 3 · Scrapbook.
// ---------------------------------------------------------------------------------------------------------------
const TAPES = [['#ffc65a', '#f2a93b'], ['#5fb3a8', '#3f8f86'], ['#f2a0b0', '#e07f94'], ['#b9a6ff', '#9a85ee']] as const;
function tape(cx: number, cy: number, w: number, rot: number, i: number): string {
  const [a, b] = TAPES[i % TAPES.length]!;
  const h = w * 0.3;
  let s = `<g transform="rotate(${rot} ${cx} ${cy})" opacity=".82"><path d="M${cx - w / 2} ${cy - h / 2} L${cx + w / 2} ${cy - h / 2} L${cx + w / 2 - 4} ${cy - h / 4} L${cx + w / 2} ${cy} L${cx + w / 2 - 4} ${cy + h / 4} L${cx + w / 2} ${cy + h / 2} L${cx - w / 2} ${cy + h / 2} L${cx - w / 2 + 4} ${cy + h / 4} L${cx - w / 2} ${cy} L${cx - w / 2 + 4} ${cy - h / 4} Z" fill="${a}"/>`;
  for (let k = -w / 2 + 6; k < w / 2 - 6; k += 14) s += `<line x1="${cx + k}" y1="${cy - h / 2}" x2="${cx + k + 8}" y2="${cy + h / 2}" stroke="${b}" stroke-width="4" opacity=".6"/>`;
  return `${s}</g>`;
}

function doodleStar(x: number, y: number, r: number, c: string): string {
  let d = '';
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 5;
    const rr = k % 2 ? r * 0.45 : r;
    d += `${k ? 'L' : 'M'}${x + Math.cos(a) * rr} ${y + Math.sin(a) * rr} `;
  }
  return `<path d="${d}Z" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"/>`;
}

function scrapbook(_ctx: Ctx, spots: Spot[], faces: PhotoFace[]): { base: string; top: string; words: (c: Ctx, w: PhotoWords) => void } {
  const id = uid();
  let s = `<defs>
    <radialGradient id="${id}pap" cx=".5" cy=".45" r=".8"><stop offset="0" stop-color="#f3e8d2"/><stop offset=".75" stop-color="#e6d5b3"/><stop offset="1" stop-color="#cdb68c"/></radialGradient>
    <filter id="${id}sh" x="-15%" y="-15%" width="130%" height="135%"><feDropShadow dx="2" dy="8" stdDeviation="7" flood-color="#4a3418" flood-opacity=".35"/></filter>
  </defs><rect width="${W}" height="${H}" fill="url(#${id}pap)"/>`;
  for (let i = 0; i < 500; i++) s += `<circle cx="${rnd(i + 11) * W}" cy="${rnd(i + 611) * H}" r="${0.6 + rnd(i + 1211) * 1.2}" fill="#6b4f2a" opacity="${0.05 + rnd(i + 1811) * 0.08}"/>`;
  for (let i = 0; i < 40; i++) {
    const x = rnd(i + 2400) * W;
    const y = rnd(i + 2500) * H;
    const a = rnd(i + 2600) * 6.28;
    s += `<line x1="${x}" y1="${y}" x2="${x + Math.cos(a) * 18}" y2="${y + Math.sin(a) * 18}" stroke="#8a6a3a" stroke-width="1" opacity=".18"/>`;
  }
  let torn = 'M50 34 L640 28 L646 150';
  for (let x = 640; x > 50; x -= 18) torn += ` L${x - 9} ${150 + (rnd(x) - 0.5) * 10} L${x - 18} ${148 + (rnd(x + 1) - 0.5) * 10}`;
  torn += ' Z';
  s += `<g transform="rotate(-1.6 340 90)"><path d="${torn}" fill="#fffdf7" filter="url(#${id}sh)"/></g>`;
  // the night ticket
  const tx = W - 466;
  const ty = 36;
  const tw = 410;
  const th = 150;
  s += `<g transform="rotate(3 ${tx + tw / 2} ${ty + th / 2})"><path d="M${tx} ${ty} H${tx + tw} V${ty + th / 2 - 13} A13 13 0 0 0 ${tx + tw} ${ty + th / 2 + 13} V${ty + th} H${tx} V${ty + th / 2 + 13} A13 13 0 0 0 ${tx} ${ty + th / 2 - 13} Z" fill="#1d1446" stroke="#e9b949" stroke-width="2.5"/>`;
  s += `<rect x="${tx + 10}" y="${ty + 10}" width="${tw * 0.74 - 20}" height="${th - 20}" fill="none" stroke="#e9b949" stroke-width="1" opacity=".6"/><line x1="${tx + tw * 0.74}" y1="${ty + 10}" x2="${tx + tw * 0.74}" y2="${ty + th - 10}" stroke="#e9b949" stroke-width="2" stroke-dasharray="5 5"/>`;
  s += `${logo(tx + tw * 0.79, ty + th / 2 - 26, 0.8)}</g>`;
  for (const sp of spots) {
    const { x, y, w, h } = sp.box;
    s += `<g transform="rotate(${sp.rot} ${sp.cx} ${sp.cy})"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#fdfbf6" filter="url(#${id}sh)"/></g>`;
  }
  s += doodleStar(W - 372, H - 18, 12, '#0f6b6b') + doodleStar(W - 120, H - 30, 10, '#c8243c');
  s += `<path d="M${W - 340} ${H - 36} q 20 -20 50 -5 q 22 11 50 -6" stroke="#0f6b6b" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  let top = `<defs><radialGradient id="${id}vig" cx=".5" cy=".45" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></radialGradient></defs>`;
  for (const sp of spots) {
    const f = sp.face;
    top += `<g transform="rotate(${sp.rot} ${sp.cx} ${sp.cy})"><rect x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" fill="#ffcf8a" opacity=".1"/><rect x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" fill="url(#${id}vig)"/><rect x="${f.x}" y="${f.y}" width="${f.w}" height="${f.h}" fill="none" stroke="#000" stroke-opacity=".12"/></g>`;
    top += tape(sp.cx + (rnd(sp.i + 70) - 0.5) * sp.size * 0.3, sp.box.y + 4, sp.size * 0.42, sp.rot + (rnd(sp.i + 90) - 0.5) * 24, sp.i);
  }
  top += tape(70, 40, 110, -28, 0);
  top += glowbeam(664, 34, 1.7, 'happy', { sticker: true, rot: -8 });
  const words = (c: Ctx, wd: PhotoWords) => {
    turned(c, -1.6, 340, 90, () => {
      text(c, 78, 94, wd.room, { font: TITLE, w: 800, size: 54, least: 34, fill: '#1d1530', ls: -1, max: 540 });
      text(c, 80, 132, `${wd.remembers} ${wd.date}`, { font: SERIF, italic: true, w: 500, size: 23, least: 16, fill: '#0f6b6b', max: 540 });
    });
    turned(c, 3, tx + tw / 2, ty + th / 2, () => {
      text(c, tx + 24, ty + 42, wd.admit, { font: TITLE, w: 800, size: 30, least: 20, fill: '#ffc65a', max: tw * 0.74 - 40 });
      text(c, tx + 25, ty + 72, wd.together, { font: SERIF, italic: true, w: 500, size: 20, least: 14, fill: '#fff3d6', max: tw * 0.74 - 40 });
      text(c, tx + 25, ty + 98, wd.short, { font: BODY, w: 600, size: 14, least: 11, fill: '#d8cff5', max: tw * 0.74 - 40 });
      stamp(c, wd, tx + 25, ty + 130, 22, 'start');
    });
    spots.forEach((sp, i) => {
      const { y, w, h } = sp.box;
      const m = w * 0.06;
      const ph = w - 2 * m;
      turned(c, sp.rot, sp.cx, sp.cy, () => text(c, sp.cx, y + m + ph + (h - m - ph) * 0.66, faces[i]!.name, { font: SERIF, italic: true, w: 600, size: w * 0.12, fill: '#2a2140', anchor: 'middle', max: w - 2 * m }));
    });
    text(c, W - 150, H - 16, wd.best, { font: SERIF, italic: true, w: 600, size: 22, fill: '#0f6b6b', anchor: 'end' });
  };
  return { base: s, top, words };
}

// ---------------------------------------------------------------------------------------------------------------
// Building the layers.
// ---------------------------------------------------------------------------------------------------------------
const AV_BG: Record<PhotoDesign, string> = { premiere: PREMIERE_WINDOW, lanterns: '#2a1a3e', scrapbook: '#2a2140' };

function svgImage(body: string, w: number, h: number): Promise<HTMLImageElement> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${w}" height="${h}">${body}</svg>`;
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  const img = new Image();
  img.decoding = 'async';
  img.width = w;
  img.height = h;
  img.src = url;
  return img
    .decode()
    .then(() => img)
    .finally(() => URL.revokeObjectURL(url));
}

/** Waits for the three fonts the words use (a picture drawn before they arrive would keep the fallback). */
export async function loadFonts(): Promise<void> {
  if (!document.fonts?.load) return;
  await Promise.all([
    document.fonts.load(`800 40px ${TITLE}`, 'Moviemigo Ağ'),
    document.fonts.load(`600 20px ${BODY}`, 'Moviemigo Ağ'),
    document.fonts.load(`italic 500 20px ${SERIF}`, 'Moviemigo Ağ'),
  ]).catch(() => {});
}

/** All three designs' layers for these people, at `width` pixels wide (the frame is 16:9). */
export async function buildLayers(design: PhotoDesign, faces: PhotoFace[], words: PhotoWords, width: number): Promise<Layers> {
  const height = Math.round((width * 9) / 16);
  const spots = photoLayout(design, faces.length);
  const measureCtx = document.createElement('canvas').getContext('2d')!;
  const art = (design === 'premiere' ? premierePhoto : design === 'lanterns' ? lanterns : scrapbook)(measureCtx, spots, faces);
  const [base, topImg] = await Promise.all([svgImage(art.base, width, height), svgImage(art.top, width, height)]);
  const top = document.createElement('canvas');
  top.width = width;
  top.height = height;
  const ctx = top.getContext('2d')!;
  ctx.drawImage(topImg, 0, 0, width, height);
  ctx.scale(width / W, width / W);
  art.words(ctx, words);
  alsoLine(ctx, words);
  return { design, spots, base, top, avBg: AV_BG[design] };
}

export type FaceSource = { kind: 'video'; el: HTMLVideoElement; /** CAM11: my own front camera in the live preview (never in the PNG). */ mirror?: boolean } | { kind: 'bitmap'; bmp: ImageBitmap } | { kind: 'avatar'; img: HTMLImageElement | null; letter: string };

/** One frame: base, every face in its clip, top. `faceOf(i)` is spot i's picture. */
export function drawFrame(ctx: Ctx, layers: Layers, faceOf: (i: number) => FaceSource): void {
  const { width, height } = ctx.canvas;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(layers.base, 0, 0, width, height);
  const k = width / W;
  for (const s of layers.spots) {
    ctx.save();
    ctx.scale(k, k);
    clipSpot(ctx, s);
    const f = s.face;
    const src = faceOf(s.i);
    if (src.kind === 'avatar') {
      ctx.fillStyle = layers.avBg;
      ctx.fillRect(f.x, f.y, f.w, f.h);
      const size = Math.min(f.w, f.h) * 0.9;
      if (src.img?.complete && src.img.naturalWidth) ctx.drawImage(src.img, f.x + (f.w - size) / 2, f.y + (f.h - size) / 2, size, size);
      else text(ctx, f.x + f.w / 2, f.y + f.h * 0.66, src.letter, { font: TITLE, w: 800, size: f.h * 0.45, fill: '#fff3d6', anchor: 'middle' });
    } else {
      const img = src.kind === 'video' ? src.el : src.bmp;
      const sw = src.kind === 'video' ? src.el.videoWidth : src.bmp.width;
      const sh = src.kind === 'video' ? src.el.videoHeight : src.bmp.height;
      if (src.kind === 'video' && src.mirror) {
        // Flipped about the face box's middle (the clip above stays where it is).
        ctx.translate(2 * f.x + f.w, 0);
        ctx.scale(-1, 1);
      }
      coverDraw(ctx, img, sw, sh, f.x, f.y, f.w, f.h);
    }
    ctx.restore();
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(layers.top, 0, 0, width, height);
}

/** Cover-crops a camera into the box, keeping the upper third (faces sit high in webcams). */
export function coverDraw(ctx: Ctx, img: CanvasImageSource, sw: number, sh: number, x: number, y: number, w: number, h: number): void {
  if (!sw || !sh) return;
  const want = w / h;
  let cw = sw;
  let ch = sh;
  if (sw / sh > want) cw = sh * want;
  else ch = sw / want;
  const cx = (sw - cw) / 2;
  const cy = (sh - ch) * 0.25;
  ctx.drawImage(img, cx, cy, cw, ch, x, y, w, h);
}
