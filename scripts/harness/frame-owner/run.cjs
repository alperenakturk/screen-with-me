// Card SLOT1 (owner, 23 Nov 2026): each person's frame (the video's place) has its own owner. Two people in one room,
// a video file playing:
//   - Alex opens a table: it opens in the video's place and (card DOCK2, 6 Dec 2026) Alex's video keeps playing beside
//     it in the side panel (the same player, never under the table); the Test Lab's `frame.state` says `game`; Sam's
//     video keeps playing and is not paused (the room's playback untouched). The docked video's ✕ (= "Close the video")
//     unloads only the video; the table keeps the frame.
//   - Alex puts the table away (✕; GW-BIG: a table has no 🪟 frame any more): with the video closed the frame shows
//     "The room is watching … Join in?"; Join loads the room's video again and it plays at the room's time. With the
//     video still beside the table it just goes back to its place, still playing (no "Join in?").
//   - Mixed states: Sam's table in the video's place, Alex's put away: each frame follows its own owner.
//   - "Leave the video" (the rail's own button, VIDEO-LEAVE) unloads Alex's video only; Join brings it back.
//   - Card CAM8: cameras that come on go into an empty frame; with a video or a table in the frame they open in a free
//     window beside it (not over the video or the rail) and the video keeps playing.
//   - Card CAM13: cameras in Alex's frame move to their free window when Sam starts a YouTube video.
//   - Card CAM6: the camera stage in the frame (`cam.frame`) unloads Alex's video only; Join puts the cameras back in
//     their window and the video plays at the room's time; taking the cameras out releases the frame ("Join in?",
//     and the camera window keeps clear of its button).
//   - A YouTube video (fake player): a table in the place leaves no YouTube iframe on Alex's screen.
//   - The Shorts view: no "Join in?", the frame comes back by itself; a table opened there leaves it (GW-BIG).
//
//   npm run build, a local server (wrangler dev --var SWM_LAB_SERVER:1), a film server (scripts/harness/embed/
//   film-server.mjs, http://localhost:5300/video.webm), then:
//   node scripts/harness/frame-owner/run.cjs [site] [film]
const { chromium } = require('playwright');
const path = require('path');
const { fakeYouTube } = require('../fake-youtube.cjs');

const SITE = process.argv[2] || 'http://localhost:8787';
const GIVEN_FILM = process.argv[3] || process.env.FILM_URL || 'http://localhost:5300/video.webm';
const http = require('http');

/**
 * The sync check needs a video the browser can seek in: Join in lands mid-film. CI's shared test video is served by
 * `python3 -m http.server` (scripts/ci-test-video.sh), which answers no range requests, so the browser treats it as
 * not seekable and every seek snaps back to ≈ 0 s (run 45123634632: the engine seeked four times, the video stayed
 * near 0). The harness fetches the given video once and serves it itself, with range requests.
 */
