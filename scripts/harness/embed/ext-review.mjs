// Card EXT-REVIEW (owner, 2 Dec 2026): the extension's background (an MV3 service worker) is stopped by Chrome after
// ~30 s without messages and starts again on the next event with empty memory. Independent reviews found what was lost
// or left stale across such a restart; each part here stops the worker on purpose (CDP closes its target) and checks:
//  A) a tab event that wakes the worker waits for the saved film tabs: a film tab that went to our site is no film tab
//     any more (popup, "Close the film" never closes a room page);
//  B) the room tab closed while the worker was stopped: the film tab's room layer goes;
//  C) after the room left the film page (a new item), a restart doesn't play the old film again;
//  D) two "go" messages at once open one film tab, not two;
//  E) after a restart the overlay reconnects (its nonce is new) and the room still drives the film.
//
//   FILM_VIDEO=video.webm node scripts/harness/embed/film-server.mjs
//   node scripts/harness/embed/ext-review.mjs [site] [server-ws]
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { launch } from './cdp.mjs';

const SITE = process.argv[2] ?? 'http://localhost:8787';
const WS = process.argv[3] ?? 'ws://localhost:8787';
const FILM = 'http://127.0.0.1:5299';
const OUT = resolve('ext-review-test');

let failed = 0;
const check = (ok, text, detail = '') => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}${!ok && detail ? ` → ${detail}` : ''}`);
};
async function until(fn, ms = 12000) {
  for (let t = 0; t < ms; t += 250) {
    const value = await fn();
    if (value) return value;
    // wait-ok: the until-loop's poll interval (it returns as soon as the state is there)
    await new Promise((r) => setTimeout(r, 250));
  }
  return null;
}

/** Builds the extension (development) and points it at SITE. */
function buildExt() {
  execFileSync('node', ['build.mjs', '--dev'], { cwd: 'apps/extension', stdio: 'ignore' });
  const dest = mkdtempSync(join(tmpdir(), 'swm-ext-'));
  cpSync('apps/extension/dist', dest, { recursive: true });
  for (const name of readdirSync(dest)) {
    const file = join(dest, name);
    if (statSync(file).isDirectory() || !/\.(js|json)$/.test(name)) continue;
    const text = readFileSync(file, 'utf8');
    if (text.includes('http://localhost:5173')) writeFileSync(file, text.replaceAll('http://localhost:5173', SITE));
  }
  return dest;
}

/** A fake friend who puts film pages in the room. */
async function fakeUser(room, name) {
  const ws = new WebSocket(`${WS}/api/rooms/${room}/ws`);
  await new Promise((r) => ws.addEventListener('open', r));
  ws.send(JSON.stringify({ t: 'hello', v: 3, name }));
  return { send: (m) => ws.send(JSON.stringify({ ...m, at: Date.now() })), close: () => ws.close() };
}

const pages = async (b) => (await b.browser('Target.getTargets')).result.targetInfos.filter((t) => t.type === 'page');
const filmTabs = async (b) => (await pages(b)).filter((t) => t.url.startsWith(FILM));
const overlayUp = async (b, room) => (await b.browser('Target.getTargets')).result.targetInfos.some((t) => t.url.includes(`/r/${room}?shell=1`));

/** Stops the extension's service worker (as Chrome does when it is idle); true once it is gone. */
async function stopWorker(b) {
  const id = b.loaded.result?.id;
  const worker = (await b.browser('Target.getTargets')).result.targetInfos.find((t) => t.type === 'service_worker' && t.url.startsWith(`chrome-extension://${id}/`));
  if (!worker) return true;
  // Card NIGHT1: with a film playing, the film tab's frames wake the worker again at once, and CI now and then never saw
  // the old worker gone (PR #1009, #1012). It stopped all the same when the trail has a new "background start" line:
  // either counts. And a close that was ignored is asked again, three times at most.
  const starts = async () => (String(await trail(b)).match(/background start/g) ?? []).length;
  const before = await starts();
  const gone = () => until(async () => !(await b.browser('Target.getTargets')).result.targetInfos.some((t) => t.targetId === worker.targetId), 2500);
  for (let attempt = 0; attempt < 3; attempt++) {
    await b.browser('Target.closeTarget', { targetId: worker.targetId });
    if (await gone()) return true;
    if ((await starts()) > before) return true;
  }
  return false;
}

