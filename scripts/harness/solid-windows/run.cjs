// Card CLEAR-WIN: what opens over the page can be read in every look: the window of my profile and the "…" menu paint
// themselves solid (the looks with a picture have see-through panels), the first tip gives way to the line that says no
// microphone was found, and the home page's first card says something that stays true.
//   npm run build && (cd apps/server && npx wrangler dev --port 8787)
//   NODE_PATH=$(npm root -g) node scripts/harness/solid-windows/run.cjs [http://localhost:8787] [out-dir for screenshots]
const { chromium, devices } = require('playwright');
const { fakeYouTube } = require('../fake-youtube.cjs');
const fs = require('fs');
const path = require('path');

const SITE = process.argv[2] || 'http://localhost:8787';
const OUT = process.argv[3] || null;
const LOOKS = [null, ...[...fs.readFileSync(path.join(__dirname, '../../../apps/web/src/styles.css'), 'utf8').matchAll(/^:root\[data-theme='([a-z]+)'\] \{/gm)].map((m) => m[1])];
let fails = 0;
const check = (ok, label, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${extra ? ` → ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : ''}`);
  if (!ok) fails++;
};
const until = async (fn, ms = 10000) => {
  for (let t = 0; t < ms; t += 100) {
    const v = await Promise.resolve().then(fn).catch(() => null);
    if (v) return v;
    await new Promise((r) => setTimeout(r, 100));
  }
  return null;
};
async function join(browser, { tips = false, lang = 'en', phone = false } = {}) {
  const ctx = await browser.newContext(phone ? devices['iPhone 13'] : { viewport: { width: 1366, height: 768 } });
  await fakeYouTube(ctx);
  await ctx.addInitScript(([tips, lang]) => {
    if (!tips) localStorage.setItem('tipsSeen', '1');
    localStorage.setItem('lang', lang);
    localStorage.setItem('opt:autoInvite', '0');
    // A computer without a microphone.
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('none', 'NotFoundError'));
  }, [tips, lang]);
  const page = await ctx.newPage();
  await page.goto(`${SITE}/r/solid${Math.random().toString(36).slice(2, 8)}`);
  await page.fill('#name', 'Alex');
  await page.click('#name-form button.primary');
  await page.waitForSelector('.room');
  await page.addStyleTag({ content: '.swm-intro { display: none !important; }' });
  return page;
}
/** Solid: its own colour, the last layer, has no see-through part. */
const solid = (page, selector) => page.evaluate((s) => {
  const e = document.querySelector(s);
  if (!e || !e.getBoundingClientRect().width) return null;
  const c = getComputedStyle(e).backgroundColor;
  return { solid: !/rgba\(.*, 0?\.\d+\)|rgba\(.*, 0\)|\/ 0/.test(c), colour: c };
}, selector);

async function looks(browser) {
  const page = await join(browser);
  for (const [button, pop, name] of [['#room-more', '.room-more-pop:not([hidden])', 'the "…" menu'], ['.profile-btn', '.profile-pop:not([hidden])', 'my profile']]) {
    await page.click(button);
    await until(() => page.evaluate((s) => document.querySelector(s)?.getBoundingClientRect().width > 0, pop));
    const through = [];
    for (const look of LOOKS) {
      await page.evaluate((l) => (l ? (document.documentElement.dataset.theme = l) : delete document.documentElement.dataset.theme), look);
      const s = await solid(page, pop);
      if (!s?.solid) through.push(`${look ?? 'night'} ${s?.colour ?? 'not open'}`);
      if (OUT && look === 'acikhava') await page.screenshot({ path: `${OUT}/${pop.slice(1).split(':')[0]}.png` });
    }
    check(LOOKS.length >= 9 && !through.length, `${name} is solid in all ${LOOKS.length} looks`, through.join(', '));
    await page.keyboard.press('Escape');
  }
  // A dialog, and a pop-up that is a card: in the look whose panels are the most see-through.
  await page.evaluate(() => { document.documentElement.dataset.theme = 'binbirgece'; document.querySelector('#invite-btn').click(); });
  const invite = await until(() => solid(page, '.invite-dialog'));
  check(invite?.solid === true, 'the invite window is solid', invite);
}

