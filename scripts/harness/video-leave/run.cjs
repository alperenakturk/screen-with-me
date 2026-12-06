// Card VIDEO-LEAVE (owner, 6 Dec 2026): a plain way to leave the video. "Leave the video" is a rail button of its own
// (it hid in ⋯). For each size (1366 × 768, 1920 × 1080, a tablet), Alex in a room where Sam (a plain connection)
// plays a video file:
//   - the button shows on the rail with its name while the room's video plays in Alex's frame; a real click on it
//     unloads Alex's video only (no player), the frame asks "Join in?", the room plays on for Sam;
//   - the freed frame takes Alex's cameras (`cam.frame`, as 🖼 does) and a new item starting gives the video back
//     (CAM13): the cameras go to their window, the new video loads, no "Join in?";
//   - leave again and Join in: the video comes back, in sync with the room (the lab's `video.leave` both ways);
//   - (computers) a stream Alex watches in the frame after leaving: it ending leaves "Join in?", and so does popping
//     it out into its small window.
//   npm run build, a local server (wrangler dev --var SWM_LAB_SERVER:1), the test video on :5300, then:
//   node scripts/harness/video-leave/run.cjs [site] [film]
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
  });
  await new Promise((r) => ws.addEventListener('open', r));
  ws.send(JSON.stringify({ t: 'hello', v: 3, name }));
  await until(async () => state !== null, 5000);
  return { send: (m) => ws.send(JSON.stringify(m)), get state() { return state; }, close: () => ws.close() };
}
async function person(browser, room, name, options) {
  const ctx = await browser.newContext(options);
  await fakeYouTube(ctx);
  await ctx.addInitScript((n) => {
    for (const [k, v] of Object.entries({ lang: 'en', name: n, avatar: 'wizard', 'opt:autoInvite': '0', tipsSeen: '1', 'opt:ipNotice:stream': '1', 'opt:ipNotice:watch': '1' })) localStorage.setItem(k, v);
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
const frame = async (page) => json(await lab(page, 'frame.state'));
const roomAt = (s) => (s.paused ? s.position : s.position + (Date.now() - s.updatedAt) / 1000);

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
    const room = `leave${Math.random().toString(36).slice(2, 7)}`;
    const sam = await plain(room, 'Sam');
    sam.send({ t: 'load', media: { kind: 'html5', url: FILM } });
    const alex = await person(browser, room, 'Alex', options);
    const page = alex.page;
    await until(() => page.evaluate(() => !!document.querySelector('#player video')), 15000);
    await page.evaluate(() => document.querySelector('#player video')?.play().catch(() => {}));
    await until(async () => (await frame(page)).owner === 'video' && sam.state && !sam.state.paused, 8000);

    // The rail button, with its name, while the video plays in Alex's frame; a real click.
    const box = await page.evaluate(() => {
      const b = document.getElementById('dock-leave');
      // A rail that rests at the edge comes out for the mouse first (the click below is a real one).
      const r = b?.getBoundingClientRect();
      return b && !b.hidden && r && r.width > 0 ? { x: r.left + r.width / 2, y: r.top + r.height / 2, name: b.getAttribute('aria-label'), title: b.title, w: Math.round(r.width) } : null;
    });
    check(!!box && box.name === 'Leave the video' && /only/.test(box.title) && box.w >= 24, `${size}: "Leave the video" shows on the rail with its name`, box);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/video-leave-rail-${size}.png` });
    if (box) {
      // A real click (Playwright waits until the button stands still: a rail resting at the edge slides in first).
      await page.mouse.move(box.x, box.y, { steps: 4 });
      await page.click('#dock-leave', { timeout: 5000 }).catch((e) => console.log(`(click: ${e.message.split('\n')[0]})`));
    }
    check(await until(async () => (await frame(page)).owner === 'none', 5000), `${size}: a click leaves the video (the frame is free)`);
    const f1 = await frame(page);
    check(!f1.player && f1.prompt && !(await page.evaluate(() => !!document.querySelector('#player video'))), `${size}: Alex's player is unloaded and the frame asks "Join in?"`, f1);
    check(await page.evaluate(() => document.getElementById('dock-leave').hidden), `${size}: the button goes while the video is not in the frame`);
    const at1 = roomAt(sam.state);
    // wait-ok: a check that the room keeps playing for Sam for a moment after Alex left.
    await wait(1500);
    check(!sam.state.paused && roomAt(sam.state) > at1 + 1, `${size}: the room plays on for Sam`, sam.state);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/video-leave-joinin-${size}.png` });

    // The freed frame takes the cameras (as 🖼 does); a new item gives the video back (CAM13).
    if (size !== 'tablet') {
      await lab(page, 'cam.frame', '2');
      check(await until(async () => (await frame(page)).owner === 'camera', 5000), `${size}: after leaving, the cameras can take the frame`);
      sam.send({ t: 'load', media: { kind: 'html5', url: `${FILM}?second` } });
      check(
        await until(async () => {
          const f = await frame(page);
          return f.owner === 'video' && f.camsAt === 'free' && !f.prompt;
        }, 10000),
        `${size}: a new video starting takes the frame back; the cameras go to their window, no "Join in?"`,
        await frame(page),
      );
      await lab(page, 'cam.frame', 'off');
      await lab(page, 'cam.arrive', 'off');
      await until(() => page.evaluate(() => !!document.querySelector('#player video')), 15000);
    }

    // The lab's video.leave both ways; Join in comes back in sync.
    if ((await frame(page)).owner !== 'video') await lab(page, 'frame.join');
    await until(async () => (await frame(page)).owner === 'video' && (await page.evaluate(() => !!document.querySelector('#player video'))), 10000);
    const left = json(await lab(page, 'video.leave'));
    check(left.frame === 'none' && !left.player && left.joinIn && !left.leaveButton, `${size}: video.leave (lab) leaves`, left);
    const joined = json(await lab(page, 'video.leave', 'join'));
    check(joined.frame === 'video' && joined.player && !joined.joinIn && joined.leaveButton, `${size}: video.leave join comes back`, joined);
    await page.evaluate(() => document.querySelector('#player video')?.play().catch(() => {}));
    const synced = await until(async () => {
      const t = await page.evaluate(() => document.querySelector('#player video')?.currentTime ?? -1);
      return Math.abs(t - roomAt(sam.state)) < 1.5;
    }, 12000);
    check(synced, `${size}: back in, in sync with the room`);

    // A stream Alex watches in the frame after leaving: it ending, or popping out, leaves "Join in?" (computers).
    if (size === '1366') {
      const bob = await person(browser, room, 'Bob', { viewport: { width: 1280, height: 800 } });
      await lab(page, 'video.leave');
      await bob.page.click('#live-share');
      await bob.page.click('#live-screen');
      const live = await until(() => page.evaluate(() => !!document.querySelector('#live-watch:not([hidden])')), 15000);
      check(live, `${size}: Bob's stream reaches Alex`);
      if (live) {
        await page.evaluate(() => document.getElementById('live-watch').click());
        check(await until(async () => (await frame(page)).owner === 'stream', 8000), `${size}: the stream Alex watches takes the free frame`);
        await lab(page, 'stream.frame', 'free');
        const popped = await until(async () => {
          const f = await frame(page);
          return f.owner === 'none' && f.prompt;
        }, 5000);
        check(popped, `${size}: the stream popped out into its window leaves "Join in?"`, await frame(page));
        await lab(page, 'stream.frame');
        await until(async () => (await frame(page)).owner === 'stream', 5000);
        await bob.page.evaluate(() => document.getElementById('live-stop')?.click());
        const ended = await until(async () => {
          const f = await frame(page);
          return f.owner === 'none' && f.prompt;
        }, 10000);
        check(ended, `${size}: the stream ending leaves "Join in?"`, await frame(page));
      }
      await bob.ctx.close();
    }
    check(alex.errors.length === 0, `${size}: no page errors`, alex.errors);
    sam.close();
    await alex.ctx.close();
  }
  await browser.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : '\n✓ Leaving the video is one rail button, and the way back is "Join in?"');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
