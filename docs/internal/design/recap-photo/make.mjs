// Mock-up generator for card RC3 "Sidelit remembers: group photo" (Design, 22 Nov 2026).
// Run from the repo root:  node docs/internal/design/recap-photo/make.mjs
// Writes the SVGs next to this file; render.cjs turns them into PNGs with the site's own fonts.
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
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const T = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-family="${o.font ?? BODY}" font-size="${o.size ?? 24}" font-weight="${o.w ?? 600}" fill="${o.fill ?? '#fff'}"${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${o.italic ? ' font-style="italic"' : ''}${o.ls ? ` letter-spacing="${o.ls}"` : ''}${o.op ? ` opacity="${o.op}"` : ''}${o.extra ?? ''}>${esc(s)}</text>`;

// ---------- themes (from apps/web/src/themes.ts swatches + logo-sidelit.md tokens) ----------
const THEMES = {
  night: { name: 'Night', bg1: '#22174f', bg2: '#08061a', ac: '#ffc65a', ac2: '#ff8f3a', tx: '#fff3d6', mu: '#cfc6ef', seat: ['#7a1f2b', '#3d0d16'], screen: '#fff3d6', ink: '#140d33', light: false, card: '#fff7e6' },
  neon: { name: 'Neon', bg1: '#1a0b33', bg2: '#0a0618', ac: '#ff2bd6', ac2: '#2ee6ff', tx: '#ffffff', mu: '#d9c8ff', seat: ['#1b0f3a', '#0d0620'], screen: '#120a2a', ink: '#0a0618', light: false, neon: true, card: '#140b2c' },
  matinee: { name: 'Matinee (light)', bg1: '#f7f0e4', bg2: '#e8d8bc', ac: '#b03f1c', ac2: '#d98a2b', tx: '#2a1a12', mu: '#6b4f3f', seat: ['#b03f1c', '#7c2410'], screen: '#fffaf0', ink: '#2a1a12', light: true, card: '#fffaf0' },
};

// ---------- people (placeholder names, English; CLAUDE.md §3) ----------
const PEOPLE = [
  { n: 'Alex', k: 'cam' }, { n: 'Sam', k: 'cam' }, { n: 'Lee', k: 'av', av: 'chef' }, { n: 'Maya', k: 'cam' },
  { n: 'Jo', k: 'av', av: 'astronaut' }, { n: 'Robin', k: 'cam' }, { n: 'Kai', k: 'av', av: 'fairy' }, { n: 'Noor', k: 'cam' },
  { n: 'Taylor', k: 'cam' }, { n: 'Max', k: 'av', av: 'ghost' }, { n: 'Rio', k: 'cam' }, { n: 'Ash', k: 'av', av: 'detective' },
  { n: 'Dana', k: 'cam' }, { n: 'Eli', k: 'cam' }, { n: 'Finn', k: 'av', av: 'captain' },
];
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
    const bg = th.light ? '#efe2c9' : th.neon ? '#1d0f3e' : '#1a1440';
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
  s += `<path d="M${cx - r * 0.35} ${cy + r * 0.42} Q${cx} ${cy + r * 0.72} ${cx + r * 0.35} ${cy + r * 0.42}" stroke="#1a1036" stroke-width="${r * 0.08}" fill="none" stroke-linecap="round"/>`;
  s += `<circle cx="${cx - r * 0.62}" cy="${cy + r * 0.32}" r="${r * 0.16}" fill="#ff6b8a" opacity=".3"/><circle cx="${cx + r * 0.62}" cy="${cy + r * 0.32}" r="${r * 0.16}" fill="#ff6b8a" opacity=".3"/>`;
  return s;
}

/** Glowbeam (mascot-n1). mood: smile | happy | wow */
function glowbeam(x, y, s, mood = 'happy', id = uid()) {
  const eyes = mood === 'happy'
    ? `<path d="M35.4 30.5 Q38 28 40.6 30.5 M44.4 30.5 Q47 28 49.6 30.5" stroke="#1a1036" stroke-width="1.8" fill="none" stroke-linecap="round"/>`
    : `<ellipse cx="38" cy="30" rx="2.8" ry="3.9" fill="#1a1036"/><ellipse cx="47" cy="30" rx="2.8" ry="3.9" fill="#1a1036"/><circle cx="37.2" cy="28.5" r=".84" fill="#fff" opacity=".9"/><circle cx="46.2" cy="28.5" r=".84" fill="#fff" opacity=".9"/>`;
  const mouth = mood === 'wow' ? '<ellipse cx="42.5" cy="39" rx="1.7" ry="2.1" fill="#1a1036"/>' : mood === 'happy' ? '<path d="M38.5 37.5 Q42.5 42 46.5 37.5" stroke="#1a1036" stroke-width="1.6" fill="none" stroke-linecap="round"/>' : '<path d="M39.5 38 Q42.5 40.4 45.5 38" stroke="#1a1036" stroke-width="1.6" fill="none" stroke-linecap="round"/>';
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs><linearGradient id="${id}f" gradientUnits="userSpaceOnUse" x1="4" y1="0" x2="60" y2="0"><stop offset="0" stop-color="#fff3d6"/><stop offset=".45" stop-color="#ffc65a"/><stop offset="1" stop-color="#ff9440"/></linearGradient><radialGradient id="${id}g" gradientUnits="userSpaceOnUse" cx="40" cy="32" r="23"><stop offset="0" stop-color="#ffc65a" stop-opacity=".45"/><stop offset="1" stop-color="#ffc65a" stop-opacity="0"/></radialGradient></defs><circle cx="40" cy="32" r="23" fill="url(#${id}g)"/><path d="M5 32 L28 17.5 A17 17 0 1 1 28 46.5 Z" fill="url(#${id}f)" stroke="url(#${id}f)" stroke-width="2" stroke-linejoin="round"/>${eyes}${mouth}</g>`;
}

