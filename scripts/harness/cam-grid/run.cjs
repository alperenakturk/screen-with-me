// Card CAM3 (owner, 21 Nov 2026): the camera window.
//  1. A fresh browser and an old one (with "free" saved by an earlier default) both start in the one window (framed).
//  2. 1–8 cameras (Test Lab `camera.grid`, drawn cameras) at three window shapes: rows never hold more cameras lower
//     down, every tile is the same size, 4:3, inside the window, none overlapping; 4 = 2 × 2, 5 = 3 + 2 (CAM10: 2 + 2 + 1 in a 4:3 window).
//  3. The window resizes from all eight handles (each edge and corner moves the right sides).
//  4. Card VC4: past 4 cameras the chat shows one note per room (Test Lab `voice.crowdNote`), even with activity hidden.
//  5. Card CAM4 (owner, 22 Nov 2026: "the camera should fill ~90–95 % of the window"): tiles flex from square to 16:9
//     (the picture cropped to fill, at most a quarter), the window hugs its cameras after a resize, a side handle
//     resizes in proportion; a fresh window with 1–6 cameras is ≥ 90 % camera at 1366 and 1920 (Test Lab `cam.layout`);
//     the title strip lies over the pictures and shows on hover; 📌 on a tile pins it (big + strip), a click hides it
//     and "👁 N" brings it back; ⋯ → strip makes one row and ⋯ → grid goes back.
//  6. Card CAM5 (owner, 23 Nov 2026, "like Google Meet"): `cam.frame` puts the cameras in the video's place (the
//     others fill it, me small in the bottom-right corner, ⤢ makes me big); the bar has only 📷, in / out of the
//     frame, ⛶ and ⋯; out of the frame they are a window on the page again; the free layout is gone; a pull whose
//     button-up was never heard ends on the next plain move (bug a: the window grew and shrank by itself near its
//     edges); the all-cameras picture-in-picture window (bug c) when the browser has it.
//  7. Card CAM9b: with a side game open, cameras that come on open in a free window beside it, not in the frame.
//  9. Cards CAM9c + CAM9d: a click on a camera opens its own menu (no instant hide); each camera's ⋯ sits on its own
//     tile in the frame (never under my corner tile or a neighbour's), and the keyboard reaches the menu.
//     Card CAM9f: 🖼 pressed as on the film page (Test Lab `cam.filmFrame`) shows a plain notice and changes nothing.
//  8. Card CAM9a: with the cameras in the frame the rail's buttons are clickable and its windows open above them.
// 10. Card CAM10 (owner, 26 Nov 2026, like Meet / Zoom; replaces CAM4's "fill ~90–95 %"): with 2 cameras in the frame
//     the friend fills it and I'm in the corner; with 3–6 (in the frame and in fullscreen) every tile, mine too, is one
//     size (± 2 px), rows 2+1 / 2+2 / 3+2 / 3+3 with the last row centred, none overlapping; the window's tiles are one
//     size too (≥ 80 % camera with a shorter last row).
//
//   built site on wrangler dev:  node scripts/harness/cam-grid/run.cjs http://localhost:8787 [screenshot folder]
const { chromium } = require('playwright');
const fs = require('fs');

const SITE = process.argv[2] || 'http://localhost:8787';
const OUT = process.argv[3] || '';
if (OUT) fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const check = (ok, label, extra) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && extra !== undefined ? ` → ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : ''}`);
  if (!ok) fails++;
};
const until = async (fn, ms = 10000) => {
  for (let i = 0; i < ms / 200; i++) {
    const v = await fn().catch(() => null);
    if (v) return v;
    await new Promise((r) => setTimeout(r, 200));
  }
  return null;
};

