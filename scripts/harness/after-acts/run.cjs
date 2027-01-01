// Card FROM-APP: what the phone app had and the website did not. In a real browser, two people and the local server:
//   1. Alex pauses: only Alex is asked to tell the others why (tea, the door, 1 minute); a press tells both, and it goes
//      when the video goes on. Nobody is asked who is alone, or whose pause it was not.
//   2. Somebody jumps: both can take it back for some seconds ("Undo" = back to where it was, for everyone); a small
//      step has no Undo, and a guest in a host-only room cannot press one.
//   3. With YouTube the question stands beside the player, never on it, also while another tab of the panel is open.
//      On a film page, where no card of ours stands in the video's place, the line also says why a friend paused.
//   4. After an invitation the next video waits for the friend ("Start now" is there) and starts when they are in.
//   5. The saved rooms on the home page say who is there, never my own name; a room with a door only says how many.
// Computer (1366 × 768) and an upright phone.
//
//   built site on wrangler dev, the test video on :5300:
//   node scripts/harness/after-acts/run.cjs http://localhost:8787 [film] [out dir]
const { chromium, devices } = require('playwright');
const { fakeYouTube } = require('../fake-youtube.cjs');

const SITE = process.argv[2] || 'http://localhost:8787';
const FILM = process.argv[3] || 'http://localhost:5300/video.webm';
const OUT = process.argv[4];
let fails = 0;
const check = (ok, label, extra) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && extra !== undefined ? ` → ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : ''}`);
  if (!ok) fails++;
};
const until = async (fn, ms = 10000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const v = await Promise.resolve().then(fn).catch(() => null);
    if (v) return v;
    await new Promise((r) => setTimeout(r, 120));
  }
  return null;
};
const newRoom = () => `acts${Math.random().toString(36).slice(2, 9)}`;
const COMPUTER = { viewport: { width: 1366, height: 768 } };
const PHONE = devices['iPhone 13'];

async function person(browser, name, device = COMPUTER, saved = {}) {
  const ctx = await browser.newContext({ ...device, permissions: device === COMPUTER ? ['clipboard-read', 'clipboard-write'] : [] });
  await fakeYouTube(ctx);
  await ctx.addInitScript((saved) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    Object.assign(localStorage, { lang: 'en', tipsSeen: '1', 'opt:autoInvite': '0', ...saved });
  }, saved);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => check(false, `[${name}] no page error`, e.message));
  return page;
}
/** Somebody in the room without a browser. */
async function plain(room, name) {
  const ws = new WebSocket(`${SITE.replace(/^http/, 'ws')}/api/rooms/${room}/ws`);
  let inside = false;
  ws.addEventListener('message', (e) => { inside ||= JSON.parse(e.data).t === 'welcome'; });
  await new Promise((r) => ws.addEventListener('open', r));
  ws.send(JSON.stringify({ t: 'hello', v: 3, name, cid: `${name}${room}cid0` }));
  await until(() => inside);
  return { send: (m) => ws.send(JSON.stringify(m)), close: (code) => ws.close(code) };
}
async function enter(page, room, name) {
  await page.goto(`${SITE}/r/${room}?debug=1`);
  await page.fill('#name', name);
  await page.click('#name-form button.primary');
  await page.waitForSelector('.room');
  await until(() => page.evaluate(() => !document.getElementById('voice-card').hidden));
}
const open = async (page, link) => {
  await page.evaluate((link) => {
    document.getElementById('media-input').value = link;
    document.getElementById('media-form').requestSubmit();
  }, link);
};
const video = (page) => page.evaluate(() => {
  const v = document.querySelector('#player video');
  return v && { at: v.currentTime, paused: v.paused };
});
const plays = (page) => until(async () => { const v = await video(page); return v && !v.paused && v.at > 0.3; }, 15000);
const pause = (page) => page.evaluate(() => document.querySelector('#player video').pause());
const jump = (page, to) => page.evaluate((to) => { document.querySelector('#player video').currentTime = to; }, to);
/** The question as a person sees it: its words, its buttons, and where it stands. */
const strip = (page) => page.evaluate(() => {
  const box = document.getElementById('after-act');
  if (!box || !box.getClientRects().length) return null;
  const r = box.getBoundingClientRect();
  const p = document.getElementById('player').getBoundingClientRect();
  const buttons = [...box.querySelectorAll('button')].map((b) => ({ text: b.textContent.trim(), y: Math.round(b.getBoundingClientRect().top), h: Math.round(b.getBoundingClientRect().height), w: Math.round(b.getBoundingClientRect().width), cut: b.scrollWidth > b.clientWidth + 1 }));
  const top = (b) => { const q = b.getBoundingClientRect(); return b.contains(document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2)); };
  return {
    text: box.querySelector('span').textContent, buttons, names: buttons.map((b) => b.text.replace(/^[^\p{L}\p{N}]+/u, '')),
    onPlayer: r.left < p.right - 1 && r.right > p.left + 1 && r.top < p.bottom - 1 && r.bottom > p.top + 1,
    inside: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, pressable: [...box.querySelectorAll('button')].every(top),
  };
});
const press = (page, word) => page.evaluate((word) => [...document.querySelectorAll('#after-act button')].find((b) => b.textContent.includes(word)).click(), word);
const card = (page) => page.evaluate(() => { const c = document.getElementById('frame-idle'); return c && c.getClientRects().length ? c.innerText.replace(/\s+/g, ' ').trim() : null; });
const shot = async (page, name) => { if (OUT) await until(() => page.evaluate(() => !document.querySelector('.swm-intro'))); if (OUT) await page.screenshot({ path: `${OUT}/${name}.png` }); };