/** D1 logo (simplified full drawing). */
function logo(x, y, s, id = uid()) {
  return `<g transform="translate(${x} ${y}) scale(${s})"><defs><linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#22174f"/><stop offset="1" stop-color="#08061a"/></linearGradient><linearGradient id="${id}c" gradientUnits="userSpaceOnUse" x1="29" y1="0" x2="64" y2="0"><stop offset="0" stop-color="#fff3d6"/><stop offset=".35" stop-color="#ffc65a" stop-opacity=".92"/><stop offset="1" stop-color="#ff8f3a" stop-opacity=".12"/></linearGradient><clipPath id="${id}k"><rect width="64" height="64" rx="16"/></clipPath></defs><g clip-path="url(#${id}k)"><rect width="64" height="64" fill="url(#${id}b)"/><path d="M29 27 L64 8 L64 56 L29 37 Z" fill="url(#${id}c)"/><path d="M12 20 L31 32 L12 44 Z" fill="#fff" stroke="#fff" stroke-width="4" stroke-linejoin="round"/><ellipse cx="44" cy="32" rx="2.6" ry="3.6" fill="#140d33"/><ellipse cx="53" cy="32" rx="2.6" ry="3.6" fill="#140d33"/></g></g>`;
}

/** The old-camera date stamp (orange seven-segment look), used by every concept. */
const stamp = (x, y, size = 30, anchor = 'end') => T(x, y, "’26 11 22", { font: STAMP, size, w: 700, fill: '#ff8a2a', anchor, ls: 2, extra: ' style="paint-order:stroke" stroke="#7a2a00" stroke-width="0.6"' }) ;

/** Footer brand mark: logo + "Sidelit". */
const brand = (x, y, th, s = 0.55) => logo(x, y, s) + T(x + 64 * s + 10, y + 64 * s * 0.68, 'Sidelit', { font: TITLE, w: 800, size: 64 * s * 0.62, fill: th.tx });

const INFO = { room: 'Friday Film Club', date: 'Saturday, 22 November 2026', together: '3 h 12 min together', watched: 'We watched: “Cats vs. Cucumbers, Part 2” and 3 more' };

