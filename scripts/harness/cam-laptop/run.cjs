// Card CAM2 (the owner, 19 Nov 2026: "the camera doesn't show on my laptop"): two computers in voice at 1366 and 1920.
//  1. 📷 shows my camera window with my picture, and the friend gets it moving, even when the camera window had been
//     folded with "−" before (that choice was remembered for good, so every later camera came as a bare "📷 1" strip);
//  2. the rail's 📷 (not in voice yet) joins with the camera on and shows the picture the same way;
//  3. a camera the browser refuses says why and how to allow it, on screen next to the 📷 that was pressed (it used to
//     sit in the page's top-left corner for 6 s), for each reason (blocked by the browser, by the computer, busy, none);
//  4. the Test Lab's `camera.open` (a drawn picture, `fold`, a refusal) does the same;
//  5. card CAM5: with no video playing the cameras come on in the frame, my friend big and me in the corner; a click on
//     a camera hides it and a click on that person's face brings it back; the pop-out window shows every camera (bug
//     c); after leaving the page and coming back my camera is on again for everyone (bug d).
//
//   built site on wrangler dev:  node scripts/harness/cam-laptop/run.cjs http://localhost:8787 [screenshot folder]
const { chromium } = require('playwright');
const fs = require('fs');

const SITE = process.argv[2] || 'http://localhost:8787';
const OUT = process.argv[3] || '';
if (OUT) fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const check = (ok, label, extra) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && extra !== undefined ? ` → ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : ''}`);
  if (!ok) fails++;
};
const until = async (fn, ms = 20000) => {
  for (let i = 0; i < ms / 200; i++) {
    const v = await fn().catch(() => null);
    if (v) return v;
    await new Promise((r) => setTimeout(r, 200));
  }
  return null;
};
const shot = async (page, name) => OUT && page.screenshot({ path: `${OUT}/${name}.png` });

/** How many frames a picture draws in `ms` (0 = black / stuck). */
const moving = (page, sel, ms = 1200) =>
  page.evaluate(
    async ([sel, ms]) => {
      const v = document.querySelector(sel);
      if (!v || !v.videoWidth) return 0;
      const a = v.getVideoPlaybackQuality().totalVideoFrames;
      await new Promise((r) => setTimeout(r, ms));
      return v.getVideoPlaybackQuality().totalVideoFrames - a;
    },
    [sel, ms],
  );

/** My own camera picture: shown on screen, big enough, not covered at its middle. */
const mine = (page) =>
  page.evaluate(() => {
    const v = document.querySelector('.cam-tile.mine video');
    if (!v) return { shown: false, why: 'no tile' };
    const r = v.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    const inside = r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
    return { shown: !!v.videoWidth && r.width >= 120 && r.height >= 80 && inside && !!hit && v.closest('.cam-tile').contains(hit), w: Math.round(r.width), h: Math.round(r.height), folded: document.getElementById('voice-cams').classList.contains('folded') };
  });

/**
 * The message about a refused camera: on screen, near `anchor` (a selector), with its text. `fail` makes the page's
 * camera open fail with that browser error until `allow()`.
 */
const note = (page, anchor) =>
  page.evaluate((anchor) => {
    const b = document.querySelector('.hint-bubble');
    const a = document.querySelector(anchor)?.getBoundingClientRect();
    if (!b || !a) return null;
    const r = b.getBoundingClientRect();
    // Above or below the button, or (card ROOM1: a button in the upright rail) beside it on its left, level with it.
    const beside = Math.abs(r.right - a.left) < 30 && r.top < a.bottom && r.bottom > a.top;
    const near = beside || (Math.abs(r.left + r.width / 2 - (a.left + a.width / 2)) < Math.max(260, r.width) && (Math.abs(r.bottom - a.top) < 60 || Math.abs(r.top - a.bottom) < 60));
    return { text: b.textContent, near, inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight };
  }, anchor);

