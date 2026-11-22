// More players without the extension (card SRC3): each new source's embed player is replaced by a fake page that
// speaks the same postMessage protocol (the cloud can't reach the real hosts; the owner checks the real players).
// Two people in a room; a link opens the source's player for both, and play / pause / seek reach the other person.
//
//   SoundCloud: the Widget API (JSON strings `{ method, value }` both ways; events `ready`, `play`, `pause`, `seek`,
//   `playProgress` with `{ currentPosition }` ms; `seekTo` ms). Speed stays 1×.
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

async function person(browser, room, name, avatar) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.route('https://w.soundcloud.com/player/**', (r) => r.fulfill({ contentType: 'text/html', body: FAKE_SOUNDCLOUD }));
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

(async () => {
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  await soundcloud(browser);
  await browser.close();
  console.log(failed ? `\n✗ ${failed} checks failed` : '\n✓ Players harness passed');
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
