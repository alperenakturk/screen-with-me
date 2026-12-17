import {
  dateStamp,
  FRAME_H,
  FRAME_W,
  LANTERN_TAG_MAX,
  PLAQUE_MAX,
  photoLayout,
  type PhotoDesign,
  type PhotoPose,
  type Spot,
} from '@swm/shared/recap-photo';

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

/** What the picture says (already in the viewer's language). */
export interface PhotoWords {
  room: string;
  remembers: string;
  date: string;
  together: string;
  watched: string;
  /** Scrapbook's ticket: "“Title” + 3". */
  short: string;
  admit: string;
  oneNight: string;
  best: string;
  also: string;
  at: number;
}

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

let uidN = 0;
const uid = () => `rp${++uidN}`;
const rnd = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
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
// Shared art: Glowbeam and the D1 logo (from the mock-ups).
// ---------------------------------------------------------------------------------------------------------------
function glowbeam(x: number, y: number, s: number, mood: 'smile' | 'happy' | 'wow' = 'happy', o: { sticker?: boolean; rot?: number } = {}): string {
  const id = uid();
  const eyes =
    mood === 'happy'
      ? '<path d="M35.4 30.5 Q38 28 40.6 30.5 M44.4 30.5 Q47 28 49.6 30.5" stroke="#1a1036" stroke-width="1.8" fill="none" stroke-linecap="round"/>'
      : '<ellipse cx="38" cy="30" rx="2.8" ry="3.9" fill="#1a1036"/><ellipse cx="47" cy="30" rx="2.8" ry="3.9" fill="#1a1036"/><circle cx="37.2" cy="28.5" r=".84" fill="#fff" opacity=".9"/><circle cx="46.2" cy="28.5" r=".84" fill="#fff" opacity=".9"/>';
  const mouth =
    mood === 'wow'
      ? '<ellipse cx="42.5" cy="39" rx="1.7" ry="2.1" fill="#1a1036"/>'
      : mood === 'happy'
        ? '<path d="M38.5 37.5 Q42.5 42 46.5 37.5" stroke="#1a1036" stroke-width="1.6" fill="none" stroke-linecap="round"/>'
        : '<path d="M39.5 38 Q42.5 40.4 45.5 38" stroke="#1a1036" stroke-width="1.6" fill="none" stroke-linecap="round"/>';
  const body = 'M5 32 L28 17.5 A17 17 0 1 1 28 46.5 Z';
  const sticker = o.sticker ? `<path d="${body}" fill="#fff" stroke="#fff" stroke-width="9" stroke-linejoin="round" filter="url(#${id}d)"/>` : '';
  const glow = o.sticker ? '' : `<circle cx="40" cy="32" r="23" fill="url(#${id}g)"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s})${o.rot ? ` rotate(${o.rot} 32 32)` : ''}"><defs><linearGradient id="${id}f" gradientUnits="userSpaceOnUse" x1="4" y1="0" x2="60" y2="0"><stop offset="0" stop-color="#fff3d6"/><stop offset=".45" stop-color="#ffc65a"/><stop offset="1" stop-color="#ff9440"/></linearGradient><radialGradient id="${id}g" gradientUnits="userSpaceOnUse" cx="40" cy="32" r="23"><stop offset="0" stop-color="#ffc65a" stop-opacity=".45"/><stop offset="1" stop-color="#ffc65a" stop-opacity="0"/></radialGradient><filter id="${id}d" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.2" flood-color="#3a2a10" flood-opacity=".35"/></filter></defs>${glow}${sticker}<path d="${body}" fill="url(#${id}f)" stroke="url(#${id}f)" stroke-width="2" stroke-linejoin="round"/>${eyes}${mouth}</g>`;
}

function logo(x: number, y: number, s: number): string {
  const id = uid();
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs><linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22174f"/><stop offset="1" stop-color="#08061a"/></linearGradient><linearGradient id="${id}c" gradientUnits="userSpaceOnUse" x1="29" y1="0" x2="64" y2="0"><stop offset="0" stop-color="#fff3d6"/><stop offset=".35" stop-color="#ffc65a" stop-opacity=".92"/><stop offset="1" stop-color="#ff8f3a" stop-opacity=".12"/></linearGradient><clipPath id="${id}k"><rect width="64" height="64" rx="16"/></clipPath></defs><g clip-path="url(#${id}k)"><rect width="64" height="64" fill="url(#${id}b)"/><path d="M29 27 L64 8 L64 56 L29 37 Z" fill="url(#${id}c)"/><path d="M12 20 L31 32 L12 44 Z" fill="#fff" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><ellipse cx="44" cy="32" rx="2.6" ry="3.6" fill="#140d33"/><ellipse cx="53" cy="32" rx="2.6" ry="3.6" fill="#140d33"/></g></g>`;
}