async function person(browser, room, name, viewport, saved = {}) {
  const ctx = await browser.newContext({ viewport, permissions: ['microphone', 'camera'] });
  await ctx.addInitScript((saved) => {
    // Seeded once per tab: a later reload keeps what the page saved itself.
    if (!sessionStorage.getItem('lab:seeded')) {
      sessionStorage.setItem('lab:seeded', '1');
      Object.assign(localStorage, { lang: 'en', tipsSeen: '1', 'opt:autoInvite': '0', 'opt:ipNotice:voice': '1', 'opt:voiceCheck': 'skip' }, saved);
    }
    // The test's own switch for a refusing camera (the browser's error name and message).
    const real = MediaDevices.prototype.getUserMedia;
    MediaDevices.prototype.getUserMedia = function (c) {
      const fail = window.__camFail;
      if (fail && c && c.video) return Promise.reject(new DOMException(fail[1], fail[0]));
      const micFail = window.__micFail;
      if (micFail && c && c.audio) return Promise.reject(new DOMException(micFail[1], micFail[0]));
      return real.call(this, c);
    };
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
  return { page, ctx, errors };
}

const join = async (page) => {
  await page.evaluate(() => document.getElementById('voice-join').click());
  return until(() => page.evaluate(() => !document.getElementById('voice-on').hidden));
};

(async () => {
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  for (const [w, h] of [[1366, 768], [1920, 1080]]) {
    const room = `cam${Math.random().toString(36).slice(2, 7)}`;
    // Alex folded the camera window some day before ("−"): the saved choice is there from the start.
    const alex = await person(browser, room, 'Alex', { width: w, height: h }, { 'opt:camFolded': '1' });
    const sam = await person(browser, room, 'Sam', { width: w, height: h });
    await join(alex.page);
    await join(sam.page);

    // ---- 1. 📷 in the Together card ----
    await alex.page.evaluate(() => document.getElementById('voice-cam').click());
    const shown = await until(async () => {
      const m = await mine(alex.page);
      return m.shown ? m : null;
    });
    await shot(alex.page, `${w}-mine`);
    check(!!shown, `${w}: 📷 shows my camera window with my picture (it had been folded before)`, await mine(alex.page));
    const alexId = await alex.page.evaluate(() => document.querySelector('.cam-tile.mine')?.dataset.voiceId);
    const onSam = `#voice-cams .cam-tile[data-voice-id="${alexId}"] video`;
    check(!!(await until(async () => (await moving(sam.page, onSam)) > 3)), `${w}: the friend gets my camera, moving`);
    const samShown = await sam.page.evaluate((sel) => {
      const v = document.querySelector(sel);
      const r = v?.getBoundingClientRect();
      return !!r && r.width >= 120 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
    }, onSam);
    check(samShown, `${w}: the friend's camera window shows it on screen`);

    // CAM5: no video is playing, so the cameras came on in the frame (the video's place).
    check(await alex.page.evaluate(() => document.getElementById('voice-cams').classList.contains('in-frame')), `${w}: with no video playing my camera comes on in the frame`);
    // QAS-12 (QA-S12, 25 Nov sweep): the rail's 📷 looks pressed while my camera is on.
    check(await alex.page.evaluate(() => { const b = document.getElementById('dock-cam'); return b.classList.contains('on') && b.getAttribute('aria-pressed') === 'true'; }), `${w}: QAS-12: the rail's 📷 shows "on" (pressed) while my camera is on`);
    // Folding by hand still works in the window while the cameras stay (the choice is the person's): ⋯ → Minimize.
    await alex.page.evaluate(() => document.querySelector('#voice-cams .cam-frame-btn').click());
    await alex.page.evaluate(() => document.querySelector('#voice-cams .cam-more').click());
    await alex.page.evaluate(() => document.querySelector('#voice-cams .cam-menu-fold')?.click());
    check(!!(await until(() => alex.page.evaluate(() => document.getElementById('voice-cams').classList.contains('folded')))), `${w}: ⋯ → Minimize still folds the window`);
    await alex.page.evaluate(() => document.querySelector('#voice-cams .cam-fold')?.click());

    // ---- 3. Refusals: why, how, next to the 📷 pressed ----
    const reasons = [
      ['NotAllowedError', 'Permission denied', /address bar/],
      ['NotAllowedError', 'Permission denied by system', /Privacy/],
      ['NotReadableError', 'Could not start video source', /Another app/],
      ['NotFoundError', 'Requested device not found', /No camera found/],
    ];
    await alex.page.evaluate(() => document.getElementById('voice-cam').click()); // off
    await until(() => alex.page.evaluate(() => !document.querySelector('.cam-tile.mine')));
    check(await alex.page.evaluate(() => !document.getElementById('dock-cam').classList.contains('on')), `${w}: QAS-12: camera off, the rail's 📷 is no longer "on"`);
    for (const [name, message, want] of reasons) {
      await alex.page.evaluate((f) => (window.__camFail = f), [name, message]);
      await alex.page.evaluate(() => document.getElementById('voice-cam').click());
      const n = await until(() => note(alex.page, '#voice-cam'), 4000);
      check(!!n && want.test(n.text) && n.near && n.inside, `${w}: refused (${message}): the message says why and how, next to the card's 📷`, n);
      await alex.page.waitForTimeout(300);
      await alex.page.mouse.click(5, h - 5); // closes the message
    }
    await shot(alex.page, `${w}-refused`);
    await alex.page.evaluate(() => (window.__camFail = null));

    // ---- 2. The rail's 📷 before joining voice ----
    await alex.page.evaluate(() => document.getElementById('voice-leave').click());
    await until(() => alex.page.evaluate(() => document.getElementById('voice-on').hidden));
    // Night 17 Dec 2026: a refused microphone says why and how too (a phone's Chrome without the system permission, or
    // a mic another app holds, said "try again in a moment"). Since VOICE-LISTEN the window before voice says it, with
    // "Just listen" as the way in.
    const micReasons = [
      ['NotAllowedError', 'Permission denied by system', /Privacy/],
      ['NotReadableError', 'Could not start audio source', /Another app/],
      ['NotFoundError', 'Requested device not found', /No microphone/],
    ];
    for (const [name, message, want] of micReasons) {
      await alex.page.evaluate((f) => (window.__micFail = f), [name, message]);
      await alex.page.evaluate(() => document.getElementById('voice-join').click());
      const n = await until(() => alex.page.evaluate(() => {
        const box = document.querySelector('.confirm-dialog'), text = box?.querySelector('.voice-check-note')?.textContent, r = box?.getBoundingClientRect();
        return text && { text, yes: box.querySelector('[data-confirm=yes]').textContent, inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight };
      }), 4000);
      check(!!n && want.test(n.text) && n.yes === 'Just listen' && n.inside, `${w}: mic refused (${message}): the message says why and how`, n);
      await alex.page.keyboard.press('Escape');
      await until(() => alex.page.evaluate(() => !document.querySelector('.confirm-dialog')));
    }
    await alex.page.evaluate(() => (window.__micFail = null));
    await alex.page.evaluate(() => (window.__camFail = ['NotAllowedError', 'Permission denied']));
    const railShown = await alex.page.evaluate(() => document.getElementById('dock-cam')?.getBoundingClientRect().width > 0);
    if (railShown) {
      await alex.page.evaluate(() => document.getElementById('dock-cam').click());
      const n = await until(() => note(alex.page, '#dock-cam'), 5000);
      check(!!n && /address bar/.test(n.text) && n.near && n.inside, `${w}: the rail's 📷 refused: the message sits next to the rail's 📷`, n);
      await alex.page.mouse.click(5, h - 5);
      await alex.page.evaluate(() => (window.__camFail = null));
      await alex.page.evaluate(() => document.getElementById('voice-leave').click());
      await until(() => alex.page.evaluate(() => document.getElementById('voice-on').hidden));
      await alex.page.evaluate(() => localStorage.setItem('opt:camFolded', '1'));
      await alex.page.evaluate(() => document.getElementById('dock-cam').click());
      check(!!(await until(async () => ((await mine(alex.page)).shown ? true : null))), `${w}: the rail's 📷 joins voice and shows my picture`, await mine(alex.page));
      const railMoving = await until(async () => (await moving(sam.page, onSam)) > 3, 25000);
      if (!railMoving) console.log('debug rail', await sam.page.evaluate(() => [...document.querySelectorAll('#voice-cams .cam-tile')].map((t) => t.dataset.voiceId)), await sam.page.evaluate(() => window.__swmLab?.status?.().filter(([k]) => /Voice|Camera/.test(k))));
      check(!!railMoving, `${w}: after leaving and joining again with the rail's 📷, the friend gets my camera, moving`);
    } else check(false, `${w}: the rail's 📷 is on screen`);
    await alex.page.evaluate(() => (window.__camFail = null));

    // ---- 4. Test Lab ----
    await until(() => alex.page.evaluate(() => !!document.querySelector('.debug-fab')));
    await alex.page.evaluate(() => document.querySelector('.debug-fab').click());
    await until(() => alex.page.evaluate(() => !!window.__swmLab));
    await alex.page.evaluate(() => document.querySelector('.debug-fab').click());
    const labOn = await alex.page.evaluate(() => window.__swmLab.run('camera.open', 'fold'));
    check(labOn.dir !== 'error' && /shown/.test(JSON.stringify(labOn)), `${w}: Test Lab camera.open fold: the folded window opens with the drawn picture`, labOn);
    const labMoving = await until(async () => (await moving(sam.page, onSam)) > 3);
    if (!labMoving) console.log('debug', await moving(alex.page, '.cam-tile.mine video'), await sam.page.evaluate((sel) => { const v = document.querySelector(sel); return v ? [v.videoWidth, v.paused, v.readyState, v.srcObject?.getVideoTracks().map((t) => t.readyState + t.muted)] : 'no video'; }, onSam), await sam.page.evaluate(() => [...document.querySelectorAll('#voice-cams .cam-tile')].map((t) => t.dataset.voiceId + ':' + t.className)));
    check(!!labMoving, `${w}: the friend gets the Test Lab picture, moving`);
    const labNo = await alex.page.evaluate(() => window.__swmLab.run('camera.open', 'system'));
    check(labNo.dir !== 'error' && /camBlockedSystem/.test(JSON.stringify(labNo)), `${w}: Test Lab camera.open system: refused with the computer's reason`, labNo);
    const status = await alex.page.evaluate(() => window.__swmLab.status().find(([k]) => k === 'Camera refused')?.[1] ?? null);
    check(/NotAllowedError/.test(String(status)), `${w}: 📊 Status says why the camera was refused`, status);

    // ---- 5. CAM5 (owner, 23 Nov 2026) ----
    // My camera back on (a real one) and Sam's on too: in Alex's frame Sam is big, Alex small in the corner.
    await alex.page.evaluate(() => document.getElementById('voice-cam').click());
    await until(async () => ((await mine(alex.page)).shown ? true : null));
    await sam.page.evaluate(() => document.getElementById('voice-cam').click());
    const corner = await until(() =>
      alex.page.evaluate(() => {
        const box = document.getElementById('voice-cams');
        const me = box.querySelector('.cam-tile.mine');
        const other = box.querySelector('.cam-tile:not(.mine) video');
        if (!box.classList.contains('in-frame') || !me?.classList.contains('corner') || !other?.videoWidth) return null;
        const a = me.getBoundingClientRect();
        const b = other.getBoundingClientRect();
        return { me: Math.round(a.width), other: Math.round(b.width) };
      }),
    );
    await shot(alex.page, `${w}-frame-2`);
    check(!!corner && corner.other > corner.me * 2, `${w}: CAM5: in the frame my friend is big and I am small in the corner`, corner);
    // A click on Alex's camera opens its menu (CAM9c); "Hide for me" hides it for Sam; a click on Alex's face brings it back.
    await sam.page.click(`#voice-cams .cam-tile[data-voice-id="${alexId}"] .cam-name`);
    const items = await until(() => sam.page.evaluate(() => { const m = document.querySelector('#voice-cams .cam-tile-menu'); return m && !m.hidden ? [...m.querySelectorAll('.cam-menu-item')].map((b) => b.className) : null; }));
    check(!!items && items.some((c) => /cam-tile-mute/.test(c)) && items.some((c) => /cam-tile-hide/.test(c)), `${w}: CAM9c: a click on a friend's camera opens its menu with "Mute for me" and "Hide for me"`, items);
    await sam.page.click('#voice-cams .cam-tile-menu .cam-tile-hide');
    const hiddenOnSam = await until(() => sam.page.evaluate((id) => !document.querySelector(`#voice-cams .cam-tile[data-voice-id="${id}"]`) && !document.querySelector('#voice-cams .cam-hidden-btn').hidden, alexId));
    check(!!hiddenOnSam, `${w}: CAM9c: "Hide for me" hides a friend's camera and 👁 1 shows`);
    await sam.page.evaluate(() => [...document.querySelectorAll('.together-person')].find((b) => /Alex/.test(b.title))?.click());
    check(!!(await until(() => sam.page.evaluate((id) => !!document.querySelector(`#voice-cams .cam-tile[data-voice-id="${id}"]`), alexId))), `${w}: CAM5: a click on their face brings the camera back`);
    // Bug c: the pop-out window shows both cameras (when the browser has Document Picture-in-Picture).
    const pip = await alex.page.evaluate(() => window.__swmLab.run('cam.pip')).then((r) => r?.text ?? String(r), (e) => String(e.message || e));
    if (/a browser with|did not open/.test(pip)) console.log(`skip ${w}: CAM5 bug c (${pip})`);
    else check(/all 2 cameras/.test(pip), `${w}: CAM5 bug c: the pop-out window shows every camera, not one`, pip);
    // Bug d: another page and back (here a reload of the room): voice comes back and my camera with it.
    await alex.page.reload();
    await alex.page.waitForSelector('.room');
    const back = await until(async () => ((await mine(alex.page)).shown ? true : null), 25000);
    check(!!back, `${w}: CAM5 bug d: after leaving the page and coming back my camera is on again`, await mine(alex.page));
    const alexId2 = await alex.page.evaluate(() => document.querySelector('.cam-tile.mine')?.dataset.voiceId);
    check(!!(await until(async () => (await moving(sam.page, `#voice-cams .cam-tile[data-voice-id="${alexId2}"] video`)) > 3, 25000)), `${w}: CAM5 bug d: the friend gets my camera again, moving`);

    check(alex.errors.length === 0 && sam.errors.length === 0, `${w}: no page errors`, [...alex.errors, ...sam.errors]);
    await alex.ctx.close();
    await sam.ctx.close();
  }
  await browser.close();
  console.log(fails ? `\n${fails} FAILED` : '\nall passed');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
