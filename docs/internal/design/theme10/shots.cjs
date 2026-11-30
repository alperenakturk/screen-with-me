// THEME10 (Design, 30 Nov 2026): the same screens for every light-theme direction, at 1920 × 1080 and on a phone, in
// the Matinee slot with a direction's stylesheet injected for the shot only (nothing in the product changes).
//   npm run build ; (cd apps/server && npx wrangler dev --var SWM_LOCAL_UNPACED:1 --var SWM_LAB_SERVER:1)
//   a video file at <video url> (ffmpeg testsrc2 → video.webm ; python3 -m http.server 5300)
//   NODE_PATH=$(npm root -g) node docs/internal/design/theme10/shots.cjs <site> <video url> <out dir> <prefix> [direction.css]
const { chromium, devices } = require('playwright');
const fs = require('fs');
const [SITE = 'http://localhost:8787', VIDEO = 'http://localhost:5300/video.webm', OUT = '/tmp/theme10', PREFIX = 'now', CSS] = process.argv.slice(2);
const css = CSS ? fs.readFileSync(CSS, 'utf8') : '';
fs.mkdirSync(OUT, { recursive: true });
const rid = () => `tt${Math.random().toString(36).slice(2, 8)}`;
const settle = (p, ms) => p.waitForTimeout(ms);
async function room(p) {
  await p.goto(`${SITE}/r/${rid()}?debug=1#back`);
  await p.waitForSelector('.room', { timeout: 20000 });
  await p.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 });
  await settle(p, 2500);
  await p.evaluate(() => document.querySelectorAll('.intro, .first-tip, .toast').forEach((e) => e.remove()));
}
const lab = (p, id, arg) => p.evaluate(([id, arg]) => window.__swmLab.run(id, arg).then((l) => l.text), [id, arg]);
const has = (p, id) => p.waitForFunction((id) => window.__swmLab.list().some((c) => c.id === id && c.available !== false), id, { timeout: 20000 }).catch(() => {});
async function play(p) {
  await p.evaluate((v) => { const i = document.querySelector('#media-input'); i.value = v; i.form.requestSubmit(); }, VIDEO);
  await settle(p, 3500);
}
async function chat(p) {
  for (const line of ['Popcorn is ready 🍿', 'Starting in 3… 2… 1…']) {
    await p.evaluate((t) => { const i = document.querySelector('#chat-input'); if (!i) return; i.value = t; i.form.requestSubmit(); }, line);
    await settle(p, 400);
  }
}
async function hall(p) { await p.evaluate(() => (document.querySelector('#more-game') || document.querySelector('#dock-game') || document.querySelector('#ph-games-open'))?.click()); await settle(p, 1500); }
async function quizEnd(p) {
  await has(p, 'games.open.quiz');
  await lab(p, 'games.open.quiz');
  await has(p, 'games.friend');
  await p.waitForFunction(() => window.__swmLab.list().find((c) => c.id === 'games.friend')?.available === true, null, { timeout: 20000 }).catch(() => {});
  await lab(p, 'games.friend');
  await p.waitForFunction(() => {
    if (document.querySelector('#game-stage .quiz-page')?.dataset.phase === 'question') return true;
    document.querySelector('#game-stage .lobby-setup .btn.primary:not(:disabled)')?.click();
    return false;
  }, null, { timeout: 15000, polling: 400 }).catch(() => {});
  await has(p, 'quiz.result');
  await lab(p, 'quiz.result', '1240-980');
  await settle(p, 1500);
}
const DESK = [
  ['home', async (p) => { await p.goto(SITE + '/'); await settle(p, 2000); }],
  ['room', async (p) => { await room(p); await play(p); await chat(p); await p.mouse.move(1500, 300); await settle(p, 600); }],
  ['dialog', async (p) => { await room(p); await p.click('#invite-btn'); await settle(p, 900); }],
  ['hall', async (p) => { await room(p); await hall(p); }],
  ['quiz-end', async (p) => { await room(p); await quizEnd(p); }],
  ['settings', async (p) => { await room(p); await p.click('#settings-open'); await settle(p, 900); }],
];
const PHONE = [['phone-room', async (p) => { await room(p); await play(p); await chat(p); }]];
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const run = async (name, opts, prep) => {
    const ctx = await b.newContext(opts);
    await ctx.addInitScript(() => {
      for (const [k, v] of Object.entries({ lang: 'en', theme: 'matinee', name: 'Alex', avatar: 'wizard', tipsSeen: '1', 'opt:autoInvite': '0', 'quiz:howSeen': '1' })) localStorage.setItem(k, v);
    });
    if (css) await ctx.addInitScript((c) => { const add = () => { const s = document.createElement('style'); s.id = 'theme10'; s.textContent = c; document.head.append(s); }; document.head ? add() : document.addEventListener('DOMContentLoaded', add); }, css);
    const p = await ctx.newPage();
    try { await prep(p); await p.screenshot({ path: `${OUT}/${PREFIX}-${name}.png` }); console.log('✓', PREFIX, name); }
    catch (e) { console.log('ERR', PREFIX, name, e.message.split('\n')[0]); }
    await ctx.close();
  };
  const only = process.env.ONLY?.split(',');
  for (const [n, prep] of DESK) if (!only || only.includes(n)) await run(n, { viewport: { width: 1920, height: 1080 } }, prep);
  for (const [n, prep] of PHONE) if (!only || only.includes(n)) await run(n, { ...devices['iPhone 13'] }, prep);
  await b.close();
})();
