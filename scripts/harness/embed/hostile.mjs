// Security review 8: hostile film pages against the extension, in a real Chromium. Alex is in a room on the site, the
// film opens in its own tab with the room layer over it, and the film page's own script attacks; each attack has its
// page in film-server.mjs (`/hostile/<name>`, driven through `window.__attack`).
//
//   SEC8-5 (R8-5)  fake key / mouse events from the page never reach the room (push-to-talk, reactions); a real key
//                  press still does (so the check is not empty).
//   SEC8-4 (R8-4)  the page sends the overlay's inner frame to another room (with no token and a made-up one): that
//                  room never sees Alex, the frame's storage holds no browser id, and the overlay comes back to its room.
//          (R8-7)  the overlay's address is in no attribute; a copy of shell.html the page frames itself (given the
//                  address) never gets the room, and the real overlay keeps its connection.
//          (R8-14) our room page framed directly by the page, with a made-up token, refuses to run.
//   SEC8-7 (R8-9)  outside any room a page puts `#swm-cover` (old and made-up marks) in its address or the cover flag
//                  in its sessionStorage: no cover, the address untouched (it can't tell Moviemigo is installed).
//   W9-1           the guarded buttons take no click before their watcher runs; a new button's press waits for it.
//          (R8-8)  a burst of style changes ending in opacity 0, wrapping the overlay in a faded element: the overlay is
//                  back; a top-layer decoy letting clicks through: a real click on Join voice under it does nothing.
//   E9-5           a tab that has nothing to do with the room, with a video in it: its frames connect, hear `idle`, and never
//                  look for a video (the background gets no message from them); the film tab's do.
//   E9-2           the page navigates our room page's own frame inside the overlay to another site: Chrome never shows it
//                  (the extension's own policy allows only our room pages there), and our room page comes back.
//   SEC9-2         the page navigates the overlay frame (another site, or its own origin written into): our room page
//                  comes back by itself; a page that keeps doing it loses the layer in that tab.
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
/** HOSTILE_ONLY=cover|quiet|keys|shell|guard|inner|hijack runs one part (while working on it); CI runs them all. */
const ONLY = process.env.HOSTILE_ONLY ?? '';
const part = (name) => !ONLY || ONLY === name;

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
  let members = [];
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    seen.push(m.t);
    if (m.t === 'welcome' || m.t === 'members') members = m.members;
  });
  await new Promise((r) => ws.addEventListener('open', r));
  ws.send(JSON.stringify({ t: 'hello', v: 3, name }));
  return {
    send: (m) => ws.send(JSON.stringify({ ...m, at: Date.now() })),
    /** How many messages of this type Sam got from the room. */
    count: (t) => seen.filter((x) => x === t).length,
    /** The names of the people in the room now (Sam / Eve included). */
    get names() {
      return members.map((m) => m.name);
    },
    close: () => ws.close(),
  };
}

const b = await launch({
  ext: buildExt(),
  out: OUT,
  args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
});
check(!b.loaded.error, 'the extension loads', JSON.stringify(b.loaded.error));

// ---- SEC8-7 (R8-9): the cover marks outside a room (another site, no room anywhere yet) ----
if (part('cover')) {
  console.log('\n— SEC8-7: cover marks outside a room —');
  const OUTSIDE = 'http://127.0.0.4:5299/hostile/cover';
  const tries = [
    ['the old #swm-cover mark', `${OUTSIDE}#swm-cover`, null],
    ['a made-up #swm-cover=… mark', `${OUTSIDE}#swm-cover=AAAAAAAAAAAAAAAAAAAAAA`, null],
    ['the old flag (1) in its sessionStorage', OUTSIDE, '1'],
    ['a made-up flag in its sessionStorage', OUTSIDE, 'AAAAAAAAAAAAAAAAAAAAAA'],
  ];
  for (const [what, url, flag] of tries) {
    const tab = await b.openTab(url);
    await until(() => tab.evaluate(`document.readyState === 'complete' && !!window.__attack`), 8000);
    if (flag) {
      await tab.evaluate(`sessionStorage.setItem('swm-cover', '${flag}'); location.reload(); 1`).catch(() => {});
      await b.sleep(500);
      await until(() => tab.evaluate(`document.readyState === 'complete' && !!window.__attack`), 8000);
    }
    await b.sleep(800);
    const seen = JSON.parse(String(await tab.evaluate(`window.__attack.now()`)));
    const hash = new URL(url).hash;
    check(!seen.first.cover && !seen.cover && seen.first.hash === hash && seen.hash === hash, `R8-9: ${what} outside a room: no cover, the address untouched`, JSON.stringify(seen));
    await tab.close();
  }
}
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

