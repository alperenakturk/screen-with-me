// R12 "Ask before letting people in" in real browsers: the host turns it on (Room rules), the invite window shows the
// same switch, a friend waits on the "Waiting for the host" card, the host's "wants to join" card lets them in.
// Needs the built site on wrangler dev:
//   npm run build && (cd apps/server && npx wrangler dev --port 8787)
//   NODE_PATH=$(npm root -g) node scripts/harness/knock/run.cjs [http://localhost:8787]
const { chromium, devices } = require('playwright');
const SITE = process.argv[2] || 'http://localhost:8787';
let fails = 0;
const check = (ok, label, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${extra ? ' → ' + extra : ''}`);
  if (!ok) fails++;
};

(async () => {
  const browser = await chromium.launch();
  const room = `knk${Math.random().toString(36).slice(2, 8)}`;
  const enter = async (name, firstTime = false) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await ctx.addInitScript((fresh) => {
      if (!fresh) localStorage.setItem('tipsSeen', '1');
      localStorage.setItem('lang', 'en');
      localStorage.setItem('opt:autoInvite', '0');
    }, firstTime);
    const page = await ctx.newPage();
    await page.goto(`${SITE}/r/${room}`);
    await page.fill('#name', name);
    await page.click('#name-form button.primary');
    await page.waitForSelector('.room');
    return page;
  };
  const host = await enter('Alex');
  await host.waitForTimeout(1500);
  await host.evaluate(() => document.getElementById('opt-knock').click());
  await host.waitForTimeout(500);
  check(await host.evaluate(() => document.getElementById('opt-knock').checked), 'the host turns on "Ask before letting people in" in Room rules');
  await host.click('#invite-btn');
  await host.waitForSelector('.invite-dialog', { timeout: 5000 }).catch(() => {});
  const inviteSwitch = await host.evaluate(() => document.getElementById('invite-door')?.checked ?? null);
  check(inviteSwitch === true, 'the invite window has the same switch, on', String(inviteSwitch));
  await host.keyboard.press('Escape');

  // R18: a first-time visitor waits at the door: nothing of the room (tips, invite window, last room) before the door opens.
  const friend = await enter('Sam', true);
  await friend.waitForSelector('#knock-wait:not([hidden])', { timeout: 8000 }).catch(() => {});
  await friend.waitForTimeout(2500);
  const atDoor = await friend.evaluate(() => ({ tips: !!document.querySelector('.first-tip'), invite: !!document.querySelector('.invite-dialog:not([hidden])'), joined: document.documentElement.dataset.swmJoined ?? '', last: localStorage.getItem('lastRoom') }));
  check(!atDoor.tips && !atDoor.invite && !atDoor.joined && !atDoor.last, 'R18: at the door no first-time tips, no invite window, no "last room" yet', JSON.stringify(atDoor));
  const waiting = await friend.evaluate(() => ({ shown: !document.getElementById('knock-wait').hidden, text: document.querySelector('#knock-wait h2')?.textContent ?? '' }));
  check(waiting.shown && /Waiting for the host/.test(waiting.text), 'the friend sees "Waiting for the host to let you in…"', waiting.text);
  await host.waitForSelector('.knock-card', { timeout: 8000 }).catch(() => {});
  const card = await host.evaluate(() => document.querySelector('.knock-card .knock-text')?.textContent ?? '');
  check(/Sam wants to join/.test(card), 'the host gets a "Sam wants to join" card with Let in / Refuse', card);
  await host.click('.knock-allow');
  await friend.waitForSelector('#knock-wait[hidden]', { state: 'attached', timeout: 8000 }).catch(() => {});
  await friend.waitForTimeout(800);
  const inRoom = await friend.evaluate(() => document.getElementById('knock-wait').hidden);
  const count = await host.evaluate(() => document.querySelector('.room-title')?.textContent ?? '');
  check(inRoom && /2 people/.test(count), 'Let in: the card goes, the friend is in the room ("2 people")', count);
  await friend.waitForSelector('.first-tip', { timeout: 6000 }).catch(() => {});
  check(await friend.evaluate(() => !!document.querySelector('.first-tip') && document.documentElement.dataset.swmJoined === '1'), 'R18: once let in, the first-time tips come (after the door, not before)');
  check(await host.evaluate(() => !document.querySelector('.knock-card')), "the host's card goes once answered");

  // BH5 "removed from the room": the home page never offers to continue in a room that removed me (also after the
  // page closes, when the room is remembered on pagehide).
  check(await friend.evaluate(() => !!localStorage.getItem('lastRoom')), 'in the room: the room is remembered for "Continue"');
  // Card UX7: removing someone asks in our own dialog (never the browser's "<address> says:" box), names the person,
  // Esc keeps them, Enter removes them; their own screen says so in the site's style.
  let native = 0;
  host.on('dialog', (d) => {
    native++;
    d.dismiss().catch(() => {});
  });
  const kickButton = () => host.evaluate(() => document.querySelector('.people-list .kick, .kick')?.click());
  await kickButton();
  await host.waitForSelector('.confirm-dialog', { timeout: 4000 }).catch(() => {});
  const asked = await host.evaluate(() => {
    const d = document.querySelector('.confirm-dialog');
    if (!d) return null;
    const r = d.getBoundingClientRect();
    const no = d.querySelector('[data-confirm="no"]');
    return {
      title: d.querySelector('h3')?.textContent ?? '',
      text: d.querySelector('p')?.textContent ?? '',
      centred: Math.abs(r.left + r.width / 2 - innerWidth / 2) < 4 && Math.abs(r.top + r.height / 2 - innerHeight / 2) < 4,
      focus: document.activeElement === no,
      tall: Math.min(...[...d.querySelectorAll('button')].map((b) => b.getBoundingClientRect().height)),
    };
  });
  check(!!asked && /Remove Sam from the room\?/.test(asked.title) && /Sam leaves the room right away/.test(asked.text), 'UX7: kick asks in our own dialog and names the person', JSON.stringify(asked));
  // QA26 (27 Nov sweep, THEME9's find): "Remove" wears the theme's --danger colour (not the accent), readable at 4.5:1 or
  // more in every theme.
  const danger = await host.evaluate(() => {
    const yes = document.querySelector('.confirm-dialog [data-confirm="yes"]');
    const rgb = (c) => (c.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
    const lum = ([r, g, b]) => [r, g, b].map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, i) => a + v * [0.2126, 0.7152, 0.0722][i], 0);
    const out = [];
    const before = document.documentElement.dataset.theme;
    for (const theme of ['gece', 'matinee', 'okyanus', 'gunbatimi', 'neon', 'lokum', 'binbirgece', 'sinema', 'acikhava', 'tren']) {
      document.documentElement.dataset.theme = theme;
      const s = getComputedStyle(yes);
      const danger = getComputedStyle(document.documentElement).getPropertyValue('--danger').trim();
      const [a, b] = [lum(rgb(s.backgroundColor)), lum(rgb(s.color))];
      const ratio = Math.round(((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)) * 100) / 100;
      out.push({ theme, ratio, red: yes.classList.contains('danger') && !!danger && s.backgroundColor === getComputedStyle(document.documentElement).getPropertyValue('--danger').trim().replace(/^#(..)(..)(..)$/, (_, r, g, b) => `rgb(${parseInt(r, 16)}, ${parseInt(g, 16)}, ${parseInt(b, 16)})`) });
    }
    if (before) document.documentElement.dataset.theme = before;
    else delete document.documentElement.dataset.theme;
    return out;
  });
  check(danger.every((d) => d.red && d.ratio >= 4.5), 'QA26: "Remove" is the danger colour, readable (≥ 4.5 : 1) in every theme', JSON.stringify(danger));
  check(!!asked && asked.centred && asked.focus && asked.tall >= 24, 'UX7: the dialog is centred, its Cancel is focused (UI6e: a destructive question opens on Cancel), buttons ≥ 24 px', JSON.stringify(asked));
  await host.keyboard.press('Tab');
  await host.keyboard.press('Tab');
  await host.keyboard.press('Tab');
  check(await host.evaluate(() => !!document.activeElement?.closest('.confirm-dialog')), 'UX7: Tab stays inside the dialog');
  await host.keyboard.press('Escape');
  await host.waitForTimeout(600);
  check(await host.evaluate(() => !document.querySelector('.confirm-dialog')) && (await friend.evaluate(() => document.getElementById('kicked').hidden)), 'UX7: Esc closes it and Sam stays');
  await kickButton();
  await host.waitForSelector('.confirm-dialog', { timeout: 4000 }).catch(() => {});
  // UI6e: focus off the buttons, Enter answers nothing on a destructive question; "Remove" itself removes.
  await host.click('.confirm-dialog h3');
  await host.keyboard.press('Enter');
  check(await host.evaluate(() => !!document.querySelector('.confirm-dialog')), 'UI6e: Enter outside the buttons does not remove Sam');
  await host.click('.confirm-dialog [data-confirm="yes"]');
  await friend.waitForSelector('#kicked:not([hidden])', { timeout: 8000 }).catch(() => {});
  const gone = await friend.evaluate(() => {
    const k = document.getElementById('kicked');
    return { shown: !k.hidden, title: k.querySelector('h2')?.textContent ?? '' };
  });
  check(gone.shown && /You were removed/.test(gone.title), "UX7: Remove removes Sam; Sam's own screen says so in the site's style", JSON.stringify(gone));
  check(native === 0, 'UX7: no native browser dialog anywhere', String(native));
  await friend.goto(`${SITE}/`);
  await friend.waitForTimeout(1500);
  const after = await friend.evaluate(() => ({ last: localStorage.getItem('lastRoom'), line: !!document.querySelector('#continue:not([hidden])') }));
  check(!after.last && !after.line, 'BH5: removed: no "Continue" to that room on the home page', JSON.stringify(after));

  // BH5 "refused at the door": one screen (the refusal), never the waiting card behind it, and nothing of the room.
  const turned = await enter('Robin', true);
  await host.waitForSelector('.knock-card', { timeout: 8000 }).catch(() => {});
  await host.click('.knock-refuse');
  await turned.waitForSelector('#kicked:not([hidden])', { timeout: 8000 }).catch(() => {});
  await turned.waitForTimeout(1500);
  const refused = await turned.evaluate(() => ({
    kicked: !document.getElementById('kicked').hidden,
    waiting: !document.getElementById('knock-wait').hidden,
    tips: !!document.querySelector('.first-tip'),
    intro: !!document.querySelector('.swm-intro'),
    joined: document.documentElement.dataset.swmJoined ?? '',
    last: localStorage.getItem('lastRoom'),
  }));
  check(refused.kicked && !refused.waiting, 'BH5: refused at the door: the refusal screen alone, the waiting card goes', JSON.stringify(refused));
  check(!refused.tips && !refused.intro && !refused.joined && !refused.last, 'BH5: refused: no intro, no tips, no "last room"', JSON.stringify(refused));
  // QA26 (27 Nov sweep): on a phone the kick question points to the People sheet (tap the faces), not a People tab
  // the phone does not have.
  {
    const phoneRoom = `knp${Math.random().toString(36).slice(2, 8)}`;
    const onPhone = async (name) => {
      const ctx = await browser.newContext({ ...devices['iPhone 13'] });
      await ctx.addInitScript(() => {
        localStorage.setItem('tipsSeen', '1');
        localStorage.setItem('lang', 'en');
        localStorage.setItem('opt:autoInvite', '0');
      });
      const page = await ctx.newPage();
      await page.goto(`${SITE}/r/${phoneRoom}`);
      await page.fill('#name', name);
      await page.click('#name-form button.primary');
      await page.waitForSelector('.room');
      return page;
    };
    const phoneHost = await onPhone('Alex');
    await phoneHost.waitForSelector('.room-title-dot[data-status="open"]', { state: 'attached', timeout: 15000 }).catch(() => {});
    await onPhone('Sam');
    await phoneHost.waitForFunction(() => document.querySelectorAll('.people-list .kick, .kick').length > 0, null, { timeout: 10000 }).catch(() => {});
    await phoneHost.evaluate(() => document.querySelector('.people-list .kick, .kick')?.click());
    await phoneHost.waitForSelector('.confirm-dialog', { timeout: 4000 }).catch(() => {});
    const text = await phoneHost.evaluate(() => document.querySelector('.confirm-dialog')?.textContent ?? '');
    check(/tap the faces/.test(text) && !/People tab/.test(text), 'QA26: on a phone the kick question points to the faces → People sheet, not a People tab', text);
  }
  // Card APP18: at the door of a saved room the card says that the room has never seen this browser, and the People tab
  // says it too. A day later is the lab's (`known-past`): without a lab server only the first evening is looked at.
  {
    const saved = `knf${Math.random().toString(36).slice(2, 8)}`;
    const guest = (name, cid) => {
      const ws = new WebSocket(`${SITE.replace(/^http/, 'ws')}/api/rooms/${saved}/ws`);
      const inbox = [];
      ws.addEventListener('message', (e) => inbox.push(JSON.parse(e.data)));
      ws.addEventListener('open', () => ws.send(JSON.stringify({ t: 'hello', v: 3, name, cid })));
      return { ws, inbox, send: (m) => ws.send(JSON.stringify(m)) };
    };
    const until = async (test, ms = 8000) => {
      for (const end = Date.now() + ms; Date.now() < end; await new Promise((r) => setTimeout(r, 100))) if (await test()) return true;
      return false;
    };
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await ctx.addInitScript(() => {
      localStorage.setItem('tipsSeen', '1');
      localStorage.setItem('lang', 'en');
      localStorage.setItem('opt:autoInvite', '0');
    });
    const page = await ctx.newPage();
    await page.goto(`${SITE}/r/${saved}`);
    await page.fill('#name', 'Alex');
    await page.click('#name-form button.primary');
    await page.waitForSelector('.room-title-dot[data-status="open"]', { state: 'attached', timeout: 15000 }).catch(() => {});
    const robin = guest('Robin', 'knockFirstRobin1');
    await until(() => page.evaluate(() => document.querySelectorAll('#members .person').length === 2));
    check(await page.evaluate(() => !document.querySelector('.first-here')), "APP18: on a room's first evening nobody is new");
    await page.evaluate(() => {
      document.getElementById('save-name').value = 'Film club';
      document.getElementById('save-form').requestSubmit();
      document.getElementById('opt-knock').click();
    });
    await until(() => robin.inbox.some((m) => m.t === 'settings' && m.settings.saved && m.settings.knock));
    robin.send({ t: 'lab', op: 'known-past' });
    // A server without the lab answers at once; the ping comes after either answer.
    robin.send({ t: 'ping', c: Date.now() });
    await until(() => robin.inbox.some((m) => m.t === 'pong'));
    if (robin.inbox.some((m) => m.t === 'error')) console.log('--   APP18: no lab server, a later evening is not looked at');
    else {
      const max = guest('Max', 'knockFirstMax001');
      await page.waitForSelector('.knock-card', { timeout: 8000 }).catch(() => {});
      const card = await page.evaluate(() => { const small = document.querySelector('.knock-card .first-here'); return small && { text: small.textContent, why: small.title }; });
      check(card?.text === 'First time here' && /does not say who/.test(card.why), 'APP18: the card at the door says "First time here"', JSON.stringify(card));
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/first-door.png` });
      await page.click('.knock-allow');
      check(await until(() => page.evaluate(() => [...document.querySelectorAll('#members .person')].filter((p) => p.querySelector('.first-here')).map((p) => p.querySelector('.person-name').textContent).join() === 'Max')), 'APP18: in the People tab Max is the only one who is new');
      await page.evaluate(() => document.querySelector('[data-tab="people"], #tab-people')?.click());
      const sizes = await page.evaluate(() => { const row = document.querySelector('#members .first-here').closest('.person'); const [name, small] = ['.person-name', '.first-here'].map((s) => row.querySelector(s).getBoundingClientRect()); return { name: Math.round(name.width), under: small.top >= name.bottom - 2, one: Math.round(small.height) }; });
      check(sizes.name > 20 && sizes.under && sizes.one < 32, 'APP18: it stands under the name, whole in two lines at most, and leaves the name its room', JSON.stringify(sizes));
      if (process.env.SHOTS) { await page.screenshot({ path: `${process.env.SHOTS}/first-people.png` }); }
      max.ws.close();
    }
    robin.ws.close();
  }
  await browser.close();
  console.log(fails ? `\n✗ ${fails} failed` : '\n✓ Ask before letting people in');
  process.exit(fails ? 1 : 0);
})();
