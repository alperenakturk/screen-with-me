// Card MUS3: a pasted song list. Pasting several "Artist – Title" lines into the link box puts them in the queue as
// songs still to find (a note says how many); the room finds the first on YouTube and plays it, the next one is found
// ahead; the playing song shows "From your list: …" with "Wrong song?", which plays another result; a song nothing is
// found for says so with "Find"; plain multi-line words (not a song list) stay words in the box. Computer (EN) and
// phone (TR). Needs a local lab server (made-up YouTube matches; no quota) and YouTube's stand-in player.
//   npm run build && (cd apps/server && npx wrangler dev --port 8787 --var SWM_LAB_SERVER:1)
//   node scripts/harness/song-list/run.cjs [http://localhost:8787] [out-dir]
const { chromium, devices } = require('playwright');
const { fakeYouTube } = require('../fake-youtube.cjs');
const { phoneReady } = require('../phone-ready.cjs');

const SITE = process.argv[2] || 'http://localhost:8787';
const OUT = process.argv[3] || require('os').tmpdir();
let fails = 0;
const check = (ok, label, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && extra ? ` → ${extra}` : ''}`);
  if (!ok) fails++;
};
const paste = (page, text) =>
  page.evaluate((t) => {
    const box = document.querySelector('#media-input');
    box.focus();
    const data = new DataTransfer();
    data.setData('text/plain', t);
    box.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  }, text);
const embedId = (page) => page.evaluate(() => document.querySelector('#player iframe')?.src.match(/\/embed\/([A-Za-z0-9_-]{11})/)?.[1] ?? null);
const rows = (page) => page.evaluate(() => [...document.querySelectorAll('#queue .queue-item')].map((li) => li.textContent));

(async () => {
  const browser = await chromium.launch();
  for (const [label, options, lang] of [
    ['computer', { viewport: { width: 1366, height: 768 } }, 'en'],
    ['phone', { ...devices['Pixel 7'] }, 'tr'],
  ]) {
    const ctx = await browser.newContext(options);
    await fakeYouTube(ctx);
    await ctx.addInitScript((l) => {
      try {
        localStorage.setItem('tipsSeen', '1');
        localStorage.setItem('lang', l);
        localStorage.setItem('opt:autoInvite', '0');
      } catch {}
    }, lang);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const tag = Math.random().toString(36).slice(2, 8);
    await page.goto(`${SITE}/r/sl${tag}`);
    await page.fill('#name', 'Alex');
    await page.click('#name-form button.primary');
    await page.waitForSelector('.room');
    await phoneReady(page);
    const phone = label === 'phone';
    if (phone) await page.click('#ph-tab-search');

    // Plain words over two lines are not a song list: they stay in the box as words.
    await paste(page, 'This is a long sentence about the film we watched last night and how much we liked it.\nAnother long sentence follows here with many many words in it to make it long.');
    await page.waitForFunction(() => document.querySelector('#media-input').value.length > 20, null, { timeout: 5000 }).catch(() => {});
    check((await page.inputValue('#media-input')).startsWith('This is a long sentence'), `${label}: plain lines stay words in the box`);
    check((await rows(page)).length === 0, `${label}: …and nothing goes to the queue`);
    await page.fill('#media-input', '');

    // A song list.
    const list = [`1. Queen ${tag} - Bohemian Rhapsody`, `2. Adele ${tag} - Hello (4:55)`, `3. Nomatch ${tag} - Nothing`, `4. Yellow by Coldplay ${tag}`].join('\n');
    await paste(page, list);
    const note = await page.waitForFunction(() => document.querySelector('#media-done:not([hidden])')?.textContent, null, { timeout: 8000 }).then((h) => h.jsonValue(), () => '');
    check(/4 (songs added|şarkı eklendi)/.test(note), `${label}: the note says four songs were added`, note);
    check((await page.inputValue('#media-input')) === '', `${label}: the box is empty again`);
    const now = await page.waitForFunction(() => document.querySelector('.song-now')?.title, null, { timeout: 10000 }).then((h) => h.jsonValue(), () => '');
    check(now.includes(`Queen ${tag} – Bohemian Rhapsody`), `${label}: the first song is found and plays, with "♪ Wrong song?" beside Next (what was pasted as its tooltip)`, now);
    const first = await page.waitForFunction(() => document.querySelector('#player iframe')?.src.match(/\/embed\/([A-Za-z0-9_-]{11})/)?.[1], null, { timeout: 10000 }).then((h) => h.jsonValue(), () => null);
    check(!!first, `${label}: its YouTube video is in the player`);
    if (!phone) await page.click('.tab[data-tab="queue"]').catch(() => {});
    await page.waitForFunction((t) => [...document.querySelectorAll('#queue .queue-item')].some((li) => li.textContent.includes(`Adele ${t} – Hello`) && li.querySelector('.song-row button')), tag, { timeout: 8000 }).catch(() => {});
    const queued = await rows(page);
    check(queued.length === 3 && /Adele .* – Hello/.test(queued[0]) && /(Wrong song\?|Yanlış şarkı mı\?)/.test(queued[0]), `${label}: the next song is found ahead, with "Wrong song?"`, JSON.stringify(queued));
    check(/(Found when it’s next|Sırası gelince bulunur)/.test(queued[1]) && /(Found when it’s next|Sırası gelince bulunur)/.test(queued[2]), `${label}: the others wait as songs still to find`, JSON.stringify(queued));
    check(await page.evaluate(() => document.querySelectorAll('#queue .queue-item')[1].querySelector('button[title]:disabled') !== null), `${label}: a song still to find can't be played yet (▶ is off)`);
    await page.screenshot({ path: `${OUT}/song-list-${label}.png` });

    // "Wrong song?" on the playing song: another result plays.
    // (The player may load the other video in place, so the title says which result plays: the lab names them.)
    const title = () => page.evaluate(() => document.querySelector('#now-title')?.textContent ?? '');
    const before = await title();
    await page.evaluate(() => document.querySelector('.song-now').click());
    const other = await page.waitForFunction(() => /lab result 2/.test(document.querySelector('#now-title')?.textContent ?? ''), null, { timeout: 10000 }).then(() => true, () => false);
    check(/lab result 1/.test(before) && other, `${label}: "Wrong song?" plays another result`, `${before} → ${await title()} (${await embedId(page)})`);

    // Next: Adele plays, "Nomatch" is not found (says so, with Find) and is passed by: Coldplay is found ahead.
    await page.evaluate(() => document.querySelector('#skip').click());
    await page.waitForFunction((t) => document.querySelector('.song-now')?.title.includes(`Adele ${t}`), tag, { timeout: 10000 }).catch(() => {});
    await page.waitForFunction(() => [...document.querySelectorAll('#queue .queue-item')].some((li) => /(Not found on YouTube|YouTube’da bulunamadı)/.test(li.textContent)), null, { timeout: 10000 }).catch(() => {});
    const later = await rows(page);
    check(later.some((r) => /(Not found on YouTube|YouTube’da bulunamadı)/.test(r) && /(Find|Bul)/.test(r)), `${label}: a song nothing is found for says so, with "Find"`, JSON.stringify(later));
    await page.waitForFunction(() => [...document.querySelectorAll('#queue .queue-item')].some((li) => /Coldplay/.test(li.textContent) && /(Wrong song\?|Yanlış şarkı mı\?)/.test(li.textContent)), null, { timeout: 10000 }).catch(() => {});
    check((await rows(page)).some((r) => /Coldplay .* – Yellow/.test(r) && /(Wrong song\?|Yanlış şarkı mı\?)/.test(r)), `${label}: the song after it is found instead ("Title by Artist" turned around)`, JSON.stringify(await rows(page)));
    await page.screenshot({ path: `${OUT}/song-list-${label}-later.png` });
    check(errors.length === 0, `${label}: no page errors`, errors.join(' | '));
    await ctx.close();
  }
  await browser.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : '\n✓ Pasted song lists fill the queue and play');
  process.exit(fails ? 1 : 0);
})();
