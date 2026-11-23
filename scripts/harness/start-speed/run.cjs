// Card VS2: how fast the next Short starts (and a first video), step by step, alone and with two people.
// YouTube's player is the test stand-in (fake-youtube.cjs) with real-world delays: the player takes `readyMs` to
// build, switching to another video takes `cueMs` (YouTube fetches its details), and a play from an unbuffered spot
// buffers `bufferMs`. Each tab reads Test Lab `video.startTiming`: ms from the press (this tab) or the room's message
// to `state`, `ready`, `attach`, `primed`, `go`, `play` and the first moving `frame`.
//   npm run build && (cd apps/server && npx wrangler dev --port 8787)
//   NODE_PATH=$(npm root -g) node scripts/harness/start-speed/run.cjs [http://localhost:8787] [--report]
const { fakeYouTube } = require('../fake-youtube.cjs');
const { chromium } = require('playwright');

const SITE = process.argv.slice(2).find((a) => !a.startsWith('--')) || 'http://localhost:8787';
const REPORT = process.argv.includes('--report');
const IDS = ['aqz-KE-bpKQ', 'dQw4w9WgXcQ', 'M7lc1UVf-VE', 'ScMzIvxBSi4', 'jNQXAC9IVRw', 'kJQP7kiw5Fk'];
const LIST = IDS.map((id) => `https://www.youtube.com/shorts/${id}`).join('\n');
const REAL = { readyMs: 900, cueMs: 400, bufferMs: 900, aheadS: 20 };
let fails = 0;
const check = (ok, label, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${extra ? ` → ${extra}` : ''}`);
  if (!ok) fails++;
};

async function person(browser, room, name, delays) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await fakeYouTube(ctx, { duration: 40, ...delays });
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
  return { ctx, page, name };
}

const timing = async (page) => JSON.parse(((await page.evaluate(async () => (await window.__swmLab.run('video.startTiming')).text)) || '{}').replace(/^[^{]*/, ''));
const playing = async (page) => page.evaluate(() => (window.__swmLab.run('shorts.slide').then((r) => JSON.parse(r.text.replace(/^[^{]*/, '')).playing)));

/** The finished timeline of a video other than `before` (waits for the room's next video and its first frame). */
async function frameOf(page, before = null, ms = 12000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const t = await timing(page);
    const last = t.last?.[t.last.length - 1];
    if (last && !t.now && last.item !== before && last.marks?.frame !== undefined) return last;
    await page.waitForTimeout(80);
  }
  return (await timing(page)).now;
}

const median = (xs) => {
  const s = xs.filter((x) => typeof x === 'number').sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : null;
};

/** Plays the Shorts list, then presses "next" `moves` times; returns each tab's timelines and the start spread. */
async function shorts(browser, label, delaysFor, people, moves = 4) {
  const room = `sp${Math.random().toString(36).slice(2, 8)}`;
  const tabs = [];
  for (const [i, name] of ['Alex', 'Sam'].slice(0, people).entries()) tabs.push(await person(browser, room, name, delaysFor(i)));
  const [alex] = tabs;
  await alex.page.fill('#media-input', LIST);
  await alex.page.click('#media-form button[value=load]');
  for (const t of tabs) await t.page.waitForFunction(() => document.documentElement.classList.contains('shorts-view'), null, { timeout: 15000 });
  for (const t of tabs) await frameOf(t.page);
  await alex.page.waitForTimeout(1500);
  const rows = [];
  for (let m = 0; m < moves; m++) {
    const before = await Promise.all(tabs.map(async (t) => (await timing(t.page)).last?.slice(-1)[0]?.item ?? null));
    await alex.page.click('#shorts-next');
    const lines = [];
    for (const [i, t] of tabs.entries()) lines.push({ who: t.name, ...(await frameOf(t.page, before[i])) });
    // How far apart the two started (where each player stood once both play).
    await alex.page.waitForTimeout(1200);
    const times = await Promise.all(tabs.map((t) => t.page.evaluate(() => window.__swmLab.run('shorts.state').then((r) => r.text))));
    rows.push({ lines, times });
    await alex.page.waitForTimeout(800);
  }
  const spares = [];
  for (const t of tabs) spares.push((await timing(t.page)).spare);
  for (const t of tabs) await t.ctx.close();
  const frames = rows.map((r) => r.lines[0]?.marks?.frame);
  const med = median(frames);
  console.log(`  ${label}: Alex press → first frame per move ${JSON.stringify(frames)} ms (median ${med})`);
  if (REPORT) for (const r of rows) for (const l of r.lines) console.log(`     ${l.who}: ${JSON.stringify(l.marks)} plays ${l.plays} seeks ${l.seeks} startAt ${l.startAt}`);
  console.log(`     spare players: ${JSON.stringify(spares)}`);
  return { rows, med, spares };
}

(async () => {
  const browser = await chromium.launch();
  const used = (r, i = 0) => r.spares[i]?.used ?? 0;
  const alone = await shorts(browser, 'Shorts alone, instant player', () => ({}), 1);
  check(alone.med !== null && alone.med <= 700, 'Shorts alone, instant player: next Short starts within 0.7 s', `${alone.med} ms`);
  // Card VS2: the next Short waits cued in the spare player, so a move only waits for YouTube's buffer (not the cue).
  const real = await shorts(browser, 'Shorts alone, real-world delays', () => REAL, 1);
  check(used(real) >= 3, 'Shorts alone: the spare player (already cued) took at least 3 of the 4 moves', JSON.stringify(real.spares));
  check(real.med !== null && real.med <= REAL.bufferMs + 500, 'Shorts alone, real-world delays: within the buffer time + 0.5 s (no cue wait)', `${real.med} ms`);
  const two = await shorts(browser, 'Shorts, two people, real-world delays', () => REAL, 2);
  check(used(two, 0) >= 3 && used(two, 1) >= 3, 'Shorts, two people: both took the spare player', JSON.stringify(two.spares));
  check(two.med !== null && two.med <= REAL.bufferMs + 650, 'Shorts, two people: within the buffer time + 0.65 s (the start margin)', `${two.med} ms`);
  const slow = await shorts(browser, 'Shorts, two people, Sam buffers slowly (2.5 s)', (i) => (i ? { ...REAL, bufferMs: 2500 } : REAL), 2);
  check(slow.med !== null && slow.med <= 2000, 'Shorts, a slow friend does not hold Alex past the lead-in cap (1.5 s)', `${slow.med} ms`);
  await browser.close();
  console.log(fails ? `${fails} FAILED` : 'all ok');
  process.exit(fails ? 1 : 0);
})();
