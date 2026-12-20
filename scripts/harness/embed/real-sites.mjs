// Card NIGHT1: the extension against real, legal demo player pages (by hand: it needs the internet and real sites
// change) and the local film server's built-frame and web-component pages (CI `e2e`: `local-written,local-srcdoc,
// local-blob,local-shadow,local-closed-shadow,local-rebuild,local-sandboxed,local-strict-csp,local-missing,local-down`). For each
// page: the room loads it, "Go to the film" opens it in a tab beside the room, and we check that the room's layer
// comes up on it (overlay frame, joined), that a video is found (the hole), and that play / pause from the room reach
// the film's <video> (in the page or in one of its frames). A page whose player starts only after a click gets one
// click on its first play-like button, as a person would. One line per page, a screenshot of each film tab.
//
//   npm run dev  (server 8787 + site 5173)
//   node scripts/harness/embed/real-sites.mjs [site] [server-ws] [only-name,…]
//
// Never add piracy sites here (CLAUDE.md §6): legal demos of the same player stacks only.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { launch } from './cdp.mjs';

const SITE = process.argv[2] ?? 'http://localhost:5173';
const WS = process.argv[3] ?? 'ws://localhost:8787';
const ONLY = process.argv[4] ? process.argv[4].split(',') : null;
const OUT = resolve('real-sites-test');

/**
 * Legal demo pages, one per player stack or page shape. Not here on purpose: w3schools' and MDN's examples, 5–10 s clips
 * that the extension rightly ranks below the page's own ad video (under 60 s counts as an ad or a trailer; a person uses
 * 🎯 Pick video); the local pages below cover their frame shapes.
 */
const PAGES = [
  ['plyr', 'https://plyr.io/'],
  ['videojs-home', 'https://videojs.com/'],
  ['videojs-advanced', 'https://videojs.com/advanced/?video=disneys-oceans'],
  ['hlsjs-demo', 'https://hlsjs.video-dev.org/demo/'],
  ['shaka-demo', 'https://shaka-player-demo.appspot.com/demo/'],
  ['mediaelement', 'https://www.mediaelementjs.com/'],
  ['archive-org', 'https://archive.org/details/BigBuckBunny_124'],
  ['wikimedia-file', 'https://commons.wikimedia.org/wiki/File:Big_Buck_Bunny_4K.webm'],
  ['bare-file', 'https://commons.wikimedia.org/w/index.php?title=Special:Redirect/file/Big_Buck_Bunny_4K.webm'],
  ['ted', 'https://www.ted.com/talks/sir_ken_robinson_do_schools_kill_creativity'],
  // The local film server's pages (FILM_VIDEO + film-server.mjs): the film in a frame the page builds itself.
  ['local-written', 'http://localhost:5299/written'],
  ['local-srcdoc', 'http://localhost:5299/srcdoc'],
  ['local-blob', 'http://localhost:5299/blobframe'],
  ['local-shadow', 'http://localhost:5299/shadow'],
  ['local-closed-shadow', 'http://localhost:5299/closed-shadow'],
  ['local-sandboxed', 'http://localhost:5299/sandboxed'],
  ['local-rtl', 'http://localhost:5299/rtl'],
  ['local-rebuild', 'http://localhost:5299/rebuild'],
  ['local-strict-csp', 'http://localhost:5299/strict-csp'],
  // A film link to a page that is missing (the site answers 404): the first step says so, not "press play".
  ['local-missing', 'http://localhost:5299/no-such-film'],
  // A film link whose site is down: no page script runs on the browser's error page. Last, so its error tab meets no
  // other page.
  ['local-down', 'http://localhost:5998/film'],
];

async function until(fn, ms = 12000) {
  for (let t = 0; t < ms; t += 250) {
    const value = await fn().catch(() => null);
    if (value) return value;
    // wait-ok: the until-loop's poll interval (it returns as soon as the state is there)
    await new Promise((r) => setTimeout(r, 250));
  }
  return null;
}

/** The development build, pointed at SITE (as film-tab.mjs). */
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

/** A second person in the room who loads the page and plays / pauses it. */
async function fakeUser(room, name) {
  const ws = new WebSocket(`${WS}/api/rooms/${room}/ws`);
  await new Promise((r) => ws.addEventListener('open', r));
  ws.send(JSON.stringify({ t: 'hello', v: 3, name }));
  return { send: (m) => ws.send(JSON.stringify({ ...m, at: Date.now() })), close: () => ws.close() };
}

