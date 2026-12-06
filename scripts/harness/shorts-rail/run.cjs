// The Shorts rail (0.9.92.2, owner chose C): on wide screens the Shorts bar is a column right of the video and the
// top bar folds on screens under 900 px tall; phones have their own slim bar (phone harness). Checks at laptop, monitor, big and short
// screens: the page never scrolls, the rail sits right of the video and fits beside it, ⋯ shows only when the top bar
// is folded and brings it back, Enter / 💬 open the chat panel (SH3); on a phone the phone bar stays under the video.
//
//   npm run dev, then: NODE_PATH=$(npm root -g) node scripts/harness/shorts-rail/run.cjs [site]
const { fakeYouTube } = require('../fake-youtube.cjs');
const { phoneReady } = require('../phone-ready.cjs');
const { chromium, devices } = require('playwright');

const SITE = process.argv[2] || 'http://localhost:5173';
let failed = 0;
const check = (ok, label, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${detail === undefined ? '' : ` → ${JSON.stringify(detail)}`}`);
};

async function openShort(ctx, query = '') {
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  // What the page sends to the room (card YTK checks "▶ Play now" and the arrow keys by it).
  const sent = [];
  page.on('websocket', (ws) => ws.on('framesent', (f) => sent.push(String(f.payload))));
  await page.addInitScript(() => {
    // Also runs in the YouTube frame, where storage is off limits.
    try {
      localStorage.setItem('tipsSeen', '1');
    } catch {}
  });
  await page.goto(`${SITE}/r/rail${Math.random().toString(36).slice(2, 7)}${query}`);
  await page.fill('#name', 'Alex');
  await page.click('#name-form button.primary');
  await page.waitForSelector('#media-input, #add-toggle', { state: 'attached' });
  // On a phone the link box is in the Search tab (PH1).
  await phoneReady(page);
  if (!(await page.isVisible('#media-input'))) await page.getByRole('tab', { name: /Search|Ara/ }).click();
  await page.fill('#media-input', 'https://www.youtube.com/shorts/aqz-KE-bpKQ');
  await page.click('#media-form button[value=load]');
  await page.waitForFunction(() => document.documentElement.classList.contains('shorts-view'));
  await page.waitForTimeout(800);
  return { page, errors, sent };
}

const box = (page, sel) =>
  page.evaluate((s) => {
    const r = document.querySelector(s).getBoundingClientRect();
    return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom) };
  }, sel);

(async () => {
  const browser = await chromium.launch();
  const sizes = [
    ['laptop 1366×768', 1366, 768, true],
    ['monitor 1920×1080', 1920, 1080, false],
    ['big 2560×1440', 2560, 1440, false],
    ['short 1024×640', 1024, 640, true],
  ];
  for (const [name, width, height, folded] of sizes) {
    const ctx = await browser.newContext({ viewport: { width, height } });
    await fakeYouTube(ctx);
    const { page, errors, sent } = await openShort(ctx);
    const video = await box(page, '.player-wrap');
    const bar = await box(page, '#shorts-bar');
    const nav = await box(page, '#shorts-nav');
    const doc = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, w: innerWidth, h: innerHeight }));
    check(doc.sw <= doc.w && doc.sh <= doc.h, `${name}: the page doesn't scroll`, doc);
    // CI13: the rail has labelled groups since FD1b (wider than the old 56 px column; shorts-tidy checks its buttons).
    check(bar.x >= video.r && bar.y >= video.y, `${name}: the rail is right of the video`, { video, bar });
    check(bar.b <= nav.y && nav.b <= video.b + 1, `${name}: the rail and ▲▼ fit beside the video`, { bar, nav, video });
    const old = Math.min(Math.max(320, height - 210), 880);
    check(video.h > old, `${name}: the video is taller than with the bottom bar`, { now: video.h, before: old });
    // CI13: since UI4 the rail's ⋯ More is always there (it opens the room's More menu, shorts-tidy checks it); the top
    // bar folds on screens under 900 px tall, and the mouse at the very top edge peeks it.
    const top = await box(page, '.topbar');
    check(await page.isVisible('#shorts-more'), `${name}: the rail has ⋯ More`);
    check(folded ? top.b <= 0 : top.y >= 0, `${name}: the top bar is folded only on a short screen`, { top, folded });
    if (folded) {
      await page.mouse.move(width / 2, 1);
      const peeked = await page.waitForFunction(() => document.querySelector('.topbar').getBoundingClientRect().top >= 0, null, { timeout: 3000 }).then(() => true, () => false);
      await page.mouse.move(width / 2, height / 2);
      await page.mouse.click(8, height - 8);
      const folds = await page.waitForFunction(() => document.querySelector('.topbar').getBoundingClientRect().bottom <= 0, null, { timeout: 3000 }).then(() => true, () => false);
      check(peeked && folds, `${name}: the mouse at the top edge shows the top bar, a click elsewhere folds it`, { peeked, folds });
    }
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
    const typing = await page.evaluate(() => document.activeElement?.id);
    // Card SH3: Enter (or 💬) opens the room's chat as a panel right of the rail; ✕ closes it.
    const chat = await box(page, '#shorts-chat-panel');
    check(typing === 'chat-input' && chat.x >= bar.r && chat.r <= width, `${name}: Enter opens the chat panel beside the rail`, { typing, chat });
    await page.click('#shorts-chat-close');
    await page.click('#shorts-feed');
    await page.waitForSelector('#feed-window');
    await page.waitForTimeout(300);
    // The drawer slides in (0.18 s `feed-in`): on a slow runner it was still 1 px into its slide when measured.
    await page.waitForFunction(() => (document.querySelector('#feed-window')?.getAnimations({ subtree: true }) ?? []).every((a) => a.playState !== 'running'), null, { timeout: 3000 }).catch(() => {});
    const feed = await box(page, '#feed-window');
    check(feed.r <= width && feed.b <= height && feed.y >= 0, `${name}: the ♾ window stays on screen`, feed);
    // 0.9.93.1: the rail's square-button rule used to squeeze the windows' own buttons into 48 px squares.
    const start = await box(page, '#feed-start');
    check(start.w > 52 && start.r <= feed.r, `${name}: "Start" keeps its size inside the window (not a 48 px square)`, { start, feed });
    await page.keyboard.press('Escape');
    await page.mouse.click(5, height / 2);
    // ＋ Add with search results (faked) stays on screen and its button is a normal button.
    await page.route('**/api/youtube/search**', (route) =>
      route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({ items: Array.from({ length: 10 }, (_, i) => ({ id: `abcdefghij${i}`, title: `Result ${i}`, channel: 'C', duration: 30, live: false, short: true })) }),
      }),
    );
    await page.click('#shorts-add');
    await page.fill('#shorts-add-input', 'dogs');
    await page.press('#shorts-add-input', 'Enter');
    await page.waitForSelector('#shorts-add-results li');
    await page.waitForTimeout(300);
    const add = await box(page, '#shorts-add-form');
    const addButton = await box(page, '#shorts-add-form .feed-topic-row .btn');
    check(add.r <= width && add.b <= height && add.y >= 0, `${name}: the ＋ window with results stays on screen`, add);
    check(addButton.w > 40 && addButton.r <= add.r && Math.abs(addButton.y - (await box(page, '#shorts-add-input')).y) < 12, `${name}: ＋ Add's button sits beside the box`, addButton);
    const playNow = await box(page, '#shorts-add-form .shorts-play-now');
    check(playNow.w > 40 && playNow.x >= addButton.r && playNow.r <= add.r && Math.abs(playNow.y - addButton.y) < 4, `${name}: "▶ Play now" sits beside Add, inside the window`, { playNow, addButton, add });
    if (name.startsWith('laptop')) {
      const msgs = () => sent.map((m) => { try { return JSON.parse(m); } catch { return {}; } });
      // Shorts view: → / ← stay what they were (no seek of ours).
      await page.mouse.click(5, height / 2);
      await page.keyboard.press('ArrowRight');
      await page.waitForTimeout(500);
      check(!msgs().some((m) => m.t === 'seek'), `${name}: → in the Shorts view sends no seek`);
      // Words + "Play now": the first result opens at once and the window closes.
      await page.click('#shorts-add');
      await page.fill('#shorts-add-input', 'dogs');
      await page.click('#shorts-add-form .shorts-play-now');
      const loaded = await page.waitForFunction(() => document.querySelector('#shorts-add-form').hidden, null, { timeout: 4000 }).catch(() => null);
      const first = msgs().find((m) => m.t === 'load' && m.media?.id === 'abcdefghij0');
      check(!!loaded && !!first && first.media.short === true, `${name}: words + "▶ Play now" open the first Short found and close the window`, msgs().filter((m) => m.t === 'load').map((m) => m.media?.id));
      // Two links + "Play now": the first plays now, the second is queued.
      await page.waitForTimeout(600);
      await page.click('#shorts-add');
      await page.fill('#shorts-add-input', 'https://www.youtube.com/shorts/dQw4w9WgXcQ https://youtube.com/shorts/jNQXAC9IVRw');
      await page.click('#shorts-add-form .shorts-play-now');
      await page.waitForTimeout(1200);
      const many = msgs();
      check(many.some((m) => m.t === 'load' && m.media?.id === 'dQw4w9WgXcQ') && many.some((m) => m.t === 'enqueue' && m.media?.id === 'jNQXAC9IVRw'), `${name}: several links + "▶ Play now": the first plays, the rest are queued`, many.filter((m) => m.t === 'load' || m.t === 'enqueue').map((m) => `${m.t}:${m.media?.id}`));
    }
    check(await page.evaluate(() => document.querySelector('#player-error')?.hidden !== false || document.querySelector('#player-error').getBoundingClientRect().right < document.querySelector('.player-wrap').getBoundingClientRect().left), `${name}: a player note never covers the video`);
    check(errors.length === 0, `${name}: no page errors`, errors);
    await ctx.close();
  }
  const phone = await browser.newContext({ ...devices['Pixel 7'] });
  await fakeYouTube(phone);
  const { page, errors } = await openShort(phone);
  const video = await box(page, '.player-wrap');
  // Phones have their own slim bar under the video (0.9.92.4, `ui/phone-room.ts`), not the rail.
  const bar = await box(page, '.ph-shorts-bar');
  check(!!bar && bar.y >= video.b - 1 && bar.h > 30 && (await page.isVisible('#ph-shorts-chat')) && !(await page.isVisible('#shorts-chat-btn')), 'phone: the phone bar stays under the video, no rail', { video, bar });
  // Card BH12: a wait note takes the bar's message slot, never the video.
  await page.evaluate(() => {
    const banner = document.querySelector('#waiting-banner');
    banner.textContent = 'Waiting for Sam…';
    banner.hidden = false;
  });
  await page.waitForTimeout(200);
  const wait = await box(page, '#waiting-banner');
  const inBar = await page.evaluate(() => !!document.querySelector('.ph-shorts-bar #waiting-banner'));
  // PH5: on an upright phone the note sits just above the bar, full width, never over its buttons. CI13: it was cut to
  // a 10 px strip (the bar's slot `top` and its overflow); now it must show whole.
  const whole = await page.evaluate(() => { const b = document.querySelector('#waiting-banner'); return b.scrollHeight <= b.clientHeight + 1 && document.elementFromPoint(b.getBoundingClientRect().x + 20, b.getBoundingClientRect().y + 8)?.closest('#waiting-banner, .yt-notices-shorts') != null; });
  check(inBar && !!wait && wait.h >= 20 && whole && wait.b <= bar.y + 4 && wait.x >= 0 && wait.r <= bar.r, 'phone: the wait note shows whole just above the bar', { wait, video, bar, whole });
  // BH13: a friend's chat toast and a note at once: the note has the slot, the toast waits (they mixed into one line).
  await page.evaluate(() => {
    const toast = document.querySelector('.ph-toast');
    toast.textContent = 'Ada: one more?';
    toast.hidden = false;
  });
  await page.waitForTimeout(100);
  check(!(await page.isVisible('.ph-toast')) && (await page.isVisible('#waiting-banner')), 'phone: with a note in the slot the chat toast waits');
  check(errors.length === 0, 'phone: no page errors', errors);
  await phone.close();

  // BH13: with the 🐞 Test Lab on, its button never covers the Shorts notes (computer) or the phone's 😀 / bar slot.
  const overlap = (a, b) => !!a && !!b && a.x < b.r && b.x < a.r && a.y < b.b && b.y < a.b;
  const showWait = (p) =>
    p.evaluate(() => {
      const banner = document.querySelector('#waiting-banner');
      banner.textContent = 'Waiting for Sam…';
      banner.hidden = false;
    });
  for (const [name, opts] of [['laptop', { viewport: { width: 1366, height: 768 } }], ['phone', { ...devices['Pixel 7'] }]]) {
    const ctx = await browser.newContext(opts);
    await fakeYouTube(ctx);
    const { page: p } = await openShort(ctx, '?debug=1');
    await p.waitForSelector('.debug-fab', { timeout: 8000 }).catch(() => {});
    await showWait(p);
    await p.waitForTimeout(200);
    const fab = await box(p, '.debug-fab').catch(() => null);
    const note = await box(p, '#waiting-banner');
    check(!!fab && !overlap(fab, note), `lab on, ${name} Shorts: 🐞 does not cover the wait note`, { fab, note });
    if (name === 'phone') {
      const slot = await box(p, '.ph-shorts-bar');
      check(!!fab && fab.b <= slot.y + 1, 'lab on, phone Shorts: 🐞 sits above the bar', { fab, slot });
      await p.evaluate(() => document.querySelector('#shorts-exit').click());
      await p.waitForTimeout(800);
      if (await p.isVisible('#chat-react')) {
        const react = await box(p, '#chat-react');
        const fab2 = await box(p, '.debug-fab');
        check(!overlap(fab2, react), 'lab on, phone room: 🐞 does not cover 😀', { fab: fab2, react });
      } else console.log('note: phone room view not reached, 😀 check skipped');
    }
    await ctx.close();
  }
  await browser.close();
  console.log(failed ? `\n✗ ${failed} check(s) failed` : '\n✓ Shorts rail works');
  process.exit(failed ? 1 : 0);
})();
