// Renders the recap-photo SVGs to JPEG (via PNG and ImageMagick `convert`) with the site's own fonts (Bricolage = Sidelit Title, Figtree = Sidelit Body,
// Fraunces = the keepsake's italic line). Run from the repo root after make.mjs:
//   node docs/internal/design/recap-photo/render.cjs
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const HERE = __dirname;
const FONTS = path.join(HERE, '../../../../apps/web/public/fonts');
const face = (fam, file, w) => `@font-face{font-family:'${fam}';src:url('file://${FONTS}/${file}') format('woff2');font-weight:${w};}`;
const css = [
  face('Sidelit Title', 'bricolage-grotesque-latin.woff2', '200 800'), face('Sidelit Title', 'bricolage-grotesque-latin-ext.woff2', '200 800'),
  face('Sidelit Body', 'figtree-latin.woff2', '300 900'), face('Sidelit Body', 'figtree-latin-ext.woff2', '300 900'),
  face('Sidelit Serif', 'fraunces-latin.woff2', '100 900'), face('Sidelit Serif', 'fraunces-latin-ext.woff2', '100 900'),
].join('') + 'body{margin:0}svg{display:block}';
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });
  for (const f of fs.readdirSync(HERE).filter((f) => f.endsWith('.svg'))) {
    const svg = fs.readFileSync(path.join(HERE, f), 'utf8');
    const [, w, h] = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
    await page.setViewportSize({ width: Math.ceil(+w), height: Math.ceil(+h) });
    await page.setContent(`<style>${css}</style>${svg}`, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(HERE, f.replace('.svg', '.png')) });
    require('child_process').execFileSync('convert', [path.join(HERE, f.replace('.svg', '.png')), '-strip', '-quality', '86', '-sampling-factor', '4:4:4', path.join(HERE, f.replace('.svg', '.jpg'))]);
    fs.unlinkSync(path.join(HERE, f.replace('.svg', '.png')));
  }
  await browser.close();
})();
