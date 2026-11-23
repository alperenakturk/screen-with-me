// Card VC2 part 2 (Planner: cameras looked soft in the frame / fullscreen with one or two cameras): what each friend
// gets of my camera follows the number of people and cameras. Rooms of 2, 4 and 6 people, everyone in voice with the
// camera on; Alex's Test Lab `cam.quality` must report for every friend the step for that count (2 → L0 640×480,
// 4 → L2 427×320, 6 → L3 320×240), the encoder must really send no more than that size and no more than the step's
// bitrate cap, and with two people the friend must receive a picture wider than the old 320 px. Prints each person's
// measured camera upload so the totals for 2, 4 and 6 can be compared with `cam-quality.test.ts`.
//
//   built site on wrangler dev:  node scripts/harness/cam-quality/run.cjs http://localhost:8787
const { chromium } = require('playwright');

const SITE = process.argv[2] || 'http://localhost:8787';
let fails = 0;
const check = (ok, label, extra) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && extra !== undefined ? ` → ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : ''}`);
  if (!ok) fails++;
};
const until = async (fn, ms = 20000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const v = await fn().catch(() => null);
    if (v) return v;
    await new Promise((r) => setTimeout(r, 250));
  }
  return null;
};
const NAMES = ['Alex', 'Sam', 'Jo', 'Kim', 'Lee', 'Max'];
const WANT = { 2: { level: 0, size: '640×480', cap: 900 }, 4: { level: 2, size: '427×320', cap: 400 }, 6: { level: 3, size: '320×240', cap: 280 } };

async function person(browser, room, name, lab) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, permissions: ['microphone', 'camera'] });
  await ctx.addInitScript(() => {
    if (!sessionStorage.getItem('lab:seeded')) {
      sessionStorage.setItem('lab:seeded', '1');
      Object.assign(localStorage, { lang: 'en', tipsSeen: '1', 'opt:autoInvite': '0', 'opt:ipNotice:voice': '1', 'opt:voiceCheck': 'skip' });
    }
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  if (lab) {
    await page.goto(`${SITE}/?debug=1`);
    await page.waitForFunction(() => sessionStorage.getItem('swm:debug') === '1', null, { timeout: 10000 });
  }
  await page.goto(`${SITE}/r/${room}`);
  await page.fill('#name', name);
  await page.click('#name-form button.primary');
  await page.waitForSelector('.room');
  await page.waitForFunction(() => document.documentElement.dataset.swmTransport === 'ws', null, { timeout: 15000 });
  if (lab) {
    await until(() => page.evaluate(() => !!document.querySelector('.debug-fab')));
    await page.evaluate(() => document.querySelector('.debug-fab').click());
    await until(() => page.evaluate(() => !!window.__swmLab));
    await page.evaluate(() => document.querySelector('.debug-fab').click());
  }
  await page.evaluate(() => document.getElementById('voice-join').click());
  await until(() => page.evaluate(() => !document.getElementById('voice-on').hidden));
  await page.evaluate(() => document.getElementById('voice-cam').click());
  await until(() => page.evaluate(() => !!document.querySelector('.cam-tile.mine video')?.videoWidth));
  return { page, ctx, errors };
}

const quality = async (page) => {
  const r = await page.evaluate(() => window.__swmLab.run('cam.quality')).catch((e) => ({ dir: 'error', text: String(e.message || e) }));
  const m = /(\[.*\])\s*$/.exec(r?.text ?? '');
  return m ? JSON.parse(m[1]) : null;
};

(async () => {
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const totals = {};
  for (const n of [2, 4, 6]) {
    const room = `cq${n}${Math.random().toString(36).slice(2, 7)}`;
    const people = [];
    for (let i = 0; i < n; i++) people.push(await person(browser, room, NAMES[i], i === 0));
    const alex = people[0];
    const want = WANT[n];
    // Every friend's link up and the step set (the room's voice list has everyone's camera).
    const rows = await until(async () => {
      const q = await quality(alex.page);
      return q && q.length === n - 1 && q.every((r) => r.level === want.level && r.kbps > 0) ? q : null;
    }, 40000);
    const last = rows ?? (await quality(alex.page));
    console.log(`  ${n} people: ${JSON.stringify(last)}`);
    check(!!rows, `${n} people: every friend gets step L${want.level} (${want.size})`, last);
    if (rows) {
      const [ww, wh] = want.size.split('×').map(Number);
      const sizes = rows.map((r) => r.sent.split('×').map(Number));
      check(sizes.every(([w, h]) => w > 0 && w <= ww + 1 && h <= wh + 1), `${n} people: the encoder sends at most ${want.size}`, rows.map((r) => r.sent));
      // Over a 2 s window the encoder can overshoot its cap a little; 30 % is the margin.
      check(rows.every((r) => r.capKbps === want.cap && r.kbps <= want.cap * 1.3), `${n} people: each copy stays under the ${want.cap} kbit/s cap`, rows.map((r) => r.kbps));
    }
    // Measured once the browser's estimate has ramped up (it starts low on every new link): the sharpest the encoder
    // reaches within 30 s, and the upload per person then.
    const ramped = await until(async () => {
      const q = await quality(alex.page);
      return q && q.every((r) => r.sent === want.size) ? q : null;
    }, 30000);
    const settled = ramped ?? (await quality(alex.page));
    console.log(`  ${n} people after the ramp: ${JSON.stringify(settled)}`);
    if (n === 2) check(!!ramped, '2 people: the encoder reaches 640×480 for the friend', settled);
    if (settled) totals[n] = settled.reduce((sum, r) => sum + r.kbps, 0);
    if (n === 2) {
      // The friend gets a sharper picture than the old 320×240 (the encoder ramps up while the link proves itself).
      const alexId = await alex.page.evaluate(() => document.querySelector('.cam-tile.mine')?.dataset.voiceId);
      const width = await until(
        () => people[1].page.evaluate((id) => {
          const v = document.querySelector(`#voice-cams .cam-tile[data-voice-id="${id}"] video`);
          return v && v.videoWidth > 320 ? v.videoWidth : null;
        }, alexId),
        30000,
      );
      check(!!width, `2 people: the friend receives my camera wider than 320 px (${width ?? 0} px)`);
    }
    check(people.every((p) => p.errors.length === 0), `${n} people: no page errors`, people.flatMap((p) => p.errors));
    for (const p of people) await p.ctx.close();
  }
  console.log(`camera upload per person, measured (kbit/s): ${Object.entries(totals).map(([n, k]) => `${n} people ${k}`).join(' · ')}`);
  await browser.close();
  console.log(fails ? `\n${fails} FAILED` : '\nall passed');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