/** Runs `expression` in an extension page (the popup, opened in a tab of its own). */
async function inExtension(b, expression) {
  const id = b.loaded.result?.id;
  const created = await b.browser('Target.createTarget', { url: `chrome-extension://${id}/popup.html`, background: true });
  const page = await b.attach(created.result.targetId);
  await until(() => page.evaluate(`document.readyState === 'complete'`), 5000);
  const value = await page.evaluate(expression);
  await b.browser('Target.closeTarget', { targetId: created.result.targetId });
  return value;
}
const savedFilmTabs = (b) => inExtension(b, `chrome.storage.session.get('sessions').then((s) => (s.sessions ?? []).map((e) => e.tabId))`);
const trail = (b) => inExtension(b, `chrome.storage.session.get('trail').then((s) => (s.trail ?? []).join('\\n'))`);

/** A browser with the extension, Alex in a fresh room, and Sam who put the film page in. `go`: Alex opens the film. */
async function start(ext, label, go = true) {
  const b = await launch({ ext, width: 1280, height: 860, out: OUT, args: ['--autoplay-policy=no-user-gesture-required'] });
  check(!b.loaded.error, `${label}: the extension loads`, JSON.stringify(b.loaded.error));
  await b.navigate(`${SITE}/`);
  await until(() => b.evaluate(`!!document.documentElement.dataset.swmExtension`), 8000);
  await b.evaluate(`localStorage.setItem('name', 'Alex'); localStorage.setItem('lang', 'en'); localStorage.setItem('tipsSeen', '1'); 1`);
  const room = 'rev' + Math.random().toString(36).slice(2, 7);
  await b.navigate(`${SITE}/r/${room}`);
  await until(() => b.evaluate(`document.documentElement.dataset.swmJoined === '1' || !!document.querySelector('#name-form:not([hidden]) #name')`));
  await b.evaluate(`(() => { const f = document.getElementById('name-form'); if (f && f.offsetParent && document.documentElement.dataset.swmJoined !== '1') f.requestSubmit(); return 1; })()`);
  check(!!(await until(() => b.evaluate(`document.documentElement.dataset.swmJoined === '1'`))), `${label}: Alex is in the room`);
  const sam = await fakeUser(room, 'Sam');
  sam.send({ t: 'load', media: { kind: 'page', url: `${FILM}/film` } });
  check(!!(await until(() => b.evaluate(`!document.getElementById('external').hidden && !document.getElementById('external-go').hidden`))), `${label}: the room shows "Go to the film"`);
  let film = null;
  if (go) {
    await b.evaluate(`document.getElementById('external-go').click(); 1`);
    if (await until(() => b.evaluate(`!!document.querySelector('.confirm-dialog [data-confirm=yes]')`), 5000)) await b.evaluate(`document.querySelector('.confirm-dialog [data-confirm=yes]').click(); 1`);
    film = await until(async () => (await filmTabs(b))[0]);
    check(!!film, `${label}: the film opens in a tab of its own`);
    check(!!(await until(() => overlayUp(b, room), 15000)), `${label}: the room's layer is up on the film tab`);
  }
  return { b, room, sam, film };
}

const ext = buildExt();

// ---- A) A film tab that went to our site while the worker was stopped ----
console.log('\n— A) A film tab goes to our site while the background is stopped —');
{
  const { b, room, sam, film } = await start(ext, 'A');
  if (film) {
    check(await stopWorker(b), 'the background is stopped');
    const tab = await b.attach(film.targetId);
    // The person types our room's address into the film tab: the event wakes the worker.
    await tab.cdp('Page.navigate', { url: `${SITE}/r/${room}` });
    const saved = await until(async () => {
      const ids = await savedFilmTabs(b);
      return Array.isArray(ids) && ids.length === 0 ? 'empty' : null;
    }, 10000);
    check(saved === 'empty', 'the tab that shows our site is no film tab any more', JSON.stringify(await savedFilmTabs(b)));
    // "Close the film" in the first room tab must never close a tab that shows the room.
    await until(() => b.evaluate(`!!document.getElementById('alt-film-close')`), 3000);
    await b.evaluate(`document.getElementById('alt-film-close')?.click(); 1`);
    // wait-ok: proving that nothing is closed needs a fixed time for the extension to have acted
    await b.sleep(1500);
    check((await pages(b)).some((t) => t.targetId === film.targetId), 'the other tab (now a room page) is still open');
    check(String(await b.evaluate('location.href')).includes(`/r/${room}`), "the room's own tab stays on the room");
  }
  sam.close();
  b.close();
}

