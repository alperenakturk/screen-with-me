// EXT9-3 (owner's evening, 23 Nov 2026): People and the together card say simply who is on the film page and who is
// in the room. Alex is on the site; Sam joins the way the film page's overlay does (`client: 'ext'`, a WebSocket from
// a second tab). Alex sees "🎬 Film page" by Sam and "🏠 In the room" by himself, a 🎬 on Sam's together-card face, in English
// and in Turkish; nothing when nobody is on a film page. The server relays only that coarse kind, never an address.
//   npm run build && (cd apps/server && npx wrangler dev --port 8787)
//   NODE_PATH=$(npm root -g) node scripts/harness/presence/run.cjs [http://localhost:8787]
const { chromium } = require('playwright');
const SITE = process.argv[2] || 'http://localhost:8787';
const OUT = process.argv[3] || require('os').tmpdir();
let fails = 0;
const check = (ok, label, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${extra ? ' → ' + extra : ''}`);
  if (!ok) fails++;
};

(async () => {
  const browser = await chromium.launch();
  const room = `where${Math.random().toString(36).slice(2, 8)}`;
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await ctx.addInitScript(() => {
    localStorage.setItem('tipsSeen', '1');
    if (!localStorage.getItem('lang')) localStorage.setItem('lang', 'en');
    localStorage.setItem('opt:autoInvite', '0');
  });
  const alex = await ctx.newPage();
  await alex.goto(`${SITE}/r/${room}`);
  await alex.fill('#name', 'Alex');
  await alex.click('#name-form button.primary');
  await alex.waitForSelector('.room');
  await alex.click('.tab[data-tab="people"]');
  const badges = () =>
    alex.evaluate(() => [...document.querySelectorAll('#members .person')].map((li) => [li.querySelector('.person-name')?.textContent, li.querySelector('.where-badge')?.textContent ?? null]));
  const marks = () => alex.evaluate(() => [...document.querySelectorAll('.together-person')].filter((b) => b.querySelector('.where-mark')).map((b) => b.querySelector('.together-name')?.textContent));

  // A second person on the site: nobody is on a film page, nothing is said.
  const pat = await browser.newContext().then((c) => c.newPage());
  await pat.goto(`${SITE}/`);
  const join = (name, client) =>
    pat.evaluate(
      ([room, name, client]) =>
        new Promise((resolve) => {
          const ws = new WebSocket(`${location.origin.replace(/^http/, 'ws')}/api/rooms/${room}/ws`);
          ws.onopen = () => ws.send(JSON.stringify({ t: 'hello', v: 3, name, client }));
          ws.onmessage = (e) => JSON.parse(e.data).t === 'welcome' && resolve(true);
          (window.__ws ??= {})[name] = ws;
        }),
      [room, name, client],
    );
  await join('Pat', 'web');
  await alex.waitForFunction(() => document.querySelectorAll('#members .person').length === 2);
  check((await badges()).every(([, b]) => b === null), 'nobody on a film page: People says nothing about where', JSON.stringify(await badges()));

  // Sam comes in from the film page's overlay.
  await join('Sam', 'ext');
  await alex.waitForFunction(() => document.querySelectorAll('#members .person').length === 3 && !!document.querySelector('.together-person .where-mark')).catch(() => {});
  const b1 = Object.fromEntries(await badges());
  check(b1.Sam === '🎬 Film page', 'People: Sam shows "🎬 Film page"', JSON.stringify(b1));
  check(b1.Pat === '🏠 In the room' && Object.entries(b1).some(([n, b]) => n.startsWith('Alex') && b === '🏠 In the room'), 'People: Alex and Pat show "🏠 In the room"', JSON.stringify(b1));
  check(JSON.stringify(await marks()) === '["Sam"]', 'together card: a 🎬 on Sam\'s face only', JSON.stringify(await marks()));
  const lab = await alex.evaluate(() => window.__swmLab?.run?.('people.where').catch?.(() => null) ?? null).catch(() => null);
  if (lab) console.log('  people.where:', typeof lab === 'string' ? lab : JSON.stringify(lab));
  await alex.screenshot({ path: `${OUT}/presence-en.png` });

  // Turkish.
  await alex.evaluate(() => localStorage.setItem('lang', 'tr'));
  await alex.reload();
  await alex.waitForSelector('.room');
  await alex.click('.tab[data-tab="people"]');
  await alex.waitForFunction(() => document.querySelectorAll('#members .person .where-badge').length === 3).catch(() => {});
  const b2 = Object.fromEntries(await badges());
  check(b2.Sam === '🎬 Film sayfasında' && b2.Pat === '🏠 Odada', 'Turkish: "🎬 Film sayfasında" / "🏠 Odada"', JSON.stringify(b2));

  // Sam leaves the film page: nobody is there, the labels go.
  await pat.evaluate(() => window.__ws.Sam.close());
  await alex.waitForFunction(() => document.querySelectorAll('#members .person').length === 2 && !document.querySelector('.where-badge, .where-mark')).catch(() => {});
  check((await badges()).every(([, b]) => b === null) && (await marks()).length === 0, 'Sam gone: no labels, no 🎬 mark', JSON.stringify(await badges()));

  await browser.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nall checks passed');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