async function tip(browser) {
  const page = await join(browser, { tips: true });
  await page.waitForSelector('.first-tip', { timeout: 15000 });
  const before = await page.isVisible('.first-tip');
  await page.evaluate(() => document.getElementById('voice-join').click());
  // Without a microphone the window before voice joins to listen; 🎙 then says that there is none.
  const line = await until(async () => {
    const go = await page.$('.dialog-backdrop:not([hidden]) .btn.primary');
    if (go) await go.click({ timeout: 500 }).catch(() => {});
    return page.evaluate(() => {
      const mic = document.getElementById('voice-mic');
      const hint = document.querySelector('.hint-bubble')?.textContent;
      if (!hint && mic?.getClientRects().length) mic.click();
      return hint;
    });
  });
  const over = () => page.evaluate(() => {
    const a = document.querySelector('.hint-bubble').getBoundingClientRect();
    const tip = document.querySelector('.first-tip');
    const b = tip?.getBoundingClientRect();
    return !!b && b.width > 0 && getComputedStyle(tip).visibility === 'visible' && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  });
  const clear = await until(async () => !(await over()), 1500);
  if (OUT) await page.screenshot({ path: `${OUT}/tip.png` });
  check(before && /microphone/i.test(line ?? '') && !!clear, 'the first tip does not lie over "No microphone found"', { before, line, clear });
  await page.mouse.click(600, 700);
  check(!!(await until(() => page.isVisible('.first-tip'), 2000)), 'the tip is back once the note is gone');
}

/** The Shorts view: the rail's "Add" box on a computer; on a phone 390 px wide a whole face stands beside the buttons. */
async function shorts(browser) {
  const open = async (options) => {
    const page = await join(browser, options);
    await page.evaluate((link) => { document.getElementById('media-input').value = link; document.getElementById('media-form').requestSubmit(document.querySelector('#media-form button[value=load]')); }, 'https://www.youtube.com/shorts/VidPlays001');
    await page.waitForSelector('html.shorts-view', { timeout: 15000, state: 'attached' });
    return page;
  };
  const wide = await open({});
  await wide.click('#shorts-add');
  const box = await until(() => solid(wide, '.shorts-add-pop:not([hidden])'));
  if (OUT) await wide.screenshot({ path: `${OUT}/shorts-add.png` });
  check(box?.solid === true, 'the Shorts "Add" box is solid', box);
  const phone = await open({ phone: true });
  const face = await until(() => phone.evaluate(() => {
    const bar = document.querySelector('.ph-faces')?.getBoundingClientRect();
    const a = document.querySelector('.ph-faces .seat-av')?.getBoundingClientRect();
    return a && a.width > 0 && { whole: a.left >= bar.left - 1 && a.right <= bar.right + 1, left: a.left, right: a.right, bar: [bar.left, bar.right] };
  }));
  if (OUT) await phone.screenshot({ path: `${OUT}/shorts-face.png` });
  check(face?.whole === true, 'a phone 390 px wide shows a whole face beside the Shorts buttons', face);
}

async function home(browser) {
  for (const [lang, want] of [['en', 'Nothing to install'], ['tr', 'Kurulum gerekmez']]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await ctx.addInitScript((l) => localStorage.setItem('lang', l), lang);
    const page = await ctx.newPage();
    await page.goto(SITE);
    const text = await until(() => page.evaluate(() => document.querySelector('[data-h=f1]')?.textContent));
    const fits = await page.evaluate(() => { const e = document.querySelector('[data-h=f1]'); return e.scrollWidth <= e.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth; });
    check(text === want && fits, `home (${lang}, phone): the first card`, text);
    if (OUT) await page.screenshot({ path: `${OUT}/home-${lang}.png`, fullPage: true });
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  await Promise.all([looks, tip, shorts, home].map((part) => part(browser).catch((e) => check(false, `${part.name}: ran to its end`, e.message.split('\n')[0]))));
  await browser.close();
  console.log(fails ? `\n✗ ${fails} failed` : '\n✓ Every window can be read');
  process.exit(fails ? 1 : 0);
})();