const b = await launch({
  ext: buildExt(),
  width: 1366,
  height: 860,
  out: OUT,
  args: ['--autoplay-policy=no-user-gesture-required'],
});
if (b.loaded.error) {
  console.log('FAIL the extension does not load', JSON.stringify(b.loaded.error));
  process.exit(1);
}
await b.navigate(`${SITE}/`);
await b.evaluate(`localStorage.setItem('name', 'Alex'); localStorage.setItem('lang', 'en'); localStorage.setItem('tipsSeen', '1'); 1`);
await b.navigate(`${SITE}/?debug=1`);
await until(() => b.evaluate(`sessionStorage.getItem('swm:debug') === '1'`), 8000);
const room = 'real' + Math.random().toString(36).slice(2, 7);
await b.navigate(`${SITE}/r/${room}`);
await until(() => b.evaluate(`document.documentElement.dataset.swmJoined === '1' || !!document.querySelector('#name-form:not([hidden]) #name')`));
await b.evaluate(`(() => { const f = document.getElementById('name-form'); if (f && f.offsetParent && document.documentElement.dataset.swmJoined !== '1') f.requestSubmit(); return 1; })()`);
await until(() => b.evaluate(`document.documentElement.dataset.swmJoined === '1'`));
const sam = await fakeUser(room, 'Sam');

/**
 * The film tab's <video> state: the page, its open shadow roots and same-origin frames (an about:blank frame such as
 * w3schools' "Try it" result), then every cross-origin frame (archive.org's player sits in shadow roots, MDN's example in
 * another site's frame). The biggest video wins, as the extension picks.
 */
const VIDEO = `(() => {
  const all = [];
  const walk = (root) => {
    for (const v of root.querySelectorAll('video')) all.push(v);
    for (const e of root.querySelectorAll('*')) {
      if (e.shadowRoot) walk(e.shadowRoot);
      if (e.tagName === 'IFRAME' || e.tagName === 'FRAME') { try { if (e.contentDocument) walk(e.contentDocument); } catch {} }
    }
  };
  walk(document);
  // A closed shadow root is out of a page script's reach: the test page names its video (film-server /closed-shadow).
  if (window.__filmVideo && !all.includes(window.__filmVideo)) all.push(window.__filmVideo);
  const vs = all.filter((v) => v.getClientRects().length > 0 || v.readyState > 0);
  const v = vs.sort((a, c) => c.clientWidth * c.clientHeight - a.clientWidth * a.clientHeight)[0];
  return v ? { t: Math.round(v.currentTime * 10) / 10, dur: Math.round(v.duration || 0), paused: v.paused, ready: v.readyState, src: (v.currentSrc || '').slice(0, 60), where: location.host, size: v.clientWidth * v.clientHeight } : null;
})()`;
const frameSessions = new Map();
async function videoState() {
  const found = [];
  const top = await b.evaluate(VIDEO).catch(() => null);
  if (top) found.push(top);
  const targets = (await b.browser('Target.getTargets')).result.targetInfos.filter((t) => t.type === 'iframe' && /^(https?|blob):/.test(t.url) && !t.url.includes('shell=1'));
  for (const t of targets) {
    if (!frameSessions.has(t.targetId)) frameSessions.set(t.targetId, await b.attach(t.targetId).catch(() => null));
    const r = await frameSessions.get(t.targetId)?.evaluate(VIDEO).catch(() => null);
    if (r) found.push(r);
  }
  return found.sort((a, c) => c.size - a.size)[0] ?? null;
}
/** The overlay page (our room inside the film tab), if it is up. */
async function overlay() {
  const info = (await b.browser('Target.getTargets')).result.targetInfos.find((t) => t.url.includes(`/r/${room}?shell=1`));
  return info ? b.attach(info.targetId) : null;
}

/** Every frame of the film tab: its videos and what the extension marked (when a video was not found). */
const FRAME = `(() => ({ url: location.href.slice(0, 80), videos: [...document.querySelectorAll('video')].map((v) => [v.clientWidth, v.clientHeight, v.readyState, Math.round(v.duration || 0)].join('×')).join(' ') || '-', focus: document.documentElement.classList.contains('swm-focus') || !!document.querySelector('[data-swm-focus]') }))()`;
async function frames() {
  const out = [await b.evaluate(FRAME).catch((e) => ({ url: 'top', error: String(e).slice(0, 60) }))];
  const tree = (await b.cdp('Page.getFrameTree')).result?.frameTree;
  const walk = async (n, depth) => {
    for (const c of n?.childFrames ?? []) {
      const url = c.frame?.url ?? '';
      if (!url.startsWith('chrome-extension:') && !url.includes('shell=1')) {
        const r = await b.evalFrame(url, FRAME).catch(() => null);
        out.push(r ? { ...r, depth } : { url: url.slice(0, 80), depth, unreachable: true });
      }
      await walk(c, depth + 1);
    }
  };
  await walk(tree, 1);
  return out;
}

