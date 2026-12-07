// Card STREAM-CARD (owner's pick A, 6 Dec 2026; was R23): while someone streams, the stream has a row of its own under the
// voice buttons ("LIVE Sam · Screen · 👁 1/4", then Watch, or the stream's volume + Stop watching, or for the streamer
// the quality + End stream). R23 kept the chat's height; option A undoes that on purpose, only while a stream is on: the
// chat's new height is printed, and it may shrink by at most the card's own height. Checks, at 1366 × 768, 1920 × 1080
// and a phone (390 × 844), for the streamer (Alex, the host) and a viewer (Sam): the card shows, sits under the voice
// row inside the Together card (computer) and nothing of it is cut; Sam watches, sees the volume, and the slider and
// mute change `#live-video`'s volume / mute (remembered); the host's ⋯ holds "Stop stream for everyone" when Sam streams.
//
//   npm run build && (cd apps/server && npx wrangler dev --port 8787)
//   NODE_PATH=$(npm root -g) node scripts/harness/live-card/run.cjs [site] [out-folder]
const { chromium, devices } = require('playwright');

const SITE = process.argv[2] || 'http://localhost:8787';
const OUT = process.argv[3] || require('os').tmpdir();
let failed = 0;
const check = (ok, label, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${detail === undefined ? '' : ` → ${JSON.stringify(detail)}`}`);
};

(async () => {
  const browser = await chromium.launch({
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--auto-select-desktop-capture-source=Entire screen', '--autoplay-policy=no-user-gesture-required'],
  });
  const sizes = [
    ['1366', { viewport: { width: 1366, height: 768 } }],
    ['1920', { viewport: { width: 1920, height: 1080 } }],
    ['phone', { ...devices['iPhone 13'], defaultBrowserType: undefined }],
  ];
  for (const [label, options] of sizes) {
    const phone = label === 'phone';
    const room = `live${Math.random().toString(36).slice(2, 7)}`;
    const enter = async (name, ctxOptions) => {
      const ctx = await browser.newContext(ctxOptions);
      await ctx.addInitScript(() => {
        localStorage.setItem('tipsSeen', '1');
        localStorage.setItem('lang', 'en');
        localStorage.setItem('opt:autoInvite', '0');
        // A shared tab with sound: the fake screen plus the fake microphone's beep as the tab's audio.
        const md = navigator.mediaDevices;
        const real = md.getDisplayMedia.bind(md);
        md.getDisplayMedia = async (c) => {
          const screen = await real({ video: c?.video ?? true });
          const mic = await md.getUserMedia({ audio: true });
          return new MediaStream([...screen.getVideoTracks(), ...mic.getAudioTracks()]);
        };
      });
      const page = await ctx.newPage();
      await page.goto(`${SITE}/r/${room}`);
      await page.waitForSelector('#join-avatar img');
      await page.fill('#name', name);
      await page.click('#name-form button.primary');
      await page.waitForSelector('.room');
      await page.waitForFunction(() => !!document.getElementById('stream-card'), null, { timeout: 15000 });
      return page;
    };
    // The streamer is always on a computer (a phone can't share a screen); the viewer is at the size under test.
    const alex = await enter('Alex', phone ? { viewport: { width: 1366, height: 768 } } : options);
    const sam = await enter('Sam', options);
    const measure = (page) =>
      page.evaluate(() => {
        const r = (e) => e && e.getBoundingClientRect();
        const card = document.getElementById('stream-card');
        const box = r(card);
        const together = r(document.querySelector('#together'));
        const voice = r(document.querySelector('#voice-card:not([hidden])')) ?? r(document.querySelector('.together-actions'));
        const chat = r(document.querySelector('.tabs-card'));
        const parts = [...card.querySelectorAll('.sc-line > *, .sc-controls > *, .sc-sound > *')].filter((e) => e.offsetParent);
        const cut = parts.filter((e) => e.scrollWidth > e.clientWidth + 1 || r(e).right > box.right + 1 || r(e).left < box.left - 1).map((e) => e.id || e.className);
        return {
          shown: !card.hidden && box.height > 0,
          box: [Math.round(box.left), Math.round(box.top), Math.round(box.right), Math.round(box.bottom)],
          together: together && [Math.round(together.left), Math.round(together.top), Math.round(together.right), Math.round(together.bottom)],
          voiceBottom: voice && Math.round(voice.bottom),
          chatH: chat ? Math.round(chat.height) : 0,
          height: Math.round(box.height),
          cut,
          line: document.getElementById('live-status').textContent,
        };
      });
    const before = await measure(sam);
    await alex.click('#live-share');
    await alex.click('#live-screen');
    await sam.waitForFunction(() => !document.getElementById('stream-card')?.hidden, null, { timeout: 15000 }).catch(() => {});
    await alex.waitForFunction(() => !document.getElementById('stream-card')?.hidden, null, { timeout: 15000 }).catch(() => {});
    for (const [who, page] of [['streamer', alex], ['viewer', sam]]) {
      if (who === 'streamer' && phone) continue;
      const m = await measure(page);
      const where = `${label} ${who}`;
      check(m.shown, `${where}: the stream card shows`, m.line);
      check(/LIVE/.test(m.line) && (who === 'streamer' ? /You/.test(m.line) : /Alex/.test(m.line)) && /0\/4/.test(m.line), `${where}: line one says LIVE, who and the count`, m.line);
      if (!phone) {
        check(!!m.together && m.box[1] >= m.voiceBottom - 1 && m.box[3] <= m.together[3] + 1 && m.box[0] >= m.together[0] - 1 && m.box[2] <= m.together[2] + 1, `${where}: under the voice row, inside the Together card`, { box: m.box, together: m.together, voiceBottom: m.voiceBottom });
      } else check(m.height <= 60, `${where}: one line on a phone (≤ 60 px)`, m.height);
      check(m.cut.length === 0, `${where}: nothing of the card is cut`, m.cut);
      if (who === 'viewer' && !phone) console.log(`     chat height: ${before.chatH} px before the stream, ${m.chatH} px with the card (${m.height} px)`);
      if (who === 'viewer' && !phone) check(m.chatH >= before.chatH - m.height - 16, `${where}: the chat shrinks by at most the card's height`, { before: before.chatH, now: m.chatH });
      await page.locator(phone ? '#stream-card' : '#together').screenshot({ path: `${OUT}/live-card-${label}-${who}.png` });
    }
    // Sam watches: the volume shows, the slider and mute act on #live-video.
    await sam.click('#live-watch');
    await sam.waitForFunction(() => document.getElementById('live-video')?.srcObject?.getAudioTracks().length > 0, null, { timeout: 20000 }).catch(() => {});
    await sam.waitForTimeout(300); // wait-ok: the card's render after the stream's audio track arrived
    const card = (arg) =>
      sam.evaluate((a) => {
        const mute = document.querySelector('#stream-card .sc-mute');
        const slider = document.querySelector('#stream-card .sc-slider');
        if (a === 'mute') mute.click();
        else if (a) {
          slider.value = a;
          slider.dispatchEvent(new Event('input'));
        }
        const v = document.getElementById('live-video');
        return { soundShown: !!mute.offsetParent, sliderShown: !!slider.offsetParent, volume: v.volume, muted: v.muted, saved: localStorage.getItem('opt:liveVolume'), mutePressed: mute.getAttribute('aria-pressed'), disabled: mute.disabled };
      }, arg);
    const watching = await card();
    check(watching.soundShown && watching.sliderShown === !phone, `${label} viewer: watching shows the stream's sound (${phone ? 'mute only' : 'mute + slider'})`, watching);
    if (!phone) {
      const forty = await card('40');
      check(Math.abs(forty.volume - 0.4) < 0.01 && !forty.muted && forty.saved === '40', `${label}: the slider sets the stream's volume (40 %) and remembers it`, forty);
    }
    const muted = await card('mute');
    check(muted.muted && muted.mutePressed === 'true' && /m$/.test(muted.saved ?? ''), `${label}: mute silences the stream and is remembered`, muted);
    const unmuted = await card('mute');
    check(!unmuted.muted && unmuted.volume > 0, `${label}: unmute brings the sound back`, unmuted);
    await sam.locator(phone ? '#stream-card' : '#together').screenshot({ path: `${OUT}/live-card-${label}-watching.png` });
    await alex.context().close();
    await sam.context().close();
  }

  // The host's ⋯: Sam streams, Alex (host) sees "Stop stream for everyone" in ⋯ and not on the card's face.
  {
    const room = `live${Math.random().toString(36).slice(2, 7)}`;
    const enter = async (name) => {
      const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
      await ctx.addInitScript(() => {
        localStorage.setItem('tipsSeen', '1');
        localStorage.setItem('lang', 'en');
        localStorage.setItem('opt:autoInvite', '0');
      });
      const page = await ctx.newPage();
      await page.goto(`${SITE}/r/${room}`);
      await page.waitForSelector('#join-avatar img');
      await page.fill('#name', name);
      await page.click('#name-form button.primary');
      await page.waitForSelector('.room');
      await page.waitForFunction(() => !!document.getElementById('stream-card'), null, { timeout: 15000 });
      return page;
    };
    const alex = await enter('Alex');
    const sam = await enter('Sam');
    await sam.click('#live-share');
    await sam.click('#live-screen');
    await alex.waitForFunction(() => !document.getElementById('stream-card')?.hidden, null, { timeout: 15000 }).catch(() => {});
    const face = await alex.evaluate(() => ({ more: !!document.querySelector('#stream-card .sc-more')?.offsetParent, killShown: !!document.getElementById('live-kill')?.offsetParent }));
    check(face.more && !face.killShown, 'host: ⋯ on the card, "Stop stream for everyone" not on its face', face);
    await alex.click('#stream-card .sc-more');
    const open = await alex.evaluate(() => ({ killShown: !!document.getElementById('live-kill')?.offsetParent, text: document.getElementById('live-kill')?.textContent }));
    check(open.killShown && /everyone/.test(open.text ?? ''), 'host: ⋯ opens "Stop stream for everyone"', open);
    await alex.locator('#together').screenshot({ path: `${OUT}/live-card-host-menu.png` });
    const samMore = await sam.evaluate(() => !!document.querySelector('#stream-card .sc-more')?.offsetParent);
    check(!samMore, 'the streamer (not the host): no ⋯');
    await alex.click('#live-kill');
    const ended = await sam.waitForFunction(() => document.getElementById('stream-card')?.hidden, null, { timeout: 10000 }).then(() => true).catch(() => false);
    check(ended, 'host: the stream stopped for everyone');
    await alex.context().close();
    await sam.context().close();
  }
  await browser.close();
  console.log(failed ? `\n✗ ${failed} check(s) failed` : '\n✓ The stream card fits and its sound works');
  process.exit(failed ? 1 : 0);
})();
