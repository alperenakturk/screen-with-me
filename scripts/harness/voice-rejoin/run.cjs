// Card VC2 (CI flake in cam-laptop at 1366): after a quick leave → rejoin of voice, the friend's link to me could stay
// "new/new" for good and my camera never arrived. Two computers in voice, both cameras on; 20 rounds where one of the
// two (taking turns, random gaps, sometimes the CI case: the rail's 📷 refused first, leave, the rail's 📷 again)
// leaves voice and joins again. Every round both must see the other's camera moving again within 10 s (the ask brings
// it back in a few seconds; never the 15 s watchdog); some rounds first join and leave again within a moment (a flash). Then the Test Lab's `voice.rejoin 3` must report every link up.
//
//   built site on wrangler dev:  node scripts/harness/voice-rejoin/run.cjs http://localhost:8787 [rounds]
const { chromium } = require('playwright');

const SITE = process.argv[2] || 'http://localhost:8787';
const ROUNDS = Number(process.argv[3] || 20);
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
    await new Promise((r) => setTimeout(r, 150));
  }
  return null;
};

/** Is `id`'s camera picture on this page moving (frames drawn in 600 ms)? */
const moving = (page, id) =>
  page.evaluate(async (id) => {
    const v = document.querySelector(`#voice-cams .cam-tile[data-voice-id="${id}"] video`);
    if (!v || !v.videoWidth) return false;
    const a = v.getVideoPlaybackQuality().totalVideoFrames;
    await new Promise((r) => setTimeout(r, 600)); // wait-ok: frames are counted over this window
    return v.getVideoPlaybackQuality().totalVideoFrames - a > 1;
  }, id);

const links = (page) => page.evaluate(() => window.__swmLab?.status?.().find(([k]) => k === 'Voice connections')?.[1] ?? null);

