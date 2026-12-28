// Card ROOM-IDLE (owner, 6 Dec 2026): a room left empty does not come back as a dead video. In a real browser:
//   1. Coming back to a room that paused itself while everyone was away (Test Lab `room.idle`, the server's
//      `idle-now`): the video is there, paused, with one clear "▶ Continue" in the frame (not under the rail); a press
//      plays it for everyone (Sam, a plain connection, sees it play) and the card goes, for both.
//   2. Opening a room (a fresh player) whose place ran 12 hours past its video's end (`idle-past`, as a room left
//      playing used to):
//      the page notices the place is past the end and the room empties (the start view), instead of a black player
//      that never starts or a "Video ended" card on a stuck room; a reload shows the same empty room.
//   3. The same with something queued: the next video plays.
//   4. Card APP16: a pause with a reason ("Sam is making tea", "Go on" starts for both with 3-2-1), and a video that
//      waits for a friend: the join screen says so, and when they are in it starts with 3-2-1, also on a computer whose
//      clock is an hour ahead or behind (the first state comes before the page has learned the server's time).
// At 1366 × 768, 1920 × 1080 and a tablet; screenshots of the card with SHOTS=<dir>.
//
//   npm run build, a local server (wrangler dev --var SWM_LAB_SERVER:1), the test video on :5300
//   (bash scripts/ci-test-video.sh), then:
//   node scripts/harness/room-idle/run.cjs [site] [film]
const { chromium, devices } = require('playwright');
const path = require('path');
const { fakeYouTube } = require('../fake-youtube.cjs');
const { pageClock } = require('../forced-date.cjs');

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

