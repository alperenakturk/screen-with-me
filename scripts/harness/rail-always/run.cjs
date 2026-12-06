// Card RAIL-ALWAYS (owner, 6 Dec 2026): the rail beside the video works in every frame state. The owner's screenshot:
// on "The room is watching X. Join in?" no rail button responded. Cause: the "Join in?" card (`#frame-join`) lies over
// the whole video's place (inset 0) at z-index 5, the rail was at 4, so every click meant for the rail hit the card.
// The rail is now above every layer of the video's place.
//
// For each size (1366 × 768, 1920 × 1080, a tablet) Alex goes through the frame states and the Test Lab's
// `rail.sweep` checks each: every rail button that shows is the thing under the pointer, the ones with a window
// (emojis, ⋯, speed, volume, chat) open and close for real, the others' clicks land on them (caught before any
// handler). States: an empty room, the room's video, "Join in?" (the video closed, also with the rail resting at the
// edge), a table in the video's place, the cameras in the frame, a stream in the frame (Sam streams a screen; computer
// sizes), the Shorts view. The Test Lab scenario `railSweep` runs once too (the same states from the lab).
//
//   npm run build, a local server (wrangler dev --var SWM_LAB_SERVER:1), the test video on :5300
//   (bash scripts/ci-test-video.sh), then:
//   node scripts/harness/rail-always/run.cjs [site] [film]
const { chromium, devices } = require('playwright');
const path = require('path');
const { fakeYouTube } = require('../fake-youtube.cjs');

const SITE = process.argv[2] || 'http://localhost:8787';
const FILM = process.argv[3] || 'http://localhost:5300/video.webm';
const SHORT = 'https://www.youtube.com/shorts/aqz-KE-bpKQ';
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

const SIZES = [
  ['1366', { viewport: { width: 1366, height: 768 } }],
  ['1920', { viewport: { width: 1920, height: 1080 } }],
  ['tablet', { ...devices['iPad Pro 11 landscape'] }],
];