// ---------------------------------------------------------------------------------------------------------------
// The faces' clip shapes (design units).
// ---------------------------------------------------------------------------------------------------------------
function archPath(s: Spot): string {
  const w = s.size;
  const x = s.cx - w / 2;
  const top = s.cy;
  return `M${x + w * 0.12} ${top + w * 0.52} A${w * 0.38} ${w * 0.38} 0 0 1 ${x + w * 0.88} ${top + w * 0.52} L${x + w * 0.88} ${top + w * 0.92} Q${x + w * 0.88} ${top + w * 0.98} ${x + w * 0.82} ${top + w * 0.98} L${x + w * 0.18} ${top + w * 0.98} Q${x + w * 0.12} ${top + w * 0.98} ${x + w * 0.12} ${top + w * 0.92} Z`;
}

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
const P = { night: '#08040c', gold: '#e9b949', gold2: '#ffc65a', ink: '#1a0b14' };

function drape(side: 'l' | 'r', id: string): string {
  const dw = 190;
  const flip = side === 'r' ? `translate(${W} 0) scale(-1 1)` : '';
  const shape = `M0 0 L${dw} 0 Q${dw - 18} ${H * 0.38} ${dw * 0.42} ${H * 0.56} Q${dw * 0.18} ${H * 0.68} ${dw * 0.38} ${H} L0 ${H} Z`;
  let s = `<g transform="${flip}"><defs><clipPath id="${id}${side}"><path d="${shape}"/></clipPath><linearGradient id="${id}${side}f" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a0d1c"/><stop offset=".5" stop-color="#b0283f"/><stop offset="1" stop-color="#5a0d1c"/></linearGradient></defs><g clip-path="url(#${id}${side})"><rect width="${dw}" height="${H}" fill="#6e1424"/>`;
  for (let k = 0; k < 8; k++) s += `<rect x="${k * 26 - 4}" y="0" width="28" height="${H}" fill="url(#${id}${side}f)" opacity=".9"/>`;
  s += `<rect width="${dw}" height="${H}" fill="url(#${id}shade)"/></g>`;
  s += `<path d="M0 ${H * 0.555} Q${dw * 0.3} ${H * 0.6} ${dw * 0.46} ${H * 0.555}" stroke="${P.gold}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="${dw * 0.46}" cy="${H * 0.555}" r="9" fill="${P.gold2}"/><path d="M${dw * 0.46 - 8} ${H * 0.57} L${dw * 0.46 + 8} ${H * 0.57} L${dw * 0.46 + 12} ${H * 0.66} L${dw * 0.46 - 12} ${H * 0.66} Z" fill="${P.gold}"/>`;
  for (let k = -10; k <= 10; k += 4) s += `<line x1="${dw * 0.46 + k}" y1="${H * 0.6}" x2="${dw * 0.46 + k * 1.2}" y2="${H * 0.66}" stroke="#a8741c" stroke-width="1.4"/>`;
  return `${s}</g>`;
}

function valance(id: string): string {
  const n = 9;
  const sw = W / n;
  let path = `M0 0 L${W} 0 L${W} 40`;
  for (let k = n; k > 0; k--) path += ` Q${(k - 0.5) * sw} 96 ${(k - 1) * sw} 40`;
  path += ' Z';
  let s = `<path d="${path}" fill="url(#${id}val)"/><path d="${path.replace(/^M0 0 L\S+ 0 L/, 'M')}" fill="none" stroke="${P.gold}" stroke-width="4"/>`;
  for (let k = 0; k < n; k++) {
    const cx = (k + 0.5) * sw;
    s += `<circle cx="${cx}" cy="70" r="7" fill="${P.gold2}"/><path d="M${cx - 6} 76 L${cx + 6} 76 L${cx + 9} 104 L${cx - 9} 104 Z" fill="${P.gold}"/>`;
  }
  return s;
}

