// Card GL6 (owner's hand tests round 4, 30 Nov 2026): Esc never moves a table out of the video's place; only the head's
// ▣ / 🪟 button does. On live 0.9.97.262 a Quiz table jumped into the free window after a click on an answer and Esc
// (and with the focus on the page body), and Esc on ⚙️ Settings over a table closed Settings AND popped the table out.
// Here, in a Quiz game with the lab's 🤖 friend, at 1920×1080 and 1000×680:
//   1. click an answer, Esc: the table stays in the video's place;
//   2. focus on the page body, Esc: stays;
//   3. ⚙️ Settings open, Esc: Settings closes, the table stays;
//   4. the lab's `games.escKeeps` (Esc on the body, a game button, the game): stays;
//   5. the head's ▣ / 🪟 button still moves it to the frame (the one way out).
//
//   npm run build, a local server (wrangler dev --var SWM_LOCAL_UNPACED:1 --var SWM_LAB_SERVER:1), then:
//   node scripts/harness/games-esc/run.cjs [site]
const { chromium } = require('playwright');
const path = require('path');
const { fakeYouTube } = require('../fake-youtube.cjs');

const SITE = process.argv[2] || 'http://localhost:8787';
let fails = 0;
const check = (ok, label, extra = '') => {
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && extra ? ` → ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : ''}`);
  if (!ok && process.env.GITHUB_ACTIONS) console.log(`::error title=${path.basename(__dirname)}::${label}`);
};
const SIZES = [
  { name: '1920', width: 1920, height: 1080 },
  { name: 'win1000', width: 1000, height: 680 },
];

(async () => {
  const browser = await chromium.launch();
  for (const size of SIZES) {
    const lang = size.name === '1920' ? 'en' : 'tr';
    const tag = `${size.name} ${lang}`;
    const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height } });
    await fakeYouTube(ctx);
    await ctx.addInitScript((lang) => {
      for (const [k, v] of Object.entries({ lang, name: 'Robin', avatar: 'wizard', 'opt:autoInvite': '0', tipsSeen: '1', 'quiz:howSeen': '1' })) localStorage.setItem(k, v);
    }, lang);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${SITE}/r/esc${Math.random().toString(36).slice(2, 8)}?debug=1#back`);
    await page.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 });
    const has = (id) => page.waitForFunction((id) => window.__swmLab.list().some((c) => c.id === id), id, { timeout: 20000 }).catch(() => {});
    const run = (id, arg) => page.evaluate(([id, arg]) => window.__swmLab.run(id, arg).then((l) => l.text), [id, arg]);
    await has('games.open.quiz');
    await run('games.open.quiz');
    await page.waitForFunction(() => window.__swmLab.list().find((c) => c.id === 'games.friend')?.available === true, null, { timeout: 20000 }).catch(() => {});
    const friend = await page.evaluate(() => window.__swmLab.run('games.friend').then((l) => `${l.dir}: ${l.text}`)).catch((e) => `error: ${e.message}`);
    check(friend.startsWith('lab:'), `${tag}: a 🤖 friend sits at the table`, friend);
    const started = await page
      .waitForFunction(() => {
        if (document.querySelector('#game-stage .quiz-page')?.dataset.phase === 'question') return true;
        document.querySelector('#game-stage .lobby-setup .btn.primary:not(:disabled)')?.click();
        return false;
      }, null, { timeout: 15000, polling: 400 })
      .then(() => true, () => false);
    check(started, `${tag}: the game starts`);
    const where = () => page.evaluate(() => {
      const s = document.getElementById('game-stage');
      return s.hidden ? 'hidden' : ['stage', 'float', 'below', 'full'].find((m) => s.classList.contains(m)) ?? '?';
    });
    const why = () => run('game.lastExit').catch(() => '');
    check((await where()) === 'stage', `${tag}: the table opens in the video's place`, await where());

    // 1. An answer clicked, then Esc.
    await page.click('#game-stage .quiz-option:not(:disabled)', { timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(150);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
    let at = await where();
    check(at === 'stage', `${tag}: Esc after an answer keeps the table in the video's place`, { at, why: at === 'stage' ? '' : await why() });

    // 2. The focus on the page body, Esc.
    await page.evaluate(() => (document.activeElement)?.blur?.());
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
    at = await where();
    check(at === 'stage', `${tag}: Esc with the focus on the page body keeps the table`, { at });

    // 3. ⚙️ Settings over the table, Esc closes only Settings.
    await page.evaluate(() => document.getElementById('settings-open')?.click());
    const opened = await page.waitForSelector('#settings-dialog:not([hidden])', { timeout: 4000 }).then(() => true, () => false);
    check(opened, `${tag}: ⚙️ Settings opens over the table`);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
    const settingsOpen = await page.evaluate(() => !document.getElementById('settings-dialog').hidden);
    at = await where();
    check(!settingsOpen, `${tag}: Esc closes Settings`);
    check(at === 'stage', `${tag}: Esc on Settings leaves the table in the video's place`, { at });

    // 4. The lab hook (Esc on the body, a game button, the game).
    const lab = await run('games.escKeeps').catch((e) => `error: ${e.message}`);
    let kept = false;
    try {
      kept = JSON.parse(lab.slice(lab.indexOf('{'))).kept === true;
    } catch {
      /* lab text, not JSON */
    }
    check(kept, `${tag}: games.escKeeps says the table stayed`, lab);

    // 5. The head's button is still the way out (and back).
    await page.evaluate(() => document.querySelector('#game-stage .game-mode')?.click());
    await page.waitForTimeout(300);
    at = await where();
    check(at === 'float', `${tag}: the head's ▣ / 🪟 button moves the table to the frame`, { at });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(250);
    check((await where()) === 'float', `${tag}: Esc leaves a framed table where it is too`);
    await page.evaluate(() => document.querySelector('#game-stage .game-mode')?.click());
    await page.waitForTimeout(300);
    check((await where()) === 'stage', `${tag}: and back to the video's place`);
    check(!!(await page.$('#game-stage .quiz-page')), `${tag}: the Quiz is still on screen`);
    check(!errors.length, `${tag}: no page errors`, errors.slice(0, 2).join('; '));
    await ctx.close();
  }
  await browser.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : '\n✓ Games Esc harness passed');
  process.exit(fails ? 1 : 0);
})();
