// Games quality sweep (card BHG, Game Studio): every game in the room's games stage, on a computer (1366 × 768,
// 1920 × 1080) and a phone (iPhone 13, Pixel 7), in English and Turkish. For each one it checks the owner's rules:
// no scrollbar inside the game (only lists that grow without end may scroll), no text under 13 px, nothing cut off
// (every visible control inside the game's window and the screen), and the room page itself never scrolls.
// Screenshots go to SHOTS (default: a temp folder) for a human look.
//
//   npm run dev (its server has the lab flag), then: node scripts/harness/games-sweep/run.cjs [site]
//   GAMES=chess,quiz SIZES=laptop LANGS=en narrows the run; FRIENDS=3 adds the Test Lab's fake friends to the room;
//   PROBE='<js expression>' prints its value on every page; HTTP=1 starts the tab on the HTTP fallback (CI13).
//   Card GW: on computers every game is also shrunk to its smallest and grown to its largest window (and has no ⛶:
//   W1); GW_LANGS=tr runs those passes in Turkish only, GW_LANGS=none skips them.
//   SB5: CI's Ubuntu draws system-ui with DejaVu Sans (much wider than Inter / Segoe UI); to see what CI sees, run with
//   FONTCONFIG_FILE=scripts/harness/games-sweep/ci-fonts.conf.
const { chromium, devices } = require('playwright');
const { fakeYouTube } = require('../fake-youtube.cjs');
const fs = require('fs');
const path = require('path');
const os = require('os');

const SITE = process.argv[2] || 'http://localhost:5173';
const SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'games-sweep-'));
const pick = (env, all) => (process.env[env] ? process.env[env].split(',') : all);

const SIZES = {
  laptop: { viewport: { width: 1366, height: 768 } },
  desktop: { viewport: { width: 1920, height: 1080 } },
  // GL2: a 1440 laptop and a 2560 monitor (run when named: SIZES=wide,qhd).
  wide: { viewport: { width: 1440, height: 900 } },
  qhd: { viewport: { width: 2560, height: 1440 } },
  // GL4: a small browser window with the side panel (the owner's hand test: Quiz answers broke inside words; 800 px is
  // already the narrow layout here).
  win1000: { viewport: { width: 1000, height: 680 } },
  iphone: devices['iPhone 13'],
  pixel: devices['Pixel 7'],
  // PH2: the smallest phone the Games tab is built for, 360 × 640 (the game gets about 360 × 254 under the video).
  small: devices['Galaxy S5'],
  // GPH1: the same phones sideways (a game on a phone is played upright and sideways).
  iphoneSide: devices['iPhone 13 landscape'],
  smallSide: devices['Galaxy S5 landscape'],
  // A sideways tablet (an iPad Air, 1180 × 820): the game sits in the video's place, beside the side panel.
  tabland: { ...devices['iPad Pro 11 landscape'], viewport: { width: 1180, height: 820 } },
  // LH3: an upright tablet (820 × 1180): a table in the video's place gets a very short, wide box (≈ 714 × 349).
  tabup: { ...devices['iPad Pro 11'], viewport: { width: 820, height: 1180 } },
  // GL4 (ROOM1's note): the smaller upright tablet (an iPad mini, 768 × 1024): its video's place is lower again.
  tabup768: { ...devices['iPad Pro 11'], viewport: { width: 768, height: 1024 } },
};
// A table kind and, for the Classics, the board to put on it.
const GAMES = {
  picker: { table: 'classics', picker: true },
  xox: { table: 'classics', board: 'xox' },
  four: { table: 'classics', board: 'four' },
  dama: { table: 'classics', board: 'dama' },
  chess: { table: 'classics', board: 'chess' },
  backgammon: { table: 'classics', board: 'backgammon' },
  reversi: { table: 'classics', board: 'reversi' },
  // PH2: a board in play against Stub (Easy), where its squares and points can be tapped.
  chessPlay: { table: 'classics', board: 'chess', bot: true },
  backgammonPlay: { table: 'classics', board: 'backgammon', bot: true },
  // QA4 sweep (QA-3, QA-4): Tic-tac-toe and Four in a Row opened as tables of their own (the games hall's cards), the
  // same board page as the Classics' but sized by their own catalog entries.
  xoxTable: { table: 'xox' },
  fourTable: { table: 'four' },
  draw: { table: 'draw' },
  quiz: { table: 'quiz' },
  poker: { table: 'poker' },
  sea: { table: 'sea' },
  // Sea Battle in battle: Stub sits, I'm ready, both seas show.
  seaPlay: { table: 'sea', play: true },
  // ⚔️ Five Frames Duel: waiting alone, then racing with Sam (a socket from this script) on the board and the tray.
  duel: { table: 'duel' },
  duelPlay: { table: 'duel', race: true },
  // GL1: the Duel just won (Test Lab `duel.win`): my solved board, the result line and the next-game buttons.
  duelOver: { table: 'duel', race: true, win: true },
  // GMP b: the Duel with six players (me and five from this script), the others' boards in a grid / chips.
  duelSix: { table: 'duel', race: true, extra: 4 },
  // GMP b: Sea Battle with six players (me and five from this script); I aim at the sea chips.
  seaSix: { table: 'sea', crew: 5 },
  // PH2: the running tables (the lab's fake friend sits, I press Start; Draw & Guess: I pick a word and draw).
  quizPlay: { table: 'quiz', start: true },
  // QZ7: the bank's longest questions of the page's language (Test Lab `quiz.long`): each question and its reveal, the
  // longest question, the longest answers, the longest two-answer one and the longest number question, then the podium.
  quizLong: { table: 'quiz', start: true, long: true },
  // GL3: 15 players in the Quiz list, me 15th (Test Lab `quiz.crowd`): the top rows, "…", then "15." and my row.
  quizCrowd: { table: 'quiz', start: true, crowd: true },
  drawPlay: { table: 'draw', start: true, pick: true },
  pokerPlay: { table: 'poker', start: true },
  // LH2: Last Heart with six players (me and five 🤖 friends, Test Lab `poker.compact`), the busiest table.
  pokerSix: { table: 'poker', six: true },
  snack: { solo: 'snack', whole: true },
  garden: { solo: 'garden' },
  word: { solo: 'word' },
  // 0.9.97.134 (B2): Snack Bar at its busiest: three friends in the room (the 👥 bonus pill), the film "plays" (the
  // rate), every stand at level 30 and billions of coins (the longest numbers). Last, as the friends stay in the room.
  snackBusy: { solo: 'snack', whole: true, busy: true },
  // GL7: something playing in the room ("Now playing" over the video's place takes 42 px: the live 1000 × 680 window
  // the sweep missed) and a second player seated: placing, then the battle against Stub. Computers only; last, as the
  // video stays in the room. Test Lab `sea.layout` checks the board takes the height with the buttons beside it.
  seaFilm: { table: 'sea', film: true, mate: true },
  seaPlayFilm: { table: 'sea', film: true, play: true },
};
// Card GW: each game's smallest and largest free window, read from the catalog (the harness may run on the built site).
const CATALOG = fs.readFileSync(path.join(__dirname, '../../../packages/shared/src/games/catalog.ts'), 'utf8');
/** The catalog entry a game's window follows: a Classics board (or its picker), a table, a side game. */
function catalogEntry(g) {
  const section = (start) => CATALOG.slice(CATALOG.indexOf(start));
  const find = (text, key) => {
    const m = new RegExp(`\\n  ${key}: \\{[^}]*minSize: \\[(\\d+), (\\d+)\\], maxSize: \\[(\\d+), (\\d+)\\]`).exec(text);
    return m ? { min: [+m[1], +m[2]], max: [+m[3], +m[4]] } : null;
  };
  if (g.picker) return find(section('CLASSICS_SIZES'), 'picker');
  if (g.board) return find(section('CLASSICS_SIZES'), g.board);
  if (g.solo) return find(section('SOLO_CATALOG'), g.solo);
  return find(section('GAME_CATALOG'), g.table);
}
// Lists that grow without end and may scroll (the owner's rule allows them).
const MAY_SCROLL = ['.draw-chat', '.draw-guesses', '.chat-list', '.quiz-players', '.sb-upgrades', '.wg-album-page', '.wg-decor-list', '#game-stage.in-tab .pk-seats', '.htp'];

