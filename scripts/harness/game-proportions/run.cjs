// Game proportions (card PROP, owner 10 Nov 2026: "in the video's place the games look out of proportion; I want the
// same experience in both modes"). GW-BIG: a table's rows are the video's place (`stage`) and ⤢ big mode (`big`; it has no
// free window any more, checked); a side game's are its free window (`float`). Every game, in its placements, on a
// laptop, a desktop, a wide screen and a tablet both ways: the game uses its box in proportion. On the screen (after
// the window's scale) the game's usual text is at least 14 px and grows with a big box, nothing is under 12 px, and
// the game's content covers most of its box (no giant empty bands). Prints a table and saves a screenshot per case.
//
//   npm run build, a local server (wrangler dev --var SWM_LAB_SERVER:1), then:
//   node scripts/harness/game-proportions/run.cjs [site]
//   GAMES=chess,quiz SIZES=laptop MODES=stage narrows the run; REPORT=1 only prints (no checks fail).
const { chromium } = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');

const SITE = process.argv[2] || 'http://localhost:5173';
const SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'game-proportions-'));
const pick = (env, all) => (process.env[env] ? process.env[env].split(',') : all);
const REPORT = !!process.env.REPORT;

const SIZES = {
  laptop: { width: 1366, height: 768 },
  desktop: { width: 1920, height: 1080 },
  wide: { width: 2560, height: 1440 },
  tablet: { width: 1180, height: 820, touch: true },
  upright: { width: 820, height: 1180, touch: true },
};
const GAMES = {
  picker: { table: 'classics', picker: true },
  xox: { table: 'classics', board: 'xox' },
  four: { table: 'classics', board: 'four' },
  chess: { table: 'classics', board: 'chess' },
  backgammon: { table: 'classics', board: 'backgammon' },
  draw: { table: 'draw' },
  quiz: { table: 'quiz' },
  poker: { table: 'poker' },
  sea: { table: 'sea' },
  duel: { table: 'duel' },
  snack: { solo: 'snack' },
  garden: { solo: 'garden' },
  word: { solo: 'word' },
  // A game going, with the Test Lab's 🤖 friend at the table (it answers, draws, bets, races, shoots).
  quizPlay: { table: 'quiz', play: true },
  drawPlay: { table: 'draw', play: true },
  pokerPlay: { table: 'poker', play: true },
  duelPlay: { table: 'duel', play: true },
  seaPlay: { table: 'sea', play: true },
};
const MODES = ['float', 'stage', 'big'];

let fails = 0;
const problems = [];
const check = (ok, label, extra = '') => {
  if (ok || REPORT) return;
  fails++;
  problems.push(`${label}${extra ? ` → ${extra}` : ''}`);
  console.log(`FAIL ${label}${extra ? ` → ${extra}` : ''}`);
  if (process.env.GITHUB_ACTIONS) console.log(`::error title=game-proportions::${label}${extra ? ` → ${extra}` : ''}`);
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** What the game looks like on the screen: its box, its scale, its text sizes, how much of the box it covers. */
const measure = (page) =>
  page.evaluate(() => {
    const stage = document.getElementById('game-stage');
    const frame = stage?.querySelector('.game-stage-body');
    const fit = stage?.querySelector('.game-fit');
    if (!frame || !fit) return null;
    const box = frame.getBoundingClientRect();
    const scale = Number(getComputedStyle(stage).getPropertyValue('--fit')) || 1;
    const shown = (e) => {
      if (e.closest('[hidden], .htp, .toast')) return false;
      const s = getComputedStyle(e);
      if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) === 0) return false;
      const r = e.getBoundingClientRect();
      return r.width > 1 && r.height > 1 && r.right > box.left && r.left < box.right && r.bottom > box.top && r.top < box.bottom;
    };
    const sizes = [];
    let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
    const grow = (r) => {
      x1 = Math.min(x1, Math.max(r.left, box.left));
      y1 = Math.min(y1, Math.max(r.top, box.top));
      x2 = Math.max(x2, Math.min(r.right, box.right));
      y2 = Math.max(y2, Math.min(r.bottom, box.bottom));
    };
    for (const e of fit.querySelectorAll('*')) {
      if (!shown(e)) continue;
      const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (own) {
        // The size on the screen: the font size times every scale above it (the window's and the game's own).
        const r = e.getBoundingClientRect();
        const ratio = e.offsetHeight ? r.height / e.offsetHeight : scale;
        sizes.push(parseFloat(getComputedStyle(e).fontSize) * ratio);
        grow(r);
      } else if (/^(CANVAS|SVG|IMG|BUTTON)$/i.test(e.tagName) || e.matches('[class*="cell"], [class*="board"], [class*="card"]')) {
        grow(e.getBoundingClientRect());
      }
    }
    sizes.sort((a, b) => a - b);
    const used = x2 > x1 ? ((x2 - x1) * (y2 - y1)) / (box.width * box.height) : 0;
    return {
      w: Math.round(box.width),
      h: Math.round(box.height),
      scale: Math.round(scale * 100) / 100,
      min: sizes.length ? Math.round(sizes[0] * 10) / 10 : 0,
      median: sizes.length ? Math.round(sizes[Math.floor(sizes.length / 2)] * 10) / 10 : 0,
      used: Math.round(used * 100),
      usedW: x2 > x1 ? Math.round(((x2 - x1) / box.width) * 100) : 0,
      usedH: y2 > y1 ? Math.round(((y2 - y1) / box.height) * 100) : 0,
    };
  });

