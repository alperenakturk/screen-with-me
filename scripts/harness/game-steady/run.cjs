// GL2 (owner, 28 Nov 2026: Five Frames "shrinks, jumps around, then returns to normal once I start typing"): every
// table and side game, opened and then reloaded, must show its final layout from its first frame. The Test Lab's
// `games.openSteady` opens the game and watches its first 3 s frame by frame (`apps/web/src/games/steady.ts`); for the
// reload the same file is put into the page before it loads, so the table coming back is watched from its first frame.
// The Duel is also watched as its race starts (Sam joins from this script), on a reload during the race, and on a
// reload with an old 🪟 frame mode saved (GW-BIG: ignored, the video's place).
// Fails on any part that moves or resizes by more than 2 px, or comes or goes, after the game first showed.
//
//   npm run dev, then: node scripts/harness/game-steady/run.cjs [site]
//   GAMES=word,duel SIZES=laptop LANGS=en narrows the run; CPU=4 slows the page's CPU four times (a slow laptop);
//   FRAME=1 reloads every table with an old frame mode saved too (the Duel always); FONTDELAY=400 holds the font files
//   back 400 ms (card NIGHT1: a Turkish letter's latin-ext file arriving after the game showed made it jump).
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');
const { stripTypeScriptTypes } = require('node:module');
process.removeAllListeners('warning');

const SITE = process.argv[2] || 'http://localhost:5173';
const pick = (env, all) => (process.env[env] ? process.env[env].split(',') : all);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const SIZES = {
  laptop: { viewport: { width: 1366, height: 768 } },
  wide: { viewport: { width: 1440, height: 900 } },
  desktop: { viewport: { width: 1920, height: 1080 } },
  phone: devices['Pixel 7'],
};
const GAMES = ['word', 'snack', 'garden', 'duel', 'sea', 'quiz', 'draw', 'poker', 'classics', 'xox', 'four'];
const SOLO = new Set(['word', 'snack', 'garden']);
// The sampler, as the page runs it (its types stripped).
const source = stripTypeScriptTypes(fs.readFileSync(path.join(__dirname, '../../../apps/web/src/games/steady.ts'), 'utf8')).replace(/^export /gm, '');

