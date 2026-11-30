// Card VC6 (owner, 30 Nov 2026: on a shaky link a friend's camera froze on the other side and only leaving and
// rejoining voice brought it back): a frozen camera heals by itself, and camera off → on heals it too. Two Chromium
// people (Alex, Sam), both in voice with the camera on.
//   1. Alex's copy to Sam freezes the way a weak link froze it before VC6 (Test Lab `voice.camFreeze`): Sam's repair
//      ladder brings the picture back without anyone leaving voice, showing "Reconnecting the camera…" meanwhile.
//   2. Sam's automatic repair off (`voice.heal off`): the frozen picture stays frozen (the old bug), and Alex turning
//      the camera off and on brings it back.
//   3. The media path cut for 10 s (UDP on the loopback dropped with iptables; skipped without root / iptables): the
//      pictures come back without a rejoin.
//
//   built site on wrangler dev:  node scripts/harness/cam-heal/run.cjs http://localhost:8787
const { chromium } = require('playwright');
const { execSync } = require('node:child_process');

const SITE = process.argv[2] || 'http://localhost:8787';
let fails = 0;
const check = (ok, label, extra) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && extra !== undefined ? ` → ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : ''}`);
  if (!ok) fails++;
};
/** Card VC6 part 3: UDP on the loopback (the two browsers' media path) dropped; DNS kept. */
const RULE = 'OUTPUT -o lo -p udp ! --dport 53 -j DROP';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 20000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const v = await fn().catch(() => null);
    if (v) return v;
    await sleep(250);
  }
  return null;
};

async function person(browser, room, name) {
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
  await page.goto(`${SITE}/?debug=1`);
  await page.waitForFunction(() => sessionStorage.getItem('swm:debug') === '1', null, { timeout: 10000 });
  await page.goto(`${SITE}/r/${room}`);
  await page.fill('#name', name);
  await page.click('#name-form button.primary');
  await page.waitForSelector('.room');
  await page.waitForFunction(() => document.documentElement.dataset.swmTransport === 'ws', null, { timeout: 15000 });
  await until(() => page.evaluate(() => !!document.querySelector('.debug-fab')));
  await page.evaluate(() => document.querySelector('.debug-fab').click());
  await until(() => page.evaluate(() => !!window.__swmLab));
  await page.evaluate(() => document.querySelector('.debug-fab').click());
  await page.evaluate(() => document.getElementById('voice-join').click());
  await until(() => page.evaluate(() => !document.getElementById('voice-on').hidden));
  await page.evaluate(() => document.getElementById('voice-cam').click());
  await until(() => page.evaluate(() => !!document.querySelector('.cam-tile.mine video')?.videoWidth));
  return { page, ctx, errors };
}

const lab = (page, id, arg) => page.evaluate(([i, a]) => window.__swmLab.run(i, a), [id, arg]);
const myId = (page) => page.evaluate(() => document.querySelector('.cam-tile.mine')?.dataset.voiceId);
/** Frames drawn so far of `who`'s picture on `page` (-1 when there is none). */
const frames = (page, who) =>
  page.evaluate((id) => {
    const v = document.querySelector(`#voice-cams .cam-tile[data-voice-id="${id}"] video`);
    return v ? v.getVideoPlaybackQuality().totalVideoFrames : -1;
  }, who);
/** Does `who`'s picture on `page` move (new frames within 1.5 s)? */
const moving = async (page, who) => {
  const a = await frames(page, who);
  await sleep(1500);  // wait-ok: a measuring window: frames counted over 1.5 s
  const b = await frames(page, who);
  return a >= 0 && b > a;
};
const note = (page, who) => page.evaluate((id) => document.querySelector(`#voice-cams .cam-tile[data-voice-id="${id}"]`)?.dataset.camNote ?? null, who);
const inVoice = (page) => page.evaluate(() => !document.getElementById('voice-on').hidden);