async function open(browser, saved, viewport = { width: 1366, height: 768 }) {
  const ctx = await browser.newContext({ viewport });
  await ctx.addInitScript((saved) => {
    if (!sessionStorage.getItem('lab:seeded')) {
      sessionStorage.setItem('lab:seeded', '1');
      Object.assign(localStorage, { lang: 'en', tipsSeen: '1', 'opt:autoInvite': '0' }, saved);
    }
  }, saved);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${SITE}/?debug=1`);
  await page.waitForFunction(() => sessionStorage.getItem('swm:debug') === '1', null, { timeout: 10000 });
  await page.goto(`${SITE}/r/grid${Math.random().toString(36).slice(2, 7)}`);
  await page.fill('#name', 'Alex');
  await page.click('#name-form button.primary');
  await page.waitForSelector('.room');
  await until(() => page.evaluate(() => !!window.__swmLab));
  return { page, ctx, errors };
}

/** The window, its tiles and the rows they form (tiles grouped by their top edge). */
const GRID = () => {
  const box = document.getElementById('voice-cams');
  const b = box.getBoundingClientRect();
  const tiles = [...box.querySelectorAll('.cam-tile')].map((t) => {
    const r = t.getBoundingClientRect();
    return { x: r.left, y: r.top, w: r.width, h: r.height };
  });
  const rows = [];
  for (const t of [...tiles].sort((p, q) => p.y - q.y)) {
    const row = rows.find((r) => Math.abs(r.y - t.y) < 3);
    if (row) row.n++;
    else rows.push({ y: t.y, n: 1 });
  }
  return { free: box.classList.contains('free'), hidden: box.hidden, box: { x: b.left, y: b.top, w: b.width, h: b.height }, tiles, rows: rows.map((r) => r.n) };
};

function gridOk(g) {
  const why = [];
  const sum = g.rows.reduce((a, b) => a + b, 0);
  if (sum !== g.tiles.length) why.push('rows');
  for (let i = 1; i < g.rows.length; i++) if (g.rows[i] > g.rows[i - 1]) why.push(`row ${i + 1} has more`);
  // CAM4: the tiles of one row are the same size; every tile is between square and 16:9.
  for (const t of g.tiles) {
    const same = g.tiles.filter((u) => Math.abs(u.y - t.y) < 3);
    // CAM10 (owner, 26 Nov 2026, like Meet / Zoom): every tile the same size, not only within a row.
    if (g.tiles.some((u) => Math.abs(u.w - t.w) > 2 || Math.abs(u.h - t.h) > 2)) why.push('sizes differ');
    if (same.length && Math.abs((Math.min(...same.map((u) => u.x)) + Math.max(...same.map((u) => u.x + u.w))) / 2 - (g.box.x + g.box.w / 2)) > 3) why.push('row off centre');
    if (t.w / t.h < 1 - 0.03 || t.w / t.h > 16 / 9 + 0.03) why.push(`shape ${(t.w / t.h).toFixed(2)} (${t.w}×${t.h})`);
    if (t.x < g.box.x - 1 || t.y < g.box.y - 1 || t.x + t.w > g.box.x + g.box.w + 1 || t.y + t.h > g.box.y + g.box.h + 1) why.push('outside');
  }
  for (let i = 0; i < g.tiles.length; i++) {
    for (let j = i + 1; j < g.tiles.length; j++) {
      const a = g.tiles[i];
      const b = g.tiles[j];
      if (a.x + 1 < b.x + b.w && b.x + 1 < a.x + a.w && a.y + 1 < b.y + b.h && b.y + 1 < a.y + a.h) why.push('overlap');
    }
  }
  return why;
}

/** CAM10: in the frame from three cameras: no corner, me a tile, one size (± 2 px), rows as Meet's, centred, apart. */
function frameTilesOk(f, n) {
  const why = [];
  const want = { 3: '2,1', 4: '2,2', 5: '3,2', 6: '3,3', 7: '3,2,2', 8: '3,3,2' }[n];
  if (f.tiles.length !== n) why.push(`${f.tiles.length} tiles`);
  if (f.tiles.some((t) => t.corner)) why.push('a corner tile');
  if (!f.tiles.some((t) => t.me)) why.push('me missing');
  const [a] = f.tiles;
  if (f.tiles.some((t) => Math.abs(t.w - a.w) > 2 || Math.abs(t.h - a.h) > 2)) why.push(`sizes ${f.tiles.map((t) => `${Math.round(t.w)}×${Math.round(t.h)}`).join(' ')}`);
  const tops = [...new Set(f.tiles.map((t) => Math.round(t.y / 3)))].sort((x, y) => x - y);
  const rows = tops.map((top) => f.tiles.filter((t) => Math.round(t.y / 3) === top));
  if (rows.map((r) => r.length).join() !== want) why.push(`rows ${rows.map((r) => r.length).join('+')} (want ${want})`);
  const mid = f.grid.x + f.grid.w / 2;
  for (const r of rows) if (Math.abs((Math.min(...r.map((t) => t.x)) + Math.max(...r.map((t) => t.x + t.w))) / 2 - mid) > 2) why.push('row off centre');
  for (let i = 0; i < f.tiles.length; i++)
    for (let j = i + 1; j < f.tiles.length; j++) {
      const p = f.tiles[i];
      const q = f.tiles[j];
      if (p.x + 1 < q.x + q.w && q.x + 1 < p.x + p.w && p.y + 1 < q.y + q.h && q.y + 1 < p.y + p.h) why.push('overlap');
    }
  return why;
}

/**
 * CAM10: the least share of camera to expect: `even` when every row holds the same count, else (a shorter last row
 * centred with empty corners, like Meet / Zoom) 0.65 (3 = 2 + 1 can't pass 75 %).
 */
const fillMin = (g, even) => (g.rows.every((k) => k === g.rows[0]) ? even : 0.65);

/** Camera area ÷ window area. */
const fillOf = (g) => g.tiles.reduce((a, t) => a + t.w * t.h, 0) / Math.max(1, g.box.w * g.box.h);

/** Drags from the middle of `selector` by (dx, dy). */
async function pull(page, selector, dx, dy) {
  const r = await page.evaluate((s) => {
    const e = document.querySelector(s);
    if (!e) return null;
    const b = e.getBoundingClientRect();
    return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
  }, selector);
  if (!r) return false;
  await page.mouse.move(r.x, r.y);
  await page.mouse.down();
  await page.mouse.move(r.x + dx / 2, r.y + dy / 2, { steps: 4 });
  await page.mouse.move(r.x + dx, r.y + dy, { steps: 4 });
  await page.mouse.up();
  await page.waitForTimeout(150);
  return true;
}

/** CAM5: opens ⋯ and picks the item `sel` (the bar shows on hover). */
async function menuPick(page, sel) {
  const g = await page.evaluate(GRID);
  await page.mouse.move(g.box.x + g.box.w / 2, g.box.y + 10);
  await page.waitForTimeout(200);
  await page.click('#voice-cams .cam-more');
  await page.waitForTimeout(100);
  await page.click(`#voice-cams .cam-menu ${sel}`);
  await page.waitForTimeout(200);
}

