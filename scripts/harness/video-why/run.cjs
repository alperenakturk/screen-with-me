// Card VIDEO-WHY: a video that does not play says why, in its place, with buttons that help; a pasted link is asked
// about before it goes to everybody. YouTube and Vimeo are stand-ins; each part has its own room, side by side:
//   refused  YouTube does not let it play here (EN, computer): "Open on YouTube"; "Next video" once something waits
//   gone     removed or private (TR, phone): the card fits, big enough to press, no dead link to YouTube
//   stuck    it never starts, in a new player either: "Try again" plays it
//   file     a broken file, mended meanwhile: "Try again" plays it
//   vimeo    an error from a player that plays on shows nothing (VIMEO-NOTE)
//   frame    something else in my frame: no notice about the room's video; back with the video (STREAM-NOTE)
//   link     gone / only on YouTube: a card under the box, nothing added; "Add anyway"; two links keep their order
//   shorts   the Shorts view: the notice clear of the rail (computer, phone); its ＋ Add box asks about a link too
//   npm run build && (cd apps/server && npx wrangler dev --port 8787 --var SWM_LAB_SERVER:1 --var LAB_CODE:harness-lab-code)
//   NODE_PATH=$(npm root -g) node scripts/harness/video-why/run.cjs [http://localhost:8787] [out-dir for screenshots]
const { chromium, devices } = require('playwright');
const { fakeYouTube } = require('../fake-youtube.cjs');
const { phoneReady } = require('../phone-ready.cjs');

const SITE = process.argv[2] || 'http://localhost:8787';
const OUT = process.argv[3] || null;
let fails = 0;
const check = (ok, label, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${extra ? ` → ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : ''}`);
  if (!ok) fails++;
};
const until = async (fn, ms = 10000) => {
  for (let t = 0; t < ms; t += 100) {
    const v = await Promise.resolve().then(fn).catch(() => null);
    if (v) return v;
    await new Promise((r) => setTimeout(r, 100));
  }
  return null;
};
const DESK = { viewport: { width: 1366, height: 768 } };
// The real YouTube says 150 about a number that does not exist, too (tried 1 Jan 2027).
const ERRORS = { VidRefused1: 101, VidRemoved1: 100, LabLinkGone: 150 };

async function join(browser, room, name, options = DESK, lang = 'en', youtube = {}, before = () => {}) {
  const ctx = await browser.newContext(options);
  await ctx.addInitScript((l) => {
    localStorage.setItem('tipsSeen', '1');
    localStorage.setItem('lang', l);
    localStorage.setItem('opt:autoInvite', '0');
  }, lang);
  await fakeYouTube(ctx, { duration: 600, errors: ERRORS, ...youtube });
  const page = await ctx.newPage();
  before(page);
  page.on('pageerror', (e) => check(false, `[${name}] no page error`, e.message));
  await page.goto(`${SITE}/r/${room}?debug=harness-lab-code`);
  await page.fill('#name', name);
  await page.click('#name-form button.primary');
  await page.waitForSelector('.room');
  await phoneReady(page);
  // The opening animation lies over the video's place for its first seconds.
  await page.addStyleTag({ content: '.swm-intro { display: none !important; }' });
  return page;
}
const roomId = (part) => `why${part}${Math.random().toString(36).slice(2, 7)}`;
const lab = (page, id, arg) => page.evaluate(async ([id, arg]) => (await window.__swmLab.run(id, arg)).text, [id, arg]);
const shot = async (page, name) => OUT && page.screenshot({ path: `${OUT}/${name}.png` });
const put = (page, link, how = 'load') =>
  page.evaluate(([link, how]) => {
    document.getElementById('media-input').value = link;
    document.getElementById('media-form').requestSubmit(document.querySelector(`#media-form button[value=${how}]`));
  }, [link, how]);
const yt = (id) => `https://www.youtube.com/watch?v=${id}`;
/** The card as a person sees it: null when there is none. */
const card = (page) =>
  page.evaluate(() => {
    const e = document.getElementById('player-error');
    if (!e || e.hidden || !e.querySelector('.fault-acts, [data-fault]')) return null;
    const r = e.getBoundingClientRect();
    const p = document.querySelector('.player-wrap').getBoundingClientRect();
    const buttons = [...e.querySelectorAll('[data-fault]')];
    const slot = document.querySelector('#player .slot');
    return {
      text: e.firstElementChild.textContent,
      buttons: buttons.map((b) => b.dataset.fault),
      href: e.querySelector('a')?.href ?? null,
      low: Math.round(Math.min(...buttons.map((b) => b.getBoundingClientRect().height), 99)),
      inside: r.left >= p.left && r.right <= p.right && r.top >= p.top && r.bottom <= p.bottom,
      hidesPlayer: !slot || getComputedStyle(slot).visibility === 'hidden',
    };
  });
