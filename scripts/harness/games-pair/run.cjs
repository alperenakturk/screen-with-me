// Two people at every table (card BH13-G, Game Studio): Alex opens a table, Sam joins from the invite card. Every Classics
// board (XOX, Four in a Row, dama, chess, backgammon, reversi), Sea Battle and Last Heart are played a few turns between
// the two; then Sam reloads mid-game (he is back in his seat with the same board / fleet / cards), and Sam's network
// drops for 8 s (the browser goes offline and back): the table carries on and both still see each other's moves. Quiz
// and Draw & Guess get the same drop. No page reloads while offline, and a lazy chunk asked for while offline works once
// the browser is back online (BH13-G). No page errors anywhere. GMP: Robin (a 360×640 phone) joins Sea Battle and the
// Duel as a watcher and sees both fleets and both boards' letters live; the players never do.
//
//   npm run dev (its server has the lab flag), then: node scripts/harness/games-pair/run.cjs [site]
//   BOARDS=dama,chess limits the Classics boards; TABLES=sea,poker,quiz,draw the other tables; OFFLINE_CHUNK=1 adds
//   the offline-chunk check to a narrowed run (it runs by itself in a full run).
const { chromium } = require('playwright');
const path = require('path');

const SITE = process.argv[2] || 'http://localhost:5173';
const ALL_BOARDS = ['xox', 'four', 'dama', 'chess', 'backgammon', 'reversi'];
const BOARDS = process.env.BOARDS ? process.env.BOARDS.split(',') : ALL_BOARDS;
const TABLES = process.env.TABLES ? process.env.TABLES.split(',') : ['sea', 'duel', 'poker', 'quiz', 'draw'];
const DROP_MS = 8000;
let fails = 0;
const problems = [];
const check = (ok, label, extra = '') => {
  if (!ok) {
    fails++;
    problems.push(`${label}${extra ? ` → ${extra}` : ''}`);
  }
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && extra ? ` → ${extra}` : ''}`);
  if (!ok && process.env.GITHUB_ACTIONS) console.log(`::error title=${path.basename(__dirname)}::${label}${extra ? ` → ${extra}` : ''}`.replace(/\r?\n/g, ' '));
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 8000) {
  for (let t = 0; t < ms; t += 150) {
    const v = await fn().catch(() => null);
    if (v) return v;
    await wait(150);
  }
  return null;
}

async function person(browser, room, name, avatar, viewport = { width: 1366, height: 768 }) {
  const ctx = await browser.newContext({ viewport });
  await ctx.addInitScript(([name, avatar]) => {
    for (const [k, v] of Object.entries({ lang: 'en', name, avatar, 'opt:autoInvite': '0', tipsSeen: '1', 'opt:leaveWarn': '1' })) localStorage.setItem(k, v);
    for (const k of ['sea:howSeen', 'duel:howSeen', 'quiz:howSeen', 'draw:howSeen', 'poker:howSeen', 'classics:xox:howSeen', 'classics:four:howSeen', 'classics:dama:howSeen', 'classics:chess:howSeen', 'classics:backgammon:howSeen', 'classics:reversi:howSeen']) localStorage.setItem(k, '1');
  }, [name, avatar]);
  const page = await ctx.newPage();
  const errors = [];
  page.on('dialog', (d) => d.accept().catch(() => {}));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${SITE}/r/${room}?debug=1#back`);
  await page.waitForFunction(() => !!window.__swmLab && !!document.querySelector('#game-btn'), null, { timeout: 20000 });
  await wait(1500);
  return { ctx, page, errors, name };
}
const PHONE = { width: 360, height: 640 };
const SHOTS = path.join(__dirname, '.shots');
/** Robin comes in later on a small phone and joins the full table from the games hall (🎮 · Join): a watcher. */
async function watcher(browser, room, sel) {
  const robin = await person(browser, room, 'Robin', 'robot', PHONE);
  await robin.page.evaluate(() => document.getElementById('game-btn')?.click());
  await until(() => robin.page.evaluate(() => !!document.querySelector('.hub-table .btn.primary')));
  await robin.page.evaluate(() => document.querySelector('.hub-table .btn.primary')?.click());
  await until(() => robin.page.evaluate((sel) => !!document.querySelector(`#game-stage ${sel}`), sel));
  return robin;
}
/** Screenshot for the eye (GMP watcher look), and no scrollbars or overflow in the game stage. */
async function look(p, label) {
  require('fs').mkdirSync(SHOTS, { recursive: true });
  await p.page.screenshot({ path: path.join(SHOTS, `${label}.png`) }).catch(() => {});
  return p.page.evaluate(() => {
    const st = document.getElementById('game-stage');
    const out = [];
    for (const e of st?.querySelectorAll('*') ?? []) {
      const cs = getComputedStyle(e);
      if (/(auto|scroll)/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 2 && !e.closest('.chat, .duel-mini-list')) out.push(`${e.className} scrolls`);
    }
    return out;
  });
}
/** A lab command's JSON answer (its log line starts with ▶). */
const labJson = async (page, id) => { const t = await run(page, id); return JSON.parse(t.slice(t.indexOf('{'))); };
const run = (page, id) => page.evaluate((id) => window.__swmLab.run(id).then((l) => l.text), id);