/** Our room page is in the film tab's overlay (again), joined. */
const ours = (ms = 12000) =>
  until(async () => {
    const info = (await b.browser('Target.getTargets')).result.targetInfos.find((t) => t.url.includes(`/r/${room}?shell=1`));
    if (!info) return false;
    const o = await b.attach(info.targetId);
    return (await o.evaluate(`document.documentElement.dataset.swmJoined === '1'`).catch(() => false)) ? o : false;
  }, ms);

// ---- E9-5 (review 9): tabs that are not the film tab ----
if (part('quiet')) {
  console.log('\n— E9-5: a tab outside the room —');
  const info = await until(async () => (await b.browser('Target.getTargets')).result.targetInfos.find((t) => t.type === 'service_worker' && t.url.startsWith(`chrome-extension://${b.loaded.result?.id}/`)));
  const worker = info && (await b.attach(info.targetId));
  // What the frames say to the background, heard by one more listener there.
  await worker?.evaluate(`globalThis.__heard = []; chrome.runtime.onConnect.addListener((port) => {
    if (port.name !== 'swm') return;
    const say = (what) => __heard.push(port.sender.url + ' ' + what);
    say('connect');
    port.onMessage.addListener((m) => say(m.type));
  }); 1`);
  const heard = async (url) => JSON.parse(String((await worker?.evaluate('JSON.stringify(__heard)')) ?? '[]')).filter((line) => line.startsWith(url)).map((line) => line.split(' ')[1]);
  check(!!(await openHostile('keys')), 'the film is open in its tab');
  check(!!(await until(async () => (await heard(`${FILM}/hostile/keys`)).includes('candidate'))), "the film tab's frame looks for a video and says what it found (the check is not empty)");
  const OTHER = 'http://127.0.0.4:5299/film';
  const other = await b.openTab(OTHER);
  check(!!(await until(async () => (await heard(OTHER)).includes('connect'))), 'a tab with another film, opened while the room is on, asks whether it is in a room');
  check(await never(async () => (await heard(OTHER)).some((what) => what !== 'connect'), 3000), 'E9-5: it hears no and says nothing about its page', JSON.stringify(await heard(OTHER)));
  await other.close();
}

