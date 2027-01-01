// 0.9.97.137: the Snack Bar's daily special ("⭐ ×2 today" on one stand, a different one each UTC day) never makes a
// row taller or the game smaller. Run with the special forced to each stand (the page's clock set to a day where that
// stand is the special; the results are keyed by the special the page shows) on an upright Android tablet, where the game's free window is the tightest: every row keeps
// the height it has on a day whose special is out of sight, the window's scale stays the same and text stays ≥ 11 px.
// Deterministic: it no longer depends on which day CI runs.
// Card SNACK-DAY: the same in a phone's Games tab with a busy counter (360 × 640 and an iPhone 13, English and Turkish,
// letters as wide as DejaVu Sans): on every day the counter stands still, fits at its own size and keeps its 44 px
// buttons. On some days it switched between two sizes for ever, or its foot was cut off. PART=tablet / PART=phone runs one.
//   npm run build && (cd apps/server && npx wrangler dev --port 8787) and a video at :5300 (see tablet/run.cjs)
//   NODE_PATH=$(npm root -g) node scripts/harness/snack-special/run.cjs [http://localhost:8787] [video url]
const { chromium, devices } = require('playwright');

const SITE = process.argv[2] || 'http://localhost:8787';
const VIDEO = process.argv[3] || 'http://localhost:5300/video.webm';
// A UTC day for each stand being the special (specialOf(dayNumber()), days since 1970: packages/shared/src/games/snack-bar.ts).
const DAYS = {
  nachos: '2026-11-10', hotdog: '2026-11-11', popcorn: '2026-11-12', 'ice-cream': '2026-11-13',
  arcade: '2026-11-14', soda: '2026-11-18', candy: '2026-11-20', 'second-counter': '2026-11-26',
};
let fails = 0;
const check = (ok, label, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${extra ? ` → ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : ''}`);
  if (!ok) fails++;
};

async function snackAt(browser, day) {
  const ctx = await browser.newContext({ ...devices['Galaxy Tab S4'], viewport: { width: 768, height: 1024 } });
  await ctx.addInitScript((at) => {
    // The page's clock on that day (time still runs): the special is worked out from today's date.
    const Real = Date;
    const offset = at - Real.now();
    class Fake extends Real {
      constructor(...a) {
        super(...(a.length ? a : [Real.now() + offset]));
      }
      static now() {
        return Real.now() + offset;
      }
    }
    globalThis.Date = Fake;
    if (location.port !== '8787') return;
    localStorage.setItem('lang', 'en');
    localStorage.setItem('tipsSeen', '1');
    localStorage.setItem('opt:autoInvite', '0');
    localStorage.setItem('snackBar:howSeen', '1');
  }, Date.parse(`${day}T12:00:00Z`));
  const page = await ctx.newPage();
  await page.goto(`${SITE}/r/snk${Math.random().toString(36).slice(2, 7)}`);
  await page.fill('#name', 'Alex');
  await page.click('#name-form button.primary');
  await page.waitForSelector('.room');
  // CI (16 Nov 2026): a link sent before the room's live connection was open got lost on a slow runner (no item after
  // 20 s). Wait for the connection, and send the link again once if no item shows.
  await page.waitForSelector('.room-title-dot[data-status="open"]', { state: 'attached', timeout: 20000 }).catch(() => {});
  const send = () =>
    page.evaluate((v) => {
      const i = document.querySelector('#media-input');
      i.value = v;
      i.form.requestSubmit();
    }, VIDEO);
  await send();
  // CI3: the state itself, with room for a slow runner (8 s timed out now and then; adding the item waits on the server).
  const added = () => page.waitForFunction(() => document.querySelector('.room.has-item'), null, { timeout: 10000, polling: 100 });
  await added().catch(async () => {
    await send();
    await added();
  });
  await page.waitForSelector('#dock-game', { timeout: 8000 });
  await page.evaluate(() => document.querySelector('#dock-game')?.click());
  await page.waitForSelector('#game-menu:not([hidden]) [data-tab="side"]');
  await page.evaluate(() => document.querySelector('#game-menu [data-tab="side"]')?.click());
  await page.waitForSelector('#game-menu:not([hidden]) [data-solo="snack"]', { state: 'visible' });
  await page.evaluate(() => document.querySelector('#game-menu [data-solo="snack"]')?.click());
  // A shown row (the window stays hidden until it settles; by then the cheapest stands may be folded away).
  await page.waitForSelector('#game-stage:not([hidden]):not([data-fonts]) .sb-row:not([hidden])', { timeout: 8000 });
  // Measure once the window has settled: the same numbers four times in a row, 150 ms apart (its fit and rows change
  // while it opens).
  const measure = () => page.evaluate(() => {
    const s = document.querySelector('#game-stage');
    const fit = Number(getComputedStyle(s).getPropertyValue('--fit')) || 1;
    const texts = [...s.querySelectorAll('.game-stage-body *')].filter((e) => !e.closest('[aria-hidden="true"], svg') && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && e.getBoundingClientRect().width > 0);
    const rows = [...s.querySelectorAll('.sb-row')].filter((r) => !r.hidden && r.offsetHeight);
    return {
      fit: Math.round(fit * 1000) / 1000,
      minText: Math.round(Math.min(...texts.map((e) => parseFloat(getComputedStyle(e).fontSize) * fit)) * 10) / 10,
      rows: Object.fromEntries(rows.map((r) => [r.dataset.stand, r.offsetHeight])),
      locked: rows.filter((r) => r.classList.contains('locked')).map((r) => r.dataset.stand),
      special: s.querySelector('.sb-row.special')?.dataset.stand ?? null,
      tag: s.querySelector('.sb-row.special .sb-tag')?.textContent ?? '',
    };
  });
  let g = await measure();
  for (let t = 0, same = 0; t < 40 && same < 3; t++) {
    await page.waitForTimeout(150);
    const next = await measure();
    same = JSON.stringify(next) === JSON.stringify(g) && Object.keys(next.rows).length ? same + 1 : 0;
    g = next;
  }
  await ctx.close();
  return g;
}