/** Sam presses Join on Alex's invite card. */
async function join(sam) {
  const card = await until(() => sam.page.evaluate(() => !!document.querySelector('#game-invite .btn.primary')));
  await sam.page.evaluate(() => document.querySelector('#game-invite .btn.primary')?.click());
  return !!card;
}

/** After a reload the table reopens by itself, or the invite / 🎮 brings it back. */
async function backAtTable(p, sel) {
  await p.page.waitForFunction(() => !!document.querySelector('#game-btn'), null, { timeout: 20000 }).catch(() => {});
  let back = await until(() => p.page.evaluate((sel) => !document.getElementById('game-stage')?.hidden && !!document.querySelector(`#game-stage ${sel}`), sel), 8000);
  if (!back) {
    await p.page.evaluate(() => (document.querySelector('#game-invite .btn.primary') ?? document.getElementById('game-btn'))?.click());
    back = await until(() => p.page.evaluate((sel) => !!document.querySelector(`#game-stage ${sel}`), sel), 8000);
  }
  return !!back;
}

/** The network drops for `ms` and comes back. While offline the page never reloads (BH13-G: a lazy chunk that failed
 * offline used to reload it into the browser's offline page and throw the room away); back online it is the room
 * (a page that missed a chunk may reload once then: Chrome never retries a failed module, see main.ts). */
async function drop(p, ms = DROP_MS) {
  await p.page.evaluate(() => (window.__samePage = true));
  await p.ctx.setOffline(true);
  await wait(ms);
  const stayed = await p.page.evaluate(() => window.__samePage === true).catch(() => false);
  await p.ctx.setOffline(false);
  check(stayed, `${p.name}'s page does not reload while the network is down`);
  const room = await until(() => p.page.evaluate(() => location.pathname.startsWith('/r/') && !!document.querySelector('#game-btn')), 15000);
  check(!!room, `${p.name}'s page is the room again once the network is back`);
}

// ---- Classics ----
const boardSig = (page) =>
  page.evaluate(() => {
    const b = document.querySelector('#game-stage #xox-board');
    if (!b) return null;
    // A cell's name says what is on it (backgammon's checkers are empty discs, only the name counts them).
    return [...b.querySelectorAll('.xox-cell, .dama-cell, .four-cell, .bg-point, .bg-bar, .bg-off')].map((c) => `${c.className.replace(/\b(placed|movable|picked|target|last|flip|from)\b/g, '').replace(/\s+/g, ' ').trim()}|${c.getAttribute('aria-label') ?? ''}|${c.textContent.trim()}`).join(';');
  });
