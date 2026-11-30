// Card QA4: room leftovers from the fourth hand-test round, through the real site.
//   (1) "Rate the film": a 1–1 tied guess says the room was split, never "🎯 Spot on!" (Test Lab `rate.tie`).
//   (2) The first-visit tips: the Invite bubble never sits on "Join voice"; ✕ in one tab ends them in every tab of the
//       browser, and they never come back (Test Lab `tips.show`, `tips.state`).
//   (3) A file link that can't play (media error 4): its line shows on the player, not in the chat column.
//   (4) 👑 on the home page is the real host's only: a guest acting as host while the host is away gets no 👑 row and
//       no save form (Test Lab `room.owner`); the server refusing their unsave / rename is in `scripts/e2e/host.mjs`.
//   (5) Room chrome text at 1366 and 1920: "Show room activity", the chat's hint, names and counts are ≥ 13 px.
//
//   npm run build && (cd apps/server && npx wrangler dev --port 8787), then:
//   NODE_PATH=$(npm root -g) node scripts/harness/qa4/run.cjs [http://localhost:8787]
const { chromium } = require('playwright');

const SITE = process.argv[2] || 'http://localhost:8787';
let failed = 0;
const check = (ok, label, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${detail === undefined ? '' : ` → ${JSON.stringify(detail)}`}`);
};
const lab = async (page, id) => (await page.evaluate(async (c) => (await window.__swmLab.run(c)).text, id)).replace(/^▶ /, '');
const roomId = (tag) => `${tag}${Math.random().toString(36).slice(2, 8)}`;

async function open(browser, room, name, { width = 1366, height = 768, tips = false, ctx = null } = {}) {
  const context = ctx ?? (await browser.newContext({ viewport: { width, height } }));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript((seen) => {
    try {
      if (seen) localStorage.setItem('tipsSeen', '1');
      localStorage.setItem('lang', 'en');
      localStorage.setItem('opt:autoInvite', '0');
    } catch {}
  }, !tips);
  await page.goto(`${SITE}/r/${room}?debug=1`);
  await page.waitForSelector('#name:visible, .room:visible', { timeout: 20000 });
  if (await page.locator('#name').isVisible().catch(() => false)) {
    await page.fill('#name', name);
    await page.click('#name-form button.primary');
  }
  await page.waitForSelector('.room');
  await page.waitForFunction(() => document.documentElement.dataset.swmJoined === '1', null, { timeout: 15000 });
  return { ctx: context, page, errors };
}

const overlap = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
const rect = (page, sel) => page.evaluate((s) => {
  const r = document.querySelector(s)?.getBoundingClientRect();
  return r && r.width ? { left: r.left, right: r.right, top: r.top, bottom: r.bottom } : null;
}, sel);

(async () => {
  const browser = await chromium.launch();

  // (1) The tied guess.
  {
    const { ctx, page, errors } = await open(browser, roomId('qtie'), 'Alex');
    const out = JSON.parse(await lab(page, 'rate.tie'));
    check(out.spotOn === 0 && out.verdicts.length === 2 && out.verdicts.every((v) => v === 'split'), '(1) a 1–1 tied guess says the room was split, never "Spot on!"', out);
    const text = await page.evaluate(() => document.querySelector('.fr-split')?.textContent ?? '');
    check(/split/i.test(text), '(1) the line names the split', text);
    check(!errors.length, '(1) no page errors', errors);
    await ctx.close();
  }

  // (2) The first-visit tips at 1366 × 768: not on "Join voice"; ✕ in one tab ends them in the other tab too.
  {
    const room = roomId('qtip');
    const first = await open(browser, room, 'Alex', { tips: true });
    await first.page.waitForSelector('.first-tip', { timeout: 15000 });
    const state = JSON.parse(await lab(first.page, 'tips.state'));
    check(state.step === '1/3' && /Invite/.test(state.text ?? ''), '(2) the first tip is "Invite" 1/3', state);
    check(state.covers.length === 0, '(2) the bubble covers no main button ("Join voice" above all)', state.covers);
    const tip = await rect(first.page, '.first-tip');
    const join = await rect(first.page, '#voice-join');
    check(tip && join && !overlap(tip, join), '(2) the bubble and "Join voice" do not overlap', { tip, join });
    // The same room open in a second tab of the same browser: its tips start too (nothing seen yet).
    const second = await first.ctx.newPage();
    await second.goto(`${SITE}/r/${room}?debug=1`);
    await second.click('#name-form button.primary');
    await second.waitForSelector('.first-tip', { timeout: 15000 });
    await first.page.click('.first-tip .first-tip-close');
    await second.waitForSelector('.first-tip', { state: 'detached', timeout: 5000 }).catch(() => {});
    check(!(await first.page.$('.first-tip')), '(2) ✕ ends the tips in this tab');
    check(!(await second.$('.first-tip')), '(2) ✕ in one tab ends them in the other tab of the browser too');
    await first.page.waitForTimeout(2500); // wait-ok: checks that nothing comes back (the tips' own timers are ≤ 1.6 s)
    check(!(await first.page.$('.first-tip')) && !(await second.$('.first-tip')), '(2) they do not come back');
    // Next walks on (2/3, 3/3) without the first one coming back.
    check((await lab(first.page, 'tips.show')).startsWith('started'), '(2) Test Lab tips.show starts them again');
    await first.page.waitForSelector('.first-tip', { timeout: 8000 });
    const steps = [];
    for (let i = 0; i < 3; i++) {
      const s = JSON.parse(await lab(first.page, 'tips.state'));
      steps.push(s.step);
      if (s.covers.length) steps.push(`covers ${s.covers}`);
      await first.page.click('.first-tip .btn.primary');
      const next = `${i + 2}/3`;
      await first.page.waitForFunction((n) => !document.querySelector('.first-tip') || document.querySelector('.first-tip-row span')?.textContent === n, next, { timeout: 5000 }).catch(() => {});
    }
    await first.page.waitForSelector('.first-tip', { state: 'detached', timeout: 5000 }).catch(() => {});
    const end = JSON.parse(await lab(first.page, 'tips.state'));
    check(steps.join(',') === '1/3,2/3,3/3' && end.seen && !end.running && end.step === null, '(2) Next goes 1/3 → 2/3 → 3/3 and they end for good', { steps, end });
    await first.ctx.close();
  }

  // (3) A broken file link: the line is on the player (a card in the middle of the black picture).
  for (const [width, height] of [[1366, 768], [1920, 1080]]) {
    const { ctx, page } = await open(browser, roomId('qerr'), 'Alex', { width, height });
    await page.fill('#media-input', `${SITE}/qa4-missing-file.mp4`);
    await page.keyboard.press('Enter');
    await page.waitForSelector('#player-error:not([hidden])', { timeout: 15000 });
    const where = await page.evaluate(() => {
      const e = document.querySelector('#player-error');
      const r = e.getBoundingClientRect();
      const p = document.querySelector('.player-wrap').getBoundingClientRect();
      return { inPlayer: !!e.closest('.player-wrap'), inChat: !!e.closest('.side'), inside: r.left >= p.left && r.right <= p.right && r.top >= p.top && r.bottom <= p.bottom, text: e.textContent };
    });
    check(where.inPlayer && !where.inChat && where.inside, `(3) ${width}: "can't be played" sits on the player, not in the chat column`, where);
    const scrolls = await page.evaluate(() => document.scrollingElement.scrollHeight > innerHeight + 1);
    check(!scrolls, `(3) ${width}: the room does not scroll because of it`);
    await ctx.close();
  }

  // (4) The saved room "Test Night": Alex (host) saves it, Sam (another browser) joins, Alex leaves. Sam acts as host
  // but it is not Sam's room: no 👑 row, no save form.
  {
    const room = roomId('qown');
    const alex = await open(browser, room, 'Alex');
    await alex.page.evaluate(() => {
      document.getElementById('save-name').value = 'Test Night';
      document.getElementById('save-form').requestSubmit();
    });
    await alex.page.waitForFunction((id) => (JSON.parse(localStorage.getItem('savedRooms') || '[]').find((r) => r.id === id) ?? {}).mine === true, room, { timeout: 8000 }).catch(() => {});
    const alexOwner = JSON.parse(await lab(alex.page, 'room.owner'));
    check(alexOwner.owner && alexOwner.row?.mine === true, '(4) the host saves "Test Night": their row is 👑', alexOwner);
    const sam = await open(browser, room, 'Sam');
    await sam.page.waitForFunction((id) => JSON.parse(localStorage.getItem('savedRooms') || '[]').some((r) => r.id === id), room, { timeout: 8000 }).catch(() => {});
    let samOwner = JSON.parse(await lab(sam.page, 'room.owner'));
    check(!samOwner.owner && samOwner.row && !samOwner.row.mine, '(4) a guest gets the room in their list without 👑', samOwner);
    await alex.ctx.close();
    // The host's seat is held for a moment (a reload); then Sam acts as host.
    for (let i = 0; i < 50; i++) {
      samOwner = JSON.parse(await lab(sam.page, 'room.owner'));
      if (samOwner.actingHost) break;
      await sam.page.waitForTimeout(500); // wait-ok: the step of a polling loop (the host's seat is held ~10 s)
    }
    await sam.page.waitForTimeout(800); // wait-ok: gives a wrong 👑 write the time to happen before it is checked
    samOwner = JSON.parse(await lab(sam.page, 'room.owner'));
    check(samOwner.actingHost && !samOwner.owner && samOwner.row && !samOwner.row.mine, '(4) acting as host while the host is away: still no 👑 row', samOwner);
    check(await sam.page.evaluate(() => document.getElementById('save-form').hidden), '(4) the acting guest gets no save / rename form');
    await sam.page.goto(`${SITE}/`);
    await sam.page.waitForSelector(`#recent-list a[href="/r/${room}"] b`, { timeout: 10000 }).catch(() => {});
    const label = await sam.page.evaluate((id) => document.querySelector(`#recent-list a[href="/r/${id}"] b`)?.textContent ?? null, room);
    check(label === 'Test Night', '(4) the home page lists "Test Night" without 👑', label);
    await sam.ctx.close();
  }

  // (5) Room chrome text at 1366 and 1920.
  for (const [width, height] of [[1366, 768], [1920, 1080]]) {
    const { ctx, page } = await open(browser, roomId('qtxt'), 'Alex', { width, height });
    await page.fill('#media-input', `${SITE}/qa4-missing-file.mp4`);
    await page.keyboard.press('Enter');
    await page.waitForSelector('#chat-events:not([hidden])', { timeout: 15000 });
    const sizes = await page.evaluate(() => {
      const px = (el, pseudo) => (el ? parseFloat(getComputedStyle(el, pseudo).fontSize) : null);
      return {
        activity: px(document.querySelector('#chat-events')),
        hint: px(document.querySelector('#chat-input'), '::placeholder'),
        name: px(document.querySelector('.together-name')),
        count: px(document.querySelector('#people-count')),
      };
    });
    check(Object.values(sizes).every((n) => n !== null && n >= 13), `(5) ${width}: "Show room activity", the chat hint, names and counts are ≥ 13 px`, sizes);
    const hint = await page.evaluate(() => getComputedStyle(document.querySelector('#chat-input'), '::placeholder').color);
    check(hint !== 'rgb(117, 117, 117)', `(5) ${width}: the chat hint uses the theme's muted colour`, hint);
    await ctx.close();
  }

  await browser.close();
  console.log(failed ? `\n✗ ${failed} failed` : '\n✓ QA4: room leftovers fixed');
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
