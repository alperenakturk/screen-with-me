// Card ROOM2 (owner, 2 Dec 2026): the Shorts and room leftovers.
//   1 opening 💬 in the Shorts view moves nothing (checked in shorts-chat);
//   2 the people circles: medium by default, small / large from Settings → My screen (kept in this browser);
//   3 typing in the feed drawer's box while the room changes keeps every letter where it was typed;
//   4 a feed that starts reaches everyone as one clear card, never over the video;
//   5 a guest may switch 🔁 Loop until the host turns "Everyone can use loop" off;
//   6 a guest gets the room rules that are everyone's as switches, the host-only ones only in the summary;
//   7 no idle <video> in the page (a browser speed extension drew its "1.00" over the logo).
// A computer pair (1366 + 1920) and a phone with a computer friend. YouTube's answers are faked (no key locally).
//   npm run build && (cd apps/server && npx wrangler dev --port 8787)
//   NODE_PATH=$(npm root -g) node scripts/harness/room2/run.cjs [http://localhost:8787] [out-dir]
const { fakeYouTube } = require('../fake-youtube.cjs');
const { phoneReady } = require('../phone-ready.cjs');
const { chromium, devices } = require('playwright');

const SITE = process.argv[2] || 'http://localhost:8787';
const OUT = process.argv[3] || require('os').tmpdir();
let fails = 0;
const check = (ok, label, extra) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${extra === undefined ? '' : ` → ${JSON.stringify(extra)}`}`);
  if (!ok) fails++;
};

async function fakeSearch(ctx) {
  await ctx.route('**/api/youtube/**', (route) => {
    const items = Array.from({ length: 10 }, (_, i) => ({ id: `fk${String(i).padStart(9, '0')}`, title: `Fake ${i}`, channel: 'C', duration: 30, live: false, short: true }));
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ items }) });
  });
}

async function open(browser, room, name, options) {
  const ctx = await browser.newContext(options);
  await fakeYouTube(ctx);
  await fakeSearch(ctx);
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('tipsSeen', '1');
      localStorage.setItem('opt:autoInvite', '0');
    } catch {}
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${SITE}/r/${room}?debug=1`);
  await page.fill('#name', name);
  await page.click('#name-form button.primary');
  await page.waitForSelector('#chat-input', { state: 'attached' });
  await phoneReady(page);
  return { ctx, page, errors };
}

const lab = async (page, id, arg) => {
  const text = (await page.evaluate(async ([i, a]) => (await window.__swmLab.run(i, a)).text, [id, arg])) ?? '';
  try {
    return JSON.parse(text.replace(/^\S+\s/, ''));
  } catch {
    return text;
  }
};
const rect = (page, sel) =>
  page.evaluate((s) => {
    const r = document.querySelector(s)?.getBoundingClientRect();
    return r && r.width ? { x: Math.round(r.x), y: Math.round(r.y), r: Math.round(r.right), b: Math.round(r.bottom) } : null;
  }, sel);
const meets = (a, b) => !!a && !!b && a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b;
/** Change a switch or select in the (closed) settings window as its own change event would. */
const setControl = (page, sel, value) =>
  page.evaluate(([s, v]) => {
    const node = document.querySelector(s);
    if (typeof v === 'boolean') node.checked = v;
    else node.value = v;
    node.dispatchEvent(new Event('change', { bubbles: true }));
  }, [sel, value]);
const shortsOn = (page) => page.waitForFunction(() => document.documentElement.classList.contains('shorts-view'), null, { timeout: 15000 });