let fails = 0;
const problems = [];
const check = (ok, label, extra = '') => {
  if (!ok) {
    fails++;
    problems.push(`${label}${extra ? ` → ${extra}` : ''}`);
  }
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && extra ? ` → ${extra}` : ''}`);
  // In CI each failure is also an annotation on the check (readable without the whole log).
  if (!ok && process.env.GITHUB_ACTIONS) console.log(`::error title=${path.basename(__dirname)}::${label}${extra ? ` → ${extra}` : ''}`.replace(/\r?\n/g, ' '));
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** QZ7: until the game window stops changing (its scale and its layout the same over three looks). */
const settle = (page) =>
  page
    .waitForFunction(() => {
      const stage = document.querySelector('#game-stage');
      const body = stage?.querySelector('.game-stage-body');
      if (!body) return false;
      const sig = `${stage.style.getPropertyValue('--fit')}|${body.scrollHeight}|${[...body.querySelectorAll('button, h3, li')].map((e) => Math.round(e.getBoundingClientRect().top)).join(',')}`;
      window.__qz7 = window.__qz7?.sig === sig ? { sig, n: window.__qz7.n + 1 } : { sig, n: 0 };
      return window.__qz7.n >= 2;
    }, null, { timeout: 3000, polling: 120 })
    .catch(() => {});

/** Measures the open game: inner scrollbars, small text, cut-off controls, page scroll. */
function measure({ mayScroll, minTarget, whole }) {
  const stage = document.querySelector('#game-stage');
  if (!stage || stage.hidden) return { missing: true };
  const box = stage.getBoundingClientRect();
  const vw = innerWidth;
  const vh = innerHeight;
  const name = (el) => (el.id ? `#${el.id}` : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : el.tagName.toLowerCase());
  const visible = (el) => {
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const scrollers = [];
  const small = [];
  const cut = [];
  for (const el of stage.querySelectorAll('*')) {
    if (!visible(el)) continue;
    if (el.closest('[aria-hidden="true"], svg')) continue;
    const s = getComputedStyle(el);
    const scrollsY = /(auto|scroll)/.test(s.overflowY) && el.scrollHeight > el.clientHeight + 2;
    const scrollsX = /(auto|scroll)/.test(s.overflowX) && el.scrollWidth > el.clientWidth + 2;
    if ((scrollsY || scrollsX) && !mayScroll.some((sel) => el.closest(sel))) scrollers.push(`${name(el)} ${scrollsY ? `${el.scrollHeight}>${el.clientHeight}` : `w${el.scrollWidth}>${el.clientWidth}`}`);
    const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 0);
    // The size on screen: a game scaled down to fit (transform: scale) shows its text smaller than its font-size.
    // Measured on the nearest box at least 100 px wide: a narrow span's offsetWidth is rounded to whole pixels, which
    // made a 13 px seed count read as 11.7 px.
    let ref = el;
    while (ref.parentElement && ref !== stage && ref.offsetWidth < 100) ref = ref.parentElement;
    const shown = parseFloat(s.fontSize) * (ref.offsetWidth > 0 ? ref.getBoundingClientRect().width / ref.offsetWidth : 1);
    if (own && shown < 12.8 && !el.closest('.dama-board, .chess-board, .bg-board, .xox-board, .sea-grid')) small.push(`${name(el)} ${shown.toFixed(1)}px "${el.textContent.trim().slice(0, 18)}"`);
    if (/^(BUTTON|INPUT|SELECT|TEXTAREA|A)$/.test(el.tagName) || own) {
      const r = el.getBoundingClientRect();
      // Clipped by a scrolling ancestor is fine (it can be scrolled to); clipped by the game's window or the screen is not.
      let clipped = r.left < box.left - 1 || r.right > box.right + 1 || r.top < box.top - 1 || r.bottom > box.bottom + 1 || r.right > vw + 1 || r.bottom > vh + 1 || r.left < -1 || r.top < -1;
      if (clipped) {
        for (let p = el.parentElement; p && p !== stage; p = p.parentElement) {
          const ps = getComputedStyle(p);
          if (/(auto|scroll)/.test(ps.overflowY + ps.overflowX)) clipped = false;
        }
      }
      if (clipped) cut.push(`${name(el)} [${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}×${Math.round(r.height)}] "${el.textContent.trim().slice(0, 18)}"`);
    }
  }
  // A board is the game: it must be there and take a fair share of the window (a CSS slip once made it 0 wide).
  let board = '';
  const boards = [...stage.querySelectorAll('.dama-board, .bg-board, .xox-board, .four-board, .sea-grid')];
  // A phone shows one Sea Battle sea at a time: measure the one on screen.
  const b = boards.find((x) => x.getBoundingClientRect().width > 0) ?? boards[0];
  // Classics' picker shows no board at all (CL2): nothing to measure there.
  if (b && !b.closest('[hidden]')) {
    const r = b.getBoundingClientRect();
    // A sideways phone's window is wide and low: the board is fair when it takes most of the height there.
    const room = Math.min(box.width, box.height);
    if (r.width < Math.min(260, room * 0.55) || r.height < Math.min(150, box.height * 0.55)) board = `${name(b)} ${Math.round(r.width)}×${Math.round(r.height)} in ${Math.round(box.width)}×${Math.round(box.height)}`;
  }
  // CL2: the board is the hero: no other block of the table is bigger, and nothing stands beside it as a column
  // (the old layout had seats, status and settings in a column left of a small board).
  let hero = '';
  const tableBox = stage.querySelector('.mt-table');
  if (b && tableBox && !tableBox.hidden) {
    const br = b.getBoundingClientRect();
    // BG1: in a wide video place (16 : 10 or wider: an upright tablet's, a computer's) the column beside the board is
    // the intended layout (card PROP: board on the left at the full height, the bar, players and buttons beside it).
    const tr = tableBox.getBoundingClientRect();
    const sideBySide = stage.dataset.place === 'stage' && tr.width / tr.height >= 1.6;
    for (const part of tableBox.children) {
      if (!visible(part) || part.contains(b) || part.matches('.mt-watch-pop')) continue;
      const r = part.getBoundingClientRect();
      if (r.width * r.height > br.width * br.height) hero += `${name(part)} is bigger than the board; `;
      const overlap = Math.min(r.bottom, br.bottom) - Math.max(r.top, br.top);
      const beside = r.right <= br.left + 2 || r.left >= br.right - 2;
      if (!sideBySide && beside && overlap > br.height * 0.3 && r.height > 60) hero += `${name(part)} stands beside the board; `;
    }
  }
  // CL2: a Draw & Guess / Quiz lobby is one card: no players column beside it.
  const lobby = stage.querySelector('.draw-page.draw-lobby');
  if (lobby) {
    const side = lobby.querySelector('.draw-side');
    if (side && visible(side)) hero += 'the lobby has a column beside its card; ';
    if (!lobby.querySelector('.lobby-players')) hero += 'the lobby shows no players row; ';
  }
  // GP2: every control is big enough to hit: 44 px on a phone (Apple / Material), 24 px elsewhere (WCAG 2.2 AA).
  // A board cell counts too; the smaller side of the box is what a finger has to hit.
  const tiny = [];
  for (const el of stage.querySelectorAll('button, [role="button"], input, select, a[href]')) {
    if (!visible(el) || el.disabled || el.closest('[aria-hidden="true"], [hidden]')) continue;
    const r = el.getBoundingClientRect();
    const side = Math.min(r.width, r.height);
    // The two places a phone's width can't give 44 px: Five Frames' keys (10 a row, like the phone's own keyboard: tall
    // enough, at least 26 wide) and Sea Battle's 10 × 10 cells (the owner's question on how a phone aims is open).
    if (el.matches('.ff-key') && r.height >= minTarget - 0.5 && r.width >= 26) continue;
    if (el.matches('.sea-cell')) continue;
    // PH2 (Planner, 13 Nov 2026): backgammon's 12 points and the bar can't be 44 px wide across a phone; a point counts
    // as a target when it is at least 88 px tall and 22 px wide (like the keys above), and a near miss snaps to a legal
    // point (match.ts `SNAP_PX`).
    if (el.matches('.bg-point') && r.height >= 2 * minTarget - 0.5 && r.width >= 22) continue;
    if (side < minTarget - 0.5) tiny.push(`${name(el)} ${Math.round(r.width)}×${Math.round(r.height)}`);
  }
  // GPH1: every control can be hit: the middle of each one is the control itself, never something drawn over it (the
  // owner's "blocks overlap, taps go wrong": the Duel's other board lay over the letter keys on a phone).
  const covered = [];
  for (const el of stage.querySelectorAll('button, [role="button"], input, select, a[href]')) {
    if (!visible(el) || el.disabled || el.closest('[aria-hidden="true"], [hidden]')) continue;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.right < 0 || r.top > innerHeight || r.left > innerWidth) continue;
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!hit || hit === el || el.contains(hit) || hit.contains(el)) continue;
    // GL5: the Test Lab's own 🐞 button (only with ?debug=1, never a player's) may stand over a game's corner.
    if (hit.closest('.debug-fab')) continue;
    covered.push(`${name(el)} under ${name(hit)}`);
  }
  // 0.9.97.134: a game marked `whole` shows every text whole: nothing clipped into "…" or under its own box's edge.
  const trunc = [];
  let sign = '';
  if (whole) {
    for (const el of stage.querySelectorAll('*')) {
      if (!visible(el) || el.closest('svg, [aria-hidden="true"]') || !el.textContent.trim()) continue;
      const s = getComputedStyle(el);
      if (!/(hidden|clip)/.test(s.overflowX + s.overflowY) || el.matches('button.sb-scene')) continue;
      if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) trunc.push(`${name(el)} "${el.textContent.trim().slice(0, 24)}" ${el.scrollWidth}×${el.scrollHeight} in ${el.clientWidth}×${el.clientHeight}`);
    }
    // Snack Bar: the SNACK BAR sign is whole inside the counter picture.
    const scene = stage.querySelector('.sb-scene');
    const art = stage.querySelector('.sb-scene-art svg [id$="sign"]');
    if (scene && art) {
      const a = scene.getBoundingClientRect();
      const b = art.getBoundingClientRect();
      if (b.left < a.left - 1 || b.top < a.top - 1 || b.right > a.right + 1 || b.bottom > a.bottom + 1) sign = `sign [${Math.round(b.left)},${Math.round(b.top)} – ${Math.round(b.right)},${Math.round(b.bottom)}] in the picture [${Math.round(a.left)},${Math.round(a.top)} – ${Math.round(a.right)},${Math.round(a.bottom)}]`;
    }
  }
  const page = document.scrollingElement;
  return {
    trunc: [...new Set(trunc)].slice(0, 6),
    sign,
    tiny: [...new Set(tiny)],
    tinyCount: tiny.length,
    covered: [...new Set(covered)].slice(0, 6),
    stage: [Math.round(box.width), Math.round(box.height)],
    scrollers: [...new Set(scrollers)].slice(0, 6),
    small: [...new Set(small)].slice(0, 6),
    cut: [...new Set(cut)].slice(0, 6),
    board,
    hero,
    pageScroll: page.scrollHeight > innerHeight + 2 ? `${page.scrollHeight}>${innerHeight}` : '',
  };
}