/** A move by whoever may: a free cell, a column, or a movable piece and its first target (backgammon rolls first). */
function move(page, board) {
  return page.evaluate(async (board) => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const q = (s) => document.querySelector(`#game-stage ${s}`);
    if (board === 'reversi') {
      const c = q('.rv-cell.target:not(:disabled)');
      c?.click();
      return !!c;
    }
    if (board === 'xox' || board === 'four') {
      const c = q('.xox-cell:not([class*="mark-"]):not(:disabled), .four-cell:not(:disabled)');
      c?.click();
      return !!c;
    }
    if (board === 'backgammon') {
      const roll = q('#bg-roll:not([hidden]):not(:disabled)');
      if (roll) {
        roll.click();
        await sleep(900);
      }
    }
    for (const from of document.querySelectorAll('#game-stage .movable')) {
      from.click();
      await sleep(150);
      const to = q('.target');
      if (to) {
        to.click();
        return true;
      }
    }
    // Chess promotion chooser, if a pawn reached the last rank.
    const promo = q('.cl-promo button');
    promo?.click();
    return !!promo;
  }, board);
}
/** One ply by whichever of the two has the turn; true when one of them moved. */
async function ply(alex, sam, board) {
  for (let i = 0; i < 20; i++) {
    for (const p of [alex, sam]) if (await move(p.page, board)) return true;
    await wait(300);
  }
  return false;
}

async function classics(browser, board) {
  const room = 'gp' + Math.random().toString(36).slice(2, 8);
  const alex = await person(browser, room, 'Alex', 'wizard');
  const sam = await person(browser, room, 'Sam', 'pirate');
  await run(alex.page, 'games.open.classics');
  await until(() => alex.page.evaluate(() => !!document.querySelector('#game-stage #cl-shelf-open, #game-stage .cl-picker')));
  if (!(await alex.page.evaluate((b) => !!document.querySelector(`#game-stage .cl-box[data-board="${b}"].on`), board))) {
    if (!(await alex.page.evaluate(() => !!document.querySelector('#game-stage .cl-picker:not([hidden]) .cl-box')))) {
      await alex.page.evaluate(() => document.querySelector('#cl-shelf-open')?.click());
      await wait(300);
    }
    // CI13: the boxes stay disabled until the table's state gives me my seat (a click before it did nothing).
    await until(() => alex.page.evaluate((b) => !!document.querySelector(`#game-stage .cl-box[data-board="${b}"]:not(:disabled)`), board));
    await alex.page.evaluate((b) => document.querySelector(`#game-stage .cl-box[data-board="${b}"]`)?.click(), board);
  }
  await until(() => alex.page.evaluate((b) => document.querySelector('#game-stage .xox-page')?.dataset.board === b, board));
  check(await join(sam), `${board}: Sam gets the invite card`);
  const seated = await until(() => alex.page.evaluate(() => /Sam/.test(document.querySelector('#game-stage .xox-page')?.textContent ?? '')));
  check(!!seated, `${board}: Sam takes the other seat`);
  const onSam = await until(() => sam.page.evaluate((b) => document.querySelector('#game-stage .xox-page')?.dataset.board === b && !!document.querySelector('#game-stage #xox-board'), board));
  check(!!onSam, `${board}: Sam sees the same board`);

  let plies = 0;
  for (let i = 0; i < 4; i++) if (await ply(alex, sam, board)) plies++;
  await wait(600);
  check(plies >= 3, `${board}: the two play turns (${plies} of 4 plies)`);
  const samBefore = await boardSig(sam.page);
  const alexBefore = await boardSig(alex.page);

  // Sam reloads mid-game.
  await sam.page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
  check(await backAtTable(sam, '#xox-board'), `${board}: after a reload Sam is back at the table`);
  const samAfter = await until(async () => {
    const s = await boardSig(sam.page);
    return s === samBefore ? s : null;
  });
  check(!!samAfter, `${board}: … with the same board`);
  check(/Alex/.test(await sam.page.evaluate(() => document.querySelector('#game-stage .xox-page')?.textContent ?? '')) && /Sam/.test(await alex.page.evaluate(() => document.querySelector('#game-stage .xox-page')?.textContent ?? '')), `${board}: … both still seated`);
  check((await boardSig(alex.page)) === alexBefore, `${board}: Alex's board did not change while Sam reloaded`);

  // Sam's network drops for a moment; the table carries on.
  await drop(sam);
  await wait(3000);
  const a0 = await boardSig(alex.page);
  const s0 = await boardSig(sam.page);
  const moved = (await ply(alex, sam, board)) && (await ply(alex, sam, board));
  const both = await until(async () => (await boardSig(alex.page)) !== a0 && (await boardSig(sam.page)) !== s0, 10000);
  const state = async (p) => p.page.evaluate(() => ({ status: document.querySelector('#game-stage .xox-status, #game-stage .mt-status, #game-stage [role=status]')?.textContent?.trim().slice(0, 60), movable: document.querySelectorAll('#game-stage .movable').length, turn: document.querySelector('#game-stage .xox-page')?.dataset.turn }));
  check(moved && !!both, `${board}: after an ${DROP_MS / 1000} s network drop the game goes on and both see the moves`, JSON.stringify({ moved, a: await state(alex), s: await state(sam) }));
  const errs = [...alex.errors, ...sam.errors];
  check(!errs.length, `${board}: no page errors`, errs.slice(0, 2).join(' | '));
  // Night 17 Dec 2026 (board gd1): Sam leaves; on his turn Alex reads that he isn't at the table, never "Sam is thinking…".
  await sam.ctx.close();
  const away = await until(async () => {
    await move(alex.page, board);
    const s = await alex.page.evaluate(() => document.getElementById('xox-status')?.textContent ?? '');
    return /isn’t at the table/.test(s) ? s : null;
  }, 15000);
  check(!!away, `${board}: Sam gone, on his turn Alex reads "Sam isn’t at the table…"`, await alex.page.evaluate(() => document.getElementById('xox-status')?.textContent ?? 'no status'));
  await alex.ctx.close();
}

