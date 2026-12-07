// Card EXT-FS (owner's pick A, 2 Dec 2026): a film site that puts its bare <video> (or its player box) in full screen
// must not hide the room's layer (rail, chat, cameras). The page root is the wrapper: it already holds the overlay, so
// the film page's request goes to `document.documentElement` and the room's full screen look follows. Cases:
//  A) the site's button calls `video.requestFullscreen()` (a real mouse click), Esc leaves, the page is as before;
//  B) the prefixed `webkitRequestFullscreen()` (Safari's `webkitEnterFullscreen` where it exists), the site's own "exit" button (`document.exitFullscreen()`) leaves;
//  C) the player box's `requestFullscreen()` (container) and its promise resolves;
//  D) the video's native ⛶ (the browser's own control: no page script, simulated from an isolated world) switches to
//     the page root at once;
//  E) "Show the page" (no room view): the site's own full screen is left alone;
//  F) a player frame of another origin: its ⛶ asks the room (a frame can't put the top page in full screen);
//  G) (owner: "the same as our normal site") the film page's full screen against the room's own full screen with a video
//     file: the same rail at the same place and size, Enter opens the rail's message box, a friend's message shows as
//     the same bubble; both shots (`ext-fs-test-g-film.png`, `ext-fs-test-g-site.png`) for the first look.
// With a display (`xvfb-run -a node …`) Chrome runs headful (real mouse routing). Chrome's own Esc ignores keys sent by
// test tools (headless or not), so `exitFullscreen()`, the same exit, stands in for it after the key is tried.
//
//   FILM_VIDEO=video.webm node scripts/harness/embed/film-server.mjs
//   node scripts/harness/embed/ext-fs.mjs [site] [server-ws]
import { cpSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { launch } from './cdp.mjs';

const SITE = process.argv[2] ?? 'http://localhost:8787';
const WS = process.argv[3] ?? 'ws://localhost:8787';
const FILM = 'http://127.0.0.1:5299';
const OUT = resolve('ext-fs-test');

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
  execFileSync('node', ['build.mjs', '--dev'], {
    cwd: 'apps/extension',
    stdio: 'ignore',
  });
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

async function fakeUser(room, name) {
  const ws = new WebSocket(`${WS}/api/rooms/${room}/ws`);
  await new Promise((r) => ws.addEventListener('open', r));
  ws.send(JSON.stringify({ t: 'hello', v: 3, name }));
  return {
    send: (m) => ws.send(JSON.stringify({ ...m, at: Date.now() })),
    close: () => ws.close(),
  };
}

const HEADFUL = !!process.env.DISPLAY;
const b = await launch({
  ext: buildExt(),
  width: 1280,
  height: 800,
  out: OUT,
  headless: !HEADFUL,
  args: ['--autoplay-policy=no-user-gesture-required'],
});
check(!b.loaded.error, 'the extension loads', JSON.stringify(b.loaded.error));
await b.navigate(`${SITE}/`);
await until(() => b.evaluate(`!!document.documentElement.dataset.swmExtension`), 8000);
await b.evaluate(`localStorage.setItem('name', 'Alex'); localStorage.setItem('lang', 'en'); localStorage.setItem('tipsSeen', '1'); 1`);
const room = 'fs' + Math.random().toString(36).slice(2, 7);
await b.navigate(`${SITE}/r/${room}`);
await until(() => b.evaluate(`document.documentElement.dataset.swmJoined === '1' || !!document.querySelector('#name-form:not([hidden]) #name')`));
await b.evaluate(`(() => { const f = document.getElementById('name-form'); if (f && f.offsetParent && document.documentElement.dataset.swmJoined !== '1') f.requestSubmit(); return 1; })()`);
check(!!(await until(() => b.evaluate(`document.documentElement.dataset.swmJoined === '1'`))), 'Alex is in the room');
const sam = await fakeUser(room, 'Sam');
sam.send({ t: 'load', media: { kind: 'page', url: `${FILM}/barefs` } });
await until(() => b.evaluate(`!document.getElementById('external').hidden && !document.getElementById('external-go').hidden`));
await b.evaluate(`document.getElementById('external-go').click(); 1`);
if (await until(() => b.evaluate(`!!document.querySelector('.confirm-dialog [data-confirm=yes]')`), 5000)) await b.evaluate(`document.querySelector('.confirm-dialog [data-confirm=yes]').click(); 1`);
check(await b.useTab(`${FILM}/barefs`), 'the film opens in a tab of its own');
// Room view: the overlay is up, the guard is in, the video sits in the hole.
const roomView = await until(
  () =>
    b.evaluate(`document.documentElement.hasAttribute('data-swm-room') && !!document.querySelector('[data-swm-focus]') && !Element.prototype.requestFullscreen.toString().includes('[native code]')`),
  20000,
);
check(!!roomView, 'the film tab is in room view (overlay, guard, the video in the hole)');
await until(() => b.evalFrame('shell=1', `!!document.getElementById('theater')`), 15000);
// wait-ok: the hole opens two frames after focus and the site settles its layout
await b.sleep(1500);

const IN_FS = `document.getElementById('theater').classList.contains('fake-fs')`;
const PAGE_FS = `document.fullscreenElement === document.documentElement`;
/** What a full screen that keeps our layer looks like, from the film page and from the room in the overlay. */
const OVERLAY = `(() => {
  const s = document.querySelector('iframe[data-swm-shell]');
  if (!s) return { overlay: false };
  const r = s.getBoundingClientRect(), cs = getComputedStyle(s);
  const fsEl = document.fullscreenElement;
  return {
    overlay: cs.display !== 'none' && cs.visibility !== 'hidden' && r.width >= innerWidth - 1 && r.height >= innerHeight - 1,
    inFsTree: !!fsEl && fsEl.contains(s),
    root: fsEl === document.documentElement,
    focus: !!document.querySelector('[data-swm-focus]'),
  };
})()`;
/** The film page's own state, to prove the page is exactly as before after leaving full screen. */
const SNAPSHOT = `(() => {
  const v = document.getElementById('v'), box = document.getElementById('box');
  return JSON.stringify({ parent: v.parentElement && v.parentElement.id, next: v.nextElementSibling && v.nextElementSibling.id, vStyle: v.getAttribute('style'), vClass: v.className,
    boxStyle: box.getAttribute('style'), boxParent: box.parentElement.tagName, htmlStyle: document.documentElement.getAttribute('style'),
    bodyStyle: document.body.getAttribute('style'), wrappers: document.querySelectorAll('[data-swm-fs]').length, controls: v.controls });
})()`;
const before = await b.evaluate(SNAPSHOT);

async function inFullscreen(label) {
  const on = await until(async () => (await b.evaluate(PAGE_FS)) && (await b.evalFrame('shell=1', IN_FS)), 6000);
  check(
    !!on,
    `${label}: the whole film page is full screen and the room shows its full screen look`,
    JSON.stringify(await b.evaluate(`document.fullscreenElement && document.fullscreenElement.tagName`)),
  );
  const o = await b.evaluate(OVERLAY);
  check(o?.overlay && o.inFsTree && o.root, `${label}: the room's layer is inside the full screen and covers the screen`, JSON.stringify(o));
  check(o?.focus === true, `${label}: the film stays in the room's frame (hole fitting kept)`);
  const dock = await until(() => b.evalFrame('shell=1', `(() => { const d = document.getElementById('fs-dock'); return !!d && d.getClientRects().length > 0; })()`), 4000);
  check(!!dock, `${label}: the rail is on screen`);
  // Card QA7 (4): the "Is this your film?" first-step card never shows over the film in full screen.
  // (The room's half-second tick hides it.)
  const helpGone = await until(async () => (await b.evalFrame('shell=1', `(() => { const h = document.getElementById('film-help'); return !h || h.hidden; })()`)) === true, 1500);
  check(!!helpGone, `${label}: QA7: no first-step card over the film in full screen`);
  return !!on;
}
async function leftFullscreen(label) {
  const off = await until(async () => !(await b.evaluate('!!document.fullscreenElement')) && !(await b.evalFrame('shell=1', IN_FS)), 6000);
  check(!!off, `${label}: full screen is left, the room's full screen look too`);
  // wait-ok: the overlay re-reports its layout after the window size changes
  await b.sleep(600);
  check((await b.evaluate(SNAPSHOT)) === before, `${label}: the film page is exactly as before`, `${await b.evaluate(SNAPSHOT)} vs ${before}`);
  check(!!(await b.evaluate(`document.documentElement.hasAttribute('data-swm-room') && !!document.querySelector('[data-swm-focus]')`)), `${label}: room view is back`);
  if (!off) {
    await b.evaluate(`document.fullscreenElement && document.exitFullscreen(); 1`);
    await b.evalFrame('shell=1', `document.getElementById('dock-exit')?.click(); 1`);
    // wait-ok: settle before the next case
    await b.sleep(800);
  }
}
/** `CASES=B,C` runs only those cases (debugging); all by default. */
const only = process.env.CASES ? process.env.CASES.split(',') : null;
const run = (name) => !only || only.includes(name);
const resetLog = () => b.evaluate(`window.__fs = { calls: 0, resolved: 0, rejected: 0, changes: [] }; 1`);
const fsLog = () => b.evaluate(`JSON.stringify(window.__fs)`);

// ---- A) The site's button: video.requestFullscreen(), a real mouse click; Esc leaves ----
if (run('A')) {
  console.log('\n— A) The site’s own button puts the bare video in full screen —');
  await resetLog();
  const vfs = await b.center('#vfs');
  if (vfs) await b.click(vfs.x, vfs.y);
  if (await inFullscreen('A')) {
    await b.shot('a-bare-video');
    const log = JSON.parse(await fsLog());
    check(log.calls === 1 && log.resolved === 1 && !log.changes.includes('VIDEO'), 'A: the site’s promise resolved and the video was never alone in full screen', JSON.stringify(log));
    // wait-ok: the room's full screen must hold, not bounce (the site follows the change, nothing asks again)
    await b.sleep(1500);
    check(!!(await b.evaluate(PAGE_FS)) && !!(await b.evalFrame('shell=1', IN_FS)), 'A: the full screen holds');
    await b.press('Escape', 'Escape', 27);
    // Chrome's own Esc (it leaves full screen in the browser, no page sees it first) ignores a key sent by the test
    // tools, headless or not (checked on a plain page too); the page's exitFullscreen() is the same exit.
    if (await b.evaluate('!!document.fullscreenElement')) {
      // wait-ok: give the key a moment before falling back
      await b.sleep(500);
      if (await b.evaluate('!!document.fullscreenElement')) {
        console.log('  (Chrome ignores a test tool’s Esc: exitFullscreen stands in for it)');
        await b.evaluate(`document.exitFullscreen().then(() => 1)`);
      }
    }
  }
  await leftFullscreen('A (Esc)');
}

// ---- B) webkitEnterFullscreen, then the site's own exit button ----
if (run('B')) {
  console.log('\n— B) webkitRequestFullscreen and the site’s exit button —');
  await resetLog();
  await b.evaluate(`document.getElementById('wfs').click(); 1`);
  if (await inFullscreen('B')) {
    await b.evaluate(`document.getElementById('exitfs').click(); 1`);
  }
  await leftFullscreen('B (site’s exit)');
}

// ---- C) The player box (a container) ----
if (run('C')) {
  console.log('\n— C) The player box goes full screen —');
  await resetLog();
  await b.evaluate(`document.getElementById('boxfs').click(); 1`);
  if (await inFullscreen('C')) {
    const log = JSON.parse(
      (await until(async () => {
        const l = await fsLog();
        return JSON.parse(l).resolved ? l : null;
      }, 3000)) ?? (await fsLog()),
    );
    check(log.resolved === 1 && log.rejected === 0, 'C: the box’s requestFullscreen promise resolved', JSON.stringify(log));
    // The site's ⛶ pressed again while the page is full screen: most players then call exitFullscreen.
    await b.evaluate(`document.exitFullscreen().then(() => 1)`);
  }
  await leftFullscreen('C');
}

// ---- D) The video's native ⛶ (no page script runs; the browser puts the video itself in the top layer) ----
if (run('D')) {
  console.log('\n— D) The video’s own (native) ⛶ —');
  const tree = (await b.cdp('Page.getFrameTree')).result.frameTree;
  const world = await b.cdp('Page.createIsolatedWorld', {
    frameId: tree.frame.id,
    worldName: 'native-control',
  });
  await b.cdp('Runtime.evaluate', {
    expression: `document.getElementById('v').requestFullscreen().then(() => 1, () => 0)`,
    contextId: world.result.executionContextId,
    awaitPromise: true,
    userGesture: true,
  });
  if (await inFullscreen('D')) await b.evaluate(`document.exitFullscreen().then(() => 1)`);
  await leftFullscreen('D');
}

// ---- E) "Show the page": the person sees the film page as is, the site's full screen is its own ----
if (run('E')) {
  console.log('\n— E) Show the page: the site’s own full screen —');
  await b.evalFrame('shell=1', `document.querySelector('button.shell-peek')?.click(); 1`);
  const bar = await until(() => b.evaluate(`!document.documentElement.hasAttribute('data-swm-room')`), 5000);
  check(!!bar, 'E: "Show the page" leaves room view');
  if (bar) {
    await resetLog();
    await b.evaluate(`document.getElementById('vfs').click(); 1`);
    const native = await until(() => b.evaluate(`document.fullscreenElement === document.getElementById('v')`), 4000);
    check(!!native, 'E: outside room view the site’s own full screen works as the site made it');
    await b.evaluate(`document.fullscreenElement && document.exitFullscreen().then(() => 1)`);
    check(!!(await until(() => b.evaluate(`!document.fullscreenElement`), 4000)), 'E: and leaves');
  }
}

// ---- F) A player frame of another origin ----
if (run('F')) {
  console.log('\n— F) The ⛶ of a player frame of another origin —');
  sam.send({ t: 'load', media: { kind: 'page', url: `${FILM}/film-nested` } });
  check(await b.useTab(`${FILM}/film-nested`), 'F: the film tab follows the room to the next film');
  const ready = await until(() => b.evaluate(`document.documentElement.hasAttribute('data-swm-room') && !!document.querySelector('iframe[data-swm-focus]')`), 20000);
  check(!!ready, 'F: room view, the player frame in the hole');
  await until(() => b.evalFrame('shell=1', `!!document.getElementById('theater')`), 15000);
  // wait-ok: the hole opens two frames after focus and the site settles its layout
  await b.sleep(1500);
  const f = await b.evaluate(`(() => { const r = document.querySelector('iframe[data-swm-focus]').getBoundingClientRect(); return { x: r.left, y: r.top }; })()`);
  const btn = await b.evalFrame('/player', `(() => { const r = document.getElementById('fs').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`);
  if (f && btn) await b.click(f.x + btn.x, f.y + btn.y);
  if (await inFullscreen('F')) await b.evaluate(`document.exitFullscreen().then(() => 1)`);
  const off = await until(async () => !(await b.evaluate('!!document.fullscreenElement')) && !(await b.evalFrame('shell=1', IN_FS)), 6000);
  check(!!off, 'F: full screen is left');
}

// ---- G) The film page's full screen looks and acts like the room's own full screen ----
if (run('G')) {
  console.log('\n— G) The same as our own full screen —');
  /** The rail, the film's box and the message bubbles, measured inside the room (the overlay's site or the room tab). */
  const LOOK = `(() => {
    const box = (e) => { if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) }; };
    const toast = document.querySelector('.toasts .toast');
    return { dock: box(document.getElementById('fs-dock')), wrap: box(document.querySelector('.player-wrap')), toast: box(toast), toastFont: toast ? getComputedStyle(toast).fontSize + ' ' + getComputedStyle(toast).fontFamily.split(',')[0] : null, buttons: [...document.querySelectorAll('#fs-dock button')].filter((b) => b.getClientRects().length).map((b) => b.id).sort().join(',') };
  })()`;
  // The film page (it needs room view and the bare video: back to /barefs).
  sam.send({ t: 'load', media: { kind: 'page', url: `${FILM}/barefs` } });
  await b.useTab(`${FILM}/barefs`);
  await until(() => b.evaluate(`document.documentElement.hasAttribute('data-swm-room') && !!document.querySelector('[data-swm-focus]')`), 20000);
  // wait-ok: the hole opens two frames after focus and the site settles its layout
  await b.sleep(1500);
  const vfs2 = await b.center('#vfs');
  if (vfs2) await b.click(vfs2.x, vfs2.y);
  let film = null;
  if (await until(async () => (await b.evaluate(PAGE_FS)) && (await b.evalFrame('shell=1', IN_FS)), 6000)) {
    // wait-ok: the room's full screen layout settles (dock, hole)
    await b.sleep(1200);
    const v = await b.evaluate(`(() => { const r = document.getElementById('v').getBoundingClientRect(); return { x: r.left + r.width / 3, y: r.top + r.height / 2 }; })()`);
    await b.click(v.x, v.y);
    await b.press('Enter', 'Enter', 13);
    check(!!(await until(() => b.evalFrame('shell=1', `document.activeElement?.id === 'dock-chat-input'`), 3000)), 'G: film page full screen: a click in the film, then Enter opens the rail’s message box');
    await b.press('Escape', 'Escape', 27);
    sam.send({ t: 'chat', text: 'Hello from the side' });
    check(!!(await until(() => b.evalFrame('shell=1', `!!document.querySelector('.toasts .toast')`), 5000)), 'G: film page full screen: a friend’s message shows as a bubble');
    film = await b.evalFrame('shell=1', LOOK);
    await b.shot('g-film');
    await b.evaluate(`document.exitFullscreen().then(() => 1)`);
  } else check(false, 'G: the film page goes full screen');
  // The room's own full screen with a video file, in the room's tab.
  await until(async () => !(await b.evaluate('!!document.fullscreenElement')), 4000);
  await b.useTab(null);
  // Full screen needs the tab in front: bring the room's tab forward.
  const roomTab = (await b.browser('Target.getTargets')).result.targetInfos.find((t) => t.type === 'page' && t.url.includes(`/r/${room}`) && !t.url.includes('shell=1'));
  if (roomTab) await b.browser('Target.activateTarget', { targetId: roomTab.targetId });
  sam.send({ t: 'load', media: { kind: 'html5', url: 'http://localhost:5300/video.webm' } });
  await until(() => b.evaluate(`!document.getElementById('fullscreen').disabled && !!document.querySelector('#theater video')`), 15000);
  // wait-ok: the file's box takes its size
  await b.sleep(1500);
  await b.evaluate(`document.getElementById('fullscreen').click(); 1`);
  let site = null;
  if (await until(() => b.evaluate(`!!document.fullscreenElement`), 6000)) {
    // wait-ok: the same settle time as the film page above
    await b.sleep(1200);
    sam.send({ t: 'chat', text: 'Hello from the side' });
    await until(() => b.evaluate(`!!document.querySelector('.toasts .toast')`), 5000);
    site = await b.evaluate(LOOK);
    await b.shot('g-site');
    await b.evaluate(`document.exitFullscreen().then(() => 1)`);
  } else check(false, 'G: the room’s own full screen opens');
  const same = (k) => film?.[k] && site?.[k] && Math.abs(film[k].x - site[k].x) <= 2 && Math.abs(film[k].w - site[k].w) <= 2 && Math.abs(film[k].h - site[k].h) <= 2;
  check(same('dock'), 'G: the rail has the same place and size as in our own full screen', JSON.stringify({ film: film?.dock, site: site?.dock }));
  // By design the film page's rail differs in four buttons only: no games there (ALT3, owner 27 Nov), no camera button
  // (voice and cameras live in the room's tab, ALT2: the mic mirrors it), the host's ⭐ Rate the film (FR1), and
  // "Leave the video" (VIDEO-LEAVE: the room's own video only; the film page plays in its own tab).
  const BY_DESIGN = ['dock-game', 'dock-cam', 'dock-rate', 'dock-leave'];
  const rest = (list) => String(list ?? '').split(',').filter((id) => id && !BY_DESIGN.includes(id)).join(',');
  check(!!film && rest(film.buttons) === rest(site?.buttons), 'G: the rail has the same buttons (apart from games, camera, Rate the film, Leave the video)', JSON.stringify({ film: film?.buttons, site: site?.buttons }));
  check(!!film?.toast && !!site?.toast && film.toastFont === site.toastFont && Math.abs(film.toast.x + film.toast.w - (site.toast.x + site.toast.w)) <= 2, 'G: the message bubble is the same (font, right edge)', JSON.stringify({ film: [film?.toast, film?.toastFont], site: [site?.toast, site?.toastFont] }));
  check(same('wrap'), 'G: the film fills the same box beside the rail', JSON.stringify({ film: film?.wrap, site: site?.wrap }));
}

sam.close();
b.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
