// Card QUIET-START (owner, 6 Dec 2026): a new video does not interrupt someone in full screen. The owner watched a
// friend's stream full screen and saw "everyone starts, 3, 2, 1" for a video that never started on his screen.
// The owner's answer (6 Dec): in full screen with a stream, a game or the cameras in my frame, a video someone else
// starts takes nothing and shows no countdown (only the chat line); leaving full screen, that guest goes to its small
// window and the frame asks "Join in?". Not in full screen, a new video takes the frame (with the countdown) and the
// guest goes to its small window (CAM13 widened to games and streams).
// Alex (a browser) with Sam (a plain connection) starting videos, for each size (1366 × 768, 1920 × 1080, a tablet):
//   1. (DOCK2) a table in the video's place keeps my video docked beside it: Sam's new video plays in the dock, the
//      table keeps the frame, nothing waits, in full screen too (not "quiet": my video is not away);
//   2. full screen, then a table (not docked in the browser's full screen): Sam's new video takes nothing and shows no
//      countdown; leaving full screen the table keeps the frame (GW-BIG: tables have no window to go to);
//   3. (computers) full screen, then my cameras into the frame (`cam.frame`): the same; leaving: the cameras in their
//      window, "Join in?";
//   4. (1366) Bob streams; Alex watches it in the frame (not full screen): Sam's new video takes the frame, the stream
//      in its window; then the stream's own ⛶: Sam's next video waits; leaving: "Join in?";
//   5. the Test Lab scenario `startQuiet` (1920).
//   npm run build, a local server (wrangler dev --var SWM_LAB_SERVER:1), the test video on :5300, then:
//   node scripts/harness/quiet-start/run.cjs [site] [film]
const { chromium, devices } = require('playwright');
const path = require('path');
const { fakeYouTube } = require('../fake-youtube.cjs');

const SITE = process.argv[2] || 'http://localhost:8787';
const FILM = process.argv[3] || 'http://localhost:5300/video.webm';
const WS = SITE.replace(/^http/, 'ws');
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
async function plain(room, name) {
  const ws = new WebSocket(`${WS}/api/rooms/${room}/ws`);
  let state = null;
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.t === 'state' || m.t === 'welcome') state = m.state;
    if (m.t === 'error' && process.env.DEBUG) console.log(`(${name} got error ${m.code})`);
  });
  await new Promise((r) => ws.addEventListener('open', r));
  ws.send(JSON.stringify({ t: 'hello', v: 3, name }));
  await until(async () => state !== null, 5000);
  const me = { room, last: null, lastItem: () => me.last, send: (m) => ws.send(JSON.stringify(m)), get state() { return state; }, close: () => ws.close() };
  return me;
}
async function person(browser, room, name, options) {
  const ctx = await browser.newContext(options);
  await fakeYouTube(ctx);
  await ctx.addInitScript((n) => {
    for (const [k, v] of Object.entries({ lang: 'en', name: n, avatar: 'wizard', 'opt:autoInvite': '0', tipsSeen: '1', 'classics:xox:howSeen': '1', 'opt:ipNotice:stream': '1', 'opt:ipNotice:watch': '1' })) localStorage.setItem(k, v);
  }, name);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${SITE}/r/${room}?debug=1#back`);
  await page.waitForFunction(() => !!window.__swmLab && document.querySelector('.status')?.dataset.status === 'open', null, { timeout: 20000 });
  return { ctx, page, errors };
}
const lab = async (page, id, arg) => (await page.evaluate(([i, a]) => window.__swmLab.run(i, a), [id, arg]))?.text ?? '';
const json = (line) => {
  try {
    return JSON.parse(line.slice(line.indexOf('{')));
  } catch {
    return { error: line };
  }
};
const quietState = async (page) => json(await lab(page, 'start.quiet'));
const frame = async (page) => json(await lab(page, 'frame.state'));
let n = 0;
/**
 * Sam starts a new video (a fresh address each time, so it is a new item), from a fresh connection: a room object that
 * slept forgets that it runs on a local test server and would refuse the local test video (`bad_link`) until a new
 * connection reaches it.
 */
const extra = [];
const newVideo = (sam) =>
  plain(sam.room, 'Sam').then(async (c) => {
    extra.push(c);
    const url = `${FILM}?v=${++n}`;
    c.send({ t: 'load', media: { kind: 'html5', url } });
    await until(async () => c.state?.item?.media.url === url, 5000);
    sam.last = c.state?.item?.id ?? null;
  });