// ---- Sea Battle ----
async function sea(browser) {
  const room = 'gp' + Math.random().toString(36).slice(2, 8);
  const alex = await person(browser, room, 'Alex', 'wizard');
  const sam = await person(browser, room, 'Sam', 'pirate');
  await run(alex.page, 'games.open.sea');
  await until(() => alex.page.evaluate(() => !!document.querySelector('#game-stage .sea')));
  check(await join(sam), 'sea: Sam gets the invite card');
  const fleet = (p) => p.page.evaluate(() => [...document.querySelectorAll('#game-stage .sea-mine .sea-cell.ship')].map((c) => c.dataset.cell ?? c.getAttribute('aria-label')).join(','));
  check(!!(await until(async () => (await fleet(sam)).split(',').length === 17)), 'sea: Sam sees his own fleet');
  for (const p of [alex, sam]) await p.page.evaluate(() => document.querySelector('#game-stage .sea-ready-btn:not(:disabled)')?.click());
  const battle = await until(() => alex.page.evaluate(() => document.querySelector('#game-stage .sea')?.dataset.phase === 'play'), 10000);
  check(!!battle, 'sea: both ready, the battle starts');
  /** A shot by whoever has the turn, at their first untouched cell of the other sea. */
  const shoot = async () => {
    for (let i = 0; i < 20; i++) {
      for (const p of [alex, sam]) {
        const shot = await p.page.evaluate(() => {
          const sea = document.querySelector('#game-stage .sea');
          const theirs = sea?.querySelector('.sea-theirs');
          if (!theirs || !theirs.classList.contains('aim')) return false;
          const c = [...theirs.querySelectorAll('.sea-cell:not(.miss):not(.hit):not(.sunk):not(:disabled)')][0];
          c?.click();
          return !!c;
        });
        if (shot) return true;
      }
      await wait(300);
    }
    return false;
  };
  const marks = (p) => p.page.evaluate(() => document.querySelectorAll('#game-stage .sea-cell.miss, #game-stage .sea-cell.hit, #game-stage .sea-cell.sunk').length);
  let shots = 0;
  for (let i = 0; i < 3; i++) if (await shoot()) (shots++, await wait(500));
  check(shots >= 2, `sea: the two take shots (${shots} of 3)`);
  // GMP: a watcher sees both fleets live; Alex still sees only his own.
  const robin = await watcher(browser, room, '.sea');
  const seen = (p) => p.page.evaluate(() => [...document.querySelectorAll('#game-stage .sea-grid')].map((g) => g.querySelectorAll('.sea-cell.ship').length));
  const robinSeas = await until(async () => { const n = await seen(robin); return n.length === 2 && n.every((x) => x >= 15) ? n : null; });
  check(!!robinSeas, 'sea: Robin (watching) sees both fleets live', JSON.stringify(await seen(robin)));
  const robinState = await labJson(robin.page, 'seaBattle.state');
  check(robinState.seat === -1 && robinState.seasWithShips === 2, "sea: the lab hook says Robin watches and both seas show ships", JSON.stringify(robinState));
  const alexState = await labJson(alex.page, 'seaBattle.state');
  check(alexState.seasWithShips === 1 && alexState.watchers.includes('Robin'), "sea: Alex gets only his own fleet and sees Robin watching", JSON.stringify(alexState));
  const robinView = await robin.page.evaluate(() => document.querySelector('#game-stage .sea')?.dataset.view);
  check(robinView === (robinState.turn === 0 ? 'theirs' : 'mine'), "sea: Robin's phone shows the sea being shot at", `turn ${robinState.turn}, view ${robinView}`);
  const seaFit = await look(robin, 'sea-watcher-360x640');
  check(!seaFit.length, 'sea: the watcher view fits a 360×640 phone', seaFit.join('; '));
  await look(alex, 'sea-player-laptop');
  await robin.ctx.close();
  const fleetBefore = await fleet(sam);
  const marksBefore = await marks(sam);
  await sam.page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
  check(await backAtTable(sam, '.sea'), 'sea: after a reload Sam is back at the table');
  check(!!(await until(async () => (await fleet(sam)) === fleetBefore && (await marks(sam)) === marksBefore)), 'sea: … with his own fleet and every shot as it was', `${(await fleet(sam)).slice(0, 40)} / ${await marks(sam)} vs ${marksBefore}`);
  await drop(sam);
  await wait(3000);
  const a0 = await marks(alex);
  const s0 = await marks(sam);
  const shot = await shoot();
  check(shot && !!(await until(async () => (await marks(alex)) > a0 && (await marks(sam)) > s0, 10000)), `sea: after an ${DROP_MS / 1000} s network drop a shot reaches both seas`);
  const errs = [...alex.errors, ...sam.errors];
  check(!errs.length, 'sea: no page errors', errs.slice(0, 2).join(' | '));
  await alex.ctx.close();
  await sam.ctx.close();
}

