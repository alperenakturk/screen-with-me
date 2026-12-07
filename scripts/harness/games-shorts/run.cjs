// Card GW3 → GW-BIG (owner, 6 Dec 2026): a table never plays beside a Short. With a table in the video's place,
// 📱 Shorts view puts the table away (a dot on 🎮); 🎮 brings it back into the video's place and takes me out of the
// Shorts view; putting it away again takes me back to the Shorts view I left. No game or room socket closes or reopens
// on the way, opening a game never drops the room's connection, and nothing is ever in the browser's full screen.
// YouTube's player is the test stand-in (fake-youtube.cjs, card CI4).
const { fakeYouTube } = require('../fake-youtube.cjs');
const { chromium } = require('playwright');

const SITE = process.argv[2] || 'http://localhost:8787';
const SHORT = 'https://www.youtube.com/shorts/aqz-KE-bpKQ';
let fails = 0;
const check = (ok, label, extra) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${extra !== undefined && !ok ? ' → ' + JSON.stringify(extra) : ''}`);
  if (!ok) fails++;
};
const until = (page, fn, arg, timeout = 8000) => page.waitForFunction(fn, arg, { timeout }).then(() => true).catch(() => false);
/** The Test Lab's `games.frame` (where the table's window is) or another command that writes JSON. */
const frameState = (page, arg, id = 'games.frame') => page.evaluate(async ([a, c]) => {
  const line = (await window.__swmLab.run(c, a)).text;
  return JSON.parse(line.slice(line.indexOf('{')));
}, [arg, id]);
/** CI5: polls a node-side condition (the socket list lives here, not in the page) instead of a fixed wait. */
const poll = async (fn, timeout = 8000) => {
  for (const end = Date.now() + timeout; Date.now() < end; await new Promise((r) => setTimeout(r, 100))) if (await fn()) return true;
  return !!(await fn());
};
/** CI5: the Test Lab's `games.frame` until it reports what the check expects (a fixed 600–800 ms raced the layout). */
const frameUntil = async (page, arg, ok, timeout = 5000) => {
  let st;
  await poll(async () => ok((st = await frameState(page, arg))), timeout);
  return st;
};
const shortsView = (page) => page.evaluate(() => document.documentElement.classList.contains('shorts-view'));

(async () => {
  const browser = await chromium.launch();
  {
    // CI5 (a product bug the flake hid): a link sent before the room's connection first opens plays once it opens. The
    // network is slowed so the click lands before the welcome every time.
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await fakeYouTube(ctx);
    await ctx.addInitScript(() => {
      for (const [k, v] of Object.entries({ lang: 'en', name: 'Alex', avatar: 'wizard', tipsSeen: '1', 'opt:autoInvite': '0' })) localStorage.setItem(k, v);
    });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: -1, uploadThroughput: -1 });
    await page.goto(`${SITE}/r/gs${Math.random().toString(36).slice(2, 8)}?debug=1#back`);
    await page.waitForFunction(() => !!document.querySelector('#media-input'), null, { timeout: 20000 });
    const early = await page.evaluate(() => document.documentElement.dataset.swmJoined !== '1');
    await page.fill('#media-input', SHORT);
    await page.click('#media-form button[value=load]');
    check(await until(page, () => document.documentElement.classList.contains('shorts-view'), null, 15000), `a link sent before the room's connection opens still plays (sent early: ${early})`);
    await ctx.close();
  }
  for (const [label, viewport] of [['1366', { width: 1366, height: 768 }], ['1920', { width: 1920, height: 1080 }]]) {
    // 1920 with reduced motion: the view switches at once (no view transition), the order a real click then has.
    const ctx = await browser.newContext({ viewport, reducedMotion: label === '1920' ? 'reduce' : 'no-preference' });
    await fakeYouTube(ctx);
    await ctx.addInitScript(() => {
      for (const [k, v] of Object.entries({ lang: 'en', name: 'Alex', avatar: 'wizard', tipsSeen: '1', 'opt:autoInvite': '0', 'classics:chess:howSeen': '1' })) localStorage.setItem(k, v);
    });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    // Every WebSocket the page opens, and whether it closed.
    const sockets = [];
    page.on('websocket', (ws) => {
      const s = { url: ws.url(), closed: false };
      sockets.push(s);
      ws.on('close', () => (s.closed = true));
    });
    const open = () => sockets.filter((s) => !s.closed && !/vite|hmr/.test(s.url));
    await page.goto(`${SITE}/r/gs${Math.random().toString(36).slice(2, 8)}?debug=1#back`);
    // CI5 (flake, 14× in Nov 2026: "a Short opens the Shorts view" then `#shorts-exit` not visible for 30 s): a link sent
    // before the room's connection is open goes nowhere (connection.ts `send` returns false), so wait for the first
    // welcome (room.ts `firstJoined`), not only for the box.
    await page.waitForFunction(() => !!window.__swmLab && !!document.querySelector('#media-input') && document.documentElement.dataset.swmJoined === '1', null, { timeout: 20000 });
    await page.fill('#media-input', SHORT);
    await page.click('#media-form button[value=load]');
    const opened = await until(page, () => document.documentElement.classList.contains('shorts-view'), null, 15000);
    check(opened, `${label}: a Short opens the Shorts view`);
    if (!opened) break;
    const roomSockets = open().length;
    check(roomSockets >= 1, `${label}: the room's connection is open`, sockets);
    const before = sockets.length;
    // GW-BIG: a table opened in the Shorts view takes me to the room view and opens in the video's place (one new
    // socket, the room's stays open), the Short docked beside it (DOCK2).
    await page.evaluate(() => window.__swmLab.run('games.open.classics'));
    await until(page, () => !document.getElementById('game-stage')?.hidden && !!document.querySelector('#game-stage .game-fit > *'));
    check(await until(page, () => !document.documentElement.classList.contains('shorts-view')), `${label}: a table opened in the Shorts view leaves it for the room view`);
    const dock = await poll(async () => (await frameState(page, '', 'dock.game')).docked, 5000);
    check(dock, `${label}: the Short plays docked beside the table`, await frameState(page, '', 'dock.game'));
    // CI5 (flake: "opening the table adds its socket" read before the table's socket was there): wait for it.
    await poll(() => open().length >= roomSockets + 1);
    let st = await frameUntil(page, 'place', (x) => x.view === 'place' && !x.gameFullscreen);
    check(st.view === 'place' && !st.gameFullscreen, `${label}: the table is in the video's place, not full screen`, st);
    const withGame = open().length;
    check(withGame === roomSockets + 1 && sockets.slice(0, before).every((s) => !s.closed), `${label}: opening the table adds its socket and drops none`, sockets);
    const count = sockets.length;
    // GW-BIG: 📱 puts the table away, 🎮 brings it back out of the Shorts view, ✕ returns to the Shorts view. Twice.
    const tableShown = () => page.evaluate(() => !document.getElementById('game-stage').hidden);
    for (let round = 1; round <= 2; round++) {
      await page.click('#shorts-enter');
      check(await until(page, () => document.documentElement.classList.contains('shorts-view')), `${label} ${round}: 📱 Shorts view opens`);
      check(await poll(async () => !(await tableShown())), `${label} ${round}: the table is put away (no table beside a Short)`, await page.evaluate(() => document.getElementById('game-stage').className));
      check(await page.evaluate(() => document.getElementById('shorts-game').classList.contains('game-waiting')), `${label} ${round}: 🎮 shows the table is waiting`);
      await page.click('#shorts-game');
      check(await until(page, () => !document.documentElement.classList.contains('shorts-view')), `${label} ${round}: 🎮 brings the table back and leaves the Shorts view`);
      st = await frameUntil(page, '', (x) => x.view === 'place' && !x.gameFullscreen);
      const big = await frameState(page, '', 'games.bigOnly');
      check(st.view === 'place' && !st.gameFullscreen && big.ok && big.inPlace && !big.frameButton, `${label} ${round}: the table is in the video's place (games.bigOnly ok)`, { st, big });
      await page.click('#game-stage .game-minimize');
      check(await until(page, () => document.documentElement.classList.contains('shorts-view')), `${label} ${round}: putting the table away goes back to the Shorts view`);
      await page.click('#shorts-game');
      check(await until(page, () => !document.documentElement.classList.contains('shorts-view') && !document.getElementById('game-stage').hidden), `${label} ${round}: 🎮 brings the table back once more`);
    }
    check(sockets.length === count && open().length === withGame, `${label}: no socket closed or reopened on the way`, sockets);
    check(await page.evaluate(() => !!document.querySelector('#game-stage .xox-page, #game-stage .game-fit > *')), `${label}: the game is still there`);
    check(!errors.length, `${label}: no page errors`, errors.slice(0, 2));
    await ctx.close();
  }
  await browser.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : '\n✓ A table never plays beside a Short and keeps its connection across the Shorts view');
  process.exit(fails ? 1 : 0);
})();
