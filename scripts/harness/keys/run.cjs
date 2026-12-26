// Card KB1 (owner, 22 Nov 2026: "every shortcut works without clicking first"): the room's one key router. Each key is
// pressed with the focus in each place that matters and the right thing must happen:
//   - the page (nothing focused): Space plays / pauses, → seeks 5 s, T toggles cinema mode;
//   - the YouTube player after a click on it (R26 gives the focus back): Space and ← / → still work;
//   - the chat box: Space and T are typed, nothing else happens;
//   - Five Frames open, focus NOT on its board: letters (T too) go into the word, Space still plays / pauses, → seeks;
//   - the Shorts view: ↓ is "next Short", Space plays / pauses;
//   - card SYNC4: on a slow line one press is enough, also right after a ← / → (it was lost while YouTube loaded);
//   - card SYNC5: whoever joins a paused room, or clicks a pinned moment there, starts it for nobody; one press then does;
//   - Test Lab `keys.map` prints the table (typing > dialogs > game > room);
//   - card SET1b: an empty room puts the cursor in the search box; when someone else starts a video it leaves the box
//     and Space works; someone who joins a room with a video loaded gets no cursor there and Space works at once.
// YouTube is the stand-in player (fake-youtube.cjs), so this needs no YouTube servers.
//
//   npm run build && (cd apps/server && npx wrangler dev --port 8787 --var SWM_LOCAL_UNPACED:1 --var SWM_LAB_SERVER:1)
//   node scripts/harness/keys/run.cjs [site]
const { chromium } = require('playwright');
const { fakeYouTube } = require('../fake-youtube.cjs');

const SITE = process.argv[2] || 'http://localhost:8787';
let fails = 0;
const check = (ok, label, extra) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${extra !== undefined && !ok ? ' → ' + JSON.stringify(extra) : ''}`);
  if (!ok) fails++;
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 8000) {
  for (let i = 0; i < ms / 100; i++) {
    const v = await fn().catch(() => null);
    if (v) return v;
    await wait(100);
  }
  return null;
}

async function open(browser, id, player) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  await fakeYouTube(ctx, player);
  await ctx.addInitScript(() => {
    for (const [k, v] of Object.entries({ lang: 'en', name: 'Robin', avatar: 'wizard', 'opt:autoInvite': '0', tipsSeen: '1', 'fiveFrames:howSeen': '1' })) localStorage.setItem(k, v);
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${SITE}/r/${id}?debug=1#back`);
  await page.waitForFunction(() => !!window.__swmLab && !!document.querySelector('#media-input'), null, { timeout: 20000 });
  await wait(1200);
  const map = async () => JSON.parse((await page.evaluate(async () => (await window.__swmLab.run('keys.map')).text)).replace(/^[^{]*/, ''));
  const playing = () => until(async () => (await map()).now.playerPaused === false, 15000);
  const inBox = () => page.evaluate(() => document.activeElement?.id === 'media-input');
  return { ctx, page, errors, map, playing, inBox };
}
const newId = () => `kb${Math.random().toString(36).slice(2, 8)}`;

async function room(browser, link) {
  const r = await open(browser, newId());
  await r.page.fill('#media-input', link);
  await r.page.click('#media-form button[value=load]');
  await r.playing();
  return r;
}

/** Presses `key`, waits, and returns the router's table afterwards. */
async function press(r, key, ms = 1000) {
  await r.page.keyboard.press(key);
  await wait(ms);
  return r.map();
}
const unfocus = (page) => page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());

