// Card group PH5 (owner, 24 Nov 2026: "a simpler phone"), replacing PH3's Games-tab strip checks. On iPhone SE,
// Galaxy S5 and iPhone 13:
//  0. PH5e: no video and no game: 4 drawn cameras fill the video's place as big tiles.
// Then a room playing a (stand-in) YouTube video:
//  1. PH5c: the camera row under the faces never scrolls and never cuts a picture: 4 drawn cameras = 2 whole tiles +
//     "+2", 3 cameras = 3 whole tiles, each ≥ 96 px tall (Test Lab `phone.cams draw N`).
//  2. PH5b: a table opened in the Games tab takes my frame: no video, no bottom tabs, 💬 and 🎙 in its head, the page
//     does not scroll, the camera row sits fixed on top, whole (Test Lab `phone.game`, `phone.cams`); 💬 opens the chat
//     sheet with its message box.
//  3. Leaving the table brings the Room tab with "The room is watching X — join in?"; Join loads the video again.
//  4. PH5d: Five Frames (also full screen) has the see-through box for the phone's own keyboard, 16 px text; letters
//     typed through it the way an Android keyboard sends them (input events) reach the word, Backspace too, and in
//     Turkish ç ı ğ (Test Lab `ff.keyboard`). A computer (1366) never gets the box.
//
//   built site on wrangler dev:  node scripts/harness/phone-games-tab/run.cjs http://localhost:8787 [screenshot folder]
const { chromium, devices } = require('playwright');
const { fakeYouTube } = require('../fake-youtube.cjs');
const fs = require('fs');

const SITE = process.argv[2] || 'http://localhost:8787';
const OUT = process.argv[3] || '';
if (OUT) fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const check = (ok, label, extra) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && extra !== undefined ? ` → ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : ''}`);
  if (!ok) fails++;
};

const PHONES = [
  ['iPhone SE', devices['iPhone SE']],
  ['Galaxy S5', devices['Galaxy S5']],
  ['iPhone 13', devices['iPhone 13']],
];

/** Runs a Test Lab command (retried while the games' commands register) and parses its JSON answer. */
async function lab(page, id, arg) {
  for (let i = 0; i < 40; i++) {
    const out = await page.evaluate(([id, arg]) => window.__swmLab.run(id, arg), [id, arg]).catch(() => null);
    if (out && out.dir !== 'error') {
      try {
        return JSON.parse(String(out.text).replace(/^▶\s*/, ''));
      } catch {
        return out;
      }
    }
    await page.waitForTimeout(250);
  }
  return null;
}

