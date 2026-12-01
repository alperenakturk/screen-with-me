// Builds the Chrome Web Store package in store/: the icon, the screenshots (1280x800), the promo tiles (small 440x280,
// marquee 1400x560), the Edge logo, the paste-ready listing texts (store/listing-<lang>.txt) and the zip to upload.
// The images come from store/src/shots.html in headless Chrome; the screens inside them are real captures
// (store/src/captures/, made by scripts/store-capture.mjs; card STORE4).
//
//   npm run store   (= npm run build && node scripts/store-shots.mjs)
//
// The page is served from a small local server: root addresses (/icons/…, /avatars/…) come from apps/web/public,
// the rest (store/listing.mjs, site.config.json) from the repo root.

import { execFile } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { squeezePng } from './png-squeeze.mjs';

const root = new URL('../', import.meta.url);
const store = new URL('store/', root);
const path = (url) => fileURLToPath(url);

const CHROME = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((p) => p && existsSync(p));
if (!CHROME) throw new Error('Chrome not found (give its path in the CHROME environment variable).');

for (const size of [32, 128]) {
  copyFileSync(new URL(`apps/extension/static/icon${size}.png`, root), new URL(`icon${size}.png`, store));
}

// apps/web/public first (the site's root addresses), else the repo root.
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json' };
const server = createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\.\.+/g, '');
  const file = [new URL(`apps/web/public${pathname}`, root), new URL(`.${pathname}`, root)].find((u) => {
    try {
      return statSync(u).isFile();
    } catch {
      return false;
    }
  });
  if (!file) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'content-type': TYPES[extname(pathname)] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const page = `http://127.0.0.1:${server.address().port}/store/src/shots.html`;

const shots = [
  ['1', 'screenshot-1.png', 1280, 800],
  ['2', 'screenshot-2.png', 1280, 800],
  ['3', 'screenshot-3.png', 1280, 800],
  ['4', 'screenshot-4.png', 1280, 800],
  ['5', 'screenshot-5.png', 1280, 800],
  ['promo', 'promo-small.png', 440, 280],
  ['marquee', 'promo-marquee.png', 1400, 560],
  // Edge Add-ons asks for a square store logo (300 x 300 recommended); Chrome takes the 128 px icon.
  ['edge', 'edge-logo-300.png', 300, 300],
  // The invite link's preview picture (WhatsApp / Discord): into the site's public folder
  ['og', '../apps/web/public/og.png', 1200, 630],
];
const run = promisify(execFile);
for (const [shot, file, w, h] of shots) {
  // The server runs in this process, so the event loop must stay free while Chrome runs (no execFileSync).
  await run(CHROME, [
    '--headless=new',
    // In a cloud session this runs as root, and Chrome's sandbox refuses root.
    ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []),
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=1',
    '--virtual-time-budget=3000',
    `--window-size=${w},${h}`,
    `--screenshot=${path(new URL(file, store))}`,
    `${page}?shot=${shot}`,
  ]);
  // Card PERF1 win 5: the same pixels, smaller (the link preview og.png is fetched by every chat app that shows a link).
  const out = new URL(file, store);
  writeFileSync(out, squeezePng(readFileSync(out)));
  console.log(`✓ store/${file}`);
}
server.close();

// The paste-ready listing texts (store/listing.mjs → store/listing-<lang>.txt).
await run(process.execPath, [path(new URL('scripts/store-listing.mjs', root))]);
console.log('✓ store/listing-en.txt, store/listing-tr.txt');

const { version } = JSON.parse(readFileSync(new URL('apps/extension/package.json', root), 'utf8'));
copyFileSync(new URL('apps/web/public/screenwithme-extension.zip', root), new URL(`screenwithme-${version}.zip`, store));
console.log(`✓ store/screenwithme-${version}.zip`);
