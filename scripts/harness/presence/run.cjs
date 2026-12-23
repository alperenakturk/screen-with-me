// EXT9-3 (owner's evening, 23 Nov 2026): People and the together card say simply who is on the film page and who is
// in the room. Alex is on the site; Sam joins the way the film page's overlay does (`client: 'ext'`, a WebSocket from
// a second tab). Alex sees "🎬 Film page" by Sam and "🏠 In the room" by himself, a 🎬 on Sam's together-card face, in English
// and in Turkish; nothing when nobody is on a film page. The server relays only that coarse kind, never an address.
// Card APP3: someone away (the phone app, screen locked) shows "🌙 Away" there and a 🌙 on their face, the chat says
// nothing about it, nobody can hand them the room, and whoever stands in for an away host has no "remove" for them.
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
  const join = (name, client, extra = {}, into = room) =>
    pat.evaluate(
      ([room, name, client, extra]) =>
        new Promise((resolve) => {
          const ws = new WebSocket(`${location.origin.replace(/^http/, 'ws')}/api/rooms/${room}/ws`);
          ws.onopen = () => ws.send(JSON.stringify({ t: 'hello', v: 3, name, client, ...extra }));
          ws.onmessage = (e) => JSON.parse(e.data).t === 'welcome' && resolve(true);
          (window.__ws ??= {})[name] = ws;
        }),
      [into, name, client, extra],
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

  // Card APP3: away.
  const tell = (name, message) => pat.evaluate(([name, message]) => window.__ws[name].send(JSON.stringify(message)), [name, message]);
  const row = (name) =>
    alex.evaluate((name) => {
      const li = [...document.querySelectorAll('#members .person')].find((p) => p.querySelector('.person-name')?.textContent === name);
      return li && { where: li.querySelector('.where-badge')?.textContent ?? null, title: li.querySelector('.where-badge')?.title ?? null, dim: li.classList.contains('away'), crown: !!li.querySelector('.make-host'), kick: !!li.querySelector('.kick'), host: !!li.querySelector('.host-badge') };
    }, name);
  const lines = () => alex.evaluate(() => [...document.querySelectorAll('li.chat-system')].map((e) => e.textContent.trim()).filter((x) => /host of this room\.$| left$| joined$/.test(x)));
  const away = (name, on) => alex.waitForFunction(([name, on]) => [...document.querySelectorAll('#members .person')].some((p) => p.querySelector('.person-name')?.textContent === name && p.classList.contains('away') === on), [name, on]).catch(() => {});
  await alex.evaluate(() => localStorage.setItem('lang', 'en'));
  await alex.reload();
  await alex.waitForSelector('.room');
  await alex.click('.tab[data-tab="people"]');
  await alex.waitForFunction(() => document.querySelectorAll('#members .person').length === 2);
  const here = await row('Pat');
  check(here.where === null && here.crown && here.kick, 'nobody away: no label, the host has both buttons', JSON.stringify(here));
  const quiet = (await lines()).length;
  await tell('Pat', { t: 'away', on: true });
  await away('Pat', true);
  const gone = await row('Pat');
  check(gone.where === '🌙 Away' && gone.dim && !gone.crown && gone.kick, 'Pat locks the phone: "🌙 Away", no 👑 button, ✕ stays', JSON.stringify(gone));
  check(JSON.stringify(await marks()) === '["Pat"]', "together card: a 🌙 on Pat's face only", JSON.stringify(await marks()));
  await alex.screenshot({ path: `${OUT}/presence-away.png` });
  await tell('Pat', { t: 'away', on: false });
  await away('Pat', false);
  check((await row('Pat')).where === null && (await marks()).length === 0 && (await lines()).length === quiet, 'back: the label is gone and the chat never spoke of it', JSON.stringify(await lines()));

  // The other way round, so "quiet" above means something: someone really new does get a line.
  await join('Max', 'web');
  await alex.waitForFunction(() => document.querySelectorAll('#members .person').length === 3);
  check((await lines()).length === quiet + 1, 'someone who really joins still gets their line', JSON.stringify(await lines()));

  // A room of Olly's: Olly's phone locks, Alex stands in.
  const room2 = `where${Math.random().toString(36).slice(2, 8)}`;
  await join('Olly', 'web', { cid: `olly${room2}` }, room2);
  const enter = async (id) => {
    await alex.goto(`${SITE}/r/${id}`);
    // A name is kept per room: a new room may ask for it again.
    await alex.waitForSelector('.room, #name', { state: 'visible' });
    if (await alex.isVisible('#name')) {
      await alex.fill('#name', 'Alex');
      await alex.click('#name-form button.primary');
    }
    await alex.waitForSelector('.room');
    await alex.click('.tab[data-tab="people"]');
  };
  await enter(room2);
  await alex.waitForFunction(() => document.querySelectorAll('#members .person').length === 2);
  const guest = (await lines()).length;
  await tell('Olly', { t: 'away', on: true });
  await away('Olly', true);
  const owner = await row('Olly');
  check(owner.where === '🌙 Away' && !owner.host && !owner.crown && !owner.kick && (await alex.isVisible('#bans')), 'the host locks the phone: Alex stands in, but has no "remove" and no 👑 for them', JSON.stringify(owner));
  await alex.click('.together-person:has(.where-mark)');
  const menu = await alex.evaluate(() => [...document.querySelectorAll('.person-pop-item')].map((b) => b.textContent));
  check(menu.length > 0 && !menu.some((x) => /👑|🚪/.test(x)), 'their menu has neither', JSON.stringify(menu));
  await alex.keyboard.press('Escape');
  await tell('Olly', { t: 'away', on: false });
  await away('Olly', false);
  check((await row('Olly')).host && !(await alex.isVisible('#bans')) && (await lines()).length === guest, 'unlocked: Olly is the host again and the chat stayed quiet both times', JSON.stringify(await lines()));
  // Away and then gone for good: now the chat says who the host is.
  await tell('Olly', { t: 'away', on: true });
  await away('Olly', true);
  await pat.evaluate(() => window.__ws.Olly.close(4100));
  await alex.waitForFunction(() => document.querySelectorAll('#members .person').length === 1).catch(() => {});
  const said = (await lines()).slice(guest);
  check(said.length === 2 && said.some((l) => l.includes('You are now the host')), 'the away host is gone for good: Alex reads that they are the host now', JSON.stringify(said));

  // A saved room: the owner is out, Sam stands in and locks the phone, the owner comes back: the chat says so at once,
  // not when Sam unlocks minutes later.
  const room3 = `${room}-saved`;
  await join('Olly', 'web', { cid: 'olly-saved-room-key' }, room3);
  await tell('Olly', { t: 'settings', saved: true });
  await join('Sam', 'web', { cid: 'sam-saved-room-key' }, room3);
  await enter(room3);
  await alex.waitForFunction(() => document.querySelectorAll('#members .person').length === 3);
  await pat.evaluate(() => window.__ws.Olly.close(4100));
  await alex.waitForFunction(() => document.querySelectorAll('#members .person').length === 2);
  const saved = (await lines()).length;
  await tell('Sam', { t: 'away', on: true });
  await away('Sam', true);
  check((await lines()).length === saved, 'the stand-in locks the phone: the chat stays quiet', JSON.stringify(await lines()));
  await join('Olly', 'web', { cid: 'olly-saved-room-key' }, room3);
  await alex.waitForFunction(() => document.querySelectorAll('#members .person').length === 3);
  const back = (await lines()).slice(saved);
  check(back.some((l) => l.includes('Olly is now the host')), 'the owner is back while the stand-in is away: the chat says so at once', JSON.stringify(back));

  await browser.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nall checks passed');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
