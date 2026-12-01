// Card STORE4: captures today's real screens for the store images (store/src/shots.html puts them in a drawn browser
// window with a headline). A real Chromium with the extension (development build pointed at the local site), Alex in
// the room tab, Sam and Jo as two more browser profiles (voice, chat) and Mia as a bare connection (reactions). Writes
// store/src/captures/*.png (committed; `npm run store` only composes them, so it needs no server).
//
//   built site on the local server with the lab flag (see docs/internal/cloud-testing.md), a demo video, then:
//   FILM_VIDEO=film.webm node scripts/harness/embed/film-server.mjs &
//   CHROME=/opt/pw-browsers/chromium node scripts/store-capture.mjs [site] [server-ws]
//
// Demo content only (CLAUDE.md §6): the film is a generated colour gradient on our own local test page.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { launch } from './harness/embed/cdp.mjs';
import { squeezePng } from './png-squeeze.mjs';

const SITE = process.argv[2] ?? 'http://localhost:8787';
const WS = process.argv[3] ?? 'ws://localhost:8787';
const OUT = new URL('../store/src/captures/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const W = 1366;
const H = 768;
const FILM_TITLE = 'Evening Drive · Demo video';
const HIDE_LAB = `#debug-panel-root { display: none !important; }`;

// A neutral demo film page: our own page with the film-server's video (port 5300) in it.
const filmPage = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${FILM_TITLE}</title>
<style>body{margin:0;background:#0d0f16;color:#dfe3f0;font:16px system-ui,sans-serif}main{max-width:960px;margin:40px auto}video{width:100%;background:#000;border-radius:8px}</style></head>
<body><main><h1>Evening Drive</h1><video src="http://localhost:5300/video.webm" controls playsinline></video><p>A demo video for testing.</p></main></body></html>`;
const film = createServer((req, res) => res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }).end(filmPage));
await new Promise((r) => film.listen(5298, '127.0.0.1', r));
// Chromium maps the demo host to this server (--host-resolver-rules below), so the room names a neutral site.
const FILM = 'http://films.example:5298/watch/evening-drive';

/** A value as a JavaScript literal for code run in a page: JSON with <, >, / and line separators escaped (CodeQL). */
const lit = (value) => JSON.stringify(value).replace(/[<>\/\u2028\u2029]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 15000) {
  for (let t = 0; t < ms; t += 250) {
    const value = await fn().catch(() => null);
    if (value) return value;
    await sleep(250);
  }
  return null;
}
const must = (value, what) => {
  if (!value) throw new Error(`store capture: ${what}`);
  return value;
};

function buildExt() {
  execFileSync('node', ['build.mjs', '--dev'], { cwd: 'apps/extension', stdio: 'ignore' });
  const dest = mkdtempSync(join(tmpdir(), 'swm-store-ext-'));
  cpSync('apps/extension/dist', dest, { recursive: true });
  for (const name of readdirSync(dest)) {
    const file = join(dest, name);
    if (statSync(file).isDirectory() || !/\.(js|json)$/.test(name)) continue;
    const text = readFileSync(file, 'utf8');
    if (text.includes('http://localhost:5173')) writeFileSync(file, text.replaceAll('http://localhost:5173', SITE));
  }
  return dest;
}

/** A bare room connection (Mia): reactions and the film link. */
async function bareUser(room, name, avatar) {
  const ws = new WebSocket(`${WS}/api/rooms/${room}/ws`);
  await new Promise((r) => ws.addEventListener('open', r));
  ws.send(JSON.stringify({ t: 'hello', v: 3, name, avatar }));
  await sleep(300);
  return { send: (m) => ws.send(JSON.stringify({ ...m, at: Date.now() })), close: () => ws.close() };
}

const b = await launch({
  ext: buildExt(),
  width: W,
  height: H,
  args: ['--host-resolver-rules=MAP films.example 127.0.0.1', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
});
must(!b.loaded.error, `the extension loads (${JSON.stringify(b.loaded.error)})`);
const save = (name, png) => {
  writeFileSync(new URL(name, OUT), squeezePng(png));
  console.log(`✓ store/src/captures/${name}`);
};
const capture = async (page) => Buffer.from((await page.cdp('Page.captureScreenshot', { format: 'png' })).result?.data ?? '', 'base64');
const prefs = (name, avatar) =>
  `localStorage.setItem('name', '${name}'); localStorage.setItem('avatar', '${avatar}'); localStorage.setItem('lang', 'en'); localStorage.setItem('theme', 'gece'); localStorage.setItem('tipsSeen', '1'); localStorage.setItem('opt:voiceCheck', 'skip'); localStorage.setItem('opt:ipNotice:voice', '1'); localStorage.setItem('opt:autoInvite', '0'); localStorage.setItem('extUpdateSeen', '9'); 1`;

// Alex: the room tab, with the Test Lab (it opens a table and the call window).
await b.navigate(`${SITE}/`);
await b.evaluate(prefs('Alex', 'wizard'));
await b.browser('Browser.grantPermissions', { origin: new URL(SITE).origin, permissions: ['audioCapture', 'videoCapture'] });
const room = 'store' + Math.random().toString(36).slice(2, 7);
await b.navigate(`${SITE}/r/${room}?debug=1`);
await until(() => b.evaluate(`document.documentElement.dataset.swmJoined === '1' || !!document.querySelector('#name-form:not([hidden]) #name')`));
await b.evaluate(`(() => { const f = document.getElementById('name-form'); if (f && f.offsetParent && document.documentElement.dataset.swmJoined !== '1') f.requestSubmit(); return 1; })()`);
must(await until(() => b.evaluate(`document.documentElement.dataset.swmJoined === '1'`)), 'Alex joins');
const hideLab = () => b.evaluate(`(() => { const s = document.createElement('style'); s.textContent = ${lit(HIDE_LAB)}; document.head.append(s); return 1; })()`);
await hideLab();

/** Sam and Jo: their own browser profiles (another person each), the site only. */
async function friend(name, avatar) {
  const ctx = (await b.browser('Target.createBrowserContext', { disposeOnDetach: true })).result?.browserContextId;
  const id = (await b.browser('Target.createTarget', { url: 'about:blank', browserContextId: ctx, background: true })).result?.targetId;
  const p = await b.attach(id);
  await b.browser('Browser.grantPermissions', { origin: new URL(SITE).origin, permissions: ['audioCapture', 'videoCapture'], browserContextId: ctx });
  await p.cdp('Page.enable');
  await p.cdp('Page.navigate', { url: `${SITE}/` });
  await until(() => p.evaluate(`document.readyState === 'complete'`));
  await p.evaluate(prefs(name, avatar));
  await p.cdp('Page.navigate', { url: `${SITE}/r/${room}` });
  await until(() => p.evaluate(`document.documentElement.dataset.swmJoined === '1' || !!document.querySelector('#name-form:not([hidden]) #name')`));
  await p.evaluate(`(() => { const f = document.getElementById('name-form'); if (f && f.offsetParent && document.documentElement.dataset.swmJoined !== '1') f.requestSubmit(); return 1; })()`);
  must(await until(() => p.evaluate(`document.documentElement.dataset.swmJoined === '1'`)), `${name} joins`);
  return {
    say: (text) => p.evaluate(`(() => { const i = document.getElementById('chat-input'); i.value = ${lit(text)}; document.getElementById('chat-form').requestSubmit(); return 1; })()`),
    voice: async () => {
      await until(() => p.evaluate(`!document.getElementById('voice-join').hidden`));
      await p.evaluate(`document.getElementById('voice-join').click(); 1`);
      await sleep(800);
      await p.evaluate(`(() => { const d = document.querySelector('.confirm-dialog'); d?.querySelector('.btn.primary')?.click(); return 1; })()`);
      must(await until(() => p.evaluate(`!document.getElementById('voice-on').hidden`)), `${name} is in voice`);
    },
  };
}
const sam = await friend('Sam', 'astronaut');
const jo = await friend('Jo', 'pirate');
const mia = await bareUser(room, 'Mia', 'fairy');

// 1) The room tab: the film link was shared, "Go to the film" waits; a few chat lines.
mia.send({ t: 'load', media: { kind: 'page', url: FILM }, title: FILM_TITLE });
await sam.say('Popcorn is ready 🍿');
await sleep(400);
await jo.say('Joining from the other room, one sec');
await sleep(400);
await sam.say('Everyone in? Press play when you are');
must(await until(() => b.evaluate(`!document.getElementById('external').hidden && !document.getElementById('external-go').hidden`)), 'the room shows "Go to the film"');
await sleep(1500);
save('room-tab.png', await capture(b));

// 2) The invite window, then the games: a Classics table in the video's place.
await b.evaluate(`document.querySelector('#invite-btn')?.click(); 1`);
await sleep(1200);
// The live site's address in the link box (the local server's is localhost).
const live = JSON.parse(readFileSync(new URL('../site.config.json', import.meta.url), 'utf8')).origin;
await b.evaluate(`(() => { for (const i of document.querySelectorAll('input')) if (i.value.includes(${lit('/r/' + room)})) i.value = ${lit(live)} + '/r/movienight'; document.activeElement?.blur(); return 1; })()`);
save('invite.png', await capture(b));
await b.press('Escape', 'Escape', 27);
await sleep(600);

// 3) "Go to the film" → the film opens in a new tab with the room around the video.
await b.evaluate(`document.getElementById('external-go').click(); 1`);
await until(() => b.evaluate(`!!document.querySelector('.confirm-dialog')`), 5000);
await b.evaluate(`document.querySelector('.confirm-dialog [data-confirm=yes]').click(); 1`);
const filmInfo = must(await until(async () => (await b.browser('Target.getTargets')).result.targetInfos.find((t) => t.type === 'page' && t.url.startsWith(FILM))), 'the film tab opens');
const filmTab = await b.attach(filmInfo.targetId);
await filmTab.cdp('Page.enable');
await filmTab.cdp('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: false });
const ovInfo = must(await until(async () => (await b.browser('Target.getTargets')).result.targetInfos.find((t) => t.url.includes(`/r/${room}?shell=1`))), 'the film tab has the room layer');
const ov = await b.attach(ovInfo.targetId);
must(await until(() => ov.evaluate(`document.documentElement.dataset.swmJoined === '1' && !!document.getElementById('chat-input')`)), 'the layer joins the room');
await ov.evaluate(`(() => { const s = document.createElement('style'); s.textContent = ${lit(HIDE_LAB)}; document.head.append(s); return 1; })()`);
await until(() => filmTab.evaluate(`(document.querySelector('video')?.readyState ?? 0) >= 2`));
mia.send({ t: 'seek', position: 312 });
mia.send({ t: 'play', position: 312 });
await until(() => filmTab.evaluate(`(() => { const v = document.querySelector('video'); return !!v && !v.paused; })()`));
// The layer's first-steps tip ("Is this your film?") is closed, as a person does after the first visit.
await ov.evaluate(`(() => { for (const b of document.querySelectorAll('button')) if (b.textContent.trim() === '×' || b.getAttribute('aria-label') === 'Close') { const r = b.getBoundingClientRect(); if (r.width && r.top < 300) b.click(); } return 1; })()`);
await jo.say('Ok back, play!');
await sleep(500);
await sam.say('Look at those colours 😍');
await sleep(1500);
for (const emoji of ['😍', '🔥', '😂', '🍿']) {
  mia.send({ t: 'react', emoji });
  await sleep(180);
}
await sleep(700);
save('film-tab.png', await capture(filmTab));

// 4) The call window (card CAM12): everyone in voice; it floats over the film tab. Its own window can't be captured
// headless, so its page is copied and shot at its own size (as the film-tab harness does for QA1).
await sam.voice();
await jo.voice();
await b.evaluate(`document.getElementById('voice-join').click(); 1`);
await sleep(800);
await b.evaluate(`(() => { const d = document.querySelector('.confirm-dialog'); d?.querySelector('.btn.primary')?.click(); return 1; })()`);
must(await until(() => b.evaluate(`!document.getElementById('voice-on').hidden`)), 'Alex is in voice');
await sleep(1500);
// The film tab while I am in voice (its room layer shows the voice controls): the call window's backdrop.
await b.browser('Target.activateTarget', { targetId: filmInfo.targetId });
await sleep(1500);
save('film-call.png', await capture(filmTab));
const roomInfo = (await b.browser('Target.getTargets')).result.targetInfos.find((t) => t.type === 'page' && t.url.includes(`/r/${room}`) && !t.url.includes('shell=1'));
await b.browser('Target.activateTarget', { targetId: roomInfo.targetId });
let opened = null;
for (let i = 0; i < 4 && !opened; i++) {
  await b.evaluate(`window.__swmLab.run('cam.call', 'open').catch(() => null)`);
  opened = await until(() => b.evaluate(`!!documentPictureInPicture.window`), 4000);
}
must(opened, 'the call window opens');
await sleep(500);
// Headless gives the window the whole screen; a real one is about 560 × 360: it is resized and lays itself out again.
await b.evaluate(`(() => { try { documentPictureInPicture.window.resizeTo(560, 360); } catch {} return 1; })()`);
await sleep(1500);
const copy = await b.evaluate(`(() => { const w = documentPictureInPicture.window; return w ? { html: w.document.documentElement.outerHTML, w: w.innerWidth, h: w.innerHeight } : null; })()`);
must(copy, 'the call window has a page');
// The copy is shown at the window's own size, with the site as its base address so the avatars load.
const CALL = { width: copy.w, height: copy.h };
const tabId = (await b.browser('Target.createTarget', { url: 'about:blank', background: true })).result.targetId;
const tab = await b.attach(tabId);
await tab.cdp('Page.enable');
await tab.cdp('Emulation.setDeviceMetricsOverride', { ...CALL, deviceScaleFactor: 1, mobile: false });
const html = copy.html.replace('<head>', `<head><base href="${SITE}/">`);
await tab.evaluate(`document.open(); document.write(${lit('<!doctype html>')} + ${lit(html)}); document.close(); 1`);
await sleep(1500);
save('call-window.png', Buffer.from((await tab.cdp('Page.captureScreenshot', { format: 'png' })).result?.data ?? '', 'base64'));
writeFileSync(new URL('call-window.json', OUT), JSON.stringify(CALL) + '\n');
await b.browser('Target.closeTarget', { targetId: tabId });
await b.evaluate(`documentPictureInPicture.window?.close(); 1`);

// 5) Games: a Classics table in the room tab's video place (friends' lines in the chat). The room tab comes to the
// only tab first (the film tab closes): a hidden tab doesn't animate, so the table would stay mid fade-in.
await b.browser('Target.closeTarget', { targetId: filmInfo.targetId });
await b.browser('Target.activateTarget', { targetId: roomInfo.targetId });
await sleep(1000);
await b.evaluate(`window.__swmLab.run('games.open.classics')`);
await sleep(5000);
await b.evaluate(`(() => { const s = document.createElement('style'); s.textContent = ${lit(HIDE_LAB)}; document.head.append(s); return 1; })()`);
save('games.png', await capture(b));

mia.close();
film.close();
b.close();
process.exit(0);
