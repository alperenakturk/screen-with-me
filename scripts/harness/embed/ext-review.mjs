// Card EXT-REVIEW (owner, 2 Dec 2026): the extension's background (an MV3 service worker) is stopped by Chrome after
// ~30 s without messages and starts again on the next event with empty memory. Independent reviews found what was lost
// or left stale across such a restart; each part here stops the worker on purpose (CDP closes its target) and checks:
//  A) a tab event that wakes the worker waits for the saved film tabs: a film tab that went to our site is no film tab
//     any more (popup, "Close the film" never closes a room page);
//  B) the room tab closed while the worker was stopped: the film tab's room layer goes;
//  C) after the room left the film page (a new item), a restart doesn't play the old film again;
//  D) two "go" messages at once open one film tab, not two;
//  E) after a restart the overlay reconnects (its nonce is new) and the room still drives the film;
//  F) our site's page has one site bridge, also when it was loading while the extension went in (card EXT-FIX3);
//  G) the site's settings are where no page's content script can read them, and an older build's settings move there
//     once without a loss (review 9, E9-9).
// `REVIEW_ONLY=A,F` runs only these parts.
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

/** `REVIEW_ONLY=F` runs one part alone. */
const part = (name) => !process.env.REVIEW_ONLY || process.env.REVIEW_ONLY.split(',').includes(name);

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
  // The tab starts on an empty page that is "complete" too, without the extension's storage: a busy computer read that.
  await until(() => page.evaluate(`location.protocol === 'chrome-extension:' && document.readyState === 'complete'`), 10000);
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
  const offered = !!(await until(() => b.evaluate(`!document.getElementById('external').hidden && !document.getElementById('external-go').hidden`)));
  // What the room showed instead, for the log.
  const shown = offered ? '' : await b.evaluate(`JSON.stringify({ url: location.href, joined: document.documentElement.dataset.swmJoined, ext: document.documentElement.dataset.swmExtension, external: document.getElementById('external')?.hidden, go: document.getElementById('external-go')?.hidden, text: document.body.innerText.slice(0, 300) })`);
  check(offered, `${label}: the room shows "Go to the film"`, String(shown));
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
if (part('A')) {
  console.log('\n— A) A film tab goes to our site while the background is stopped —');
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
if (part('B')) {
  console.log('\n— B) The room tab closes while the background is stopped —');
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
if (part('C')) {
  console.log('\n— C) After the room left the film, a restart keeps the old film paused —');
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
if (part('D')) {
  console.log('\n— D) Two "go" messages at once open one film tab —');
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
if (part('E')) {
  console.log('\n— E) A restart while the film plays —');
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

// ---- F) One site bridge per page (card EXT-FIX3) ----
if (part('F')) {
  console.log('\n— F) One site bridge per page, also right after the install —');
  const b = await launch({ ext, width: 1280, height: 860, out: OUT });
  check(!b.loaded.error, 'F: the extension loads', JSON.stringify(b.loaded.error));
  /** How many bridges answer the site here (two: the room says "Two Moviemigo extensions are on"). */
  const bridges = () => b.evaluate(`new Promise((done) => {
    let n = 0;
    const on = (e) => { if (e.source === window && e.data?.source === 'screenwithme-extension' && e.data.type === 'store') n++; };
    addEventListener('message', on);
    window.postMessage({ source: 'screenwithme-site', type: 'store-hello' }, location.origin);
    setTimeout(() => { removeEventListener('message', on); done(n); }, 800);
  })`);
  await b.navigate(`${SITE}/`);
  await until(() => b.evaluate(`!!document.documentElement.dataset.swmExtension`), 8000);
  // (The first counts may hold the answer to the site's own hello too; a second bridge would stay in every count.)
  check(!!(await until(async () => (await bridges()) === 1, 8000)), 'a page opened with the extension on has one bridge', String(await bridges()));
  // Chrome's "installed" event may come after a page took the bridge by itself (seen on a busy computer).
  const id = b.loaded.result?.id;
  const info = await until(async () => (await b.browser('Target.getTargets')).result.targetInfos.find((t) => t.type === 'service_worker' && t.url.startsWith(`chrome-extension://${id}/`)));
  const said = await (await b.attach(info.targetId)).evaluate(`(chrome.runtime.onInstalled.dispatch({ reason: 'install' }), 'said')`);
  // wait-ok: a second bridge would be there within this time
  await b.sleep(1500);
  const after = await bridges();
  check(said === 'said' && after === 1, 'the "installed" event brings no second one', `${said}, ${after}`);
  // The page stays open, the extension goes and is installed again: its old bridge is dead there, the new one answers.
  await b.browser('Extensions.uninstall', { id });
  check((await bridges()) === 0, 'without the extension nothing answers');
  const again = await b.browser('Extensions.loadUnpacked', { path: ext });
  check(!again.error && !!(await until(async () => (await bridges()) === 1, 6000)), 'installed again: the open page gets a bridge that works', JSON.stringify(again.error));
  await b.browser('Extensions.uninstall', { id });
  await b.navigate(`${SITE}/`);
  check((await bridges()) === 0, 'a page opened without the extension has none');
  await b.browser('Extensions.loadUnpacked', { path: ext });
  check(!!(await until(async () => (await bridges()) === 1, 6000)), 'a first install: the open page gets its bridge without a reload');
  b.close();
}

// ---- G) The site's settings are out of the content scripts' reach (review 9, E9-9) ----
if (part('G')) {
  console.log("\n— G) No page's content script can read the site's settings —");
  const b = await launch({ ext, width: 1280, height: 860, out: OUT });
  check(!b.loaded.error, 'G: the extension loads', JSON.stringify(b.loaded.error));
  const local = () => inExtension(b, `chrome.storage.local.get(null).then((all) => JSON.stringify(all))`);
  // What an older build left: one key per setting, and the still older single object (its name is the older one).
  await inExtension(b, `chrome.storage.local.set({
    'site:name': { v: 'Moved Alex', at: 50 },
    'site:cid': { v: 'secret-browser-id', at: 40 },
    'site:lang': { v: 'tr', at: 40 },
    siteStore: { name: { v: 'Very old Alex', at: 10 }, avatar: { v: 'moved-avatar', at: 20 }, broken: 7 },
  }).then(() => 1)`);
  check(await stopWorker(b), 'the background is stopped (it starts again as after an update)');
  await b.navigate(`${SITE}/privacy.html`);
  /** The settings as our own site gets them from the bridge. */
  const asked = () => b.evaluate(`new Promise((done) => {
    const on = (e) => { if (e.source === window && e.data?.source === 'screenwithme-extension' && e.data.type === 'store') { removeEventListener('message', on); done(JSON.stringify(e.data.entries)); } };
    addEventListener('message', on);
    window.postMessage({ source: 'screenwithme-site', type: 'store-hello' }, location.origin);
    setTimeout(() => { removeEventListener('message', on); done('{}'); }, 1500);
  })`);
  const moved = JSON.parse((await until(async () => ((await asked()) ?? '').includes('Moved Alex') && (await asked()), 8000)) ?? '{}');
  check(moved.name?.v === 'Moved Alex' && moved.name.at === 50, 'the saved name came over, the newer one', JSON.stringify(moved.name));
  check(moved.avatar?.v === 'moved-avatar' && moved.avatar.at === 20, 'a setting only the oldest build had came over too', JSON.stringify(moved.avatar));
  check(moved.cid?.v === 'secret-browser-id' && !('broken' in moved), 'the browser id came over, a broken entry did not', JSON.stringify(Object.keys(moved)));
  const gone = await until(async () => !/site:|siteStore|secret-browser-id|Moved Alex/.test(await local()), 5000);
  check(!!gone, "nothing of it is left in the area content scripts can read", String(await local()).slice(0, 300));

  // The site saves a setting: it reaches the store (another page of the site gets it), never that area.
  await b.evaluate(`window.postMessage({ source: 'screenwithme-site', type: 'store-push', entries: { name: { v: 'New Alex', at: 60 }, avatar: { v: 'too old', at: 5 } } }, location.origin); 1`);
  const pushed = await until(async () => ((await asked()) ?? '').includes('New Alex') && JSON.parse(await asked()), 5000);
  check(pushed?.name?.v === 'New Alex' && pushed.avatar?.v === 'moved-avatar', 'a newer setting is saved, an older one never wins', JSON.stringify(pushed ?? null));
  check(await stopWorker(b), 'the background is stopped once more');
  const again = JSON.parse((await asked()) ?? '{}');
  check(again.name?.v === 'New Alex' && again.cid?.v === 'secret-browser-id', 'the settings are there after a restart', JSON.stringify(again.name));

  // A page that isn't ours: its content script's own world (what a broken-into page process could reach).
  const id = b.loaded.result?.id;
  const worlds = [];
  const off = b.onEvent((m) => {
    if (m.method === 'Runtime.executionContextCreated' && String(m.params.context.origin).startsWith(`chrome-extension://${id}`)) worlds.push(m.params.context.id);
  });
  await b.cdp('Runtime.enable');
  await b.navigate(`${FILM}/film`);
  await until(() => b.evaluate(`location.href.startsWith('${FILM}') && document.readyState === 'complete'`));
  await until(() => worlds.length > 0, 5000);
  off();
  const world = worlds.at(-1);
  const inWorld = async (expression) => {
    const r = await b.cdp('Runtime.evaluate', { expression, contextId: world, awaitPromise: true, returnByValue: true });
    return r.result?.result?.value ?? JSON.stringify(r.result?.exceptionDetails ?? r.error);
  };
  check((await inWorld('chrome.runtime.id')) === id, "the film page has the extension's content script", String(await inWorld('chrome.runtime.id')));
  const seen = String(await inWorld(`chrome.storage.local.get(null).then((all) => JSON.stringify(all))`));
  // (`swm-live`: is there a room, on which sites, hashed; `swm-lang`: the language of the extension's own texts.)
  const left = seen.startsWith('{') ? Object.keys(JSON.parse(seen)).filter((key) => !['swm-live', 'swm-lang'].includes(key)) : ['?'];
  check(left.length === 0 && JSON.parse(seen)['swm-lang'] === 'tr', "a content script's storage holds no setting of the site but the language", seen.slice(0, 300));
  const asking = (message) => inWorld(`Promise.race([chrome.runtime.sendMessage(${JSON.stringify(message)}).then((r) => (r == null ? 'nothing' : JSON.stringify(r)), () => 'nothing'), new Promise((r) => setTimeout(() => r('nothing'), 1500))])`);
  const answer = String(await asking({ type: 'store-get' }));
  check(answer === 'nothing', 'the background gives it nothing either', answer.slice(0, 200));
  await asking({ type: 'store-put', entries: { name: { v: 'Mallory', at: 9e15 } } });
  await b.navigate(`${SITE}/privacy.html`);
  const kept = await until(async () => ((await asked()) ?? '').includes('secret-browser-id') && JSON.parse(await asked()), 8000);
  check(kept?.name?.v === 'New Alex', "and takes no setting from it", JSON.stringify(kept?.name ?? null));
  b.close();
}

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
