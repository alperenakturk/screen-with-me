// Card BLOCK2: "Block for me" counts everywhere, as in the phone app. Alex, Sam and Pat are in voice with cameras. Alex
// blocks Sam: the two neither hear nor see each other any more, Pat keeps both, and Sam is not told. A screen Sam shares
// (also under a new name) and what Sam writes at a game's table stay away from Alex. Unblocked, all of it comes back. Somebody who has left can still be blocked and reported from a
// name in the chat, and "People I blocked" takes it back. A report blocks in the same step and shows the way out.
//
//   built site on wrangler dev:  node scripts/harness/block-everywhere/run.cjs http://localhost:8787 [out dir]
const path = require('path');
const { chromium, devices } = require('playwright');

const SITE = process.argv[2] || 'http://localhost:8787';
const OUT = process.argv[3];
let fails = 0;
const check = (ok, label, extra) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && extra !== undefined ? ` → ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : ''}`);
  if (!ok) fails++;
};
const until = async (fn, ms = 15000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const v = await Promise.resolve().then(fn).catch(() => null);
    if (v) return v;
    await new Promise((r) => setTimeout(r, 150));
  }
  return null;
};

async function person(browser, room, name, lang = 'en', options = { viewport: { width: 1366, height: 768 } }) {
  const ctx = await browser.newContext({ ...options, permissions: ['microphone', 'camera'] });
  await ctx.addInitScript((lang) => {
    Object.assign(localStorage, { lang, tipsSeen: '1', 'opt:autoInvite': '0', 'opt:ipNotice:voice': '1', 'opt:ipNotice:live': '1', 'opt:voiceCheck': 'skip' });
  }, lang);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => check(false, `[${name}] no page error`, e.message));
  await page.goto(`${SITE}/r/${room}`);
  await page.fill('#name', name);
  await page.click('#name-form button.primary');
  await page.waitForSelector('.room');
  await until(() => page.evaluate(() => !document.getElementById('voice-card').hidden));
  return page;
}
const click = (page, id) => page.evaluate((id) => document.getElementById(id).click(), id);
/** Voices and camera pictures of others that arrive on this page. */
const arrives = (page) => page.evaluate(() => {
  const flowing = (kind) => (e) => e.srcObject?.getTracks().some((t) => t.kind === kind && t.readyState === 'live' && !t.muted);
  const tiles = [...document.querySelectorAll('.cam-tile[data-voice-id]')].filter((t) => !t.classList.contains('mine') && t.querySelector('video')?.srcObject);
  return { voices: [...document.querySelectorAll('audio')].filter(flowing('audio')).length, cams: new Set(tiles.map((t) => t.dataset.voiceId)).size };
});
const gets = (page, voices, cams, ms) => until(async () => { const a = await arrives(page); return a.voices === voices && a.cams === cams; }, ms);
const inVoice = (page) => page.evaluate(() => [...document.querySelectorAll('#voice-people .together-person')].filter((p) => p.querySelector('.in-voice')).map((p) => p.querySelector('.together-name').textContent).sort().join());
const chat = (page) => page.evaluate(() => document.getElementById('chat-list').innerText);
const say = async (page, text) => { await page.fill('#chat-input', text); await page.press('#chat-input', 'Enter'); };
const rename = (page, name) => page.evaluate((n) => { document.getElementById('rename-input').value = n; document.getElementById('rename-form').requestSubmit(); }, name);
const menu = (page) => page.evaluate(() => [...document.querySelectorAll('.person-pop-item')].map((b) => b.textContent));
const pick = (page, re) => page.evaluate((src) => [...document.querySelectorAll('.person-pop-item')].find((b) => new RegExp(src).test(b.textContent)).click(), re.source);
const face = async (page, who) => {
  await page.evaluate((w) => [...document.querySelectorAll('.together-person')].find((b) => b.textContent.includes(w)).click(), who);
  await page.waitForSelector('.person-pop');
};
/** Presses somebody's name over one of their chat lines. */
const nameInChat = (page, who) => page.evaluate((w) => [...document.querySelectorAll('#chat-list button')].find((b) => b.textContent.includes(w)).click(), who);
const streamLine = (page) => page.evaluate(() => (document.getElementById('stream-card')?.hidden === false ? document.getElementById('live-status').textContent : ''));
/** Somebody at the drawing table, on the table's own connection as in the real game. */
async function atTable(url, name) {
  const { GameSocket } = await import('file://' + path.join(__dirname, '../../e2e/game-socket.mjs').replace(/\\/g, '/'));
  const ws = new GameSocket(url);
  let ready = false;
  ws.addEventListener('open', () => ws.send(JSON.stringify({ t: 'hello', v: 3, name, cid: `block${name}00000001`, lang: 'en' })));
  ws.addEventListener('message', (e) => { if (JSON.parse(e.data).t === 'welcome') ready = true; });
  await until(() => ready);
  return { says: (text) => ws.send(JSON.stringify({ t: 'guess', text })), close: () => { ws.finished = true; ws.close(); } };
}
/** Everything the page says to this person about voice. */
const told = (page) => page.evaluate(() => [...document.querySelectorAll('.hint-bubble, #voice-hint:not([hidden]), .toast, #voice-warn:not([hidden])')].map((e) => e.textContent).join(' | '));

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required', '--auto-select-desktop-capture-source=Entire screen'] });
  const room = `block${Math.random().toString(36).slice(2, 7)}`;
  const alex = await person(browser, room, 'Alex');
  const [sam, pat] = [await person(browser, room, 'Sam'), await person(browser, room, 'Pat')];
  await say(sam, 'hello from sam');
  for (const page of [alex, sam, pat]) {
    await click(page, 'voice-join');
    await until(() => page.evaluate(() => !document.getElementById('voice-on').hidden));
    await click(page, 'voice-cam');
  }
  check(!!(await gets(alex, 2, 2, 25000)) && !!(await gets(sam, 2, 2)) && !!(await gets(pat, 2, 2)), 'three in voice: everybody hears and sees the other two', [await arrives(alex), await arrives(sam), await arrives(pat)]);

  await face(alex, 'Sam');
  await pick(alex, /Block for me/);
  check(/don't hear or see each other/.test(await alex.evaluate(() => document.querySelector('.hint-bubble')?.textContent ?? '')), 'the note says that voice counts too');
  check(!!(await gets(alex, 1, 1)), 'blocked: Alex no longer hears or sees Sam', await arrives(alex));
  check(!!(await gets(sam, 1, 1)), 'and Sam no longer hears or sees Alex', await arrives(sam));
  check(!!(await gets(pat, 2, 2)), 'Pat still hears and sees both', await arrives(pat));
  check((await inVoice(alex)) === 'Pat,You', 'Sam is not shown in voice to Alex', await inVoice(alex));

  await click(sam, 'live-share');
  await click(sam, 'live-screen');
  check(!!(await until(async () => /Sam/.test(await streamLine(pat)))), "Sam's shared screen shows for Pat", await streamLine(pat));
  check((await streamLine(alex)) === '', 'never for Alex', await streamLine(alex));
  // "Your voice isn't reaching the others" comes after about ten seconds without a link: a blocked person must not be told.
  await new Promise((r) => setTimeout(r, 14000)); // wait-ok: longer than that note needs
  check(!/reach|block/i.test(await told(sam)), 'Sam is not told', await told(sam));
  check((await arrives(alex)).voices === 1 && (await arrives(sam)).voices === 1, 'and no link comes back by itself', [await arrives(alex), await arrives(sam)]);
  if (OUT) await sam.screenshot({ path: `${OUT}/block-other-side.png` });

  // A new name does not lift the block (it used to, when the list knew people by their names). Pat shows that the name and the line arrived.
  await rename(sam, 'Riley');
  await say(sam, 'hello from riley');
  check(!!(await until(async () => /Riley[\s\S]*hello from riley/.test(await chat(pat)))) && !!(await until(async () => (await inVoice(pat)) === 'Alex,Riley,You')), 'Sam takes the name Riley: Pat sees the new name, the line and the voice', [await chat(pat), await inVoice(pat)]);
  await until(() => alex.evaluate(() => document.getElementById('members').textContent.includes('Riley')));
  check(!/from riley/.test(await chat(alex)) && (await inVoice(alex)) === 'Pat,You' && (await streamLine(alex)) === '' && !!(await gets(alex, 1, 1)) && !!(await gets(sam, 1, 1)), 'and is still blocked for Alex: no line, no voice, no camera, no stream', [await chat(alex), await inVoice(alex), await streamLine(alex), await arrives(alex), await arrives(sam)]);
  await rename(sam, 'Sam');
  check(!!(await until(() => alex.evaluate(() => !document.getElementById('members').textContent.includes('Riley')))) && (await inVoice(alex)) === 'Pat,You', 'nor does taking the old name back', await inVoice(alex));

  let table = '';
  alex.on('websocket', (ws) => { if (/\/api\/draw\//.test(ws.url())) table = ws.url(); });
  await alex.goto(`${SITE}/r/${room}?debug=1`);
  await until(() => alex.evaluate(() => !document.getElementById('voice-on').hidden), 20000);
  await until(async () => (await arrives(alex)).voices >= 1);
  check((await arrives(alex)).voices === 1 && (await inVoice(alex)) === 'Pat,You' && (await streamLine(alex)) === '', 'after a reload it is still so', [await arrives(alex), await inVoice(alex), await streamLine(alex)]);

  await until(() => alex.evaluate(() => !!window.__swmLab));
  const lab = (id) => alex.evaluate((i) => window.__swmLab.run(i).then((l) => l.text), id);
  await lab('games.open.draw');
  await until(() => table);
  const guests = [await atTable(table, 'Sam'), await atTable(table, 'Pat')];
  guests[0].says('guess from sam');
  guests[1].says('guess from pat');
  const talk = () => alex.evaluate(() => document.getElementById('draw-feed')?.innerText ?? '');
  check(!!(await until(async () => /Pat: guess from pat/.test(await talk()))) && !/from sam/.test(await talk()), "at the drawing table Pat's guesses show, Sam's do not", await talk());
  for (const g of guests) g.close();

  const list = (page) => page.evaluate(() => { const b = document.getElementById('blocked'); return b && !b.hidden ? b.innerText : ''; });
  await alex.evaluate(() => document.querySelector('[data-tab="people"]').click());
  check(!!(await until(async () => /People I blocked[\s\S]*Sam[\s\S]*Unblock[\s\S]*not told/.test(await list(alex)))), 'the People tab lists whom I blocked', await list(alex));
  if (OUT) await alex.screenshot({ path: `${OUT}/block-list.png` });
  await alex.evaluate(() => document.querySelector('#blocked button').click());
  check(!!(await until(async () => (await arrives(alex)).voices === 2)) && !!(await until(async () => (await arrives(sam)).voices === 2)), '"Unblock" there: both hear each other again', [await arrives(alex), await arrives(sam)]);
  check(!!(await until(async () => /Sam/.test(await streamLine(alex)))) && (await list(alex)) === '', "Sam's stream shows, the list is gone", [await streamLine(alex), await list(alex)]);

  // Somebody who has left.
  await sam.context().close();
  // The server keeps a place for ten seconds after a line breaks.
  await until(() => alex.evaluate(() => !document.getElementById('members').textContent.includes('Sam')), 20000);
  await alex.evaluate(() => document.querySelector('[data-tab="chat"]').click());
  await nameInChat(alex, 'Sam');
  const left = await until(async () => { const m = await menu(alex); return m.length && m; }, 4000);
  check(left?.length === 2 && /Block for me/.test(left[0]) && /Report/.test(left[1]), 'a name in the chat of somebody who left: only Block and Report', left);
  if (OUT) await alex.screenshot({ path: `${OUT}/block-left.png` });
  await pick(alex, /Block for me/);
  check(!!(await until(async () => !/hello from sam/.test(await chat(alex)))) && !!(await until(async () => /Sam/.test(await list(alex)) || (await alex.evaluate(() => document.querySelector('#blocked .person-name')?.textContent)) === 'Sam')), 'their lines go and they are on the list');
  await alex.evaluate(() => document.querySelector('#blocked button').click());
  check(!!(await until(async () => /hello from sam/.test(await chat(alex)))), 'unblocked: their lines are back');

  // The report: the host's way out, then a guest's.
  await say(pat, 'hello from pat');
  await until(async () => /hello from pat/.test(await chat(alex)));
  for (const [page, who, out] of [[pat, 'Alex', 'Leave the room,Stay here'], [alex, 'Pat', 'Remove Pat,Done']]) {
    let body = null;
    await page.route('**/api/feedback', async (route) => {
      body = JSON.parse(route.request().postData());
      await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
    });
    await face(page, who);
    await pick(page, /Report/);
    await page.waitForSelector('.report-dialog');
    const warns = () => page.evaluate(() => !document.querySelector('.fb-danger').hidden);
    await page.click('.report-dialog [data-reason="spam"]');
    const calm = await warns();
    await page.click('.report-dialog [data-reason="danger"]');
    check(!calm && (await warns()), `${who}: "someone is in danger" says to call the emergency number, spam does not`);
    if (OUT) await page.screenshot({ path: `${OUT}/report-${who}.png` });
    await page.click('#report-send');
    await page.waitForSelector('.report-dialog .fb-sent');
    const buttons = await page.evaluate(() => [...document.querySelectorAll('.fb-sent button')].map((b) => b.textContent).join());
    if (OUT) await page.screenshot({ path: `${OUT}/report-${who}-sent.png` });
    check(/^SOMEONE IS IN DANGER/.test(body?.note) && buttons === out, `${who} reported: the report says so first, the way out is "${out}"`, { body, buttons });
    check(!!(await gets(page, 0, 0)) && new RegExp(`no longer see what ${who}`).test(await page.evaluate(() => document.querySelector('.fb-sent').innerText)), `and ${who} is blocked in the same step`, await arrives(page));
  }
  await click(alex, 'report-out');
  check(!!(await until(() => pat.evaluate(() => /removed/i.test(document.body.innerText)))), '"Remove Pat" takes Pat out of the room');

  // A long name on a small phone, in Turkish: the button that sends and the end of the report stay on the screen.
  const kim = await person(browser, `${room}p`, 'Kim', 'tr', { ...devices['iPhone 13'], viewport: { width: 375, height: 553 } });
  await person(browser, `${room}p`, 'Maximilian-Alexander');
  await kim.route('**/api/feedback', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
  await until(() => kim.evaluate(() => !!document.querySelector('#members .safety-report')));
  await kim.evaluate(() => document.querySelector('#members .safety-report').click());
  await kim.waitForSelector('.report-dialog');
  await kim.evaluate(() => document.querySelector('.report-dialog [data-reason="danger"]').click());
  const reach = () => kim.evaluate(() => { const b = document.getElementById('report-send'), r = b.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === b; });
  // (The sheet slides in first.)
  check(!!(await until(reach, 3000)), 'a small phone: "Send report" can be pressed with the longest text showing');
  if (OUT) await kim.screenshot({ path: `${OUT}/report-phone.png` });
  await kim.evaluate(() => document.getElementById('report-send').click());
  await kim.waitForSelector('.fb-sent');
  const wide = await kim.evaluate(() => [...document.querySelectorAll('.report-dialog, .report-dialog button, .report-dialog p')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1); }).map((e) => `${e.textContent.slice(0, 30)} ${Math.round(e.getBoundingClientRect().right)}`));
  check(wide.length === 0, 'a long name on a phone: nothing of the end of the report is off the screen', wide);
  if (OUT) await kim.screenshot({ path: `${OUT}/report-phone-sent.png` });
  await kim.evaluate(() => document.querySelector('.fb-sent .primary').click());
  await kim.setViewportSize({ width: 375, height: 430 }); // the lists are longer than the sheet, as with more people
  await kim.evaluate(() => document.querySelector('.together-person').click());
  const under = await until(() => kim.evaluate(() => {
    const note = document.querySelector('.ph-sheet [data-panel="people"] #bans')?.getBoundingClientRect(), invite = document.querySelector('.ph-sheet-body > .ph-row')?.getBoundingClientRect();
    return note?.height && invite?.height && { list: Math.round(note.bottom), invite: Math.round(invite.top) };
  }));
  check(!!under && under.invite >= under.list, 'the People sheet on a small phone: "Invite" stands below the lists, not over them', under);

  await browser.close();
  console.log(fails ? `\n✗ ${fails} failed` : '\n✓ A block counts everywhere');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error('FAIL the run itself:', e); process.exit(1); });
