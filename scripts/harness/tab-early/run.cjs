// A tab picked before the room's first answer stays picked (CI's shorts-tidy lost its Queue tab to the first-tab
// choice on a busy runner). The room's messages are held 400 ms each way, like a slow connection.
//   npm run build && (cd apps/server && npx wrangler dev --port 8787)
//   NODE_PATH=$(npm root -g) node scripts/harness/tab-early/run.cjs [http://localhost:8787]
const { chromium } = require('playwright');

const SITE = process.argv[2] || 'http://localhost:8787';
let fails = 0;
const check = (ok, label, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${extra ? ` → ${extra}` : ''}`);
  if (!ok) fails++;
};

(async () => {
  const browser = await chromium.launch();
  for (const [tab, shows] of [['queue', '#feed-open-shorts'], ['people', '[data-panel="people"]']]) {
    const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
    await ctx.addInitScript(() => {
      try {
        localStorage.setItem('tipsSeen', '1');
      } catch {}
    });
    await ctx.routeWebSocket(/\/ws$/, (ws) => {
      const server = ws.connectToServer();
      server.onMessage((m) => setTimeout(() => ws.send(m), 400));
      ws.onMessage((m) => setTimeout(() => server.send(m), 400));
    });
    const page = await ctx.newPage();
    await page.goto(`${SITE}/r/te${Math.random().toString(36).slice(2, 8)}`);
    await page.fill('#name', 'Alex');
    await page.click('#name-form button.primary');
    await page.waitForSelector('#chat-input', { state: 'attached' });
    await page.click(`.tab[data-tab="${tab}"]`);
    await page.waitForSelector('.room');
    await page.waitForTimeout(2000);
    check(await page.isVisible(shows), `${tab} picked before the room answered stays open`);
    await ctx.close();
  }
  await browser.close();
  console.log(fails ? `${fails} FAILED` : 'all ok');
  process.exit(fails ? 1 : 0);
})();
