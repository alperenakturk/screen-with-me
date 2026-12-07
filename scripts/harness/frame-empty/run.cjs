// Card UI6b (owner, 23 Nov 2026): when nothing is in the frame (no video, no game, no cameras) the video's place shows
// the classic start view (mascot, invite, "Search a video"), never a dark empty frame. One person in a room with no
// video, at 1366 × 768:
//   - the start view shows at first;
//   - a table in the video's place takes the frame (start view hidden);
//   - the table leaves (put away, or closed; GW-BIG: no 🪟 free window for a table any more): the frame is the video's
//     place again and the start view is back, no "Join in?" (there is nothing to join);
//   - the Test Lab's `frame.close` with no video does the same.
//
//   npm run build, a local server (wrangler dev), then: node scripts/harness/frame-empty/run.cjs [site]
const { chromium } = require('playwright');
const path = require('path');
const { fakeYouTube } = require('../fake-youtube.cjs');

const SITE = process.argv[2] || 'http://localhost:8787';
let fails = 0;
const check = (ok, label, extra) => {
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && extra !== undefined ? ` → ${JSON.stringify(extra)}` : ''}`);
  if (!ok && process.env.GITHUB_ACTIONS) console.log(`::error title=${path.basename(__dirname)}::${label}`);
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 10000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await fn().catch(() => false)) return true;
    await wait(150);
  }
  return false;
}
const lab = async (page, id, arg) => (await page.evaluate(([i, a]) => window.__swmLab.run(i, a), [id, arg]))?.text ?? '';
const frame = async (page) => JSON.parse((await lab(page, 'frame.state')).replace(/^\S+\s/, ''));
/** The start view is on screen: not hidden, has a size, and its "Search a video" button can be seen. */
const startShown = (page) =>
  page.evaluate(() => {
    const e = document.getElementById('empty');
    const r = e?.getBoundingClientRect();
    const b = document.getElementById('empty-sources')?.getBoundingClientRect();
    return !!e && !e.hidden && getComputedStyle(e).display !== 'none' && r.width > 100 && r.height > 100 && !!b && b.width > 0;
  });
const openTable = async (page) => {
  // The games' Test Lab commands register with their lazy chunk: retried until they exist.
  await until(() => lab(page, 'games.open.classics').then(() => true), 15000);
  await until(() => page.evaluate(() => !document.getElementById('game-stage').hidden && !document.querySelector('#game-stage .game-fit > .game-stage-loading')), 12000);
  await page.evaluate(() => document.querySelector('#game-stage .htp:not([hidden]) .htp-skip')?.click());
  await until(() => page.evaluate(() => !document.querySelector('#game-stage .htp:not([hidden])')), 3000);
};
const backToStart = async (page, label) => {
  await until(async () => (await frame(page)).owner === 'video' && (await startShown(page)), 5000);
  const f = await frame(page);
  check(f.owner === 'video' && f.start && !f.prompt && (await startShown(page)), `${label}: the start view is back (no dark frame, no "Join in?")`, f);
};

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await fakeYouTube(ctx);
  await ctx.addInitScript(() => {
    for (const [k, v] of Object.entries({ lang: 'en', name: 'Alex', avatar: 'wizard', 'opt:autoInvite': '0', tipsSeen: '1', 'classics:xox:howSeen': '1' })) localStorage.setItem(k, v);
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${SITE}/r/fe${Math.random().toString(36).slice(2, 8)}?debug=1#back`);
  const open = await until(() => page.evaluate(() => !!window.__swmLab && document.querySelector('.status')?.dataset.status === 'open'), 30000);
  if (!open) {
    check(false, 'the room opens', await page.evaluate(() => ({ status: document.querySelector('.status')?.dataset.status, text: document.body.innerText.slice(0, 200) })));
    process.exit(1);
  }

  check(await until(() => startShown(page), 5000), 'an empty room shows the start view');

  await openTable(page);
  const inPlace = await frame(page);
  check(inPlace.owner === 'game' && !inPlace.start, 'a table in the video\'s place takes the frame', inPlace);
  await page.evaluate(() => document.querySelector('#game-stage .game-minimize')?.click());
  await backToStart(page, 'the table goes to the corner');

  await openTable(page);
  check(!(await page.evaluate(() => !!document.querySelector('#game-stage .game-mode'))), 'GW-BIG: the table has no 🪟 button');
  await page.evaluate(() => document.querySelector('#game-stage .game-minimize')?.click());
  await backToStart(page, 'the table put away again');

  await lab(page, 'frame.close');
  await backToStart(page, '"Close the video" with no video');

  check(errors.length === 0, 'no page errors', errors);
  await browser.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nall frame-empty checks passed');
  process.exit(fails ? 1 : 0);
})();
