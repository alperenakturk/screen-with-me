// The game window's head and free window (owner's bugs W1–W5, 10 Nov 2026): every head button does its job.
// Checks, on a computer (1366 × 768 and 1920 × 1080) and a phone:
//   W1  GW3 (owner, 17 Nov 2026: "only videos ever go fullscreen"): a table has ▣ the video's place and its 🪟 frame,
//       switched from its head; a side game has neither (always its frame); no key, button or double click puts any
//       game in the browser's full screen; in the video's fullscreen a side game and a table are free windows inside it.
//   W2  A table opens in the video's place with no video, with a video file and with YouTube (the video paused, the
//       side panel beside it); its 🪟 frame keeps beside a YouTube player until I drag it there myself (games-youtube).
//   W3  The head's 🎮 opens the games hall right under itself, visible, in the free window, in the video's place and in
//       the video's fullscreen; pressed again it closes.
//   112 A side game opens right of the video (over the side panel)
//       when it fits there at its smallest readable size, else in the video's place; never over the video; hovering the
//       resize corner never moves the window; an old
//       saved spot is left behind once; from a free window 🎮's hall slides out of its left side, visible with the side
//       panel open or closed, and closes on Esc, an outside click or a chosen game.
//   QA2 Tablets: a side game lines up with the side panel (upright, QA-G1: clear of the message box, Join voice and the tabs), never over the video; the rail's hall shows whole. 1366: words
//       on a table's head buttons where they fit, the paused note under the head, a gap to "Play now", a side game leaves
//       cinema mode. Phone (PH2): games play inside the Games tab; a one-row head (name, ?, 🎙, ⋯ with Leave / Close); turning the phone
//       with a game open shows the turn-upright note (PH4).
//   GL9 1366 × 657: the side games fit under the tabs at their own size, the grip clear of their buttons.
//   W5  The free window follows a drag of its head (over a video file it may cover the video, nothing pushes it away);
//       over a YouTube player it never covers it and never jumps while dragged; each game remembers its own spot and
//       size; ✕ and 🎮 bring it back in the same spot; a double click on the head puts it back; the corner resizes it.
//
//   npm run build && (cd apps/server && npx wrangler dev --port 8787 --var SWM_LOCAL_UNPACED:1 --var SWM_LAB_SERVER:1)
//   node scripts/harness/game-window-head/run.cjs [site] [webm]   (a playable webm, default http://localhost:5300/video.webm)
const { chromium, devices } = require('playwright');
const { fakeYouTube } = require('../fake-youtube.cjs');

const SITE = process.argv[2] || 'http://localhost:8787';
const VIDEO = `${SITE}/sample.mp4`;
/** A video headless Chromium can play (H.264 it can't): CI serves one on :5300 (games-more's video step). */
const WEBM = process.argv[3] || 'http://localhost:5300/video.webm';
const YOUTUBE = 'https://www.youtube.com/watch?v=M7lc1UVf-VE';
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

async function room(browser, viewport, { phone = false } = {}) {
  const ctx = await browser.newContext(phone ? { ...devices['Pixel 7'] } : { viewport });
  await fakeYouTube(ctx);
  await ctx.addInitScript(() => {
    for (const [k, v] of Object.entries({ lang: 'en', name: 'Robin', avatar: 'wizard', 'opt:autoInvite': '0', tipsSeen: '1', 'snackBar:howSeen': '1', 'windowGarden:howSeen': '1', 'fiveFrames:howSeen': '1', 'classics:chess:howSeen': '1' })) localStorage.setItem(k, v);
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${SITE}/r/gh${Math.random().toString(36).slice(2, 8)}?debug=1#back`);
  await page.waitForFunction(() => !!window.__swmLab && !!document.querySelector('#media-input'), null, { timeout: 20000 });
  await wait(1200);
  return { ctx, page, errors };
}
const openGame = async (page, kind) => {
  await page.evaluate((k) => window.__swmLab.run(`games.open.${k}`), kind);
  // A table opens after the server lists it (a round trip): wait until the window shows that game, not the previous one.
  const solo = ['snack', 'garden', 'word'].includes(kind);
  const shown = await until(
    () =>
      page.evaluate((isSolo) => {
        const s = document.getElementById('game-stage');
        // The game's own area (the hall may sit in the head with its own '…' while its code loads).
        return !s.hidden && !s.querySelector('.game-fit > .game-stage-loading') && s.classList.contains('solo-game') === isSolo;
      }, solo),
    12000,
  );
  if (!shown) check(false, `${kind} opens`, await page.evaluate(() => { const s = document.getElementById('game-stage'); return { hidden: s.hidden, cls: s.className, loading: !!s.querySelector('.game-fit > .game-stage-loading'), title: s.querySelector('.game-stage-title')?.textContent }; }));
  await page.evaluate(() => document.querySelector('#game-stage .htp:not([hidden]) .htp-skip')?.click());
  await wait(500);
};
const load = async (page, url, youtube = false) => {
  await page.fill('#media-input', url);
  await page.evaluate(() => (document.querySelector('#media-form button[value="load"]') ?? document.querySelector('#media-form button')).click());
  if (youtube) return until(() => page.evaluate(() => document.getElementById('theater').classList.contains('yt-rail')), 15000);
  // ROOM2: `#theater video` used to match the stream window's idle <video> (always there, so this passed at once); with
  // a table in the video's place my video stays unloaded (SLOT1), so the room's "Now playing" title says it is in.
  return until(() => page.evaluate(() => !!document.querySelector('.room.has-item, #theater #player video') || !!document.getElementById('now-title')?.textContent?.trim()), 10000);
};
const box = (page) =>
  page.evaluate(() => {
    const s = document.getElementById('game-stage');
    const r = s.getBoundingClientRect();
    const t = document.getElementById('theater').getBoundingClientRect();
    const v = document.querySelector('.player-wrap').getBoundingClientRect();
    const hit = (a) => r.left < a.right - 1 && a.left < r.right - 1 && r.top < a.bottom - 1 && a.top < r.bottom - 1;
    return {
      x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height),
      hidden: s.hidden, mode: ['float', 'stage', 'below', 'full'].find((m) => s.classList.contains(m)), fs: !!document.fullscreenElement,
      overPlayer: hit(t), overVideo: hit(v), onScreen: r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1,
      inVideo: s.parentElement?.classList.contains('player-wrap') ?? false,
    };
  });
/** PH2: the Test Lab's `phoneGames.state` (the tab, the game in the Games tab, its fit, upright or held). */
const phoneGames = (page) => page.evaluate(async () => JSON.parse((await window.__swmLab.run('phoneGames.state')).text.replace(/^\S+\s/, '')));
const visible = (page, sel) =>
  page.evaluate((q) => {
    const e = document.querySelector(q);
    if (!e || e.hidden || e.closest('[hidden]')) return false;
    const r = e.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(20, r.height / 2));
    return !!top && e.contains(top);
  }, sel);