async function person(browser, roomId, name, options) {
  const ctx = await browser.newContext(options);
  await fakeYouTube(ctx);
  await ctx.addInitScript((n) => {
    for (const [k, v] of Object.entries({ lang: 'en', name: n, avatar: 'wizard', 'opt:autoInvite': '0', tipsSeen: '1', 'classics:xox:howSeen': '1', 'opt:ipNotice:stream': '1', 'opt:ipNotice:watch': '1' })) localStorage.setItem(k, v);
  }, name);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${SITE}/r/${roomId}?debug=1#back`);
  await page.waitForFunction(() => !!window.__swmLab && !!document.querySelector('#media-input') && document.querySelector('.status')?.dataset.status === 'open', null, { timeout: 20000 });
  return { ctx, page, errors };
}
const lab = async (page, id, arg) => {
  const r = await page.evaluate(([i, a]) => window.__swmLab.run(i, a), [id, arg]);
  return r?.text ?? '';
};
const frameOf = (page) => page.evaluate(() => document.documentElement.dataset.frame);
async function sweep(page, label, want) {
  const line = await lab(page, 'rail.sweep', 'json');
  let r;
  try {
    r = JSON.parse(line.slice(line.indexOf('{')));
  } catch {
    return check(false, `${label}: rail.sweep answered`, line);
  }
  const good = (!want || r.frame === want) && r.bad.length === 0 && r.buttons.length >= 4;
  if (!good && process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${label.replace(/[^a-z0-9]+/gi, '-')}.png` });
  check(good, `${label}: every rail button takes its click (${r.buttons.length} buttons, frame ${r.frame}${r.woke ? ', woken' : ''})`, { want, frame: r.frame, bad: r.bad, buttons: r.buttons });
}
async function addLink(page, link) {
  await page.fill('#media-input', link);
  await page.evaluate(() => (document.querySelector('#media-form button[value="load"]') ?? document.querySelector('#media-form button')).click());
}
async function backToVideo(page) {
  if ((await frameOf(page)) !== 'video') await lab(page, 'frame.join');
  return until(async () => (await frameOf(page)) === 'video', 8000);
}

(async () => {
  const browser = await chromium.launch({
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--auto-select-desktop-capture-source=Entire screen', '--autoplay-policy=no-user-gesture-required'],
  });
  for (const [size, options] of SIZES.filter(([s]) => !process.env.SIZE || process.env.SIZE === s)) {
    const roomId = `ra${Math.random().toString(36).slice(2, 8)}`;
    const alex = await person(browser, roomId, 'Alex', options);
    const page = alex.page;

    // An empty room (no video yet).
    await sweep(page, `${size} empty room`);

    // The room's video plays.
    await addLink(page, FILM);
    await until(() => page.evaluate(() => !!document.querySelector('#player video')), 15000);
    await page.evaluate(() => document.querySelector('#player video')?.play().catch(() => {}));
    await sweep(page, `${size} the video`, 'video');

    // "Join in?": the owner's bug.
    await lab(page, 'frame.close');
    check(await until(() => page.evaluate(() => !document.getElementById('frame-join').hidden)), `${size}: "Join in?" shows after Close the video`);
    await sweep(page, `${size} "Join in?"`, 'none');
    // The same with the rail resting at the edge (it must still come and take its clicks).
    if (size !== 'tablet') {
      await page.evaluate(() => {
        localStorage.setItem('opt:railAuto', '1');
        dispatchEvent(new Event('swm-railpin'));
      });
      await page.mouse.move(200, 200);
      // The rail rests (IDLE_MS, ≈ 3 s, after the mouse leaves it); the case below is about waking it.
      check(await until(() => page.evaluate(() => document.getElementById('theater').classList.contains('dock-idle')), 6000), `${size} "Join in?": the rail rests at the edge`);
      const box = await page.evaluate(() => {
        const r = document.getElementById('fs-dock').getBoundingClientRect();
        return { x: r.right - 10, y: r.top + r.height / 2 };
      });
      await page.mouse.move(box.x, box.y, { steps: 8 });
      // wait-ok: the edge opens the rail within OPEN_MS (≤ 450 ms) and its slide ends.
      await wait(700);
      await sweep(page, `${size} "Join in?", the rail woken at the edge`, 'none');
      // A real mouse click on the ⋯ button opens its menu (no lab path in between).
      const more = await page.evaluate(() => {
        const r = document.getElementById('dock-more').getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });
      await page.mouse.click(more.x, more.y);
      check(await until(() => page.evaluate(() => !document.getElementById('dock-more-pop').hidden), 3000), `${size} "Join in?": a real mouse click on ⋯ opens its menu`);
      await page.keyboard.press('Escape');
      await page.evaluate(() => {
        localStorage.removeItem('opt:railAuto');
        dispatchEvent(new Event('swm-railpin'));
      });
    }
    check(await backToVideo(page), `${size}: Join in gives the video back`);

    // A table in the video's place.
    await lab(page, 'games.open.classics');
    await until(() => page.evaluate(() => document.documentElement.dataset.frame === 'game' && !document.querySelector('#game-stage .game-stage-loading')), 12000);
    await page.evaluate(() => document.querySelector('#game-stage .htp:not([hidden]) .htp-skip')?.click());
    await sweep(page, `${size} a table in the video's place`, 'game');
    // Close the table for good (⏹ Close table, confirmed), so it is not brought back later.
    await page.evaluate(() => document.querySelector('#game-stage .game-end')?.click());
    await until(() => page.evaluate(() => !!document.querySelector('[data-confirm="yes"]')), 3000);
    await page.evaluate(() => document.querySelector('[data-confirm="yes"]')?.click());
    await until(async () => (await frameOf(page)) !== 'game', 5000);
    check(await backToVideo(page), `${size}: the video comes back after the table`);

    // The cameras in the frame (computers; a tablet has no camera stage command).
    if (size !== 'tablet') {
      await lab(page, 'cam.frame', '2');
      await until(async () => (await frameOf(page)) === 'camera', 5000);
      await sweep(page, `${size} the cameras in the frame`, 'camera');
      await lab(page, 'cam.frame', 'off');
      await lab(page, 'cam.arrive', 'off');
      check(await backToVideo(page), `${size}: the video comes back after the cameras`);
    }

    // A stream in the frame (Sam streams a screen, Alex watches it in the video's place).
    if (size === '1366') {
      const sam = await person(browser, roomId, 'Sam', { viewport: { width: 1280, height: 800 } });
      await sam.page.evaluate(() => document.getElementById('live-share')?.click());
      await sam.page.evaluate(() => document.getElementById('live-screen')?.click());
      const live = await until(() => page.evaluate(() => !!document.querySelector('#live-watch') && !document.querySelector('#live-watch').hidden), 15000);
      check(live, `${size}: Sam's stream reaches Alex`);
      if (live) {
        await page.evaluate(() => document.getElementById('live-watch').click());
        await until(() => page.evaluate(() => !!document.querySelector('#live-window:not([hidden]) video')), 15000);
        await lab(page, 'stream.frame');
        await until(async () => (await frameOf(page)) === 'stream', 8000);
        await sweep(page, `${size} a stream in the frame`, 'stream');
        // The stream's own bar (✕, mode, 🙈) is not under the rail either: the stream ends at the rail's edge.
        const bar = await page.evaluate(() =>
          [...document.querySelectorAll('#live-window .live-bar button')]
            .filter((b) => !b.hidden && b.getBoundingClientRect().width > 4)
            .map((b) => {
              const r = b.getBoundingClientRect();
              const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
              return `${b.id || b.className}:${b.contains(top) ? 'ok' : top?.id || top?.className}`;
            }),
        );
        check(bar.length > 0 && bar.every((x) => x.endsWith(':ok')), `${size}: the stream's own bar buttons are reachable beside the rail`, bar);
        await lab(page, 'stream.frame', 'free');
      }
      const stopped = await sam.page.evaluate(() => {
        const b = document.getElementById('live-stop');
        const shown = !!b && !b.hidden;
        b?.click();
        return shown;
      });
      check(stopped, `${size}: Sam stops the stream`);
      check(await until(() => page.evaluate(() => !document.querySelector('#live-window:not([hidden])')), 10000), `${size}: Alex's stream window closes when the stream stops`);
      await sam.ctx.close();
      check(await backToVideo(page), `${size}: the video comes back after the stream`);
    }

    // The Shorts view.
    await addLink(page, SHORT);
    if (await until(() => page.evaluate(() => document.documentElement.classList.contains('shorts-view')), 15000)) {
      await sweep(page, `${size} the Shorts view`);
      await page.evaluate(() => document.getElementById('shorts-exit')?.click());
      await until(() => page.evaluate(() => !document.documentElement.classList.contains('shorts-view')), 8000);
    } else check(false, `${size}: a Short opens the Shorts view`);

    // The lab's own scenario, once (it walks the same states from the 🧪 tab).
    if (size === '1920') {
      await addLink(page, FILM);
      await until(async () => (await frameOf(page)) === 'video' && (await page.evaluate(() => !!document.querySelector('#player video'))), 15000);
      const line = await lab(page, 'scenario.railSweep');
      if (process.env.SHOTS && !line.includes('✓')) {
        console.log(await page.evaluate(() => JSON.stringify({ scroll: [scrollX, scrollY, document.scrollingElement.scrollTop], pin: document.getElementById('dock-pin')?.getBoundingClientRect(), dock: document.getElementById('fs-dock').getBoundingClientRect(), top: document.querySelector('header.topbar')?.getBoundingClientRect(), cls: document.documentElement.className })));
        await page.screenshot({ path: `${process.env.SHOTS}/scenario.png` });
      }
      check(/^✓/.test(line.replace(/^\S+\s/, '')) , `${size}: the Test Lab scenario railSweep passes`, line);
    }

    check(alex.errors.length === 0, `${size}: no page errors`, alex.errors);
    await alex.ctx.close();
  }
  await browser.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : '\n✓ The rail works in every frame state');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
