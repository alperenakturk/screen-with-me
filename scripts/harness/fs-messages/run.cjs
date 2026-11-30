// Card QA3 (1): a friend's chat message shows on the fullscreen screen, however the fullscreen came:
//   real   the browser's own fullscreen of the room's video (Chrome's "Fullscreen")
//   lent   a browser add-on answers the request with its own "fullscreen" (Chrome add-ons offering "Windowed /
//          In-window / Fullscreen"): `document.fullscreenElement` says the video is fullscreen, `:fullscreen` never
//          matches, the video is stretched over the tab (the owner's 30 Nov shot)
//   cover  an add-on that only stretches the video over the tab and says nothing (no fullscreenElement)
// Each with a YouTube video, and the real one with a video file too. Alex goes fullscreen, Sam writes in the side chat.
// The Test Lab's `fullscreen.state` answers in each. Card QA5 (1): the add-on stand-ins also reset the stretched
// element's font, as the owner's in-window add-on did; the bubble keeps the site's font.
//
//   npm run dev (or wrangler dev), scripts/ci-test-video.sh, then:
//   node scripts/harness/fs-messages/run.cjs [site=http://localhost:5173] [video=http://localhost:5300/video.webm]
const { fakeYouTube } = require('../fake-youtube.cjs');
const { chromium } = require('playwright');

const SITE = process.argv[2] ?? 'http://localhost:5173';
const VIDEO = process.argv[3] ?? 'http://localhost:5300/video.webm';
const YT = 'https://www.youtube.com/watch?v=M7lc1UVf-VE';
let failed = 0;
const check = (cond, label, detail = '') => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${label}${!cond && detail ? ` → ${detail}` : ''}`);
  if (!cond) failed++;
};

/** Stands in for the add-on: the request is answered with a window-sized video instead of the browser's fullscreen. */
function addOn(mode) {
  if (mode === 'real') return;
  let lent = null;
  const real = Object.getOwnPropertyDescriptor(Document.prototype, 'fullscreenElement');
  Object.defineProperty(document, 'fullscreenElement', { configurable: true, get: () => (mode === 'lent' ? lent : null) ?? real.get.call(document) });
  Element.prototype.requestFullscreen = function () {
    lent = this;
    this.dataset.addonStyle = this.getAttribute('style') ?? '';
    this.style.cssText += ';position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;z-index:2147483647!important;margin:0!important;font-family:initial!important';
    // QA5 (1): such an add-on's own styles can reset the element's font (Times New Roman in the owner's 30 Nov shot).
    if (mode === 'lent') document.dispatchEvent(new Event('fullscreenchange'));
    return Promise.resolve();
  };
  document.exitFullscreen = function () {
    if (lent) lent.setAttribute('style', lent.dataset.addonStyle);
    lent = null;
    if (mode === 'lent') document.dispatchEvent(new Event('fullscreenchange'));
    return Promise.resolve();
  };
}

async function person(browser, room, name, mode) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await fakeYouTube(ctx);
  const page = await ctx.newPage();
  await page.addInitScript((n) => {
    for (const [k, v] of Object.entries({ name: n, avatar: 'wizard', lang: 'en', 'opt:autoInvite': '0', tipsSeen: '1', 'opt:voiceCheck': 'skip', 'opt:ipNotice:voice': '1' })) localStorage.setItem(k, v);
  }, name);
  if (mode) {
    await page.addInitScript(addOn, mode);
    // The Test Lab on (its button), so `fullscreen.state` can be read.
    await page.goto(`${SITE}/?debug=1`);
    await page.waitForSelector('.debug-fab');
  }
  await page.goto(`${SITE}/r/${room}#back`);
  await page.waitForFunction(() => !!document.querySelector('#media-input'), null, { timeout: 15000 });
  return { ctx, page };
}

