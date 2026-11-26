// Card QZ9 (Game Studio, first look of QZ8): Quiz's end card and its question on a sideways tablet (1180 × 820) and a
// laptop. The lose line follows the margin ("So close" only for a close loss), a podium of two stands centred in the
// card, the lobby behind the card is dimmed (not two screens on top of each other), and a question's answers
// leave no empty band under them in the video's place.
//
//   npm run build, a local server (wrangler dev --var SWM_LOCAL_UNPACED:1 --var SWM_LAB_SERVER:1), then:
//   node scripts/harness/quiz-end/run.cjs [site]
const { chromium, devices } = require('playwright');
const path = require('path');

const SITE = process.argv[2] || 'http://localhost:8787';
let fails = 0;
const check = (ok, label, extra = '') => {
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && extra ? ` → ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : ''}`);
  if (!ok && process.env.GITHUB_ACTIONS) console.log(`::error title=${path.basename(__dirname)}::${label}`);
};
const SIZES = {
  tabland: { ...devices['iPad Pro 11 landscape'], viewport: { width: 1180, height: 820 } },
  laptop: { viewport: { width: 1366, height: 768 } },
};
const LINES = {
  en: { close: 'So close. One more round?', big: 'Not your round this time. One more?', tie: "It's a tie! Play again to settle it." },
  tr: { close: 'Çok yaklaştın. Bir tur daha?', big: 'Bu tur senin değildi. Bir tur daha?', tie: 'Berabere! Bir el daha oynayıp kazananı belirleyin.' },
};

(async () => {
  const browser = await chromium.launch();
  for (const [size, opt] of Object.entries(SIZES))
    for (const lang of ['en', 'tr']) {
      const L = `${size}/${lang}`;
      const ctx = await browser.newContext(opt);
      await ctx.addInitScript((lang) => {
        for (const [k, v] of Object.entries({ lang, name: 'Robin', avatar: 'wizard', 'opt:autoInvite': '0', tipsSeen: '1', 'quiz:howSeen': '1' })) localStorage.setItem(k, v);
      }, lang);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(`${SITE}/r/qe${Math.random().toString(36).slice(2, 8)}?debug=1#back`);
      await page.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 });
      const has = (id) => page.waitForFunction((id) => window.__swmLab.list().some((c) => c.id === id), id, { timeout: 20000 }).catch(() => {});
      const run = (id, arg) => page.evaluate(([id, arg]) => window.__swmLab.run(id, arg).then((l) => l.text), [id, arg]);
      await has('games.open.quiz');
      await run('games.open.quiz');
      await has('quiz.result');
      // CI10: until games.friend can run (the room knows the open table): right after games.open.* it is refused.
      await page.waitForFunction(() => window.__swmLab.list().find((c) => c.id === 'games.friend')?.available === true, null, { timeout: 20000 }).catch(() => {});
      await run('games.friend');
      // The game starts (the lab's fake friend sits, I press Start).
      const started = await page
        .waitForFunction(() => {
          if (document.querySelector('#game-stage .quiz-page')?.dataset.phase === 'question') return true;
          document.querySelector('#game-stage .lobby-setup .btn.primary:not(:disabled)')?.click();
          return false;
        }, null, { timeout: 15000, polling: 400 })
        .then(() => true, () => false);
      check(started, `${L}: the game starts`);
      // The answers take the card's height: no empty band under them (at most a tenth of the card).
      const band = await page.waitForFunction(() => {
        const main = document.querySelector('#game-stage .quiz-main')?.getBoundingClientRect();
        const opts = document.querySelector('#game-stage .quiz-options')?.getBoundingClientRect();
        const note = document.querySelector('#game-stage .quiz-body > .quiz-note')?.getBoundingClientRect();
        if (!main || !opts || !opts.height) return false;
        return { band: Math.round(main.bottom - Math.max(opts.bottom, note?.bottom ?? 0)), card: Math.round(main.height) };
      }, null, { timeout: 8000 }).then((h) => h.jsonValue(), () => null);
      check(!!band && band.band <= band.card * 0.12, `${L}: no empty band under the answers`, band);
      // The end card: the line by the margin, the podium centred, the lobby behind dimmed.
      const card = async (scores) => {
        const line = await run('quiz.result', scores);
        return page.evaluate((line) => {
          const layer = document.querySelector('#game-stage .gr-layer');
          const c = layer?.querySelector('.gr-card')?.getBoundingClientRect();
          const steps = [...(layer?.querySelectorAll('.game-podium > li:not(.vacant)') ?? [])].map((li) => li.getBoundingClientRect());
          const mid = steps.length ? (Math.min(...steps.map((r) => r.left)) + Math.max(...steps.map((r) => r.right))) / 2 : 0;
          const podium = layer?.querySelector('.game-podium')?.getBoundingClientRect();
          const bg = layer ? getComputedStyle(layer).backgroundColor : '';
          const alpha = Number(/rgba?\([^)]*?,\s*([\d.]+)\)$/.exec(bg)?.[1] ?? (/\/\s*([\d.]+)\)/.exec(bg)?.[1] ?? 1));
          return { line: line.replace(/^▶\s*/, ''), open: !!layer && !layer.hidden, steps: steps.length, off: podium ? Math.round(Math.abs(mid - (podium.left + podium.width / 2))) : -1, inCard: !!c && !!podium && podium.left >= c.left - 1 && podium.right <= c.right + 1, alpha };
        }, line);
      };
      const big = await card('0-189');
      check(big.open && big.line === LINES[lang].big, `${L}: a big loss says "${LINES[lang].big}"`, big);
      check(big.steps === 2 && big.off <= 3 && big.inCard, `${L}: the podium of two stands centred in the card`, big);
      check(big.alpha >= 0.9, `${L}: the lobby behind the card is dimmed (not two screens on top of each other)`, big);
      const close = await card('150-180');
      check(close.line === LINES[lang].close, `${L}: a close loss says "${LINES[lang].close}"`, close);
      const tie = await card('189-189');
      check(tie.line === LINES[lang].tie, `${L}: a tie says "${LINES[lang].tie}"`, tie);
      check(!errors.length, `${L}: no page errors`, errors.slice(0, 2).join('; '));
      await ctx.close();
    }
  await browser.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : '\n✓ Quiz end harness passed');
  process.exit(fails ? 1 : 0);
})();
