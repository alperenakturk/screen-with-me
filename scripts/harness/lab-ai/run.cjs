// Card LAB2: the Test Lab for people and for AI testers. Checks, in one browser without camera or microphone:
//   - 🤖 the machine-readable list (`__swmLab.manifest()` and the 🤖 tab's JSON): every command with a stable id, area,
//     texts, whether it can run and its last result; every area of the coverage map is there;
//   - every command row carries data-lab-command / data-lab-area / data-lab-state, the state turns ok / fail after a
//     run (and survives a reload), the tab shows its tally;
//   - 🔎 one search over every tab finds commands in English and Turkish words; 🗺 Coverage lists every area;
//   - stand-ins: "Use a test camera, microphone and screen" (no browser question), I join voice and turn my camera on;
//     a fake friend joins voice with a drawn camera and its picture reaches me; mute / camera off / leave voice;
//     "Pretend the extension is installed" (current and old) and its Undo;
//   - the page throws no error, and turning the lab off puts the real camera functions back.
//
//   npm run build && (cd apps/server && npx wrangler dev --port 8787 --var SWM_LAB_SERVER:1)
//   NODE_PATH=$(npm root -g) node scripts/harness/lab-ai/run.cjs http://localhost:8787    (LAB_LANG=tr for Turkish)
const { chromium } = require('playwright');