async function person(browser, room, name) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, permissions: ['microphone', 'camera'] });
  await ctx.addInitScript(() => {
    if (!sessionStorage.getItem('lab:seeded')) {
      sessionStorage.setItem('lab:seeded', '1');
      Object.assign(localStorage, { lang: 'en', tipsSeen: '1', 'opt:autoInvite': '0', 'opt:ipNotice:voice': '1', 'opt:voiceCheck': 'skip' });
    }
    // CI7: on a failed round the harness prints what each side's connections and voice messages did (no product hook).
    const log = (window.__rtcLog = []);
    const t0 = Date.now();
    const note = (...a) => {
      log.push(`${Date.now() - t0} ${a.join(' ')}`);
      if (log.length > 400) log.shift();
    };
    const RealPC = window.RTCPeerConnection;
    let n = 0;
    window.RTCPeerConnection = class extends RealPC {
      constructor(...args) {
        super(...args);
        const k = `pc${++n}`;
        note(k, 'new');
        this.addEventListener('signalingstatechange', () => note(k, 'sig', this.signalingState));
        this.addEventListener('connectionstatechange', () => note(k, 'conn', this.connectionState));
        const close = this.close.bind(this);
        this.close = () => (note(k, 'close'), close());
      }
    };
    const RealWS = window.WebSocket;
    window.WebSocket = class extends RealWS {
      constructor(...args) {
        super(...args);
        this.addEventListener('message', (e) => {
          try {
            const m = JSON.parse(e.data);
            if (m.t === 'members') note('in members', m.members.filter((x) => x.voice).map((x) => x.id.slice(0, 4)).join(','));
            else if (m.t === 'signal') note('in signal', m.from.slice(0, 4), Object.keys(m.data).join('/'), m.data.sdp?.type ?? '', m.data.c ?? '');
          } catch {}
        });
      }
      send(d) {
        try {
          const m = JSON.parse(d);
          if (m.t === 'voice') note('out voice', m.on);
          else if (m.t === 'signal') note('out signal', m.to.slice(0, 4), Object.keys(m.data).join('/'), m.data.sdp?.type ?? '', m.data.c ?? '');
        } catch {}
        return super.send(d);
      }
    };
    const real = MediaDevices.prototype.getUserMedia;
    MediaDevices.prototype.getUserMedia = function (c) {
      const fail = window.__camFail;
      if (fail && c && c.video) return Promise.reject(new DOMException(fail[1], fail[0]));
      return real.call(this, c);
    };
  });
  const page = await ctx.newPage();
  // CPU=4: a slow runner (CI) on a laptop.
  if (process.env.CPU) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.CPU) });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${SITE}/?debug=1`);
  await page.waitForFunction(() => sessionStorage.getItem('swm:debug') === '1', null, { timeout: 10000 });
  await page.goto(`${SITE}/r/${room}`);
  await page.fill('#name', name);
  await page.click('#name-form button.primary');
  await page.waitForSelector('.room');
  await page.waitForFunction(() => document.documentElement.dataset.swmTransport === 'ws', null, { timeout: 15000 });
  // The Test Lab (its status and commands) loads with its button.
  await until(() => page.evaluate(() => !!document.querySelector('.debug-fab')));
  await page.evaluate(() => document.querySelector('.debug-fab').click());
  await until(() => page.evaluate(() => !!window.__swmLab));
  await page.evaluate(() => document.querySelector('.debug-fab').click());
  return { page, ctx, errors };
}

const inVoice = (page) => until(() => page.evaluate(() => !document.getElementById('voice-on').hidden));
const outOfVoice = (page) => until(() => page.evaluate(() => document.getElementById('voice-on').hidden));
const camOn = (page) => until(() => page.evaluate(() => !!document.querySelector('.cam-tile.mine video')?.videoWidth));
const click = (page, id) => page.evaluate((id) => document.getElementById(id).click(), id);

(async () => {
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const room = `vrj${Math.random().toString(36).slice(2, 7)}`;
  const alex = await person(browser, room, 'Alex');
  const sam = await person(browser, room, 'Sam');
  for (const p of [alex, sam]) {
    await click(p.page, 'voice-join');
    await inVoice(p.page);
    await click(p.page, 'voice-cam');
    await camOn(p.page);
  }
  const idOf = (p) => p.page.evaluate(() => document.querySelector('.cam-tile.mine')?.dataset.voiceId);
  const ids = new Map([[alex, await idOf(alex)], [sam, await idOf(sam)]]);
  const both = async () => (await moving(alex.page, ids.get(sam))) && (await moving(sam.page, ids.get(alex)));
  check(!!(await until(both)), 'both see the other camera, moving');

  const railShown = await alex.page.evaluate(() => document.getElementById('dock-cam')?.getBoundingClientRect().width > 0);
  const times = [];
  for (let round = 1; round <= ROUNDS; round++) {
    const who = round % 2 ? alex : sam;
    const gap = Math.floor(Math.random() * 250);
    const ciCase = railShown && round % 4 === 1;
    await click(who.page, 'voice-leave');
    await outOfVoice(who.page);
    if (ciCase) {
      // cam-laptop's order: the rail's 📷 refused (joins voice without the camera), leave, the rail's 📷 again.
      await who.page.evaluate(() => (window.__camFail = ['NotAllowedError', 'Permission denied']));
      await click(who.page, 'dock-cam');
      await inVoice(who.page);
      await who.page.evaluate(() => (window.__camFail = null));
      await who.page.mouse.click(5, 763);
      await click(who.page, 'voice-leave');
      await outOfVoice(who.page);
      await new Promise((r) => setTimeout(r, gap));
      await click(who.page, 'dock-cam');
    } else if (round % 4 === 3 || round % 4 === 0) {
      // A flash: join and leave again inside one page task (the friend's offer for that short session is still on
      // its way, or its answer is), then join for good: the old code kept that connection, "new/new" for good.
      await who.page.evaluate(async (gap) => {
        const on = () => !document.getElementById('voice-on').hidden;
        document.getElementById('voice-join').click();
        while (!on()) await new Promise((r) => setTimeout(r, 5));
        await new Promise((r) => setTimeout(r, gap / 4));
        document.getElementById('voice-leave').click();
        await new Promise((r) => setTimeout(r, gap / 4));
        document.getElementById('voice-join').click();
        while (!on()) await new Promise((r) => setTimeout(r, 5));
      }, gap);
      await click(who.page, 'voice-cam');
    } else {
      await new Promise((r) => setTimeout(r, gap));
      await click(who.page, 'voice-join');
      await inVoice(who.page);
      await click(who.page, 'voice-cam');
    }
    await camOn(who.page);
    const start = Date.now();
    const back = await until(both, 10000);
    const s = (Date.now() - start) / 1000;
    times.push(s);
    if (!back) {
      console.log('debug', { alex: await links(alex.page), sam: await links(sam.page), ids: { alex: ids.get(alex), sam: ids.get(sam) } });
      for (const [name, p] of [['alex', alex], ['sam', sam]]) console.log(`${name} log:\n  ${(await p.page.evaluate(() => window.__rtcLog.slice(-60))).join('\n  ')}`);
    }
    const how = ciCase ? ', the CI case' : round % 4 === 3 || round % 4 === 0 ? ', a flash join first' : '';
    check(!!back, `round ${round} (${who === alex ? 'Alex' : 'Sam'} rejoins${how}, gap ${gap} ms): both cameras move again (${s.toFixed(1)} s)`);
  }
  console.log(`rejoin → both cameras moving: ${times.map((t) => t.toFixed(1)).join(' ')} s`);

  // The Test Lab hook does the same from inside the room.
  const lab = await sam.page.evaluate(() => window.__swmLab.run('voice.rejoin', '3')).catch((e) => ({ dir: 'error', text: String(e.message || e) }));
  check(lab.dir !== 'error' && /every link up again/.test(JSON.stringify(lab)), 'Test Lab voice.rejoin 3: every link up again', lab);

  check(alex.errors.length === 0 && sam.errors.length === 0, 'no page errors', [...alex.errors, ...sam.errors]);
  await browser.close();
  console.log(fails ? `\n${fails} FAILED` : '\nall passed');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
