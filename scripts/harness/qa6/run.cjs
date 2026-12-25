// Card QA6: findings of the sixth local hand-test round, through the real site.
//   (1) A video file played to its end with nothing queued: everyone gets "Video ended" ("Nothing else in the queue",
//       "↻ Watch again"), and nobody is said to have paused (the room stopped by itself). "Watch again" plays it from
//       0:00 for everyone and the card goes.
//   (3) A saved room: a video that played to its end opens from the start next time (it used to reopen on its last
//       frame); one left within its last minute starts over too.
//   (4) Two tabs of the same browser are one person: the home page's "N inside" and the film rating's people.
//   (5) A private chat follows the friend's new name (Test Lab `friends.rename`, `chat.private`).
// (2), SoundCloud's own noise while it settles, is in sync-engine.test.ts (the widget cannot load in CI).
//
//   npm run build && (cd apps/server && npx wrangler dev --port 8787 --var SWM_LAB_SERVER:1), scripts/ci-test-video.sh,
//   then: node scripts/harness/qa6/run.cjs [http://localhost:8787] [http://localhost:5300/video.webm]
const { chromium } = require('playwright');

const SITE = process.argv[2] || 'http://localhost:8787';
const VIDEO = process.argv[3] || 'http://localhost:5300/video.webm';
let failed = 0;
const check = (ok, label, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${detail === undefined ? '' : ` → ${JSON.stringify(detail)}`}`);
};
const lab = async (page, id, arg) => (await page.evaluate(async ([c, a]) => (await window.__swmLab.run(c, a)).text, [id, arg])).replace(/^▶ /, '');
const roomId = (tag) => `${tag}${Math.random().toString(36).slice(2, 8)}`;

async function context(browser, name) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await ctx.addInitScript((n) => {
    try {
      for (const [k, v] of Object.entries({ name: n, avatar: 'wizard', lang: 'en', 'opt:autoInvite': '0', tipsSeen: '1', 'opt:voiceCheck': 'skip', 'opt:chatEvents': '1' })) localStorage.setItem(k, v);
    } catch {}
  }, name);
  return ctx;
}

async function open(ctx, room, name) {
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${SITE}/r/${room}?debug=1`);
  await page.waitForSelector('#name:visible, .room:visible', { timeout: 20000 });
  if (await page.locator('#name').isVisible().catch(() => false)) {
    await page.fill('#name', name);
    await page.click('#name-form button.primary');
  }
  await page.waitForSelector('.room');
  await page.waitForFunction(() => document.documentElement.dataset.swmJoined === '1', null, { timeout: 15000 });
  await page.waitForFunction(() => !!window.__swmLab, null, { timeout: 15000 });
  return { page, errors };
}

async function startNow(page, link) {
  await page.fill('#media-input', link);
  await page.click('#media-form button[value="load"]');
}
const videoAt = (page) => page.evaluate(() => {
  const v = document.querySelector('#player video');
  return v ? { t: v.currentTime, paused: v.paused, ended: v.ended, src: v.currentSrc } : null;
});
const playing = (page, src) =>
  page.waitForFunction((s) => {
    const v = document.querySelector('#player video');
    return !!v && !v.paused && v.currentTime > 0.3 && (!s || v.currentSrc.endsWith(s));
  }, src ?? null, { timeout: 20000 }).then(() => true).catch(() => false);
/** My own seek in the player (the room hears it as mine), once the start has settled (a seek in the first moment is
 * taken back by the room's start). */