const SITE = process.argv[2] || 'http://localhost:8787';
const LANG = process.env.LAB_LANG === 'tr' ? 'tr' : 'en';
let fails = 0;
const check = (ok, label, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && extra !== '' ? ` → ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : ''}`);
  if (!ok) fails++;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 8000) => {
  for (let i = 0; i < ms / 150; i++) {
    const v = await fn().catch(() => null);
    if (v) return v;
    await wait(150);
  }
  return null;
};

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, permissions: ['clipboard-read', 'clipboard-write'] });
  await ctx.addInitScript((lang) => {
    localStorage.setItem('lang', lang);
    localStorage.setItem('opt:autoInvite', '0');
    localStorage.setItem('tipsSeen', '1');
  }, LANG);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());

  const room = `ai${Math.random().toString(36).slice(2, 7)}`;
  await page.goto(`${SITE}/r/${room}?debug=1`);
  await page.fill('#name', 'Alex');
  await page.click('#name-form button.primary');
  await page.waitForSelector('.room');
  await page.waitForFunction(() => window.__swmLab && window.__swmLab.manifest, null, { timeout: 20000 });
  await page.waitForFunction(() => !document.querySelector('.swm-intro'), null, { timeout: 15000 }); // past the intro

  // ---- 🤖 the manifest ----
  const m = await page.evaluate(() => window.__swmLab.manifest());
  check(m && Array.isArray(m.commands) && m.commands.length > 50, 'manifest lists the commands', m?.commands?.length);
  const ids = new Set(m.commands.map((c) => c.id));
  check(ids.size === m.commands.length, 'every command id is unique');
  const bad = m.commands.filter((c) => !c.id || !c.title || !c.help || !c.area || typeof c.canRun !== 'boolean' || (!c.canRun && !c.whyNot));
  check(bad.length === 0, 'every command has id, title, help, area and says why it cannot run', bad.slice(0, 5).map((c) => c.id));
  const other = m.commands.filter((c) => c.area === 'other').map((c) => c.id);
  check(other.length === 0, 'every command belongs to an area of the coverage map', other);
  const areaIds = m.areas.map((a) => a.id);
  check(['lab', 'voice', 'chat', 'games', 'extension', 'tv'].every((a) => areaIds.includes(a)), 'manifest lists the areas', areaIds);
  for (const id of ['media.fake', 'friends.voice', 'friends.voiceAll', 'friends.mute', 'friends.camOff', 'friends.leaveVoice', 'ext.pretend']) check(ids.has(id), `stand-in command ${id} is there`);

  // ---- data attributes, results ----
  await page.evaluate(() => window.__swmLab.open('status'));
  await page.waitForSelector('.lab-drawer:not([hidden])');
  const rows = await page.$$eval('[data-lab-command]', (r) => r.map((x) => ({ id: x.dataset.labCommand, area: x.dataset.labArea, state: x.dataset.labState })));
  check(rows.length > 0 && rows.every((r) => r.id && r.area && r.state === 'idle'), 'rows carry data-lab-command / area / state (idle before a run)', rows.slice(0, 3));
  await page.click('[data-lab-tab="log"]');
  await page.click('[data-lab-run="lab.mark"]');
  const marked = await until(() => page.$eval('[data-lab-command="lab.mark"]', (r) => (r.dataset.labState === 'ok' ? r.dataset.labResult : null)));
  check(!!marked, 'after a run the row says ok with its result', marked);
  await page.click('[data-lab-run="lab.selfTest"]');
  const failed = await until(() => page.evaluate(() => window.__swmLab.results()['lab.selfTest']?.state === 'fail'));
  check(!!failed, 'a failing command is recorded as fail');
  const badge = await until(() => page.evaluate(() => document.querySelector('[data-lab-command="lab.mark"] .lab-last')?.textContent));
  check(!!badge && badge.startsWith('✓'), 'the row shows a ✓ badge', badge);
  check(await page.evaluate(() => document.querySelector('[data-lab-command="lab.selfTest"]')?.dataset.labState === 'fail'), 'the failed row says fail');
  await page.click('[data-lab-tab="video"]');
  const tally = await page.$eval('.lab-tally', (e) => e.dataset.labTally).catch(() => null);
  check(/^[0-9]+[/][0-9]+[/][0-9]+$/.test(tally ?? ''), 'a command tab shows its tally (ok / fail / not run)', tally);
  check((await page.$$('.lab-area-head')).length >= 2, 'a tab with several areas groups its commands under area headings');

  // ---- 🔎 search over every tab ----
  await page.fill('.lab-find', LANG === 'tr' ? 'kamera' : 'camera');
  const found = await until(() => page.evaluate(() => (document.querySelector('[data-view="found"]') ? document.querySelectorAll('[data-view="found"] [data-lab-command]').length : 0)));
  check(found >= 3, 'the search finds camera commands from several tabs', found);
  await page.fill('.lab-find', LANG === 'tr' ? 'pretend extension' : 'eklenti kurulu');
  const other_ = await until(() => page.evaluate(() => !!document.querySelector('[data-view="found"] [data-lab-command="ext.pretend"]')));
  check(!!other_, 'the other language\'s words find a command too');
  await page.fill('.lab-find', '');

  // ---- 🗺 and 🤖 tabs ----
  await page.click('[data-lab-tab="map"]');
  const mapAreas = await page.$$eval('.lab-map-area', (a) => a.map((x) => x.dataset.labArea));
  check(mapAreas.length === m.areas.length, '🗺 lists every area', mapAreas.length);
  check(await page.$eval('.lab-map-area[data-lab-area="tv"]', (e) => e.classList.contains('gap') && !!e.querySelector('.lab-gap')), '🗺 an area without hooks says why');
  await page.click('[data-lab-tab="ai"]');
  // Counted at the same moment: a part of the room that loads later brings its own command (265, then 266).
  const [json, now] = await page.evaluate(() => [document.querySelector('[data-lab-manifest]').textContent, window.__swmLab.manifest().commands.length]);
  let parsed = null;
  try {
    parsed = JSON.parse(json);
  } catch {}
  check(!!parsed && parsed.commands.length === now && now >= m.commands.length, '🤖 tab shows the manifest as JSON (readable page text)', `${parsed?.commands.length} shown, ${now} there`);
  check(!json.includes('harness-lab-code'), 'the lab code is in no manifest');

  // ---- results survive a reload ----
  await page.reload();
  await page.waitForSelector('.room');
  await page.waitForFunction(() => window.__swmLab && window.__swmLab.results, null, { timeout: 20000 });
  check(await page.evaluate(() => window.__swmLab.results()['lab.mark']?.state === 'ok'), 'last results survive a reload of the tab');
  await page.waitForFunction(() => !document.querySelector('.swm-intro') && !!document.getElementById('voice-join'), null, { timeout: 15000 });

  // ---- stand-ins: my test camera + mic, a fake friend in voice ----
  const r1 = await page.evaluate(() => window.__swmLab.run('media.fake'));
  check(r1.dir === 'lab', 'test camera / mic / screen switched on', r1.text);
  const devs = await page.evaluate(async () => (await navigator.mediaDevices.enumerateDevices()).map((d) => d.kind).join(','));
  check(devs.includes('videoinput') && devs.includes('audioinput'), 'the page sees a test camera and microphone', devs);
  await page.evaluate(() => window.__swmLab.run('friends.add'));
  await until(() => page.evaluate(() => window.__swmLab.list().find((c) => c.id === 'friends.voice')?.available === true), 10000);
  // I join voice the room's own way (the pre-join check and the IP notice answered like a person).
  await page.evaluate(async () => {
    document.getElementById('voice-join').click();
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 150));
      const d = document.querySelector('.confirm-dialog');
      if (d) d.querySelector('.btn.primary').click();
      else if (i > 10) break;
    }
  });
  const inVoice = await until(() => page.evaluate(() => !document.getElementById('voice-join') || document.getElementById('voice-join').hidden), 10000);
  check(!!inVoice, 'I joined voice with the test microphone (no browser question)');
  const r2 = await page.evaluate(() => window.__swmLab.run('friends.voice'));
  check(r2.dir === 'lab', 'a fake friend joins voice with a camera', r2.text);
  const pic = await until(
    () => page.evaluate(() => [...document.querySelectorAll('video')].some((v) => v.srcObject && v.videoWidth > 0 && !v.closest('.mine') && v.srcObject.getVideoTracks().length > 0)),
    20000,
  );
  check(!!pic, 'the fake friend\'s drawn camera reaches me through a real direct connection');
  const status = await page.evaluate(() => window.__swmLab.status().map((r) => r.join(': ')).join(' | '));
  check(/🤖 \w+ 📷 🟢/.test(status), 'status shows the friend in voice, camera on, connected', status);
  check((await page.evaluate(() => window.__swmLab.run('friends.mute'))).dir === 'lab', 'the fake friend mutes');
  check((await page.evaluate(() => window.__swmLab.run('friends.camOff'))).dir === 'lab', 'the fake friend turns the camera off');
  check((await page.evaluate(() => window.__swmLab.undo('friends.camOff'))).dir === 'lab', '... and on again (Undo)');
  check((await page.evaluate(() => window.__swmLab.run('friends.leaveVoice'))).dir === 'lab', 'fake friends leave voice');
  check(await page.evaluate(() => window.__swmLab.media().friendsInVoice.length === 0), 'nobody fake is in voice any more');
  const myCam = await page.evaluate(async () => {
    document.getElementById('voice-cam')?.click();
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => setTimeout(r, 150));
      const v = document.querySelector('.mine video, video.mine');
      if (v && v.videoWidth > 0) return v.videoWidth;
    }
    return 0;
  });
  check(myCam > 0, 'my 📷 opens the drawn test camera', myCam);
  const screen = await page.evaluate(async () => (await navigator.mediaDevices.getDisplayMedia({ video: true })).getVideoTracks().length);
  check(screen === 1, 'a screen share gets the drawn test screen without a picker');

  // ---- the extension stand-in ----
  const e1 = await page.evaluate(() => window.__swmLab.run('ext.pretend', 'old'));
  check(e1.dir === 'lab' && (await page.evaluate(() => document.documentElement.dataset.swmCompat === '0' && !!document.documentElement.dataset.swmExtension)), 'pretend an old extension', e1.text);
  await page.evaluate(() => window.__swmLab.undo('ext.pretend'));
  check(await page.evaluate(() => document.documentElement.dataset.swmExtension === undefined), 'Undo: no extension again');

  // ---- off: the real functions back ----
  await page.evaluate(() => window.__swmLab.run('lab.off'));
  const native = await page.evaluate(() => /\[native code\]/.test(String(navigator.mediaDevices.getUserMedia)) && /\[native code\]/.test(String(navigator.mediaDevices.enumerateDevices)));
  check(native, 'the lab off puts the real camera functions back');
  check(errors.length === 0, 'no page errors', errors.slice(0, 3));

  await browser.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : '\n✓ The Test Lab for AI testers works');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