function background(th, id) {
  let s = `<defs><linearGradient id="${id}bg" x1="0" y1="0" x2="0.6" y2="1"><stop offset="0" stop-color="${th.bg1}"/><stop offset="1" stop-color="${th.bg2}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${id}bg)"/>`;
  if (!th.light) for (let i = 0; i < 70; i++) { const x = (i * 397) % W, y = (i * 211) % (H * 0.75); s += `<circle cx="${x}" cy="${y}" r="${(i % 3) * 0.7 + 0.7}" fill="${th.neon ? (i % 2 ? th.ac2 : '#fff') : '#fff3d6'}" opacity="${0.25 + (i % 4) * 0.12}"/>`; }
  else for (let i = 0; i < 26; i++) { const x = (i * 433) % W, y = (i * 173) % H; s += `<circle cx="${x}" cy="${y}" r="${2 + (i % 3)}" fill="${th.ac2}" opacity=".18"/>`; }
  return s;
}
const neonFilter = (id, color) => `<filter id="${id}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5" result="b"/><feFlood flood-color="${color}" flood-opacity=".9"/><feComposite in2="b" operator="in" result="c"/><feMerge><feMergeNode in="c"/><feMergeNode in="c"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;

// =====================================================================================
// Concept A: "Front row": the room as a little cinema; everyone in a velvet seat, the caption on the screen.
// =====================================================================================
function rowsA(n) {
  const m = Math.min(n, 12);
  if (m <= 4) return [m];
  const front = Math.ceil(m / 2) > 6 ? 6 : Math.ceil(m / 2);
  return [m - front, front]; // back, front
}
function seatA(p, i, cx, top, w, th, id) {
  const h = w * 1.22, x = cx - w / 2;
  const sid = `${id}s${i}`;
  let s = `<defs><linearGradient id="${sid}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${th.seat[0]}"/><stop offset="1" stop-color="${th.seat[1]}"/></linearGradient><clipPath id="${sid}c"><path d="M${x + w * 0.11} ${top + w * 0.52} A${w * 0.39} ${w * 0.39} 0 0 1 ${x + w * 0.89} ${top + w * 0.52} L${x + w * 0.89} ${top + w * 0.9} Q${x + w * 0.89} ${top + w * 0.98} ${x + w * 0.81} ${top + w * 0.98} L${x + w * 0.19} ${top + w * 0.98} Q${x + w * 0.11} ${top + w * 0.98} ${x + w * 0.11} ${top + w * 0.9} Z"/></clipPath></defs>`;
  const back = `M${x} ${top + w * 0.5} A${w * 0.5} ${w * 0.5} 0 0 1 ${x + w} ${top + w * 0.5} L${x + w} ${top + h - w * 0.08} Q${x + w} ${top + h} ${x + w - w * 0.08} ${top + h} L${x + w * 0.08} ${top + h} Q${x} ${top + h} ${x} ${top + h - w * 0.08} Z`;
  if (th.neon) s += `<path d="${back}" fill="${th.seat[1]}" stroke="${i % 2 ? th.ac2 : th.ac}" stroke-width="${w * 0.025}" filter="url(#${id}n${i % 2 ? 2 : 1})"/>`;
  else s += `<path d="${back}" fill="url(#${sid}g)"/><path d="${back}" fill="none" stroke="${th.light ? '#5a1608' : '#ffc65a'}" stroke-opacity="${th.light ? 0.5 : 0.35}" stroke-width="${w * 0.015}"/>`;
  // tufted velvet lines
  if (!th.neon) for (let k = 1; k < 4; k++) s += `<line x1="${x + (w * k) / 4}" y1="${top + w * 1.02}" x2="${x + (w * k) / 4}" y2="${top + h - w * 0.05}" stroke="#000" stroke-opacity=".18" stroke-width="${w * 0.012}"/>`;
  s += `<g clip-path="url(#${sid}c)">${person(p, i, x + w * 0.11, top + w * 0.11, w * 0.78, w * 0.87, th)}</g>`;
  s += `<path d="M${x + w * 0.11} ${top + w * 0.52} A${w * 0.39} ${w * 0.39} 0 0 1 ${x + w * 0.89} ${top + w * 0.52} L${x + w * 0.89} ${top + w * 0.9} Q${x + w * 0.89} ${top + w * 0.98} ${x + w * 0.81} ${top + w * 0.98} L${x + w * 0.19} ${top + w * 0.98} Q${x + w * 0.11} ${top + w * 0.98} ${x + w * 0.11} ${top + w * 0.9} Z" fill="none" stroke="${th.neon ? '#fff' : th.light ? '#e9b949' : '#ffc65a'}" stroke-width="${w * 0.02}"/>`;
  // brass name plaque
  const pw = Math.max(w * 0.62, p.n.length * w * 0.075 + w * 0.2), ph = w * 0.15;
  s += `<rect x="${cx - pw / 2}" y="${top + w * 1.03}" width="${pw}" height="${ph}" rx="${ph * 0.3}" fill="${th.neon ? '#0a0618' : th.light ? '#fff3d6' : '#ffc65a'}" stroke="${th.neon ? (i % 2 ? th.ac2 : th.ac) : th.light ? '#b03f1c' : '#a86a12'}" stroke-width="${w * 0.008}"/>`;
  s += T(cx, top + w * 1.03 + ph * 0.72, p.n, { font: TITLE, w: 800, size: ph * 0.68, fill: th.neon ? '#fff' : th.light ? '#7c2410' : '#2a1606', anchor: 'middle' });
  return s;
}
export function conceptA(n, th, o = {}) {
  const id = uid();
  let s = background(th, id) + `<defs>${neonFilter(`${id}n1`, th.ac)}${neonFilter(`${id}n2`, th.ac2)}<radialGradient id="${id}sg" cx=".5" cy=".5" r=".6"><stop offset="0" stop-color="${th.ac}" stop-opacity=".35"/><stop offset="1" stop-color="${th.ac}" stop-opacity="0"/></radialGradient><linearGradient id="${id}cone" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fff3d6" stop-opacity="${th.light ? 0.0 : 0.0}"/><stop offset=".5" stop-color="#ffc65a" stop-opacity="${th.light ? 0.18 : 0.14}"/><stop offset="1" stop-color="#ffc65a" stop-opacity="0"/></linearGradient></defs>`;
  const rows = rowsA(n);
  const one = rows.length === 1;
  // the screen
  const sx = 230, sy = 40, sw = W - 460, sh = one ? 300 : 222;
  s += `<ellipse cx="${W / 2}" cy="${sy + sh / 2}" rx="${sw * 0.7}" ry="${sh}" fill="url(#${id}sg)"/>`;
  // projector light from Glowbeam at the back (top right) sweeping onto the screen: the logo's cone
  s += `<path d="M${W - 120} ${H - 140} L${sx + sw * 0.15} ${sy} L${sx + sw * 0.85} ${sy + sh} Z" fill="url(#${id}cone)"/>`;
  if (th.neon) s += `<rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="18" fill="${th.screen}" stroke="${th.ac2}" stroke-width="4" filter="url(#${id}n2)"/>`;
  else s += `<rect x="${sx}" y="${sy}" width="${sw}" height="${sh}" rx="18" fill="${th.screen}" stroke="${th.light ? '#b03f1c' : '#ffc65a'}" stroke-width="5"/>`;
  // curtains at the screen's sides
  const cur = th.neon ? th.ac : th.seat[0];
  s += `<path d="M${sx - 70} ${sy - 30} Q${sx - 20} ${sy + sh * 0.5} ${sx + 18} ${sy + sh + 30} L${sx - 70} ${sy + sh + 30} Z" fill="${cur}" opacity="${th.neon ? 0.35 : 0.9}"/><path d="M${sx + sw + 70} ${sy - 30} Q${sx + sw + 20} ${sy + sh * 0.5} ${sx + sw - 18} ${sy + sh + 30} L${sx + sw + 70} ${sy + sh + 30} Z" fill="${cur}" opacity="${th.neon ? 0.35 : 0.9}"/>`;
  const ink = th.neon ? '#fff' : th.ink, sub = th.neon ? th.ac2 : th.light ? '#b03f1c' : '#a3541a';
  const top = sy + (one ? 70 : 50);
  s += T(W / 2, top, 'SIDELIT REMEMBERS…', { font: BODY, w: 800, size: 22, fill: sub, anchor: 'middle', ls: 6 });
  s += T(W / 2, top + (one ? 78 : 60), o.room ?? INFO.room, { font: TITLE, w: 800, size: one ? 76 : 64, fill: ink, anchor: 'middle', extra: th.neon ? ` filter="url(#${id}n1)"` : '' });
  s += T(W / 2, top + (one ? 128 : 100), `${INFO.date} · ${INFO.together}`, { font: SERIF, italic: true, w: 500, size: 30, fill: ink, anchor: 'middle', op: 0.85 });
  s += T(W / 2, top + (one ? 172 : 136), INFO.watched, { font: BODY, w: 600, size: 22, fill: ink, anchor: 'middle', op: 0.65 });
  // seats
  const area = { top: sy + sh + (one ? 50 : 28), bottom: H - 24 };
  const ppl = PEOPLE.slice(0, Math.min(n, 12));
  let k = 0;
  const frontN = rows[rows.length - 1];
  const maxFront = Math.min((W - (one ? 520 : 440)) / frontN - 24, one ? (area.bottom - area.top - 20) / 1.22 : 236);
  const wF = Math.min(maxFront, one ? 300 : 236);
  const wB = wF * 0.8;
  const drawRow = (cnt, w, topY, shift) => { let r = ''; const gap = w * 0.12, tot = cnt * w + (cnt - 1) * gap; let x0 = W / 2 - tot / 2 + w / 2 + shift; for (let j = 0; j < cnt; j++) { r += seatA(ppl[k], k, x0 + j * (w + gap), topY, w, th, id); k++; } return r; };
  if (one) s += drawRow(rows[0], wF, area.bottom - wF * 1.22, 0);
  else { const fTop = area.bottom - wF * 1.22; s += drawRow(rows[0], wB, Math.max(area.top, fTop - wB * 1.2), 0); s += drawRow(rows[1], wF, fTop, 0); }
  s += glowbeam(W - 205, H - 250, 2.3, 'happy');
  s += stamp(W - 40, H - 34, 30);
  s += brand(36, H - 66, th, 0.6);
  if (n > 12) s += T(W / 2, sy + sh - 14, `Also with us: Dana, Eli, Finn`, { font: BODY, w: 700, size: 20, fill: ink, anchor: 'middle', op: 0.75 });
  return s;
}