/** Drags the window's head by (dx, dy) in `steps` moves; returns the window's box after each move. */
async function dragHead(page, dx, dy, steps = 12) {
  const h = await page.evaluate(() => {
    const r = document.querySelector('#game-stage .game-stage-title').getBoundingClientRect();
    return { x: r.left + 12, y: r.top + r.height / 2 };
  });
  await page.mouse.move(h.x, h.y);
  await page.mouse.down();
  const path = [];
  for (let i = 1; i <= steps; i++) {
    await page.mouse.move(h.x + (dx * i) / steps, h.y + (dy * i) / steps);
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    path.push(await box(page));
  }
  await page.mouse.up();
  await wait(200);
  return path;
}
/**
 * 0.9.97.117: a side game's home lines up with the side panel (its right edge) and stops above the message box. GW5: it
 * keeps the game's shape, so it sits at the panel's foot and its top is at or under the panel's top (Together and voice
 * stay in view above it); `top` is that.
 */
const panelFit = (page) =>
  page.evaluate(() => {
    const w = document.getElementById('game-stage').getBoundingClientRect();
    const p = document.querySelector('.room .side').getBoundingClientRect();
    const f = document.getElementById('chat-form').getBoundingClientRect();
    return { right: Math.abs(w.right - p.right) <= 2, top: w.top >= p.top - 2, aboveInput: w.bottom <= f.top + 1, gap: Math.round(f.top - w.bottom), inPanel: w.bottom <= p.bottom + 1 };
  });
const dblHead = (page) => page.evaluate(() => document.querySelector('#game-stage .game-stage-title').dispatchEvent(new MouseEvent('dblclick', { bubbles: true })));
const near = (a, b, d = 3) => Math.abs(a.x - b.x) <= d && Math.abs(a.y - b.y) <= d && Math.abs(a.w - b.w) <= d && Math.abs(a.h - b.h) <= d;