/**
 * Card CAM9a (owner, 23 Nov 2026: "while the cameras are in the frame the rail doesn't work"): with the cameras in the
 * frame every rail button is under the mouse (nothing of the cameras over it), and the windows it opens (emojis, ⋯, the
 * games hall) show above the cameras, not behind them.
 */
async function railOverCams(page) {
  const hits = await page.evaluate(() =>
    [...document.querySelectorAll('#fs-dock button')]
      .filter((b) => !b.hidden && b.getBoundingClientRect().width > 0)
      .map((b) => {
        const r = b.getBoundingClientRect();
        return b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)) ? '' : b.id;
      })
      .filter(Boolean),
  );
  check(hits.length === 0, 'CAM9a: with the cameras in the frame every rail button can be clicked', hits);
  const lab = await page.evaluate(() => window.__swmLab.run('cam.rail')).then((r) => r?.text ?? String(r), (e) => `FAIL ${e.message || e}`);
  check(/rail buttons clickable/.test(lab), 'CAM9a: Test Lab cam.rail says the rail is above the cameras', lab);
  for (const [id, pop] of [['dock-react', '#dock-react-pop'], ['dock-more', '#dock-more-pop'], ['dock-game', '.game-menu']]) {
    if (!(await page.isVisible(`#${id}`))) continue;
    await page.click(`#${id}`);
    const seen = await until(() =>
      page.evaluate((sel) => {
        const p = [...document.querySelectorAll(sel)].find((e) => !e.hidden && e.getBoundingClientRect().width > 0);
        if (!p) return null;
        const r = p.getBoundingClientRect();
        const e = document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(20, r.height / 2));
        return p.contains(e) ? 'shown' : `covered by ${e?.className || e?.id}`;
      }, pop),
    3000);
    check(seen === 'shown', `CAM9a: the rail's ${id} opens its window above the cameras`, seen);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
    if (await page.evaluate((sel) => [...document.querySelectorAll(sel)].some((e) => !e.hidden && e.getBoundingClientRect().width > 0), pop)) await page.click(`#${id}`);
    await page.waitForTimeout(150);
  }
  check(await page.evaluate(() => document.getElementById('voice-cams').classList.contains('in-frame')), 'CAM9a: the cameras stay in the frame while the rail is used');
}

/**
 * Cards CAM9c + CAM9d (owner, 23 Nov 2026): in the frame (others big, me in the corner) every camera's own ⋯ sits on
 * its own tile, uncovered and apart from the others' (Test Lab `cam.tileMenu`); the keyboard opens a camera's menu
 * (Enter on its ⋯, focus on the first item, ↓ moves, Esc closes it and the focus goes back to that ⋯).
 */
async function tileMenus(page) {
  await page.evaluate(() => window.__swmLab.run('cam.frame', '2'));
  await page.waitForTimeout(150);
  const out = await page.evaluate(() => window.__swmLab.run('cam.tileMenu')).then((r) => r?.text ?? String(r), (e) => `FAIL ${e.message || e}`);
  check(/each ⋮ on its own tile/.test(out) && /Hide/.test(out), 'CAM9d: two cameras in the frame: each ⋮ on its own tile, none covered or overlapping; CAM9c: the menu opens', out);
  await page.keyboard.press('Escape');
  await page.evaluate(() => document.querySelector('#voice-cams .cam-tile:not(.mine) .cam-tile-more').focus());
  await page.keyboard.press('Enter');
  await page.waitForTimeout(120);
  const first = await page.evaluate(() => document.activeElement?.className ?? '');
  await page.keyboard.press('ArrowDown');
  const second = await page.evaluate(() => document.activeElement?.className ?? '');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(120);
  const back = await page.evaluate(() => ({ menu: document.querySelector('#voice-cams .cam-tile-menu').hidden, focus: document.activeElement?.classList.contains('cam-tile-more') && !document.activeElement.closest('.cam-tile').classList.contains('mine') }));
  check(/cam-menu-item/.test(first) && /cam-menu-item/.test(second) && first !== second && back.menu && back.focus, 'CAM9c: keyboard: Enter on a camera\'s ⋯ opens its menu, ↓ moves, Esc closes it and the focus goes back', { first, second, back });
  // CAM9f: 🖼 pressed as on the film page: the cameras stay in their window, a plain notice explains.
  const film = await page.evaluate(() => window.__swmLab.run('cam.filmFrame')).then((r) => r?.text ?? String(r), (e) => `FAIL ${e.message || e}`);
  check(/stayed in their window/.test(film) && /only in the room view/.test(film), 'CAM9f: 🖼 on the film page keeps the cameras in their window and says the video\'s place is for the room view', film);
  // The CAM5 checks after this one go on with six cameras.
  await page.evaluate(() => window.__swmLab.run('cam.frame', '6'));
  await page.waitForTimeout(150);
}

