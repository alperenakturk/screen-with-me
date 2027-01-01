// More players without the extension (card SRC3): each new source's embed player is replaced by a fake page that
// speaks the same postMessage protocol (the cloud can't reach the real hosts; the owner checks the real players).
// Two people in a room; a link opens the source's player for both, and play / pause / seek reach the other person.
//
//   SoundCloud: the Widget API (JSON strings `{ method, value }` both ways; events `ready`, `play`, `pause`, `seek`,
//   `playProgress` with `{ currentPosition }` ms; `seekTo` ms). Speed stays 1×.
//
//   Twitch past broadcast: Twitch's embed protocol (objects; `twitch-embed` events, `UPDATE_STATE` with currentTime;
//   commands 2 pause, 3 play, 4 seek). The fake snaps seeks to 4-second segments like Twitch: the room must not jump
//   again and again. Kick live: no protocol; the frame opens when the room plays and closes when it pauses.
//
//   HLS (.m3u8): a real VP9 stream from hls/ (served at a fake https host) plays through hls.js in both browsers.
//
//   Web radio: "📻 Radio" on the search results lists stations (our Worker's answer stubbed), a station plays for both
//   (a WAV stands in for the live stream), a pause closes the stream for everyone, a play opens it again.
//
//   npm run build && wrangler dev (port 8787), then: node scripts/harness/players/run.cjs [site]
const { chromium } = require('playwright');

const SITE = process.argv[2] ?? 'http://localhost:8787';
let failed = 0;
const check = (cond, label, detail = '') => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${label}${!cond && detail ? ` → ${detail}` : ''}`);
  if (!cond) failed++;
};
const until = async (fn, ms = 10000) => {
  for (let i = 0; i < ms / 200; i++) {
    const v = await fn().catch(() => null);
    if (v) return v;
    await new Promise((r) => setTimeout(r, 200));
  }
  return null;
};

// The fake SoundCloud widget: says "ready", sends only the events the host asked for, answers getDuration, logs every
// command. `user*` act as if someone used the widget's own bar.
const FAKE_SOUNDCLOUD = `<!doctype html><html><body style="margin:0;background:#f50;color:#fff;font:14px sans-serif">fake SoundCloud
<script>
  window.cmds = [];
  window.wanted = [];
  let t = 0, playing = false, last = performance.now();
  const D = 300;
  const out = (method, value) => parent.postMessage(JSON.stringify({ widgetId: 'w1', method, value }), '*');
  const pos = () => ({ currentPosition: t * 1000, relativePosition: t / D, loadProgress: 1 });
  const ev = (name) => { if (wanted.includes(name)) out(name, pos()); };
  addEventListener('message', (e) => {
    const d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data || {};
    if (!d.method) return;
    if (d.method === 'addEventListener') { wanted.push(d.value); return; }
    window.cmds.push(d.method);
    if (d.method === 'getDuration') out('getDuration', D * 1000);
    if (d.method === 'play') { playing = true; last = performance.now(); ev('play'); }
    if (d.method === 'pause') { playing = false; ev('pause'); }
    if (d.method === 'seekTo') { t = (Number(d.value) || 0) / 1000; last = performance.now(); window.seekedTo = t; ev('seek'); }
  });
  setInterval(() => {
    const now = performance.now();
    if (playing) t += (now - last) / 1000;
    last = now;
    if (playing) ev('playProgress');
  }, 250);
  window.userPause = () => { playing = false; ev('pause'); };
  window.userPlay = () => { playing = true; last = performance.now(); ev('play'); };
  window.userSeek = (s) => { t = s; last = performance.now(); ev('seek'); ev('playProgress'); };
  window.time = () => t;
  setTimeout(() => out('ready'), 100);
