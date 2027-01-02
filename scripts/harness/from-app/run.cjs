// Card FROM-APP-2: five smaller things the phone app had and the website did not. In a real browser on the local server:
//   1. The search: first ideas after a press into the empty box (never by itself), "Show more" adds the next page.
//   2. The queue: "Play next" puts a video to the front.
//   3. ⏳ on the face and in People of somebody whose video is still loading.
//   4. "Is something wrong?": nothing on, the line gone (with "Connect again"), and from the profile menu.
//   5. The full room is a page of its own; "Try again" gets in once somebody has left.
// Computer (1366 × 768), a tablet, an upright phone and the smallest one, in both languages. YouTube is never asked.
//
//   the built site on wrangler dev with SWM_LOCAL_UNPACED (49 friends come from one address):
//   node scripts/harness/from-app/run.cjs http://localhost:8787 [out dir]
const { chromium } = require('playwright');

const SITE = process.argv[2] || 'http://localhost:8787';
const OUT = process.argv[3];
let fails = 0;
const check = (ok, label, extra) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && extra !== undefined ? ` → ${JSON.stringify(extra)}` : ''}`);
  if (!ok) fails++;
};
const until = async (fn, ms = 10000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const v = await Promise.resolve().then(fn).catch(() => null);
    if (v) return v;
    await new Promise((r) => setTimeout(r, 100));
  }
  return null;
};
const newRoom = () => `five${Math.random().toString(36).slice(2, 9)}`;
const SIZES = [
  { key: 'computer', width: 1366, height: 768, lang: 'en' },
  { key: 'tablet', width: 820, height: 1180, lang: 'tr', touch: true },
  { key: 'phone', width: 390, height: 844, lang: 'en', touch: true },
  { key: 'small phone', width: 320, height: 568, lang: 'tr', touch: true },
];
const WORDS = {
  en: { next: 'Play next', none: 'Nothing is on in the room right now.', page: 'The film plays on its own page', off: 'There is no connection to the room.', full: 'The room is full', slow: 'Sam’s video is still loading' },
  tr: { next: 'Sıradaki olsun', none: 'Şu an odada açık bir video yok.', page: 'Film kendi sayfasında', off: 'Odayla bağlantı yok.', full: 'Oda dolu', slow: 'Sam: videosu hâlâ yükleniyor' },
};
/** Two pages of a made-up answer. */
const results = (from) => Array.from({ length: 6 }, (_, i) => ({ id: `aaaaaaaaaa${from + i}`.slice(-11), title: `Night train, part ${from + i}`, channel: 'Harbour Films', duration: 65 * (from + i) }));

/** A friend without a browser. */
function friend(room, name) {
  const ws = new WebSocket(`${SITE.replace(/^http/, 'ws')}/api/rooms/${room}/ws`);
  const inbox = [];
  const say = (message) => ws.send(JSON.stringify(message));
  ws.addEventListener('message', (e) => inbox.push(JSON.parse(e.data)));
  ws.addEventListener('open', () => say({ t: 'hello', v: 3, name, cid: `five-${name}-0001` }));
  return { say, inbox, close: () => ws.close(), in: () => until(() => inbox.some((m) => m.t === 'welcome')) };
}

(async () => {
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  async function person(size, room) {
    const ctx = await browser.newContext({ viewport: { width: size.width, height: size.height }, ...(size.touch ? { isMobile: true, hasTouch: true } : {}) });
    await ctx.route(/youtube\.com|ytimg|googlevideo/, (r) => r.abort());
    await ctx.route('**/api/youtube/search*', (r) => r.fulfill({ json: r.request().url().includes('page=PAGE2') ? { items: results(7) } : { items: results(1), next: 'PAGE2' } }));
    await ctx.addInitScript((lang) => Object.assign(localStorage, { lang, tipsSeen: '1', 'opt:autoInvite': '0', name: 'Alex', avatar: 'chef' }), size.lang);
    // The line can be cut: what is open goes, nothing new opens.
    await ctx.addInitScript(() => {
      const Real = window.WebSocket;
      const open = new Set();
      window.WebSocket = class extends Real {
        constructor(...args) {
          if (window.__cut) throw new Error('no line');
          super(...args);
          open.add(this);
        }
      };
      const ask = window.fetch;
      window.fetch = (...args) => (window.__cut ? Promise.reject(new TypeError('no line')) : ask(...args));
      window.__cutLine = (on) => {
        window.__cut = on;
        if (on) for (const ws of open) ws.close();
      };
    });
    const page = await ctx.newPage();
    page.setDefaultTimeout(9000);
    page.on('pageerror', (e) => check(false, `${size.key}: no error on the page`, String(e).slice(0, 300)));
    await page.goto(`${SITE}/r/${room}`);
    await page.fill('#name', 'Alex');
    await page.click('#name-form button.primary');
    return page;
  }
  const shot = async (page, name) => {
    if (!OUT) return;
    await page.addStyleTag({ content: '.app-updated { display: none !important; }' }).catch(() => {});
    await page.screenshot({ path: `${OUT}/${name.replace(/ /g, '-')}.png` });
  };
  /** Everything of this kind lies inside the window, nothing is cut off at its side. */
  const inside = (page, selector) =>
    page.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length).map((e) => e.getBoundingClientRect()).filter((r) => r.left < -0.5 || r.right > innerWidth + 0.5).length === 0, selector);
  const press = (page, selector) => page.evaluate((s) => document.querySelector(s).click(), selector);

  async function room(size) {
    const w = WORDS[size.lang];
    const id = newRoom();
    const page = await person(size, id);
    await page.waitForSelector('.room');
    const phone = size.width < 600;
    if (phone) await press(page, '#ph-tab-search');
    await page.waitForSelector('#media-input', { state: 'visible' });
    await page.waitForTimeout(1200); // wait-ok: nothing may come by itself, so there is nothing to wait for
    check((await page.locator('.search-idea').count()) === 0, `${size.key}: no ideas by themselves when the room opens`);

    // 4a. Nothing is on.
    await press(page, '.settings-links [data-trouble]');
    const said = () => page.evaluate(() => document.querySelector('.trouble')?.innerText ?? '');
    check(await until(async () => (await said()).includes(w.none)), `${size.key}: "Is something wrong?" says that nothing is on`, await said());
    await shot(page, `${size.key}-trouble`);
    check(await inside(page, '.confirm-dialog *'), `${size.key}: … and fits`);
    await page.click('[data-confirm="yes"]');

    // 1. First ideas, then "Show more".
    await page.click('#media-input');
    await page.waitForSelector('.search-idea');
    check((await page.locator('.search-idea').count()) === 6 && (await inside(page, '.search-idea')), `${size.key}: a press into the empty box brings six ideas`);
    await shot(page, `${size.key}-ideas`);
    await page.locator('#media-input').pressSequentially('a');
    check(!(await page.locator('.search-idea').first().isVisible().catch(() => false)), `${size.key}: … typing takes them away`);
    await page.fill('#media-input', '');
    await page.click('#media-input');
    await page.locator('.search-idea').nth(1).click();
    await page.waitForSelector('.search-more');
    check((await page.inputValue('#media-input')) === 'Karaoke' && (await page.locator('.search-row').count()) === 6, `${size.key}: … and one of them searches`);
    await page.click('.search-more');
    await until(async () => (await page.locator('.search-row').count()) === 12);
    check((await page.locator('.search-row').count()) === 12 && (await page.locator('.search-more').count()) === 0, `${size.key}: "Show more" adds the next ones, then goes`);
    check(await page.evaluate(() => document.activeElement?.querySelector('.search-title')?.textContent === 'Night train, part 7'), `${size.key}: … the focus is on the first new one`);
    await shot(page, `${size.key}-more`);
    await page.keyboard.press('Escape');
    await page.fill('#media-input', '');

    // 2. "Play next", 3. ⏳. Sam brings the videos: a film page stands still, the rest waits in the queue.
    const sam = friend(id, 'Sam');
    await sam.in();
    sam.say({ t: 'load', media: { kind: 'page', url: 'https://films.example/night-train' }, title: 'Night train' });
    for (const n of [1, 2, 3]) sam.say({ t: 'enqueue', media: { kind: 'html5', url: `https://films.example/${n}.mp4` } });
    if (!phone) await press(page, '.tab[data-tab="queue"]');
    await page.waitForFunction(() => document.querySelectorAll('.queue-item').length === 3);
    const titles = () => page.evaluate(() => [...document.querySelectorAll('.queue-item')].map((e) => /\d\.mp4/.exec(e.textContent)?.[0]));
    const last = page.locator('.queue-item').nth(2);
    await last.scrollIntoViewIfNeeded();
    await shot(page, `${size.key}-queue`);
    check(await inside(page, '.queue-item *'), `${size.key}: the queue's buttons fit`);
    await last.getByRole('button', { name: w.next }).click();
    await until(async () => (await titles())[0] === '3.mp4');
    check(JSON.stringify(await titles()) === '["3.mp4","1.mp4","2.mp4"]', `${size.key}: "Play next" puts the last one to the front`, await titles());
    check((await page.locator('.queue-item').nth(1).getByRole('button', { name: w.next }).count()) === 1 && (await page.locator('.queue-item').nth(0).getByRole('button', { name: w.next }).count()) === 0, `${size.key}: … the second in line has it once, the first not at all`);

    sam.say({ t: 'control', action: 'play', position: 0 });
    await until(() => sam.inbox.some((m) => m.t === 'state' && !m.state.paused), 3000);
    sam.say({ t: 'ready', ready: false });
    const mark = () => page.evaluate(() => [...document.querySelectorAll('.where-mark')].map((e) => `${e.textContent} ${e.title}`));
    await until(async () => (await mark()).length > 0, 6000);
    check((await mark()).some((m) => m === `⏳ ${w.slow}`), `${size.key}: ⏳ on Sam's face`, [await mark(), sam.inbox.filter((m) => m.t === 'waiting' || m.t === 'state').slice(-3)]);
    check(await page.evaluate((n) => [...document.querySelectorAll('#members .person')].some((p) => p.textContent.includes('Sam') && p.querySelector('.where-loading')), 0), `${size.key}: … and in People`);
    if (phone) await press(page, '#ph-tab-room');
    await shot(page, `${size.key}-loading`);
    sam.say({ t: 'ready', ready: true });
    await until(async () => !(await mark()).some((m) => m.startsWith('⏳')), 6000);
    check(!(await mark()).some((m) => m.startsWith('⏳')), `${size.key}: … gone when it is there`, await mark());

    // 4b. From the profile menu, and with no line.
    await press(page, '#profile-panel [data-trouble]');
    check(await until(async () => (await said()).includes(w.page)), `${size.key}: on a film page it points there`, await said());
    await page.evaluate(() => window.__cutLine(true));
    check(await until(async () => (await said()).includes(w.off)), `${size.key}: with no line it says so`, await said());
    await shot(page, `${size.key}-no-line`);
    // In one go: the room also tries by itself, and the button goes as soon as the line is there.
    await page.evaluate(() => {
      const again = document.querySelector('.trouble-end .primary');
      window.__cutLine(false);
      again.click();
    });
    await press(page, '.settings-links [data-trouble]');
    check(await until(async () => (await said()).includes(w.page)), `${size.key}: … "Connect again" brings it back`, await said());
    sam.close();
    await page.context().close();
  }

  async function full(size) {
    const w = WORDS[size.lang];
    const id = newRoom();
    const friends = [];
    while (friends.length < 50) {
      const more = Array.from({ length: Math.min(8, 50 - friends.length) }, (_, i) => friend(id, `Sam${friends.length + i}`));
      await Promise.all(more.map((f) => f.in()));
      friends.push(...more);
    }
    const page = await person(size, id);
    const there = await page.waitForSelector('#room-full', { timeout: 10000 }).catch(() => null);
    check(!!there && (await page.locator('#room-full h2').textContent()) === w.full, `${size.key}: the full room is a page of its own`);
    await shot(page, `${size.key}-full`);
    check(await inside(page, '#room-full *'), `${size.key}: … and fits`);
    friends[1].inbox.length = 0;
    friends[0].close();
    await until(() => friends[1].inbox.some((m) => m.t === 'members'));
    await page.click('#room-full .primary');
    await page.waitForLoadState();
    if (await page.locator('#name-form button.primary').isVisible().catch(() => false)) await page.click('#name-form button.primary');
    const inRoom = await until(async () => (await page.locator('#people-count').textContent()) === '50');
    check(!!inRoom && (await page.locator('#room-full').count()) === 0, `${size.key}: … "Try again" gets in when somebody has left`);
    for (const f of friends) f.close();
    await page.context().close();
  }

  const only = process.env.ONLY;
  const sizes = SIZES.filter((s) => !only || s.key === only);
  const rooms = sizes.map((s) => room(s).catch((e) => check(false, `${s.key}: the run`, String(e).slice(0, 400))));
  // Fifty friends at a time, beside the rooms above.
  for (const s of sizes.filter((s) => s.key !== 'tablet')) await full(s).catch((e) => check(false, `${s.key}: the full room`, String(e).slice(0, 400)));
  await Promise.all(rooms);
  await browser.close();
  console.log(fails ? `✗ ${fails} failed` : '✓ all good');
  process.exit(fails ? 1 : 0);
})();
