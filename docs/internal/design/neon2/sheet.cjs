// NEON2: two review sheets from the shots and the art. headphones.png = Stub's Neon costume before / after the refit (and
// the after in each option's colours); compare.png = today and the three options, home and room side by side.
//   NODE_PATH=$(npm root -g) node docs/internal/design/neon2/sheet.cjs   (after make.mjs and shoot.cjs)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const D = __dirname;
const uri = (f, type) => `data:${type};base64,${fs.readFileSync(f).toString('base64')}`;
const before = execFileSync('git', ['show', 'origin/main:docs/internal/design/mascot-3/costumes/neon.svg'], { cwd: D, encoding: 'utf8' });
const fig = (src, cap, w) => `<figure><img src="${src}" width="${w}"><figcaption>${cap}</figcaption></figure>`;
const style = '<style>body{margin:0;padding:24px;background:#07060f;color:#d9d6ea;font:15px/1.4 system-ui,sans-serif}h2{margin:0 0 12px;font-size:18px;color:#fff}.row{display:flex;gap:18px;flex-wrap:wrap;align-items:flex-start;margin-bottom:22px}figure{margin:0}figcaption{margin-top:6px;color:#aaa6c4}img{display:block;border-radius:10px}</style>';
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1320, height: 400 }, deviceScaleFactor: 1 });
  await p.setContent(`${style}<h2>Stub's Neon headphones: before → after (NEON2)</h2><p>Before: the band arcs over the ticket\'s face, the cups hang on the side notches, the raised arm runs through a cup. After: the band rests flat on the top edge, the cups sit on the upper corners, the left hand holds the cup.</p><div class="row" style="background:#0c0a1c;padding:12px;border-radius:12px">${fig(`data:image/svg+xml;base64,${Buffer.from(before).toString('base64')}`, 'before (today)', 300)}${['a', 'b', 'c'].map((o) => fig(uri(path.join(D, 'options', `${o}-maskot.svg`), 'image/svg+xml'), `after · option ${o.toUpperCase()}`, 300)).join('')}</div>`);
  await p.screenshot({ path: path.join(D, 'shots', 'headphones.png'), fullPage: true });
  await p.setViewportSize({ width: 1440, height: 400 });
  const names = { now: 'Today (brick wall, coral + amber)', a: 'A · Night City (magenta + cyan, violet night skyline)', b: 'B · Signal Yellow (yellow + cyan on true black, bent tubes)', c: 'C · Rain Street (ice cyan + pink, wet-street reflections, rain)' };
  await p.setContent(`${style}${Object.entries(names).map(([o, n]) => `<h2>${n}</h2><div class="row">${fig(uri(path.join(D, 'shots', `${o}-home.png`), 'image/png'), 'home', 683)}${fig(uri(path.join(D, 'shots', `${o}-room.png`), 'image/png'), 'room (empty)', 683)}</div>`).join('')}`);
  await p.screenshot({ path: path.join(D, 'shots', 'compare.png'), fullPage: true });
  await b.close();
})();