</script></body></html>`;

const FAKE_TWITCH = `<!doctype html><html><body style="margin:0;background:#6441a5;color:#fff;font:14px sans-serif">fake Twitch
<script>
  window.cmds = [];
  let t = 0, playing = false, last = performance.now();
  const D = 3600;
  const out = (o) => parent.postMessage(o, '*');
  const ev = (eventName) => out({ namespace: 'twitch-embed', eventName });
  const state = () => out({ namespace: 'twitch-embed-player-proxy', eventName: 'UPDATE_STATE', params: { currentTime: t, duration: D, playback: playing ? 'Playing' : 'Idle', muted: false, volume: 1 } });
  addEventListener('message', (e) => {
    const d = e.data || {};
    if (d.namespace !== 'twitch-embed-player-proxy') return;
    const name = { 2: 'pause', 3: 'play', 4: 'seek', 10: 'muted', 11: 'volume' }[d.eventName] ?? String(d.eventName);
    window.cmds.push(name);
    if (name === 'play') { playing = true; last = performance.now(); ev('play'); ev('playing'); }
    if (name === 'pause') { playing = false; ev('pause'); }
    // Twitch seeks only while playing, and lands on a segment boundary.
    if (name === 'seek' && playing) { t = Math.floor(Number(d.params) / 4) * 4 + 3; last = performance.now(); window.seekedTo = t; ev('seek'); state(); }
  });
  setInterval(() => {
    const now = performance.now();
    if (playing) t += (now - last) / 1000;
    last = now;
    state();
  }, 250);
  window.userPause = () => { playing = false; ev('pause'); };
  window.userPlay = () => { playing = true; last = performance.now(); ev('play'); };
  window.userSeek = (s) => { t = s; last = performance.now(); ev('seek'); state(); };
  window.time = () => t;
  setTimeout(() => ev('ready'), 100);
</script></body></html>`;

async function person(browser, room, name, avatar) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.route('https://w.soundcloud.com/player/**', (r) => r.fulfill({ contentType: 'text/html', body: FAKE_SOUNDCLOUD }));
  await page.route('https://player.twitch.tv/**', (r) => r.fulfill({ contentType: 'text/html', body: FAKE_TWITCH }));
  await page.route('https://player.kick.com/**', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><body style="background:#53fc18">fake Kick</body>' }));
  await page.goto(`${SITE}/`);
  await page.waitForTimeout(800);
  await page.evaluate(([n, a]) => {
    localStorage.setItem('name', n);
    localStorage.setItem('avatar', a);
    localStorage.setItem('opt:autoInvite', '0');
    localStorage.setItem('tipsSeen', '1');
  }, [name, avatar]);
  await page.goto(`${SITE}/r/${room}#back`);
  await page.waitForTimeout(1500);
  return page;
}
const paste = (page, link) =>
  page.evaluate((value) => {
    const i = document.getElementById('media-input');
    i.value = value;
    i.form.querySelector('button[value=load]').click();
  }, link);

/** A real click in the player's frame, as a person on its own bar (the frame takes the focus). */
async function inFrame(page) {
  const box = await page.locator('#player iframe').boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}

/** A source driven by a fake player: link → both players, play, pause, play, seek reach the other person. */
async function syncs(label, alex, sam, frameOf) {
  const both = await until(async () => frameOf(alex) && frameOf(sam));
  check(!!both, `${label}: the link opens the player for both people`);
  if (!both) return;
  const playing = await until(async () => {
    const a = await frameOf(alex)?.evaluate(() => window.cmds.includes('play') && window.time() > 0.3);
    const b = await frameOf(sam)?.evaluate(() => window.cmds.includes('play') && window.time() > 0.3);
    return a && b;
  }, 15000);
  check(!!playing, `${label}: the room plays (both players got "play" and move)`);
  // A person uses the player's own bar: a real click in its frame first (it takes the focus; Twitch tells its own
  // pauses from the person's by that).
  await inFrame(alex);
  await frameOf(alex).evaluate(() => window.userPause());
  const paused = await until(() => frameOf(sam).evaluate(() => window.cmds.includes('pause')), 8000);
  check(!!paused, `${label}: Alex pauses in the player → Sam’s player pauses too`);
  await frameOf(sam).evaluate(() => window.userPlay());
  const resumed = await until(() => frameOf(alex).evaluate(() => window.cmds.filter((c) => c === 'play').length >= 2), 8000);
  check(!!resumed, `${label}: Sam plays → Alex’s player plays too`);
  await frameOf(sam).evaluate(() => window.userSeek(120));
  const seeked = await until(() => frameOf(alex).evaluate(() => (window.seekedTo ?? 0) > 115 && window.time() > 115), 8000);
  check(!!seeked, `${label}: Sam jumps to 2:00 → Alex’s player is sent there`, JSON.stringify(await frameOf(alex).evaluate(() => ({ to: window.seekedTo, t: window.time(), c: window.cmds.join(',') }))));
}