async function pauseAndJump(browser, device, label) {
  const room = newRoom();
  const [alex, sam] = [await person(browser, 'Alex', device), await person(browser, 'Sam')];
  const least = device === PHONE ? 44 : 24;
  await enter(alex, room, 'Alex');
  await open(alex, FILM);
  check(await plays(alex), `${label}: the film plays`);

  // Alone there is nobody to tell.
  await pause(alex);
  await until(() => alex.evaluate(() => document.querySelector('#player video').paused));
  check(!(await until(() => strip(alex), 1200)), `${label}: alone, a pause asks nothing`);

  await enter(sam, room, 'Sam');
  await alex.evaluate(() => document.querySelector('#player video').play());
  check((await plays(alex)) && (await plays(sam)), `${label}: both watch`);
  await pause(alex);
  const why = await until(() => strip(alex));
  check(why?.text === 'Tell the others why' && why.names.join() === 'Tea,The door,1 minute', `${label}: who paused is asked why`, why);
  check(why?.inside && why.pressable && why.buttons.every((b) => b.h >= least && b.w >= least && !b.cut), `${label}: the question is whole on the screen and can be pressed`, why);
  await shot(alex, `${label}-why`);
  check(why?.onPlayer === (device !== PHONE) && new Set(why.buttons.map((b) => b.y)).size === 1, `${label}: the answers are in one row${device === PHONE ? ', beside the small video, not on it' : ''}`, why);
  check(!(await strip(sam)), `${label}: the other one is not asked`);
  await press(alex, 'Tea');
  check(!!(await until(async () => (await card(sam))?.startsWith('Alex is making tea.'))), `${label}: the other one reads the reason`, await card(sam));
  check(!!(await until(async () => !(await strip(alex)) && (await card(alex)) === 'You are making tea. ▶ I’m back')), `${label}: the question is gone, "I'm back" is there`, [await strip(alex), await card(alex)]);
  const told = (page) => page.evaluate(() => [...document.querySelectorAll('#chat-list li')].map((l) => l.textContent.replace(/^[\d:]+\s*([AP]M)?\s*/, '').trim()).filter((l) => /^\P{L}*(Alex|You) .*(paused|tea)/u.test(l)).slice(-2).map((l) => l.replace(/^\P{L}+/u, '')));
  check(!!(await until(async () => (await told(alex)).join() === 'Alex (you) paused,You are making tea.' && (await told(sam)).join() === 'Alex paused,Alex is making tea.')), `${label}: the activity says it once, with the reason`, [await told(alex), await told(sam)]);
  const room4 = await alex.evaluate(() => { const c = document.getElementById('frame-idle').getBoundingClientRect(), v = document.getElementById('player').getBoundingClientRect(); return { over: Math.round(c.top - v.top), under: Math.round(v.bottom - c.bottom) }; });
  check(room4.over >= 0 && room4.under >= 56, `${label}: the reason leaves the video's own buttons free`, room4);
  await alex.evaluate(() => document.getElementById('frame-idle-btn').click());
  check((await plays(alex)) && (await plays(sam)), `${label}: on it goes for both`);

  // The chat is full and shows its activity lines: the pause's own line and the question come in the same moment.
  for (let i = 1; i <= 8; i++) {
    await sam.evaluate((i) => { const box = document.getElementById('chat-input'); box.value = `line ${i}`; box.form.requestSubmit(); }, i);
    await until(() => alex.evaluate((i) => document.getElementById('chat-list').textContent.includes(`line ${i}`), i));
  }
  await alex.evaluate(() => { if (document.getElementById('chat-list').classList.contains('hide-events')) document.getElementById('chat-events').click(); });
  const hidden = () => alex.evaluate(() => { const l = document.getElementById('chat-list'); return Math.round(l.scrollHeight - l.scrollTop - l.clientHeight); });
  for (let i = 1; i <= 3; i++) {
    await pause(alex);
    await until(() => strip(alex));
    check(!!(await until(async () => (await hidden()) < 3, 1500)), `${label}: pause ${i}: the chat still shows its newest line beside the question`, await hidden());
    if (i < 3) { await alex.evaluate(() => document.querySelector('#player video').play()); await until(async () => !(await strip(alex))); await plays(sam); }
  }
  await sam.evaluate(() => document.querySelector('#player video').play());
  check(!!(await until(async () => !(await strip(alex)))), `${label}: the question goes when the film goes on`);
  await plays(alex);

  // A jump and its way back.
  const from = (await video(alex)).at;
  await jump(alex, 90);
  const [mine, theirs] = [await until(() => strip(alex)), await until(() => strip(sam))];
  check(mine?.text === 'You jumped to 1:30' && mine.names.join() === 'Undo', `${label}: my own jump can be taken back`, mine);
  check(/^Alex jumped to 1:3\d$/.test(theirs?.text ?? '') && theirs.names.join() === 'Undo', `${label}: a friend's jump too`, theirs);
  check(mine?.inside && mine.pressable && mine.buttons.every((b) => b.h >= least), `${label}: Undo is whole on the screen and can be pressed`, mine);
  check(await sam.evaluate(() => document.getElementById('action-notice').hidden), `${label}: it is said once, not twice`);
  await shot(alex, `${label}-jump-mine`);
  await shot(sam, `${label}-jump-theirs`);
  await press(sam, 'Undo');
  const back = await until(async () => { const v = await video(alex); return v && v.at < from + 20 && v.at; });
  check(back !== null && back >= from - 1, `${label}: Undo brings both back to where it was`, { from, back });
  check(!!(await until(async () => !(await strip(alex)) && !(await strip(sam)), 3000)), `${label}: after Undo nothing is offered`);
  await jump(alex, (await video(alex)).at + 3);
  check(!(await until(() => strip(sam), 1200)), `${label}: a small step has no Undo`);
  await jump(alex, 60);
  await until(() => strip(sam));
  check(!!(await until(async () => !(await strip(sam)), 9000)), `${label}: the offer goes by itself`);

  // Only the host steers: the guest reads who jumped, without a button that would be refused.
  await alex.evaluate(() => { const c = document.getElementById('opt-hostonly'); c.checked = true; c.dispatchEvent(new Event('change', { bubbles: true })); });
  await until(() => sam.evaluate(() => !document.getElementById('host-lock').hidden));
  await jump(alex, 100);
  check(!!(await until(() => strip(alex))) && !(await strip(sam)), `${label}: a guest in a host-only room gets no Undo`, await strip(sam));
  await alex.context().close();
  await sam.context().close();
}