/** A phone's Games tab with a busy counter, the page's day moved from special to special without a reload. */
async function phoneDays(browser, device, lang) {
  const ctx = await browser.newContext({ ...devices[device] });
  await ctx.addInitScript((lang) => {
    const Real = Date;
    globalThis.__shift = 0;
    class Fake extends Real {
      constructor(...a) {
        super(...(a.length ? a : [Real.now() + globalThis.__shift]));
      }
      static now() {
        return Real.now() + globalThis.__shift;
      }
    }
    globalThis.Date = Fake;
    for (const [k, v] of Object.entries({ lang, name: 'Alex', avatar: 'wizard', tipsSeen: '1', 'opt:autoInvite': '0', 'snackBar:howSeen': '1' })) localStorage.setItem(k, v);
    // The widest letters a device draws our text with (DejaVu Sans on Ubuntu; Verdana has the same widths).
    addEventListener('DOMContentLoaded', () => {
      const wide = new CSSStyleSheet();
      wide.replaceSync("* { font-family: Verdana, 'DejaVu Sans', sans-serif !important; }");
      document.adoptedStyleSheets = [...document.adoptedStyleSheets, wide];
    });
  }, lang);
  const page = await ctx.newPage();
  await page.goto(`${SITE}/r/snp${Math.random().toString(36).slice(2, 7)}?debug=1#back`);
  await page.waitForFunction(() => !!window.__swmLab && document.querySelector('.status')?.dataset.status === 'open', null, { timeout: 20000 });
  const run = (id, arg) => page.evaluate(([i, a]) => window.__swmLab.run(i, a).then((l) => l.text), [id, arg]);
  await run('games.open.snack');
  await page.waitForFunction(() => window.__swmLab.list().some((c) => c.id === 'snackBar.levels'), null, { timeout: 15000 });
  for (let i = 0; i < 3; i++) await run('friends.add');
  await run('games.together');
  await run('snackBar.levels');
  await run('snackBar.coins', '5000000000');
  const out = [];
  for (const [stand, day] of Object.entries(DAYS)) {
    await page.evaluate((at) => (globalThis.__shift += at - Date.now()), Date.parse(`${day}T12:00:00Z`));
    await page.waitForFunction((id) => document.querySelector(`.sb-row[data-stand="${id}"]`)?.classList.contains('special'), stand, { timeout: 5000 });
    // It may settle for a moment (a new day, the game's own second), then 45 frames must all look the same.
    const seen = await page.evaluate(async () => {
      const s = document.querySelector('#game-stage');
      const look = () => {
        const box = s.querySelector('.sb');
        const rows = [...s.querySelectorAll('.sb-row')].filter((r) => !r.hidden && r.offsetHeight);
        return JSON.stringify({ fit: Math.round((Number(getComputedStyle(s).getPropertyValue('--fit')) || 1) * 1000) / 1000, over: Math.max(0, box.scrollHeight - box.clientHeight - 1), rows: rows.map((r) => r.offsetHeight + (r.classList.contains('special') ? '*' : '')) });
      };
      const frame = () => new Promise((r) => requestAnimationFrame(r));
      for (let i = 0; i < 30; i++) await frame();
      const looks = new Set();
      for (let i = 0; i < 45; i++) {
        looks.add(look());
        await frame();
      }
      const small = [...s.querySelectorAll('.sb button')].filter((b) => b.getClientRects().length && !b.matches('.sb-scene, .sb-customer, .sb-guest')).map((b) => [b.className.split(' ')[0], Math.round(b.getBoundingClientRect().height)]).filter(([, h]) => h < 43.5);
      return { looks: [...looks].map((l) => JSON.parse(l)), small };
    });
    out.push({ stand, ...seen });
  }
  if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/snack-special-${device.replace(/\W+/g, '-').toLowerCase()}-${lang}.png` });
  await ctx.close();
  return out;
}

async function phones(browser) {
  const pages = ['Galaxy S5', 'iPhone 13'].flatMap((device) => ['en', 'tr'].map((lang) => [device, lang]));
  const results = await Promise.all(pages.map(([device, lang]) => phoneDays(browser, device, lang)));
  pages.forEach(([device, lang], i) => {
    for (const g of results[i]) {
      const label = `${device} ${lang}, ${g.stand} special`;
      check(g.looks.length === 1, `${label}: the counter stands still`, g.looks.length === 1 ? '' : g.looks.slice(0, 4));
      check(g.looks.every((l) => l.fit >= 0.995 && l.over === 0), `${label}: it fits at its own size`, g.looks[0]);
      check(g.small.length === 0, `${label}: every button keeps 44 px`, g.small.length ? g.small : '');
    }
  });
}

(async () => {
  if (process.env.PART === 'phone') {
    const browser = await chromium.launch();
    await phones(browser);
    await browser.close();
    console.log(fails ? `\n✗ ${fails} check(s) failed` : '\n✓ The daily special never moves the Snack Bar on a phone');
    process.exit(fails ? 1 : 0);
  }
  const reachable = await fetch(VIDEO, { method: 'HEAD' }).then((r) => r.ok, () => false);
  if (!reachable) {
    console.log(`✗ No video at ${VIDEO}`);
    process.exit(2);
  }
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  // Keyed by the special the page shows (the page's day decides it, in the browser's own time zone).
  const results = [];
  for (const day of Object.values(DAYS)) results.push({ day, ...(await snackAt(browser, day)) });
  if (process.env.SNACK_DEBUG) console.log(JSON.stringify(results, null, 1));
  // The baseline: a day whose special is not among the rows shown.
  const base = results.find((g) => !g.special || !(g.special in g.rows));
  check(!!base, 'a day with the special out of sight exists (the baseline)', base ?? results);
  // A locked stand (the next one to open) is never the special: only the open ones need a day.
  const shown = Object.keys(base?.rows ?? {}).filter((id) => !base.locked.includes(id));
  const covered = new Set(results.filter((g) => g.special && g.special in g.rows).map((g) => g.special));
  check(shown.length > 0 && shown.every((id) => covered.has(id)), `every stand shown is the special on one of the days (${shown.join(', ')})`, [...covered]);
  for (const g of results) {
    if (!base || !g.special || !(g.special in g.rows)) continue;
    check(/×2/.test(g.tag), `${g.special} special (${g.day}): its row shows the tag`, g.tag);
    const taller = Object.entries(g.rows).filter(([id, h]) => base.rows[id] !== undefined && h > base.rows[id] + 1);
    check(taller.length === 0, `${g.special} special: no row grows`, { rows: g.rows, base: base.rows });
    check(g.fit >= base.fit - 0.005, `${g.special} special: the game is not scaled smaller`, { fit: g.fit, base: base.fit });
    check(g.minText >= 11, `${g.special} special: text stays ≥ 11 px`, g.minText);
  }
  if (process.env.PART !== 'tablet') await phones(browser);
  await browser.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : '\n✓ The daily special never shrinks the Snack Bar');
  process.exit(fails ? 1 : 0);
})();
