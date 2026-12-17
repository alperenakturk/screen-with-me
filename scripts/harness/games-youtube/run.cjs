// Card YTG (the YouTube audit, gap 2) + GW3 + SLOT1 + DOCK2 + GW-BIG (owner, 6 Dec 2026): on a computer nothing of ours
// is ever in front of a PLAYING YouTube player. A table plays only in the video's place (or big mode) and takes my frame:
// my YouTube player plays on docked beside it (DOCK2), never under it, never the browser's full screen; the room's
// fullscreen is that place made big. There is no 🪟 frame for a table any more: a spot saved for one before is ignored,
// and Join in (the frame back to the video) puts the table away (a dot on 🎮); 🎮 brings it back into the video's place.
// The YouTube player only has to be created; it need not play.
//   npm run build && (cd apps/server && npx wrangler dev --port 8787 --var SWM_LOCAL_UNPACED:1 --var SWM_LAB_SERVER:1)
//   NODE_PATH=$(npm root -g) node scripts/harness/games-youtube/run.cjs [site]
const { chromium } = require('playwright');
const { fakeYouTube } = require('../fake-youtube.cjs');
const SITE = process.argv[2] || 'http://localhost:8787';
let fails = 0;
const check = (ok, label, extra) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${extra !== undefined && !ok ? ' → ' + JSON.stringify(extra) : ''}`);
  if (!ok) fails++;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 8000) {
  for (let i = 0; i < ms / 100; i++) {
    const v = await fn().catch(() => null);
    if (v) return v;
    await wait(100);
  }
  return null;
}
/** The game window against the player (the whole theater: the player widens when the rail beside it rests). */
const where = (page) =>
  page.evaluate(() => {
    const s = document.getElementById('game-stage');
    const t = document.getElementById('theater').getBoundingClientRect();
    if (!s || s.hidden) return { shown: false };
    const g = s.getBoundingClientRect();
    const overlap = g.left < t.right - 1 && t.left < g.right - 1 && g.top < t.bottom - 1 && t.top < g.bottom - 1;
    const onScreen = g.left >= -1 && g.top >= -1 && g.right <= innerWidth + 1 && g.bottom <= innerHeight + 1;
    return { shown: true, overlap, onScreen, mode: ['float', 'stage', 'below', 'full'].find((m) => s.classList.contains(m)), inPlace: !!s.parentElement?.classList.contains('player-wrap'), fs: !!document.fullscreenElement, game: [g.left, g.top, g.width, g.height].map(Math.round), player: [t.left, t.top, t.width, t.height].map(Math.round), switchGone: document.querySelector('#game-stage .game-place')?.hidden ?? null };
  });

(async () => {
  const browser = await chromium.launch();
  for (const [label, viewport] of [['1366×768', { width: 1366, height: 768 }], ['1920×1080', { width: 1920, height: 1080 }], ['1024×640', { width: 1024, height: 640 }]]) {
    const ctx = await browser.newContext({ viewport });
    await fakeYouTube(ctx);
    await ctx.addInitScript(() => {
      for (const [k, v] of Object.entries({ lang: 'en', name: 'Robin', avatar: 'wizard', 'opt:autoInvite': '0', tipsSeen: '1', 'classics:chess:howSeen': '1' })) localStorage.setItem(k, v);
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${SITE}/r/gy${Math.random().toString(36).slice(2, 8)}?debug=1#back`);
    await page.waitForFunction(() => !!window.__swmLab && !!document.querySelector('#media-input'), null, { timeout: 20000 });
    await wait(1500);
    await page.fill('#media-input', 'https://www.youtube.com/watch?v=M7lc1UVf-VE');
    await page.press('#media-input', 'Enter');
    const yt = await until(() => page.evaluate(() => document.getElementById('theater')?.classList.contains('yt-rail')), 15000);
    check(!!yt, `${label}: the room plays a YouTube video`);
    const frame = () => page.evaluate(() => document.documentElement.dataset.frame);
    const ytLoaded = () => page.evaluate(() => document.getElementById('theater').classList.contains('yt-rail') && !!document.querySelector('#player iframe'));
    const joinIn = async () => {
      await page.evaluate(() => window.__swmLab.run('frame.join'));
      await until(ytLoaded, 10000);
      await wait(700);
    };
    // SLOT1: a table opens in the video's place (every time, GFIT1) and takes my frame. DOCK2: my YouTube player plays
    // on beside it (the side panel, or a corner window), never under it.
    await page.evaluate(() => window.__swmLab.run('games.open.classics'));
    await until(async () => (await where(page)).shown);
    await wait(700);
    const full = await where(page);
    check(full.shown && full.mode === 'stage' && full.inPlace && !full.fs && full.game[2] < viewport.width - 100, `${label} classics: a table opens in the video's place, not full screen`, full);
    const beside = await page.evaluate(() => {
      const f = document.querySelector('#player iframe')?.getBoundingClientRect();
      const g = document.getElementById('game-stage').getBoundingClientRect();
      return { iframe: !!f, docked: !!document.querySelector('.video-dock'), w: f && Math.round(f.width), h: f && Math.round(f.height), under: !!f && f.left < g.right - 1 && g.left < f.right - 1 && f.top < g.bottom - 1 && g.top < f.bottom - 1 };
    });
    check((await frame()) === 'game' && beside.iframe && beside.docked && !beside.under && beside.w >= 200 && beside.h >= 200, `${label} classics: my YouTube player plays on beside the table (DOCK2), never under it`, beside);
    check(!(await page.evaluate(() => !!document.querySelector('#game-stage .game-mode'))), `${label} classics: the table's head has no 🪟 frame button (GW-BIG)`);
    // GW-BIG: Join in takes my frame back for the video: the table has no frame to go to, so it is put away (a dot on
    // 🎮), and YouTube plays in its place.
    await joinIn();
    const away = await where(page);
    check(!away.shown && (await ytLoaded()) && (await page.evaluate(() => [...document.querySelectorAll('.game-waiting')].length > 0)), `${label} classics: after Join in the table is put away (🎮 shows its dot) and YouTube plays`, away);
    for (const kind of ['classics', 'sea']) {
      // A 🪟 frame spot saved before GW-BIG is ignored: the table opens in the video's place, YouTube docked beside it.
      await page.evaluate((k) => localStorage.setItem(`gameFloat:at:${k}`, JSON.stringify({ x: 1, y: 0.5 })), kind);
      await page.evaluate((k) => window.__swmLab.run(`games.open.${k}`), kind);
      // The new table must really be the one shown: switching Classics → Sea Battle waits for the server's 'opened', and
      // a fullscreen asked for before that lands would see the switch, which leaves fullscreen over YouTube on purpose (YTG).
      const title = { classics: 'Classics', sea: 'Sea Battle' }[kind];
      const now = await until(async () => {
        const x = await where(page);
        const name = await page.evaluate(() => document.querySelector('#game-stage .game-stage-title-name')?.textContent ?? '');
        return x.shown && x.mode === 'stage' && name === title ? x : null;
      });
      const big = await page.evaluate(async () => {
        const line = (await window.__swmLab.run('games.bigOnly')).text;
        return JSON.parse(line.slice(line.indexOf('{')));
      });
      check(!!now && now.inPlace && !now.fs && big.ok, `${label} ${kind}: an old saved frame spot is ignored: the table plays in the video's place (games.bigOnly ok)`, { now, big });
      check(await ytLoaded(), `${label} ${kind}: the YouTube player stays loaded beside the table`);
      await page.evaluate((k) => localStorage.removeItem(`gameFloat:at:${k}`), kind);
    }
    if (label === '1366×768') {
      // The room's fullscreen is the video's place made big: the table stays in it (my frame), never the browser's
      // full screen of the game.
      const placed = await where(page);
      check(placed.mode === 'stage' && placed.inPlace && (await frame()) === 'game', `${label}: the table holds the video's place`, placed);
      await page.evaluate(() => document.getElementById('theater').requestFullscreen());
      await until(() => page.evaluate(() => !!document.fullscreenElement));
      await wait(500);
      const big = await where(page);
      check(big.fs && big.mode === 'stage' && big.inPlace && (await frame()) === 'game', `${label}: in the room's fullscreen the table stays in the video's place, made big`, big);
      await page.evaluate(() => document.exitFullscreen());
      await until(() => page.evaluate(() => !document.fullscreenElement));
      // With a video that isn't YouTube the video's place works the same (and no 🪟 either).
      await page.evaluate(() => window.__swmLab.run('games.open.classics'));
      // The game may cover the address box (the video's place): typed in from the page's side.
      await page.evaluate((url) => {
        const input = document.getElementById('media-input');
        input.value = url;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }, `${SITE}/sample.mp4`);
      await page.evaluate(() => document.querySelector('#media-form button[value="load"]')?.click());
      await until(() => page.evaluate(() => !document.getElementById('theater').classList.contains('yt-rail')));
      check(!(await page.evaluate(() => !!document.querySelector('#game-stage .game-mode'))), `${label}: the table's head has no 🪟`);
      const fileFull = await until(async () => {
        const x = await where(page);
        return x.mode === 'stage' && x.inPlace && !x.fs ? x : null;
      });
      check(!!fileFull, `${label}: with a video that isn't YouTube the video's place works too`);
    }
    check(!errors.length, `${label}: no page errors`, errors.slice(0, 2));
    await ctx.close();
  }
  await browser.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : '\n✓ Games and YouTube harness passed');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