/** Sam: a plain room connection (no browser). */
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
async function person(browser, room, options) {
  const ctx = await browser.newContext(options);
  await fakeYouTube(ctx);
  await ctx.addInitScript(() => {
    for (const [k, v] of Object.entries({ lang: 'en', name: 'Alex', avatar: 'wizard', 'opt:autoInvite': '0', tipsSeen: '1' })) localStorage.setItem(k, v);
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${SITE}/r/${room}?debug=1#back`);
  await page.waitForFunction(() => !!window.__swmLab && document.querySelector('.status')?.dataset.status === 'open', null, { timeout: 20000 });
  return { ctx, page, errors };
}
const lab = async (page, id, arg) => (await page.evaluate(([i, a]) => window.__swmLab.run(i, a), [id, arg]))?.text ?? '';
const json = (line) => JSON.parse(line.slice(line.indexOf('{')));
const frameState = async (page) => json(await lab(page, 'frame.state'));

const SIZES = [
  ['1366', { viewport: { width: 1366, height: 768 } }],
  ['1920', { viewport: { width: 1920, height: 1080 } }],
  ['tablet', { ...devices['iPad Pro 11 landscape'] }],
];

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  for (const [clock, shift] of !process.env.SIZE || process.env.SIZE === 'wait' ? [['', 0], [' (their clock an hour ahead)', 3600_000], [' (their clock an hour behind)', -3600_000]] : []) {
    // 4b. Sam has sent an invitation and chosen a video: whoever opens the link reads that it waits for them.
    const room = `wait${Math.random().toString(36).slice(2, 7)}`;
    const sam = await plain(room, 'Sam');
    sam.send({ t: 'expect' });
    sam.send({ t: 'load', media: { kind: 'html5', url: FILM } });
    check(await until(async () => sam.state?.hold?.why === 'friend' && sam.state.paused, 5000), `the video waits for the friend${clock}`, sam.state);
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    if (shift) await ctx.addInitScript(pageClock, shift);
    await ctx.addInitScript(() => {
      localStorage.setItem('lang', 'en');
      // Every text the numbers over the video ever show, also one that is there for a moment only.
      globalThis.counted = [];
      new MutationObserver(() => {
        const n = document.querySelector('.countdown-n');
        if (n) globalThis.counted.push(n.textContent);
      }).observe(document, { childList: true, subtree: true });
    });
    const page = await ctx.newPage();
    await page.goto(`${SITE}/r/${room}?debug=1`);
    const says = () => page.evaluate(() => document.querySelector('#join-playing')?.textContent ?? '');
    check(await until(async () => /starts when you are in/i.test(await says()), 10000), `the join screen says that the video starts when I am in${clock}`, await says());
    if (process.env.SHOTS && !shift) await page.screenshot({ path: `${process.env.SHOTS}/room-hold-join.png` });
    await page.fill('#name', 'Alex');
    await page.keyboard.press('Enter');
    check(await until(async () => sam.state && !sam.state.paused && sam.state.updatedAt > Date.now(), 10000), `the friend is in: the video is about to start${clock}`, sam.state);
    // Sam's phone never says that it has loaded: the friend sees "…" from the first moment, then 3-2-1 all the same.
    check(await until(() => page.evaluate(() => document.querySelector('.countdown-n')?.textContent === '…'), 3000), `the friend sees at once that it is about to start${clock}`);
    check(await until(() => page.evaluate(() => /^[321]$/.test(document.querySelector('.countdown-n')?.textContent ?? '')), 9000), `the friend sees 3-2-1${clock}`);
    const counted = await page.evaluate(() => globalThis.counted);
    check(counted.every((n) => /^[321]$/.test(n) || !/\d/.test(n)), `...and never another number${clock}`, counted);
    // The video runs: coming back into the middle of it counts nothing, not even for a moment.
    await until(async () => sam.state.updatedAt < Date.now() - 1500, 9000);
    await page.goto(`${SITE}/r/${room}?debug=1#back`);
    await page.waitForFunction(() => document.querySelector('.status')?.dataset.status === 'open', null, { timeout: 20000 }).catch(() => {});
    // wait-ok: the first answers about the time (up to 1.2 s after the door opened) must have come.
    await wait(1800);
    const late = await page.evaluate(() => globalThis.counted);
    check(late.length === 0, `coming into a running video counts nothing${clock}`, late);
    sam.close();
    await ctx.close();
  }
  for (const [size, options] of SIZES.filter(([s]) => !process.env.SIZE || process.env.SIZE === s)) {
    // 1. "▶ Continue".
    const room = `idle${Math.random().toString(36).slice(2, 7)}`;
    const sam = await plain(room, 'Sam');
    sam.send({ t: 'load', media: { kind: 'html5', url: FILM } });
    const alex = await person(browser, room, options);
    const page = alex.page;
    await until(() => page.evaluate(() => !!document.querySelector('#player video')), 15000);
    await page.evaluate(() => document.querySelector('#player video')?.play().catch(() => {}));
    await until(async () => !sam.state?.paused, 8000);
    // wait-ok: a few seconds of playing, so the pause lands somewhere past 0:00.
    await wait(2500);
    const idle = json(await lab(page, 'room.idle'));
    check(idle.paused && idle.idle, `${size}: the room paused itself as if everyone had left (marked idle)`, idle);
    const shown = await until(() => page.evaluate(() => !!document.getElementById('frame-idle')?.getClientRects().length), 5000);
    const card = await page.evaluate(() => {
      const c = document.getElementById('frame-idle');
      const b = document.getElementById('frame-idle-btn');
      const r = b?.getBoundingClientRect();
      const top = r ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
      const dock = document.getElementById('fs-dock').getBoundingClientRect();
      const box = c?.getBoundingClientRect();
      return { text: c?.textContent ?? '', reachable: !!b && b.contains(top), clearOfRail: !!box && box.right <= dock.left + 1, height: r ? Math.round(r.height) : 0 };
    });
    check(shown && /Continue/.test(card.text) && card.reachable && card.clearOfRail && card.height >= 44, `${size}: "▶ Continue" shows in the frame, on top, beside the rail, a 44 px button`, card);
    const f1 = await frameState(page);
    check(f1.player && f1.owner === 'video' && f1.room.paused, `${size}: the paused video is loaded in the frame behind it`, f1);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/room-idle-continue-${size}.png` });
    await page.click('#frame-idle-btn');
    check(await until(async () => sam.state && !sam.state.paused && !sam.state.idle, 5000), `${size}: Continue plays it for everyone (Sam sees it play, the idle mark gone)`, sam.state);
    check(await until(() => page.evaluate(() => !document.getElementById('frame-idle')), 5000), `${size}: the card goes`);
    check(Math.abs(sam.state.position - idle.position) < 2, `${size}: it plays on from where it paused (${idle.position} s)`, sam.state);

    // 4a. Sam says why the room stands still; Alex goes on: 3-2-1 for both.
    sam.send({ t: 'hold', why: 'tea' });
    const cardWords = () => page.evaluate(() => document.getElementById('frame-idle')?.textContent ?? '');
    check(await until(async () => /Sam is making tea/.test(await cardWords()) && /Go on/.test(await cardWords()), 5000), `${size}: a pause with a reason: "Sam is making tea · Go on" in the frame`, await cardWords());
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/room-hold-tea-${size}.png` });
    await page.click('#frame-idle-btn');
    check(await until(() => page.evaluate(() => /^[321]$/.test(document.querySelector('.countdown-n')?.textContent ?? '') && !document.getElementById('frame-idle')), 3000), `${size}: "Go on" counts 3-2-1, the card is gone`);
    check(sam.state && !sam.state.paused && !sam.state.hold && sam.state.updatedAt > Date.now(), `${size}: the start lies ahead for Sam too`, sam.state);
    await until(async () => sam.state.updatedAt < Date.now(), 5000);
    const mine = json(await lab(page, 'room.hold', 'door'));
    check(mine.paused && mine.why === 'door' && /I.m back/.test(mine.says ?? ''), `${size}: Test Lab "room.hold": my own reason reads "I'm back"`, mine);
    const goes = json(await lab(page, 'room.hold', 'go'));
    check(!goes.paused && goes.why === null && goes.says === null && /^[321]$/.test(goes.counting ?? ''), `${size}: Test Lab "room.hold go": 3-2-1`, goes);
    await until(async () => sam.state.updatedAt < Date.now(), 5000);

    // 2. Alex goes away; the room's place runs 12 hours past the end (as a room left playing did); Alex opens it again
    //    with a fresh player: nothing queued, so the room empties.
    const open = async () => {
      await page.goto(`${SITE}/r/${room}?debug=1#back`);
      await page.waitForFunction(() => document.querySelector('.status')?.dataset.status === 'open', null, { timeout: 20000 });
    };
    await page.goto(`${SITE}/privacy.html`);
    sam.send({ t: 'lab', op: 'idle-past' });
    await until(async () => sam.state && sam.state.position > 40000, 5000);
    await open();
    check(await until(async () => sam.state && sam.state.item === null, 15000), `${size}: opening a room whose place is past the video's end empties it (nothing queued)`, sam.state);
    check(await until(() => page.evaluate(() => !document.getElementById('empty').hidden), 5000), `${size}: the start view shows, not a dead player`);
    await open();
    check(await until(() => page.evaluate(() => !document.getElementById('empty').hidden && !document.querySelector('#player video')), 5000), `${size}: after a reload it is the same empty room`);

    // 3. The same with something queued: the next one plays.
    sam.send({ t: 'load', media: { kind: 'html5', url: FILM } });
    await until(async () => sam.state?.item?.media.kind === 'html5', 5000);
    sam.send({ t: 'enqueue', media: { kind: 'youtube', id: 'dQw4w9WgXcQ' } });
    // wait-ok: the queue reaches the server before the jump.
    await wait(500);
    await page.goto(`${SITE}/privacy.html`);
    sam.send({ t: 'lab', op: 'idle-past' });
    await until(async () => sam.state && sam.state.position > 40000, 5000);
    await open();
    check(await until(async () => sam.state?.item?.media.kind === 'youtube' && !sam.state.paused, 12000), `${size}: a place past the end with something queued: the next video plays`, sam.state);
    check(alex.errors.length === 0, `${size}: no page errors`, alex.errors);
    sam.close();
    await alex.ctx.close();
  }
  await browser.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : '\n✓ An empty room comes back paused with Continue, never as a dead video');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
