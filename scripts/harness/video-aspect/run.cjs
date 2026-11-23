// Card SRC3-fix1 part 3 (owner: "the box takes the video's ratio"): on a computer the video's box narrows to a picture
// that is not 16:9 and stays centred in its card, with the rail on its right edge; 16:9 keeps today's box; cinema mode
// sizes its box from the ratio too; a phone keeps its layout; nothing scrolls; the Test Lab's `player.autoplay` reports
// it. Vimeo's embed is replaced by a fake that answers `getVideoWidth` / `getVideoHeight` like player.js.
//
//   npm run dev, then: node scripts/harness/video-aspect/run.cjs [site]
const { chromium, devices } = require('playwright');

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

const fake = (w, h) => `<!doctype html><html><body style="margin:0;background:#123">
<script>
  const wanted = [];
  let t = 0, playing = false;
  const out = (o) => parent.postMessage(JSON.stringify(o), '*');
  addEventListener('message', (e) => {
    const d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data || {};
    if (d.method === 'addEventListener') { wanted.push(d.value); return; }
    if (d.method === 'ping') out({ method: 'ping' });
    if (d.method === 'getDuration') out({ method: 'getDuration', value: 300 });
    if (d.method === 'getVideoWidth') out({ method: 'getVideoWidth', value: ${w} });
    if (d.method === 'getVideoHeight') out({ method: 'getVideoHeight', value: ${h} });
    if (d.method === 'play') { playing = true; if (wanted.includes('play')) out({ event: 'play', data: { seconds: t, duration: 300 } }); }
    if (d.method === 'pause') { playing = false; if (wanted.includes('pause')) out({ event: 'pause', data: { seconds: t, duration: 300 } }); }
  });
  setInterval(() => { if (playing) { t += 0.25; if (wanted.includes('timeupdate')) out({ event: 'timeupdate', data: { seconds: t, duration: 300 } }); } }, 250);
</script></body></html>`;

async function open(browser, contextOptions, w, h) {
  const ctx = await browser.newContext(contextOptions);
  const page = await ctx.newPage();
  await page.route('https://player.vimeo.com/video/**', (r) => r.fulfill({ contentType: 'text/html', body: fake(w, h) }));
  await page.goto(`${SITE}/?debug=1`);
  await page.waitForSelector('.debug-fab', { timeout: 15000 }).catch(() => {});
  await page.evaluate(() => {
    localStorage.setItem('name', 'Alex');
    localStorage.setItem('avatar', 'wizard');
    localStorage.setItem('opt:autoInvite', '0');
    localStorage.setItem('tipsSeen', '1');
    localStorage.setItem('lang', 'en');
  });
  await page.goto(`${SITE}/r/ar${Math.random().toString(36).slice(2, 8)}#back`);
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    const i = document.getElementById('media-input');
    i.value = 'https://vimeo.com/123456789';
    i.form.querySelector('button[value=load]').click();
  });
  return page;
}

const measure = (page) =>
  page.evaluate(() => {
    const rect = (s) => {
      const r = document.querySelector(s)?.getBoundingClientRect();
      return r ? { x: r.x, w: r.width, h: r.height } : null;
    };
    const theater = document.getElementById('theater');
    return {
      hasAr: theater.classList.contains('has-ar'),
      wrap: rect('.player-wrap'),
      player: rect('#player'),
      card: rect('#theater'),
      scrolls: document.scrollingElement.scrollHeight > innerHeight + 1,
    };
  });
const lab = (page, id) =>
  until(async () => {
    const line = await page.evaluate((c) => window.__swmLab?.run(c) ?? null, id);
    const text = String(line?.text ?? '').replace(/^▶ /, '');
    return text.startsWith('{') ? JSON.parse(text) : null;
  }, 10000);

(async () => {
  const browser = await chromium.launch();

  for (const [vw, vh] of [
    [1366, 768],
    [1920, 1080],
  ]) {
    for (const [name, w, h] of [
      ['4:3', 640, 480],
      ['9:16', 1080, 1920],
      ['16:9', 1920, 1080],
    ]) {
      const page = await open(browser, { viewport: { width: vw, height: vh } }, w, h);
      const ratio = w / h;
      const ready = await until(async () => {
        const v = await measure(page);
        return v.wrap && v.player && (name === '16:9' || v.hasAr) ? v : null;
      });
      // The rail slides in over 0.22 s (the box grows by it): measure once it has settled.
      await page.waitForTimeout(1200);
      const m = ready && (await measure(page));
      const label = `${vw}: ${name}`;
      if (!m) {
        check(false, `${label}: the room measures`);
        await page.context().close();
        continue;
      }
      if (name === '16:9') {
        check(!m.hasAr, `${label}: a 16:9 video keeps today's box`, JSON.stringify(m));
        check(Math.abs(m.wrap.w - m.card.w) < 40, `${label}: the box spans the card`, JSON.stringify(m));
      } else {
        const got = m.player.w / m.player.h;
        check(Math.abs(got / ratio - 1) < 0.03, `${label}: the picture area takes the video's ratio (${got.toFixed(3)})`, JSON.stringify(m));
        const cardMid = m.card.x + m.card.w / 2;
        const wrapMid = m.wrap.x + m.wrap.w / 2;
        check(Math.abs(cardMid - wrapMid) < 4, `${label}: the narrower box is centred in its card`, JSON.stringify(m));
      }
      check(!m.scrolls, `${label}: the page does not scroll`);
      if (name === '9:16' && vw === 1366) {
        // A table in the video's place gets the full box back (a game is not squeezed into a 9:16 strip).
        await page.evaluate(() => window.__swmLab?.run('games.open.xox'));
        const game = await until(async () => {
          const v = await measure(page);
          return Math.abs(v.wrap.w - v.card.w) < 40 ? v : null;
        }, 6000);
        check(!!game, `${label}: a game in the video's place gets the full box`, JSON.stringify(await measure(page)));
      }
      if (name === '4:3' && vw === 1366) {
        const report = await lab(page, 'player.autoplay');
        check(report && Math.abs(report.picture - ratio) < 0.01 && Math.abs(report.boxRatio - ratio) < 0.01, `${label}: Test Lab player.autoplay reports the picture and the box`, JSON.stringify(report));
        // Cinema mode: the box's ratio follows the picture too.
        await page.locator('body').click({ position: { x: vw - 200, y: 30 } }).catch(() => {});
        await page.keyboard.press('t');
        const cinema = await until(async () => {
          const v = await measure(page);
          const on = await page.evaluate(() => document.documentElement.classList.contains('cinema-on'));
          return on ? v : null;
        }, 4000);
        if (cinema) {
          await page.waitForTimeout(600);
          const c = await measure(page);
          const got = c.player.w / c.player.h;
          check(Math.abs(got / ratio - 1) < 0.03, `${label}: cinema mode's picture area takes the ratio (${got.toFixed(3)})`, JSON.stringify(c));
        } else check(false, `${label}: cinema mode opens with T`);
      }
      await page.context().close();
    }
  }

  // A phone keeps its layout: the box spans the screen whatever the picture.
  {
    const page = await open(browser, devices['iPhone 13'], 640, 480);
    await page.waitForTimeout(4000);
    const m = await measure(page);
    check(m.wrap && Math.abs(m.wrap.w - 390) < 40, 'phone: the video box keeps the full width', JSON.stringify(m));
    await page.context().close();
  }

  await browser.close();
  console.log(failed ? `\n✗ ${failed} checks failed` : '\n✓ Video aspect harness passed');
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
