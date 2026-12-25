// Draws the app's icons from the one source of the logo, packages/shared/src/logo.ts (as scripts/make-icons.mjs does for
// the site): `npm run icons -- <path to a Chromium>`. Run it again whenever the logo changes.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { logoSvg } from '../../../packages/shared/src/logo.ts';
import { squeezePng } from '../../../scripts/png-squeeze.mjs';

const chromium = process.argv[2];
if (!chromium) { console.error('usage: npm run icons -- <path to a Chromium>'); process.exit(2); }
const svg = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(logoSvg({ id: 'sl', bleed: true }))}`;
const dir = mkdtempSync(join(tmpdir(), 'icons-'));
// The phone cuts its own shape. Android shows only the middle 72 of 108 parts of the foreground: the drawing fills 78 %
// of it, so its edge stays outside every shape and the triangle well inside.
// The start picture is a circle of its own: Android's circle is a little wider than the drawing and would show its straight
// edges, an iPhone cuts nothing at all.
for (const [name, share, ground, round] of [['icon.png', 1, '#08061a', false], ['icon-foreground.png', 0.78, 'transparent', false], ['splash.png', 0.78, 'transparent', true]]) {
  const page = join(dir, `${name}.html`);
  writeFileSync(page, `<body style="margin:0;background:${ground}"><div style="width:1024px;height:1024px;display:grid;place-items:center"><img style="width:${share * 100}%;display:block;border-radius:${round ? '50%' : 0}" src="${svg}"></div>`);
  execFileSync(chromium, ['--headless', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1024,1024', '--default-background-color=00000000', `--screenshot=${join(dir, name)}`, pathToFileURL(page).href], { stdio: 'ignore' });
  writeFileSync(fileURLToPath(new URL(`../assets/${name}`, import.meta.url)), squeezePng(readFileSync(join(dir, name))));
  console.log(`✓ assets/${name}`);
}
rmSync(dir, { recursive: true });