async function soundcloud(browser) {
  const room = 'sc' + Math.random().toString(36).slice(2, 8);
  const alex = await person(browser, room, 'Alex', 'wizard');
  const sam = await person(browser, room, 'Sam', 'elf');
  const frameOf = (page) => page.frames().find((f) => f.url().startsWith('https://w.soundcloud.com/player/'));
  await paste(alex, 'https://soundcloud.com/sample-artist/sample-track');
  await syncs('SoundCloud', alex, sam, frameOf);
  const src = await alex.evaluate(() => document.querySelector('#player iframe')?.src ?? '');
  check(src.includes(encodeURIComponent('https://soundcloud.com/sample-artist/sample-track')) && src.includes('auto_play=false'), 'SoundCloud: the widget gets the track page, no autoplay of its own', src);
  const shorts = await alex.evaluate(() => !!document.querySelector('.room.shorts'));
  check(!shorts, 'SoundCloud: the track stays in the room view (not the Shorts view)');
  const rate = await alex.evaluate(() => document.querySelector('#speed-btn, #dock-speed')?.textContent ?? '');
  check(!/[2-4]×/.test(rate), 'SoundCloud: speed stays 1×', rate);
  await alex.screenshot({ path: __dirname + '/soundcloud-alex.png' });
  await alex.context().close();
  await sam.context().close();
}