function decoScreen(x: number, y: number, w: number, h: number, id: string): string {
  let s = `<defs><radialGradient id="${id}scr" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#fffaf0"/><stop offset=".7" stop-color="#fbeed3"/><stop offset="1" stop-color="#efd9ae"/></radialGradient></defs>`;
  s += `<rect x="${x - 16}" y="${y - 16}" width="${w + 32}" height="${h + 32}" rx="6" fill="#1a0610" stroke="${P.gold}" stroke-width="3"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="url(#${id}scr)"/>`;
  s += `<rect x="${x + 12}" y="${y + 12}" width="${w - 24}" height="${h - 24}" fill="none" stroke="${P.gold}" stroke-width="1.5" opacity=".7"/>`;
  for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]] as const) {
    s += `<path d="M${cx + sx * 12} ${cy + sy * 46} L${cx + sx * 12} ${cy + sy * 12} L${cx + sx * 46} ${cy + sy * 12} M${cx + sx * 22} ${cy + sy * 36} L${cx + sx * 22} ${cy + sy * 22} L${cx + sx * 36} ${cy + sy * 22}" stroke="${P.gold}" stroke-width="3" fill="none"/><rect x="${cx + sx * 26 - 3}" y="${cy + sy * 26 - 3}" width="6" height="6" transform="rotate(45 ${cx + sx * 26} ${cy + sy * 26})" fill="${P.gold}"/>`;
  }
  const fx = x + w / 2;
  const fy = y - 16;
  s += `<path d="M${fx - 70} ${fy} A70 70 0 0 1 ${fx + 70} ${fy} Z" fill="#1a0610" stroke="${P.gold}" stroke-width="3"/>`;
  for (let k = 1; k < 8; k++) {
    const a = Math.PI + (k * Math.PI) / 8;
    s += `<line x1="${fx}" y1="${fy}" x2="${fx + Math.cos(a) * 62}" y2="${fy + Math.sin(a) * 62}" stroke="${P.gold}" stroke-width="2"/>`;
  }
  return `${s}<circle cx="${fx}" cy="${fy}" r="10" fill="${P.gold2}"/>`;
}

const plaqueOpts = (w: number): TextOpts => ({ font: TITLE, w: 800, size: w * 0.15 * 0.64, fill: '#2a1606', anchor: 'middle' });
function plaqueWidth(ctx: Ctx, s: Spot, name: string): number {
  const w = s.size;
  return Math.min(w * PLAQUE_MAX, Math.max(w * 0.6, measure(ctx, name, plaqueOpts(w)) + w * 0.22));
}

function seatBase(ctx: Ctx, s: Spot, name: string, id: string): string {
  const w = s.size;
  const cx = s.cx;
  const top = s.cy;
  const h = w * 1.25;
  const x = cx - w / 2;
  const back = `M${x} ${top + w * 0.5} A${w * 0.5} ${w * 0.5} 0 0 1 ${x + w} ${top + w * 0.5} L${x + w} ${top + h - w * 0.08} Q${x + w} ${top + h} ${x + w - w * 0.08} ${top + h} L${x + w * 0.08} ${top + h} Q${x} ${top + h} ${x} ${top + h - w * 0.08} Z`;
  let out = `<ellipse cx="${cx}" cy="${top + h + 4}" rx="${w * 0.55}" ry="${w * 0.06}" fill="#000" opacity=".45"/>`;
  out += `<path d="${back}" fill="url(#${id}vel)"/>`;
  for (let k = 1; k < 5; k++) out += `<path d="M${x + (w * k) / 5} ${top + w * 1.0} L${x + (w * k) / 5} ${top + h - w * 0.04}" stroke="#2a0510" stroke-opacity=".5" stroke-width="${w * 0.014}"/>`;
  out += `<path d="${back}" fill="none" stroke="${P.gold}" stroke-width="${w * 0.018}" opacity=".85"/>`;
  out += `<path d="M${x + w * 0.1} ${top + w * 0.3} A${w * 0.44} ${w * 0.44} 0 0 1 ${x + w * 0.6} ${top + w * 0.07}" stroke="#fff" stroke-opacity=".14" stroke-width="${w * 0.03}" fill="none" stroke-linecap="round"/>`;
  const pw = plaqueWidth(ctx, s, name);
  const ph = w * 0.15;
  const py = top + w * 1.04;
  out += `<rect x="${cx - pw / 2}" y="${py}" width="${pw}" height="${ph}" rx="${ph * 0.22}" fill="url(#${id}brass)" stroke="#7a4e0e" stroke-width="${w * 0.008}"/>`;
  out += `<circle cx="${cx - pw / 2 + ph * 0.28}" cy="${py + ph / 2}" r="${ph * 0.08}" fill="#7a4e0e"/><circle cx="${cx + pw / 2 - ph * 0.28}" cy="${py + ph / 2}" r="${ph * 0.08}" fill="#7a4e0e"/>`;
  return out;
}

