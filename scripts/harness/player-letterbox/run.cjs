// Card SRC3-fix1 part 2 (owner: white bars beside a 4:3 Vimeo video): every player that lives in a frame (Vimeo,
// SoundCloud, TikTok, Twitch) gets a fake embed page that is light and transparent around a narrow picture, like
// Vimeo's own embed (`transparent=1`). The side bars must be dark, never white, and the Test Lab's `player.autoplay`
// must report the frame with a light color scheme (room.css `.slot iframe`).
//
//   npm run dev, then: node scripts/harness/player-letterbox/run.cjs [site]
const { chromium } = require('playwright');
const zlib = require('zlib');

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

// A light page (no color-scheme of its own), transparent around a green picture in the middle half.
const FAKE = `<!doctype html><html><body style="margin:0;background:transparent">
<div style="position:fixed;left:25%;right:25%;top:0;bottom:0;background:#0a0"></div></body></html>`;

const SOURCES = [
  { name: 'Vimeo', link: 'https://vimeo.com/123456789', host: 'https://player.vimeo.com/**' },
  { name: 'SoundCloud', link: 'https://soundcloud.com/sample-artist/sample-track', host: 'https://w.soundcloud.com/**' },
  { name: 'Twitch', link: 'https://www.twitch.tv/videos/1234567890', host: 'https://player.twitch.tv/**' },
];

/** The color of one screen pixel (decodes the 1 × 1 PNG Playwright returns). */
async function pixel(page, x, y) {
  const png = await page.screenshot({ clip: { x, y, width: 1, height: 1 } });
  let at = 8;
  const idat = [];
  let colorType = 6;
  while (at < png.length) {
    const len = png.readUInt32BE(at);
    const type = png.toString('ascii', at + 4, at + 8);
    const data = png.subarray(at + 8, at + 8 + len);
    if (type === 'IHDR') colorType = data[9];
    if (type === 'IDAT') idat.push(data);
    at += 12 + len;
  }
  const raw = zlib.inflateSync(Buffer.concat(idat));
  // raw[0] is the row filter; a single pixel's first row has no left / up neighbour, so the bytes are the color.
  const [r, g, b] = colorType === 2 || colorType === 6 ? [raw[1], raw[2], raw[3]] : [raw[1], raw[1], raw[1]];
  return { r, g, b };
}

(async () => {
  const browser = await chromium.launch();
  for (const source of SOURCES) {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 800 } });
    const page = await ctx.newPage();
    await page.route(source.host, (r) => r.fulfill({ contentType: 'text/html', body: FAKE }));
    await page.goto(`${SITE}/?debug=1`);
    await page.waitForSelector('.debug-fab', { timeout: 15000 });
    await page.evaluate(() => {
      localStorage.setItem('name', 'Alex');
      localStorage.setItem('avatar', 'wizard');
      localStorage.setItem('opt:autoInvite', '0');
      localStorage.setItem('tipsSeen', '1');
      localStorage.setItem('lang', 'en');
    });
    await page.goto(`${SITE}/r/lb${Math.random().toString(36).slice(2, 7)}#back`);
    // CI5: in the room (its first welcome), not a fixed 1.5 s.
    await page.waitForFunction(() => document.documentElement.dataset.swmJoined === '1' && !!document.getElementById('media-input'), null, { timeout: 20000 });
    await page.evaluate((link) => {
      const i = document.getElementById('media-input');
      i.value = link;
      i.form.querySelector('button[value=load]').click();
    }, source.link);
    const box = await until(async () => {
      const b = await page.locator('#player .slot iframe').first().boundingBox();
      return b && b.width > 100 ? b : null;
    });
    if (!box) {
      check(false, `${source.name}: its player frame opens`);
      await ctx.close();
      continue;
    }
    // CI5 (flake: "Twitch: the picture shows" failed on main 7267f53 and #682, passed on retry): one look 1.2 s after the
    // frame appeared could land while the embed was still painting or a passing layer covered the middle. Look until
    // the picture is there (up to 10 s); the check reports the last look.
    const isPicture = (c) => c.g > 30 && c.g > c.r * 3 && c.g > c.b * 3;
    let middle;
    await until(async () => isPicture((middle = await pixel(page, Math.round(box.x + box.width / 2), Math.round(box.y + box.height / 2)))), 10000);
    const side = await pixel(page, Math.round(box.x + box.width * 0.08), Math.round(box.y + box.height / 2));
    // (The fake never plays, so "Start watching" may dim it: green over red / blue is enough.)
    check(isPicture(middle), `${source.name}: the picture shows`, JSON.stringify(middle));
    check(side.r < 60 && side.g < 60 && side.b < 60, `${source.name}: the side bar beside the picture is dark, not white`, JSON.stringify(side));
    // The command is offered once the player is built (a fake that never says "ready" takes the 8 s fallback).
    const lab = await until(async () => {
      const line = await page.evaluate(() => window.__swmLab?.run('player.autoplay') ?? null);
      const text = String(line?.text ?? '').replace(/^▶ /, '');
      return text.startsWith('{') ? JSON.parse(text) : null;
    }, 15000);
    check(lab?.frame?.scheme === 'light' && !!lab.frame.host, `${source.name}: Test Lab player.autoplay reports the frame with a light scheme`, JSON.stringify(lab));
    await ctx.close();
  }
  await browser.close();
  console.log(failed ? `\n✗ ${failed} checks failed` : '\n✓ Player letterbox harness passed');
  process.exit(failed ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
