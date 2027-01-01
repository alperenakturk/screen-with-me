// Card TICKET1: the ticket after an evening, as in the phone app, in a real browser against the local server:
//   1. Alex and Sam watch for twelve minutes (the Test Lab lets them pass); on the home page Alex finds the ticket, once:
//      the day, Sam, the time, what was on. Later it lies in "Your tickets"; it can be copied (never the room's address)
//      and thrown away.
//   2. No ticket: alone, with my own second tab, or after a few minutes.
//   3. Not on it: whom I have blocked. Two tabs of mine in one room count once; coming back goes on with the same ticket.
//   4. The title of a video goes after 30 days, and nothing of a ticket is ever sent anywhere.
//
//   npm run build && npx wrangler dev --port 8787
//   node scripts/harness/video-server.mjs <folder> 5300
//   NODE_PATH=$(npm root -g) node scripts/harness/evening-ticket/run.cjs [http://localhost:8787] [http://localhost:5300/video.webm] [folder for pictures]
const { chromium, devices } = require('playwright');

const SITE = process.argv[2] ?? 'http://localhost:8787';
const FILM = process.argv[3] ?? 'http://localhost:5300/video.webm';
const OUT = process.argv[4];
const COMPUTER = { viewport: { width: 1366, height: 768 } };
const PHONE = { ...devices['iPhone 13'] };
const SMALL = { ...devices['iPhone SE'], viewport: { width: 320, height: 568 } };
const newRoom = () => 'et' + Math.random().toString(36).slice(2, 10);
const DAY = 86_400_000;