async function twitch(browser) {
  const room = 'tw' + Math.random().toString(36).slice(2, 8);
  const alex = await person(browser, room, 'Alex', 'wizard');
  const sam = await person(browser, room, 'Sam', 'elf');
  const frameOf = (page) => page.frames().find((f) => f.url().startsWith('https://player.twitch.tv/'));
  await paste(alex, 'https://www.twitch.tv/videos/1234567890');
  await syncs('Twitch', alex, sam, frameOf);
  const src = await alex.evaluate(() => document.querySelector('#player iframe')?.src ?? '');
  const host = new URL(SITE).hostname;
  check(src.includes('video=v1234567890') && src.includes(`parent=${host}`) && src.includes('autoplay=false'), 'Twitch: the embed names the video and our own host as parent', src);
  // Twitch refuses to play, and pauses, while any part of its frame is hidden, even by an empty click-through layer or
  // a neighbour whose edge shares a fraction of a pixel with it (17 Dec 2026: "Start watching" never started a VOD).
  for (const [width, height] of [[1280, 800], [1100, 760], [940, 700]]) {
    await alex.setViewportSize({ width, height });
    await alex.waitForTimeout(600); // wait-ok: the room lays itself out again after a resize (the rail slides, 0.22 s)
    const over = await alex.evaluate(() => {
      const frame = document.querySelector('#player iframe');
      const r = frame.getBoundingClientRect();
      const [left, top, right, bottom] = [Math.floor(r.left), Math.floor(r.top), Math.ceil(r.right), Math.ceil(r.bottom)];
      const found = [];
      for (const e of document.querySelectorAll('body *')) {
        if (e === frame || e.contains(frame) || e.closest('svg') !== null && e.tagName !== 'svg') continue;
        const q = e.getBoundingClientRect();
        const cs = getComputedStyle(e);
        if (!q.width || !q.height || cs.display === 'none' || cs.visibility === 'hidden') continue;
        if (q.right > left && q.left < right && q.bottom > top && q.top < bottom) found.push(`${e.tagName.toLowerCase()}${e.id ? '#' + e.id : ''}.${String(e.className).split(' ')[0]}`);
      }
      let clip = null;
      for (let e = frame.parentElement; e; e = e.parentElement) {
        const cs = getComputedStyle(e);
        if (cs.overflow !== 'visible' && cs.borderRadius !== '0px') clip = `${e.className} radius ${cs.borderRadius}`;
      }
      return { found, clip };
    });
    check(over.found.length === 0 && !over.clip, `Twitch at ${width}×${height}: nothing of ours lies over its frame, touches it or rounds its corners`, JSON.stringify(over));
    const ask = await alex.evaluate(() => { const r = document.getElementById('after-act')?.getBoundingClientRect(); return !!r && r.width > 0 && r.top >= 0 && r.bottom <= innerHeight; });
    check(ask, `Twitch at ${width}×${height}: "Tell the others why" stands beside it`);
  }
  await alex.setViewportSize({ width: 1280, height: 800 });
  // After the snapped seek, the room settles: no more than a couple of seeks in the next 7 s.
  const before = await frameOf(alex).evaluate(() => window.cmds.filter((c) => c === 'seek').length);
  await alex.waitForTimeout(7000);
  const after = await frameOf(alex).evaluate(() => window.cmds.filter((c) => c === 'seek').length);
  check(after - before <= 1, 'Twitch: a seek that lands on a segment does not make the room jump again and again', `${before} → ${after}`);
  // Twitch pauses by itself when something covers its frame (the person is in our page): the room must not pause for
  // everyone; Alex's player is asked to play again.
  await alex.evaluate(() => document.activeElement?.blur());
  const samPauses = await frameOf(sam).evaluate(() => window.cmds.filter((c) => c === 'pause').length);
  const alexPlays = await frameOf(alex).evaluate(() => window.cmds.filter((c) => c === 'play').length);
  await frameOf(alex).evaluate(() => window.userPause());
  const replayed = await until(() => frameOf(alex).evaluate((n) => window.cmds.filter((c) => c === 'play').length > n, alexPlays), 5000);
  const samAfter = await frameOf(sam).evaluate(() => window.cmds.filter((c) => c === 'pause').length);
  check(!!replayed && samAfter === samPauses, 'Twitch: a pause Twitch makes by itself (its frame covered) is not the room\'s: its player is asked to play again, Sam keeps playing', `replayed ${!!replayed}, Sam's pauses ${samPauses} → ${samAfter}`);
  await alex.context().close();
  await sam.context().close();

  // Card SRC4: a Twitch live channel plays in the room (not a window) and its play / pause go both ways, Twitch's own
  // bar included; nothing is ever seeked (live is live: Twitch plays from the live edge again).
  {
    const room1 = 'tl' + Math.random().toString(36).slice(2, 8);
    const ana = await person(browser, room1, 'Alex', 'wizard');
    const ben = await person(browser, room1, 'Sam', 'elf');
    await paste(ana, 'https://www.twitch.tv/sample-channel');
    const both = await until(async () => frameOf(ana) && frameOf(ben));
    check(!!both, 'Twitch live: the channel opens in the room for both people (not a window)');
    const dialog = await ana.evaluate(() => document.getElementById('ext-dialog')?.open ?? false);
    check(!dialog, 'Twitch live: no "web page" dialog');
    const liveSrc = await ana.evaluate(() => document.querySelector('#player iframe')?.src ?? '');
    check(liveSrc.includes('channel=sample-channel') && liveSrc.includes(`parent=${host}`) && liveSrc.includes('autoplay=false'), 'Twitch live: the embed names the channel and our host; the room starts it', liveSrc);
    const playing = await until(async () => (await frameOf(ana)?.evaluate(() => window.cmds.includes('play'))) && (await frameOf(ben)?.evaluate(() => window.cmds.includes('play'))), 15000);
    check(!!playing, 'Twitch live: the room plays (both players got "play")');
    await inFrame(ana);
    await frameOf(ana).evaluate(() => window.userPause());
    const paused = await until(() => frameOf(ben).evaluate(() => window.cmds.includes('pause')), 8000);
    check(!!paused, 'Twitch live: Alex pauses in Twitch’s bar → Sam’s player pauses too');
    await frameOf(ben).evaluate(() => window.userPlay());
    const resumed = await until(() => frameOf(ana).evaluate(() => window.cmds.filter((c) => c === 'play').length >= 2), 8000);
    check(!!resumed, 'Twitch live: Sam plays → Alex’s player plays too');
    // wait-ok: proves an absence (no seek is ever sent), so there is no state to wait for
    await ana.waitForTimeout(3000);
    const seeks = await Promise.all([ana, ben].map((p) => frameOf(p).evaluate(() => window.cmds.filter((c) => c === 'seek').length)));
    check(seeks[0] === 0 && seeks[1] === 0, 'Twitch live: nobody’s player is ever asked to seek', JSON.stringify(seeks));
    await ben.screenshot({ path: __dirname + '/twitch-live-sam.png' });
    // A Kick past broadcast has no official embed: the "web page" dialog says why (Kick shows only live channels).
    await paste(ana, 'https://kick.com/sample-channel/videos/7f3a5b1c-1234-4cde-9abc-1234567890ab');
    const kickText = await until(() => ana.evaluate(() => (document.getElementById('ext-dialog')?.open ? document.querySelector('#ext-dialog p')?.textContent : '') || null), 6000);
    check(/only its live channels/.test(kickText ?? ''), 'Kick past broadcast: the dialog says Kick shows only live channels elsewhere', String(kickText));
    await ana.evaluate(() => document.getElementById('ext-cancel')?.click());
    await ana.context().close();
    await ben.context().close();
  }

  // Kick live: nothing to sync; the frame opens when the room plays and closes on pause.
  const room2 = 'kk' + Math.random().toString(36).slice(2, 8);
  const ana = await person(browser, room2, 'Alex', 'wizard');
  const ben = await person(browser, room2, 'Sam', 'elf');
  await paste(ana, 'https://kick.com/sample-channel');
  const live = await until(() => ben.evaluate(() => document.querySelector('#player iframe')?.src.startsWith('https://player.kick.com/sample-channel')), 15000);
  check(!!live, 'Kick live: the channel opens in Kick’s player for the other person once the room plays');
  const title = await ben.evaluate(() => document.getElementById('now-title')?.textContent ?? '');
  check(/🔴 sample-channel · Kick/.test(title), 'Kick live: the queue says it is a live channel', title);
  await ben.screenshot({ path: __dirname + '/kick-sam.png' });
  await ana.context().close();
  await ben.context().close();
}

