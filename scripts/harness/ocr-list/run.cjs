// Card MUS5: "📷 Songs from a screenshot". On the built site with its real security headers (wrangler dev serves
// _headers): each sample screenshot (samples/*.png, made-up songs drawn like music apps; make-samples.cjs) picked with
// the source menu's 📷 (card MUS6) gives ≥ 90 % of its songs exactly right, one line per song, read on the device: no request leaves our own address
// and no CSP error (only /ocr/*'s own policy has 'wasm-unsafe-eval', W9-3). Also: a second screenshot adds its lines below,
// "Add" hands the lines to MUS3's song list (they join the queue as songs to find), only 📷 or a picture pasted / dropped
// into the link box starts the reader (MUS6; a picture pasted elsewhere does not), no 📷 button in the add-box row, a photo with no
// song list says "No song list found in this picture" and adds nothing, Esc closes the box, it fits a phone without a
// scrollbar, and the Test Lab's `ocr.sample` (and `ocr.sample nolist`) agree.
//   npm run build && (cd apps/server && npx wrangler dev --port 8787 --var SWM_LAB_SERVER:1)
//   NODE_PATH=$(npm root -g) node scripts/harness/ocr-list/run.cjs [http://localhost:8787] [out-dir]
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const SITE = process.argv[2] || 'http://localhost:8787';
const OUT = process.argv[3] || require('os').tmpdir();
const SAMPLES = path.join(__dirname, 'samples');
const expected = JSON.parse(fs.readFileSync(path.join(SAMPLES, 'expected.json'), 'utf8'));
const APP_PAGE = 'https://com.moviemigo.app/';
let fails = 0;
/** Songs right: the same text, ignoring a first letter's case (a search finds "sam Holloway" as well). */
const rightOf = (want, lines) => want.filter((line) => lines.some((l) => l.toLowerCase() === line.toLowerCase())).length;
const check = (ok, label, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${extra ? ` → ${extra}` : ''}`);
  if (!ok) fails++;
};

async function joinRoom(browser, options, lang) {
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
  const origin = new URL(SITE).origin;
  page.on('console', (m) => /Content Security Policy|Refused to/i.test(m.text()) && problems.push(`csp: ${m.text().slice(0, 160)}`));
  page.on('pageerror', (e) => problems.push(`error: ${e.message}`));
  // The picture never leaves the device; everything the reader needs comes from our own address.
  ctx.on('request', (r) => {
    const url = r.url();
    // After "Add" the songs play on YouTube (MUS3): its player's own requests are the song's, not the picture's, so the
    // check covers the reading before it (every sample, both languages, phones).
    if (ctx.songsPlaying) return;
    if (!url.startsWith(origin) && !url.startsWith('data:') && !url.startsWith('blob:')) problems.push(`left the site: ${url.slice(0, 100)}`);
    if (r.method() !== 'GET' && !/\/api\//.test(url)) problems.push(`sent: ${r.method()} ${url.slice(0, 100)}`);
  });
  await page.goto(`${SITE}/r/ocr${Math.random().toString(36).slice(2, 8)}?debug=1`);
  await page.fill('#name', 'Alex');
  await page.click('#name-form button.primary');
  await page.waitForSelector('.room');
  return { ctx, page, problems };
}

/** Picks a sample with 📷 (or adds it with "＋ Another screenshot") and waits until it is read. */
async function pick(page, name, more = false) {
  const chooser = page.waitForEvent('filechooser');
  // On a phone the add box is on the 🔍 Search tab.
  if (!more && (await page.$('#ph-tab-search'))) await page.click('#ph-tab-search');
  const before = await page.evaluate(() => document.querySelector('.shot-thumb')?.dataset.n ?? '0');
  if (more) await page.click('.shot-dialog [data-shot=more]');
  else await openFromMenu(page);
  await (await chooser).setFiles(path.join(SAMPLES, `${name}.png`));
  await page.waitForSelector('.shot-dialog');
  // Read when this picture shows and the box is no longer busy.
  await page.waitForFunction((old) => {
    const n = document.querySelector('.shot-thumb')?.dataset.n ?? '0';
    return n !== old && !document.querySelector('.shot-busy');
  }, before, { timeout: 90000 });
  return page.evaluate(() => document.querySelector('.shot-lines').value.split('\n').filter(Boolean));
}

/** Card MUS6: the search-source menu ("▶ YouTube ▾") → "📷 Songs from a screenshot". */
async function openFromMenu(page) {
  await page.click('#src-pick');
  await page.click('.src-pick-shot');
}

/** Card MUS6: a picture pasted or dropped into the link box (`how`: 'paste' | 'drop'), then waits until it is read. */
async function putIntoBox(page, how, name) {
  if (await page.$('#ph-tab-search')) await page.click('#ph-tab-search');
  const before = await page.evaluate(() => document.querySelector('.shot-thumb')?.dataset.n ?? '0');
  const bytes = fs.readFileSync(path.join(SAMPLES, `${name}.png`)).toString('base64');
  await page.evaluate(async ([how, bytes]) => {
    const blob = new Blob([Uint8Array.from(atob(bytes), (c) => c.charCodeAt(0))], { type: 'image/png' });
    const data = new DataTransfer();
    data.items.add(new File([blob], 'shot.png', { type: 'image/png' }));
    const box = document.querySelector('#media-input');
    box.dispatchEvent(how === 'drop' ? new DragEvent('drop', { dataTransfer: data, bubbles: true, cancelable: true }) : new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  }, [how, bytes]);
  await page.waitForSelector('.shot-dialog', { timeout: 15000 });
  await page.waitForFunction((old) => {
    const n = document.querySelector('.shot-thumb')?.dataset.n ?? '0';
    return n !== old && !document.querySelector('.shot-busy');
  }, before, { timeout: 90000 });
  return page.evaluate(() => document.querySelector('.shot-lines').value.split('\n').filter(Boolean));
}

const closeBox = (page) => page.evaluate(() => document.querySelector('.shot-close')?.click());

(async () => {
  const browser = await chromium.launch();

  // Computer: every sample, English and Turkish app language.
  for (const lang of ['en', 'tr']) {
    const { ctx, page, problems } = await joinRoom(browser, { viewport: { width: 1366, height: 768 } }, lang);
    for (const name of Object.keys(expected).filter((n) => n.endsWith(`-${lang}`))) {
      const started = Date.now();
      const lines = await pick(page, name);
      const want = expected[name];
      const right = rightOf(want, lines);
      check(right / want.length >= 0.9 && lines.length === want.length, `computer ${lang}: ${name} → ${right}/${want.length} songs exactly right, ${lines.length} lines (${Date.now() - started} ms)`, right < want.length ? JSON.stringify(lines) : '');
      await closeBox(page);
    }
    if (lang === 'en') {
      // A second screenshot adds below; "Add" sends all lines as a paste into the add box and closes the box.
      const first = await pick(page, 'phoneDark-en');
      const both = await pick(page, 'desktopTable-tr', true);
      check(both.length === first.length + expected['desktopTable-tr'].length && both.slice(0, first.length).join() === first.join(), 'computer: "＋ Another screenshot" adds its songs below the first ones', `${first.length} + → ${both.length}`);
      await page.screenshot({ path: path.join(OUT, 'ocr-list-computer.png') });
      const label = await page.textContent('.shot-dialog [data-shot=add]');
      ctx.songsPlaying = true;
      await page.click('.shot-dialog [data-shot=add]');
      // MUS3's song list takes them: its note says how many songs joined the queue as songs still to find.
      const note = await page.waitForFunction(() => document.querySelector('#media-done:not([hidden])')?.textContent, null, { timeout: 8000 }).then((h) => h.jsonValue(), () => '');
      check(new RegExp(`${both.length} songs added`).test(note) && /\d+/.test(label) && !(await page.$('.shot-dialog')), '"Add" hands every line to the song list (MUS3): the note says how many joined the queue; the box closes', `${label} · ${note}`);
      // Card MUS6: a picture pasted or dropped into the link box opens the reader with it.
      for (const how of ['paste', 'drop']) {
        const got = await putIntoBox(page, how, 'phoneDark-en');
        const want = expected['phoneDark-en'];
        check(rightOf(want, got) / want.length >= 0.9, `a playlist picture ${how === 'paste' ? 'pasted' : 'dropped'} into the link box opens the reader with its songs (MUS6)`, `${rightOf(want, got)}/${want.length}`);
        await closeBox(page);
      }
      const pastedNone = await putIntoBox(page, 'paste', 'nolist');
      const pastedSaid = await page.textContent('.shot-status');
      check(pastedNone.length === 0 && /No song list found in this picture/.test(pastedSaid), 'a pasted picture with no song list says so and adds nothing (MUS6)', pastedSaid);
      await closeBox(page);
      const labPaste = await page.evaluate(async () => (await window.__swmLab.run('ocr.paste')).text);
      check(/"ok":true/.test(labPaste), 'Test Lab ocr.paste: the sample pasted into the box is read', labPaste);
      // The rest of the room: a picture pasted outside the link box does not start the reader, nor does a chat image.
      await page.evaluate(async () => {
        const blob = await (await fetch('/lab/ocr-sample.png')).blob();
        const data = new DataTransfer();
        data.items.add(new File([blob], 'shot.png', { type: 'image/png' }));
        document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
      });
      await page.waitForTimeout(800); // wait-ok: proving the box does NOT open needs a short quiet time
      check(!(await page.$('.shot-dialog')), 'a picture pasted on the room (outside the link box) does not start the reader');
      // Not a song list: a photo with one caption says so and adds nothing.
      const none = await pick(page, 'nolist');
      const said = await page.textContent('.shot-status');
      const addOff = await page.evaluate(() => document.querySelector('[data-shot=add]').disabled);
      check(none.length === 0 && /No song list found in this picture/.test(said) && addOff, 'a photo with no song list: "No song list found in this picture", nothing in the box, "Add" off', `${none.length} · ${said}`);
      await page.keyboard.press('Escape');
      check(!(await page.$('.shot-dialog')), 'Esc closes the box');
      const labNone = await page.evaluate(async () => (await window.__swmLab.run('ocr.sample', 'nolist')).text);
      check(/"ok":true/.test(labNone), 'Test Lab ocr.sample nolist: nothing added, the plain message', labNone);
      await closeBox(page);
      // The Test Lab's hook reads the bundled sample.
      const lab = await page.evaluate(async () => (await window.__swmLab.run('ocr.sample')).text);
      check(/"right":"9\/9"/.test(lab), 'Test Lab ocr.sample reads the bundled sample: 9/9', lab);
      await closeBox(page);
      const menuItem = await page.evaluate(() => document.querySelector('.src-pick-shot')?.textContent ?? '');
      check(/Songs from a screenshot/.test(menuItem) && !(await page.$('#media-shot')), 'the source menu has "📷 Songs from a screenshot" with its hint; no 📷 button in the add-box row (MUS6)', menuItem);
    }
    check(problems.length === 0, `computer ${lang}: no CSP error, no page error, nothing sent or fetched outside the site`, problems.slice(0, 5).join(' | '));
    await ctx.close();
  }

  // Card APP54: the phone app's unseen page (apps/mobile/src/core/shot-reader.ts) with the same reader: handed a picture, it
  // answers with the songs; nothing is asked for outside /ocr/ and /assets/, and nothing is sent. As in the app, the page
  // stands at the app's own address, not at the site's: what it loads is somebody else's to the browser.
  {
    const { readerPage, readScript, readerAnswer } = await import('../../../apps/mobile/src/core/shot-reader.ts');
    const ctx = await browser.newContext(devices['Pixel 7']);
    // Newer browsers ask before a page of another address may reach this computer; the live site is no such address.
    await ctx.grantPermissions(['local-network-access']).catch(() => {});
    const page = await ctx.newPage();
    const problems = [];
    const said = [];
    page.on('console', (m) => /Content Security Policy|Refused to/i.test(m.text()) && problems.push(`csp: ${m.text().slice(0, 160)}`));
    page.on('pageerror', (e) => problems.push(`error: ${e.message}`));
    ctx.on('request', (r) => {
      const at = new URL(r.url());
      if (r.method() !== 'GET' || (r.url() !== APP_PAGE && !r.url().startsWith('blob:') && !(at.origin === new URL(SITE).origin && /^\/(ocr|assets)\//.test(at.pathname)))) problems.push(`asked: ${r.method()} ${r.url().slice(0, 100)}`);
    });
    await ctx.route(APP_PAGE, (route) => route.fulfill({ contentType: 'text/html', body: readerPage(new URL(SITE).origin) }));
    await page.exposeFunction('sayToApp', (raw) => said.push(readerAnswer(raw)));
    await page.addInitScript(() => { window.ReactNativeWebView = { postMessage: (raw) => window.sayToApp(raw) }; });
    const heard = async (kinds, from = 0) => {
      const until = Date.now() + 90000;
      while (Date.now() < until) {
        const one = said.slice(from).find((a) => kinds.includes(a?.t));
        if (one) return one;
        await new Promise((done) => setTimeout(done, 100)); // wait-ok: looks again until the page has said it
      }
      return null;
    };
    const ask = async (bytes) => {
      const from = said.length;
      await page.evaluate(readScript(`data:image/png;base64,${bytes}`, ['eng', 'tur']));
      return heard(['lines', 'problem'], from);
    };
    await page.goto(APP_PAGE);
    check((await heard(['ready']))?.t === 'ready', 'the app\'s unseen page says when it is ready');
    const sample = (name) => fs.readFileSync(path.join(SAMPLES, `${name}.png`)).toString('base64');
    const got = await ask(sample('phoneDark-tr'));
    const want = expected['phoneDark-tr'];
    check(got?.t === 'lines' && rightOf(want, got.lines) / want.length >= 0.9, 'the app\'s unseen page reads a screenshot with the same reader', JSON.stringify(got).slice(0, 200));
    check(said.some((a) => a?.t === 'progress'), 'and says on the way how far it is');
    const none = await ask(sample('nolist'));
    check(none?.t === 'lines' && none.lines.length === 0, 'a photo with no list: no lines', JSON.stringify(none));
    const broken = await ask(Buffer.from('no picture').toString('base64'));
    check(broken?.t === 'problem', 'something that is no picture: a problem, and it goes on', JSON.stringify(broken));
    check(!said.includes(null) && problems.length === 0, 'it says nothing the app would not take, asks only for the reader\'s own files and sends nothing', problems.slice(0, 5).join(' | '));
    await ctx.close();
  }

  // A browser that can't read pictures (no WebAssembly) says so plainly instead of hanging.
  {
    const { ctx, page } = await joinRoom(browser, { viewport: { width: 1366, height: 768 } }, 'en');
    await page.evaluate(() => {
      delete window.WebAssembly;
    });
    const chooser = page.waitForEvent('filechooser');
    await openFromMenu(page);
    await (await chooser).setFiles(path.join(SAMPLES, 'phoneDark-en.png'));
    await page.waitForFunction(() => !document.querySelector('.shot-busy') && document.querySelector('.shot-status')?.textContent, null, { timeout: 30000 }).catch(() => {});
    const said = await page.evaluate(() => document.querySelector('.shot-status')?.textContent ?? '');
    check(/can't read pictures.*computer/i.test(said), 'no WebAssembly: "This browser can\'t read pictures. Try on a computer…"', said);
    await ctx.close();
  }

  // Phone: it reads too (the box fits the screen, only the song lines may scroll).
  for (const [label, options] of [['phone', devices['iPhone 13']], ['phone (wide)', devices['Pixel 7']]]) {
    const { ctx, page, problems } = await joinRoom(browser, options, 'tr');
    const lines = await pick(page, 'phoneDark-tr');
    const want = expected['phoneDark-tr'];
    const right = rightOf(want, lines);
    check(right / want.length >= 0.9, `${label}: phoneDark-tr → ${right}/${want.length}`);
    const box = await page.evaluate(() => {
      const d = document.querySelector('.shot-dialog').getBoundingClientRect();
      const buttons = [...document.querySelectorAll('.shot-foot .btn, .shot-close')].map((b) => Math.round(b.getBoundingClientRect().height));
      return { inView: d.left >= 0 && d.top >= 0 && d.right <= innerWidth + 0.5 && d.bottom <= innerHeight + 0.5, pageScrolls: document.documentElement.scrollWidth > innerWidth, buttons };
    });
    await page.screenshot({ path: path.join(OUT, `ocr-list-${label.replace(/\W+/g, '-')}.png`) });
    check(box.inView && !box.pageScrolls && box.buttons.every((h) => h >= 24), `${label}: the box fits the screen, its buttons ≥ 24 px`, JSON.stringify(box));
    check(problems.length === 0, `${label}: no CSP error, no page error, nothing outside the site`, problems.slice(0, 5).join(' | '));
    await ctx.close();
  }

  await browser.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nall checks passed');
  process.exit(fails ? 1 : 0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