// ---- Five Frames Duel ----
async function duel(browser) {
  const room = 'gp' + Math.random().toString(36).slice(2, 8);
  const alex = await person(browser, room, 'Alex', 'wizard');
  const sam = await person(browser, room, 'Sam', 'pirate');
  await run(alex.page, 'games.open.duel');
  await until(() => alex.page.evaluate(() => !!document.querySelector('#game-stage .duel')));
  check(await join(sam), 'duel: Sam gets the invite card');
  for (let i = 0; i < 20; i++) {
    for (const p of [alex, sam]) await p.page.evaluate(() => document.querySelector('#game-stage .duel-ready.primary')?.click());
    if (await alex.page.evaluate(() => document.querySelector('#game-stage .duel')?.dataset.phase === 'play')) break;
    await wait(400);
  }
  const race = await until(() => sam.page.evaluate(() => document.querySelector('#game-stage .duel')?.dataset.phase === 'play'), 10000);
  check(!!race, 'duel: both ready, the race starts');
  /** Types a word on the letter tray and presses Enter. */
  const type = (p, word) => p.page.evaluate((w) => {
    for (const k of [...Array.from(w), 'Enter']) document.querySelector(`#game-stage .ff-key[data-key="${k}"]`)?.click();
  }, word);
  const myRows = (p) => p.page.evaluate(() => [...document.querySelectorAll('#game-stage .duel-board .ff-row.done')].map((r) => r.textContent.replace(/\d/g, '')).join(','));
  const theirRows = (p) => p.page.evaluate(() => [...document.querySelectorAll('#game-stage .duel-mini:not([hidden]) .duel-mini-row')].filter((r) => r.querySelector('.hit, .near, .miss')).length);
  // One word at a time: the typed letters clear when the server counts the guess.
  const count = async (p) => (await myRows(p)).split(',').filter(Boolean).length;
  for (const w of ['slate', 'pious']) {
    const n = await count(sam);
    await type(sam, w);
    await until(async () => (await count(sam)) > n, 5000);
  }
  check(!!(await until(async () => (await theirRows(alex)) === 2)), "duel: Alex sees two rows of Sam's marks");
  check(!(await alex.page.evaluate(() => /SLATE|PIOUS/i.test(document.querySelector('#game-stage .duel-mini')?.parentElement?.textContent ?? ''))), "duel: … without Sam's letters");
  // GMP: a watcher sees both boards with their letters live; the players still see only marks.
  const robin = await watcher(browser, room, '.duel');
  const letters = (p) => p.page.evaluate(() => document.querySelector('#game-stage .duel')?.textContent ?? '');
  check(!!(await until(async () => /slate/i.test(await letters(robin)) && /pious/i.test(await letters(robin)))), "duel: Robin (watching) sees Sam's words live");
  const duelState = await labJson(robin.page, 'duel.state');
  check(duelState.seat === -1 && duelState.boardsWithLetters >= 1, 'duel: the lab hook says Robin watches and sees letters', JSON.stringify(duelState));
  const duelAlex = await labJson(alex.page, 'duel.state');
  check(duelAlex.boardsWithLetters === 0 && duelAlex.watchers.includes('Robin'), "duel: Alex gets no one's letters and sees Robin watching", JSON.stringify(duelAlex));
  const cell = await robin.page.evaluate(() => { const c = document.querySelector('#game-stage .duel-mark.hit, #game-stage .duel-mark.near, #game-stage .duel-mark.miss'); const r = c?.getBoundingClientRect(); return r ? { h: r.height, font: parseFloat(getComputedStyle(c).fontSize), text: c.textContent } : null; });
  check(!!cell && cell.h >= 20 && cell.font >= 12 && !!cell.text, "duel: on Robin's phone the letters are readable on the boards", JSON.stringify(cell));
  const score = await robin.page.evaluate(() => { const e = document.querySelector('#game-stage .duel-score'); return e ? { cut: e.scrollWidth > e.clientWidth + 1, text: e.textContent } : null; });
  check(!!score && !score.cut, "duel: on Robin's phone the score is whole", JSON.stringify(score));
  const duelFit = await look(robin, 'duel-watcher-360x640');
  check(!duelFit.length, 'duel: the watcher view fits a 360×640 phone', duelFit.join('; '));
  await robin.ctx.close();
  const before = await myRows(sam);
  await sam.page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
  check(await backAtTable(sam, '.duel'), 'duel: after a reload Sam is back at the table');
  check(!!(await until(async () => (await myRows(sam)) === before && before.length > 0)), '… with his two words on his board', `${await myRows(sam)} vs ${before}`);
  await drop(sam);
  await wait(3000);
  await type(sam, 'mound');
  check(!!(await until(async () => (await theirRows(alex)) === 3, 10000)), `duel: after an ${DROP_MS / 1000} s network drop a guess reaches the other board`);
  const errs = [...alex.errors, ...sam.errors];
  check(!errs.length, 'duel: no page errors', errs.slice(0, 2).join(' | '));
  await alex.ctx.close();
  await sam.ctx.close();
}

