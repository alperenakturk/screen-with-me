// FR3 design shots: serves the repo root (and /fonts from apps/web/public/fonts), opens mock.html for each direction,
// size and group, checks the card fits without scrolling, and writes JPEGs to docs/internal/design/fr3/shots/.
// Run from the repo root: node docs/internal/design/fr3/shots.cjs   (Playwright + Chromium are preinstalled in cloud
// sessions; elsewhere set NODE_PATH to a global playwright).
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, devices } = require('playwright');

const root = path.resolve(__dirname, '../../../..');
const out = path.join(__dirname, 'shots');
fs.mkdirSync(out, { recursive: true });
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.startsWith('/fonts/') || p.startsWith('/themes/')) p = `/apps/web/public${p}`;
  const file = path.join(root, p);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' }).end(fs.readFileSync(file));
});

const VIEWS = {
  1366: { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 2 },
  phone: { ...devices['iPhone 13'] },
  se: { ...devices['iPhone SE'] },
  1920: { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 },
};

// [name, query, view]: the main set (2 and 4 people, TR, 1366 + phone), then checks (8 people, same score, small phone,
// 1920, English, Balcony / Neon themes) and the story strip.
const SHOTS = [];
for (const dir of ['A', 'B', 'C']) {
  for (const n of ['2', '4']) for (const v of ['1366', 'phone']) SHOTS.push([`${dir.toLowerCase()}-${n}p-${v}`, `dir=${dir}&n=${n}`, v]);
  SHOTS.push([`${dir.toLowerCase()}-8p-1366`, `dir=${dir}&n=8`, '1366']);
  SHOTS.push([`${dir.toLowerCase()}-8p-phone`, `dir=${dir}&n=8`, 'phone']);
  SHOTS.push([`${dir.toLowerCase()}-8p-se`, `dir=${dir}&n=8`, 'se']);
  SHOTS.push([`${dir.toLowerCase()}-same-1366`, `dir=${dir}&n=same`, '1366']);
  SHOTS.push([`${dir.toLowerCase()}-4p-1920-en`, `dir=${dir}&n=4&lang=en`, '1920']);
  SHOTS.push([`${dir.toLowerCase()}-4p-balcony`, `dir=${dir}&n=4&theme=matinee`, '1366']);
  SHOTS.push([`${dir.toLowerCase()}-4p-neon-phone`, `dir=${dir}&n=4&theme=neon`, 'phone']);
}
for (const step of [1, 3, 4, 5]) SHOTS.push([`c-4p-step${step}-phone`, `dir=C&n=4&step=${step}`, 'phone']);
SHOTS.push(['c-4p-steps', 'dir=C&n=4&strip=1', 'strip']);

(async () => {
  await new Promise((ok) => server.listen(0, ok));
  const base = `http://127.0.0.1:${server.address().port}/docs/internal/design/fr3/mock.html`;
  const browser = await chromium.launch();
  const problems = [];
  for (const [name, query, view] of SHOTS) {
    const opts = view === 'strip' ? { viewport: { width: 2300, height: 700 }, deviceScaleFactor: 1 } : VIEWS[view];
    const context = await browser.newContext(opts);
    const page = await context.newPage();
    await page.goto(`${base}?${query}`);
    await page.evaluate(() => document.fonts.ready);
    const fit = await page.evaluate(() => [...document.querySelectorAll('.fr3')].map((card) => {
      const r = card.getBoundingClientRect();
      const wide = [...card.querySelectorAll('*')].filter((e) => {
        const b = e.getBoundingClientRect();
        return b.width > 0 && (b.right > r.right + 1 || b.left < r.left - 1);
      }).length;
      return { scroll: card.scrollHeight > card.clientHeight + 1, offscreen: r.top < 0 || r.bottom > innerHeight, wide, h: Math.round(r.height) };
    }));
    for (const f of fit) if (f.scroll || f.offscreen || f.wide) problems.push(`${name}: ${JSON.stringify(f)}`);
    await page.screenshot({ path: path.join(out, `${name}.jpg`), type: 'jpeg', quality: 82 });
    console.log(name, JSON.stringify(fit));
    await context.close();
  }
  await browser.close();
  server.close();
  if (problems.length) {
    console.error(`\nDoes not fit:\n${problems.join('\n')}`);
    process.exitCode = 1;
  }
})();