(async () => {
  const browser = await chromium.launch();

  // ---- 1366 × 768, no video, then a video file ----
  {
    const { ctx, page, errors } = await room(browser, { width: 1366, height: 768 });
    const L = '1366';
    // 0.9.97.112: a spot saved by an older release is left behind once (the game opens in its new home).
    await page.evaluate(() => localStorage.setItem('gameFloat:spot:snack', JSON.stringify({ x: 0, y: 0 })));
    await openGame(page, 'snack');
    const first = await box(page);
    // 0.9.97.114 (owner): side games only ever play in the free window, in the right column. SIDE340 (0.9.97.115): they
    // read well down to 320 px, so the column right of the video (about 354 px here) holds them: never over the video.
    // QA-G1 (25 Nov sweep; QA-5 had it reach down over the message box): under the panel's tabs at 1366 × 768 Snack Bar
    // is fitted a little under its smallest size (SQUEEZE) so the message box stays free.
    const fit1 = await panelFit(page);
    check(first.mode === 'float' && !first.overVideo && first.w >= 270 && fit1.right && fit1.top && fit1.aboveInput, `${L} 117: Snack Bar's window lines up with the side panel above the message box (QA-G1), never over the video`, { first, fit1 });
    check(await page.evaluate(() => document.querySelector('#game-stage .game-place').hidden), `${L} 114: a side game has no placement switch`);
    check(!(await page.$('#game-stage .game-full')), `${L} W1: Snack Bar has no ⛶`);
    await page.keyboard.press('Escape');
    check(!(await page.evaluate(() => document.getElementById('game-stage').classList.contains('game-max') || !!document.fullscreenElement)), `${L} W1: nothing puts Snack Bar on the whole screen`);
    // W3: 🎮 in the free window's head.
    await page.click('#game-stage .game-hub-open');
    check(!!(await until(() => visible(page, '#game-menu'), 3000)), `${L} W3: 🎮 in the free window opens the hall, visible`);
    await wait(300); // the slide-out (180 ms) ends
    const hallSide = await page.evaluate(() => {
      const m = document.getElementById('game-menu').getBoundingClientRect();
      const w = document.getElementById('game-stage').getBoundingClientRect();
      return { left: m.right <= w.left + 1, level: Math.abs(m.top - w.top) <= 2 };
    });
    check(hallSide.left && hallSide.level, `${L} 112: the hall slides out of the free window's left side, level with its top`, hallSide);
    await page.click('#game-stage .game-hub-open');
    check(await page.evaluate(() => document.getElementById('game-menu').hidden), `${L} W3: 🎮 again closes the hall`);
    // W2 (GW3): a table opens in the video's place (no video), never the browser's full screen; its 🎮 shows the hall.
    await openGame(page, 'classics');
    let b = await box(page);
    const placed = (x) => x.mode === 'stage' && x.inVideo && !x.fs && x.w < 1366 - 100;
    check(placed(b), `${L} W2: a table opens in the video's place, not full screen (no video)`, b);
    check(await page.evaluate(() => { const c = document.getElementById('chat-input') || document.querySelector('#chat-form input, #chat-form textarea'); const r = c?.getBoundingClientRect(); const s = document.getElementById('game-stage').getBoundingClientRect(); return !!r && r.width > 0 && (r.left >= s.right || r.top >= s.bottom || r.right <= s.left); }), `${L} W2: the chat box stays free beside the table`);
    await page.click('#game-stage .game-hub-open');
    check(!!(await until(() => visible(page, '#game-menu'), 3000)), `${L} W3: 🎮 in the video's place opens the hall, visible`);
    await page.keyboard.press('Escape');
    // A video file starting takes the video's place (QUIET-START, owner 6 Dec 2026: a new item takes the frame from a
    // table, which goes on in its free window); then Snack Bar's free window, dragged over the video.
    check(!!(await load(page, VIDEO)), `${L}: the room plays a video file`);
    b = await box(page);
    check(b.mode === 'float' && !b.hidden && !b.fs, `${L} QUIET-START: a video starting takes the place; the table goes on in its free window`, b);
    await openGame(page, 'snack');
    await wait(300);
    const start = await box(page);
    check(start.mode === 'float', `${L}: back to the free window`, start);
    // W5: a drag onto the video: the window follows the mouse every step and may cover the video.
    // (GW5: Snack Bar's home now sits under the Together card, lower down: the drag goes up a little, so the corner
    // resize below has room before the screen's foot.)
    const path = await dragHead(page, -560, -40);
    const smooth = path.every((p, i) => i === 0 || (p.x < path[i - 1].x && path[i - 1].x - p.x < 80));
    const end = path[path.length - 1];
    check(smooth && Math.abs(end.x - (start.x - 560)) <= 3, `${L} W5: the window follows a drag of its head smoothly`, path.map((p) => p.x));
    await wait(300);
    const dropped = await box(page);
    check(dropped.overVideo && near(dropped, end), `${L} W5: dropped over a video file it stays there (no pushing away)`, dropped);
    // Resize from the corner.
    const grip = await page.$('#game-stage .game-resize');
    const g = await grip.boundingBox();
    await page.mouse.move(g.x + g.width / 2, g.y + g.height / 2);
    await page.mouse.down();
    await page.mouse.move(g.x + 60, g.y + 80, { steps: 6 });
    await page.mouse.up();
    await wait(300);
    const grown = await box(page);
    check(grown.w > dropped.w + 20 && grown.x === dropped.x && grown.y === dropped.y, `${L} W5: the corner resizes it, its top-left stays`, { dropped, grown });
    // 112-A: hovering the corner (no button held) never moves or resizes the window, also after a gesture whose end was lost.
    const g2 = await (await page.$('#game-stage .game-resize')).boundingBox();
    await page.mouse.move(g2.x + g2.width / 2, g2.y + g2.height / 2);
    await page.mouse.down();
    await page.evaluate(() => document.querySelector('#game-stage .game-resize').dispatchEvent(new PointerEvent('lostpointercapture', { pointerId: 1, bubbles: true })));
    await page.mouse.up();
    for (const [dx, dy] of [[-30, -10], [10, 20], [-60, 40], [5, 5]]) {
      await page.mouse.move(g2.x + g2.width / 2 + dx, g2.y + g2.height / 2 + dy, { steps: 3 });
      await page.mouse.move(g2.x + g2.width / 2, g2.y + g2.height / 2, { steps: 3 });
    }
    await wait(200);
    check(near(await box(page), grown, 1), `${L} 112: hovering the resize corner never moves or resizes the window`, { now: await box(page), grown });
    // 117: a drag goes on through a stray move with no button held (another pointer), and a drag whose release was never
    // heard ends at the next press without throwing the window back.
    {
      const before = await box(page);
      const t = await (await page.$('#game-stage .game-stage-title')).boundingBox();
      const hx = t.x + 30;
      const hy = t.y + t.height / 2;
      await page.mouse.move(hx, hy);
      await page.mouse.down();
      // (Up and left: GW5's Snack Bar keeps its shape, so after the corner grew it the window reaches the screen's foot.)
      await page.mouse.move(hx - 20, hy - 10, { steps: 3 });
      await page.evaluate(() => document.querySelector('#game-stage .game-stage-head').dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, pointerType: 'mouse', buttons: 0, clientX: 5, clientY: 5, bubbles: true })));
      await page.mouse.move(hx - 60, hy - 30, { steps: 4 });
      await page.mouse.up();
      await wait(300);
      const went = await box(page);
      check(Math.abs(went.x - (before.x - 60)) <= 3 && Math.abs(went.y - (before.y - 30)) <= 3, `${L} 117: a stray buttonless move doesn't end a drag`, { before, went });
      // A release nobody heard: press, move, then the button comes up outside (no pointerup reaches the page).
      await page.mouse.move(hx - 60, hy + 30);
      await page.mouse.down();
      await page.mouse.move(hx - 40, hy + 20, { steps: 3 });
      await wait(100);
      const held = await box(page);
      await page.evaluate(() => addEventListener('pointerup', (e) => e.stopPropagation(), { capture: true, once: true }));
      await page.mouse.up();
      await page.evaluate(() => document.querySelector('#game-stage .game-stage-head').dispatchEvent(new PointerEvent('pointermove', { pointerId: 1, pointerType: 'mouse', buttons: 0, clientX: 5, clientY: 5, bubbles: true })));
      await wait(200);
      check(near(await box(page), held, 2), `${L} 117: a buttonless move after a lost release leaves the window where it stands`, { now: await box(page), held });
      await page.mouse.move(hx - 40, hy + 20);
      await page.mouse.down();
      await page.mouse.up();
      await wait(200);
      check(near(await box(page), held, 2), `${L} 117: the next press ends that drag without moving the window`, { now: await box(page), held });
    }
    const resized = await box(page);
    // Each game keeps its own spot: Window Garden opens at its own place, Snack Bar comes back to its own.
    await openGame(page, 'garden');
    const garden = await box(page);
    check(!near(garden, resized, 20), `${L} W5: another game keeps its own spot`, { garden, snack: resized });
    await openGame(page, 'snack');
    check(near(await box(page), resized), `${L} W5: Snack Bar comes back to its own spot and size`, { now: await box(page), resized });
    // ✕ then 🎮: back in the same spot.
    await page.click('#game-stage .game-minimize');
    await wait(300);
    await page.evaluate(() => (document.querySelector('#dock-game') ?? document.querySelector('#game-btn')).click());
    await until(() => page.evaluate(() => !document.getElementById('game-stage').hidden));
    await wait(300);
    check(near(await box(page), resized), `${L} W5: ✕ and back: the same spot`, await box(page));
    // A reload remembers it.
    await page.reload();
    await page.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 });
    await wait(1200);
    await openGame(page, 'snack');
    check(near(await box(page), resized), `${L} W5: after a reload Snack Bar opens where I left it`, await box(page));
    // Double click on the head: its own size, back home.
    await dblHead(page);
    await wait(300);
    const home = await box(page);
    // (The side panel may have grown since the first open: a video now plays. The home follows it.)
    const fitHome = await panelFit(page);
    check(home.mode === 'float' && !home.overVideo && fitHome.right && fitHome.top && (fitHome.aboveInput ? fitHome.gap <= 8 : fitHome.inPanel), `${L} W5: a double click on the head puts it back in its home beside the video`, { home, fitHome });
    // The lab's reset does the same.
    await dragHead(page, -300, 0, 4);
    await page.evaluate(() => window.__swmLab.run('gameWindow.reset'));
    await wait(300);
    check(near(await box(page), home), `${L}: the Test Lab's "back to its own size and spot" works`, await box(page));
    // W1 (GW3): a table has ▣ / 🪟 in its head; a side game has none and nothing puts it on the whole screen.
    const modeShown = () => page.evaluate(() => !!document.querySelector('#game-stage .game-mode') && !document.querySelector('#game-stage .game-mode').hidden);
    await openGame(page, 'classics');
    check(await modeShown(), `${L} W1: a table's head has ▣ / 🪟`);
    // GW3: no head button, key or double click puts a table in the browser's full screen.
    for (let i = 0; i < 2; i++) {
      await page.click('#game-stage .game-mode');
      await wait(300);
    }
    await page.keyboard.press('f');
    await page.evaluate(() => document.querySelector('#game-stage .game-stage-title').dispatchEvent(new MouseEvent('dblclick', { bubbles: true })));
    await wait(300);
    check(!(await page.evaluate(() => !!document.fullscreenElement)), `${L} W1: nothing puts a table in the browser's full screen`);
    for (const kind of ['garden', 'word']) {
      await openGame(page, kind);
      check(!(await modeShown()), `${L} W1: ${kind} has no ▣ / 🪟`);
    }
    await page.keyboard.press('f');
    await page.evaluate(() => document.querySelector('#game-stage .game-stage-title').dispatchEvent(new MouseEvent('dblclick', { bubbles: true })));
    await wait(300);
    check(!(await page.evaluate(() => !!document.fullscreenElement)), `${L} W1: no key or double click puts a side game on the whole screen`);
    // The video's own fullscreen: the game stays a free window inside it, and its 🎮 opens the hall there.
    await page.evaluate(() => document.getElementById('theater').requestFullscreen());
    await until(() => page.evaluate(() => document.fullscreenElement?.id === 'theater'));
    await wait(400);
    const inFs = await page.evaluate(() => {
      const s = document.getElementById('game-stage');
      return { inside: document.fullscreenElement?.contains(s) ?? false, hidden: s.hidden, float: s.classList.contains('float'), w: Math.round(s.getBoundingClientRect().width) };
    });
    check(inFs.inside && !inFs.hidden && inFs.float && inFs.w < 1366, `${L}: in the video's fullscreen a side game stays a free window inside it`, inFs);
    // SLOT1 (owner, 23 Nov 2026; it replaced GW3's "a free window inside that view"): the room's fullscreen is the
    // video's place made big, so a table brought up there plays in that place, inside the fullscreen view (the room's
    // view, never the game's own full screen: the rail and its chat stay).
    await page.evaluate(() => window.__swmLab.run('games.open.classics'));
    await until(() => page.evaluate(() => !!document.querySelector('#game-stage .xox-page, #game-stage .cl-pick, #game-stage .game-fit > *')), 4000);
    await wait(500);
    const tableFs = await page.evaluate(() => {
      const s = document.getElementById('game-stage');
      const r = s.getBoundingClientRect();
      return { inside: document.fullscreenElement?.contains(s) ?? false, theater: document.fullscreenElement?.id, hidden: s.hidden, stage: s.classList.contains('stage'), frame: document.documentElement.dataset.frame, w: Math.round(r.width), h: Math.round(r.height) };
    });
    check(tableFs.inside && tableFs.theater === 'theater' && !tableFs.hidden && tableFs.stage && tableFs.frame === 'game', `${L} SLOT1: in the room's fullscreen a table plays in the video's place, made big`, tableFs);
    await page.click('#game-stage .game-hub-open');
    check(!!(await until(() => visible(page, '#game-menu'), 3000)), `${L} W3: 🎮 in the video's fullscreen opens the hall, visible`);
    await page.keyboard.press('Escape');
    await page.evaluate(() => document.fullscreenElement && document.exitFullscreen());
    await wait(300);
    check(!errors.length, `${L}: no page errors`, errors.slice(0, 2));
    await ctx.close();
  }

  // ---- YouTube, two screen sizes ----
  for (const [L, viewport] of [['1366 YouTube', { width: 1366, height: 768 }], ['1920 YouTube', { width: 1920, height: 1080 }]]) {
    const { ctx, page, errors } = await room(browser, viewport);
    check(!!(await load(page, YOUTUBE, true)), `${L}: the room plays a YouTube video`);
    // GW3: a table opens in the video's place over YouTube too (the video paused), never the browser's full screen; a
    // side game's frame opens beside the player and, dragged there by me, may cover it (CLAUDE.md §7's one exception).
    await openGame(page, 'classics');
    const tb = await box(page);
    check(tb.mode === 'stage' && tb.inVideo && !tb.fs && tb.w < viewport.width - 100, `${L} classics: a table opens in the video's place over YouTube too, not full screen`, tb);
    for (const kind of ['snack']) {
      await openGame(page, kind);
      // SLOT1: the table in the video's place unloaded my YouTube player; Join in brings it back beside the side game.
      await page.evaluate(() => window.__swmLab.run('frame.join'));
      await until(() => page.evaluate(() => document.getElementById('theater').classList.contains('yt-rail') && document.getElementById('game-stage').dataset.place === 'float'), 10000);
      const b = await box(page);
      const head = await page.evaluate(() => ({ title: document.querySelector('#game-stage .game-stage-head').title, switchShown: !document.querySelector('#game-stage .game-place').hidden }));
      check(b.mode === 'float' && !b.overPlayer, `${L} ${kind}: opens beside the player`, b);
      check(!head.switchShown && /YouTube/.test(head.title), `${L} ${kind} W2: no placement switch over YouTube; the head says why`, head);
      // Drag it right across the player: it follows me there (my own drag), never off the screen, never a jump.
      const path = await dragHead(page, -viewport.width, 60, 16);
      const jumps = path.filter((p, i) => i > 0 && Math.hypot(p.x - path[i - 1].x, p.y - path[i - 1].y) > viewport.width / 16 + 40);
      check(path.some((p) => p.overPlayer) && path.every((p) => p.onScreen), `${L} ${kind} W5: dragged onto the player it follows me there`, path.at(-1));
      check(!jumps.length, `${L} ${kind} W5: … and it never jumps while dragged`, path.map((p) => [p.x, p.y]));
      await wait(300);
      const after = await box(page);
      check(after.overPlayer && after.onScreen, `${L} ${kind} W5: dropped, it stays where I put it`, after);
      await page.click('#game-stage .game-hub-open');
      check(!!(await until(() => visible(page, '#game-menu'), 3000)), `${L} ${kind} W3: 🎮 opens the hall`);
      await page.keyboard.press('Escape');
      await dblHead(page);
      await wait(300);
      check(!(await box(page)).overPlayer, `${L} ${kind}: a double click puts it back, still beside the player`, await box(page));
    }
    check(!errors.length, `${L}: no page errors`, errors.slice(0, 2));
    await ctx.close();
  }

  // ---- 0.9.97.112: every game's home is right of the video; the hall shows with the side panel open or closed ----
  for (const [L, viewport] of [['1920 home', { width: 1920, height: 1080 }], ['1366 home', { width: 1366, height: 768 }]]) {
    const { ctx, page, errors } = await room(browser, viewport);
    // Owner (0.9.97.112–114): side games always open as the free window in the right column (never over the video when
    // they fit there at their smallest readable size, else over its edge by the difference); the tables always play in
    // the video's place. No game has a placement switch on a computer. SIDE340 (0.9.97.115): smallest readable 320 px.
    const minW = { snack: 320, garden: 320, word: 320 };
    await page.evaluate(() => localStorage.setItem('gameMode', 'frame'));
    for (const kind of ['snack', 'garden', 'word', 'classics', 'sea', 'quiz', 'draw', 'poker', 'duel']) {
      await openGame(page, kind);
      const b = await box(page);
      const room = await page.evaluate(() => innerWidth - document.getElementById('theater').getBoundingClientRect().right - 16);
      const switchShown = await page.evaluate(() => !document.querySelector('#game-stage .game-place').hidden);
      if (minW[kind]) {
        const fits = room >= minW[kind];
        const pf = await panelFit(page);
        check(b.mode === 'float' && b.onScreen && !b.overVideo && pf.right && pf.top && (pf.aboveInput ? pf.gap <= 8 : pf.inPanel), `${L} ${kind}: opens over the side panel, lined up with it down to just above the message box (QA-5: or its foot when the game needs that height), never over the video`, { b, room, pf });
        check(!switchShown, `${L} ${kind}: a side game has no placement switch`);
      } else {
        // Until card .113 turns stage.ts STAGE_READY on, a table keeps its free window and the switch; then it plays
        // in the video's place without one. Either way it opens whole on screen, and 🎮 shows the hall.
        // GFIT1 (owner, 21 Nov 2026): every table opens in the video's place, even when I used the 🪟 frame last time
        // (the frame mode saved just before opening it, below).
        check(b.onScreen && b.mode === 'stage' && !b.fs && !switchShown, `${L} ${kind}: a table opens in the video's place (🪟 used last), no placement switch`, { b, switchShown });
        await page.evaluate(() => localStorage.setItem('gameMode', 'frame'));
        await page.click('#game-stage .game-hub-open');
        check(!!(await until(() => visible(page, '#game-menu'), 3000)), `${L} ${kind}: 🎮 in the video's place opens the hall, visible`);
        await page.keyboard.press('Escape');
      }
    }
    // The side panel closed (cinema mode): the hall still opens beside the free window, visible.
    await page.evaluate(() => document.getElementById('side-toggle')?.click());
    await wait(500);
    for (const kind of ['snack', 'sea']) {
      await openGame(page, kind);
      await page.click('#game-stage .game-hub-open');
      check(!!(await until(() => visible(page, '#game-menu'), 3000)), `${L} ${kind}: side panel closed, 🎮 opens the hall beside the window, visible`);
      await page.keyboard.press('Escape');
      check(await page.evaluate(() => document.getElementById('game-menu').hidden), `${L} ${kind}: Esc closes the hall`);
    }
    // Choosing a game in the hall closes it.
    await page.click('#game-stage .game-hub-open');
    await page.evaluate(() => document.querySelector('#game-menu [data-tab="side"]')?.click());
    await until(() => page.evaluate(() => !!document.querySelector('#game-menu [data-solo="garden"]')));
    await page.evaluate(() => document.querySelector('#game-menu [data-solo="garden"]').click());
    check(!!(await until(() => page.evaluate(() => document.getElementById('game-menu').hidden))), `${L}: choosing a game closes the hall`);
    check(!errors.length, `${L}: no page errors`, errors.slice(0, 2));
    await ctx.close();
  }

  // ---- 0.9.97.114: a table opening in the video's place pauses the playing video for everyone; side games never do ----
  {
    const playBrowser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
    const name = 'gp' + Math.random().toString(36).slice(2, 8);
    const join = async (who) => {
      const ctx = await playBrowser.newContext({ viewport: { width: 1366, height: 768 } });
      await ctx.addInitScript((n) => {
        for (const [k, v] of Object.entries({ lang: 'en', name: n, avatar: 'wizard', 'opt:autoInvite': '0', tipsSeen: '1', 'snackBar:howSeen': '1', 'classics:chess:howSeen': '1' })) localStorage.setItem(k, v);
      }, who);
      const page = await ctx.newPage();
      await page.goto(`${SITE}/r/${name}?debug=1#back`);
      await page.waitForFunction(() => !!window.__swmLab && !!document.querySelector('#media-input'), null, { timeout: 20000 });
      await wait(1200);
      return { ctx, page };
    };
    const alex = await join('Alex');
    const sam = await join('Sam');
    const playing = (page) => page.evaluate(() => {
      const v = document.querySelector('#theater video');
      return !!v && !v.paused;
    });
    await load(alex.page, WEBM);
    const both = await until(async () => (await playing(alex.page)) && (await playing(sam.page)), 15000);
    check(!!both, '114: the video plays for both');
    if (both) {
      await openGame(alex.page, 'snack');
      await wait(1500);
      check((await playing(alex.page)) && (await playing(sam.page)), '114: opening a side game never pauses the video');
      await openGame(alex.page, 'classics');
      // SLOT1 (owner, 23 Nov 2026; it replaced 114's "pause for everyone"): my table in the video's place takes MY frame
      // only; Sam keeps watching. DOCK2 (6 Dec 2026): my video plays on beside it (docked, the same player); putting
      // the table away gives the frame straight back to it, still playing (no "Join in?").
      const docked = await until(() => alex.page.evaluate(() => !!document.querySelector('#player video') && !!document.querySelector('.video-dock') && document.documentElement.dataset.frame === 'game'), 6000);
      check(!!docked && (await playing(alex.page)), 'SLOT1 + DOCK2: a table in the video\'s place takes my frame; my video plays on beside it');
      // wait-ok: a check that nothing happens to Sam's video for a second.
      await wait(1000);
      check(await playing(sam.page), 'SLOT1: the other person\'s video keeps playing (the room is not paused)');
      await alex.page.evaluate(() => document.querySelector('#game-stage .game-minimize').click());
      const back = await until(() => alex.page.evaluate(() => document.documentElement.dataset.frame === 'video' && !document.querySelector('.video-dock') && document.getElementById('frame-join').hidden), 4000);
      check(!!back, 'DOCK2: putting the table away gives my frame straight back to the video (no "Join in?")');
      await until(() => alex.page.evaluate(() => !!document.querySelector('#theater video')), 8000);
      await alex.page.evaluate(() => void document.querySelector('#theater video')?.play().catch(() => {}));
      const again = await until(async () => (await playing(alex.page)) && (await playing(sam.page)), 8000);
      check(!!again, 'DOCK2: back in its place, the video plays for both');
    }
    await alex.ctx.close();
    await sam.ctx.close();
    await playBrowser.close();
  }

  // ---- The room's intro (over the video for its first ≈ 3 s) ends when a game opens, so the first click on the head works ----
  {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.addInitScript(() => {
      for (const [k, v] of Object.entries({ lang: 'en', name: 'Robin', avatar: 'wizard', 'opt:autoInvite': '0', tipsSeen: '1', 'classics:chess:howSeen': '1' })) localStorage.setItem(k, v);
    });
    const page = await ctx.newPage();
    await page.goto(`${SITE}/r/gi${Math.random().toString(36).slice(2, 8)}?debug=1#back`);
    const introShown = await until(() => page.evaluate(() => !!document.querySelector('.player-wrap .swm-intro') && !!window.__swmLab), 10000);
    check(!!introShown, 'intro: a fresh room shows its intro over the video');
    // The games' lab commands come with a lazy chunk (late on a slow runner): wait for the command, then run it.
    await page.waitForFunction(() => window.__swmLab?.list?.().some((c) => c.id === 'games.open.sea'), null, { timeout: 15000 }).catch(() => {});
    await page.evaluate(() => window.__swmLab.run('games.open.sea'));
    await until(() => page.evaluate(() => document.getElementById('game-stage').dataset.place === 'stage' && !!document.querySelector('#game-stage .htp-open')), 8000);
    check(!(await page.evaluate(() => !!document.querySelector('.player-wrap .swm-intro'))), 'intro: opening a game ends it');
    await page.click('#game-stage .htp-open');
    check(!!(await until(() => visible(page, '#game-stage .htp'), 3000)), "intro: the first click on the game's \"?\" opens How to play");
    await ctx.close();
  }

  // ---- A phone (PH2): side games play inside the Games tab, no ⛶; ✕ puts it away and the hall shows there ----
  {
    const { ctx, page, errors } = await room(browser, null, { phone: true });
    await openGame(page, 'snack');
    const s = await phoneGames(page);
    check(s.tab === 'games' && s.inTab && s.fit.inPanel, 'phone PH2: Snack Bar plays inside the Games tab', s);
    check(!(await visible(page, '.ph-tabs')), 'phone PH5b: the game takes the whole screen (no tab bar)');
    check(!(await page.$('#game-stage .game-full')), 'phone: no ⛶');
    await page.evaluate(() => document.querySelector('#game-stage .game-minimize').click());
    check(!!(await until(() => visible(page, '#game-menu'), 3000)), 'phone PH2: a side game’s ✕ closes it and the hall shows in the Games tab');
    check(!errors.length, 'phone: no page errors', errors.slice(0, 2));
    await ctx.close();
  }

  // ---- QA2 (B2's sweep): tablets, the hall, the paused note, head labels, the phone head, cinema mode ----
  // Tablets (touch, no mouse): a side game lines up with the side panel and never covers the video; the rail's 🎮 hall
  // shows whole.
  for (const [L, viewport] of [['tablet', { width: 820, height: 1180 }], ['tablet-land', { width: 1180, height: 820 }]]) {
    const ctx = await browser.newContext({ viewport, isMobile: true, hasTouch: true });
    await ctx.addInitScript(() => {
      for (const [k, v] of Object.entries({ lang: 'en', name: 'Robin', avatar: 'wizard', 'opt:autoInvite': '0', tipsSeen: '1', 'snackBar:howSeen': '1' })) localStorage.setItem(k, v);
    });
    const page = await ctx.newPage();
    await page.goto(`${SITE}/r/gq${Math.random().toString(36).slice(2, 8)}?debug=1#back`);
    await page.waitForFunction(() => !!window.__swmLab && !!document.querySelector('#media-input'), null, { timeout: 20000 });
    await wait(1200);
    await load(page, WEBM);
    await wait(1500);
    await page.evaluate(() => document.querySelector('.fs-dock #dock-game, .fs-dock .game-btn')?.click());
    const hall = await until(() => page.evaluate(() => {
      const m = document.getElementById('game-menu');
      if (!m || m.hidden) return null;
      const r = m.getBoundingClientRect();
      return { whole: r.top >= 0 && r.bottom <= innerHeight + 1 && m.scrollHeight <= m.clientHeight + 1, r: [r.top, r.bottom].map(Math.round) };
    }), 3000);
    check(!!hall && hall.whole, `${L} QA2: the rail's 🎮 hall shows whole`, hall);
    await page.keyboard.press('Escape');
    await wait(300);
    await openGame(page, 'snack');
    const b = await box(page);
    const pf = await panelFit(page);
    // Upright the side panel is under the video: QA-G1 (25 Nov sweep) the window keeps clear of the message box, Join
    // voice and the Queue / People tabs (over the chat's lines above the message box, or under the tabs).
    const chatFree = await page.evaluate(() => {
      const w = document.getElementById('game-stage').getBoundingClientRect();
      const clear = (sel) => {
        const c = document.querySelector(sel)?.getBoundingClientRect();
        return !c || c.width < 1 || w.left >= c.right - 1 || w.right <= c.left + 1 || w.top >= c.bottom - 1 || w.bottom <= c.top + 1;
      };
      return clear('#chat-form') && (clear('.room .chat-panel') || (clear('#together') && clear('.room .side .tabs')));
    });
    check(b.mode === 'float' && !b.overVideo && (pf.top || L === 'tablet-land') && (L === 'tablet' ? chatFree : pf.aboveInput), `${L} QA2: Snack Bar lines up with the side panel, never over the video, the message box free`, { b, pf, chatFree });
    // 0.9.97.135 (B2 on .132): never over "Play now", not even its border.
    const play = await page.evaluate(() => {
      const w = document.getElementById('game-stage').getBoundingClientRect();
      const r = document.querySelector('#media-form button[value="load"]')?.getBoundingClientRect();
      return !r || r.width < 1 || w.left >= r.right || w.right <= r.left || w.top >= r.bottom || w.bottom <= r.top ? true : { w: [w.left, w.top], r: [r.right, r.bottom] };
    });
    check(play === true, `${L} 135: the window clears "Play now"`, play);
    // SLOT1 (it replaced QA-7's paused note on a tablet): a table in the video's place takes my frame (my video unloads,
    // nothing is paused for the room), so no "Video paused" note shows; the game's name stays in the head.
    await openGame(page, 'xox');
    await page.evaluate(() => window.__swmLab.run('gameWindow.autoPause'));
    await wait(300);
    const note = await page.evaluate(() => ({
      frame: document.documentElement.dataset.frame,
      note: !!document.querySelector('#game-stage .game-paused-note:not([hidden])'),
      name: (document.querySelector('#game-stage .game-stage-title-name')?.getBoundingClientRect().width ?? 0) > 0,
      bubble: !!document.querySelector('.hint-bubble'),
    }));
    check(note.frame === 'game' && !note.note && note.name && !note.bubble, `${L} SLOT1: a table in the video's place holds my frame, no paused note, the name in the head`, note);
    await ctx.close();
  }
  // A computer: labels in a table's head where they fit, the paused note under the head (not over its buttons), the gap
  // to "Play now", and a side game leaving cinema mode.
  // (114 / QA-9: beside the game's name the note may use its short words, "⏸ Video paused".)
  {
    const { ctx, page, errors } = await room(browser, { width: 1366, height: 768 });
    await load(page, WEBM);
    await page.evaluate(() => void document.querySelector('#theater video')?.play().catch(() => {}));
    await openGame(page, 'snack');
    // A 1366 laptop has no room for a gap to "Play now" at the game's smallest readable width (Planner's call pending):
    // the window may reach at most a few px over the link box's edge, never over the button's label.
    const gap = await page.evaluate(() => Math.round(document.getElementById('game-stage').getBoundingClientRect().left - document.getElementById('media-form').getBoundingClientRect().right));
    check(gap >= -8, '1366 QA2: a side game reaches at most a few px over the link box', { gap });
    // QA-5 (QA4 sweep): each side game's home is the chat's own area: under the Chat / Queue / People tabs (it covered
    // them), right-aligned to the side panel, never over the video, within the panel's foot (at 1366 × 768 Snack Bar and
    // Five Frames need the message box's height too: their smallest readable size is taller than the chat's area).
    for (const kind of ['snack', 'garden', 'word']) {
      if (kind !== 'snack') await openGame(page, kind);
      await wait(400);
      const home = await page.evaluate(() => {
        const r = (sel) => document.querySelector(sel)?.getBoundingClientRect();
        const s = r('#game-stage');
        const tabs = r('.room .side .tabs');
        const side = r('.room .side');
        const video = r('.player-wrap');
        return { top: Math.round(s.top), tabs: Math.round(tabs.bottom), tabsShown: tabs.height > 0, left: Math.round(s.left), video: Math.round(video.right), right: Math.round(s.right), panelRight: Math.round(side.right), bottom: Math.round(s.bottom), panelBottom: Math.round(side.bottom) };
      });
      check(home.tabsShown && home.top >= home.tabs && home.left >= home.video && Math.abs(home.right - home.panelRight) <= 1 && home.bottom <= home.panelBottom, `1366 QA-5: ${kind}'s window sits under the side panel's tabs, right-aligned to it, never over the video`, home);
      // QA7 (first look): the tabs stay in view (no more `roomier`), nothing covers them or the message box, and the
      // window's corner grip keeps clear of the game's buttons (Five Frames' Enter).
      const clear = JSON.parse((await page.evaluate(async () => (await window.__swmLab.run('gameWindow.clear')).text)).replace(/^\S+\s/, ''));
      // (GL9: the grip clears Snack Bar's "New cinema" and Window Garden's last plant too.)
      check(clear.ok, `1366 QA7: ${kind}: the Chat / Queue / People tabs show, uncovered; the grip clears the game's buttons`, clear);
    }
    await page.evaluate(() => document.querySelector('#game-stage .game-minimize').click());
    await page.evaluate(() => document.getElementById('side-toggle')?.click());
    await wait(600);
    const cinema = await page.evaluate(() => document.documentElement.classList.contains('cinema-on'));
    if (cinema) {
      await openGame(page, 'snack');
      const c = await box(page);
      check(!(await page.evaluate(() => document.documentElement.classList.contains('cinema-on'))) && !c.overVideo, '1366 QA2: a side game leaves cinema mode and stays off the video', c);
    } else check(false, '1366 QA2: cinema mode turns on (#side-toggle)');
    await openGame(page, 'xox');
    await page.evaluate(() => window.__swmLab.run('gameWindow.autoPause'));
    await wait(200);
    const head = await page.evaluate(() => {
      const h = document.querySelector('#game-stage .game-stage-head').getBoundingClientRect();
      const n = document.querySelector('#game-stage .game-paused-note:not([hidden])')?.getBoundingClientRect();
      return { labels: document.getElementById('game-stage').classList.contains('head-labels'), words: [...document.querySelectorAll('#game-stage .game-head-text')].filter((e) => e.getBoundingClientRect().width > 0).length, inHead: !!n && n.width > 0 && n.top >= h.top - 1 && n.bottom <= h.bottom + 1, bubble: !!document.querySelector('.hint-bubble') };
    });
    check(head.labels && head.words >= 3, '1366 QA2: a table\'s head shows its buttons\' words when they fit', head);
    // SLOT1: no "Video paused for the game" note any more on a computer (GW4 / QA-9 checked it): my video unloads instead.
    check(!head.inHead && !head.bubble, '1366 SLOT1: no paused note in the head (my video is unloaded, not paused)', head);
    check(!errors.length, '1366 QA2: no page errors', errors.slice(0, 2));
    await ctx.close();
  }
  // GL9: a short laptop window (1366 × 657, a bookmarks bar): each side game sits under the side panel's tabs (Five
  // Frames too, no longer over them), laid out at its own size (no scaling, text ≥ 13 px), its buttons ≥ 24 px, the
  // tabs and the message box uncovered and the corner grip clear of its buttons (Test Lab `gameWindow.clear`).
  {
    const { ctx, page, errors } = await room(browser, { width: 1366, height: 657 });
    for (const kind of ['snack', 'garden', 'word']) {
      await openGame(page, kind);
      const run = async (id) => JSON.parse((await page.evaluate(async (c) => (await window.__swmLab.run(c)).text, id)).replace(/^\S+\s/, ''));
      const clear = await run('gameWindow.clear');
      const fit = await run('games.fit');
      const small = await page.evaluate(() => {
        let least = Infinity;
        for (const b of document.querySelectorAll('#game-stage .game-fit button')) {
          const r = b.getBoundingClientRect();
          if (r.width && r.height && getComputedStyle(b).visibility !== 'hidden') least = Math.min(least, r.width, r.height);
        }
        return Math.round(least * 10) / 10;
      });
      check(clear.ok, `1366 × 657 GL9: ${kind}: under the tabs, nothing covered, the grip clear`, clear);
      check(fit.fit >= 0.99 && fit.smallestText >= 13 && small >= 24, `1366 × 657 GL9: ${kind}: at its own size, text ≥ 13 px, buttons ≥ 24 px`, { ...fit, smallestButton: small });
    }
    check(!errors.length, '1366 × 657 GL9: no page errors', errors.slice(0, 2));
    await ctx.close();
  }
  // PH2 + PH5b: a phone with a table and a video: the table plays in the Games tab on the whole screen (my video
  // unloaded), its head one row (name, ?, 💬, 🎙, ⋯) with Leave / Close in ⋯ (leaving and "join in?": the
  // phone-games-tab harness). PH4: turned sideways, the "Turn your phone upright" note covers it; upright again, the
  // table is as it was.
  for (const [L, device] of [['phone', 'iPhone 13']]) {
    const ctx = await browser.newContext({ ...devices[device] });
    await ctx.addInitScript(() => {
      for (const [k, v] of Object.entries({ lang: 'en', name: 'Robin', avatar: 'wizard', 'opt:autoInvite': '0', tipsSeen: '1' })) localStorage.setItem(k, v);
    });
    const page = await ctx.newPage();
    await page.goto(`${SITE}/r/gp${Math.random().toString(36).slice(2, 8)}?debug=1#back`);
    await page.waitForFunction(() => !!window.__swmLab && !!document.querySelector('#media-input'), null, { timeout: 20000 });
    await wait(1200);
    // The link box is in the phone's "＋ Add" sheet (hidden): fill and press it from the page.
    await page.evaluate((url) => {
      const input = document.querySelector('#media-input');
      input.value = url;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      document.querySelector('#media-form button[value="load"]').click();
    }, WEBM);
    await until(() => page.evaluate(() => document.querySelector('.room')?.classList.contains('has-item')), 15000);
    // GP1: note whether the paused note ever shows in the head's title line (it lasts 2.8 s).
    await page.evaluate(() => {
      window.__noteInHead = false;
      new MutationObserver(() => {
        if (document.querySelector('#game-stage .game-stage-title .game-paused-note')) window.__noteInHead = true;
      }).observe(document.body, { childList: true, subtree: true });
    });
    await openGame(page, 'xox');
    // The head fills in after the window opens (the game's "?" comes with its chunk): read it until it holds a name and
    // a "?" on one row, at most 6 s, then check what is there (13 Nov 2026: read once, it caught the head before "?").
    const readHead = () => page.evaluate(() => {
      const head = document.querySelector('#game-stage .game-stage-head');
      if (!head) return { rows: 0 };
      const shown = (sel) => { const e = head.querySelector(sel); return !!e && e.getBoundingClientRect().width > 0; };
      const tops = new Set([...head.children].filter((c) => c.getBoundingClientRect().width > 0).map((c) => { const r = c.getBoundingClientRect(); return Math.round((r.top + r.height / 2) / 24); }));
      return { rows: tops.size, name: shown('.game-stage-title-name'), help: shown('.htp-head'), more: shown('.game-more'), leave: shown('.game-leave'), back: shown('.game-minimize') };
    });
    let h = await readHead();
    for (const end = Date.now() + 6000; !(h.rows === 1 && h.name && h.help) && Date.now() < end; ) {
      await wait(200);
      h = await readHead();
    }
    check(h.rows === 1 && h.name && h.help, `${L} QA2: the head is one row with the game's name and "?"`, h);
    check(h.more && !h.leave && !h.back, `${L} PH2: ⋯ instead of Leave / Close, no ✕ on a table`, h);
    const s = await phoneGames(page);
    check(s.tab === 'games' && s.inTab && s.fit.inPanel, `${L} PH2: the table plays inside the Games tab`, s);
    // PH5b (replaces PH2's "video above, tabs below, paused"): the table takes my frame: my video is unloaded (the
    // others keep watching, nothing is paused), neither the video nor the tabs show, and no note floats over the game.
    const where = await page.evaluate(() => ({
      frame: document.documentElement.dataset.frame,
      video: !!document.querySelector('#theater')?.getClientRects().length,
      tabs: !!document.querySelector('.ph-tabs')?.getClientRects().length,
      note: !![...document.querySelectorAll('.hint-bubble')].pop(),
    }));
    check(where.frame === 'game' && !where.video && !where.tabs && !where.note, `${L} PH5b: the table takes the whole screen and my frame`, where);
    await page.evaluate(() => window.__swmLab.run('gameWindow.more'));
    await wait(300);
    const menu = await page.evaluate(() => [...document.querySelectorAll('.game-more-pop:not([hidden]) button')].filter((b) => b.getBoundingClientRect().width > 0).map((b) => b.textContent.trim()));
    check(menu.length >= 1 && menu.every((t) => t.length > 3), `${L} PH2: ⋯ opens Leave / Close with their words`, menu);
    await page.keyboard.press('Escape');
    if (L === 'phone') {
      // PH4: turned sideways with the table open, the "Turn your phone upright" note covers it; the table stays in the tab.
      await page.setViewportSize({ width: 664, height: 390 });
      await wait(800);
      const turned = await page.evaluate(() => ({ note: !document.getElementById('turn-note')?.hidden }));
      const t2 = await phoneGames(page);
      check(turned.note && t2.upright === 'sideways' && t2.inTab, 'phone PH4: turned sideways with a table open, the note covers it', { ...turned, ...t2 });
      // Upright again, the table is as it was.
      await page.setViewportSize({ width: 390, height: 664 });
      await wait(800);
      const t3 = await phoneGames(page);
      const noteGone = await page.evaluate(() => !!document.getElementById('turn-note')?.hidden);
      check(noteGone && t3.inTab && t3.shown && t3.fit.inPanel, 'phone PH4: upright again, the table is back in the Games tab', { noteGone, ...t3 });
    }
    await ctx.close();
  }

  await browser.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : '\n✓ Game window head harness passed');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