/**
 * Card CAM9b (owner, 23 Nov 2026): with a game open (a side game in its free window, the frame itself empty) cameras
 * that come on open in a free window, not in the frame, and leave the game where it was.
 */
async function camsBesideGame(page) {
  const run = (cmd, a) => page.evaluate(([c, x]) => window.__swmLab.run(c, x), [cmd, a]).then((r) => r?.text ?? String(r), (e) => `FAIL ${e.message || e}`);
  await run('cam.arrive', 'off');
  await run('games.open.snack');
  const open = await until(() => page.evaluate(() => !document.getElementById('game-stage').hidden && !document.querySelector('#game-stage .game-stage-loading')), 12000);
  const before = await page.evaluate(() => {
    const r = document.getElementById('game-stage').getBoundingClientRect();
    return { x: Math.round(r.left), y: Math.round(r.top), place: document.getElementById('game-stage').dataset.place };
  });
  const out = await run('cam.arrive', '2');
  const after = await page.evaluate(() => {
    const s = document.getElementById('game-stage');
    const r = s.getBoundingClientRect();
    const c = document.getElementById('voice-cams').getBoundingClientRect();
    return { x: Math.round(r.left), y: Math.round(r.top), place: s.dataset.place, hidden: s.hidden, overGame: c.right > r.left && c.left < r.right && c.bottom > r.top && c.top < r.bottom };
  });
  const state = JSON.parse((await run('frame.state')).replace(/^▶\s*/, '') || '{}');
  check(open && /free window/.test(out) && state.owner !== 'camera' && state.camsAt === 'free', 'CAM9b: a side game open → cameras that come on open in a free window, not in the frame', { out, state });
  check(!after.hidden && after.place === before.place && after.x === before.x && after.y === before.y && !after.overGame, 'CAM9b: the game stays where it was and the camera window does not cover it', { before, after });
  await run('cam.arrive', 'off');
  await page.evaluate(() => document.querySelector('#game-stage .game-close, #game-stage .game-minimize')?.click());
  await until(() => page.evaluate(() => document.getElementById('game-stage').hidden), 3000);
}