/**
 * `measure`, asked again a few frames later when it found something. A game that writes a longer number refits before the
 * next paint; a measure in between saw an overflow nobody ever sees (the busy Snack Bar's head going onto two lines,
 * the date sweep of 24 Dec 2026). A real overflow is still there the second time.
 */
async function look(page, options) {
  const first = await page.evaluate(measure, options);
  if (first.missing || !Object.values(first).some((v) => Array.isArray(v) && v !== first.stage && v.length)) return first;
  await page.evaluate(() => new Promise((done) => {
    // wait-ok: a limit, not a wait: a page that draws no frames must not hang the sweep
    setTimeout(done, 2000);
    let left = 4;
    const next = () => (--left ? requestAnimationFrame(next) : done());
    requestAnimationFrame(next);
  }));
  return page.evaluate(measure, options);
}

/** Runs `measure` and reports its findings under `label`. */
async function judge(page, label, phone) {
  const m = await look(page, { mayScroll: MAY_SCROLL, minTarget: phone ? 44 : 24 });
  if (m.missing) return check(false, `${label}: the game window shows`), null;
  check(m.scrollers.length === 0, `${label}: no scrollbar inside (${m.stage.join('×')})`, m.scrollers.join(' | '));
  check(m.small.length === 0, `${label}: no text under 13 px`, m.small.join(' | '));
  check(m.cut.length === 0, `${label}: nothing cut off`, m.cut.join(' | '));
  check(!m.board, `${label}: the board is a fair size`, m.board);
  return m;
}
const stageBox = (page) => page.evaluate(() => {
  const r = document.querySelector('#game-stage').getBoundingClientRect();
  return { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), vw: innerWidth, vh: innerHeight };
});
/**
 * Card GW: the free window shrunk to its smallest and grown to its largest by its corner (never past the catalog's
 * limits, or the screen); and no ⛶ in its head (W1: no game has its own fullscreen any more).
 */