async function hls(browser) {
  const fs = require('fs');
  const path = require('path');
  const room = 'hl' + Math.random().toString(36).slice(2, 8);
  const serve = async (page) =>
    page.route('https://streams.example.com/hls/**', (r) => {
      const file = path.join(__dirname, 'hls', path.basename(new URL(r.request().url()).pathname));
      const type = file.endsWith('.m3u8') ? 'application/vnd.apple.mpegurl' : 'video/mp4';
      return r.fulfill({ status: 200, contentType: type, headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(file) });
    });
  const alex = await person(browser, room, 'Alex', 'wizard');
  const sam = await person(browser, room, 'Sam', 'elf');
  await serve(alex);
  await serve(sam);
  // Chromium now plays HLS by itself (Sam takes that road); Alex acts as a browser without it (Firefox, older
  // Chromium), so his stream goes through hls.js.
  await alex.evaluate(() => {
    const own = HTMLMediaElement.prototype.canPlayType;
    HTMLMediaElement.prototype.canPlayType = function (type) {
      return /mpegurl/i.test(type) ? '' : own.call(this, type);
    };
  });
  await paste(alex, 'https://streams.example.com/hls/stream.m3u8');
  const at = (page) => page.evaluate(() => document.querySelector('#player video')?.currentTime ?? -1);
  const moving = await until(async () => (await at(alex)) > 1 && (await at(sam)) > 1, 20000);
  check(!!moving, 'HLS: an .m3u8 link plays for both people', JSON.stringify([await at(alex), await at(sam)]));
  const viaHls = await alex.evaluate(() => (document.querySelector('#player video')?.currentSrc ?? '').startsWith('blob:'));
  check(viaHls, 'HLS: without native HLS the stream goes through hls.js (a blob: source)');
  const native = await sam.evaluate(() => (document.querySelector('#player video')?.currentSrc ?? '').endsWith('.m3u8'));
  check(native, 'HLS: with native HLS the video plays the address itself');
  await sam.evaluate(() => {
    const v = document.querySelector('#player video');
    v.currentTime = 20;
  });
  const seeked = await until(async () => Math.abs((await at(alex)) - (await at(sam))) < 1.5 && (await at(alex)) > 19, 10000);
  check(!!seeked, 'HLS: Sam jumps to 0:20 → Alex follows', JSON.stringify([await at(alex), await at(sam)]));
  await alex.context().close();
  await sam.context().close();
}

