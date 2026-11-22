// Card FILM1: "🔎 Find film details" through the real UI, against a local lab server (no TMDB_TOKEN, so the Worker
// answers from its made-up films; nothing reaches TMDB). Alex (host, laptop) and Sam (a phone). Checked: no page asks
// /api/film/* before the host's press (joining, a video file opening, the rail showing 🔎); the button is the host's
// only and only for a film page or video file; the press sends exactly one lookup from the host's page; the finder
// shows the cleaned title's match, "Not this one" moves on, another match can be picked, "✓ Yes" sets it for everyone;
// FR1's results card then shows the film with TMDB's credit; the window fits without scrolling; no page errors.
//
//   wrangler dev with the lab flag (CI), then: NODE_PATH=$(npm root -g) node scripts/harness/film-details/run.cjs [site]
const { chromium, devices } = require('playwright');

const SITE = process.argv[2] || 'http://localhost:8787';
const FILE = 'https://example.com/films/Paper.Moons.2021.1080p.WEB-DL.mp4';
let failed = 0;
const check = (ok, label, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${detail === undefined ? '' : ` → ${JSON.stringify(detail)}`}`);
};
const lab = async (page, id) => (await page.evaluate(async (c) => (await window.__swmLab.run(c)).text, id)).replace(/^▶ /, '');
const state = async (page) => JSON.parse(await lab(page, 'film.details.state'));

async function join(browser, options, room, name) {
  const ctx = await browser.newContext(options);
  const page = await ctx.newPage();
  const errors = [];
  const lookups = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && /Content Security Policy/.test(m.text()) && errors.push(m.text()));
  page.on('request', (r) => r.url().includes('/api/film/') && lookups.push(r.url().replace(SITE, '')));
  await page.addInitScript(() => {
    try {
      localStorage.setItem('tipsSeen', '1');
      localStorage.setItem('lang', 'en');
      localStorage.setItem('opt:autoInvite', '0');
    } catch {}
  });
  await page.goto(`${SITE}/r/${room}?debug=1`);
  await page.fill('#name', name);
  await page.click('#name-form button.primary');
  await page.waitForSelector('#chat-input', { state: 'attached' });
  return { ctx, page, errors, lookups };
}

const fit = (page, selector) =>
  page.evaluate((sel) => {
    const card = document.querySelector(sel);
    if (!card) return null;
    const r = card.getBoundingClientRect();
    const small = [...card.querySelectorAll('button, input')].filter((b) => b.getBoundingClientRect().width > 0).filter((b) => {
      const s = b.getBoundingClientRect();
      return s.width < 24 || s.height < 24;
    });
    return {
      inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1,
      scrolls: card.scrollHeight > card.clientHeight + 2 || document.scrollingElement.scrollWidth > innerWidth + 1,
      small: small.map((b) => b.getAttribute('aria-label') || b.textContent),
    };
  }, selector);

(async () => {
  const browser = await chromium.launch();
  const room = `fd${Math.random().toString(36).slice(2, 8)}`;
  const alex = await join(browser, { viewport: { width: 1366, height: 768 } }, room, 'Alex');
  const sam = await join(browser, { ...devices['iPhone 13'] }, room, 'Sam');
  const a = alex.page;
  const s = sam.page;
  check((await state(a)).button === false, 'no 🔎 without a film page or video file');

  await a.evaluate((u) => {
    const input = document.getElementById('media-input');
    input.value = u;
    input.form.requestSubmit(input.form.querySelector('button[value=load]'));
  }, FILE);
  await a.waitForFunction(() => !document.getElementById('dock-film').hidden, null, { timeout: 10000 }).catch(() => {});
  await s.waitForTimeout(1500);
  check((await state(a)).button === true, 'the host gets 🔎 for a video file');
  check((await state(s)).button === false, 'a guest never gets it');
  check((await lab(s, 'film.details')).startsWith('not host'), 'a guest cannot open it from the lab either');
    check(alex.lookups.length === 0 && sam.lookups.length === 0, 'no film lookup before the host presses 🔎', [...alex.lookups, ...sam.lookups]);

  await a.evaluate(() => document.getElementById('dock-film').click());
  await a.waitForSelector('.fd-card .fd-yes', { timeout: 10000 });
  check(alex.lookups.length === 1 && alex.lookups[0].startsWith('/api/film/search'), 'the press sends one lookup', alex.lookups);
  let st = await state(a);
  check(st.phase === 'pick' && st.shown?.title === 'Paper Moons' && st.fake === false, 'the cleaned file name finds the film', st);
  check((await a.inputValue('.fd-field')) === 'Paper Moons', 'the field holds the cleaned name', await a.inputValue('.fd-field'));
  const text = await a.textContent('.fd-card');
  check(/Film data: TMDB/.test(text) && /not endorsed or certified by TMDB/.test(text), 'the finder carries TMDB’s credit and notice');
  const box = await fit(a, '.fd-card');
  check(box?.inside && !box.scrolls && box.small.length === 0, 'the finder fits, no scrolling, targets ≥ 24 px', box);
  await a.click('.fd-no');
  st = await state(a);
  check(st.phase === 'none' || (st.phase === 'pick' && st.shown?.title !== 'Paper Moons'), '"Not this one" moves on', st);
  await a.fill('.fd-field', 'Paper Moons');
  await a.press('.fd-field', 'Enter');
  await a.waitForSelector('.fd-card .fd-yes', { timeout: 10000 });
  check((await state(a)).shown?.title === 'Paper Moons', 'typing the name searches again');
  await a.click('.fd-yes');
  await s.waitForFunction(async () => JSON.parse((await window.__swmLab.run('film.details.state')).text.replace(/^▶ /, '')).film === 900004, null, { timeout: 8000 }).catch(() => {});
  check((await state(a)).open === false, '"✓ Yes" closes the finder');
  check((await state(s)).film === 900004, 'everyone gets the confirmed film');
  check(sam.lookups.length === 0, 'the guest looked nothing up yet', sam.lookups);

  // FR1's results card shows the film.
  await lab(a, 'film.rate');
  await a.waitForSelector('.fr-card.fr-ask');
  await a.click('.fr-half[aria-label="4 stars"]');
  for (let i = 0; i < 5; i++) await a.click('.fr-next, .fr-skip');
  await a.waitForSelector('.fr-card.fr-wait');
  await a.click('.fr-wait .btn.primary');
  for (const [who, page] of [['host', a], ['guest (phone)', s]]) {
    await page.waitForSelector('.fr-results .fd-strip:not([hidden])', { timeout: 8000 }).catch(() => {});
    const strip = await page.textContent('.fr-results .fd-strip').catch(() => '');
    check(/Paper Moons \(2021\)/.test(strip) && /Comedy/.test(strip) && /Film data: TMDB/.test(strip), `${who}: the results card shows the film with TMDB's credit`, strip);
    const fits = await fit(page, '.fr-card');
    check(fits?.inside && !fits.scrolls, `${who}: the results still fit, no scrolling`, fits);
  }
  check(sam.lookups.length >= 1 && sam.lookups.every((u) => u.startsWith('/api/film/movie?id=900004')), 'the guest asked only for the confirmed film', sam.lookups);
  check(alex.errors.length === 0 && sam.errors.length === 0, 'no page errors', [...alex.errors, ...sam.errors]);
  await browser.close();
  console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
  process.exit(failed ? 1 : 0);
})();
