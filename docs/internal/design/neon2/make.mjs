// NEON2 (Design, 22 Nov 2026): three "real cyberpunk neon" directions for the Neon theme. For each option this writes
//   options/<id>.css          the theme's colours + the home's tube rules (a drop-in for styles.css' neon block and
//                             home.css' TH3 block; the shots inject it over today's build)
//   options/<id>-scene.svg    the full-screen scene behind the page (--scene, like the drawn themes)
//   options/<id>-maskot.svg   Stub in the option's colours (the NEON2 headphones of mascot-3/draw.mjs) + its prop
// and prints the contrast of every text / button pair.   node docs/internal/design/neon2/make.mjs
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const here = (p) => new URL(p, import.meta.url);
mkdirSync(here('./options/'), { recursive: true });

/** Seeded random, so every run draws the same skyline. */
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const f = (n) => Math.round(n * 10) / 10;
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const a = (hex, o) => `rgb(${rgb(hex).join(' ')} / ${o})`;
const lum = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (x, y) => {
  const [l1, l2] = [lum(x), lum(y)].sort((p, q) => q - p);
  return (l1 + 0.05) / (l2 + 0.05);
};

// ---------------------------------------------------------------- the three directions
const OPTIONS = {
  // A: the classic cyberpunk night: a violet-black city, a hot magenta tube and an electric cyan one.
  a: {
    name: 'Night City',
    bg: '#0a0618', surface: '#140c2a', surface2: '#1d1238', border: '#3a2566', field: '#7d5fc4',
    text: '#f5f0ff', muted: '#b4a6d8', accent: '#ff2bd6', hover: '#ff63e2', ink: '#1a0322',
    neon2: '#00f0ff', core: '#ffe3fa', ok: '#2bffc6', warn: '#ffd23f', danger: '#ff4d6d',
    sky: ['#05030f', '#140a33', '#2a0b3f'], haze: '#ff2bd6', building: '#0d0720', building2: '#170c33',
  },
  // B: signal yellow on true black with a cyan second tube and a red accent light (warning-sign cyberpunk).
  b: {
    name: 'Signal Yellow',
    bg: '#060607', surface: '#111114', surface2: '#1a1a1f', border: '#34343c', field: '#70707c',
    text: '#f4f4ee', muted: '#aaaab4', accent: '#fcee0a', hover: '#fff36b', ink: '#141200',
    neon2: '#00e8ff', core: '#fffbd1', ok: '#3dff9a', warn: '#ff9f1a', danger: '#ff3355',
    sky: ['#040405', '#0b0b0e', '#141008'], haze: '#fcee0a', building: '#09090b', building2: '#121216',
  },
  // C: rain on a blue-black street: an ice-cyan main tube, a pink second one, their light pooling on the wet ground.
  c: {
    name: 'Rain Street',
    bg: '#040a14', surface: '#0a1626', surface2: '#102136', border: '#1f3b5c', field: '#4f80b0',
    text: '#eaf6ff', muted: '#9ab6cc', accent: '#00e5ff', hover: '#66f0ff', ink: '#00191f',
    neon2: '#ff3d8b', core: '#dcfcff', ok: '#39ff9e', warn: '#ffcf4a', danger: '#ff4d6d',
    sky: ['#02060d', '#071425', '#0b1c30'], haze: '#00e5ff', building: '#030810', building2: '#081424',
  },
};

