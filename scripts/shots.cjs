// Card QA1 part 3: "first look" screenshots for a PR. Takes every screen the change touched at a laptop (1366 × 768),
// a big monitor (1920 × 1080), an upright tablet (820 × 1180) and a phone (iPhone 13), and writes them with an index
// and a reviewer brief (REVIEW.md: CLAUDE.md's product rules + what to look for). A fresh reviewer (a subagent that gets
// only that folder, not the developer's reasoning) lists what looks wrong; the developer fixes or answers each line.
//
//   built site on a local server with the lab flag (CI's `wrangler dev ... --var SWM_LAB_SERVER:1`), then:
//   NODE_PATH=$(npm root -g) node scripts/shots.cjs [site] [--screens room,settings,games] [--base origin/main]
//     [--sizes laptop,desktop,tablet,phone] [--langs en,tr] [--video http://localhost:5300/video.webm] [--out dir]
//
// Without --screens it reads `git diff --name-only <base>...HEAD` and picks the screens those files show (SCREEN_FOR).
// `--screens list` prints every screen. A game screen per game: `game:<kind>` (kinds from the Test Lab's
// `games.open.<kind>` commands), `games` = all of them. Output: --out (default `.shots/<branch>`, git-ignored).
const { chromium, devices } = require('playwright');
const { fakeYouTube } = require('./harness/fake-youtube.cjs');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const argv = process.argv.slice(2);
const flag = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : fallback;
};
const SITE = argv.find((a) => /^https?:\/\//.test(a) && argv[argv.indexOf(a) - 1] !== '--video') || 'http://localhost:8787';
const VIDEO = flag('video', process.env.FILM_URL || 'http://localhost:5300/video.webm');
const LANGS = flag('langs', 'en').split(',');
const SIZES = {
  laptop: { viewport: { width: 1366, height: 768 } },
  // Card GL9: a short laptop window (1366 × 657: a browser with a bookmarks bar).
  'laptop-short': { viewport: { width: 1366, height: 657 } },
  desktop: { viewport: { width: 1920, height: 1080 } },
  // Card ROOM1 R4: a very big monitor (the room's side panel scales up there).
  wide: { viewport: { width: 2560, height: 1440 } },
  tablet: { viewport: { width: 820, height: 1180 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  phone: devices['iPhone 13'],
  'tablet-land': { viewport: { width: 1180, height: 820 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  'phone-land': devices['iPhone 13 landscape'],
  // Card PH5a: a small Android phone (360 px wide).
  'phone-small': devices['Galaxy S5'],
};
// Themes by id (themes.ts): gece = Night (the shots' usual one; a new visitor gets acikhava = Drive-In, card UI4), matinee = Balcony (THEME10), sinema / lokum … = scene themes.
const THEMES = flag('themes', 'gece').split(',');
const sizeNames = flag('sizes', 'laptop,desktop,tablet,phone').split(',');
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
const branch = (() => {
  try {
    return git('rev-parse', '--abbrev-ref', 'HEAD').replace(/[^\w.-]+/g, '-');
  } catch {
    return 'shots';
  }
})();
const OUT = path.resolve(flag('out', path.join(ROOT, '.shots', branch)));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** A phone keeps the link box in its 🔍 Search tab. */
const searchTab = async (p) => {
  if (!(await p.isVisible('#media-input'))) await p.click('#ph-tab-search');
};
/** Card SH2: start a ▶ "Popular now · Music" feed from the Queue (the chart answer is SEARCH_ITEMS' long videos). */
const startFeed = async (p) => {
  await p.route('**/api/youtube/**', (route) => route.fulfill({ json: { items: SEARCH_ITEMS.filter((i) => !i.short) } }));
  if (await p.isVisible('#ph-tab-search')) await p.click('#ph-tab-search');
  else await p.click('.tab[data-tab="queue"]');
  await p.click('#feed-open-videos');
  await p.click('#feed-pools .feed-pool[data-pool="music"]');
  await p.click('#feed-start');
  await p.waitForSelector('#feed-row-steer');
  await wait(1500);
};
const SEARCH_ITEMS = [
  { id: 'aqz-KE-bpKQ', title: 'A night walk through the old harbour, filmed in one take', channel: 'Harbour Films', duration: 1832, live: false },
  { id: 'dQw4w9WgXcQ', title: 'Night walk sounds', channel: 'Calm Channel', duration: 3605, live: false },
  { id: '9bZkp7q5F8I', title: 'Walking at night, a short', channel: 'Alex', duration: 41, live: false, short: true },
];

/** Card CAM2: join voice (no pre-join window), then the Test Lab's `camera.open` with `how`. */
const camera = async (p, how) => {
  await p.evaluate(() => {
    localStorage.setItem('opt:voiceCheck', 'skip');
    localStorage.setItem('opt:ipNotice:voice', '1');
  });
  await p.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 });
  await p.evaluate(() => document.getElementById('voice-join').click());
  await p.waitForFunction(() => !document.getElementById('voice-on').hidden, null, { timeout: 15000 });
  await p.evaluate((how) => window.__swmLab.run('camera.open', how), how);
  await wait(800);
};

/** The screens, each a way to get there from a fresh page. `room` = a fresh room as its first person (the host). */
const run = (p, id, arg) => p.evaluate(([i, a]) => window.__swmLab.run(i, a), [id, arg]);
/** Card APP31: a video's picture as YouTube gives it: 16:9 with black bars above and below (4:3). */
const STILL = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360"><rect width="480" height="360"/><g transform="translate(0 45)"><rect width="480" height="270" fill="#7fc4e8"/><circle cx="380" cy="62" r="30" fill="#fff3b8"/><path d="M0 190 120 90l90 80 80-60 190 110v50H0z" fill="#4e8f5a"/><path d="M0 220q240-50 480 10v40H0z" fill="#2f6b3f"/></g></svg>';
/** Card APP31: the Queue tab's "Pick together" button. */
const pickButton = async (p) => {
  if (await p.isVisible('#ph-tab-search')) await p.click('#ph-tab-search');
  else await p.click('.tab[data-tab="queue"]');
  await p.click('#both-open');
};
/** Sends a link from the add box without opening it (a phone keeps it on another tab). */
const sendLink = (p, link, how) => p.evaluate(([link, how]) => { document.getElementById('media-input').value = link; document.getElementById('media-form').requestSubmit(document.querySelector(`#media-form button[value=${how}]`)); }, [link, how]);
const SCREENS = {
  // TH3: the home art freezes at its middle (the Test Lab's `home.art` class), so every shot is the same frame.
  home: { what: 'Home page', go: (p) => p.goto(`${SITE}/`), after: (p) => p.evaluate(() => document.documentElement.classList.add('hm-frozen')) },
  help: { what: 'Help page', go: (p) => p.goto(`${SITE}/help.html`) },
  privacy: { what: 'Privacy policy', go: (p) => p.goto(`${SITE}/privacy.html`) },
  terms: { what: 'Terms of use', go: (p) => p.goto(`${SITE}/terms.html`) },
  extension: { what: 'Extension page', go: (p) => p.goto(`${SITE}/extension.html`) },
  join: { what: 'Join card (an invited person, before entering)', go: (p) => p.goto(`${SITE}/r/${room()}`).then(() => p.waitForSelector('#name')) },
  room: { what: 'Empty room after joining', room: true },
  // Card KB1: the keyboard shortcuts card (? outside a text box).
  shortcuts: { what: 'Keyboard shortcuts card (? pressed in the room)', room: true, after: async (p) => { await p.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur()); await p.keyboard.press('Shift+Slash'); await wait(500); } },
  invite: { what: 'Invite window (🔗 Invite)', room: true, after: (p) => p.evaluate(() => document.querySelector('#invite-btn')?.click()) },
  'games-hall': {
    what: 'Games hall (🎮: the games gallery)',
    room: true,
    video: true,
    after: async (p) => {
      await p.evaluate(() => {
        const b = [...document.querySelectorAll('#game-btn, #dock-game, #shorts-game, .room-more-game, [data-more="game"]')].find((x) => x.getBoundingClientRect().width > 0) ?? document.querySelector('#game-btn');
        b?.click();
      });
      await wait(1500);
    },
  },
  'lab-drawer': { what: 'Test Lab drawer (🐞 open)', room: true, keepLab: true, after: async (p) => { await p.waitForSelector('.debug-fab', { state: 'attached' }); await p.evaluate(() => document.querySelector('.debug-fab').click()); await wait(800); } },
  'room-video': { what: 'Room playing a video file', room: true, video: true },
  // Cinema mode (card 14) is the room's only way to hide the side panel. Computers only: a phone's room is one column
  // and a touch-only tablet doesn't offer it (it needs a mouse for its edges).
  'room-cinema': { what: 'Room playing a video in cinema mode (#side-toggle: the side panel hides, the video fills the page)', room: true, video: true, sizes: ['laptop', 'desktop'], after: (p) => p.evaluate(() => document.querySelector('#side-toggle')?.click()) },
  // Owner, 15 Dec 2026: the mouse at the top edge in cinema mode brings the top bar and the link row under it.
  'room-cinema-peek': { what: 'Cinema mode with the mouse at the top edge: the top bar, and right under it the link row (source picker, link box, ⠿, 🔍, Add to queue, Play now) on a dark card centred over the video; nothing cut, all readable', room: true, video: true, sizes: ['laptop', 'desktop'], after: async (p) => { await p.evaluate(() => document.querySelector('#side-toggle')?.click()); await wait(700); await p.mouse.move(600, 2); await wait(600); } },
  // Card SLOT1: my frame without the room's video ("Leave the video" on the rail), and a table in the video's place
  // (my video unloaded under it, ⤢ Bigger in its head).
  'frame-join': { what: 'After "Leave the video" (only for me): the video\'s place says "The room is watching … Join in?" with a Join in button', room: true, video: true, lab: 'frame.close', after: () => wait(500), keepLab: false },
  // Card CAM8: cameras that come on while a video plays open in a free window beside the video (not over it or the rail).
  'camera-arrive': { what: 'Card CAM8: a video plays, then 2 drawn cameras come on: they open in their own window beside the video (over the side panel or below it), never over the picture or the rail; the video keeps playing', room: true, video: true, sizes: ['laptop', 'desktop', 'tablet'], lab: 'cam.arrive', after: () => wait(800), keepLab: false },
  'frame-game': { what: 'A table (Classics) in the video\'s place: on a computer (card DOCK2) my video keeps playing in the lower part of the side panel, above the message box, with a "Now playing" bar and ✕ above it (never over the picture; on an upright tablet above the chat column\'s box, the table a little shorter for it, card DOCK-FIX); the table\'s head has ⤢ Bigger (mouse only) and 🪟 Frame; on a phone (PH5b) the table takes the whole screen: no video, no tabs, 💬 and 🎙 in its head', room: true, video: true, lab: 'games.open.classics', after: () => wait(1500), keepLab: false },
  // Card DOCK2: ⤢ big mode (the side panel hidden): the video in a small corner window of the video's place.
  'frame-game-big': { what: 'Card DOCK2: a table in the video\'s place made big (⤢, the side panel hidden): my video keeps playing in a small window in a corner of the table (320 px wide; card DOCK-FIX: never over a card, button or word of the table, else the table makes a strip for it on its right or foot), a "Now playing" bar with ✕ above the picture; nothing over the picture', room: true, video: true, sizes: ['laptop', 'desktop'], lab: 'games.open.classics', after: async (p) => { await wait(1500); await p.evaluate(() => document.querySelector('#game-stage .game-big')?.click()); await wait(800); }, keepLab: false },
  // Card ROOM1 R1 / R3: my table closed: its note sits at the games button (never over the logo), and the chat's
  // "opened a table" card (greyed, "The table closed" under its line) with the room's activity shown.
  'table-closed': {
    what: 'A table I opened and then closed (⏹ Close table): the "<name> closed the table" note beside the games button, and in the chat the greyed table card and the activity lines',
    room: true,
    video: true,
    lab: 'games.open.classics',
    after: async (p) => {
      await wait(1500);
      await p.evaluate(() => localStorage.setItem('opt:chatEvents', '1'));
      await p.evaluate(() => document.querySelector('.debug-fab[aria-expanded="true"]')?.click());
      await p.evaluate(() => [...document.querySelectorAll('#game-stage button')].find((b) => /Close table|Masayı kapat/.test(b.getAttribute('aria-label') || b.title || ''))?.click());
      await wait(500);
      await p.evaluate(() => document.querySelector('.dialog-backdrop .btn.danger, .dialog-backdrop button.danger')?.click());
      await p.evaluate(() => {
        const b = document.getElementById('chat-events');
        if (b && b.getAttribute('aria-pressed') !== 'true' && !b.hidden) b.click();
      });
      await wait(600);
    },
    keepLab: false,
  },
  // Card AP1: the browser refused to play with sound, so the video runs muted and offers it in one tap. The Test Lab's
  // pretend rule stands in for the browser (`player.autoplay refuse-sound`, which takes an argument, hence `after`).
  'sound-pill': {
    what: 'A video the browser started muted (no gesture yet): the "🔊 Tap for sound" pill over the playing video, clear of the player\'s own bar',
    room: true,
    video: true,
    after: async (p) => {
      await p.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 });
      await p.evaluate(() => window.__swmLab.run('player.autoplay', 'refuse-sound'));
      await p.evaluate(() => document.querySelector('.debug-fab[aria-expanded="true"]')?.click());
      await p.waitForFunction(() => !document.getElementById('sound-tap')?.hidden, null, { timeout: 15000 });
      await wait(900);
    },
  },
  // Card EC1: the "Video ended" dialog (autoNext off, a video just ended), opened through the Test Lab over a video file.
  // Card MUS5: "📷 Songs from a screenshot" after reading the bundled sample (the Test Lab's ocr.sample).
  'shot-list': { what: 'Card MUS5: "📷 Songs from a screenshot" after reading a sample playlist screenshot (9 made-up songs): the picture, the song lines in an editable box, "＋ Another screenshot", "Add 9 to the queue"; it opens from the search-source menu ("▶ YouTube ▾" → 📷, card MUS6) or a picture pasted into the link box; no 📷 button in the add-box row', room: true, lab: 'ocr.sample open', after: () => wait(400), keepLab: false },
  // Card MUS2: a Spotify list link in the add box → the "can't open from a link" card under it.
  'music-card': { what: 'Card MUS2: a Spotify playlist link was pasted in the add box: under it a card says Moviemigo can\'t open Spotify lists from a link, with "📷 From a screenshot" (main), "Paste the song names" and a YouTube Music tip, and a ✕', room: true, after: async (p) => { await searchTab(p); await p.fill('#media-input', 'https://open.spotify.com/playlist/0LabSampleList0000000'); await p.click('#media-form button[value=enqueue]'); await p.waitForSelector('.music-card.in-add'); } },
  // Card VIDEO-WHY: a video that does not play here, with something waiting; a pasted link that is gone.
  'video-fault': { what: 'Card VIDEO-WHY: the room\'s YouTube video may not play on other sites, another one waits in the queue: in the video\'s place a card says why, with "Next video" (main) and "Open on YouTube"; the player behind it is hidden (black)', room: true, after: async (p) => { await sendLink(p, 'https://www.youtube.com/watch?v=VidRefused1', 'load'); await p.waitForSelector('#player-error.on-player:not([hidden])', { timeout: 15000 }); await sendLink(p, 'https://www.youtube.com/watch?v=VidPlays001', 'enqueue'); await p.waitForSelector('#player-error [data-fault=next]'); await wait(700); } },
  'link-gone': { what: 'Card VIDEO-WHY: a pasted YouTube link whose video does not exist: nothing is added, a card under the add box says so, with "Add anyway" and ✕; the link stays in the box', room: true, after: async (p) => { await searchTab(p); await p.fill('#media-input', 'https://www.youtube.com/watch?v=LabLinkGone'); await p.click('#media-form button[value=enqueue]'); await p.waitForSelector('.music-card[data-answer]'); await wait(400); } },
  // Card CLEAR-WIN: windows over the page are solid, here in a look whose panels are see-through.
  'profile-window': { what: 'Card CLEAR-WIN: the window of my profile (top right avatar) in the Drive-In look, whose panels let its scene shine through: the window itself is solid, no word behind it can be seen through it', room: true, sizes: ['laptop', 'desktop', 'tablet'], after: async (p) => { await p.evaluate(() => (document.documentElement.dataset.theme = 'acikhava')); await p.click('.profile-btn'); await wait(500); } },
  'end-card': { what: 'The "Video ended / ▶ Play next / Close" dialog after a video ended (the next one does not start by itself)', room: true, video: true, lab: 'endcard.show', after: () => wait(600), keepLab: false },
  // Card QA6 (1): the same dialog when nothing else is queued ("Nothing else in the queue", "↻ Watch again").
  'end-card-last': { what: 'The "Video ended" dialog when the queue ran out ("Nothing else in the queue", "↻ Watch again" / Close)', room: true, video: true, lab: 'endcard.show last', after: () => wait(600), keepLab: false },
  // Card UI2: the rail's ⋯ with its one "⏩ Speed" row opened into the speed picker (computers: the rail opens at the
  // video's right edge).
  'rail-speed': {
    what: 'The rail\'s ⋯ menu beside a playing video, its "⏩ Speed · 1×" row opened into the speed picker (ready speeds, − value +)',
    room: true,
    video: true,
    sizes: ['laptop', 'desktop', 'tablet-land'],
    after: async (p) => {
      const w = await p.evaluate(() => { const r = document.querySelector('.player-wrap').getBoundingClientRect(); return { r: r.right, t: r.top, h: r.height }; });
      await p.mouse.move(w.r - 220, w.t + w.h / 2);
      await p.mouse.move(w.r - 20, w.t + w.h / 2, { steps: 5 });
      await p.click('#dock-more');
      await p.click('#dock-speed-row');
    },
  },
  // Card SR2: the link box's results and the ⠿ Sources picker. YouTube's answer is a fixed list (no quota, no network).
  sources: { what: '"What are we watching?" (card SRC2): ⠿ opens 12 big tiles with category chips, in the video\'s place (a sheet on a phone); YouTube is the source in use (✓)', room: true, after: async (p) => { await searchTab(p); await p.click('#media-sources'); await p.waitForSelector('#sources-pop:not([hidden]) .sources-tile'); } },
  'sources-youtube': {
    what: '"What are we watching?" while a YouTube video plays (card SRC-DOCK): the picker takes the video\'s place, 4 a row; the YouTube player sits in the lower part of the side panel above the message box (≥ 200 × 200; on an upright tablet above the chat column\'s box); nothing may cover it (the player is a stand-in black box here)',
    room: true,
    sizes: ['laptop', 'desktop', 'tablet'],
    after: async (p) => {
      await p.fill('#media-input', 'https://www.youtube.com/watch?v=M7lc1UVf-VE');
      await p.click('#media-form button[value="load"]');
      await wait(2500);
      await p.click('#media-sources');
      await p.waitForSelector('#sources-pop:not([hidden]) .sources-tile');
    },
  },
  'sources-video': {
    what: '"What are we watching?" while a video file plays (card SRC-DOCK): the picker in the video\'s place; the video (a colour test picture) keeps playing in the lower part of the side panel, 16:9 at the panel\'s width, above the message box; nothing covers it',
    room: true,
    sizes: ['laptop', 'desktop', 'tablet'],
    after: async (p) => {
      await p.fill('#media-input', VIDEO);
      await p.click('#media-form button[value="load"]');
      await p.waitForSelector('#player video', { timeout: 15000 });
      await wait(2500);
      await p.click('#media-sources');
      await p.waitForSelector('#sources-pop:not([hidden]) .sources-tile');
      await wait(300);
    },
  },
  'search-source': {
    what: 'Card SRCPICK: the compact source picker inside the search box opened: "▶ YouTube ▾" at the box\'s left edge, the list (▶ YouTube ✓, 🎞️ Vimeo, 📻 Radio, 🌐 Web), then "📷 Songs from a screenshot" with its one-line hint (card MUS6) and the footer "Pasting a link from any site also works"; ⠿ (the big tiles) still beside the box',
    room: true,
    after: async (p) => {
      await searchTab(p);
      await p.click('#src-pick');
      await p.waitForSelector('.src-pick-pop:not([hidden])');
    },
  },
  'sources-music': { what: '"What are we watching?" filtered by the Music chip (YouTube Music, Radio only)', room: true, after: async (p) => { await searchTab(p); await p.click('#media-sources'); await p.waitForSelector('#sources-pop:not([hidden]) .sources-tile'); await p.click('.srcp-chip[data-chip="music"]'); } },
  'search-results': {
    what: 'YouTube results under the link box while a video file plays: a tap on a row plays it, "＋ Queue" beside each row queues it (the second row was just queued)',
    room: true,
    video: true,
    after: async (p) => {
      await p.route('**/api/youtube/search**', (route) => route.fulfill({ json: { items: SEARCH_ITEMS } }));
      await searchTab(p);
      await p.fill('#media-input', 'night walk');
      await p.press('#media-input', 'Enter');
      await p.waitForSelector('#search-results .search-row');
      await p.click('#search-results .search-row:nth-child(2) .search-queue');
    },
  },
  // Card SH2: the room's feed in the Queue and its window (YouTube's answers are the fixed list above).
  'feed-queue': {
    what: 'The Queue ("Up next") with a ▶ video feed running: its row with ⏸, 🧭 Steer and ✕ above the queued videos',
    room: true,
    after: async (p) => {
      await startFeed(p);
      await p.keyboard.press('Escape');
    },
  },
  'song-list': {
    what: 'Card MUS3: a pasted song list (Test Lab songs.paste, lab matches): the first song plays with "♪ Wrong song?" beside Next in the now-playing bar (no extra line); the Queue shows the next song found ahead (its title, "From your list" + Wrong song?) and the rest as songs still to find (♪, "Found when it’s next", ▶ off); the note under the link box',
    room: true,
    after: async (p) => {
      await p.evaluate(() => window.__swmLab.run('songs.paste', '6'));
      await p.waitForFunction(() => document.querySelector('.song-now') && document.querySelectorAll('#queue .song-row').length >= 5, null, { timeout: 10000 }).catch(() => {});
      if (await p.isVisible('.tab[data-tab="queue"]')) await p.click('.tab[data-tab="queue"]');
      if (await p.isVisible('#ph-tab-search')) await p.click('#ph-tab-search');
    },
  },
  'feed-drawer': {
    what: 'Card FD1: the feed drawer on the right (a half sheet on a phone) before starting: 1 What to watch, 2 Where they come from (🎵 Music picked, ✓), 3 Country, the "Will play" line and ▶ Start feed; no backdrop, the room stays visible',
    room: true,
    after: async (p) => {
      if (await p.isVisible('#ph-tab-search')) await p.click('#ph-tab-search');
      else await p.click('.tab[data-tab="queue"]');
      await p.click('#feed-open-shorts');
      await p.click('#feed-pools .feed-pool[data-pool="music"]');
      await wait(400);
    },
  },
  // Card APP31: "Pick together" beside the video (a sheet under it on a phone), with a friend who says yes to all.
  ...Object.fromEntries(
    [
      ['both-start', 'the start: what it is, six topics, my own words; YouTube\'s credit line at the foot', async (p) => { await pickButton(p); await p.waitForSelector('#both .both-idea'); }],
      ['both-cards', 'a card: a cream cinema ticket with the video\'s whole picture and its title, the next one peeking out under it, No and Yes; two people take part', async (p) => { await run(p, 'both.start'); await run(p, 'friends.pick'); await p.waitForFunction(() => document.querySelectorAll('#both .both-face').length === 2); }],
      ['both-match', 'both said yes: the ticket\'s halves have come together in a warm light, the two faces under it; it closes by itself', async (p) => { await run(p, 'both.start'); await run(p, 'friends.pick'); await p.waitForFunction(() => document.querySelectorAll('#both .both-face').length === 2); await p.evaluate(() => { const real = window.setTimeout; window.setTimeout = (f, ms, ...rest) => real(f, ms === 2200 ? 60000 : ms, ...rest); }); await p.click('#both-yes'); await p.waitForSelector('.both-match'); await wait(700); }],
      ['both-all', 'my cards are all answered, my yes ones as small pictures, nobody else is in yet', async (p) => { await run(p, 'both.start'); await p.waitForSelector('.both-ticket.top'); await run(p, 'both.say', 'yyny'); await wait(500); }],
      ['both-invite', 'a friend picks: "🤖 … is picking a video · Join in · Not now" beside the video (with a video file on it)', async (p) => { await run(p, 'friends.pick'); await p.waitForSelector('#both-invite', { state: 'attached' }); await wait(400); }],
      ['hand', 'a friend holds my hand (exactly two people): a warm ring around their face above the chat and a small note once', async (p) => { await run(p, 'friends.hand'); await p.waitForSelector('[data-hand]', { state: 'attached' }); await wait(500); }],
    ].map(([id, what, after]) => [id, { what: `Card APP31, ${what}`, room: true, video: true, keepLab: false, after: async (p) => { await p.context().route(/i\.ytimg\.com\/vi\//, (route) => route.fulfill({ contentType: 'image/svg+xml', body: STILL })); await p.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 }); await run(p, 'friends.add'); await p.waitForFunction(() => document.querySelectorAll('#voice-people .together-person').length === 2); await after(p); await wait(700); } }]),
  ),
  'feed-window': {
    what: 'Card FD1: the feed drawer while a feed runs: who started it, ⏸ / ✕ for everyone, four ways to steer (described in tooltips), then the picker ("▶ Start this feed instead"; folded on a phone); the feed pill above the video',
    room: true,
    after: async (p) => {
      await startFeed(p);
      await p.click('#feed-row-steer');
      await p.waitForSelector('#feed-steer-country');
    },
  },
  'tiktok-back': {
    what: 'Back in the room after the ♪ TikTok tile opened TikTok: the "📋 Paste and play" button',
    room: true,
    after: async (p) => {
      await p.evaluate(() => (window.open = () => null));
      await searchTab(p);
      await p.click('#media-sources');
      await p.click('.sources-tile[data-source="tiktok"]');
      await p.evaluate(() => dispatchEvent(new Event('focus')));
      await p.waitForSelector('#sources-paste:not([hidden])');
    },
  },
  // Card RC1: the session recap for everyone in the video's place (Test Lab `recap.show`; the lab server skips the
  // 30 min together). The first scene (time), then the summary poster.
  ...Object.fromEntries(
    [
      ['recap-show', 'the first scene: a theatre marquee sign under the night sky (RC2 look C: gold frame, chasing bulbs, cream board reading "Now showing · Our movie night · <time> · <people>"), our logo top left, Glowbeam bottom right, the filmstrip and the controls under it; the host sees "▶ Back to the video"', 0],
      ['recap-summary', 'the last scene on the same marquee sign (every number, "⬇ Save image")', 1],
    ].map(([id, what, steps]) => [
      id,
      {
        what: `Card RC1: the session recap shown to everyone in the video's place: ${what}; the player is hidden behind it, never covered (the player is a stand-in black box here)`,
        room: true,
        after: async (p) => {
          await searchTab(p);
          await p.fill('#media-input', 'https://www.youtube.com/watch?v=M7lc1UVf-VE');
          await p.click('#media-form button[value="load"]');
          await wait(1500);
          if (await p.isVisible('#ph-tab-room')) await p.click('#ph-tab-room');
          await p.evaluate(() => window.__swmLab.run('recap.show'));
          await p.waitForSelector('.rc-stage');
          await wait(3800);
          for (let i = 0; i < steps; i++) await p.click('.rc-next');
          await wait(700);
        },
      },
    ]),
  ),
  // Card RC3: the recap's group photo (Test Lab `recap.photo`: the scene alone with made-up people and test-pattern
  // cameras; every third person has no camera and shows the avatar). Get ready, then each design's keepsake at 2, 4,
  // 6 and 10 people.
  'photo-ready': {
    what: 'Card RC3: the group photo\'s "get ready" (10 s): the Premiere picture with 6 live spots in the video\'s place, under it the picker bar: "📸 Group photo in N s", three design thumbnails (Premiere ✓, Lantern night, Scrapbook), 📷 Camera / 🙂 Avatar / 🚫 Not me, "Remember my choice"; nothing covers a spot, nothing scrolls',
    room: true,
    after: async (p) => {
      if (await p.isVisible('#ph-tab-room')) await p.click('#ph-tab-room');
      await p.evaluate(() => window.__swmLab.run('recap.photo', '6 premiere'));
      await p.waitForSelector('.rp-scene');
      await wait(2500);
    },
  },
  ...Object.fromEntries(
    ['premiere', 'lanterns', 'scrapbook'].flatMap((design) =>
      [2, 4, 6, 10].map((n) => [
        `photo-${design}-${n}`,
        {
          what: `Card RC3: the group photo's keepsake in the ${design} design with ${n} people (a 16:9 picture: room name "Friday Film Club", "Moviemigo remembers…", the date, time together, what we watched, every name on its plaque / tag / print, the orange date stamp), under it the design chips, ⬇ Save photo and ↻ One more; spots never overlap each other or the caption, names fit`,
          room: true,
          after: async (p) => {
            if (await p.isVisible('#ph-tab-room')) await p.click('#ph-tab-room');
            await p.evaluate((arg) => window.__swmLab.run('recap.photo', arg), `${n} ${design} now`);
            await p.waitForSelector('.rp-scene[data-phase="done"]', { timeout: 10000 }).catch(() => {});
            await wait(1200);
          },
        },
      ]),
    ),
  ),
  // Card RC4: ✨ on the host's rail once the recap is ready (Test Lab `recap.button` counts 2 h together); only the host
  // shows it (a guest's button is 🙋 "Ask the host for the recap").
  'recap-button': {
    what: 'Card RC4: the room with a video after 2 hours together: the host\'s ✨ on the rail beside the video (tooltip "✨ Show the recap to everyone", a small gold dot), nothing over the video, nothing offering itself',
    room: true,
    after: async (p) => {
      await searchTab(p);
      await p.fill('#media-input', 'https://www.youtube.com/watch?v=M7lc1UVf-VE');
      await p.click('#media-form button[value="load"]');
      await wait(1500);
      if (await p.isVisible('#ph-tab-room')) await p.click('#ph-tab-room');
      await p.evaluate(() => window.__swmLab.run('recap.button'));
      await p.waitForFunction(() => [...document.querySelectorAll('#dock-recap, #shorts-recap')].some((b) => !b.hidden), null, { timeout: 8000 }).catch(() => {});
      await p.hover('#dock-recap').catch(() => {});
      await wait(600);
    },
  },
  // Card FR1: "Rate the film" (Test Lab `film.rate`: on the film page the rail's ⭐ starts it): the first question
  // (half stars, 3.5 chosen), then the results card after the host answered and pressed "Show the results now".
  'rate-ask': {
    what: 'Card FR1 + FR2: "Rate the film": the ticket-like window with the first question "Your score" (five stars, 3.5 chosen, "3.5 / 5", the hint says everyone sees the scores), the step dots, "Not now", "Question 1 of 6" and "Next ›"; the room behind is dimmed',
    room: true,
    after: async (p) => {
      await p.evaluate(() => window.__swmLab.run('film.rate'));
      await p.waitForSelector('.fr-card.fr-ask');
      await p.locator('.fr-half').nth(6).click(); // 3.5 stars, in any language
      await p.mouse.move(0, 0);
      await wait(300);
    },
  },
  'rate-word': {
    what: 'Card FR2: the last question "Describe the film in one word": a text box with a hint ("e.g. gripping"), "‹ Back", "Question 6 of 6" and "Send ✓"',
    room: true,
    after: async (p) => {
      await p.evaluate(() => window.__swmLab.run('film.rate'));
      await p.waitForSelector('.fr-card.fr-ask');
      await p.locator('.fr-half').nth(7).click();
      await p.click('.fr-next');
      for (let i = 0; i < 4; i++) await p.click('.fr-skip');
      await p.waitForSelector('input.fr-word');
      await wait(300);
    },
  },
  'rate-offer': {
    what: 'Card FR2: the end of a long film (faked): a calm card at the bottom for the host, "🎟️ The film is over. Rate it together?" with "No thanks" and "⭐ Rate it"; no dimmed backdrop, the room stays usable',
    room: true,
    after: async (p) => {
      await p.evaluate(() => window.__swmLab.run('rate.filmEnded'));
      await p.waitForSelector('.fr-offer');
      await wait(600);
    },
  },
  // Card FR3: the results card with made-up answers (Test Lab `rate.demo`): 4 people, 8 with long names (two rows of
  // seats), and everyone giving the same score (one "🟰 Same score for everyone" tile).
  'rate-demo-4': { what: 'Card FR3 (design A): the results card with 4 people: seats, the two verdict tiles (🤝 Split / 🙈 Nope!), again, picks next, the cloud', room: true, lab: 'rate.demo 4', after: () => wait(500), keepLab: false },
  'rate-demo-8': { what: 'Card FR3: the results card with 8 people and long names: two rows of four seats, names cut with "…", nothing scrolls', room: true, lab: 'rate.demo 8', after: () => wait(500), keepLab: false },
  'rate-demo-same': { what: 'Card FR3: everyone gave the same score: one "🟰 Same score for everyone" tile instead of most / least', room: true, lab: 'rate.demo same', after: () => wait(500), keepLab: false },
  'rate-results': {
    what: 'Card FR3 (design A, "verdict tiles"): the results card for one person: the average with stars, "from 1 person", the seat (face, name, own ★), the "Liked it most / least" tiles, who picks the next film, again (👍 · 🤔 · 👎), the typed word as a cloud, "Why? Tell each other in the chat", "Close for everyone" and "💬 To the chat"',
    room: true,
    after: async (p) => {
      await p.evaluate(() => window.__swmLab.run('film.rate'));
      await p.waitForSelector('.fr-card.fr-ask');
      await p.locator('.fr-half').nth(8).click(); // 4.5 stars
      await p.click('.fr-next');
      await p.click('.fr-most .fr-chip');
      await p.click('.fr-skip');
      await p.click('.fr-again .fr-chip');
      await p.click('.fr-nextpick .fr-chip');
      await p.fill('input.fr-word', 'Gripping');
      await p.click('.fr-next');
      await p.waitForSelector('.fr-results', { timeout: 8000 });
      await wait(300);
    },
  },
  // Card NX5: a film page without the extension: the dialog (no 🪟), then the one clean card in the frame.
  'film-dialog': {
    what: 'Card NX5: a film page link pasted without the extension: the dialog "This link is a web page" with 🧩 Get the extension, Add anyway and Cancel (no "Watch in a window")',
    room: true,
    after: async (p) => {
      await searchTab(p);
      await p.fill('#media-input', 'https://example.com/films/demo.html');
      await p.press('#media-input', 'Enter');
      await p.waitForSelector('#ext-dialog[open]');
    },
  },
  'film-noext': {
    what: 'Card NX5: the film page card without the extension, in the frame: "🌐 example.com" once, one line "This video plays on its own site. Get the Moviemigo extension to watch it together in sync." and ONE button "🧩 Get the extension". A phone / tablet (can\'t install it) shows instead "This site needs the Moviemigo extension on a computer (Chrome, Edge or Brave)." with no button and a small "Open the site" link',
    room: true,
    after: async (p) => {
      await searchTab(p);
      await p.fill('#media-input', 'https://example.com/films/demo.html');
      await p.press('#media-input', 'Enter');
      await p.waitForSelector('#ext-dialog[open]');
      await p.click('#ext-add');
      await p.waitForSelector('#external:not([hidden]) #external-noext', { state: 'attached' });
      if (await p.isVisible('#ph-tab-room')) await p.click('#ph-tab-room');
      await wait(500);
    },
  },
  // Card FD1b: the Shorts view with a ♾ Shorts feed running: the rail in three labelled groups, "N left" under ▲, the
  // feed pill above the Short (never on the player), the phone's bar with ♾ Feed.
  'shorts-feed': {
    what: 'Card FD1b: the Shorts view while a ♾ Shorts feed runs: the rail in three labelled groups (Talk · Watch · Room; labels beside the icons when there is room), ♾ Feed marked on, "N left" under ▲, no feed pill (UI4); on a phone the bar 💬 Chat · 😀 React · ♾ Feed · ▲ N left ▼ · ⋯ More (the player is a stand-in black box here)',
    room: true,
    sizes: ['laptop', 'desktop', 'tablet', 'phone'],
    after: async (p) => {
      const shorts = ['9bZkp7q5F8I', 'aqz-KE-bpKQ', 'dQw4w9WgXcQ', 'M7lc1UVf-VE', 'jNQXAC9IVRw', 'kJQP7kiw5Fk'].map((id, i) => ({ id, title: `Short ${i + 1}`, channel: 'Alex', duration: 30 + i, live: false, short: true }));
      await p.route('**/api/youtube/**', (route) => route.fulfill({ json: { items: shorts } }));
      if (await p.isVisible('#ph-tab-search')) await p.click('#ph-tab-search');
      else await p.click('.tab[data-tab="queue"]');
      await p.click('#feed-open-shorts');
      await p.click('#feed-pools .feed-pool[data-pool="music"]');
      await p.click('#feed-start');
      await p.waitForFunction(() => document.documentElement.classList.contains('shorts-view'));
      await p.keyboard.press('Escape');
      await wait(1500);
    },
  },
  'shorts-more': {
    what: 'Card UI4: the Shorts view with the rail\'s ⋯ More pressed: the room\'s More menu beside the rail (Invite first, Settings last), whole inside the window; on a phone the bar\'s ⋯ sheet',
    room: true,
    sizes: ['laptop', 'desktop', 'tablet', 'phone'],
    after: async (p) => {
      await searchTab(p);
      await p.fill('#media-input', 'https://www.youtube.com/shorts/aqz-KE-bpKQ');
      await p.click('#media-form button[value=load]');
      await p.waitForFunction(() => document.documentElement.classList.contains('shorts-view'));
      await p.waitForTimeout(800);
      await p.evaluate(async () => window.__swmLab.run('shorts.more'));
      await p.waitForTimeout(300);
    },
  },
  'shorts-chat': {
    what: 'The Shorts view on a computer with 💬 open: the room\'s chat as a panel right of the rail and the seats (never over the video)',
    room: true,
    sizes: ['laptop', 'desktop', 'tablet-land'],
    after: async (p) => {
      await searchTab(p);
      await p.fill('#media-input', 'https://www.youtube.com/shorts/aqz-KE-bpKQ');
      await p.click('#media-form button[value=load]');
      await p.waitForFunction(() => document.documentElement.classList.contains('shorts-view'));
      await p.click('#shorts-chat-btn');
      for (const text of ['This one is great', 'Next one please!']) {
        await p.fill('#chat-input', text);
        await p.press('#chat-input', 'Enter');
      }
      await p.locator('#chat-input').blur();
      await wait(800);
    },
  },
  'chat-delete': {
    what: 'Card MSG1: the chat with a deleted message\'s muted line ("Alex deleted a message") and the ⋯ message menu open on my newest message ("🗑 Delete for everyone")',
    room: true,
    after: async (p) => {
      const say = async (text) => {
        await p.fill('#chat-input', text);
        await p.press('#chat-input', 'Enter');
        await p.waitForFunction((t) => [...document.querySelectorAll('#chat-list .chat-text')].some((e) => e.textContent === t), text);
      };
      await say('Oops, wrong link');
      await p.evaluate(() => window.__swmLab.run('chat.delete'));
      await p.waitForSelector('#chat-list .chat-deleted');
      await say('Hello everyone!');
      await say('Movie night at 9?');
      await p.locator('#chat-input').blur();
      const more = p.locator('#chat-list .chat-line.me .chat-more').last();
      await more.scrollIntoViewIfNeeded();
      await more.click({ force: true });
      await p.waitForSelector('.chat-menu:not([hidden])');
      await wait(300);
    },
  },
  // Card TG1: a side game's window over the side panel (Five Frames, the tallest), in voice: the compact Together card.
  'together-compact': {
    what: 'Card TG1: in voice with Five Frames open beside the chat: the Together card is compact (TG2: small faces in one row; mic, deafen, camera, 🔊, Leave and Share icons in one row), clear above the game window',
    room: true,
    sizes: ['laptop', 'desktop'],
    after: async (p) => {
      await p.evaluate(() => {
        localStorage.setItem('opt:voiceCheck', 'skip');
        localStorage.setItem('opt:ipNotice:voice', '1');
      });
      await p.evaluate(() => document.getElementById('voice-join').click());
      await p.waitForFunction(() => !document.getElementById('voice-on').hidden, null, { timeout: 15000 });
      await p.evaluate(async () => {
        const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
        document.getElementById('game-btn').click();
        await sleep(200);
        document.querySelector('#game-menu [data-tab="side"]')?.click();
        await sleep(100);
        document.querySelector('#game-menu [data-solo="word"]')?.click();
        for (let i = 0; i < 60 && !document.querySelector('#game-stage .ff .ff-key'); i++) await sleep(100);
      });
      await wait(900);
    },
  },
  // Card CAM2: my camera on (the Test Lab's drawn picture, the window folded before), and a refused camera's message.
  'camera-on': { what: 'Card CAM2: in voice with my camera on (a drawn test picture): my camera window shows it, even though it had been folded with "−" before', room: true, after: (p) => camera(p, 'fold') },
  // Card CAM3: the camera window as a grid (the Test Lab's drawn cameras: 5 = 3 + 2) and as 4 (2 × 2).
  'camera-grid': { what: 'Card CAM3 + CAM10: the one camera window with 5 drawn test cameras: a grid of tiles all the same size, 3 on top and 2 centred below, never more lower down; it can be resized from any edge', room: true, after: async (p) => { await p.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 }); await p.evaluate(() => window.__swmLab.run('camera.grid', '5')); } },
  'camera-grid-4': { what: 'Card CAM3: the camera window with 4 drawn test cameras: 2 × 2', room: true, after: async (p) => { await p.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 }); await p.evaluate(() => window.__swmLab.run('camera.grid', '4')); } },
  // Card CAM4: the camera window is ≥ 90 % camera with 1–6 cameras (Test Lab `cam.layout`), pinned, a strip, on hover.
  ...Object.fromEntries(
    [1, 2, 3, 4, 5, 6].map((n) => [
      `camera-${n}`,
      { what: `Card CAM4: a fresh camera window with ${n} drawn test camera${n > 1 ? 's' : ''}: every tile the same size (CAM10), the window hugs them (≥ 90 %; about 80 % with a shorter, centred last row); the title strip shows only on hover`, room: true, after: async (p) => { await p.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 }); await p.evaluate((n) => window.__swmLab.run('cam.layout', `${n} grid`), n); } },
    ]),
  ),
  // Card CAM5 + CAM10: the cameras in the frame (the video's place) with 1–6 people (the first drawn camera is me).
  ...Object.fromEntries(
    [1, 2, 3, 4, 5, 6].map((n) => [
      `camera-frame-${n}`,
      { what: `Card CAM5 + CAM10: ${n} camera${n > 1 ? 's' : ''} in the frame (the video's place, like Meet / Zoom): ${n === 1 ? 'only me, big' : n === 2 ? 'the friend fills it, I am small in the bottom-right corner' : 'every tile, mine too, is the same size; a shorter last row is centred (empty corners are fine), 4 = 2 × 2, 6 = 3 + 3'}; no scrollbars`, room: true, sizes: ['laptop', 'desktop', 'tablet'], after: async (p) => { await p.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 }); await p.evaluate((n) => window.__swmLab.run('cam.frame', String(n)), n); } },
    ]),
  ),
  'camera-menu': {
    what: 'Card CAM5: 3 cameras in their window with ⋯ open: grid / small row, minimize, back to the default place, pop out',
    room: true,
    sizes: ['laptop', 'desktop'],
    after: async (p) => {
      await p.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 });
      await p.evaluate(() => window.__swmLab.run('cam.layout', '3 grid'));
      await p.evaluate(() => document.querySelector('#voice-cams .cam-more')?.click());
      await p.waitForTimeout(200);
    },
  },
  'camera-pin': { what: 'Card CAM4: 4 cameras with the first pinned (📌): it is the big one, the other three a strip beside it, all inside the window', room: true, after: async (p) => { await p.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 }); await p.evaluate(() => window.__swmLab.run('cam.layout', '4 pin')); } },
  'camera-strip': { what: 'Card CAM4: 4 cameras as a strip (▭): one row of small cameras', room: true, after: async (p) => { await p.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 }); await p.evaluate(() => window.__swmLab.run('cam.layout', '4 strip')); } },
  'camera-tile-menu': {
    what: 'Cards CAM9c + CAM9d: 2 cameras in the frame (my friend big, me small in the corner), my friend\'s own menu open from a click on their camera (📌 pin, 🙈 hide for me); each camera has one ⋮ at its bottom left beside its name, never under my corner tile or clashing with another camera\'s',
    room: true,
    sizes: ['laptop', 'desktop'],
    after: async (p) => {
      await p.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 });
      await p.evaluate(() => window.__swmLab.run('cam.frame', '2'));
      await p.evaluate(() => window.__swmLab.run('cam.tileMenu'));
      await p.waitForTimeout(200);
    },
  },
  // Card CAM14: the place buttons' names are tags under them (no button grows or pushes another); the camera count is
  // a pill inside the corner; after a ✕ on the call window, ⋯ offers "Show cameras on other tabs".
  'camera-place-tag': {
    what: 'Card CAM14: 2 cameras in the frame, the pointer on ⛶: its name "Fullscreen" shows as a small tag under the button and no button moved or grew; the camera count at the top left is a pill set in from the corner, not glued to the edge',
    room: true,
    sizes: ['laptop', 'desktop'],
    after: async (p) => {
      await p.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 });
      await p.evaluate(() => window.__swmLab.run('cam.frame', '2'));
      await p.waitForTimeout(300);
      const tile = await p.evaluate(() => {
        const b = document.querySelector('#voice-cams .cam-tile')?.getBoundingClientRect();
        return b ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : null;
      });
      if (tile) await p.mouse.move(tile.x, tile.y);
      await p.waitForTimeout(200);
      const r = await p.evaluate(() => {
        const b = document.querySelector('#voice-cams .cam-fs-btn')?.getBoundingClientRect();
        return b ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : null;
      });
      if (r) await p.mouse.move(r.x, r.y);
      await p.waitForTimeout(400);
    },
  },
  'camera-menu-tabs': {
    what: 'Card CAM-TABS: the cameras\' ⋯ menu (in the frame) always offers the toggle "✓ Show cameras on other tabs" (the call window on a tab switch, like Meet); the same switch as Settings → Sound & camera',
    room: true,
    // The phone has no camera frame and no Document Picture-in-Picture (the item is never offered there).
    sizes: ['laptop', 'desktop', 'tablet'],
    after: async (p) => {
      await p.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 });
      await p.evaluate(() => window.__swmLab.run('cam.frame', '2'));
      await p.waitForTimeout(300);
      await p.evaluate(() => document.querySelector('#voice-cams .cam-more')?.click());
      await p.waitForTimeout(300);
    },
  },
  'camera-menu-tabs-off': {
    what: 'Card CAM-TABS: the same ⋯ menu after the toggle was turned off: "Show cameras on other tabs" without ✓',
    room: true,
    sizes: ['laptop', 'desktop'],
    after: async (p) => {
      await p.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 });
      await p.evaluate(() => localStorage.setItem('opt:callPip', '0'));
      await p.evaluate(() => window.__swmLab.run('cam.frame', '2'));
      await p.waitForTimeout(300);
      await p.evaluate(() => document.querySelector('#voice-cams .cam-more')?.click());
      await p.waitForTimeout(300);
    },
  },
  'camera-hover': {
    what: 'Card CAM4 + CAM5 + CAM9d: the pointer over a camera: the title strip (count, then only 📷, in / out of the frame, ⛶ and ⋯) lies over the top of the pictures and the tile shows its own ⋮ at its bottom left beside its name',
    room: true,
    after: async (p) => {
      await p.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 });
      await p.evaluate(() => window.__swmLab.run('cam.layout', '3 grid'));
      const r = await p.evaluate(() => {
        const b = document.querySelector('#voice-cams .cam-tile')?.getBoundingClientRect();
        return b ? { x: b.left + b.width / 2, y: b.top + b.height / 2 } : null;
      });
      if (r) await p.mouse.move(r.x, r.y);
      await p.waitForTimeout(300);
    },
  },
  // Card VC4: past 4 cameras the chat shows one note (the Test Lab's voice.crowdNote), room activity lines hidden.
  'voice-crowd-note': { what: 'Card VC4: the chat note shown once when a room has more than 4 cameras or 6 people in voice (room activity lines hidden: only the note shows)', room: true, after: async (p) => { await p.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 }); await p.evaluate(() => { localStorage.setItem('opt:chatEvents', '0'); return window.__swmLab.run('voice.crowdNote', '5 5'); }); } },
  // Card PTT1: in voice with push-to-talk on and the key changed to B: the key button and 🪟 Talk window show.
  // Card TG2: the Together card in voice (no title, no counter, icon buttons) and its 🔊 sound settings window.
  'together': {
    what: 'Card TG2: in voice, the Together card: faces, then mic, deafen, camera, 🔊 sound settings, Leave (an icon with a name) and Share (an icon); no "Together" title and no "Voice 1/8" counter',
    room: true,
    sizes: ['laptop', 'desktop', 'tablet', 'phone'],
    after: async (p) => {
      await p.evaluate(() => {
        localStorage.setItem('opt:voiceCheck', 'skip');
        localStorage.setItem('opt:ipNotice:voice', '1');
      });
      await p.evaluate(() => document.getElementById('voice-join').click());
      await p.waitForFunction(() => !document.getElementById('voice-on').hidden, null, { timeout: 15000 });
    },
  },
  'stream-offered': {
    what: 'Card STREAM-CARD (pick A): a friend (Sam) shares a screen, I have not pressed Watch: one row under the voice buttons "LIVE Sam · Screen · 👁 1/4", then one wide "▶ Watch stream" (the only accent-coloured button); nothing cut',
    room: true,
    after: async (p) => { await p.waitForFunction(() => !!window.__swmLab && !!document.getElementById('stream-card'), null, { timeout: 20000 }); await p.evaluate(() => window.__swmLab.run('stream.card', 'show:offered')); await wait(300); },
  },
  'stream-watching': {
    what: 'Card STREAM-CARD (pick A): I watch Sam\'s stream and I am the host: line one, then the stream\'s own volume (🔊 + slider, takes the width), "Stop watching" (eye-off; its words from 340 px), ⋯',
    room: true,
    after: async (p) => { await p.waitForFunction(() => !!window.__swmLab && !!document.getElementById('stream-card'), null, { timeout: 20000 }); await p.evaluate(() => window.__swmLab.run('stream.card', 'show:watching')); await wait(300); },
  },
  'stream-mine': {
    what: 'Card STREAM-CARD (pick A): I stream my screen: "LIVE You · Screen · sound on · 👁 1/4", then the quality (Smooth) and a red-outlined "■ End stream"',
    room: true,
    after: async (p) => { await p.waitForFunction(() => !!window.__swmLab && !!document.getElementById('stream-card'), null, { timeout: 20000 }); await p.evaluate(() => window.__swmLab.run('stream.card', 'show:mine')); await wait(300); },
  },
  'stream-full': {
    what: 'Card STREAM-CARD (pick A): 4 of 4 watch and I have not: the count is red, "▶ Watch stream" is faded',
    room: true,
    after: async (p) => { await p.waitForFunction(() => !!window.__swmLab && !!document.getElementById('stream-card'), null, { timeout: 20000 }); await p.evaluate(() => window.__swmLab.run('stream.card', 'show:full')); await wait(300); },
  },
  'stream-nosound': {
    what: 'Card STREAM-CARD (pick A): I watch a stream without sound: the 🔊 is crossed, faded and disabled, the slider faded (title: "This stream has no sound")',
    room: true,
    after: async (p) => { await p.waitForFunction(() => !!window.__swmLab && !!document.getElementById('stream-card'), null, { timeout: 20000 }); await p.evaluate(() => window.__swmLab.run('stream.card', 'show:nosound')); await wait(300); },
  },
  'stream-host': {
    what: 'Card STREAM-CARD (pick A): the host\'s ⋯ open over the card: "■ Stop stream for everyone" in red; it is not on the card\'s face',
    room: true,
    after: async (p) => { await p.waitForFunction(() => !!window.__swmLab && !!document.getElementById('stream-card'), null, { timeout: 20000 }); await p.evaluate(() => window.__swmLab.run('stream.card', 'show:host')); await p.evaluate(() => window.__swmLab.run('stream.card', 'menu')); await wait(300); },
  },
  'sound-settings': {
    what: 'Card TG2: the 🔊 sound settings window open under the voice buttons: push-to-talk switch, its key (B), 🪟 Talk window, voices volume, "Microphone, camera and speaker", a note that noise suppression is always on',
    room: true,
    sizes: ['laptop', 'desktop', 'tablet'],
    after: async (p) => {
      await p.evaluate(() => {
        localStorage.setItem('opt:voiceCheck', 'skip');
        localStorage.setItem('opt:ipNotice:voice', '1');
        localStorage.setItem('opt:ptt', '1');
      });
      await p.evaluate(() => {
        const box = document.getElementById('voice-ptt');
        box.checked = true;
        box.dispatchEvent(new Event('change'));
        document.getElementById('voice-join').click();
      });
      await p.waitForFunction(() => !document.getElementById('voice-on').hidden, null, { timeout: 15000 });
      await p.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 });
      await p.evaluate(() => window.__swmLab.run('voice.pttKey', 'KeyB'));
      await p.evaluate(() => window.__swmLab.run('together.layout', 'sound'));
    },
  },
  'kick-dialog': { what: 'Card UX7: the host presses ✕ "Remove from room" on Alex: our own centred dialog names the person and says what happens (never the browser\'s "<address> says:" box)', room: true, keepLab: true, after: async (p) => { await p.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 }); await p.evaluate(() => void window.__swmLab.run('ui.kickDialog', 'Alex')); await p.waitForSelector('.confirm-dialog'); await wait(300); } },
  // Card APP3: a friend whose phone is locked (the phone app), as the host sees it.
  'people-away': { what: 'Card APP3: People and the faces above it with three friends, one of them away (their phone is locked): "🌙 Away" under the name, a 🌙 on the face, both faces dimmer, no 👑 button on that row', room: true, keepLab: true, after: async (p) => { await p.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 }); await p.evaluate(() => window.__swmLab.run('friends.add3')); await p.waitForFunction(() => document.querySelectorAll('#members .person').length >= 4, null, { timeout: 15000 }); await p.evaluate(() => { document.querySelector('.tab[data-tab="people"]')?.click(); return window.__swmLab.run('friends.away', '1 60'); }); await p.waitForSelector('#members .person.away', { state: 'attached' }); await wait(400); } },
  'people-away-sheet': { what: 'Card APP3, the phone\'s People sheet (a tap on the faces opens it) with three friends, one away: "🌙 Away" under the name, the face dimmer, no 👑 button on that row', room: true, keepLab: true, sizes: ['phone', 'phone-small'], after: async (p) => { await SCREENS['people-away'].after(p); await p.click('#voice-people'); await p.waitForSelector('#members .person.away .where-away', { state: 'visible' }); await wait(500); } },
  'camera-refused': { what: 'Card CAM2: 📷 pressed and the browser refused the camera: a message next to the 📷 says why and how to allow it', room: true, after: (p) => camera(p, 'blocked') },
  ...Object.fromEntries(
    ['me', 'view', 'room', 'rules', 'schedule', 'sound', 'about'].map((sec) => [
      `settings-${sec}`,
      { what: `Settings → ${sec}`, room: true, lab: `settings.${sec}` },
    ]),
  ),
};
/** Which screens a changed file shows (first match wins; a file nobody maps shows the main room screens). */
const SCREEN_FOR = [
  [/^docs\/|\.md$|^\.github\/|^scripts\/(?!shots)/, []],
  [/^apps\/web\/src\/ui\/chat\.ts$/, ['chat-delete', 'room']],
  [/^apps\/web\/src\/ui\/(ptt-key|talk-window)/, ['sound-settings', 'together', 'room']],
  [/^apps\/web\/src\/ui\/(people|presence)\.ts$/, ['people-away', 'people-away-sheet', 'kick-dialog']],
  [/^apps\/web\/src\/ui\/confirm\.ts$/, ['kick-dialog']],
  [/^apps\/web\/src\/ui\/(live|stream-card)/, ['stream-offered', 'stream-watching', 'stream-mine', 'stream-full', 'stream-nosound', 'stream-host', 'together', 'room']],
  [/^apps\/web\/src\/ui\/(voice|cam-)/, ['together', 'sound-settings', 'camera-on', 'camera-frame-1', 'camera-frame-2', 'camera-frame-3', 'camera-frame-4', 'camera-frame-5', 'camera-frame-6', 'camera-menu', 'camera-1', 'camera-2', 'camera-3', 'camera-4', 'camera-5', 'camera-6', 'camera-pin', 'camera-strip', 'camera-hover', 'camera-grid', 'camera-refused', 'room']],
  [/^apps\/web\/src\/ui\/together-compact/, ['together', 'together-compact', 'room']],
  [/^apps\/web\/public\/help/, ['help']],
  [/^apps\/web\/public\/privacy/, ['privacy']],
  [/^apps\/web\/public\/terms/, ['terms']],
  [/^apps\/web\/public\/extension|^apps\/extension\//, ['extension']],
  [/^apps\/web\/src\/(home|app)\.|^apps\/web\/index\.html|^apps\/web\/src\/styles\.css|^apps\/web\/src\/themes/, ['home', 'join', 'room']],
  [/^apps\/web\/src\/ui\/(shortcuts|keys)\./, ['shortcuts', 'room-video']],
  [/^apps\/web\/src\/ui\/video-fault/, ['video-fault']],
  [/^apps\/web\/src\/ui\/link-ask/, ['link-gone']],
  [/^apps\/web\/src\/ui\/end-card/, ['end-card', 'end-card-last']],
  [/^apps\/web\/src\/ui\/shot-/, ['shot-list', 'room']],
  [/^apps\/web\/src\/ui\/music-/, ['music-card', 'shot-list']],
  [/^apps\/web\/src\/ui\/cam-(float|place)/, ['camera-arrive', 'camera-grid', 'camera-tile-menu', 'camera-place-tag', 'camera-menu-tabs', 'camera-frame-1', 'camera-hover']],
  [/^apps\/web\/src\/ui\/(both|drawer|lab-cards)\./, ['both-start', 'both-cards', 'both-match', 'both-all', 'both-invite']],
  [/^apps\/web\/src\/ui\/hand\./, ['hand']],
  [/^apps\/web\/src\/ui\/(feed-window|feed-row|shorts-feed|drawer)/, ['feed-drawer', 'feed-window', 'feed-queue', 'shorts-feed']],
  [/^apps\/web\/src\/shorts\.css$/, ['shorts-feed', 'shorts-chat', 'shorts-more']],
  [/^apps\/web\/src\/ui\/recap-photo/, ['photo-ready', ...['premiere', 'lanterns', 'scrapbook'].flatMap((d) => [2, 4, 6, 10].map((n) => `photo-${d}-${n}`))]],
  [/^apps\/web\/src\/ui\/recap/, ['recap-show', 'recap-summary', 'recap-button']],
  [/^apps\/web\/src\/ui\/film-rate/, ['rate-ask', 'rate-word', 'rate-results', 'rate-demo-4', 'rate-demo-8', 'rate-demo-same', 'rate-offer']],
  [/^apps\/web\/src\/ui\/(search|sources|source-pick|result-row|vimeo-results|radio)/, ['sources', 'search-source', 'sources-youtube', 'sources-video', 'sources-music', 'search-results', 'tiktok-back']],
  [/^apps\/web\/src\/ui\/settings|^apps\/web\/src\/ui\/room-more/, ['settings-me', 'settings-view', 'settings-room', 'settings-rules', 'settings-sound', 'settings-about']],
  [/^apps\/web\/src\/ui\/(frame-owner|video-dock)/, ['frame-join', 'frame-game', 'frame-game-big']],
  [/^apps\/web\/src\/ui\/(song-list|queue)/, ['song-list']],
  [/^apps\/web\/src\/games\/|^packages\/shared\/src\/games\//, ['games']],
  [/^apps\/web\/src\/(room\.|ui\/|phone|tablet|i18n)/, ['join', 'room', 'room-video', 'room-cinema', 'sound-pill']],
  [/^apps\/web\//, ['room']],
];
let roomSeq = 0;
const room = () => `shots${Date.now().toString(36)}${roomSeq++}`;

function pickScreens(gameKinds) {
  const asked = flag('screens');
  if (asked === 'list') {
    console.log([...Object.keys(SCREENS), 'games', ...gameKinds.map((k) => `game:${k}`)].join('\n'));
    process.exit(0);
  }
  let names;
  if (asked) names = asked.split(',');
  else {
    const base = flag('base', 'origin/main');
    const files = git('diff', '--name-only', `${base}...HEAD`).split('\n').filter(Boolean);
    names = [];
    for (const f of files) {
      const hit = SCREEN_FOR.find(([re]) => re.test(f));
      for (const s of hit ? hit[1] : ['room']) if (!names.includes(s)) names.push(s);
    }
    console.log(`${files.length} changed files since ${base} → ${names.join(', ') || 'no screens'}`);
  }
  // `games` = every game, `game:<kind>` = one.
  return names.flatMap((n) => (n === 'games' ? gameKinds.map((k) => `game:${k}`) : [n]));
}

/** A fresh room as its first person, with the Test Lab (?debug=1) so a lab command can open a screen. */
async function enterRoom(page, s) {
  await page.goto(`${SITE}/r/${room()}?debug=1`);
  await page.waitForSelector('#name');
  await page.fill('#name', 'Alex');
  await page.click('#name-form button.primary');
  await page.waitForSelector('.room-title-dot[data-status="open"]', { state: 'attached', timeout: 20000 });
  await wait(1200);
  // The room's intro fades out on its own; a shot must not catch it mid-fade.
  await page.waitForFunction(() => !document.querySelector('.swm-intro'), null, { timeout: 8000 }).catch(() => {});
  if (s.video) {
    // The link box is in the "＋ Add" sheet on a phone (hidden until opened): fill and press it from the page.
    await page.evaluate((url) => {
      const input = document.querySelector('#media-input');
      input.value = url;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      document.querySelector('#media-form button[value="load"]').click();
    }, VIDEO);
    await page.waitForFunction(() => document.querySelector('.room')?.classList.contains('has-item'), null, { timeout: 15000 }).catch(() => {});
    await wait(2500);
  }
}

async function lab(page, id) {
  await page.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 });
  // "id arg" runs the command with an argument (e.g. "endcard.show last").
  const [cmd, ...rest] = id.split(' ');
  const r = await page.evaluate(([c, a]) => window.__swmLab.run(c, a).then((l) => ({ dir: l.dir, text: l.text }), (e) => ({ dir: 'error', text: String(e) })), [cmd, rest.join(' ') || undefined]);
  if (r.dir !== 'lab') throw new Error(`${id}: ${r.text}`);
  // The lab's own drawer would cover the screen: close it.
  await page.evaluate(() => document.querySelector('.debug-fab[aria-expanded="true"]')?.click());
  await wait(900);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  // A fake microphone and camera, so the voice screens can join (CAM2).
  const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
  // The game kinds the lab can open (no list to keep in step by hand).
  const probe = await browser.newPage();
  await enterRoom(probe, {});
  await probe.waitForFunction(() => !!window.__swmLab, null, { timeout: 20000 }).catch(() => {});
  const gameKinds = await probe.evaluate(() => (window.__swmLab?.list() ?? []).map((c) => c.id).filter((id) => id.startsWith('games.open.')).map((id) => id.slice('games.open.'.length)));
  await probe.close();
  const screens = pickScreens(gameKinds);
  const index = [];
  const problems = [];
  for (const name of screens) for (const theme of THEMES) {
    const s = name.startsWith('game:') ? { what: `Game: ${name.slice(5)} (opened over a playing video file, where it opens by default)`, room: true, video: true, lab: `games.open.${name.slice(5)}` } : SCREENS[name];
    if (!s) {
      problems.push(`unknown screen "${name}" (--screens list)`);
      continue;
    }
    for (const size of sizeNames.filter((n) => !s.sizes || s.sizes.includes(n))) {
      for (const lang of LANGS) {
        const ctx = await browser.newContext({ ...SIZES[size] });
        // Card QA5: YouTube's player is the test stand-in (a black box, card CI4), as in every harness: a blocked or slow
        // real YouTube showed the network's own white page in the player and made reviewers report it.
        await fakeYouTube(ctx, { errors: { VidRefused1: 101 } });
        await ctx.addInitScript(({ lang, theme }) => {
          // Also runs in a YouTube frame (the Shorts screens), where storage is off limits.
          try {
            for (const [k, v] of Object.entries({ lang, theme, name: 'Alex', avatar: 'wizard', 'opt:autoInvite': '0', tipsSeen: '1', extUpdateSeen: '9', 'snackBar:howSeen': '1', 'windowGarden:howSeen': '1', 'fiveFrames:howSeen': '1' })) localStorage.setItem(k, v);
          } catch {}
        }, { lang, theme });
        const page = await ctx.newPage();
        page.on('pageerror', (e) => problems.push(`${name} ${size} ${lang}: page error ${e.message}`));
        const file = `${name.replace(/[^\w-]+/g, '_')}-${size}-${lang}${theme === 'gece' ? '' : `-${theme}`}.png`;
        // PH4: a sideways phone covers everything but the video with the turn-upright note, so a sideways phone gets
        // there upright and is turned for the picture.
        const turnAfter = size.endsWith('-land') && SIZES[size].isMobile && SIZES[size].viewport.width < 1000;
        if (turnAfter) await page.setViewportSize({ width: SIZES[size].viewport.height, height: SIZES[size].viewport.width });
        try {
          if (s.room) await enterRoom(page, s);
          else await s.go(page);
          if (s.lab) await lab(page, s.lab);
          if (s.after) await s.after(page);
          if (turnAfter) await page.setViewportSize(SIZES[size].viewport);
          await wait(700);
          // The Test Lab opened the screen; its 🐞 is not part of what a person sees.
          if (!s.keepLab) await page.addStyleTag({ content: '#debug-panel-root { display: none !important; }' });
          await page.screenshot({ path: path.join(OUT, file) });
          index.push({ name, what: s.what + (theme === 'gece' ? '' : ` · theme ${theme}`), size, lang, file });
          console.log(`ok   ${file}`);
        } catch (e) {
          problems.push(`${name} ${size} ${lang}: ${String(e.message ?? e).split('\n')[0]}`);
          console.log(`FAIL ${file}: ${String(e.message ?? e).split('\n')[0]}`);
        }
        await ctx.close();
      }
    }
  }
  await browser.close();

  // The index (what each picture is) and the reviewer's brief.
  const rules = fs.readFileSync(path.join(ROOT, 'CLAUDE.md'), 'utf8');
  const product = rules.slice(rules.indexOf('## 6. Product rules'), rules.indexOf('## 7.'));
  const sizesLine = sizeNames.map((n) => `${n} ${SIZES[n].viewport.width}×${SIZES[n].viewport.height}`).join(', ');
  fs.writeFileSync(
    path.join(OUT, 'index.md'),
    `# Screens (${branch})\n\nSite: ${SITE} · sizes: ${sizesLine} · languages: ${LANGS.join(', ')}\n\n` +
      index.map((i) => `- \`${i.file}\`: ${i.what} (${i.size}, ${i.lang})`).join('\n') +
      (problems.length ? `\n\n## Not taken\n\n${problems.map((p) => `- ${p}`).join('\n')}\n` : '\n'),
  );
  fs.writeFileSync(
    path.join(OUT, 'REVIEW.md'),
    `# First look: reviewer brief\n\nYou are seeing this product for the first time. You get only the screenshots in this folder (\`index.md\` says ` +
      `what each one is) and the product rules below, not the developer's reasoning. Look at every picture at its size and ` +
      `list what looks wrong to a person using it, one line each: \`<file>: <what is wrong> (<rule or reason>)\`.\n\n` +
      `Look for: anything cut off or overlapping; a scrollbar inside a view that should fit; text too small or too faint to ` +
      `read; anything over a YouTube player; a free window over the video; a button whose purpose is unclear or that ` +
      `looks pressable but isn't; leftover or doubled controls; technical words in the UI; a layout that differs between ` +
      `sizes for no reason; empty space that looks broken; untranslated text (in a Turkish picture, English words; in an ` +
      `English one, Turkish). Say "nothing wrong" for a picture only after looking at all of it.\n\n` +
      `Taken with no mouse over the page: on a computer the control column beside the video (the rail) and the player's ` +
      `bar show only while the mouse is over the video, so their absence in a computer picture is not a fault by itself. ` +
      `The screens open as the room's first person (the host), with nobody else in the room.\n\n` +
      `---\n\n${product}`,
  );
  console.log(`\n${index.length} screenshots → ${OUT} (index.md, REVIEW.md)${problems.length ? `\n${problems.length} not taken:\n  ${problems.join('\n  ')}` : ''}`);
  process.exit(problems.length ? 1 : 0);
})();