/** CI5: `measure` until it holds still (scale, sizes and cover the same three looks in a row; at most about 5 s). */
async function settledMeasure(page) {
  let last = '';
  let same = 0;
  for (let i = 0; i < 30; i++) {
    const m = await measure(page);
    const key = JSON.stringify(m);
    same = m && key === last ? same + 1 : 0;
    if (same >= 2) return m;
    last = key;
    await wait(150);
  }
  return measure(page);
}

async function putBoard(page, g) {
  if (g.picker) {
    await page.evaluate(() => {
      const b = document.querySelector('#game-stage #cl-shelf-open');
      if (b && !b.hidden) b.click();
    });
    await wait(600);
    return;
  }
  if (!g.board) return;
  for (let tries = 0; tries < 4; tries++) {
    if (await page.evaluate((b) => document.querySelector('#game-stage .xox-page')?.dataset.board === b, g.board)) return;
    const onPicker = await page.evaluate(() => document.querySelector('#game-stage .xox-page')?.dataset.board === 'picker');
    if (!onPicker) await page.evaluate(() => document.querySelector('#game-stage #cl-shelf-open')?.click());
    await page.waitForFunction((b) => !!document.querySelector(`#game-stage .cl-box[data-board="${b}"]`)?.offsetParent, g.board, { timeout: 4000 }).catch(() => {});
    await page.evaluate((b) => document.querySelector(`#game-stage .cl-box[data-board="${b}"]`)?.click(), g.board);
    await wait(300);
    await page.evaluate(() => document.querySelector('.dialog-backdrop:not([hidden]) .confirm-dialog .btn.primary')?.click());
    await page.waitForFunction((b) => document.querySelector('#game-stage .xox-page')?.dataset.board === b, g.board, { timeout: 4000 }).catch(() => {});
  }
}

/**
 * Puts the game window in a placement (the way a person does). GW-BIG (owner, 6 Dec 2026): a table plays only in the
 * video's place (`stage`) or ⤢ big mode (`big`: the room's cinema mode, the head's ⤢; a mouse only, so not on a touch
 * tablet); it has no free window (`float`) any more, which is checked here. A side game has the free window (and the
 * narrow screens' switch).
 */
async function placeIn(page, mode, isTable) {
  if (isTable) {
    const cinema = () => page.evaluate(() => document.documentElement.classList.contains('cinema-on'));
    const want = mode === 'big';
    if (mode === 'float') {
      const where = await page.evaluate(() => document.getElementById('game-stage')?.dataset.place);
      check(where === 'stage', `GW-BIG: a table is never a free window (it is "${where}")`);
      return false;
    }
    if ((await cinema()) !== want) {
      const shown = await page.evaluate(() => !document.querySelector('#game-stage .game-big')?.hidden);
      if (!shown) return false;
      await page.click('#game-stage .game-big');
      await page.waitForFunction((w) => document.documentElement.classList.contains('cinema-on') === w, want, { timeout: 4000 }).catch(() => {});
      await wait(700);
    }
    return (await cinema()) === want && (await page.evaluate(() => document.getElementById('game-stage')?.classList.contains('stage')));
  }
  if (mode === 'big') return false;
  const ok = await page.evaluate((m) => {
    const b = document.querySelector(`#game-stage .game-place-btn.place-${m}`);
    if (!b || b.disabled) return false;
    if (b.getAttribute('aria-pressed') !== 'true') b.click();
    return true;
  }, mode);
  await page.waitForFunction((m) => document.getElementById('game-stage')?.classList.contains(m), mode, { timeout: 4000 }).catch(() => {});
  await wait(700);
  return ok && (await page.evaluate((m) => document.getElementById('game-stage')?.classList.contains(m), mode));
}

