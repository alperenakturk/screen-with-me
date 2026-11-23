// Card UI6c (owner, 23 Nov 2026): on a phone, a question about a game ("You have a Classics table open. Close it and
// open Quiz?", GN2) always has a way out that changes nothing. On an iPhone-sized screen, English and Turkish:
//   - the question shows a Cancel-type button ("Keep playing" / "Oynamaya devam") beside the yes;
//   - the phone's back button answers no: the dialog closes, the page stays in the room, the table stays open;
//   - Esc answers no; the no button answers no and gives its history entry back (a later back is not swallowed);
//   - with the People sheet open, back closes only the dialog over it; a second back closes the sheet.
//
//   npm run build, a local server (wrangler dev), then: node scripts/harness/confirm-back/run.cjs [site]
const { chromium, devices } = require('playwright');
const path = require('path');
const { fakeYouTube } = require('../fake-youtube.cjs');

const SITE = process.argv[2] || 'http://localhost:8787';
let fails = 0;
const check = (ok, label, extra) => {
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && extra !== undefined ? ` → ${JSON.stringify(extra)}` : ''}`);
  if (!ok && process.env.GITHUB_ACTIONS) console.log(`::error title=${path.basename(__dirname)}::${label}`);
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 10000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await fn().catch(() => false)) return true;
    await wait(150);
  }
  return false;
}
const dialog = (page) =>
  page.evaluate(() => {
    const d = document.querySelector('.confirm-backdrop .confirm-dialog');
    if (!d) return null;
    return { title: d.querySelector('h3')?.textContent ?? '', no: d.querySelector('[data-confirm="no"]')?.textContent ?? null, yes: d.querySelector('[data-confirm="yes"]')?.textContent ?? '' };
  });
const tableOpen = (page) => page.evaluate(() => !document.getElementById('game-stage').hidden && !!document.querySelector('#game-stage [data-kind="classics"], #game-stage .cl-root, #game-stage'));
/** GN2's question: Classics is my open table, picking Quiz asks first (the Test Lab's `game.switch`, not awaited). */
const ask = async (page) => {
  await page.evaluate(() => void window.__swmLab.run('game.switch', 'quiz'));
  return until(async () => !!(await dialog(page)), 5000);
};

(async () => {
  const browser = await chromium.launch();
  for (const lang of ['en', 'tr']) {
    const ctx = await browser.newContext({ ...devices['iPhone 13'] });
    await fakeYouTube(ctx);
    await ctx.addInitScript((l) => {
      for (const [k, v] of Object.entries({ lang: l, name: 'Alex', avatar: 'wizard', 'opt:autoInvite': '0', tipsSeen: '1', 'classics:xox:howSeen': '1' })) localStorage.setItem(k, v);
    }, lang);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const url = `${SITE}/r/cb${Math.random().toString(36).slice(2, 8)}?debug=1#back`;
    await page.goto(url);
    const open = await until(() => page.evaluate(() => !!window.__swmLab && document.querySelector('.status')?.dataset.status === 'open'), 30000);
    if (!open) {
      check(false, `${lang}: the room opens`);
      continue;
    }
    // My Classics table (the games' commands register with their lazy chunk: retried until they exist).
    await until(() => page.evaluate(() => window.__swmLab.run('games.open.classics')).then(() => true), 15000);
    await until(() => page.evaluate(() => !document.getElementById('game-stage').hidden), 10000);
    await page.evaluate(() => document.querySelector('#game-stage .htp:not([hidden]) .htp-skip')?.click());
    const path0 = await page.evaluate(() => location.pathname);

    check(await ask(page), `${lang}: picking another game asks first`);
    const d = await dialog(page);
    check(!!d?.no && d.no.trim().length > 0 && d.no !== d.yes, `${lang}: the question has a Cancel-type button ("${d?.no}") beside "${d?.yes}"`, d);

    // The phone's back button.
    await page.evaluate(() => history.back());
    await until(async () => !(await dialog(page)), 3000);
    // wait-ok: a back that left the page would show here.
    await wait(400);
    check(!(await dialog(page)) && (await page.evaluate(() => location.pathname)) === path0 && (await tableOpen(page)), `${lang}: back closes the question and stays in the room, the table still open`, { dialog: await dialog(page), path: await page.evaluate(() => location.pathname) });

    // Esc.
    await ask(page);
    await page.keyboard.press('Escape');
    check(await until(async () => !(await dialog(page)), 3000), `${lang}: Esc closes the question`);

    // The no button: closes, and gives its history entry back.
    await ask(page);
    const depth = await page.evaluate(() => history.length);
    await page.tap('.confirm-dialog [data-confirm="no"]');
    await until(async () => !(await dialog(page)), 3000);
    // wait-ok: the dialog's history step settles.
    await wait(500);
    const after = await page.evaluate(() => ({ swm: history.state?.swmConfirm ?? null, table: !document.getElementById('game-stage').hidden }));
    check(!(await dialog(page)) && after.swm === null && after.table, `${lang}: "${d?.no}" closes it, changes nothing and leaves no history entry on top`, { after, depth });

    // Over the People sheet (the faces): back closes only the dialog, the sheet stays.
    const sheetOpen = () => page.evaluate(() => !!document.querySelector('.ph-sheet:not([hidden])'));
    await page.evaluate(() => document.getElementById('voice-people')?.click());
    check(await until(sheetOpen, 3000), `${lang}: the People sheet opens`);
    await ask(page);
    await page.evaluate(() => history.back());
    await until(async () => !(await dialog(page)), 3000);
    // wait-ok: a back that also closed the sheet would show here.
    await wait(400);
    check(!(await dialog(page)) && (await sheetOpen()), `${lang}: over a sheet, back closes only the question`);
    await page.evaluate(() => history.back());
    check(await until(async () => !(await sheetOpen()), 3000), `${lang}: a second back closes the sheet`);
    check(errors.length === 0, `${lang}: no page errors`, errors);
    await ctx.close();
  }
  await browser.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nall confirm-back checks passed');
  process.exit(fails ? 1 : 0);
})();
