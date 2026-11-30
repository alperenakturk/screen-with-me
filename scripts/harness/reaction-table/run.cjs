// Card QA3 (2): flying room reactions keep clear of a table in the video's place (the owner read an emoji crossing the
// Quiz answers as another player's pick). Over a video file they still fly over the video; with a table in the
// video's place they rise beside it (the sender's face in the Together card or the rail's 😀), as on YouTube. Read
// through the Test Lab's `reactions.place`.
//
//   npm run dev (or wrangler dev), scripts/ci-test-video.sh, then:
//   node scripts/harness/reaction-table/run.cjs [site=http://localhost:5173] [video=http://localhost:5300/video.webm]
const { chromium } = require('playwright');

const SITE = process.argv[2] ?? 'http://localhost:5173';
const VIDEO = process.argv[3] ?? 'http://localhost:5300/video.webm';
let failed = 0;
const check = (cond, label, detail = '') => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${label}${!cond && detail ? ` → ${detail}` : ''}`);
  if (!cond) failed++;
};
async function until(fn, ms = 10000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await fn().catch(() => false)) return true;
    await new Promise((r) => setTimeout(r, 150)); // wait-ok: polling a page state
  }
  return false;
}

async function person(browser, room, name) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await ctx.addInitScript((n) => {
    for (const [k, v] of Object.entries({ lang: 'en', name: n, avatar: 'wizard', 'opt:autoInvite': '0', tipsSeen: '1', 'classics:xox:howSeen': '1' })) localStorage.setItem(k, v);
  }, name);
  const page = await ctx.newPage();
  await page.goto(`${SITE}/r/${room}?debug=1#back`);
  await page.waitForFunction(() => !!window.__swmLab && !!document.querySelector('#media-input') && document.querySelector('.status')?.dataset.status === 'open', null, { timeout: 20000 });
  return { ctx, page };
}
const lab = async (page, id, arg) => (await page.evaluate(([i, a]) => window.__swmLab.run(i, a), [id, arg]))?.text ?? '';
const place = async (page) => JSON.parse((await lab(page, 'reactions.place')).replace(/^\S+\s/, ''));
const react = (page) => page.evaluate(() => document.querySelector('.reaction-bar .reaction-btn, #reaction-bar button')?.click());

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const room = `rt${Math.random().toString(36).slice(2, 8)}`;
  const alex = await person(browser, room, 'Alex');
  const sam = await person(browser, room, 'Sam');
  const a = alex.page;
  await a.fill('#media-input', VIDEO);
  await a.press('#media-input', 'Enter');
  await until(() => a.evaluate(() => !!document.querySelector('#player video')), 15000);

  // Over a video file: the emoji flies over the video, as before.
  await react(sam.page);
  await until(async () => (await place(a)).last !== null, 5000);
  const film = await place(a);
  check(film.last && !film.last.beside && !film.tableInFrame, 'over a video file the emoji still flies over the video', JSON.stringify(film));

  // A table in Alex's video's place.
  await lab(a, 'games.open.classics');
  await until(() => a.evaluate(() => !document.getElementById('game-stage').hidden && !document.querySelector('#game-stage .game-fit > .game-stage-loading')), 12000);
  await a.evaluate(() => document.querySelector('#game-stage .htp:not([hidden]) .htp-skip')?.click());
  if (await a.evaluate(() => document.getElementById('game-stage').classList.contains('float'))) await a.evaluate(() => document.querySelector('#game-stage .game-mode')?.click());
  const inFrame = await until(async () => (await place(a)).tableInFrame, 6000);
  check(inFrame, "the table sits in Alex's video's place");
  if (process.env.SHOTS) await a.waitForTimeout(6000); // wait-ok: the start countdown ends first, only for SHOTS pictures
  for (let i = 0; i < 4; i++) await react(sam.page);
  await until(async () => (await place(a)).last?.table === true, 5000);
  // First look (QA1): SHOTS=<dir> keeps a picture of the emojis rising beside the table.
  if (process.env.SHOTS) {
    await a.waitForTimeout(500); // wait-ok: the emojis are mid-flight, only for SHOTS pictures
    await a.screenshot({ path: `${process.env.SHOTS}/reaction-beside-table.png` });
  }
  let over = false;
  for (let i = 0; i < 8; i++) {
    const s = await place(a);
    over ||= s.overTable;
    await a.waitForTimeout(150); // wait-ok: sampling the emojis while they fly
  }
  const table = await place(a);
  check(table.last?.beside === true && table.last.table, 'with a table in the video\'s place the emoji rises beside it', JSON.stringify(table));
  const floats = await a.evaluate(() => ({ stage: document.getElementById('game-stage').getBoundingClientRect().toJSON(), f: [...document.querySelectorAll('.r-float')].map((f) => ({ c: f.className, p: f.parentElement.className, r: f.getBoundingClientRect().toJSON() })) }));
  check(!over, 'no emoji crosses the table while it flies', JSON.stringify({ table, floats }));

  await alex.ctx.close();
  await sam.ctx.close();
  await browser.close();
  console.log(failed ? `\n✗ ${failed} check(s) failed` : '\n✓ reactions keep clear of a table: harness passed');
  process.exit(failed ? 1 : 0);
})();
