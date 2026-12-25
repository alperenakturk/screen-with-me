// Card SHW1: Shorts move like Reels. Two people in the Shorts view on a computer: one trackpad-like wheel gesture over
// the video (a burst with a long tail, YouTube's frame is another site) moves exactly one Short for both; a single
// wheel notch beside the video moves one more; ↓ moves one more; the old Short's picture slides out (Test Lab
// `shorts.slide`); with reduce motion there is no slide. YouTube's player is the test stand-in (fake-youtube.cjs).
//   npm run build && (cd apps/server && npx wrangler dev --port 8787)
//   NODE_PATH=$(npm root -g) node scripts/harness/shorts-slide/run.cjs [http://localhost:8787] [out-dir]
const { fakeYouTube } = require('../fake-youtube.cjs');
const { chromium, devices } = require('playwright');
const { phoneReady } = require('../phone-ready.cjs');

const SITE = process.argv[2] || 'http://localhost:8787';
const OUT = process.argv[3] || require('os').tmpdir();
const IDS = ['aqz-KE-bpKQ', 'dQw4w9WgXcQ', 'M7lc1UVf-VE', 'ScMzIvxBSi4', 'jNQXAC9IVRw', 'kJQP7kiw5Fk'];
const LIST = IDS.map((id) => `https://www.youtube.com/shorts/${id}`).join('\n');
let fails = 0;
const check = (ok, label, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${extra ? ` → ${extra}` : ''}`);
  if (!ok) fails++;
};

async function person(browser, room, name, reduced, phone = false) {
  const ctx = await browser.newContext({ ...(phone ? devices['Pixel 7'] : { viewport: { width: 1366, height: 768 } }), reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await fakeYouTube(ctx);
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('tipsSeen', '1');
      localStorage.setItem('lang', 'en');
      localStorage.setItem('opt:autoInvite', '0');
    } catch {}
  });
  const page = await ctx.newPage();
  await page.goto(`${SITE}/r/${room}?debug=1`);
  await page.fill('#name', name);
  await page.click('#name-form button.primary');
  await page.waitForSelector('.room');
  await page.waitForFunction(() => !!window.__swmLab, null, { timeout: 10000 });
  return { ctx, page };
}

const lab = async (page) => JSON.parse(((await page.evaluate(async () => (await window.__swmLab.run('shorts.slide')).text)) || '{}').replace(/^[^{]*/, ''));
/** Which Short each tab plays, by its place in the list (-1 = none). */
const where = async (tabs) => Promise.all(tabs.map(async (t) => IDS.indexOf((await lab(t.page)).playing)));
async function settle(tabs, want, ms = 6000) {
  const end = Date.now() + ms;
  let at = await where(tabs);
  while (Date.now() < end && !at.every((i) => i === want)) {
    await tabs[0].page.waitForTimeout(150);
    at = await where(tabs);
  }
  return at;
}

/** Steps further apart than this may be two gestures for the page (GESTURE_GAP_MS, 220 ms, in ui/shorts-motion.ts). */
const UNBROKEN_MS = 200;
/**
 * One trackpad flick over Alex's video: `deltas` one after the other, then wait until its steps have stopped arriving and
 * the slide is over. The page's own clock says whether it was one flick: a busy runner that stops in the middle (CI,
 * 25 Dec 2026: Short 2 → 0) sends two gestures, and two Shorts are then right. Such a flick proves nothing: back to the
 * Short it started from, and again. An unbroken flick has to move exactly one, whatever the runner's speed. `slid`: the
 * first try's slide (a Short already seen comes in from above, so a repeat slides the other way).
 */
async function flick(tabs, deltas, want) {
  const { page } = tabs[0];
  const from = (await where(tabs))[0];
  const video = await page.locator('.player-wrap').boundingBox();
  let slid = null;
  for (let n = 1; ; n++) {
    await page.evaluate(() => {
      window.__steps = [];
      if (window.__stepsHeard) return;
      window.__stepsHeard = true;
      // Before the page's own listener, which puts the catcher back to its middle at once.
      document.addEventListener('scroll', (e) => {
        const p = e.target;
        if (p.id === 'player' && p.scrollTop !== Math.round((p.scrollHeight - p.clientHeight) / 2)) window.__steps.push(performance.now());
      }, { capture: true, passive: true });
    });
    const moves = (await lab(page)).moves;
    await page.mouse.move(video.x + video.width / 2, video.y + video.height / 2);
    for (const d of deltas) {
      await page.mouse.wheel(0, d);
      await page.waitForTimeout(16);
    }
    await page.waitForFunction(() => window.__steps.length > 0 && performance.now() - window.__steps.at(-1) > 600 && !document.querySelector('.short-ghost, .swipe-up, .swipe-down'), null, { timeout: 15000 });
    const pause = Math.round(await page.evaluate(() => Math.max(0, ...window.__steps.slice(1).map((t, i) => t - window.__steps[i]))));
    const at = await settle(tabs, want);
    const slide = await lab(page);
    slid ??= slide.last;
    if (pause <= UNBROKEN_MS || n === 5) return { at, moved: slide.moves - moves, slide, slid, pause };
    console.log(`     flick ${n} stopped for ${pause} ms in the middle (a busy computer), so it was two gestures: again`);
    await page.mouse.click(5, 300);
    for (let i = at[0]; i !== from; i = (await where(tabs))[0]) {
      await page.keyboard.press(i < from ? 'ArrowDown' : 'ArrowUp');
      await settle(tabs, i < from ? i + 1 : i - 1);
    }
  }
}

async function scenario(browser, reduced) {
  const room = `ss${Math.random().toString(36).slice(2, 8)}`;
  const tabs = [await person(browser, room, 'Alex', reduced), await person(browser, room, 'Sam', reduced)];
  const [alex] = tabs;
  await alex.page.fill('#media-input', LIST);
  await alex.page.click('#media-form button[value=load]');
  for (const t of tabs) await t.page.waitForFunction(() => document.documentElement.classList.contains('shorts-view'), null, { timeout: 15000 });
  check((await settle(tabs, 0)).every((i) => i === 0), `${reduced ? 'reduce motion: ' : ''}both play the first Short`);
  await alex.page.waitForTimeout(1200);
  const label = reduced ? 'reduce motion: ' : '';

  // 1) A trackpad flick over the video: 30 steps 16 ms apart, big then a long small tail.
  const down = await flick(tabs, Array.from({ length: 30 }, (_, i) => (i < 6 ? 40 : 6)), 1);
  let at = down.at;
  check(at.every((i) => i === 1), `${label}one wheel gesture over the video = exactly one Short, for both`, `${JSON.stringify(at)}, longest pause ${down.pause} ms`);
  const { slide, slid } = down;
  check(down.moved === 1 && slide.gestures >= 1, `${label}shorts.slide counts one move for that gesture`, JSON.stringify(slide));
  if (!reduced) check(slid?.dir === 'up' && slid.ghost === true, 'the old Short slid out at the top while the new one came in', JSON.stringify(slid));
  else check(slid?.ghost === false, 'reduce motion: no slide', JSON.stringify(slid));
  const catcher = await alex.page.evaluate(() => {
    const p = document.getElementById('player');
    const slot = p.querySelector('.slot').getBoundingClientRect();
    const wrap = p.getBoundingClientRect();
    return { top: Math.round(slot.top - wrap.top), h: Math.round(slot.height - wrap.height), bar: p.offsetWidth - p.clientWidth };
  });
  check(Math.abs(catcher.top) <= 1 && Math.abs(catcher.h) <= 1 && catcher.bar === 0, `${label}the video sits back in its place, no scrollbar`, JSON.stringify(catcher));
  if (!reduced) await alex.page.screenshot({ path: `${OUT}/shorts-slide.png` });

  // 2) One mouse-wheel notch beside the video (Sam this time): one more, for both.
  const side = await tabs[1].page.locator('.player-wrap').boundingBox();
  await tabs[1].page.mouse.move(Math.max(5, side.x - 120), side.y + side.height / 2);
  await tabs[1].page.mouse.wheel(0, 100);
  at = await settle(tabs, 2);
  check(at.every((i) => i === 2), `${label}one wheel notch beside the video = one more Short, for both`, JSON.stringify(at));

  // 3) ↓ moves one more; ↑ goes back (the slide runs the other way).
  await alex.page.waitForTimeout(600);
  await alex.page.mouse.click(5, 300);
  await alex.page.keyboard.press('ArrowDown');
  at = await settle(tabs, 3);
  check(at.every((i) => i === 3), `${label}↓ = one more Short, for both`, JSON.stringify(at));
  await alex.page.waitForTimeout(600);
  await alex.page.keyboard.press('ArrowUp');
  at = await settle(tabs, 2);
  check(at.every((i) => i === 2), `${label}↑ = back one, for both`, JSON.stringify(at));
  if (!reduced) check((await lab(alex.page)).last?.dir === 'down', 'going back slides the other way', JSON.stringify((await lab(alex.page)).last));

  // 4) An upward flick over the video goes back one.
  await alex.page.waitForTimeout(600);
  const up = await flick(tabs, Array(12).fill(-30), 1);
  at = up.at;
  check(at.every((i) => i === 1) && up.moved === 1, `${label}an upward wheel gesture over the video = back one, for both`, `${JSON.stringify(at)}, longest pause ${up.pause} ms`);

  // 5) Host mode: ↓ is the host's. A guest gets the reason beside the buttons and nothing moves; the host goes on.
  if (!reduced) {
    const sam = tabs[1].page;
    await alex.page.evaluate(() => document.getElementById('opt-hostonly').click());
    await sam.waitForFunction(() => document.getElementById('opt-autonext').disabled, null, { timeout: 5000 });
    await sam.mouse.click(5, 300);
    await sam.keyboard.press('ArrowDown');
    const why = await sam.waitForSelector('.hint-bubble', { timeout: 3000 }).then((b) => b.textContent()).catch(() => null);
    await sam.waitForTimeout(800); // wait-ok: a move would have reached both by now
    at = await where(tabs);
    check(why === 'Only the host is in control' && at.every((i) => i === 1), 'host mode: a guest\'s ↓ moves nothing and says why', JSON.stringify({ why, at }));
    await alex.page.mouse.click(5, 300);
    await alex.page.keyboard.press('ArrowDown');
    at = await settle(tabs, 2);
    check(at.every((i) => i === 2), 'host mode: the host\'s ↓ = one more Short, for both', JSON.stringify(at));
  }
  for (const t of tabs) await t.ctx.close();
}

/** A phone: a finger swipe up = the next Short, once, for both, with the same slide. */
async function phone(browser) {
  const room = `sp${Math.random().toString(36).slice(2, 8)}`;
  const tabs = [await person(browser, room, 'Alex', false, true), await person(browser, room, 'Sam', false)];
  const [alex] = tabs;
  await phoneReady(alex.page);
  if (!(await alex.page.isVisible('#media-input'))) await alex.page.click('#ph-tab-search');
  await alex.page.fill('#media-input', LIST);
  await alex.page.click('#media-form button[value=load]');
  await alex.page.waitForFunction(() => document.documentElement.classList.contains('shorts-view'), null, { timeout: 15000 });
  check((await settle(tabs, 0)).every((i) => i === 0), 'phone: both play the first Short');
  await alex.page.waitForTimeout(1500);
  const box = await alex.page.locator('.player-wrap').boundingBox();
  // A finger swipe up starting just under the video, as touch events in the page (in this headless Chromium neither
  // CDP touches reach the page nor does a finger's scroll pass on from YouTube's frame, which fills a phone's width;
  // a real swipe on the video is the owner's hand test).
  await alex.page.evaluate(({ x, y }) => {
    const target = document.elementFromPoint(x, y);
    const at = (yy) => new Touch({ identifier: 1, target, clientX: x, clientY: yy });
    target.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [at(y)], changedTouches: [at(y)] }));
    target.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [], changedTouches: [at(y - 240)] }));
  }, { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height + 6) });
  await settle(tabs, 1);
  await alex.page.waitForTimeout(1200);
  const at = await where(tabs);
  check(at.every((i) => i === 1), 'phone: one finger swipe up = exactly one Short, for both', JSON.stringify(at));
  const slide = await lab(alex.page);
  check(slide.last?.dir === 'up' && slide.last.ghost === true, 'phone: the same slide', JSON.stringify(slide.last));
  for (const t of tabs) await t.ctx.close();
}

(async () => {
  const browser = await chromium.launch();
  await phone(browser);
  await scenario(browser, false);
  await scenario(browser, true);
  await browser.close();
  console.log(fails ? `${fails} FAILED` : 'all ok');
  process.exit(fails ? 1 : 0);
})();
