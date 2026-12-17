// Card VOL1 (owner, 17 Dec 2026: "do it as Discord does"): on a phone, tapping someone in voice in the People sheet
// opens their menu with their own volume and "Mute for me". Alex (a phone) and Sam (a computer) join voice; Alex taps
// the faces (the People sheet), then Sam's name: the menu opens with the volume, the slider changes how loud Sam
// plays at Alex (Test Lab `voice.volumes`), and the iPhone path (`gain on`: Web Audio, as Safari needs) follows it.
//
//   npm run dev, then: NODE_PATH=$(npm root -g) node scripts/harness/phone-volume/run.cjs [site]
const { chromium, devices } = require('playwright');

const SITE = process.argv[2] || 'http://localhost:5173';
const room = `vol${Math.random().toString(36).slice(2, 7)}`;
let failed = 0;
const check = (ok, label, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${detail === undefined ? '' : ` → ${JSON.stringify(detail)}`}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (fn, ms = 10000) => {
  for (let i = 0; i < ms / 200; i++) {
    const v = await fn().catch(() => null);
    if (v) return v;
    await sleep(200);
  }
  return null;
};
const FAKE = ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'];

async function person(browser, name, options) {
  const ctx = await browser.newContext({ ...options, permissions: ['microphone'] });
  await ctx.addInitScript(() => {
    try {
      localStorage.setItem('tipsSeen', '1');
      localStorage.setItem('lang', 'en');
      localStorage.setItem('opt:autoInvite', '0');
    } catch {}
  });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${SITE}/r/${room}?debug=1`);
  await page.fill('#name', name);
  await page.click('#name-form button.primary');
  await page.waitForSelector('.room');
  return { page, errors };
}
/** Join voice by the room's own button; the pre-join check is confirmed. */
async function joinVoice(page) {
  await page.evaluate(async () => {
    document.getElementById('voice-join').click();
    for (let i = 0; i < 30; i++) {
      await new Promise((r) => setTimeout(r, 150));
      const d = document.querySelector('.confirm-dialog');
      if (!d) {
        if (i > 10) break;
        continue;
      }
      d.querySelector('.btn.primary').click();
    }
  });
  return until(() => page.evaluate(() => !document.getElementById('voice-on').hidden), 15000);
}
const volumes = async (page, arg) => JSON.parse((await page.evaluate(async (arg) => (await window.__swmLab.run('voice.volumes', arg)).text, arg)).replace(/^\S+\s/, ''));
const samAt = async (page, arg) => (await volumes(page, arg)).voices.find((v) => v.who === 'Sam');
/** The People sheet's rows that open a person's menu. */
const openRows = (page) => page.evaluate(() => [...document.querySelectorAll('#members li.ph-person-open .person-name')].map((n) => n.textContent));
async function openPeople(page) {
  await page.locator('#voice-people .together-person').first().click();
  return until(() => page.evaluate(() => document.querySelector('.ph-sheet:not([hidden])')?.dataset.sheet === 'people'), 5000);
}
/** Drag the menu's volume slider to `value` as a finger would (the input event the page listens to). */
const slide = (page, value) =>
  page.evaluate((value) => {
    const range = document.querySelector('.person-pop .person-pop-range');
    range.value = String(value);
    range.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);

(async () => {
  const browser = await chromium.launch({ args: FAKE });
  const alex = await person(browser, 'Alex', { ...devices['Pixel 7'] });
  const sam = await person(browser, 'Sam', { viewport: { width: 1366, height: 768 } });

  // Before voice: the People sheet lists everyone, but nobody's menu opens from it.
  check(!!(await openPeople(alex.page)), 'a face opens the People sheet');
  check((await openRows(alex.page)).length === 0, 'out of voice: no row opens a menu', await openRows(alex.page));
  await alex.page.click('.ph-sheet-close');

  check(!!(await joinVoice(alex.page)) && !!(await joinVoice(sam.page)), 'both joined voice');
  const heard = await until(async () => (await samAt(alex.page))?.muted === false, 15000);
  check(!!heard, "Alex plays Sam's voice");

  check(!!(await openPeople(alex.page)), 'in voice: a face still opens the People sheet');
  const rows = await until(async () => ((await openRows(alex.page)).some((n) => n === 'Sam') ? openRows(alex.page) : null), 5000);
  check(!!rows, "Sam's row opens his menu", rows);
  const label = await alex.page.getAttribute('#members li.ph-person-open[data-id] .person-name-box[role="button"]', 'aria-label').catch(() => null);
  check(!!label && label.includes(': '), 'the tappable name has a name for screen readers', label);

  await alex.page.locator('#members li.ph-person-open .person-name', { hasText: 'Sam' }).click();
  const menu = await until(() => alex.page.evaluate(() => {
    const pop = document.querySelector('.person-pop');
    if (!pop) return null;
    const r = pop.getBoundingClientRect();
    return { name: pop.querySelector('.person-pop-head b')?.textContent, slider: !!pop.querySelector('.person-pop-range'), sheetClosed: !!document.querySelector('.ph-sheet[hidden]'), bottom: Math.round(innerHeight - r.bottom), inside: r.left >= 0 && r.right <= innerWidth + 1 };
  }), 5000);
  check(!!menu && menu.name === 'Sam' && menu.slider, "Sam's menu opens with his volume", menu);
  check(!!menu && menu.sheetClosed && menu.bottom <= 1 && menu.inside, 'the menu is a bottom sheet (the People sheet closed)', menu);
  const mute = await alex.page.evaluate(() => [...document.querySelectorAll('.person-pop .person-pop-item')].map((b) => b.textContent));
  check(mute.some((t) => t.includes('Mute for me')), '"Mute for me" is there too', mute);

  await slide(alex.page, 40);
  let at = await samAt(alex.page);
  check(Math.abs(at.volume - 0.4) < 0.01 && !at.muted && at.route === null, 'the slider turns Sam down (40 %)', at);
  await slide(alex.page, 0);
  at = await samAt(alex.page);
  check(at.muted, 'at 0 % Sam is silent', at);

  // The iPhone path: Safari ignores audio.volume, so the voice plays through Web Audio with its own gain.
  await slide(alex.page, 60);
  at = await samAt(alex.page, 'gain on');
  check(at.route === 0.6 && at.engine === 'running' && at.muted, 'iPhone path: Sam plays through a 60 % gain (his <audio> muted)', at);
  await slide(alex.page, 0);
  at = await samAt(alex.page);
  check(at.route === 0 && at.muted, 'iPhone path: 0 % is silent', at);
  await slide(alex.page, 100);
  at = await samAt(alex.page);
  check(at.route === 1, 'iPhone path: back to full', at);
  at = await samAt(alex.page, 'gain off');
  check(at.route === null && at.volume === 1 && !at.muted, 'gain off: the plain <audio> again', at);
  const remembered = await alex.page.evaluate(() => JSON.parse(localStorage.getItem('voiceSound') ?? '{}'));
  check(Object.entries(remembered).some(([k, v]) => k.startsWith('Sam|') && v.v === 1), 'the volume is remembered in this browser', remembered);

  // A computer keeps its own menu on the faces: no People-sheet rows there.
  const desk = await sam.page.evaluate(() => document.querySelectorAll('#members li.ph-person-open').length);
  check(desk === 0, 'a computer marks no People rows', desk);

  check(alex.errors.length === 0 && sam.errors.length === 0, 'no page errors', [...alex.errors, ...sam.errors]);
  await browser.close();
  console.log(failed ? `\n${failed} check(s) failed` : '\nall checks passed');
  process.exit(failed ? 1 : 0);
})();
