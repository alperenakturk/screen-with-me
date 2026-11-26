// Card GC2a (owner, 23 Nov 2026: "while playing Quiz I pressed random keys and was thrown out"): found by mashing keys:
// Tab reaches the game head's "Leave table", Enter opens its confirm, and the confirm opened on its yes button, so the
// next Enter left the table. Since GC2a a confirm that loses a game opens on Cancel and ignores held keys.
// Here, in a Quiz game with the lab's friend:
//   1. "Leave table" asks on Cancel: Enter (also held down) keeps me at the table;
//   2. a long burst of random keys (letters, digits, Enter, Space, Esc, Backspace, arrows, Delete …) leaves the Quiz
//      on my screen. Tab is left out by default: Tab + Enter is the keyboard's real way to the head's buttons
//      (TABS=1 adds it, to explore; the lab's `game.lastExit` then says what took the game away).
// The seed is printed so a failing run can be repeated (SEED=…). Laptop, English and Turkish.
//
//   npm run build, a local server (wrangler dev --var SWM_LOCAL_UNPACED:1 --var SWM_LAB_SERVER:1), then:
//   node scripts/harness/quiz-keys/run.cjs [site]
const { chromium } = require('playwright');
const path = require('path');
const { fakeYouTube } = require('../fake-youtube.cjs');

