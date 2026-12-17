// Card EXT-FIX2 (owner, 1 Dec 2026, extension 0.9.97.275):
//  A) The content script posted the overlay's nonce to its iframe while that frame was still the blank page it starts as
//     (the film page's origin): the Errors page showed "The target origin provided ('chrome-extension://…') does not
//     match the recipient window's origin". Here the film page wraps the overlay (it goes back under <html> and loads
//     again) and the room moves the film tab to a second film page: no such console message, the overlay comes back.
//  B) A managed Chrome ("Your browser is managed by your organization") whose policy keeps extensions off the film site
//     (`ExtensionSettings` → `runtime_blocked_hosts`): the film tab opened without a room layer while the room said the
//     film was playing there. Now the room tab stays on the room, says the browser is managed and what to do, and Test
//     Lab `ext.follow` shows `blocked: "policy"`. The policy file goes into Chrome's managed policy folders (root or
//     passwordless sudo, as in CI) only for this part and is removed afterwards.
//
//   FILM_VIDEO=video.webm node scripts/harness/embed/film-server.mjs
//   node scripts/harness/embed/ext-fix2.mjs [site] [server-ws]
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { launch } from './cdp.mjs';

const SITE = process.argv[2] ?? 'http://localhost:8787';
const WS = process.argv[3] ?? 'ws://localhost:8787';
const FILM = 'http://127.0.0.1:5299';
const OUT = resolve('ext-fix2-test');
/** Chrome for Testing, Chromium and Chrome read managed policies from these folders on Linux. */
const POLICY_DIRS = ['/etc/opt/chrome_for_testing/policies/managed', '/etc/chromium/policies/managed', '/etc/opt/chrome/policies/managed'];
const POLICY_FILE = 'swm-ext-fix2.json';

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

/** Runs a command as root (directly, or with passwordless sudo on CI runners). */
function asRoot(command, args, input) {
  const root = process.getuid?.() === 0;
  execFileSync(root ? command : 'sudo', root ? args : ['-n', command, ...args], { input, stdio: ['pipe', 'ignore', 'inherit'] });
}
function setPolicy(on) {
  for (const dir of POLICY_DIRS) {
    if (on) {
      asRoot('mkdir', ['-p', dir]);
      asRoot('tee', [join(dir, POLICY_FILE)], JSON.stringify({ ExtensionSettings: { '*': { runtime_blocked_hosts: ['*://127.0.0.1'] } } }));
    } else asRoot('rm', ['-f', join(dir, POLICY_FILE)]);
  }
}

/** A fake friend who puts film pages in the room. */
async function fakeUser(room, name) {
  const ws = new WebSocket(`${WS}/api/rooms/${room}/ws`);
  await new Promise((r) => ws.addEventListener('open', r));
  ws.send(JSON.stringify({ t: 'hello', v: 3, name }));
  return { send: (m) => ws.send(JSON.stringify({ ...m, at: Date.now() })), close: () => ws.close() };
}

