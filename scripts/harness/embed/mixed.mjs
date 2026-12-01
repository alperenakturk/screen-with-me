// Mixed extension versions (card EXT9-1): two real Chromes, one with an older extension build, one with this one.
// Alex (old build) opens a film page in the room and watches it in the room view; Sam (new build) presses "Go to the
// film" and must land in the room view on the same film (card ALT3: either build may be the old in-place overlay or the
// tab model, whose film opens in a tab of its own). Then the room moves to a film address that redirects to
// another site (film sites move between addresses), and both must follow it into the room view, not a bare page.
//
//   npm run build:extension:dev                                 (this build → apps/extension/dist)
//   git worktree add /tmp/old v0.9.97.70 && (cd /tmp/old/apps/extension && node build.mjs --dev)   (an older build)
//   npm run dev  ·  FILM_VIDEO=video.webm node scripts/harness/embed/film-server.mjs
//   node scripts/harness/embed/mixed.mjs <old-extension-dist> [new-extension-dist] [site] [server-ws]
//
// Without an old build (CI) both browsers use this build: the follow and redirect checks still run.
import { resolve } from 'node:path';
import { launch } from './cdp.mjs';

const NEW = resolve(process.argv[3] ?? 'apps/extension/dist');
const OLD = resolve(process.argv[2] ?? NEW);
const SITE = process.argv[4] ?? 'http://localhost:5173';
const WS = process.argv[5] ?? 'ws://localhost:8787';
const FILM = 'http://127.0.0.1:5299';
const OUT = resolve('mixed-test');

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

/** A fake third person (keeps the room alive and sees the members). */
async function fakeUser(room, name) {
  const ws = new WebSocket(`${WS}/api/rooms/${room}/ws`);
  let members = [];
  let state = null;
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.t === 'welcome' || m.t === 'members') members = m.members;
    if (m.t === 'welcome' || m.t === 'state') state = m.state;
  });
  await new Promise((r) => ws.addEventListener('open', r));
  ws.send(JSON.stringify({ t: 'hello', v: 3, name }));
  return {
    send: (m) => ws.send(JSON.stringify(m)),
    get members() {
      return members;
    },
    get state() {
      return state;
    },
    close: () => ws.close(),
  };
}

const room = 'mix' + Math.random().toString(36).slice(2, 7);
const alex = await launch({ ext: OLD, out: `${OUT}-alex` });
const sam = await launch({ ext: NEW, out: `${OUT}-sam` });
check(!alex.loaded.error && !sam.loaded.error, 'both extension builds loaded', JSON.stringify([alex.loaded.error, sam.loaded.error]));
/** The installed build's release number and its site ↔ extension contract number (EXT9-1b; none = 0). */
const version = async (b) => {
  await b.navigate(`${SITE}/`);
  await until(() => b.evaluate(`document.documentElement.dataset.swmExtension || ''`), 6000);
  return b.evaluate(`({ v: document.documentElement.dataset.swmExtension || '', c: Number(document.documentElement.dataset.swmCompat || 0) })`);
};
const [{ v: va, c: ca }, { v: vs, c: cs }] = [await version(alex), await version(sam)];
console.log(`  Alex: ${va} (contract ${ca}) · Sam: ${vs} (contract ${cs})`);
/** Alex's build is older than the site's contract: it can't follow a moved film and is told to update. */
const alexOld = ca < cs;

for (const [b, name] of [
  [alex, 'Alex'],
  [sam, 'Sam'],
]) {
  await b.evaluate(`localStorage.setItem('name', '${name}'); localStorage.setItem('lang', 'en'); localStorage.setItem('tipsSeen', '1'); 1`);
}
/** Opens the room and enters it (the name card shows on a first visit). */
async function enter(b) {
  await b.navigate(`${SITE}/r/${room}`);
  await until(() => b.evaluate(`document.documentElement.dataset.swmJoined === '1' || !!document.querySelector('#name-form:not([hidden]) #name')`));
  await b.evaluate(`(() => { const f = document.getElementById('name-form'); if (f && f.offsetParent && document.documentElement.dataset.swmJoined !== '1') f.requestSubmit(); return 1; })()`);
  return until(() => b.evaluate(`document.documentElement.dataset.swmJoined === '1'`));
}
check(!!(await enter(alex)), 'Alex is in the room on the site');
const riley = await fakeUser(room, 'Riley');

/**
 * Card ALT3: a build is either the old in-place overlay (the room's own tab goes to the film) or the tab model (the room
 * stays, the film opens in a new tab). The site tells which (`data-swm-kind`); read it in the room, before any film.
 */
const kindOf = async (b) => ((await b.evaluate(`document.documentElement.dataset.swmKind || 'overlay'`)) === 'tab' ? 'tab' : 'overlay');
/** The page the film plays in: the browser's own tab (overlay) or its film tab (tab model), found by address. */
async function filmPage(b, kind, path) {
  if (kind !== 'tab') return String(await b.evaluate('location.href')).includes(path) ? b : null;
  const info = (await b.browser('Target.getTargets')).result.targetInfos.find((t) => t.type === 'page' && t.url.includes(path) && !t.url.includes('/r/'));
  return info ? b.attach(info.targetId) : null;
}
/** Is this browser on the film page, in the room view with the video in the hole? */
const inRoomView = (b, kind, path) =>
  until(async () => {
    const page = await filmPage(b, kind, path);
    return !!page && (await page.evaluate(`!!document.querySelector('iframe[data-swm-shell]') && !!document.querySelector('[data-swm-focus]')`));
  }, 20000);