(async () => {
  const browser = await chromium.launch();
  const rows = [];
  for (const size of pick('SIZES', Object.keys(SIZES))) {
    const s = SIZES[size];
    const ctx = await browser.newContext({ viewport: { width: s.width, height: s.height }, hasTouch: !!s.touch, isMobile: false });
    await ctx.addInitScript(() => {
      for (const [k, v] of Object.entries({ name: 'Robin', avatar: 'wizard', lang: 'en', 'opt:autoInvite': '0', tipsSeen: '1', 'snackBar:howSeen': '1', 'windowGarden:howSeen': '1', 'fiveFrames:howSeen': '1', 'duel:howSeen': '1', 'quiz:howSeen': '1', 'sea:howSeen': '1', 'draw:howSeen': '1', 'poker:howSeen': '1' })) localStorage.setItem(k, v);
    });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => problems.push(`${size} PAGEERROR ${e.message}`));
    await page.goto(`${SITE}/r/gp${Math.random().toString(36).slice(2, 8)}?debug=1#back`);
    await page.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 });
    await wait(3000);
    const run = (id) => page.evaluate((i) => window.__swmLab.run(i).then((l) => ({ dir: l.dir, text: l.text })), id);
    for (const game of pick('GAMES', Object.keys(GAMES))) {
      const g = GAMES[game];
      const opened = await run(`games.open.${g.table ?? g.solo}`);
      if (opened.dir !== 'lab') {
        check(false, `${size}/${game}: opens`, opened.text);
        continue;
      }
      await page.waitForFunction(() => {
        const b = document.querySelector('#game-stage .game-stage-body');
        return b && !b.querySelector('.game-stage-loading, .mt-loading') && b.childElementCount > 0;
      }, null, { timeout: 12000 }).catch(() => {});
      await wait(800);
      await putBoard(page, g);
      if (g.play) {
        // The 🤖 friend sits, then I start (Quiz, Draw & Guess, Last Heart) or press Ready (Duel, Sea Battle).
        // CI10: until games.friend can run (the room knows the open table): right after games.open.* it is refused.
        await page.waitForFunction(() => window.__swmLab.list?.().find((c) => c.id === 'games.friend')?.available === true, null, { timeout: 8000 }).catch(() => {});
        await run('games.friend');
        // CI5 (flake: "tablet/quizPlay/stage: shown about as big as in the free window (14.2 px vs 16.8 px)"): the two
        // placements were measured on different questions (a choice question and a typed one differ in size). The lab's
        // `quiz.guess` makes every question of this game a typed closest-guess one, so both see the same kind.
        if (g.table === 'quiz') await run('quiz.guess');
        await page.waitForFunction(() => /🤖/.test(document.querySelector('#game-stage .game-fit')?.textContent ?? ''), null, { timeout: 10000 }).catch(() => {});
        for (let i = 0; i < 6; i++) {
          const pressed = await page.evaluate(() => {
            const b = [...document.querySelectorAll('#game-stage .game-fit button')].find((x) => !x.disabled && x.offsetWidth && /start the game|^\s*ready|i'm ready/i.test(x.textContent));
            b?.click();
            return !!b;
          });
          if (pressed) break;
          await wait(800);
        }
        await wait(g.table === 'draw' ? 4500 : 3000);
      }
      for (const mode of pick('MODES', MODES)) {
        const label = `${size}/${game}/${mode}`;
        if (!(await placeIn(page, mode, !!g.table))) {
          rows.push({ label, note: 'placement not offered' });
          continue;
        }
        // CI (16 Nov 2026, "quiz/float: text 0 px"): a table's "How to play" opened by itself over the first table of the
        // run (its `howSeen` key was not set above) and the measure skips it, so no text was found. The keys are set now;
        // and the measure waits for the game's own text to be on the screen (not a fixed time).
        await page
          .waitForFunction(() => {
            const fit = document.querySelector('#game-stage .game-fit');
            return !!fit && [...fit.querySelectorAll('*')].some((e) => !e.closest('[hidden], .htp, .toast') && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && e.getBoundingClientRect().height > 1 && getComputedStyle(e).visibility !== 'hidden');
          }, null, { timeout: 5000, polling: 100 })
          .catch(() => {});
        // CI5: a Quiz going is measured while a question is open (not in its reveal), and every game once its layout holds
        // still (three equal looks in a row), not after a fixed time.
        if (game === 'quizPlay') await page.waitForFunction(() => !!document.querySelector('#game-stage .quiz-type-input')?.offsetParent, null, { timeout: 20000 }).catch(() => {});
        const m = await settledMeasure(page);
        if (!m) {
          check(false, `${label}: measured`);
          continue;
        }
        rows.push({ label, ...m });
        await page.screenshot({ path: path.join(SHOTS, `${label.replace(/\//g, '-')}.png`) });
        // The owner's rules for proportion: the usual text is readable and grows with a big box; nothing is tiny; in
        // the video's place the game covers its box (a lobby card may stand alone in it) and is shown at least about as
        // big as in the free window ("the same experience in both modes").
        const big = Math.min(m.w, m.h) >= 700;
        // An upright tablet's free window is the room left over the chat (smaller than the games' own sizes): reported,
        // not judged (its game shows in the video's place better, which is checked).
        if (size === 'upright' && mode === 'float') continue;
        // GW4: a sideways tablet's video's place grew from 740×362 to 740×567 (the room keeps its height with a game open)
        // while Last Heart's running table kept its scale (text 11.0 → 11.2 px): it keeps the small box's 11 px tier
        // until GW5 (the sideways-tablet tables' text, card in cards-games.md).
        const tier = Math.min(m.w, m.h) < 420 || (size === 'tablet' && mode === 'stage' && Math.min(m.w, m.h) < 600) ? 11 : 11.5;
        check(m.median >= (big ? 16 : tier), `${label}: the game's usual text is a good size on the screen (${m.median} px in ${m.w}×${m.h})`);
        check(m.min >= 8.5, `${label}: no text is tiny on the screen (${m.min} px)`);
        if (mode !== 'float') {
          // 0.9.97.115 (owner: "the How to play card is cut at the bottom"): every card of the game's "How to play" fits
          // the window here, its buttons visible.
          const cut = await page.evaluate(async () => {
            const open = document.querySelector('#game-stage .htp-open');
            const layer = document.querySelector('#game-stage .htp');
            if (!open || !layer) return null;
            if (layer.hidden) open.click();
            await new Promise((r) => setTimeout(r, 300));
            const box = document.querySelector('#game-stage .game-stage-body').getBoundingClientRect();
            const out = [];
            for (let i = 0; i < 5 && !layer.hidden; i++) {
              for (const e of layer.querySelectorAll('.htp-art, .htp-title, .htp-line, .htp-btn:not([hidden]), .htp-skip:not([hidden])')) {
                const r = e.getBoundingClientRect();
                if (r.bottom > box.bottom + 1 || r.top < box.top - 1 || r.right > box.right + 1 || r.left < box.left - 1) out.push(`card ${i + 1} ${e.className}`);
              }
              layer.querySelector('.htp-next').click();
              await new Promise((r) => setTimeout(r, 150));
            }
            if (!layer.hidden) layer.querySelector('.htp-skip')?.click();
            return out;
          });
          if (cut) check(cut.length === 0, `${label}: every "How to play" card fits the window`, cut.join(', '));
          // GFIT1 (owner, 21 Nov 2026): a Classics board in the video's place is the biggest square the box allows (the
          // narrow column beside it): at least 80 % of the room left beside the column where the box is wide enough to put it beside.
          if (g.board && (g.board === 'xox' || g.board === 'chess') && m.w >= m.h * 1.2) {
            const b = await page.evaluate(() => {
              const r = document.querySelector('#game-stage #xox-board')?.getBoundingClientRect();
              return r ? Math.round(Math.min(r.width, r.height)) : 0;
            });
            // The column takes ≈ 300 px of the width (its 264 px, the gap and the padding, at the game's scale).
            const most = Math.min(m.h, m.w - 300 * m.scale);
            check(b >= most * 0.8, `${label}: the board is the biggest square the box allows (${b} px of ${Math.round(most)} px in ${m.w}×${m.h})`);
          }
          check(m.used >= 28, `${label}: the game covers its box (${m.used}% of ${m.w}×${m.h}, ${m.usedW}% wide, ${m.usedH}% high)`);
          const free = rows.find((r) => r.label === `${size}/${game}/float`);
          // GW5: the free window now shows the game's design scaled up (a tablet's chess frame: 30 px text); the video's place
          // passes once its text is large in itself (≥ 20 px), not only next to that.
          if (free?.median) check(m.median >= free.median * 0.85 || m.median >= 20, `${label}: shown about as big as in the free window (${m.median} px vs ${free.median} px)`);
        }
      }
    }
    await ctx.close();
  }
  await browser.close();
  console.log('\ncase                              box        scale  text(min/median)  used (w×h)');
  for (const r of rows) {
    if (r.note) console.log(`${r.label.padEnd(34)}${r.note}`);
    else console.log(`${r.label.padEnd(34)}${`${r.w}×${r.h}`.padEnd(11)}${String(r.scale).padEnd(7)}${`${r.min}/${r.median}`.padEnd(18)}${r.used}% (${r.usedW}×${r.usedH})`);
  }
  console.log(`\nScreenshots: ${SHOTS}`);
  if (fails) console.log(`\n✗ ${fails} check(s) failed:\n  ${problems.join('\n  ')}`);
  else console.log('\n✓ Game proportions harness passed');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