async function windowPasses(page, label, g, phone) {
  const lim = catalogEntry(g);
  const float = await page.evaluate(() => document.querySelector('#game-stage')?.classList.contains('float'));
  if (lim && float) {
    const start = await stageBox(page);
    const drag = async (dx, dy) => {
      const grip = await page.$('#game-stage .game-resize');
      const b = await grip.boundingBox();
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      await page.mouse.down();
      await page.mouse.move(b.x + dx, b.y + dy, { steps: 6 });
      await page.mouse.up();
      await wait(700);
      return stageBox(page);
    };
    const small = await drag(-3000, -3000);
    const screenSmall = start.vw - 16 < lim.min[0] || start.vh - 16 < lim.min[1];
    // GL10: an upright tablet's column can be smaller than that; there the window keeps at least the size it opened with.
    const least = [Math.min(lim.min[0], start.w), Math.min(lim.min[1], start.h)];
    check(screenSmall || (small.w >= least[0] - 2 && small.h >= least[1] - 2), `${label}: the grip stops at the smallest size (${least.join('×')})`, `${small.w}×${small.h}`);
    await judge(page, `${label} at its smallest`, phone);
    const big = await drag(3000, 3000);
    check(big.w <= lim.max[0] + 2 && big.h <= lim.max[1] + 2 && big.x + big.w <= big.vw && big.y + big.h <= big.vh, `${label}: the grip stops at the largest size (${lim.max.join('×')}) or the screen`, `${big.w}×${big.h} at ${big.x},${big.y}`);
    await judge(page, `${label} at its largest`, phone);
    // Back to its own size for the next game (double click on the head).
    await page.evaluate(() => document.querySelector('#game-stage .game-stage-title')?.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })));
    await wait(400);
  }
  // W1 (owner, 10 Nov 2026): no game has its own full screen any more: no ⛶ in any head.
  check(!(await page.$('#game-stage .game-full')), `${label}: no ⛶ in the game's head`);
}

