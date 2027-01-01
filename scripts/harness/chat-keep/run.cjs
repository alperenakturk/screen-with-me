// Card CHAT-KEEP: no chat word is lost quietly, and no private word reaches the room. Computer (EN): Alex writes while
// the line is down, and while it breaks with the message on its way; sends twelve messages at once; writes to Sam
// privately and Sam leaves (also in the moment before Alex's page knows). Phone (TR): the same line over the box fits.
//   npm run build && (cd apps/server && npx wrangler dev --port 8787 --var SWM_LAB_SERVER:1 --var LAB_CODE:harness-lab-code)
//   NODE_PATH=$(npm root -g) node scripts/harness/chat-keep/run.cjs [http://localhost:8787] [out-dir for screenshots]
const { chromium, devices } = require('playwright');
const { phoneReady } = require('../phone-ready.cjs');

const SITE = process.argv[2] || 'http://localhost:8787';
const OUT = process.argv[3] || null;
let fails = 0;
const check = (ok, label, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${extra ? ` → ${extra}` : ''}`);
  if (!ok) fails++;
};
const room = `kep${Math.random().toString(36).slice(2, 8)}`;
const shot = async (page, name) => OUT && page.screenshot({ path: `${OUT}/${name}.png` });
const until = async (fn, ms = 10000) => {
  for (let t = 0; t < ms; t += 100) {
    const v = await fn().catch(() => null);
    if (v) return v;
    await new Promise((r) => setTimeout(r, 100));
  }
  return null;
};

/** Someone whose line to the room can be cut. `deaf`: these kinds of message no longer reach them. */
async function join(browser, name, options, lang) {
  const ctx = await browser.newContext(options);
  await ctx.addInitScript((l) => {
    localStorage.setItem('tipsSeen', '1');
    localStorage.setItem('lang', l);
    localStorage.setItem('opt:autoInvite', '0');
  }, lang);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => check(false, `[${name}] no page error`, e.message));
  const line = { down: false, swallow: false, deaf: [], open: [] };
  await page.routeWebSocket(/\/api\/rooms\//, (ws) => {
    if (line.down) return void ws.close();
    const server = ws.connectToServer();
    line.open.push([ws, server]);
    ws.onMessage((m) => line.swallow || server.send(m));
    server.onMessage((m) => line.deaf.some((t) => String(m).includes(`"t":"${t}"`)) || ws.send(m));
  });
  await page.route(/\/api\/rooms\//, (route) => (line.down ? route.abort() : route.continue()));
  line.cut = async () => {
    line.down = true;
    for (const [ws, server] of line.open.splice(0)) await Promise.all([ws.close(), server.close()]).catch(() => {});
  };
  await page.goto(`${SITE}/r/${room}?debug=harness-lab-code`);
  await page.fill('#name', name);
  await page.click('#name-form button.primary');
  await page.waitForSelector('.room');
  await phoneReady(page);
  return { page, ctx, line };
}
const say = async (page, text) => {
  await page.fill('#chat-input', text);
  await page.press('#chat-input', 'Enter');
};
const box = (page) => page.inputValue('#chat-input');
const kept = (page) => page.evaluate(() => { const p = document.querySelector('.chat-kept'); return p && !p.hidden ? p.textContent : ''; });
const heard = (page) => page.evaluate(() => [...document.querySelectorAll('#chat-list .chat-text')].map((p) => p.textContent));
const hears = (page, text, ms) => until(async () => (await heard(page)).includes(text), ms);

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const desk = { viewport: { width: 1366, height: 768 } };
  const a = await join(browser, 'Alex', desk, 'en');
  const alex = a.page;
  const sam = await join(browser, 'Sam', desk, 'en');
  const kim = await join(browser, 'Kim', { ...devices['iPhone 13'] }, 'tr');
  await say(alex, 'hi everyone');
  check(await hears(kim.page, 'hi everyone'), 'the room hears Alex');
  check((await box(alex)) === '' && !(await kept(alex)), 'a message that arrived leaves the box empty, no line over it');

  // 1. The line is down: the words stay.
  await a.line.cut();
  await until(async () => {
    await say(alex, 'while the line is down');
    return !!(await kept(alex));
  }, 5000);
  check((await box(alex)) === 'while the line is down' && /Not sent/.test(await kept(alex)), 'the line is down: the words stay in the box, and it says so', `${await box(alex)} / ${await kept(alex)}`);
  await shot(alex, 'line-down');
  // The quick box of fullscreen does the same.
  const quick = await alex.evaluate(() => {
    const input = document.getElementById('fs-chat-input');
    input.value = 'from fullscreen';
    document.getElementById('fs-chat').requestSubmit();
    const left = input.value;
    input.value = '';
    return left;
  });
  const toast = await alex.evaluate(() => [...document.querySelectorAll('.toast')].at(-1)?.textContent ?? '');
  check(quick === 'from fullscreen' && /Not sent/.test(toast), 'so does the quick box of fullscreen, with a note over the video', `${quick} / ${toast}`);
  a.line.down = false;
  const again = await until(async () => {
    await alex.press('#chat-input', 'Enter');
    return hears(sam.page, 'while the line is down', 1000);
  }, 30000);
  check(again && (await box(alex)) === '' && !(await kept(alex)), 'back on the line, Enter sends them', `${await box(alex)} / ${await kept(alex)}`);

  // 2. The line breaks with a message on its way.
  a.line.swallow = true;
  await say(alex, 'on its way when it broke');
  a.line.swallow = false;
  await a.line.cut();
  a.line.down = false;
  const back = await until(async () => (await box(alex)) === 'on its way when it broke', 30000);
  check(back && /Not sent/.test(await kept(alex)), 'a message that died with the line comes back into the box', `${await box(alex)} / ${await kept(alex)}`);
  await alex.press('#chat-input', 'Enter');
  check(await hears(sam.page, 'on its way when it broke'), 'and can be sent again');

  // 3. Too fast: what the room refused is still here.
  const many = Array.from({ length: 12 }, (_, i) => `quick${i + 1}`);
  await alex.evaluate((words) => {
    const input = document.getElementById('chat-input');
    for (const text of words) {
      input.value = text;
      input.form.requestSubmit();
    }
  }, many);
  // wait-ok: nothing marks the end of the room's answers; a word that came back late would be missed without it.
  await alex.waitForTimeout(1500);
  const arrived = (await heard(sam.page)).filter((t) => many.includes(t));
  const left = (await box(alex)).split(' ').filter(Boolean);
  check(arrived.length < 12 && many.every((t) => arrived.includes(t) !== left.includes(t)), 'twelve at once: each word is in the room or back in the box, none in both, none lost', `${arrived.length} arrived, box: ${left.join(' ')}`);
  check(/Not sent/.test(await kept(alex)), 'and it says so', await kept(alex));
  await shot(alex, 'too-fast');
  const lab = await alex.evaluate(() => window.__swmLab.run('chat.kept').then((r) => r.text, (e) => String(e)));
  check(/Not sent/.test(lab) && lab.includes(left[0] ?? '—'), 'Test Lab chat.kept says the same', lab);

  // 4. A private word whose reader has left never reaches the room.
  await alex.fill('#chat-input', 'for everyone later');
  const toSam = () => alex.evaluate(() => [...document.querySelectorAll('.chat-line:not(.me) button.chat-name')].find((b) => b.textContent === 'Sam')?.click());
  await say(sam.page, 'hello from Sam');
  await hears(alex, 'hello from Sam');
  await toSam();
  check((await box(alex)) === 'for everyone later', 'words typed for everyone may go to one person after all', await box(alex));
  await alex.fill('#chat-input', 'a secret only for Sam');
  // The moment before Alex's page knows that Sam is gone: the room refuses it.
  a.line.deaf = ['members'];
  await sam.ctx.close();
  await until(() => kim.page.evaluate(() => !/Sam/.test(document.querySelector('.ph-people, .together, #members')?.textContent ?? '')), 3000);
  const refused = await until(async () => {
    if (!(await box(alex))) return false;
    await alex.press('#chat-input', 'Enter');
    return until(async () => (await box(alex)) === 'a secret only for Sam' && /has left/.test((await alex.textContent('.chat-private-text')) ?? ''), 1500);
  }, 15000);
  check(!(await kept(alex)), 'the bar says it alone: no "try again" where nothing can be sent', await kept(alex));
  check(refused, 'Sam left a moment ago: the secret is back in the private box, which says Sam has left', `${await box(alex)} / ${await alex.textContent('.chat-private-text').catch(() => 'no bar')}`);
  await shot(alex, 'left');
  await alex.press('#chat-input', 'Enter');
  await alex.press('#chat-input', 'Enter');
  check((await box(alex)) === 'a secret only for Sam' && (await alex.isDisabled('#chat-send')), 'Enter does nothing there, the send button is off');
  await alex.click('.chat-private-end').catch(() => {});
  check((await box(alex)) === '', '✕: the secret does not come along into the box for everyone', await box(alex));
  await say(alex, 'after the secret');
  check(await hears(kim.page, 'after the secret'), 'the room chat works again');
  check(!(await heard(kim.page)).some((t) => /secret only/.test(t)), 'Kim never saw the secret');

  // 5. Pictures always go to everyone: not from a private box.
  a.line.deaf = [];
  await say(kim.page, 'hello from Kim');
  await hears(alex, 'hello from Kim');
  await alex.evaluate(() => [...document.querySelectorAll('.chat-line:not(.me) button.chat-name')].find((b) => b.textContent === 'Kim')?.click());
  await alex.fill('#chat-input', 'only Kim');
  await alex.evaluate(async () => {
    const canvas = new OffscreenCanvas(8, 8);
    canvas.getContext('2d').fillRect(0, 0, 8, 8);
    const data = new DataTransfer();
    data.items.add(new File([await canvas.convertToBlob()], 'a.png', { type: 'image/png' }));
    document.getElementById('chat-input').dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
  });
  const picture = await until(() => kept(alex), 3000);
  const asked = await alex.evaluate(() => !!document.querySelector('.dialog-backdrop:not([hidden])'));
  check(/everyone/.test(picture ?? '') && !asked && (await box(alex)) === 'only Kim', 'a picture pasted into a private box is not sent to the room', `${picture} / dialog ${asked}`);

  // 6. The phone.
  await kim.line.cut();
  await until(async () => {
    await say(kim.page, 'hat yokken yazılan uzunca bir söz, kutuda kalsın');
    return !!(await kept(kim.page));
  }, 5000);
  const phone = await kim.page.evaluate(() => {
    const p = document.querySelector('.chat-kept');
    const r = p?.getBoundingClientRect();
    const form = document.getElementById('chat-form').getBoundingClientRect();
    return r && { text: p.textContent, fits: r.left >= 0 && r.right <= innerWidth && r.bottom <= form.top + 1 && form.bottom <= innerHeight + 1, side: document.documentElement.scrollWidth <= innerWidth };
  });
  check(!!phone && /^Gitmedi/.test(phone.text) && phone.fits && phone.side, 'phone (TR): the line sits over the box, on the screen', JSON.stringify(phone));
  await shot(kim.page, 'phone');

  await browser.close();
  console.log(fails ? `\n✗ ${fails} failed` : '\n✓ No word lost, none made public');
  process.exit(fails ? 1 : 0);
})();
