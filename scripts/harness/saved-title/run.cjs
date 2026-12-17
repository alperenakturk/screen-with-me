// Card QA3 (3): a saved room's tab title is its own name from the first paint; the auto name ("Jolly Couch") never
// flashes first. Every title the tab ever has is recorded from the start of the page:
//   - the host reloads the saved room (it is in this browser's list): only "<name> · Moviemigo" (or the plain "Moviemigo")
//   - a guest who has the room in the list (entered it before) opens it again
//   - a new guest opens the invite link (the name form first): the form already says the room's name, the room never
//     shows the auto name
// An unsaved room still gets its auto name once the room answers.
//
//   npm run dev (or wrangler dev), then: node scripts/harness/saved-title/run.cjs [site=http://localhost:5173]
const { chromium } = require('playwright');

const SITE = process.argv[2] ?? 'http://localhost:5173';
const NAME = 'Movie night';
let failed = 0;
const check = (cond, label, detail = '') => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${label}${!cond && detail ? ` → ${detail}` : ''}`);
  if (!cond) failed++;
};

/** Records every document.title from the first script on (the <title> element's changes). */
function recordTitles() {
  window.__titles = [];
  const note = () => {
    const t = document.title;
    if (t && window.__titles[window.__titles.length - 1] !== t) window.__titles.push(t);
  };
  new MutationObserver(note).observe(document, { subtree: true, childList: true, characterData: true });
  document.addEventListener('DOMContentLoaded', note);
}

async function context(browser, name) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await ctx.addInitScript((n) => {
    for (const [k, v] of Object.entries({ lang: 'en', tipsSeen: '1', 'opt:autoInvite': '0', ...(n ? { name: n, avatar: 'wizard' } : {}) })) localStorage.setItem(k, v);
  }, name);
  await ctx.addInitScript(recordTitles);
  return ctx;
}
async function inRoom(page) {
  await page.waitForSelector('#name-form, .room', { timeout: 15000 });
  if (await page.$('#name-form')) await page.click('#name-form button.primary');
  await page.waitForFunction(() => document.querySelector('.status')?.dataset.status === 'open', null, { timeout: 20000 });
}
const titles = (page) => page.evaluate(() => window.__titles);
const settle = (page) => page.waitForTimeout(1200); // wait-ok: later title changes would come from the room's answers

(async () => {
  const browser = await chromium.launch();
  const room = `st${Math.random().toString(36).slice(2, 8)}`;
  const own = new RegExp(`^(\\(\\d+\\) )?(${NAME} · Moviemigo|Moviemigo)$`);

  // The host opens an unsaved room: its auto name is the title once the room answers.
  const host = await context(browser, 'Alex');
  const a = await host.newPage();
  await a.goto(`${SITE}/r/${room}`);
  await inRoom(a);
  await a.waitForFunction(() => document.title !== 'Moviemigo', null, { timeout: 5000 }).catch(() => {});
  const auto = await a.evaluate(() => document.title);
  check(/ · Moviemigo$/.test(auto) && !auto.startsWith(NAME), 'an unsaved room shows its auto name in the tab', auto);
  await a.evaluate((n) => {
    document.getElementById('save-name').value = n;
    document.getElementById('save-form').requestSubmit();
  }, NAME);
  await a.waitForFunction((n) => document.title === `${n} · Moviemigo`, NAME, { timeout: 5000 }).catch(() => {});
  check((await a.evaluate(() => document.title)) === `${NAME} · Moviemigo`, 'saving it renames the tab', await a.evaluate(() => document.title));

  // The host reloads: the saved room is in this browser's list.
  await a.reload();
  await inRoom(a);
  await settle(a);
  const reload = await titles(a);
  check(reload.length > 0 && reload.every((t) => own.test(t)) && reload.at(-1) === `${NAME} · Moviemigo`, "the host's reload: only the room's own name, never the auto name", JSON.stringify(reload));

  // A new guest through the invite link: the name form, then the room.
  const guest = await context(browser, null);
  const g = await guest.newPage();
  await g.goto(`${SITE}/r/${room}`);
  await g.waitForSelector('#name');
  await g.waitForFunction((n) => document.title === `${n} · Moviemigo`, NAME, { timeout: 5000 }).catch(() => {});
  await g.fill('#name', 'Sam');
  await inRoom(g);
  await settle(g);
  const first = await titles(g);
  check(first.every((t) => own.test(t)) && first.at(-1) === `${NAME} · Moviemigo`, "a new guest: the name form and the room say the room's own name, never the auto name", JSON.stringify(first));

  // The guest comes back later (the room is now in their list).
  const back = await g.context().newPage();
  await back.goto(`${SITE}/r/${room}`);
  await inRoom(back);
  await settle(back);
  const again = await titles(back);
  check(again.every((t) => own.test(t)) && again.at(-1) === `${NAME} · Moviemigo`, 'the guest comes back: the own name from the first paint', JSON.stringify(again));

  await browser.close();
  console.log(failed ? `\n✗ ${failed} check(s) failed` : '\n✓ saved room title: harness passed');
  process.exit(failed ? 1 : 0);
})();
