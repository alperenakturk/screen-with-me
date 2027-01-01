// Cards ALT1 / ALT2 / ALT3: the tab model (the one extension since ALT3), in a real Chromium. The room stays in its own
// tab on the site; "Go to the film" asks first, once per room (Cancel opens nothing), then opens the film in a new tab beside it with
// the room layer over it ("🏠 Show room" instead of "Back to the room", the side panel without games); play, pause
// and seek follow both ways; the overlay is the same browser id as the room tab; its voice card drives the room tab's
// ONE voice connection and follows it; the picker works; the film page's first steps go 1 → 2; closing the film's tab
// keeps the room and voice and brings "Open the film again" back to the room.
//
//   npm run dev  ·  FILM_VIDEO=video.webm node scripts/harness/embed/film-server.mjs
//   node scripts/harness/embed/film-tab.mjs [site] [server-ws]
//
// Builds the extension itself (development build, pointed at the given site).
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { launch } from './cdp.mjs';

const KINDS = ['tab'];
const SITE = process.argv[2] ?? 'http://localhost:5173';
const WS = process.argv[3] ?? 'ws://localhost:8787';
const FILM = 'http://127.0.0.1:5299';
const OUT = resolve('film-tab-test');

let failed = 0;
/** The overlay's page (our site inside the film page, `?shell=1&alt=1`): a target of its own (another origin). */
async function overlayOf(b, room) {
  const info = (await b.browser('Target.getTargets')).result.targetInfos.find((t) => t.url.includes(`/r/${room}?shell=1`));
  return info ? { info, page: await b.attach(info.targetId) } : null;
}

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

/** A fake friend in the room: sends play / pause / seek and sees the room's state. */
async function fakeUser(room, name) {
  const ws = new WebSocket(`${WS}/api/rooms/${room}/ws`);
  let state = null;
  let members = [];
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.t === 'welcome' || m.t === 'state') state = m.state;
    if (m.t === 'welcome' || m.t === 'members') members = m.members;
  });
  await new Promise((r) => ws.addEventListener('open', r));
  ws.send(JSON.stringify({ t: 'hello', v: 3, name }));
  return {
    send: (m) => ws.send(JSON.stringify({ ...m, at: Date.now() })),
    get state() {
      return state;
    },
    get members() {
      return members;
    },
    /** Where the room's video is now (seconds). */
    position() {
      if (!state) return null;
      return state.paused ? state.position : state.position + ((Date.now() - state.updatedAt) / 1000) * state.rate;
    },
    close: () => ws.close(),
  };
}

/**
 * Card ALT4: the floating camera window. Jo (a second browser profile with Chromium's fake camera) turns a camera on;
 * the room tab says where the cameras are, the film tab offers "📷 Faces on top", which brings the room tab up with its
 * button ready; its click opens the picture-in-picture window with Jo's camera; Jo's camera off removes the note
 * (CAM12: the call window stays while I am in voice).
 */
/** Card CAM-FILM: the room tab's side of the film cameras link (Test Lab `cams.film`). */
const camsFilm = (b) => b.evaluate(`(window.__swmLab ? window.__swmLab.run('cams.film') : Promise.reject('no lab')).then((r) => { const t = String(r?.text ?? r); return JSON.parse(t.slice(t.indexOf('{'))); }, (e) => ({ error: String(e) }))`);

