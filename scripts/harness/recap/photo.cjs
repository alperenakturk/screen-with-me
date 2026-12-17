// Card RC3: the recap's group photo, three people in one room. Alex (host) and Sam are in voice with (fake) cameras on,
// Kim is not in voice. The host shows the recap (Test Lab `recap.show`), the lab starts the photo now (`recap.photo
// room`, skipping the scenes): everyone gets "get ready" with three designs and 📷 / 🙂 / 🚫; the default pose is 📷
// for Alex and Sam (their cameras are on) and 🙂 for Kim (PHOTO_DEFAULT_POSE, owner's answer); Alex and Sam press 📷
// anyway, Kim picks 🚫 Not me. Checks:
//  - every copy has Alex and Sam and never Kim (no spot, no name), in each person's own design;
//  - Alex's copy draws Sam's camera (a real remote frame) and Kim's copy draws both as avatars (Kim shows no cameras);
//  - the 3 · 2 · 1 is the same moment for all, the keepsake is a 1920 × 1080 PNG saved as moviemigo-<room>-<date>.png;
//  - "↻ One more" by anyone starts take 2 for everyone; nothing scrolls; the host's "▶ Back to the video" ends it;
//  - QAS-2: every caption of the three designs fits (shrunk, never cut) with the longest words in English and Turkish.
//
//   wrangler dev with the lab flag (CI), then: NODE_PATH=$(npm root -g) node scripts/harness/recap/photo.cjs [site] [shots dir]
const { chromium, devices } = require('playwright');
const fs = require('fs');