async function seekableFilm() {
  try {
    const body = Buffer.from(await (await fetch(GIVEN_FILM)).arrayBuffer());
    const size = body.length;
    const server = http.createServer((req, res) => {
      const m = /bytes=(\d*)-(\d*)/.exec(req.headers.range || '');
      const start = m && m[1] ? Number(m[1]) : 0;
      const end = Math.min(size - 1, m && m[2] ? Number(m[2]) : size - 1);
      const headers = { 'content-type': 'video/webm', 'accept-ranges': 'bytes', 'access-control-allow-origin': '*', 'content-length': end - start + 1 };
      res.writeHead(m ? 206 : 200, m ? { ...headers, 'content-range': `bytes ${start}-${end}/${size}` } : headers);
      res.end(body.subarray(start, end + 1));
    });
    await new Promise((r) => server.listen(0, '127.0.0.1', r));
    server.unref();
    return `http://localhost:${server.address().port}/film.webm`;
  } catch (e) {
    console.log(`(serving ${GIVEN_FILM} as given: ${e.message})`);
    return GIVEN_FILM;
  }
}
let FILM = GIVEN_FILM;
let fails = 0;
const check = (ok, label, extra) => {
  if (!ok) fails++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${!ok && extra !== undefined ? ` → ${JSON.stringify(extra)}` : ''}`);
  if (!ok && process.env.GITHUB_ACTIONS) console.log(`::error title=${path.basename(__dirname)}::${label}`);
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function until(fn, ms = 10000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (await fn().catch(() => false)) return true;
    await wait(150);
  }
  return false;
}

async function person(browser, roomId, name, viewport = { width: 1366, height: 768 }) {
  const ctx = await browser.newContext({ viewport });
  await fakeYouTube(ctx);
  await ctx.addInitScript((n) => {
    for (const [k, v] of Object.entries({ lang: 'en', name: n, avatar: 'wizard', 'opt:autoInvite': '0', tipsSeen: '1', 'classics:xox:howSeen': '1' })) localStorage.setItem(k, v);
  }, name);
  // SLOW_ROOM=<ms>: every message of the room's connection reaches this page that much later, in order (a slow
  // runner's room; CI13's "Sam: still playing while Alex's cameras hold Alex's frame": the answer to Sam's own table
  // came after Sam had joined Alex's table and put it away).
  if (process.env.SLOW_ROOM)
    await ctx.routeWebSocket(/\/api\/rooms\//, (ws) => {
      const server = ws.connectToServer();
      server.onMessage((m) => setTimeout(() => ws.send(m), Number(process.env.SLOW_ROOM)));
    });
  const page = await ctx.newPage();
  // CPU=4: a slow runner (CI) on a laptop.
  if (process.env.CPU || process.env.LATENCY) {
    const cdp = await ctx.newCDPSession(page);
    if (process.env.CPU) await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(process.env.CPU) });
    if (process.env.LATENCY) {
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: Number(process.env.LATENCY), downloadThroughput: 2e6, uploadThroughput: 1e6 });
    }
  }
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${SITE}/r/${roomId}?debug=1#back`);
  await page.waitForFunction(() => !!window.__swmLab && !!document.querySelector('#media-input') && document.querySelector('.status')?.dataset.status === 'open', null, { timeout: 20000 });
  return { ctx, page, errors };
}
const lab = async (page, id, arg) => {
  const r = await page.evaluate(([i, a]) => window.__swmLab.run(i, a), [id, arg]);
  return r?.text ?? '';
};
const frame = async (page) => JSON.parse((await lab(page, 'frame.state')).replace(/^\S+\s/, ''));
const videoState = (page) =>
  page.evaluate(() => {
    const v = document.querySelector('#player video');
    return v ? { t: Math.round(v.currentTime * 10) / 10, dur: Math.round(v.duration), paused: v.paused, ended: v.ended } : null;
  });
const playing = (page) =>
  page.evaluate(() => {
    const v = document.querySelector('#player video');
    return !!v && !v.paused && v.currentTime > 0;
  });
const openTable = async (page) => {
  await lab(page, 'games.open.classics');
  await until(() => page.evaluate(() => !document.getElementById('game-stage').hidden && !document.querySelector('#game-stage .game-fit > .game-stage-loading')), 12000);
  await page.evaluate(() => document.querySelector('#game-stage .htp:not([hidden]) .htp-skip')?.click());
  await until(() => page.evaluate(() => !document.querySelector('#game-stage .htp:not([hidden])')), 3000);
};
const leaveTable = (page) => page.evaluate(() => document.querySelector('#game-stage .game-minimize')?.click());