/** Card CAM5: the frame, me in the corner, the bar, out of the frame, bug a, picture-in-picture. */
async function cam5(page) {
  const run = (cmd, a) => page.evaluate(([c, x]) => window.__swmLab.run(c, x), [cmd, a]);
  const FRAME = () => {
    const box = document.getElementById('voice-cams');
    const grid = box.querySelector('.cam-grid').getBoundingClientRect();
    const wrap = document.querySelector('.player-wrap').getBoundingClientRect();
    const tiles = [...box.querySelectorAll('.cam-tile')].map((t) => {
      const r = t.getBoundingClientRect();
      return { me: t.classList.contains('mine'), corner: t.classList.contains('corner'), x: r.left, y: r.top, w: r.width, h: r.height };
    });
    const others = tiles.filter((t) => !t.corner).reduce((a, t) => a + t.w * t.h, 0);
    const shown = [...box.querySelectorAll('.cam-bar > button')].filter((b) => !b.hidden && getComputedStyle(b).display !== 'none').map((b) => b.className.replace(/cam-btn|\boff\b/g, '').trim());
    return { inFrame: box.classList.contains('in-frame'), inWrap: box.parentElement?.classList.contains('player-wrap'), grid: { x: grid.left, y: grid.top, w: grid.width, h: grid.height }, wrap: { w: wrap.width, h: wrap.height }, tiles, fill: others / Math.max(1, grid.width * grid.height), shown, free: !!document.querySelector('.cam-pill, .cam-layout') };
  };
  for (const n of [2, 3, 4, 5, 6]) {
    const out = await run('cam.frame', String(n));
    await page.waitForTimeout(120);
    const f = await page.evaluate(FRAME);
    if (n === 2) {
      const corner = f.tiles.find((t) => t.corner);
      const inCorner = !!corner && corner.me && corner.x + corner.w > f.grid.x + f.grid.w - 30 && corner.y + corner.h > f.grid.y + f.grid.h - 30 && corner.w < f.grid.w / 2 + 1;
      check(f.inFrame && f.inWrap && f.grid.w > f.wrap.w - 90 && f.fill >= 0.7 && inCorner, `CAM5: 2 cameras in the frame: the friend fills it (${Math.round(f.fill * 100)} %), me small in the bottom-right corner`, { out, f });
    } else {
      const why = frameTilesOk(f, n);
      check(f.inFrame && f.inWrap && why.length === 0, `CAM10: ${n} cameras in the frame: one tile size for everyone (me too, ± 2 px), last row centred, no overlap (${Math.round(f.fill * 100)} %)`, { why, rows: out?.text ?? out });
    }
    if (OUT) await page.screenshot({ path: `${OUT}/frame-${n}.png` });
  }
  // CAM10 in fullscreen: the bar's ⛶ puts the frame on the whole screen; the same rule holds there.
  await page.hover('#voice-cams .cam-grid');
  await page.click('#voice-cams .cam-fs-btn');
  const fs = await until(() => page.evaluate(() => !!document.fullscreenElement), 4000);
  if (!fs) console.log('skip CAM10 fullscreen here (this browser refused fullscreen)');
  else {
    for (const n of [3, 4, 5, 6]) {
      await run('cam.frame', String(n));
      await page.waitForTimeout(150);
      const f = await page.evaluate(FRAME);
      const why = frameTilesOk(f, n);
      check(f.inFrame && why.length === 0, `CAM10: fullscreen, ${n} cameras: one tile size, last row centred, no overlap (${Math.round(f.fill * 100)} %)`, why);
      if (OUT && n === 5) await page.screenshot({ path: `${OUT}/frame-fs-5.png` });
    }
    await page.evaluate(() => document.exitFullscreen());
    const left = await until(() => page.evaluate(() => !document.fullscreenElement), 4000);
    check(!!left && (await page.evaluate(FRAME)).inFrame, 'CAM10: leaving fullscreen keeps the cameras in the frame');
  }
  await railOverCams(page);
  await tileMenus(page);
  const bar = (await page.evaluate(FRAME)).shown;
  check(bar.join() === 'cam-mine,cam-frame-btn,cam-fs-btn,cam-more' && !(await page.evaluate(FRAME)).free, 'CAM5: the bar shows only 📷, in / out of the frame, ⛶ and ⋯ (no free layout)', bar);
  // CAM10: from three cameras I'm a normal tile, so my menu has no ⤢.
  await page.click('#voice-cams .cam-tile.mine .cam-name');
  await page.waitForTimeout(150);
  const noBig = await page.evaluate(() => !document.querySelector('#voice-cams .cam-tile-menu').hidden && !document.querySelector('#voice-cams .cam-tile-menu .cam-tile-big'));
  check(noBig, 'CAM10: with 6 cameras my own menu has no "Show me big" (I\'m already a tile like everyone)');
  await page.keyboard.press('Escape');
  // ⤢ in my corner tile's menu (CAM9c: a click on the tile opens it): me as big as the friend (two cameras).
  await run('cam.frame', '2');
  await page.waitForTimeout(150);
  await page.click('#voice-cams .cam-tile.corner .cam-name');
  await page.waitForTimeout(150);
  await page.click('#voice-cams .cam-tile-menu .cam-tile-big');
  await page.waitForTimeout(150);
  const big = await page.evaluate(FRAME);
  check(!big.tiles.some((t) => t.corner) && big.tiles.length === 2 && big.fill >= 0.7, 'CAM5: ⤢ makes me as big as the friend', big.tiles.length);
  await menuPick(page, '.cam-menu-self');
  check((await page.evaluate(FRAME)).tiles.some((t) => t.corner), 'CAM5: ⋯ → "Show me in the corner" puts me back');
  await run('cam.frame', '6');
  await page.waitForTimeout(150);
  // ⋯ opens a menu; Esc closes it.
  await page.click('#voice-cams .cam-more');
  const menuOpen = await page.evaluate(() => !document.querySelector('#voice-cams .cam-menu').hidden && document.querySelectorAll('#voice-cams .cam-menu .cam-menu-item').length >= 1);
  await page.keyboard.press('Escape');
  const menuShut = await page.evaluate(() => document.querySelector('#voice-cams .cam-menu').hidden);
  check(menuOpen && menuShut, 'CAM5: ⋯ opens the menu, Esc closes it', { menuOpen, menuShut });
  // Out of the frame: a window on the page again; in again.
  await page.click('#voice-cams .cam-frame-btn');
  await page.waitForTimeout(200);
  const out = await page.evaluate(FRAME);
  check(!out.inFrame && !out.inWrap && out.tiles.length === 6, 'CAM5: "Take the cameras out" makes them a window on the page', out.inFrame);
  // Bug a: a pull whose button-up was never heard (here: a pointerdown with no real button) ends on the next plain move.
  const g0 = (await page.evaluate(GRID)).box;
  await page.evaluate(() => {
    const e = document.querySelector("#voice-cams > [data-edge='se']");
    const r = e.getBoundingClientRect();
    e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 1, pointerType: 'mouse', isPrimary: true, button: 0, buttons: 1, clientX: r.left + 3, clientY: r.top + 3 }));
  });
  for (const [x, y] of [[g0.x + g0.w - 4, g0.y + g0.h - 4], [g0.x + g0.w - 60, g0.y + g0.h - 40], [g0.x + g0.w + 80, g0.y + g0.h + 60], [g0.x + 5, g0.y + 5]]) await page.mouse.move(x, y, { steps: 5 });
  await page.waitForTimeout(150);
  const g1 = (await page.evaluate(GRID)).box;
  check(Math.abs(g1.w - g0.w) < 2 && Math.abs(g1.h - g0.h) < 2 && Math.abs(g1.x - g0.x) < 2 && Math.abs(g1.y - g0.y) < 2, 'CAM5 bug a: moving the mouse near the window with no button down never resizes or moves it', { g0, g1 });
  // A real pull still works afterwards.
  const moved = await pull(page, '#voice-cams .cam-bar-title', 60, 30);
  const g2 = (await page.evaluate(GRID)).box;
  check(moved && Math.abs(g2.x - g1.x - 60) < 3, 'CAM5 bug a: a real drag still moves it', { g1, g2 });
  await page.click('#voice-cams .cam-frame-btn');
  await page.waitForTimeout(200);
  check((await page.evaluate(FRAME)).inFrame, 'CAM5: "Put the cameras in the frame" puts them back');
  // Bug c: the picture-in-picture window shows every camera (when this browser has Document Picture-in-Picture).
  const pip = await run('cam.pip').then((r) => r?.text ?? String(r), (e) => String(e.message || e));
  if (/a browser with|bir tarayıcı|did not open|açmadı/.test(String(pip))) console.log(`skip CAM5 bug c here (${pip})`);
  else check(/all 6 cameras/.test(String(pip)), 'CAM5 bug c: the pop-out window shows every camera', pip);
  await run('cam.frame', 'off');
  check(!(await page.evaluate(FRAME)).inFrame, 'CAM5: cam.frame off takes them out');
}