const SITE = process.argv[2] || 'http://localhost:8787';
const PRESSES = Number(process.env.PRESSES || 600);
let fails = 0;
const check = (ok, label, extra = '') => {
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && extra ? ` → ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : ''}`);
  if (!ok && process.env.GITHUB_ACTIONS) console.log(`::error title=${path.basename(__dirname)}::${label}`);
};
// A small seeded random (mulberry32), so a failure can be replayed.
const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const KEYS = [...'abcdefghijklmnopqrstuvwxyz0123456789', 'Enter', 'Enter', 'Enter', 'Space', 'Space', 'Escape', 'Escape', 'Backspace', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Delete', 'Home', 'End', 'PageUp', 'PageDown', '?', '-', '='];
if (process.env.TABS) KEYS.push('Tab', 'Tab', 'Tab', 'Shift+Tab');

(async () => {
  const browser = await chromium.launch();
  const seed = Number(process.env.SEED || Date.now() % 100000);
  console.log(`seed ${seed}`);
  for (const lang of process.env.LANGS ? process.env.LANGS.split(',') : ['en', 'tr']) {
    const random = rng(seed + (lang === 'tr' ? 1 : 0));
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await fakeYouTube(ctx);
    await ctx.addInitScript((lang) => {
      for (const [k, v] of Object.entries({ lang, name: 'Robin', avatar: 'wizard', 'opt:autoInvite': '0', tipsSeen: '1', 'quiz:howSeen': '1' })) localStorage.setItem(k, v);
    }, lang);
    const page = await ctx.newPage();
    // CI10: the table's connections (mine and the 🤖 friend's), printed when the game does not start.
    const t0 = Date.now();
    const sockets = [];
    page.on('websocket', (ws) => {
      if (!/\/api\/quiz\//.test(ws.url())) return;
      const s = { open: Date.now() - t0, got: 0 };
      sockets.push(s);
      ws.on('framereceived', () => s.got++);
      ws.on('close', () => (s.closed = Date.now() - t0));
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${SITE}/r/qk${Math.random().toString(36).slice(2, 8)}?debug=1#back`);
    await page.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 });
    const has = (id) => page.waitForFunction((id) => window.__swmLab.list().some((c) => c.id === id), id, { timeout: 20000 }).catch(() => {});
    const run = (id, arg) => page.evaluate(([id, arg]) => window.__swmLab.run(id, arg).then((l) => l.text), [id, arg]);
    await has('games.open.quiz');
    await run('games.open.quiz');
    // CI10: wait until games.friend can run (the room knows the open table), not only until it exists: a run before
    // that is refused ("open a table first") and no friend ever sits.
    await page.waitForFunction(() => window.__swmLab.list().find((c) => c.id === 'games.friend')?.available === true, null, { timeout: 20000 }).catch(() => {});
    const friend = await page.evaluate(() => window.__swmLab.run('games.friend').then((l) => `${l.dir}: ${l.text}`)).catch((e) => `error: ${e.message}`);
    check(friend.startsWith('lab:'), `${lang}: a 🤖 friend sits at the table`, friend);
    const started = await page
      .waitForFunction(() => {
        if (document.querySelector('#game-stage .quiz-page')?.dataset.phase === 'question') return true;
        document.querySelector('#game-stage .lobby-setup .btn.primary:not(:disabled)')?.click();
        return false;
      }, null, { timeout: 15000, polling: 400 })
      .then(() => true, () => false);
    // CI10 (25 Nov, main 489c936): the 🤖 friend had connected before my own table page, became the table's host and
    // never pressed Start (fixed in the lab command). Once more on #753's CI (TR pass): I was the host but no friend
    // sat, not reproduced locally. A failure now says who leads the lobby, why Start is off, what games.friend answered
    // and the table's sockets (open / closed ms, frames received: the friend's is the second).
    const lobby = started ? '' : await page.evaluate(() => ({
      phase: document.querySelector('#game-stage .quiz-page')?.dataset.phase ?? null,
      players: document.querySelector('#game-stage .lobby-players')?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
      start: [...document.querySelectorAll('#game-stage .lobby-setup .btn.primary')].map((b) => `${b.textContent}${b.disabled ? ' (off)' : ''}`),
      note: document.querySelector('#game-stage .lobby-setup')?.textContent?.replace(/\s+/g, ' ').slice(-120) ?? null,
    }));
    if (lobby) Object.assign(lobby, { friend, sockets, at: Date.now() - t0 });
    check(started, `${lang}: the game starts`, lobby && JSON.stringify(lobby));
    // 1. Leave table asks on Cancel; Enter (and a held Enter) keeps me at the table.
    await page.click('#game-stage .game-leave').catch(() => {});
    const asked = await page.waitForSelector('.confirm-dialog', { timeout: 3000 }).then(() => true, () => false);
    const focus = await page.evaluate(() => document.activeElement?.dataset?.confirm ?? document.activeElement?.textContent ?? '');
    check(asked && focus === 'no', `${lang}: "Leave table" asks first and opens on Cancel`, { asked, focus });
    await page.keyboard.down('Enter');
    await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    await page.waitForTimeout(300);
    // (The focus goes back to "Leave table" after Cancel, so the held Enter may ask again: still on Cancel.)
    for (let i = 0; i < 3 && (await page.$('.confirm-dialog')); i++) {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(200);
    }
    const kept = await page.evaluate(() => ({ quiz: !!document.querySelector('#game-stage .quiz-page'), shown: !document.getElementById('game-stage').hidden, dialog: !!document.querySelector('.confirm-dialog') }));
    check(kept.quiz && kept.shown && !kept.dialog, `${lang}: Enter in that dialog keeps me at the table`, kept);
    // Random keys, the way a bored player mashes them: quick, with short pauses, and the mouse resting on the game.
    const stage = await page.locator('#game-stage').boundingBox();
    if (stage) await page.mouse.move(stage.x + stage.width / 2, stage.y + stage.height / 2);
    const pressed = [];
    let out = null;
    for (let i = 0; i < PRESSES && !out; i++) {
      const key = KEYS[Math.floor(random() * KEYS.length)];
      pressed.push(key);
      await page.keyboard.press(key).catch(() => {});
      if (random() < 0.1) await page.waitForTimeout(150);
      if (i % 20 === 19)
        out = await page.evaluate(() => (document.querySelector('#game-stage .quiz-page') ? null : (document.getElementById('game-stage')?.hidden ? 'stage hidden' : 'no quiz page')));
    }
    out ??= await page.evaluate(() => (document.querySelector('#game-stage .quiz-page') ? null : 'no quiz page'));
    if (!out) {
      // A window over the game (a dialog) is not "thrown out"; Esc closes it. Then the stage must show the quiz again.
      await page.keyboard.press('Escape');
      await page.waitForTimeout(300);
    }
    const why = await run('game.lastExit').catch(() => '');
    check(!out, `${lang}: after ${pressed.length} random keys I am still at the Quiz table`, { out, why, last: pressed.slice(-12).join(' ') });
    const still = await page.evaluate(() => !!document.querySelector('#game-stage .quiz-page') && !document.getElementById('game-stage').hidden);
    check(still, `${lang}: the Quiz is on screen (not minimized or closed)`, { why });
    check(!errors.length, `${lang}: no page errors`, errors.slice(0, 2).join('; '));
    await ctx.close();
  }
  await browser.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : '\n✓ Quiz random keys harness passed');
  process.exit(fails ? 1 : 0);
})();
