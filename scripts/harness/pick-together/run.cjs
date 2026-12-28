// Card APP31: "Pick together" and a held hand on the site. Two people (a computer in English, a phone in Turkish) get the
// same cards and answer in secret; the first one both want starts for the room. The window never covers the player and
// never scrolls; the picture stands whole with nothing on it. Then "Not now", a round without a match, cards from the
// queue, a room where only the host chooses, and holding a face. YouTube's answers are faked (no API key locally).
//   npm run build && (cd apps/server && npx wrangler dev --port 8787)
//   NODE_PATH=$(npm root -g) node scripts/harness/pick-together/run.cjs [http://localhost:8787] [out-dir]
const { fakeYouTube: fakePlayer } = require('../fake-youtube.cjs');
const { phoneReady } = require('../phone-ready.cjs');
const { chromium, devices } = require('playwright');

const SITE = process.argv[2] || 'http://localhost:8787';
const OUT = process.argv[3] || require('os').tmpdir();
let fails = 0;
const check = (ok, label, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${extra ? ` → ${extra}` : ''}`);
  if (!ok) fails++;
};
const TITLES = ['Ocean life in slow motion', 'How bridges stay up', 'The quiet mountains', 'Street food at midnight', 'A day with sea otters'];
/** The first two are real open films: the server asks YouTube for a queued video's title. */
const idOf = (i) => ['eRsGyueVLvQ', 'R6MlUcmOul8'][i] ?? `pick00000${String(i).padStart(2, '0')}`;

(async () => {
  const browser = await chromium.launch();
  const open = async (room, name, options, lang) => {
    const ctx = await browser.newContext(options);
    await fakePlayer(ctx);
    await ctx.route('**/api/youtube/search**', (route) =>
      route.fulfill({ contentType: 'application/json', body: JSON.stringify({ items: [...TITLES.map((title, i) => ({ id: idOf(i), title, channel: 'C', duration: 300 + i, live: false })), { id: 'liveliveliv', title: 'Live', channel: 'C', duration: null, live: true }] }) }));
    await ctx.addInitScript((l) => {
      try {
        localStorage.setItem('tipsSeen', '1');
        localStorage.setItem('lang', l);
        localStorage.setItem('opt:autoInvite', '0');
      } catch {}
    }, lang);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => check(false, `${name}: no page error`, e.message));
    await page.goto(`${SITE}/r/${room}?debug=1`);
    await page.fill('#name', name);
    await page.click('#name-form button.primary');
    await page.waitForSelector('.room');
    await phoneReady(page);
    return page;
  };
  const settled = (page) => page.waitForFunction(() => (document.querySelector('#both')?.getAnimations({ subtree: true }) ?? []).every((a) => a.playState !== 'running'));
  /** The window beside the video: whole on the screen, nothing cut, nothing over the player. */
  const fits = async (page, label) => {
    await settled(page);
    let r;
    // The player finds its new size a moment after the window has: what counts is where it all comes to rest.
    const end = Date.now() + 2000;
    do r = await measure(page);
    while ((!r.on || r.over || r.scroll || r.cut.length || r.strip > 1 || r.rail) && Date.now() < end);
    check(r.on && !r.over && !r.scroll && r.cut.length === 0 && r.small.length === 0, `${label}: whole, beside the player, nothing cut`, JSON.stringify(r));
    if (r.strip !== null) check(r.strip <= 1 && !r.rail, `${label}: it covers the side panel, no strip of it left over and nothing of the rail`, JSON.stringify([r.strip, r.rail]));
  };
  const measure = (page) =>
    page.evaluate(() => {
      const box = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; };
      const d = document.querySelector('#both');
      const w = box(d);
      const frame = document.querySelector('#player .slot:not(.spare) iframe, #player video');
      const p = frame && box(frame);
      const cut = [...d.querySelectorAll('button, img, p, h3, b, input')].filter((e) => e.getClientRects().length).map((e) => ({ e, b: box(e) })).filter(({ b }) => b.b > w.b + 1 || b.r > w.r + 1 || b.l < w.l - 1 || b.t < w.t - 1).map(({ e }) => e.id || e.className || e.tagName);
      // On a computer it stands where the side panel is.
      const side = box(document.querySelector('.side'));
      const beside = !d.classList.contains('low') && side.r > innerWidth - 60 && side.l > innerWidth / 2;
      const rail = document.querySelector('#fs-dock')?.getBoundingClientRect();
      return { strip: beside ? Math.abs(side.l - 8 - w.l) : null, rail: beside && !!rail && rail.width > 0 && rail.right > w.l + 1, on: w.l >= -1 && w.t >= 0 && w.r <= innerWidth + 1 && w.b <= innerHeight + 1, over: !!p && w.l < p.r - 1 && w.r > p.l + 1 && w.t < p.b - 1 && w.b > p.t + 1, cut, more: Math.max(d.scrollHeight - d.clientHeight, d.querySelector('.drawer-body').scrollHeight - d.querySelector('.drawer-body').clientHeight), scroll: d.scrollHeight > d.clientHeight + 1, small: [...d.querySelectorAll('button')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().height < (document.documentElement.classList.contains('phone') ? 44 : 24)).map((e) => e.id || e.textContent) };
    });
  /** The same at the sizes people have: small phones (a browser with its bars), a short laptop window, an upright tablet. */
  const fitsAll = async (page, label, sizes) => {
    const was = page.viewportSize();
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await page.waitForFunction(([w, h]) => innerWidth === w && innerHeight === h, [width, height]);
      await fits(page, `${label} ${width}×${height}`);
    }
    await page.setViewportSize(was);
    await page.waitForFunction((w) => innerWidth === w, was.width);
  };
  const PHONES = [[390, 664], [360, 640], [375, 812]];
  const COMPUTERS = [[1366, 657], [1920, 1080], [1024, 768], [820, 1180]];
  const text = (page, sel) => page.evaluate((s) => document.querySelector(s)?.textContent ?? '', sel);
  const title = (page) => text(page, '#both .both-ticket.top b');
  /** Test Lab `both.state`: the round as this page knows it. */
  const state = async (page) => JSON.parse((await page.evaluate(() => window.__swmLab.run('both.state'))).text.replace(/^[^{]*/, ''));
  const say = async (page, yes) => {
    const before = await text(page, '#both-count');
    await page.click(yes ? '#both-yes' : '#both-no');
    await page.waitForFunction((b) => (document.querySelector('#both-count')?.textContent ?? '') !== b, before);
  };
  const pickOpen = async (page, phone) => {
    await page.click(phone ? '#ph-tab-search' : '.tab[data-tab="queue"]');
    await page.click('#both-open');
    await page.waitForSelector('#both');
  };

  const room = `pt${Math.random().toString(36).slice(2, 8)}`;
  const alex = await open(room, 'Alex', { viewport: { width: 1366, height: 768 } }, 'en');
  const sam = await open(room, 'Sam', { ...devices['Pixel 7'] }, 'tr');
  await alex.fill('#media-input', 'https://www.youtube.com/watch?v=aqz-KE-bpKQ');
  await alex.keyboard.press('Enter');
  await sam.waitForSelector('#player iframe, #player .slot > *', { state: 'attached' });

  // ---- Choosing what the cards are about ----
  await pickOpen(alex, false);
  check((await text(alex, '#both h3')) === 'Pick together' && (await alex.locator('#both .both-idea').count()) === 6 && (await alex.locator('#both .yt-attrib').count()) === 1, 'computer: the window asks what the cards should be about, with the YouTube line');
  await fits(alex, 'computer, start');
  await fitsAll(alex, 'start', COMPUTERS);
  await alex.screenshot({ path: `${OUT}/pick-start.png` });
  await alex.locator('#both .both-idea').first().click();
  await alex.waitForSelector('#both .both-ticket.top');
  check((await title(alex)) === TITLES[0] && (await text(alex, '#both-count')) === '1 / 5', 'a topic lays out the found videos, without the live one', `${await title(alex)} ${await text(alex, '#both-count')}`);
  await fits(alex, 'computer, a card');
  await fitsAll(alex, 'a card', COMPUTERS);
  const picture = await alex.evaluate(() => {
    const img = document.querySelector('#both .both-ticket.top img');
    const b = img.getBoundingClientRect();
    const top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
    return { ratio: b.width / b.height, top: top === img || top?.contains(img), w: b.width };
  });
  check(Math.abs(picture.ratio - 16 / 9) < 0.03 && picture.top, 'the picture stands whole, with nothing on it', JSON.stringify(picture));
  await alex.screenshot({ path: `${OUT}/pick-card.png` });

  // ---- The other one is asked, and joins ----
  await sam.waitForSelector('#both-invite');
  const ask = await sam.evaluate(() => {
    const c = document.querySelector('#both-invite').getBoundingClientRect();
    const p = document.querySelector('#player').getBoundingClientRect();
    return { words: document.querySelector('#both-invite').textContent, over: c.top < p.bottom - 1 && c.bottom > p.top + 1 && c.left < p.right && c.right > p.left };
  });
  check(ask.words.includes('Alex ile video seç') && !ask.over, 'phone: "Pick a video with Alex" stands beside the video, not over it', JSON.stringify(ask));
  await sam.screenshot({ path: `${OUT}/pick-invite.png` });
  await sam.click('#both-join');
  await sam.waitForSelector('#both .both-ticket.top');
  await fits(sam, 'phone, a card');
  await fitsAll(sam, 'a card', PHONES);
  check((await sam.locator('#both .both-ticket.top img').boundingBox()).width > 150, 'phone: the picture is large enough to see');
  // Turned sideways the video has the whole screen: nothing of this over it, and it is there again upright.
  await sam.setViewportSize({ width: 839, height: 412 });
  await sam.waitForSelector('html.sideways');
  const gone = !(await sam.isVisible('#both'));
  await sam.setViewportSize({ width: 412, height: 839 });
  await sam.waitForSelector('html:not(.sideways) #both');
  check(gone, 'a phone turned sideways shows the video alone; upright the cards are back');
  check((await sam.locator('#both-invite').count()) === 0 && (await title(sam)) === TITLES[0], 'phone: joining opens the same cards and the question goes');
  await sam.screenshot({ path: `${OUT}/pick-phone.png` });
  await alex.waitForFunction(() => document.querySelectorAll('#both .both-face').length === 2);

  // ---- Answers: the buttons, the arrow keys, a push with the mouse ----
  await say(alex, true);
  await alex.keyboard.press('ArrowLeft');
  await alex.waitForFunction(() => document.querySelector('#both-count')?.textContent === '3 / 5');
  await settled(alex);
  const c = await alex.locator('#both .both-ticket.top').boundingBox();
  await alex.mouse.move(c.x + c.width / 2, c.y + 40);
  await alex.mouse.down();
  await alex.mouse.move(c.x + c.width / 2 + 60, c.y + 44, { steps: 4 });
  await alex.mouse.move(c.x + c.width / 2 + 170, c.y + 44, { steps: 4 });
  await alex.mouse.up();
  await alex.waitForFunction(() => document.querySelector('#both-count')?.textContent === '4 / 5');
  const mine = await state(alex);
  check(mine.mine === 'yny--', 'a button, the ← key and a push to the right each answer', mine.mine);
  await alex.click('#both-back');
  check((await title(alex)) === TITLES[2] && (await alex.getAttribute('#both-yes', 'aria-pressed')) === 'true', 'the card before comes back with what I said');
  const secret = await state(sam);
  check(!JSON.stringify(secret).includes('yny'), 'nobody else gets my answers', JSON.stringify(secret));

  // ---- The first one both want ----
  await say(sam, false);
  await say(sam, true);
  await sam.click('#both-yes');
  await alex.waitForSelector('#both .both-match');
  check((await text(alex, '#both h3')) === 'You both said yes!' && (await text(alex, '#both .both-match b')) === TITLES[2], 'both want it: the ticket comes together', await text(alex, '#both .both-match b'));
  await settled(alex);
  await alex.screenshot({ path: `${OUT}/pick-match.png` });
  await sam.screenshot({ path: `${OUT}/pick-match-phone.png` });
  await alex.waitForSelector('#both', { state: 'detached' });
  await sam.waitForSelector('#both', { state: 'detached' });
  const playing = await state(alex);
  check(playing.playing === idOf(2) && playing.round === null, 'and it plays for the room', JSON.stringify(playing));
  const lines = await alex.evaluate(() => document.querySelector('#chat-list')?.textContent ?? '');
  check(lines.includes(`Picked together: ${TITLES[2]}`) && !new RegExp(`(Alex|Sam)[^·]{0,30}${TITLES[2]}`).test(lines.replace('Picked together', '|')), 'the chat says it was picked together, not by one of them');

  // ---- "Not now", and a round nobody agrees in ----
  await pickOpen(sam, true);
  await fits(sam, 'phone, start');
  await fitsAll(sam, 'start', PHONES);
  await sam.screenshot({ path: `${OUT}/pick-start-phone.png` });
  await sam.fill('#both-words', 'otters');
  await sam.keyboard.press('Enter');
  await sam.waitForSelector('#both .both-ticket.top');
  // On the Queue tab, away from the chat: the question comes there.
  await alex.waitForSelector('#both-invite');
  check(await alex.evaluate(() => !!document.querySelector('[data-panel="queue"] #both-invite')), 'the question comes to the tab I look at');
  await alex.screenshot({ path: `${OUT}/pick-invite-queue.png` });
  await alex.click('#both-later');
  check((await alex.locator('#both-invite').count()) === 0 && (await text(alex, '#both-open')).includes('Pick a video with Sam'), '"Not now" sends the question away; the queue still offers it', await text(alex, '#both-open'));
  await alex.click('#both-open');
  await alex.waitForSelector('#both-join');
  await fits(alex, 'computer, joining');
  await alex.click('#both-join');
  await alex.waitForSelector('#both .both-ticket.top');
  for (let i = 0; i < 4; i++) await say(alex, false);
  await alex.click('#both-no');
  await alex.waitForSelector('#both .both-end');
  check((await text(alex, '#both .both-end')).includes('Those were all the cards'), 'all answered: it says so and waits', await text(alex, '#both .both-end'));
  await fits(alex, 'computer, all answered');
  await fitsAll(alex, 'all answered', COMPUTERS);
  for (let i = 0; i < 4; i++) await say(sam, true);
  await sam.click('#both-yes');
  await alex.waitForFunction(() => document.querySelector('#both .both-end')?.textContent.includes('No card that you all want'));
  await fits(sam, 'phone, no match');
  await alex.click('#both-new');
  await alex.waitForSelector('#both .both-idea');

  // ---- Cards from the queue ----
  await alex.click('#both-close');
  await sam.click('#both-leave').catch(() => {});
  await alex.fill('#media-input', 'night walk');
  await alex.press('#media-input', 'Enter');
  for (const n of [0, 1]) await alex.locator('.search-list').getByRole('button', { name: /queue/i }).nth(n).click();
  await alex.waitForFunction(() => document.querySelectorAll('#queue li').length === 2);
  let titled = false;
  for (const end = Date.now() + 9000; !titled && Date.now() < end; await alex.waitForTimeout(200) /* wait-ok: the step of a wait for the titles */) {
    const now = await state(alex);
    titled = now.round === null && now.fromQueue === 2;
  }
  if (titled) {
    await alex.click('#both-open');
    await alex.waitForSelector('#both-queue');
    await fitsAll(alex, 'start with a queue', COMPUTERS);
    await sam.click('#both-open');
    await sam.waitForSelector('#both-queue');
    await fitsAll(sam, 'start with a queue', PHONES);
    await sam.click('#both-close');
    await alex.click('#both-queue');
    await alex.waitForSelector('#both .both-ticket.top');
    check((await text(alex, '#both-count')) === '1 / 2', 'the videos in the queue become the cards');
    await alex.click('#both-leave');
    await alex.waitForSelector('#both', { state: 'detached' });
  } else console.log('skip the queue as cards: YouTube gave the server no titles (no internet)');

  // ---- A held hand ----
  await sam.click('#ph-tab-room').catch(() => {});
  const face = (page, name) => page.locator('#voice-people .together-person', { hasText: name });
  const hold = async (page, name) => {
    const b = await face(page, name).locator('.voice-face').boundingBox();
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
  };
  const hand = (page) => page.evaluate(() => document.querySelector('#voice-people [data-hand]')?.dataset.hand ?? 'none');
  await face(alex, 'Sam').click();
  check((await alex.locator('.person-pop').count()) === 1 && (await hand(sam)) === 'none', 'a short press on a face opens their menu, as before');
  await alex.keyboard.press('Escape');
  await hold(alex, 'Sam');
  await sam.waitForSelector('#voice-people [data-hand="theirs"]');
  check((await hand(alex)) === 'mine' && (await text(sam, '.hint-bubble')).includes('Alex elini tutuyor'), 'holding a face: the other one sees whose hand it is', await text(sam, '.hint-bubble'));
  // The ring is whole: the row of faces is a list that scrolls sideways and cuts what stands out of it.
  const ring = await sam.evaluate(() => { const f = document.querySelector('[data-hand]').getBoundingClientRect(); const l = document.querySelector('#voice-people').getBoundingClientRect(); return [f.left - l.left, f.top - l.top, l.bottom - f.bottom].map(Math.round); });
  check(ring.every((room) => room >= 6), 'phone: the ring around the face is not cut off', JSON.stringify(ring));
  await sam.screenshot({ path: `${OUT}/hand-phone.png` });
  // From the middle of writing something, as people do.
  await sam.focus('#chat-input');
  await hold(sam, 'Alex');
  await alex.waitForSelector('#voice-people [data-hand="both"]');
  await sam.waitForSelector('#voice-people [data-hand="both"]');
  // wait-ok: longer than one word of theirs lives without the next one coming
  await alex.waitForTimeout(5600);
  check((await hand(alex)) === 'both' && (await hand(sam)) === 'both', 'both hold: it stays for as long as they do');
  await alex.screenshot({ path: `${OUT}/hand-both.png` });
  await sam.mouse.up();
  await alex.waitForSelector('#voice-people [data-hand="mine"]');
  // The other way round, on the computer: the words stay in the side panel, off the rail and the video.
  await alex.mouse.up();
  await sam.waitForFunction(() => !document.querySelector('#voice-people [data-hand]'));
  await alex.evaluate(() => window.__swmLab.run('hand.show'));
  await alex.waitForFunction(() => document.querySelector('.hint-bubble')?.getAnimations().every((a) => a.playState === 'finished'));
  const note = await alex.evaluate(() => { const b = document.querySelector('.hint-bubble').getBoundingClientRect(); const s = document.querySelector('.side').getBoundingClientRect(); const over = [...document.querySelectorAll('.side .together-name, .side .together-actions button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top; }).map((e) => e.id || e.textContent); return { left: b.left - s.left, right: s.right - b.right, w: b.width, over }; });
  await alex.screenshot({ path: `${OUT}/hand-note.png` });
  check(note.left >= 0 && note.right >= 0 && note.over.length === 0, 'computer: the words about a held hand stay in the side panel, over no name and no button', JSON.stringify(note));
  await alex.waitForFunction(() => !document.querySelector('#voice-people [data-hand]'), null, { timeout: 8000 });
  check(true, 'without another word from them it is over after a few seconds');
  check((await alex.locator('.person-pop').count()) === 0, 'letting go ends it, and opens no menu');
  const third = await open(room, 'Robin', { viewport: { width: 1024, height: 768 } }, 'en');
  await third.waitForFunction(() => document.querySelectorAll('#voice-people .together-person').length === 3);
  await hold(alex, 'Sam');
  // wait-ok: longer than a press takes to become a hand; nothing may happen
  await alex.waitForTimeout(700);
  check((await hand(alex)) === 'none' && (await hand(sam)) === 'none', 'with three people nobody holds a hand');
  await alex.mouse.up();

  // ---- Only the host chooses (a room rule): a guest is told, nothing to press ----
  await alex.evaluate(() => document.querySelector('#opt-hostonly').click());
  // wait-ok: the step of a wait for the rule to reach them
  while ((await state(third)).may) await third.waitForTimeout(50);
  await pickOpen(third, false);
  check((await third.locator('#both .both-idea').count()) === 0 && (await text(third, '#both')).includes('Only the room host can do that.'), 'where only the host chooses, a guest is told so');
  await fits(third, '1024 wide, told so');

  await browser.close();
  console.log(fails ? `✗ ${fails} failed` : '✓ Pick together and held hands on the site');
  process.exit(fails ? 1 : 0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