/** Answers the room's question before the film opens (the overlay's "this tab goes there", the tab model's "new tab"). */
const answerYes = async (b) => {
  if (await until(() => b.evaluate(`!!document.querySelector('.confirm-dialog')`), 4000)) await b.evaluate(`document.querySelector('.confirm-dialog [data-confirm=yes]')?.click(); 1`);
};
const ka = await kindOf(alex);

// 1) Alex (older build) opens the film page in the room and lands in the room view around the video.
// Card ALT3: an in-place build older than the tab model (contract 2) is told to update instead, with the way to do it,
// and stays in the room (the site no longer takes the room's tab to the film). Alex is then out of the film steps.
await alex.evaluate(`(() => { const i = document.getElementById('media-input'); i.value = '${FILM}/film'; i.form.querySelector('button[value=load]').click(); return 1; })()`);
// SEC8-4: a tab build before contract 3 (the bound overlay) can't open the room's layer on the film page any more:
// told to update the same way, and out of the film steps too.
const alexOut = alexOld && (ka === 'overlay' || ca < 3);
if (alexOut) {
  const told = await until(() => alex.evaluate(`(() => { const n = document.getElementById('external-note'); const go = document.getElementById('external-go'); return !n.hidden && /update|güncelle/i.test(n.textContent) && !!n.querySelector('a[href="/extension.html"]') && go.hidden ? n.textContent : ''; })()`));
  check(!!told, `Alex (${va}, ${ka}, contract ${ca}) is told to update, with a link, and "Go to the film" waits`, String(told));
  await alex.sleep(1500);
  check(String(await alex.evaluate('location.href')).includes(`/r/${room}`), 'Alex stays in the room (his tab is not taken to the film)');
  await alex.shot('old-note');
} else {
  await answerYes(alex);
  const alexIn = await inRoomView(alex, ka, '/film');
  check(!!alexIn, `Alex (${va}, ${ka}) watches the film page in the room view`, String(await alex.evaluate('location.href')));
  if (!alexIn) await alex.shot('step1');
}

// 2) Sam (this build) comes into the room on the site and follows with "Go to the film".
check(!!(await enter(sam)), 'Sam is in the room on the site');
const ks = await kindOf(sam);
const card = await until(() => sam.evaluate(`!document.getElementById('external').hidden && !document.getElementById('external-go').hidden`));
check(!!card, `Sam (${vs}, ${ks}) sees "Go to the film"`);
await sam.evaluate(`document.getElementById('external-go').click(); 1`);
await answerYes(sam);
check(!!(await inRoomView(sam, ks, '/film')), `Sam (${vs}, ${ks}) goes into the room view on the room's film`);
// The tab model is two connections of one person (the room tab and the film tab's layer; the site shows one person).
const both = await until(() => [['Alex', alexOut ? 'room' : ka], ['Sam', ks]].every(([n, k]) => riley.members.filter((m) => m.name === n).length === (k === 'tab' ? 2 : 1)));
check(!!both, 'Alex and Sam are each in the room once (the tab model: room tab + film tab)', JSON.stringify(riley.members.map((m) => m.name)));
// 3) The room moves to a film address that redirects to another site (a film site's new address). Both follow it.
const before = riley.state?.item?.id;
riley.send({ t: 'load', media: { kind: 'page', url: `${FILM}/hop` } });
await until(() => riley.state?.item && riley.state.item.id !== before);
for (const [b, name, v, kind] of [
  ...(alexOut ? [] : [[alex, 'Alex', va, ka]]),
  [sam, 'Sam', vs, ks],
]) {
  if (kind === 'overlay') {
    // The overlay shows "Go to the film" for the new film inside the room view.
    const go = await until(() => b.evalFrame('shell=1', `!document.getElementById('external').hidden && !document.getElementById('external-go').hidden`));
    const note = await b.evalFrame('shell=1', `(() => { const n = document.getElementById('external-note'); return !n.hidden && /update|güncelle/i.test(n.textContent) ? n.textContent : ''; })()`);
    if (b === alex && alexOld) {
      check(!!note, `${name} (build ${v}, contract ${ca}) is told to update the extension before going to the film`, String(note));
      await b.shot('old-note');
    } else check(!note, `${name} (build ${v}, same contract) is not told to update`, String(note));
    if (go) await b.evalFrame('shell=1', `document.getElementById('external-go').click()`);
  } else {
    // The tab model: the open film tab follows the room's new film by itself. The room tab says "update" only to a
    // build with an older contract (a tab build from before EXT_COMPAT 2 still works, so it goes on as well).
    const nag = await b.evaluate(`(() => { const n = document.getElementById('external-note'); return n && !n.hidden && /update|güncelle/i.test(n.textContent) ? n.textContent : ''; })()`);
    if (b === alex && alexOld) console.log(`  (build ${v}, tab model, contract ${ca}: ${nag ? 'told to update' : 'not told'})`);
    else check(!nag, `${name} (build ${v}, tab model) is not told to update`, String(nag));
  }
  const there = await inRoomView(b, kind, '127.0.0.3');
  if (!(b === alex && alexOld) || kind === 'tab') check(!!there, `${name} (${v}, ${kind}) follows a film address that moved to another site, in the room view`, String(await b.evaluate('location.href')));
  else {
    // An old build closes the overlay when the film site sends it to another site (its own code, can't be changed now):
    // the overlay told it to update before it went (checked above). Reported, not failed.
    console.log(`  (build ${v}, contract ${ca}: ${there ? 'followed' : 'did not follow'} the moved address — fixed from contract 1 on)`);
  }
}
await sam.shot('after-hop');

riley.close();
alex.close();
sam.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
process.exit(failed ? 1 : 0);
