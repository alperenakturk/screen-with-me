// Card EXT9-2: "Not the film?" on the film page. The page has a big "ad" video above the film (film-server `/two`);
// the automatic pick takes the big one, as the betting banner on the owner's evening did. The card shows over the
// film's corner (an island: visible and clickable through the overlay), its 🎯 opens the video pick, the film is
// picked, the card goes; it hides while the film page is in full screen (QA7); ✕ closes it for this film; it never
// stays over a film that plays.
//
//   npm run build:extension:dev · npm run dev · FILM_VIDEO=video.webm node scripts/harness/embed/film-server.mjs
//   CHROME=/opt/pw-browsers/chromium node scripts/harness/embed/film-help.mjs [extension-dist] [site] [server-ws]
import { resolve } from 'node:path';
import { launch } from './cdp.mjs';

const EXT = resolve(process.argv[2] ?? 'apps/extension/dist');
const SITE = process.argv[3] ?? 'http://localhost:5173';
const WS = process.argv[4] ?? 'ws://localhost:8787';
const FILM = 'http://127.0.0.1:5299';
const SHELL = `document.querySelector('iframe[data-swm-shell]')`;

let failed = 0;
const check = (ok, text, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}${!ok && detail ? ` → ${detail}` : ''}`);
};
async function until(fn, ms = 12000) {
  for (let t = 0; t < ms; t += 250) {
    const value = await fn();
    if (value) return value;
    await new Promise((r) => setTimeout(r, 250));
  }
  return null;
}

const room = 'help' + Math.random().toString(36).slice(2, 7);
const a = await launch({ ext: EXT, out: resolve('film-help') });
await a.navigate(`${SITE}/`);
await a.sleep(1200);
await a.evaluate(`localStorage.setItem('name', 'Sam'); localStorage.setItem('lang', 'en'); localStorage.setItem('tipsSeen', '1'); 1`);
await a.navigate(`${SITE}/r/${room}`);
await until(() => a.evaluate(`!!document.querySelector('#name-form #name')`));
await a.evaluate(`document.getElementById('name-form').requestSubmit(); 1`);
await until(() => a.evaluate(`document.documentElement.dataset.swmJoined === '1'`));

// Riley keeps the room company (and moves it to other films).
const ws = new WebSocket(`${WS}/api/rooms/${room}/ws`);
await new Promise((r) => ws.addEventListener('open', r));
ws.send(JSON.stringify({ t: 'hello', v: 3, name: 'Riley' }));
const riley = (m) => ws.send(JSON.stringify(m));

await a.evaluate(`(() => { const i = document.getElementById('media-input'); i.value = '${FILM}/two'; i.form.querySelector('button[value=load]').click(); return 1; })()`);
await until(() => a.evaluate(`!!document.querySelector('.confirm-dialog')`));
await a.evaluate(`document.querySelector('.confirm-dialog .btn.primary')?.click(); 1`);
// Card ALT3: the film opens in its own tab (the room stays in this one): the checks below act on the film's tab.
check(await a.useTab('/two'), 'the film opens in its own tab');
const focusOf = `(() => { const f = document.querySelector('[data-swm-focus]'); return f ? (f.querySelector('video') ?? f).id : null; })()`;
const auto = await until(async () => (await a.evaluate(`location.pathname === '/two' && ${focusOf}`)) || null, 20000);
check(auto === 'big', 'the automatic pick took the big "ad" video (the wrong picture in the film\'s place)', String(auto));

const helpBox = `(() => { const h = document.getElementById('film-help'); if (!h || h.hidden) return null; const r = h.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height, text: h.textContent }; })()`;
const box = await until(() => a.evalFrame('shell=1', helpBox), 6000);
check(!!box && /Is this your film|Film bu mu/.test(box.text), '"Is this your film?" (first step 2) shows over the film with 🎯 Pick video and 👁 Show page', JSON.stringify(box));
// It is an island of the overlay: the clip path keeps it (a rectangle at its place), so it is seen and clickable.
const island = box && (await a.evaluate(`(() => { const c = getComputedStyle(${SHELL}).clipPath; return [...c.matchAll(/M\\s*(-?[\\d.]+)[\\s,]+(-?[\\d.]+)/g)].map((m) => [+m[1], +m[2]]); })()`));
check(!!island && island.some(([x, y]) => Math.abs(x - box.x) <= 2 && Math.abs(y - box.y) <= 2), 'the card is an island of the overlay (visible through the hole)', JSON.stringify({ box, island }));
await a.shot('card');

// 🎯 on the card opens the pick; the film (the small video) is chosen; the card is gone.
await a.evalFrame('shell=1', `document.querySelector('#film-help .btn.primary').click(); 1`);
const picking = await until(() => a.evaluate(`!!document.querySelector('swm-picker')`), 5000);
check(!!picking, 'the card\'s 🎯 Pick video shows the film page with "Sync this" buttons');
const at = await a.center('#small');
await a.sleep(700);
if (at) await a.click(at.x, at.y);
const chosen = await until(async () => (await a.evaluate(focusOf)) === 'small', 8000);
check(!!chosen, 'the film is picked: the hole holds the film now');
const gone = await until(async () => !(await a.evalFrame('shell=1', helpBox)), 4000);
check(!!gone, 'after picking, the card is gone');

// A next film: the card comes back; ✕ closes it for this film and it stays closed.
// The film's tab follows the room to the next film by itself (card ALT1).
riley({ t: 'load', media: { kind: 'page', url: `${FILM}/film` } });
await until(async () => (await a.evaluate(`location.pathname === '/film' && !!document.querySelector('[data-swm-focus]')`)) || null, 20000);
check(!!(await until(() => a.evalFrame('shell=1', helpBox), 6000)), 'the next film shows the card again');
// Card QA7 (4): while the film page is in full screen (EXT-FS: the page root with our layer) the card is hidden; after
// it, it is back (still within its 20 s).
await a.evaluate(`document.querySelector('video').requestFullscreen().then(() => 1, () => 0)`);
const inFs = await until(() => a.evalFrame('shell=1', `document.getElementById('theater').classList.contains('fake-fs')`), 6000);
check(!!inFs, 'QA7: the film page goes full screen (the room follows)');
check(!!(await until(async () => !(await a.evalFrame('shell=1', helpBox)), 3000)), 'QA7: the card is hidden while the film page is in full screen');
await a.shot('fullscreen');
await a.evaluate(`document.fullscreenElement ? document.exitFullscreen().then(() => 1) : 1`);
check(!!(await until(() => a.evalFrame('shell=1', helpBox), 4000)), 'QA7: after full screen the card is back');
await a.evalFrame('shell=1', `document.querySelector('#film-help .film-help-close').click(); 1`);
await a.sleep(1500);
check(!(await a.evalFrame('shell=1', helpBox)), '✕ closes it and it stays closed for this film');

ws.close();
a.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