let failed = 0;
const check = (ok, name, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${ok || detail === '' ? '' : ` → ${JSON.stringify(detail)}`}`);
  if (!ok) failed++;
};
async function until(test, ms = 8000) {
  for (const end = Date.now() + ms; ; ) {
    const value = await test();
    if (value || Date.now() > end) return value || null;
    await new Promise((done) => setTimeout(done, 100)); // wait-ok: the poll's own step
  }
}
async function person(browser, device = COMPUTER, lang = 'en') {
  const context = await browser.newContext({ ...device, permissions: ['clipboard-read', 'clipboard-write'] });
  await context.addInitScript((lang) => Object.assign(localStorage, { lang, tipsSeen: '1', 'opt:autoInvite': '0' }), lang);
  const page = await context.newPage();
  page.on('pageerror', (e) => check(false, 'no error on the page', e.message));
  return page;
}
async function enter(page, room, name) {
  await page.goto(`${SITE}/r/${room}?debug=1`);
  if (name) await page.fill('#name', name);
  // (Coming back to a room asks nothing; another tab of mine does.)
  await until(() => page.evaluate(() => !!document.querySelector('.room') || !!document.querySelector('#name-form button.primary')?.getClientRects().length));
  if (!(await page.$('.room'))) await page.click('#name-form button.primary');
  await page.waitForSelector('.room');
  await until(() => page.evaluate(() => !document.getElementById('voice-card').hidden && !!window.__swmLab));
}
const open = (page, link) => page.evaluate((link) => {
  const form = document.getElementById('media-form');
  document.getElementById('media-input').value = link;
  form.requestSubmit(form.querySelector('[value=load]'));
}, link);
/** So many minutes pass for the ticket; the answer: what it has written down. */
const pass = async (page, minutes) => {
  const text = (await page.evaluate((m) => window.__swmLab.run('evening.now', `wait ${m}`), minutes))?.text ?? '';
  try { return JSON.parse(text.slice(text.indexOf('{'))); } catch { return { text }; }
};
const ready = (page) => until(async () => (await pass(page, 0)).writing === true);
const home = async (page) => { await page.goto(SITE); await page.waitForSelector('#start-form'); };
const paper = (page) => page.evaluate(() => {
  const t = document.querySelector('.dialog-backdrop .evening-paper');
  if (!t) return null;
  const d = t.closest('[role=dialog], [role=alertdialog]');
  const r = d.getBoundingClientRect();
  return {
    title: d.querySelector('h3').textContent, text: t.innerText.replace(/\s+/g, ' ').trim(), faces: t.querySelectorAll('img[src^="/avatars/"]').length,
    buttons: [...d.querySelectorAll('button')].map((b) => b.textContent.trim()), inside: r.top >= 0 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight,
    still: d.scrollHeight <= d.clientHeight + 1 && d.scrollWidth <= d.clientWidth + 1, others: [...t.querySelectorAll('img')].filter((i) => new URL(i.src).origin !== location.origin).length,
  };
});
const stubs = (page) => page.evaluate(() => { const box = document.getElementById('tickets'); return box && box.getClientRects().length ? [...box.querySelectorAll('.evening-stub')].map((b) => b.getAttribute('aria-label')) : []; });
const press = (page, word) => page.evaluate((word) => [...document.querySelectorAll('.dialog-backdrop button')].filter((b) => b.textContent.trim() === word).at(-1).click(), word);
const shot = async (page, name) => { if (!OUT) return; await until(() => page.evaluate(() => !document.querySelector('.swm-intro') && document.getAnimations().every((a) => a.playState !== 'running' || a.effect.getTiming().iterations === Infinity))); await page.screenshot({ path: `${OUT}/${name}.png` }); };

async function oneEvening(browser, device, label) {
  const room = newRoom();
  const [alex, sam] = [await person(browser, device), await person(browser)];
  const sent = [];
  alex.on('request', (r) => { if (/12 min|evenings/.test(r.postData() ?? '')) sent.push(r.url()); });
  await enter(alex, room, 'Alex');
  await enter(sam, room, 'Sam');
  await open(alex, FILM);
  await until(() => alex.evaluate(() => { const v = document.querySelector('#player video'); return v && !v.paused && v.currentTime > 0.3; }), 15000);
  check(await ready(alex), `${label}: with a friend in the room the evening is written down`);
  const now = await pass(alex, 12);
  check(now.minutes === 12 && now.people?.join() === 'Sam' && now.videos === 1, `${label}: twelve minutes with Sam, one video`, now);
  await home(alex);
  const t = await until(() => paper(alex));
  const day = new Date(Date.now() - 5 * 3_600_000);
  check(t?.title === `That was ${day.toLocaleDateString('en', { weekday: 'long' })}.`, `${label}: back on the home page the ticket is there`, t);
  check(!!t && t.text.includes(String(day.getDate())) && t.text.includes(day.toLocaleDateString('en', { month: 'long' })) && /12 min together/.test(t.text) && /1 video/.test(t.text) && /\bSam\b/.test(t.text) && /You watched this video\.webm/.test(t.text) && t.faces === 1, `${label}: it says the day, with whom, how long and what was on`, t);
  check(t?.inside && t.still, `${label}: the whole ticket is on the screen`, t);
  check(t?.others === 0, `${label}: nothing is fetched from another site for it`, t);
  await shot(alex, `${label}-ticket`);
  await press(alex, 'Share the ticket');
  const said = (await until(() => alex.evaluate(() => navigator.clipboard.readText().catch(() => ''))))?.replaceAll('\r', '');
  check(/^🎟️ .*\nWith Sam, 12 min together\n1 video\nWe watched: video\.webm$/.test(said ?? '') && !said.includes(room), `${label}: what is shared is words, never the room`, said);
  await press(alex, 'Done');
  check(!(await paper(alex)) && (await stubs(alex)).length === 1, `${label}: it lies among "Your tickets"`, await stubs(alex));
  await alex.evaluate(() => document.getElementById('tickets').scrollIntoView({ block: 'center' }));
  await shot(alex, `${label}-list`);
  await alex.reload();
  await until(async () => (await stubs(alex)).length === 1);
  check(!(await paper(alex)), `${label}: it opens by itself only once`);

  // Out and in again: the same ticket goes on.
  await enter(alex, room);
  await ready(alex);
  const more = await pass(alex, 35);
  check(more.minutes === 47 && more.videos === 1, `${label}: coming back goes on with the same evening`, more);
  await home(alex);
  check(/47 min together/.test((await until(() => paper(alex)))?.text ?? '') && (await stubs(alex)).length === 1, `${label}: half an hour later the ticket is shown again, and it is one`, [await paper(alex), await stubs(alex)]);
  await press(alex, 'Throw it away');
  await until(() => alex.evaluate(() => document.querySelectorAll('.dialog-backdrop').length === 2));
  await shot(alex, `${label}-throw`);
  await alex.evaluate(() => [...document.querySelectorAll('.dialog-backdrop')].at(-1).querySelector('[data-confirm=yes]').click());
  check(!!(await until(async () => !(await stubs(alex)).length && !(await paper(alex)))) && (await alex.evaluate(() => localStorage.getItem('evenings'))) === '[]', `${label}: thrown away, nothing of it is left`, await alex.evaluate(() => localStorage.getItem('evenings')));
  check(sent.length === 0, `${label}: no ticket is sent anywhere`, sent);
  await alex.context().close();
  await sam.context().close();
}

async function noEvening(browser) {
  const room = newRoom();
  const alex = await person(browser);
  await enter(alex, room, 'Alex');
  const tab = await alex.context().newPage();
  await enter(tab, room);
  await until(() => alex.evaluate(() => document.querySelectorAll('#members .person').length === 2));
  const two = await pass(alex, 15);
  check(!two.minutes, 'My own second tab is no company', two);
  const sam = await person(browser);
  await enter(sam, room, 'Sam');
  check(await ready(alex), 'A friend comes: now it counts');
  await until(() => tab.evaluate(() => document.querySelectorAll('#members .person').length === 3));
  await pass(tab, 15);
  const few = await pass(alex, 4);
  check(few.minutes === 4, 'Two tabs of mine count once', few);
  await tab.close();
  await home(alex);
  check(!(await until(() => paper(alex), 1500)) && !(await stubs(alex)).length, 'Four minutes were a quick look: no ticket');
  await enter(alex, room);
  await ready(alex);
  check((await pass(alex, 7)).minutes === 11, 'They count when the evening goes on');
  await alex.context().close();
  await sam.context().close();
}

async function blocked(browser) {
  const room = newRoom();
  const [alex, sam, kim] = [await person(browser), await person(browser), await person(browser)];
  await enter(alex, room, 'Alex');
  await enter(sam, room, 'Sam');
  await enter(kim, room, 'Kim');
  await ready(alex);
  await until(() => alex.evaluate(() => document.querySelectorAll('#members .person').length === 3));
  await pass(alex, 12);
  await alex.evaluate(() => [...document.querySelectorAll('#members .person')].find((p) => p.textContent.includes('Kim')).querySelector('.safety-block').click());
  const now = await until(async () => { const n = await pass(alex, 1); return n.people?.join() === 'Sam' && n; });
  check(!!now, 'Whom I have blocked is not on the ticket', await pass(alex, 0));
  await home(alex);
  const t = await until(() => paper(alex));
  check(!!t && !/Kim/.test(await alex.evaluate(() => localStorage.getItem('evenings'))), 'Nor in what the browser keeps');
  for (const p of [alex, sam, kim]) await p.context().close();
}

async function later(browser) {
  for (const [lang, device, label] of [['en', COMPUTER, 'computer'], ['tr', PHONE, 'phone-tr'], ['tr', SMALL, 'small-tr']]) {
    const page = await person(browser, device, lang);
    await page.addInitScript((DAY) => {
      if (localStorage.getItem('evenings')) return;
      const who = (...names) => names.map(([name, avatar]) => ({ key: name, name, avatar, ms: 600_000 }));
      const one = (days, minutes, more) => { const at = Date.now() - days * DAY; return { id: `t${days}`, room: 'testevening1', name: null, at, end: at + minutes * 60_000, ms: minutes * 60_000, videos: 0, shorts: 0, games: 0, ...more }; };
      localStorage.setItem('evenings', JSON.stringify([
        one(1, 102, { name: 'Friday crew', people: who(['Sam', 'detective'], ['Alex', 'robot'], ['Maya', 'fairy']), videos: 2, shorts: 31, best: { title: 'Big Buck Bunny 60fps 4K - Official Blender Foundation Short Film', video: 'aqz-KE-bpKQ', ms: 1, heard: Date.now() } }),
        one(9, 47, { people: who(['Sam', 'detective']), games: 3 }),
        one(40, 180, { name: 'The long room of everybody who came by', people: who(['Sam', 'detective'], ['Alex', 'robot'], ['Maya', 'fairy'], ['Robin', 'chef'], ['Kim', 'astronaut'], ['Jo', 'pirate'], ['Lee', 'robot']), videos: 2, best: { title: 'An old title', ms: 1, heard: Date.now() - 40 * DAY } }),
        ...Array.from({ length: 9 }, (_, i) => one(50 + i, 20, { people: who(['Sam', 'detective']) })),
      ]));
    }, DAY);
    await home(page);
    check((await until(async () => { const s = await stubs(page); return s.length && s; }))?.length === (device === COMPUTER ? 6 : 3), `${label}: the newest lie on the home page`, await stubs(page));
    check(!(await page.evaluate(() => localStorage.getItem('evenings'))).includes('An old title'), `${label}: a video's title goes after 30 days`);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.evening-stub')].every((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.height >= 44; }));
    check(wide, `${label}: they fit`, await page.evaluate(() => [innerWidth, document.documentElement.scrollWidth, ...[...document.querySelectorAll('.evening-stub')].map((b) => { const r = b.getBoundingClientRect(); return [r.left, r.right, r.height].map(Math.round).join(); })]));
    await page.evaluate(() => document.getElementById('tickets').scrollIntoView({ block: 'center' }));
    await shot(page, `${label}-newest`);
    for (const [i, name] of [[0, 'crew'], [1, 'games'], [2, 'long']]) {
      await page.evaluate((i) => document.querySelectorAll('.evening-stub')[i].click(), i);
      const t = await until(() => paper(page));
      check(t?.inside && t.still, `${label}: ticket "${name}" is whole on the screen`, t);
      const old = { en: /^That was (January|February|March|April|May|June|July|August|September|October|November|December) \d+\.$/, tr: /^\d+ \S+ böyle geçti\.$/ }[lang];
      check(old.test(t?.title) === (name !== 'crew'), `${label}: "${name}" is called by ${name === 'crew' ? 'its weekday' : 'its date'}`, t?.title);
      if (name === 'long') check(t.faces === 5 && /\+2/.test(t.text) && !/An old title/.test(t.text), `${label}: five faces and a number`, t);
      await shot(page, `${label}-${name}`);
      await page.keyboard.press('Escape');
      await until(async () => !(await paper(page)));
    }
    await page.evaluate(() => document.getElementById('tickets-all').click());
    check((await stubs(page)).length === 12, `${label}: "Show all" shows the rest`, (await stubs(page)).length);
    await page.context().close();
  }
}

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const parts = { computer: () => oneEvening(browser, COMPUTER, 'computer'), phone: () => oneEvening(browser, PHONE, 'phone'), none: () => noEvening(browser), blocked: () => blocked(browser), later: () => later(browser) };
  for (const [name, run] of Object.entries(parts)) {
    if (process.env.ONLY && !process.env.ONLY.split(',').includes(name)) continue;
    await run().catch((e) => check(false, `${name}: ran to its end`, e.message.split('\n')[0]));
  }
  await browser.close();
  console.log(failed ? `\n${failed} FAILED` : '\nall ok');
  process.exit(failed ? 1 : 0);
})();