// =====================================================================================
// Concept B: "Lanterns": everyone in a glowing round lantern; Glowbeam holds all the strings.
// =====================================================================================
function slotsB(n) {
  const m = Math.min(n, 12);
  // hand-placed clusters (centres in a 1600 x 900 frame, radius), a gentle arch over Glowbeam
  const L = {
    2: [[560, 380, 175], [1040, 360, 175]],
    3: [[470, 420, 150], [800, 300, 160], [1130, 420, 150]],
    4: [[380, 440, 135], [660, 300, 145], [940, 300, 145], [1220, 440, 135]],
    5: [[330, 470, 120], [560, 290, 128], [800, 420, 132], [1040, 290, 128], [1270, 470, 120]],
    6: [[300, 480, 112], [490, 290, 118], [700, 430, 120], [900, 270, 118], [1110, 430, 120], [1300, 300, 112]],
    7: [[270, 470, 104], [430, 290, 106], [610, 440, 108], [800, 270, 110], [990, 440, 108], [1170, 290, 106], [1330, 470, 104]],
    8: [[250, 470, 98], [400, 280, 100], [560, 450, 100], [720, 270, 102], [880, 450, 102], [1040, 270, 100], [1200, 450, 100], [1350, 290, 98]],
  };
  if (L[m]) return L[m];
  // 9-12: two staggered arcs
  const out = [], top = Math.ceil(m / 2), bot = m - top, r = 86;
  for (let j = 0; j < top; j++) out.push([230 + (j * 1140) / (top - 1), 250 + (j % 2) * 40, r]);
  for (let j = 0; j < bot; j++) out.push([300 + (j * 1000) / Math.max(1, bot - 1), 480 + (j % 2) * 30, r]);
  return out;
}
export function conceptB(n, th, o = {}) {
  const id = uid();
  let s = background(th, id) + `<defs>${neonFilter(`${id}n1`, th.ac)}${neonFilter(`${id}n2`, th.ac2)}<radialGradient id="${id}lg" cx=".5" cy=".5" r=".5"><stop offset=".6" stop-color="${th.neon ? th.ac : '#ffc65a'}" stop-opacity=".55"/><stop offset="1" stop-color="${th.neon ? th.ac : '#ffc65a'}" stop-opacity="0"/></radialGradient></defs>`;
  // a soft hill / rooftop line at the bottom
  s += `<path d="M0 ${H - 90} Q${W * 0.3} ${H - 150} ${W * 0.55} ${H - 110} T${W} ${H - 120} L${W} ${H} L0 ${H} Z" fill="${th.light ? '#e3cfa8' : th.neon ? '#12082a' : '#0d0a26'}"/>`;
  const gx = W / 2, gy = H - 128;
  const sl = slotsB(n), ppl = PEOPLE.slice(0, sl.length);
  // strings first (behind)
  sl.forEach(([x, y, r]) => { s += `<path d="M${x} ${y + r} Q${(x + gx) / 2 + (x < gx ? -30 : 30)} ${(y + r + gy) / 2 + 40} ${gx + 8} ${gy + 30}" stroke="${th.light ? '#9a6a2a' : th.neon ? '#ffffff' : '#ffc65a'}" stroke-opacity=".6" stroke-width="2.2" fill="none"/>`; });
  sl.forEach(([x, y, r], i) => {
    const p = ppl[i], cid = `${id}c${i}`;
    s += `<circle cx="${x}" cy="${y}" r="${r * 1.35}" fill="url(#${id}lg)"/>`;
    s += `<defs><clipPath id="${cid}"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath></defs><g clip-path="url(#${cid})">${person(p, i, x - r, y - r, r * 2, r * 2, th)}</g>`;
    // warm lantern rim + a little cap and tassel
    const rim = th.neon ? (i % 2 ? th.ac2 : th.ac) : th.light ? '#b03f1c' : '#ffc65a';
    s += `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${rim}" stroke-width="${Math.max(4, r * 0.06)}"${th.neon ? ` filter="url(#${id}n${i % 2 ? 2 : 1})"` : ''}/>`;
    s += `<path d="M${x - r * 0.9} ${y - r * 0.38} Q${x} ${y - r * 0.52} ${x + r * 0.9} ${y - r * 0.38}" stroke="#fff" stroke-opacity=".22" stroke-width="${r * 0.04}" fill="none"/>`;
    s += `<rect x="${x - r * 0.22}" y="${y + r * 0.96}" width="${r * 0.44}" height="${r * 0.12}" rx="${r * 0.04}" fill="${rim}"/>`;
    // name tag on the string
    const tw = p.n.length * r * 0.13 + r * 0.38, th2 = r * 0.24;
    s += `<rect x="${x - tw / 2}" y="${y + r * 1.13}" width="${tw}" height="${th2}" rx="${th2 / 2}" fill="${th.light ? '#fffaf0' : '#fff3d6'}" stroke="${rim}" stroke-width="2"/>`;
    s += T(x, y + r * 1.13 + th2 * 0.73, p.n, { font: TITLE, w: 800, size: th2 * 0.66, fill: '#2a1606', anchor: 'middle' });
  });
  s += glowbeam(gx - 92, gy - 70, 2.6, 'happy');
  // caption, top-left (left aligned like a postcard)
  const tx = th.tx;
  s += T(60, 82, o.room ?? INFO.room, { font: TITLE, w: 800, size: 54, fill: tx, extra: th.neon ? ` filter="url(#${id}n1)"` : '' });
  s += T(62, 124, 'Sidelit remembers…', { font: SERIF, italic: true, w: 500, size: 30, fill: th.neon ? th.ac2 : th.light ? '#b03f1c' : '#ffc65a' });
  s += T(W - 60, 82, INFO.date, { font: SERIF, italic: true, w: 500, size: 28, fill: tx, anchor: 'end', op: 0.9 });
  s += T(W - 60, 118, INFO.together, { font: BODY, w: 600, size: 22, fill: tx, anchor: 'end', op: 0.75 });
  s += T(60, H - 34, INFO.watched, { font: BODY, w: 600, size: 22, fill: th.light ? th.tx : '#fff3d6', op: 0.75 });
  s += stamp(W - 40, H - 34, 30);
  s += brand(W - 230, H - 118, th, 0.5);
  if (n > 12) s += T(60, H - 70, `+ ${n - 12} more: Dana, Eli, Finn`, { font: BODY, w: 700, size: 22, fill: th.tx, op: 0.85 });
  return s;
}

