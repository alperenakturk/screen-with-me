// Card ALT1: the experimental Alt 1 (film in a separate window) and Alt 2 (film in a separate tab) extensions, in a
// real Chromium. The room stays in its own tab on the site; "Go to the film" opens the film beside it; play, pause and
// seek follow both ways (room → film and film → room); the film page shows the small bar; closing the film's window /
// tab brings "Open the film again" back to the room.
//
//   npm run dev  ·  FILM_VIDEO=video.webm node scripts/harness/embed/film-server.mjs
//   node scripts/harness/embed/alt.mjs [window|tab|both] [site] [server-ws]
//
// Builds the Alt extension itself (development build, pointed at the given site).
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { launch } from './cdp.mjs';

const KINDS = (process.argv[2] ?? 'both') === 'both' ? ['window', 'tab'] : [process.argv[2]];
const SITE = process.argv[3] ?? 'http://localhost:5173';
const WS = process.argv[4] ?? 'ws://localhost:8787';
const FILM = 'http://127.0.0.1:5299';
const OUT = resolve('alt-test');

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

/** Builds the Alt extension (development) and points it at SITE. */
function buildAlt(kind) {
  execFileSync('node', ['build.mjs', '--dev', '--alt', kind], { cwd: 'apps/extension', stdio: 'ignore' });
  const dest = mkdtempSync(join(tmpdir(), `swm-alt-${kind}-`));
  cpSync(`apps/extension/dist-alt-${kind}`, dest, { recursive: true });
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
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.t === 'welcome' || m.t === 'state') state = m.state;
  });
  await new Promise((r) => ws.addEventListener('open', r));
  ws.send(JSON.stringify({ t: 'hello', v: 3, name }));
  return {
    send: (m) => ws.send(JSON.stringify({ ...m, at: Date.now() })),
    get state() {
      return state;
    },
    /** Where the room's video is now (seconds). */
    position() {
      if (!state) return null;
      return state.paused ? state.position : state.position + ((Date.now() - state.updatedAt) / 1000) * state.rate;
    },
    close: () => ws.close(),
  };
}

for (const kind of KINDS) {
  console.log(`\n— Alt ${kind === 'window' ? '1 (film window)' : '2 (film tab)'} —`);
  const ext = buildAlt(kind);
  const b = await launch({ ext, out: `${OUT}-${kind}`, args: ['--autoplay-policy=no-user-gesture-required'] });
  check(!b.loaded.error, 'the Alt extension loads', JSON.stringify(b.loaded.error));
  await b.navigate(`${SITE}/`);
  const seen = await until(() => b.evaluate(`document.documentElement.dataset.swmKind || ''`), 8000);
  check(seen === kind, `the site sees the extension's kind (${kind})`, String(seen));
  await b.evaluate(`localStorage.setItem('name', 'Alex'); localStorage.setItem('lang', 'en'); localStorage.setItem('tipsSeen', '1'); 1`);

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
  await b.evaluate(`document.getElementById('external-go').click(); 1`);
  const filmInfo = await until(async () => (await b.browser('Target.getTargets')).result.targetInfos.find((t) => t.type === 'page' && t.url.startsWith(`${FILM}/film`)));
  check(!!filmInfo, `the film opens in its own ${kind}`);
  if (!filmInfo) {
    await b.shot('no-film');
    b.close();
    sam.close();
    continue;
  }
  check(String(await b.evaluate('location.href')).includes(`/r/${room}`), 'the room tab stays on the room');
  const roomWin = (await b.browser('Browser.getWindowForTarget', { targetId: roomTarget?.targetId })).result?.windowId;
  const filmWin = (await b.browser('Browser.getWindowForTarget', { targetId: filmInfo.targetId })).result?.windowId;
  if (kind === 'window') check(roomWin !== undefined && filmWin !== undefined && roomWin !== filmWin, 'the film is in a separate window', `${roomWin} / ${filmWin}`);
  else check(roomWin !== undefined && roomWin === filmWin, 'the film is a tab in the room window', `${roomWin} / ${filmWin}`);
  const film = await b.attach(filmInfo.targetId);
  const filmCard = await until(() => b.evaluate(`!!document.getElementById('alt-film-show') && document.getElementById('external').hidden`));
  check(!!filmCard, 'the room says the film plays in its own window / tab ("Show the film" / "Close the film")');
  check(!!(await until(() => film.evaluate(`!!document.querySelector('[data-swm-alt-bar]')`))), 'the film page shows the small bar');
  check(!(await film.evaluate(`!!document.querySelector('iframe[src^="chrome-extension://"]') || !!document.querySelector('[data-swm-cover]')`)), 'no overlay or cover on the film page');

  // 2) Room → film: Sam plays from 30 s, pauses, seeks.
  await until(() => film.evaluate(`(document.querySelector('video')?.readyState ?? 0) >= 1`));
  sam.send({ t: 'seek', position: 30 });
  sam.send({ t: 'play', position: 30 });
  const playing = await until(() => film.evaluate(`(() => { const v = document.querySelector('video'); return !!v && !v.paused && v.currentTime > 29 && v.currentTime < 40; })()`), 15000);
  check(!!playing, 'room → film: play at 30 s plays the film there', String(await film.evaluate(`JSON.stringify({ t: document.querySelector('video')?.currentTime, p: document.querySelector('video')?.paused })`)));
  sam.send({ t: 'pause', position: 50 });
  const paused = await until(() => film.evaluate(`(() => { const v = document.querySelector('video'); return !!v && v.paused && Math.abs(v.currentTime - 50) < 1.5; })()`));
  check(!!paused, 'room → film: pause at 50 s pauses the film there', String(await film.evaluate(`document.querySelector('video')?.currentTime`)));
  const barState = await until(() => film.evaluate(`document.querySelector('[data-swm-alt-bar]') ? 1 : 0`));
  check(!!barState, 'the bar is still there after the commands');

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
  await b.evaluate(`document.getElementById('external-go').click(); 1`);
  const reopened = await until(async () => (await b.browser('Target.getTargets')).result.targetInfos.find((t) => t.type === 'page' && t.url.startsWith(`${FILM}/film`)));
  check(!!reopened, '"Open the film again" opens it again');
  await b.shot('end');
  sam.close();
  b.close();
}

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
