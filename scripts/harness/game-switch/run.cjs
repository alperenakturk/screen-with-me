// Card GN2 (owner, 23 Nov 2026): the opener of a table who picks another game in the games hall is asked first, in the
// page's own dialog ("You have a Sea Battle table open. Close it and open Quiz?"). Two people in a room (Alex opens,
// Sam watches): Keep playing changes nothing; Close and open ends Sea Battle for both and opens Quiz for Alex; the
// Test Lab's `game.switch` does the same; a side game switches without asking; someone else's table never asks.
//
//   npm run build, a local server (wrangler dev --var SWM_LOCAL_UNPACED:1 --var SWM_LAB_SERVER:1), then:
//   node scripts/harness/game-switch/run.cjs [site]
const { chromium } = require('playwright');
const path = require('path');

const SITE = process.argv[2] || 'http://localhost:8787';
let fails = 0;
const check = (ok, label, extra = '') => {
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && extra ? ` → ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : ''}`);
  if (!ok && process.env.GITHUB_ACTIONS) console.log(`::error title=${path.basename(__dirname)}::${label}`);
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 12000) => {
  for (let i = 0; i < ms / 150; i++) {
    const v = await fn().catch(() => null);
    if (v) return v;
    await wait(150);
  }
  return null;
};

async function person(browser, room, name, lang) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await ctx.addInitScript(([name, lang]) => {
    for (const [k, v] of Object.entries({ lang, name, avatar: 'wizard', 'opt:autoInvite': '0', tipsSeen: '1' })) localStorage.setItem(k, v);
    for (const k of ['sea', 'duel', 'quiz', 'draw', 'poker', 'classics:xox', 'snack', 'garden', 'word']) localStorage.setItem(`${k}:howSeen`, '1');
    for (const k of ['snackBar', 'windowGarden', 'fiveFrames']) localStorage.setItem(`${k}:howSeen`, '1');
  }, [name, lang]);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${SITE}/r/${room}?debug=1#back`);
  await page.waitForFunction(() => !!window.__swmLab && !!document.querySelector('#game-btn'), null, { timeout: 20000 });
  // The room's games commands are there once the game window's code has loaded.
  await page.waitForFunction(() => window.__swmLab.list().some((c) => c.id === 'game.switch'), null, { timeout: 20000 });
  return { ctx, page, errors };
}
/** Opens the games hall and presses a table game's card (`data-kind`) or a side game's (`data-solo`). */
async function pick(page, sel) {
  await page.evaluate(() => {
    if (!document.querySelector('#game-menu:not([hidden])')) ['#dock-game', '#game-btn', '#more-game'].map((x) => document.querySelector(x)).find((e) => e && (e.getBoundingClientRect().width > 0 || e.id === 'more-game'))?.click();
  });
  if (sel.includes('data-solo')) await page.evaluate(() => document.querySelector('#game-menu [data-tab="side"]')?.click());
  else await page.evaluate(() => document.querySelector('#game-menu [data-tab="together"]')?.click());
  const ok = await until(() => page.evaluate((s) => !!document.querySelector(`#game-menu ${s}`), sel));
  if (!ok) return false;
  await page.evaluate((s) => document.querySelector(`#game-menu ${s}`).click(), sel);
  return true;
}
const dialog = (page) => page.evaluate(() => {
  const d = document.querySelector('.dialog-backdrop:not([hidden]) .confirm-dialog');
  return d ? { title: d.querySelector('h2, h3, .confirm-title')?.textContent?.trim() ?? d.textContent.trim().slice(0, 120), buttons: [...d.querySelectorAll('button')].map((b) => b.textContent.trim()) } : null;
});
const answer = (page, yes) => page.evaluate((yes) => document.querySelector(`.dialog-backdrop:not([hidden]) .confirm-dialog [data-confirm="${yes ? 'yes' : 'no'}"]`)?.click(), yes);
const shown = (page) => page.evaluate(() => {
  const s = document.getElementById('game-stage');
  if (!s || s.hidden) return '';
  return s.querySelector('.quiz-page') ? 'quiz' : s.querySelector('.sea') ? 'sea' : s.querySelector('.draw-page') ? 'draw' : 'other';
});

