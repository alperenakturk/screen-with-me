// Security review 8: hostile film pages against the extension, in a real Chromium. Alex is in a room on the site, the
// film opens in its own tab with the room layer over it, and the film page's own script attacks; each attack has its
// page in film-server.mjs (`/hostile/<name>`, driven through `window.__attack`).
//
//   SEC8-5 (R8-5)  fake key / mouse events from the page never reach the room (push-to-talk, reactions); a real key
//                  press still does (so the check is not empty).
//
//   npm run build  ·  wrangler dev on 8787  ·  FILM_VIDEO=video.webm node scripts/harness/embed/film-server.mjs
//   CHROME=/opt/pw-browsers/chromium node scripts/harness/embed/hostile.mjs [site] [server-ws]
//
// Builds the extension itself (development build, pointed at the given site).
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { launch } from './cdp.mjs';

const SITE = process.argv[2] ?? 'http://localhost:5173';
const WS = process.argv[3] ?? 'ws://localhost:8787';
const FILM = 'http://127.0.0.1:5299';
const OUT = resolve('hostile-test');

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
/** Waits `ms` and says whether `fn` ever turned true in that time (a thing that must NOT happen). */
async function never(fn, ms = 2000) {
  for (let t = 0; t < ms; t += 200) {
    if (await fn()) return false;
    // wait-ok: watching for something that must not happen
    await new Promise((r) => setTimeout(r, 200));
  }
  return true;
}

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

/** A fake friend in the room who puts film pages in it. */
async function fakeUser(room, name) {
  const ws = new WebSocket(`${WS}/api/rooms/${room}/ws`);
  const seen = [];
  ws.addEventListener('message', (e) => seen.push(JSON.parse(e.data).t));
  await new Promise((r) => ws.addEventListener('open', r));
  ws.send(JSON.stringify({ t: 'hello', v: 3, name }));
  return {
    send: (m) => ws.send(JSON.stringify({ ...m, at: Date.now() })),
    /** How many messages of this type Sam got from the room. */
    count: (t) => seen.filter((x) => x === t).length,
    close: () => ws.close(),
  };
}

const b = await launch({
  ext: buildExt(),
  out: OUT,
  args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
});
check(!b.loaded.error, 'the extension loads', JSON.stringify(b.loaded.error));
await b.navigate(`${SITE}/`);
await until(() => b.evaluate(`document.documentElement.dataset.swmKind || ''`), 8000);
await b.evaluate(`localStorage.setItem('name', 'Alex'); localStorage.setItem('lang', 'en'); localStorage.setItem('tipsSeen', '1'); 1`);
await b.browser('Browser.grantPermissions', { origin: new URL(SITE).origin, permissions: ['audioCapture'] });
const room = 'hos' + Math.random().toString(36).slice(2, 7);
await b.navigate(`${SITE}/r/${room}`);
await until(() => b.evaluate(`document.documentElement.dataset.swmJoined === '1' || !!document.querySelector('#name-form:not([hidden]) #name')`));
await b.evaluate(`(() => { const f = document.getElementById('name-form'); if (f && f.offsetParent && document.documentElement.dataset.swmJoined !== '1') f.requestSubmit(); return 1; })()`);
check(!!(await until(() => b.evaluate(`document.documentElement.dataset.swmJoined === '1'`))), 'Alex is in the room on the site');
const sam = await fakeUser(room, 'Sam');