async function enter(browser, dev) {
  const ctx = await browser.newContext({ ...dev });
  await fakeYouTube(ctx);
  await ctx.addInitScript(() => {
    if (sessionStorage.getItem('lab:seeded')) return;
    sessionStorage.setItem('lab:seeded', '1');
    Object.assign(localStorage, { name: 'Alex', avatar: 'wizard', lang: 'en', 'opt:autoInvite': '0', tipsSeen: '1' });
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${SITE}/?debug=1`);
  await page.waitForFunction(() => sessionStorage.getItem('swm:debug') === '1', null, { timeout: 10000 });
  await page.goto(`${SITE}/r/ph${Math.random().toString(36).slice(2, 8)}`);
  await page.waitForSelector('#name, .room');
  if (await page.isVisible('#name')) {
    await page.fill('#name', 'Alex');
    await page.click('#name-form button.primary');
  }
  await page.waitForSelector('.room');
  await page.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 });
  return { ctx, page, errors };
}

const shot = async (page, name) => OUT && page.screenshot({ path: `${OUT}/${name.replace(/\s+/g, '-')}.png` });

(async () => {
  const browser = await chromium.launch();
  for (const [name, dev] of PHONES) {
    const { ctx, page, errors } = await enter(browser, dev);
    await page.waitForFunction(() => document.documentElement.classList.contains('ph-room'), null, { timeout: 10000 });
    // ---- 0. PH5e: no video and no game: the cameras fill the video's place as big tiles ----
    await page.waitForFunction(() => !!window.__swmLab.list().find((c) => c.id === 'phone.cams'), null, { timeout: 10000 });
    await lab(page, 'phone.cams', 'draw 4');
    // The room's short opening animation lies over the frame at first: look once it has gone.
    await page.waitForFunction(() => !document.querySelector('.swm-intro'), null, { timeout: 10000 }).catch(() => {});
    let cams = await lab(page, 'phone.cams');
    await shot(page, `${name}-cams-empty`);
    check(!!cams && cams.mode === 'big' && cams.tiles === 4 && cams.whole && cams.minH >= 60 && !cams.pageScrolls, `${name}: empty frame = the cameras fill the video's place (4 big tiles)`, cams);

    // A video in the room (the stand-in YouTube player).
    await page.click('#ph-tab-search');
    if (await page.isVisible('#sources-pop')) await page.keyboard.press('Escape');
    await page.fill('#media-input', 'https://www.youtube.com/watch?v=aqz-KE-bpKQ');
    await page.getByRole('button', { name: 'Play now', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.room')?.classList.contains('has-item'), null, { timeout: 10000 });

    // ---- 1. PH5c: the camera row while watching (back from the big grid as soon as the video starts) ----
    await page.waitForFunction(() => !document.querySelector('.ph-cams.ph-cams-big'), null, { timeout: 5000 }).catch(() => {});
    cams = await lab(page, 'phone.cams');
    await shot(page, `${name}-cams-watching`);
    check(!!cams && cams.mode === 'row' && cams.tiles === 2 && cams.more === '+2' && cams.whole && cams.minH >= 96 && !cams.rowScrolls && !cams.pageScrolls && cams.shown, `${name}: 4 cameras while watching = the row: 2 whole tiles ≥ 96 px tall + "+2", nothing cut, no scroll`, cams);
    await lab(page, 'phone.cams', 'draw 3');
    cams = await lab(page, 'phone.cams');
    check(!!cams && cams.tiles === 3 && cams.more === null && cams.whole && cams.minH >= 96 && !cams.rowScrolls, `${name}: 3 cameras = 3 whole tiles ≥ 96 px tall`, cams);

    // ---- 2. PH5b: a table takes the whole screen ----
    const opened = await lab(page, 'games.open.xox');
    await page.waitForFunction(() => document.documentElement.classList.contains('ph-game-tab'), null, { timeout: 10000 }).catch(() => {});
    await page.waitForFunction(() => document.documentElement.dataset.frame === 'game' && !!document.querySelector('#game-stage .game-stage-head #ph-game-chat')?.getClientRects().length, null, { timeout: 10000 }).catch(() => {});
    check(!!opened, `${name}: a table opens`, opened);
    const game = await lab(page, 'phone.game');
    cams = await lab(page, 'phone.cams');
    await shot(page, `${name}-game`);
    const vh = dev.viewport.height;
    check(!!game && game.game && game.frame === 'game' && !game.video && !game.tabs && game.chat && game.voice && !game.pageScrolls, `${name}: the game takes my frame; no video, no tabs; 💬 and 🎙 in its head; no page scroll`, game);
    check(!!game?.stage && game.stage.bottom >= vh - 2 && game.stage.height >= vh * 0.75, `${name}: the game fills the screen under the cameras`, game?.stage);
    check(!!cams && cams.mode === 'top' && cams.whole && !cams.rowScrolls && cams.tiles === 3 && cams.minH >= 72, `${name}: while playing the cameras sit fixed on top, whole, ≥ 72 px tall`, cams);
    await page.click('#ph-game-chat');
    const sheet = await page.waitForFunction(() => {
      const input = document.querySelector('.ph-sheet:not([hidden]) #chat-input');
      const r = input?.getBoundingClientRect();
      return !!r && r.width > 100 && r.bottom <= innerHeight;
    }, null, { timeout: 5000 }).then(() => true, () => false);
    check(sheet, `${name}: 💬 opens the chat sheet with its message box`);
    await page.click('.ph-sheet-close');
    await page.waitForTimeout(300);

    // ---- 3. Leaving: "join in?" on the Room tab ----
    await page.click('#game-stage .game-more');
    await page.click('.game-leave');
    const confirm = page.locator('.confirm-dialog button.primary, .dialog-backdrop button.primary').first();
    if (await confirm.isVisible().catch(() => false)) await confirm.click();
    await page.waitForFunction(() => !document.documentElement.classList.contains('ph-game-tab'), null, { timeout: 8000 }).catch(() => {});
    await page.waitForFunction(() => !!document.getElementById('frame-join')?.getClientRects().length, null, { timeout: 8000 }).catch(() => {});
    const after = await lab(page, 'phone.game');
    cams = await lab(page, 'phone.cams');
    await shot(page, `${name}-join-in`);
    check(!!after && after.tab === 'room' && after.joinIn && after.frame === 'none' && after.tabs && !after.game, `${name}: leaving the table shows the Room tab with "join in?" and the tabs`, after);
    check(!!cams && cams.mode === 'row' && cams.whole, `${name}: the cameras are back under the faces`, cams);
    await page.click('#frame-join-btn');
    await page.waitForFunction(() => document.documentElement.dataset.frame === 'video', null, { timeout: 8000 }).catch(() => {});
    const joined = await lab(page, 'phone.game');
    check(!!joined && joined.frame === 'video' && !joined.joinIn && joined.video, `${name}: Join loads the video again`, joined);

    // ---- 4. PH5d: Five Frames with the phone's own keyboard ----
    await lab(page, 'phone.cams', 'draw 0');
    await lab(page, 'games.open.word');
    await page.waitForFunction(() => !!document.querySelector('#game-stage .ff-board'), null, { timeout: 10000 }).catch(() => {});
    await page.waitForFunction(() => document.documentElement.dataset.frame === 'game', null, { timeout: 8000 }).catch(() => {});
    const ffGame = await lab(page, 'phone.game');
    check(!!ffGame && ffGame.game && ffGame.frame === 'game' && !ffGame.video, `${name}: Five Frames takes the whole screen too`, ffGame);
    const kb = await lab(page, 'ff.keyboard', 'cat');
    check(!!kb && kb.input && kb.fontSize >= 16 && kb.typed === 'cat' && kb.afterBackspace === 'ca' && (kb.zoom ?? 1) === 1, `${name}: letters from the phone's keyboard reach the word, Backspace too, 16 px, no zoom`, kb);
    await page.evaluate(() => document.querySelector('#game-stage .ff-lang[data-lang="tr"]').click());
    const tr = await lab(page, 'ff.keyboard', 'çığ');
    check(!!tr && tr.typed === 'çığ', `${name}: Turkish letters ç ı ğ from the phone's keyboard`, tr);
    await shot(page, `${name}-five-frames`);
    check(errors.length === 0, `${name}: no page errors`, errors);
    await ctx.close();
  }

  // A computer keeps its own typing: no see-through box.
  {
    const { ctx, page, errors } = await enter(browser, { viewport: { width: 1366, height: 768 } });
    await lab(page, 'games.open.word');
    await page.waitForFunction(() => !!document.querySelector('#game-stage .ff-board'), null, { timeout: 10000 }).catch(() => {});
    const kb = await lab(page, 'ff.keyboard');
    check(!!kb && kb.input === false, 'computer: Five Frames has no phone keyboard box', kb);
    check(errors.length === 0, 'computer: no page errors', errors);
    await ctx.close();
  }
  await browser.close();
  console.log(fails ? `\n${fails} FAILED` : '\nall passed');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
