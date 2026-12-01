// Card GL7 (local hand tests round 6, Game Studio): what a person sees around a running table.
// 1. A 1000 × 680 window, two people at a Quiz with the first-time "How to play" cards on (`opt:tableHow`): the cards
//    show in the lobby, give way to a running question (Test Lab `games.tutorialYields`), stay away from the result
//    card, and come back once the result is put away.
// 2. A question that starts closes the profile menu over it (Test Lab `quiz.yields`).
// 3. A phone's Games tab paints the hall (or its grey placeholder) at once (Test Lab `games.hallPaint`).
// (Sea Battle's placing at 1000 × 680 with a film playing is in the games sweep: `seaFilm`, `seaPlayFilm`.)
//   npm run build && (cd apps/server && npx wrangler dev --port 8787 --var SWM_LOCAL_UNPACED:1 --var SWM_LAB_SERVER:1)
//   node scripts/harness/games-gl7/run.cjs [site]
const { chromium, devices } = require('playwright');
const SITE = process.argv[2] || 'http://localhost:8787';
let fails = 0;
const check = (ok, label, extra) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${extra !== undefined && !ok ? ' → ' + JSON.stringify(extra) : ''}`);
  if (!ok) {
    fails++;
    if (process.env.GITHUB_ACTIONS) console.log(`::error title=games-gl7::${label} ${JSON.stringify(extra ?? '')}`.replace(/\r?\n/g, ' '));
  }
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 8000) {
  for (let i = 0; i < ms / 100; i++) {
    const v = await fn().catch(() => null);
    if (v) return v;
    await wait(100);
  }
  return null;
}
const lab = (page, id) => page.evaluate((id) => window.__swmLab.run(id).then((l) => l.text), id);
const cardsShow = (page) => page.evaluate(() => !!document.querySelector('#game-stage .htp:not([hidden])'));

(async () => {
  const browser = await chromium.launch();
  // ---- 1 + 2: Quiz at 1000 × 680, the first-time cards on ----
  {
    const room = `gl${Math.random().toString(36).slice(2, 8)}`;
    const people = [];
    for (const [name, avatar] of [['Alex', 'wizard'], ['Sam', 'pirate']]) {
      const ctx = await browser.newContext({ viewport: { width: 1000, height: 680 } });
      await ctx.addInitScript(([name, avatar]) => {
        for (const [k, v] of Object.entries({ lang: 'en', name, avatar, 'opt:autoInvite': '0', tipsSeen: '1', 'opt:tableHow': '1' })) localStorage.setItem(k, v);
      }, [name, avatar]);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await page.goto(`${SITE}/r/${room}?debug=1#back`);
      await page.waitForFunction(() => !!window.__swmLab && !!document.querySelector('#game-btn'), null, { timeout: 20000 });
      people.push({ ctx, page, errors, name });
    }
    const [alex, sam] = people;
    // Both are in the room (each page lists two people) before Alex opens the table, so Sam gets its invite.
    for (const p of people) await until(() => p.page.evaluate(() => document.querySelectorAll('[data-panel="people"] .person').length >= 2), 15000);
    await alex.page.evaluate(() => window.__swmLab.run('games.open.quiz'));
    await until(() => sam.page.evaluate(() => !!document.querySelector('#game-invite .btn.primary')));
    await sam.page.evaluate(() => document.querySelector('#game-invite .btn.primary')?.click());
    await until(() => alex.page.evaluate(() => document.querySelectorAll('#game-stage .draw-player').length >= 2));
    for (const p of people) check(!!(await until(() => cardsShow(p.page), 5000)), `${p.name}: the first-time cards show in the lobby`);
    // Five questions; both press Start (only the host's counts). The cards are left open: the question must close them.
    await alex.page.evaluate(() => [...document.querySelectorAll('#game-stage button')].find((b) => b.textContent.trim() === '5')?.click());
    await wait(300);
    for (const p of people) await p.page.evaluate(() => [...document.querySelectorAll('#game-stage .draw-page:not(.htp) .btn.primary')].find((b) => !b.disabled && b.offsetWidth && !b.closest('.htp'))?.click());
    const running = await until(() => alex.page.evaluate(() => /^(pick|question)$/.test(document.querySelector('#game-stage .quiz-page')?.dataset.phase ?? '')), 10000);
    check(!!running, 'the Quiz starts');
    for (const p of people) {
      // The phase reaches each page with its state: wait for the cards to give way (then read the verdict).
      await until(() => cardsShow(p.page).then((shown) => !shown), 5000);
      const v = await lab(p.page, 'games.tutorialYields');
      check(/\bok:/.test(v) && !(await cardsShow(p.page)), `${p.name}: a running question closes the cards (games.tutorialYields)`, v);
    }
    // 2. The profile menu over the running game closes when the next question starts.
    const yields = await lab(alex.page, 'quiz.yields');
    check(/\bok:/.test(yields), 'Alex: the next question closes the profile menu (quiz.yields)', yields);
    // The result card: never under the cards.
    await lab(alex.page, 'quiz.toEnd');
    for (const p of people) {
      const card = await until(() => p.page.evaluate(() => !!document.querySelector('#game-stage .gr-layer:not([hidden])')), 15000);
      check(!!card, `${p.name}: the result card shows`);
      const v = await lab(p.page, 'games.tutorialYields');
      check(/\bok:/.test(v) && !(await cardsShow(p.page)), `${p.name}: the result card is not covered (games.tutorialYields)`, v);
    }
    // Put away, the game is calm: the first-time cards (never finished) come back.
    await sam.page.evaluate(() => document.querySelector('#game-stage .gr-see')?.click());
    check(!!(await until(() => cardsShow(sam.page), 4000)), 'Sam: once the result is put away, the first-time cards come back');
    for (const p of people) check(!p.errors.length, `${p.name}: no page errors`, p.errors.slice(0, 2));
    for (const p of people) await p.ctx.close();
  }
  // ---- 3: a phone's Games tab paints at once ----
  for (const [label, device] of [['iPhone', devices['iPhone 13']], ['Galaxy S5', devices['Galaxy S5']]]) {
    const ctx = await browser.newContext({ ...device });
    await ctx.addInitScript(() => {
      for (const [k, v] of Object.entries({ lang: 'en', name: 'Robin', avatar: 'wizard', 'opt:autoInvite': '0', tipsSeen: '1' })) localStorage.setItem(k, v);
    });
    const page = await ctx.newPage();
    await page.goto(`${SITE}/r/gp${Math.random().toString(36).slice(2, 8)}?debug=1#back`);
    await page.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 });
    // The room has settled: the games window's and the hall's chunks came in on idle (what a person's first tap meets).
    await until(() => page.evaluate(() => performance.getEntriesByType('resource').some((e) => /\/gallery-[^/]*\.js/.test(e.name))), 15000);
    const v = await lab(page, 'games.hallPaint');
    check(/\bok:/.test(v), `${label}: the Games tab paints the hall at once (games.hallPaint)`, v);
    await ctx.close();
  }
  await browser.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : '\n✓ GL7 checks passed');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
