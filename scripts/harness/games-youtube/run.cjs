// Card YTG (the YouTube audit, gap 2) + GW2 + GW3 + SLOT1 (owner, 23 Nov 2026): on a computer nothing of ours is ever
// in front of a PLAYING YouTube player. A table in the video's place takes my frame: my YouTube player is unloaded (no
// iframe), never the browser's full screen; the room's fullscreen is that place made big. In its 🪟 frame the table
// keeps beside the player once I join in again; with no readable room beside it the table is tucked away (a dot on 🎮)
// rather than unloading the video I chose; only a frame the user placed or drags there himself sits over it (GW2).
// Bringing it back from 🎮 puts it in the video's place. The YouTube player only has to be created; it need not play.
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
    // 🪟: the table to its frame; my video goes back to its place, still loaded (no "Join in?"), and the table window
    // is beside the player or tucked away, never over it (YTG).
    await page.evaluate(() => window.__swmLab.run('games.frame', 'frame'));
    await until(async () => (await frame()) === 'video');
    await wait(700);
    const chosen = await where(page);
    check((await frame()) === 'video' && (await ytLoaded()) && (await page.evaluate(() => document.getElementById('frame-join').hidden)), `${label} classics: 🪟 gives my frame back to the YouTube video at once (no "Join in?")`);
    check(!chosen.shown || (!chosen.overlap && chosen.onScreen), `${label} classics: the table's frame is beside the YouTube player or tucked away, never over it`, chosen);
    // Join in: YouTube is back; the table never sits over it (beside it, or tucked away when no readable frame fits).
    await page.evaluate(() => localStorage.removeItem('gameFloat:at:classics'));
    await joinIn();
    const kept = await where(page);
    check(!kept.shown || !kept.overlap, `${label} classics: after Join in the table is beside the YouTube player or tucked away, never over it`, kept);
    if (!kept.shown) check(await page.evaluate(() => [...document.querySelectorAll('.game-waiting')].length > 0), `${label} classics: tucked away, 🎮 shows its dot`);
    for (const kind of ['classics', 'sea']) {
      // A frame I placed myself before (its spot saved) stays a frame, at a readable size, and may go over the player.
      await page.evaluate((k) => localStorage.setItem(`gameFloat:at:${k}`, JSON.stringify({ x: 1, y: 0.5 })), kind);
      await page.evaluate((k) => window.__swmLab.run(`games.open.${k}`), kind);
      await until(async () => (await where(page)).shown);
      // CI5 (flake, 1024×640 sea on #688: the frame asked for came out "stage"): the request could land while the table
      // was still settling into the video's place and be undone by it. Ask until the frame is there (it only sets the
      // mode, so asking again is harmless).
      const askFrame = () =>
        until(async () => {
          if ((await where(page)).mode === 'float') return true;
          await page.evaluate(() => window.__swmLab.run('games.frame', 'frame'));
          return (await where(page)).mode === 'float';
        });
      await askFrame();
      await joinIn();
      // DOCK2: the frame goes straight back to the video (no "Join in?" that used to move a late-settling table out again),
      // so the same CI5 race is answered here too: a table still settling may take the place back once; ask again.
      await askFrame();
      // The frame holds (three reads in a row), so a late settle can't undo it under the checks below.
      let held = 0;
      await until(async () => {
        held = (await where(page)).mode === 'float' ? held + 1 : 0;
        if (!held) await askFrame();
        return held >= 3;
      }, 8000);
      const now = await where(page);
      check(now.shown && now.mode === 'float' && now.onScreen && now.game[2] >= 0.85 * (kind === 'sea' ? 780 : 540), `${label} ${kind}: a frame I placed before stays a frame beside or over the player (my choice), readable, whole on screen`, now);
      if (now.mode !== 'float') continue;
      const head = await page.evaluate(() => {
        // Grabbed by the game's name (a narrow head wraps its buttons under it).
        const r = document.querySelector('#game-stage .game-stage-title').getBoundingClientRect();
        const t = document.getElementById('theater').getBoundingClientRect();
        return { x: r.left + Math.min(40, r.width / 2), y: r.top + r.height / 2, tx: t.left + t.width / 2, ty: t.top + t.height / 2 };
      });
      await page.mouse.move(head.x, head.y);
      await page.mouse.down();
      await page.mouse.move(head.tx, head.ty, { steps: 8 });
      await page.mouse.up();
      await wait(400);
      const dragged = await where(page);
      check(dragged.shown && dragged.overlap && dragged.onScreen, `${label} ${kind}: a frame I drag onto the player stays there`, dragged);
      // A double click on the head forgets the spot: beside the player when a readable frame fits, else tucked away.
      await page.mouse.dblclick(head.x - (head.x - dragged.game[0]) + Math.min(40, dragged.game[2] / 4), dragged.game[1] + (head.y - now.game[1]));
      await wait(400);
      const home = await where(page);
      check(!home.shown || !home.overlap, `${label} ${kind}: a double click forgets the spot: a frame clear of the player, or tucked away`, home);
      check(await ytLoaded(), `${label} ${kind}: the YouTube player stays loaded (the table never unloads the video I chose)`);
      await page.evaluate((k) => localStorage.removeItem(`gameFloat:at:${k}`), kind);
    }
    if (label === '1366×768') {
      // Brought back from 🎮 (tucked away), the table takes the video's place; the room's fullscreen is that place made
      // big: the table stays in it (my frame), never the browser's full screen of the game.
      await page.evaluate(() => window.__swmLab.run('games.open.sea'));
      await until(async () => (await where(page)).mode === 'stage');
      const placed = await where(page);
      check(placed.mode === 'stage' && placed.inPlace && (await frame()) === 'game', `${label}: brought back from 🎮 the table takes the video's place`, placed);
      await page.evaluate(() => document.getElementById('theater').requestFullscreen());
      await until(() => page.evaluate(() => !!document.fullscreenElement));
      await wait(500);
      const big = await where(page);
      check(big.fs && big.mode === 'stage' && big.inPlace && (await frame()) === 'game', `${label}: in the room's fullscreen the table stays in the video's place, made big`, big);
      await page.evaluate(() => document.exitFullscreen());
      await until(() => page.evaluate(() => !document.fullscreenElement));
      // YTG: a 🪟 frame beside a playing YouTube player: going fullscreen tucks it away; bringing it up leaves fullscreen.
      await page.evaluate(() => localStorage.setItem('gameFloat:at:sea', JSON.stringify({ x: 1, y: 0.5 })));
      await page.evaluate(() => window.__swmLab.run('games.frame', 'frame'));
      await joinIn();
      await page.evaluate(() => document.getElementById('theater').requestFullscreen());
      const tucked = await until(() => page.evaluate(() => document.fullscreenElement && document.getElementById('game-stage').hidden));
      check(!!tucked, `${label}: going fullscreen over YouTube tucks a framed game away`);
      await page.evaluate(() => window.__swmLab.run('games.open.sea'));
      const left = await until(() => page.evaluate(() => !document.fullscreenElement && !document.getElementById('game-stage').hidden));
      check(!!left, `${label}: bringing the game up in fullscreen over YouTube leaves fullscreen`);
      await page.evaluate(() => localStorage.removeItem('gameFloat:at:sea'));
      // GW3: with a video that isn't YouTube the table's head has the ▣ / 🪟 switch, and the video's place works the same.
      await page.evaluate(() => window.__swmLab.run('games.open.classics'));
      // The game may cover the address box (the video's place): typed in from the page's side.
      await page.evaluate((url) => {
        const input = document.getElementById('media-input');
        input.value = url;
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }, `${SITE}/sample.mp4`);
      await page.evaluate(() => document.querySelector('#media-form button[value="load"]')?.click());
      await until(() => page.evaluate(() => !document.getElementById('theater').classList.contains('yt-rail')));
      check(!!(await until(() => page.evaluate(() => !document.querySelector('#game-stage .game-mode')?.hidden))), `${label}: the table's head has ▣ / 🪟`);
      await page.evaluate(() => window.__swmLab.run('games.frame', 'place'));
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
