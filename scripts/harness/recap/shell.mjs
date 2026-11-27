// Card RC4: the host's recap show reaches people on the film page too (real Chrome + the extension's overlay). The
// owner's report (23 Nov 2026): a friend on the film page never got the show. Here three people are in one room:
// Alex in the room view on our site, Sam on the film page in the overlay's room view, Robin on the film page with
// "👁 Show the page" on (the room view is a thin strip then, so the stage in the video's place had no size). The host
// (a fake fourth person, Casey) shows the recap: all three must see it on screen, Robin's strip gives way by itself;
// "Back to the video" ends it for all three.
//
//   npm run build:extension:dev ; server (8787, lab flag: `npm run dev -w @swm/server`) + site (5173)
//   FILM_VIDEO=film.webm node scripts/harness/embed/film-server.mjs
//   CHROME=/opt/pw-browsers/chromium node scripts/harness/recap/shell.mjs [site] [server-ws]
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from '../embed/cdp.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const EXT = join(here, '../../../apps/extension/dist');
const SITE = process.argv[2] ?? 'http://localhost:5173';
const WS = process.argv[3] ?? 'ws://localhost:8787';
const FILM = 'http://127.0.0.1:5299/film';
const OUT = process.env.OUT ?? join(here, 'shell');
const room = 'rcsh' + Math.random().toString(36).slice(2, 8);

let failed = 0;
const check = (ok, label, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && detail ? ` → ${detail}` : ''}`);
  if (!ok) failed++;
};
const until = async (fn, ms = 15000) => {
  for (let i = 0; i < ms / 250; i++) {
    const v = await fn().catch(() => null);
    if (v) return v;
    await new Promise((r) => setTimeout(r, 250));
  }
  return null;
};

/** The stage on screen in this document: its size, scene text, whether "Back to the video" shows, the page's strip. */
const STAGE = `JSON.stringify((() => {
  const s = document.querySelector('.rc-stage');
  const r = s?.getBoundingClientRect();
  return { on: !!s, w: Math.round(r?.width ?? 0), h: Math.round(r?.height ?? 0), peek: document.documentElement.classList.contains('shell-peek'), back: !!s?.querySelector('.rc-back:not([hidden])') };
})())`;

// Casey sets the room up with the film page and is its host (first in).
const casey = new WebSocket(`${WS}/api/rooms/${room}/ws`);
await new Promise((r) => casey.addEventListener('open', r));
casey.send(JSON.stringify({ t: 'hello', v: 3, name: 'Casey', cid: 'rcshCasey0001' }));
await new Promise((r) => setTimeout(r, 800));
casey.send(JSON.stringify({ t: 'load', media: { kind: 'page', url: FILM } }));

async function person(name) {
  const b = await launch({ ext: EXT, out: `${OUT}-${name}` });
  await b.navigate(`${SITE}/`);
  await b.sleep(1200);
  await b.evaluate(`localStorage.setItem('name', ${JSON.stringify(name)}); localStorage.setItem('avatar', 'elf'); localStorage.setItem('lang', 'en'); localStorage.setItem('tipsSeen', '1'); 1`);
  await b.navigate(`${SITE}/r/${room}#back`);
  return b;
}
/** The person presses "Go to the film" in the room and waits for the room view on the film page. */
async function toFilm(b, who) {
  const go = await until(() => b.evaluate(`!document.getElementById('external').hidden && !document.getElementById('external-go').hidden`));
  check(!!go, `${who} sees "Go to the film" in the room`);
  await b.evaluate(`document.getElementById('external-go').click(); 1`);
  // Card ALT3: the room asks first, then the film opens in its own tab; the checks below act on that tab.
  if (await until(() => b.evaluate(`!!document.querySelector('.confirm-dialog')`), 4000)) await b.evaluate(`document.querySelector('.confirm-dialog [data-confirm=yes]').click(); 1`);
  await b.useTab('127.0.0.1:5299');
  const inShell = await until(() => b.evalFrame('shell=1', `!!document.querySelector('#chat-input')`), 25000);
  check(!!inShell, `${who} is in the room view on the film page`);
  await b.sleep(2500);
}

const alex = await person('Alex');
const sam = await person('Sam');
const robin = await person('Robin');
await toFilm(sam, 'Sam');
await toFilm(robin, 'Robin');
// Robin looks at the page itself: "👁 Show the page" (the room view becomes a thin strip at the top).
await robin.evalFrame('shell=1', `(document.querySelector('.shell-peek').click(), 1)`);
await robin.sleep(1200);
check(JSON.parse(await robin.evalFrame('shell=1', STAGE)).peek, 'Robin is in "Show the page" (only the strip of the room view)');

casey.send(JSON.stringify({ t: 'recap-show', lab: true }));
const where = { Alex: [alex, (b) => b.evaluate(STAGE)], Sam: [sam, (b) => b.evalFrame('shell=1', STAGE)], Robin: [robin, (b) => b.evalFrame('shell=1', STAGE)] };
for (const [who, [b, read]] of Object.entries(where)) {
  const seen = await until(async () => {
    const s = JSON.parse(await read(b));
    return s.on && s.w > 200 && s.h > 120 ? s : null;
  });
  check(!!seen, `${who} sees the show on screen`, seen ? '' : await read(b));
  if (who === 'Robin') check(seen && !seen.peek, 'Robin\'s "Show the page" gave way to the room view for the show');
  if (seen) check(!seen.back, `${who} (a guest) has no "Back to the video"`);
}
await sam.sleep(4500);
await sam.shot('scene');
await robin.shot('scene');
await alex.shot('scene');

// The host ends it: gone for all three.
casey.send(JSON.stringify({ t: 'recap-end' }));
for (const [who, [b, read]] of Object.entries(where)) {
  const gone = await until(async () => !JSON.parse(await read(b)).on, 8000);
  check(!!gone, `"Back to the video" ends it for ${who}`);
}

casey.close();
for (const b of [alex, sam, robin]) b.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
