// Card DOCK-FIX (GW-BIG first look, 7 Dec 2026): with a table in the video's place, my video keeps playing docked
// beside it (DOCK2). Where that is a small window over the table (big mode ⤢, an upright tablet), it never covers one
// of the table's controls (its buttons, cards, board) and stays whole on the screen: a free corner, shrunk down to the
// floor if needed, else a strip the table gives up beside the game; on an upright tablet the table gives up height so
// the video sits above the chat column's box. Every table at 1366 and 1920 in big mode, 1920 with
// the side panel and both tablet orientations, with a video file and (a frame player, ≥ 200 × 200) a YouTube video.
// Reads the Test Lab's `dock.game` (`covers`, `onScreen`, `strip`). YouTube's player is the test stand-in (CI4).
//
//   node scripts/harness/dock-fix/run.cjs http://localhost:8787 http://localhost:5300/video.webm
const { fakeYouTube } = require('../fake-youtube.cjs');
const { chromium } = require('playwright');

const SITE = process.argv[2] || 'http://localhost:8787';
const VIDEO = process.argv[3] || 'http://localhost:5300/video.webm';
const YT = 'https://www.youtube.com/watch?v=aqz-KE-bpKQ';
const KINDS = ['xox', 'four', 'draw', 'quiz', 'poker', 'classics', 'sea', 'duel'];
const TOUCH = { isMobile: true, hasTouch: true, deviceScaleFactor: 1 };
const SIZES = [
  { label: '1366 big', viewport: { width: 1366, height: 768 }, big: true },
  { label: '1920 big', viewport: { width: 1920, height: 1080 }, big: true },
  { label: '1920', viewport: { width: 1920, height: 1080 } },
  { label: 'tablet upright', viewport: { width: 820, height: 1180 }, ...TOUCH },
  { label: 'tablet sideways', viewport: { width: 1180, height: 820 }, ...TOUCH },
];
let fails = 0;
const check = (ok, label, extra) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${extra !== undefined && !ok ? ' → ' + JSON.stringify(extra) : ''}`);
  if (!ok) fails++;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const lab = (page, id, arg) => page.evaluate(async ([c, a]) => (await window.__swmLab.run(c, a)).text, [id, arg]);
const dock = async (page) => {
  const line = await lab(page, 'dock.game');
  return JSON.parse(line.slice(line.indexOf('{')));
};

/**
 * The table drawn and the window settled: the same box over the same number of things in three reads in a row (it is
 * re-checked 4× a second, so a table that re-fits a moment later may lie under it until the next check; what stays
 * covered still fails).
 */
async function settled(page) {
  let last = '';
  let same = 0;
  let d = null;
  for (const end = Date.now() + 8000; Date.now() < end && same < 3; await wait(250)) {
    d = await dock(page);
    const now = JSON.stringify([d.docked, d.spot, d.strip, d.tallerChat, d.covers]);
    same = d.docked && now === last ? same + 1 : 0;
    last = now;
  }
  return d;
}

async function one(browser, size, kind, link) {
  const { label, big, ...opts } = size;
  const ctx = await browser.newContext(opts);
  await fakeYouTube(ctx);
  await ctx.addInitScript(() => {
    for (const [k, v] of Object.entries({ lang: 'en', name: 'Alex', avatar: 'wizard', tipsSeen: '1', 'opt:autoInvite': '0', extUpdateSeen: '9' })) localStorage.setItem(k, v);
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  try {
    await page.goto(`${SITE}/r/dk${Math.random().toString(36).slice(2, 8)}?debug=1#back`);
    await page.waitForFunction(() => !!window.__swmLab && document.documentElement.dataset.swmJoined === '1', null, { timeout: 20000 });
    if (!(await page.isVisible('#media-input'))) await page.click('#ph-tab-search').catch(() => {});
    await page.fill('#media-input', link);
    await page.click('#media-form button[value=load]');
    await page.waitForFunction(() => !!document.querySelector('#player .slot:not(.spare) > *'), null, { timeout: 15000 });
    // The games' lab commands register a moment after the lab itself (their own chunk).
    await page.waitForFunction((id) => window.__swmLab.list().some((c) => c.id === id), `games.open.${kind}`, { timeout: 20000 });
    await lab(page, `games.open.${kind}`);
    await page.waitForFunction(() => !!document.querySelector('.video-dock'), null, { timeout: 10000 }).catch(() => {});
    if (big) {
      await page.waitForFunction(() => !!document.querySelector('#game-stage .game-big'), null, { timeout: 10000 });
      await page.evaluate(() => document.querySelector('#game-stage .game-big')?.click());
    }
    const d = await settled(page);
    const what = `${label} · ${kind} · ${link === YT ? 'YouTube' : 'video file'}`;
    check(d.docked && d.covers === 0 && d.onScreen, `${what}: the docked video covers nothing of the table (controls, pictures, words) and is on screen${d.corner ? ` (corner${d.strip ? `, ${d.strip} strip` : ''})` : ' (side panel)'}`, d);
    // Independent of the Test Lab: the window's box against the rail's buttons and the table's whole box.
    const boxes = await page.evaluate(() => {
      const r = (e) => (e && e.getClientRects().length ? e.getBoundingClientRect().toJSON() : null);
      const rail = [...document.querySelectorAll('#fs-dock .dock-btn')].map(r).filter((b) => b && b.width > 0);
      return { win: r(document.querySelector('.video-dock')), stage: r(document.querySelector('#game-stage')), rail, corner: !!document.querySelector('.video-dock.corner') };
    });
    const meet = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
    check(!!boxes.win && !boxes.rail.some((b) => meet(boxes.win, b)), `${what}: the docked video is over none of the rail's buttons`, boxes);
    if (!boxes.corner) check(!meet(boxes.win, boxes.stage), `${what}: in the side panel it is outside the table`, boxes);
    if (label === 'tablet upright') check(!boxes.corner, `${what}: an upright tablet docks it above the chat's box (the table gives up the height)`, d);
    // Night 17 Dec 2026 (board ipad1): the docked video above the chat's box leaves the messages room to be read.
    if (label === 'tablet upright' && !boxes.corner) {
      const list = await page.evaluate(() => Math.round(document.getElementById('chat-list')?.getBoundingClientRect().height ?? 0));
      check(list >= 90, `${what}: the chat's messages keep room beside the docked video (${list} px ≥ 90)`, list);
    }
    if (link === YT) check(d.player && d.player.w >= 200 && d.player.h >= 200, `${what}: the frame player keeps at least 200 × 200`, d.player);
    check(!errors.length, `${what}: no page errors`, errors);
  } catch (e) {
    check(false, `${label} · ${kind}: ran through`, String(e.message ?? e).split('\n')[0]);
  }
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch();
  const jobs = [];
  for (const size of SIZES) for (const kind of KINDS) jobs.push([size, kind, VIDEO]);
  // A frame player (YouTube, 200 px tall at least): the tightest window, on the two smallest places.
  for (const size of [SIZES[0], SIZES[3]]) for (const kind of ['classics', 'sea', 'quiz']) jobs.push([size, kind, YT]);
  const next = async () => {
    for (let j; (j = jobs.shift()); ) await one(browser, ...j);
  };
  await Promise.all([next(), next(), next()]);
  await browser.close();
  console.log(fails ? `\n${fails} failed` : '\nall ok');
  process.exit(fails ? 1 : 0);
})();