const SITE = process.argv[2] || 'http://localhost:8787';
const OUT = process.argv[3] || '';
if (OUT) fs.mkdirSync(OUT, { recursive: true });
let failed = 0;
const check = (ok, label, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && detail !== undefined ? ` → ${JSON.stringify(detail)}` : ''}`);
};
const until = async (fn, ms = 15000) => {
  for (let i = 0; i < ms / 200; i++) {
    const v = await fn().catch(() => null);
    if (v) return v;
    await new Promise((r) => setTimeout(r, 200));
  }
  return null;
};
// A command from a lazy chunk (recap.ts) registers when that chunk has loaded: wait for it, then run it.
const lab = async (page, id, arg) => {
  await page.waitForFunction((c) => window.__swmLab?.list().some((x) => x.id === c), id, { timeout: 15000 });
  return (await page.evaluate(async ([c, a]) => (await window.__swmLab.run(c, a)).text, [id, arg])).replace(/^▶ /, '');
};
const photo = async (page) => JSON.parse((await lab(page, 'recap.photoState')) || 'null');
const shot = async (page, name) => OUT && page.screenshot({ path: `${OUT}/${name}.png` });

async function person(browser, room, name, viewport, saved = {}) {
  const ctx = await browser.newContext({ viewport, permissions: ['microphone', 'camera'], acceptDownloads: true });
  await ctx.addInitScript((saved) => {
    if (!sessionStorage.getItem('lab:seeded')) {
      sessionStorage.setItem('lab:seeded', '1');
      Object.assign(localStorage, { lang: 'en', tipsSeen: '1', 'opt:autoInvite': '0', 'opt:ipNotice:voice': '1', 'opt:voiceCheck': 'skip' }, saved);
    }
  }, saved);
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
  await until(() => page.evaluate(() => !!window.__swmLab));
  return { page, ctx, errors };
}

async function cameraOn(page) {
  await page.evaluate(() => document.getElementById('voice-join').click());
  await until(() => page.evaluate(() => !document.getElementById('voice-on').hidden));
  await page.evaluate(() => document.getElementById('voice-cam').click());
  return until(() => page.evaluate(() => !!document.querySelector('.cam-tile.mine video')?.videoWidth));
}

const noScroll = (page) =>
  page.evaluate(() => {
    const s = document.querySelector('.rp-scene');
    return !!s && ![...s.querySelectorAll('*')].some((n) => n.scrollHeight > n.clientHeight + 2 && !['visible', 'hidden', 'clip'].includes(getComputedStyle(n).overflowY));
  });

(async () => {
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const room = `rp${Math.random().toString(36).slice(2, 8)}`;
  const alex = await person(browser, room, 'Alex', { width: 1366, height: 768 });
  const sam = await person(browser, room, 'Sam', { width: 1920, height: 1080 }, { 'opt:photoDesign': 'lanterns' });
  const kim = await person(browser, room, 'Kim', { width: 1366, height: 768 }, { 'opt:photoDesign': 'scrapbook' });
  const all = [alex, sam, kim];
  check(!!(await cameraOn(alex.page)) && !!(await cameraOn(sam.page)), 'Alex and Sam are in voice with their cameras on');
  // Each of them sees the other's camera (Kim is not in voice: no cameras there).
  check(!!(await until(() => alex.page.evaluate(() => document.querySelectorAll('#voice-cams .cam-tile video').length >= 2))), 'Alex shows both cameras');

  await alex.page.evaluate(() => document.querySelector('.debug-fab')?.click());
  await alex.page.evaluate(() => document.querySelector('.debug-fab')?.click());
  check((await lab(alex.page, 'recap.show')) === 'asked', 'the host shows the recap (lab: no 2 h wait)');
  const everyone = (fn) => until(() => Promise.all(all.map((p) => p.page.evaluate(fn))).then((v) => v.every(Boolean)));
  check(!!(await everyone(() => !!document.querySelector('.rc-stage'))), 'the show reaches all three');
  check((await lab(alex.page, 'recap.photo', 'room')) === 'asked', 'the lab starts the group photo now');

  // ---- get ready ----
  const ready = await Promise.all(all.map((p) => until(async () => ((await photo(p.page))?.phase === 'ready' ? photo(p.page) : null))));
  check(ready.every(Boolean), 'everyone gets "get ready"', ready.map((r) => r?.phase));
  check(ready[0]?.design === 'premiere' && ready[1]?.design === 'lanterns' && ready[2]?.design === 'scrapbook', 'each copy has its own design (Premiere by default, the last pick remembered)', ready.map((r) => r?.design));
  check(ready[0]?.myPose === 'cam' && ready[1]?.myPose === 'cam' && ready[2]?.myPose === 'avatar', 'the default pose: 📷 with my camera on, else 🙂 (owner, 23 Nov 2026)', ready.map((r) => r?.myPose));
  const pickerOk = await alex.page.evaluate(() => {
    const radios = [...document.querySelectorAll('.rp-designs [role=radio], .rp-poses [role=radio]')];
    return radios.length === 6 && radios.every((b) => b.getBoundingClientRect().height >= 24 && (b.textContent ?? '').trim().length > 0) && document.querySelectorAll('.rp-thumb').length === 3;
  });
  check(pickerOk, 'the picker has 3 design thumbnails and 📷 / 🙂 / 🚫, named, ≥ 24 px');
  await shot(alex.page, 'ready-alex');
  await alex.page.click('.rp-pose[data-pose="cam"]');
  await sam.page.click('.rp-pose[data-pose="cam"]');
  await kim.page.click('.rp-pose[data-pose="out"]');
  // Every copy has the picks (Kim's "Not me" has reached all three, Sam's camera is drawn in Alex's copy).
  await until(async () => {
    const s = await Promise.all(all.map((p) => photo(p.page)));
    return s.every((x) => x && x.names.length === 2) && s[0].faces.every((f) => f.drawn === 'camera');
  });
  const picked = await Promise.all(all.map((p) => photo(p.page)));
  check(picked.every((s) => s && [...s.names].sort().join() === 'Alex,Sam' && s.names.join() === picked[0].names.join()), '🚫 Not me: Kim has no spot and no name in any copy; every copy has the same order', picked.map((s) => s?.names));
  check(picked[0]?.faces.every((f) => f.drawn === 'camera'), "Alex's copy draws both live cameras (Sam's remote frame too)", picked[0]?.faces);
  check(picked[2]?.faces.every((f) => f.drawn === 'avatar'), "Kim's copy (no cameras shown there) draws both as avatars", picked[2]?.faces);
  check(await noScroll(sam.page), 'nothing scrolls in the photo scene (1920)');
  await shot(sam.page, 'ready-sam');

  // ---- 3 · 2 · 1 and the shot ----
  const counts = await Promise.all(all.map((p) => until(async () => ((await photo(p.page))?.phase === 'count' ? Date.now() : null), 15000)));
  check(counts.every(Boolean) && Math.max(...counts) - Math.min(...counts) < 1500, 'the 3 · 2 · 1 starts at the same moment for all', counts);
  await shot(alex.page, 'count-alex');
  const done = await Promise.all(all.map((p) => until(async () => ((await photo(p.page))?.picture ? photo(p.page) : null), 8000)));
  check(done.every((d) => d?.phase === 'done'), 'the click: every copy has its keepsake', done.map((d) => d?.phase));
  await shot(alex.page, 'done-alex');
  await shot(kim.page, 'done-kim');
  const size = await alex.page.evaluate(() => {
    const c = document.querySelector('.rp-canvas');
    return c ? [c.width, c.height] : null;
  });
  check(size?.[0] === 1920 && size?.[1] === 1080, 'the keepsake is 1920 × 1080', size);
  const [download] = await Promise.all([alex.page.waitForEvent('download', { timeout: 8000 }).catch(() => null), alex.page.click('.rp-save')]);
  const name = download?.suggestedFilename() ?? '';
  const file = download ? await download.path() : null;
  const head = file ? fs.readFileSync(file).subarray(0, 8).toString('hex') : '';
  check(/^moviemigo-movie-night-\d{4}-\d{2}-\d{2}\.png$/.test(name) && head === '89504e470d0a1a0a', '⬇ Save photo gives a PNG named moviemigo-<room>-<date>.png', { name, head });
  await alex.page.click('.rp-chip[data-design="scrapbook"]');
  check(!!(await until(async () => (await photo(alex.page))?.design === 'scrapbook')), 'a design chip redraws the same moment in another design');
  await shot(alex.page, 'done-alex-scrapbook');

  // ---- one more ----
  await kim.page.click('.rp-again');
  const take2 = await Promise.all(all.map((p) => until(async () => ((await photo(p.page))?.take === 2 ? photo(p.page) : null), 6000)));
  check(take2.every(Boolean), '↻ One more (by anyone) starts take 2 for everyone', take2.map((t) => t?.take));
  const shot2 = await until(async () => {
    const s = await photo(alex.page);
    return s?.take === 2 && s.phase === 'done' && s.picture ? s : null;
  }, 10000);
  check(!!shot2, 'take 2 is taken (no second get ready)');

  // ---- QA-G4 (25 Nov sweep): a 360 px phone's "get ready": the chat's message box stays above the tab bar ----
  {
    const ctx = await browser.newContext({ ...devices['Galaxy S5'] });
    await ctx.addInitScript(() => Object.assign(localStorage, { lang: 'en', tipsSeen: '1', 'opt:autoInvite': '0' }));
    const page = await ctx.newPage();
    await page.goto(`${SITE}/?debug=1`);
    await page.waitForFunction(() => sessionStorage.getItem('swm:debug') === '1', null, { timeout: 10000 });
    await page.goto(`${SITE}/r/rs${Math.random().toString(36).slice(2, 8)}`);
    await page.fill('#name', 'Riley');
    await page.click('#name-form button.primary');
    await page.waitForFunction(() => document.documentElement.classList.contains('ph-room') && !!window.__swmLab, null, { timeout: 15000 });
    await lab(page, 'recap.photo', '6 premiere');
    await page.waitForSelector('.rp-dock .rp-pick:not([hidden])');
    const measure = () =>
      page.evaluate(() => {
        const form = document.getElementById('chat-form').getBoundingClientRect();
        const tabs = document.querySelector('.ph-tabs').getBoundingClientRect();
        const pick = document.querySelector('.rp-dock').getBoundingClientRect();
        return { form: [Math.round(form.top), Math.round(form.bottom)], tabs: Math.round(tabs.top), dock: Math.round(pick.bottom), ok: form.height > 0 && form.bottom <= tabs.top + 1 && form.top >= pick.bottom - 1 };
      });
    // The dock settles after its fonts and the strip's hiding: wait for the fit, report the last measure if it never comes.
    const fit = (await until(async () => ((await measure()).ok ? measure() : null), 3000)) ?? (await measure());
    check(fit.ok, 'QA-G4: 360 px phone, "get ready": the picker and the chat\'s message box both fit above the tab bar', fit);
    await ctx.close();
  }

  // ---- back to the video ----
  await alex.page.click('.rc-back');
  const gone = await everyone(() => !document.querySelector('.rc-stage') && !document.querySelector('.rp-scene'));
  check(!!gone, "the host's ▶ Back to the video ends it for everyone (the photo and its frames go)");
  for (const p of all) check(p.errors.length === 0, 'no page errors', p.errors);

  // ---- QAS-2 (QA-G2, G3, T2): the three designs' captions fit with the longest words, English and Turkish ----
  for (const lang of ['en', 'tr']) {
    const riley = await person(browser, `rq${Math.random().toString(36).slice(2, 8)}`, 'Riley', { width: 1366, height: 768 }, { lang });
    const cuts = JSON.parse((await until(() => lab(riley.page, 'recap.photoCaptions').then((t) => (t.startsWith('{') ? t : null)))) || '{}');
    check(['premiere', 'lanterns', 'scrapbook'].every((d) => Array.isArray(cuts[d]) && cuts[d].length === 0), `QAS-2 (${lang}): no caption of the three designs is cut with "…" (only film titles may be)`, cuts);
    await riley.ctx.close();
  }
  await browser.close();
  console.log(failed ? `${failed} FAILED` : 'all ok');
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