// =====================================================================================
// Concept C: "Film strip": a printed keepsake card with the room on a strip of film.
// =====================================================================================
export function conceptC(n, th, o = {}) {
  const id = uid();
  let s = background(th, id) + `<defs>${neonFilter(`${id}n1`, th.ac)}<filter id="${id}sh" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="14" stdDeviation="18" flood-color="#000" flood-opacity=".45"/></filter></defs>`;
  const m = Math.min(n, 12);
  const strips = m <= 5 ? [m] : [Math.ceil(m / 2), m - Math.ceil(m / 2)];
  // the card
  const cx = 70, cy = 50, cw = W - 140, ch = H - 100;
  const card = th.neon ? '#140b2c' : th.light ? '#fffaf0' : '#fff7e6';
  s += `<g transform="rotate(-1.2 ${W / 2} ${H / 2})"><rect x="${cx}" y="${cy}" width="${cw}" height="${ch}" rx="10" fill="${card}" filter="url(#${id}sh)"${th.neon ? ` stroke="${th.ac}" stroke-width="3"` : ''}/>`;
  // strips
  const capH = strips.length === 1 ? 210 : 170;
  const areaTop = cy + 40, areaH = ch - capH - 50;
  const stripH = strips.length === 1 ? Math.min(areaH, 380) : (areaH - 24) / 2;
  let k = 0;
  strips.forEach((cnt, si) => {
    const holes = stripH * 0.11, fh = stripH - holes * 2 - 16;
    const fw = Math.min(fh * 1.0, (cw - 100) / cnt - 14);
    const tot = cnt * fw + (cnt - 1) * 14 + 60;
    const sx = W / 2 - tot / 2 + (strips.length > 1 ? (si ? 40 : -40) : 0);
    const sy = areaTop + (strips.length === 1 ? (areaH - stripH) / 2 : si * (stripH + 24));
    s += `<g transform="rotate(${strips.length > 1 ? (si ? 1.2 : -1) : 0} ${sx + tot / 2} ${sy + stripH / 2})">`;
    s += `<rect x="${sx}" y="${sy}" width="${tot}" height="${stripH}" rx="6" fill="${th.neon ? '#05020c' : '#1b1410'}"/>`;
    for (let hx = sx + 14; hx < sx + tot - 14; hx += holes * 1.6) { s += `<rect x="${hx}" y="${sy + holes * 0.3}" width="${holes * 0.8}" height="${holes * 0.55}" rx="${holes * 0.15}" fill="${card}"/><rect x="${hx}" y="${sy + stripH - holes * 0.85}" width="${holes * 0.8}" height="${holes * 0.55}" rx="${holes * 0.15}" fill="${card}"/>`; }
    for (let j = 0; j < cnt; j++) {
      const fx = sx + 30 + j * (fw + 14), fy = sy + holes + 8, p = PEOPLE[k], cid = `${id}f${k}`;
      s += `<defs><clipPath id="${cid}"><rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="4"/></clipPath></defs><g clip-path="url(#${cid})">${person(p, k, fx, fy, fw, fh, th)}<rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="#ffb347" opacity=".08"/></g>`;
      // frame number and name printed on the film edge, like real film
      s += T(fx + 4, sy + stripH - 4, `${k + 1}A`, { font: STAMP, w: 700, size: holes * 0.42, fill: '#ffb347', op: 0.8 });
      s += `<rect x="${fx + 8}" y="${fy + fh - fh * 0.16}" width="${p.n.length * fh * 0.06 + fh * 0.12}" height="${fh * 0.12}" rx="${fh * 0.06}" fill="#000" opacity=".5"/>`;
      s += T(fx + 8 + fh * 0.06, fy + fh - fh * 0.065, p.n, { font: TITLE, w: 800, size: fh * 0.08, fill: '#fff' });
      k++;
    }
    s += '</g>';
  });
  // the handwritten-ish caption under the strip(s)
  const ink = th.neon ? '#fff' : th.light ? '#2a1a12' : '#2a1606';
  const capY = cy + ch - capH + 46;
  s += T(cx + 60, capY, o.room ?? INFO.room, { font: TITLE, w: 800, size: 50, fill: ink, extra: th.neon ? ` filter="url(#${id}n1)"` : '' });
  s += T(cx + 62, capY + 46, `Sidelit remembers… ${INFO.together}, ${INFO.watched.replace('We watched: ', 'with ')}`, { font: SERIF, italic: true, w: 500, size: 26, fill: ink, op: 0.85 });
  const names = PEOPLE.slice(0, Math.min(n, 12)).map((p) => p.n).join(' · ') + (n > 12 ? ` · +${n - 12}` : '');
  s += T(cx + 62, capY + 88, names, { font: BODY, w: 700, size: 22, fill: th.neon ? th.ac2 : th.light ? '#b03f1c' : '#a3541a' });
  s += glowbeam(cx + cw - 210, cy + ch - capH - 10, 2.0, 'smile');
  s += stamp(cx + cw - 40, cy + ch - 30, 30);
  s += T(cx + cw - 280, cy + ch - 30, INFO.date, { font: SERIF, italic: true, w: 500, size: 22, fill: ink, anchor: 'end', op: 0.7 });
  s += logo(cx + cw - 70, cy + 22, 0.6);
  s += '</g>';
  return s;
}