function ticketBase(x: number, y: number, rot: number): string {
  const w = 270;
  const h = 124;
  let s = `<g transform="rotate(${rot} ${x + w / 2} ${y + h / 2})"><path d="M${x} ${y} H${x + w} V${y + h / 2 - 12} A12 12 0 0 0 ${x + w} ${y + h / 2 + 12} V${y + h} H${x} V${y + h / 2 + 12} A12 12 0 0 0 ${x} ${y + h / 2 - 12} Z" fill="#f6e7c6" stroke="#a8741c" stroke-width="2"/>`;
  s += `<line x1="${x + w * 0.72}" y1="${y + 8}" x2="${x + w * 0.72}" y2="${y + h - 8}" stroke="#a8741c" stroke-width="2" stroke-dasharray="5 5"/>`;
  s += `<rect x="${x + 8}" y="${y + 8}" width="${w * 0.72 - 16}" height="${h - 16}" fill="none" stroke="#c28a2a" stroke-width="1" opacity=".7"/>`;
  return `${s}${logo(x + w * 0.76, y + h / 2 - 22, 0.68)}</g>`;
}

function popcorn(x: number, y: number, s: number): string {
  let g = `<g transform="translate(${x} ${y}) scale(${s})">`;
  for (let k = 0; k < 14; k++) g += `<circle cx="${8 + rnd(k) * 64}" cy="${6 + rnd(k + 40) * 18}" r="${9 + rnd(k + 9) * 5}" fill="${k % 4 ? '#fff6dc' : '#ffd77a'}" stroke="#e8c98a" stroke-width="1"/>`;
  g += '<path d="M0 20 L80 20 L70 104 L10 104 Z" fill="#fff"/>';
  for (let k = 0; k < 4; k++) g += `<path d="M${k * 20 + 4} 20 L${k * 20 + 14} 20 L${k * 17.5 + 20} 104 L${k * 17.5 + 13} 104 Z" fill="#c8243c"/>`;
  g += `<rect x="-3" y="16" width="86" height="9" rx="3" fill="#a81c30"/><rect x="18" y="48" width="44" height="26" rx="4" fill="#fff3d6" stroke="${P.gold}" stroke-width="2"/>`;
  return `${g}</g>`;
}

