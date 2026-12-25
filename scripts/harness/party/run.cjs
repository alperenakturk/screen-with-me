// Card PARTY1: the room's party lights. Alex (computer, English), Sam (computer, Turkish) and a phone in one room:
//   - ⋯ More holds the switch (On / Off, reachable with the arrow keys); a press lights the room for everyone, the others
//     read who did it (their language; not over the video, not over a button), and it is in the room's activity.
//   - The lights lie behind everything: not one pixel of them on the player, no pointer events, hidden from readers.
//   - Calm: a drift ≥ 12 s, a colour ≥ 6 s, a fleck ≥ 6 s over a point; still with reduced motion or a hidden tab.
//   - The video pauses: a little dimmer; it plays: back. Full screen: nothing.
//   - Settings → "Party lights" off: only my screen; a reload keeps the room's lights and my choice.
//   - Phone: the 😀 sheet has the row (≥ 44 px), it switches the room off again; the Me tab has my own switch.
//   - "Only the host controls": a guest's row is locked. Test Lab `party.lights` answers.
// Contrast with the lights on is the contrast harness's (`PAGES=join,room,party`). YouTube's player is the stand-in.
//   npm run build && (cd apps/server && npx wrangler dev --port 8787 --var SWM_LAB_SERVER:1)
//   node scripts/harness/party/run.cjs [http://localhost:8787]
const { chromium, devices } = require('playwright');
const { fakeYouTube } = require('../fake-youtube.cjs');
const { phoneReady } = require('../phone-ready.cjs');
const SITE = process.argv[2] || 'http://localhost:8787';
let fails = 0;
const check = (ok, label, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${extra !== '' ? ' → ' + extra : ''}`);
  if (!ok) fails++;
};
const { defaultBrowserType, ...PHONE } = devices['Pixel 7'];
const LIT = '.party-lights.lit';

/** Whether one pixel of `clip` differs between now and the page with its lights painted a loud flat colour. */
async function lightsShowIn(page, clip) {
  const loud = await page.addStyleTag({ content: '.party-lights { transition: none !important; opacity: 1 !important; background: #0f0 !important; }' });
  const shot = async () => 'data:image/png;base64,' + (await page.screenshot({ clip })).toString('base64');
  const on = await shot();
  await loud.evaluate((n) => (n.textContent = '.party-lights { display: none !important; }'));
  const off = await shot();
  await loud.evaluate((n) => n.remove());
  return page.evaluate(async ([a, b]) => {
    const read = async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const c = document.createElement('canvas');
      [c.width, c.height] = [img.width, img.height];
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      return g.getImageData(0, 0, c.width, c.height).data;
    };
    const [x, y] = [await read(a), await read(b)];
    let differ = 0;
    for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i + 1] - y[i + 1]) > 6) differ++;
    return differ;
  }, [on, off]);
}

(async () => {
  const browser = await chromium.launch({ args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
  const room = `party${Math.random().toString(36).slice(2, 8)}`;
  async function enter(name, lang, opts) {
    const ctx = await browser.newContext(opts);
    await fakeYouTube(ctx, { duration: 600 });
    await ctx.addInitScript((l) => {
      if (localStorage.getItem('tipsSeen')) return;
      for (const [k, v] of Object.entries({ tipsSeen: '1', introSeen: '1', lang: l, theme: 'gece', 'opt:autoInvite': '0' })) localStorage.setItem(k, v);
    }, lang);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => check(false, `${name}: no page error`, e.message));
    await page.goto(`${SITE}/r/${room}?debug=1`);
    await page.fill('#name', name);
    await page.click('#name-form button.primary');
    await page.waitForSelector('#chat-input', { state: 'attached' });
    await phoneReady(page);
    return page;
  }
  const introGone = (page) => page.waitForFunction(() => !document.querySelector('.swm-intro'), null, { timeout: 20000 });
  const lit = (page, on) => page.waitForFunction((o) => document.documentElement.classList.contains('party-on') === o, on, { timeout: 15000 });
  const row = '.room-more-pop [role="menuitemcheckbox"]';
  const openMore = async (page) => {
    await page.click('#room-more');
    await page.waitForSelector(row);
  };

  const alex = await enter('Alex', 'en', { viewport: { width: 1366, height: 768 } });
  const sam = await enter('Sam', 'tr', { viewport: { width: 820, height: 1000 } });
  await alex.fill('#media-input', 'https://www.youtube.com/watch?v=aqz-KE-bpKQ');
  await alex.press('#media-input', 'Enter');
  await alex.waitForSelector('.player-wrap iframe', { timeout: 15000 });
  await alex.waitForFunction(() => document.querySelector('.player-wrap iframe') && !document.querySelector('.frame-empty:not([hidden])'));

  // The switch in ⋯ More.
  check((await alex.locator('.party-lights').count()) === 0, 'a room starts without party lights');
  await openMore(alex);
  const before = await alex.locator(row).evaluate((n) => ({ on: n.getAttribute('aria-checked'), text: n.textContent, focus: document.activeElement === n }));
  check(before.on === 'false' && before.text === 'Party lightsoff' && before.focus, '⋯ More: "Party lights · Off" is the first row, the keyboard starts on it', JSON.stringify(before));
  await alex.keyboard.press('ArrowDown');
  await alex.keyboard.press('ArrowUp');
  check(await alex.locator(row).evaluate((n) => document.activeElement === n), 'the arrow keys walk over it like over the other rows');

  // On for everyone, said once to the others.
  await alex.keyboard.press('Enter');
  await Promise.all([lit(alex, true), lit(sam, true)]);
  check(true, 'one press: the lights come on for both');
  await sam.waitForSelector('#party-note');
  const note = await sam.evaluate(() => {
    const n = document.querySelector('#party-note');
    const r = n.getBoundingClientRect();
    const over = (e) => {
      const b = e.getBoundingClientRect();
      return b.width > 0 && b.height > 0 && b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top;
    };
    return { text: n.lastElementChild.textContent, role: n.getAttribute('role'), over: [...document.querySelectorAll('.player-wrap, .topbar a, .topbar button, .room button, .room input')].filter(over).map((e) => e.id || e.className), inside: r.left >= 0 && r.right <= innerWidth };
  });
  check(note.text === 'Alex parti ışıklarını açtı' && note.role === 'status', 'the other person reads who did it, in their language', note.text);
  check(!note.over.length && note.inside, 'the note lies on no button and not on the video', note.over.join(', '));
  check((await alex.locator('#party-note').count()) === 0, 'whoever pressed gets no note');
  check(await sam.evaluate(() => document.querySelector('.chat-list, #chat-list')?.textContent.includes('parti ışıklarını açtı')), "it is in the room's activity too");
  await openMore(alex);
  check((await alex.locator(row).getAttribute('aria-checked')) === 'true', '⋯ More now says On');
  await alex.keyboard.press('Escape');

  // Behind everything.
  const layer = await alex.evaluate(() => {
    const l = document.querySelector('.party-lights');
    const s = getComputedStyle(l);
    return { hidden: l.getAttribute('aria-hidden'), z: s.zIndex, pointer: s.pointerEvents, parent: l.parentElement.tagName, focusable: l.querySelectorAll('a, button, [tabindex]').length, fade: s.transitionDuration };
  });
  check(layer.hidden === 'true' && layer.z === '-1' && layer.pointer === 'none' && layer.parent === 'BODY' && !layer.focusable, 'a decoration layer behind the room', JSON.stringify(layer));
  // Inside the player's round corners (the ground shows beside those); the "Enjoy the show" card has to be gone first.
  for (const [who, page] of [['1366', alex], ['820', sam]]) {
    await introGone(page);
    const b = await page.locator('.player-wrap').boundingBox();
    const onVideo = await lightsShowIn(page, { x: b.x + 14, y: b.y + 14, width: b.width - 28, height: b.height - 28 });
    check(onVideo === 0, `${who} px: not one pixel of the light on the player`, onVideo);
  }
  const ground = await lightsShowIn(alex, { x: 0, y: 70, width: 20, height: 600 });
  check(ground > 1000, "the room's own ground does take the light (the check above can see it)", ground);
  const bubble = await alex.evaluate(async () => {
    const input = document.querySelector('#chat-input');
    input.value = 'what a night';
    document.querySelector('#chat-form').requestSubmit();
    for (let i = 0; i < 50 && ![...document.querySelectorAll('.msg-text, .bubble, .chat-text')].some((n) => n.textContent.includes('what a night')); i++) await new Promise((r) => setTimeout(r, 100));
    return document.body.textContent.includes('what a night');
  });
  check(bubble, 'the chat works on as before');

  // Calm.
  const pace = await alex.evaluate(() => {
    const l = document.querySelector('.party-lights');
    const anims = l.getAnimations({ subtree: true }).filter((a) => a.animationName);
    const of = (re) => anims.filter((a) => re.test(a.animationName)).map((a) => a.effect.getTiming().duration / 1000);
    const flecks = document.querySelector('.party-flecks');
    const spots = [...flecks.querySelectorAll('ellipse')].map((e) => parseFloat(getComputedStyle(e).rx));
    const speed = flecks.getBoundingClientRect().width / 2 / of(/turn/)[0];
    const props = new Set(anims.flatMap((a) => a.effect.getKeyframes().flatMap((k) => Object.keys(k))).filter((k) => !['offset', 'computedOffset', 'easing', 'composite'].includes(k)));
    return { drift: Math.min(...of(/drift/)), glow: Math.min(...of(/glow/)), fleck: Math.round((Math.min(...spots) / speed) * 10) / 10, fade: parseFloat(getComputedStyle(l).transitionDuration), props: [...props].sort().join() };
  });
  check(pace.drift >= 12 && pace.glow >= 6 && pace.fleck >= 6 && pace.fade >= 6, 'calm: slow drift, slow colours, a fleck brightens a point over 6 s or more, on / off fades 6 s', JSON.stringify(pace));
  check(pace.props === 'opacity,transform', 'only transform and opacity move', pace.props);

  // The video pauses: dimmer; it plays: back.
  const dim = (page, on) => page.waitForFunction((o) => document.querySelector('.party-lights')?.classList.contains('dim') === o, on, { timeout: 15000 });
  await alex.evaluate(() => document.activeElement?.blur());
  await dim(alex, false);
  // Space / K acts on my own player, which follows the room a moment later: press again until the room has followed.
  // A press while the player loads can be lost to the engine's half-second look (card SYNC4). So the next one comes at
  // another moment of that half second: 2.4 s later, not 3 s, which met the same moment every time.
  const press = async (on) => {
    for (let i = 0; i < 30 && (await alex.evaluate(() => document.querySelector('.party-lights').classList.contains('dim'))) !== on; i++) {
      if (i % 8 === 0) await alex.keyboard.press('k');
      await alex.waitForTimeout(300);
    }
    await Promise.all([dim(alex, on), dim(sam, on)]);
  };
  await press(true);
  await press(false);
  check(true, 'a pause dims the lights a little for everyone, a play brings them back');

  // A hidden tab holds still.
  const held = await alex.evaluate(() => {
    const state = () => getComputedStyle(document.querySelector('.party-gel')).animationPlayState;
    const seen = [state()];
    for (const hidden of [true, false]) {
      Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
      document.dispatchEvent(new Event('visibilitychange'));
      seen.push(state());
    }
    delete document.hidden;
    return seen.map((s) => s.split(',')[0]).join();
  });
  check(held === 'running,paused,running', 'a hidden tab holds the lights still', held);

  // Reduced motion: a still glow.
  await sam.emulateMedia({ reducedMotion: 'reduce' });
  const still = await sam.evaluate(() => ({ moving: document.querySelector('.party-lights').getAnimations({ subtree: true }).filter((a) => a.animationName).length, flecks: getComputedStyle(document.querySelector('.party-flecks')).display, glow: Number(getComputedStyle(document.querySelector('.party-gel')).opacity) > 0.3 }));
  check(still.moving === 0 && still.flecks === 'none' && still.glow, 'reduced motion: a still coloured glow', JSON.stringify(still));
  await sam.emulateMedia({ reducedMotion: 'no-preference' });

  // The video on the whole screen: no ground of ours, no lights.
  const full = await alex.evaluate(() => {
    const t = document.querySelector('.theater');
    t.classList.add('fake-fs');
    const shown = getComputedStyle(document.querySelector('.party-lights')).display;
    t.classList.remove('fake-fs');
    return shown;
  });
  check(full === 'none', 'full screen: no lights at all', full);

  // The Test Lab reads them.
  await sam.waitForFunction(() => window.__swmLab?.list().some((c) => c.id === 'party.lights'), null, { timeout: 20000 });
  const lab = JSON.parse(await sam.evaluate(() => window.__swmLab.run('party.lights').then((r) => r.text.slice(r.text.indexOf('{')))));
  check(lab.lit && lab.behind && lab.shows && lab.moving > 0 && lab.forMe, 'Test Lab party.lights writes the state', JSON.stringify(lab));

  // Off for me only, kept over a reload.
  const mine = (page, on) => page.evaluate((o) => {
    const box = document.querySelector('#opt-party');
    if (box.checked !== o) box.click();
    return box.closest('label').querySelector('b').textContent;
  }, on);
  const label = await mine(sam, false);
  await lit(sam, false);
  await sam.waitForSelector('.party-lights', { state: 'detached', timeout: 15000 });
  check(label === 'Parti ışıkları' && (await alex.locator(LIT).count()) === 1, 'Settings → "Party lights" off: my screen only', label);
  await sam.reload();
  await sam.waitForSelector('#chat-input', { state: 'attached' });
  await sam.waitForFunction(() => document.querySelector('.together-card')?.textContent.includes('Alex'), null, { timeout: 15000 });
  check(!(await sam.evaluate(() => document.documentElement.classList.contains('party-on'))) && !(await sam.isChecked('#opt-party')), 'a reload keeps my choice');
  await mine(sam, true);
  await lit(sam, true);
  await alex.reload();
  await lit(alex, true);
  check(true, "a reload finds the room's lights on");

  // Only the host controls: a guest's row is locked.
  await alex.evaluate(() => document.querySelector('#opt-hostonly').click());
  await sam.waitForFunction((r) => {
    document.querySelector('#room-more').click();
    const locked = document.querySelector(r)?.getAttribute('aria-disabled') === 'true';
    if (!locked) document.querySelector('#room-more').click();
    return locked;
  }, row, { timeout: 15000, polling: 500 });
  const why = await sam.locator(row).getAttribute('title');
  check(!!why, '"Only the host controls": a guest finds the row locked, with the reason', why);
  await sam.keyboard.press('Escape');
  await alex.evaluate(() => document.querySelector('#opt-hostonly').click());

  // A phone: the 😀 sheet.
  const phone = await enter('Robin', 'en', PHONE);
  await lit(phone, true);
  await introGone(phone);
  const video = await phone.locator('.player-wrap').boundingBox();
  check((await lightsShowIn(phone, { x: 0, y: video.y + 1, width: video.width, height: video.height - 2 })) === 0, 'phone: not one pixel of the light on the player');
  await phone.tap('#chat-react');
  await phone.waitForSelector('.ph-tray-party', { state: 'visible' });
  const tray = await phone.locator('.ph-tray-party').evaluate((n) => ({ h: Math.round(n.getBoundingClientRect().height), on: n.getAttribute('aria-checked'), role: n.getAttribute('role'), text: n.textContent, inside: n.getBoundingClientRect().bottom <= innerHeight }));
  check(tray.h >= 44 && tray.on === 'true' && tray.role === 'switch' && tray.inside && /Party lights\s*on$/.test(tray.text), 'phone: the 😀 sheet has the switch, a finger high, says On', JSON.stringify(tray));
  await phone.tap('.ph-tray-party');
  await Promise.all([lit(phone, false), lit(alex, false), lit(sam, false)]);
  check(!(await phone.isVisible('.ph-tray-party')), 'phone: a tap switches the room off for everyone, and the sheet closes');
  await alex.waitForSelector('#party-note');
  check((await alex.textContent('#party-note span:last-child')) === 'Robin turned the party lights off', 'the others read who switched them off');
  await alex.waitForSelector('.party-lights', { state: 'detached', timeout: 15000 });
  check(true, 'after the fade the layer is gone from the page');
  await phone.tap('[data-ph-tab="me"]');
  await phone.waitForSelector('#opt-party', { state: 'visible', timeout: 10000 });
  check(true, 'phone: the Me tab has my own switch');

  await browser.close();
  console.log(fails ? `✗ ${fails} failed` : '✓ Party lights');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