// ---------- page helpers ----------
const svgDoc = (w, h, body, title) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><title>${esc(title)}</title>${body}</svg>\n`;
const nest = (x, y, w, h, body) => `<svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 ${W} ${H}">${body}</svg>`;
const SHEET = { bg: '#0b0d1f', tx: '#f1eefc', mu: '#b9b4d8', gold: '#ffc65a' };
const label = (x, y, s, size = 22, fill = SHEET.tx, w = 700) => T(x, y, s, { font: BODY, w, size, fill });
const write = (f, s) => fs.writeFileSync(path.join(HERE, f), s);

const CONCEPTS = { a: ['A · Front row', conceptA, 'front-row'], b: ['B · Lanterns', conceptB, 'lanterns'], c: ['C · Film strip', conceptC, 'film-strip'] };

// Heroes: each concept at 6 people, Night.
for (const [k, [name, fn, slug]] of Object.entries(CONCEPTS)) {
  write(`${k}-${slug}.svg`, svgDoc(W, H, fn(6, THEMES.night), `${name}: 6 people, Night theme`));
  // layouts 2 / 4 / 6 / 8 / 12 / 15
  const counts = [2, 4, 6, 8, 12, 15];
  const tw = 520, thh = 292.5, pad = 30, cols = 3, sw = cols * tw + (cols + 1) * pad, sh = 2 * (thh + 50) + pad + 70;
  let body = `<rect width="${sw}" height="${sh}" fill="${SHEET.bg}"/>` + label(pad, 46, `${name}: layouts for 2, 4, 6, 8, 12 and 13+ people`, 28);
  counts.forEach((c, i) => { const x = pad + (i % cols) * (tw + pad), y = 70 + Math.floor(i / cols) * (thh + 50); body += label(x, y + 26, c === 15 ? '15 people (12 spots + “+3 more” line)' : `${c} people`, 20, SHEET.gold) + nest(x, y + 36, tw, thh, fn(c, THEMES.night)); });
  write(`layouts-${k}.svg`, svgDoc(sw, sh, body, `${name}: layouts`));
}

// Themes: each concept in Night / Neon / Matinee (light).
{
  const tw = 520, thh = 292.5, pad = 30, sw = 3 * tw + 4 * pad + 170, sh = 3 * (thh + pad) + pad + 80;
  let body = `<rect width="${sw}" height="${sh}" fill="${SHEET.bg}"/>` + label(pad, 46, 'Theme variants: Night (default), Neon, Matinee (the light theme); 5 people', 28);
  ['night', 'neon', 'matinee'].forEach((t, ci) => { body += label(200 + pad + ci * (tw + pad), 96, THEMES[t].name, 22, SHEET.gold); });
  Object.entries(CONCEPTS).forEach(([k, [name, fn]], ri) => {
    const y = 110 + ri * (thh + pad);
    body += label(pad, y + thh / 2, name, 22);
    ['night', 'neon', 'matinee'].forEach((t, ci) => { body += nest(200 + pad + ci * (tw + pad), y, tw, thh, fn(5, THEMES[t])); });
  });
  write('themes.svg', svgDoc(sw, sh, body, 'Theme variants'));
}

