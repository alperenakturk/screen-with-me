// Card AP1: "Your browser didn't let the video start by itself" must be the last resort, not the normal case. A real
// Chromium with Chrome's strictest autoplay rule (`--autoplay-policy=document-user-activation-required`: no sound
// before the person has done something in the page) joins a playing room, and every case is watched:
//   1 invite link  the name step's "Join" is itself the gesture: the video starts with sound, no pill, no card;
//   2 reload       nobody pressed anything in this page: the video plays MUTED in step with the room and shows
//                  "🔊 Tap for sound"; one tap on the pill brings the sound and the video stays in sync;
//   3 any click    the same case, but the person clicks something else of ours (the chat box): that counts too;
//   4 refused for good  Test Lab `player.autoplay refuse-all`: only then the "Start watching" card shows, and the
//                  next click or key starts it again.
//
// Two traps this harness works around, both easy to fall into again:
//   * `page.evaluate` and the other Playwright calls run with a user gesture, which is exactly what we are testing the
//     lack of: one read would unlock the page's sound. Every read here goes through a raw CDP `Runtime.evaluate` with
//     `userGesture: false` (`reader`), and the waiting is done the same way. Only `click` / `press` are real gestures.
//   * a video with no audio track always starts (the browser treats it as muted), so the test file needs sound.
//
// Needs the built site on a local server and a local video file WITH AN AUDIO TRACK:
//   npm run build && (cd apps/server && npx wrangler dev --port 8787)
//   ffmpeg -loglevel error -f lavfi -i testsrc2=size=320x240:rate=15 -f lavfi -i sine=frequency=440:sample_rate=48000 \
//     -shortest -t 900 -c:v libvpx -b:v 150k -g 15 -c:a libopus -b:a 24k /tmp/v/sound.webm
//   node scripts/harness/video-server.mjs /tmp/v 5300
//   NODE_PATH=$(npm root -g) node scripts/harness/autoplay/run.cjs [http://localhost:8787] [http://localhost:5300/sound.webm]
const { chromium } = require('playwright');

