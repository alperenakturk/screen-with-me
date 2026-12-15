// Card CHAT1 as people see it. Computer (EN): Alex types "@", the room's other people are offered (never himself),
// ↓ + Enter or Tab picks one; "@Sam" is highlighted and Sam's line is marked; a hidden tab's title says "@". Sam hovers
// Alex's message, ☺+ opens the picker inside the window, 😂 puts a chip under the bubble for everyone ("😂 1", pressed
// only for Sam); Alex's click on the chip makes it 2, Sam's click on his own takes it back. Phone (TR): Kim's ☺+ shows
// without hover; a long press on a message opens the quick bar over it (👌 in one tap), "+" opens every emoji; on her
// own message the delete menu opens under it too. Test Lab hooks `chat.mention` and `chat.react`.
// The picker is a quick bar first (👍 ❤️ 😂 😮 😢 🙏 👌 and "+"), as in messaging apps (owner, 2 Dec 2026).
//   npm run build && (cd apps/server && npx wrangler dev --port 8787 --var SWM_LAB_SERVER:1 --var LAB_CODE:harness-lab-code)
//   NODE_PATH=$(npm root -g) node scripts/harness/chat-react/run.cjs [http://localhost:8787] [out-dir for screenshots]
const { chromium, devices } = require('playwright');
const { phoneReady } = require('../phone-ready.cjs');