const playing = (page) => page.evaluate(() => { const v = document.querySelector('#player video'); return v ? !v.paused && v.currentTime > 0.2 : null; });
const queue = async (page) => page.evaluate(() => document.querySelectorAll('#queue > li').length);

async function refused(browser) {
  const room = roomId('r');
  const alex = await join(browser, room, 'Alex');
  const sam = await join(browser, room, 'Sam');
  await put(alex, yt('VidRefused1'));
  const c = await until(() => card(alex), 15000);
  check(!!c && /YouTube doesn't let this video play here/.test(c.text), 'refused: it says who does not let it play', c?.text);
  check(!!c && c.buttons.join() === 'open' && /watch\?v=VidRefused1/.test(c.href) && c.inside && c.hidesPlayer, 'refused: "Open on YouTube", inside the video’s place, the player behind it hidden', c);
  await put(sam, yt('VidPlays001'), 'enqueue');
  const more = await until(async () => { const now = await card(alex); return now?.buttons.includes('next') && now; });
  check(!!more, 'refused: a friend adds a video: "Next video" comes', more?.buttons);
  await shot(alex, 'refused');
  // Also in full screen, where the room's own layers lie over the video's place.
  await alex.evaluate(() => document.querySelector('#theater').classList.add('fake-fs'));
  await alex.click('[data-fault=next]', { timeout: 4000 }).catch((e) => check(false, 'refused: "Next video" can be pressed in full screen', e.message.split('\n')[0]));
  const after = () => alex.evaluate(() => ({ title: document.getElementById('now-title')?.textContent ?? '', quiet: document.getElementById('player-error').hidden, shows: getComputedStyle(document.querySelector('#player .slot')).visibility === 'visible', left: document.querySelectorAll('#queue > li').length }));
  const on = await until(async () => { const now = await after(); return now.quiet && now.shows && now.left === 0 && now; }, 6000);
  check(!!on, 'refused: the next video takes the place, the card goes, its player shows', on ?? (await after()));
}

/** Card APP48: whose player shows the reason instead of the video is not "loading", and the friend's video does not wait. */
async function friend(browser) {
  const room = roomId('p');
  const alex = await join(browser, room, 'Alex');
  const heard = [];
  const sam = await join(browser, room, 'Sam', DESK, 'en', { errors: {} }, (page) => page.on('websocket', (ws) => ws.on('framereceived', ({ payload }) => {
    const m = String(payload);
    if (m.startsWith('{"t":')) heard.push(JSON.parse(m));
  })));
  await put(sam, yt('VidRefused1'));
  check(!!(await until(() => card(alex), 15000)) && !(await card(sam)), 'friend: Alex reads why it does not play for them, Sam has the video');
  await alex.waitForTimeout(6000); // wait-ok: longer than a player may stand still before it counts as "loading"
  const loading = heard.filter((m) => m.t === 'members' && m.members.some((p) => p.slow)).length;
  const waited = heard.filter((m) => m.t === 'waiting' && m.ids.length).length;
  const on = heard.some((m) => m.t === 'state' && m.state.item);
  check(on && !loading && !waited, 'friend: nobody waits for Alex, and Alex does not count as "loading"', { on, loading, waited });
}

async function gone(browser) {
  const kim = await join(browser, roomId('g'), 'Kim', { ...devices['iPhone 13'] }, 'tr');
  await put(kim, yt('VidRemoved1'));
  const c = await until(() => card(kim), 15000) ?? await kim.evaluate(() => ({ text: document.getElementById('player-error').textContent, buttons: [] }));
  check(/gizli ya da kaldırılmış/.test(c.text) && !c.buttons.includes('open') && !c.buttons.includes('again'), 'gone: says so, offers nothing that cannot help', c);
  await put(kim, yt('VidPlays002'), 'enqueue');
  const next = await until(async () => { const now = await card(kim); return now?.buttons.includes('next') && now; });
  check(!!next && next.inside && next.low >= 44, 'gone (phone): the card fits over the video’s place, the button is big enough', next);
  await shot(kim, 'gone-phone');
}

async function stuck(browser) {
  const alex = await join(browser, roomId('s'), 'Alex', DESK, 'en', { deadPlayers: 2 });
  await put(alex, yt('VidSlow0001'));
  const c = await until(() => card(alex), 40000);
  check(!!c && /won't start/.test(c.text) && c.buttons.join() === 'again,open' && c.hidesPlayer, 'stuck: two players did not start it: it says so', c);
  await shot(alex, 'stuck');
  await alex.click('[data-fault=again]').catch(() => {});
  const plays = await until(() => alex.evaluate(() => document.getElementById('player-error').hidden), 8000);
  check(!!plays, 'stuck: "Try again" starts it in a new player');
}

async function file(browser) {
  const alex = await join(browser, roomId('f'), 'Alex');
  const url = `${SITE}/video-why-missing.mp4`;
  await put(alex, url);
  const c = await until(() => card(alex), 15000);
  check(!!c && /file can't be played/.test(c.text) && c.buttons.join() === 'again', 'file: its own words and "Try again"', c);
  // The room's clock goes on and the engine seeks the dead player: that is not playing.
  let gaps = 0;
  for (let i = 0; i < 20; i++) {
    if (!(await card(alex))) gaps++;
    await alex.waitForTimeout(200); // wait-ok: samples four seconds
  }
  check(gaps === 0, 'file: the card stays while the room’s clock goes on', gaps || '');
  const before = await alex.evaluate(() => { const v = document.querySelector('#player video'); if (v) v.dataset.old = '1'; return !!v; });
  await alex.click('[data-fault=again]').catch(() => {});
  const fresh = await until(() => alex.evaluate(() => { const v = document.querySelector('#player video'); return !!v && !v.dataset.old; }), 5000);
  check(before && !!fresh && !!(await until(() => card(alex))), 'file: "Try again" asks for it anew and says so when it is still broken');
  // 6. Something else in my frame: the notice is about the room's video.
  await lab(alex, 'cam.frame').catch((e) => check(false, 'frame: cam.frame', e.message));
  const quiet = await until(() => alex.evaluate(() => document.documentElement.dataset.frame !== 'video' && document.getElementById('player-error').hidden), 5000);
  check(!!quiet, 'frame: cameras in my frame, no notice about the room’s video');
  await lab(alex, 'cam.frame', 'off');
  await until(() => alex.evaluate(() => { const b = document.getElementById('frame-join-btn'); b?.offsetParent && b.click(); return document.documentElement.dataset.frame === 'video'; }), 5000);
  check(!!(await until(() => card(alex))), 'frame: back with the video, the notice is back');
}

async function shorts(browser) {
  const room = roomId('h');
  const alex = await join(browser, room, 'Alex');
  const kim = await join(browser, room, 'Kim', { ...devices['iPhone 13'] }, 'tr');
  await put(alex, 'https://www.youtube.com/shorts/VidRefused1');
  await until(() => alex.evaluate(() => document.documentElement.classList.contains('shorts-view')));
  await put(alex, 'https://www.youtube.com/shorts/VidPlays003', 'enqueue');
  for (const [page, who] of [[alex, 'computer'], [kim, 'phone']]) {
    const c = await until(async () => { const now = await card(page); return now?.buttons.includes('next') && now; }, 15000);
    // The way into the Shorts view is a transition: nothing can be pressed until it is over.
    const look = () => page.evaluate(() => {
      const r = document.getElementById('player-error').getBoundingClientRect();
      const on = (b) => { const q = b.getBoundingClientRect(); return b.contains(document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2)); };
      return { in: r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, free: [...document.querySelectorAll('#player-error [data-fault]')].every(on) };
    });
    const place = (await until(async () => { const now = await look(); return now.free && now; }, 5000)) ?? (await look());
    check(!!c && c.hidesPlayer && place.in && place.free, `shorts (${who}): the reason shows on the screen, its buttons lie free`, { ...c, ...place });
    await shot(page, `shorts-${who}`);
  }
  await alex.click('#shorts-add');
  await alex.fill('#shorts-add-input', yt('LabLinkGone'));
  await alex.click('#shorts-add-form button[value=enqueue]');
  const asked = await until(() => alex.evaluate(() => { const c = document.querySelector('#shorts-add-form .music-card[data-answer=gone]'); return c && !document.getElementById('shorts-add-form').hidden && { left: document.querySelectorAll('#queue > li').length, box: document.getElementById('shorts-add-input').value, fits: c.getBoundingClientRect().right <= innerWidth && c.getBoundingClientRect().bottom <= innerHeight }; }));
  check(asked?.left === 1 && asked.fits && /LabLinkGone/.test(asked.box), 'shorts: its ＋ Add box asks too, nothing added', asked);
  await shot(alex, 'shorts-link');
  await alex.click('#shorts-add-form [data-link=anyway]').catch((e) => check(false, 'shorts: "Add anyway"', e.message.split('\n')[0]));
  check(!!(await until(() => alex.evaluate(() => document.querySelectorAll('#queue > li').length === 2 && document.getElementById('shorts-add-form').hidden))), 'shorts: "Add anyway" adds it and closes the box');
}

const VIMEO = `<!doctype html><body style="background:#123"><script>
  const wanted = []; let t = 0, playing = false; const info = () => ({ seconds: t, duration: 300, percent: t / 300 });
  const out = (o) => parent.postMessage(JSON.stringify(o), '*'); const ev = (event, data) => wanted.includes(event) && out({ event, data });
  addEventListener('message', (e) => { const d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data || {};
    if (d.method === 'addEventListener') return wanted.push(d.value);
    if (d.method === 'ping') out({ method: 'ping' });
    if (d.method === 'getDuration') out({ method: 'getDuration', value: 300 });
    if (d.method === 'play' && !playing) { playing = true; ev('play', info()); ev('playing', info()); setTimeout(() => ev('error', { name: 'Error', message: 'protected' }), 300); }
    if (d.method === 'setCurrentTime') { t = Number(d.value) || 0; ev('seeked', info()); }
  });
  setInterval(() => { if (playing) { t += 0.25; ev('timeupdate', info()); } }, 250);
</script>`;
async function vimeo(browser) {
  const alex = await join(browser, roomId('v'), 'Alex');
  await alex.route('https://player.vimeo.com/video/**', (r) => r.fulfill({ contentType: 'text/html', body: VIMEO }));
  await put(alex, 'https://vimeo.com/76979871');
  await until(() => alex.evaluate(() => !!document.querySelector('#player iframe')));
  const seen = await until(() => alex.evaluate(() => !document.getElementById('player-error').hidden), 5000);
  check(!seen, 'vimeo: it reports an error and plays on: no notice', seen ? await alex.textContent('#player-error') : '');
}

async function link(browser) {
  const alex = await join(browser, roomId('l'), 'Alex');
  const box = () => alex.inputValue('#media-input');
  const ask = () => alex.evaluate(() => { const c = document.querySelector('.music-card[data-answer]'); return c && { answer: c.dataset.answer, text: c.querySelector('p').textContent, open: c.querySelector('a')?.href ?? null }; });
  const empty = () => alex.evaluate(() => !document.querySelector('.room').classList.contains('has-item'));
  await put(alex, yt('LabLinkGone'));
  let c = await until(ask);
  check(c?.answer === 'gone' && /cannot find this video/.test(c.text) && (await empty()) && /LabLinkGone/.test(await box()), 'link: a video that is gone is not added, the link stays in the box', c);
  await shot(alex, 'link-gone');
  await put(alex, yt('LabLinkLock'));
  c = await until(async () => { const now = await ask(); return now?.answer === 'locked' && now; });
  check(!!c && /LabLinkLock/.test(c.open) && (await empty()), 'link: one that plays only on YouTube says so, with the way there', c);
  await alex.click('[data-link=anyway]').catch(() => {});
  check(!!(await until(async () => !(await empty()) && !(await ask()) && (await box()) === '')), 'link: "Add anyway" adds it');
  await put(alex, yt('LabLinkGone'));
  await until(async () => (await ask())?.answer === 'gone');
  await alex.click('[data-link=anyway]').catch(() => {});
  const why = await until(async () => { const now = await alex.evaluate(() => document.getElementById('player-error').textContent); return /no longer there/.test(now) && now; });
  check(!!why && !(await alex.$('#player-error [data-fault=open]')), 'link: added anyway, it says "gone" even where YouTube says "not here"', why ?? (await alex.textContent('#player-error')));
  await put(alex, yt('VidFirst001'), 'enqueue');
  await put(alex, yt('VidSecond01'), 'enqueue');
  await until(async () => (await queue(alex)) === 2);
  const order = await alex.evaluate(() => [...document.querySelectorAll('#queue > li')].map((li) => li.innerHTML.match(/VidFirst001|VidSecond01/)?.[0]));
  check(order.join() === 'VidFirst001,VidSecond01', 'link: two links one after the other keep their order', order);
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
  const parts = { refused, friend, gone, stuck, file, vimeo, link, shorts };
  const only = process.argv[4]?.split(',');
  await Promise.all(Object.entries(parts).map(([name, part]) => (!only || only.includes(name)) && part(browser).catch((e) => check(false, `${name}: ran to its end`, e.message.split('\n')[0]))));
  await browser.close();
  console.log(fails ? `\n✗ ${fails} failed` : '\n✓ It says why, and what to do');
  process.exit(fails ? 1 : 0);
})();