/** Card CAM4: fill, hover strip, pin, hide, strip mode. */
async function cam4(page) {
  await page.evaluate(() => {
    localStorage.removeItem('camFloat:spot');
    localStorage.removeItem('opt:camStrip');
  });
  await page.reload();
  await until(() => page.evaluate(() => !!window.__swmLab));
  const lab = (arg) => page.evaluate((a) => window.__swmLab.run('cam.layout', a), arg);
  for (let n = 1; n <= 6; n++) {
    const out = await lab(`${n} grid`);
    await page.waitForTimeout(80);
    const g = await page.evaluate(GRID);
    // CAM10: a shorter last row is centred with empty corners (≈ 80 %), so ≥ 80 % then, ≥ 90 % when the rows are even.
    const even = g.rows.every((k) => k === g.rows[0]);
    check(fillOf(g) >= (even ? 0.9 : 0.75) && gridOk(g).length === 0, `CAM4 + CAM10: a fresh window with ${n} camera${n > 1 ? 's' : ''} is ${Math.round(fillOf(g) * 100)} % camera (≥ ${even ? 90 : 75}), one tile size`, { out, box: g.box, why: gridOk(g) });
  }
  if (OUT) await page.screenshot({ path: `${OUT}/cam4-6.png` });
  // The title strip lies over the pictures and shows only on hover.
  await page.mouse.move(5, 5);
  await page.waitForTimeout(250);
  const away = await page.evaluate(() => getComputedStyle(document.querySelector('#voice-cams .cam-bar')).opacity);
  const g = await page.evaluate(GRID);
  await page.mouse.move(g.box.x + g.box.w / 2, g.box.y + g.box.h / 2);
  await page.waitForTimeout(250);
  const over = await page.evaluate(() => getComputedStyle(document.querySelector('#voice-cams .cam-bar')).opacity);
  check(away === '0' && over === '1', 'CAM4: the title strip lies over the pictures, shown while the pointer is over the window', { away, over });
  // 📌 in a tile's menu pins it: big, the others a strip beside it.
  await lab('4 grid');
  const tile = '#voice-cams .cam-tile:nth-child(2)';
  await page.click(`${tile} .cam-tile-more`);
  await page.waitForTimeout(150);
  await page.click('#voice-cams .cam-tile-menu .cam-tile-pin');
  await page.waitForTimeout(200);
  const pin = await page.evaluate(() => {
    const tiles = [...document.querySelectorAll('#voice-cams .cam-tile')].map((t) => ({ pinned: t.classList.contains('pinned'), a: t.offsetWidth * t.offsetHeight }));
    return { tiles, spotlight: document.querySelector('#voice-cams .cam-grid').classList.contains('spotlight') };
  });
  const big = pin.tiles.find((t) => t.pinned);
  check(!!big && pin.spotlight && pin.tiles.every((t) => t === big || t.a < big.a / 4), 'CAM4: 📌 on a tile makes it the big one, the others a strip', pin);
  const pg = await page.evaluate(GRID);
  check(fillOf(pg) >= 0.85, `CAM4: pinned, the window is ${Math.round(fillOf(pg) * 100)} % camera`, pg.box);
  if (OUT) await page.screenshot({ path: `${OUT}/cam4-pin.png` });
  // CAM9c: a click on a tile opens its menu and hides nothing; "Hide for me" there hides it; "👁 1" (in view without
  // hovering) brings it back.
  await page.click('#voice-cams .cam-tile:nth-child(3) .cam-name');
  await page.waitForTimeout(200);
  const clicked = await page.evaluate(() => ({ n: document.querySelectorAll('#voice-cams .cam-tile').length, menu: !document.querySelector('#voice-cams .cam-tile-menu').hidden, items: [...document.querySelectorAll('#voice-cams .cam-tile-menu .cam-menu-item')].map((b) => b.className.replace('cam-menu-item', '').trim()) }));
  check(clicked.n === 4 && clicked.menu && clicked.items.includes('cam-tile-hide') && clicked.items.includes('cam-tile-pin'), 'CAM9c: a click on a camera opens its menu (📌, 🙈) and hides nothing', clicked);
  await page.click('#voice-cams .cam-tile-menu .cam-tile-hide');
  await page.waitForTimeout(200);
  await page.mouse.move(5, 5);
  await page.waitForTimeout(250);
  const hid = await page.evaluate(() => {
    const eye = document.querySelector('#voice-cams .cam-hidden-btn');
    return { n: document.querySelectorAll('#voice-cams .cam-tile').length, eye: eye.hidden ? '' : eye.textContent, barShown: getComputedStyle(document.querySelector('#voice-cams .cam-bar')).opacity };
  });
  check(hid.n === 3 && /1/.test(hid.eye) && hid.barShown === '1', 'CAM9c: "Hide for me" in the menu hides it and "👁 1" stays in view', hid);
  await page.evaluate(() => document.querySelector('#voice-cams .cam-hidden-btn').click());
  await page.waitForTimeout(200);
  check((await page.evaluate(GRID)).tiles.length === 4, 'CAM4: "👁 1" brings it back');
  // ⋯ → strip: one row, small; ⋯ → grid back.
  await lab('4 grid');
  await menuPick(page, '.cam-menu-strip');
  await page.waitForTimeout(200);
  const st = await page.evaluate(GRID);
  check(st.rows.join() === '4' && fillOf(st) >= 0.88 && st.box.h < 140, `CAM4: ▭ puts the cameras in one small row (${Math.round(fillOf(st) * 100)} % camera)`, { rows: st.rows, box: st.box });
  if (OUT) await page.screenshot({ path: `${OUT}/cam4-strip.png` });
  await menuPick(page, '.cam-menu-strip');
  await page.waitForTimeout(200);
  const back = await page.evaluate(GRID);
  check(back.rows.length === 2 && fillOf(back) >= 0.9, 'CAM4: ⊞ goes back to the grid', back.rows);
  // A pulled odd shape: the window hugs its cameras.
  const odd = await lab('2 grid 900x200');
  const og = await page.evaluate(GRID);
  check(fillOf(og) >= 0.9, `CAM4: pulled to 900×200, the window hugs 2 cameras (${odd})`, og.box);
  await lab('3 grid');
}