const SITE = process.argv[2] || 'http://localhost:8787';
const VIDEO = process.argv[3] || 'http://localhost:5300/sound.webm';
const CHROME = process.env.CHROME || undefined;
let fails = 0;
const check = (ok, label, extra = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${extra ? ` → ${extra}` : ''}`);
  if (!ok) fails++;
};

/** A read that does NOT count as the person doing something in the page (see the header). */
async function reader(page) {
  const cdp = await page.context().newCDPSession(page);
  return async (expression) => {
    const { result } = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: false });
    return result.value;
  };
}

const until = async (fn, ms = 10000) => {
  for (let i = 0; i < ms / 200; i++) {
    const value = await Promise.resolve()
      .then(fn)
      .catch(() => null);
    if (value) return value;
    await new Promise((r) => setTimeout(r, 200));
  }
  return null;
};

/** The room's own view of the video: the Test Lab's `player.autoplay` plus the <video> element itself. */
const LOOK = `(async () => {
  if (!window.__swmLab) return null;
  const r = await window.__swmLab.run('player.autoplay');
  const lab = JSON.parse(String(r.text).replace(/^[^{]*/, ''));
  const v = document.querySelector('#player video');
  const pill = document.getElementById('sound-tap');
  const wrap = document.querySelector('.player-wrap');
  const pr = pill && !pill.hidden ? pill.getBoundingClientRect() : null;
  const wr = wrap ? wrap.getBoundingClientRect() : null;
  return {
    ...lab,
    video: v ? { time: v.currentTime, paused: v.paused, muted: v.muted } : null,
    pillText: pill ? pill.textContent.trim() : null,
    pillBox: pr && wr ? { x: Math.round(pr.left), y: Math.round(pr.top), w: pr.width, h: pr.height, overVideo: pr.bottom <= wr.bottom + 1 && pr.top > wr.top, hit: (() => { const e = document.elementFromPoint(pr.left + pr.width / 2, pr.top + pr.height / 2); return e ? e.tagName + '#' + e.id + '.' + e.className : null; })() } : null,
  };
})()`;

(async () => {
  // Chrome's strictest rule: a page may only play with sound once the person has clicked, tapped or pressed a key in
  // it. `--no-sandbox` for the cloud container (root); the headless shell ignores the rule, so the full browser runs.
  const browser = await chromium.launch({
    executablePath: CHROME,
    channel: CHROME ? undefined : 'chromium',
    args: ['--autoplay-policy=document-user-activation-required', '--no-sandbox'],
  });
  const room = `ap${Math.random().toString(36).slice(2, 7)}`;

  // First: does this browser really refuse sound without a gesture, and is the test file's sound there? Without both,
  // every check below would pass for the wrong reason (the headless shell ignores the rule; a video with no audio
  // track is always allowed to start).
  {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto(`${SITE}/`);
    const look = await reader(page);
    const rule = await look(`(async () => {
      const v = document.createElement('video');
      v.src = ${JSON.stringify(VIDEO)};
      document.body.append(v);
      await new Promise((r) => (v.readyState >= 1 ? r() : (v.addEventListener('loadedmetadata', r, { once: true }), v.addEventListener('error', r, { once: true }))));
      let sound = 'n/a';
      try { await v.play(); sound = 'allowed'; } catch (e) { sound = e.name; }
      // A NaN duration comes back as null: the file never loaded.
      return { sound, duration: Number.isFinite(v.duration) ? v.duration : null, error: v.error ? v.error.code : null };
    })()`);
    await ctx.close();
    // The video must load (a 404 from another server on that port looks just like a silent failure later on), and the
    // play with sound must be refused: a file without an audio track and a browser that ignores the rule both allow it.
    if (!(rule?.duration > 1)) {
      console.log(`FAIL the test video did not load from ${VIDEO} → ${JSON.stringify(rule)}`);
      console.log('      is the file there, and is something else holding that port?');
      await browser.close();
      process.exit(1);
    }
    if (rule.sound !== 'NotAllowedError') {
      console.log(`FAIL the test stand itself is wrong → ${JSON.stringify(rule)}`);
      console.log('      the file needs an audio track, and the browser must obey --autoplay-policy (the headless shell does not: run the full Chromium, e.g. CHROME=…/chrome-linux64/chrome)');
      await browser.close();
      process.exit(1);
    }
    console.log(`ok   the stand is right: this browser refuses sound without a gesture, the file has sound (${Math.round(rule.duration)} s)`);
  }

  async function open(name, { join = true } = {}) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await ctx.addInitScript(() => {
      try {
        localStorage.setItem('tipsSeen', '1');
        localStorage.setItem('lang', 'en');
        localStorage.setItem('opt:autoInvite', '0');
      } catch {}
    });
    const page = await ctx.newPage();
    await page.goto(`${SITE}/r/${room}?debug=1`);
    if (join) {
      // The invite link's own step: a name, then "Join" — the click the browser was waiting for.
      await page.fill('#name', name);
      await page.click('#name-form button.primary');
    }
    const look = await reader(page);
    const ready = await until(() => look(LOOK));
    if (!ready) throw new Error(`${name}: the room never opened`);
    return { ctx, page, look };
  }

  const alex = await open('Alex');
  await alex.page.fill('#media-input', VIDEO);
  await alex.page.click('#media-form button[value=load]');
  const playing = await until(async () => ((await alex.look(LOOK))?.video?.time ?? 0) > 1);
  check(!!playing, 'the room plays: Alex started the video');

  // ---- 1) A fresh invite link: the name step is the gesture, so sound is allowed. ----
  const sam = await open('Sam');
  const first = await until(async () => {
    const s = await sam.look(LOOK);
    return s?.video && !s.video.paused && s.video.time > 1 ? s : null;
  });
  check(!!first, 'invite link: the video starts by itself', JSON.stringify(first?.video));
  check(first !== null && !first.video.muted && !first.engineMuted, 'invite link: with sound (no muted start)', JSON.stringify(first?.video));
  check(first !== null && !first.soundPill && !first.prompt, 'invite link: no "Tap for sound" pill and no "Start watching" card');

  /** Nothing we do may stop the others: Alex's video must still be playing after every case. */
  const alexPlays = async (label) => {
    const a = await alex.look(LOOK);
    check(a?.video?.paused === false && a?.video?.muted === false, `the others are untouched: ${label}`, JSON.stringify(a?.video));
  };

  const gap = async () => {
    const [a, b] = [await alex.look(LOOK), await sam.look(LOOK)];
    return Math.abs((a?.video?.time ?? 0) - (b?.video?.time ?? 0));
  };

  await alexPlays('after the invite link join');

  // ---- 2) A reload: this page never saw a click, so the browser refuses sound. ----
  await sam.page.reload();
  const muted = await until(async () => {
    const s = await sam.look(LOOK);
    return s?.engineMuted && s.video && !s.video.paused && s.video.time > 0.5 ? s : null;
  });
  check(!!muted, 'reload: the video plays muted instead of stopping', JSON.stringify(muted?.video));
  check(muted?.video.muted === true && muted?.soundPill === true, 'reload: the "🔊 Tap for sound" pill shows over it');
  check(muted?.prompt === false, 'reload: the "Start watching" card does NOT show');
  // A computer with a mouse clicks, it does not tap (Planner's pick A).
  check(muted?.pillText === '🔊 Click for sound', 'reload: with a mouse the pill says "Click for sound"', JSON.stringify(muted?.pillText));
  check(muted?.pillBox !== null && muted?.pillBox.w > 60 && muted?.pillBox.h >= 24 && muted?.pillBox.overVideo === true, 'reload: the pill sits over the video, big enough to tap', JSON.stringify(muted?.pillBox));
  // The muted start takes a second attempt, so the drift correction brings it in line a moment later.
  const mutedGap = (await until(async () => { const g = await gap(); return g < 1.5 ? g : null; }, 8000)) ?? (await gap());
  check(mutedGap < 1.5, 'reload: the muted video comes in step with the room', `${mutedGap.toFixed(2)} s apart`);

  // One tap on the pill: sound, and the video keeps up with the room. The pointer is moved onto the video first (a
  // moving mouse is no gesture, but it wakes the rail beside the video and moves the box), then we wait until the
  // pill's box has stopped moving and a tap at its middle really hits the pill, so the tap lands where a person's
  // would. `trial` first: it fails if anything else would take the tap.
  await sam.page.mouse.move(640, 400);
  const steady = await until(async () => {
    const a = (await sam.look(LOOK))?.pillBox;
    const b = (await sam.look(LOOK))?.pillBox;
    return a && b && a.x === b.x && a.y === b.y && b.hit?.startsWith('SPAN') ? b : null;
  });
  check(!!steady, 'the pill, not the video or its bar, is what a tap in its middle hits', JSON.stringify(steady));
  await sam.page.click('#sound-tap', { trial: true });
  await sam.page.click('#sound-tap');
  const sound = await until(async () => {
    const s = await sam.look(LOOK);
    return s?.video && !s.video.muted && !s.engineMuted ? s : null;
  });
  check(!!sound, 'one tap on the pill: the sound comes on', JSON.stringify(sound?.video));
  check(sound?.soundPill === false, 'one tap: the pill goes');
  check(sound?.video.paused === false, 'one tap: the video keeps playing (never restarted)');
  const soundGap = await gap();
  check(soundGap < 1.5, 'one tap: still in step with the room', `${soundGap.toFixed(2)} s apart`);

  await alexPlays('after the muted start and its tap');

  // ---- 3) Any other click of ours counts as the gesture too. ----
  await sam.page.reload();
  const again = await until(async () => {
    const s = await sam.look(LOOK);
    return s?.engineMuted && s.video && !s.video.paused ? s : null;
  });
  check(!!again, 'reload again: muted start as before', JSON.stringify(again?.video));
  await sam.page.click('#chat-input');
  const byClick = await until(async () => {
    const s = await sam.look(LOOK);
    return s?.video && !s.video.muted && !s.soundPill ? s : null;
  });
  check(!!byClick, 'a click in the chat box brings the sound: no press of ours needed', JSON.stringify(byClick?.video));
  const clickGap = await gap();
  check(clickGap < 1.5, 'after that click: still in step', `${clickGap.toFixed(2)} s apart`);

  await alexPlays('after the click in the chat box');

  // ---- 4) Even a muted start refused: then, and only then, the "Start watching" card. ----
  await sam.look(`window.__swmLab.run('player.autoplay', 'refuse-all')`);
  const card = await until(async () => {
    const s = await sam.look(LOOK);
    return s?.prompt && s.engineBlocked ? s : null;
  });
  check(!!card, 'a browser that refuses even a muted start: the "Start watching" card shows', JSON.stringify(card?.video));
  check(card?.soundPill === false, 'the card and the pill are never shown together');
  check(card?.video.paused === true && card?.video.muted === false, 'the card: the video waits and keeps its sound setting', JSON.stringify(card?.video));
  // A key in the room counts as the gesture: the video starts without touching the card.
  await sam.page.keyboard.press('ArrowDown');
  const back = await until(async () => {
    const s = await sam.look(LOOK);
    return s?.video && !s.video.paused && !s.prompt ? s : null;
  });
  check(!!back, 'a key in the room starts the refused video, card gone', JSON.stringify(back?.video));
  const backGap = await gap();
  check(backGap < 2, 'after the refused start: back in step with the room', `${backGap.toFixed(2)} s apart`);

  await alexPlays('after the refused start');

  // Nothing of this ever touched the others: Alex's video kept playing the whole time.
  const alexA = (await alex.look(LOOK))?.video;
  const alexB = await until(async () => {
    const v = (await alex.look(LOOK))?.video;
    return v && alexA && v.time - alexA.time > 1 ? v : null;
  });
  check(alexA?.paused === false && alexB !== null, "the room never stopped for the others: Alex's video kept playing", `${alexA?.time?.toFixed(1)} → ${alexB?.time?.toFixed(1) ?? 'stuck'}`);
  check(alexB?.muted === false, "the others' sound was never touched");

  await browser.close();
  console.log(fails ? `\n${fails} check(s) failed` : '\nall checks passed');
  process.exit(fails ? 1 : 0);
})();