(async () => {
  const browser = await chromium.launch();

  // ---- Card SET1b: the cursor in the search box only in an empty room ----
  const id = newId();
  const e1 = await open(browser, id);
  check(await e1.inBox(), 'empty room: the search box has the cursor (ready to search)');
  const e2 = await open(browser, id);
  check(await e2.inBox(), 'empty room, a second person: the search box has the cursor too');
  await e2.page.fill('#media-input', 'https://www.youtube.com/watch?v=M7lc1UVf-VE');
  await e2.page.click('#media-form button[value=load]');
  await e1.playing();
  await wait(600);
  check(!(await e1.inBox()), 'someone else started a video: the cursor left the empty search box');
  let e = await press(e1, 'Space');
  check(e.now.playerPaused === true && /room play/.test(e.last), 'then Space pauses the video without a click', e);
  await press(e1, 'Space');
  const e3 = await open(browser, id);
  await e3.playing();
  const lab = JSON.parse((await e3.page.evaluate(async () => (await window.__swmLab.run('sources.state')).text)).replace(/^[^{]*/, ''));
  check(!(await e3.inBox()) && lab.readySkipped === true && lab.focused === false, 'joining a room with a video loaded: no cursor in the search box (lab sources.state)', lab);
  e = await press(e3, 'Space');
  check(e.now.playerPaused === true && /room play/.test(e.last), 'joining a room with a video loaded: Space works at once', e);
  await press(e3, 'Space');
  check([e1, e2, e3].every((r) => r.errors.length === 0), 'no page errors (SET1b)', [e1, e2, e3].map((r) => r.errors));
  for (const r of [e1, e2, e3]) await r.ctx.close();

  // ---- A YouTube video in the room view ----
  const a = await room(browser, 'https://www.youtube.com/watch?v=M7lc1UVf-VE');
  let m = await a.map();
  check(m.now.playerPaused === false, 'the video plays', m.now);
  check(['play', 'seek', 'shorts', 'cinema'].every((id) => m.room.includes(id)), 'keys.map lists the room keys play, seek, shorts, cinema', m.room);
  check(m.order.join('>') === 'typing>dialog>game>widget>room', 'keys.map shows the priority typing > dialogs > game > focused widget > room', m.order);

  // The page has the focus.
  await unfocus(a.page);
  m = await press(a, 'Space');
  check(m.now.playerPaused === true && /room play/.test(m.last), 'page: Space pauses the video', m);
  m = await press(a, 'Space');
  check(m.now.playerPaused === false, 'page: Space plays it again', m.now);
  const t0 = m.now.time;
  m = await press(a, 'ArrowRight');
  check(/room seek/.test(m.last) && m.now.time >= t0 + 4, 'page: → seeks 5 s ahead', { t0, m });
  m = await press(a, 't');
  check(m.now.cinema === true && /room cinema/.test(m.last), 'page: T turns cinema mode on', m);
  m = await press(a, 't');
  check(m.now.cinema === false, 'page: T turns it off again', m.now);

  // A click in the YouTube player: the focus goes into its frame, then comes back (R26), and the keys work.
  const frame = await (await a.page.$('#theater iframe')).boundingBox();
  await a.page.mouse.click(frame.x + frame.width / 2, frame.y + frame.height / 3);
  await wait(1000);
  m = await a.map();
  const wasPaused = m.now.playerPaused;
  m = await press(a, 'Space');
  check(m.now.playerPaused === !wasPaused && /room play/.test(m.last), 'after a click in the YouTube player: Space plays / pauses', { wasPaused, m });
  if (m.now.playerPaused) m = await press(a, 'Space');
  const t1 = m.now.time;
  m = await press(a, 'ArrowLeft');
  check(/room seek/.test(m.last) && m.now.time <= t1 - 3, 'after a click in the YouTube player: ← seeks 5 s back', { t1, m });

  // The chat box: the keys are typed.
  await a.page.click('#chat-input');
  const before = (await a.map()).now.playerPaused;
  await a.page.keyboard.type(' t');
  await wait(400);
  m = await a.map();
  const chat = await a.page.evaluate(() => document.getElementById('chat-input').value);
  check(chat === ' t' && m.now.playerPaused === before && m.now.cinema === false && /typing/.test(m.last), 'chat box: Space and T are typed, the video and cinema mode stay', { chat, m });
  await a.page.evaluate(() => (document.getElementById('chat-input').value = ''));

  // Five Frames open, the focus somewhere else (the page): its letters go into the word without a click on it.
  await a.page.evaluate(() => window.__swmLab.run('games.open.word'));
  await until(() => a.page.evaluate(() => !!document.querySelector('#game-stage .ff-board .ff-row')), 10000);
  await wait(600);
  await unfocus(a.page);
  const typed = () =>
    a.page.evaluate(() => {
      const row = document.querySelector('#game-stage .ff-board .ff-row.current') ?? document.querySelector('#game-stage .ff-board .ff-row:not(.done)');
      return row ? [...row.querySelectorAll('.ff-cell')].map((c) => c.textContent.trim()).join('') : null;
    });
  m = await a.map();
  check(m.games.some((g) => g.id === 'fiveFrames' && g.open), 'keys.map lists Five Frames as an open game', m.games);
  await a.page.keyboard.type('ct');
  await wait(400);
  m = await a.map();
  check(/^CT/i.test((await typed()) ?? '') && m.now.cinema === false && /game fiveFrames/.test(m.last), 'Five Frames (no click on it): C and T go into the word, no cinema mode', { typed: await typed(), m });
  // GL8: Space toggles from the player's state at the press, and a slow runner's player takes more than the 1 s of
  // `press` to start or stop: wait for the state each step expects instead of reading it after a fixed time.
  const flipped = async (from) => (await until(async () => { const x = await a.map(); return x.now.playerPaused === !from ? x : null; })) ?? (await a.map());
  const p0 = m.now.playerPaused;
  await a.page.keyboard.press('Space');
  m = await flipped(p0);
  check(m.now.playerPaused === !p0 && /room play/.test(m.last), 'Five Frames open: Space still plays / pauses the video', m);
  if (m.now.playerPaused) {
    await a.page.keyboard.press('Space');
    await flipped(true);
  }
  m = await press(a, 'ArrowRight');
  check(/room seek/.test(m.last), 'Five Frames open: → still seeks the video', m.last);
  // With the board focused (a click on it) Space is still the room's.
  await a.page.click('#game-stage .ff-board');
  const p1 = (await a.map()).now.playerPaused;
  await a.page.keyboard.press('Space');
  m = await flipped(p1);
  check(m.now.playerPaused === !p1, 'a click on the board, then Space: plays / pauses (not a letter)', m);
  await press(a, 'Backspace', 150);
  await press(a, 'Backspace', 150);
  check(((await typed()) ?? '').replace(/\s/g, '') === '', 'Backspace goes into the word', await typed());
  check(a.errors.length === 0, 'no page errors (room view)', a.errors);
  await a.ctx.close();

  // ---- Card SYNC4: every play loads for 900 ms; one press each, at another moment of the engine's half second ----
  const slowId = newId();
  const slowA = await open(browser, slowId, { bufferMs: 900 });
  const slowB = await open(browser, slowId, { bufferMs: 900 });
  await slowA.page.fill('#media-input', 'https://www.youtube.com/watch?v=M7lc1UVf-VE');
  await slowA.page.click('#media-form button[value=load]');
  await Promise.all([slowA.playing(), slowB.playing()]);
  await unfocus(slowA.page);
  const areBoth = async (paused) => (await Promise.all([slowA.map(), slowB.map()])).every((x) => x.now.playerPaused === paused);
  // Reached within 6 s, and it stays so: the room has taken the press, nothing puts it back.
  const both = async (paused) => {
    if (!(await until(() => areBoth(paused), 6000))) return false;
    for (const end = Date.now() + 1500; Date.now() < end; await wait(100)) if (!(await areBoth(paused))) return false;
    return true;
  };
  const counted = [];
  slow: for (const [i, arrow] of [false, false, false, true, true].entries()) {
    for (const paused of [true, false]) {
      await wait(i * 110); // the pause / play before has settled (`both`); another moment of the half second
      if (arrow) {
        await slowA.page.keyboard.press('ArrowRight');
        await wait(250);
      }
      await slowA.page.keyboard.press('k');
      const done = await both(paused);
      counted.push(`${arrow ? '→ ' : ''}${paused ? 'pause' : 'play'} ${done ? 'ok' : 'LOST'}`);
      if (!done) break slow;
    }
  }
  check(!counted.some((x) => /LOST/.test(x)), 'a slow line: every single press on K plays / pauses for both people, right after a jump too', counted);
  check([slowA, slowB].every((r) => r.errors.length === 0), 'no page errors (slow line)', [slowA, slowB].map((r) => r.errors));

  // ---- Card SYNC5: guests join while the room is paused; their YouTube starts a video that is told to jump ----
  await slowB.ctx.close();
  await until(async () => (await slowA.map()).now.time >= 3);
  await slowA.page.keyboard.press('p');
  await slowA.page.keyboard.press('Enter');
  await slowA.page.waitForSelector('#pin-strip .pin-mark');
  await unfocus(slowA.page);
  await slowA.page.keyboard.press('ArrowRight');
  await slowA.page.keyboard.press('k');
  await until(async () => (await slowA.map()).now.playerPaused);
  const joins = [];
  for (const bufferMs of [300, 1500]) {
    const guest = await open(browser, slowId, { bufferMs, aheadS: 20 });
    const now = () => Promise.all([slowA.map(), guest.map()]).then((all) => all.map((x) => x.now));
    // Nobody plays for as long as the guest's video needs to load, and a good second more.
    const quiet = async (label) => {
      for (const end = Date.now() + bufferMs + 1300; Date.now() < end; await wait(100)) {
        if ((await now()).some((x) => !x.playerPaused)) return joins.push(`${bufferMs} ms, ${label}: PLAYS`);
      }
      const [a, g] = await now();
      joins.push(`${bufferMs} ms, ${label}: ${Math.abs(a.time - g.time) <= 1 && g.time > 1 ? 'quiet' : `APART ${a.time} / ${g.time}`}`);
    };
    await until(() => guest.page.evaluate(() => !!document.querySelector('#pin-strip .pin-mark')));
    await quiet('joined');
    const before = (await now())[0].time;
    await guest.page.click('#pin-strip .pin-mark');
    await until(async () => (await now())[0].time < before);
    await quiet('a pinned moment');
    await unfocus(guest.page);
    await guest.page.keyboard.press('k');
    const plays = await until(async () => (await now()).every((x) => !x.playerPaused && x.time > 1), 6000);
    joins.push(`${bufferMs} ms, one press: ${plays ? 'plays' : 'LOST'}`);
    await slowA.page.keyboard.press('ArrowRight');
    await slowA.page.keyboard.press('k');
    await until(async () => (await now()).every((x) => x.playerPaused));
    joins.push(...guest.errors);
    await guest.ctx.close();
  }
  check(joins.every((x) => /: (quiet|plays)$/.test(x)), 'joining a paused room, or a pinned moment in it, starts it for nobody; one press does', joins);
  await slowA.ctx.close();

  // ---- The Shorts view ----
  const s = await room(browser, 'https://www.youtube.com/shorts/aqz-KE-bpKQ');
  await until(() => s.page.evaluate(() => document.documentElement.classList.contains('shorts-view')), 10000);
  await wait(800);
  await unfocus(s.page);
  m = await press(s, 'Space');
  check(m.now.shorts === true && m.now.playerPaused === true && /room play/.test(m.last), 'Shorts view: Space pauses', m);
  await press(s, 'Space');
  m = await press(s, 'ArrowDown');
  check(/room shorts/.test(m.last), 'Shorts view: ↓ is "next Short"', m.last);
  check(s.errors.length === 0, 'no page errors (Shorts view)', s.errors);
  await s.ctx.close();

  await browser.close();
  console.log(fails ? `\n${fails} FAILED` : '\nall ok');
  process.exit(fails ? 1 : 0);
})();