(async () => {
  const browser = await chromium.launch();
  const roomId = `fo${Math.random().toString(36).slice(2, 8)}`;
  FILM = await seekableFilm();
  console.log(`film: ${FILM}`);
  const alex = await person(browser, roomId, 'Alex');
  const sam = await person(browser, roomId, 'Sam');
  // 0. Card CAM8: in an empty room (no video, no game) cameras that come on go straight into the frame.
  const empty = await lab(alex.page, 'cam.arrive', '2').catch((e) => `error: ${e.message}`);
  const e1 = await frame(alex.page);
  check(/in the frame/.test(empty) && e1.owner === 'camera' && e1.camsAt === 'frame', 'CAM8: empty frame → the cameras that come on go into the frame', { empty, e1 });
  await lab(alex.page, 'cam.arrive', 'off');
  await until(async () => (await frame(alex.page)).owner !== 'camera', 5000);
  check((await frame(alex.page)).camsAt === 'none', 'CAM8: the drawn cameras go away');
  await alex.page.fill('#media-input', FILM);
  await alex.page.evaluate(() => (document.querySelector('#media-form button[value="load"]') ?? document.querySelector('#media-form button')).click());
  for (const p of [alex.page, sam.page]) {
    await until(() => p.evaluate(() => !!document.querySelector('#player video')), 15000);
    await p.evaluate(() => document.querySelector('#player video')?.play().catch(() => {}));
  }
  check(await until(() => playing(sam.page), 15000), 'the room plays the video file for Sam');
  check((await frame(alex.page)).owner === 'video', 'Alex: the frame starts as the video');

  // 1. Alex's table in the video's place: Alex's video plays on beside it (DOCK2), Sam's keeps playing.
  await alex.page.evaluate(() => (window.__dockVideo = document.querySelector('#player video')));
  await openTable(alex.page);
  const a1 = await frame(alex.page);
  const a1Player = await alex.page.evaluate(() => {
    const v = document.querySelector('#player video');
    const r = v?.getBoundingClientRect();
    const g = document.getElementById('game-stage').getBoundingClientRect();
    const side = document.querySelector('.room > .side')?.getBoundingClientRect();
    return { same: !!v && v === window.__dockVideo, playing: !!v && !v.paused, place: document.getElementById('game-stage').dataset.place, overTable: !!r && r.left < g.right && g.left < r.right && r.top < g.bottom && g.top < r.bottom, inSide: !!r && !!side && r.left >= side.left - 1 && r.right <= side.right + 1, docked: !!document.querySelector('.video-dock') };
  });
  check(a1.owner === 'game' && a1.player && a1Player.same && a1Player.docked && a1Player.inSide && !a1Player.overTable && a1Player.place === 'stage', 'Alex: a table in the video\'s place takes the frame; Alex\'s video plays on beside it in the side panel (DOCK2: the same player, not under the table)', { a1, a1Player });
  check(await until(() => playing(alex.page), 5000), 'Alex: the docked video keeps playing');
  // wait-ok: a check that Sam's video keeps going (nothing pauses it) for a while.
  await wait(1500);
  const samState = await sam.page.evaluate(() => ({ t: document.querySelector('#player video')?.currentTime ?? -1, paused: document.querySelector('#player video')?.paused }));
  check(samState.paused === false && (await frame(sam.page)).owner === 'video', 'Sam: the video keeps playing (the room is not paused)', samState);

  // 1b. Card GL1: Alex's rail waits for the edge (its hide button); a table in the frame holds it out anyway. The mouse
  // at the frame's bottom-right corner (where Five Frames' letter keys are) and then away: it neither comes nor goes.
  const railPin = async (page) => JSON.parse((await lab(page, 'rail.pin')).replace(/^\S+\s/, ''));
  await alex.page.evaluate(() => {
    localStorage.setItem('opt:railAuto', '1');
    dispatchEvent(new Event('swm-railpin'));
  });
  const railBox = () =>
    alex.page.evaluate(() => {
      const box = (e) => {
        const r = e.getBoundingClientRect();
        const s = getComputedStyle(e);
        return { l: r.left, r: r.right, t: r.top, b: r.bottom, shown: s.visibility !== 'hidden' && Number(s.opacity) > 0.5 };
      };
      return { dock: box(document.getElementById('fs-dock')), stage: box(document.getElementById('game-stage')), resting: document.getElementById('theater').classList.contains('dock-idle') };
    });
  const g0 = await railPin(alex.page);
  const s0 = await railBox();
  await alex.page.mouse.move(s0.stage.r - 30, s0.stage.b - 40, { steps: 6 });
  // wait-ok: the edge would open the rail within HIDE_MS / OPEN_MS (≤ 450 ms); the check is that nothing moved.
  await wait(600);
  const s1 = await railBox();
  await alex.page.mouse.move(s0.stage.l + 200, s0.stage.t + 200, { steps: 6 });
  // wait-ok: an edge rail rests IDLE_MS after the mouse leaves; held out, it stays.
  await wait(3200);
  const s2 = await railBox();
  const still = (a, b) => Math.abs(a.l - b.l) < 1 && Math.abs(a.r - b.r) < 1;
  check(
    g0.game && g0.fixed && [s0, s1, s2].every((s) => s.dock.shown && !s.resting && s.stage.r <= s.dock.l + 1) && still(s0.dock, s1.dock) && still(s0.dock, s2.dock) && still(s0.stage, s2.stage),
    'GL1: a table in the frame holds the rail out (no coming and going at the edge), beside the table',
    { g0, s0, s1, s2 },
  );
  const pinTitle = await alex.page.evaluate(() => ({ disabled: document.getElementById('rail-pin').disabled, title: document.getElementById('rail-pin').title }));
  check(pinTitle.disabled && /game/.test(pinTitle.title), 'GL1: the rail\'s hide button says a game keeps it open', pinTitle);

  // 1c. DOCK2: the docked video's ✕ (= "Close the video") unloads only the video; the table keeps the frame.
  await alex.page.click('.video-dock-close');
  await until(async () => !(await frame(alex.page)).player, 5000);
  const a1c = await frame(alex.page);
  check(a1c.owner === 'game' && !a1c.player && !(await alex.page.evaluate(() => !!document.querySelector('.video-dock'))), 'DOCK2: the docked video\'s ✕ unloads only the video; the table keeps the frame', a1c);

  // 2. Alex puts the table away (the video closed): "Join in?" shows; Join loads and syncs the room's video.
  await leaveTable(alex.page);
  await until(async () => (await frame(alex.page)).owner === 'none', 5000);
  const a2 = await frame(alex.page);
  const prompt = await alex.page.evaluate(() => {
    const c = document.getElementById('frame-join');
    return { shown: !!c && !c.hidden && c.getBoundingClientRect().width > 0, text: c?.textContent ?? '' };
  });
  check(a2.owner === 'none' && prompt.shown && /Join in/.test(prompt.text), 'Alex: leaving the place shows "The room is watching … Join in?"', { a2, prompt });
  // A real click, as a person's (it also lets the page play sound); the engine plays and seeks the new player itself.
  // Join in mid-film (the room past its first seconds), the usual case. Within a video's first START_GRACE_S (4 s) the
  // sync engine lets any fresh player start late on purpose (a new video's "start together" window); that window's
  // behaviour belongs to the engine (sync-engine.test.ts), not to the frame.
  await until(() => sam.page.evaluate(() => (document.querySelector('#player video')?.currentTime ?? 0) > 6), 15000);
  const atJoin = [await frame(alex.page), await frame(sam.page)];
  await alex.page.click('#frame-join-btn');
  const back = await until(() => alex.page.evaluate(() => !!document.querySelector('#player video')), 10000);
  // Where the browser still refuses to start it, "Start watching" shows: pressed, as a person would.
  if (!(await until(() => playing(alex.page), 4000)) && (await alex.page.evaluate(() => !document.getElementById('autoplay').hidden))) await alex.page.click('#autoplay button');
  check(back && (await until(() => playing(alex.page), 10000)), 'Alex: Join in loads the room\'s video and it plays');
  // The sync engine catches up within a few of its ticks (a slow CI runner needs longer than a laptop).
  const times = () => Promise.all([alex.page, sam.page].map((p) => p.evaluate(() => document.querySelector('#player video')?.currentTime ?? -1)));
  const synced = await until(async () => {
    const [a, b] = await times();
    return a > 0 && Math.abs(a - b) < 1.5;
  }, 12000);
  check(synced, 'Alex: back in sync with Sam (within 1.5 s, in 12 s at most)', {
    times: await times(),
    alex: await alex.page.evaluate(() => { const v = document.querySelector('#player video'); return v && { paused: v.paused, seeking: v.seeking, ready: v.readyState, buffered: v.buffered.length ? [v.buffered.start(0), v.buffered.end(0)] : null, net: v.networkState }; }),
    // Read-only: the engine's view (prompt, blocked, started) and the start timeline (was the player rebuilt?), and
    // Alex's time over 2 s (does it move at all?).
    autoplay: await lab(alex.page, 'player.autoplay').catch((e) => String(e)),
    // The engine's own view (drift = my time − where it thinks the room is; jumps = its drift seeks) and the last
    // messages in and out (did Alex's page send a seek or play of its own?).
    atJoin,
    afterJoin: [await frame(alex.page), await frame(sam.page)],
    engine: await alex.page.evaluate(() => window.__swmLab.sync()),
    samEngine: await sam.page.evaluate(() => window.__swmLab.sync()),
    log: await alex.page.evaluate(() => JSON.stringify(window.__swmLab.log().slice(-40)).slice(0, 5000)),
    start: (await lab(alex.page, 'video.startTiming').catch((e) => String(e))).slice(0, 600),
    // wait-ok: samples one second apart (does Alex's time move at all?).
    samples: await (async () => { const out = []; for (let i = 0; i < 3; i++) { out.push(await times()); await wait(1000); } return out; })(),
  });
  check((await frame(alex.page)).owner === 'video', 'Alex: the frame is the video again (the table stays put away)');
  // GL1: with the video back the rail waits for the edge again (the saved choice); then back to the default.
  const g3 = await railPin(alex.page);
  check(!g3.game && !g3.fixed && g3.edgeMode, 'GL1: the video back in the frame → the rail waits for the edge again', g3);
  await alex.page.evaluate(() => {
    localStorage.removeItem('opt:railAuto');
    dispatchEvent(new Event('swm-railpin'));
  });

  // 3. Mixed: Sam's table in the place, Alex's put away.
  // CI13: Sam's own table, as the room opens it. This step also pressed the invite card still showing for Alex's table
  // (from step 1), so Sam opened Alex's table first and Sam's own a moment later, when the room answered; on a slow
  // runner that answer came after Sam had put the table away below, and it took Sam's frame back for the rest of the
  // run. The page now drops the ask when another table is joined (stage.ts `open`), and Sam no longer joins Alex's.
  await lab(sam.page, 'games.open.classics');
  await until(async () => (await frame(sam.page)).owner === 'game' && (await sam.page.evaluate(() => !/Alex/.test(document.querySelector('#game-stage .game-stage-title-text')?.textContent ?? 'Alex'))), 8000);
  const mixed = [await frame(alex.page), await frame(sam.page)];
  const samDocked = await sam.page.evaluate(() => !!document.querySelector('.video-dock'));
  check(mixed[0].owner === 'video' && mixed[0].player && mixed[1].owner === 'game' && mixed[1].player && samDocked, 'mixed: Alex watches (table put away), Sam\'s table holds Sam\'s frame with Sam\'s video beside it', { mixed, samDocked });
  await leaveTable(sam.page);
  await until(async () => (await frame(sam.page)).owner === 'video', 5000);
  const samBack = await frame(sam.page);
  check(samBack.owner === 'video' && samBack.player && !samBack.prompt, 'DOCK2: Sam closes the table: the video beside it goes back to its place, still loaded (no "Join in?")', samBack);
  await lab(sam.page, 'frame.join');
  await leaveTable(alex.page);

  // 4. Leave the video (the rail's button), for Alex only.
  await alex.page.evaluate(() => document.getElementById('dock-leave').click());
  await until(async () => (await frame(alex.page)).prompt, 5000);
  const closed = await frame(alex.page);
  check(closed.owner === 'none' && !closed.player && closed.prompt, 'Alex: "Leave the video" unloads it and offers Join in', closed);
  check(await until(() => playing(sam.page), 5000), 'Sam: still playing after Alex closed the video');
  await alex.page.evaluate(() => document.getElementById('frame-join-btn').click());
  check(await until(() => alex.page.evaluate(() => !!document.querySelector('#player video')), 10000), 'Alex: Join in after closing brings the video back');

  // 4b. Card CAM6: the camera stage in the frame (drawn cameras, `cam.frame`) unloads Alex's video only; Join puts the
  // cameras back in their window and the video plays again in sync; taking the cameras out releases the frame.
  await until(() => playing(alex.page), 8000);
  const camOut = await lab(alex.page, 'cam.frame', '3').catch((e) => `error: ${e.message}`);
  await until(async () => (await frame(alex.page)).owner === 'camera', 5000);
  const c1 = await frame(alex.page);
  check(c1.owner === 'camera' && c1.cams && !c1.player && !(await alex.page.evaluate(() => !!document.querySelector('#player video'))), 'Alex: the camera stage in the frame unloads Alex\'s video', { camOut, c1 });
  // Sam's video keeps going: its time moves on by a second (CI7: a fixed 1 s wait and one look failed once on CI; the
  // failure now prints Sam's frame, the room's state and the video).
  const samFrom = (await videoState(sam.page))?.t ?? 0;
  const samOn = await until(async () => (await playing(sam.page)) && ((await videoState(sam.page))?.t ?? 0) >= samFrom + 1, 8000);
  check((await frame(sam.page)).owner === 'video' && !!samOn, 'Sam: still playing while Alex\'s cameras hold Alex\'s frame', { frame: await frame(sam.page), video: await videoState(sam.page) });
  await until(() => sam.page.evaluate(() => (document.querySelector('#player video')?.currentTime ?? 0) > 6), 15000);
  await alex.page.evaluate(() => document.getElementById('frame-join-btn')?.click());
  // The cameras hold the frame: no prompt is shown, so Join comes from the Test Lab (the same `frameOwner.join()`).
  if ((await frame(alex.page)).owner === 'camera') await lab(alex.page, 'frame.join');
  await until(async () => (await frame(alex.page)).owner === 'video', 5000);
  const c2 = await frame(alex.page);
  check(c2.owner === 'video' && !c2.cams, 'Alex: Join takes the frame back, the cameras go to their window', c2);
  await until(() => playing(alex.page), 8000);
  if (!(await playing(alex.page)) && (await alex.page.evaluate(() => !document.getElementById('autoplay').hidden))) await alex.page.click('#autoplay button');
  const camSynced = await until(async () => {
    const [a, b] = await Promise.all([alex.page, sam.page].map((p) => p.evaluate(() => document.querySelector('#player video')?.currentTime ?? -1)));
    return a > 0 && Math.abs(a - b) < 1.5;
  }, 12000);
  check(camSynced, 'Alex: after the cameras, the video plays at the room\'s time (within 1.5 s)');
  await lab(alex.page, 'cam.frame', '3');
  await until(async () => (await frame(alex.page)).owner === 'camera', 5000);
  await lab(alex.page, 'cam.frame', 'off');
  await until(async () => (await frame(alex.page)).owner !== 'camera', 5000);
  const c3 = await frame(alex.page);
  check(c3.owner === 'none' && c3.prompt && !c3.cams, 'Alex: taking the cameras out releases the frame ("Join in?")', c3);
  const clear = await alex.page.evaluate(() => {
    const b = document.getElementById('frame-join-btn').getBoundingClientRect();
    return !!document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)?.closest('#frame-join-btn');
  });
  check(clear, 'Alex: the camera window out of the frame does not cover "Join in"');
  await alex.page.click('#frame-join-btn');
  check(await until(() => alex.page.evaluate(() => !!document.querySelector('#player video')), 10000), 'Alex: Join in after the cameras brings the video back');

  // 4c. Card CAM8: a video plays in Alex's frame; cameras that come on open in a free window beside the video (not over
  // the picture or the rail), the frame stays the video and it keeps playing.
  await alex.page.evaluate(() => document.querySelector('#player video')?.play().catch(() => {}));
  await until(() => playing(alex.page), 10000);
  const busy = await lab(alex.page, 'cam.arrive', '2').catch((e) => `error: ${e.message}`);
  const b1 = await frame(alex.page);
  check(/free window/.test(busy) && !/"covers":true/.test(busy) && b1.camsAt === 'free', 'CAM8: video in the frame → the cameras open in a free window that does not cover the video or the rail', { busy, b1 });
  check(b1.owner === 'video' && b1.player && (await until(() => playing(alex.page), 5000)), 'CAM8: the frame stays the video and it keeps playing', b1);
  await lab(alex.page, 'cam.arrive', 'off');
  // A table in the frame: the same (a free window, the table keeps the frame).
  await openTable(alex.page);
  await until(async () => (await frame(alex.page)).owner === 'game', 5000);
  const withGame = await lab(alex.page, 'cam.arrive', '2').catch((e) => `error: ${e.message}`);
  const g1 = await frame(alex.page);
  check(/free window/.test(withGame) && g1.owner === 'game' && g1.camsAt === 'free', 'CAM8: a table in the frame → the cameras open in a free window, the table keeps the frame', { withGame, g1 });
  await lab(alex.page, 'cam.arrive', 'off');
  await leaveTable(alex.page);
  await lab(alex.page, 'frame.join');
  check(await until(() => alex.page.evaluate(() => !!document.querySelector('#player video')), 10000), 'CAM8: the video comes back after the table');

  // 5. YouTube (the fake player): a table in the place leaves no YouTube player on Alex's screen.
  await alex.page.fill('#media-input', 'https://www.youtube.com/watch?v=M7lc1UVf-VE');
  await alex.page.evaluate(() => (document.querySelector('#media-form button[value="load"]') ?? document.querySelector('#media-form button')).click());
  const yt = await until(() => alex.page.evaluate(() => document.getElementById('theater').classList.contains('yt-rail')), 15000);
  check(yt, 'Alex: the YouTube video loads');
  await openTable(alex.page);
  await until(async () => (await frame(alex.page)).owner === 'game', 5000);
  const ytAway = await alex.page.evaluate(() => {
    const f = document.querySelector('#player iframe')?.getBoundingClientRect();
    const g = document.getElementById('game-stage').getBoundingClientRect();
    const hit = f && document.elementFromPoint(f.left + f.width / 2, f.top + f.height / 2);
    return { iframe: !!f, w: f && Math.round(f.width), h: f && Math.round(f.height), overTable: !!f && f.left < g.right && g.left < f.right && f.top < g.bottom && g.top < f.bottom, covered: !!f && !(hit && hit.closest('#player')) };
  });
  check(ytAway.iframe && !ytAway.overTable && !ytAway.covered && ytAway.w >= 200 && ytAway.h >= 200 && (await frame(alex.page)).owner === 'game', 'DOCK2: with a table in the place the YouTube player plays beside it (≥ 200 × 200, not under the table, nothing over it)', ytAway);
  // CI7: Sam's YouTube player loads when the room's new video reaches Sam (it was checked at once and failed once).
  check(!!(await until(() => sam.page.evaluate(() => document.getElementById('theater').classList.contains('yt-rail')), 10000)), 'Sam: still has the YouTube player', await frame(sam.page));
  await leaveTable(alex.page);
  await lab(alex.page, 'frame.join');
  check(await until(() => alex.page.evaluate(() => !!document.querySelector('#player iframe') && !document.querySelector('.video-dock')), 10000), 'Alex: the table gone, the YouTube player is back in its place');

  // 5b. Card CAM13: Alex's cameras hold Alex's frame and Sam starts another YouTube video: the cameras go to their free
  // window by themselves and the new video loads for Alex. They stay out until Alex puts them back.
  await lab(alex.page, 'cam.frame', '3');
  await until(async () => (await frame(alex.page)).owner === 'camera', 5000);
  check((await frame(alex.page)).camsAt === 'frame', 'CAM13: Alex\'s cameras in the frame', await frame(alex.page));
  await sam.page.fill('#media-input', 'https://www.youtube.com/watch?v=aqz-KE-bpKQ');
  await sam.page.evaluate(() => (document.querySelector('#media-form button[value="load"]') ?? document.querySelector('#media-form button')).click());
  await until(async () => (await frame(alex.page)).owner === 'video', 10000);
  const c13 = await frame(alex.page);
  check(c13.owner === 'video' && c13.camsAt === 'free' && !c13.prompt, 'CAM13: Sam starts a video → Alex\'s cameras move to the free window, the video takes the frame', c13);
  check(await until(() => alex.page.evaluate(() => !!document.querySelector('#player iframe')), 10000), 'CAM13: the new YouTube video loads for Alex');
  // wait-ok: a check that nothing happens for a while (the cameras stay out of the frame).
  await new Promise((r) => setTimeout(r, 1500));
  check((await frame(alex.page)).camsAt === 'free', 'CAM13: the cameras stay in the free window');
  // The bar's place buttons: bigger (≥ 32 px) and named on hover.
  const btn = await alex.page.evaluate(() => {
    const b = document.querySelector('#voice-cams .cam-frame-btn');
    const r = b?.getBoundingClientRect();
    return b && { w: Math.round(r.width), h: Math.round(r.height), label: b.querySelector('.cam-btn-label')?.textContent ?? '' };
  });
  check(!!btn && btn.h >= 32 && btn.label.length > 0, 'CAM13: the frame button is ≥ 32 px with a name', btn);
  const moved1 = /true/.test(await lab(alex.page, 'frame.videoStarts'));
  const viaLab = await frame(alex.page);
  check(!moved1 && viaLab.camsAt === 'free', 'CAM13: the Test Lab hook leaves free cameras alone', viaLab);
  await lab(alex.page, 'cam.frame', '3');
  await until(async () => (await frame(alex.page)).owner === 'camera', 5000);
  const moved2 = /true/.test(await lab(alex.page, 'frame.videoStarts'));
  const viaLab2 = await frame(alex.page);
  check(moved2 && viaLab2.owner === 'video', 'CAM13: the Test Lab hook moves cameras in the frame out', viaLab2);
  await lab(alex.page, 'cam.frame', 'off');

  // 6. Shorts view (rule 4): a closed video comes back by itself there (no "Join in?"). GW-BIG: a table opened there
  // takes me to the room view and into the video's place, the Short playing on docked beside it (DOCK2).
  await lab(alex.page, 'frame.close');
  await alex.page.fill('#media-input', 'https://www.youtube.com/shorts/aqz-KE-bpKQ');
  await alex.page.evaluate(() => (document.querySelector('#media-form button[value="load"]') ?? document.querySelector('#media-form button')).click());
  const shorts = await until(() => alex.page.evaluate(() => document.documentElement.classList.contains('shorts-view')), 15000);
  check(shorts, 'Alex: the Short opens the Shorts view');
  await until(async () => (await frame(alex.page)).owner === 'video', 5000);
  const inShorts = await frame(alex.page);
  check(inShorts.owner === 'video' && !inShorts.prompt, 'Alex: in the Shorts view the frame watches again (no "Join in?")', inShorts);
  await openTable(alex.page);
  await until(async () => (await frame(alex.page)).owner === 'game' && (await alex.page.evaluate(() => !document.documentElement.classList.contains('shorts-view') && !!document.querySelector('.video-dock'))), 8000);
  const shortsGame = await frame(alex.page);
  const shortsPlace = await alex.page.evaluate(() => ({ place: document.getElementById('game-stage').dataset.place, shorts: document.documentElement.classList.contains('shorts-view'), docked: !!document.querySelector('.video-dock') }));
  check(shortsGame.owner === 'game' && shortsGame.player && shortsPlace.place === 'stage' && !shortsPlace.shorts && shortsPlace.docked, 'GW-BIG: a table opened in the Shorts view goes to the room view, in the video\'s place, the Short playing docked beside it', { shortsGame, shortsPlace });

  for (const p of [alex, sam]) check(!p.errors.length, 'no page errors', p.errors.slice(0, 2));
  await browser.close();
  console.log(fails ? `\n✗ ${fails} check(s) failed` : '\n✓ Each person\'s frame follows its own owner');
  process.exit(fails ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
