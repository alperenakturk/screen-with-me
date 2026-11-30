// Card QA5: room leftovers from the fifth hand-test round, through the real site.
//   (2) The end-of-film offer ("The film is over — rate it together?") goes when the room moves on, also for a host whose
//       frame is away on "Join in?" (Test Lab `rate.filmEnded`, `film.rate.state`, `frame.close`).
//   (3) The host's frame is empty (the video closed, as after a table closed) and they press "Start now" on a new link:
//       the video they started plays for them at once, with no "The room is watching … Join in?" (Test Lab
//       `frame.state`).
// (1) is in scripts/harness/fs-messages (the fullscreen messages' font), (4) in sync-engine.test.ts (a late seek).
//
//   npm run build && (cd apps/server && npx wrangler dev --port 8787), scripts/ci-test-video.sh, then:
//   node scripts/harness/qa5/run.cjs [http://localhost:8787] [http://localhost:5300/video.webm]
const { chromium } = require('playwright');

const SITE = process.argv[2] || 'http://localhost:8787';
const VIDEO = process.argv[3] || 'http://localhost:5300/video.webm';
let failed = 0;
const check = (ok, label, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${detail === undefined ? '' : ` → ${JSON.stringify(detail)}`}`);
};
const lab = async (page, id) => (await page.evaluate(async (c) => (await window.__swmLab.run(c)).text, id)).replace(/^▶ /, '');
const labJson = async (page, id) => JSON.parse(await lab(page, id));
const roomId = (tag) => `${tag}${Math.random().toString(36).slice(2, 8)}`;

async function open(browser, room, name) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript((n) => {
    try {
      for (const [k, v] of Object.entries({ name: n, avatar: 'wizard', lang: 'en', 'opt:autoInvite': '0', tipsSeen: '1', 'opt:voiceCheck': 'skip' })) localStorage.setItem(k, v);
    } catch {}
  }, name);
  await page.goto(`${SITE}/r/${room}?debug=1`);
  await page.waitForSelector('#name:visible, .room:visible', { timeout: 20000 });
  if (await page.locator('#name').isVisible().catch(() => false)) {
    await page.fill('#name', name);
    await page.click('#name-form button.primary');
  }
  await page.waitForSelector('.room');
  await page.waitForFunction(() => document.documentElement.dataset.swmJoined === '1', null, { timeout: 15000 });
  await page.waitForFunction(() => !!window.__swmLab, null, { timeout: 15000 });
  return { ctx: context, page, errors };
}

/** Pastes a link and presses "Start now" (the media form's load button). */
async function startNow(page, link) {
  await page.fill('#media-input', link);
  await page.click('#media-form button[value="load"]');
}

const itemOf = async (page) => (await labJson(page, 'frame.state')).item;
/** Reads a Test Lab command until `pred` holds (or the time is up) and returns the last answer. */
async function waitLab(page, id, pred, ms = 10000) {
  const end = Date.now() + ms;
  let last = null;
  while (Date.now() < end) {
    last = await labJson(page, id).catch(() => null);
    if (last && pred(last)) return last;
    await page.waitForTimeout(150); // wait-ok: polling a Test Lab answer
  }
  return last;
}

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });

  // (2) The offer goes when the room moves on, while the host's frame is away.
  {
    const room = roomId('qrate');
    const alex = await open(browser, room, 'Alex');
    const sam = await open(browser, room, 'Sam');
    await startNow(alex.page, `${VIDEO}?film=1`);
    await alex.page.waitForFunction(() => !!document.querySelector('#player video'), null, { timeout: 20000 });
    const first = await itemOf(alex.page);
    await lab(alex.page, 'frame.close');
    await alex.page.waitForFunction(() => !document.getElementById('frame-join')?.hidden, null, { timeout: 8000 });
    check(await lab(alex.page, 'rate.filmEnded') === 'offered', '(2) the host is offered the rating (lab)');
    await alex.page.waitForSelector('.fr-offer', { timeout: 8000 });
    check((await labJson(alex.page, 'film.rate.state')).offer === true, '(2) the offer shows under "Join in?"');
    // Sam starts the next video: the room moved on.
    await startNow(sam.page, `${VIDEO}?next=1`);
    await waitLab(alex.page, 'frame.state', (f) => f.item !== first);
    const after = await labJson(alex.page, 'film.rate.state');
    check(after.offer === false && !(await alex.page.$('.fr-offer')), '(2) the old offer is gone once the room moved on', after);
    const frame = await labJson(alex.page, 'frame.state');
    check(frame.prompt === true, '(2) Alex (away) is still asked to join the new video', frame);
    check(!alex.errors.length && !sam.errors.length, '(2) no page errors', [...alex.errors, ...sam.errors]);
    await alex.ctx.close();
    await sam.ctx.close();
  }

  // (3) "Start now" from an empty frame plays the new video for the one who started it.
  {
    const room = roomId('qstart');
    const alex = await open(browser, room, 'Alex');
    const sam = await open(browser, room, 'Sam');
    await startNow(alex.page, `${VIDEO}?a=1`);
    await alex.page.waitForFunction(() => !!document.querySelector('#player video'), null, { timeout: 20000 });
    await lab(alex.page, 'frame.close');
    await alex.page.waitForFunction(() => !document.getElementById('frame-join')?.hidden, null, { timeout: 8000 });
    const before = await labJson(alex.page, 'frame.state');
    check(before.owner === 'none' && before.prompt === true, '(3) the frame is empty, "Join in?" shows', before);
    await startNow(alex.page, `${VIDEO}?b=1`);
    const now = await waitLab(alex.page, 'frame.state', (f) => f.item !== before.item && f.player, 15000);
    check(now.owner === 'video' && now.player === true && now.prompt === false, '(3) the video I started plays for me, no "Join in?"', now);
    const src = await alex.page.evaluate(() => document.querySelector('#player video')?.getAttribute('src') ?? '');
    check(/b=1/.test(src), '(3) it is the new video', src);
    // Sam never closed anything: the new video simply plays there too.
    const samFrame = await labJson(sam.page, 'frame.state');
    check(samFrame.owner === 'video' && samFrame.prompt === false, '(3) Sam watches it as before', samFrame);
    // Someone else starting a video while my frame is empty still asks me (only my own start joins by itself).
    await lab(alex.page, 'frame.close');
    await alex.page.waitForFunction(() => !document.getElementById('frame-join')?.hidden, null, { timeout: 8000 });
    const was = await itemOf(alex.page);
    await startNow(sam.page, `${VIDEO}?c=1`);
    const other = await waitLab(alex.page, 'frame.state', (f) => f.item !== was);
    check(other.owner === 'none' && other.prompt === true, "(3) a friend's new video still asks me to join", other);
    check(!alex.errors.length && !sam.errors.length, '(3) no page errors', [...alex.errors, ...sam.errors]);
    await alex.ctx.close();
    await sam.ctx.close();
  }

  await browser.close();
  console.log(failed ? `\n✗ ${failed} check(s) failed` : '\n✓ QA5 room leftovers: harness passed');
  process.exit(failed ? 1 : 0);
})();