(async () => {
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const room = `ch${Math.random().toString(36).slice(2, 7)}`;
  const alex = await person(browser, room, 'Alex');
  const sam = await person(browser, room, 'Sam');
  const alexId = await myId(alex.page);
  const samId = await myId(sam.page);
  check(!!(await until(() => moving(sam.page, alexId), 30000)), 'Sam sees Alex\'s camera moving');
  check(!!(await until(() => moving(alex.page, samId), 30000)), 'Alex sees Sam\'s camera moving');

  // 1. The ladder heals a frozen picture by itself. (A new link's first 15 s are not judged: wait them out, as a
  // real call is long past them.)
  await sleep(15000);  // wait-ok: the app's own 15 s link warm-up (nothing on the page to wait for)
  {
    const r = await lab(alex.page, 'voice.camFreeze');
    check(r && r.dir !== 'error', '1: voice.camFreeze ran', r);
    const frozen = await until(async () => !(await moving(sam.page, alexId)), 10000);
    check(!!frozen, '1: Alex\'s picture stops for Sam');
    const t0 = Date.now();
    let sawNote = null;
    const back = await until(async () => {
      const m = await moving(sam.page, alexId);
      sawNote ??= await note(sam.page, alexId);
      return m;
    }, 45000);
    console.log(`  back after ${Math.round((Date.now() - t0) / 1000)} s; note seen: ${sawNote}`);
    check(!!back && Date.now() - t0 < 30000, '1: the picture comes back by itself within 30 s (no rejoin)', Date.now() - t0);
    check(!!sawNote, '1: a note shows over the frozen picture meanwhile', sawNote);
    check((await inVoice(alex.page)) && (await inVoice(sam.page)), '1: nobody left voice');
    const heal = await lab(sam.page, 'voice.heal');
    console.log(`  Sam voice.heal: ${heal?.text}`);
  }

  // 2. Without the ladder the picture stays frozen (the old bug); camera off → on heals it.
  {
    await lab(sam.page, 'voice.heal', 'off');
    await sleep(3000);  // wait-ok: part 1's last heal look settles before the next freeze
    await lab(alex.page, 'voice.camFreeze');
    const frozen = await until(async () => !(await moving(sam.page, alexId)), 10000);
    check(!!frozen, '2: Alex\'s picture stops for Sam');
    await sleep(15000);  // wait-ok: checks that nothing happens for 15 s (the picture stays frozen)
    check(!(await moving(sam.page, alexId)), '2: without the repair it stays frozen 15 s later (the bug VC6 fixes)');
    await alex.page.evaluate(() => document.getElementById('voice-cam').click());
    await until(() => alex.page.evaluate(() => !document.querySelector('.cam-tile.mine video')), 5000);
    await alex.page.evaluate(() => document.getElementById('voice-cam').click());
    const t0 = Date.now();
    const back = await until(() => moving(sam.page, alexId), 20000);
    console.log(`  back ${Math.round((Date.now() - t0) / 1000)} s after camera on`);
    check(!!back, '2: Alex\'s camera off → on brings the picture back');
    check((await inVoice(alex.page)) && (await inVoice(sam.page)), '2: nobody left voice');
    await lab(sam.page, 'voice.heal', 'on');
  }

  // 3. The media path cut for 10 s.
  {
    let cut = false;
    let ipt = 'iptables';
    for (const cmd of ['iptables', 'sudo -n iptables']) {
      try {
        execSync(`${cmd} -I ${RULE}`, { stdio: 'ignore' });
        ipt = cmd;
        cut = true;
        break;
      } catch {}
    }
    if (!cut) console.log('skip 3: no iptables here (needs root or sudo)');
    if (cut) {
      try {
        const lost = await until(async () => !(await moving(sam.page, alexId)), 8000);
        check(!!lost, '3: with UDP dropped, the picture stops');
        await sleep(10000 - 1500);
      } finally {
        execSync(`${ipt} -D ${RULE}`, { stdio: 'ignore' });
      }
      const t0 = Date.now();
      const back = await until(async () => (await moving(sam.page, alexId)) && (await moving(alex.page, samId)), 40000);
      console.log(`  both pictures back ${Math.round((Date.now() - t0) / 1000)} s after the path came back`);
      check(!!back, '3: after a 10 s cut both pictures come back without a rejoin');
      check((await inVoice(alex.page)) && (await inVoice(sam.page)), '3: nobody left voice');
    }
  }

  check(alex.errors.length === 0 && sam.errors.length === 0, 'no page errors', [...alex.errors, ...sam.errors]);
  await browser.close();
  console.log(fails ? `\n${fails} FAILED` : '\nall passed');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error(e);
  for (const cmd of ['iptables', 'sudo -n iptables']) {
    try {
      execSync(`${cmd} -D ${RULE}`, { stdio: 'ignore' });
    } catch {}
  }
  process.exit(1);
});