// ---- B) The room tab closed while the worker was stopped ----
console.log('\n— B) The room tab closes while the background is stopped —');
{
  const { b, room, sam, film } = await start(ext, 'B');
  if (film) {
    const roomTab = (await pages(b)).find((t) => t.url.includes(`/r/${room}`) && !t.url.includes('shell=1'));
    check(await stopWorker(b), 'the background is stopped');
    await b.browser('Target.closeTarget', { targetId: roomTab.targetId });
    const tab = await b.attach(film.targetId);
    const gone = await until(() => tab.evaluate(`!document.querySelector('iframe[data-swm-shell]')`), 10000);
    check(!!gone, "the film tab's room layer goes (the room tab is closed)");
    check((await filmTabs(b)).length === 1, 'the film tab itself stays open as a plain page');
  }
  sam.close();
  b.close();
}

// ---- C) The room left the film page; a restart must not play the old film again ----
console.log('\n— C) After the room left the film, a restart keeps the old film paused —');
{
  const { b, room, sam, film } = await start(ext, 'C');
  if (film) {
    const tab = await b.attach(film.targetId);
    sam.send({ t: 'play', position: 5 });
    const playing = await until(() => tab.evaluate(`(() => { const v = document.querySelector('video'); return !!v && !v.paused; })()`), 15000);
    check(!!playing, 'the film plays in the film tab');
    // The room moves on to something that isn't a film page: the layer detaches (the film pauses).
    sam.send({ t: 'load', media: { kind: 'html5', url: 'http://127.0.0.1:5300/video.webm' } });
    const paused = await until(() => tab.evaluate(`document.querySelector('video')?.paused === true`), 10000);
    check(!!paused, 'the film pauses when the room moves on');
    check(await stopWorker(b), 'the background is stopped');
    // wait-ok: the frames and the overlay reconnect (0.5–1 s) and would replay the old state within this time
    await b.sleep(4000);
    check((await tab.evaluate(`document.querySelector('video')?.paused`)) === true, 'after the restart the old film is still paused (no replayed state)');
    check(await overlayUp(b, room), 'the room layer is still on the film tab');
  }
  sam.close();
  b.close();
}

// ---- D) Two "go" at once ----
console.log('\n— D) Two "go" messages at once open one film tab —');
{
  const { b, sam } = await start(ext, 'D', false);
  // The room id comes from the page's own address and the film address is a fixed literal (no value built into code).
  await b.evaluate(`(() => { const roomId = location.pathname.split('/')[2]; for (let i = 0; i < 2; i++) window.postMessage({ source: 'screenwithme-site', type: 'go', roomId, url: 'http://127.0.0.1:5299/film' }, location.origin); return 1; })()`);
  await until(async () => (await filmTabs(b)).length > 0, 10000);
  // wait-ok: a second tab would be created within this time
  await b.sleep(2000);
  check((await filmTabs(b)).length === 1, 'one film tab', String((await filmTabs(b)).length));
  sam.close();
  b.close();
}

// ---- E) A restart while the film plays: the overlay reconnects and the room still drives the film ----
console.log('\n— E) A restart while the film plays —');
{
  const { b, room, sam, film } = await start(ext, 'E');
  if (film) {
    const tab = await b.attach(film.targetId);
    sam.send({ t: 'play', position: 5 });
    check(!!(await until(() => tab.evaluate(`(() => { const v = document.querySelector('video'); return !!v && !v.paused; })()`), 15000)), 'the film plays');
    for (let i = 1; i <= 2; i++) {
      check(await stopWorker(b), `restart ${i}: the background is stopped`);
      // wait-ok: the frames and the overlay reconnect after 0.5–1 s
      await b.sleep(2500);
      sam.send({ t: 'pause', position: 20 + i });
      check(!!(await until(() => tab.evaluate(`document.querySelector('video')?.paused === true`), 10000)), `restart ${i}: a pause from the room reaches the film`);
      sam.send({ t: 'play', position: 20 + i });
      check(!!(await until(() => tab.evaluate(`document.querySelector('video')?.paused === false`), 10000)), `restart ${i}: a play from the room reaches the film`);
    }
    check(await overlayUp(b, room), 'the room layer is still on the film tab');
    const steps = String(await trail(b));
    check((steps.match(/background start/g) ?? []).length >= 3, 'the trail shows the restarts', steps.slice(-400));
  }
  sam.close();
  b.close();
}

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