async function run(browser, mode, link, kind) {
  console.log(`\n— ${kind}, ${mode} fullscreen`);
  const room = `fm${Math.random().toString(36).slice(2, 8)}`;
  const alex = await person(browser, room, 'Alex', mode);
  const sam = await person(browser, room, 'Sam');
  const a = alex.page;
  await a.fill('#media-input', link);
  await a.press('#media-input', 'Enter');
  await a.waitForFunction(() => !!document.querySelector('#player iframe, #player video'), null, { timeout: 20000 });
  await sam.page.waitForFunction(() => !!document.querySelector('#player iframe, #player video'), null, { timeout: 20000 });
  // First look: the pictures wait for the start countdown to end (it dims the screen).
  if (process.env.SHOTS) await a.waitForTimeout(6000); // wait-ok: only for SHOTS pictures
  await a.evaluate(() => document.getElementById('fullscreen')?.click());
  if (mode === 'real') await a.waitForFunction(() => !!document.fullscreenElement, null, { timeout: 8000 });
  else await a.waitForFunction(() => getComputedStyle(document.getElementById('theater')).position === 'fixed', null, { timeout: 8000 });
  await a.mouse.move(400, 400);
  const text = `hello from Sam (${mode} ${kind})`;
  await sam.page.fill('#chat-input', text);
  await sam.page.press('#chat-input', 'Enter');
  await a.waitForFunction((t) => [...document.querySelectorAll('#chat-list *')].some((e) => e.textContent?.includes(t)), text, { timeout: 8000 });
  const seen = await a
    .waitForFunction(
      (t) => {
        const toast = [...document.querySelectorAll('#toasts .toast')].find((e) => e.textContent?.includes(t));
        const r = toast?.getBoundingClientRect();
        if (!r || r.width === 0 || getComputedStyle(document.getElementById('toasts')).display === 'none') return null;
        // The messages take no clicks (pointer-events: none), so the check is: the room's video is what lies on top
        // there (the message is part of it), and in the browser's fullscreen the message is inside the fullscreen part.
        const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        const fs = document.querySelector(':fullscreen');
        const ok = !!top?.closest('#theater') && (!fs || fs.contains(toast)) && Number(getComputedStyle(toast).opacity) > 0.5 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
        return ok ? { l: Math.round(r.left), t: Math.round(r.top) } : null;
      },
      text,
      { timeout: 5000 },
    )
    .then((h) => h.jsonValue())
    .catch(() => null);
  const state = await a.evaluate(() => {
    const toasts = document.getElementById('toasts');
    return { display: getComputedStyle(toasts).display, toasts: [...toasts.children].map((e) => e.textContent), cls: document.getElementById('theater').className };
  });
  // Card QA5 (1): the bubble uses the site's font (the owner's 30 Nov shot showed Times New Roman), the same as the page.
  const font = await a.evaluate(() => {
    const toast = document.querySelector('#toasts .toast');
    return { toast: toast ? getComputedStyle(toast).fontFamily : null, page: getComputedStyle(document.body).fontFamily };
  });
  check(!!font.toast && font.toast === font.page && !/times|serif$/i.test(font.toast.replace(/sans-serif/gi, '')), `the message bubble uses the site's font (${mode}, ${kind})`, JSON.stringify(font));
  // First look (QA1): SHOTS=<dir> keeps a picture of each case.
  if (process.env.SHOTS) await a.waitForTimeout(400); // wait-ok: the message's fade-in, only for SHOTS pictures
  if (process.env.SHOTS) await a.screenshot({ path: `${process.env.SHOTS}/fs-message-${kind.replace(/\s+/g, '-')}-${mode}.png` });
  check(!!seen, `Sam's message shows on Alex's ${mode} fullscreen screen (${kind})`, JSON.stringify({ seen, ...state }));
  if (mode !== 'cover') {
    let lab = 'none';
    for (let i = 0; i < 40 && lab === 'none'; i++) {
      lab = await a.evaluate(async () => (window.__swmLab ? String((await window.__swmLab.run('fullscreen.state')).text).replace(/^▶ /, '') : 'none'));
      if (lab === 'none') await a.waitForTimeout(200); // wait-ok: the Test Lab mounts after the room
    }
    const s = (() => { try { return JSON.parse(lab); } catch { return {}; } })();
    check(s.active && s.messagesShown && s.siteFont === true && s.lent === (mode === 'lent'), `Test Lab fullscreen.state: active, messages shown in the site's font, lent = ${mode === 'lent'}`, String(lab));
  }
  await alex.ctx.close();
  await sam.ctx.close();
}

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  for (const mode of ['real', 'lent', 'cover']) await run(browser, mode, YT, 'YouTube');
  await run(browser, 'real', VIDEO, 'video file');
  await run(browser, 'lent', VIDEO, 'video file');
  await browser.close();
  console.log(failed ? `\n✗ ${failed} check(s) failed` : '\n✓ friend messages in every fullscreen: harness passed');
  process.exit(failed ? 1 : 0);
})();