/** The film tabs: every page tab that is not our site (a page may move to another host: videojs.com → videojs.org). */
async function filmTabs() {
  const origin = new URL(SITE).origin;
  return (await b.browser('Target.getTargets')).result.targetInfos.filter((t) => t.type === 'page' && /^https?:/.test(t.url) && !t.url.startsWith(origin));
}

/** Every tab but the room's, error pages included (a site that is down leaves a chrome-error:// tab behind). */
async function otherTabs() {
  const origin = new URL(SITE).origin;
  return (await b.browser('Target.getTargets')).result.targetInfos.filter((t) => t.type === 'page' && !t.url.startsWith(origin) && !t.url.startsWith('chrome-extension:') && !t.url.startsWith('devtools:'));
}

/**
 * A page passes when the room view shows the film (a marked box in the hole) and play / pause reach it; `local-down`
 * (a site that is down) passes when the room tab says the film page didn't open, not "reinstall Moviemigo".
 */
function passed(row) {
  if (row.name === 'local-down') return row.opened && !row.layer && /didn't open/.test(row.note);
  if (row.name === 'local-missing') return row.opened && row.layer && /error 404/.test(row.help);
  return row.opened && row.layer && row.joined && row.video && row.play && row.pause && !!row.box && row.box !== 'none';
}