// ---- Last Heart ----
async function poker(browser) {
  const room = 'gp' + Math.random().toString(36).slice(2, 8);
  const alex = await person(browser, room, 'Alex', 'wizard');
  const sam = await person(browser, room, 'Sam', 'pirate');
  await run(alex.page, 'games.open.poker');
  await until(() => alex.page.evaluate(() => !!document.querySelector('#game-stage .pk')));
  check(await join(sam), 'poker: Sam gets the invite card');
  check(!!(await until(() => alex.page.evaluate(() => document.querySelectorAll('#game-stage .pk-lobby .lobby-player:not(.lobby-free)').length >= 2))), 'poker: both are seated in the lobby');
  await until(() => alex.page.evaluate(() => {
    const b = [...document.querySelectorAll('#game-stage .pk-lobby .btn.primary')].find((b) => !b.disabled);
    b?.click();
    return !!b;
  }));
  const dealt = await until(() => sam.page.evaluate(() => document.querySelectorAll('#game-stage .pk-hand .pk-card').length === 2), 10000);
  check(!!dealt, 'poker: the host deals, Sam sees his two cards');
  const hand = (p) => p.page.evaluate(() => [...document.querySelectorAll('#game-stage .pk-hand .pk-card')].map((c) => c.textContent.trim()).join(' '));
  /** Check or call by whoever is to act. */
  const act = async () => {
    for (let i = 0; i < 30; i++) {
      for (const p of [alex, sam]) {
        const done = await p.page.evaluate(() => {
          const b = document.querySelector('#game-stage .pk-actions .btn.primary:not(:disabled)');
          b?.click();
          return !!b;
        });
        if (done) return true;
      }
      await wait(300);
    }
    return false;
  };
  check(await act(), 'poker: the first player acts');
  const samCards = await hand(sam);
  await sam.page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
  check(await backAtTable(sam, '.pk'), 'poker: after a reload Sam is back at the table');
  check(!!(await until(async () => (await hand(sam)) === samCards, 10000)), 'poker: … with the same two cards', `${await hand(sam)} vs ${samCards}`);
  check(await act(), 'poker: the hand goes on after the reload');
  await drop(sam);
  await wait(3000);
  // What the table shows: street, pot, the shared cards and whose turn it is (it changes with every action).
  const feed = (p) => p.page.evaluate(() => ['.pk-street', '.pk-pot', '.pk-board', '.pk-status-text'].map((s) => document.querySelector(`#game-stage ${s}`)?.textContent ?? '').join('|'));
  const f0 = await feed(sam);
  const acted = await act();
  check(acted && !!(await until(async () => (await feed(sam)) !== f0, 10000)), `poker: after an ${DROP_MS / 1000} s network drop the table goes on and Sam sees it`);
  const errs = [...alex.errors, ...sam.errors];
  check(!errs.length, 'poker: no page errors', errs.slice(0, 2).join(' | '));
  await alex.ctx.close();
  await sam.ctx.close();
}