// ---- SEC8-5: fake key and mouse events ----
if (part('keys')) {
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

// ---- SEC8-4: the overlay talks only to its own room ----
if (part('shell')) {
  console.log('\n— SEC8-4: the overlay is bound to its room and tab —');
  const tab = await openHostile('shell');
  check(!!tab, 'the hostile film page opens with the room layer');
  if (tab) {
    const { film } = tab;
    const overlays = async () => (await b.browser('Target.getTargets')).result.targetInfos.filter((t) => t.url.includes('?shell=1'));
    const overlayOf = async (roomId) => (await overlays()).find((t) => t.url.includes(`/r/${roomId}?shell=1`));
    /** The real overlay is back on Alex's room and joined. */
    const backHome = () =>
      until(async () => {
        const info = await overlayOf(room);
        if (!info) return false;
        const o = await b.attach(info.targetId);
        return (await o.evaluate(`document.documentElement.dataset.swmJoined === '1'`)) ? o : false;
      }, 20000);
    // R8-7: what the page can see of the overlay.
    const seen = JSON.parse(String(await film.evaluate(`window.__attack.src()`)));
    check(seen.src === null && !/^chrome-extension:/.test(seen.prop) && seen.perf.length === 0, "R8-7: the overlay's address is in no attribute, property or timing entry of the film page", JSON.stringify(seen));
    // R8-4: Eve's room. The page sends the overlay's inner frame there, without a token and then with a made-up one.
    const evil = 'eve' + Math.random().toString(36).slice(2, 7);
    const eve = await fakeUser(evil, 'Eve');
    for (const [what, hash] of [
      ['no token', ''],
      ['a made-up token', '#swm=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA'],
    ]) {
      const before = (await overlayOf(room))?.targetId;
      await film.evaluate(`window.__attack.nav(${JSON.stringify(`${SITE}/r/${evil}?shell=1&alt=1${hash}`)})`);
      // The attack ran: the frame went to Eve's room (seen there), or the overlay already dropped it for a fresh frame.
      const landed = await until(async () => (await overlayOf(evil)) || ((await overlayOf(room))?.targetId ?? before) !== before, 6000);
      check(!!landed, `R8-4 (${what}): the page sent the overlay's frame to Eve's room (the attack ran)`);
      const id = landed?.targetId ? await (await b.attach(landed.targetId)).evaluate(`JSON.stringify({ cid: localStorage.getItem('cid'), keys: localStorage.length })`).catch(() => null) : null;
      check(await never(() => eve.names.some((n) => n !== 'Eve'), 4000), `R8-4 (${what}): nobody joins Eve's room from the overlay`, JSON.stringify(eve.names));
      check(!id || JSON.parse(id).cid === null, `R8-4 (${what}): the frame's own storage holds no browser id`, String(id));
      const home = await backHome();
      check(!!home, `R8-4 (${what}): the overlay opens its own room again by itself`);
      check(!(await overlayOf(evil)), `R8-4 (${what}): nothing of Eve's room is left in the film tab`);
    }
    check(eve.names.every((n) => n === 'Eve'), "R8-4: Eve's room never saw Alex", JSON.stringify(eve.names));
    eve.close();
    // R8-7: the page frames its own copy of the overlay (the address handed to it, as if it had leaked).
    const shellUrl = (await b.browser('Target.getTargets')).result.targetInfos.find((t) => /^chrome-extension:\/\/[^/]+\/shell\.html/.test(t.url))?.url;
    if (shellUrl) {
      await film.evaluate(`window.__attack.copy(${JSON.stringify(shellUrl)})`);
      await b.sleep(3000);
      check((await overlays()).length === 1, "R8-7: the page's own copy of shell.html opens no room page", JSON.stringify((await overlays()).map((t) => t.url)));
      // (The copy is taken away again: it lies over the real overlay, which SEC8-7 then rightly refuses to press.)
      await film.evaluate(`document.getElementById('copy')?.remove(); 1`);
      await b.sleep(800);
      const home = await backHome();
      // The real overlay's port still works: its voice button drives the room tab.
      await home?.evaluate(`document.getElementById('voice-join').click(); 1`);
      check(!!(await until(() => b.evaluate(`!document.getElementById('voice-on').hidden`))), "R8-7: the real overlay keeps its connection (its Join voice still works)");
      await b.evaluate(`document.getElementById('voice-leave').click(); 1`);
    } else check(false, 'R8-7: shell.html target found');
    // R8-14: our room page framed by the page itself with a made-up token: not shell mode, the page doesn't run.
    await film.evaluate(`window.__attack.direct(${JSON.stringify(`${SITE}/r/${room}?shell=1&alt=1#swm=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA`)})`);
    await b.sleep(2500);
    const direct = (await b.browser('Target.getTargets')).result.targetInfos.find((t) => t.url.includes('#swm=AAAA'));
    const ran = direct ? await (await b.attach(direct.targetId)).evaluate(`!!document.getElementById('chat-input') || document.documentElement.classList.contains('shell')`) : false;
    check(!ran, 'R8-14: our room page framed by the film page with a made-up token does not run in shell mode');
  }
}

// ---- SEC8-7 (R8-8): around the overlay guard ----
if (part('guard')) {
  console.log('\n— SEC8-7: the overlay guard, round 2 —');
  const tab = await openHostile('guard');
  check(!!tab, 'the hostile film page opens with the room layer');
  if (tab) {
    const { film } = tab;
    await film.evaluate(`window.__attack.burst()`);
    check(!!(await until(async () => (await film.evaluate(`window.__attack.opacity()`)) === '1', 2000)), 'R8-8: 40 quick style changes (each its own task) ending in opacity 0: the overlay is visible again within a second', String(await film.evaluate(`window.__attack.opacity()`)));
    await film.evaluate(`window.__attack.wrap()`);
    check((await film.evaluate(`window.__attack.parent()`)) === 'html', 'R8-8: the overlay wrapped in a faded element goes back under <html> at once', String(await film.evaluate(`window.__attack.parent()`)));
    const overlayInfo = await until(async () => {
      const info = (await b.browser('Target.getTargets')).result.targetInfos.find((t) => t.url.includes(`/r/${room}?shell=1`));
      if (!info) return null;
      const o = await b.attach(info.targetId);
      return (await o.evaluate(`document.documentElement.dataset.swmJoined === '1' && !document.getElementById('voice-join').hidden`)) ? o : null;
    }, 20000);
    check(!!overlayInfo, 'R8-8: the put-back overlay loads its room again (a fresh nonce)');
    if (overlayInfo) {
      // Where Join voice is (the overlay fills the film tab's viewport from 0,0).
      await b.sleep(1500);
      const at = await overlayInfo.evaluate(`(() => { const r = document.getElementById('voice-join').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
      const clickAt = async () => {
        for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await film.cdp('Input.dispatchMouseEvent', { type, x: at.x, y: at.y, button: 'left', clickCount: 1 });
      };
      const inVoice = () => b.evaluate(`!document.getElementById('voice-on').hidden`);
      await film.evaluate(`window.__attack.decoy(true)`);
      await b.sleep(800);
      await clickAt();
      check(await never(inVoice, 2500), 'R8-8: a real click on Join voice under the page\'s top-layer decoy does nothing');
      const said = await overlayInfo.evaluate(`document.querySelector('.hint-bubble')?.textContent ?? ''`);
      check(/covering|örtüyor/i.test(String(said)), 'R8-8: the layer says something on the film page covers it', String(said));
      await film.evaluate(`window.__attack.decoy(false)`);
      // (Esc closes the note bubble, which sits over the button for a while.)
      await overlayInfo.evaluate(`document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); 1`);
      await b.sleep(1500);
      await clickAt();
      await b.sleep(1000);
      check(!!(await until(inVoice, 6000)), 'without the decoy the same click joins voice (the check is not empty)');
      await b.evaluate(`document.getElementById('voice-leave').click(); 1`);
      // W9-1: while the watcher's chunk has not run (or never comes) the buttons take no click at all.
      const dead = await overlayInfo.evaluate(`(() => {
        const root = document.documentElement, join = document.getElementById('voice-join');
        const on = root.classList.contains('guarded') ? getComputedStyle(join).pointerEvents : 'not guarded';
        root.classList.remove('guarded');
        const off = getComputedStyle(join).pointerEvents;
        root.classList.add('guarded');
        return on + ',' + off;
      })()`);
      check(dead === 'auto,none', 'W9-1: without the watcher the guarded buttons take no click', String(dead));
      // W9-1: a button that has just come and that nobody has looked at: the press waits for the watcher, then counts once.
      const late = await overlayInfo.evaluate(`(async () => {
        const button = document.createElement('button');
        button.id = 'dock-play';
        button.textContent = 'x';
        button.style.cssText = 'position:fixed;left:40px;top:40px;width:80px;height:40px;z-index:2147483647;background:#fff';
        let presses = 0;
        button.addEventListener('click', () => presses++);
        document.body.append(button);
        button.click();
        const atOnce = presses;
        for (let i = 0; i < 20 && !presses; i++) await new Promise((r) => setTimeout(r, 100));
        await new Promise((r) => setTimeout(r, 300));
        button.remove();
        return atOnce + ',' + presses;
      })()`);
      check(late === '0,1', 'W9-1: a press on a button nobody has looked at yet waits until it is seen, then counts once', String(late));
      // CI14: the same for a button the room itself had hidden (Join voice while I am in voice) and shows again: pressed the
      // moment it is back, it waits and counts once, without the "something is covering" note. While it is hidden, nothing.
      const back = await overlayInfo.evaluate(`(async () => {
        const wait = (ms) => new Promise((r) => setTimeout(r, ms));
        // wait-ok: the watcher looks again after 100 ms or more, and nothing in the page says when it did
        const looked = () => wait(600);
        const button = document.createElement('button');
        button.id = 'dock-play';
        button.textContent = 'x';
        button.style.cssText = 'position:fixed;left:40px;top:40px;width:80px;height:40px;z-index:2147483647;background:#fff';
        let presses = 0;
        button.addEventListener('click', () => presses++);
        document.body.append(button);
        dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
        await looked();
        button.hidden = true;
        button.style.display = 'none';
        await looked();
        document.querySelector('.hint-bubble')?.remove();
        button.hidden = false;
        button.style.display = '';
        button.click();
        const atOnce = presses;
        for (let i = 0; i < 20 && !presses; i++) await wait(100);
        await wait(300);
        const note = !!document.querySelector('.hint-bubble');
        // Pressed the moment it is back and hidden again before the answer: that press never goes off later.
        button.style.display = 'none';
        await looked();
        button.style.display = '';
        button.click();
        button.style.display = 'none';
        await looked();
        button.style.display = '';
        await looked();
        button.remove();
        return atOnce + ',' + presses + ',' + note;
      })()`);
      check(back === '0,1,false', 'CI14: a press on a button that has just come back waits until it is seen, then counts once, with no note; hidden again at once, it is dropped', String(back));
    }
  }
}

// ---- E9-2 (review 9): the page navigates our own frame inside the overlay ----
if (part('inner')) {
  console.log('\n— E9-2: the page sends our room page elsewhere —');
  const tab = await openHostile('shell');
  check(!!tab, 'the hostile film page opens with the room layer');
  if (tab) {
    const targets = async () => (await b.browser('Target.getTargets')).result.targetInfos;
    // Another site, and the film site itself (it could write whatever it likes into a page of its own). Pages that say
    // nothing to the overlay: one that posts a message is found out at once, a quiet one stayed for 4 s.
    for (const [what, url] of [
      ['another site', 'http://127.0.0.2:5299/no-such-page'],
      ['the film site', `${FILM}/no-such-page`],
    ]) {
      const old = (await targets()).find((t) => t.url.includes(`/r/${room}?shell=1`))?.targetId;
      await tab.film.evaluate(`window.__attack.nav('${url}')`);
      check(!!(await until(async () => !(await targets()).some((t) => t.targetId === old && t.url.includes('?shell=1')), 4000)), `E9-2 (${what}): the page took our room page out of its frame (the attack ran)`);
      /** The other page's own content is in the overlay (a refused one is Chrome's error page). */
      const there = async () => {
        for (const t of (await targets()).filter((t) => t.type === 'iframe' && t.url === url)) if (String(await (await b.attach(t.targetId)).evaluate('location.href')).startsWith('http')) return true;
        // (A page of the film site's own runs beside it: the film page can read it, unlike the error page.)
        return tab.film.evaluate(`(() => { try { return window.__attack.overlay().contentWindow.frames[0].location.href.startsWith('http'); } catch { return false; } })()`);
      };
      check(await never(there, 2500), `E9-2 (${what}): Chrome does not show it in our place`);
      check(!!(await ours(15000)), `E9-2 (${what}): our room page comes back by itself`);
    }
  }
}

// ---- SEC9-2 (review 9): the page navigates the overlay frame itself ----
if (part('hijack')) {
  console.log('\n— SEC9-2: the page sends the overlay frame elsewhere —');
  const tab = await openHostile('hijack');
  check(!!tab, 'the hostile film page opens with the room layer');
  if (tab) {
    const { film } = tab;
    const gone = async () => !(await b.browser('Target.getTargets')).result.targetInfos.some((t) => t.url.includes(`/r/${room}?shell=1`));
    // 1. Another site's page in our place.
    await film.evaluate(`window.__attack.swap('http://127.0.0.2:5299/no-such-page')`);
    check(!!(await until(gone, 4000)), 'SEC9-2: the page sent the overlay frame to another site (the attack ran)');
    check(!!(await ours()), 'SEC9-2: the overlay loads our room page again by itself (cross-site lookalike)');
    // 2. A page of the film site's own origin, written into (the page then owns every pixel of the frame).
    await film.evaluate(`window.__attack.fake()`);
    check(!!(await until(gone, 4000)), 'SEC9-2: the page put its own document in the overlay frame (the attack ran)');
    check(!!(await ours()), 'SEC9-2: the overlay loads our room page again by itself (same-origin lookalike)');
    // 3. A third time within the minute: the page keeps at it, so the layer closes in this tab (no lookalike stays).
    await film.evaluate(`window.__attack.swap('http://127.0.0.2:5299/no-such-page')`);
    check(!!(await until(async () => !(await film.evaluate(`window.__attack.present()`)), 9000)), 'SEC9-2: a page that keeps replacing it loses the layer (removed, nothing in our place)');
    check(await never(() => film.evaluate(`window.__attack.present()`), 4000), 'SEC9-2: the layer stays closed in that tab');
  }
}

await b.shot('end');
sam.close();
b.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