// 60 s of a quiet 440 Hz tone as a WAV file (a live station's stand-in).
function wav(seconds = 60, rate = 8000) {
  const n = seconds * rate;
  const buf = Buffer.alloc(44 + n * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + n * 2, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22); buf.writeUInt32LE(rate, 24); buf.writeUInt32LE(rate * 2, 28);
  buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) buf.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * i) / rate) * 2000), 44 + i * 2);
  return buf;
}

async function radio(browser) {
  const room = 'rd' + Math.random().toString(36).slice(2, 8);
  const STATIONS = { items: [{ name: 'Night Jazz FM', url: 'https://radio.example.com/jazz', country: 'NL', tags: 'jazz, smooth' }, { name: 'Morning Talk', url: 'https://radio.example.com/talk', country: '', tags: '' }] };
  const stub = async (page) => {
    await page.route('**/api/youtube/search*', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify({ items: [] }) }));
    await page.route('**/api/radio/search', (r) => r.fulfill({ contentType: 'application/json', body: JSON.stringify(STATIONS) }));
    await page.route('https://radio.example.com/**', (r) => r.fulfill({ contentType: 'audio/wav', body: wav() }));
  };
  const alex = await person(browser, room, 'Alex', 'wizard');
  const sam = await person(browser, room, 'Sam', 'elf');
  await stub(alex);
  await stub(sam);
  const listed = await alex.evaluate(async () => {
    const i = document.getElementById('media-input');
    i.value = 'jazz';
    i.form.requestSubmit(i.form.querySelector('.media-search') ?? undefined);
    for (let n = 0; n < 40 && !document.querySelector('#search-results .search-radio'); n++) await new Promise((r) => setTimeout(r, 100));
    document.querySelector('#search-results .search-radio')?.click();
    for (let n = 0; n < 40 && !document.querySelector('#search-results .radio-stations'); n++) await new Promise((r) => setTimeout(r, 100));
    return [...document.querySelectorAll('#search-results .radio-stations .search-title')].map((e) => e.textContent);
  });
  check(listed.join() === 'Night Jazz FM,Morning Talk', 'Radio: "📻 Radio" on the results lists the stations', JSON.stringify(listed));
  await alex.screenshot({ path: __dirname + '/radio-list.png' });
  // The ⠿ picker's 📻 Radio tile makes typed words search stations straight away.
  await sam.click('#media-sources');
  await sam.click('.sources-tile[data-source="radio"]');
  const viaTile = await sam.evaluate(async () => {
    const i = document.getElementById('media-input');
    i.value = 'jazz';
    i.form.requestSubmit(i.form.querySelector('.media-search') ?? undefined);
    for (let n = 0; n < 40 && !document.querySelector('#search-results .radio-stations'); n++) await new Promise((r) => setTimeout(r, 100));
    const names = [...document.querySelectorAll('#search-results .radio-stations .search-title')].map((e) => e.textContent);
    document.querySelector('#search-results .search-close')?.click();
    return { names, placeholder: i.placeholder };
  });
  check(viaTile.names.length === 2 && /radio/i.test(viaTile.placeholder), 'Radio: the ⠿ 📻 Radio tile makes words search stations', JSON.stringify(viaTile));
  await alex.evaluate(() => document.querySelector('#search-results .radio-stations .search-main')?.click());
  const stream = (page) => page.evaluate(() => {
    const v = document.querySelector('#player .radio-stream');
    return v ? { open: (v.getAttribute('src') ?? '').startsWith('https://radio.example.com/jazz'), playing: !v.paused, t: v.currentTime } : null;
  });
  const both = await until(async () => (await stream(alex))?.playing && (await stream(sam))?.playing && (await stream(sam)).t > 0.5, 15000);
  check(!!both, 'Radio: the station plays for both people', JSON.stringify([await stream(alex), await stream(sam)]));
  const title = await sam.evaluate(() => document.getElementById('now-title')?.textContent ?? '');
  check(title.includes('Night Jazz FM'), 'Radio: the room shows the station’s name', title);
  await alex.evaluate(() => document.querySelector('#player .radio-stream')?.pause());
  const closed = await until(async () => {
    const s = await stream(sam);
    return s && !s.open && !s.playing;
  }, 8000);
  check(!!closed, 'Radio: Alex pauses → the stream closes for Sam too', JSON.stringify(await stream(sam)));
  await sam.evaluate(() => void document.querySelector('#player .radio-stream')?.play().catch(() => {}));
  const again = await until(async () => (await stream(alex))?.open && (await stream(alex)).playing, 8000);
  check(!!again, 'Radio: Sam plays → the stream opens again for Alex (live, from now)', JSON.stringify(await stream(alex)));
  await sam.screenshot({ path: __dirname + '/radio-sam.png' });
  await alex.context().close();
  await sam.context().close();
}