/** A browser with the extension, Alex in a fresh room with the Test Lab on, and Sam who put the film page in. */
async function start(ext, label) {
  const b = await launch({ ext, width: 1280, height: 860, out: OUT, args: ['--autoplay-policy=no-user-gesture-required'] });
  check(!b.loaded.error, `${label}: the extension loads`, JSON.stringify(b.loaded.error));
  await b.navigate(`${SITE}/`);
  await until(() => b.evaluate(`!!document.documentElement.dataset.swmExtension`), 8000);
  await b.evaluate(`localStorage.setItem('name', 'Alex'); localStorage.setItem('lang', 'en'); localStorage.setItem('tipsSeen', '1'); 1`);
  await b.navigate(`${SITE}/?debug=1`);
  await until(() => b.evaluate(`sessionStorage.getItem('swm:debug') === '1'`), 8000);
  const room = 'fix' + Math.random().toString(36).slice(2, 7);
  await b.navigate(`${SITE}/r/${room}`);
  await until(() => b.evaluate(`document.documentElement.dataset.swmJoined === '1' || !!document.querySelector('#name-form:not([hidden]) #name')`));
  await b.evaluate(`(() => { const f = document.getElementById('name-form'); if (f && f.offsetParent && document.documentElement.dataset.swmJoined !== '1') f.requestSubmit(); return 1; })()`);
  check(!!(await until(() => b.evaluate(`document.documentElement.dataset.swmJoined === '1'`))), `${label}: Alex is in the room`);
  const sam = await fakeUser(room, 'Sam');
  sam.send({ t: 'load', media: { kind: 'page', url: `${FILM}/film` } });
  check(!!(await until(() => b.evaluate(`!document.getElementById('external').hidden && !document.getElementById('external-go').hidden`))), `${label}: the room shows "Go to the film"`);
  await b.evaluate(`document.getElementById('external-go').click(); 1`);
  if (await until(() => b.evaluate(`!!document.querySelector('.confirm-dialog [data-confirm=yes]')`), 5000)) await b.evaluate(`document.querySelector('.confirm-dialog [data-confirm=yes]').click(); 1`);
  const film = await until(async () => (await b.browser('Target.getTargets')).result.targetInfos.find((t) => t.type === 'page' && t.url.startsWith(`${FILM}/film`)));
  check(!!film, `${label}: the film opens in a tab of its own`);
  return { b, room, sam, film };
}
const lab = (b) => b.evaluate(`window.__swmLab ? window.__swmLab.run('ext.follow').then((r) => r?.text ?? String(r), (e) => 'FAIL ' + e) : 'no lab'`);
/** The popup's "Details for a bug report" text (the popup page opened in a tab of its own). */
async function popupTrail(b) {
  const id = b.loaded.result?.id;
  const created = await b.browser('Target.createTarget', { url: `chrome-extension://${id}/popup.html`, background: true });
  const page = await b.attach(created.result.targetId);
  const text = await until(() => page.evaluate(`document.getElementById('trail-text')?.textContent || ''`), 5000);
  await b.browser('Target.closeTarget', { targetId: created.result.targetId });
  return String(text);
}
const overlayUp = async (b, room) => (await b.browser('Target.getTargets')).result.targetInfos.some((t) => t.url.includes(`/r/${room}?shell=1`));

const ext = buildExt();

// ---- A) No post to the overlay frame before it is ours ----
console.log('\n— A) The overlay frame before it is ours (no console error) —');
{
  const { b, room, sam, film } = await start(ext, 'A');
  if (film) {
    check(!!(await until(() => overlayUp(b, room))), 'the overlay (our room page) is up in the film tab');
    const errors = [];
    const off = b.onEvent((m) => {
      const text = m.method === 'Log.entryAdded' ? m.params.entry.text : m.method === 'Runtime.consoleAPICalled' ? m.params.args.map((a) => a.value).join(' ') : m.method === 'Runtime.exceptionThrown' ? m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text : '';
      if (/target origin provided/i.test(String(text))) errors.push(String(text));
    });
    const page = await b.attach(film.targetId);
    await page.cdp('Log.enable');
    await page.cdp('Runtime.enable');
    // The film page moves the overlay into an element of its own: the content script puts it back and loads it again.
    await page.evaluate(`(() => { const f = document.querySelector('iframe[data-swm-shell]'); const box = document.createElement('div'); document.body.append(box); box.append(f); return 1; })()`);
    // wait-ok: the re-attached frame's blank load and its shell.html load both have to happen
    await b.sleep(2500);
    check(!!(await until(() => page.evaluate(`document.querySelector('iframe[data-swm-shell]')?.parentNode === document.documentElement`), 5000)), 'the wrapped overlay is back under <html>');
    check(!!(await until(() => overlayUp(b, room), 10000)), 'the overlay loads again after the page moved it');
    // The room moves the film tab to a second film page: a new document, a new overlay frame (its first blank load).
    sam.send({ t: 'load', media: { kind: 'page', url: `${FILM}/late` } });
    const late = await until(async () => (await b.browser('Target.getTargets')).result.targetInfos.find((t) => t.type === 'page' && t.url.startsWith(`${FILM}/late`)));
    check(!!late && late.targetId === film.targetId, 'the film tab follows the room to the second film page');
    // wait-ok: the new page's overlay frame starts blank, then loads shell.html
    await b.sleep(3000);
    check(!!(await until(() => overlayUp(b, room), 10000)), 'the overlay is up on the second film page');
    check(errors.length === 0, 'no "target origin provided … does not match" message on the film page', errors.join(' | ').slice(0, 300));
    off();
    check(/"blocked":null/.test(String(await lab(b))), 'Test Lab ext.follow: blocked = null (the layer runs there)');
    check(String(await b.evaluate('location.href')).includes(`/r/${room}`), "the room's own tab stays on the room");
    const trail = await popupTrail(b);
    check(/go from room tab \d+ → 127\.0\.0\.1:5299/.test(trail) && /new film tab \d+/.test(trail) && /film tab \d+ reused/.test(trail) && !/ROOM TAB/.test(trail), 'the popup\'s bug-report details: go → new film tab → reused for the second film, the room tab never left', trail);
    // Something else (here the harness, like a page script or another extension) takes the room tab to a film address:
    // the trail says it wasn't Moviemigo.
    await b.navigate(`${FILM}/film`);
    const after = String(await until(async () => {
      const t = await popupTrail(b);
      return /ROOM TAB/.test(t) ? t : null;
    }, 8000));
    check(/ROOM TAB \d+ went to 127\.0\.0\.1:5299 \(not sent by Moviemigo\)/.test(after), 'a room tab taken elsewhere shows in the trail as "not sent by Moviemigo"', after);
  }
  sam.close();
  b.close();
}

