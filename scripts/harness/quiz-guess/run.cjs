// 🎮 GP1 (owner, 22 Nov 2026): a closest-guess reveal is easy to read. Three players guess a number; the reveal shows the
// right answer big on top and one row per player with their guess, how far off, and the points, closest first, the
// winner's row marked; it fits the game window without scrolling at 1366 and on a phone.
//
//   npm run dev (a local lab server), then: node scripts/harness/quiz-guess/run.cjs [site]
const { chromium, devices } = require('playwright');

const SITE = process.argv[2] || 'http://localhost:5173';
let fails = 0;
const check = (ok, label, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && extra ? ` → ${extra}` : ''}`);
  if (!ok) fails++;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 15000) => {
  for (let i = 0; i < ms / 100; i++) {
    const v = await fn().catch(() => null);
    if (v) return v;
    await wait(100);
  }
  return null;
};

async function run(browser, label, options, lang, extra = 0) {
  const ctx = await browser.newContext(options);
  await ctx.addInitScript((lang) => {
    for (const [k, v] of Object.entries({ lang, name: 'Robin', avatar: 'wizard', 'opt:autoInvite': '0', tipsSeen: '1', 'quiz:howSeen': '1' })) localStorage.setItem(k, v);
  }, lang);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let last = null;
  let quizUrl = null;
  page.on('websocket', (ws) => {
    if (!/\/api\/quiz\//.test(ws.url())) return;
    quizUrl = ws.url();
    ws.on('framereceived', (f) => {
      try {
        const m = JSON.parse(String(f.payload));
        if (m.t === 'state') last = m;
      } catch {}
    });
  });
  await page.goto(`${SITE}/r/qg${Math.random().toString(36).slice(2, 8)}?debug=1#back`);
  await page.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 });
  await wait(2000);
  await page.evaluate(() => window.__swmLab.run('games.open.quiz'));
  check(!!(await until(async () => last && quizUrl)), `${label}: the Quiz table opens`);
  const others = [];
  const names = ['Sam', 'Alexandra Longname', ...['Kim', 'Lee', 'Max', 'Ana', 'Joe'].slice(0, extra)];
  const log = [];
  const join = (name) => {
    const ws = new WebSocket(quizUrl);
    ws.born = Date.now();
    ws.addEventListener('open', () => ws.send(JSON.stringify({ t: 'hello', v: 4, name, avatar: 'fox', lang })));
    ws.addEventListener('close', (e) => log.push(`${name} closed ${e.code} ${e.reason}`));
    ws.addEventListener('error', () => log.push(`${name} error`));
    return ws;
  };
  for (const name of names) others.push(join(name));
  // QZ8 (P6): sockets opened at once sometimes left one that never opened (1 in 5 locally, "8 players at the table",
  // stuck connecting): a socket that closed, or still connects after 3 s, joins again.
  check(!!(await until(async () => {
    if (last.players.filter((p) => p.online).length === names.length + 1) return true;
    others.forEach((ws, i) => {
      const stuck = ws.readyState === WebSocket.CONNECTING && Date.now() - ws.born > 3000;
      if (stuck) ws.close();
      if (stuck || ws.readyState === WebSocket.CLOSED) others[i] = join(names[i]);
    });
    return false;
  }, 20000)), `${label}: ${names.length + 1} players at the table`, JSON.stringify({ players: last?.players?.map((p) => [p.name, p.online]), sockets: others.map((w) => w.readyState), log }));
  await page.evaluate(() => window.__swmLab.run('quiz.guess'));
  await wait(300);
  await page.evaluate(() => [...document.querySelectorAll('#game-stage button')].find((b) => /start|başlat/i.test(b.textContent) && !b.disabled)?.click());
  const q = await until(async () => last.phase === 'question' && last.guess && last, 20000);
  check(!!q, `${label}: a closest-guess question is asked`);
  await wait(600);
  // Sam guesses 1000, Alexandra 12345.5, I type 1500: someone is closest whatever the answer.
  others[0].send(JSON.stringify({ t: 'answer', n: q.n, num: 1000 }));
  others[1].send(JSON.stringify({ t: 'answer', n: q.n, num: 12345.5 }));
  others.slice(2).forEach((ws, i) => ws.send(JSON.stringify({ t: 'answer', n: q.n, num: 3000 + i * 1111 })));
  await page.fill('#game-stage .quiz-type-input', '1500');
  await page.evaluate(() => document.querySelector('#game-stage .quiz-type-go').click());
  const r = await until(async () => last.phase === 'reveal' && last.value !== undefined && last, 15000);
  check(!!r, `${label}: everyone answered: the reveal comes`);
  // CI5 (flake on #685 and #672: "laptop: the table fits the game window" → inside false, nothing cut): one look 800 ms
  // after the reveal could land while the window was still fitting the new table. Look until it fits and holds still
  // (two equal looks), at most 5 s; the checks read the last look.
  const readTable = () => page.evaluate(() => {
    const list = document.querySelector('#game-stage .quiz-said.quiz-gr');
    if (!list) return null;
    const rows = [...list.querySelectorAll('.quiz-gr-row')].map((row) => ({ cells: [...row.children].map((c) => c.textContent.trim()), right: row.classList.contains('right'), me: row.classList.contains('me') }));
    const answer = list.querySelector('.quiz-gr-answer b');
    // The nearest box that clips (the question card), else the stage: every row must be inside it.
    let clip = list.parentElement;
    while (clip && clip.id !== 'game-stage' && getComputedStyle(clip).overflow === 'visible') clip = clip.parentElement;
    const stage = (clip || document.querySelector('#game-stage')).getBoundingClientRect();
    const box = list.getBoundingClientRect();
    const lastRow = [...list.children].pop().getBoundingClientRect();
    const scrollers = [...document.querySelectorAll('#game-stage *')].filter((e) => { const s = getComputedStyle(e); return /(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 1; }).map((e) => e.className);
    // Every cell's text fits (nothing cut with "…" except a long name).
    const cut = [...list.querySelectorAll('.quiz-gr-row > span:not(.quiz-gr-name)')].filter((c) => c.scrollWidth > c.clientWidth + 1).length;
    const head = [...list.querySelectorAll('.quiz-gr-head span')].map((s) => s.textContent);
    return { rows, answer: answer?.textContent, answerSize: answer ? parseFloat(getComputedStyle(answer).fontSize) : 0, inside: box.left >= stage.left - 1 && box.right <= stage.right + 1 && lastRow.bottom <= stage.bottom + 1, field: !!document.querySelector('#game-stage .quiz-type:not([hidden])'), scrollers, cut, head };
  });
  let table = null;
  let prev = '';
  // QZ8 (P6): the game window first settles (its scale and the table's rows the same over three looks), then the table
  // is read until it fits and holds still.
  await page
    .waitForFunction(() => {
      const stage = document.querySelector('#game-stage');
      const rows = [...document.querySelectorAll('#game-stage .quiz-gr-row')];
      if (!stage || !rows.length) return false;
      const sig = `${stage.style.getPropertyValue('--fit')}|${rows.map((r) => Math.round(r.getBoundingClientRect().bottom)).join(',')}`;
      window.__qg = window.__qg?.sig === sig ? { sig, n: window.__qg.n + 1 } : { sig, n: 0 };
      return window.__qg.n >= 2;
    }, null, { timeout: 5000, polling: 150 })
    .catch(() => {});
  await until(async () => {
    table = await readTable();
    const key = JSON.stringify(table);
    const done = !!table && table.inside && table.cut === 0 && key === prev;
    prev = key;
    return done;
  }, 5000);
  const value = r?.value;
  check(!!table && table.rows.length === names.length + 1 && table.rows.every((x) => x.cells.length === 4), `${label}: one row per player, each with name, guess, how far off, points`, JSON.stringify(table?.rows));
  check(!!table && table.answerSize >= 24 && table.answer && table.answer.replace(/[.,\s]/g, '') === String(value).replace(/[.,]/g, ''), `${label}: the right answer stands big on top`, `${table?.answer} (${table?.answerSize}px) vs ${value}`);
  check(!!table && table.head.length === 4 && table.head.slice(1).every(Boolean), `${label}: the columns are named`, JSON.stringify(table?.head));
  if (table && value !== undefined) {
    const off = [1500, 1000, 12345.5, ...others.slice(2).map((_, i) => 3000 + i * 1111)].map((g) => Math.abs(g - value)).sort((a, b) => a - b);
    const shownOff = table.rows.map((x) => x.cells[2]);
    check(table.rows[0].right && table.rows.filter((x) => x.right).length === 1 && /^\+\d+/.test(table.rows[0].cells[3]) && table.rows.slice(1).every((x) => x.cells[3] === '0'), `${label}: closest first, only its row wins points`, JSON.stringify(table.rows));
    // Read a shown number in either language ("12,345.5" EN, "12.345,5" TR; "Exact!" = 0).
    const num = (text) => (/\d/.test(text) ? Number(lang === 'tr' ? text.replace(/\./g, '').replace(',', '.') : text.replace(/,/g, '')) : 0);
    const shownNums = shownOff.map(num);
    check(shownNums.every((x, i) => Math.abs(x - off[i]) < 0.01), `${label}: "off by" shows each guess's distance, smallest first`, JSON.stringify({ shownOff, off }));
    // One number format in the table: a separator on every number from 1000 up, or on none.
    const cells = table.rows.flatMap((x) => [x.cells[1], x.cells[2]]).filter((c) => num(c) >= 1000);
    const sep = lang === 'tr' ? /\d\.\d{3}/ : /\d,\d{3}/;
    check(cells.every((c) => sep.test(c)) || cells.every((c) => !sep.test(c)), `${label}: one number format in the table`, JSON.stringify(cells));
    check(table.rows.some((x) => x.me), `${label}: my row is marked`);
  }
  check(!!table && table.inside && table.cut === 0, `${label}: the table fits the game window, no number cut`, JSON.stringify({ inside: table?.inside, cut: table?.cut }));
  check(!!table && !table.field, `${label}: the reveal hides the number field (my guess is in the table)`);
  check(!!table && table.scrollers.length === 0, `${label}: nothing scrolls`, JSON.stringify(table?.scrollers));
  await page.screenshot({ path: `${__dirname}/quiz-guess-${label}-${lang}${extra ? `-${names.length + 1}` : ''}.png` });
  check(errors.length === 0, `${label}: no page errors`, errors.join('; '));
  for (const ws of others) ws.close();
  await ctx.close();
}

(async () => {
  const browser = await chromium.launch();
  await run(browser, 'laptop', { viewport: { width: 1366, height: 768 } }, 'en');
  await run(browser, 'phone', devices['iPhone 13'], 'tr');
  // The biggest table: eight players.
  await run(browser, 'laptop', { viewport: { width: 1366, height: 768 } }, 'en', 5);
  await run(browser, 'phone', devices['iPhone 13'], 'tr', 5);
  await browser.close();
  console.log(fails ? `\n✗ ${fails} checks failed` : '\n✓ quiz-guess harness passed');
  process.exit(fails ? 1 : 0);
})();