// Card ROOM1 R2: a direct video file that can't be played (here a 404) says so in a file's words, never the embed's
// "its owner may have turned off playback on other sites" (YouTube's reason); in Turkish too.
async function brokenFile(browser) {
  for (const lang of ['en', 'tr']) {
    const room = 'bf' + Math.random().toString(36).slice(2, 8);
    const alex = await person(browser, room, 'Alex', 'wizard');
    await alex.evaluate((l) => localStorage.setItem('lang', l), lang);
    await alex.reload();
    await until(() => alex.evaluate(() => document.querySelector('.status')?.dataset.status === 'open' && !!document.getElementById('media-input')), 15000);
    await alex.route('https://files.example.com/**', (r) => r.fulfill({ status: 404, body: '' }));
    await paste(alex, 'https://files.example.com/missing.webm');
    const text = await until(() => alex.evaluate(() => {
      const e = document.getElementById('player-error');
      return e && !e.hidden && e.textContent ? e.textContent : null;
    }), 15000);
    const fileWords = lang === 'en' ? /file can't be played/ : /dosya oynatılamıyor/;
    check(!!text && fileWords.test(text) && !/owner|sahibi/.test(text), `Broken file (${lang}): the error names the file, not an embed's owner`, String(text));
    check(!(await alex.evaluate(() => !!document.querySelector('#player iframe'))), `Broken file (${lang}): no embed player (YouTube or other) is opened`);
    await alex.context().close();
  }
}

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  await soundcloud(browser);
  await twitch(browser);
  await hls(browser);
  await radio(browser);
  await brokenFile(browser);
  await browser.close();
  console.log(failed ? `\n✗ ${failed} checks failed` : '\n✓ Players harness passed');
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
