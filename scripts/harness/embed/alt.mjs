// Cards ALT1 + ALT2: the experimental Alt 1 (film in a separate window) and Alt 2 (film in a separate tab) extensions,
// in a real Chromium. The room stays in its own tab on the site; "Go to the film" opens the film beside it; play, pause
// and seek follow both ways (room → film and film → room); the film page shows our trimmed layer (ALT2: ▶ / ❚❚,
// 🎯 Pick the video, voice, 🏠 Show room, ✕ Close film, nothing else); its voice buttons drive the room tab's one
// voice connection and follow it; the picker works; the layer hides in element fullscreen; closing the film's window /
// tab keeps the room and voice and brings "Open the film again" back to the room.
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
/** The film page's layer (inside its closed shadow root, read through CDP): its buttons and whether they show. */
async function layer(film) {
  const doc = (await film.cdp('DOM.getDocument', { depth: -1, pierce: true })).result?.root;
  const attrs = (n) => Object.fromEntries((n.attributes ?? []).reduce((a, v, i, all) => (i % 2 ? a : [...a, [v, all[i + 1]]]), []));
  let host = null;
  const walk = (n, fn) => {
    fn(n);
    for (const c of [...(n.children ?? []), ...(n.shadowRoots ?? []), ...(n.contentDocument ? [n.contentDocument] : [])]) walk(c, fn);
  };
  if (doc) walk(doc, (n) => { if (!host && n.nodeName === 'DIV' && 'data-swm-alt-layer' in attrs(n)) host = n; });
  if (!host) return null;
  const buttons = {};
  const visit = (n, hidden) => {
    const a = attrs(n);
    const h = hidden || 'hidden' in a;
    if (n.nodeName === 'BUTTON' && a['data-alt']) {
      const svg = (n.children ?? []).find((c) => c.nodeName === 'svg');
      const ico = svg ? (attrs(svg).class ?? '').match(/ico-([\w-]+)/)?.[1] ?? '' : '';
      buttons[a['data-alt']] = { shown: !h, title: a.title ?? '', icon: ico, pressed: a['aria-pressed'] ?? null, cls: a.class ?? '', id: n.backendNodeId };
    }
    for (const c of [...(n.children ?? []), ...(n.shadowRoots ?? [])]) visit(c, h);
  };
  visit(host, false);
  return { style: attrs(host).style ?? '', buttons };
}
/** Clicks a layer button like a person (a real mouse click at its middle). */
async function press(film, name) {
  const l = await layer(film);
  const b = l?.buttons[name];
  if (!b) return false;
  const box = (await film.cdp('DOM.getBoxModel', { backendNodeId: b.id })).result?.model?.content;
  if (!box) return false;
  const x = (box[0] + box[4]) / 2;
  const y = (box[1] + box[5]) / 2;
  for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await film.cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
  return true;
}
const shown = (l) => Object.entries(l?.buttons ?? {}).filter(([, b]) => b.shown).map(([k]) => k).sort().join(',');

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
  const b = await launch({
    ext,
    out: `${OUT}-${kind}`,
    args: ['--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
  });
  check(!b.loaded.error, 'the Alt extension loads', JSON.stringify(b.loaded.error));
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
  const first = await until(() => layer(film));
  check(!!first, 'the film page shows our layer');
  const names = Object.keys(first?.buttons ?? {}).sort().join(',');
  check(names === 'close,deaf,home,join,leave,mic,pick,pick-cancel,play', 'the layer has exactly ▶ / ❚❚, 🎯 Pick, voice, 🏠 Show room, ✕ Close film', names);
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
  const playBtn = await until(async () => {
    const b = (await layer(film))?.buttons.play;
    return b?.icon === 'play' ? b : null;
  });
  check(!!playBtn, 'the layer shows the film paused (▶ Play)', JSON.stringify((await layer(film))?.buttons.play));
  // The layer's ▶ plays the film and the room follows; ❚❚ pauses both.
  await press(film, 'play');
  check(!!(await until(() => sam.state && !sam.state.paused)), "the layer's ▶ plays the film and the room");
  check(!!(await until(async () => (await layer(film))?.buttons.play?.icon === 'pause')), 'the layer shows ❚❚ while it plays', JSON.stringify({ btn: (await layer(film))?.buttons.play, v: await film.evaluate(`JSON.stringify({ p: document.querySelector('video').paused, t: document.querySelector('video').currentTime })`), room: sam.state }));
  await press(film, 'play');
  check(!!(await until(() => sam.state?.paused === true)), "the layer's ❚❚ pauses the film and the room");

  // ALT2 voice: ONE voice connection, in the room tab; the film window's buttons drive it and follow it.
  const rv = {
    inVoice: () => b.evaluate(`!document.getElementById('voice-on').hidden`),
    muted: () => b.evaluate(`document.getElementById('voice-mic').classList.contains('muted-mic')`),
    deaf: () => b.evaluate(`document.getElementById('voice-deaf').getAttribute('aria-pressed') === 'true'`),
  };
  const vb = async (name) => (await layer(film))?.buttons[name];
  check(!!(await until(async () => (await vb('join'))?.shown)), 'the layer offers "Join voice" (the room has voice, I am not in it)', shown(await layer(film)));
  await press(film, 'join');
  check(!!(await until(rv.inVoice)), 'film window "Join voice" → the room tab joins voice');
  check(!!(await until(async () => shown(await layer(film)) === 'close,deaf,home,leave,mic,pick,play')), 'the layer then shows mic, deafen, leave', shown(await layer(film)));
  await press(film, 'mic');
  check(!!(await until(rv.muted)), 'film window mute → the room tab is muted');
  check(!!(await until(async () => (await vb('mic'))?.cls.includes('off'))), 'the layer shows the mic off');
  await b.evaluate(`document.getElementById('voice-mic').click(); 1`);
  check(!!(await until(async () => !(await vb('mic'))?.cls.includes('off'))), 'room tab unmute → the film window shows the mic on');
  await press(film, 'deaf');
  check(!!(await until(rv.deaf)), 'film window deafen → the room tab is deafened');
  await b.evaluate(`document.getElementById('voice-deaf').click(); 1`);
  check(!!(await until(async () => (await vb('deaf'))?.pressed === 'false')), 'room tab undeafen → the film window follows');
  await b.evaluate(`document.getElementById('voice-leave').click(); 1`);
  check(!!(await until(async () => (await vb('join'))?.shown)), 'room tab leaves voice → the film window offers "Join voice" again');
  await press(film, 'join');
  check(!!(await until(rv.inVoice)), 'film window joins again');
  await press(film, 'leave');
  check(!!(await until(async () => !(await rv.inVoice()))), 'film window "Leave voice" → the room tab leaves voice');
  await press(film, 'join');
  check(!!(await until(rv.inVoice)), 'and joins once more (stays in voice for the close test)');
  writeFileSync(`${OUT}-${kind}-film-layer.png`, Buffer.from((await film.cdp('Page.captureScreenshot', { format: 'png' })).result?.data ?? '', 'base64'));
  console.log(`  📸 ${OUT}-${kind}-film-layer.png`);
  const lab = await b.evaluate(`window.__swmLab ? window.__swmLab.run('ext.altLayer').then((r) => r?.text ?? String(r), (e) => 'FAIL ' + e) : 'no lab'`);
  check(/"active":true/.test(String(lab)) && /"lastCommand":\{"cmd":"join"/.test(String(lab)), 'Test Lab ext.altLayer: in voice, last command from the film window = join', String(lab).slice(0, 300));
  const peers = await b.browser('Target.getTargets');
  check(!peers.result.targetInfos.some((t) => t.type === 'other' && /offscreen/.test(t.url)), 'no second voice connection (no offscreen voice page)');

  // 🎯 Pick the video: today's picker over the film's videos; Cancel ends it; "Sync this one" picks.
  await press(film, 'pick');
  check(!!(await until(() => film.evaluate(`!!document.querySelector('swm-picker')`))), '🎯 Pick the video shows "Sync this one" over the film');
  check(!!(await until(async () => (await vb('pick-cancel'))?.shown)), 'the layer shows the pick note with Cancel');
  await press(film, 'pick-cancel');
  check(!!(await until(() => film.evaluate(`!document.querySelector('swm-picker')`))), 'Cancel ends picking');
  await press(film, 'pick');
  await until(() => film.evaluate(`!!document.querySelector('swm-picker')`));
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
  check(!!(await until(async () => (await vb('pick'))?.pressed === 'false' && !(await vb('pick-cancel'))?.shown)), 'the layer leaves pick mode');

  // The film site's own fullscreen (an element in fullscreen): the layer hides cleanly and comes back after.
  await film.evaluate(`document.querySelector('video').requestFullscreen().then(() => 1, (e) => String(e))`);
  check(!!(await until(async () => /display:\s*none/.test((await layer(film))?.style ?? ''))), 'element fullscreen hides the layer', (await layer(film))?.style);
  await film.evaluate(`document.exitFullscreen().then(() => 1, () => 0)`);
  check(!!(await until(async () => !/display:\s*none/.test((await layer(film))?.style ?? 'display: none'))), 'leaving fullscreen brings the layer back');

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
  const reopened = await until(async () => (await b.browser('Target.getTargets')).result.targetInfos.find((t) => t.type === 'page' && t.url.startsWith(`${FILM}/film`)));
  check(!!reopened, '"Open the film again" opens it again');
  await b.shot('end');
  sam.close();
  b.close();
}

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
