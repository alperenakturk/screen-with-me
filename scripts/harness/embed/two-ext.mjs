// Card EXT-FIX: two Moviemigo extensions on in one Chrome (an old in-place build left on beside the tab-model one, e.g.
// a new zip loaded from another folder). Both site bridges hear the room's "go": the old one took the room's own tab
// to the film site with its old overlay (owner, 30 Nov 2026, 0.9.97.265). The site now counts the bridges that answer
// its startup hello, holds "Go to the film" back and says to remove the old one; nothing leaves the room's tab.
// Run in both load orders (whichever bridge writes `data-swm-kind` last).
//
//   node scripts/harness/embed/prev-extension.mjs /tmp/ext-inplace http://localhost:8787 v0.9.97.245   (old in-place)
//   FILM_VIDEO=video.webm node scripts/harness/embed/film-server.mjs
//   node scripts/harness/embed/two-ext.mjs /tmp/ext-inplace/prev /tmp/ext-inplace/now [site] [server-ws]
import { resolve } from 'node:path';
import { launch } from './cdp.mjs';

const OLD = resolve(process.argv[2] ?? 'prev-ext/prev');
const NEW = resolve(process.argv[3] ?? 'apps/extension/dist');
const SITE = process.argv[4] ?? 'http://localhost:8787';
const WS = process.argv[5] ?? 'ws://localhost:8787';
const FILM = 'http://127.0.0.1:5299';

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

/** A fake friend who puts the film page in the room. */
async function fakeUser(room, name) {
  const ws = new WebSocket(`${WS}/api/rooms/${room}/ws`);
  await new Promise((r) => ws.addEventListener('open', r));
  ws.send(JSON.stringify({ t: 'hello', v: 3, name }));
  return { send: (m) => ws.send(JSON.stringify({ ...m, at: Date.now() })), close: () => ws.close() };
}

for (const [first, second, label] of [[NEW, OLD, 'new loaded first'], [OLD, NEW, 'old loaded first']]) {
  console.log(`\n— Two extensions on (${label}) —`);
  const b = await launch({ ext: first, width: 1280, height: 860, out: resolve('two-ext-test'), args: ['--autoplay-policy=no-user-gesture-required'] });
  check(!b.loaded.error, 'the first extension loads', JSON.stringify(b.loaded.error));
  const more = await b.browser('Extensions.loadUnpacked', { path: second });
  check(!!more.result?.id, 'the second extension loads', JSON.stringify(more.error ?? more));
  await b.navigate(`${SITE}/`);
  await until(() => b.evaluate(`!!document.documentElement.dataset.swmExtension`), 8000);
  await b.evaluate(`localStorage.setItem('name', 'Alex'); localStorage.setItem('lang', 'en'); localStorage.setItem('tipsSeen', '1'); 1`);
  await b.navigate(`${SITE}/?debug=1`);
  await until(() => b.evaluate(`sessionStorage.getItem('swm:debug') === '1'`), 8000);
  const room = 'two' + Math.random().toString(36).slice(2, 7);
  await b.navigate(`${SITE}/r/${room}`);
  await until(() => b.evaluate(`document.documentElement.dataset.swmJoined === '1' || !!document.querySelector('#name-form:not([hidden]) #name')`));
  await b.evaluate(`(() => { const f = document.getElementById('name-form'); if (f && f.offsetParent && document.documentElement.dataset.swmJoined !== '1') f.requestSubmit(); return 1; })()`);
  check(!!(await until(() => b.evaluate(`document.documentElement.dataset.swmJoined === '1'`))), 'Alex is in the room');
  check(!!(await until(() => b.evaluate(`document.documentElement.dataset.swmExtMany === '1'`), 6000)), 'the site sees two extensions answering (data-swm-ext-many)');
  const sam = await fakeUser(room, 'Sam');
  sam.send({ t: 'load', media: { kind: 'page', url: `${FILM}/film` } });
  const card = await until(() => b.evaluate(`(() => { const e = document.getElementById('external'); const n = document.getElementById('external-note'); return !e.hidden && !n.hidden ? n.textContent : ''; })()`));
  check(/two moviemigo extensions/i.test(String(card)), 'the film card says two extensions are on and to remove the old one', String(card));
  check(await b.evaluate(`document.getElementById('external-go').hidden`), '"Go to the film" is held back');
  await b.shot(label === 'new loaded first' ? 'many' : 'many-2');
  const lab = await b.evaluate(`window.__swmLab ? window.__swmLab.run('ext.follow').then((r) => r?.text ?? String(r), (e) => 'FAIL ' + e) : 'no lab'`);
  check(/"many":true/.test(String(lab)), 'Test Lab ext.follow: many = true', String(lab).slice(0, 300));
  // Even a click on the hidden button (a stale page, a script) sends nothing: the room's tab stays, no film opens.
  await b.evaluate(`document.getElementById('external-go').click(); 1`);
  const yes = await until(() => b.evaluate(`!!document.querySelector('.confirm-dialog [data-confirm=yes]')`), 3000);
  if (yes) await b.evaluate(`document.querySelector('.confirm-dialog [data-confirm=yes]').click(); 1`);
  // wait-ok: proving that nothing happens needs a fixed time for the extensions to have acted
  await b.sleep(4000);
  const pages = (await b.browser('Target.getTargets')).result.targetInfos.filter((t) => t.type === 'page');
  check(!pages.some((t) => t.url.startsWith(FILM)), 'no film page opened anywhere', pages.map((t) => t.url).join(' '));
  check(String(await b.evaluate('location.href')).includes(`/r/${room}`), "the room's own tab stays on the room");
  sam.close();
  b.close();
}

console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