async function seek(page, to) {
  await page.waitForTimeout(2000); // wait-ok: the room's start settles first
  await page.evaluate((t) => (document.querySelector('#player video').currentTime = t), to);
}
/** Lines of the side panel and the over-the-video notes that say someone paused. */
const pausedLines = (page) => page.evaluate(() => (document.body.innerText || '').split('\n').filter((t) => /\bpaused\b/i.test(t)));

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const alexCtx = await context(browser, 'Alex');
  const samCtx = await context(browser, 'Sam');

  // ---- (1) the end of a video with nothing queued ----
  {
    const room = roomId('qa6e');
    const alex = await open(alexCtx, room, 'Alex');
    const sam = await open(samCtx, room, 'Sam');
    await startNow(alex.page, VIDEO);
    check((await playing(alex.page)) && (await playing(sam.page)), '(1) the video plays for both');
    await seek(alex.page, 114);
    const ended = (p) => p.waitForSelector('.end-backdrop .end-empty', { timeout: 20000 }).then(() => true).catch(() => false);
    const [a, s] = await Promise.all([ended(alex.page), ended(sam.page)]);
    const card = await sam.page.evaluate(() => ({
      kicker: document.querySelector('.end-kicker')?.textContent,
      empty: document.querySelector('.end-empty')?.textContent,
      next: document.querySelector('.end-next')?.textContent,
    }));
    check(a && s && card.kicker === 'Video ended' && /Nothing else/.test(card.empty ?? '') && /Watch again/.test(card.next ?? ''), '(1) both get "Video ended · Nothing else in the queue · ↻ Watch again"', card);
    await alex.page.waitForTimeout(1500); // wait-ok: late activity lines would show now
    const lines = [...(await pausedLines(alex.page)), ...(await pausedLines(sam.page))];
    check(lines.length === 0, '(1) nobody is said to have paused (the room stopped by itself)', lines);
    const read = JSON.parse(await lab(alex.page, 'endcard.show'));
    check(read.open === 'last', '(1) Test Lab endcard.show reads the end-of-queue card', read);
    await sam.page.click('.end-next');
    const again = (await playing(alex.page)) && (await playing(sam.page));
    const at = await videoAt(alex.page);
    const gone = await alex.page.waitForFunction(() => !document.querySelector('.end-backdrop'), null, { timeout: 8000 }).then(() => true).catch(() => false);
    check(again && at.t < 20 && gone, '(1) "↻ Watch again" plays it from the start for both, and the card goes', at);
    check(!alex.errors.length && !sam.errors.length, '(1) no page errors', [...alex.errors, ...sam.errors]);
    await alex.page.close();
    await sam.page.close();
  }

  // ---- (2) host mode, "auto next" off, something queued: only the host is asked to start it ----
  {
    const room = roomId('qa6h');
    const alex = await open(alexCtx, room, 'Alex');
    const sam = await open(samCtx, room, 'Sam');
    await startNow(alex.page, VIDEO);
    check((await playing(alex.page)) && (await playing(sam.page)), '(2) the video plays for both');
    await alex.page.fill('#media-input', `${VIDEO}?two`);
    await alex.page.click('#media-form button[value="enqueue"]');
    await sam.page.waitForFunction(() => /1/.test(document.getElementById('queue-count')?.textContent ?? ''), null, { timeout: 8000 });
    await alex.page.evaluate(() => { document.getElementById('opt-hostonly').click(); document.getElementById('opt-autonext').click(); });
    await sam.page.waitForFunction(() => { const o = document.getElementById('opt-autonext'); return o.disabled && !o.checked; }, null, { timeout: 5000 });
    await seek(alex.page, 114);
    const asked = await alex.page.waitForSelector('.end-backdrop .end-next', { timeout: 20000 }).then(() => true).catch(() => false);
    await sam.page.waitForFunction(() => document.querySelector('#player video')?.ended, null, { timeout: 8000 }).catch(() => {});
    await sam.page.waitForTimeout(1200); // wait-ok: the guest's card would be up by now
    const guest = await sam.page.evaluate(() => document.querySelector('.end-next')?.textContent ?? null);
    check(asked && guest === null, '(2) host mode: only the host gets "▶ Play next"', { asked, guest });
    await alex.page.click('.end-next');
    check((await playing(alex.page, '?two')) && (await playing(sam.page, '?two')), '(2) host mode: the host starts the next one for both');
    await alex.page.close();
    await sam.page.close();
  }

  // ---- (3) a saved room: a finished video opens from the start ----
  {
    const room = roomId('qa6s');
    const alex = await open(alexCtx, room, 'Alex');
    await alex.page.evaluate(() => {
      document.querySelector('#save-name').value = 'Film night';
      document.querySelector('#save-form').requestSubmit();
    });
    await alex.page.waitForFunction(() => /Film night/.test(document.title), null, { timeout: 10000 }).catch(() => {});
    const A = `${VIDEO}?film`;
    const B = `${VIDEO}?other`;
    await startNow(alex.page, A);
    await playing(alex.page, '?film');
    await seek(alex.page, 116);
    check(await alex.page.waitForSelector('.end-backdrop .end-empty', { timeout: 20000 }).then(() => true).catch(() => false), '(3) the saved room\'s video plays to its end');
    await alex.page.keyboard.press('Escape');
    await startNow(alex.page, B);
    await playing(alex.page, '?other');
    await startNow(alex.page, A);
    await playing(alex.page, '?film');
    await alex.page.waitForTimeout(1500); // wait-ok: a resume would have moved it by now
    const first = await videoAt(alex.page);
    const resumed = await alex.page.evaluate(() => /Resumed where you left off/.test(document.querySelector('.side')?.textContent ?? ''));
    check(first.t < 15 && !resumed, '(3) a saved room opens a video that played to its end from the start', { ...first, resumed });

    // Left within its last minute (stopped in the credits): starts over once the player knows its length.
    await seek(alex.page, 100);
    await alex.page.waitForTimeout(800); // wait-ok: the seek reaches the room
    await alex.page.evaluate(() => document.querySelector('#player video').pause());
    await alex.page.waitForTimeout(800); // wait-ok: the pause reaches the room (so "Start now" asks nothing)
    await startNow(alex.page, B);
    await playing(alex.page, '?other');
    await startNow(alex.page, A);
    await playing(alex.page, '?film');
    const near = await alex.page
      .waitForFunction(() => (document.querySelector('#player video')?.currentTime ?? 99) < 15, null, { timeout: 10000 })
      .then(() => true)
      .catch(() => false);
    check(near, '(3) one left within its last minute starts over too', await videoAt(alex.page));
    await alex.page.close();
  }

  // ---- (4) two tabs of one browser are one person ----
  {
    const room = roomId('qa6p');
    const alex = await open(alexCtx, room, 'Alex');
    const alex2 = await open(alexCtx, room, 'Alex');
    const sam = await open(samCtx, room, 'Sam');
    const info = await alex.page.evaluate(async (r) => (await fetch(`/api/rooms/${r}/info`)).json(), room);
    check(info.online === 2, '(4) the home page counts 2 people inside (Alex has two tabs)', info);
    // Alex (the first in the room) starts the poll; asked again until it reaches Sam (the host is known a moment
    // after joining). Read on Sam's side: the poll the room sent everyone.
    let asked = '';
    let people = null;
    for (let i = 0; i < 10 && !people; i++) {
      asked = await lab(alex.page, 'film.rate');
      people = await sam.page
        .waitForFunction(() => window.__swmLab.run('film.rate.state').then((r) => JSON.parse(r.text.replace(/^▶ /, '')).people).then((p) => (p.length ? p : null)), null, { timeout: 1500 })
        .then((h) => h.jsonValue())
        .catch(() => null);
    }
    check(Array.isArray(people) && people.length === 2 && people.filter((n) => n === 'Alex').length === 1, '(4) the film rating lists each person once', { asked, people });
    for (const p of [alex, alex2, sam]) await p.page.close();
  }

  // ---- (5) a private chat follows a rename ----
  {
    const room = roomId('qa6m');
    const alex = await open(alexCtx, room, 'Alex');
    await lab(alex.page, 'friends.add');
    await alex.page.waitForFunction(() => document.querySelectorAll('.people-list li, .member').length > 0, null, { timeout: 10000 }).catch(() => {});
    await alex.page.waitForTimeout(1500); // wait-ok: the fake friend joins
    const before = JSON.parse(await lab(alex.page, 'chat.private', '1'));
    const renamed = await lab(alex.page, 'friends.rename', '1 Robin');
    await alex.page.waitForTimeout(1500); // wait-ok: the room tells everyone the new name
    const after = JSON.parse(await lab(alex.page, 'chat.private'));
    check(!!before && after?.name === renamed && after.placeholder.includes('Robin') && (after.bar ?? '').includes('Robin'), '(5) the private chat bar and box say the new name', { before, after });
    await alex.page.close();
  }

  await browser.close();
  console.log(failed ? `\n✗ ${failed} check(s) failed` : '\n✓ QA6 fixes hold');
  process.exit(failed ? 1 : 0);
})();