// Flow storyboard (concept A): summary -> get ready -> 3-2-1 -> the keepsake.
{
  const tw = 560, thh = 315, pad = 30, sw = 2 * tw + 3 * pad, sh = 2 * (thh + 150) + 100;
  let body = `<rect width="${sw}" height="${sh}" fill="${SHEET.bg}"/>` + label(pad, 46, 'Flow: the closing scene of the recap show (concept A, 4 people)', 28);
  const panel = (i, title, lines, inner) => { const x = pad + (i % 2) * (tw + pad), y = 80 + Math.floor(i / 2) * (thh + 150); let p = `<circle cx="${x + 14}" cy="${y + 8}" r="14" fill="${SHEET.gold}"/>` + T(x + 14, y + 14, String(i + 1), { font: BODY, w: 800, size: 16, fill: '#140d33', anchor: 'middle' }) + label(x + 38, y + 15, title, 20); p += `<g transform="translate(${x} ${y + 30})">${inner(tw, thh)}</g>`; lines.forEach((l, j) => { p += label(x, y + 30 + thh + 26 + j * 24, l, 16, SHEET.mu, 500); }); return p; };
  const stage = (inner, over = '') => (w, h) => nest(0, 0, w, h, inner) + over;
  // 1: get ready
  const ready = (w, h) => {
    let p = nest(0, 0, w, h, conceptA(4, THEMES.night));
    p += `<rect width="${w}" height="${h}" fill="#08061a" opacity=".55"/>`;
    p += `<rect x="${w / 2 - 210}" y="${h / 2 - 90}" width="420" height="180" rx="16" fill="#15183a" stroke="${SHEET.gold}" stroke-width="2"/>`;
    p += T(w / 2, h / 2 - 52, '📸 Group photo in 10 s', { font: TITLE, w: 800, size: 24, fill: '#fff3d6', anchor: 'middle' });
    p += T(w / 2, h / 2 - 24, 'How do you want to be in it?', { font: BODY, w: 600, size: 15, fill: SHEET.mu, anchor: 'middle' });
    const btn = (x, l, sel) => `<rect x="${x}" y="${h / 2 - 4}" width="124" height="44" rx="10" fill="${sel ? '#ffc65a' : '#1d2150'}" stroke="${sel ? '#ffc65a' : '#2c3170'}"/>` + T(x + 62, h / 2 + 24, l, { font: BODY, w: 700, size: 15, fill: sel ? '#140d33' : '#f1eefc', anchor: 'middle' });
    p += btn(w / 2 - 196, '📷 Camera', true) + btn(w / 2 - 62, '🙂 Avatar', false) + btn(w / 2 + 72, '🚫 Not me', false);
    p += T(w / 2, h / 2 + 70, 'Nothing is uploaded. Each browser makes its own copy.', { font: BODY, w: 500, size: 13, fill: SHEET.mu, anchor: 'middle' });
    return p;
  };
  const count = (w, h) => nest(0, 0, w, h, conceptA(4, THEMES.night)) + `<rect width="${w}" height="${h}" fill="#08061a" opacity=".35"/><circle cx="${w / 2}" cy="${h / 2}" r="80" fill="#08061a" opacity=".6" stroke="#ffc65a" stroke-width="5" stroke-dasharray="380 503" transform="rotate(-90 ${w / 2} ${h / 2})"/>` + T(w / 2, h / 2 + 40, '3', { font: TITLE, w: 800, size: 110, fill: '#ffc65a', anchor: 'middle' }) + glowbeam(w / 2 + 90, h / 2 - 110, 1.4, 'wow') + `<rect x="${w / 2 - 170}" y="12" width="340" height="34" rx="17" fill="#08061a" opacity=".85"/>` + T(w / 2, 35, 'Smile! Live cameras keep moving', { font: BODY, w: 700, size: 16, fill: '#fff3d6', anchor: 'middle' });
  const flash = (w, h) => nest(0, 0, w, h, conceptA(4, THEMES.night)) + `<rect width="${w}" height="${h}" fill="#fff" opacity=".82"/>` + T(w / 2, h / 2 + 12, 'click ✨', { font: TITLE, w: 800, size: 40, fill: '#ff8f3a', anchor: 'middle' });
  const done = (w, h) => {
    const pw = w * 0.72, ph = pw * 0.5625, px = (w - pw) / 2;
    let p = `<rect width="${w}" height="${h}" fill="#0b0d1f"/><g transform="rotate(-2 ${w / 2} ${ph / 2 + 20})"><rect x="${px - 10}" y="8" width="${pw + 20}" height="${ph + 20}" rx="4" fill="#fff7e6"/>` + nest(px, 18, pw, ph, conceptA(4, THEMES.night)) + '</g>';
    const by = h - 62;
    p += `<rect x="${w / 2 - 250}" y="${by}" width="160" height="44" rx="10" fill="#ffc65a"/>` + T(w / 2 - 170, by + 28, '⬇ Save photo', { font: BODY, w: 800, size: 15, fill: '#140d33', anchor: 'middle' });
    p += `<rect x="${w / 2 - 80}" y="${by}" width="150" height="44" rx="10" fill="#1d2150" stroke="#2c3170"/>` + T(w / 2 - 5, by + 28, '↻ One more', { font: BODY, w: 700, size: 15, fill: '#f1eefc', anchor: 'middle' });
    p += `<rect x="${w / 2 + 80}" y="${by}" width="170" height="44" rx="10" fill="#1d2150" stroke="#2c3170"/>` + T(w / 2 + 165, by + 28, '▶ Back to the video', { font: BODY, w: 700, size: 15, fill: '#f1eefc', anchor: 'middle' });
    return p;
  };
  body += panel(0, 'Get ready (10 s): pick how you appear', ['Starts by itself after the summary scene (or ✨ “📸 Group photo” on it).', 'Default: 📷 if your camera is already on for the room, else 🙂 your avatar.', '“🚫 Not me”: your spot is left out (names list skips you too).'], ready);
  body += panel(1, '3 · 2 · 1 for everyone, on the server clock', ['A big ring counts down in every browser at the same moment (ServerClock).', 'Live cameras keep moving inside their seats; Glowbeam says “wow”.', '“✕ Close for me” still works; the video stays paused.'], count);
  body += panel(2, 'Click: a soft flash and a shutter sound', ['Each browser draws the frames it already shows into one canvas.', 'Reduced motion: no flash, a short fade; sound only if room sounds are on.', 'Someone whose camera you hid shows as their avatar in your copy.'], flash);
  body += panel(3, 'The keepsake: save it, or one more', ['Lands like a print; “⬇ Save photo” = a PNG, 1920 × 1080.', '“↻ One more” (anyone, max 3 per show) runs 3-2-1 again.', 'Nothing is kept: later replays end on the poster.'], done);
  write('flow.svg', svgDoc(sw, sh, body, 'Group photo flow'));
}

