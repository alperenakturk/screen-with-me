// Card CAM12 (owner, 30 Nov 2026): the Meet-like call window. Two computers in voice (Alex, Sam), real fake media.
//  1. In voice with no camera, Chrome's automatic picture-in-picture is armed (the `enterpictureinpicture` handler is
//     set); "switching tabs" (the handler run on a click, as Chrome does) opens the call window with a tile for each
//     person: avatars (no camera), my own tile too. CAM-FILM B1: 320 wide, a row of faces with no camera, the room's
//     colours, three buttons (mic, camera, back to the room) shown only while the pointer is in the window.
//  2. The window's 🎙 mutes me in place (the room's own mic button follows) and unmutes again.
//  3. The window's 📷 turns my camera on in place: my tile shows my picture; B1: no place / full screen buttons in
//     the window (they are in the room tab); a click on a tile goes back.
//  4. Settings → "Show cameras on other tabs" (CAM12: "Open the call window when I switch tabs") off disarms it; on arms it again.
//  5. Leaving voice closes the window and disarms it (CAM14: the silent keeper stops).
//  6. Card CAM14 (owner, 2 Dec 2026): armed, the room page keeps the browser's media session (a silent sound of its
//     own, `kept`), so a film in an iframe can't take Chrome's automatic window away. Closing the window while the room
//     tab shows (Chrome does that when I come back) changes nothing; its ✕ while I'm on another tab keeps it closed for
//     this room (`off`, disarmed, also after a reload) until ⋯ "Show cameras on other tabs".
//  7. Card CAM14: real mouse clicks on the camera bar's place buttons, right to left (full screen, out of full screen,
//     free window): after each click the bar is held with the pressed button under the pointer, the next button right
//     beside it; it goes home when the pointer leaves. The camera count sits ≥ 6 px inside the cameras' corner.
//
//   built site on wrangler dev:  node scripts/harness/cam-call/run.cjs http://localhost:8787
const { chromium } = require('playwright');

const SITE = process.argv[2] || 'http://localhost:8787';
let fails = 0;
const check = (ok, label, extra) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && extra !== undefined ? ` → ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : ''}`);
  if (!ok) fails++;
};
const until = async (fn, ms = 15000) => {
  for (let i = 0; i < ms / 200; i++) {
    const v = await fn().catch(() => null);
    if (v) return v;
    await new Promise((r) => setTimeout(r, 200));
  }
  return null;
};

