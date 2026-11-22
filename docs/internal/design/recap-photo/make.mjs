// Mock-up generator for card RC3 "Sidelit remembers: group photo", round 2 (Design, 22 Nov 2026).
// Three photo designs the person picks when the photo is taken (no link to the room themes).
// Run from the repo root:  node docs/internal/design/recap-photo/make.mjs && node docs/internal/design/recap-photo/render.cjs
// Faces are drawn silhouettes (no real people); avatars are the site's own drawn avatars.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const AV_DIR = path.join(HERE, '../../../../apps/web/public/avatars');
const W = 1600, H = 900;
const TITLE = "'Sidelit Title', 'Bricolage Grotesque', system-ui, sans-serif";
const BODY = "'Sidelit Body', Figtree, system-ui, sans-serif";
const SERIF = "'Sidelit Serif', Fraunces, Georgia, serif";
const STAMP = "'Courier New', ui-monospace, monospace";

let uidN = 0;
const uid = () => `p${++uidN}`;
const rnd = (i) => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const T = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-family="${o.font ?? BODY}" font-size="${o.size ?? 24}" font-weight="${o.w ?? 600}" fill="${o.fill ?? '#fff'}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${o.italic ? ' font-style="italic"' : ''}${o.ls ? ` letter-spacing="${o.ls}"` : ''}${o.op ? ` opacity="${o.op}"` : ''}${o.extra ?? ''}>${esc(s)}</text>`;

const PEOPLE = [
  { n: 'Alex', k: 'cam' }, { n: 'Sam', k: 'cam' }, { n: 'Lee', k: 'av', av: 'chef' }, { n: 'Maya', k: 'cam' },
  { n: 'Jo', k: 'av', av: 'astronaut' }, { n: 'Robin', k: 'cam' }, { n: 'Kai', k: 'av', av: 'fairy' }, { n: 'Noor', k: 'cam' },
  { n: 'Taylor', k: 'cam' }, { n: 'Max', k: 'av', av: 'ghost' }, { n: 'Rio', k: 'cam' }, { n: 'Ash', k: 'av', av: 'detective' },
];
const INFO = { room: 'Friday Film Club', date: 'Saturday, 22 November 2026', together: '3 h 12 min together', watched: 'We watched “Cats vs. Cucumbers, Part 2” and 3 more', stamp: '’26 11 22' };
const stamp = (x, y, size = 30, anchor = 'end') => T(x, y, INFO.stamp, { font: STAMP, size, w: 700, fill: '#ff8a2a', anchor, ls: 2, extra: ' stroke="#7a2a00" stroke-width="0.6" style="paint-order:stroke"' });
const SKIN = ['#f1c7a3', '#8d5a3b', '#d9a27a', '#5c3a26', '#e8b48f', '#b57a52', '#f6d5bb', '#704630'];
const HAIR = ['#2b1d16', '#120c0a', '#7a4a22', '#0d0d0d', '#c98b3c', '#3a2a20', '#5a3020', '#1a1410'];
const WALL = [['#3b4a7a', '#1d2445'], ['#6b4a3a', '#2e1f18'], ['#2f5a56', '#14302d'], ['#5a3d6e', '#261933'], ['#7a6a4a', '#3a3020'], ['#384d3a', '#1a261b'], ['#6e3b48', '#2e1820'], ['#40566e', '#1b2633']];
const HAIRSTYLE = ['short', 'long', 'bun', 'curly', 'short', 'long', 'cap', 'curly'];

const avCache = {};
function avatarSvg(name, x, y, s) {
  if (!avCache[name]) avCache[name] = fs.readFileSync(path.join(AV_DIR, `${name}.svg`), 'utf8').replace(/<\?xml[^>]*>/, '');
  return avCache[name].replace('<svg ', `<svg x="${x}" y="${y}" width="${s}" height="${s}" `);
}

/** One person drawn into the box (x, y, w, h); the caller clips it to the frame's shape. */
function person(p, i, x, y, w, h, th) {
  const id = uid();
  if (p.k === 'av') {
    const s = Math.min(w, h) * 0.9;
    const bg = th.avBg ?? '#1a1440';
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${bg}"/>` + avatarSvg(p.av, x + (w - s) / 2, y + (h - s) / 2, s);
  }
  const [w1, w2] = WALL[i % WALL.length];
  const skin = SKIN[i % SKIN.length], hair = HAIR[i % HAIR.length], st = HAIRSTYLE[i % HAIRSTYLE.length];
  const cx = x + w / 2 + (i % 3 - 1) * w * 0.04, r = Math.min(w, h) * 0.2, cy = y + h * 0.44;
  const shirt = ['#c0392b', '#2e86de', '#e1b12c', '#16a085', '#8e44ad', '#d35400', '#34495e', '#e84393'][i % 8];
  let s = `<defs><linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${w1}"/><stop offset="1" stop-color="${w2}"/></linearGradient></defs>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id}w)"/>`;
  // a warm lamp glow behind, like a living room at night
  s += `<circle cx="${x + w * (i % 2 ? 0.18 : 0.82)}" cy="${y + h * 0.25}" r="${w * 0.35}" fill="#ffd28a" opacity=".18"/>`;
  if (st === 'long') s += `<path d="M${cx - r * 1.15} ${cy - r * 0.2} Q${cx - r * 1.3} ${cy + r * 1.6} ${cx - r * 0.7} ${cy + r * 1.7} L${cx + r * 0.7} ${cy + r * 1.7} Q${cx + r * 1.3} ${cy + r * 1.6} ${cx + r * 1.15} ${cy - r * 0.2} Z" fill="${hair}"/>`;
  s += `<path d="M${cx - r * 2.3} ${y + h} Q${cx - r * 2.2} ${cy + r * 1.5} ${cx} ${cy + r * 1.45} Q${cx + r * 2.2} ${cy + r * 1.5} ${cx + r * 2.3} ${y + h} Z" fill="${shirt}"/>`;
  s += `<rect x="${cx - r * 0.35}" y="${cy + r * 0.7}" width="${r * 0.7}" height="${r * 0.8}" rx="${r * 0.2}" fill="${skin}"/>`;
  s += `<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * 1.15}" fill="${skin}"/>`;
  if (st === 'short') s += `<path d="M${cx - r * 1.02} ${cy - r * 0.1} Q${cx - r} ${cy - r * 1.35} ${cx} ${cy - r * 1.25} Q${cx + r} ${cy - r * 1.35} ${cx + r * 1.02} ${cy - r * 0.1} Q${cx + r * 0.5} ${cy - r * 0.75} ${cx - r * 1.02} ${cy - r * 0.1} Z" fill="${hair}"/>`;
  if (st === 'long') s += `<path d="M${cx - r * 1.05} ${cy + r * 0.1} Q${cx - r * 1.1} ${cy - r * 1.4} ${cx} ${cy - r * 1.28} Q${cx + r * 1.1} ${cy - r * 1.4} ${cx + r * 1.05} ${cy + r * 0.1} Q${cx + r * 0.3} ${cy - r * 0.9} ${cx - r * 1.05} ${cy + r * 0.1} Z" fill="${hair}"/>`;
  if (st === 'bun') s += `<circle cx="${cx}" cy="${cy - r * 1.35}" r="${r * 0.45}" fill="${hair}"/><path d="M${cx - r} ${cy - r * 0.15} Q${cx} ${cy - r * 1.6} ${cx + r} ${cy - r * 0.15} Q${cx} ${cy - r * 0.9} ${cx - r} ${cy - r * 0.15} Z" fill="${hair}"/>`;
  if (st === 'curly') for (let a = 0; a < 7; a++) { const ang = Math.PI * (1.05 + a * 0.15); s += `<circle cx="${cx + Math.cos(ang) * r * 0.95}" cy="${cy - r * 0.2 + Math.sin(ang) * r * 1.05}" r="${r * 0.38}" fill="${hair}"/>`; }
  if (st === 'cap') s += `<path d="M${cx - r * 1.05} ${cy - r * 0.35} Q${cx} ${cy - r * 1.75} ${cx + r * 1.05} ${cy - r * 0.35} Z" fill="#2e86de"/><rect x="${cx - r * 0.2}" y="${cy - r * 0.5}" width="${r * 1.6}" height="${r * 0.28}" rx="${r * 0.12}" fill="#1f5fa0"/>`;
  // simple happy face (eyes + smile), friendly but clearly a drawing
  s += `<circle cx="${cx - r * 0.36}" cy="${cy}" r="${r * 0.09}" fill="#1a1036"/><circle cx="${cx + r * 0.36}" cy="${cy}" r="${r * 0.09}" fill="#1a1036"/>`;
  s += `<circle cx="${cx - r * 0.33}" cy="${cy - r * 0.03}" r="${r * 0.03}" fill="#fff"/><circle cx="${cx + r * 0.39}" cy="${cy - r * 0.03}" r="${r * 0.03}" fill="#fff"/>`;
  s += `<path d="M${cx - r * 0.55} ${cy - r * 0.3} Q${cx - r * 0.36} ${cy - r * 0.42} ${cx - r * 0.17} ${cy - r * 0.3} M${cx + r * 0.17} ${cy - r * 0.3} Q${cx + r * 0.36} ${cy - r * 0.42} ${cx + r * 0.55} ${cy - r * 0.3}" stroke="${hair}" stroke-width="${r * 0.07}" fill="none" stroke-linecap="round"/>`;
  s += `<path d="M${cx - r * 0.35} ${cy + r * 0.42} Q${cx} ${cy + r * 0.72} ${cx + r * 0.35} ${cy + r * 0.42}" stroke="#1a1036" stroke-width="${r * 0.08}" fill="none" stroke-linecap="round"/>`;
  s += `<circle cx="${cx - r * 0.62}" cy="${cy + r * 0.32}" r="${r * 0.16}" fill="#ff6b8a" opacity=".3"/><circle cx="${cx + r * 0.62}" cy="${cy + r * 0.32}" r="${r * 0.16}" fill="#ff6b8a" opacity=".3"/>`;
  return s;
}

