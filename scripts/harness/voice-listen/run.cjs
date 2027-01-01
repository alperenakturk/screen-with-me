// Card VOICE-LISTEN: in voice without a microphone. Kim's computer has none: the window before joining says so and its
// button joins to listen; Kim hears Alex, a reload brings Kim back the same way, and the microphone button asks for one
// again (none: it says so and Kim stays; plugged in: Alex hears Kim). Sam has a microphone and ticks "Just listen": it is
// never opened for the friends. Robin skips the window ("don't ask again") and gets it once, because a microphone is missing.
//
//   built site on wrangler dev:  node scripts/harness/voice-listen/run.cjs http://localhost:8787 [out dir]
const { chromium } = require('playwright');

const SITE = process.argv[2] || 'http://localhost:8787';
const OUT = process.argv[3];
let fails = 0;
const check = (ok, label, extra) => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && extra !== undefined ? ` → ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : ''}`);
  if (!ok) fails++;
};
const until = async (fn, ms = 10000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const v = await Promise.resolve().then(fn).catch(() => null);
    if (v) return v;
    await new Promise((r) => setTimeout(r, 150));
  }
  return null;
};

/** `mic`: does this computer have one? The page can plug it in later (`window.__mic = true`). */
async function person(browser, room, name, { mic = true, skip = false, lang = 'en' } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, permissions: ['microphone', 'camera'] });
  await ctx.addInitScript(({ mic, skip, lang }) => {
    if (!sessionStorage.getItem('seeded')) {
      sessionStorage.setItem('seeded', '1');
      Object.assign(localStorage, { lang, tipsSeen: '1', 'opt:autoInvite': '0', 'opt:ipNotice:voice': '1', ...(skip ? { 'opt:voiceCheck': 'skip' } : {}) });
    }
    window.__mic = mic;
    /** Microphone tracks given out on this page. */
    window.__opened = [];
    const real = MediaDevices.prototype.getUserMedia;
    MediaDevices.prototype.getUserMedia = async function (c) {
      if (c?.audio && !window.__mic) throw new DOMException('Requested device not found', 'NotFoundError');
      const stream = await real.call(this, c);
      window.__opened.push(...stream.getAudioTracks());
      return stream;
    };
    const list = MediaDevices.prototype.enumerateDevices;
    MediaDevices.prototype.enumerateDevices = async function () {
      return (await list.call(this)).filter((d) => window.__mic || d.kind !== 'audioinput');
    };
  }, { mic, skip, lang });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => check(false, `[${name}] no page error`, e.message));
  await page.goto(`${SITE}/r/${room}`);
  await page.fill('#name', name);
  await page.click('#name-form button.primary');
  await page.waitForSelector('.room');
  await until(() => page.evaluate(() => !document.getElementById('voice-card').hidden));
  return page;
}
const click = (page, id) => page.evaluate((id) => document.getElementById(id).click(), id);
/** The window before voice as a person reads it. */
const asks = (page) => page.evaluate(() => {
  const c = document.querySelector('.voice-check');
  if (!c) return null;
  const seen = (e) => !!e && e.offsetParent !== null;
  return {
    note: [...c.querySelectorAll('p:not(.voice-check-intro)')].filter(seen).map((p) => p.textContent).join(' '),
    yes: document.querySelector('.confirm-dialog [data-confirm=yes]').textContent,
    rows: [...c.querySelectorAll('.voice-check-toggle')].filter(seen).map((l) => `${l.textContent}:${l.querySelector('input').checked}`),
    mics: seen(c.querySelector('.voice-check-row')),
  };
});
const answer = (page) => page.evaluate(() => document.querySelector('.confirm-dialog [data-confirm=yes]').click());
const inVoice = (page) => until(() => page.evaluate(() => !document.getElementById('voice-on').hidden));
/** How loud the friends are on this page: the loudest of two seconds. */
const hears = (page) => page.evaluate(async () => {
  const audios = [...document.querySelectorAll('audio')].filter((a) => a.srcObject?.getAudioTracks().length);
  const ctx = new AudioContext();
  let best = 0;
  for (const a of audios) {
    const an = ctx.createAnalyser();
    ctx.createMediaStreamSource(a.srcObject).connect(an);
    const buf = new Float32Array(an.fftSize);
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 100)); // wait-ok: listens for two seconds
      an.getFloatTimeDomainData(buf);
      best = Math.max(best, Math.sqrt(buf.reduce((s, v) => s + v * v, 0) / buf.length));
    }
  }
  await ctx.close();
  return best;
});
const loud = (page, ms = 15000) => until(async () => (await hears(page)) > 0.005, ms);
/** Who stands in voice on this page, and who of them with a crossed microphone. */
const faces = (page) => page.evaluate(() => [...document.querySelectorAll('#voice-people .together-person')].filter((p) => p.querySelector('.in-voice')).map((p) => `${p.querySelector('.together-name').textContent}${p.querySelector('.voice-muted') ? ':muted' : ''}`).sort().join());
const live = (page) => page.evaluate(() => window.__opened.filter((t) => t.readyState === 'live').length);
const micLabel = (page) => page.evaluate(() => ({ off: document.getElementById('voice-mic').classList.contains('muted-mic'), hint: [...document.querySelectorAll('.hint-bubble')].map((h) => h.textContent).join() }));

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'] });
  const room = `listen${Math.random().toString(36).slice(2, 7)}`;
  const [alex, kim, sam, robin] = [await person(browser, room, 'Alex'), await person(browser, room, 'Kim', { mic: false }), await person(browser, room, 'Sam'), await person(browser, room, 'Robin', { mic: false, skip: true, lang: 'tr' })];
  await click(alex, 'voice-join');
  await until(() => asks(alex));
  const usual = await asks(alex);
  check(usual.yes === 'Join voice' && usual.rows.includes('Just listen, without a microphone:false') && usual.mics, 'with a microphone: the usual window, "Just listen" is there and off', usual);
  await answer(alex);
  await inVoice(alex);

  await click(kim, 'voice-join');
  const none = await until(async () => { const a = await asks(kim); return a?.note && a; });
  check(!!none && /No microphone found/.test(none.note) && /You can still listen/.test(none.note) && none.yes === 'Just listen' && !none.mics && !none.rows.some((r) => /microphone off/.test(r)), 'no microphone: it says so, and its button joins to listen', none ?? (await asks(kim)));
  if (OUT) await kim.screenshot({ path: `${OUT}/listen-none.png` });
  await answer(kim);
  check(!!(await inVoice(kim)) && !!(await loud(kim)), 'Kim is in voice and hears Alex');
  check(!!(await until(async () => (await faces(alex)) === 'Kim:muted,You')), 'Alex sees Kim in voice with a crossed microphone', await faces(alex));

  await click(kim, 'voice-mic');
  const still = await until(async () => { const m = await micLabel(kim); return /No microphone found/.test(m.hint) && m; }, 5000);
  check(!!still?.off && !!(await inVoice(kim)), 'the microphone button with none there says so, and Kim stays', still ?? (await micLabel(kim)));

  await kim.reload();
  check(!!(await inVoice(kim)) && !!(await loud(kim)), 'after a reload Kim listens again, without a question');

  await kim.evaluate(() => { window.__mic = true; });
  await click(kim, 'voice-mic');
  check(!!(await until(async () => !(await micLabel(kim)).off)) && !!(await until(async () => (await faces(alex)) === 'Kim,You')), 'a microphone is plugged in: the button turns it on, Alex sees it', await faces(alex));
  check(!!(await loud(alex)), 'and Alex hears Kim');

  await click(sam, 'voice-join');
  await until(() => asks(sam));
  await sam.evaluate(() => [...document.querySelectorAll('.voice-check-toggle')].find((l) => l.textContent.startsWith('Just listen')).querySelector('input').click());
  const chosen = await until(async () => { const a = await asks(sam); return a.yes === 'Just listen' && a; }, 3000);
  check(!!chosen && !chosen.mics && (await live(sam)) === 0, '"Just listen" ticked: the microphone is let go at once', chosen ?? (await asks(sam)));
  const intro = (page) => page.evaluate(() => document.querySelector('.confirm-dialog')?.innerText ?? '');
  check(!/your voice comes through/.test(await intro(sam)), 'and nothing asks about my voice any more', await intro(sam));
  if (OUT) await sam.screenshot({ path: `${OUT}/listen-chosen.png` });
  await answer(sam);
  check(!!(await inVoice(sam)) && !!(await loud(sam)) && (await live(sam)) === 0, 'Sam hears the others, no microphone is open');
  check(await sam.evaluate(() => document.getElementById('voice-hint').hidden), 'no word about headphones to somebody without a microphone');

  await click(robin, 'voice-join');
  const shown = await until(async () => { const a = await asks(robin); return a?.note && a; });
  check(!!shown && shown.yes === 'Sadece dinle', '"don’t ask again" and no microphone: it asks after all (Turkish)', shown ?? (await asks(robin)));
  await robin.evaluate(() => { window.__mic = true; navigator.mediaDevices.dispatchEvent(new Event('devicechange')); });
  const plugged = await until(async () => { const a = await asks(robin); return a?.yes === 'Sese katıl' && a; }, 5000);
  check(!!plugged?.mics && !plugged.note, 'a microphone plugged in while it asks: the usual window', plugged ?? (await asks(robin)));
  await answer(robin);
  check(!!(await inVoice(robin)) && !!(await loud(robin)), 'Robin hears the others');

  await browser.close();
  console.log(fails ? `\n✗ ${fails} failed` : '\n✓ Voice works without a microphone');
  process.exit(fails ? 1 : 0);
})();
