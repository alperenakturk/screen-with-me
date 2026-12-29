import { dateStamp, FRAME_H, FRAME_W, PLAQUE_MAX, type Spot } from './recap-photo.ts';

/**
 * Card RC3 / APP45: the group photo's first design, Premiere, as plain data: what lies under the faces and over them (SVG),
 * and every word with its place. The website draws it on a canvas, the app with its own views, so both keep the same picture.
 * The website's other two designs live in `apps/web/src/ui/recap-photo-draw.ts` and borrow Glowbeam and the logo from here.
 */

const W = FRAME_W;
const H = FRAME_H;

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

/** One line of words on the picture. `max`: it gets smaller down to `least`, then it is cut. `turn`: degrees round a point. */
export interface PhotoText {
  x: number;
  y: number;
  s: string;
  face: 'title' | 'body' | 'serif' | 'stamp';
  size: number;
  weight: number;
  fill: string;
  anchor?: 'start' | 'middle' | 'end';
  spacing?: number;
  max?: number;
  least?: number;
  stroke?: string;
  turn?: readonly [deg: number, cx: number, cy: number];
}

let uidN = 0;
export const uid = () => `rp${++uidN}`;
export const rnd = (i: number) => {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export function glowbeam(x: number, y: number, s: number, mood: 'smile' | 'happy' | 'wow' = 'happy', o: { sticker?: boolean; rot?: number } = {}): string {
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

export function logo(x: number, y: number, s: number): string {
  const id = uid();
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs><linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22174f"/><stop offset="1" stop-color="#08061a"/></linearGradient><linearGradient id="${id}c" gradientUnits="userSpaceOnUse" x1="29" y1="0" x2="64" y2="0"><stop offset="0" stop-color="#fff3d6"/><stop offset=".35" stop-color="#ffc65a" stop-opacity=".92"/><stop offset="1" stop-color="#ff8f3a" stop-opacity=".12"/></linearGradient><clipPath id="${id}k"><rect width="64" height="64" rx="16"/></clipPath></defs><g clip-path="url(#${id}k)"><rect width="64" height="64" fill="url(#${id}b)"/><path d="M29 27 L64 8 L64 56 L29 37 Z" fill="url(#${id}c)"/><path d="M12 20 L31 32 L12 44 Z" fill="#fff" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><ellipse cx="44" cy="32" rx="2.6" ry="3.6" fill="#140d33"/><ellipse cx="53" cy="32" rx="2.6" ry="3.6" fill="#140d33"/></g></g>`;
}

/** Behind a drawn face in its window. */
export const PREMIERE_WINDOW = '#1d0a18';
/** The window in a seat's back: the shape a face gets. */
export function archPath(s: Spot): string {
  const w = s.size;
  const x = s.cx - w / 2;
  const top = s.cy;
  return `M${x + w * 0.12} ${top + w * 0.52} A${w * 0.38} ${w * 0.38} 0 0 1 ${x + w * 0.88} ${top + w * 0.52} L${x + w * 0.88} ${top + w * 0.92} Q${x + w * 0.88} ${top + w * 0.98} ${x + w * 0.82} ${top + w * 0.98} L${x + w * 0.18} ${top + w * 0.98} Q${x + w * 0.12} ${top + w * 0.98} ${x + w * 0.12} ${top + w * 0.92} Z`;
}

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

/** A seat's brass plaque: how large its letters are, and how wide it is for a name of `wide` units. */
export const plaqueSize = (seat: number): number => seat * 0.15 * 0.64;
export const plaqueWide = (seat: number, wide: number): number => Math.min(seat * PLAQUE_MAX, Math.max(seat * 0.6, wide + seat * 0.22));

function seatBase(s: Spot, pw: number, id: string): string {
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

/** The screen above the seats, for `n` people: what stands on it, or counts down on it before the click. */
export const premiereScreen = (n: number) => ({ x: 300, y: 124, w: W - 600, h: n <= 4 ? 270 : 232 });

/** `plaques`: how wide each one's plaque is (`plaqueWide`). */
export function premiere(spots: readonly Spot[], plaques: readonly number[]): { base: string; top: string } {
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
  const screen = premiereScreen(spots.length);
  s += decoScreen(screen.x, screen.y, screen.w, screen.h, id);
  s += valance(id) + drape('l', id) + drape('r', id);
  spots.forEach((sp, i) => (s += seatBase(sp, plaques[i] ?? 0, id)));
  s += ticketBase(36, H - 168, -5);
  s += popcorn(W - 250, H - 150, 1.05) + glowbeam(W - 175, H - 228, 2.1, 'happy');
  let top = '';
  for (const sp of spots) {
    const w = sp.size;
    top += `<path d="${archPath(sp)}" fill="#ffb060" opacity=".07"/><path d="${archPath(sp)}" fill="none" stroke="${P.gold2}" stroke-width="${w * 0.022}"/>`;
  }
  const ry = premiereRule(one);
  top += `<path d="M${W / 2 - 220} ${ry}H${W / 2 - 14}M${W / 2 + 14} ${ry}H${W / 2 + 220}" stroke="${P.gold}" stroke-width="2"/><rect x="${W / 2 - 6}" y="${ry - 6}" width="12" height="12" transform="rotate(45 ${W / 2} ${ry})" fill="${P.gold}"/>`;
  return { base: s, top };
}

/** The screen's first line, and the gold rule between the room's name and the rest. */
const premiereTop = (one: boolean) => 124 + (one ? 62 : 52);
const premiereRule = (one: boolean) => premiereTop(one) + (one ? 100 : 86);

/** Everything the picture says. */
export function premiereText(spots: readonly Spot[], names: readonly string[], plaques: readonly number[], words: PhotoWords): PhotoText[] {
  const one = spots.length <= 4;
  const max = W - 600 - 80;
  const cy = premiereTop(one);
  const ry = premiereRule(one);
  const mid = { x: W / 2, anchor: 'middle' as const, max };
  const x = 36;
  const y = H - 168;
  const turn = [-5, x + 135, y + 62] as const;
  return [
    { ...mid, y: cy, s: words.remembers.toUpperCase(), face: 'body', size: 19, weight: 800, fill: '#9a6414', spacing: 7 },
    { ...mid, y: cy + (one ? 74 : 64), s: words.room, face: 'title', size: one ? 74 : 62, least: 40, weight: 800, fill: P.ink, spacing: -1 },
    { ...mid, y: ry + (one ? 42 : 36), s: `${words.date} · ${words.together}`, face: 'serif', size: one ? 29 : 26, least: 18, weight: 500, fill: '#3a1a22' },
    { ...mid, y: ry + (one ? 78 : 66), s: words.watched, face: 'body', size: one ? 21 : 19, least: 14, weight: 600, fill: '#6b4a3a' },
    ...spots.flatMap((sp, i): PhotoText[] => {
      const w = sp.size;
      return [
        { x: sp.cx, y: sp.cy + w * 0.085, s: sp.seat ?? '', face: 'body', size: w * 0.06, weight: 800, fill: P.gold2, anchor: 'middle', spacing: 1 },
        { x: sp.cx, y: sp.cy + w * 1.04 + w * 0.15 * 0.72, s: names[i] ?? '', face: 'title', size: plaqueSize(w), weight: 800, fill: '#2a1606', anchor: 'middle', max: (plaques[i] ?? 0) - w * 0.15 },
      ];
    }),
    { x: x + 18, y: y + 34, s: words.admit, face: 'title', size: 28, least: 18, weight: 800, fill: '#7a1424', max: 170, turn },
    { x: x + 19, y: y + 54, s: words.oneNight, face: 'body', size: 11, least: 9, weight: 800, fill: '#7a4e0e', spacing: 2, max: 170, turn },
    { x: x + 20, y: y + 98, s: dateStamp(words.at), face: 'stamp', size: 26, weight: 700, fill: '#ff8a2a', stroke: '#7a2a00', spacing: 2, turn },
    { x: W - 250 + 40 * 1.05, y: H - 150 + 66 * 1.05, s: 'POP', face: 'title', size: 16 * 1.05, weight: 800, fill: '#a81c30', anchor: 'middle' },
  ];
}