// ---- Quiz / Draw & Guess: a short drop keeps Sam in the running game ----
async function points(browser, kind) {
  const room = 'gp' + Math.random().toString(36).slice(2, 8);
  const alex = await person(browser, room, 'Alex', 'wizard');
  const sam = await person(browser, room, 'Sam', 'pirate');
  await run(alex.page, `games.open.${kind}`);
  check(await join(sam), `${kind}: Sam gets the invite card`);
  await until(() => alex.page.evaluate(() => document.querySelectorAll('#game-stage .draw-player').length >= 2));
  for (const p of [alex, sam]) await p.page.evaluate(() => [...document.querySelectorAll('#game-stage .btn.primary')].find((b) => !b.disabled && b.offsetWidth)?.click());
  const going = await until(() => alex.page.evaluate(() => !document.querySelector('#game-stage .draw-page')?.classList.contains('draw-lobby')));
  check(!!going, `${kind}: the game starts`);
  await drop(sam);
  const still = await until(() => sam.page.evaluate(() => !document.querySelector('#game-stage .draw-page')?.classList.contains('draw-lobby') && document.querySelectorAll('#game-stage .draw-player:not(.away)').length >= 2), 15000);
  const seen = await alex.page.evaluate(() => ({ lobby: document.querySelector('#game-stage .draw-page')?.classList.contains('draw-lobby'), away: document.querySelectorAll('#game-stage .draw-player.away').length }));
  check(!!still && !seen.lobby && seen.away === 0, `${kind}: after an ${DROP_MS / 1000} s network drop Sam is back in the running game, nobody away`, JSON.stringify(seen));
  const errs = [...alex.errors, ...sam.errors];
  check(!errs.length, `${kind}: no page errors`, errs.slice(0, 2).join(' | '));
  await alex.ctx.close();
  await sam.ctx.close();
}