async function person(browser, room, name) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, permissions: ['microphone', 'camera'] });
  await ctx.addInitScript(() => {
    if (!sessionStorage.getItem('lab:seeded')) {
      sessionStorage.setItem('lab:seeded', '1');
      Object.assign(localStorage, { lang: 'en', tipsSeen: '1', avatar: 'wizard', 'opt:autoInvite': '0', 'opt:ipNotice:voice': '1', 'opt:voiceCheck': 'skip' });
    }
    // Chrome's automatic picture-in-picture runs the page's `enterpictureinpicture` handler when the tab is hidden
    // during a call; headless Chrome never hides a tab, so the test keeps the handler and runs it on a click.
    const set = navigator.mediaSession.setActionHandler.bind(navigator.mediaSession);
    window.__pipHandler = null;
    navigator.mediaSession.setActionHandler = (action, handler) => {
      if (action === 'enterpictureinpicture') window.__pipHandler = handler;
      try {
        set(action, handler);
      } catch {}
    };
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
  await testButtons(page);
  return { page, ctx, errors };
}

/** A test-only button whose click (a real user activation) runs what Chrome runs on a tab switch. */
async function testButtons(page) {
  await page.evaluate(() => {
    const b = document.createElement('button');
    b.id = 'test-tab-switch';
    b.textContent = 'tab switch';
    b.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;width:20px;height:20px;opacity:0.01';
    b.addEventListener('click', () => window.__pipHandler?.());
    // And one that presses a call-window button inside a real click (full screen needs it).
    const p = document.createElement('button');
    p.id = 'test-press';
    p.style.cssText = 'position:fixed;left:24px;top:0;z-index:99999;width:20px;height:20px;opacity:0.01';
    p.addEventListener('click', () => void window.__swmLab.run('cam.call', p.dataset.arg));
    document.body.append(b, p);
  });
}

const call = async (page, arg) => {
  const r = await page.evaluate((a) => window.__swmLab.run('cam.call', a), arg);
  const text = r?.text ?? '';
  try {
    return JSON.parse(text.replace(/^[^{]*/, ''));
  } catch {
    return { error: text };
  }
};
/** `back` closes the window 0.4 s after the room shows: wait for that, then open it again with a "tab switch". */
const reopen = async (page) => {
  await until(async () => !(await call(page)).open, 1500);
  if (!(await call(page)).open) await page.click('#test-tab-switch');
  await until(async () => (await call(page)).open, 4000);
};
const join = async (page) => {
  await page.evaluate(() => document.getElementById('voice-join').click());
  return until(() => page.evaluate(() => !document.getElementById('voice-on').hidden));
};

(async () => {
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const room = `call${Math.random().toString(36).slice(2, 7)}`;
  const alex = await person(browser, room, 'Alex');
  const sam = await person(browser, room, 'Sam');
  const supported = await alex.page.evaluate(() => 'documentPictureInPicture' in window);
  if (!supported) {
    console.log('skip: this Chromium has no Document Picture-in-Picture');
    await browser.close();
    return;
  }
  const before = await call(alex.page);
  check(before.auto === false && before.inCall === false, '1. not in voice: no call window on a tab switch', before);
  await join(alex.page);
  await join(sam.page);
  const armed = await until(async () => {
    const s = await call(alex.page);
    return s.auto && s.inCall ? s : null;
  });
  check(!!armed, '1. in voice (no camera): the call window is armed for a tab switch', await call(alex.page));

  // 1. The "tab switch": Chrome runs the handler, the window opens with everyone. (The size the page asks for is noted:
  // headless Chromium gives the window the page's own size whatever is asked.)
  await alex.page.evaluate(() => {
    const api = window.documentPictureInPicture;
    const ask = api.requestWindow.bind(api);
    api.requestWindow = (o) => ((window.__pipAsk = o), ask(o));
  });
  await alex.page.click('#test-tab-switch');
  const open = await until(async () => {
    const s = await call(alex.page);
    return s.open && s.tiles === 2 ? s : null;
  });
  check(!!open, '1. a tab switch opens the call window with a tile for each person', await call(alex.page));
  const s1 = await call(alex.page);
  check(s1.faces === 2 && s1.cams === 0 && s1.me, '1. cameras off: both show their avatar, my own tile is there', s1);
  check([...(s1.buttons ?? [])].sort().join() === 'back,cam,mic', '1. B1: three buttons: mic, camera, back to the room', s1.buttons);
  const pipLook = await alex.page.evaluate(() => {
    const w = window.documentPictureInPicture?.window;
    if (!w) return null;
    const d = w.document;
    const bar = d.querySelector('.pip-bar');
    const faces = [...d.querySelectorAll('.pip-face')].map((f) => Math.round(f.getBoundingClientRect().width));
    const btn = d.querySelector('.pip-btn')?.getBoundingClientRect();
    const hidden = w.getComputedStyle(bar).opacity === '0';
    d.body.classList.add('hover');
    return { w: window.__pipAsk?.width, h: window.__pipAsk?.height, facesRow: d.body.classList.contains('faces'), faces, btn: btn && Math.round(btn.width), hidden, bg: w.getComputedStyle(d.body).backgroundColor,
      roomBg: getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(), img: !!d.querySelector('.pip-face img')?.naturalWidth };
  });
  check(!!pipLook && pipLook.w === 320 && pipLook.h === 80 && pipLook.facesRow && pipLook.faces.every((f) => f === 52), '1. B1: no camera on: it asks for 320 × 80, a row of 52 px faces', pipLook);
  check(!!pipLook && pipLook.hidden && pipLook.btn === 34, '1. B1: the 34 px round buttons show only while the pointer is in the window', pipLook);
  check(!!pipLook && pipLook.bg !== 'rgb(32, 33, 36)' && !!pipLook.roomBg, '1. B1: the room\'s colours, not Google\'s grey', pipLook);
  check(!!pipLook?.img, '1. the drawn avatar picture loads inside the window', pipLook);

  // 2. Mic in place.
  await call(alex.page, 'mic');
  const muted = await until(() => alex.page.evaluate(() => document.getElementById('voice-mic').classList.contains('muted-mic')), 4000);
  check(!!muted, '2. the window\'s mic button mutes me (the room\'s mic follows)');
  const badge = await until(() => alex.page.evaluate(() => {
    const d = window.documentPictureInPicture?.window?.document;
    const b = d?.querySelector('.pip-tile.mine .pip-mute');
    return b && b.getClientRects().length > 0 ? window.documentPictureInPicture.window.getComputedStyle(b).backgroundColor : null;
  }), 4000);
  check(!!badge, '2. B1: my muted mic shows as a red badge on my tile, without hover', badge);
  await call(alex.page, 'mic');
  check(!!(await until(() => alex.page.evaluate(() => !document.getElementById('voice-mic').classList.contains('muted-mic')), 4000)), '2. and unmutes me again');

  // 3. Camera in place, then the place buttons.
  await call(alex.page, 'cam');
  const camOn = await until(async () => {
    const s = await call(alex.page);
    return s.cams >= 1 ? s : null;
  });
  check(!!camOn, '3. the window\'s camera button turns my camera on; my tile shows my picture', await call(alex.page));
  const s3 = await call(alex.page);
  check([...(s3.buttons ?? [])].sort().join() === 'back,cam,mic' && !s3.buttons?.includes('free') && !s3.buttons?.includes('frame'), '3. B1: with a camera on, still only mic, camera, back (the places are in the room tab)', s3.buttons);
  const camLook = await alex.page.evaluate(() => {
    const d = window.documentPictureInPicture?.window?.document;
    return d ? { facesRow: d.body.classList.contains('faces'), muted: d.querySelectorAll('.pip-mute').length } : null;
  });
  check(!!camLook && !camLook.facesRow, '3. B1: a camera on: tiles, not the faces row', camLook);
  const at = () => alex.page.evaluate(() => (document.querySelector('#voice-cams.in-frame') ? 'frame' : document.querySelector('#voice-cams:not([hidden])') ? 'free' : 'none'));
  // A click on a tile goes back to the room (the window closes once the room shows).
  await reopen(alex.page);
  await alex.page.evaluate(() => window.documentPictureInPicture.window?.document.querySelector('.pip-tile')?.click());
  check(!!(await until(async () => ((await call(alex.page)).open ? null : 1), 3000)), '3. a click on a tile goes back to the room');
  await reopen(alex.page);
  await call(alex.page, 'cam');
  check(!!(await until(async () => ((await call(alex.page)).cams === 0 ? 1 : null), 6000)), '3. camera off again in place: my tile is my avatar again', await call(alex.page));

  // 4. The setting.
  await alex.page.evaluate(() => {
    const box = document.getElementById('opt-callpip');
    box.checked = false;
    box.dispatchEvent(new Event('change'));
  });
  const off = await call(alex.page);
  check(off.auto === false && off.setting === false, '4. setting off: no window on a tab switch', off);
  await alex.page.evaluate(() => {
    const box = document.getElementById('opt-callpip');
    box.checked = true;
    box.dispatchEvent(new Event('change'));
  });
  check((await call(alex.page)).auto === true, '4. setting on again: armed');

  // 6. CAM14's keeper; CAM-TABS (owner, 12 Dec 2026, like Meet): a ✕ closes it for now only, one switch in ⋯ turns it off.
  check((await call(alex.page)).kept === true, '6. armed: the room page keeps the media session (silent keeper playing)', await call(alex.page));
  await reopen(alex.page);
  // ✕ while I'm on another tab (headless Chrome never hides a tab: the page is told it is hidden).
  await alex.page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
    window.documentPictureInPicture.window?.close();
  });
  // wait-ok: CAM14 looked 0.6 s after a close; nothing may happen now, so wait past that
  await alex.page.waitForTimeout(900);
  await alex.page.evaluate(() => delete document.visibilityState);
  const afterX = await call(alex.page);
  check(afterX.auto === true && afterX.kept === true && afterX.open === false && !('off' in afterX), '6. ✕ on another tab: closed for now only, still armed (no memory)', afterX);
  await alex.page.click('#test-tab-switch');
  check(!!(await until(async () => (await call(alex.page)).open, 4000)), '6. the next tab switch opens it again', await call(alex.page));
  // An old CAM14 memory is ignored and removed after a reload.
  await alex.page.evaluate(() => localStorage.setItem(`callPipOff:${location.pathname.split('/').pop()}`, '1'));
  const reload = async () => {
    await alex.page.reload();
    await alex.page.waitForSelector('.room');
    await until(() => alex.page.evaluate(() => !!window.__swmLab));
    await testButtons(alex.page);
    await until(() => alex.page.evaluate(() => !document.getElementById('voice-on').hidden), 15000);
  };
  await reload();
  const oldKey = await until(() => alex.page.evaluate(() => !Object.keys(localStorage).some((k) => k.startsWith('callPipOff:') && localStorage.getItem(k)) || null), 6000);
  check(!!oldKey && (await call(alex.page)).auto === true, '6. an old per-room ✕ memory: ignored (armed) and removed', await call(alex.page));
  // The ⋯ toggle: always offered, ✓ while on, the same switch as Settings.
  await alex.page.evaluate(() => document.getElementById('voice-cam').click());
  await until(() => alex.page.evaluate(() => !!document.querySelector('#voice-cams .cam-tile video')), 15000);
  // wait-ok: the new camera's bar settles before ⋯ is pressed
  await alex.page.waitForTimeout(800);
  const menuItem = () => alex.page.evaluate(() => {
    document.querySelector('#voice-cams .cam-more').click();
    const b = document.querySelector('.cam-menu-tabs');
    return b ? { text: b.textContent, role: b.getAttribute('role'), checked: b.getAttribute('aria-checked'), mark: getComputedStyle(b, '::before').visibility } : null;
  });
  const onItem = await menuItem();
  check(onItem?.text === 'Show cameras on other tabs' && onItem.role === 'menuitemcheckbox' && onItem.checked === 'true' && onItem.mark === 'visible', '6. ⋯ offers "✓ Show cameras on other tabs" while on', onItem);
  await alex.page.evaluate(() => document.querySelector('.cam-menu-tabs').click());
  const switchedOff = await call(alex.page);
  const box = () => alex.page.evaluate(() => document.getElementById('opt-callpip').checked);
  check(switchedOff.auto === false && switchedOff.setting === false && switchedOff.kept === false && (await box()) === false, '6. ⋯ off: no window on a tab switch, keeper stopped, the settings switch follows', { ...switchedOff, box: await box() });
  const offItem = await menuItem();
  check(offItem?.text === 'Show cameras on other tabs' && offItem.checked === 'false' && offItem.mark === 'hidden', '6. ⋯ still offers it, without ✓, while off', offItem);
  await alex.page.keyboard.press('Escape');
  await reload();
  check((await call(alex.page)).auto === false && (await box()) === false, '6. off survives a reload', { ...(await call(alex.page)), box: await box() });
  await alex.page.evaluate(() => {
    const b = document.getElementById('opt-callpip');
    b.checked = true;
    b.dispatchEvent(new Event('change'));
  });
  await alex.page.evaluate(() => document.querySelector('#voice-cams .cam-tile video') || document.getElementById('voice-cam').click());
  await until(() => alex.page.evaluate(() => !!document.querySelector('#voice-cams .cam-tile video')), 15000);
  // wait-ok: the camera's bar settles before ⋯ is pressed
  await alex.page.waitForTimeout(800);
  const backOn = await menuItem();
  check((await call(alex.page)).auto === true && backOn?.checked === 'true', '6. the settings switch on: armed, and ⋯ shows ✓', { ...(await call(alex.page)), item: backOn });
  await alex.page.keyboard.press('Escape');
  const toggled = await call(alex.page, 'toggle');
  check(toggled.auto === false && toggled.setting === false && (await box()) === false, '6. Test Lab cam.call toggle: off, the switch follows', toggled);
  const toggledBack = await call(alex.page, 'toggle');
  check(toggledBack.auto === true && (await box()) === true, '6. toggle again: on', toggledBack);

  // 7. CAM14: the place buttons stay under the pointer, right to left.
  if ((await at()) !== 'frame') await alex.page.evaluate(() => window.__swmLab.run('frame.videoStarts'));
  await alex.page.evaluate(() => document.querySelector('#voice-cams.in-frame') || document.querySelector('#voice-cams .cam-frame-btn').click());
  await until(async () => ((await at()) === 'frame' ? 1 : null), 4000);
  const centre = (sel) => alex.page.evaluate((sel) => {
    const e = [...document.querySelectorAll(sel)].find((x) => x.getBoundingClientRect().width);
    const r = e?.getBoundingClientRect();
    return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : null;
  }, sel);
  const under = (p) => alex.page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('button')?.className ?? '', p);
  const tile = await centre('#voice-cams .cam-tile');
  await alex.page.mouse.move(tile.x, tile.y);
  await alex.page.waitForTimeout(300);
  const inset = JSON.parse((await alex.page.evaluate(() => window.__swmLab.run('cam.stick'))).text.replace(/^[^{]*/, ''));
  check(inset.countInset >= 6, '7. the camera count sits inside the cameras\' corner (≥ 6 px)', inset);
  const p = await centre('.cam-fs-btn');
  await alex.page.mouse.move(p.x, p.y);
  await alex.page.mouse.click(p.x, p.y);
  await until(() => alex.page.evaluate(() => !!document.fullscreenElement), 3000);
  // wait-ok: full screen just came: the held bar is re-placed on fullscreenchange for a moment
  await alex.page.waitForTimeout(700);
  check((await under(p)).includes('cam-fs-btn'), '7. full screen: the ⛶ button is still under the pointer', await under(p));
  const held = JSON.parse((await alex.page.evaluate(() => window.__swmLab.run('cam.stick'))).text.replace(/^[^{]*/, ''));
  check(held.stuck && held.underPointer.includes('cam-fs-btn'), '7. Test Lab cam.stick: held, ⛶ under the pointer', held);
  await alex.page.mouse.click(p.x, p.y);
  await until(() => alex.page.evaluate(() => !document.fullscreenElement), 3000);
  // wait-ok: full screen just went: same
  await alex.page.waitForTimeout(700);
  check((await at()) === 'frame' && (await under(p)).includes('cam-fs-btn'), '7. out of full screen: the ⛶ button is still under the pointer', { at: await at(), under: await under(p) });
  const f = await centre('.cam-frame-btn');
  check(Math.abs(f.y - p.y) < 2 && p.x - f.x > 0 && p.x - f.x < 50, '7. the free-window button right beside it (same row, left)', { f, p });
  await alex.page.mouse.move(f.x, f.y, { steps: 3 });
  await alex.page.mouse.click(f.x, f.y);
  // wait-ok: the free window just came: the held bar settles (0.3 s)
  await alex.page.waitForTimeout(700);
  check((await at()) === 'free' && (await under(f)).includes('cam-frame-btn'), '7. free window: the 🖼 button is still under the pointer', { at: await at(), under: await under(f) });
  await alex.page.mouse.move(f.x + 260, f.y + 260, { steps: 5 });
  // wait-ok: the pointer left mid-settle: the bar goes home once the settle ends
  await alex.page.waitForTimeout(1500);
  check(await alex.page.evaluate(() => !!document.querySelector('#voice-cams > .cam-bar')), '7. the pointer leaves: the bar goes home into the camera window');
  await alex.page.evaluate(() => document.getElementById('voice-cam').click());

  // 5. Leaving voice closes it.
  await reopen(alex.page);
  await alex.page.evaluate(() => document.getElementById('voice-leave').click());
  const left = await until(async () => {
    const s = await call(alex.page);
    return !s.open && !s.auto ? s : null;
  });
  check(!!left, '5. leaving voice closes the call window and disarms it', await call(alex.page));
  check((await call(alex.page)).kept === false, '5. and the silent keeper stops', await call(alex.page));

  for (const p of [alex, sam]) check(!p.errors.length, 'no page errors', p.errors.slice(0, 3));
  await browser.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : '\n✓ The call window follows the call');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