async function besideYouTube(browser) {
  const room = newRoom();
  const [alex, sam] = [await person(browser, 'Alex'), await person(browser, 'Sam')];
  await enter(alex, room, 'Alex');
  await enter(sam, room, 'Sam');
  await open(alex, 'https://www.youtube.com/watch?v=M7lc1UVf-VE');
  await until(() => alex.evaluate(() => document.getElementById('theater').classList.contains('yt-rail')));
  // (A key pressed before the player plays moves nothing.)
  const runs = (page) => page.evaluate(async () => { const s = (await window.__swmLab.run('keys.map'))?.text ?? ''; return /"playerPaused":\s*false/.test(s) && Number(/"time":\s*(\d+)/.exec(s)?.[1]) >= 1; });
  check(!!(await until(async () => (await runs(alex)) && (await runs(sam)), 20000)), 'YouTube: it plays for both');
  // Sam looks at the queue, where the chat's notes are not seen.
  await sam.evaluate(() => document.querySelector('.tabs [data-tab="queue"]').click());
  await alex.evaluate(() => document.activeElement?.blur());
  await alex.keyboard.press('ArrowRight');
  check(!(await until(() => strip(sam), 1200)) && !(await strip(alex)), 'YouTube: one press of → (5 s) asks nothing');
  for (let i = 0; i < 2; i++) await alex.keyboard.press('ArrowRight');
  const both = await until(async () => { const two = [await strip(alex), await strip(sam)]; return two.every(Boolean) && two; }, 8000);
  check(!!both && both.every((s) => !s.onPlayer && s.inside && s.pressable), 'YouTube: Undo stands beside the player, in whatever tab is open', both ?? [await strip(alex), await strip(sam)]);
  await shot(alex, 'youtube-chat');
  await shot(sam, 'youtube-queue');
  await alex.context().close();
  await sam.context().close();
}