const rows = [];
let asked = false;
for (const [name, url] of PAGES) {
  if (ONLY && !ONLY.includes(name)) continue;
  const row = { name, opened: false, layer: false, joined: false, video: null, play: false, pause: false, help: '', note: '' };
  rows.push(row);
  let host = new URL(url).host;
  // A row that stops early (`return`) still prints and still closes its film tab.
  await (async () => { try {
    await b.useTab(null);
    sam.send({ t: 'load', media: { kind: 'page', url } });
    const card = await until(() => b.evaluate(`!document.getElementById('external').hidden && !document.getElementById('external-go').hidden && !document.getElementById('external-go').disabled`), 10000);
    if (!card) {
      row.note = 'no "Go to the film" in the room: ' + String(await b.evaluate(`document.querySelector('.player-wrap')?.innerText.replace(/\\s+/g, ' ').slice(0, 120)`));
      return;
    }
    await b.evaluate(`document.getElementById('external-go').click(); 1`);
    if (!asked) {
      await until(() => b.evaluate(`!!document.querySelector('.confirm-dialog')`), 5000);
      await b.evaluate(`document.querySelector('.confirm-dialog [data-confirm=yes]')?.click(); 1`);
      asked = true;
    }
    const start = Date.now();
    // The film tab by what opened, then by its address once it has settled (a redirect may change the host).
    const tab = await until(async () => (await filmTabs())[0], 20000);
    if (tab) {
      // wait-ok: let a redirecting page settle on its final address before attaching by host
      await b.sleep(2500);
      const now = (await filmTabs())[0];
      if (now) host = new URL(now.url).host;
      if (host !== new URL(url).host) row.note += `moved to ${host}; `;
    }
    row.opened = !!tab && (await b.useTab(host, 20000));
    if (!row.opened) {
      row.note = 'no film tab: ' + String(await b.evaluate(`window.__swmLab?.run('ext.follow').then((r) => String(r?.text ?? r).slice(0, 300))`).catch(() => ''));
      return;
    }
    row.layer = !!(await until(() => b.evaluate(`!!document.querySelector('iframe[data-swm-shell]')`), 20000));
    if (!row.layer) {
      // What the room tab tells its person when the film tab got no layer (a site that is down, a browser error page).
      await b.useTab(null);
      row.note += 'room says: ' + String(await b.evaluate(`document.querySelector('.player-wrap')?.innerText.replace(/\\s+/g, ' ').slice(0, 300)`).catch(() => '?')) + '; ';
      return;
    }
    const o = await until(() => overlay(), 20000);
    row.joined = !!(o && (await until(() => o.evaluate(`document.documentElement.dataset.swmJoined === '1'`), 20000)));
    row.ms = Date.now() - start;
    // A video found and in the room's hole (the extension marks it).
    const marked = `!!document.querySelector('[data-swm-focus]') || document.documentElement.hasAttribute('data-swm-video')`;
    let found = await until(() => b.evaluate(marked), 15000);
    let seen = await videoState();
    if (!found || !seen || seen.ready === 0) {
      // The overlay's first steps say what the person sees now.
      row.help = o ? String(await o.evaluate(`(() => { const h = document.getElementById('film-help'); return h && !h.hidden ? 'step ' + h.dataset.step + ': ' + h.textContent.replace(/\\s+/g, ' ').slice(0, 80) : ''; })()`).catch(() => '')) : '';
      // As a person would (step 1 "Start the video: press play on the film page's player"): 👁 Show page, then one click
      // on the page's first play-like button, inside open shadow roots too (archive.org's player lives in one).
      if (row.help.startsWith('step 1') && o) {
        await o.evaluate(`document.querySelector('#film-help .btn:not(.primary)')?.click(); 1`).catch(() => 0);
        // wait-ok: the room view folds away before the page's own button is pressed (a person's beat)
        await b.sleep(1200);
      }
      const clicked = await b.evaluate(`(() => {
        // The players' own big play buttons first, then anything named "Play" (not "Video Player").
        const qs = ['.plyr__control--overlaid', '.vjs-big-play-button', '.mejs__overlay-button', '.jw-icon-display', 'button[aria-label="Play" i]', '[role="button"][aria-label="Play" i]', 'button[aria-label^="play" i]', '[class*="play-button" i]', '[class*="playButton" i]'];
        const find = (root, q) => { const e = root.querySelector(q); if (e) return e; for (const x of root.querySelectorAll('*')) { if (x.shadowRoot) { const f = find(x.shadowRoot, q); if (f) return f; } } return null; };
        let e = null;
        for (const q of qs) if ((e = find(document, q))) break;
        e?.scrollIntoView?.({ block: 'center' });
        if (e) { e.click(); return e.tagName.toLowerCase() + '.' + String(e.className).slice(0, 30); }
        return '';
      })()`).catch(() => '');
      found = await until(() => b.evaluate(marked), 15000);
      seen = await until(async () => { const v = await videoState(); return v && v.ready > 0 ? v : null; }, 15000);
      if (seen) row.note += `found after pressing the page's play (${clicked || 'no button'}); `;
      else row.note += `pressed ${clicked || 'nothing'}, still no loaded video; videos ${await b.evaluate(`(() => { const out = []; const walk = (root, path) => { for (const v of root.querySelectorAll('video')) { const r = v.getBoundingClientRect(); out.push(path + ' ' + Math.round(r.width) + '×' + Math.round(r.height) + '@' + Math.round(r.left) + ',' + Math.round(r.top) + ' ' + getComputedStyle(v).visibility + '/' + getComputedStyle(v).display); } for (const e of root.querySelectorAll('*')) if (e.shadowRoot) walk(e.shadowRoot, path + '>' + e.tagName.toLowerCase()); }; walk(document, 'doc'); return out.join(' | ') || 'none'; })()`).catch(() => '?')}; marked ${await b.evaluate(`(() => { const m = document.querySelector('[data-swm-focus]'); if (!m) return 'none'; const r = m.getBoundingClientRect(); return m.tagName.toLowerCase() + '.' + String(m.className).slice(0, 30) + ' ' + Math.round(r.width) + '×' + Math.round(r.height); })()`).catch(() => '?')}; `;
    }
    row.video = await videoState();
    if (!found || !row.video) row.frames = await frames();
    if (!row.video) row.note += `marked ${!!found}; frames ${await b.evaluate(`JSON.stringify([...document.querySelectorAll('iframe')].map((f) => { try { return [f.src.slice(0, 12), f.contentDocument ? f.contentDocument.querySelectorAll('video').length : 'no doc']; } catch (e) { return [f.src.slice(0, 12), String(e).slice(0, 40)]; } }))`).catch((e) => String(e))}; `;
    if (row.video) {
      // Positions inside the video (w3schools' clip is 10 s long): play from 30 %, pause at 60 %.
      const length = row.video.dur || 60;
      const playAt = Math.min(12, Math.round(length * 0.3));
      const pauseAt = Math.min(20, Math.round(length * 0.6));
      await b.useTab(null);
      sam.send({ t: 'seek', position: playAt });
      sam.send({ t: 'play', position: playAt });
      await b.useTab(host, 5000);
      row.play = !!(await until(async () => { const v = await videoState(); return v && !v.paused && v.t >= playAt - 1 ? v : null; }, 15000));
      if (row.play && name === 'local-rebuild') {
        // The page swaps its video a second after the film plays: the new one must play on (the old one's pause, the
        // browser's when it left the page, must not pause the room), so the first video playing is not enough here.
        // wait-ok: past the page's one-second swap, then the until-loop asks for the new video playing
        await b.sleep(1500);
        row.play = !!(await until(async () => { const v = await videoState(); return v && !v.paused && v.t >= playAt + 1 ? v : null; }, 8000));
        if (!row.play) row.note += `the swapped-in video did not play on (${JSON.stringify(await videoState())}); `;
      }
      await b.useTab(null);
      sam.send({ t: 'pause', position: pauseAt });
      await b.useTab(host, 5000);
      const seen = [];
      row.pause = !!(await until(async () => { const v = await videoState(); seen.push(v ? `${v.t}${v.paused ? 'p' : '▶'}` : '-'); return v && v.paused && Math.abs(v.t - pauseAt) < 2 ? v : null; }, 12000));
      if (!row.pause) row.note += `pause at ${pauseAt}, seen ${seen.filter((x, i) => x !== seen[i - 1]).join(' ')}; `;
      if (!row.play || !row.pause) {
        row.note += `video now ${JSON.stringify(await videoState())}; `;
        row.frames ??= await frames();
      }
    }
    // Back to the room view if the page was shown, then what the hole holds (the extension's marked box).
    if (o) await o.evaluate(`[...document.querySelectorAll('button')].find((x) => x.offsetParent && /Room view|Oda görünümü/.test(x.textContent))?.click(); 1`).catch(() => 0);
    // wait-ok: the room view settles (two frames + the layout tick) before the box is read and the shot taken
    await b.sleep(2000);
    row.box = await b.evaluate(`(() => { const m = document.querySelector('[data-swm-focus]'); if (!m) return 'none'; const r = m.getBoundingClientRect(); const all = []; const walk = (root) => { all.push(...root.querySelectorAll('video')); for (const e of root.querySelectorAll('*')) if (e.shadowRoot) walk(e.shadowRoot); }; walk(document); const v = all.sort((x, y) => y.clientWidth * y.clientHeight - x.clientWidth * x.clientHeight)[0]; const vr = v?.getBoundingClientRect(); return m.tagName.toLowerCase() + (m.id ? '#' + m.id : '') + ' ' + Math.round(r.width) + '×' + Math.round(r.height) + (v ? ', video ' + Math.round(vr.width) + '×' + Math.round(vr.height) + ' ' + getComputedStyle(v).visibility + ' op ' + getComputedStyle(v).opacity + ' t ' + Math.round(v.currentTime) : ''); })()`).catch(() => '?');
    await b.shot(name);
    if (row.pause) {
      // And a picture while it plays (a paused, just-seeked frame can still be black).
      await b.useTab(null);
      sam.send({ t: 'play', position: 25 });
      await b.useTab(host, 5000);
      // wait-ok: a few frames of the film decoded before the shot
      await b.sleep(2500);
      await b.shot(`${name}-playing`);
    }
  } catch (e) {
    row.note += 'error ' + String(e?.message ?? e).slice(0, 120);
  } finally {
    // Close every film tab (the room tab stays) before the next page.
    for (const f of await otherTabs()) await b.browser('Target.closeTarget', { targetId: f.targetId });
    await b.useTab(null);
    // wait-ok: the room notices the closed film tab before the next load
    await b.sleep(1500);
  } })();
  const ok = passed(row);
  if (row.frames) for (const fr of row.frames) console.log(`       frame ${fr.depth ?? 0}: ${fr.url} · videos ${fr.videos ?? '?'} · marked ${fr.focus ?? '?'}${fr.unreachable ? ' · unreachable' : ''}`);
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: tab ${row.opened ? '✓' : '✗'} · layer ${row.layer ? '✓' : '✗'} · joined ${row.joined ? '✓' : '✗'}${row.ms ? ` (${row.ms} ms)` : ''} · video ${row.video ? `✓ ${row.video.where}` : '✗'} · play ${row.play ? '✓' : '✗'} · pause ${row.pause ? '✓' : '✗'}${row.box ? ` · hole ${row.box}` : ''}${row.help ? ` · help "${row.help}"` : ''}${row.note ? ` · ${row.note}` : ''}`);
}
writeFileSync(`${OUT}.json`, JSON.stringify(rows, null, 2));
const failed = rows.filter((r) => !passed(r));
console.log(failed.length ? `\n${failed.length} page(s) failed` : '\nall pages passed');
if (failed.length) process.exitCode = 1;
sam.close();
b.close();