/** Whether a countdown shows over the video's place within 10 s (the new video's state arrives well inside that). */
const sawCountdown = (page) => page.evaluate(() => new Promise((resolve) => {
  if (document.querySelector('.player-wrap .countdown')) return resolve(true);
  const o = new MutationObserver(() => document.querySelector('.player-wrap .countdown') && (o.disconnect(), resolve(true)));
  o.observe(document.querySelector('.player-wrap'), { childList: true });
  // wait-ok: "no countdown" checks need a window in which nothing happens; a countdown resolves at once.
  setTimeout(() => (o.disconnect(), resolve(false)), 10000);
}));
async function openTable(page) {
  // The games' lab commands come with the games chunk, a moment after the room opens.
  await until(() => lab(page, 'games.open.classics').then(() => true), 15000);
  await until(() => page.evaluate(() => document.documentElement.dataset.frame === 'game' && !document.querySelector('#game-stage .game-stage-loading')), 12000);
  await page.evaluate(() => document.querySelector('#game-stage .htp:not([hidden]) .htp-skip')?.click());
}
async function closeTable(page) {
  await page.evaluate(() => document.querySelector('#game-stage .game-end')?.click());
  await until(() => page.evaluate(() => !!document.querySelector('[data-confirm="yes"]')), 3000);
  await page.evaluate(() => document.querySelector('[data-confirm="yes"]')?.click());
}
const isFull = (page) => page.evaluate(() => !!document.fullscreenElement || !!document.querySelector('.fake-fs'));
/** The rail's ⛶ (room full screen), a real click (the browser wants a gesture); once more if the rail was still moving. */
async function roomFull(page) {
  for (let i = 0; i < 2 && !(await isFull(page)); i++) {
    const box = await page.evaluate(() => {
      const r = document.getElementById('fs-dock').getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    await page.mouse.move(box.x, box.y, { steps: 4 });
    await page.click('#dock-exit', { timeout: 5000 }).catch(() => {});
    await until(() => isFull(page), 3000);
  }
  return isFull(page);
}
/** Leaves full screen (never enters it: only when in it). */
async function leaveFull(page) {
  await page.evaluate(() => (document.fullscreenElement ? document.exitFullscreen() : document.querySelector('.fake-fs') && document.getElementById('dock-exit').click()));
  await until(async () => !(await isFull(page)), 4000);
}
const backToVideo = async (page) => {
  if ((await frame(page)).owner !== 'video') await lab(page, 'frame.join');
  await until(async () => (await frame(page)).owner === 'video', 8000);
};

const SIZES = [
  ['1366', { viewport: { width: 1366, height: 768 } }],
  ['1920', { viewport: { width: 1920, height: 1080 } }],
  ['tablet', { ...devices['iPad Pro 11 landscape'] }],
];

(async () => {
  const browser = await chromium.launch({
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--auto-select-desktop-capture-source=Entire screen', '--autoplay-policy=no-user-gesture-required'],
  });
  for (const [size, options] of SIZES.filter(([s]) => !process.env.SIZE || process.env.SIZE === s)) {
    const room = `quiet${Math.random().toString(36).slice(2, 7)}`;
    const sam = await plain(room, 'Sam');
    await newVideo(sam);
    const alex = await person(browser, room, 'Alex', options);
    const page = alex.page;
    await until(() => page.evaluate(() => !!document.querySelector('#player video')), 15000);

    // 1. DOCK2: a table in the place keeps my video docked beside it: a new video simply plays in the dock (nothing to
    //    take over, no "Join in?"), in full screen too.
    await openTable(page);
    const docked = async () => page.evaluate(() => !!document.querySelector('.video-dock') && !!document.querySelector('#player video'));
    check((await frame(page)).owner === 'game' && (await until(docked, 8000)), `${size}: the table is in the video's place, my video docked beside it`, await frame(page));
    const countedDocked = sawCountdown(page);
    await newVideo(sam);
    const playsDocked = async () => {
      const f = await frame(page);
      return f.owner === 'game' && f.player && !f.prompt && f.item === sam.lastItem();
    };
    check(await until(playsDocked, 10000), `${size}: a new video plays in the dock; the table keeps the frame`, await frame(page));
    check(!(await countedDocked), `${size}: no countdown over the table (the video counts in the dock)`);
    await closeTable(page);
    await backToVideo(page);
    check(await roomFull(page), `${size}: the room goes full screen (the rail's ⛶)`);
    await openTable(page);
    // In the browser's full screen DOCK2 does not dock (video-dock.ts): my video is away behind the table. The new
    // video takes nothing (a table keeps the frame: GW-BIG, no window to go to) and shows no countdown over it;
    // leaving full screen changes nothing either.
    check(!(await page.evaluate(() => !!document.querySelector('.video-dock'))) && (await quietState(page)).quiet, `${size}: full screen with a table (my video away, not docked) is "quiet"`, await quietState(page));
    const counted = sawCountdown(page);
    await newVideo(sam);
    check(await until(async () => (await frame(page)).item === sam.lastItem(), 6000), `${size}: Sam's new video is the room's now`, await frame(page));
    check(!(await counted) && (await frame(page)).owner === 'game', `${size}: in full screen no countdown, the table keeps the frame`);
    await leaveFull(page);
    // wait-ok: a check that leaving full screen takes nothing from the table for a moment.
    await wait(800);
    const after = await frame(page);
    check(after.owner === 'game' && !after.prompt, `${size}: leaving full screen, the table keeps the frame (no "Join in?")`, after);
    await closeTable(page);
    await backToVideo(page);

    // 3. Full screen with my cameras in the frame (computers).
    if (size !== 'tablet') {
      check(await roomFull(page), `${size}: full screen with the video`);
      await lab(page, 'cam.frame', '2');
      check(await until(async () => (await frame(page)).owner === 'camera', 5000), `${size}: then my cameras in the frame (full screen)`);
      const counted = sawCountdown(page);
      await newVideo(sam);
      check(await until(async () => (await quietState(page)).waiting !== null, 6000), `${size}: with my cameras in full screen, Sam's new video waits`, await quietState(page));
      check(!(await counted), `${size}: no countdown over my full screen`);
      check((await frame(page)).owner === 'camera', `${size}: my cameras keep the frame`);
      await leaveFull(page);
      check(
        await until(async () => {
          const f = await frame(page);
          return f.owner === 'none' && f.prompt && f.camsAt === 'free';
        }, 6000),
        `${size}: leaving full screen: the cameras in their window, "Join in?"`,
        await frame(page),
      );
      await lab(page, 'cam.arrive', 'off');
      await backToVideo(page);
    }

    // 4. A stream (1366): in the frame it gives way to a new video; in its own full screen the next one waits.
    if (size === '1366') {
      const bob = await person(browser, room, 'Bob', { viewport: { width: 1280, height: 800 } });
      await bob.page.click('#live-share');
      await bob.page.click('#live-screen');
      const live = await until(() => page.evaluate(() => !!document.querySelector('#live-watch:not([hidden])')), 15000);
      check(live, `${size}: Bob's stream reaches Alex`);
      if (live) {
        await page.click('#live-watch');
        check(await until(async () => (await frame(page)).owner === 'stream', 8000), `${size}: the stream Alex watches is in the frame`);
        const counted = sawCountdown(page);
        await newVideo(sam);
        check(await until(async () => (await frame(page)).owner === 'video', 8000), `${size}: not full screen, a new video takes the frame from the stream`, await frame(page));
        check(await counted, `${size}: with its countdown`);
        const view = json(await lab(page, 'stream.view'));
        check(view.mode === 'window', `${size}: the stream goes on in its small window`, view);
        // Night 17 Dec 2026: the small window opens clear of the rail; its buttons still take a click.
        const railNow = () => page.evaluate(() => {
          const win = document.getElementById('live-window')?.getBoundingClientRect();
          const dock = document.getElementById('fs-dock')?.getBoundingClientRect();
          if (!win || win.width < 2 || !dock || dock.width < 2) return null;
          const covered = [...document.querySelectorAll('#fs-dock .dock-btn')].filter((b) => {
            const r = b.getBoundingClientRect();
            return r.width > 0 && !b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
          }).map((b) => b.id);
          return { winRight: Math.round(win.right), dockLeft: Math.round(dock.left), covered };
        });
        await until(railNow, 4000);
        const rail = await railNow();
        check(!!rail && rail.winRight <= rail.dockLeft && rail.covered.length === 0, `${size}: the stream's small window leaves the rail's buttons free`, rail);
        await lab(page, 'stream.frame');
        await until(async () => (await frame(page)).owner === 'stream', 5000);
        await page.click('#live-mode');
        check(await until(() => page.evaluate(() => document.fullscreenElement?.id === 'live-window'), 4000), `${size}: the stream's own full screen`);
        await newVideo(sam);
        check(await until(async () => (await quietState(page)).waiting !== null, 6000), `${size}: in the stream's full screen, Sam's new video waits`, await quietState(page));
        await leaveFull(page);
        check(
          await until(async () => {
            const q = await quietState(page);
            return q.frame === 'none' && q.joinIn;
          }, 6000),
          `${size}: leaving the stream's full screen: "Join in?"`,
          await quietState(page),
        );
        await bob.page.click('#live-stop').catch(() => {});
      }
      await bob.ctx.close();
      await backToVideo(page);
    }

    // 5. The Test Lab scenario (it presses ⛶ itself; the lab's Run button is the gesture).
    if (size === '1920') {
      await page.click('.debug-fab');
      await page.click('.lab-tab[data-tab="scenarios"]');
      await page.click('.lab-scenario[data-scenario="startQuiet"] .lab-scenario-run');
      const done = await until(() => page.evaluate(() => document.querySelector('.lab-scenario[data-scenario="startQuiet"]')?.matches('.ok, .fail')), 30000);
      const result = await page.evaluate(() => {
        const s = document.querySelector('.lab-scenario[data-scenario="startQuiet"]');
        return { ok: s?.classList.contains('ok'), text: s?.textContent?.replace(/\s+/g, ' ').slice(0, 400) };
      });
      check(done && result.ok, `${size}: the Test Lab scenario startQuiet passes`, result);
    }

    check(alex.errors.length === 0, `${size}: no page errors`, alex.errors);
    sam.close();
    for (const c of extra.splice(0)) c.close();
    await alex.ctx.close();
  }
  await browser.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : '\n✓ A new video never interrupts a full screen; outside it, it takes the frame');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