async function filmPage(browser) {
  const room = newRoom();
  const alex = await person(browser, 'Alex');
  await enter(alex, room, 'Alex');
  const sam = await plain(room, 'Sam');
  sam.send({ t: 'load', media: { kind: 'page', url: 'https://example.com/film' } });
  await until(() => alex.evaluate(() => document.querySelector('.room').classList.contains('has-item')));
  sam.send({ t: 'hold', why: 'door' });
  const why = await until(() => strip(alex));
  check(why?.text === 'Sam is at the door.' && why.names.join() === 'Go on' && why.inside && why.pressable && !(await card(alex)), 'Film page: the line says why a friend paused, with "Go on"', why);
  await shot(alex, 'film-page');
  const back = await person(browser, 'Kim');
  await enter(back, room, 'Kim');
  check((await until(() => strip(back)))?.text === 'Sam is at the door.', 'Film page: who comes in later reads it too');
  const lab = (await alex.evaluate(() => window.__swmLab.run('room.acts', 'go')))?.text ?? '';
  check(lab.includes('"paused":false'), 'Test Lab "room.acts go" presses "Go on"', lab);
  check(!!(await until(async () => !(await strip(alex)) && !(await strip(back)))), 'Film page: "Go on" takes the line away for everybody');
  sam.close(4100);
  await alex.context().close();
  await back.context().close();
}

async function waitsForFriend(browser) {
  const room = newRoom();
  const [alex, sam] = [await person(browser, 'Alex'), await person(browser, 'Sam')];
  await enter(alex, room, 'Alex');
  await alex.click('#invite-btn');
  await alex.click('.invite-copy');
  await until(() => alex.evaluate(() => document.querySelector('.invite-copy').classList.contains('done')));
  await alex.keyboard.press('Escape');
  await open(alex, FILM);
  const waits = await until(() => card(alex));
  check(waits === 'Starts when your friend is here. ▶ Start now' && (await video(alex))?.paused !== false, 'After an invitation the video waits for the friend', waits);
  await shot(alex, 'waits');
  await enter(sam, room, 'Sam');
  check((await plays(alex)) && (await plays(sam)), 'The friend is in: it starts for both');
  await alex.context().close();
  await sam.context().close();
}

async function whoIsThere(browser) {
  const [room, shut] = [newRoom(), newRoom()];
  const at = Date.now();
  const saved = { savedRooms: JSON.stringify([{ id: room, name: 'Movie Night', at, mine: false }, { id: shut, name: 'With a door', at, mine: false }]), [`me:${room}`]: JSON.stringify({ name: 'Kim', avatar: 'chef' }) };
  const people = [];
  for (const [where, names] of [[room, ['Kim', 'Sam']], [shut, ['Sam', 'Robin']]]) {
    for (const name of names) people.push(await plain(where, name));
    people.at(-2).send({ t: 'settings', saved: true, ...(where === shut ? { knock: true } : {}) });
  }
  const kim = await person(browser, 'Kim', COMPUTER, saved);
  const rows = () => kim.evaluate(() => [...document.querySelectorAll('#recent-list li')].map((li) => li.innerText.replace(/\s+/g, ' ').trim()));
  const read = await until(async () => { await kim.goto(SITE); return await until(async () => { const r = await rows(); return r.length === 2 && r.every((x) => x.includes('there')) && r; }, 2500); }, 15000);
  check(read?.[0]?.includes('Sam is there') && !read[0].includes('Kim'), 'Saved rooms: who is there by name, without me', read ?? (await rows()));
  check(read?.[1]?.includes('2 people are there'), 'Saved rooms: a room with a door only says how many', read ?? (await rows()));
  await kim.evaluate(() => document.getElementById('recent').scrollIntoView({ block: 'center' }));
  await shot(kim, 'home');
  for (const p of people) p.close(4100);
  await kim.context().close();
}

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const only = process.env.ONLY?.split(',');
  const parts = { computer: () => pauseAndJump(browser, COMPUTER, 'computer'), phone: () => pauseAndJump(browser, PHONE, 'phone'), youtube: () => besideYouTube(browser), film: () => filmPage(browser), waits: () => waitsForFriend(browser), home: () => whoIsThere(browser) };
  for (const [name, part] of Object.entries(parts)) if (!only || only.includes(name)) await part().catch((e) => check(false, `${name} ran to its end`, e.message.split('\n')[0]));
  await browser.close();
  console.log(fails ? `\n${fails} FAILED` : '\nall ok');
  process.exit(fails ? 1 : 0);
})();
