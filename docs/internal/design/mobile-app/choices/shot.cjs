// Looks at the built page: NODE_PATH=<playwright> node shot.cjs <outdir> [demo-or-question ids ...] [--w=1366] [--clicks]
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const [out, ...rest] = process.argv.slice(2);
const flag = (n, d) => (rest.find((a) => a.startsWith(`--${n}=`)) || `--${n}=${d}`).split('=')[1];
const ids = rest.filter((a) => !a.startsWith('--'));
const dist = path.resolve(process.env.DIST || path.join(__dirname, 'dist'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.woff2': 'font/woff2', '.png': 'image/png', '.jpg': 'image/jpeg' };
const server = http.createServer((req, res) => {
  const file = path.join(dist, decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
  if (!file.startsWith(dist) || !fs.existsSync(file)) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' }).end(fs.readFileSync(file));
}).listen(0, '127.0.0.1', async () => {
  const browser = await chromium.launch({ args: ['--mute-audio'] });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: +flag('w', 1366), height: +flag('h', 900) }, deviceScaleFactor: +flag('dpr', 1) });
    page.setDefaultTimeout(6000); page.on('pageerror', (e) => errors.push(`page: ${e.message}`)); page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text()}`));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.addStyleTag({ content: '.q-top{position:static!important}' }); await page.waitForTimeout(700);
    fs.mkdirSync(out, { recursive: true });
    const asked = new Set(); page.on('request', (r) => asked.add(new URL(r.url()).pathname));
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (wide > 0) errors.push(`page scrolls sideways by ${wide}`);
    if (!ids.length) await page.screenshot({ path: path.join(out, 'top.png') });
    for (const id of ids) {
      const item = page.locator(`#q-${id}`);
      await item.scrollIntoViewIfNeeded(); await page.waitForTimeout(+flag('wait', 900));
      await item.screenshot({ path: path.join(out, `${id}.png`) });
    }
    if (process.env.ASKED) fs.writeFileSync(process.env.ASKED, [...asked].join('\n'));
    console.log('questions', await page.locator('.q-item').count());
  } catch (error) { errors.push(String(error.message).split('\n')[0]); } finally { await browser.close(); server.close(); }
  console.log(errors.length ? errors.join('\n') : 'no errors');
  process.exitCode = errors.length ? 1 : 0;
});