async function facesCheck(b, room, film, oe) {
  const pipLab = (arg = '') => b.evaluate(`window.__swmLab.run('ext.facesPip'${arg ? `, ${JSON.stringify(arg)}` : ''}).then((r) => { const t = String(r?.text ?? r); return JSON.parse(t.slice(t.indexOf('{'))); }, (e) => ({ error: String(e) }))`);
  const none = await pipLab();
  check(none.note && !none.note.shown && none.friends === 0, 'ALT4: no friend camera → no camera line in the room tab', JSON.stringify(none));
  check(!(await oe(`!!document.getElementById('shell-faces') && !document.getElementById('shell-faces').hidden`)), 'ALT4: no friend camera → no "Faces on top" in the film tab');
  // Jo: a separate profile (another person), the site only, the fake camera.
  const ctx = (await b.browser('Target.createBrowserContext', { disposeOnDetach: true })).result?.browserContextId;
  const joId = (await b.browser('Target.createTarget', { url: 'about:blank', browserContextId: ctx, background: true })).result?.targetId;
  const jo = await b.attach(joId);
  await b.browser('Browser.grantPermissions', { origin: new URL(SITE).origin, permissions: ['audioCapture', 'videoCapture'], browserContextId: ctx });
  await jo.cdp('Page.enable');
  await jo.cdp('Page.navigate', { url: `${SITE}/` });
  await until(() => jo.evaluate(`document.readyState === 'complete'`));
  await jo.evaluate(`localStorage.setItem('name', 'Jo'); localStorage.setItem('lang', 'en'); localStorage.setItem('tipsSeen', '1'); 1`);
  await jo.cdp('Page.navigate', { url: `${SITE}/r/${room}` });
  await until(() => jo.evaluate(`document.documentElement.dataset.swmJoined === '1' || !!document.querySelector('#name-form:not([hidden]) #name')`));
  await jo.evaluate(`(() => { const f = document.getElementById('name-form'); if (f && f.offsetParent && document.documentElement.dataset.swmJoined !== '1') f.requestSubmit(); return 1; })()`);
  await until(() => jo.evaluate(`document.documentElement.dataset.swmJoined === '1' && !document.getElementById('voice-join').hidden`));
  // (The first join shows the IP notice: Jo accepts it.)
  await jo.evaluate(`(async () => { document.getElementById('voice-join').click(); for (let i = 0; i < 20; i++) { await new Promise((r) => setTimeout(r, 150)); const d = document.querySelector('.confirm-dialog'); if (d) { d.querySelector('.btn.primary').click(); break; } } return 1; })()`);
  await until(() => jo.evaluate(`!document.getElementById('voice-on').hidden && !document.getElementById('voice-cam').hidden`));
  await jo.evaluate(`document.getElementById('voice-cam').click(); 1`);
  const seen = await until(async () => {
    const r = await pipLab();
    return r.friends >= 1 && r.note?.shown ? r : null;
  }, 20000);
  check(!!seen && seen.note.button && /cameras are on/i.test(seen.note.text), 'ALT4: Jo turns a camera on → the room tab says the cameras are on, with "Faces on top"', JSON.stringify(seen ?? (await pipLab())));
  // Card CAM-FILM: the film tab's overlay shows Jo's camera itself, as the room's camera tile: the room tab forwards the
  // picture over a local link (video only; voice stays the room tab's one connection).
  const facesVisible = `(() => { const f = document.getElementById('shell-faces'); return !!f && f.getClientRects().length > 0; })()`;
  const filmTiles = `[...document.querySelectorAll('.cam-tile:not(.mine) video')].filter((v) => v.videoWidth > 0 && !v.paused).length`;
  const shown = await until(async () => ((await oe(filmTiles)) >= 1 ? 1 : null), 20000);
  check(!!shown, 'CAM-FILM: Jo\'s camera plays in the film tab\'s overlay, in a room camera tile', String(await oe(filmTiles)));
  const sender = (await until(async () => { const r = await camsFilm(b); return r.shown?.tiles === 1 ? r : null; }, 8000)) ?? (await camsFilm(b));
  check(sender.role === 'send' && sender.sending === 1 && sender.state === 'connected' && sender.shown?.tiles === 1, 'CAM-FILM: the room tab forwards one camera over the local link; the film tab says it shows it', JSON.stringify(sender));
  check(
    (await oe(`document.querySelectorAll('audio').length === 0 && [...document.querySelectorAll('.cam-tile video')].every((v) => !v.srcObject || v.srcObject.getAudioTracks().length === 0)`)) === true,
    'CAM-FILM: no sound in the overlay (voice plays in the room tab only)',
  );
  check(!!(await until(() => oe(`${facesVisible} === false`))), 'CAM-FILM: no "📷 Faces on top" in the film tab while the cameras show there');
  const tileBox = await oe(`(() => { const v = [...document.querySelectorAll('.cam-tile:not(.mine)')].find((t) => t.querySelector('video')?.videoWidth > 0); if (!v) return null; const r = v.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), inView: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; })()`);
  check(!!tileBox && tileBox.inView && tileBox.w >= 80, 'CAM-FILM: the tile is on screen', JSON.stringify(tileBox));
  // The owner's pick (6 Dec 2026): the room's free camera window, by default at the film's bottom right above the film's
  // own controls (the bottom 96 px of the hole; 120 px in full screen), not over the chat list.
  const spotOf = `(() => {
    const w = document.getElementById('voice-cams'), r = w?.getBoundingClientRect(), hole = document.getElementById('player').getBoundingClientRect();
    const fs = document.getElementById('theater').classList.contains('fake-fs');
    const chat = document.getElementById('chat-list')?.getBoundingClientRect();
    if (!r || !r.width) return null;
    const over = (a) => !!a && a.width > 0 && r.left < a.right && r.right > a.left && r.top < a.bottom && r.bottom > a.top;
    return { fs, right: Math.round(hole.right - r.right), aboveBand: r.bottom <= hole.bottom - (fs ? 120 : 96) + 1, inHole: r.left >= hole.left - 1 && r.right <= hole.right + 1, overChat: !fs && over(chat), box: [r.left, r.top, r.width, r.height].map(Math.round), hole: [hole.left, hole.top, hole.width, hole.height].map(Math.round), view: [innerWidth, innerHeight] };
  })()`;
  const spot = await oe(spotOf);
  check(!!spot && spot.aboveBand && spot.inHole && !spot.overChat && spot.right < 90, 'CAM-FILM: the free window starts at the film\'s bottom right, above its controls, not over the chat', JSON.stringify(spot));
  await oe(`document.getElementById('dock-exit').click(); 1`);
  const fsSpot = await until(async () => { const r = await oe(spotOf); return r?.fs ? r : null; }, 6000);
  check(!!fsSpot && fsSpot.aboveBand, 'CAM-FILM: in full screen too, above the film\'s controls (120 px)', JSON.stringify(fsSpot));
  await oe(`document.getElementById('dock-exit').click(); 1`);
  await until(() => oe(`!document.getElementById('theater').classList.contains('fake-fs')`), 6000);
  await b.shot('faces-note');
  if (process.env.FILM_TAB_SIZE) {
    writeFileSync(`${OUT}-film-cams.png`, Buffer.from((await film.cdp('Page.captureScreenshot', { format: 'png' })).result?.data ?? '', 'base64'));
    console.log(`  📸 ${OUT}-film-cams.png`);
  }
  // ALT4's way stays for a film tab that doesn't draw the pictures: the camera window folded there (⋯ → Collapse)
  // brings "📷 Faces on top" back; opened again, it goes.
  await oe(`document.querySelector('.cam-more')?.click(); 1`);
  await until(() => oe(`!!document.querySelector('.cam-menu-fold')`), 4000);
  await oe(`document.querySelector('.cam-menu-fold')?.click(); 1`);
  check(!!(await until(() => oe(facesVisible), 6000)), 'CAM-FILM: camera window folded in the film tab → "📷 Faces on top" shows there again', String(await oe(filmTiles)));
  await oe(`document.querySelector('.cam-fold')?.click(); 1`);
  check(!!(await until(() => oe(`${facesVisible} === false`), 6000)), 'CAM-FILM: unfolded → Jo plays there and "Faces on top" goes again');
  await oe(`document.getElementById('shell-faces').click(); 1`);
  const asked = await until(async () => ((await pipLab()).asked ? 1 : null), 5000);
  check(!!asked, 'ALT4: "Faces on top" in the film tab → the room tab is asked (its button ready)');
  await b.evaluate(`document.getElementById('alt-cams-open').click(); 1`);
  const open = await until(async () => {
    const r = await pipLab();
    return r.open && r.tiles >= 1 ? r : null;
  }, 8000);
  // CAM12: the call window has a tile for everyone in voice (me too): Jo big, me in the corner.
  check(!!open && open.tiles >= 2 && open.layout === 'corner', 'ALT4 + CAM12: its click opens the call window with Jo\'s camera and my own tile', JSON.stringify(open ?? (await pipLab())));
  const after = await pipLab();
  check(/floating window/i.test(after.note?.text ?? '') && !after.note.button, 'ALT4: the room note says the cameras are in the floating window', JSON.stringify(after.note));
  check(!!(await until(() => oe(`document.getElementById('shell-faces').hidden`))), 'ALT4: the film tab hides "Faces on top" while the window is open');
  // QA1 first look: the floating window itself. Its target can't be shot headless, so its page is copied (the
  // videos frozen as pictures) and shown at its own size.
  if (process.env.FILM_TAB_SIZE) {
    const copy = await b.evaluate(`(() => { const w = documentPictureInPicture.window; if (!w) return null; const d = w.document.cloneNode(true); const live = [...w.document.querySelectorAll('video')]; d.querySelectorAll('video').forEach((v, i) => { const c = document.createElement('canvas'); const s = [...document.querySelectorAll('.cam-tile video')].find((x) => x.srcObject === live[i].srcObject) ?? live[i]; c.width = s.videoWidth || 320; c.height = s.videoHeight || 240; c.getContext('2d').drawImage(s, 0, 0, c.width, c.height); const img = d.createElement('img'); img.src = c.toDataURL(); img.style.cssText = 'width:100%;height:100%;object-fit:cover;object-position:50% 30%;display:block'; v.replaceWith(img); }); return { html: d.documentElement.outerHTML, w: w.innerWidth, h: w.innerHeight }; })()`);
    if (copy) {
      const tab = await b.openTab('about:blank');
      await tab.evaluate(`document.open(); document.write(${JSON.stringify('<!doctype html>' + copy.html)}); document.close(); 1`);
      const png = await tab.capture();
      writeFileSync(`${OUT}-pip-page.png`, png);
      console.log(`  📸 ${OUT}-pip-page.png (the floating window is ${copy.w}×${copy.h}: top-left of this shot)`);
      await tab.close();
    }
  }
  await b.shot('faces-open');
  // Jo's camera off: the note goes; CAM12: the call window stays while I am in voice (Jo shows as an avatar).
  await jo.evaluate(`document.getElementById('voice-cam').click(); 1`);
  const closed = await until(async () => {
    const r = await pipLab();
    return r.open && r.friends === 0 && !r.note?.shown ? r : null;
  }, 15000);
  check(!!closed, 'ALT4 + CAM12: no friend camera left → the note goes, the call window stays (in voice)', JSON.stringify(closed ?? (await pipLab())));
  check(!!(await until(async () => ((await oe(filmTiles)) === 0 ? 1 : null), 10000)), 'CAM-FILM: Jo\'s camera off → its tile leaves the film tab', String(await oe(filmTiles)));
  // (The room tab's tile goes when the room says the camera is off; the picture stops a moment before that.)
  const after2 = (await until(async () => { const r = await camsFilm(b); return r.sending === 0 ? r : null; }, 10000)) ?? (await camsFilm(b));
  check(after2.sending === 0 && after2.state === 'connected', 'CAM-FILM: the room tab sends nothing then (the link stays for the next camera)', JSON.stringify(after2));
  await b.evaluate(`documentPictureInPicture.window?.close(); 1`);
  await b.browser('Target.closeTarget', { targetId: joId });
  await b.browser('Target.disposeBrowserContext', { browserContextId: ctx }).catch(() => {});
}

