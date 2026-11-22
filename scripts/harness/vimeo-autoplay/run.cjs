// Card SRC3-fix1: Vimeo and the "Start watching" prompt. Vimeo's embed player is replaced by a fake page that speaks
// player.js's postMessage protocol like the real one does (ready only as the answer to our ping, JSON strings), in
// three moods:
//   slow    the first "play" comes back after 5 s (Vimeo loads the video on its first play): no prompt may show, the
//           video starts and "Loading the video…" goes once it moves;
//   refuse  the browser refuses to play with sound (NotAllowedError) until the person clicks: the prompt shows without
//           the loading note, one click plays, and later seeks / pause / play never bring it back;
//   own     refused, then the person presses play in Vimeo's own bar: the prompt goes by itself.
// Then the Test Lab's `player.autoplay` command: reads the state, and "block" shows the prompt without the loading note.
//
//   npm run dev, then: node scripts/harness/vimeo-autoplay/run.cjs [site]
const { chromium } = require('playwright');

const SITE = process.argv[2] ?? 'http://localhost:5173';
let failed = 0;
const check = (cond, label, detail = '') => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${label}${!cond && detail ? ` → ${detail}` : ''}`);
  if (!cond) failed++;
};
const until = async (fn, ms = 10000) => {
  for (let i = 0; i < ms / 200; i++) {
    const v = await Promise.resolve()
      .then(fn)
      .catch(() => null);
    if (v) return v;
    await new Promise((r) => setTimeout(r, 200));
  }
  return null;
};

const fake = (mood) => `<!doctype html><html><body style="margin:0;background:#123;color:#fff;font:14px sans-serif">fake Vimeo
<script>
  window.cmds = [];
  window.wanted = [];
  window.allowPlay = ${mood === 'slow' ? 'true' : 'false'};
  let t = 0, playing = false, last = performance.now(), firstPlay = true, pending = false;
  const D = 300;
  const out = (o) => parent.postMessage(JSON.stringify(o), '*');
  const ev = (name, data) => { if (wanted.includes(name)) out({ event: name, data }); };
  const info = () => ({ seconds: t, duration: D, percent: t / D });
  const start = () => { playing = true; last = performance.now(); ev('play', info()); ev('playing', info()); };
  addEventListener('message', (e) => {
    const d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data || {};
    if (!d.method) return;
    if (d.method === 'addEventListener') { wanted.push(d.value); return; }
    window.cmds.push(d.method);
    // The real player answers a ping with { method: 'ping' } (player.js takes that as ready).
    if (d.method === 'ping') out({ method: 'ping' });
    if (d.method === 'getDuration') out({ method: 'getDuration', value: D });
    if (d.method === 'play') {
      if (playing || pending) return; // still loading from the first play: a repeat changes nothing
      if (!window.allowPlay) { out({ event: 'error', data: { name: 'NotAllowedError', message: 'play() failed because the user didn\\'t interact with the document first.', method: 'play' } }); return; }
      if (firstPlay && ${mood === 'slow'}) { firstPlay = false; pending = true; setTimeout(() => { pending = false; start(); }, 5000); return; }
      firstPlay = false;
      start();
    }
    if (d.method === 'pause') { playing = false; ev('pause', info()); }
    if (d.method === 'setCurrentTime') { t = Number(d.value) || 0; last = performance.now(); ev('seeked', info()); }
  });
  setInterval(() => {
    const now = performance.now();
    if (playing) t += (now - last) / 1000;
    last = now;
    if (playing) ev('timeupdate', info());
  }, 250);
  window.userPlay = () => { window.allowPlay = true; start(); };
  window.userSeek = (s) => { t = s; last = performance.now(); ev('seeked', info()); ev('timeupdate', info()); };
  window.time = () => t;
  window.isPlaying = () => playing;
</script></body></html>`;

async function open(browser, mood, lab = false) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 800 } });
  const page = await ctx.newPage();
  await page.route('https://player.vimeo.com/video/**', (r) => r.fulfill({ contentType: 'text/html', body: fake(mood) }));
  await page.goto(`${SITE}/${lab ? '?debug=1' : ''}`);
  await page.waitForTimeout(800);
  await page.evaluate(() => {
    localStorage.setItem('name', 'Alex');
    localStorage.setItem('avatar', 'wizard');
    localStorage.setItem('opt:autoInvite', '0');
    localStorage.setItem('tipsSeen', '1');
    localStorage.setItem('lang', 'en');
  });
  const room = 'va' + Math.random().toString(36).slice(2, 8);
  await page.goto(`${SITE}/r/${room}#back`);
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    const i = document.getElementById('media-input');
    i.value = 'https://vimeo.com/123456789';
    i.form.querySelector('button[value=load]').click();
  });
  return page;
}
const frameOf = (page) => page.frames().find((f) => f.url().includes('player.vimeo.com/video/'));
const ui = (page) =>
  page.evaluate(() => {
    const prompt = document.getElementById('autoplay');
    const banner = document.getElementById('waiting-banner');
    const near = document.getElementById('now-loading');
    const loadingShown = (!!near && !near.hidden && /Loading the video|yükleniyor/.test(near.textContent)) || (!!banner && !banner.hidden && /Loading the video|yükleniyor/.test(banner.textContent));
    return { prompt: !!prompt && !prompt.hidden, loading: loadingShown };
  });

(async () => {
  const browser = await chromium.launch();

  // slow: no prompt while the first play takes 5 s; then it plays and the loading note goes.
  {
    const page = await open(browser, 'slow');
    let promptSeen = false;
    const plays = await until(async () => {
      if ((await ui(page)).prompt) promptSeen = true;
      return frameOf(page)?.evaluate(() => window.isPlaying() && window.time() > 1);
    }, 15000);
    check(!!plays, 'slow: the video starts although its first "play" took 5 s');
    check(!promptSeen, 'slow: "Start watching" never shows for a slow start');
    const cleared = await until(async () => !(await ui(page)).loading, 4000);
    check(!!cleared, 'slow: "Loading the video…" goes once the video moves', JSON.stringify(await ui(page)));
    await page.context().close();
  }

  // refuse: the prompt shows (without the loading note), one click plays for good.
  {
    const page = await open(browser, 'refuse');
    const shown = await until(async () => (await ui(page)).prompt, 12000);
    check(!!shown, 'refuse: a real refusal shows "Start watching"');
    await page.waitForTimeout(2000);
    const state = await ui(page);
    check(state.prompt && !state.loading, 'refuse: no "Loading the video…" while the prompt waits for the click', JSON.stringify(state));
    await frameOf(page).evaluate(() => (window.allowPlay = true)); // the click gives the page the browser's permission
    await page.locator('#autoplay button').click();
    const plays = await until(() => frameOf(page).evaluate(() => window.isPlaying() && window.time() > 0.5), 8000);
    check(!!plays, 'refuse: one click on "Start watching" plays the video');
    // The room jumps ahead, pauses and plays again: the prompt must not come back.
    await frameOf(page).evaluate(() => window.userSeek(90));
    await page.waitForTimeout(1500);
    await page.keyboard.press('k').catch(() => {});
    let back = false;
    for (let i = 0; i < 20; i++) {
      if ((await ui(page)).prompt) back = true;
      await page.waitForTimeout(250);
    }
    check(!back, 'refuse: later seeks and syncs never bring the prompt back');
    await page.context().close();
  }

  // own: refused, then played in Vimeo's own bar: the prompt goes by itself.
  {
    const page = await open(browser, 'own');
    const shown = await until(async () => (await ui(page)).prompt, 12000);
    check(!!shown, 'own: the prompt shows after a refusal');
    await frameOf(page).evaluate(() => window.userPlay());
    const gone = await until(async () => !(await ui(page)).prompt, 4000);
    check(!!gone, 'own: a play from Vimeo’s own bar takes the prompt away');
    await page.context().close();
  }

  // 🐞 Test Lab: player.autoplay reads the state; "block" shows the prompt (no loading note); one click plays again.
  {
    const page = await open(browser, 'slow', true);
    await until(() => frameOf(page)?.evaluate(() => window.isPlaying() && window.time() > 0.5), 15000);
    const lab = (arg) => page.evaluate((a) => window.__swmLab.run('player.autoplay', a), arg).then((line) => JSON.parse(String(line.text).replace(/^▶ /, '')));
    const read = await lab();
    check(read.kind === 'vimeo' && read.prompt === false && read.engineBlocked === false && read.paused === false, 'lab: player.autoplay reads a playing Vimeo video without a prompt', JSON.stringify(read));
    const blocked = await lab('block');
    await page.waitForTimeout(2500);
    const after = await lab();
    const shown = await ui(page);
    check(blocked.blocked === true && after.prompt && after.engineBlocked && shown.prompt && !shown.loading, 'lab: "block" shows "Start watching" without the loading note', JSON.stringify({ blocked, after, shown }));
    await page.locator('#autoplay button').click();
    const again = await until(async () => {
      const r = await lab();
      return !r.prompt && !r.engineBlocked && r.paused === false ? r : null;
    }, 8000);
    check(!!again, 'lab: one click after "block" plays again and the prompt goes', JSON.stringify(await lab()));
    await page.context().close();
  }

  await browser.close();
  console.log(failed ? `\n✗ ${failed} checks failed` : '\n✓ Vimeo autoplay harness passed');
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