// ---- B) A managed Chrome whose policy keeps extensions off the film site ----
console.log('\n— B) A managed browser blocks extensions on the film site —');
let policySet = false;
try {
  setPolicy(true);
  policySet = true;
} catch (error) {
  check(false, 'the managed policy can be set (needs root or passwordless sudo)', String(error).slice(0, 200));
}
if (policySet) {
  try {
    const { b, room, sam, film } = await start(ext, 'B');
    if (film) {
      const note = await until(() => b.evaluate(`(() => { const n = document.getElementById('alt-blocked'); return n && !n.hidden ? n.textContent : ''; })()`), 10000);
      check(/managed/i.test(String(note)), 'the room says the browser is managed and keeps Moviemigo off that site', String(note));
      // wait-ok: the film card's start animation fades out first (the shot is for the first look)
      await b.sleep(4000);
      await b.shot('blocked-policy');
      for (const [w, h] of [[1366, 768], [1920, 1080]]) {
        await b.cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
        // wait-ok: the room lays out again at the new size
        await b.sleep(600);
        await b.shot(`blocked-policy-${w}-en`);
      }
      // A reload of the room tab hears it again (the bridge's hello), here in Turkish.
      await b.evaluate(`localStorage.setItem('lang', 'tr'); 1`);
      await b.navigate(`${SITE}/r/${room}`);
      const again = await until(() => b.evaluate(`(() => { const n = document.getElementById('alt-blocked'); return n && !n.hidden ? n.textContent : ''; })()`), 12000);
      check(/yönetiliyor/.test(String(again)), 'after a reload of the room tab the note is back (Turkish)', String(again));
      // wait-ok: the film card's start animation fades out first (the shot is for the first look)
      await b.sleep(4000);
      await b.shot('blocked-policy-1920-tr');
      const follow = String(await lab(b));
      check(/"blocked":"policy"/.test(follow) && /film tab open \(blocked: policy\)/.test(follow), 'Test Lab ext.follow: blocked = "policy", and the trail says so', follow.slice(0, 400));
      check(!(await overlayUp(b, room)), 'the film tab has no room layer (Chrome keeps the extension off it)');
      check(/no page script \(policy\)/.test(await popupTrail(b)), "the popup's bug-report details say the film tab has no page script (policy)");
      const pages = (await b.browser('Target.getTargets')).result.targetInfos.filter((t) => t.type === 'page');
      check(pages.filter((t) => t.url.includes(`/r/${room}`)).length === 1 && pages.filter((t) => t.url.startsWith(FILM)).length === 1, 'one room tab and one film tab', pages.map((t) => t.url).join(' '));
      check(String(await b.evaluate('location.href')).includes(`/r/${room}`), "the room's own tab stays on the room");
      // "Show the film" brings the film tab up; the room tab still never leaves.
      await b.evaluate(`document.getElementById('alt-film-show')?.click(); 1`);
      // wait-ok: proving that nothing navigates needs a fixed time for the extension to have acted
      await b.sleep(1500);
      check(String(await b.evaluate('location.href')).includes(`/r/${room}`), '"Show the film": the room tab still stays on the room');
    }
    sam.close();
    b.close();
  } finally {
    setPolicy(false);
  }
}

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