(async () => {
  const browser = await chromium.launch();
  // GPH1: the sideways phones run only when named (SIZES=iphoneSide,smallSide): open, see STATUS.
  for (const size of pick('SIZES', Object.keys(SIZES).filter((k) => !k.endsWith('Side') && k !== 'wide' && k !== 'qhd' && k !== 'win1000' && k !== 'tabup768'))) {
    for (const lang of pick('LANGS', ['en', 'tr'])) {
      const ctx = await browser.newContext({ ...SIZES[size] });
      await ctx.addInitScript((lang) => {
        for (const [k, v] of Object.entries({ lang, name: 'Robin', avatar: 'wizard', 'opt:autoInvite': '0', tipsSeen: '1', 'snackBar:howSeen': '1', 'windowGarden:howSeen': '1', 'fiveFrames:howSeen': '1' })) localStorage.setItem(k, v);
      }, lang);
      // HTTP=1: the tab starts on the HTTP fallback, as one whose WebSocket was once slow to open (CI13: on a busy
      // runner the tab fell back mid-sweep, and the lab's 🤖 friends' own long polls starved the page's).
      if (process.env.HTTP) await ctx.addInitScript(() => sessionStorage.setItem('swm:http', String(Date.now() + 3600_000)));
      // GL7: the film the `film` entries put in the room (a stand-in YouTube player, so it never waits on YouTube).
      await fakeYouTube(ctx, { duration: 3600 });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => problems.push(`${size}/${lang} PAGEERROR ${e.message}`));
      if (process.env.SLOW_CHUNK) await ctx.route(new RegExp(process.env.SLOW_CHUNK), async (r) => { await new Promise((ok) => setTimeout(ok, Number(process.env.SLOW_MS || 3000))); await r.continue(); });
      // CPU=<rate>: a slow CI runner (Chromium's CPU throttling), to reproduce its races.
      if (process.env.CPU) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.CPU) });
      // CI10: the game connections' history, printed when a table does not start (was its socket open?).
      const t0 = Date.now();
      const gameSockets = [];
      page.on('websocket', (ws) => {
        if (!/\/api\/(?!rooms\/)/.test(ws.url())) return;
        const s = { url: ws.url().replace(/^.*\/api\//, ''), open: Date.now() - t0 };
        gameSockets.push(s);
        ws.on('close', () => (s.closed = Date.now() - t0));
      });
      const room = 'gs' + Math.random().toString(36).slice(2, 8);
      await page.goto(`${SITE}/r/${room}?debug=1#back`);
      await page.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 });
      await wait(3500);
      const run = (id, arg) => page.evaluate(([id, arg]) => window.__swmLab.run(id, arg).then((l) => ({ dir: l.dir, text: l.text })), [id, arg]);
      // FRIENDS=n: the Test Lab's fake friends in the room (their names in the tables, the side games' "others").
      for (let i = 0; i < Number(process.env.FRIENDS || 0); i++) await run('friends.add');
      if (process.env.FRIENDS) await wait(1500);
      for (const game of pick('GAMES', Object.keys(GAMES))) {
        const g = GAMES[game];
        const label = `${size}/${lang}/${game}`;
        // QZ7: the longest questions are a phone's worst case; a computer or tablet runs them only when named in GAMES
        // (QZ8: CI's "Quiz's longest questions" step names them at laptop, tabland and tabup).
        if (g.long && !/^(iphone|pixel|small)/.test(size) && !process.env.GAMES) continue;
        const phoneSize = /^(iphone|pixel|small)/.test(size);
        if (g.film && phoneSize) continue;
        if (g.film && !(await page.$('#now-playing:not([hidden])'))) {
          await page.fill('#media-input', 'https://www.youtube.com/watch?v=M7lc1UVf-VE');
          await page.evaluate(() => document.querySelector('#media-form button[value="load"]')?.click());
          const playing = await page.waitForFunction(() => !!document.querySelector('#now-playing:not([hidden])'), null, { timeout: 15000 }).then(() => true, () => false);
          check(playing, `${label}: a film plays in the room ("Now playing" shows)`);
        }
        // GL8: a table opens only when the room answers, so right after the command the window still holds the previous
        // table (which passed the wait below at once, and `sea.layout` then ran before Sea Battle had loaded): mark it,
        // and wait for a new one.
        if (g.table) await page.evaluate(() => document.querySelector('#game-stage .game-fit')?.firstElementChild?.setAttribute('data-sweep-old', ''));
        const opened = await run(`games.open.${g.table ?? g.solo}`);
        if (opened.dir !== 'lab') {
          check(false, `${label}: opens`, opened.text);
          continue;
        }
        // Wait for the game's own content, then put the board on the Classics table.
        await page.waitForFunction(() => {
          const b = document.querySelector('#game-stage .game-stage-body');
          // CLFLASH: a Classics table shows "Setting up the table…" (.mt-loading) until its state comes.
          // GL2: a table's page is `data-pending` (hidden) until its first state.
          return b && !b.querySelector('.game-stage-loading, .mt-loading, .game-fit > [data-sweep-old], .game-fit > [data-pending]') && b.childElementCount > 0;
        }, null, { timeout: 12000 }).catch(() => {});
        await wait(900);
        if (g.picker) {
          // The picker first (CL2): open it again if an earlier board is on the table.
          await page.evaluate(() => {
            const b = document.querySelector('#game-stage #cl-shelf-open');
            if (b && !b.hidden) b.click();
          });
          const alone = await page.waitForFunction(() => !document.querySelector('#game-stage .cl-picker')?.hidden && !!document.querySelector('#game-stage .mt-table')?.hidden, null, { timeout: 6000 }).then(() => true, () => false);
          check(alone, `${label}: the picker shows alone (no board behind it)`);
        }
        if (g.board) {
          const has = await page.evaluate((b) => document.querySelector(`#game-stage .cl-box[data-board="${b}"].on`) !== null, g.board);
          // The picker step before may have left the picker open on a table that already has this board: its box then
          // counts as chosen but the window still shows (and is sized for) the picker. A press on the box closes it.
          const pickerOpen = await page.evaluate(() => document.querySelector('#game-stage .xox-page')?.dataset.board === 'picker');
          let shown = false;
          // A slow runner (CI) may not have drawn the picker 300 ms after "Change game", or a pass before may have left a
          // game in progress ("End this game and change?"): try a few times, waiting for each step instead of a fixed time.
          for (let tries = 0; tries < 4 && !shown; tries++) {
            if (tries === 0 && has && !pickerOpen) { shown = true; break; }
            const onPicker = await page.evaluate(() => document.querySelector('#game-stage .xox-page')?.dataset.board === 'picker');
            if (!onPicker) await page.evaluate(() => document.querySelector('#game-stage #cl-shelf-open')?.click());
            await page.waitForFunction((b) => !!document.querySelector(`#game-stage .cl-box[data-board="${b}"]`)?.offsetParent, g.board, { timeout: 4000 }).catch(() => {});
            await page.evaluate((b) => document.querySelector(`#game-stage .cl-box[data-board="${b}"]`)?.click(), g.board);
            await wait(300);
            await page.evaluate(() => document.querySelector('.dialog-backdrop:not([hidden]) .confirm-dialog .btn.primary')?.click());
            shown = await page.waitForFunction((b) => document.querySelector('#game-stage .xox-page')?.dataset.board === b, g.board, { timeout: 4000 }).then(() => true, () => false);
          }
          if (shown) await wait(600);
          check(shown, `${label}: the ${g.board} board is on the table`);
          if (g.bot) {
            await page.evaluate(() => document.querySelector('#game-stage .cl-bot-level')?.click());
            const playing = await page.waitForFunction(() => !document.querySelector('#game-stage .cl-ref-mascot.wait'), null, { timeout: 8000 }).then(() => true, () => false);
            check(playing, `${label}: the game against Stub starts`);
            await wait(1200);
          }
        }
        if (g.play) {
          // Stub's seat and the Ready button come a moment later on a slow runner (CI once ran out of a 10 s wait):
          // ask for Stub again every few seconds (a taken seat just refuses it) and press Ready until the battle starts.
          // Sea Battle's lab commands exist once its code has loaded (late on a slow runner, where `run` used to throw
          // "no command sea.bot" out of this loop): wait for the command, and let a refused try fall to the next one.
          // CI10 (25 Nov, 45694873279: failed after 36 s, cause unknown): first wait for my seat at the table (the
          // command is refused before it, and `send` drops a message while the table's socket is not open), then try
          // until one deadline; a failure prints every try's answer, the table's state and its sockets.
          const seaState = () => page.evaluate(() => window.__swmLab.run('seaBattle.state').then((r) => r.text, (e) => `error: ${e}`));
          await page.waitForFunction(() => window.__swmLab?.list?.().some((c) => c.id === 'sea.bot'), null, { timeout: 15000 }).catch(() => {});
          const end = Date.now() + 30000;
          while (Date.now() < end && !/"seat":\s*\d/.test(await seaState())) await wait(200);
          let playing = false;
          const tries = [];
          while (!playing && Date.now() < end) {
            tries.push({ at: Date.now() - t0, bot: await run('sea.bot').then((r) => `${r.dir}: ${r.text}`, (e) => `error: ${e.message}`) });
            playing = await page
              .waitForFunction(
                () => {
                  if (document.querySelector('#game-stage .sea')?.dataset.phase === 'play') return true;
                  document.querySelector('#game-stage .sea-ready-btn:not(:disabled)')?.click();
                  return false;
                },
                null,
                { timeout: Math.max(1000, Math.min(4000, end - Date.now())), polling: 400 },
              )
              .then(() => true, () => false);
          }
          if (!playing || process.env.WHY) console.log(`     why: ${JSON.stringify({ at: Date.now() - t0, tries, state: await seaState(), sockets: gameSockets.slice(-4) })}`);
          check(playing, `${label}: the battle against Stub starts`);
          await wait(600);
        }
        if (g.start) {
          // PH2: a fake friend sits (Test Lab, local server only), I press Start, the lobby goes; Draw & Guess: I pick
          // the first word offered (the first drawer is the host).
          // CI10: until games.friend can run (the room knows the open table): right after games.open.* it is refused.
          await page.waitForFunction(() => window.__swmLab?.list?.().find((c) => c.id === 'games.friend')?.available === true, null, { timeout: 15000 }).catch(() => {});
          await run('games.friend').catch(() => null);
          // QZ7: the next classic game asks the longest questions (the Start below starts it).
          if (g.long) {
            await page.waitForFunction(() => window.__swmLab?.list?.().some((c) => c.id === 'quiz.long'), null, { timeout: 15000 }).catch(() => {});
            await run('quiz.long').catch(() => null);
          }
          const started = await page
            .waitForFunction(
              () => {
                if (!document.querySelector('#game-stage :is(.draw-lobby, .pk-lobby)')) return true;
                document.querySelector('#game-stage :is(.lobby-setup .btn.primary, .pk-go):not(:disabled)')?.click();
                return false;
              },
              null,
              { timeout: 10000, polling: 400 },
            )
            .then(() => true, () => false);
          check(started, `${label}: the game starts with the lab's fake friend`);
          if (g.pick) {
            await page.waitForFunction(() => !!document.querySelector('#game-stage .draw-overlay:not([hidden]) .btn.primary'), null, { timeout: 8000 }).catch(() => {});
            await page.evaluate(() => document.querySelector('#game-stage .draw-overlay:not([hidden]) .btn.primary')?.click());
          }
          await wait(1500);
        }
        if (g.crowd) {
          await page.waitForFunction(() => window.__swmLab?.list?.().some((c) => c.id === 'quiz.crowd'), null, { timeout: 15000 }).catch(() => {});
          const crowd = await run('quiz.crowd').catch((e) => ({ text: String(e) }));
          check(/…/.test(crowd.text || '') && /15\./.test(crowd.text || ''), `${label}: GL3: the capped list ends with "…" and "15." (quiz.crowd)`, crowd.text);
        }
        if (g.six) {
          await page.waitForFunction(() => window.__swmLab?.list?.().some((c) => c.id === 'poker.compact'), null, { timeout: 15000 }).catch(() => {});
          await run('poker.compact').catch(() => null);
          const six = await page
            .waitForFunction(() => !document.querySelector('#game-stage .pk-lobby') && document.querySelectorAll('#game-stage .pk-seat').length >= 5, null, { timeout: 15000, polling: 300 })
            .then(() => true, () => false);
          check(six, `${label}: six players at the table and the hand starts`);
          await wait(1500);
        }
        let sam = null;
        const extraSockets = [];
        if (g.mate) {
          // GL7: Sam sits at the table from this script and stays placing (the owner's 2-seated state).
          const id = await page
            .waitForFunction(() => document.querySelector('#game-stage .sea')?.dataset.table || false, null, { timeout: 10000, polling: 100 })
            .then((h) => h.jsonValue(), () => null);
          const mate = new WebSocket(`${SITE.replace(/^http/, 'ws')}/api/sea/${id}/ws`);
          extraSockets.push(mate);
          mate.addEventListener('open', () => {
            mate.send(JSON.stringify({ t: 'hello', v: 1, name: 'Sam', cid: 'm'.repeat(32) }));
            mate.send(JSON.stringify({ t: 'sit' }));
          });
          let seated = false;
          for (let i = 0; i < 40 && !seated; i++) {
            const st = await run('seaBattle.state').catch(() => ({ text: '' }));
            seated = /"name":"Sam"/.test(st.text || '');
            if (!seated) await wait(200);
          }
          check(seated, `${label}: Sam sits at the table`);
        }
        if (g.crew) {
          // GMP b: five players join from this script, sit (the server deals each a fleet) and say ready; I press Ready.
          const id = await page
            .waitForFunction(() => document.querySelector('#game-stage .sea')?.dataset.table || false, null, { timeout: 10000, polling: 100 })
            .then((h) => h.jsonValue(), () => null);
          check(!!id, `${label}: the Sea Battle table has its id`, id);
          for (let i = 0; i < g.crew; i++) {
            const mate = new WebSocket(`${SITE.replace(/^http/, 'ws')}/api/sea/${id}/ws`);
            extraSockets.push(mate);
            mate.addEventListener('open', () => {
              mate.send(JSON.stringify({ t: 'hello', v: 1, name: ['Sam', 'Kim', 'Lee', 'Max', 'Alexandra'][i], cid: String.fromCharCode(112 + i).repeat(32) }));
              mate.send(JSON.stringify({ t: 'sit' }));
            });
            mate.addEventListener('message', (e) => {
              const m = JSON.parse(e.data);
              // Someone sitting down clears every "ready": say it again.
              if (m.t === 'state' && m.phase === 'place' && m.seat >= 0 && !m.players[m.seat]?.ready) mate.send(JSON.stringify({ t: 'ready', on: true }));
            });
          }
          const playing = await page
            .waitForFunction(() => {
              const sea = document.querySelector('#game-stage .sea');
              if (sea?.dataset.phase === 'play' && sea.dataset.count === '6') return true;
              if (sea?.dataset.count === '6') document.querySelector('#game-stage .sea-ready-btn.btn:not(.ghost)')?.click();
              return false;
            }, null, { timeout: 20000, polling: 400 })
            .then(() => true, () => false);
          check(playing, `${label}: the battle of six starts`);
          const chips = await page.evaluate(() => document.querySelectorAll('#game-stage .sea-target:not(.me)').length);
          check(chips === 5, `${label}: five sea chips to aim at`, String(chips));
          await wait(800);
        }
        if (g.race) {
          // Sam joins the table from this script (a plain socket), says ready, guesses once; I press Ready.
          // CI3: wait for the table's id (read too early it was undefined now and then, and Sam joined no table).
          const id = await page
            .waitForFunction(() => document.querySelector('#game-stage .duel')?.dataset.table || false, null, { timeout: 10000, polling: 100 })
            .then((h) => h.jsonValue(), () => null);
          check(!!id, `${label}: the Duel table has its id`, id);
          sam = new WebSocket(`${SITE.replace(/^http/, 'ws')}/api/duel/${id}/ws`);
          sam.addEventListener('open', () => {
            sam.send(JSON.stringify({ t: 'hello', v: 1, name: 'Sam', cid: 's'.repeat(32) }));
            sam.send(JSON.stringify({ t: 'ready', on: true }));
          });
          // Once the race is on, Sam guesses once (his marks show on my screen; the word list is English by default).
          let guessed = false;
          sam.addEventListener('message', (e) => {
            const m = JSON.parse(e.data);
            if (m.t === 'state' && m.phase === 'play' && !guessed) {
              guessed = true;
              sam.send(JSON.stringify({ t: 'guess', word: 'slate' }));
            }
            // GMP b: someone sitting down clears every "ready"; say it again.
            if (m.t === 'state' && m.phase === 'wait' && m.seat >= 0 && !m.players[m.seat]?.ready) sam.send(JSON.stringify({ t: 'ready', on: true }));
          });
          // GMP b: more players sit with "sit" and say ready (each guesses once when the race is on).
          for (let i = 0; i < (g.extra ?? 0); i++) {
            const other = new WebSocket(`${SITE.replace(/^http/, 'ws')}/api/duel/${id}/ws`);
            extraSockets.push(other);
            other.addEventListener('open', () => {
              other.send(JSON.stringify({ t: 'hello', v: 1, name: ['Kim', 'Lee', 'Max', 'Alexandra'][i], cid: String.fromCharCode(116 + i).repeat(32) }));
              other.send(JSON.stringify({ t: 'sit' }));
              other.send(JSON.stringify({ t: 'ready', on: true }));
            });
            let went = false;
            other.addEventListener('message', (e) => {
              const m = JSON.parse(e.data);
              if (m.t === 'state' && m.phase === 'play' && !went) {
                went = true;
                other.send(JSON.stringify({ t: 'guess', word: 'pious' }));
              }
              if (m.t === 'state' && m.phase === 'wait' && m.seat >= 0 && !m.players[m.seat]?.ready) other.send(JSON.stringify({ t: 'ready', on: true }));
            });
          }
          const racing = await page
            .waitForFunction(() => {
              if (document.querySelector('#game-stage .duel')?.dataset.phase === 'play') return true;
              document.querySelector('#game-stage .duel-ready.primary')?.click();
              return false;
            }, null, { timeout: 20000, polling: 300 })
            .then(() => true, () => false);
          check(racing, `${label}: the race with Sam starts`);
          // Two letters typed on my board, and Sam's first row of marks.
          await page.evaluate(() => ['a', 'b'].forEach((k) => document.querySelector(`#game-stage .ff-key[data-key="${k}"]`)?.click()));
          await wait(2000);
          if (g.win) {
            await page.evaluate(() => ['Backspace', 'Backspace'].forEach(() => document.querySelector('#game-stage .ff-key.back')?.click()));
            await run('duel.win');
            const over = await page
              .waitForFunction(() => document.querySelector('#game-stage .duel')?.dataset.phase !== 'play', null, { timeout: 10000, polling: 200 })
              .then(() => true, () => false);
            check(over, `${label}: the word is found, the game ends`);
            // The result card has popped in (its animation done) before the shot and the checks.
            await page
              .waitForFunction(() => { const c = document.querySelector('#game-stage .gr-card'); return !!c && c.getAnimations().every((a) => a.playState !== 'running'); }, null, { timeout: 5000, polling: 200 })
              .catch(() => {});
          }
        }
        if (g.busy) {
          for (let i = 0; i < 3; i++) await run('friends.add');
          await run('games.together');
          await page.waitForFunction(() => window.__swmLab?.list?.().some((c) => c.id === 'snackBar.levels'), null, { timeout: 10000 }).catch(() => {});
          await run('snackBar.levels');
          await run('snackBar.coins', '5000000000');
          await wait(3000);
        }
        const phone = phoneSize;
        // GL7: Sea Battle in the video's place on a computer: the board takes the height, the buttons beside it.
        if (!phone && g.table === 'sea' && !g.crew) {
          await settle(page);
          const lab = await run('sea.layout').catch((e) => ({ text: String(e) }));
          check(/\bok:/.test(lab.text || ''), `${label}: GL7: a big board with the buttons beside it (sea.layout)`, lab.text);
        }
        // SNACK-CI: the Snack Bar says whether it fits at its own size and what is tall (read in CI's log on a failure).
        // SNACK-CI: the Snack Bar says whether it fits at its own size and what is tall (read in CI's log on a failure).
        if (g.solo === 'snack') console.log(`fit  ${label}: ${(await run('snack.fit').catch((e) => ({ text: String(e) }))).text}`);
        const m = await look(page, { mayScroll: MAY_SCROLL, minTarget: phone ? 44 : 24, whole: !!g.whole });
        await page.screenshot({ path: path.join(SHOTS, `${size}-${lang}-${game}.png`) });
        // PROBE='<js expression>' prints what it returns on each page (a look at sizes while fixing a layout).
        if (process.env.PROBE) console.log(`probe ${label}:`, JSON.stringify(await page.evaluate(process.env.PROBE).catch((e) => String(e))));
        if (m.missing) {
          check(false, `${label}: the game window shows`);
          continue;
        }
        check(m.scrollers.length === 0, `${label}: no scrollbar inside (${m.stage.join('×')})`, m.scrollers.join(' | '));
        // The busy Snack Bar may be scaled a little to fit (stage.ts `refit`); what it must never do is cut a text.
        if (!g.busy) check(m.small.length === 0, `${label}: no text under 13 px`, m.small.join(' | '));
        check(m.cut.length === 0, `${label}: nothing cut off`, m.cut.join(' | '));
        if (g.whole) check(m.trunc.length === 0, `${label}: every text whole (no "…")`, m.trunc.join(' | '));
        if (g.whole) check(!m.sign, `${label}: the SNACK BAR sign is whole`, m.sign);
        check(!m.board, `${label}: the board is a fair size`, m.board);
        check(!m.hero, `${label}: the board / lobby card is the hero (nothing beside it)`, m.hero);
        sam?.close();
        for (const s of extraSockets) s.close();
        check(m.tinyCount === 0, `${label}: every control is at least ${phone ? 44 : 24} px to hit`, m.tiny.slice(0, process.env.TINY_ALL ? 200 : 6).join(' | '));
        // QA-G7 (25 Nov sweep): on a touch tablet the head's buttons are 44 px, and leave / close keep their words.
        if (/^tab/.test(size) && g.table) {
          const head = await page.evaluate(() => {
            const btns = [...document.querySelectorAll('#game-stage .game-stage-head .btn')].filter((b) => b.getClientRects().length && !b.hidden);
            const small = btns.filter((b) => { const r = b.getBoundingClientRect(); return r.width < 43.5 || r.height < 43.5; }).map((b) => b.className);
            const words = (sel) => { const b = document.querySelector(`#game-stage .game-stage-head ${sel}`); return !b || !b.getClientRects().length || [...b.querySelectorAll('.game-head-text, .game-head-short')].some((w) => w.getClientRects().length > 0 && w.textContent.trim()); };
            return { small, labels: words('.game-leave') && words('.game-end') };
          });
          check(head.small.length === 0 && head.labels, `${label}: QA-G7: the head's buttons are 44 px on touch, ↩ / ⏹ with a word`, JSON.stringify(head));
        }
        check(!m.pageScroll, `${label}: the page does not scroll`, m.pageScroll);
        check(m.covered.length === 0, `${label}: nothing lies over a control (every tap lands)`, m.covered.join(' | '));
        // GPH1: on a phone the Test Lab's own check (`games.phoneSweep`, what the owner can run on his phone) agrees.
        if (phone && !g.busy) {
          const lab = await run('games.phoneSweep').catch((e) => ({ text: String(e) }));
          let verdict = null;
          try { verdict = JSON.parse(lab.text.slice(lab.text.indexOf('{'))); } catch {}
          check(!!verdict?.ok, `${label}: the Test Lab's games.phoneSweep passes`, verdict ? JSON.stringify(verdict) : lab.text);
        }
        // QZ5b: a running Quiz in the video's place fills it (the Test Lab's own check, `quiz.fill`).
        if (!phone && g.table === 'quiz' && g.start) {
          const lab = await run('quiz.fill').catch((e) => ({ text: String(e) }));
          check(/Quiz fills/.test(lab.text || ''), `${label}: Quiz fills the video's place (quiz.fill)`, lab.text);
        }
        // GL3: on a computer the jokers are the big buttons in the side column (Test Lab `quiz.jokers`).
        if (!phone && g.table === 'quiz' && g.start && !g.long && /^(laptop|desktop|wide|qhd)$/.test(size)) {
          const lab = await run('quiz.jokers').catch((e) => ({ text: String(e) }));
          check(/side column/.test(lab.text || ''), `${label}: GL3: the jokers are big buttons in the side column (quiz.jokers)`, lab.text);
        }
        // QZ7: every longest question, in its question phase and its reveal, then the podium (ended with `quiz.skip`).
        if (g.long) {
          const seen = new Set();
          const where = () => page.evaluate(() => {
            const p = document.querySelector('#game-stage .quiz-page');
            return p ? `${p.dataset.phase}:${p.dataset.kind}:${document.querySelector('#game-stage #quiz-n')?.textContent ?? ''}` : '';
          });
          for (let step = 0; step < 20; step++) {
            const at = await where();
            const [phase, kind] = at.split(':');
            // A new screen: let it settle; if the table moved on meanwhile (a reveal's own time ran out), look again.
            if (!seen.has(at) && step > 0 && phase !== 'over') {
              await settle(page);
              if ((await where()) !== at) continue;
            }
            if (!seen.has(at) && step > 0 && phase === 'over') {
              // The result card over the podium (the lobby under it is covered on purpose), then "Settings and scores"
              // (the podium with the settings and Play again).
              await page.waitForFunction(() => !!document.querySelector('#game-stage .gr-card .gr-see'), null, { timeout: 5000, polling: 100 }).catch(() => {});
              await settle(page);
              const card = await look(page, { mayScroll: MAY_SCROLL, minTarget: phone ? 44 : 24 });
              await page.screenshot({ path: path.join(SHOTS, `${size}-${lang}-${game}-card.png`) });
              const inCard = (list) => list.filter((x) => /^\.?(gr-|btn)|\.gr-|"/.test(x) && !/game-setting|game-chip|game-podium|muted\.small/.test(x));
              check(inCard(card.small).length === 0, `${label} result card: no text under 13 px`, card.small.join(' | '));
              check(card.scrollers.length === 0, `${label} result card: no scrollbar inside`, card.scrollers.join(' | '));
              await page.evaluate(() => document.querySelector('#game-stage .gr-card .gr-see')?.click());
              await page.waitForFunction(() => !document.querySelector('#game-stage .gr-card'), null, { timeout: 5000, polling: 100 }).catch(() => {});
            }
            if (!seen.has(at) && step > 0) {
              if (phase === 'over') await settle(page);
              const m2 = await look(page, { mayScroll: MAY_SCROLL, minTarget: phone ? 44 : 24 });
              const tag = `${label} ${phase === 'over' ? 'podium' : `${phase} ${kind === 'guess' ? 'number' : `${kind} answers`}`} (${at.split(':')[2]})`;
              await page.screenshot({ path: path.join(SHOTS, `${size}-${lang}-${game}-${step}.png`) });
              if (process.env.PROBE_LONG) console.log(`probe ${at}:`, JSON.stringify(await page.evaluate(process.env.PROBE_LONG).catch((e) => String(e))));
              check(m2.scrollers.length === 0, `${tag}: no scrollbar inside`, m2.scrollers.join(' | '));
              check(m2.small.length === 0, `${tag}: no text under 13 px`, m2.small.join(' | '));
              check(m2.cut.length === 0, `${tag}: nothing cut off`, m2.cut.join(' | '));
              check(m2.tinyCount === 0, `${tag}: every control is at least ${phone ? 44 : 24} px to hit`, m2.tiny.slice(0, 6).join(' | '));
              check(m2.covered.length === 0, `${tag}: nothing lies over a control`, m2.covered.join(' | '));
              // The players stay in sight under a question: at least one row of them, inside the tab (a closest-guess
              // reveal with guesses lists them in its own table instead).
              if (phase !== 'over' && !(await page.$('#game-stage .quiz-said.quiz-gr .quiz-gr-row'))) {
                const side = await page.evaluate(() => {
                  const r = document.querySelector('#game-stage .quiz-page .draw-side')?.getBoundingClientRect();
                  const box = document.querySelector('#game-stage .game-stage-body')?.getBoundingClientRect();
                  return r && box ? { h: Math.round(r.height), out: Math.round(r.bottom - box.bottom) } : null;
                });
                check(!!side && side.h >= 44 && side.out <= 1, `${tag}: the players stay in sight (one row or more)`, JSON.stringify(side));
              }
            }
            seen.add(at);
            if (phase === 'over') break;
            await run('quiz.skip').catch(() => null);
            await page.waitForFunction((at) => {
              const p = document.querySelector('#game-stage .quiz-page');
              return p && `${p.dataset.phase}:${p.dataset.kind}:${document.querySelector('#game-stage #quiz-n')?.textContent ?? ''}` !== at;
            }, at, { timeout: 8000, polling: 100 }).catch(() => {});
          }
          const kinds = [...seen].map((a) => a.split(':').slice(0, 2).join(':'));
          check(['question:4', 'question:2', 'question:guess', 'over:0'].every((k) => kinds.some((x) => x === k || (k === 'over:0' && x.startsWith('over')))), `${label}: the longest questions ran (four and two answers, a number, the podium)`, [...seen].join(' · '));
        }
        // GW-BIG (owner, 6 Dec 2026): on a computer or tablet a table is only ever in the video's place (or big mode),
        // never a free window, never beside a Short (the Test Lab's `games.bigOnly`).
        if (!phone && g.table) {
          const big = (await run('games.bigOnly').catch((e) => ({ text: `error: ${e.message}` }))).text;
          check(/"ok":true/.test(big || ''), `${label}: the table plays in the video's place, never a free window (games.bigOnly)`, big);
        }
        // Card GW passes: computers only (phones play full screen); GW_LANGS narrows them (CI: Turkish, the longer texts).
        // GL7's film entries are about the video's place only (their window passes are the plain `sea` / `seaPlay` ones).
        if (!phone && !g.busy && !g.film && pick('GW_LANGS', ['en', 'tr']).includes(lang)) await windowPasses(page, label, g, phone);
      }
      await ctx.close();
    }
  }
  await browser.close();
  console.log(`\nScreenshots: ${SHOTS}`);
  if (fails) console.log(`\n✗ ${fails} check(s) failed:\n  ${problems.join('\n  ')}`);
  else console.log('\n✓ Games sweep passed');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