/** Glowbeam (mascot-n1). mood: smile | happy | wow. sticker: a white die-cut outline. */
function glowbeam(x, y, s, mood = 'happy', o = {}) {
  const id = uid();
  const eyes = mood === 'happy'
    ? `<path d="M35.4 30.5 Q38 28 40.6 30.5 M44.4 30.5 Q47 28 49.6 30.5" stroke="#1a1036" stroke-width="1.8" fill="none" stroke-linecap="round"/>`
    : `<ellipse cx="38" cy="30" rx="2.8" ry="3.9" fill="#1a1036"/><ellipse cx="47" cy="30" rx="2.8" ry="3.9" fill="#1a1036"/><circle cx="37.2" cy="28.5" r=".84" fill="#fff" opacity=".9"/><circle cx="46.2" cy="28.5" r=".84" fill="#fff" opacity=".9"/>`;
  const mouth = mood === 'wow' ? '<ellipse cx="42.5" cy="39" rx="1.7" ry="2.1" fill="#1a1036"/>' : mood === 'happy' ? '<path d="M38.5 37.5 Q42.5 42 46.5 37.5" stroke="#1a1036" stroke-width="1.6" fill="none" stroke-linecap="round"/>' : '<path d="M39.5 38 Q42.5 40.4 45.5 38" stroke="#1a1036" stroke-width="1.6" fill="none" stroke-linecap="round"/>';
  const body = 'M5 32 L28 17.5 A17 17 0 1 1 28 46.5 Z';
  const sticker = o.sticker ? `<path d="${body}" fill="#fff" stroke="#fff" stroke-width="9" stroke-linejoin="round" filter="url(#${id}d)"/>` : '';
  const glow = o.sticker ? '' : `<circle cx="40" cy="32" r="23" fill="url(#${id}g)"/>`;
  return `<g transform="translate(${x} ${y}) scale(${s})${o.rot ? ` rotate(${o.rot} 32 32)` : ''}"><defs><linearGradient id="${id}f" gradientUnits="userSpaceOnUse" x1="4" y1="0" x2="60" y2="0"><stop offset="0" stop-color="#fff3d6"/><stop offset=".45" stop-color="#ffc65a"/><stop offset="1" stop-color="#ff9440"/></linearGradient><radialGradient id="${id}g" gradientUnits="userSpaceOnUse" cx="40" cy="32" r="23"><stop offset="0" stop-color="#ffc65a" stop-opacity=".45"/><stop offset="1" stop-color="#ffc65a" stop-opacity="0"/></radialGradient><filter id="${id}d" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.2" flood-color="#3a2a10" flood-opacity=".35"/></filter></defs>${glow}${sticker}<path d="${body}" fill="url(#${id}f)" stroke="url(#${id}f)" stroke-width="2" stroke-linejoin="round"/>${eyes}${mouth}${o.extra ?? ''}</g>`;
}
/** D1 logo, full drawing. */
function logo(x, y, s) {
  const id = uid();
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs><linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22174f"/><stop offset="1" stop-color="#08061a"/></linearGradient><linearGradient id="${id}c" gradientUnits="userSpaceOnUse" x1="29" y1="0" x2="64" y2="0"><stop offset="0" stop-color="#fff3d6"/><stop offset=".35" stop-color="#ffc65a" stop-opacity=".92"/><stop offset="1" stop-color="#ff8f3a" stop-opacity=".12"/></linearGradient><clipPath id="${id}k"><rect width="64" height="64" rx="16"/></clipPath></defs><g clip-path="url(#${id}k)"><rect width="64" height="64" fill="url(#${id}b)"/><path d="M29 27 L64 8 L64 56 L29 37 Z" fill="url(#${id}c)"/><path d="M12 20 L31 32 L12 44 Z" fill="#fff" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><ellipse cx="44" cy="32" rx="2.6" ry="3.6" fill="#140d33"/><ellipse cx="53" cy="32" rx="2.6" ry="3.6" fill="#140d33"/></g></g>`;
}
const brand = (x, y, s, fill) => logo(x, y, s) + T(x + 64 * s + 9, y + 64 * s * 0.7, 'Sidelit', { font: TITLE, w: 800, size: 64 * s * 0.62, fill });
// =====================================================================================
// Design 1 · Premiere: an art-deco picture palace. Velvet seats with brass plaques, a deco screen for the caption,
// a ticket stub with the date stamp, Glowbeam with popcorn.
// =====================================================================================
const P = { wine: '#4a1226', night: '#08040c', gold: '#e9b949', gold2: '#ffc65a', cream: '#fff3d6', ink: '#1a0b14', vel: ['#9a2236', '#4a0b17'] };
function drape(side, id) {
  const dw = 190, flip = side === 'r' ? `translate(${W} 0) scale(-1 1)` : '';
  const shape = `M0 0 L${dw} 0 Q${dw - 18} ${H * 0.38} ${dw * 0.42} ${H * 0.56} Q${dw * 0.18} ${H * 0.68} ${dw * 0.38} ${H} L0 ${H} Z`;
  let s = `<g transform="${flip}"><defs><clipPath id="${id}${side}"><path d="${shape}"/></clipPath><linearGradient id="${id}${side}f" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a0d1c"/><stop offset=".5" stop-color="#b0283f"/><stop offset="1" stop-color="#5a0d1c"/></linearGradient></defs><g clip-path="url(#${id}${side})"><rect width="${dw}" height="${H}" fill="#6e1424"/>`;
  for (let k = 0; k < 8; k++) s += `<rect x="${k * 26 - 4}" y="0" width="28" height="${H}" fill="url(#${id}${side}f)" opacity=".9"/>`;
  s += `<rect width="${dw}" height="${H}" fill="url(#${id}shade)"/></g>`;
  // tie-back rope and tassel
  s += `<path d="M0 ${H * 0.555} Q${dw * 0.3} ${H * 0.6} ${dw * 0.46} ${H * 0.555}" stroke="${P.gold}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="${dw * 0.46}" cy="${H * 0.555}" r="9" fill="${P.gold2}"/><path d="M${dw * 0.46 - 8} ${H * 0.57} L${dw * 0.46 + 8} ${H * 0.57} L${dw * 0.46 + 12} ${H * 0.66} L${dw * 0.46 - 12} ${H * 0.66} Z" fill="${P.gold}"/>`;
  for (let k = -10; k <= 10; k += 4) s += `<line x1="${dw * 0.46 + k}" y1="${H * 0.6}" x2="${dw * 0.46 + k * 1.2}" y2="${H * 0.66}" stroke="#a8741c" stroke-width="1.4"/>`;
  return s + '</g>';
}
function valance(id) {
  const n = 9, sw = W / n;
  let path = `M0 0 L${W} 0 L${W} 40`;
  for (let k = n; k > 0; k--) path += ` Q${(k - 0.5) * sw} 96 ${(k - 1) * sw} 40`;
  path += ' Z';
  let s = `<path d="${path}" fill="url(#${id}val)"/><path d="${path.replace(/^M0 0 L\S+ 0 L/, 'M')}" fill="none" stroke="${P.gold}" stroke-width="4"/>`;
  for (let k = 0; k < n; k++) { const cx = (k + 0.5) * sw; s += `<circle cx="${cx}" cy="70" r="7" fill="${P.gold2}"/><path d="M${cx - 6} 76 L${cx + 6} 76 L${cx + 9} 104 L${cx - 9} 104 Z" fill="${P.gold}"/>`; }
  return s;
}
function decoScreen(x, y, w, h, id) {
  let s = `<defs><radialGradient id="${id}scr" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#fffaf0"/><stop offset=".7" stop-color="#fbeed3"/><stop offset="1" stop-color="#efd9ae"/></radialGradient></defs>`;
  s += `<rect x="${x - 16}" y="${y - 16}" width="${w + 32}" height="${h + 32}" rx="6" fill="#1a0610" stroke="${P.gold}" stroke-width="3"/>`;
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="url(#${id}scr)"/>`;
  s += `<rect x="${x + 12}" y="${y + 12}" width="${w - 24}" height="${h - 24}" fill="none" stroke="${P.gold}" stroke-width="1.5" opacity=".7"/>`;
  // stepped deco corners
  for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
    s += `<path d="M${cx + sx * 12} ${cy + sy * 46} L${cx + sx * 12} ${cy + sy * 12} L${cx + sx * 46} ${cy + sy * 12} M${cx + sx * 22} ${cy + sy * 36} L${cx + sx * 22} ${cy + sy * 22} L${cx + sx * 36} ${cy + sy * 22}" stroke="${P.gold}" stroke-width="3" fill="none"/><rect x="${cx + sx * 26 - 3}" y="${cy + sy * 26 - 3}" width="6" height="6" transform="rotate(45 ${cx + sx * 26} ${cy + sy * 26})" fill="${P.gold}"/>`;
  }
  // deco fan on top of the frame
  const fx = x + w / 2, fy = y - 16;
  s += `<path d="M${fx - 70} ${fy} A70 70 0 0 1 ${fx + 70} ${fy} Z" fill="#1a0610" stroke="${P.gold}" stroke-width="3"/>`;
  for (let k = 1; k < 8; k++) { const a = Math.PI + (k * Math.PI) / 8; s += `<line x1="${fx}" y1="${fy}" x2="${fx + Math.cos(a) * 62}" y2="${fy + Math.sin(a) * 62}" stroke="${P.gold}" stroke-width="2"/>`; }
  s += `<circle cx="${fx}" cy="${fy}" r="10" fill="${P.gold2}"/>`;
  return s;
}
function seat(p, i, cx, top, w, id, rowLetter, num) {
  const h = w * 1.25, x = cx - w / 2, sid = `${id}s${i}`;
  const win = `M${x + w * 0.12} ${top + w * 0.52} A${w * 0.38} ${w * 0.38} 0 0 1 ${x + w * 0.88} ${top + w * 0.52} L${x + w * 0.88} ${top + w * 0.92} Q${x + w * 0.88} ${top + w * 0.98} ${x + w * 0.82} ${top + w * 0.98} L${x + w * 0.18} ${top + w * 0.98} Q${x + w * 0.12} ${top + w * 0.98} ${x + w * 0.12} ${top + w * 0.92} Z`;
  const back = `M${x} ${top + w * 0.5} A${w * 0.5} ${w * 0.5} 0 0 1 ${x + w} ${top + w * 0.5} L${x + w} ${top + h - w * 0.08} Q${x + w} ${top + h} ${x + w - w * 0.08} ${top + h} L${x + w * 0.08} ${top + h} Q${x} ${top + h} ${x} ${top + h - w * 0.08} Z`;
  let s = `<defs><clipPath id="${sid}c"><path d="${win}"/></clipPath></defs>`;
  s += `<ellipse cx="${cx}" cy="${top + h + 4}" rx="${w * 0.55}" ry="${w * 0.06}" fill="#000" opacity=".45"/>`;
  s += `<path d="${back}" fill="url(#${id}vel)"/>`;
  for (let k = 1; k < 5; k++) s += `<path d="M${x + (w * k) / 5} ${top + w * 1.0} L${x + (w * k) / 5} ${top + h - w * 0.04}" stroke="#2a0510" stroke-opacity=".5" stroke-width="${w * 0.014}"/>`;
  s += `<path d="${back}" fill="none" stroke="${P.gold}" stroke-width="${w * 0.018}" opacity=".85"/>`;
  s += `<path d="M${x + w * 0.1} ${top + w * 0.3} A${w * 0.44} ${w * 0.44} 0 0 1 ${x + w * 0.6} ${top + w * 0.07}" stroke="#fff" stroke-opacity=".14" stroke-width="${w * 0.03}" fill="none" stroke-linecap="round"/>`;
  s += `<g clip-path="url(#${sid}c)">${person(p, i, x + w * 0.12, top + w * 0.12, w * 0.76, w * 0.86, { avBg: '#1d0a18' })}<rect x="${x}" y="${top}" width="${w}" height="${w}" fill="#ffb060" opacity=".07"/></g>`;
  s += `<path d="${win}" fill="none" stroke="${P.gold2}" stroke-width="${w * 0.022}"/>`;
  // seat number, engraved in gold at the top of the back
  s += T(cx, top + w * 0.085, `${rowLetter}${num}`, { font: BODY, w: 800, size: w * 0.06, fill: P.gold2, anchor: 'middle', ls: 1 });
  // brass plaque
  const pw = Math.max(w * 0.6, p.n.length * w * 0.072 + w * 0.22), ph = w * 0.15, py = top + w * 1.04;
  s += `<rect x="${cx - pw / 2}" y="${py}" width="${pw}" height="${ph}" rx="${ph * 0.22}" fill="url(#${id}brass)" stroke="#7a4e0e" stroke-width="${w * 0.008}"/>`;
  s += `<circle cx="${cx - pw / 2 + ph * 0.28}" cy="${py + ph / 2}" r="${ph * 0.08}" fill="#7a4e0e"/><circle cx="${cx + pw / 2 - ph * 0.28}" cy="${py + ph / 2}" r="${ph * 0.08}" fill="#7a4e0e"/>`;
  s += T(cx, py + ph * 0.72, p.n, { font: TITLE, w: 800, size: ph * 0.64, fill: '#2a1606', anchor: 'middle' });
  return s;
}
function ticket(x, y, rot) {
  const w = 270, h = 124;
  let s = `<g transform="rotate(${rot} ${x + w / 2} ${y + h / 2})"><path d="M${x} ${y} H${x + w} V${y + h / 2 - 12} A12 12 0 0 0 ${x + w} ${y + h / 2 + 12} V${y + h} H${x} V${y + h / 2 + 12} A12 12 0 0 0 ${x} ${y + h / 2 - 12} Z" fill="#f6e7c6" stroke="#a8741c" stroke-width="2"/>`;
  s += `<line x1="${x + w * 0.72}" y1="${y + 8}" x2="${x + w * 0.72}" y2="${y + h - 8}" stroke="#a8741c" stroke-width="2" stroke-dasharray="5 5"/>`;
  s += `<rect x="${x + 8}" y="${y + 8}" width="${w * 0.72 - 16}" height="${h - 16}" fill="none" stroke="#c28a2a" stroke-width="1" opacity=".7"/>`;
  s += T(x + 18, y + 34, 'ADMIT ALL', { font: TITLE, w: 800, size: 28, fill: '#7a1424' });
  s += T(x + 19, y + 54, 'ONE NIGHT ONLY', { font: BODY, w: 800, size: 11, fill: '#7a4e0e', ls: 2 });
  s += stamp(x + 20, y + 98, 26, 'start');
  s += logo(x + w * 0.76, y + h / 2 - 22, 0.68);
  return s + '</g>';
}
function popcorn(x, y, s) {
  let g = `<g transform="translate(${x} ${y}) scale(${s})">`;
  for (let k = 0; k < 14; k++) g += `<circle cx="${8 + rnd(k) * 64}" cy="${6 + rnd(k + 40) * 18}" r="${9 + rnd(k + 9) * 5}" fill="${k % 4 ? '#fff6dc' : '#ffd77a'}" stroke="#e8c98a" stroke-width="1"/>`;
  g += `<path d="M0 20 L80 20 L70 104 L10 104 Z" fill="#fff"/>`;
  for (let k = 0; k < 4; k++) g += `<path d="M${k * 20 + 4} 20 L${k * 20 + 14} 20 L${k * 17.5 + 20} 104 L${k * 17.5 + 13} 104 Z" fill="#c8243c"/>`;
  g += `<rect x="-3" y="16" width="86" height="9" rx="3" fill="#a81c30"/><rect x="18" y="48" width="44" height="26" rx="4" fill="#fff3d6" stroke="${P.gold}" stroke-width="2"/>`;
  g += T(40, 66, 'POP', { font: TITLE, w: 800, size: 16, fill: '#a81c30', anchor: 'middle' });
  return g + '</g>';
}
function premiere(n) {
  const id = uid(), m = Math.min(n, 12);
  const rows = m <= 4 ? [m] : [Math.floor(m / 2), Math.ceil(m / 2)];
  const one = rows.length === 1;
  let s = `<defs>
    <radialGradient id="${id}bg" cx=".5" cy=".22" r=".9"><stop offset="0" stop-color="#5a1830"/><stop offset=".45" stop-color="#26081a"/><stop offset="1" stop-color="${P.night}"/></radialGradient>
    <linearGradient id="${id}shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".05"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>
    <linearGradient id="${id}val" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a0b17"/><stop offset="1" stop-color="#a0243a"/></linearGradient>
    <linearGradient id="${id}vel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${P.vel[0]}"/><stop offset="1" stop-color="${P.vel[1]}"/></linearGradient>
    <linearGradient id="${id}brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe29a"/><stop offset=".5" stop-color="#e9b949"/><stop offset="1" stop-color="#b8841c"/></linearGradient>
    <linearGradient id="${id}spot" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3d6" stop-opacity=".22"/><stop offset="1" stop-color="#fff3d6" stop-opacity="0"/></linearGradient>
  </defs><rect width="${W}" height="${H}" fill="url(#${id}bg)"/>`;
  // sunburst behind the screen
  const sbx = W / 2, sby = 210;
  for (let k = 0; k < 40; k += 2) { const a1 = (k * Math.PI * 2) / 40, a2 = ((k + 1) * Math.PI * 2) / 40; s += `<path d="M${sbx} ${sby} L${sbx + Math.cos(a1) * 1400} ${sby + Math.sin(a1) * 1400} L${sbx + Math.cos(a2) * 1400} ${sby + Math.sin(a2) * 1400} Z" fill="${P.gold}" opacity=".045"/>`; }
  // spotlights
  s += `<path d="M120 -10 L200 -10 L760 ${H} L360 ${H} Z" fill="url(#${id}spot)"/><path d="M${W - 120} -10 L${W - 200} -10 L${W - 760} ${H} L${W - 360} ${H} Z" fill="url(#${id}spot)"/>`;
  // screen + caption
  const sx = 300, sw = W - 600, sy = 124, sh = one ? 270 : 232;
  s += decoScreen(sx, sy, sw, sh, id);
  const cy = sy + (one ? 62 : 52);
  s += T(W / 2, cy, 'SIDELIT REMEMBERS…', { font: BODY, w: 800, size: 19, fill: '#9a6414', anchor: 'middle', ls: 7 });
  s += T(W / 2, cy + (one ? 74 : 64), INFO.room, { font: TITLE, w: 800, size: one ? 74 : 62, fill: P.ink, anchor: 'middle', ls: -1 });
  const ry = cy + (one ? 100 : 86);
  s += `<line x1="${W / 2 - 220}" y1="${ry}" x2="${W / 2 - 14}" y2="${ry}" stroke="${P.gold}" stroke-width="2"/><line x1="${W / 2 + 14}" y1="${ry}" x2="${W / 2 + 220}" y2="${ry}" stroke="${P.gold}" stroke-width="2"/><rect x="${W / 2 - 6}" y="${ry - 6}" width="12" height="12" transform="rotate(45 ${W / 2} ${ry})" fill="${P.gold}"/>`;
  s += T(W / 2, ry + (one ? 42 : 36), `${INFO.date} · ${INFO.together}`, { font: SERIF, italic: true, w: 500, size: one ? 29 : 26, fill: '#3a1a22', anchor: 'middle' });
  s += T(W / 2, ry + (one ? 78 : 66), INFO.watched, { font: BODY, w: 600, size: one ? 21 : 19, fill: '#6b4a3a', anchor: 'middle' });
  s += valance(id) + drape('l', id) + drape('r', id);
  // seats
  const ppl = PEOPLE.slice(0, m);
  const bottom = H - 22, avail = W - 640;
  const frontN = rows[rows.length - 1];
  const wF = Math.min(one ? 250 : 200, avail / frontN - 22, one ? (bottom - (sy + sh + 50)) / 1.25 : 999), wB = wF * 0.82;
  let k = 0;
  const row = (cnt, w, topY, letter) => { let r = ''; const gap = w * 0.1, tot = cnt * w + (cnt - 1) * gap, x0 = W / 2 - tot / 2 + w / 2; for (let j = 0; j < cnt; j++) { r += seat(ppl[k], k, x0 + j * (w + gap), topY, w, id, letter, j + 1); k++; } return r; };
  const fTop = bottom - wF * 1.25;
  if (one) s += row(rows[0], wF, fTop, 'A');
  else { s += row(rows[0], wB, fTop - wB * 1.22, 'B'); s += row(rows[1], wF, fTop, 'A'); }
  s += ticket(36, H - 168, -5);
  s += popcorn(W - 250, H - 150, 1.05) + glowbeam(W - 175, H - 228, 2.1, 'happy');
  return s;
}
// =====================================================================================
// Design 2 · Lantern night: paper lanterns rising over a sleeping town; Glowbeam on the roof holds every string.
// =====================================================================================
const LSLOTS = {
  1: [[800, 380, 160]],
  2: [[600, 400, 150], [1010, 370, 150]],
  3: [[480, 430, 128], [800, 320, 134], [1120, 430, 128]],
  4: [[380, 440, 112], [660, 320, 116], [940, 320, 116], [1220, 440, 112]],
  5: [[300, 450, 100], [540, 320, 102], [780, 450, 104], [1020, 320, 102], [1260, 450, 100]],
  6: [[260, 460, 92], [480, 320, 94], [700, 460, 96], [920, 300, 94], [1140, 460, 96], [1350, 350, 90]],
  7: [[230, 470, 84], [420, 320, 84], [610, 470, 86], [800, 310, 86], [990, 470, 86], [1180, 320, 84], [1370, 470, 82]],
  8: [[200, 470, 76], [372, 320, 76], [544, 470, 76], [716, 310, 78], [888, 470, 78], [1060, 310, 76], [1232, 470, 76], [1400, 340, 74]],
};
function lanternSlots(m) {
  if (LSLOTS[m]) return LSLOTS[m];
  const top = Math.ceil(m / 2), bot = m - top, r = m <= 10 ? 74 : 64, out = [];
  for (let j = 0; j < top; j++) out.push([250 + (j * 1100) / (top - 1), 290 + (j % 2 ? -24 : 0), r]);
  const step = 1100 / (top - 1);
  for (let j = 0; j < bot; j++) out.push([250 + step / 2 + j * step, 570 + (j % 2 ? 20 : 0), r]);
  return out;
}
function lantern(p, i, x, y, r, id) {
  const rx = r * 1.13, ry = r * 1.2, cid = `${id}l${i}`;
  let s = `<circle cx="${x}" cy="${y}" r="${r * 2}" fill="url(#${id}halo)"/>`;
  // caps
  s += `<rect x="${x - r * 0.5}" y="${y - ry - r * 0.1}" width="${r}" height="${r * 0.2}" rx="${r * 0.05}" fill="#3a2410" stroke="#e9b949" stroke-width="2"/>`;
  s += `<rect x="${x - r * 0.42}" y="${y + ry - r * 0.1}" width="${r * 0.84}" height="${r * 0.18}" rx="${r * 0.05}" fill="#3a2410" stroke="#e9b949" stroke-width="2"/>`;
  s += `<line x1="${x}" y1="${y - ry - r * 0.1}" x2="${x}" y2="${y - ry - r * 0.32}" stroke="#3a2410" stroke-width="3"/><circle cx="${x}" cy="${y - ry - r * 0.36}" r="${r * 0.06}" fill="none" stroke="#e9b949" stroke-width="2"/>`;
  // paper body with ribs
  s += `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${id}paper)"/>`;
  for (const k of [0.35, 0.7]) s += `<ellipse cx="${x}" cy="${y}" rx="${rx * k}" ry="${ry}" fill="none" stroke="#b3561a" stroke-opacity=".35" stroke-width="2"/>`;
  for (const k of [-0.6, -0.3, 0.3, 0.6]) { const yy = y + ry * k, hw = rx * Math.sqrt(1 - k * k); s += `<line x1="${x - hw}" y1="${yy}" x2="${x + hw}" y2="${yy}" stroke="#b3561a" stroke-opacity=".22" stroke-width="1.5"/>`; }
  // the window with the face
  s += `<defs><clipPath id="${cid}"><circle cx="${x}" cy="${y}" r="${r * 0.86}"/></clipPath></defs><g clip-path="url(#${cid})">${person(p, i, x - r * 0.86, y - r * 0.86, r * 1.72, r * 1.72, { avBg: '#2a1a3e' })}<circle cx="${x}" cy="${y}" r="${r * 0.86}" fill="url(#${id}warm)"/></g>`;
  s += `<circle cx="${x}" cy="${y}" r="${r * 0.86}" fill="none" stroke="#fff3d6" stroke-width="${Math.max(3, r * 0.05)}"/>`;
  s += `<path d="M${x - rx * 0.72} ${y - ry * 0.55} Q${x - rx * 0.5} ${y - ry * 0.9} ${x - rx * 0.1} ${y - ry * 0.95}" stroke="#fff" stroke-opacity=".45" stroke-width="${r * 0.05}" fill="none" stroke-linecap="round"/>`;
  // tassel + name tag
  const ty = y + ry + r * 0.08;
  s += `<line x1="${x}" y1="${ty}" x2="${x}" y2="${ty + r * 0.18}" stroke="#c8243c" stroke-width="2.5"/>`;
  const tw = Math.max(r * 0.8, p.n.length * r * 0.15 + r * 0.42), th = r * 0.28, tx = x - tw / 2, tY = ty + r * 0.18;
  s += `<path d="M${tx + th * 0.35} ${tY} H${tx + tw - th * 0.35} L${tx + tw} ${tY + th * 0.35} V${tY + th} H${tx} V${tY + th * 0.35} Z" fill="#fff3d6" stroke="#c28a2a" stroke-width="1.5"/>`;
  s += T(x, tY + th * 0.78, p.n, { font: TITLE, w: 800, size: th * 0.62, fill: '#3a1a10', anchor: 'middle' });
  return s;
}
function town(id) {
  let back = `M0 ${H - 150}`, k = 0;
  for (let x = 0; x <= W; x += 80) { const h = 120 + rnd(x) * 70; back += ` L${x} ${H - h} L${x + 40} ${H - h - 30} L${x + 80} ${H - h}`; k++; }
  back += ` L${W} ${H} L0 ${H} Z`;
  let s = `<path d="${back}" fill="#2a1f52" opacity=".9"/>`;
  // front houses
  let x = -20, i = 0;
  while (x < W + 20) {
    const w = 90 + rnd(i * 7) * 90, h = 70 + rnd(i * 11) * 70, base = H, top = base - h;
    const centre = x < W / 2 + 40 && x + w > W / 2 - 40;
    const hh = centre ? 120 : h, tp = base - hh;
    s += `<rect x="${x}" y="${tp}" width="${w}" height="${hh}" fill="#151033"/>`;
    if (!centre) s += `<path d="M${x - 6} ${tp} L${x + w / 2} ${tp - 34 - rnd(i) * 20} L${x + w + 6} ${tp} Z" fill="#151033"/>`;
    if (!centre && rnd(i * 3) > 0.5) s += `<rect x="${x + w * 0.7}" y="${tp - 40}" width="14" height="36" fill="#151033"/>`;
    for (let wy = tp + 18; wy < base - 24; wy += 34) for (let wx = x + 14; wx < x + w - 24; wx += 30) { if (rnd(wx * 3 + wy) > 0.55) s += `<rect x="${wx}" y="${wy}" width="14" height="18" rx="2" fill="#ffc65a" opacity="${0.55 + rnd(wx + wy) * 0.4}"/>`; }
    x += w + 6; i++;
  }
  return s;
}
function lanterns(n) {
  const id = uid(), m = Math.min(n, 12);
  let s = `<defs>
    <linearGradient id="${id}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b0a2a"/><stop offset=".5" stop-color="#1f1650"/><stop offset=".82" stop-color="#46265e"/><stop offset="1" stop-color="#7a3a55"/></linearGradient>
    <radialGradient id="${id}halo"><stop offset=".35" stop-color="#ffb84d" stop-opacity=".42"/><stop offset="1" stop-color="#ffb84d" stop-opacity="0"/></radialGradient>
    <radialGradient id="${id}paper" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#ffe7a8"/><stop offset=".6" stop-color="#ffb24d"/><stop offset="1" stop-color="#e5662a"/></radialGradient>
    <radialGradient id="${id}warm" cx=".5" cy=".5" r=".5"><stop offset=".6" stop-color="#ffb060" stop-opacity="0"/><stop offset="1" stop-color="#ffb060" stop-opacity=".35"/></radialGradient>
    <radialGradient id="${id}moon" cx=".5" cy=".5" r=".5"><stop offset=".25" stop-color="#fff3d6" stop-opacity=".5"/><stop offset="1" stop-color="#fff3d6" stop-opacity="0"/></radialGradient>
  </defs><rect width="${W}" height="${H}" fill="url(#${id}sky)"/>`;
  s += `<ellipse cx="${W * 0.55}" cy="${H * 0.3}" rx="${W * 0.7}" ry="90" transform="rotate(-14 ${W * 0.55} ${H * 0.3})" fill="#c9b8ff" opacity=".06"/>`;
  for (let i = 0; i < 150; i++) s += `<circle cx="${rnd(i) * W}" cy="${rnd(i + 500) * H * 0.7}" r="${0.6 + rnd(i + 900) * 1.4}" fill="#fff3d6" opacity="${0.25 + rnd(i + 77) * 0.6}"/>`;
  for (let i = 0; i < 9; i++) { const x = rnd(i + 3000) * W, y = rnd(i + 3100) * H * 0.55, r = 5 + rnd(i + 3200) * 6; s += `<path d="M${x} ${y - r} Q${x} ${y} ${x + r} ${y} Q${x} ${y} ${x} ${y + r} Q${x} ${y} ${x - r} ${y} Q${x} ${y} ${x} ${y - r} Z" fill="#fff3d6" opacity=".85"/>`; }
  // moon
  s += `<circle cx="1420" cy="120" r="150" fill="url(#${id}moon)"/><circle cx="1420" cy="120" r="58" fill="#fff3d6"/><circle cx="1402" cy="108" r="10" fill="#e8d6ad" opacity=".6"/><circle cx="1436" cy="138" r="7" fill="#e8d6ad" opacity=".6"/><circle cx="1440" cy="100" r="4" fill="#e8d6ad" opacity=".6"/>`;
  s += town(id);
  const gx = W / 2 - 74, gy = H - 220, hand = [W / 2 + 8, H - 160];
  const sl = lanternSlots(m), ppl = PEOPLE.slice(0, m);
  sl.forEach(([x, y, r]) => { const ty = y + r * 1.2 + r * 0.46; s += `<path d="M${x} ${ty + r * 0.3} Q${(x + hand[0]) / 2 + (x < hand[0] ? -40 : 40)} ${(ty + hand[1]) / 2 + 50} ${hand[0]} ${hand[1]}" stroke="#ffd98a" stroke-opacity=".55" stroke-width="2" fill="none"/>`; });
  sl.forEach(([x, y, r], i) => { s += lantern(ppl[i], i, x, y, r, id); });
  s += glowbeam(gx, gy, 2.3, 'happy');
  // caption
  s += T(64, 92, INFO.room, { font: TITLE, w: 800, size: 60, fill: '#fff3d6', ls: -1 });
  s += T(66, 138, 'Sidelit remembers…', { font: SERIF, italic: true, w: 500, size: 32, fill: '#ffc65a' });
  // ribbon banner, bottom-left, over the roofs
  const bx = 40, by = H - 112, bw = 560, bh = 76;
  s += `<path d="M${bx - 26} ${by + 14} L${bx} ${by + 14} L${bx} ${by + bh + 8} L${bx - 26} ${by + bh + 8} L${bx - 14} ${by + bh / 2 + 11} Z" fill="#a81c30"/><path d="M${bx} ${by} H${bx + bw} V${by + bh} H${bx} Z" fill="#c8243c"/><path d="M${bx} ${by + bh} L${bx + 14} ${by + bh + 8} L${bx} ${by + bh + 8} Z" fill="#6e0f1e"/>`;
  s += T(bx + 22, by + 32, `${INFO.date} · ${INFO.together}`, { font: SERIF, italic: true, w: 500, size: 21, fill: '#fff3d6' });
  s += T(bx + 22, by + 60, INFO.watched, { font: BODY, w: 600, size: 17, fill: '#ffe3c0' });
  s += stamp(W - 40, H - 30, 30) + brand(W - 196, H - 104, 0.6, '#fff3d6');
  return s;
}
// =====================================================================================
// Design 3 · Scrapbook: instant photos taped into a paper album page, names written underneath, a Sidelit ticket
// and a Glowbeam sticker.
// =====================================================================================
const TAPES = [['#ffc65a', '#f2a93b'], ['#5fb3a8', '#3f8f86'], ['#f2a0b0', '#e07f94'], ['#b9a6ff', '#9a85ee']];
function tape(cx, cy, w, rot, i, id) {
  const [a, b] = TAPES[i % TAPES.length], h = w * 0.3;
  let s = `<g transform="rotate(${rot} ${cx} ${cy})" opacity=".82"><path d="M${cx - w / 2} ${cy - h / 2} L${cx + w / 2} ${cy - h / 2} L${cx + w / 2 - 4} ${cy - h / 4} L${cx + w / 2} ${cy} L${cx + w / 2 - 4} ${cy + h / 4} L${cx + w / 2} ${cy + h / 2} L${cx - w / 2} ${cy + h / 2} L${cx - w / 2 + 4} ${cy + h / 4} L${cx - w / 2} ${cy} L${cx - w / 2 + 4} ${cy - h / 4} Z" fill="${a}"/>`;
  for (let k = -w / 2 + 6; k < w / 2 - 6; k += 14) s += `<line x1="${cx + k}" y1="${cy - h / 2}" x2="${cx + k + 8}" y2="${cy + h / 2}" stroke="${b}" stroke-width="4" opacity=".6"/>`;
  return s + '</g>';
}
function polaroid(p, i, cx, cy, w, rot, id) {
  const m = w * 0.06, ph = w - 2 * m, h = w * 1.2, x = cx - w / 2, y = cy - h / 2, cid = `${id}q${i}`;
  let s = `<g transform="rotate(${rot} ${cx} ${cy})"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="#fdfbf6" filter="url(#${id}sh)"/>`;
  s += `<defs><clipPath id="${cid}"><rect x="${x + m}" y="${y + m}" width="${ph}" height="${ph}"/></clipPath></defs><g clip-path="url(#${cid})">${person(p, i, x + m, y + m, ph, ph, { avBg: '#2a2140' })}<rect x="${x + m}" y="${y + m}" width="${ph}" height="${ph}" fill="#ffcf8a" opacity=".1"/><rect x="${x + m}" y="${y + m}" width="${ph}" height="${ph}" fill="url(#${id}vig)"/></g>`;
  s += `<rect x="${x + m}" y="${y + m}" width="${ph}" height="${ph}" fill="none" stroke="#000" stroke-opacity=".12"/>`;
  s += T(cx, y + m + ph + (h - m - ph) * 0.66, p.n, { font: SERIF, italic: true, w: 600, size: w * 0.12, fill: '#2a2140', anchor: 'middle' });
  s += '</g>';
  s += tape(cx + (rnd(i + 70) - 0.5) * w * 0.3, y + 4, w * 0.42, rot + (rnd(i + 90) - 0.5) * 24, i, id);
  return s;
}
function doodleStar(x, y, r, c) { let d = ''; for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? r * 0.45 : r; d += `${k ? 'L' : 'M'}${x + Math.cos(a) * rr} ${y + Math.sin(a) * rr} `; } return `<path d="${d}Z" fill="none" stroke="${c}" stroke-width="2.4" stroke-linejoin="round"/>`; }
function nightTicket(x, y, rot) {
  const w = 410, h = 150;
  let s = `<g transform="rotate(${rot} ${x + w / 2} ${y + h / 2})"><path d="M${x} ${y} H${x + w} V${y + h / 2 - 13} A13 13 0 0 0 ${x + w} ${y + h / 2 + 13} V${y + h} H${x} V${y + h / 2 + 13} A13 13 0 0 0 ${x} ${y + h / 2 - 13} Z" fill="#1d1446" stroke="#e9b949" stroke-width="2.5"/>`;
  s += `<rect x="${x + 10}" y="${y + 10}" width="${w * 0.74 - 20}" height="${h - 20}" fill="none" stroke="#e9b949" stroke-width="1" opacity=".6"/><line x1="${x + w * 0.74}" y1="${y + 10}" x2="${x + w * 0.74}" y2="${y + h - 10}" stroke="#e9b949" stroke-width="2" stroke-dasharray="5 5"/>`;
  s += T(x + 24, y + 42, 'ADMIT ALL', { font: TITLE, w: 800, size: 30, fill: '#ffc65a' });
  s += T(x + 25, y + 72, INFO.together, { font: SERIF, italic: true, w: 500, size: 20, fill: '#fff3d6' });
  s += T(x + 25, y + 98, '“Cats vs. Cucumbers, Part 2” + 3', { font: BODY, w: 600, size: 14, fill: '#d8cff5' });
  s += stamp(x + 25, y + 130, 22, 'start');
  s += logo(x + w * 0.79, y + h / 2 - 26, 0.8);
  return s + '</g>';
}
function scrapbook(n) {
  const id = uid(), m = Math.min(n, 12);
  let s = `<defs>
    <radialGradient id="${id}pap" cx=".5" cy=".45" r=".8"><stop offset="0" stop-color="#f3e8d2"/><stop offset=".75" stop-color="#e6d5b3"/><stop offset="1" stop-color="#cdb68c"/></radialGradient>
    <radialGradient id="${id}vig" cx=".5" cy=".45" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></radialGradient>
    <filter id="${id}sh" x="-15%" y="-15%" width="130%" height="135%"><feDropShadow dx="2" dy="8" stdDeviation="7" flood-color="#4a3418" flood-opacity=".35"/></filter>
  </defs><rect width="${W}" height="${H}" fill="url(#${id}pap)"/>`;
  for (let i = 0; i < 500; i++) s += `<circle cx="${rnd(i + 11) * W}" cy="${rnd(i + 611) * H}" r="${0.6 + rnd(i + 1211) * 1.2}" fill="#6b4f2a" opacity="${0.05 + rnd(i + 1811) * 0.08}"/>`;
  for (let i = 0; i < 40; i++) { const x = rnd(i + 2400) * W, y = rnd(i + 2500) * H, a = rnd(i + 2600) * 6.28; s += `<line x1="${x}" y1="${y}" x2="${x + Math.cos(a) * 18}" y2="${y + Math.sin(a) * 18}" stroke="#8a6a3a" stroke-width="1" opacity=".18"/>`; }
  // title label: torn paper
  let torn = 'M50 34 L640 28 L646 150';
  for (let x = 640; x > 50; x -= 18) torn += ` L${x - 9} ${150 + (rnd(x) - 0.5) * 10} L${x - 18} ${148 + (rnd(x + 1) - 0.5) * 10}`;
  torn += ' Z';
  s += `<g transform="rotate(-1.6 340 90)"><path d="${torn}" fill="#fffdf7" filter="url(#${id}sh)"/>`;
  s += T(78, 94, INFO.room, { font: TITLE, w: 800, size: 54, fill: '#1d1530', ls: -1 });
  s += T(80, 132, `Sidelit remembers… ${INFO.date}`, { font: SERIF, italic: true, w: 500, size: 23, fill: '#0f6b6b' });
  s += '</g>' + tape(70, 40, 110, -28, 0, id);
  s += nightTicket(W - 466, 36, 3);
  // polaroids
  const rows = m <= 4 ? [m] : [Math.ceil(m / 2), Math.floor(m / 2)];
  const one = rows.length === 1;
  const wP = one ? Math.min(330, 1300 / m - 30) : Math.min(255, 1340 / rows[0] - 34);
  let k = 0;
  rows.forEach((cnt, ri) => {
    const step = wP + (one ? 46 : 60), tot = (cnt - 1) * step;
    const cy = one ? 545 : ri ? 668 : 392, shift = one ? 0 : (ri ? 1 : -1) * (cnt >= 5 ? 40 : 70);
    for (let j = 0; j < cnt; j++) { const cx = W / 2 - tot / 2 + j * step + shift, rot = (rnd(k + 5) - 0.5) * 9; s += polaroid(PEOPLE[k], k, cx, cy + (rnd(k + 33) - 0.5) * 24, wP, rot, id); k++; }
  });
  // doodles in teal ink
  s += doodleStar(W - 372, H - 30, 12, '#0f6b6b') + doodleStar(W - 120, H - 50, 10, '#c8243c');
  s += `<path d="M${W - 340} ${H - 52} q 20 -26 50 -6 q 22 14 50 -8" stroke="#0f6b6b" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  s += T(W - 150, H - 30, 'best night ♥', { font: SERIF, italic: true, w: 600, size: 22, fill: '#0f6b6b', anchor: 'end' });
  s += glowbeam(664, 34, 1.7, 'happy', { sticker: true, rot: -8 });
  return s;
}
// ---------- sheets ----------
const svgDoc = (w, h, body, title) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><title>${esc(title)}</title>${body}</svg>\n`;
const nest = (x, y, w, h, body) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${W} ${H}">${body}</svg>`;
const S = { bg: '#0b0d1f', tx: '#f1eefc', mu: '#b9b4d8', gold: '#ffc65a', card: '#15183a', bd: '#2c3170' };
const label = (x, y, s, size = 22, fill = S.tx, w = 700) => T(x, y, s, { font: BODY, w, size, fill });
const write = (f, s) => fs.writeFileSync(path.join(HERE, f), s);
const DESIGNS = [['1-premiere', 'Premiere', premiere], ['2-lantern-night', 'Lantern night', lanterns], ['3-scrapbook', 'Scrapbook', scrapbook]];

for (const [slug, name, fn] of DESIGNS) {
  write(`${slug}.svg`, svgDoc(W, H, fn(6), `${name}: 6 people`));
  const tw = 800, th = 450, pad = 30, sw = 2 * tw + 3 * pad, sh = 2 * (th + 50) + 80;
  let body = `<rect width="${sw}" height="${sh}" fill="${S.bg}"/>` + label(pad, 48, `${name}: 2, 4, 6 and 10 people`, 30);
  [2, 4, 6, 10].forEach((c, i) => { const x = pad + (i % 2) * (tw + pad), y = 76 + Math.floor(i / 2) * (th + 50); body += label(x, y + 24, `${c} people`, 20, S.gold) + nest(x, y + 34, tw, th, fn(c)); });
  write(`${slug}-layouts.svg`, svgDoc(sw, sh, body, `${name}: layouts`));
}

// The picker card used in the flow and the phone sheet.
function pickerCard(x, y, w, sel = 0, me = 0, secs = 10) {
  const tw0 = (w - 60) / 3, h = 52 + tw0 * 0.5625 + 36 + 54;
  let p = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="${S.card}" stroke="${S.gold}" stroke-width="2"/>`;
  p += T(x + w / 2, y + 36, `📸 Group photo in ${secs} s`, { font: TITLE, w: 800, size: 22, fill: '#fff3d6', anchor: 'middle' });
  const tw = (w - 60) / 3, th = tw * 0.5625;
  DESIGNS.forEach(([, n, fn], i) => { const tx = x + 15 + i * (tw + 15), ty = y + 52; p += `<rect x="${tx - 3}" y="${ty - 3}" width="${tw + 6}" height="${th + 6}" rx="6" fill="none" stroke="${i === sel ? S.gold : S.bd}" stroke-width="${i === sel ? 3 : 1.5}"/>` + nest(tx, ty, tw, th, fn(4)) + T(tx + tw / 2, ty + th + 20, (i === sel ? '✓ ' : '') + n, { font: BODY, w: 700, size: 13, fill: i === sel ? S.gold : S.mu, anchor: 'middle' }); });
  const by = y + 52 + th + 36, bw = (w - 50) / 3;
  ['📷 Camera', '🙂 Avatar', '🚫 Not me'].forEach((l, i) => { const bx = x + 15 + i * (bw + 10); p += `<rect x="${bx}" y="${by}" width="${bw}" height="40" rx="10" fill="${i === me ? S.gold : '#1d2150'}" stroke="${i === me ? S.gold : S.bd}"/>` + T(bx + bw / 2, by + 26, l, { font: BODY, w: 700, size: 14, fill: i === me ? '#140d33' : S.tx, anchor: 'middle' }); });
  return { svg: p, h: by + 40 + 14 - y };
}

// Flow storyboard.
{
  const tw = 640, th = 360, pad = 30, sw = 2 * tw + 3 * pad, sh = 2 * (th + 150) + 90;
  let body = `<rect width="${sw}" height="${sh}" fill="${S.bg}"/>` + label(pad, 48, 'Flow: the closing scene of the recap show', 30);
  const panel = (i, title, lines, inner) => { const x = pad + (i % 2) * (tw + pad), y = 80 + Math.floor(i / 2) * (th + 150); let p = `<circle cx="${x + 14}" cy="${y + 8}" r="14" fill="${S.gold}"/>` + T(x + 14, y + 14, String(i + 1), { font: BODY, w: 800, size: 16, fill: '#140d33', anchor: 'middle' }) + label(x + 38, y + 15, title, 20); p += `<g transform="translate(${x} ${y + 30})">${inner(tw, th)}</g>`; lines.forEach((l, j) => { p += label(x, y + 30 + th + 28 + j * 24, l, 16, S.mu, 500); }); return p; };
  const ready = (w, h) => { const c = pickerCard(w / 2 - 250, 0, 500, 0, 0); return nest(0, 0, w, h, premiere(4)) + `<rect width="${w}" height="${h}" fill="#08061a" opacity=".6"/>` + `<g transform="translate(0 ${(h - c.h) / 2})">${c.svg}</g>`; };
  const count = (w, h) => nest(0, 0, w, h, lanterns(4)) + `<rect width="${w}" height="${h}" fill="#08061a" opacity=".3"/><circle cx="${w / 2}" cy="${h / 2}" r="84" fill="#08061a" opacity=".6"/><circle cx="${w / 2}" cy="${h / 2}" r="84" fill="none" stroke="${S.gold}" stroke-width="6" stroke-dasharray="352 528" transform="rotate(-90 ${w / 2} ${h / 2})"/>` + T(w / 2, h / 2 + 40, '3', { font: TITLE, w: 800, size: 116, fill: S.gold, anchor: 'middle' }) + `<rect x="${w / 2 - 150}" y="14" width="300" height="34" rx="17" fill="#08061a" opacity=".85"/>` + T(w / 2, 37, 'Smile! Cameras stay live', { font: BODY, w: 700, size: 16, fill: '#fff3d6', anchor: 'middle' });
  const flash = (w, h) => nest(0, 0, w, h, scrapbook(4)) + `<rect width="${w}" height="${h}" fill="#fff" opacity=".8"/>` + T(w / 2, h / 2 + 14, 'click ✨', { font: TITLE, w: 800, size: 44, fill: '#ff8f3a', anchor: 'middle' });
  const done = (w, h) => {
    const pw = w * 0.6, ph = pw * 0.5625, px = (w - pw) / 2;
    let p = `<rect width="${w}" height="${h}" fill="#0b0d1f"/><g transform="rotate(-2 ${w / 2} ${ph / 2 + 20})"><rect x="${px - 10}" y="6" width="${pw + 20}" height="${ph + 20}" rx="4" fill="#fff7e6"/>` + nest(px, 16, pw, ph, premiere(4)) + '</g>';
    const cy = ph + 40;
    DESIGNS.forEach(([, n], i) => { const cx = w / 2 - 210 + i * 140; p += `<rect x="${cx}" y="${cy}" width="130" height="30" rx="15" fill="${i === 0 ? S.gold : '#1d2150'}" stroke="${i === 0 ? S.gold : S.bd}"/>` + T(cx + 65, cy + 20, n, { font: BODY, w: 700, size: 13, fill: i === 0 ? '#140d33' : S.tx, anchor: 'middle' }); });
    const by = h - 50;
    [['⬇ Save photo', 150, true], ['↻ One more', 130], ['▶ Back to the video', 180]].reduce((bx, [l, bw, pri]) => { p += `<rect x="${bx}" y="${by}" width="${bw}" height="42" rx="10" fill="${pri ? S.gold : '#1d2150'}" stroke="${pri ? S.gold : S.bd}"/>` + T(bx + bw / 2, by + 27, l, { font: BODY, w: 800, size: 15, fill: pri ? '#140d33' : S.tx, anchor: 'middle' }); return bx + bw + 12; }, w / 2 - 242);
    return p;
  };
  body += panel(0, 'Get ready (10 s): pick a design and how you appear', ['Each person picks the design of their own copy; the last pick is remembered.', 'Default: 📷 only if your camera is already on for the room, else 🙂 avatar.', '🚫 Not me: no picture and no name of you, in anyone’s copy.'], ready);
  body += panel(1, '3 · 2 · 1 for everyone, on the server clock', ['The same moment in every browser (ServerClock); cameras stay live.', 'The countdown is read aloud (aria-live); Glowbeam says “wow”.', '“✕ Close for me” works at every step; the video stays paused.'], count);
  body += panel(2, 'Click: one soft flash and a shutter sound', ['Each browser keeps the frames it shows at that moment, in memory only.', 'Reduced motion: no flash, a short fade. Sound only with room sounds on.', 'A camera this browser does not show (hidden, no frame) becomes the avatar.'], flash);
  body += panel(3, 'The keepsake: switch design, save, or one more', ['The design chips redraw the same moment in another design.', '⬇ Save photo = a 1920 × 1080 PNG; phones may also get ↗ Share.', '↻ One more (anyone, up to 3 per show). Nothing is kept after the show.'], done);
  write('flow.svg', svgDoc(sw, sh, body, 'Group photo flow'));
}

// Phone: the three designs upright (6 people) and one sideways (10 people).
{
  const sw = 1900, sh = 1000;
  let body = `<rect width="${sw}" height="${sh}" fill="${S.bg}"/>` + label(30, 48, 'Phone: upright, the photo in the video’s place (one per design, 6 people) · sideways, 10 people', 28);
  DESIGNS.forEach(([, name, fn], i) => {
    const px = 30 + i * 400, py = 84, pw = 370, ph = 780;
    body += `<rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="44" fill="#000" stroke="${S.bd}" stroke-width="4"/><rect x="${px + 12}" y="${py + 12}" width="${pw - 24}" height="${ph - 24}" rx="34" fill="#0e1029"/>`;
    body += logo(px + 30, py + 30, 0.42) + T(px + 66, py + 52, INFO.room, { font: TITLE, w: 800, size: 17, fill: '#fff3d6' });
    const vw = pw - 24, vh = vw * 0.5625;
    body += nest(px + 12, py + 74, vw, vh, fn(6));
    if (i === 0) {
      const c = pickerCard(px + 22, py + 74 + vh + 16, pw - 44, 0, 1, 7);
      body += c.svg;
      body += `<rect x="${px + 22}" y="${py + 74 + vh + 16 + c.h + 10}" width="${pw - 44}" height="${ph - vh - c.h - 140}" rx="14" fill="${S.card}" stroke="${S.bd}"/>` + T(px + 38, py + 74 + vh + c.h + 58, 'Chat stays here', { font: BODY, w: 600, size: 14, fill: S.mu });
    } else {
      const by = py + 74 + vh + 18;
      body += `<rect x="${px + 22}" y="${by}" width="${pw - 44}" height="46" rx="12" fill="${S.gold}"/>` + T(px + pw / 2, by + 30, '⬇ Save photo', { font: BODY, w: 800, size: 16, fill: '#140d33', anchor: 'middle' });
      body += `<rect x="${px + 22}" y="${by + 56}" width="${(pw - 54) / 2}" height="42" rx="12" fill="#1d2150" stroke="${S.bd}"/>` + T(px + 22 + (pw - 54) / 4, by + 83, '↗ Share', { font: BODY, w: 700, size: 15, fill: S.tx, anchor: 'middle' });
      body += `<rect x="${px + 32 + (pw - 54) / 2}" y="${by + 56}" width="${(pw - 54) / 2}" height="42" rx="12" fill="#1d2150" stroke="${S.bd}"/>` + T(px + 32 + (pw - 54) * 0.75, by + 83, '↻ One more', { font: BODY, w: 700, size: 15, fill: S.tx, anchor: 'middle' });
      body += `<rect x="${px + 22}" y="${by + 110}" width="${pw - 44}" height="${ph - vh - 226}" rx="14" fill="${S.card}" stroke="${S.bd}"/>` + T(px + 38, by + 140, 'Chat stays here', { font: BODY, w: 600, size: 14, fill: S.mu });
    }
    body += label(px + 10, py + ph + 36, name + (i === 0 ? ' · get ready' : ' · keepsake'), 18, S.gold);
  });
  const lx = 1240, ly = 260, lw = 630, lh = 320, iw = lw - 70, ih = iw * 0.5625;
  body += `<rect x="${lx}" y="${ly}" width="${lw}" height="${lh}" rx="40" fill="#000" stroke="${S.bd}" stroke-width="4"/>` + nest(lx + 35, ly + (lh - ih) / 2, iw, ih, premiere(10));
  body += label(lx, ly + lh + 36, 'Sideways: fills the screen like a video. During get ready the picker', 16, S.mu, 500) + label(lx, ly + lh + 58, 'is a bottom sheet; after the click ⬇ sits in the corner.', 16, S.mu, 500);
  write('phone.svg', svgDoc(sw, sh, body, 'Phone views'));
}
console.log('svgs written to', HERE);
