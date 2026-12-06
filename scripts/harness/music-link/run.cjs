// Card MUS2: a Spotify / Apple Music / TIDAL / Deezer list link in the add box (typed, or pasted anywhere in the room) and in
// a chat message shows the "can't open from a link" card with "📷 From a screenshot" (opens the file picker), "Paste
// the song names" (the screenshot box, empty) and the YouTube Music tip; a YouTube Music list link does not;
// the Test Lab's `music.link` agrees; the card fits a phone. Made-up list ids, nothing is fetched from the services.
//   npm run build && (cd apps/server && npx wrangler dev --port 8787 --var SWM_LAB_SERVER:1)
//   NODE_PATH=$(npm root -g) node scripts/harness/music-link/run.cjs [http://localhost:8787] [out-dir]
const { chromium, devices } = require('playwright');
const path = require('path');

const SITE = process.argv[2] || 'http://localhost:8787';
const OUT = process.argv[3] || require('os').tmpdir();
const LINKS = {
  Spotify: 'https://open.spotify.com/playlist/0LabSampleList0000000?si=lab',
  'Apple Music': 'https://music.apple.com/us/playlist/lab-sample/pl.0000000000000000000000000000lab0',
  TIDAL: 'https://tidal.com/browse/playlist/00000000-0000-4000-8000-00000000lab0',
  Deezer: 'https://link.deezer.com/s/30labSample',
};
let fails = 0;
const check = (ok, label, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${extra ? ` → ${extra}` : ''}`);
  if (!ok) fails++;
};

(async () => {
  const browser = await chromium.launch();
  for (const [label, options, lang] of [
    ['computer', { viewport: { width: 1366, height: 768 } }, 'en'],
    ['phone', devices['iPhone 13'], 'tr'],
  ]) {
    const ctx = await browser.newContext(options);
    await ctx.addInitScript((l) => {
      try {
        localStorage.setItem('tipsSeen', '1');
        localStorage.setItem('lang', l);
        localStorage.setItem('opt:autoInvite', '0');
      } catch {}
    }, lang);
    const page = await ctx.newPage();
    const problems = [];
    page.on('pageerror', (e) => problems.push(e.message));
    ctx.on('request', (r) => /spotify|apple\.com|tidal|deezer/.test(new URL(r.url()).hostname) && problems.push(`fetched ${r.url()}`));
    await page.goto(`${SITE}/r/mus${Math.random().toString(36).slice(2, 8)}?debug=1`);
    await page.fill('#name', 'Alex');
    await page.click('#name-form button.primary');
    await page.waitForSelector('.room');
    const searchTab = async () => {
      if (!(await page.isVisible('#media-input'))) await page.click('#ph-tab-search');
    };
    const submit = async (link) => {
      await searchTab();
      await page.fill('#media-input', link);
      await page.click('#media-form button[value=enqueue]');
    };
    const card = () =>
      page.evaluate(() => {
        const c = document.querySelector('.music-card.in-add');
        if (!c) return null;
        const r = c.getBoundingClientRect();
        return {
          service: c.getAttribute('data-service'),
          text: c.textContent,
          inView: r.left >= 0 && r.right <= innerWidth + 0.5,
          pageScrolls: document.documentElement.scrollWidth > innerWidth,
          buttons: [...c.querySelectorAll('button')].map((b) => Math.round(b.getBoundingClientRect().height)),
        };
      });

    for (const [service, link] of Object.entries(LINKS)) {
      await submit(link);
      await page.waitForSelector(`.music-card.in-add[data-service="${service}"]`, { timeout: 5000 }).catch(() => {});
      const c = await card();
      const words = lang === 'tr' ? /çalma listelerini linkten açamıyor.*Ekran görüntüsünden.*Şarkı adlarını yapıştır.*YouTube Music/ : /can't open .* playlists from a link.*From a screenshot.*Paste the song names.*YouTube Music/;
      check(c?.service === service && words.test(c.text) && c.text.includes(service), `${label}: a ${service} link shows the card in the add box`, c ? c.text : 'no card');
      if (service === 'Spotify') {
        check(c.inView && !c.pageScrolls && c.buttons.every((h) => h >= 24), `${label}: the card fits, buttons ≥ 24 px`, JSON.stringify(c));
        await page.screenshot({ path: path.join(OUT, `music-link-${label}.png`) });
        const queued = await page.evaluate(() => document.querySelectorAll('#queue-list li, .queue-item').length);
        check(queued === 0 && !(await page.isVisible('#ext-dialog')), `${label}: nothing queued, no "Go to the film" question`);
      }
    }
    // The main way: 📷 opens the file picker in the same click.
    const chooser = page.waitForEvent('filechooser', { timeout: 3000 }).then(() => true, () => false);
    await page.click('.music-card.in-add [data-music=shot]');
    check(await chooser, `${label}: "📷 From a screenshot" opens the picture picker`);
    check(!(await page.$('.music-card.in-add')), `${label}: the card goes once a way is picked`);
    // "Paste the song names": the screenshot box, empty, waiting for names.
    await submit(LINKS.TIDAL);
    await page.click('.music-card.in-add [data-music=names]');
    await page.waitForSelector('.shot-dialog', { timeout: 5000 }).catch(() => {});
    const box = await page.evaluate(() => ({ open: !!document.querySelector('.shot-dialog'), focused: document.activeElement?.classList.contains('shot-lines'), status: document.querySelector('.shot-status')?.textContent, add: document.querySelector('[data-shot=add]')?.disabled }));
    check(box.open && box.focused && /song names|şarkı adlarını/i.test(box.status ?? '') && box.add, `${label}: "Paste the song names" opens the box empty, focused, "Add" off until there are lines`, JSON.stringify(box));
    await page.keyboard.type('Alex Rivers – Night Drive');
    check(await page.evaluate(() => !document.querySelector('[data-shot=add]').disabled), `${label}: a typed line turns "Add" on`);
    await page.keyboard.press('Escape');

    // Not for the card: Deezer (lane A reads it, MUS4) and YouTube Music (it queues its songs, CR2).
    for (const link of ['https://music.youtube.com/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG']) {
      await submit(link);
      await page.waitForTimeout(600); // wait-ok: proving a card does NOT appear needs a short quiet time
      check(!(await page.$('.music-card.in-add')), `${label}: ${new URL(link).hostname} shows no card`);
      await page.evaluate(() => document.getElementById('ext-dialog')?.open && document.getElementById('ext-dialog').close());
    }

    // In the chat: a message with a Spotify link gets the card; its button opens the box.
    if (label === 'phone') await page.click('#ph-tab-room').catch(() => {});
    await page.fill('#chat-input', `our list for tonight ${LINKS.Spotify}`);
    await page.press('#chat-input', 'Enter');
    await page.waitForSelector('.chat-line .music-card[data-service="Spotify"]', { timeout: 8000 }).catch(() => {});
    const inChat = await page.$('.chat-line .music-card[data-service="Spotify"]');
    check(!!inChat, `${label}: a chat message with a Spotify list link shows the card`);
    if (inChat) {
      await page.click('.chat-line .music-card [data-music=names]');
      check(!!(await page.waitForSelector('.shot-dialog', { timeout: 5000 }).catch(() => null)), `${label}: the chat card's "Paste the song names" opens the box`);
      await page.keyboard.press('Escape');
    }

    const lab = await page.evaluate(async () => (await window.__swmLab.run('music.link')).text);
    check(!/✗/.test(lab) && (lab.match(/✓/g) ?? []).length === 6, `${label}: Test Lab music.link`, lab);
    check(problems.length === 0, `${label}: no page error, nothing fetched from the music services`, problems.join(' | '));
    await ctx.close();
  }
  await browser.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nall checks passed');
  process.exit(fails ? 1 : 0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