(async () => {
  const browser = await chromium.launch();
  for (const lang of ['en', 'tr']) {
    const room = 'gn' + Math.random().toString(36).slice(2, 8);
    const alex = await person(browser, room, 'Alex', lang);
    const sam = await person(browser, room, 'Sam', lang);
    const L = lang;
    // Alex opens Sea Battle from the hall (no table of Alex's yet: no question).
    check(await pick(alex.page, '[data-kind="sea"]'), `${L}: Sea Battle's card is in the hall`);
    check(!!(await until(async () => (await shown(alex.page)) === 'sea')), `${L}: Sea Battle opens for Alex without a question`, await dialog(alex.page));
    const seaSeen = await until(() => sam.page.evaluate(() => document.querySelectorAll('#game-invite, .chat-game').length > 0 || false));
    check(!!seaSeen, `${L}: Sam sees the Sea Battle table`);
    // Alex picks Quiz: the page's dialog asks first.
    await pick(alex.page, '[data-kind="quiz"]');
    const asked = await until(() => dialog(alex.page), 5000);
    const seaName = lang === 'en' ? 'Sea Battle' : 'Amiral Battı';
    const quizName = lang === 'en' ? 'Quiz' : 'Bilgi yarışması';
    check(!!asked && asked.title.includes(seaName) && asked.title.includes(quizName), `${L}: the dialog names both games`, asked);
    // Planner, 23 Nov 2026: the Turkish question says "… masası açalım mı?" ("open a … table").
    if (lang === 'tr') check(!!asked && asked.title.includes(`${quizName} masası açalım mı?`), `${L}: the Turkish question asks to open a table`, asked);
    check(!!asked && asked.buttons.includes(lang === 'en' ? 'Keep playing' : 'Oynamaya devam') && asked.buttons.includes(lang === 'en' ? 'Close and open' : 'Kapat ve aç'), `${L}: Keep playing and Close and open`, asked);
    // Keep playing: nothing changes.
    await answer(alex.page, false);
    await until(async () => !(await dialog(alex.page)), 5000);
    // wait-ok: a check that nothing changes for a while (no table closes, no Quiz opens)
    await wait(1500);
    check((await shown(alex.page)) === 'sea', `${L}: Keep playing keeps Sea Battle open`, await shown(alex.page));
    // Again, Close and open: Quiz opens for Alex, Sea Battle is gone for both.
    await pick(alex.page, '[data-kind="quiz"]');
    check(!!(await until(() => dialog(alex.page), 5000)), `${L}: the dialog asks again`);
    await answer(alex.page, true);
    check(!!(await until(async () => (await shown(alex.page)) === 'quiz')), `${L}: Close and open opens Quiz for Alex`, await shown(alex.page));
    const samKinds = await until(async () => {
      const k = await sam.page.evaluate(() => {
        // Sam's hall lists the room's tables.
        if (!document.querySelector('#game-menu:not([hidden])')) ['#dock-game', '#game-btn', '#more-game'].map((x) => document.querySelector(x)).find((e) => e && (e.getBoundingClientRect().width > 0 || e.id === 'more-game'))?.click();
        document.querySelector('#game-menu [data-tab="together"]')?.click();
        return [...document.querySelectorAll('#game-menu .hub-table .hub-table-text b')].map((b) => b.textContent.trim());
      });
      return k.includes(quizName) && !k.includes(seaName) ? k : null;
    });
    check(!!samKinds, `${L}: for Sam, Quiz is in the room and Sea Battle is gone`, samKinds);
    // The Test Lab's game.switch: Quiz → Draw & Guess, Close and open.
    const run = alex.page.evaluate(() => window.__swmLab.run('game.switch', 'draw').then((l) => l.text));
    check(!!(await until(() => dialog(alex.page), 5000)), `${L}: game.switch asks too`);
    await answer(alex.page, true);
    const said = await run.catch((e) => String(e));
    check(/closed-and-opened/.test(said), `${L}: game.switch says what happened`, said);
    check(!!(await until(async () => (await shown(alex.page)) === 'draw')), `${L}: Draw & Guess opens after game.switch`, await shown(alex.page));
    // Sam picks a table game: the Draw & Guess table is Alex's, not Sam's, so nobody asks Sam.
    await pick(sam.page, '[data-kind="poker"]');
    // Sam's new table opens (or a dialog would have come first).
    await until(async () => (await dialog(sam.page)) || (await sam.page.evaluate(() => !!document.querySelector('#game-stage:not([hidden]) .pk-lobby, #game-stage:not([hidden]) .pk-table'))));
    check(!(await dialog(sam.page)), `${L}: someone else's table never asks`);
    // A side game switches without asking (Alex leaves the table for Snack Bar).
    await pick(alex.page, '[data-solo="snack"]');
    await until(async () => (await dialog(alex.page)) || (await alex.page.evaluate(() => !document.querySelector('#game-stage .draw-page') && !!document.querySelector('#game-stage:not([hidden]) .game-fit > *'))));
    check(!(await dialog(alex.page)), `${L}: a side game switches without asking`);
    check(alex.errors.length === 0 && sam.errors.length === 0, `${L}: no page errors`, [...alex.errors, ...sam.errors].slice(0, 2).join('; '));
    await alex.ctx.close();
    await sam.ctx.close();
  }
  await browser.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : '\n✓ Game switch harness passed');
  process.exit(fails ? 1 : 0);
})();