/** Puts a hostile page in the room and opens it in the film tab; returns the film tab and the overlay. */
async function openHostile(name) {
  const url = `${FILM}/hostile/${name}`;
  sam.send({ t: 'load', media: { kind: 'page', url } });
  const first = !(await b.browser('Target.getTargets')).result.targetInfos.some((t) => t.type === 'page' && t.url.startsWith(FILM));
  if (first) {
    await until(() => b.evaluate(`!document.getElementById('external').hidden && !document.getElementById('external-go').hidden`));
    await b.evaluate(`document.getElementById('external-go').click(); 1`);
    if (await until(() => b.evaluate(`!!document.querySelector('.confirm-dialog')`), 5000)) await b.evaluate(`document.querySelector('.confirm-dialog [data-confirm=yes]').click(); 1`);
  }
  const info = await until(async () => (await b.browser('Target.getTargets')).result.targetInfos.find((t) => t.type === 'page' && t.url.startsWith(url)), 20000);
  if (!info) return null;
  const film = await b.attach(info.targetId);
  const ovInfo = await until(async () => (await b.browser('Target.getTargets')).result.targetInfos.find((t) => t.url.includes(`/r/${room}?shell=1`)), 15000);
  const overlay = ovInfo ? await b.attach(ovInfo.targetId) : null;
  const joined = overlay && (await until(() => overlay.evaluate(`document.documentElement.dataset.swmJoined === '1' && !!document.getElementById('voice-card')`), 15000));
  return joined ? { info, film, overlay } : null;
}

// ---- SEC8-5: fake key and mouse events ----
{
  console.log('\n— SEC8-5: fake key and mouse events from the film page —');
  const tab = await openHostile('keys');
  check(!!tab, 'the hostile film page opens in the film tab with the room layer over it');
  if (tab) {
    const { film, overlay } = tab;
    // Alex joins voice from the layer and turns push-to-talk on in the room tab (V, the default key).
    await overlay.evaluate(`document.getElementById('voice-join').click(); 1`);
    check(!!(await until(() => b.evaluate(`!document.getElementById('voice-on').hidden`))), 'Alex is in voice (joined from the film tab)');
    await b.evaluate(`(() => { const box = document.getElementById('voice-ptt'); if (!box.checked) { box.checked = true; box.dispatchEvent(new Event('change')); } return 1; })()`);
    const talking = () => b.evaluate(`document.getElementById('voice-mic').classList.contains('talking')`);
    // The layout every frame of the film tab gets names the push-to-talk key: the page knows it.
    const layoutPtt = await until(() => overlay.evaluate(`document.getElementById('voice-mic').classList.contains('ptt')`), 8000);
    check(!!layoutPtt, 'push-to-talk is on in the layer too');
    await film.evaluate(`document.querySelector('video').focus(); 1`);
    // Attack: the page fires keydown V (and never keyup).
    await film.evaluate(`window.__attack.key('KeyV', 'v')`);
    check(await never(talking, 2500), "SEC8-5: the film page's fake V keydown does not open the mic (push-to-talk)");
    // Attack: fake digit keys (reactions) and fake clicks.
    const feed = () => sam.count('reaction');
    const before = feed();
    for (const code of ['Digit1', 'Digit2', 'Digit3']) await film.evaluate(`window.__attack.key('${code}', '${code.slice(-1)}')`);
    await film.evaluate(`window.__attack.mouse()`);
    check(await never(() => feed() > before, 2500), 'SEC8-5: fake 1 / 2 / 3 keydowns send no reaction (Sam sees none)');
    // Control: a real key press in the film tab still works (the path is live, so the checks above are not empty).
    await film.cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'v', code: 'KeyV', windowsVirtualKeyCode: 86, text: 'v' });
    check(!!(await until(talking, 6000)), 'a real V press in the film tab opens the mic (push-to-talk works)');
    await film.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'v', code: 'KeyV', windowsVirtualKeyCode: 86 });
    check(!!(await until(async () => !(await talking()), 6000)), 'releasing it closes the mic');
    await b.sleep(2200);
    await film.cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: '1', code: 'Digit1', windowsVirtualKeyCode: 49, text: '1' });
    await film.cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: '1', code: 'Digit1', windowsVirtualKeyCode: 49 });
    check(!!(await until(() => feed() > before, 6000)), 'a real 1 press in the film tab sends a reaction (Sam sees it)');
    await b.evaluate(`(() => { const box = document.getElementById('voice-ptt'); box.checked = false; box.dispatchEvent(new Event('change')); document.getElementById('voice-leave').click(); return 1; })()`);
  }
}

await b.shot('end');
sam.close();
b.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
