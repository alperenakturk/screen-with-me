// NEON2: real screenshots of the built site with each option applied. Today's build, the Neon theme, and three overrides:
// the option's CSS injected over the page, /themes/neon.svg and /themes/neon-maskot.svg answered with the option's
// scene and Stub. Shots: the home page and an empty room (Stub shows there) at a laptop (1366 × 768), plus "now" = today.
//   site on :8787 (wrangler dev with the built web app), then
//   NODE_PATH=$(npm root -g) node docs/internal/design/neon2/shoot.cjs [site] [--video url]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const SITE = process.argv.find((x) => /^https?:\/\//.test(x) && !x.includes('5300')) || 'http://localhost:8787';
const VIDEO = process.argv.includes('--video') ? process.argv[process.argv.indexOf('--video') + 1] : '';
const DIR = path.join(__dirname, 'options');
const OUT = path.join(__dirname, 'shots');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const room = () => `neon2-${Math.random().toString(36).slice(2, 8)}`;

async function shoot(browser, opt) {
  const shots = [];
  for (const screen of ['home', 'room', ...(VIDEO ? ['room-video'] : [])]) {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1 });
    await ctx.addInitScript(() => {
      for (const [k, v] of Object.entries({ lang: 'en', theme: 'neon', name: 'Alex', avatar: 'wizard', 'opt:autoInvite': '0', tipsSeen: '1', extUpdateSeen: '9' })) localStorage.setItem(k, v);
    });
    if (opt !== 'now') {
      await ctx.route('**/themes/neon-maskot.svg', (r) => r.fulfill({ contentType: 'image/svg+xml', body: fs.readFileSync(path.join(DIR, `${opt}-maskot.svg`)) }));
      await ctx.route('**/themes/neon.svg', (r) => r.fulfill({ contentType: 'image/svg+xml', body: fs.readFileSync(path.join(DIR, `${opt}-scene.svg`)) }));
    }
    const page = await ctx.newPage();
    const css = opt === 'now' ? '' : fs.readFileSync(path.join(DIR, `${opt}.css`), 'utf8');
    if (screen === 'home') {
      await page.goto(`${SITE}/`);
      await wait(1200); // after the home's own styles (a lazy chunk), so the option's rules come last
      if (css) await page.addStyleTag({ content: css });
      await page.evaluate(() => document.documentElement.classList.add('hm-frozen'));
    } else {
      await page.goto(`${SITE}/r/${room()}`);
      if (css) await page.addStyleTag({ content: css });
      await page.waitForSelector('#name');
      await page.fill('#name', 'Alex');
      await page.click('#name-form button.primary');
      await page.waitForSelector('.room-title-dot[data-status="open"]', { state: 'attached', timeout: 20000 });
      await page.waitForFunction(() => !document.querySelector('.swm-intro'), null, { timeout: 8000 }).catch(() => {});
      if (screen === 'room-video') {
        await page.evaluate((url) => {
          const input = document.querySelector('#media-input');
          input.value = url;
          input.dispatchEvent(new Event('input', { bubbles: true }));
          document.querySelector('#media-form button[value="load"]').click();
        }, VIDEO);
        await wait(2500);
      }
    }
    await wait(1500);
    const file = `${opt}-${screen}.png`;
    await page.screenshot({ path: path.join(OUT, file) });
    shots.push(file);
    await ctx.close();
  }
  return shots;
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  for (const opt of ['now', 'a', 'b', 'c']) console.log(opt, (await shoot(browser, opt)).join(' '));
  await browser.close();
})();
