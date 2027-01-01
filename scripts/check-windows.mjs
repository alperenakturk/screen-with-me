// Card CLEAR-WIN: what opens over the page (a menu, a window, a note) is solid in every look. A theme's `--surface` may
// be see-through so that its scene shines through the panels; a rule that floats (position: fixed / absolute) and paints
// itself with it lets the words behind shine through its own. Such a rule uses `var(--window)` / `var(--window-2)`.
//   node scripts/check-windows.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

/** Windows whose place is given by another rule. */
const WINDOWS = /^(\.dialog|\.dock-pop|\.yt-notices-shorts > \*)$/;
const bad = [];
let solid = 0;
for (const dir of ['apps/web/src', 'apps/web/src/ui']) {
  for (const name of readdirSync(dir).filter((f) => f.endsWith('.css'))) {
    const css = readFileSync(join(dir, name), 'utf8').replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
    for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const [, selector, body] = m;
      if (!/position:\s*(fixed|absolute)/.test(body) && !WINDOWS.test(selector.trim())) continue;
      const paint = body.match(/background(?:-color)?:\s*([^;]+)/)?.[1] ?? '';
      if (/var\(--(window|bg)/.test(paint)) solid++;
      // The theme's own see-through colour, also mixed with another one; or glass in the rail's pop-ups.
      if (!/var\(--surface/.test(paint) && !(WINDOWS.test(selector.trim()) && /\/ 0?\.\d/.test(paint))) continue;
      if (/var\(--(window|bg)/.test(paint)) continue;
      const line = css.slice(0, m.index + selector.search(/\S/)).split('\n').length;
      bad.push(`${dir}/${name}:${line} ${selector.trim().replace(/\s+/g, ' ')}`);
    }
  }
}
if (bad.length) {
  console.error(`✗ See-through over the page (use var(--window) or var(--window-2)):\n${bad.join('\n')}`);
  process.exit(1);
}
console.log(`✓ ${solid} floating windows are solid in every look`);