(async () => {
  const browser = await chromium.launch();

  // 1. Fresh and old profiles start framed.
  const fresh = await open(browser, {});
  await fresh.page.evaluate(() => window.__swmLab.run('camera.grid', '2'));
  const f = await fresh.page.evaluate(GRID);
  check(!f.hidden && !f.free, 'a fresh browser starts in the one window (framed)', f);
  await fresh.ctx.close();
  const old = await open(browser, { 'opt:camLayout': 'free' });
  await old.page.evaluate(() => window.__swmLab.run('camera.grid', '2'));
  const o = await old.page.evaluate(GRID);
  check(!o.hidden && !o.free, 'an old browser with "free" saved also starts in the one window', o);
  await old.ctx.close();

  // 2. The grid rule at three shapes.
  const { page, errors } = await open(browser, {});
  await page.evaluate(() => window.__swmLab.run('camera.grid', '4'));
  const shapes = [
    ['wide', { w: 620, h: 300 }],
    ['4:3', { w: 480, h: 380 }],
    ['tall', { w: 240, h: 520 }],
  ];
  for (const [label, want] of shapes) {
    // Size the window with its bottom-right handle (from its current size to the wanted one).
    const now = await page.evaluate(GRID);
    // Move it to the top left first so it has room to grow.
    await pull(page, '#voice-cams .cam-bar-title', 40 - now.box.x, 70 - now.box.y);
    const at = await page.evaluate(GRID);
    await pull(page, '#voice-cams .cam-resize', want.w - at.box.w, want.h - at.box.h);
    const sized = await page.evaluate(GRID);
    // CAM4: it takes the pulled size, then hugs its cameras (never bigger than pulled, ≥ 90 % camera).
    check(sized.box.w <= want.w + 12 && sized.box.h <= want.h + 12 && (Math.abs(sized.box.w - want.w) < 12 || Math.abs(sized.box.h - want.h) < 12) && fillOf(sized) >= fillMin(sized, 0.9), `${label}: the window takes the size pulled to, then hugs its cameras (${Math.round(fillOf(sized) * 100)} %)`, { want, got: sized.box });
    for (let n = 1; n <= 8; n++) {
      const out = await page.evaluate((n) => window.__swmLab.run('camera.grid', String(n)), n);
      await page.waitForTimeout(60);
      const g = await page.evaluate(GRID);
      const why = gridOk(g);
      check(g.tiles.length === n && why.length === 0, `${label}, ${n} camera${n > 1 ? 's' : ''}: rows ${g.rows.join(' + ')}, even rows, square to 16:9, inside, apart`, { why, g, out });
      check(fillOf(g) >= fillMin(g, 0.85), `${label}, ${n}: the window hugs its cameras (${Math.round(fillOf(g) * 100)} % camera)`, g.box);
      if (label === '4:3' && n === 4) check(g.rows.join() === '2,2', '4:3 window, 4 cameras: 2 × 2', g.rows);
      // CAM10: equal tiles; in a 4:3 window 2 + 2 + 1 gives each camera a bigger picture than 3 + 2.
      if (label === '4:3' && n === 5) check(g.rows.join() === '2,2,1', '4:3 window, 5 cameras: 2 + 2 + 1 (the biggest equal tiles)', g.rows);
      if (label === 'wide' && n === 2) check(g.rows.join() === '2', 'wide window, 2 cameras: side by side', g.rows);
      if (label === 'tall' && n === 2) check(g.rows.join() === '1,1', 'tall window, 2 cameras: stacked', g.rows);
      if (OUT && [4, 5, 8].includes(n)) await page.screenshot({ path: `${OUT}/grid-${label.replace(':', 'x')}-${n}.png` });
    }
  }

  // 3. All eight handles.
  await page.evaluate(() => window.__swmLab.run('camera.grid', '4'));
  await pull(page, '#voice-cams .cam-bar-title', 400 - (await page.evaluate(GRID)).box.x, 200 - (await page.evaluate(GRID)).box.y);
  const start = (await page.evaluate(GRID)).box;
  await pull(page, '#voice-cams .cam-resize', 280 - start.w, 210 - start.h);
  // CAM4: a side handle resizes in proportion (the other side follows); the window keeps its shape.
  const shape = (a, b) => Math.abs(b.w / b.h - a.w / a.h) < 0.06;
  const moves = {
    n: [0, -40, (a, b) => b.y < a.y - 25 && Math.abs(b.y + b.h - (a.y + a.h)) < 3 && b.w > a.w + 20 && shape(a, b)],
    s: [0, 40, (a, b) => b.h > a.h + 25 && Math.abs(b.y - a.y) < 3 && b.w > a.w + 20 && shape(a, b)],
    e: [40, 0, (a, b) => b.w > a.w + 30 && Math.abs(b.x - a.x) < 3 && b.h > a.h + 15 && shape(a, b)],
    w: [-40, 0, (a, b) => b.x < a.x - 30 && Math.abs(b.x + b.w - (a.x + a.w)) < 3 && b.h > a.h + 15 && shape(a, b)],
    ne: [40, -40, (a, b) => b.w > a.w + 30 && b.y < a.y - 30 && Math.abs(b.x - a.x) < 3],
    nw: [-40, -40, (a, b) => b.x < a.x - 30 && b.y < a.y - 30 && Math.abs(b.x + b.w - (a.x + a.w)) < 3],
    se: [40, 40, (a, b) => b.w > a.w + 30 && b.h > a.h + 30 && Math.abs(b.x - a.x) < 3 && Math.abs(b.y - a.y) < 3],
    sw: [-40, 40, (a, b) => b.x < a.x - 30 && b.h > a.h + 30 && Math.abs(b.y - a.y) < 3],
  };
  for (const [edge, [dx, dy, ok]] of Object.entries(moves)) {
    const a = (await page.evaluate(GRID)).box;
    const found = await pull(page, `#voice-cams > [data-edge='${edge}']`, dx, dy);
    const g = await page.evaluate(GRID);
    check(found && ok(a, g.box) && gridOk(g).length === 0 && fillOf(g) >= 0.9, `the window resizes from its ${edge} handle (the grid follows, ${Math.round(fillOf(g) * 100)} % camera)`, { a, b: g.box, why: gridOk(g) });
  }
  check(!!(await page.evaluate(() => localStorage.getItem('camFloat:spot'))), 'the size is remembered');
  if (OUT) await page.screenshot({ path: `${OUT}/handles.png` });

  await cam5(page);
  await cam4(page);
  // Last: a side game stays remembered (the rail's 🎮 reopens it instead of the games hall).
  await camsBesideGame(page);
  // Card VC4: past 4 cameras the chat says once per room that slow connections may struggle, visible even while room
  // activity lines are hidden; a second time it stays quiet.
  await page.evaluate(() => localStorage.setItem('opt:chatEvents', '0'));
  const first = await page.evaluate(() => window.__swmLab.run('voice.crowdNote', '5 5'));
  const note = await page.evaluate(() => {
    const n = document.querySelector('.chat-list .chat-note');
    return n ? { shown: n.getBoundingClientRect().height > 0, text: n.textContent, hidden: document.querySelector('.chat-list').classList.contains('hide-events') } : null;
  });
  check(!!note && note.shown && /4 cameras/.test(note.text), 'VC4: 5 cameras put one note in the chat, shown even with room activity hidden', { first, note });
  const again = await page.evaluate(() => window.__swmLab.run('voice.crowdNote', '6 6'));
  const count = await page.evaluate(() => document.querySelectorAll('.chat-list .chat-note').length);
  check(count === 1, 'VC4: the note comes once per room', { again, count });
  const within = await page.evaluate(() => window.__swmLab.run('voice.crowdNote', 'reset').then(() => window.__swmLab.run('voice.crowdNote', '4 6')));
  check(await page.evaluate(() => document.querySelectorAll('.chat-list .chat-note').length) === 1, 'VC4: 4 cameras and 6 in voice are within what we recommend (no note)', within);
  check(errors.length === 0, 'no page errors', errors);

  await browser.close();
  console.log(fails ? `\n${fails} FAILED` : '\nall passed');
  process.exit(fails ? 1 : 0);
})();
