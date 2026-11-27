// Card UI6e (Planner, 23 Nov 2026): a key-mash never confirms something that can't be undone. GC2a's `danger: true`
// (the question opens on Cancel; Enter outside a button answers nothing; a held key presses nothing) now guards every
// destructive question in the room: "Delete for everyone", remove from the room, hand over the host role, clear the
// room's emoji, stop saving the room. Two people at 1366 × 768, Alex is the host:
//   - each question opens with the focus on its Cancel-type button;
//   - Enter, Enter closes it and nothing happens: Alex's message stays, Sam stays in the room, Alex stays host;
//   - a held Enter (auto-repeat) on the question presses nothing.
//
//   npm run build, a local server (wrangler dev), then: node scripts/harness/danger-confirms/run.cjs [site]
const { chromium } = require('playwright');
const path = require('path');
const { fakeYouTube } = require('../fake-youtube.cjs');

const SITE = process.argv[2] || 'http://localhost:8787';
let fails = 0;
const check = (ok, label, extra) => {
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && extra !== undefined ? ` → ${JSON.stringify(extra)}` : ''}`);
  if (!ok && process.env.GITHUB_ACTIONS) console.log(`::error title=${path.basename(__dirname)}::${label}`);
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 10000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await fn().catch(() => false)) return true;
    await wait(150);
  }
  return false;
}
const room = `dc${Math.random().toString(36).slice(2, 8)}`;

async function person(browser, name) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await fakeYouTube(ctx);
  await ctx.addInitScript((n) => {
    for (const [k, v] of Object.entries({ lang: 'en', name: n, avatar: 'wizard', 'opt:autoInvite': '0', tipsSeen: '1' })) localStorage.setItem(k, v);
  }, name);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${SITE}/r/${room}#back`);
  await until(() => page.evaluate(() => document.querySelector('.status')?.dataset.status === 'open'), 30000);
  return { ctx, page, errors };
}
const dialogOpen = (page) => page.evaluate(() => !!document.querySelector('.confirm-backdrop .confirm-dialog'));
const focusedAnswer = (page) => page.evaluate(() => document.activeElement?.getAttribute('data-confirm') ?? document.activeElement?.tagName ?? null);

/** Opens a question with `open`, checks it starts on Cancel, a held Enter does nothing, then Enter, Enter. */
async function mash(page, label, open, red = true) {
  await open();
  const shown = await until(() => dialogOpen(page), 5000);
  check(shown, `${label}: the question shows`);
  if (!shown) return;
  check((await focusedAnswer(page)) === 'no', `${label}: it opens with the focus on Cancel`, await focusedAnswer(page));
  // QA26: a question that removes or ends something for good has a red yes (`destructive`); the others keep the accent.
  const yesRed = await page.evaluate(() => document.querySelector('.confirm-dialog [data-confirm="yes"]')?.classList.contains('danger'));
  check(yesRed === red, `${label}: its yes button is ${red ? 'red (danger)' : 'the accent, not red'}`, String(yesRed));
  // A held key: auto-repeat keydowns (repeat: true) press nothing and leave the question open.
  await page.evaluate(() => {
    for (let i = 0; i < 3; i++) document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', repeat: true, bubbles: true, cancelable: true }));
  });
  check(await dialogOpen(page), `${label}: a held Enter presses nothing`);
  // The first Enter presses the focused Cancel; the second lands on the page (here: back on whatever opened it).
  await page.keyboard.press('Enter');
  check(await until(async () => !(await dialogOpen(page)), 3000), `${label}: Enter presses Cancel and closes it`);
  await page.keyboard.press('Enter');
  // Clear what the second Enter may have reopened (the chat ⋯ menu), so the next question starts clean.
  for (let i = 0; i < 3; i++) await page.keyboard.press('Escape');
}

(async () => {
  const browser = await chromium.launch();
  const alex = await person(browser, 'Alex');
  const sam = await person(browser, 'Sam');
  await until(() => alex.page.evaluate(() => document.querySelectorAll('#members li').length >= 2), 10000);

  // 1. "Delete for everyone" on Alex's own message.
  await alex.page.fill('#chat-input', 'Keep this one');
  await alex.page.press('#chat-input', 'Enter');
  const line = alex.page.locator('#chat-list .chat-line', { hasText: 'Keep this one' });
  await line.waitFor({ timeout: 10000 });
  await mash(alex.page, 'Delete for everyone', async () => {
    await line.hover();
    await line.locator('.chat-more').click();
    await alex.page.waitForSelector('.chat-menu:not([hidden])');
    await alex.page.click('.chat-menu-item');
  });
  // wait-ok: a delete that went through would show within this time.
  await wait(800);
  const kept = await sam.page.evaluate(() => [...document.querySelectorAll('#chat-list .chat-line')].some((l) => l.textContent.includes('Keep this one')) && !document.querySelector('#chat-list .chat-deleted'));
  check(kept, 'Delete for everyone: the message is still there for Sam');

  // 2. Remove Sam from the room (People: ✕).
  const samLi = () => alex.page.locator('#members li', { hasText: 'Sam' });
  await mash(alex.page, 'Remove from the room', () => alex.page.evaluate(() => [...document.querySelectorAll('#members li')].find((li) => li.textContent.includes('Sam'))?.querySelector('.kick')?.click()));
  // wait-ok: a kick that went through would remove Sam within this time.
  await wait(800);
  check((await samLi().count()) === 1 && (await sam.page.evaluate(() => document.querySelector('.status')?.dataset.status === 'open')), 'Remove from the room: Sam is still in the room');

  // 3. Hand the host role to Sam (People: 👑).
  // The 👑 buttons show only to the host.
  const alexHost = () => alex.page.evaluate(() => [...document.querySelectorAll('#members .make-host')].some((b) => !b.hidden && getComputedStyle(b).display !== 'none'));
  check(await alexHost(), 'Alex starts as the host');
  await mash(alex.page, 'Hand over the host role', () => alex.page.evaluate(() => [...document.querySelectorAll('#members li')].find((li) => li.textContent.includes('Sam'))?.querySelector('.make-host')?.click()), false);
  // wait-ok: a hand-over that went through would arrive within this time.
  await wait(800);
  check(await alexHost(), 'Hand over the host role: Alex is still the host');

  // 4. Clear the room's emoji (Settings → Room rules).
  await mash(alex.page, 'Clear the room\'s emoji', () => alex.page.evaluate(() => document.getElementById('opt-clear-stickers')?.click()));

  // 5. Stop saving the room (only when the room is saved: save it first).
  await alex.page.evaluate(() => {
    document.getElementById('save-name').value = 'Movie night';
    document.getElementById('save-submit').click();
  });
  if (await until(() => alex.page.evaluate(() => !document.getElementById('save-off').hidden), 5000)) {
    await mash(alex.page, 'Stop saving the room', () => alex.page.evaluate(() => document.getElementById('save-off')?.click()));
    // wait-ok: a stop that went through would arrive within this time.
    await wait(800);
    check(await alex.page.evaluate(() => !document.getElementById('save-off').hidden), 'Stop saving the room: the room is still saved');
  } else check(false, 'the room could be saved (to ask "Stop saving the room")');

  check(alex.errors.length === 0 && sam.errors.length === 0, 'no page errors', [...alex.errors, ...sam.errors]);
  await browser.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nall danger-confirms checks passed');
  process.exit(fails ? 1 : 0);
})();