const SITE = process.argv[2] || 'http://localhost:8787';
const OUT = process.argv[3] || null;
let fails = 0;
const check = (ok, label, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${extra ? ` → ${extra}` : ''}`);
  if (!ok) fails++;
};
const lab = async (page, id, arg) => (await page.evaluate(async ([id, arg]) => (await window.__swmLab.run(id, arg)).text, [id, arg])).replace(/^\S+\s/, '');
const room = `rct${Math.random().toString(36).slice(2, 8)}`;
const shot = async (page, name) => OUT && page.screenshot({ path: `${OUT}/${name}.png` });

async function join(browser, name, options, lang) {
  const ctx = await browser.newContext(options);
  await ctx.addInitScript((l) => {
    try {
      localStorage.setItem('tipsSeen', '1');
      localStorage.setItem('lang', l);
      localStorage.setItem('opt:autoInvite', '0');
    } catch {}
  }, lang);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`[${name}] pageerror`, e.message));
  await page.goto(`${SITE}/r/${room}?debug=harness-lab-code`);
  await page.fill('#name', name);
  await page.click('#name-form button.primary');
  await page.waitForSelector('.room');
  await phoneReady(page);
  return page;
}
const chips = (page, text) =>
  page.evaluate((text) => {
    const line = [...document.querySelectorAll('#chat-list .chat-line')].find((l) => l.textContent.includes(text));
    return [...(line?.querySelectorAll('.chat-react') ?? [])].map((c) => `${c.textContent}${c.getAttribute('aria-pressed') === 'true' ? '*' : ''}`);
  }, text);
const until = async (fn, ms = 8000) => {
  for (let t = 0; t < ms; t += 100) {
    const v = await fn().catch(() => null);
    if (v) return v;
    await new Promise((r) => setTimeout(r, 100));
  }
  return null;
};

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const desk = { viewport: { width: 1366, height: 768 } };
  const alex = await join(browser, 'Alex', desk, 'en');
  const sam = await join(browser, 'Sam', desk, 'en');
  const kim = await join(browser, 'Kim', { ...devices['iPhone 13'] }, 'tr');
  // wait-ok: the empty room's welcome animation has no end event; it must be over before the first screenshot.
  await alex.waitForTimeout(3000);

  // 1. Suggestions.
  await alex.click('#chat-input');
  await alex.keyboard.type('@');
  const offered = await until(() => alex.evaluate(() => [...document.querySelectorAll('#mention-pop:not([hidden]) .mention-option')].map((o) => o.textContent)));
  check(!!offered && offered.includes('Sam') && offered.includes('Kim') && !offered.includes('Alex'), 'typing "@" offers the others, never me', JSON.stringify(offered));
  const pop = await alex.evaluate(() => {
    const r = document.getElementById('mention-pop').getBoundingClientRect();
    const box = document.getElementById('chat-input').getBoundingClientRect();
    return { above: r.bottom <= box.top + 1, inside: r.top >= 0 && r.right <= innerWidth };
  });
  check(pop.above && pop.inside, 'the list sits above the box, inside the window', JSON.stringify(pop));
  await shot(alex, 'computer-mention-list');
  await alex.keyboard.press('ArrowDown');
  await alex.keyboard.press('Enter');
  const picked = await alex.inputValue('#chat-input');
  check(/^@(Sam|Kim) $/.test(picked), '↓ + Enter writes the second name, the message is not sent', picked);
  await alex.fill('#chat-input', '');
  await alex.keyboard.type('hey @sa');
  await alex.keyboard.press('Tab');
  check((await alex.inputValue('#chat-input')) === 'hey @Sam ', 'Tab picks the only match', await alex.inputValue('#chat-input'));
  await alex.keyboard.type('look at this');
  // Sam's tab is in the background: the title says "@".
  await sam.evaluate(() => Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }));
  await alex.keyboard.press('Enter');
  const line = await until(() => sam.evaluate(() => {
    const l = [...document.querySelectorAll('#chat-list .chat-line')].find((x) => x.textContent.includes('look at this'));
    return l ? { me: l.classList.contains('mention-me'), mark: l.querySelector('.mention.me')?.textContent ?? null } : null;
  }));
  check(line?.me && line.mark === '@Sam', 'Sam\'s line is marked and "@Sam" highlighted', JSON.stringify(line));
  const title = await sam.title();
  check(/^\(@ 1\) /.test(title), 'Sam\'s hidden tab title says "@"', title);
  await sam.evaluate(() => {
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  check(!(await sam.title()).startsWith('('), 'back on the tab the title is clean', await sam.title());
  // Alex's own line is drawn when the server echoes it back: waited for (CI once read it a moment too early).
  const own = (await until(() => alex.evaluate(() => {
    const l = [...document.querySelectorAll('#chat-list .chat-line.me')].find((x) => x.textContent.includes('look at this'));
    return l?.querySelector('.mention') ? { mention: l.querySelector('.mention').textContent, mine: l.classList.contains('mention-me') } : null;
  }))) ?? { mention: null };
  check(own.mention === '@Sam' && !own.mine, 'Alex\'s own line shows the mention, not as his', JSON.stringify(own));
  await shot(sam, 'computer-mention-received');

  // 2. A reaction from the picker.
  const samLine = sam.locator('#chat-list .chat-line', { hasText: 'look at this' });
  const hidden = await samLine.locator('.chat-react-add').evaluate((b) => getComputedStyle(b).opacity);
  check(hidden === '0', 'computer: ☺+ shows only on hover or focus', hidden);
  await samLine.hover();
  await samLine.locator('.chat-react-add').click();
  const picker = await sam.evaluate(() => {
    const p = document.querySelector('.chat-react-pick:not([hidden])');
    if (!p) return null;
    const r = p.getBoundingClientRect();
    return { items: p.querySelectorAll('.chat-react-item').length, focus: document.activeElement?.classList.contains('chat-react-item'), inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, scrolls: p.scrollHeight > p.clientHeight + 1 };
  });
  check(picker && picker.items === 8 && picker.focus && picker.inside, 'computer: ☺+ opens the quick bar (7 emojis with ❤️, and "+"), focus on its first emoji', JSON.stringify(picker));
  await shot(sam, 'computer-quick-bar');
  await sam.click('.chat-react-pick .chat-react-more');
  const full = await sam.evaluate(() => {
    const p = document.querySelector('.chat-react-pick:not([hidden])');
    const r = p.getBoundingClientRect();
    return { items: p.querySelectorAll('.chat-react-item').length, inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, scrolls: p.scrollHeight > p.clientHeight + 1 };
  });
  check(full.items >= 39 && full.inside && !full.scrolls, '"+" opens every emoji inside the window, no scrolling', JSON.stringify(full));
  await shot(sam, 'computer-picker');
  await sam.keyboard.press('Escape');
  check(await sam.evaluate(() => document.querySelector('.chat-react-pick').hidden && document.activeElement?.classList.contains('chat-react-add')), 'Esc closes the picker, focus back on ☺+');
  await samLine.locator('.chat-react-add').click();
  await sam.click('.chat-react-pick.quick .chat-react-item[title="😂"]');
  check(!!(await until(async () => (await chips(alex, 'look at this')).join() === '😂1')), 'Alex sees "😂 1", not pressed', (await chips(alex, 'look at this')).join());
  check(!!(await until(async () => (await chips(sam, 'look at this')).join() === '😂1*')), 'Sam sees his 😂 pressed', (await chips(sam, 'look at this')).join());
  await alex.locator('#chat-list .chat-line', { hasText: 'look at this' }).locator('.chat-react').click();
  check(!!(await until(async () => (await chips(sam, 'look at this')).join() === '😂2*')), 'Alex\'s click on the chip makes it 2', (await chips(sam, 'look at this')).join());
  await shot(alex, 'computer-chips');
  await samLine.locator('.chat-react').click();
  check(!!(await until(async () => (await chips(alex, 'look at this')).join() === '😂1*')), 'Sam\'s click on his own takes it back', (await chips(alex, 'look at this')).join());

  // 3. Phone (TR).
  const kimLine = kim.locator('#chat-list .chat-line', { hasText: 'look at this' });
  await kimLine.waitFor();
  const add = await kimLine.locator('.chat-react-add').evaluate((b) => ({ o: Number(getComputedStyle(b).opacity), h: b.getBoundingClientRect().height, label: b.getAttribute('aria-label') }));
  check(add.o === 1 && add.h >= 24 && add.label === 'Tepki ekle', 'phone: ☺+ shows without hover, a 24 px target, "Tepki ekle"', JSON.stringify(add));
  // A long press (a 500 ms touch) on a message, as a finger does it.
  const press = async (locator) => {
    const box = await locator.locator('.chat-text').boundingBox();
    const cdp = await kim.context().newCDPSession(kim);
    const point = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 };
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await kim.waitForSelector('.chat-react-pick:not([hidden]), .chat-menu:not([hidden])', { timeout: 3000 }).catch(() => {});
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  await press(kimLine);
  const bar = await kim.evaluate(() => {
    const p = document.querySelector('.chat-react-pick:not([hidden])');
    const line = [...document.querySelectorAll('#chat-list .chat-line')].find((l) => l.textContent.includes('look at this'));
    if (!p || !line) return null;
    const r = p.getBoundingClientRect();
    return { quick: p.classList.contains('quick'), over: r.bottom <= line.querySelector('.chat-text').getBoundingClientRect().top + 1, inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0, menu: !document.querySelector('.chat-menu').hidden };
  });
  check(bar?.quick && bar.over && bar.inside && !bar.menu, "phone: a long press opens the quick bar over the message (no delete menu on someone else's)", JSON.stringify(bar));
  await shot(kim, 'phone-quick-bar');
  await kim.tap('.chat-react-pick .chat-react-item[title="👌"]');
  check(!!(await until(async () => (await chips(alex, 'look at this')).includes('👌1'))), 'phone: one tap on 👌 reaches Alex', (await chips(alex, 'look at this')).join());
  await kimLine.locator('.chat-react-add').tap();
  await kim.tap('.chat-react-pick .chat-react-more');
  const fits = await kim.evaluate(() => {
    const p = document.querySelector('.chat-react-pick:not([hidden])');
    const r = p?.getBoundingClientRect();
    return r ? { full: !p.classList.contains('quick'), inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, w: Math.round(r.width), vw: innerWidth } : null;
  });
  check(fits?.full && fits.inside, 'phone: "+" opens every emoji and it fits the screen', JSON.stringify(fits));
  await shot(kim, 'phone-picker');
  await kim.tap('.chat-react-pick .chat-react-item[title="🔥"]');
  check(!!(await until(async () => (await chips(alex, 'look at this')).includes('🔥1'))), "phone: Kim's 🔥 reaches Alex", (await chips(alex, 'look at this')).join());
  await shot(kim, 'phone-chips');
  // Her own message: the quick bar over it and the delete menu under it.
  await kim.fill('#chat-input', 'see you in 5');
  await kim.press('#chat-input', 'Enter');
  const kimOwn = kim.locator('#chat-list .chat-line.me', { hasText: 'see you in 5' });
  await kimOwn.waitFor();
  await press(kimOwn);
  const both = await kim.evaluate(() => ({ bar: !document.querySelector('.chat-react-pick').hidden, menu: !document.querySelector('.chat-menu').hidden }));
  check(both.bar && both.menu, 'phone: a long press on my own message opens the quick bar and the delete menu', JSON.stringify(both));
  await shot(kim, 'phone-own-long-press');
  await kim.tap('#chat-input');

  // 4. Test Lab.
  const m = JSON.parse(await lab(alex, 'chat.mention', '@k'));
  check(m.suggestions.join() === 'Kim', 'chat.mention lists who "@k" offers', JSON.stringify(m));
  await alex.fill('#chat-input', '');
  const r = JSON.parse(await lab(alex, 'chat.react', '👏'));
  check(!!r.sent, 'chat.react reacts to the newest message', JSON.stringify(r).slice(0, 120));
  check(!!(await until(async () => (await chips(sam, 'see you in 5')).includes('👏1'))), 'chat.react: the 👏 reaches Sam', (await chips(sam, 'see you in 5')).join());

  await browser.close();
  console.log(fails ? `\n✗ ${fails} failed` : '\n✓ Mentions and reactions in chat');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