function premiere(ctx: Ctx, spots: Spot[], faces: PhotoFace[]): { base: string; top: string; words: (c: Ctx, w: PhotoWords) => void } {
  const id = uid();
  const one = spots.length <= 4;
  let s = `<defs>
    <radialGradient id="${id}bg" cx=".5" cy=".22" r=".9"><stop offset="0" stop-color="#5a1830"/><stop offset=".45" stop-color="#26081a"/><stop offset="1" stop-color="${P.night}"/></radialGradient>
    <linearGradient id="${id}shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>
    <linearGradient id="${id}val" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a0b17"/><stop offset="1" stop-color="#a0243a"/></linearGradient>
    <linearGradient id="${id}vel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9a2236"/><stop offset="1" stop-color="#4a0b17"/></linearGradient>
    <linearGradient id="${id}brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe29a"/><stop offset=".5" stop-color="#e9b949"/><stop offset="1" stop-color="#b8841c"/></linearGradient>
    <linearGradient id="${id}spot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3d6" stop-opacity=".22"/><stop offset="1" stop-color="#fff3d6" stop-opacity="0"/></linearGradient>
  </defs><rect width="${W}" height="${H}" fill="url(#${id}bg)"/>`;
  const sbx = W / 2;
  const sby = 210;
  for (let k = 0; k < 40; k += 2) {
    const a1 = (k * Math.PI * 2) / 40;
    const a2 = ((k + 1) * Math.PI * 2) / 40;
    s += `<path d="M${sbx} ${sby} L${sbx + Math.cos(a1) * 1400} ${sby + Math.sin(a1) * 1400} L${sbx + Math.cos(a2) * 1400} ${sby + Math.sin(a2) * 1400} Z" fill="${P.gold}" opacity=".045"/>`;
  }
  s += `<path d="M120 -10 L200 -10 L760 ${H} L360 ${H} Z" fill="url(#${id}spot)"/><path d="M${W - 120} -10 L${W - 200} -10 L${W - 760} ${H} L${W - 360} ${H} Z" fill="url(#${id}spot)"/>`;
  const sx = 300;
  const sw = W - 600;
  const sy = 124;
  const sh = one ? 270 : 232;
  s += decoScreen(sx, sy, sw, sh, id);
  s += valance(id) + drape('l', id) + drape('r', id);
  spots.forEach((sp, i) => (s += seatBase(ctx, sp, faces[i]!.name, id)));
  s += ticketBase(36, H - 168, -5);
  s += popcorn(W - 250, H - 150, 1.05) + glowbeam(W - 175, H - 228, 2.1, 'happy');
  let top = '';
  for (const sp of spots) {
    const w = sp.size;
    top += `<path d="${archPath(sp)}" fill="#ffb060" opacity=".07"/><path d="${archPath(sp)}" fill="none" stroke="${P.gold2}" stroke-width="${w * 0.022}"/>`;
  }
  const words = (c: Ctx, wd: PhotoWords) => {
    const cy = sy + (one ? 62 : 52);
    text(c, W / 2, cy, wd.remembers.toUpperCase(), { font: BODY, w: 800, size: 19, fill: '#9a6414', anchor: 'middle', ls: 7, max: sw - 80 });
    text(c, W / 2, cy + (one ? 74 : 64), wd.room, { font: TITLE, w: 800, size: one ? 74 : 62, least: 40, fill: P.ink, anchor: 'middle', ls: -1, max: sw - 80 });
    const ry = cy + (one ? 100 : 86);
    c.strokeStyle = P.gold;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(W / 2 - 220, ry);
    c.lineTo(W / 2 - 14, ry);
    c.moveTo(W / 2 + 14, ry);
    c.lineTo(W / 2 + 220, ry);
    c.stroke();
    turned(c, 45, W / 2, ry, () => {
      c.fillStyle = P.gold;
      c.fillRect(W / 2 - 6, ry - 6, 12, 12);
    });
    text(c, W / 2, ry + (one ? 42 : 36), `${wd.date} · ${wd.together}`, { font: SERIF, italic: true, w: 500, size: one ? 29 : 26, least: 18, fill: '#3a1a22', anchor: 'middle', max: sw - 80 });
    text(c, W / 2, ry + (one ? 78 : 66), wd.watched, { font: BODY, w: 600, size: one ? 21 : 19, least: 14, fill: '#6b4a3a', anchor: 'middle', max: sw - 80 });
    spots.forEach((sp, i) => {
      const w = sp.size;
      text(c, sp.cx, sp.cy + w * 0.085, sp.seat ?? '', { font: BODY, w: 800, size: w * 0.06, fill: P.gold2, anchor: 'middle', ls: 1 });
      const pw = plaqueWidth(c, sp, faces[i]!.name);
      text(c, sp.cx, sp.cy + w * 1.04 + w * 0.15 * 0.72, faces[i]!.name, { ...plaqueOpts(w), max: pw - w * 0.15 });
    });
    turned(c, -5, 36 + 135, H - 168 + 62, () => {
      const x = 36;
      const y = H - 168;
      text(c, x + 18, y + 34, wd.admit, { font: TITLE, w: 800, size: 28, least: 18, fill: '#7a1424', max: 170 });
      text(c, x + 19, y + 54, wd.oneNight, { font: BODY, w: 800, size: 11, least: 9, fill: '#7a4e0e', ls: 2, max: 170 });
      stamp(c, wd, x + 20, y + 98, 26, 'start');
    });
    text(c, W - 250 + 40 * 1.05, H - 150 + 66 * 1.05, 'POP', { font: TITLE, w: 800, size: 16 * 1.05, fill: '#a81c30', anchor: 'middle' });
  };
  return { base: s, top, words };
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
const AV_BG: Record<PhotoDesign, string> = { premiere: '#1d0a18', lanterns: '#2a1a3e', scrapbook: '#2a2140' };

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
  const art = (design === 'premiere' ? premiere : design === 'lanterns' ? lanterns : scrapbook)(measureCtx, spots, faces);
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