for (const kind of KINDS) {
  console.log('\n— The film in its own tab —');
  const ext = buildExt();
  // FILM_TAB_SIZE=1366x768 (QA1 first-look shots at a given window size).
  const [width, height] = (process.env.FILM_TAB_SIZE ?? '1280x860').split('x').map(Number);
  const b = await launch({
    ext,
    width,
    height,
    out: `${OUT}-${kind}`,
    lang: 'en',
    args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
  });
  check(!b.loaded.error, 'the extension loads', JSON.stringify(b.loaded.error));
  await b.navigate(`${SITE}/`);
  const seen = await until(() => b.evaluate(`document.documentElement.dataset.swmKind || ''`), 8000);
  check(seen === kind, `the site sees the extension's kind (${kind})`, String(seen));
  await b.evaluate(`localStorage.setItem('name', 'Alex'); localStorage.setItem('lang', 'en'); localStorage.setItem('tipsSeen', '1'); 1`);
  // The Test Lab (ext.altLayer) and the microphone (voice from the film window joins without asking once allowed).
  await b.navigate(`${SITE}/?debug=1`);
  await until(() => b.evaluate(`sessionStorage.getItem('swm:debug') === '1'`), 8000);
  await b.browser('Browser.grantPermissions', { origin: new URL(SITE).origin, permissions: ['audioCapture'] });

  const room = 'alt' + Math.random().toString(36).slice(2, 7);
  await b.navigate(`${SITE}/r/${room}`);
  await until(() => b.evaluate(`document.documentElement.dataset.swmJoined === '1' || !!document.querySelector('#name-form:not([hidden]) #name')`));
  await b.evaluate(`(() => { const f = document.getElementById('name-form'); if (f && f.offsetParent && document.documentElement.dataset.swmJoined !== '1') f.requestSubmit(); return 1; })()`);
  check(!!(await until(() => b.evaluate(`document.documentElement.dataset.swmJoined === '1'`))), 'Alex is in the room on the site');
  const sam = await fakeUser(room, 'Sam');
  sam.send({ t: 'load', media: { kind: 'page', url: `${FILM}/film` } });

  // 1) "Go to the film": the film opens beside the room, which stays in its own tab.
  const card = await until(() => b.evaluate(`!document.getElementById('external').hidden && !document.getElementById('external-go').hidden`));
  check(!!card, 'the room shows "Go to the film"');
  const roomTarget = (await b.browser('Target.getTargets')).result.targetInfos.find((t) => t.type === 'page' && t.url.includes(`/r/${room}`));
  // ALT3: "Go to the film" asks first; Cancel opens nothing.
  const filmPages = async () => (await b.browser('Target.getTargets')).result.targetInfos.filter((t) => t.type === 'page' && t.url.startsWith(FILM)).length;
  await b.evaluate(`document.getElementById('external-go').click(); 1`);
  const ask = await until(() => b.evaluate(`document.querySelector('.confirm-dialog h3')?.textContent || ''`), 5000);
  check(/new tab/i.test(String(ask)) && !(await b.evaluate(`!!document.querySelector('.confirm-dialog .alt-noask')`)), `"Go to the film" first asks ("${ask}"; ALT4: no "Don't ask again" box, it asks once per room)`);
  await b.sleep(1200);
  check((await filmPages()) === 0, 'nothing opens while the question is up');
  await b.shot('ask');
  await b.evaluate(`document.querySelector('.confirm-dialog [data-confirm=no]').click(); 1`);
  await b.sleep(1500);
  check((await filmPages()) === 0 && !(await b.evaluate(`!!document.querySelector('.confirm-dialog')`)), 'Cancel opens nothing');
  await b.evaluate(`document.getElementById('external-go').click(); 1`);
  await until(() => b.evaluate(`!!document.querySelector('.confirm-dialog')`), 5000);
  await b.evaluate(`document.querySelector('.confirm-dialog [data-confirm=yes]').click(); 1`);
  const openedAt = Date.now();
  const firstSteps = await b.evaluate(`window.__swmLab ? window.__swmLab.run('ext.firstSteps').then((r) => r?.text ?? String(r), (e) => 'FAIL ' + e) : 'no lab'`);
  check(/"asked":2/.test(String(firstSteps)) && /"answer":"open"/.test(String(firstSteps)), 'Test Lab ext.firstSteps: asked twice, the last answer was "open"', String(firstSteps).slice(0, 200));
  const filmInfo = await until(async () => (await b.browser('Target.getTargets')).result.targetInfos.find((t) => t.type === 'page' && t.url.startsWith(`${FILM}/film`)));
  check(!!filmInfo, `the film opens in its own ${kind}`);
  if (!filmInfo) {
    await b.shot('no-film');
    b.close();
    sam.close();
    continue;
  }
  check(String(await b.evaluate('location.href')).includes(`/r/${room}`), 'the room tab stays on the room');
  // Card EXT-FIX: Test Lab ext.follow shows the path "Go to the film" took (for a hand test's report).
  const follow = String(await until(async () => {
    const r = await b.evaluate(`window.__swmLab.run('ext.follow').then((r) => r?.text ?? String(r))`);
    return /going ok/.test(String(r)) && /film tab open/.test(String(r)) ? r : null;
  }, 8000));
  check(/asked: cancel.*asked: open.*go sent.*going ok/.test(follow) && /"kind":"tab"/.test(follow) && /"many":false/.test(follow), 'Test Lab ext.follow: kind tab, one extension, trail asked → go sent → going ok → film tab open', follow.slice(0, 400));
  const roomWin = (await b.browser('Browser.getWindowForTarget', { targetId: roomTarget?.targetId })).result?.windowId;
  const filmWin = (await b.browser('Browser.getWindowForTarget', { targetId: filmInfo.targetId })).result?.windowId;
  check(roomWin !== undefined && roomWin === filmWin, 'the film is a tab in the room window', `${roomWin} / ${filmWin}`);
  const film = await b.attach(filmInfo.targetId);
  // ALT3 review: the film tab opens covered (`#swm-cover`, removed before the page's scripts run): no flash of the film
  // site before the room's layer.
  // (Waits for the mark to go: on a busy computer this read the address before the content script had run at all.)
  const readNav = () => film.evaluate(`(() => { const n = performance.getEntriesByType('navigation')[0]; return n ? n.name + ' | ' + location.hash : ''; })()`);
  const nav = (await until(async () => { const said = String(await readNav()); return said.endsWith('| ') && said; }, 5000)) ?? (await readNav());
  check(/#swm-cover=[A-Za-z0-9_-]{22} \| $/.test(String(nav)), 'the film tab opened covered (#swm-cover=<mark>, SEC8-7), and the mark is gone from the address', String(nav));
  const filmCard = await until(() => b.evaluate(`!!document.getElementById('alt-film-show') && document.getElementById('external').hidden`));
  check(!!filmCard, 'the room says the film plays in its own window / tab ("Show the film" / "Close the film")');
  check(!!(await until(() => film.evaluate(`!!document.querySelector('iframe[data-swm-shell]')`))), "the film page has today's overlay (shell.html)");
  const ov = await until(() => overlayOf(b, room), 15000);
  check(!!ov && ov.info.url.includes('alt=1'), 'the overlay is our room page, marked as the Alt film window', ov?.info.url);
  const o = ov?.page;
  const oe = (expr) => (o ? o.evaluate(expr) : null);
  check(!!(await until(() => oe(`document.documentElement.dataset.swmJoined === '1' && !!document.getElementById('chat-input') && !!document.getElementById('voice-card')`), 15000)), 'the overlay is the full room layer (chat, voice card…)');
  // Tab-model review (ALT3): numbers only, no check (they vary by machine).
  const heap = async (ev) => Math.round(((await ev(`performance.memory?.usedJSHeapSize ?? 0`)) || 0) / 1e6);
  console.log(`  ⏱ "Open the film" → room layer joined on the film page: ${Date.now() - openedAt} ms · JS heap: room tab ${await heap((e) => b.evaluate(e))} MB, film layer ${await heap(oe)} MB`);
  // ALT3: the room's side panel (chat, queue, people) is there, the games are not (the room tab keeps them).
  const side = await until(() => oe(`(() => { const vis = (q) => [...document.querySelectorAll(q)].some((e) => e.getClientRects().length > 0); const s = document.querySelector('.side'); return s && s.getClientRects().length > 0 && vis(".tab[data-tab='chat']") && vis(".tab[data-tab='queue']") && vis(".tab[data-tab='people']") ? { games: vis('#dock-game, #game-btn, .chat-game-join, #shorts-game'), scroll: document.scrollingElement.scrollHeight > innerHeight + 1 } : null; })()`), 8000);
  check(!!side && !side.games && !side.scroll, 'the film layer has the side panel (chat, queue, people), no games entry and no page scrolling', JSON.stringify(side));
  // Night 17 Dec 2026 (board ext9c / tab4): People is one row per person. In the film tab the host's row is "(you)"
  // and the host has the ✕ on Sam's row; in the room tab Alex (with his film tab open) shows "🎬 Film page".
  const rowsJs = `(() => { document.querySelector(".tab[data-tab='people']")?.click(); return [...document.querySelectorAll('#members .person')].map((li) => ({ name: li.querySelector('.person-name')?.textContent, where: li.querySelector('.where-badge')?.textContent ?? null, kick: !!li.querySelector('.kick') })); })()`;
  const filmRows = await until(async () => { const r = await oe(rowsJs); return r?.length === 2 ? r : null; }, 8000);
  const filmMe = filmRows?.find((r) => /Alex/.test(r.name));
  const filmSam = filmRows?.find((r) => /Sam/.test(r.name));
  check(!!filmMe && /\((you|sen)\)/.test(filmMe.name) && !filmMe.kick && !!filmSam?.kick, 'film tab People: my row is "(you)", I host there too (✕ on Sam)', JSON.stringify(filmRows));
  const roomRows = await until(async () => { const r = await b.evaluate(rowsJs); return r?.some((x) => /Alex/.test(x.name) && x.where) ? r : null; }, 8000);
  check(!!roomRows && /Film/.test(roomRows.find((r) => /Alex/.test(r.name))?.where ?? '') && /room/i.test(roomRows.find((r) => /Sam/.test(r.name))?.where ?? ''), 'room tab People: Alex (film tab open) "🎬 Film page", Sam "🏠 In the room"', JSON.stringify(roomRows ?? (await b.evaluate(rowsJs))));
  await oe(`document.querySelector(".tab[data-tab='chat']")?.click(); 1`);
  await b.evaluate(`document.querySelector(".tab[data-tab='chat']")?.click(); 1`);
  // RAIL-ALWAYS: on the film page every button of the rail that shows is the thing under the pointer (nothing of the
  // layer lies over it). The rail may rest: a mouse move over its place wakes it first, as a person reaching for it.
  const railHits = await until(() => oe(`(() => {
    const dock = document.getElementById('fs-dock');
    if (!dock || getComputedStyle(dock).display === 'none') return null;
    const r = dock.getBoundingClientRect();
    for (const type of ['pointermove', 'mousemove']) document.elementFromPoint(r.right - 8, r.top + r.height / 2)?.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: r.right - 8, clientY: r.top + r.height / 2 }));
    if (getComputedStyle(dock).visibility === 'hidden') return null;
    const buttons = [...dock.querySelectorAll(':scope > .dock-group > .dock-btn, :scope > .rail-hide')].filter((b) => !b.closest('[hidden]') && b.getBoundingClientRect().width > 4);
    if (buttons.length < 3) return null;
    return buttons.map((b) => { const x = b.getBoundingClientRect(); const top = document.elementFromPoint(x.left + x.width / 2, x.top + x.height / 2); return b.contains(top) ? b.id + ':ok' : b.id + ':' + (top?.id || top?.className || 'nothing'); }).join(' ');
  })()`), 8000);
  check(!!railHits && !/:(?!ok\b)/.test(railHits), 'RAIL-ALWAYS: on the film page every rail button is under the pointer (nothing covers it)', String(railHits));
  const home = await until(() => oe(`document.querySelector('.shell-home')?.textContent || ''`));
  check(/show room|odayı göster/i.test(String(home)) && !/back to|odaya dön/i.test(String(home)), 'its 🏠 is "Show room", not "Back to the room"', String(home));
  // SEC8-4: the overlay keeps its settings in memory only (its storage is the film site's partition), so the room's
  // person key says it: the room tab and the film tab's layer are two connections of one person.
  const alexes = await until(() => {
    const list = sam.members.filter((m) => m.name === 'Alex');
    return list.length === 2 ? list : null;
  });
  check(!!alexes && !!alexes[0].pk && alexes[0].pk === alexes[1].pk, 'the overlay is the same browser id as the room tab (one person)', JSON.stringify(sam.members));
  check((await oe(`localStorage.length`)) === 0, "SEC8-4: the overlay's own storage (the film site's partition) holds nothing", String(await oe(`localStorage.length`)));

  // 2) Room → film: Sam plays from 30 s, pauses, seeks.
  await until(() => film.evaluate(`(document.querySelector('video')?.readyState ?? 0) >= 1`));
  sam.send({ t: 'seek', position: 30 });
  sam.send({ t: 'play', position: 30 });
  const playing = await until(() => film.evaluate(`(() => { const v = document.querySelector('video'); return !!v && !v.paused && v.currentTime > 29 && v.currentTime < 40; })()`), 15000);
  check(!!playing, 'room → film: play at 30 s plays the film there', String(await film.evaluate(`JSON.stringify({ t: document.querySelector('video')?.currentTime, p: document.querySelector('video')?.paused })`)));
  sam.send({ t: 'pause', position: 50 });
  const paused = await until(() => film.evaluate(`(() => { const v = document.querySelector('video'); return !!v && v.paused && Math.abs(v.currentTime - 50) < 1.5; })()`));
  check(!!paused, 'room → film: pause at 50 s pauses the film there', String(await film.evaluate(`document.querySelector('video')?.currentTime`)));
  // FROM-APP: no card of ours stands in the film's place, so a line over the film says why it stands still and who moved
  // it, with "Go on" / "Undo" that a mouse reaches (the overlay lets clicks through everywhere else).
  const line = `(() => { const a = document.getElementById('after-act'), b = a?.querySelector('button'); if (!b) return null; const r = b.getBoundingClientRect(); return { text: a.innerText.replace(/\\s+/g, ' ').trim(), x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()`;
  const says = (words) => until(async () => { const l = await oe(line); return l?.text === words && l; });
  const reached = (at) => film.evaluate(`document.elementFromPoint(${at.x}, ${at.y})?.matches('iframe[data-swm-shell]') === true`);
  sam.send({ t: 'hold', why: 'tea' });
  const tea = await says('Sam is making tea. ▶ Go on');
  check(!!tea && !!(await until(() => reached(tea), 3000)), 'FROM-APP: the film page says why the film stands still, and "Go on" can be pressed', JSON.stringify(await oe(line)));
  await oe(`document.querySelector('#after-act button').click(); 1`);
  check(!!(await until(() => sam.state?.paused === false)) && !!(await until(async () => !(await oe(line)))), 'FROM-APP: "Go on" plays the film for everyone', JSON.stringify(sam.state));
  sam.send({ t: 'seek', position: 200 });
  const moved = await says('Sam jumped to 3:20 ↩ Undo');
  check(!!moved && !!(await until(() => reached(moved), 3000)), "FROM-APP: a friend's jump can be taken back on the film page", JSON.stringify(await oe(line)));
  await oe(`document.querySelector('#after-act button').click(); 1`);
  check(!!(await until(() => sam.position() < 90)), 'FROM-APP: Undo brings everyone back', String(sam.position()));
  sam.send({ t: 'pause', position: 50 });
  await until(() => film.evaluate(`document.querySelector('video')?.paused === true`));
  // ALT2 voice: ONE voice connection, in the room tab; the overlay's voice card drives it and follows it.
  const rv = {
    inVoice: () => b.evaluate(`!document.getElementById('voice-on').hidden`),
    muted: () => b.evaluate(`document.getElementById('voice-mic').classList.contains('muted-mic')`),
    deaf: () => b.evaluate(`document.getElementById('voice-deaf').getAttribute('aria-pressed') === 'true'`),
  };
  const ov2 = {
    joinShown: () => oe(`!document.getElementById('voice-join').hidden && !document.getElementById('voice-card').hidden`),
    inVoice: () => oe(`!document.getElementById('voice-on').hidden`),
    muted: () => oe(`document.getElementById('voice-mic').classList.contains('muted-mic')`),
    deaf: () => oe(`document.getElementById('voice-deaf').getAttribute('aria-pressed') === 'true'`),
    click: (id) => oe(`document.getElementById('${id}').click(); 1`),
  };
  check(!!(await until(ov2.joinShown)), 'the overlay offers "Join voice" (the room has voice, I am not in it)');
  await ov2.click('voice-join');
  check(!!(await until(rv.inVoice)), 'overlay "Join voice" → the room tab joins voice');
  check(!!(await until(ov2.inVoice)), 'the overlay shows me in voice');
  await ov2.click('voice-mic');
  check(!!(await until(rv.muted)), 'overlay mute → the room tab is muted');
  check(!!(await until(ov2.muted)), 'the overlay shows the mic off');
  await b.evaluate(`document.getElementById('voice-mic').click(); 1`);
  check(!!(await until(async () => !(await ov2.muted()))), 'room tab unmute → the overlay shows the mic on');
  await ov2.click('voice-deaf');
  check(!!(await until(rv.deaf)), 'overlay deafen → the room tab is deafened');
  await b.evaluate(`document.getElementById('voice-deaf').click(); 1`);
  check(!!(await until(async () => !(await ov2.deaf()))), 'room tab undeafen → the overlay follows');
  // Card CI14: this check failed now and then for weeks: "Join voice" pressed the moment it came back did nothing (the
  // guard of hidden clicks still had its answer from while the button was hidden). Now it is pressed at that very moment.
  await oe(`(() => {
    const join = document.getElementById('voice-join');
    const shown = () => !join.hidden && join.getClientRects().length > 0;
    const watch = new MutationObserver(() => { if (!shown()) return; watch.disconnect(); window.__joinBack = true; join.click(); });
    watch.observe(document.body, { subtree: true, attributes: true, childList: true });
    return 1;
  })()`);
  await b.evaluate(`document.getElementById('voice-leave').click(); 1`);
  check(!!(await until(() => oe(`window.__joinBack === true`))), 'room tab leaves voice → the overlay offers "Join voice" again');
  // On a failure
  // print what the room tab did with the overlay's join (Test Lab ext.altLayer: lastCommand { cmd, ok }) and its voice.
  const rejoined = !!(await until(rv.inVoice));
  const rejoinWhy = rejoined ? '' : String(await b.evaluate(`window.__swmLab ? window.__swmLab.run('ext.altLayer').then((r) => r?.text ?? String(r), (e) => 'FAIL ' + e) : 'no lab'`)).slice(0, 400);
  check(rejoined, 'the overlay joins again', rejoinWhy);
  await ov2.click('voice-leave');
  check(!!(await until(async () => !(await rv.inVoice()))), 'overlay "Leave voice" → the room tab leaves voice');
  await ov2.click('voice-join');
  check(!!(await until(rv.inVoice)), 'and joins once more (stays in voice for the close test)');
  const lab = await b.evaluate(`window.__swmLab ? window.__swmLab.run('ext.altLayer').then((r) => r?.text ?? String(r), (e) => 'FAIL ' + e) : 'no lab'`);
  check(/"active":true/.test(String(lab)) && /"lastCommand":\{"cmd":"join"/.test(String(lab)), 'Test Lab ext.altLayer: in voice, last command from the film window = join', String(lab).slice(0, 300));
  await facesCheck(b, room, film, oe);
  const targets = (await b.browser('Target.getTargets')).result.targetInfos;
  check(!targets.some((t) => /offscreen/.test(t.url)), 'no second voice connection (no offscreen voice page)', targets.map((t) => t.url).join(' '));
  writeFileSync(`${OUT}-${kind}-film-overlay.png`, Buffer.from((await film.cdp('Page.captureScreenshot', { format: 'png' })).result?.data ?? '', 'base64'));
  console.log(`  📸 ${OUT}-${kind}-film-overlay.png`);

  // 🎯 Pick the video: the overlay's own picker (the film page shows, "Sync this one" over its videos).
  await oe(`document.querySelector('.shell-pick').click(); 1`);
  check(!!(await until(() => film.evaluate(`!!document.querySelector('swm-picker')`))), '🎯 Pick the video shows "Sync this one" over the film');
  const pickDoc = (await film.cdp('DOM.getDocument', { depth: -1, pierce: true })).result?.root;
  let pickBtn = null;
  const findPick = (n, inPicker) => {
    const isPicker = inPicker || n.nodeName === 'SWM-PICKER';
    if (isPicker && n.nodeName === 'BUTTON' && !pickBtn) pickBtn = n.backendNodeId;
    for (const c of [...(n.children ?? []), ...(n.shadowRoots ?? [])]) findPick(c, isPicker);
  };
  if (pickDoc) findPick(pickDoc, false);
  const pickBox = pickBtn ? (await film.cdp('DOM.getBoxModel', { backendNodeId: pickBtn })).result?.model?.content : null;
  if (pickBox) {
    const x = (pickBox[0] + pickBox[4]) / 2;
    const y = (pickBox[1] + pickBox[5]) / 2;
    for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await film.cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  }
  check(!!pickBox && !!(await until(() => film.evaluate(`!document.querySelector('swm-picker')`))), '"Sync this one" picks the video and ends picking');
  check(!!(await until(() => oe(`!document.documentElement.classList.contains('shell-peek')`))), 'the overlay leaves pick mode');

  // "🏠 Show room" only brings the room up: the film window, the overlay and the room tab stay as they are.
  await oe(`document.querySelector('.shell-home').click(); 1`);
  check(!!(await until(async () => (await b.browser('Target.getTargets')).result.targetInfos.some((t) => t.targetId === filmInfo.targetId))) && String(await b.evaluate('location.href')).includes(`/r/${room}`), '"Show room" changes nothing (the film stays open, no navigation)');
  // Back to the film (Alt 2: the film's tab is in the back now; a person presses the film's own controls in front).
  await b.evaluate(`document.getElementById('alt-film-show').click(); 1`);
  await until(() => film.evaluate(`document.visibilityState === 'visible'`));

  // 3) Film → room: Alex uses the film site's own controls.
  await film.evaluate(`(() => { const v = document.querySelector('video'); v.currentTime = 120; return v.play().then(() => 1, () => 0); })()`);
  const roomPlays = await until(() => sam.state && !sam.state.paused && Math.abs(sam.position() - 120) < 3);
  check(!!roomPlays, 'film → room: play at 120 s on the film page plays the room there', JSON.stringify({ paused: sam.state?.paused, at: sam.position() }));
  await film.evaluate(`document.querySelector('video').pause(); 1`);
  const roomPaused = await until(() => sam.state?.paused === true);
  check(!!roomPaused, 'film → room: pause on the film page pauses the room');

  // 4) "Show the film" / "Show room" switch between them (the film's window / tab comes to the front and back).
  await b.evaluate(`document.getElementById('alt-film-show').click(); 1`);
  // Window focus can't be read headless; a stray error would show as a closed film or a lost card.
  check(!!(await until(() => b.evaluate(`!!document.getElementById('alt-film-show')`))), '"Show the film" keeps the film card in the room');

  // 5) Closing the film's window / tab: the room offers "Open the film again".
  await b.browser('Target.closeTarget', { targetId: filmInfo.targetId });
  const again = await until(() =>
    b.evaluate(`!document.getElementById('external').hidden && /again|yeniden/i.test(document.getElementById('external-go').textContent || '')`),
  );
  check(!!again, 'closing the film\'s window / tab: the room shows "Open the film again"', String(await b.evaluate(`document.getElementById('external-go')?.textContent`)));
  check(String(await b.evaluate(`document.documentElement.dataset.swmJoined`)) === '1' && !!(await rv.inVoice()), 'closing the film keeps me in the room and in voice');
  await b.evaluate(`document.getElementById('external-go').click(); 1`);
  // ALT4: asked once per room: the second film opens at once.
  const reopened = await until(async () => (await b.browser('Target.getTargets')).result.targetInfos.find((t) => t.type === 'page' && t.url.startsWith(`${FILM}/film`)));
  check(!!reopened, '"Open the film again" opens it again');
  const asked = await b.evaluate(`window.__swmLab.run('ext.firstSteps').then((r) => r?.text ?? String(r), (e) => 'FAIL ' + e)`);
  check(/"asked":2/.test(String(asked)) && !(await b.evaluate(`!!document.querySelector('.confirm-dialog')`)), 'ALT4: the second time no question (asked once per room)', String(asked).slice(0, 200));
  // ALT3 first steps on the film page: a page whose player loads only after "play" → step 1 "Start the video", then,
  // once the video is there, step 2 "Is this your film?" with 🎯 Pick video.
  if (reopened) {
    sam.send({ t: 'load', media: { kind: 'page', url: `${FILM}/late` } });
    const late = await until(async () => (await b.browser('Target.getTargets')).result.targetInfos.find((t) => t.type === 'page' && t.url.startsWith(`${FILM}/late`)), 15000);
    const lp = late ? await b.attach(late.targetId) : null;
    const ov3 = await until(async () => {
      const found = await overlayOf(b, room);
      return found && (await found.page.evaluate(`!!document.getElementById('film-help')`)) ? found.page : null;
    }, 15000);
    const guide = `(() => { const h = document.getElementById('film-help'); return h && !h.hidden ? { step: h.dataset.step, text: h.textContent, pick: !h.querySelector('.btn.primary').hidden } : null; })()`;
    const s1 = ov3 ? await until(async () => { const g = await ov3.evaluate(guide); return g?.step === '1' ? g : null; }, 10000) : null;
    check(!!s1 && /start the video|videoyu başlat/i.test(s1.text) && !s1.pick, 'first steps: (1) "Start the video" while no video is found', JSON.stringify(s1));
    if (ov3) writeFileSync(`${OUT}-${kind}-step1.png`, Buffer.from((await lp.cdp('Page.captureScreenshot', { format: 'png' })).result?.data ?? '', 'base64'));
    await lp?.evaluate(`document.getElementById('go').click(); 1`);
    const s2 = ov3 ? await until(async () => { const g = await ov3.evaluate(guide); return g?.step === '2' ? g : null; }, 15000) : null;
    check(!!s2 && /is this your film|film bu mu/i.test(s2.text) && s2.pick, 'first steps: (2) once a video is found, "Is this your film?" with 🎯 Pick video right there', JSON.stringify(s2));
    if (lp) writeFileSync(`${OUT}-${kind}-step2.png`, Buffer.from((await lp.cdp('Page.captureScreenshot', { format: 'png' })).result?.data ?? '', 'base64'));
    // SEC7-2: the film page hides the overlay (opacity 0, a transform): it is back before the next frame.
    const hidden = lp
      ? await lp.evaluate(`new Promise((done) => { const f = document.querySelector('iframe[data-swm-shell]'); if (!f) return done('no overlay'); f.style.setProperty('opacity', '0', 'important'); f.style.transform = 'translateX(-200vw)'; f.hidden = true; requestAnimationFrame(() => { const c = getComputedStyle(f); done(c.opacity + ' ' + c.transform + ' ' + c.display); }); })`)
      : null;
    check(hidden === '1 none block', 'SEC7-2: the film page hides the overlay (opacity 0, moved, hidden): it is back at once', String(hidden));
    // SEC7-1: a film page whose script hops to another site while a slow image keeps it loading: not followed
    // silently; the overlay says the page took you somewhere else ("Back to the film").
    sam.send({ t: 'load', media: { kind: 'page', url: `${FILM}/slowhop` } });
    const hopTab = await until(async () => (await b.browser('Target.getTargets')).result.targetInfos.find((t) => t.type === 'page' && t.url.startsWith('http://127.0.0.2:5299/ad')), 20000);
    check(!!hopTab, 'SEC7-1: the slow page hopped to the ad site by itself');
    const stray = hopTab
      ? await until(async () => {
          const found = await overlayOf(b, room);
          return found && (await found.page.evaluate(`!document.getElementById('external-stray').hidden && !document.getElementById('external').hidden`));
        }, 10000)
      : null;
    check(!!stray, 'SEC7-1: the overlay stays and says the page took you to another site (not followed silently)');
    // A reloaded room tab finds its film tab again ("Show the film"), and the film tab still follows the room.
    await b.evaluate('location.reload(); 1').catch(() => {});
    check(!!(await until(() => b.evaluate(`!!document.getElementById('alt-film-show')`), 15000)), 'after a room tab reload the room knows its film tab is open');
    sam.send({ t: 'load', media: { kind: 'page', url: `http://127.0.0.3:5299/film?after=reload` } });
    const followed = await until(async () => (await b.browser('Target.getTargets')).result.targetInfos.some((t) => t.type === 'page' && t.url.includes('after=reload')), 15000);
    check(!!followed, 'after a room tab reload the film tab still follows the room to a new film');
  }
  await b.shot('end');
  sam.close();
  b.close();
}

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