// ---------------------------------------------------------------- scenes (1600 × 900, bottom-anchored, middle left calm)
const W = 1600, H = 900;
const BLUR = (id, s) => `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${s}"/></filter>`;
const GLOW = (id, s) => `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${s}" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;

/** A row of building silhouettes from x0 to x1, heights in [hMin, hMax], with sparse lit windows and a few vertical signs. */
function skyline(o, r, { base, hMin, hMax, fill, lit, signs, x0 = 0, x1 = W }) {
  let s = '';
  let win = '';
  let sign = '';
  for (let x = x0; x < x1; ) {
    const w = 46 + r() * 90;
    const h = hMin + r() * (hMax - hMin);
    const top = base - h;
    s += `<rect x="${f(x)}" y="${f(top)}" width="${f(w + 1)}" height="${f(h + 2)}" fill="${fill}"/>`;
    if (r() < 0.35) s += `<rect x="${f(x + w * 0.3)}" y="${f(top - 14 - r() * 20)}" width="${f(w * 0.4)}" height="40" fill="${fill}"/>`;
    if (r() < 0.25) s += `<path d="M${f(x + w * 0.5)} ${f(top - 10)} V${f(top - 46 - r() * 30)}" stroke="${fill}" stroke-width="3"/>`;
    // Sparse windows: a few scattered lights, never a full grid.
    const n = Math.floor(r() * lit);
    for (let i = 0; i < n; i++) {
      const wx = x + 6 + r() * (w - 16), wy = top + 10 + r() * (h - 30);
      win += `<rect x="${f(wx)}" y="${f(wy)}" width="5" height="3" fill="${r() < 0.5 ? o.accent : o.neon2}" opacity="${f(0.3 + r() * 0.4)}"/>`;
    }
    if (signs && r() < signs) {
      const c = r() < 0.55 ? o.accent : o.neon2;
      const sx = x + w * (0.2 + r() * 0.5), sy = top + 16 + r() * 40, sh = 50 + r() * 70;
      sign += `<rect x="${f(sx)}" y="${f(sy)}" width="9" height="${f(sh)}" rx="3" fill="none" stroke="${c}" stroke-width="2.4" filter="url(#tube)"/>`;
    }
    x += w;
  }
  return s + `<g>${win}</g>` + sign;
}

function scene(id, o) {
  const r = rng(id.charCodeAt(0) * 7919);
  const [s0, s1, s2] = o.sky;
  const defs = `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${s0}"/><stop offset=".62" stop-color="${s1}"/><stop offset="1" stop-color="${s2}"/></linearGradient>${BLUR('soft', 60)}${BLUR('mist', 22)}${GLOW('tube', 3)}${BLUR('streak', 6)}</defs>`;
  let body = `<rect width="${W}" height="${H}" fill="url(#sky)"/>`;
  if (id === 'a') {
    // Night City: magenta haze on the horizon, a cyan wash high on the left, two skyline layers along the bottom.
    body += `<ellipse cx="1180" cy="760" rx="620" ry="150" fill="${o.haze}" opacity=".32" filter="url(#soft)"/>`;
    body += `<ellipse cx="260" cy="40" rx="420" ry="160" fill="${o.neon2}" opacity=".12" filter="url(#soft)"/>`;
    body += skyline(o, r, { base: 900, hMin: 120, hMax: 250, fill: o.building2, lit: 5, signs: 0.4 });
    body += skyline(o, r, { base: 900, hMin: 30, hMax: 90, fill: o.building, lit: 2, signs: 0 });
  } else if (id === 'b') {
    // Signal Yellow: true black, one yellow tube bent along the bottom-right corner, a cyan one top-left, red pin lights.
    body += `<ellipse cx="1420" cy="860" rx="420" ry="140" fill="${o.accent}" opacity=".16" filter="url(#soft)"/>`;
    body += `<ellipse cx="120" cy="60" rx="360" ry="140" fill="${o.neon2}" opacity=".12" filter="url(#soft)"/>`;
    body += `<path d="M1000 892 H1520 L1592 820 V560" fill="none" stroke="${o.accent}" stroke-width="5" stroke-linejoin="round" filter="url(#tube)"/>`;
    body += `<path d="M1030 878 H1508 L1576 810 V600" fill="none" stroke="${o.accent}" stroke-width="2" opacity=".45" stroke-linejoin="round"/>`;
    body += `<path d="M8 300 V70 L70 8 H420" fill="none" stroke="${o.neon2}" stroke-width="4" stroke-linejoin="round" filter="url(#tube)"/>`;
    body += [[1540, 520], [1590, 470], [40, 330]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="${o.danger}" filter="url(#tube)"/>`).join('');
  } else {
    // Rain Street: a low skyline, the signs' light pooling in long soft reflections on the wet ground, a few rain streaks.
    body += `<ellipse cx="300" cy="700" rx="420" ry="120" fill="${o.neon2}" opacity=".2" filter="url(#soft)"/>`;
    body += `<ellipse cx="1250" cy="680" rx="520" ry="140" fill="${o.accent}" opacity=".22" filter="url(#soft)"/>`;
    body += skyline(o, r, { base: 760, hMin: 60, hMax: 190, fill: o.building2, lit: 4, signs: 0.35 });
    body += `<rect y="758" width="${W}" height="142" fill="${o.building}"/>`;
    // Reflections: soft vertical smears under the signs and windows (blurred, so they read as wet light, not lines).
    for (let i = 0; i < 26; i++) {
      const x = r() * W, c = r() < 0.5 ? o.accent : o.neon2;
      body += `<rect x="${f(x)}" y="770" width="${f(6 + r() * 14)}" height="${f(50 + r() * 110)}" fill="${c}" opacity="${f(0.12 + r() * 0.22)}" filter="url(#streak)"/>`;
    }
    body += `<rect y="756" width="${W}" height="3" fill="${o.accent}" opacity=".25" filter="url(#mist)"/>`;
    // Rain: a few faint slanted strokes near the edges only.
    for (let i = 0; i < 70; i++) {
      const x = r() < 0.5 ? r() * 380 : 1220 + r() * 380, y = r() * 740, l = 18 + r() * 26;
      body += `<path d="M${f(x)} ${f(y)} l${f(-l * 0.18)} ${f(l)}" stroke="#bfe9ff" stroke-width="1" opacity="${f(0.08 + r() * 0.12)}"/>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" preserveAspectRatio="xMidYMax slice">${defs}${body}</svg>\n`;
}

// ---------------------------------------------------------------- Stub in the option's colours
const base = readFileSync(here('../mascot-3/costumes/neon.svg'), 'utf8');
const STUB = base.indexOf('<g transform="translate(26 58) scale(2.6)">');
const PROPS = {
  // A music note in a magenta frame (today's sign, recoloured: the note goes cyan).
  a: (o) => `<rect x="160" y="24" width="64" height="40" rx="8" fill="none" stroke="${o.accent}" stroke-width="8" opacity=".25"/><rect x="160" y="24" width="64" height="40" rx="8" fill="none" stroke="${o.accent}" stroke-width="3"/><path d="M186 54 V34 L202 30 V50" stroke="${o.neon2}" stroke-width="3" fill="none"/><circle cx="183" cy="54" r="4" fill="${o.neon2}"/><circle cx="199" cy="50" r="4" fill="${o.neon2}"/>`,
  // A yellow lightning bolt sign.
  b: (o) => `<path d="M198 18 L176 52 H192 L184 80 L212 40 H196 L206 18Z" fill="none" stroke="${o.accent}" stroke-width="8" opacity=".25" stroke-linejoin="round"/><path d="M198 18 L176 52 H192 L184 80 L212 40 H196 L206 18Z" fill="none" stroke="${o.accent}" stroke-width="3" stroke-linejoin="round"/>`,
  // A pink crescent with cyan rain drops.
  c: (o) => `<path d="M206 24 A24 24 0 1 0 214 68 A19 19 0 1 1 206 24Z" fill="none" stroke="${o.neon2}" stroke-width="8" opacity=".25"/><path d="M206 24 A24 24 0 1 0 214 68 A19 19 0 1 1 206 24Z" fill="none" stroke="${o.neon2}" stroke-width="3"/>${[[226, 30], [232, 56], [168, 30], [176, 54]].map(([x, y]) => `<path d="M${x} ${y} l-3 9" stroke="${o.accent}" stroke-width="2.4" stroke-linecap="round"/>`).join('')}`,
};
// The headphone tube is the option's main colour, except on Signal Yellow, where yellow on the gold ticket would vanish:
// there the tube is cyan and the pads yellow.
const mascot = (id, o) => {
  const [tube, pad] = id === 'b' ? [o.neon2, o.accent] : [o.accent, o.neon2];
  return base.slice(0, base.indexOf('>') + 1) + PROPS[id](o) +
    base.slice(STUB).replaceAll('#ff2bd6', '@T').replaceAll('#00f0ff', '@P').replaceAll('@T', tube).replaceAll('@P', pad).replaceAll('#160b2a', o.building2);
};

// ---------------------------------------------------------------- the CSS (theme block + home tube block)
function css(id, o) {
  const A = (x) => a(o.accent, x), B = (x) => a(o.neon2, x);
  return `/* NEON2 option ${id.toUpperCase()}: ${o.name}. Replaces styles.css' :root[data-theme='neon'] block and home.css' TH3 block. */
:root[data-theme='neon'],
html.in-home[data-theme='neon'] {
  --bg: ${o.bg};
  --surface: ${a(o.surface, 0.9)};
  --surface-2: ${a(o.surface2, 0.94)};
  --border: ${o.border};
  --field-border: ${o.field};
  --text: ${o.text};
  --muted: ${o.muted};
  --accent: ${o.accent};
  --accent-hover: ${o.hover};
  --on-accent: ${o.ink};
  --ok: ${o.ok};
  --warn: ${o.warn};
  --danger: ${o.danger};
  --glow: 0 0 0 1px ${A(0.9)}, 0 0 14px ${A(0.55)}, 0 0 32px ${A(0.25)};
  --art: linear-gradient(${o.sky[0]}, ${o.sky[1]});
  --art-size: 100% 100%;
  --scene: url('/themes/neon.svg');
  --aura: none;
  --mascot: url('/themes/neon-maskot.svg');
  --neon: ${o.accent};
  --neon-2: ${o.neon2};
  --neon-core: ${o.core};
  --tube: 0 0 1px ${o.core}, 0 0 6px ${A(0.9)}, 0 0 18px ${A(0.6)}, 0 0 42px ${A(0.35)};
  --tube-2: 0 0 1px ${o.core}, 0 0 6px ${B(0.9)}, 0 0 18px ${B(0.55)};
  --tube-box: 0 0 0 1px ${o.accent}, 0 0 10px ${A(0.6)}, 0 0 26px ${A(0.25)}, inset 0 0 10px ${A(0.2)};
}
:root[data-theme='neon'] .btn.primary:hover { background: color-mix(in srgb, var(--accent) 80%, #fff); }
/* Panels: a thin lit edge in the second colour, so the room reads as glass under signs, not as brown boxes. */
:root[data-theme='neon'] .room .card {
  border-color: ${B(0.35)};
  box-shadow: 0 0 0 1px ${B(0.12)}, 0 0 22px ${B(0.08)};
}
:root[data-theme='neon'] .brand .wordmark { color: var(--neon-core); text-shadow: var(--tube); }
:root[data-theme='neon'] :focus-visible { outline: 2px solid var(--neon-core); outline-offset: 3px; }

html.in-home[data-theme='neon'] .hm-slogan b { color: var(--neon-core); text-shadow: var(--tube); }
html.in-home[data-theme='neon'] .hm-pill { background: transparent; border-color: var(--neon-2); color: var(--neon-core); box-shadow: 0 0 0 1px var(--neon-2), 0 0 12px ${B(0.5)}, inset 0 0 8px ${B(0.2)}; }
html.in-home[data-theme='neon'] .hm-btn.primary { box-shadow: var(--glow); }
html.in-home[data-theme='neon'] .hm-btn:not(.primary) { border-color: var(--neon-2); box-shadow: 0 0 12px ${B(0.35)}, inset 0 0 8px ${B(0.15)}; }
html.in-home[data-theme='neon'] .hm-device > rect:first-child { stroke: var(--neon); stroke-width: 2.5; filter: drop-shadow(0 0 3px ${A(0.95)}) drop-shadow(0 0 12px ${A(0.5)}); }
html.in-home[data-theme='neon'] .hm-device[data-device='tablet'] > rect:first-child { stroke: var(--neon-2); filter: drop-shadow(0 0 3px ${B(0.95)}) drop-shadow(0 0 12px ${B(0.45)}); }
html.in-home[data-theme='neon'] .hm-device[data-device='laptop'] > path { fill: ${o.surface2}; }
html.in-home[data-theme='neon'] :is(#hm-light, #hm-halo) stop { stop-color: var(--neon); }
html.in-home[data-theme='neon'] .hm-beam { opacity: 0.75; }
html.in-home[data-theme='neon'] .hm-pill-art rect { fill: ${a(o.bg, 0.85)}; stroke: ${o.ok}; stroke-width: 1.5; filter: drop-shadow(0 0 4px ${a(o.ok, 0.7)}); }
html.in-home[data-theme='neon'] .hm-scene .hm-prog { filter: drop-shadow(0 0 3px ${A(0.9)}); }
html.in-home[data-theme='neon'] .hm-bubble rect { filter: drop-shadow(0 0 8px ${A(0.6)}); }
html.in-home[data-theme='neon'] .hm-feat > div { background: ${a(o.surface, 0.82)}; border-color: ${B(0.4)}; box-shadow: 0 0 16px ${B(0.12)}; }
`;
}

for (const [id, o] of Object.entries(OPTIONS)) {
  writeFileSync(here(`./options/${id}.css`), css(id, o));
  writeFileSync(here(`./options/${id}-scene.svg`), scene(id, o));
  writeFileSync(here(`./options/${id}-maskot.svg`), mascot(id, o));
  const pairs = { 'text/bg': [o.text, o.bg], 'text/surface': [o.text, o.surface], 'muted/surface': [o.muted, o.surface], 'muted/bg': [o.muted, o.bg], 'button ink/accent': [o.ink, o.accent], 'button ink/hover': [o.ink, o.hover], 'core/bg': [o.core, o.bg], 'accent/bg (links)': [o.accent, o.bg], 'neon2/bg': [o.neon2, o.bg], 'field edge/surface (3:1)': [o.field, o.surface] };
  console.log(`${id} ${o.name}: ` + Object.entries(pairs).map(([k, [x, y]]) => `${k} ${contrast(x, y).toFixed(1)}`).join(' · '));
}
export { OPTIONS, contrast };