(async () => {
  const browser = await chromium.launch();

  // ---- Round 1: two computers ----
  {
    const room = `rmtwo${Math.random().toString(36).slice(2, 7)}`;
    const alex = await open(browser, room, 'Alex', { viewport: { width: 1366, height: 768 } });
    const sam = await open(browser, room, 'Sam', { viewport: { width: 1920, height: 1080 } });
    const a = alex.page;
    const s = sam.page;
    if (!(await a.isVisible('#media-input'))) await a.click('#add-toggle').catch(() => {});
    await a.fill('#media-input', 'https://www.youtube.com/shorts/aqz-KE-bpKQ');
    await a.click('#media-form button[value=load]');
    await shortsOn(a);
    await shortsOn(s);
    await a.waitForFunction(() => !!document.querySelector('.room.shorts .seat-av')?.offsetWidth, null, { timeout: 10000 });

    // 7: nothing a speed extension could badge at 0,0.
    const videos = await a.evaluate(() => ({ videos: document.querySelectorAll('video').length, live: !!document.getElementById('live-video') }));
    check(videos.videos === 0 && !videos.live, '7: no idle <video> in the page (no stream, no camera)', videos);

    // 2: medium by default, then small and large.
    const px = async (page) => (await lab(page, 'shorts.state')).seatPx;
    check((await px(a)) === 96, '2: the circles are medium (96 px) by default on a computer', await px(a));
    await setControl(a, '#opt-seatsize', 'l');
    await a.waitForTimeout(200);
    const large = await px(a);
    const videoBox = await rect(a, '.player-wrap');
    const seatBox = await rect(a, '#seats-l .seat-av');
    const scroll = await a.evaluate(() => document.documentElement.scrollHeight > innerHeight || document.documentElement.scrollWidth > innerWidth);
    check(large === 116 && !meets(seatBox, videoBox) && !scroll, '2: large is 116 px, beside the video, no scrolling', { large, seatBox, videoBox, scroll });
    await a.screenshot({ path: `${OUT}/room2-seats-large-1366.png` });
    await setControl(a, '#opt-seatsize', 's');
    await a.waitForTimeout(200);
    check((await px(a)) === 80 && (await a.evaluate(() => localStorage.getItem('opt:seatSize'))) === 's', '2: small is 80 px and is kept in this browser', await px(a));
    await a.reload();
    await shortsOn(a);
    await a.waitForFunction(() => !!document.querySelector('.room.shorts .seat-av')?.offsetWidth, null, { timeout: 10000 });
    check((await px(a)) === 80 && (await a.inputValue('#opt-seatsize')) === 's', '2: a reload keeps the size', await px(a));
    await setControl(a, '#opt-seatsize', 'm');

    // 5: a guest switches loop for the room; the host can take it back.
    await s.click('#shorts-loop');
    await a.waitForFunction(() => document.getElementById('shorts-loop').getAttribute('aria-pressed') === 'true', null, { timeout: 5000 }).catch(() => {});
    check((await a.getAttribute('#shorts-loop', 'aria-pressed')) === 'true', '5: Sam (a guest) turns 🔁 Loop on for everyone');
    check((await lab(s, 'shorts.state')).loop === true && (await a.isChecked('#opt-loopall')), '5: "Everyone can use loop" starts on');
    await setControl(a, '#opt-loopall', false);
    await s.waitForFunction(() => document.getElementById('shorts-loop').title.length > 0 && document.getElementById('opt-loopall').checked === false, null, { timeout: 5000 }).catch(() => {});
    await s.click('#shorts-loop');
    await s.waitForSelector('.hint-bubble', { timeout: 5000 }).catch(() => {});
    const locked = { pressed: await a.getAttribute('#shorts-loop', 'aria-pressed'), may: (await lab(s, 'shorts.state')).loop, hint: await s.evaluate(() => document.querySelector('.hint-bubble')?.textContent ?? '') };
    check(locked.pressed === 'true' && locked.may === false && /host/i.test(locked.hint), '5: switched off, Sam\'s 🔁 only says the host switches it', locked);
    await setControl(a, '#opt-loopall', true);

    // 6: the guest's room rules: the open switches work, the host-only ones are only in the summary.
    const rules = await s.evaluate(() => {
      const shown = (id) => getComputedStyle(document.getElementById(id).closest('.set-row')).display !== 'none';
      return {
        mine: document.querySelector('.host-box').classList.contains('mine'),
        wait: { shown: shown('opt-wait'), on: !document.getElementById('opt-wait').disabled },
        countdown: { shown: shown('opt-countdown'), on: !document.getElementById('opt-countdown').disabled },
        autoNext: !document.getElementById('opt-autonext').disabled,
        hostOnly: shown('opt-hostonly'),
        knock: shown('opt-knock'),
        summary: [...document.querySelectorAll('#rules-summary li')].length,
      };
    });
    check(!rules.mine && rules.wait.shown && rules.wait.on && rules.countdown.shown && rules.countdown.on && rules.autoNext && !rules.hostOnly && !rules.knock && rules.summary > 0, '6: a guest gets "wait", "countdown" and auto-next as switches; host-only rules stay in the summary', rules);
    await setControl(s, '#opt-countdown', false);
    await a.waitForFunction(() => document.getElementById('opt-countdown').checked === false, null, { timeout: 5000 }).catch(() => {});
    check(!(await a.isChecked('#opt-countdown')), '6: Sam turns the countdown off for the room');
    await setControl(a, '#opt-hostonly', true);
    await s.waitForFunction(() => document.getElementById('opt-countdown').disabled, null, { timeout: 5000 }).catch(() => {});
    check(await s.evaluate(() => document.getElementById('opt-countdown').disabled && document.getElementById('opt-wait').disabled && document.getElementById('opt-autonext').disabled), '6: in host mode the playback rules lock for guests');
    await setControl(a, '#opt-hostonly', false);
    await s.waitForFunction(() => !document.getElementById('opt-countdown').disabled, null, { timeout: 5000 }).catch(() => {});

    // 3: typing in the feed drawer while the room changes (Sam flips the countdown, which redraws the drawer).
    await a.click('#shorts-feed');
    await a.waitForSelector('#feed-topic');
    await a.click('#feed-topic');
    await a.keyboard.type('ya', { delay: 60 });
    await setControl(s, '#opt-countdown', true);
    await a.waitForFunction(() => document.getElementById('opt-countdown').checked, null, { timeout: 5000 });
    await a.keyboard.type('zı', { delay: 60 });
    await a.keyboard.press('ArrowLeft');
    await a.keyboard.press('ArrowLeft');
    await setControl(s, '#opt-countdown', false);
    await a.waitForFunction(() => !document.getElementById('opt-countdown').checked, null, { timeout: 5000 });
    await a.keyboard.type('X');
    const typed = await a.evaluate(() => {
      const i = document.getElementById('feed-topic');
      return { value: i.value, caret: i.selectionStart, focused: document.activeElement === i };
    });
    check(typed.value === 'yaXzı' && typed.caret === 3 && typed.focused, '3: every letter lands where it was typed while the room changes ("yazı", then X before "zı")', typed);
    await a.keyboard.press('Escape');
    await setControl(s, '#opt-countdown', true);

    // 4: Sam starts a feed: both get the card, never over the video.
    await lab(s, 'feed.start', 'shorts music');
    for (const [who, page, re] of [['Alex', a, /Sam started a Shorts feed/], ['Sam', s, /You started a Shorts feed/]]) {
      await page.waitForSelector('#feed-notice', { timeout: 8000 }).catch(() => {});
      const card = await rect(page, '#feed-notice');
      const video = await rect(page, '.player-wrap');
      const text = await page.evaluate(() => document.getElementById('feed-notice')?.textContent ?? '');
      const vw = await page.evaluate(() => ({ w: innerWidth, h: innerHeight }));
      check(re.test(text) && !!card && !meets(card, video) && card.x >= 0 && card.r <= vw.w && card.b <= vw.h, `4: ${who} sees the feed card (who, what), on screen and off the video`, { text, card, video });
      await page.screenshot({ path: `${OUT}/room2-feed-notice-${who}.png` });
    }
    await a.click('#feed-notice .feed-notice-x');
    await a.waitForSelector('#feed-notice', { state: 'detached', timeout: 3000 }).catch(() => {});
    check(!(await a.$('#feed-notice')), '4: ✕ closes the card');
    check(alex.errors.length === 0 && sam.errors.length === 0, 'computers: no page errors', [...alex.errors, ...sam.errors]);
    await alex.ctx.close();
    await sam.ctx.close();
  }

  // ---- Round 2: a phone with a computer friend ----
  {
    const room = `rmtwp${Math.random().toString(36).slice(2, 7)}`;
    const phone = await open(browser, room, 'Alex', { ...devices['Pixel 7'] });
    const sam = await open(browser, room, 'Sam', { viewport: { width: 1366, height: 768 } });
    const s = sam.page;
    const p = phone.page;
    if (!(await s.isVisible('#media-input'))) await s.click('#add-toggle').catch(() => {});
    await s.fill('#media-input', 'https://www.youtube.com/shorts/aqz-KE-bpKQ');
    await s.click('#media-form button[value=load]');
    await shortsOn(p);
    await p.waitForFunction(() => !!document.querySelector('.room.shorts .seat-av')?.offsetWidth, null, { timeout: 10000 });
    const sizes = [];
    for (const size of ['m', 's', 'l']) {
      await setControl(p, '#opt-seatsize', size);
      await p.waitForTimeout(150);
      sizes.push((await lab(p, 'shorts.state')).seatPx);
    }
    check(sizes.join() === '43,37,52', '2: the phone bar\'s faces: medium 43, small 37, large 52 px', sizes);
    await setControl(p, '#opt-seatsize', 'm');
    await lab(s, 'feed.start', 'shorts music');
    await p.waitForSelector('#feed-notice', { timeout: 8000 }).catch(() => {});
    const card = await rect(p, '#feed-notice');
    const video = await rect(p, '.player-wrap');
    const vw = await p.evaluate(() => ({ w: innerWidth, h: innerHeight }));
    check(!!card && !meets(card, video) && card.x >= 0 && card.r <= vw.w && card.b <= vw.h, '4: phone: the feed card is on screen, off the video', { card, video, vw });
    await p.screenshot({ path: `${OUT}/room2-feed-notice-phone.png` });
    check(phone.errors.length === 0 && sam.errors.length === 0, 'phone: no page errors', [...phone.errors, ...sam.errors]);
    await phone.ctx.close();
    await sam.ctx.close();
  }

  await browser.close();
  console.log(fails ? `\n${fails} FAILED` : '\n✓ ROOM2: Shorts and room leftovers');
  process.exit(fails ? 1 : 0);
})();