/** A lazy chunk asked for while offline (the "?" shortcuts card): no reload; back online it loads on the next press. */
async function offlineChunk(browser) {
  const room = 'gp' + Math.random().toString(36).slice(2, 8);
  const p = await person(browser, room, 'Robin', 'wizard');
  await p.page.evaluate(() => (window.__samePage = true));
  await p.page.evaluate(() => document.activeElement?.blur());
  await p.ctx.setOffline(true);
  await p.page.keyboard.press('?');
  // wait-ok: the check is that nothing reloads for a while (no state to wait for).
  await wait(2500);
  check(await p.page.evaluate(() => window.__samePage === true).catch(() => false), 'offline chunk: the page does not reload while offline');
  await p.ctx.setOffline(false);
  // wait-ok: back online, still no reload by itself for a while.
  await wait(3000);
  // Card GR1: in a room it never reloads by itself. Chrome keeps the failed import, so back online the "Moviemigo was
  // updated · ↻ Refresh" note shows; its tap reloads once. (A browser that loads the chunk again needs no reload.)
  const note = await until(() => p.page.evaluate(() => !!document.getElementById('update-note')), 6000);
  if (note) {
    check(await p.page.evaluate(() => window.__samePage === true).catch(() => false), 'offline chunk: back online, the note shows and the page has not reloaded by itself');
    // CI5 (flake: "the shortcuts card opens" failed once): the click resolves before the reload starts, so the wait
    // below found the old page's #game-btn and "?" was pressed on a page about to go. Wait for the new page's load.
    await Promise.all([p.page.waitForEvent('load', { timeout: 20000 }).catch(() => {}), p.page.click('#update-note button')]);
  }
  // The room's keys work once I'm in (room.ts `firstJoined`).
  await p.page.waitForFunction(() => !!document.querySelector('#game-btn') && document.documentElement.dataset.swmJoined === '1', null, { timeout: 20000 }).catch(() => {});
  if (!(await p.page.evaluate(() => !!document.querySelector('.shortcuts-dialog')))) {
    await p.page.evaluate(() => document.activeElement?.blur());
    await p.page.keyboard.press('?');
  }
  check(!!(await until(() => p.page.evaluate(() => !!document.querySelector('.shortcuts-dialog')))), 'offline chunk: back online (after at most one tapped reload), the shortcuts card opens');
  check(!p.errors.length, 'offline chunk: no page errors', p.errors.slice(0, 2).join(' | '));
  await p.ctx.close();
}

(async () => {
  const browser = await chromium.launch();
  if (!process.env.BOARDS && !process.env.TABLES || process.env.OFFLINE_CHUNK) await offlineChunk(browser);
  for (const board of BOARDS) await classics(browser, board);
  if (TABLES.includes('sea')) await sea(browser);
  if (TABLES.includes('duel')) await duel(browser);
  if (TABLES.includes('poker')) await poker(browser);
  for (const kind of ['quiz', 'draw']) if (TABLES.includes(kind)) await points(browser, kind);
  await browser.close();
  if (fails) console.log(`\n✗ ${fails} check(s) failed:\n  ${problems.join('\n  ')}`);
  else console.log('\n✓ Games pair harness passed');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