// Phone views (concept A).
{
  const sw = 1300, sh = 900;
  let body = `<rect width="${sw}" height="${sh}" fill="${SHEET.bg}"/>` + label(30, 46, 'Phone: upright (the photo in the video’s place) and sideways (fills the screen like a video)', 26);
  // upright phone
  const px = 60, py = 80, pw = 380, ph = 790;
  body += `<rect x="${px}" y="${py}" width="${pw}" height="${ph}" rx="44" fill="#000" stroke="#2c3170" stroke-width="4"/><rect x="${px + 14}" y="${py + 14}" width="${pw - 28}" height="${ph - 28}" rx="32" fill="#0e1029"/>`;
  body += `<rect x="${px + 14}" y="${py + 14}" width="${pw - 28}" height="52" rx="0" fill="#0e1029"/>` + logo(px + 30, py + 26, 0.45) + T(px + 66, py + 50, 'Friday Film Club', { font: TITLE, w: 800, size: 17, fill: '#fff3d6' });
  const vw = pw - 28, vh = vw * 0.5625;
  body += nest(px + 14, py + 70, vw, vh, conceptA(6, THEMES.night));
  body += T(px + pw / 2, py + 70 + vh + 36, '📸 Group photo in 7 s', { font: TITLE, w: 800, size: 20, fill: '#fff3d6', anchor: 'middle' });
  const b = (x, y, w, l, sel) => `<rect x="${x}" y="${y}" width="${w}" height="48" rx="12" fill="${sel ? '#ffc65a' : '#1d2150'}" stroke="${sel ? '#ffc65a' : '#2c3170'}"/>` + T(x + w / 2, y + 30, l, { font: BODY, w: 700, size: 15, fill: sel ? '#140d33' : '#f1eefc', anchor: 'middle' });
  const bw = (pw - 28 - 40) / 3;
  body += b(px + 24, py + 70 + vh + 56, bw, '📷 Camera', false) + b(px + 34 + bw, py + 70 + vh + 56, bw, '🙂 Avatar', true) + b(px + 44 + bw * 2, py + 70 + vh + 56, bw, '🚫 Not me', false);
  body += T(px + pw / 2, py + 70 + vh + 136, 'Buttons are 48 px, under the photo, where the chat is.', { font: BODY, w: 500, size: 13, fill: SHEET.mu, anchor: 'middle' });
  body += `<rect x="${px + 24}" y="${py + 70 + vh + 160}" width="${pw - 48}" height="${ph - vh - 280}" rx="14" fill="#15183a" stroke="#2c3170"/>` + T(px + 40, py + 70 + vh + 192, 'Chat stays here', { font: BODY, w: 600, size: 15, fill: SHEET.mu });
  // sideways phone
  const lx = 500, ly = 230, lw = 760, lh = 380;
  body += `<rect x="${lx}" y="${ly}" width="${lw}" height="${lh}" rx="44" fill="#000" stroke="#2c3170" stroke-width="4"/>`;
  const iw = lw - 80, ih = iw * 0.5625;
  body += nest(lx + 40, ly + (lh - ih) / 2, iw, ih, conceptA(6, THEMES.night));
  body += `<rect x="${lx + 40 + iw - 186}" y="${ly + (lh - ih) / 2 + ih - 52}" width="170" height="40" rx="10" fill="#ffc65a"/>` + T(lx + 40 + iw - 101, ly + (lh - ih) / 2 + ih - 26, '⬇ Save photo', { font: BODY, w: 800, size: 15, fill: '#140d33', anchor: 'middle' });
  body += label(lx, ly + lh + 40, 'Sideways: the photo fills the screen like a video; the controls sit on it', 17, SHEET.mu, 500);
  body += label(lx, ly + lh + 64, 'only after the photo is taken (never over a live camera spot).', 17, SHEET.mu, 500);
  write('phone.svg', svgDoc(sw, sh, body, 'Phone views'));
}
console.log('svgs written to', HERE);