let failed = 0;
const check = (ok, label, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && detail ? ` → ${detail}` : ''}`);
  if (!ok) failed++;
};
// The watch the init script started on the page (a page that navigates once more while loading starts a new one).
const steadyOf = async (page) => {
  for (let i = 0; ; i++) {
    try {
      await page.waitForLoadState('load');
      return await page.evaluate(() => window.__steady ?? { shown: -1, frames: 0, jumps: [], steady: false, note: 'no watch' });
    } catch (e) {
      if (i >= 2 || !/context was destroyed|navigation/i.test(e.message)) throw e;
    }
  }
};
const brief = (r) => (r.shown < 0 ? 'the game never showed' : r.jumps.slice(0, 6).map((j) => `${j.t}ms ${j.what} ${JSON.stringify(j.from)}→${JSON.stringify(j.to)}`).join(' | '));

(async () => {
  const browser = await chromium.launch();
  for (const size of pick('SIZES', ['laptop', 'wide', 'phone'])) {
    for (const lang of pick('LANGS', ['en', 'tr'])) {
      for (const game of pick('GAMES', GAMES)) {
        const label = `${size}/${lang}/${game}`;
        const ctx = await browser.newContext({ ...SIZES[size] });
        if (process.env.FONTDELAY) await ctx.route('**/fonts/**', async (route) => { await new Promise((done) => setTimeout(done, +process.env.FONTDELAY)); await route.continue(); });
        await ctx.addInitScript(
          ([lang, source]) => {
            for (const [k, v] of Object.entries({ lang, name: 'Alex', avatar: 'wizard', 'opt:autoInvite': '0', tipsSeen: '1', 'snackBar:howSeen': '1', 'windowGarden:howSeen': '1', 'fiveFrames:howSeen': '1' })) localStorage.setItem(k, v);
            // The reload pass: watch from the page's first frame.
            if (location.search.includes('steady=1')) window.__steady = new Function(`${source}; return watchSteady(3000);`)();
          },
          [lang, source],
        );
        const page = await ctx.newPage();
        // Live, Five Frames' word list (a chunk of its own) comes a moment after the game: hold it back 1.5 s here too.
        await page.route(/games\/words\/(en|tr)|\/assets\/(en|tr)-[\w-]+\.js/, async (route) => {
          await wait(1500); // wait-ok: the point: the word list arrives late, as on the live site
          await route.continue().catch(() => {});
        });
        if (process.env.CPU) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.CPU) });
        page.on('pageerror', (e) => console.log(`${label} PAGEERROR ${e.message}`));
        const room = 'st' + Math.random().toString(36).slice(2, 8);
        await page.goto(`${SITE}/r/${room}?debug=1#back`);
        await page.waitForFunction(() => window.__swmLab?.list?.().some((c) => c.id === 'games.openSteady'), null, { timeout: 20000 });
        // The room has welcomed me (my name in the people list): a game can open.
        await page.waitForFunction(() => document.querySelectorAll('.person-name').length > 0, null, { timeout: 20000 });
        const lab = (id, arg) => page.evaluate(([id, arg]) => window.__swmLab.run(id, arg).then((l) => l.text.replace(/^[^{]*/, '')), [id, arg]);
        const opened = JSON.parse(await lab('games.openSteady', game));
        check(opened.steady, `${label}: opens steady (shown after ${opened.shown} ms, ${opened.frames} frames)`, brief(opened));
        const tables = !SOLO.has(game);
        let sam = null;
        if (game === 'duel') {
          // Sam sits and says ready; I press Ready: the race's first frames must be its final layout too.
          const id = await page.evaluate(() => document.querySelector('#game-stage .duel')?.dataset.table);
          sam = new WebSocket(`${SITE.replace(/^http/, 'ws')}/api/duel/${id}/ws`);
          sam.addEventListener('open', () => {
            sam.send(JSON.stringify({ t: 'hello', v: 1, name: 'Sam', cid: 's'.repeat(32) }));
            sam.send(JSON.stringify({ t: 'ready', on: true }));
          });
          await page.waitForFunction(() => !!document.querySelector('#game-stage .duel-ready.primary:not(:disabled)'), null, { timeout: 15000 }).catch(() => {});
          const race = await page.evaluate(
            (source) =>
              new Promise((done) => {
                const watch = new Function(`${source}; return watchSteady(2500, 2, '.duel[data-phase="play"]');`)();
                document.querySelector('#game-stage .duel-ready.primary')?.click();
                watch.then(done);
              }),
            source,
          );
          const playing = await page.evaluate(() => document.querySelector('#game-stage .duel')?.dataset.phase);
          check(race.steady && playing === 'play', `${label}: the race starts steady`, `${playing} ${brief(race)}`);
        }
        // Reload back to the game (a table comes back by itself; a side game is opened again).
        await page.goto(`${SITE}/r/${room}?debug=1&steady=1#back`);
        if (!tables) {
          await page.waitForFunction(() => window.__swmLab?.list?.().some((c) => c.id === 'games.openSteady'), null, { timeout: 20000 });
          // The side game is not reopened by a reload: open it again and watch with the Test Lab.
          const again = JSON.parse(await lab('games.openSteady', game));
          check(again.steady, `${label}: opens steady again after a reload`, brief(again));
          // GL8: two opens at once (here the welcome reopening the game after a reload while the lab opened it; a double
          // press in the hall) mount one game: the second copy saw the first one's tab lock and showed "open in another tab".
          // Another side game first (a side game has no leave button), so the two opens start from scratch.
          const other = game === 'word' ? 'snack' : 'word';
          await lab(`games.open.${other}`);
          await page.waitForFunction((cls) => !!document.querySelector(`#game-stage .game-fit .${cls}`), other === 'word' ? 'ff' : 'sb', { timeout: 15000 });
          await page.evaluate((game) => {
            window.__swmLab.run(`games.open.${game}`);
            window.__swmLab.run(`games.open.${game}`);
          }, game);
          await page.waitForFunction(() => !!document.querySelector('#game-stage:not([hidden]) .game-fit > :not(.game-stage-loading)'), null, { timeout: 15000 });
          const twice = await page.evaluate(() => ({ pages: document.querySelector('#game-stage .game-fit')?.childElementCount, otherTab: [...document.querySelectorAll('#game-stage .wg-elsewhere, #game-stage .sb-elsewhere')].some((e) => !e.hidden) }));
          check(twice.pages === 1 && !twice.otherTab, `${label}: opened twice at once, one game shows (no "open in another tab")`, JSON.stringify(twice));
        } else {
          const back = await steadyOf(page);
          check(back.steady, `${label}: comes back steady after a reload (shown after ${back.shown} ms)`, brief(back));
        }
        // GW-BIG: a table has no 🪟 frame any more: with an old frame mode saved, a reload still brings it back steady
        // in the video's place. (A phone has its own placements.)
        if (size !== 'phone' && (game === 'duel' || (tables && process.env.FRAME))) {
          await page.evaluate(() => localStorage.setItem('gameMode', 'frame'));
          await page.goto(`${SITE}/r/${room}?debug=1&steady=1#back`);
          const placed = await steadyOf(page);
          const view = await page.evaluate(() => document.querySelector('#game-stage')?.classList.contains('stage'));
          check(placed.steady && view, `${label}: comes back steady in the video's place after a reload (an old frame mode ignored)`, `${view ? '' : 'not in the video\'s place; '}${brief(placed)}`);
        }
        sam?.close();
        await ctx.close();
      }
    }
  }
  await browser.close();
  console.log(failed ? `\n${failed} failed` : '\nall passed');
  process.exit(failed ? 1 : 0);
})();
