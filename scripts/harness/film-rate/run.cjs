// Card FR1 + FR2: "Rate the film" through the real UI. Alex (host, laptop) gets the end-of-film offer (Test Lab
// `rate.filmEnded` fakes the end; Sam, a guest, never gets it) and starts the poll from it (on the film page the
// rail's ⭐ does it too; on the plain site the button stays hidden, checked here). Alex and Sam (a phone) each go
// through the six questions (half stars, people, again, who picks next, one typed word), send, and both see the same
// results card (FR3 design A): everyone's seat and score, the verdict tiles, the word cloud; the window fits without scrolling, its
// targets are big enough, nothing errors. "To the chat" closes it and opens the chat.
//
//   wrangler dev with the lab flag (CI), then: NODE_PATH=$(npm root -g) node scripts/harness/film-rate/run.cjs [site]
const { chromium, devices } = require('playwright');

const SITE = process.argv[2] || 'http://localhost:8787';
let failed = 0;
const check = (ok, label, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${detail === undefined ? '' : ` → ${JSON.stringify(detail)}`}`);
};
const lab = async (page, id, arg) => (await page.evaluate(async ([c, a]) => (await window.__swmLab.run(c, a)).text, [id, arg])).replace(/^▶ /, '');
const state = async (page) => JSON.parse(await lab(page, 'film.rate.state'));

async function join(browser, options, room, name) {
  const ctx = await browser.newContext(options);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    try {
      localStorage.setItem('tipsSeen', '1');
    } catch {}
  });
  await page.goto(`${SITE}/r/${room}?debug=1`);
  await page.fill('#name', name);
  await page.click('#name-form button.primary');
  await page.waitForSelector('#chat-input', { state: 'attached' });
  return { ctx, page, errors };
}

/** The open window: inside the screen, nothing scrolls, every button ≥ 24 px (44 px on a phone for the choices). */
const fit = (page) =>
  page.evaluate(() => {
    const card = document.querySelector('.fr-card');
    if (!card) return null;
    const r = card.getBoundingClientRect();
    const small = [...card.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().width > 0).filter((b) => {
      const s = b.getBoundingClientRect();
      return s.width < 24 || s.height < 24;
    });
    return {
      inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1,
      scrolls: card.scrollHeight > card.clientHeight + 2 || document.scrollingElement.scrollWidth > innerWidth + 1,
      small: small.map((b) => b.getAttribute('aria-label') || b.textContent),
    };
  });

/** One person's way through the questions. */
async function answer(page, label, { star, most, again, next, word }) {
  await page.waitForSelector('.fr-card.fr-ask', { timeout: 8000 });
  const box = await fit(page);
  check(box?.inside && !box.scrolls && box.small.length === 0, `${label}: the questions fit, no scrolling, targets ≥ 24 px`, box);
  check((await page.isDisabled('.fr-next')) === true, `${label}: "Next" waits for the stars`);
  await page.click(`.fr-half[aria-label="${star} stars"]`);
  check((await page.textContent('.fr-value')) === `${star} / 5`, `${label}: a half star is taken (${star})`, await page.textContent('.fr-value'));
  await page.click('.fr-next');
  check((await state(page)).step === 'most', `${label}: on to "Who liked the film most?"`);
  await page.click(`.fr-most .fr-chip:has-text("${most}")`);
  // "Who liked it least?" is skipped.
  await page.click('.fr-skip');
  await page.click(`.fr-again .fr-chip:has-text("${again}")`);
  check((await state(page)).step === 'next', `${label}: then "Who should pick the next film?"`);
  await page.click(`.fr-nextpick .fr-chip:has-text("${next}")`);
  check((await state(page)).step === 'word', `${label}: the last question is the one typed word`);
  const box2 = await fit(page);
  check(box2?.inside && !box2.scrolls && box2.small.length === 0, `${label}: the word question fits too`, box2);
  await page.fill('input.fr-word', word);
  await page.press('input.fr-word', 'Enter');
}

(async () => {
  const browser = await chromium.launch();
  const room = `fr${Math.random().toString(36).slice(2, 8)}`;
  const alex = await join(browser, { viewport: { width: 1366, height: 768 } }, room, 'Alex');
  const sam = await join(browser, { ...devices['iPhone 13'] }, room, 'Sam');
  const a = alex.page;
  const s = sam.page;
  check((await state(a)).button === false, 'on the plain site the rail has no ⭐ (film page only)');
  check((await lab(s, 'film.rate')) === 'not host', 'a guest cannot start it from the lab either');
  // FR2: the end-of-film offer: the host only, a calm card (no dialog); "Rate it" starts the poll.
  check((await lab(s, 'rate.filmEnded')) === 'not host', 'a guest is never offered the poll');
  await lab(a, 'rate.filmEnded');
  await a.waitForSelector('.fr-offer', { timeout: 8000 });
  check((await state(a)).offer === true && !(await a.isVisible('.dialog-backdrop')), 'the host gets the calm "The film is over" card, no dialog');
  await a.click('.fr-offer .btn.primary');
  await answer(a, 'host', { star: 4.5, most: 'Sam', again: 'Yes', next: 'Sam', word: 'Fun' });
  check((await state(a)).offer === false, 'the offer card goes once the poll starts');
  await a.waitForSelector('.fr-card.fr-wait');
  check((await a.textContent('.fr-count')).includes('1 of 2'), 'the host waits: 1 of 2 answered', await a.textContent('.fr-count'));
  check(await a.isVisible('.fr-wait .btn.primary'), 'the host can show the results now');
  await answer(s, 'guest (phone)', { star: 3.5, most: 'Sam', again: 'Maybe', next: 'Sam', word: 'fun' });
  for (const [who, page] of [['host', a], ['guest', s]]) {
    await page.waitForSelector('.fr-card.fr-results', { timeout: 8000 });
    const st = await state(page);
    check(st.view === 'results' && st.results?.votes === 2 && st.results.stars === 4, `${who}: the results card shows 4.0 from 2 people`, st.results);
    const text = await page.textContent('.fr-card');
    // FR3 (design A): the "Liked it most" tile: 🙈 Nope!, Guess Sam, Really Alex ★4.5.
    const most = await page.evaluate(() => {
      const t = document.querySelector('.fr-tile');
      return t ? { label: t.querySelector('.fr-label')?.textContent, verdict: t.querySelector('.fr-verdict')?.className, text: t.textContent } : null;
    });
    check(most?.label === 'Liked it most' && /fr-miss/.test(most.verdict ?? '') && /Nope!/.test(most.text) && /Guess\S*\s?Sam/.test(most.text) && /Really\S*\s?Alex ★4\.5/.test(most.text), `${who}: the "Liked it most" tile: the room guessed Sam, really Alex (4.5)`, most);
    const seats = await page.$$eval('.fr-seat', (n) => n.map((x) => x.textContent));
    check(seats.length === 2 && seats.some((x) => /Alex★4\.5/.test(x)) && seats.some((x) => /Sam★3\.5/.test(x)) && !(await page.$('.fr-chart, .fr-hist, .fr-tag')), `${who}: everyone's seat with their own score; no histogram, no score chips`, seats);
    check(/Fun×2/.test(text) && /👍 1🤔 1👎 0/.test(text) && /Picks the next film/.test(text), `${who}: the word cloud (Fun ×2), again and who picks next`, text);
    const box = await fit(page);
    check(box?.inside && !box.scrolls && box.small.length === 0, `${who}: the results fit, no scrolling`, box);
  }
  await s.click('.fr-results .btn.primary');
  await s.waitForTimeout(400);
  check(!(await s.isVisible('.fr-card')), '"To the chat" closes the card');
  check(await a.isVisible('.fr-card'), 'it closes for that person only');
  await a.click('.fr-results .fr-nav .btn:not(.primary)');
  await s.waitForTimeout(600);
  check((await state(a)).poll === null && (await state(s)).poll === null, 'the host closes it for everyone');
  // QA26 (27 Nov sweep): in Turkish a half star reads "3,5 / 5" (decimal comma), never "3.5".
  {
    const room2 = `frtr${Math.random().toString(36).slice(2, 7)}`;
    const robin = await join(browser, { viewport: { width: 1366, height: 768 } }, room2, 'Robin');
    await robin.page.evaluate(() => localStorage.setItem('lang', 'tr'));
    await robin.page.reload();
    await robin.page.waitForSelector('#chat-input', { state: 'attached' });
    await lab(robin.page, 'film.rate');
    await robin.page.waitForSelector('.fr-card', { timeout: 8000 });
    await robin.page.click('.fr-half[aria-label="3,5 yıldız"]', { timeout: 5000 }).catch(() => {});
    const shown = await robin.page.evaluate(() => {
      const value = document.querySelector('.fr-value');
      return value ? value.textContent : null;
    });
    check(shown === '3,5 / 5', 'Turkish: a half star reads "3,5 / 5" (its button is named "3,5 yıldız")', shown);
    await robin.ctx.close();
  }
  check(alex.errors.length === 0 && sam.errors.length === 0, 'no page errors', [...alex.errors, ...sam.errors]);

  // FR3: the results card (Test Lab `rate.demo`: 2, 4, 8 people with long names, everyone the same) fits without
  // scrolling at 1366, 1920, a phone and the smallest phone, in English and Turkish, and in every theme; names never
  // wrap, the histogram is gone, everyone's seat shows, the verdicts are right ("same" when all scores are equal).
  const THEMES = ['gece', 'matinee', 'okyanus', 'gunbatimi', 'neon', 'lokum', 'binbirgece', 'sinema', 'acikhava', 'tren'];
  const WANT = { 2: ['hit', 'split'], 4: ['split', 'miss'], 8: ['miss', 'split'], same: ['same'] };
  for (const [label, options] of [
    ['1366', { viewport: { width: 1366, height: 768 } }],
    ['1920', { viewport: { width: 1920, height: 1080 } }],
    ['phone', devices['iPhone 13']],
    ['small phone', devices['iPhone SE']],
  ]) {
    for (const lang of ['en', 'tr']) {
      const room3 = `frd${Math.random().toString(36).slice(2, 7)}`;
      const p = await join(browser, options, room3, 'Alex');
      await p.page.evaluate((l) => localStorage.setItem('lang', l), lang);
      await p.page.reload();
      await p.page.waitForSelector('#chat-input', { state: 'attached' });
      // Every theme at 1366 in English; the usual theme elsewhere.
      for (const theme of label === '1366' && lang === 'en' ? THEMES : ['gece']) {
        await p.page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
        for (const kind of ['2', '4', '8', 'same']) {
          const r = JSON.parse(await lab(p.page, 'rate.demo', kind));
          const ok = r.fits && !r.scrolls && r.wraps.length === 0 && !r.histogram && r.seats === (kind === '8' ? 8 : kind === '4' ? 4 : 2) && JSON.stringify(r.verdicts) === JSON.stringify(WANT[kind]);
          check(ok, `FR3 ${label} ${lang} ${theme} ${kind === 'same' ? 'same score' : `${kind} people`}: fits, no scrolling, no wrapped name, verdicts ${WANT[kind].join(' / ')}`, r);
        }
      }
      check(p.errors.length === 0, `FR3 ${label} ${lang}: no page errors`, p.errors);
      await p.ctx.close();
    }
  }
  await browser.close();
  console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
  process.exit(failed ? 1 : 0);
})();
