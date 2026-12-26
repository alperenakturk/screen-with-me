# Status history (archive of `STATUS.md`, card DOCS2)

Moved here verbatim on 11 Nov 2026 by card DOCS2 (`OPTIMIZATION.md` step 6): the whole old `STATUS.md` above its
"Testing in the cloud" section (which stayed in `STATUS.md`): the old header, the task queue with every finished item,
the design sweep, the Lab test round, every per-release block of the owner's hand tests (ticked and unticked), the
last full test pass, the old pending decisions and the short history. The live file is `docs/internal/STATUS.md`; its
"Owner's hand tests" list is the one ordered list of what is still open, and points back here for detail. Nothing here
was edited.

## Old header (11 Nov 2026)
> Last update: 2 Nov 2026. Site and extension **0.9.95** (renamed to Sidelit). The owner moved to a **new Claude
> account** on 28 Oct 2026: the old account's sessions and memory are gone, everything needed is here, in
> `ROADMAP.md` and in `CLAUDE.md`. The owner mostly works from **cloud sessions** (claude.ai/code). Update this file
> (keep it short) whenever a task is finished.

## Working with the owner (summary; details in CLAUDE.md)
- Talk in Turkish, simply; Alperen is a student learning JS/HTML/CSS and often follows from the phone.
- Everything on GitHub in English (commits, branches, PRs, docs, code comments).
- Make technical decisions yourself and say why; ask about money/accounts/publishing/legal/naming.
- Every task: code → tests (unit, e2e, real Chrome when needed) → PR → merge when CI is green → check the deploy run in
  Actions → short Turkish report (done / tried / waiting for / next). If the extension changed, bump
  `apps/extension/package.json` (same number as the site footer).
- Likes running big, separate topics (research, design alternatives) in separate sessions; summarize their results.

## Current direction
**The 1.0 plan is in `ROADMAP.md`** (owner's plan, 28 Oct 2026): polish existing features, zero known bugs,
security hardening, legal/name/policies, consistency (English-first repo), operations, then 1.0 in the Chrome Web
Store together with the domain and the final name. New feature areas wait until then unless the owner asks.
**Focus (2 Nov 2026): `ROADMAP.md` "Focus: now / next / frozen" decides what to pick from the queue below.** Work
only on its "Now" items (in order); "Next" items wait for 0.9.94, "Frozen" ones for 0.9.95; new ideas go to "Ideas
waiting for the owner's pick", never straight into the work.

## Task queue (continue from the first unchecked item; keep it in sync with the session's task list)
- [x] Game Studio (session 16 Nov, 16:20; handoff at the end of it):
  [x] #491 `claude/drag-capture` merged (drag/hover, proportions; harness `withMouse`, game-windows `laptop/sea/float`; state-based waits).
  [x] #483 `claude/gmp-b-players` GMP b merged (e2e `duel-many` / `sea-many`, sweep `duelSix` / `seaSix`); hand test 27p sent to the Planner.
  [x] #493 `claude/stage-lazy` games window as a lazy chunk merged (room JS 139.1 → 124.8 kB).
  [x] #496 `claude/gt1-tutorials` (card GT1): "❓ How to play" in the head, fuller cards, Test Lab `games.tutorial`.
  Green → merge → deploy check → card GT1 to the archive. Quiz's cards wait for Game Studio 2's QZ2.
Owner's feedback from friends' real use (28 Oct 2026). Details in `ROADMAP.md` §1 "Feedback round 1".
- [x] Record the plan, conventions and this queue (CLAUDE.md, ROADMAP, STATUS).
- [x] Separate session: name brainstorm + inspiration page (results → `docs/internal/name-ideas.md`).
- [x] Separate session: security review of custom emojis across rooms and WebRTC IP exposure (results →
  `docs/internal/security-review-1.md`).
- [x] **0.9.83** quick fixes: extension popup button opens a new tab (doesn't replace our room tab); "your extension
  is outdated" shown to an up-to-date extension (friend had to reinstall); film ducking off by default + only on real
  speech (clicks must not trigger it); film-page cover flash.
- [x] **0.9.84** voice/camera bugs (+ friends' "random mic on": reconnect turned a muted mic back on): tiles drop and come back (maybe when a game is opened/closed); the same person
  appears with 2–3 camera tiles (one frozen); own camera visible in a slot even when hidden; small audio glitches.
- [x] **0.9.85** Meet/Discord-style controls: mic/camera toggles under the camera tiles while watching; per-person
  mute and volume; host can kick from the tile; pin a camera; hide my own camera; resize tiles horizontally and
  vertically.
- [x] **0.9.86** security review 1 fixes (separate session, owner approved): custom emojis stay in their room +
  optional local "My collection"; IP notice before peer-to-peer voice / streams; CSP and security headers, frame
  guard, `Origin` check, per-IP limits, GIF metadata stripped (details: `security-review-1.md` "Outcome").
- [x] **0.9.87** settings: ⚙️ button to the right of the profile picture; remove the ⚙️ next to the tabs and the
  settings inside the profile menu; scheduled start redesigned as "Film time" (quick picks, countdown card, invite
  with the time). Started in another session (WIP commit on `claude/focused-franklin-ye6g2g`), finished here (the WIP
  crashed the room: `$('#settings-open')` looked inside `app`). Also from round 3: avatar changes only on "Tamam";
  empty "Bu odada" sticker tab no longer opens the file picker; "Neden?" / hint bubbles close on click, Esc, scroll.
- [x] **0.9.88** feedback round 2–3 (owner, 28 Oct 2026): **rooms are independent** (name and avatar per room: changing
  them in one room must never change another room; only things the owner names, like the sticker collection, are
  shared); send images in chat; links in chat are clickable, ask "you
  are leaving this page" first and open in a new tab (our room tab stays); voice join / leave appear in the room
  activity like pause / play; clicking myself in the "Together" card while in voice said "you are not in voice" (bug)
  → show my own controls instead.
- [x] **0.9.89** extension toolbar icon: outside a room's film tab the popup only offered "Open Sidelit" (home page
  in a new tab) even with a room open; now "🏠 Odama dön" switches to the open room tab (home page as second button).
  Test: `scripts/harness/popup/run.cjs`.
- [x] **0.9.90** film page (owner, 29 Oct 2026): 🏠 / 👁 / 🎯 in the middle of the top bar; scrolling the room view
  made the film video slide out of its frame → the room view now fits the window and doesn't scroll.
Versions count in a fourth part from now on (0.9.90.1, …; CLAUDE.md "Release checklist").
- [x] **0.9.90.1 + 0.9.90.3 fullscreen "one remote" — site part 0.9.90.1, film-page part 0.9.90.3 (known players'
  bars hidden in fullscreen, our catcher takes the clicks, our volume sets the film's, "⚙ Filmin ayarları"). (owner chose option A, 29 Oct 2026; proposal page
  https://claude.ai/artifact/Bz44cRGfCnExTPwtaZGtc7):** YouTube without its own controls (`controls=0`), our bar is the
  only one (adds YouTube quality/captions); on the film page the known players' control bars are hidden (JW Player,
  Video.js, Plyr, native) with "⚙ Filmin ayarları" to bring theirs back for subtitles/quality, unknown players fall
  back to "video above our bar"; fullscreen messages flow up from the message box (newest closest to it). Also fixes
  the two YouTube bugs (controls linger, YouTube volume doesn't work).
- [x] **0.9.90.5 camera/voice: layout 2 "free tiles"** (owner chose it, 29 Oct 2026; proposal page
  https://claude.ai/artifact/UPW29vM3kkGvWKD9hkBTrm): every person's camera is its own small window (drag anywhere,
  resize both ways, show big, hide — for me only), "line them up" and "back to default" buttons, a switch to the strip
  layout; person menu adds pin myself, hide anyone (for me), size presets; a pre-join check with mic / camera /
  speaker choice and "join muted / with camera"; a person whose connection drops keeps a "reconnecting" tile.
  Done in 0.9.90.5: every camera its own window (drag / resize / double click back in line), ⊞ line up, ↺ default,
  ▣ one window, pill with 🎙 / 📷, size presets and "hide (for me only)" in the person menu, pin myself, a
  "reconnecting" tile, fullscreen fade. Still open: the pre-join check below.
- [x] **0.9.90.6 pre-join voice check** (rest of layout 2): small window before joining voice: camera preview, mic
  level, which mic / camera / speaker, "join muted" / "join with camera", "don't ask again".
- [x] **0.9.90.2 sound effects** (owner, 29 Oct 2026; proposal page with three families
  https://claude.ai/artifact/SPrx6qse6qiKJGJCynqdfy): owner chose family A (warm pad, like the intro) for voice + room
  events and family B (glass marimba) for games; rules as proposed (Settings → My screen switch + volume, on at 70 %;
  room sounds at half volume while the film plays; one sound per burst; nothing queued before the first click) + quiet
  extras for the Draw & Guess hint letter, wrong guesses and my locked quiz answer. Details: CLAUDE.md "Sound effects".
- [x] **0.9.90.4 YouTube search inside the app** (key added by the owner to GitHub Secrets `YOUTUBE_API_KEY`,
  29 Oct 2026): words + Enter in the link box → results under it (row = queue, "▶ Şimdi aç" = now). Worker
  `/api/youtube/search` (24 h cache per words, quota flag 10 min, `SEARCH_LIMIT` 10/min/IP), deploy job uploads the
  secret, privacy policy section. Quota ≈ 100 searches/day (101 units each), resets at midnight Pacific time; when
  it runs out the box says so, links still work, search reopens by itself. A higher quota needs Google's compliance
  audit (owner, before 1.0, with the domain and terms of use).
- [ ] **Shorts scrolling, really good** (owner, 29 Oct 2026: "working is not enough, make it great"; Reels / TikTok are
  **not** planned for now): scrolling feel and speed, preloading the next short, an endless feed (filling the queue
  from Shorts links / a channel or playlist), phone swipe, timing so everyone lands on the same short together.
  First a real-browser pass of today's Shorts view with a list of problems, then fixes.
  Done in 0.9.90.1: same YouTube player reused between shorts (no rebuild), phone swipe, wheel over the video.
  Next: preload the following short in a hidden player; endless feed (needs the API key: "Shorts about …" fills the
  queue; also paste many links at once); everyone lands on the new short together (measure the gap).
  Done in 0.9.90.7: paste many links at once (up to 30, film pages left out), next short's thumbnail fetched ahead.
  Still open: measuring the landing gap and a hidden preload player need real YouTube playback (the owner's Chrome or
  a session with googlevideo allowed; headless Chromium here can't decode YouTube's H.264).
- [x] **0.9.90.8** owner's feedback on the camera pill (screenshot, 29 Oct 2026): turning my camera off must not
  remove the pill while I'm in voice (mic etc. from inside the video); the pill grows / shrinks; a stream button in
  it; no plain "camera stream" any more, a screen stream can show my camera in its corner instead.
- [x] **0.9.90.9** owner's idea for Shorts: no camera tiles/grid there; a person's camera shows inside their seat's
  avatar circle; only 🎙 / 📷 in the bottom bar; seats a little bigger.
- [x] **0.9.91** (owner's "go up one", 29 Oct 2026): right rail ends with the video card; endless Shorts feed on the
  YouTube search API; line icons for mic / camera / stream instead of emojis.
- [x] **0.9.91.1 player controls, option A** (owner chose it on https://claude.ai/artifact/SjcRcwoKd8n93W1cK4c6TC,
  29 Oct 2026): YouTube, video files and the film page keep their own player bar (quality, caption language,
  chapters back; the film is never made smaller); in fullscreen our buttons are a vertical dock on the right (talk ·
  together · watch, line icons, named buttons, one 😀 button); our own bar stays only for Shorts and the sync test.
  Harnesses: embed 101/101 (new dock checks), voice 66, voice shell 28, live, sound; unit 204; e2e green except the
  local-only YouTube title check.
- [x] **0.9.91.2 phones** (owner, 29 Oct 2026: "the phone experience should be great, everything in its place"):
  app-like room on an upright phone (video on top, chat scrolls inside with its box on screen, link box folds into
  ＋ while something plays, "Birlikte" in one row, cameras in a swipeable row), every menu a bottom sheet, iPhone
  fullscreen without the browser's (`.pseudo-fs`), turning the phone sideways opens fullscreen (setting, on by
  default; Android also locks landscape after ⛶), compact dock when held sideways, Shorts fit the screen, 16 px
  inputs (no iOS zoom), push-to-talk hidden on touch, phone note on the home page's extension card. Harness
  `scripts/harness/phone/run.cjs` 19/19. Built to grow: phone styles in `phone.css`, device facts in `device.ts`, the
  store-app path in `docs/internal/apps.md` (Play TWA first, App Store needs report / block + push).
- [x] **0.9.91.3 scrollbar on the film** (owner's friend, 30 Oct 2026: a scrollbar on the right edge of the film in
  fullscreen on a film page): some players' boxes can scroll, and grown to the hole they drew a scrollbar over the
  film. The extension's focus CSS now hides scrollbars in the player box and inside it (menus still scroll
  with the wheel; the box's overflow stays unclipped, clipping it once cut off subtitles). The embed test page's player box scrolls like those players; embed harness 102/102.
- [x] **0.9.91.13 owner's feedback round 3 (30 Oct 2026):** a game open while the Shorts view opens moves to the free
  window, sized to fit right of the upright video, and stays free back in the room view (it broke the view before);
  the Shorts bar has 🎮 (the hub opens above it, games there are free windows; phones: large); our own players
  (Shorts in the room view, the sync test) get the dock with ⏯ and volume instead of the old bottom bar (the catcher
  stays: click = play / pause, wheel scrolls); a new Shorts feed takes the old feed's Shorts out of the queue
  (`feedAdded:<room>`); an outdated extension shows a dot on the top bar's "Eklenti" link and a one-time note
  (`ext-update.ts`, compares `data-swm-extension` with `/extension-version.json`), and the extension page explains
  that ↻ only re-reads the old folder. Research session (Shorts sources, Reels, TikTok) merged as
  `docs/internal/short-video-research.md`. Harnesses: phone (feed switch), voice, embed; unit 231.
- [x] **0.9.91.15 voice on film pages (owner, 30 Oct 2026: "my mic is not detected or very quiet on another site",
  "Chrome asks many permissions", "I want to pick mic / camera / headphones myself, on the film page too"):** the
  offscreen voice used the default device (device ids differ per origin), so a headset chosen on the site was ignored
  there. Picks are now also saved by name (`opt:micName` / `opt:camName` / `opt:speakerName`) and sent to offscreen
  (`{op:'pick'}`), which opens the device with that label (falls back to the default); 🎛 on myself on the film page
  lists the extension's devices (`{op:'devices'}`) and switches in place. The permission window asks microphone and
  camera in one prompt, and the site's pre-join check does too when both are still unanswered. Harnesses: voice 65,
  voice shell (new 🎛 checks), embed 106.
- [x] **0.9.91.16 owner's feedback (30 Oct 2026):** voice and cameras no longer drop and come back when the room
  connection breaks or a new version is deployed (the server gives a reconnect its member id back; the direct
  connections stay; probably what the owner saw during the 0.9.91.15 deploy); a Short opened while someone watches
  in fullscreen leaves fullscreen and shows the Shorts view; a pinned camera in the one-window layout is a spotlight
  (big left, others in a strip, all inside the window); the share menu shows over the floating cameras;
  `name-ideas.md` and the "English first" language rule (branch `claude/name-ideas`, never merged) brought to main.
  Harnesses: voice 67, voice shell 30, embed 106, e2e handover (+3 checks).
- [x] **0.9.91.15 free stream window (owner, 30 Oct 2026):** the stream window is dragged anywhere in the video,
  resized from its corner (16:9), popped out onto the page (⧉ / ⤓) and remembered per place (video / page /
  fullscreen); in fullscreen it stays inside the video; the streamer can hide their own preview (🙈, viewers still see
  it). `ui/live-float.ts`; harness `voice/live.mjs` 30/30.
- [x] **0.9.91.12 owner's feedback round 2 (30 Oct 2026):** search results that are Shorts (videos.list `player` with
  `maxWidth`: taller than wide + ≤ 180 s, same 1-unit call) are marked 📱 and open in the Shorts view; the Shorts
  bar's "＋ Ekle" searches Shorts only on words (`ui/shorts-search.ts`, the feed's `short=1` search; the feed now keeps
  only upright results when the shapes came); 🎙 looks off before joining voice, like 📷; the film-page permission
  window is wide (Chrome's question opens at its top left, our text sits on the right; it overlapped before).
  Harnesses: phone (search with a stand-in answer), voice, voice shell, embed; unit 231.
- [x] **0.9.91.7 owner's feedback round (30 Oct 2026)** (the games hub design went to its own session, merged as
  `docs/internal/games-hub.md`):
  - Film page: ⚙️ settings and other windows that only lose `hidden` close the hole at once (they waited for the
    1 s check); the extension's "İzlemeye başla" card sits one z-index under the overlay and follows the video (it
    covered the "Odaya dön" question: only a blurred screen). Reloading the film page keeps the room view (tested;
    the owner's report came from a removed extension).
  - The "Eklenti" button, footer links and the home page's extension door open in a new tab.
  - Real fullscreen: windows and hints added to `<body>` move into the fullscreen element (`ui/fs-layer.ts`).
  - The dock shows in the window too (video ≥ 480×360, not an upright phone; last button = fullscreen) and hides with
    the player's own bar (`dock-idle`: mouse move / paused shows it, 2.5 s rest or mouse leaving hides it; film
    frames report moves; a YouTube frame hides its moves, so there it hides 2.5 s after the mouse comes in, like
    YouTube's bar at rest; touch keeps it at 30 %). A hidden dock is no island on the film page.
  - Camera pill: only camera / layout buttons, shows only while a camera is on, cameras start attached under it and
    move with it. 📷 on the dock and the Shorts bar shows before joining and joins with the camera on.
  - Line icons in the share menu (and a switch for "camera in the corner"), `image-add` instead of 🖼️.
  - Shorts bar: 😀 Tepki tray (custom emojis + 3 recent) and "＋ Ekle" (links to the queue); fits a phone.
  - Phones offer only the plain themes (a scene theme shows as Gece there and stays saved); `device.ts` `isPhone()`.
  - Film-page microphone permission: a small popup window that asks at once and closes itself (not a tab); asking
    from the overlay would give the permission to the film site.
  Harnesses: embed 106/106 (reload, windows in front, dock hides with the film's bar), voice 65/65, voice shell 28,
  live, sound, phone 22/22, TV 31/31, unit 211; e2e green except the local-only YouTube title check.
- [x] **TV version, owner chose A + C (30 Oct 2026; hidden in 0.9.91.14, comes back after 1.0 with Google Cast):** the TV shows the room (video, messages, flying emojis, who is
  speaking, cameras) and has only basic remote controls (big button bar A); the paired **phone** is the real
  remote: typing, emojis, voice in / out, mic (push-to-talk by default: the phone mic hears the TV's speakers),
  camera, leave, settings. Purpose: one friend watches on a computer, another on the TV. Friends' voices play on
  the TV. Details `docs/internal/tv-design.md` "Decision". Steps:
  - [x] **0.9.91.4** TV test page `/tv-test` (connection, YouTube, hearing voice, mic, sound, fullscreen, remote
    keys; the owner opens it on his TV and sends a photo).
  - [x] **0.9.91.5** the TV version itself: server pairing (`TvLink` object per 6-digit code, link token, the TV
    joins as the same person, phone ⇄ TV relay; e2e `tv.mjs` 18 checks), `/tv` code + in-house QR, `/tv/<code>`
    room chooser on the phone, TV mode of the room (D-pad bar, ▲ emojis, Back, listen-only voice, speaking faces,
    big messages), phone remote card (push-to-talk, camera, TV settings, earphones mode). Harness
    `scripts/harness/tv/run.cjs` 32 checks.
  - [x] Owner tried it on his TV (30 Oct 2026): sync very slow, the TV button on the laptop is confusing.
  - [x] **Round 2** (proposal https://claude.ai/artifact/QZfFgLai4TmNSTwR1nevdN): the owner chose "A, then hide it".
  - [x] **0.9.91.14** A: TV sync profile (`SyncEngine` `relaxed`: jump at 2.5 s, 10 s cooldown, no rate nudge, the TV
    never makes the room wait; sync status line on the TV), TV button only on touch devices with a 3-step explainer;
    then **hidden**: the TV button and `/tv`, `/tv/<code>`, `/tv-test` only work with the lab switch `?tvlab=1`
    (`tv-lab.ts`), the code stays. README rows removed. ROADMAP Phase 2: "TV version with Google Cast" (with the $5
    Cast developer fee, after 1.0).
- [ ] **YouTube rule + one remote** (owner, 2 Nov 2026): nothing of ours over the YouTube player (overlays, a hidden
  player and players under 200 × 200 are against YouTube's Required Minimum Functionality); one remote instead of the
  toolbar + dock. Design page with 8 decisions: https://claude.ai/artifact/LP8aB9RzKFZh3N6sAkEDvG. **Owner's picks
  (2 Nov 2026):** 1B emojis rise from the sender's face (Together card, phone strip; small faces in the fullscreen
  rail); 2A one rail beside the video (window + fullscreen), the toolbar under the video goes, a small "hide the rail"
  button gives the video its full size back; 3A the rail holds the common buttons, details (speed, sync, next, side
  panel…) always in ⋯; 4A changed: the rail appears when the mouse moves and the video shrinks to make room, when the
  mouse rests the rail hides and the video grows back (in fullscreen); 5B notices (who paused, waits, invites, cards)
  go to the chat panel, not over the video ("who paused" is not important: it is in the chat's activity); 6 and 7 stay
  as they are (owner: Watch2Gether shows cameras over YouTube too; cameras / the stream window / the game preview are
  the owner's accepted risk at the audit); 8B film pages and video files keep today's dock over the film, hiding when
  idle. Also: the desktop room bigger (less empty space, bigger video even in the window, like Shorts), the join card
  (name + avatar) bigger. Steps: [x] 0.9.92.7 bigger room + join card; [x] 0.9.92.8 one rail (2A 3A 4A); [x] 0.9.92.9
  emojis from faces (1B) + notices in the chat (5B); [x] 0.9.93 owner's follow-up (2 Nov 2026): the rail opens when the
  mouse reaches the video's right edge and closes as soon as it leaves (not on every move), "Keep the controls open"
  pin in ⋯ + Settings → My screen replaces "Hide the controls" (the owner couldn't find the way back), emojis fly over
  the video again (1B undone: "they don't touch the content"); the notes stay in the chat (5B).
- [x] **0.9.92.6 phone feedback:** recap fits, Shorts chat half height, feed window (♾ opens it, Stop inside), camera
  row (no cameras in faces, no camera windows), real fullscreen + ⛶ in the strip + side panel in fullscreen, keyboard
  is not "sideways", one share sheet.
- [x] **0.9.93.1 bug sweep + easier start** (owner, 2 Nov 2026: "a general bug test, things that make it easier for
  users, an invite screen when I enter the room with a QR code like other watch sites; fix visual breakages; check
  Shorts, the add-to-queue part looked bad"). Screenshot sweep (home, join, room, search, settings, Shorts and its
  windows at 1920×1080, 1366×768 and a phone). Fixed: the Shorts rail's square-button rule squeezed the buttons inside
  its windows ("Add to the queue", "Start the feed" overflowed); ＋ Add ran off the screen once results came; ＋ Add is
  now box + button on one row, with a title and ✕ as a phone sheet; the "can't be played here" note sat lost at the
  top left of the Shorts view (now a small card in the empty bottom left / above the phone bar); "1 people"; the room's
  YouTube results were three cramped columns on a laptop (now two). New: the **invite window** (`ui/invite.ts`: link +
  Copy, share sheet on phones, WhatsApp, QR code, "show this when I'm alone in a room"), opening by itself when you
  enter a room nobody else is in (the first-time tips wait for it) and from 🔗 Invite; a link **pasted anywhere** in
  the room or dropped on the page goes to the queue; messages that came while the tab was in the background show as
  "(3)" in the tab's title. Test: `scripts/harness/invite/run.cjs` (22 checks), `shorts-rail` (+ window checks).
- [ ] **0.9.93.2 (owner's picks from the ideas, 2 Nov 2026; continue from the first open item):**
  [x] the YouTube rail in fullscreen (and the window): a rail window (😀, ⋯, speed, games hall) kept the rail out when
  the mouse went left onto the video, and a click on a YouTube frame never closed it → it closes 450 ms after the mouse
  leaves (not the message box with text) and when the page loses focus to the frame;
  [x] live e2e `draw.mjs` failed twice right after the 0.9.93.1 deploy (the reveal → over alarm late by > 25 s; a re-run
  passed) → Draw & Guess and Quiz move an overdue phase on with any message (the pages ping; Draw & Guess also pings
  once the time is up), the test pings like the pages;
  [x] friendly room names instead of "Room swky86r" (`friendlyRoomName`); [x] "? Shortcuts" card; [x] hand the host
  role to someone (👑 in People / the person menu); [x] "3-2-1, together" countdown before a new video; [x] "continue
  where you left off" on the home page. Not wanted now: the invite with the film time. Tests: `room-extras` harness
  (24 checks), e2e `countdown.mjs`, `host.mjs` (+ handing on), `yt-room` (+ rail windows, fullscreen).
- [x] **0.9.93.3** (owner's screenshots, 2 Nov 2026): the one camera window in fullscreen was narrow (15 % of the screen)
  and stacked the cameras; it is now at least wide enough for up to three side by side (150 px each, at most half the
  screen), in the window too, and the fullscreen default is wider (26 %). The "1.00" on each camera in the owner's
  screenshots is not ours (no such text in the code): most likely a video speed extension in the owner's browser that
  labels every video. Test: `scripts/harness/cam-fs/run.cjs` (fails on 0.9.93.2 with the owner's stacked layout).
- [x] **0.9.93.4** (owner's screenshot, 2 Nov 2026: "messages from the side like normal, not from the bottom"): in
  fullscreen chat messages over the video sat at the rail's foot, over YouTube's own bar (settings / fullscreen
  buttons). They now come down from the top right, just left of the rail, as in the window. Test: `yt-room` harness
  (+ 2 fullscreen message checks).
- [x] **0.9.93.5** (owner's screenshot, 2 Nov 2026: in fullscreen the rail stayed while YouTube's bar had gone): after
  a click on a rail button (⋯, 😀) and any key press (Esc, a shortcut) the button counted as keyboard focus and held
  the rail out for good. The rail now lets go of the focus when the mouse leaves it; only Tab users keep it. Test:
  `yt-room` harness (+ 2 checks, both fail on 0.9.93.4).
- [ ] **Ideas waiting for the owner's pick** (Claude's proposals, 2 Nov 2026; small ones were built above): (1) a
  friendly room name by default instead of "Room swky86r" (the owner names things); (2) "? Shortcuts" card listing
  the keys; (3) hand the host role to someone from the person menu; (4) a "3-2-1, together" countdown before the first
  play; (5) a "who joined" note in the tab's title too; (6) the invite window also offering "invite with the film
  time" when a film time is set; (7) a "continue watching" row on the home page for the last room.
  (8) **Debug panel** (owner, 3 Nov 2026): one hidden panel (e.g. `?debug=1`, never shown to normal users, no personal
  data) that gathers the existing pieces (`/connection` connection test, `?measure=1` Shorts measurement, `?tvlab=1`) plus
  version / environment / transport, sync stats, recent errors with a "copy" button, feature switches and "start as a
  first-time visitor", so the owner can test from the phone without a computer. Fits with the kill switch (ROADMAP §6).
  **Planner, 2 Nov 2026:** (1), (2), (3), (4), (7) were built in 0.9.93.2. Proposed to the owner on https://claude.ai/artifact/9AJXCNuwBojdibzZaX1baw: (8) debug
  panel → 0.9.94 (card under "Proposed" in `CARDS.md`); (6) → 0.9.95; (5) → not planned (the "(3)" unread count is
  already in the tab title). **Owner agreed (2 Nov 2026):** (8) → card 12, (6) → 0.9.95, (5) not planned. His new thing after the phone version is
  **cinema mode** (card 14).
  (9) **More players without the extension** (owner, 2 Nov 2026, from Watch2Gether's source menu): besides YouTube,
  play other services' official embeds on the site itself (no extension): e.g. Vimeo, Dailymotion, Twitch, SoundCloud /
  Mixcloud, podcasts, web radio, Coub, a GIF search; a source picker next to the search box ("Search in: YouTube ▾").
  Each one needs its embed / player API, terms and sync support checked first (Research). Planner: after 1.0 or
  0.9.95+, owner decides once the research is in.
  (10) **Window Garden's "film ended" seed** (Developer B, BH2, 4 Nov 2026; a game rule, so the owner's pick): today
  the seed only comes if the garden window is open in the film's last 10 s, and skipping ahead to the end also earns
  it. Options: A keep as is · B the seed whenever a film of ≥ 20 min ends while I'm in the room (game closed too) ·
  C only if most of the film was really watched. Planner's pick: B (simple, fair, no tracking of what was watched).
  (11) **Saved-room "yours" mark after a hand-over** (Developer A, BH4, 4 Nov 2026; cosmetic): after "Make host" (or
  after acting as host while the host was away) the old host's saved-room row stays marked as theirs (`mine` is
  sticky), so its ✕ warns "removing also unsaves the room" while the server rightly refuses that unsave. Planner: a
  small fix card for the next lane slot (clear `mine` on a `members` update that names another host, without flicker).
  **Done in 0.9.97.27 (BH6):** `mine` follows the host each time the room is entered; harness `saved-host`.
  (12) **A TV can keep the host role** (Developer A, BH4; TV lab only, frozen): if the host's TV stays connected after
  their phone / computer leaves, the TV holds the role and knock cards / host actions reach nobody. Planner: fix with
  the Google Cast TV version after 1.0 (ROADMAP Phase 2), not now.
- [x] **Another new thing after the phone version:** cinema mode (owner, 2 Nov 2026; card 14 in `CARDS.md`).
- [ ] **Phone version from scratch** (owner's picks 2 Nov 2026: 1A 2B 3A 4B 5A 6B 7A 8A 9A 10A 11A, "everything must fit
  our site"). [x] **0.9.92.3 step 1, the room as an app screen** (video edge to edge, faces strip with cameras, chat,
  😀 / ＋ message box, ＋ / ⋯ / Add-a-video / People sheets, settings full page, back button closes sheets; phone
  harness rewritten, 40 checks). [x] **0.9.92.4 step 2:** Shorts full height (5A: one slim bar with faces, the newest
  message, 💬 😀 ▲▼ ⋯) + sideways fullscreen dock (4B: a slim column beside the video); phone harness 53 checks. [x] **0.9.92.5 step 3:**
  full-screen games (10A), app start page (11A), first speed steps (no blur / drifting background on phones, YouTube only
  with the first video, the recap loaded when needed); phone harness 61 checks. [ ] Speed, next: lazy voice / stream
  code, a phone-only stylesheet, an automatic phone speed test (4× slower CPU) against the built site.
- [ ] (original request) **Phone version from scratch** (owner, 1 Nov 2026: "I don't like the phone version; it feels like the PC page
  squeezed onto a phone. Make it feel like an app, every feature fitting the screen, and fast"). First a design page
  with options per part (join, watching, Shorts together, chat, voice / cameras, queue / add, games, menus, speed),
  the owner picks, then the phone layer is rewritten without breaking features or the design principles.
  Options page: https://claude.ai/artifact/MsCuFRZjQ6EyDAX8YFtEQu (11 parts + speed plan; waiting for the picks).
- [ ] **Shorts: a feed from one channel; Discover by region** (owner, 1 Nov 2026, before 1.0).
- [ ] **Thanks page** (owner, 1 Nov 2026): the people who helped by testing; names only with their permission.
- [x] **0.9.92.2 bigger Shorts view on laptops** (owner chose C on https://claude.ai/artifact/FDEUP6Msgo6UbxYtAu9379):
  the Shorts bar is a rail right of the video above 860 px wide, the top bar folds under 900 px tall (⋯ or the top
  edge shows it); laptop 1366×768: video 410×728 (was 314×558), no page scroll at 1024×640 … 2560×1440; phones keep
  the bottom bar. Harnesses: phone, TikTok 8/8, voice 67/67.
- [x] **Tablet support** (owner, 31 Oct 2026, ROADMAP §1): own layout for iPad / Android tablets, separate from phones.
  Done in 0.9.96.10 (card T, owner's B): upright = video on top, chat | Together + Queue / People below, no scroll;
  sideways = the computer layout. Harness `scripts/harness/tablet/run.cjs`. The owner's real tablet is a hand test.
- [x] **Owner's guide PDF** (31 Oct 2026): everything to try, the plan to 1.0, risks and never-tested areas were sent
  to the owner as a PDF; the same items live in "Owner's hand tests" below and in ROADMAP.
- [x] **0.9.92 hotspot: the room didn't connect over the owner's phone hotspot** (owner, 31 Oct 2026: "important"; the
  phone's own data works). Research + options + decision in `hotspot-connection.md`: most likely the tethered TCP path
  loses full-size packets (MTU black hole / carrier tethering policy) while the page itself arrives over HTTP/3 (UDP);
  WebSockets always need a new TCP connection. Built an **automatic HTTP fallback** (`socket.ts` + server
  `fallback.ts`): WebSocket not open in 6 s → the same room over held GET + POST batches (same messages, rules and
  limits; games too), remembered for the tab, back to a WebSocket by itself when a probe opens. `/connection` now also
  tests a 200 kB answer, a tiny WebSocket and the fallback, and prints a `guess:`. A reload hands the member id to the
  next page (`swm:prev:<room>`). Tests: e2e `fallback.mjs`, unit `socket.test.ts`, harness `hotspot/run.mjs`.
  **Owner confirmed it works on his hotspot** (31 Oct 2026). **0.9.92.1:** `/connection`'s guess counts any HTTP/3
  request (the page's own entry is empty behind the service worker); CLAUDE.md rule "speaking Turkish never makes the
  work Turkish"; English test data in the new tests.
- [x] **0.9.91.20 first-time path** (PDF item 1; partial until the extension is in the store): one join screen
  (who is waiting + what is playing from `/api/rooms/:id/info` `people` / `count` / `playing`, avatar button next to the
  name, no separate avatar step); 3 short tips the first time in a room (invite → add a link / search → join voice,
  `ui/first-tips.ts`, `tipsSeen`); "Filme git" card notices a freshly installed extension by itself (the extension's
  new `scripting` permission injects `site-bridge.js` into open site tabs on install; the card flips to "Filme git" with
  "✓ Eklenti kuruldu!"). Left for the store version: one-click install link on that card.
- [x] **0.9.91.19 TikTok links** (PDF item 2, part 2): TikTok video links (and vm. / vt. short links, resolved by the
  Worker) play in TikTok's official embed player in the Shorts view, synced through its postMessage API, at 1×, looping
  like a Short; titles from TikTok's oEmbed; privacy policy "TikTok videos" (+ Discover / More like this). Harness
  `tiktok/run.cjs` 8/8 with a stand-in player (the cloud can't reach tiktok.com): **the owner tests a real TikTok**.
- [x] **0.9.91.18 finish Shorts, part 1** (owner, 31 Oct 2026: PDF item 2 "go all in"): YouTube's own bar in the
  Shorts view and nothing of ours over the player (owner: "its player; our menu is at the bottom"; YouTube's rules);
  emojis rise from the seats; 🎲 Keşfet (shared daily pools per category) and ✨ Bunun gibi (same channel, then title
  words) in the ♾ popup; `?measure=1` shows the switch time per Short (the owner measures with a friend; then decide on
  a hidden preload player); phones: the IP line is hidden in the Together card (it pushed the chat box off screen).
  Next: the room view's YouTube overlays (flying emojis / dock / toasts over YouTube, before the API audit), then PDF
  items 3–6 (simplify the room, camera pass, help / FAQ, "send feedback") when the owner says.
- [ ] **Browser support research** (owner's priority, 31 Oct 2026): separate session
  `session_015Fyri68eMHWNiGtk1pUdpw`, branch `claude/browser-support-research` (PR, then the owner decides what to
  build). Then the feature plan to 1.0 in this order (ROADMAP §1 "Feature plan to 1.0"): first-time path → finish
  Shorts → simplify the room → camera pass → help / FAQ → "send feedback".
- [ ] **Shorts: do everyone land on the next short together?** Measure in the owner's Chrome (needs real YouTube
  playback); then decide on a hidden preload player.
- [ ] **Remind the owner before the 1.0 submission** (owner's request, 29 Oct 2026): test the extension in **Brave and
  Edge** (install the zip, one room with a friend: room view, play/pause, voice, fullscreen; Brave Shields on).
  Full checklist: "Owner's hand tests" below; research: `docs/internal/browser-support.md`.
- [x] **Browser support research** (31 Oct 2026, `browser-support.md`); owner: "do the recommendations" →
  **0.9.91.17**: "your browser blocks direct connections" hint (`ice-watch.ts`, harness `voice/blocked.mjs`),
  extension page lists Opera / Vivaldi and says the site works in Firefox / Safari + a "voice doesn't connect" FAQ,
  Edge Add-ons steps in `web-store.md`. Left for the owner: the hand tests below, the Microsoft Partner Center account.
- [ ] After 1.0 (owner decides): Firefox extension (L), TURN relay (Phase 2). Not planned: Safari extension, Opera's
  own store.
- [ ] **Lane W, game window bugs W1–W5** (owner's screenshots, 10 Nov 2026; branch `claude/game-window-head`):
  - [x] Reproduce: 🎮 in the head opened the hall beside the hidden toolbar 🎮; "in the video's place" is a dead
    disabled button over YouTube; the free window's drag was locked to the one strip beside a YouTube player.
  - [x] Fix in `games/stage.ts` (owner's follow-up: no ⛶ in any game), Test Lab hooks, harness
    `game-window-head` (CI `games-more`); `games-youtube`, `games-sweep`, `embed` updated.
  - [x] PR #386 (0.9.97.111) merged.
  - [x] 0.9.97.112 (#390) live: side games' home beside the video, the hall from a free window, the resize corner.
  - [x] 0.9.97.114 (#393) live: side games only in the free window; a table pauses the video.
  - [ ] 0.9.97.116: MATINEE2 (Design's calmer Matinee, framed screen) + the intro no longer eats a game's first click.
    Branch `claude/matinee2`, PR, merge after .115's main run has started, deploy + live e2e + tag, report.
- [ ] **SIMP1** (lane B, branch `claude/simp1`): a calmer room screen + Settings in categories. Done: Settings
  categories (Me · My screen · Room · Room rules · Film time · Sound & camera · About), room name / count / footer
  line off the room screen, "Move to another device" in Settings → Me, IP notice removed (privacy policy + help
  wording, dated change line), join screen's links behind ⓘ, Test Lab "Settings: <category>", harness `settings`
  (CI) + `lazy-gates` / `room-more` / `move` updated, reference, Room rules in two groups (Planner's pick C),
  0.9.97.107 + CHANGELOG, PR #383. Next: green → merge → deploy check → ping lane A (Test Lab texts) and Game Studio → report.
- [ ] Game Studio, next pass: Snack Bar's "Closed until the film plays" note covers the SNACK BAR sign (all sizes; on a
  phone the bottom-left "#1 · …" is also cut off). Found by 0.9.97.119's first-look reviewer; queued by the Planner.

- [ ] **Lane A, after 0.9.97.120 (stopped 10 Nov for the usage limit; continue from here).** Pre-existing items the
  LABFAB first look found (not fixed, need cards from the Planner): (1) phone sideways with a video: the first-time tip
  bubble covers "Watch fullscreen" (iPhone SE: fully); (2) iPhone SE sideways, empty room: "No video yet" and "Run a sync
  test" cut off (fit rule); (3) the Test Lab drawer on a phone: the "Font shown" value cut off at the right, "⌘ Ctrl+K"
  shown on touch screens, the drawer says "Test Lab" in Turkish while the glossary says "Test Panosu" (the ⋯ tile follows
  the drawer); (4) shots.cjs's phone room shot catches the intro mid-fade.

## Design sweep (card 16): what was found and what happened
From Design's `docs/internal/design/sweep-1.md` and `sweep-2.md` plus lane A's own screenshots.
**Sweep 1 (0.9.96.8):**
- Fixed: `/connection` buttons wrap on a phone (#1); each check is a grid row, its value on its own line (#2); a bare
  "?" is now "—" (#3); the join card fits a sideways phone (#4); "Fullscreen when turned sideways" is hidden on phones
  where it does nothing (#5); the link box placeholder is short enough not to be cut ("Search YouTube or paste a
  link") (#6); the EN example name is "Alex paused" (#7); the room's side cards are opaque in scene themes (#9); the
  home preview's bubbles are opaque (#10 / #12, contrast); primary buttons pass AA in Gece (#6a4cf2 behind white,
  5.4:1) and Neon (dark text) (#13); no ad-blocker tip under the room; the invite line wraps without a lone word.
- Closed by the owner: #8 one English room name for everyone (pick A).
- Moved: #11 (empty space under the phone home) and the Sinema beam over the home heading (#10) go to card 15b (new home).
- Kept on purpose: 🎙 / 📷 red before joining voice (owner's choice, 0.9.91.12). #14 ("You" under my face) reads fine
  by eye.
- Idea for the owner's list: a sideways phone in an empty room could keep faces / chat until a video starts.
**Sweep 2 (0.9.96.9):**
- Fixed: XOX and Connect Four open in the video's place on a computer (they opened as a free window over the chat) (#6,
  room games); the game head: no play-logo with its badge, the title takes the free width and the buttons go icon-only
  first (#4, #7); empty seat "Waiting…" with a dashed circle instead of "… ? O", names use the free width (#5); the
  Draw & Guess lobby / podium on a solid card (#8); a loading player is black, never white (#3); the stream window
  floats on the page in the Shorts view (it ran off the right edge) (#2); the room no longer scrolls by 1 px (#10); on the
  film page in fullscreen our notes and messages start below the film's own top bar (#12); a calmer stream frame.
- Already fixed by card 6g: #1 (cameras squeezing the chat: they start in their own window now).
- Open after sweep 2: Snack Bar's smallest text in a free window (#6, lane B's GP card).
**Part 3 (0.9.96.11):** #9 the XOX / Connect Four page sits in the middle of a phone's height (the board already used
the full width; the empty band under it is gone); #11 the film page's room view grows like the site's "bigger room"
(no 1280 px cap, the side panel grows with the screen, the video card up to the hole's height cap); a sideways phone
in an empty room keeps the faces and the chat on the right (Design's sweep-1 idea, Planner approved); and a regression
from 0.9.96.9 that the embed harness under xvfb caught: the black loading background on `.player` also painted the
film page's hole, so a flying emoji or a fullscreen message over the film was a black box (fixed: not in
`shell-film`; embed 111/111). Found on the way: a video link that fails to load shows its error card and the room
then scrolls by 7–34 px on a computer (minor, proposed for the next sweep).
**Sweep harness:** `scripts/harness/sweep/run.cjs` (home, join, empty room, room with a video, settings, invite,
`/connection`, help, privacy, thanks × 1920×1080 / 1366×768 / 1024×640 / 390×844 / 844×390 × EN + Gece / TR + Sinema (phones
Okyanus): 100 screenshots, checks for sideways scroll, nothing past the right edge, console errors, and no page scroll
where a screen must fit). It found the Thanks page scrolling on a sideways phone: fixed.

## Test round with the Lab (card LAB2, 0.9.97.109; for the Planner's Turkish guide)
How to start, once per device: open the live site with `?debug=<the owner's code>` at the end of the address (the 🐞
appears bottom left and stays for 30 days, also after a reload); open a room; 🐞 → tab "🧪 Senaryolar" → the list
"🧪 Test turu: panodaki her test için bir tane" under the scenarios. Each row has "Çalıştır" and, where it changes
something, "Geri al" (puts it back). The same commands are in the command box (Ctrl+K, type "test turu"). On a phone the
lab is a bottom sheet; the same tab and buttons. Lines below: board test → the row's Turkish title → what to press →
what he should see. The 🎮 games tests (G1–G16) are Game Studio's list in the "🎮 Oyunlar" tab.
- S1 → "Test turu S1: Dört temada Stub" → press "Çalıştır" four times, each time look at the home page (open it in
  another tab or go to it): Stub wears the theme's costume (Gece, Matine, Mehtaplı Geceler, Açık Hava Sineması), the
  light comes from his torch and covers the laptop, tablet and phone. "Geri al" = his own theme again.
- S2 → "Test turu S2: Neon'un yeni görünümü" → "Çalıştır" → the home page and the room in coral and amber, easy to read.
- S3 → "Test turu S3: Tam ekranda resimli temalar" → "Çalıştır" three times on the home page, F11 each time: the title
  and the buttons have only sky behind them (Mehtaplı Geceler, Açık Hava Sineması, Gece Ekspresi).
- S4 → "Test turu S4: Yardım sayfasında ve boş odada Stub" → "Çalıştır" opens Yardım in a new tab: Stub beside the
  title; an empty room (no video) shows Stub too. The extension's "İzlemeye başla" card: only with the extension.
- N1 → "Test turu N1: Gündüz Matine" → "Çalıştır", then open ⚙️ Ayarlar and 🎮 Oyunlar: all readable, the video's place
  stays black, the empty room's words on it are light.
- N2 → "Test turu N2: Dört temada ana sayfanın rengi" → "Çalıştır" four times on the home page (Okyanus, Neon, Matine,
  Gece): the slogan's second line, "Oda oluştur" and the step numbers take the theme's colour; Gece keeps gold. Then
  "Test turu N2b: Okyanus Gemisi seçili bir tarayıcı" → "Çalıştır": the page reloads in Gece; "Geri al" reloads with
  his own theme.
- N3 → "Test turu N3: Sidelit yazı tipi ve cihazın yazı tipi" → "Çalıştır" twice: first Sidelit, then the device's font;
  both readable. (A fresh browser starting with Sidelit: "Lab: ilk kez gelen biri gibi başla" in "🖥 Ekran".)
- N4 → needs a second device with a camera → "Test turu N4: Kamera penceresinin başladığı yer" → "Çalıştır" (the page
  reloads), both join voice with 📷: the camera window starts at the video's bottom left above the player's bar; drag it,
  reload, it stays; double-click its bar, it goes back. "Geri al" puts his old place back.
- F1 → "Test turu F1: Yedi yazı tipi" → "Çalıştır" seven times: the whole site changes at once, ğ ş ı İ look right (the
  log line shows them in that font). Then pick one in ⚙️ → Ekranım → Yazı tipi and reload: it stays.
- F2 → "Test turu F2: Ana sayfa başlığının yazı tipi" → "Çalıştır" opens the home page: its title has the same letters
  as "Sidelit" in the top bar.
- C1–C5 (SIMP1, the new Settings) → tab "🖥 Ekran" → "Ayarlar: Ben", "Ayarlar: Ekranım", "Ayarlar: Oda (ad, kişiler,
  kaydet)", "Ayarlar: Oda kuralları", "Ayarlar: Film saati" (host), "Ayarlar: Ses ve kamera", "Ayarlar: Hakkında (sürüm,
  gizlilik, kurallar)": each opens ⚙️ at that category with the list beside it; nothing scrolls inside; Oda shows the
  room's name and people, Hakkında the version and the links, Ben "📲 Başka cihaza taşı". "Geri al" closes Settings.
- Round item 1 → "Test turu T1: Birlikte oynatma (sahte arkadaş)" → "Çalıştır": a 🤖 friend joins; at 2 s they pause,
  at 8 s play, at 14 s jump 30 s ahead: his video follows each time. Real YouTube with a real friend is still his.
- Item 2 → "Test turu T2: Mesajlarla tam ekran" → "Çalıştır": fullscreen opens, three 🤖 messages come in on the right
  3 s apart, never over the player's bar; the rail comes at the right edge. "Geri al" ends fullscreen.
- Item 3 → "Test turu T3: Ses ve kameralar": needs a real friend or a second device (the row only says what to check).
- Item 4 → "Test turu T4: Ekran paylaşımı": needs a real friend on another device.
- Item 5 → "Test turu T5: Kapı: sahte bir arkadaş kapıyı çalar" (as the host) → "Çalıştır": "İçeri almadan önce sor"
  turns on and a 🤖 friend knocks: the "İçeri al / Reddet" card top right; let them in, then 👑 Yönetici yap on them.
  "Geri al" opens the door and sends the friend away.
- Item 6 → "Test turu T6: Özel mesaj" → "Çalıştır": two 🤖 friends join, the first writes to him privately (🔒); he
  presses their name in the chat and answers: only that friend gets it; ✕ goes back to the room chat.
- Item 7 (games) → Game Studio's "🎮 Oyunlar" tab.
- Item 8 → "Test turu T8: Telefondan QR kodla katıl" → "Çalıştır": the invite window opens on "QR kod"; he scans it with
  the phone. "Geri al" closes the window.
- Item 9 → "Test turu T9: Telefonda birlikte Shorts": needs his phone and a friend.
- Item 10 → "Test turu T10: Film sayfasında eklenti": needs the extension and a legal demo player page.
- Item 11 → "Test turu T11: Edge, Brave, Opera": those browsers with the extension.

### Test round with the Lab: games (🎮, card LAB2, Game Studio)
For the Planner's step-by-step guide. In a room with the lab open (🐞 → "🎮 Oyunlar"), each line: what to press (the
exact Turkish names, in quotes) and what the owner should see. On the live site the commands marked "local test server
only" answer "sadece yerel test sunucusunda"; nothing below needs them. A "🤖 friend" is a pretend player who joins
the open table ("Bu masaya 🤖 bir arkadaş otursun"); "🤖 arkadaşlar masalardan kalksın" sends it away.
- G1 (dama): "Masa aç: Klasikler" → "Klasikler: dama seç" → on the board "Kolay"/"Orta" (Stub sits). Play to the end:
  a sound on each move, pieces slide, the result card with Stub, Rematch. Mid-game "🎲 Oyunu değiştir" asks first →
  chess. *The friend's reload needs a real second person (Classics have no 🤖 friend: Stub is the opponent).*
- G2 (Sea Battle on a phone): "Masa aç: Amiral Battı" → "Bu masaya 🤖 bir arkadaş otursun" (it places a fleet and
  presses Ready) → press Ready. First tap aims and zooms, second fires; play to the end: the result card. Wi-Fi off
  10 s mid-game and on: the game goes on.
- G3 (Quiz, Draw & Guess): "Masa aç: Bilgi yarışması" → the 🤖 friend → the fewest questions → "Başlat". The friend
  answers; at the end the result card with the podium, "▶ Yeniden oyna" for me. Same with "Masa aç: Çiz-Bil": it draws a
  circle on its turn and guesses on mine. *"Everyone got it!" needs the friend to be right: rare with the 🤖 friend.*
- G4 (Last Heart): "Masa aç: Son Kalp" → the 🤖 friend → "Başlat": "How to play" cards on the first open; the friend
  checks or calls each turn; the result card at the end.
- G5–G7, G13 (window, YouTube, phone, sideways): no lab step: open any table with "Masa aç: …" and do as the board
  says (the 🎬 tab's video is lane A's).
- G8 (alone against Stub): "Masa aç: Klasikler" → "Klasikler: satranç seç" → "Orta": Stub answers in about a second.
- G9 (side games): "Yanda aç: Büfe" / "Yanda aç: Pencere Bahçesi" / "Yanda aç: Beş Kare", then "Yan oyunlar: film
  oynuyormuş gibi yap" and "Yan oyunlar: zaman 10 kat hızlı aksın": coins and plants grow without a film; "Gerçek
  kayıtlarımı geri getir" at the end puts the real saves back.
- G10 (a friend's data drops): "Masa aç: Bilgi yarışması" → the 🤖 friend → "Başlat" → "🤖 arkadaşın bağlantısı 2
  dakika kopsun": after about 1.5 min the friend shows offline, the game goes on; after 2 min it is back.
- G11, G15 (Snack Bar): "Yanda aç: Büfe" → "Büfe: +10B jeton" (repeat for more) → "📜 Gelişmeler": recipes, the
  usher, this week's stand on top. "Büfe: sonraki eşiğe bir seviye kala" then buy popcorn with ×1: its own sound.
  "Büfe: müdürün raporu şimdi gelsin": the receipt with the manager's report. "Büfe: sonraki haftanın mevsim standı":
  the next week's stand comes, a line says so. "Büfe: sıradaki sinema yeri": the counter's colours change.
- G12, G14 (Duel): "Masa aç: Beş Kare Düellosu" → "Beş Kare Düellosu: zor modda üç oyunluk maç" (or the lobby's chips)
  → the 🤖 friend (it presses Ready and tries real words) → Ready. The bar shows "1. oyun / 3"; a guess without a found
  letter is refused and names it. *The friend rarely finds the word: you win the games.* Phone: the Sea zoom as G2.
- G16 (Stub, badges, motion): as G8 (his face on the seat, pieces slide), win or lose (the card: cheering / sorry);
  "Yanda aç: Büfe" (Stub at the till), "Yanda aç: Pencere Bahçesi" (his torch over a pot). The games hall: each table's
  badge, the same as on its lobby card. "Reduce motion" is the phone's own setting.

## Owner's hand tests (things only the owner can try; ask Claude "what should I test?" and it reads this list)
Saved 31 Oct 2026. Tick items here (or tell Claude the result and it ticks them). The owner talks Turkish; Claude
explains each step in Turkish when asked. Details and reasons: `browser-support.md`.

**Superseded 21 Nov 2026 (GFIT1: every table opens in the video's place; GW3 had already replaced ⛶; see 27aa, 27aw).**
- [ ] 27k. [GW2] On a computer with a friend and a YouTube video playing: open Classics from 🎮: it fills the whole
  screen and the video pauses for both of you. Press 🪟 (or Esc): a frame at the right edge, the video plays again.
  Drag the frame over the video: it stays there. Open Sea Battle: it opens as a frame (the mode you used last); ⛶ in
  its head gives it the whole screen again. Snack Bar: a frame you can drag over the video too.

**0.9.97.121 (lane W: the side game window lines up with the chat column; fold into the next round).**
- [ ] W121. Laptop (1366 and a big screen): open Snack Bar from 🎮. Its window covers the chat column from the top
  down to just above the message box (no strip of chat around it) and you can still type a message. Drag it by its
  top bar, resize it from the corner, then double-click the top bar: it goes back to the column.

**0.9.97.120 (lane A: Test Lab 🐞 on phones; with the Lab on).**
- [ ] L1. Phone upright in a room: no floating 🐞 anywhere. Open ⋯: a "🐞 Test Lab / Test Panosu" tile opens the Lab.
- [ ] L2. Phone sideways with a video playing: a small 🐞 bottom right, never over the video or its buttons; in
  fullscreen no 🐞.

**0.9.97.118 (lane A: first-look fixes; fold into the next round).**
- [ ] Y1. Phone and tablet, before joining voice: the 🎙 and 📷 buttons look plain (not red). Join voice and mute: now
  🎙 turns red.
- [ ] Y2. Tablet upright: the chat box's ➤ sits fully inside the box's rounded border.
- [ ] Y3. Laptop: press T on a playing video (cinema mode). The hint says "press T or Esc to leave"; a small
  "✕ Leave cinema mode · T" button sits bottom-left; clicking it leaves cinema mode.
- [ ] Y4. Invite window in the light Matinee theme: the WhatsApp button is the theme's plain button with a green
  WhatsApp sign, not a bright green block.
- [ ] Y5. Play one video with nothing queued: "Next ⏭" (tablet, above the video) is greyed but its frame and label are
  still clearly visible.
- [ ] Y6. Phone, empty room: a small sleepy Stub sits in the corner of the "No video yet" box; the chat line keeps 👋
  next to its last word.
- [ ] Y7. Tablet upright, a new room: the Queue / People tabs show above the queue card. Phone, alone in a room:
  "Run a sync test" is clearly readable. An empty chat has no "Show activity" button until something happens. In
  Turkish the empty room's step 1 says "Arkadaşlarını davet et".

**0.9.97.116 (MATINEE2 + the intro's first click; fold into the next round).**
- [ ] M1. 🎨 → Matinee: the page and cards are a calm warm paper (nothing near-white); the video sits in a framed screen
  (darker mat, thin dark frame, warm deep-brown screen), in an empty room and while a film plays. Fullscreen is black.
- [ ] M2. On the phone in Matinee: the video runs edge to edge with a thin dark line under it, no grey smudge.
- [ ] M3. With the extension on a film page in Matinee: the film shows normally in its place (nothing painted over it).
- [ ] M4. Enter a new room and open a table at once (within 3 s): the first click on its "?" opens How to play.

**0.9.97.114 (lane W: side games only in their window, a table pauses the video; fold into the next round).**
- [ ] Q1. Play a video file with a friend, open Snack Bar: the video keeps playing. Open a table (chess): the video
  pauses on both screens and a note says "Video paused for the game". Put the table away (✕): the video stays paused.
- [ ] Q2. Snack Bar, Window Garden and Five Frames open as a window on the right with no placement buttons in their bar;
  on the laptop the window may cover a thin strip of the video's right edge.

**0.9.97.112 (lane W: where games open, the hall from a free window, the resize corner; fold into the next round).**
- [ ] P2. On the big screen open Snack Bar: it opens on the right over the chat, nothing of the video covered. On the
  laptop (1366 wide) there is no room beside the video yet: it opens as its own window at the right edge, as before.
- [ ] P3. Snack Bar as a free window, press its 🎮: the hall slides out of the window's left side. Close the side panel
  (🎞) and try again: the hall still shows. Esc, a click elsewhere or picking a game closes it.
- [ ] P4. Move the mouse over a free window's bottom-right corner without clicking: nothing moves. Drag the corner: it
  only resizes.

**0.9.97.111 (W1–W5, the game window’s head and free window; fold into the next round).**
- [ ] W1. No game window has ⛶ any more (side games and tables): only the video's place and the free window. With the
  video in fullscreen, a game opens as a free window inside it.
- [ ] W2. A room with a video file (or none): the second placement button puts the game in the video's place. With a
  YouTube video the two placement buttons are gone; hovering the window's bar says why.
- [ ] W3. The 🎮 in any game window's head opens the games hall right under it (free window, video's place, the video's fullscreen).
- [ ] W5. Drag a free window by its bar: it follows the mouse anywhere, also over a video file; over a YouTube video it
  slides along the player's edge and never covers it. Resize from the corner, open another game and come back: each
  game keeps its own spot and size, also after a reload. Double-click the bar: back to its first size and spot.

**0.9.97.109 (LAB2, the Test Lab for the test round; fold into the next round).**
- [ ] LAB1. Phone and computer: open the live site with `?debug=<your code>`: 🐞 shows; reload: it stays. 🐞 → "🧪
  Senaryolar": under the scenarios the "🧪 Test turu" list has a row for every test on the board; "Çalıştır" on
  "Test turu N1" shows Matinee, "Geri al" brings your theme back.

**0.9.97.107 (SIMP1, a calmer room screen, Settings in categories; fold into the next round).**
- [ ] C1. In a room on the laptop: the top left shows only the green dot (no room name, no "· N people"), and there is
  no line at the bottom (privacy, terms, version). ⚙️ → 🏠 Room shows the room's name and how many people are in.
- [ ] C2. ⚙️ shows the categories on the left: Me · My screen · Room · Room rules · Film time · Sound & camera · About.
  Click each one: nothing scrolls inside the window. On the phone (⋯ → ⚙️) the same order as chips at the top; Room
  rules has two chips, Playback and In the room, and neither scrolls.
- [ ] C3. ⚙️ → ℹ️ About shows the version and opens Help, Feedback, Privacy and Terms; ⚙️ → 👤 Me → 📲 Move opens the
  move window (the profile menu no longer has it).
- [ ] C4. 🎙 Join voice goes straight to the microphone check (no "Before you join voice" IP window any more); ⚙️ → 🔊
  Sound & camera → "Who sees what (privacy)" opens the privacy page at its Voice section.
- [ ] C5. Open an invite link in a fresh browser: the join card has no privacy line at the bottom; the small ⓘ at its
  top right shows Privacy · Terms · Help.

**0.9.97.105 (NP3, Stub the mascot, Neon's new look, scene landmarks moved right; fold into the next round).**
- [ ] S1. The home page in Night, Matinee and two scene themes: Stub wears the theme's costume and its torch is where
  the light starts; the light covers the laptop, tablet and phone.
- [ ] S2. 🎨 → Neon: the new coral and amber look reads well on the home page and in the room.
- [ ] S3. Moonlit Nights, Drive-In and Night Express at full screen: the title and buttons have only sky behind them.
- [ ] S4. The empty room, the Help page and (with the extension) the "Start watching" card show Stub.

**0.9.97.102 (NP1, the owner's night picks: themes, home colours, default font, camera window; fold into the next round).**
- [ ] N1. 🎨 → Matinee by day: home, the room, settings and the games hall read well; the video's place stays black and
  the empty room's words on it are light.
- [ ] N2. The home page in a few themes (Ocean, Neon, Matinee): the slogan's second line, "Create room" and the step
  numbers have the theme's colour; Night keeps the gold. A browser that had Ocean Liner now shows Night.
- [ ] N3. A fresh browser shows the Sidelit font (Figtree text); ⚙️ → My screen → Font → "the device's font" still works.
- [ ] N4. Two devices in voice with cameras on a computer: the camera window starts at the video's bottom left, just
  above the player's own bar; drag it away, reload, it stays where you put it; double-click its bar, it goes back.

**0.9.97.100 (FONT1, font setting; fold into the next round).**
- [ ] F1. ⚙️ → My screen → Font: try each of the seven; the whole site changes at once, Turkish letters (ğ ş ı İ) look
  right, and the choice stays after a reload. "My device's font" looks like today.
- [ ] F2. The home page's big title has the logo's typeface (the same letters as "Sidelit" in the top bar).

**0.9.97.98 (THEME1, readable themes; fold into the next round).**
- [ ] T1. Home page in the picture themes (🎨: Ocean Liner, Night Express, Moonlit Nights), on the laptop and a big
  monitor: every line left of the picture reads easily; nothing of the picture shows through the text.
- [ ] T2. In a room, the search box and the chat box have a visible edge in each theme you try; in Night your own chat
  bubble reads easily.

**0.9.97.96 (LAYOUT1, layout audit; fold into the next round).** Report: `docs/internal/layout-audit.md`.
- [ ] L1. Phone held sideways (best a big Android phone): open a game from ⋯ → it fills the whole screen, not a small
  window over the video.
- [ ] L2. Phone: share your screen (or watch a friend's stream): the small picture sits top right of the video and the
  video's own play / time bar under it stays free.
- [ ] L3. Big monitor (1920 or wider): open Snack Bar from 🎮 → "On the side": the window is bigger than on the laptop and
  its text easy to read; drag its corner smaller, reload: it keeps your size.

**0.9.97.95 (QUOTA2 + ERR1; fold into the next round).** Only with a network where the room uses its backup connection.
- [ ] Q5. On your phone hotspot (or with the Test Lab's "Use the backup connection"), stay in a room for 10 minutes: no
  "reconnecting", the video stays in step, chat arrives at once.
- [ ] Q6. Optional, Test Lab 🎬: "Open 13 backup connections in other rooms" reports one refused on the live site.

**0.9.97.93 (QUOTA1a, server limits; fold into the next round).** Mostly invisible; these confirm nothing real is hit.
- [ ] Q1. Leave a room open in a background tab for 10 minutes (the free keepalive): when you come back you are still
  in the room, no "reconnecting", the video still in step with the friend.
- [ ] Q2. A game table (Classics or Quiz) left idle for 5 minutes, then play on: nobody shows offline, the timer is right.
- [ ] Q3. Four or five tabs of the same room in one browser (plus the friend): all stay in; nothing says "too many
  connections from your network" (that only comes from the 13th connection of one address).
- [ ] Q4. Optional, with the Test Lab (`?debug=1`, 🎬 tab): "Send too much at once" shows a short note and the tab
  comes back as the same person; "Open 12 more connections" reports one refused.

**Next round, start here (BH10, 0.9.97.56, 4 Nov 2026; items 1–7 checked against 0.9.97.86 in BH13).** Everything a script can check was run in the cloud
(every harness, the screenshot sweep at five sizes in EN + TR, the Test Lab's fake friends for knock, Make host and
private messages). What is left needs a person: real YouTube playback, a real mic and camera, your phone, and the
extension in other browsers. One sitting, in this order, with one friend in Chrome on another computer (or your phone
as the second person). Tick here or tell the Planner; the older lists below stay for detail.
- [ ] 1. YouTube together (computer): you create a room, the friend joins by the invite link (🔗 Invite → Copy); play
  a YouTube video: "3-2-1" starts you both together; pause, seek, change speed from each side, and ← / → (jumps 5 s for
  everyone); you stay in step (under a second).
- [ ] 2. Fullscreen (computer, YouTube): the rail comes at the right edge and goes when the mouse leaves; Enter opens
  the message box; the friend's messages come in on the right, below the box, never over YouTube's own bar.
- [ ] 3. Voice + camera (computer): both press 🎙 (a small window checks your mic first, then "Join"), hear each other
  clearly (no echo), mic on / off (or M), cameras on: they open in their own window, which you can drag and resize; a
  page reload keeps you in voice with the mic and camera as they were.
- [ ] 4. Screen share: "🖥️ Share ▾" in the Together card → share a tab with sound; the friend presses "▶ Watch", sees
  and hears it; reload the friend's page: the stream comes back by itself.
- [ ] 5. Knock + host (two people): turn on "Ask before letting people in", the friend opens the link in a fresh
  browser: you get "Let in / Refuse"; let them in; 👑 Make host to the friend: now they get the next knock card.
- [ ] 6. Private message: press the friend's name in the chat (or their face → "🔒 Message privately"), write: only
  they see it, marked 🔒 (a third person does not); ✕ goes back to the room chat.
- [ ] 7. The games with the friend: the short list "🎮 Games, start here" right below (about 20 minutes).
- [ ] 8. Your phone (Android or iPhone, the friend on the computer): join by the QR code (🔗 Invite → "QR code" tab on
  the computer), the YouTube video plays in sync; turn the phone sideways and press the big ⛶ "Watch fullscreen"; in
  fullscreen 💬 opens the chat beside the video; 🎙 voice for a minute (hear and be heard); back upright leaves
  fullscreen.
- [ ] 9. Your phone, Shorts: the friend adds a few Shorts (or 🎲 Discover in ♾); swipe up / down on the bar under the
  video (a swipe on the video itself stays YouTube's) or press ▲ ▼: both move together; a "waiting…" note shows in
  that bar, never on the video.
- [ ] 10. The extension in Chrome on a film page (a legal demo player, e.g. the Video.js or Plyr demo): paste its
  address in the room, "Go to the film", the room view (the film in its place, the rail comes at the film's right edge
  and goes when the mouse leaves), sync with the friend, the film's own ⛶ fills the screen with our rail, 🎮 opens the
  games hall over the film, voice on the film page (the small permission window appears once).
- [ ] 11. The extension in Edge, then Brave, then Opera (the detailed list below, "Before the 1.0 store submission"):
  at least steps 1, 2, 3 and 6 of it in each.

**🎮 Games, start here (BH13-G, 8 Nov 2026; replaces the games lines of 0.9.97.68–0.9.97.85 below).** Every games
harness passed in the cloud on 0.9.97.85 (EN + TR, laptop, desktop, iPhone, Pixel, iPad, Android tablet, the film page),
plus two people at every table with a reload and a network drop in the middle. Left for a person, most important first,
with the same friend:
- [ ] G1. Classics with the friend: Turkish dama to the end (a sound on each move, the result card with Glowbeam,
  Rematch); then mid-game "🎲 Change game" → it asks first → chess. The friend reloads mid-game: back in the same seat.
- [ ] G2. Sea Battle with the friend on a phone: Ready, then the phone's first tap aims and the second fires; play to the
  end; the result card. Turn the phone's Wi-Fi off for 10 s mid-game and on again: the game goes on.
- [ ] G3. Quiz, then Draw & Guess, to the end: the result card with the podium, "Play again" for whoever started,
  "Waiting for …" for the other. When everyone gets it, a small Glowbeam says "Everyone got it!" (in Draw & Guess in
  the drawing's corner, never over the chat).
- [ ] G4. Last Heart to the end: "How to play" picture cards on the first open, the result card at the end.
- [ ] G5. With a YouTube video playing (computer): a game opens beside or under the video, never on it; fullscreen
  tucks it away.
- [ ] G6. Any game: shrink the window from its corner (it stops before the text gets small), then grow it: the game
  stays readable at every size.
- [ ] G7. Your phone: a game takes the screen with the video as a small picture top left (a tap goes back to the
  video); every button is easy to hit.
- [ ] G8. Alone against Glowbeam (medium chess or dama): he answers in about a second and doesn't give pieces away.
- [ ] G9. While a film plays: Snack Bar earns, Window Garden grows, Five Frames in Turkish (the result on two lines);
  nothing in their top rows ends in "…".
- [ ] G10. The friend turns the phone's data off for 2 minutes during a Quiz: after about 1.5 min they show offline,
  20 s later the game goes back to the lobby; data back on brings them back.
- [ ] G11. Snack Bar 3: your old Snack Bar is still there (levels, coins, decorations, stars a bit higher). Play a
  film: try ×10 and Max, open "📋 Upgrades" and buy a recipe (that stand earns twice), hire the usher (customers get
  served without a tap). One stand says "⭐ ×2 today". Does buying feel like a choice now, not "always the top one"?
- [ ] G12. Five Frames Duel with a friend: open it from 🎮 "Together", both press Ready, race to the word. You see
  their marks (✓ • ×) but never their letters; the first to find it wins, "Play again" brings a practice word. Try it on
  your phone too: your board, their strip of marks and the letters all fit.
- [ ] G13. Phone held sideways with a game open: chess or dama shows the board big on the left; Sea Battle one sea at a
  time; Five Frames, Snack Bar and Window Garden in two columns; nothing cut off. The game window's head: the two
  placement icons look different.
- [ ] G14. Five Frames Duel extras: in the lobby pick "Best of three" and "Hard mode", play with a friend. The bar shows
  "Game 1 of 3" and the score; a guess that leaves out a letter you found is refused and names it. On your phone, Sea
  Battle: tap their sea once (it zooms into that corner), tap a cell to fire, "Whole sea" goes back.
- [ ] G15. Snack Bar extras: your old Snack Bar is still there. Open "📋 Upgrades": this week's stand is on top (buy a
  level). Play a film to its end: the receipt has the manager's report. Open a new cinema: the counter's colours
  change. Buying a stand to level 10, 25 or 50 plays its own little sound.
- [ ] G16. Stub in the games: play chess against Stub (his face on the seat; the pieces slide to their squares), win or
  lose a game (he cheers / looks sorry on the card), open Snack Bar (Stub at the till) and Window Garden's lamp. The
  games hall: each table has a drawn badge, the same as on its lobby card. With "reduce motion" on in your phone's
  settings, nothing slides.

- [ ] G17. Word games and the keyboard (BUG6): open Five Frames and type at once, no click: the letters go into the
  word. Click the chat box and type: the word stays as it is. Press Esc (or click the game): typing goes to the word
  again. In the Duel, press Ready; when the race starts, type without a click. Try Turkish letters (ğ, ü, ş) too.
- [ ] G18. Games in the video's place (PROP): on your computer open each table: it opens in the video's place (no
  switch) and fills it in proportion (a board on the left, its players and buttons on the right; Sea Battle's seas
  left; Last Heart's cards beside its special moves), text big, nothing cut off or scrolling, the end card fits. Open
  each side game and press the head's "in the video's place" icon (or 🐞 → 🎮 "Oyun penceresi: videonun yeri ile
  serbest pencere arasında geç"): Five Frames' tickets left, letters right. Also on a tablet both ways.
- [ ] G19. Side games beside the video (SIDE340): on a 1366 × 768 laptop open Snack Bar, Window Garden and Five Frames:
  each opens in the narrow column right of the video (never on the video), every text readable, nothing cut off;
  type a word in Five Frames, buy a stand in Snack Bar, water a pot in Window Garden. Open Snack Bar's "📜 Gelişmeler":
  the whole list can be reached (it scrolls inside), ✕ always visible. Open any table's "?" in the video's place on the
  laptop: every card shows whole, its buttons visible.
- [ ] G20. Games in the room's theme (THEMEG): switch to Matinee (Settings › My screen). Open Snack Bar: its "How to
  play" card is light, with "Skip" at the bottom (no ✕ in the corner). On a phone, play backgammon against Stub: no
  pink ring, the dice are readable, 🏆 shows the wins, "Just watch" is gone on your turn; its "?" explains the gold
  rings. Open the games hall: only Classics says UPDATED, What's new reads in full. Window Garden: "💧 Water".
- [ ] G21. Light art in Matinee (0.9.97.119): in Matinee open any "How to play" picture and Window Garden: the pictures,
  the window sill and the garden's cards are light, the words dark (Night still looks as before). Phone, Sea Battle vs
  Stub: tap their sea, "Whole sea" sits in the title line, not over the cells. Backgammon: big dice, a used die struck
  through, the dark checkers in the tray have a light rim, the bot level you picked is filled.

**Before 1.0, on the owner's own phone (added 3 Nov 2026):** the 20 no-code release tests listed (in Turkish) in the
owner's guide repo `alperenakturk/my-awesome-list`, `is-akislari/yayina-hazirlik.md` part C: airplane mode, cold
start, dark mode, largest text, keyboard on every field, first open, back button, sideways, delete confirmation,
offline actions, error texts, permission reasons, data deletion, close buttons, heat / battery over 10 minutes,
storage, phone language, hand it to someone, remove and reinstall the PWA. When asked "what should I test?", turn
these into a Sidelit-specific list.

**Before the 1.0 store submission: the extension in Edge, Brave and Opera** (zip from the site, a friend in Chrome, a
legal demo player page such as a Video.js or Plyr demo for the film page). For each browser:
- [ ] Edge · [ ] Brave · [ ] Opera — 1. install: Developer mode → Load unpacked (`edge://extensions`,
  `brave://extensions`, `opera://extensions`); the icon and popup appear.
- [ ] 2. room on the site: friend joins; YouTube plays; play / pause / seek stay in sync both ways.
- [ ] 3. voice: both hear each other; mic on / off; 🎛 lists my microphones (speakers too).
- [ ] 4. camera on, both see each other. 5. share a tab with sound, friend sees and hears it.
- [ ] 6. film page: open the demo link → "Filme git" → the room view appears, the video sits in its place, sync works.
- [ ] 7. voice on the film page: the small permission window appears once, friend hears me.
- [ ] 8. fullscreen on the site and on the film page; the dock on the right shows and hides.
- [ ] 9. sound: someone joins voice → a soft sound.
- [ ] Brave only: Shields on (default) for 2–8; then Settings → Privacy → "WebRTC IP handling policy" → "Disable
  non-proxied UDP" → join voice → the room must say "Tarayıcın doğrudan bağlantıları engelliyor…"; set it back to
  "Default".
- [ ] Edge only: Settings → Privacy → Tracking prevention "Strict" → repeat 2 and 6.
- [ ] Opera only: built-in ad blocker on → 2 and 6; Opera VPN on → join voice → the "blocks direct connections" note
  should appear (tell Claude what happens); VPN off again. Opera GX: GX Control limits on, room tab 10 min in the
  background, come back.
- [ ] Write down each browser's version (`edge://version`, `brave://version`, `opera://about`).

**Website without the extension in Firefox and Safari** (no rush; before 1.0 if a Mac / iPhone is at hand):
- [ ] Firefox (PC): room, YouTube sync, chat, a game, voice + camera with a friend, screen share (picture only, no
  sound expected), fullscreen, sounds.
- [ ] Safari (Mac, if available): the same.
- [ ] iPhone (any browser, they are all Safari inside): room, YouTube, voice, our fullscreen, "Add to Home Screen".

**0.9.91.18–0.9.91.20 (Shorts + first-time path; real YouTube / TikTok needed, the cloud can't play them):**
- [x] Shorts view tried by the owner (1 Nov 2026): all fine (the new rail of 0.9.92.2 still to try).
- [x] ♾ → 🎲 Keşfet works (owner, 1 Nov 2026). Wanted before 1.0: a feed from one channel, Discover by region (ROADMAP §1).
- [ ] ♾ → 🎲 Keşfet: each chip (Popüler, Müzik, Oyun, Komedi, Hayvanlar, Spor) fills the queue with Shorts.
- [ ] ♾ → ✨ Bunun gibi while a Short plays: more Shorts from the same channel, later similar titles.
- [ ] Shorts view: YouTube's own bar on the video, our bar only at the bottom; emojis rise from the seats.
- [ ] With a friend, open the room once with `?measure=1`, switch Shorts with ▲▼ ten times, tell Claude the ms numbers.
- [ ] Paste a TikTok link (`tiktok.com/@…/video/…`) and a short `vm.tiktok.com/…` link: both play in sync, loop.
- [ ] A friend opens your invite link in a fresh browser: one screen ("X seni bekliyor"), name + avatar, in; the 3 tips.
- [ ] Without the extension, open a film page in the room → the install card; install the zip, come back to the tab:
  the card says "Filme git" by itself.

**0.9.97.92 (card UPTIME2: the Worker checks itself every 15 minutes):**
- [ ] In the private feedback repository: Watch → Custom → Issues (if not already), so an `outage` issue reaches your
  phone / e-mail. Nothing should arrive while the site is fine; the Worker's log (Cloudflare → Workers →
  screen-with-me → Logs) shows one `uptime` line every 15 minutes.

**0.9.97.91 (🎮 card CLFLASH: no wrong board after a reload):**
- Covered by G-list item "reload mid-game" (no separate step): after the reload the table says "Setting up the table…",
  then its own board, never a tic-tac-toe grid first.

**0.9.97.90 (🎮 card LABWAKE: the Test Lab's server powers survive a quiet table):**
- Nothing to test by hand: only the local test server changes (live refuses lab messages as before).

**0.9.97.89 (card OFFLINE2: a lost internet behind a connected Wi-Fi no longer throws the room away):**
- [ ] On your phone, join a room over your phone's hotspot from a second device (or a laptop on that hotspot). Move
  the phone with the hotspot somewhere with no signal for ~20 s while the laptop's Wi-Fi stays "connected", then open
  🎮 or ⋯ More on the laptop: the room stays on screen (never the browser's "no internet" page); once the signal is
  back the page reloads once, straight into the room.

**0.9.97.88 (🎮 card BH13-G: bug hunt on the games):**
- The games' hand tests are now one list, "🎮 Games, start here" (G1–G10). New here: G3's Glowbeam in Draw & Guess
  sits in the drawing's corner, never over the chat.

**0.9.97.87 (BH13-B follow-up: no fullscreen offer for a video that can't play):**
- [ ] Phone sideways, a video that can't be played here (e.g. a YouTube video whose owner blocks embedding): only
  the error card and "hold the phone upright", no big ⛶ "Watch fullscreen".

**0.9.97.86 (card BH13-B: bug hunt on Shorts, players and the extension):**
- [ ] With the extension installed but older than the site (an old zip), open a new room on a computer: the 3 first
  tips come first, the "new version of the extension" bubble only after them, by the Extension link.
- [ ] Phone, Shorts with a friend writing while the room waits for someone: the bar under the video shows the
  "waiting…" note alone, the friend's message comes after.

**0.9.97.84 (card BH12: notes beside a Short, never over it):**
- [ ] In the Shorts view with a friend, if the room waits for someone ("Waiting for …"), the note shows in the empty
  corner left of the video on a computer, and in the bar under the video on a phone; the Short itself stays clear.

**0.9.97.83 (card PERF1b: the room's styles load only with the room):**
- [ ] _(Covered by Next round items 1–8: any unstyled flash or changed look shows there.)_ Open the home page on your phone and computer: it looks as before and shows a little sooner. Open a room (join
  card, then in the room, a game, fullscreen, the phone's sheets): nothing flashes unstyled and nothing looks different.
  A different look anywhere means a rule went to the wrong file: tell the Planner the screen.

**0.9.97.60 (privacy card H3 + M7: the privacy policy for KVKK + GDPR):**
- [ ] Read the new privacy page (footer → Privacy, Turkish and English): you are named as the data controller with
  screenwithme.app@gmail.com, age 13+ (under 16 with a parent's permission), and the join screen's names are explained.
  Anything that reads wrong or promises more than you want, tell the Planner.
- [ ] Before the store submission: a lawyer reads the policy (and the terms of use, once they exist).

**0.9.97.58 (card EXT1: games, the rail and fullscreen on the film page; update the extension from the site first):**
- [ ] On a film page in the room view: the rail's 🎮 opens the games hall over the film (it used to be invisible). Open
  Classics, play XOX against Glowbeam; open Snack Bar from "On the side" and serve a few customers.
- [ ] Film page fullscreen (our ⛶ or the film's own): bring the rail out at the right edge, then move the mouse back to
  the middle of the film at a normal pace: the rail goes within half a second, without pause / play. Do the same in
  the window (from the chat across the rail to the middle of the film).
- [ ] The film's own ⛶ (on a site whose player is in the page and on one whose player is in a frame, e.g. an embedded
  player): it opens the room's fullscreen (the rail on the right, our messages); pressing it again leaves fullscreen.
  Also try the browser player's own fullscreen button in the video's controls: it opens our fullscreen too.

**0.9.97.56 (BH10: every harness on main, the owner's next round):**
- [ ] Your bug: ⋯ → "Keep the controls open" (or Settings → My screen). In the normal window (not fullscreen) play a
  video (YouTube, a video file, the sync test, a film page with the extension), move the mouse onto the chat and wait:
  the rail on the right stays open, the video ends at its edge. Turn it off again: the rail rests as before.
- [ ] The rest only updates test scripts. Start the next round from "Next round, start here" at the top of this list.

**CAM1 (cameras on phones, from the owner's test with a friend):**
- [ ] Two phones and a computer in voice, every camera on: everyone sees everyone (no black picture on either side).
- [ ] On a phone, press 🔄 in the faces strip (it shows while your camera is on): the others see "Camera changing…"
  for a moment, then the other camera within about a second; your camera never goes off for them.
- [ ] With the rear camera, move something to the left: your own preview moves left too (only the front camera is a
  mirror).
- [ ] Lock a phone for 10 s, unlock it: within a few seconds the others see that phone's camera again (at most a short
  "Waiting for the picture…" note).
- [ ] The phone's camera row: two pictures side by side, names readable; tap one: the sheet shows it big with its
  buttons on screen.

**0.9.97.55 (🐞 Test Lab, step DL5: 🧪 Scenarios):**
- [ ] In a room with `?debug=1` on (alone, as the host): 🐞 → 🧪 → ▶ Run on each scenario: "Two people", "Everyone
  ready", "Knock", "A private message", "My connection drops". Each line turns ✓ (the self-test turns ✗ on purpose);
  the fake friends leave by themselves afterwards. Tell the Planner any ✗ with its reason.

**0.9.97.54 (🐞 Test Lab, step DL4: 🎬 Video & network):**
- [ ] In a room with `?debug=1` on, add a fake friend (👥) and start the sync test. Then 🐞 → 🎬: "drop my connection"
  (the room dot turns yellow, after 6 s it is green again and the friend is still there), "the server restarted"
  (reconnects at once), "slow (latency)" (a message you write arrives late; Undo), "force the HTTP fallback"
  (still works; "back to normal"), "drift +3 s" (the counter jumps, then comes back in step), "stall for N s" (the
  room waits for you, then plays on).

**0.9.97.53 (card BH8: the backup connection's idle sessions):**
- [ ] Nothing new to see. If you ever use the room over the phone hotspot again: the room keeps working for everyone
  while someone on the backup connection closes their tab.

**0.9.97.85 (🎮 card GP4: Last Heart's result card and How to play, Glowbeam the referee):**
- Moved into "🎮 Games, start here" above (BH13-G).

**0.9.97.82 (🎮 card LIVE-GREEN: the game e2e ride out network drops):**
- Nothing to test by hand: only the automatic game tests changed.

**0.9.97.81 (🎮 cards FF2 + GW: game window sizes, ⛶ in every game, Five Frames' result):**
- Moved into "🎮 Games, start here" above (BH13-G).

**0.9.97.80 (card YTK: "Play now" in the Shorts add window, ← / → in the room view):**
- [ ] In the Shorts view press ＋ Add, paste a Short's link and press "▶ Play now": it opens for everyone at once.
  Paste two links and press it again: the first plays, the second is in the queue. Type words and press it: the first
  Short found plays.
- [ ] _(Covered by Next round item 1.)_ In the room view with a YouTube video, click the video, then press → and ←: the video jumps 5 s ahead / back on
  your friend's screen too. Enter still opens the chat; in the chat box the arrows only move the cursor.

**0.9.97.79 (card PERF1a: only the page's language is downloaded):**
- [ ] Open the site in Turkish (TR in the top bar, then reload): everything is Turkish from the first moment, nothing
  flashes in English first. Switch to EN and back to TR: both switches are instant.
- [ ] Share a room link in WhatsApp: the preview picture looks the same as before.

**0.9.97.78 (card PERF1e: the recap's counters saved every 30 s):**
- [ ] In a room with a friend, send a lot of emojis and pause / play a few times, then open 👤 → Today's recap: your
  emojis and pauses are all counted. Both leave, come back a minute later: the recap still has them.

**0.9.97.77 (cards PERF1 + PERF1c: speed pass, big podcast feeds):**
- [ ] Search a podcast with a very long history in the link box (🎧 Podcasts) and open the show: its newest
  episodes list as quickly as any other show's.

**0.9.97.76 (🎮 card GHOST: game tables notice a dead connection):**
- Moved into "🎮 Games, start here" above (BH13-G).

**0.9.97.75 (card R3-3: ready for an own domain):**
- [ ] _(No hand test needed.)_ Nothing new to see: everything stays on the same address. The switch-day steps (buy the domain, then two short
  releases) are in `docs/internal/custom-domain.md`.

**0.9.97.74 (🎮 card YTG: no game window over a YouTube video, computer):**
- Moved into "🎮 Games, start here" above (BH13-G).

**0.9.97.73 (🎮 games polish 3: Quiz / Draw result card, one hint style, smarter chess):**
- Moved into "🎮 Games, start here" above (BH13-G).

**0.9.97.72 (card LABTR: the 🐞 Test Lab in plain Turkish):**
- [ ] With the site in Turkish, open the 🐞 Test Lab: every tab, button, status line and command is Turkish and plain
  ("Bağlantımı 6 sn kopar", "Videom 3 sn geride kalsın", "Saat farkı"); green / yellow / red dots show what is fine.
- [ ] Switch the language (profile menu): the open lab changes language at once.
- [ ] Ctrl+K, type "kopar" (or "baglanti"): "Bağlantımı 6 sn kopar" is found; Enter runs it.

**0.9.97.71 (🎮 games polish 2: one result card, Glowbeam the referee):**
- Moved into "🎮 Games, start here" above (BH13-G).

**0.9.97.69 (card LABLOCK: the 🐞 Test Lab needs your code):**
- [ ] Add the `LAB_CODE` secret (GitHub → Settings → Environments → production → Environment secrets), then after the
  next deploy open the live site once with `?debug=YOUR-CODE`: the 🐞 appears and the code leaves the address. Later,
  `?debug=1` in that browser is enough for 30 days.
- [ ] In a private window (no pass) `?debug=1` and a wrong code show no 🐞.

**0.9.97.68 (🎮 games polish 1: phones, Glowbeam, How to play):**
- Moved into "🎮 Games, start here" above (BH13-G).

**0.9.97.66 (card TOS: the terms of use):**
- [ ] Read the new terms page (footer → Terms; join card and profile menu too), in English and Turkish: Turkish law and
  Istanbul (Çağlayan) courts, 13+ (a parent's permission under 16), "as is" without a money cap, abuse reports by
  e-mail with the subject "Report" answered within 72 hours. Anything that reads wrong, tell the Planner.
- [ ] Help page → "Report someone or something in a room": the steps make sense.
- [ ] Before the store submission: a lawyer reads the terms with the privacy policy.

**0.9.97.65 (🎮 ⚫ Reversi on the Classics shelf):**
- [ ] 🎮 → Together → Classics: the picker has a sixth card, Reversi. Pick it: 8 × 8 on green felt, two discs each in
  the middle, four gold dots on my first turn.
- [ ] Alone: Glowbeam (easy / medium) sits down. Tap a dot: the disc goes there and the line between turns over; my
  disc count shows beside my name; Glowbeam answers. With no legal move, the status line says who passes.
- [ ] With a friend: play to the end; the side with more discs wins, the score counts it; Rematch swaps who starts.
- [ ] Turkish: the card and texts read naturally.

**0.9.97.63 (🎮 card GT: game windows on tablets):**
- [ ] On a tablet held upright, open a game (Classics, Sea Battle): its small window opens above the chat, over the
  video, as big as that space allows; the chat and the top bar's buttons stay free. Drag it: it stays out of the chat.
- [ ] The same tablet turned sideways: the window opens left of the side panel, never over the chat.
- [ ] A computer and a phone: nothing changes.

**0.9.97.62 (the home door "📱 Scroll Shorts together"):**
- [ ] On the home page (computer and phone): "📱 Scroll Shorts together" under Create / Join, with "Swipe YouTube Shorts
  and TikToks with friends, in sync. Anyone can swipe." (Turkish: "Shorts'u birlikte kaydır").
- [ ] Press it, enter your name: the room starts playing popular Shorts in the Shorts view by itself, ♾ shows the feed
  running; invite a friend, both swipe ▲▼. A plain "Create room" still opens an empty room.
- [ ] On a tablet held upright: a game opens as the small window (like on a computer); drag it by its head out of the chat.

**0.9.97.61 (🎮 Sea Battle, a new room game):**
- [ ] 🎮 → Sea Battle with a friend: you both see only your own fleet; move a ship (tap it, then tap water), turn it,
  shuffle, then Ready. Shoot in turns: a splash for a miss, a thud for a hit (shoot again), a fanfare when a ship sinks.
- [ ] The friend never sees your ships until the game is over; then both fleets show. Play again: the other shoots first.
- [ ] Alone: "Play Glowbeam" (Easy / Medium) and play a whole game; Medium follows a hit along the ship.
- [ ] On your phone: one sea at a time with "Their sea / My sea"; it turns to their sea on your turn.

**0.9.97.59 (🎮 card CL2: the Classics redesign + "switch game at any time"):**
- [ ] 🎮 → Classics: the table opens as a small window showing only the game cards (XOX, Four in a Row, dama, chess,
  backgammon); pick chess: the window takes the board's shape, the board is the biggest thing in it, the other player
  above, you below.
- [ ] Play chess against Glowbeam, then press "Change game" in the window's head mid-game: it asks "End this game and
  change?"; Cancel keeps the game; "End and change" → pick backgammon: a fresh backgammon board. Do it once from every
  board (the owner's bug: stuck after chess).
- [ ] With a friend at the table: you end a running game for another board: the friend sees the new board at once.
- [ ] Each board's look: XOX playful cells, Four in a Row on its blue stand, dama and chess on wood with captured
  pieces beside the names, backgammon with the dice tray under the board.
- [ ] Draw & Guess and Quiz lobbies: one small card in the middle with the players as chips, no settings column.
- [ ] Every game opens as a small window by default; switch one to "in the video's place", close and reopen it: it
  remembers that for that game only. Phones: unchanged (full screen).

**0.9.97.57 (🎮 card BHG: games quality pass):**
- [ ] Quiz with a friend: start a game, the friend reloads their page mid-question: they are back in the same game
  within a few seconds, scores kept (before: the game went back to the lobby for both).
- [ ] Draw & Guess the same: the friend reloads mid-round, the round goes on.
- [ ] Classics against Glowbeam (chess or backgammon): make a move, reload the page: the board comes back as it was,
  you keep your seat. Minimize it (✕), reload: it stays minimized, 🎮 has its dot.
- [ ] On your phone: open chess, dama and backgammon: the board fills the width, both names readable; the Quiz and
  Draw & Guess lobbies show whole without being shrunk.
- [ ] Open Snack Bar, reload: it opens again by itself.

**0.9.97.52 (card SZ: a lighter room page):**
- [ ] Nothing new to see: in a room join voice (the IP notice and the pre-join window open at once), share your screen,
  a friend watches it; a TikTok / Vimeo link and the sync test still play; sounds still play; ? opens the shortcuts card.
  On the film page voice still works.

**0.9.97.50 (security R4-9 + R4-10):**
- [ ] Nothing to see: search YouTube twice for the same words; both work (the second comes from the server's cache
  when the address allows it). The hidden TV pairing stays off on the live site.

**0.9.97.49 (security review 4: R4-2, R4-3, R4-5):**
- [ ] Nothing to see in the room: rooms open and join as before; `/connection` still runs all its rows ("200 kB answer"
  included).
- [ ] Owner's settings (review §5): create the `production` environment (Settings → Environments) and move the deploy
  secrets there; turn on private vulnerability reporting. The deploy keeps working before and after.

**0.9.97.47 (image upload budget across rooms, security R4-1):**
- [ ] Nothing to see in normal use: in a room add a custom emoji (😀 → 🖼️ Add) and paste a picture into the chat;
  both still appear for a friend. (The new limit, about 70 full-size pictures per address and day across all rooms,
  only stops scripts.)

**0.9.97.45 (🐞 Test Lab, step DL2: fake friends):**
- [ ] In a room with `?debug=1` on: 🐞 → 👥 → ＋ Add three times: three 🤖 people join (faces in Together). Press their
  buttons: 💬 say, 😀, Pause / Play, +30 s, ⏳ stall (the room waits for them), ↺ leave & back, 👑 host. 🗣 Chatty: they
  write by themselves. Start the sync test with them: it plays. Turn the lab off: they all leave.

**0.9.97.44 (🐞 Test Lab, step DL1):**
- [ ] Open any page with `?debug=1`: 🐞 bottom left; Ctrl+Shift+D (or 🐞) opens the lab on the right, the room makes
  room for it. In a room: 📊 Status shows the versions, the connection, the clock offset and a drift line; 📜 Log shows
  your messages going out and coming back. Ctrl+K: type "mark", Enter, then Undo. "🐞 This is a bug" shows a text;
  Copy and paste it to the Planner. On the phone it is a sheet from the bottom. `?debug=0` turns it off.

**0.9.97.43 (messages below the message box in fullscreen, card R25):**
- [ ] In fullscreen (YouTube, a video file, a film page), press Enter to open the message box and leave it open; let a
  friend write a few messages: they come in below the box and its 💬 button (about half way down the video), stack
  downward, and never cover the box, the button or the player's bottom bar. Size as before.

**0.9.97.42 (shortcuts right after a click in the player, card R26):**
- [ ] In a room with a YouTube video, click on the video (play / pause), then press Enter at once: the cursor is in the
  message box. The same with 1 (an emoji), P (pin) and T; in fullscreen too. YouTube's seek bar, ⚙ settings and
  captions still work by mouse. On a film page with the extension: click on the film, press Enter: the message box
  opens (also in fullscreen) and stays open while you type.

**0.9.97.41 (home screens filled, avatar picker without tabs, cards 15f + R27):**
- [ ] Home page: each screen's orange picture reaches its frame (no dark band along the top or left), and there is no
  empty strip left of Glowbeam; the text and the art still look balanced.
- [ ] Open the avatar picker (join card or profile): no tabs, every avatar in one mixed grid, the same order each time
  (and on your phone); pick one with OK or a double click.

**0.9.97.38 (Opera Night theme removed, stream beside the faces, cards R22 + R23):**
- [ ] 🎨: no "Opera Night" any more; if you had it, you now see Gece.
- [ ] With a friend, share your screen: in the Together card "🔴 You're live · 👁 0/4", End stream and the quality now
  sit right of the faces; the chat below keeps (almost) all its room. Your friend sees "🔴 … is live" and Watch stream
  in the same place. Before a stream the card looks as before.
**0.9.97.36 (the film page keeps a new name, BH7):**
- [ ] In a room on the main site change your name (profile → name), then open a film page in the room with the
  extension: your friend sees you with the new name on the film page, never the old one.

**0.9.97.34 (bigger chat messages in fullscreen, card R21):**
- [ ] On a computer, open a YouTube video and a video file in fullscreen; from a second tab write a message: it comes
  in on the right side, about a quarter down the video (not in the very top corner), with clearly bigger text, left of
  the button column. Send five or six quick ones: they stack and never cover the player's bottom bar. Same on a film
  page in fullscreen. A phone looks as before.

**0.9.97.33 (home art: one soft light, a tidy device row, card 15e):**
- [ ] Open the home page on your computer (and at 1366 × 768 if you can): Glowbeam's one cone of light falls on the
  laptop, the tablet and the phone, the laptop brightest; no slab behind them and no line where the light ends; the
  three devices stand in one row with equal gaps, none covering another; the space left of the text, between the text
  and the art, and right of the art looks the same; the phone: the art on top, the phone device not cut off.

**0.9.97.30 (parody avatars removed after the IP audit, card R20):**
- [ ] In a room, open the avatar picker: two tabs, "Themed" and "Genres" ("Temalı" / "Türler"), no Parody tab. Genres
  shows 18 (detective, pirate, astronaut, inventor, ninja, cowboy, vampire, robot, hero, explorer, chef, rocker, ghost,
  alien, samurai, fairy, spy, armadillo) without scrolling; pick one and check it in the chat and the faces strip. If
  you had a parody avatar saved, you now have a themed one instead (once; your other rooms too).

**0.9.97.29 (the owner's test board on our site):** removed in 0.9.97.39 (card R24); nothing to test.

**0.9.97.28 (home art bigger, themed Glowbeam, 🎨 back, card 15d):**
- [ ] On the home page (computer + phone): the laptop, tablet and phone look bigger; 🎨 is at the top right and opens
  the themes; pick another theme and Glowbeam changes its hat / costume. On Help, Privacy, Thanks and the extension
  page 🎨 takes you to the home page with the themes open. Tell us if the black box over Glowbeam's head is still there
  (and which theme / browser).

**0.9.97.27 (saved rooms follow the host, BH6):**
- [ ] Save a room, let a friend in, "Make host" them. On your home page the room's ✕ no longer says it will also
  unsave the room; on the friend's home page it does.

**0.9.97.25 (order of things, BH5):**
- [ ] Open a brand-new room alone in a fresh browser: the intro plays first, the invite window opens only after it,
  and the 3 tips come after you close the invite window. Reload: none of them again.
- [ ] Remove a friend from the room: on their home page there is no "Continue" line for that room.

**0.9.97.24 (two names in one browser, R16 + R17; nothing before you are in, R18):**
- [ ] In one Chrome open the room twice, as "alperen" and "alperen 2": the room says 2 people, each tab sees the other;
  a private message from one to the other arrives (no "not in the room" note). Reload either tab: it keeps its own
  name and both still see each other; leave one tab in the background for 30 min and check again.
- [ ] With "Ask before letting people in" on, a friend in a fresh browser knocks: while waiting at the door they see no
  tips, no invite window and no "continue" line on the home page afterwards; once let in, the 3 tips come.

**0.9.97.23 (home art with three devices, card 15c):**
- [ ] Open the home page on your computer and your phone: Glowbeam's light falls on a laptop, a tablet and a phone; all three bars move together; the three faces are drawn avatars (others after a reload); the phone shows no small words in the art.

**0.9.97.21 (English addresses, card C1):**
- [x] Open an old saved link `/baglanti` and `/eklenti.html`: they land on `/connection` and `/extension.html`. (owner, 4 Nov: /baglanti ok)

**0.9.97.19 (knock fixes from the bug hunt, BH3):**
- [ ] With "Ask before letting people in" on and a friend inside: close your tab; another friend knocks. The friend
  still inside (acting host while you are away) gets the "wants to join" card and can let them in.
- [ ] Someone waits at the door and you turn the switch off: they come in at once.

**0.9.97.16 (game titles in a small window, card R10):**
- [ ] Open XOX, put it in a free window and drag it small: the title still says "Tic-tac-toe" in full (the buttons go to
  a second row), only "· started by …" gets cut.

**0.9.97.16 (one place for each thing, card R9):**
- [x] Computer: ⋯ More shows only the room's things (film time, save, recap, shortcuts, sync test, rules). The profile
  menu shows you (language, move, name, avatar, theme) and one small line "Help · Feedback · Privacy"; nothing is in both.
- [x] Phone: ⋯ shows each tile once; ⋯ → Profile has the language (TR / EN) and the small Help · Feedback · Privacy line.

**0.9.97.16 (the intro for everyone, card R7):**
- [ ] Send the invite link to a friend: when they enter, they see the Sidelit intro (light + Glowbeam) once; a reload
  doesn't show it again. With "Ask before letting people in" on, they see it right after you let them in.

**0.9.97.14 (private messages, card R13):**
- [ ] With two friends in a room: press a friend's name in the chat (or their face → "🔒 Message privately"), write
  something. Only that friend gets it ("🔒 Private · from …"), the other friend sees nothing; ✕ over the box goes back
  to the room chat. Reload: the private message is not in the history. Try it on the phone too.

**0.9.97.10 (redrawn parody avatars, card R14):**
- [x] Avatar picker → Parody: every face is the new drawing; Anime has the notebook genius and the sweet-tooth sleuth,
  the white-haired hunter is under Game. Pick one: it looks right in the chat, the faces and the join card.

**0.9.97.9 (ask before letting people in, card R12):**
- [ ] In your room: 🔗 Invite → turn on "Ask before letting people in" (also in ⋯ More → Room rules). A friend opens
  the link: they see "Waiting for the host to let you in…", you get a card with their name and picture → Let in. Try
  again with another friend (or a private window) → Refuse: they are out and cannot come back. A friend who was let in
  and reloads passes straight in.

**0.9.97.7 (two people with the same name, card R11):**
- [ ] Join your own room from a second browser (or a private window) with the same name and avatar: the room says
  "2 people", two faces in Together; your two tabs in the same browser still count once.

**0.9.97.3 (repo hygiene, security L10):**
- [ ] GitHub → the repo → Settings → Code security (or "Advanced Security"): turn on **Dependabot alerts** and
  **Dependabot security updates** (free on a private repo). Weekly update PRs then come by themselves; Claude merges
  them when CI is green.

**0.9.97.2 (privacy link, security L9):**
- [ ] On a phone: the join screen (name + avatar) has "🔒 Privacy" under the button; ⋯ in the room has "Privacy" near
  the end; both open the privacy page in the site's language (switch TR / EN and try again). On a computer: ⋯ More and
  the profile menu have it too.

**0.9.96.25 (game rules, security L6):**
- [ ] With a friend, open Draw & Guess or the Quiz: only the first one in (the one who picks the settings) can press
  Start; the friend sees Start dimmed and "<name> picks the settings and starts the game". If the first one leaves,
  the friend can start.

**0.9.96.23 (owner bug: the stream button was gone):**
- [x] In a room with no video yet, alone or with a friend, in voice or not: "🖥️ Paylaş ▾" (Share) is in the Together card;
  sharing your screen works, the friend's "▶ Watch the stream" works. The camera count next to "Seste 1/6" shows a small
  camera drawing, not an empty box (Windows).

**0.9.96.15 (YouTube usage counters, card Y3):**
- [ ] GitHub → the repo → Settings → Secrets and variables → Actions → New repository secret `USAGE_TOKEN`: any long
  random text (a password manager can make one; never paste it in a chat). The next deploy uploads it.
- [ ] Read the counters (PowerShell): `irm https://screen-with-me.swm-server.workers.dev/api/youtube/usage -Headers
  @{"X-Usage-Token"="<your token>"}` → per day: searches, Discover, More like this, channel feeds, title lookups, and
  the units. These are the numbers the YouTube quota form asks for.

**0.9.96.13 (accessibility, card A11y):**
- [x] On a computer, without the mouse: Tab from the top of a room (first "Skip to the video"), reach the buttons beside
  the video, open ⚙️ and 🔗 Invite (Tab stays inside, Esc comes back to the button), ⋯ More with the arrow keys.
- [x] YouTube search, Shorts ＋ Add and the ♾ window show "Results from YouTube · YouTube Terms of Service"; the link opens YouTube's terms in a new tab.
- [ ] Optional: with a screen reader (NVDA on Windows or VoiceOver on a Mac / iPhone) the room name, the buttons and the
  XOX squares are read out with sensible names.

**0.9.96.12 (the new home page, card 15b):**
- [ ] Open the home page on the computer, a tablet (both ways) and the phone: Glowbeam shines on the screen, the slogan,
  two buttons and three small cards all fit without scrolling; "How it works" is below. Create a saved room; join one
  with a code.

**0.9.96.11 (card 16 part 3):**
- [x] Film page (extension): send an emoji and a chat message in fullscreen: both float over the film, no black box.
- [ ] Phone: open XOX in a room: the board sits in the middle of the screen. Hold the phone sideways in an empty room:
  faces and chat on the right.

**0.9.96.10 (tablets, card T):**
- [ ] On a tablet held upright, open a room with a video: the video on top with its buttons beside it, the chat on the
  left below, Together and Queue / People on the right; nothing scrolls. Type a message (the keyboard must not change
  the layout), tap People / Queue, open XOX (it opens where the video was).
- [ ] Turn the tablet sideways: the computer layout, the video keeps playing; turn back: the tablet layout again.
- [ ] Open a Short on the upright tablet: the bottom bar is one row of icons.

**0.9.96.7 (cinema mode, computer):**
- [ ] In a room with a video press **T** (or rail ⋯ → 🎞 Cinema mode): everything around the video goes dark, the video
  grows, the top bar hides (move the mouse to the very top to get it back). A friend's message shows under the video
  with a number on 💬. **T** or **Esc** leaves; a reload in the same tab keeps it.

**0.9.96.6 (card 6g, computer):**
- [x] An empty room: the rail on the right is hidden until the mouse reaches the video's right edge, like with a video.
- [ ] ⋯ More has no "Games" any more (🎮 on the rail opens them); on the phone ⋯ still has Games.
- [ ] Home page: no theme picker; change the theme in the room (⚙️ My screen or the profile menu).
- [ ] Turn your camera on with a friend: the cameras open in one window on the page, side by side; the Together card
  has no camera tiles; the window's top switch makes free tiles that start under the small menu.
- [ ] 🔍 next to the link box is just a lens; the Glowbeam costumes (Gece nightcap etc.) sit on the head.

**0.9.96.3 (test panel, phone first):**
- [ ] Open the site once with `?debug=1` at the end of the address: a 🐞 appears bottom left; tap it: versions,
  connection, and in a room the sync numbers. "📋 Copy report" and paste it to Claude when something breaks.
  `?debug=0` (or "Turn the panel off") hides it.

**0.9.96.2 (Thanks page, computer + phone):**
- [x] Footer → "Thanks" (and Help → the thank-you line): the six names, Glowbeam, "Send feedback" opens the form;
  TR / EN switch at the top works, nothing scrolls on the phone.

**0.9.96.1 (Shorts):**
- [ ] ♾ window: paste a channel's link (or type its @name) → that channel's Shorts fill the queue.
- [ ] ♾ → Discover: the country box says "My country"; pick another country or "World", tap a category: the Shorts change.

**0.9.96 (computer + phone), after you add the token (steps in PR "Send feedback"):**
- [ ] ⋯ More → 💌 Send feedback (also in the profile menu and on the Help page): pick a type, write a line, send.
  "Thanks! We got it." shows and an issue labelled `feedback` appears in the repository. Before the token: the form
  says feedback is off and shows the e-mail address.
- [ ] Tick "Attach technical details", open "See what is sent": only versions, browser and connection; no room or names.

**0.9.95.6 (computer + phone):**
- [x] Enter a room: the intro looks like Design's preview: the logo pops in dark, the light beam comes out of the
  triangle and bursts, the eyes open and blink, the little golden mascot springs out of the light, "Enjoy the show!".
- [ ] Pick a few themes (home page strip): each one shows the golden mascot in that theme's costume.
- [ ] A new empty room: the rail is beside the empty video. 😀, 🎮, 🎙 and 📷 work before any video; ⛶ and the speed
  in ⋯ are dimmed and say "Add a video first". After the first video everything works as before.

**0.9.95 (Sidelit, computer + phone):**
- [ ] Home, a room, the extension popup and the film page say **Sidelit** with the new night-gold logo; the browser
  tab's icon is readable; the empty room shows the little golden mascot.
- [ ] Update the extension: extract the new zip **into the same `screenwithme-extension` folder** and press ↻ (a new
  folder would be a new extension and lose its settings); the toolbar icon is the new logo.
- [ ] Phone: add the site to the home screen again: the new icon fills the shape.

**Lane B for the big test round (3 Nov 2026 →):**
- [ ] 0.9.97.35 Classics: open 🎮 → Together: there is one "Classics" card (no separate XOX / Four in a Row). Open it: a
  shelf of boxes (XOX, Four in a Row, Dama; chess and backgammon say "soon"). Pick Dama alone: "Play against Glowbeam"
  offers three levels; pick one and play (a man shows where it can go; a capture is a must, the longest one). Glowbeam
  stands beside the status line as the referee. With a friend: they join, you switch to XOX between games from the
  shelf, play a game. Mid-game the shelf only lets you go back to the board you're on.
- [ ] 0.9.97.51 Test Lab server powers: nothing to test by hand on the live site (they exist only on a local test
  server, and the live e2e checks after every deploy that live refuses them). Locally (`npm run dev`), with the lab on:
  at a Classics table "set the mate1 position" shows a chess board where Ra1–a8 mates; at a Quiz table "end this phase
  now" reveals the answer at once; in a room with a film "Fill the tip jar now" lights the 🫙 pill.
- [ ] 0.9.97.48 Test Lab games: open a room with `?debug=1`, press 🐞, go to 🎮 Games (or Ctrl+K and type "games").
  Open Snack Bar from there, give it +10K coins, then "pretend the film plays" + "time ×10": the coins climb. Try "a
  customer now" and "the film's receipt now". Open Window Garden: "bloom now", night sky, rain. Open Five Frames: show
  the answer, move a day. Then "Restore my real saves": your own Snack Bar / garden / Five Frames are back as before.
- [ ] 0.9.97.46 Chess: open 🎮 → Classics → Chess on the shelf. Alone, pick "Medium": Glowbeam plays black. Tap a piece:
  the squares it can reach light up; tap one to move. Try castling, and walk a pawn to the last row (a chooser asks
  queen / rook / bishop / knight). A king in check glows red; checkmate ends the game with "Checkmate!". With a friend:
  one plays white, the other black. Backgammon (same release): Classics → Backgammon, "Medium". Press 🎲 Roll: the
  server rolls; your checkers that can move light up; tap one, then a lit point. A double gives four moves. Hit a
  lone black checker: it goes to the bar and must come back in. Glowbeam rolls and plays its own turn.
- [ ] 0.9.97.40 Draw & Guess: open a Draw & Guess table with a friend. In the lobby the host picks a word category (or
  "All"); the words offered then come from it. While drawing try the 🧽 eraser, undo, then redo (button or Ctrl+Y); a new
  stroke after undo clears the redo.
- [ ] 0.9.97.37 Quiz bank: play two or three quizzes in a row with a friend. Questions start easy and get harder within a
  game (stars next to the category), and the same questions don't come back game after game (the help page says
  "Almost 1200 questions").
- [ ] 0.9.97.32 Tip jar and cuttings (side games 2, picks 5 + 8), with a friend: both open Snack Bar while a video plays
  and serve: a 🫙 pill shows how full the room's jar is; when it fills, both get a note and the pill says +10 % until the
  film ends. Then open Window Garden with a plant in bloom: "🎁 Give a cutting" → your friend's name. Your friend gets a
  note with the garden closed; in their Window Garden an empty pot offers "🎁 <plant>" and plants it. A bloom gives only one.
- [ ] 0.9.97.31 Snack Bar, side games 2: play a video and open Snack Bar. Within a minute a customer walks up with a
  line; tap them: coins pop and they leave happy. Let a 20-min-or-longer video end: Glowbeam's receipt shows (watched,
  served, best stand) with a golden bucket; "Collect" pays it. 🏅 in the footer opens the badge wall (tap a badge to see
  how to earn it) with the decorations below (buy the marquee lights for 500: they twinkle on the sign). Open a new
  cinema (or more): the drive-in, the rooftop and the art house each look different and say their twist.
- [ ] 0.9.97.31 Window Garden, side games 2: when two plants bloom side by side a 🌈 colour seed may drop; plant it from an
  empty pot: the plant grows in a new colour. Tap a plant in the album strip: its page shows the colours found and the
  film / friends of its first bloom. The sky outside follows the time of day (some days it rains). 🎨 opens the
  decorations (petals from picking): curtains, fairy lights, a sleepy cat, a lantern; at night a moth or a firefly
  may visit and goes into the album.
- [ ] 0.9.97.31 Five Frames, our own look (IP audit): open 🎮 → On the side → Five Frames and guess a word. A letter in the right
  place gets a solid gold frame and ✓, one in the word a dashed gold frame and •, one not in it fades with ×; no green,
  yellow or grey fills anywhere (board, letter tray, legend, "How to play", the gallery cover with CLOSE / STAGE /
  SCENE). Readable for colour-blind players (line and sign differ, not only colour).
- [ ] 0.9.97.31 Game windows: with a friend, open XOX and play a move each. Press ✕ on the game window: it only goes
  away (the friend still plays, 🎮 brings it back). Press "↩ Leave table": it asks first. "⏹ End table" asks first too;
  in the 🎮 hall the table's button says "End". Close or reload the tab mid-game: the browser asks "Leave site?"; after
  the game is over it does not. Snack Bar / Window Garden: no close button any more, ✕ only hides them; ↺ next to "?"
  starts over after a question. Window Garden while a video plays: pick a growing plant, press "✨ Glowbeam": Glowbeam
  shines on that pot (once per video). Watch a video of 20 min or more to its end with the garden closed, then open the
  garden: a seed is waiting.
- [ ] 0.9.97.28 Side games only in a room: open Snack Bar and Window Garden in a room with nothing playing: the scene
- [ ] 0.9.97.31 Side games only in a room: open Snack Bar and Window Garden in a room with nothing playing: the scene
  says "Closed until the film plays" / "Resting until the film plays" and "Nothing changes while you're away". Play a
  video: the sign goes, coins come, plants grow. Leave the room for a while and come back: no "while you were away"
  coins, the plants are exactly as you left them.
- [ ] 0.9.97.26 R15: YouTube in fullscreen, a friend writes a message: it comes down over the video at the top right,
  left of the rail; the video never gets narrower, no dark column on the right; your camera floats over the video.
- [ ] 0.9.97.20 BH2: Five Frames: skip a day after a win; the next day the 🔥 next to the day number (and in the games
  gallery) shows 0, not your old streak.
- [x] 0.9.97.18 BH2: start a YouTube video and move the mouse to the video's right edge and away: the rail slides in and
  out beside the video, never fading in over it.
- [ ] 0.9.97.17 BH2: a friend shares the screen, you press Watch, then reload your page and press Watch again: the picture
  comes back (it used to stay black).
- [ ] 0.9.97.15 R8: 🎮 → On the side → pick a game you never opened: the "How to play" cards are there at once. Open the
  profile menu, then "Change theme": every preview picture is already there.
- [ ] 0.9.97.13 R6: the invite window has no "show this when I'm alone" tick box; ⚙️ My screen has "Open the invite
  window when I'm alone in a room" (on); turn it off: a new empty room opens without the window.
- [ ] 0.9.97.13 R5 (update the extension first): on a film page, out of fullscreen, move the mouse slowly to the right
  edge of the film: the rail opens when the mouse is about a finger's width (40 px) inside the film; a mouse that only
  passes by doesn't make the film jump; in the middle of the film the rail goes again.
- [x] 0.9.97.12 R4: in fullscreen press T: fullscreen closes and cinema mode opens; T again leaves cinema mode.
- [x] 0.9.97.12 R3: YouTube in fullscreen with nothing going on: no dark strip on the right, the video reaches the rail.
  Turn your camera on: it sits in a column beside the video; drag the camera window onto the video: the empty column
  goes away; camera off: no column. Ask a friend to check theirs too.
- [x] 0.9.97.11 R2: in a room press Enter once: the cursor is in the message box. Also with a video playing, after
  pressing a rail button, in cinema mode (T) and in fullscreen: one Enter, never an empty window first.
- [ ] 0.9.97.8 R1: with a friend, both in voice, the friend shares the screen and you watch. Open a game (XOX, then
  Draw & Guess), let the friend join it, close it: nobody is thrown out, the stream and voice keep going, every game opens
  on the first press. If a new version goes live while you watch (the room reconnects for a moment), the stream comes
  back by itself.
- [ ] 0.9.97 🎮 Side games polish: in a room, 🎮 → "On the side" → Snack Bar, then Window Garden, then Five Frames.
  Each one opens with "How to play" picture cards the first time (Next / Let's play; ✕ or Esc skips); the "?" in the
  game's top bar shows them again; they don't come back on the next open. Each window opens big enough that the text
  is easy to read and nothing is squeezed; the window's title shows the game's full name. Five Frames: green ✓ = right
  place, yellow • = in the word, grey = not in it; the three are explained under the board until your first guess;
  after Enter the row turns over letter by letter. The footer and the Help page have a "Licenses" link (the word list
  credits are no longer inside the game). Try it on the phone too and in Turkish.
- [ ] 0.9.96.5 🎧 Podcasts: type words (e.g. a topic you like) in the link box and press Enter, then "🎧 Podcasts" on
  the results: shows with their pictures; open one, "▶ Play now" on an episode: a friend hears it at the same moment,
  the cover art shows in place of the video, pause / seek follow. Try a Turkish and an English show.
- [ ] 0.9.96.4 📲 Move to another device: on the computer, in a room: profile picture → 📲 Move to another device →
  Send. Scan the QR code with the phone: the phone asks the computer, press "Send" on the computer; the phone says
  what moved (play a bit of Snack Bar first so there is something to move). Reload the phone: your coins, saved rooms
  and name are there. Also try a wrong code and "No".
- [ ] 0.9.95.5 🎟️ Five Frames: 🎮 → "On the side" → Five Frames. Tap letters (or click the board and type) to
  guess today's five-letter word in 7 tries; gold ✓ = right place, gold outline • = in the word. EN / TR switch at the
  top (Turkish has its own word and Ç Ğ I İ Ö Ş Ü). When solved, "Copy result" gives a line without the word. Are the
  words fair (too rare? any you would remove)? Same word for a friend on the same day?
- [ ] 0.9.95.4 🌱 Window Garden: 🎮 → "On the side" → Window Garden. A small fern seedling waits on the sill. Play a
  video with a friend: it grows (only while the video plays), a 💧 shows when it is thirsty, "Water" fills it again.
  When it blooms, "Pick it": it goes into your album (the strip of 8 plants at the bottom). A seed comes every 30
  watched minutes and when a film of 20+ minutes ends; plant it in an empty pot. Cozy enough? Sounds OK?
- [ ] 0.9.95.3 🎮 Games gallery: 🎮 (rail, ⋯ → Games, phone ⋯) opens one window with two tabs, "👥 Together" (a
  picture card per game: a press opens a new table, your friend gets the invite) and "🍿 On the side" (Snack Bar with
  your coins; Window Garden and Five Frames say "Soon"). It opens on the tab you used last and never needs scrolling,
  also on the phone. Do the pictures look right?
- [ ] 0.9.95.1 🍿 Snack Bar: 🎮 → "Play on the side" → Snack Bar opens in a small window (and as a sheet on the
  phone). With nothing playing the coins stand still; play a video with a friend: coins come in, "👥 +10 %" shows (more
  when you are both in voice). Buy the soda fountain: it appears on the counter. Tap the counter: +coins. Type a chat
  message while it is open: keys 1–8 / Enter still work for the room. Close it, come back after 10 minutes: "While you
  were away". Two tabs: the second says "open in another tab". Does it feel sweet? Sounds OK?
- [ ] 0.9.93.21 Vimeo: paste a Vimeo link (`vimeo.com/<number>`, also an unlisted `vimeo.com/<number>/<code>`) with a
  friend: it plays in Vimeo's own player on computer + phone, pause / play / jumping in Vimeo's bar follows for both,
  the queue shows the real title, speed stays 1×.

**0.9.93.20 (computer):**
- [ ] YouTube in fullscreen with nothing going on: no dark empty strip on the right, the video uses the whole width
  (only the rail's thin edge). A message, the "waiting" note or a camera opens the side column; a few seconds after
  the last message it closes again.

**0.9.93.19 (computer):**
- [ ] Home page: on the right a laptop and a phone show the same video moving together, a dotted line between them, a
  message drifting over to the phone; under the hero three short features (No app · Together in voice and camera ·
  Games in the room), then the themes. Does it feel right? On the phone the home page looks as before.

**0.9.93.18 (computer + phone):**
- [x] ⚙️ Settings (My screen), and ⋯ → Film time / Save the room / Room rules: each opens as one clean window, rows
  read on one line (title + short description + switch), nothing scrolls inside on your laptop.

**0.9.93.17 (computer, with the extension):**
- [ ] On a film page (room view and fullscreen): the rail on the right is hidden while you watch; bring the mouse to
  the film's right edge and it opens, the film getting a little narrower; move the mouse back onto the film and it
  closes, the film widening again. A mouse just passing the edge doesn't make the film jump. The rail's buttons work.

**0.9.93.16 (computer):**
- [x] The extension page (top, under "What does it do?") and the "Go to the film" card (in a room, a film page without
  the extension) explain in two lines why the extension asks for every website; the link opens the help page's answer.

**Card 1, "the rail never goes away in YouTube fullscreen" (owner's laptop has no touch screen; Claude could not
reproduce it with a plain mouse, see `yt-room` harness):**
- [ ] ⋯ on the rail (or Settings → My screen): is "Keep the controls open" ticked? Ticked, the rail never hides (by design).
- [ ] After Ctrl+F5 the footer shows 0.9.93.15 or later.
- [ ] Fullscreen opened with our ⛶ (not F11: F11 is the browser's fullscreen and keeps the room's window layout).
- [ ] Browser + version and OS, sent to the Planner.
- [ ] If it still stays: a 10 s screen recording (YouTube fullscreen, mouse in the middle).

**0.9.93.15 (computer + phone):**
- [ ] Read the Turkish help page (footer "Yardım", the profile menu's ❔, or ⋯ → "Yardım ve SSS"): is anything unclear
  or wrong? The English one says the same.
- [ ] On the phone, ⋯ → "Yardım ve SSS" opens the help page in a new tab and the room stays open.

**0.9.93.14 (computer + phone):**
- [x] A YouTube video still plays normally (the player now comes from youtube-nocookie.com, YouTube's privacy mode):
  play, pause, seek, captions and quality in YouTube's bar, a Short in the Shorts view. The very first YouTube video
  in a room may take a moment longer to appear (YouTube's code now loads only then).

**0.9.93.13 (computer + phone):**
- [ ] A new room on the computer: only the link box, Invite, the chat and "Join voice" show (no button column, no
  Share, no Queue / People tabs) until the first video plays; then everything comes back.
- [ ] "⋯" next to Invite: Games, Film time (host), Save the room, Today's recap, Keyboard shortcuts, Sync test, Room
  rules; each opens from there. ⚙️ now only has "My screen".
- [ ] On the phone, ⋯ has the same items in the same order.

**0.9.93.12 (computer + phone):**
- [x] Home page after being in a room: "Continue where you left off" is one thin line above the big title (room name,
  who is inside, what plays), cut with "…" when long; click it to go back in, ✕ forgets it.

**0.9.93.11 (computer + phone):**
- [ ] 🔗 Invite: two tabs. "Link": the link with Copy and a green WhatsApp button with WhatsApp's own logo. "QR code":
  only a big QR code and "Copy image" (paste it into a chat to check). No scrolling, also on the phone.

**0.9.93.10 (computer, YouTube):**
- [ ] A friend's emoji rises from their face in the "Together" card, not over the YouTube video (with the side panel
  hidden: from the 😀 on the right column, which opens for a moment).
- [ ] The "3-2-1" countdown for a new video is a small card above the chat's message box, not big numbers on the video.
- [ ] The column on the right still opens when the mouse reaches the video's right edge (there is now a thin dark strip
  beside the video for that).
- [ ] YouTube in fullscreen: the video leaves a column on the right; notes, cameras (both camera layouts) and new
  messages appear there, never on the video. You can still drag a camera onto the video yourself.

**0.9.93.9 (computer + the film page with the extension; update the extension):**
- [ ] An empty room: no bar under the video any more; the button column is on the right of the video (😀, 🎮, 🎙, 📷,
  ⋯, ⛶ dimmed until something plays) and stays there.
- [ ] A video file (or YouTube): the column comes when the mouse reaches the video's right edge, the video gets a little
  narrower so nothing covers it, and it goes when the mouse leaves; the same in fullscreen.
- [ ] The film page (extension): no bar under the video either, only the column on the right of the film, always there,
  never over the film (in fullscreen too). ⋯ has speed, sync, next. The film's own bar works as before.

**0.9.93.8 (nothing to see: a server security fix):**
- [ ] Rooms, chat and votes work as before, also on the phone hotspot. (Fixed: one person with the room link could
  reset a room for everyone through the backup connection; votes count only people in the room.)

**0.9.93.7 (computer; especially a laptop with a touch screen):**
- [ ] YouTube in fullscreen: move the mouse to the right edge (the button column comes), press 🎙 or 📷 without being in
  voice and close what opens (Esc), then move the mouse to the middle and wait: the column goes away within a moment.
  Root cause: a touch-screen laptop can tell the browser "touch first", and the room treated it like a tablet that
  keeps the column on screen; a pressed button also held it. Now a mouse anywhere means the computer behaviour.

**0.9.93.6 (phone + computer, nothing should look different):**
- [ ] On the phone open the home page and a room: it should open at least as fast as before; the invite window (🔗 /
  ⋯ → Invite) with its QR code, the first-time tips in a fresh browser, adding a custom emoji or a chat image all still
  work (they now load when first used).
- Note for Claude: `scripts/harness/tv/run.cjs` (TV version, frozen) is stale after the phone redesign: the TV button
  is not on screen on a phone (no top bar since 0.9.92.3) and the link box sits behind ＋. 0.9.93.6 fixed the first
  steps (TV mode opens with the lazy TV code); the rest waits until the TV version is unfrozen.

**0.9.93.5 (computer):**
- [ ] YouTube in fullscreen: open ⋯ or 😀 on the right, press Esc (or send an emoji), move the mouse onto the video
  and leave it still: the button column goes away together with YouTube's bar.

**0.9.93.4 (computer):**
- [ ] YouTube in fullscreen, a friend writes: the message appears at the top right, left of the button column, not
  at the bottom over YouTube's bar.

**0.9.93.3 (computer):**
- [ ] In voice with a friend's camera, cameras in one window (▣), fullscreen: the window is wide and the cameras sit
  side by side, as outside fullscreen.

**0.9.93.2 (computer):**
- [ ] YouTube, also in fullscreen: open the rail at the right edge, open 😀, move the mouse onto the video: the emoji
  window and the rail close. Click the video while a rail window is open: they close too.
- [ ] A new room has a nice name ("Velvet Lounge"…) in the top bar and the tab, the same for your friend.
- [ ] Press ? in the room: the keyboard shortcuts card (also in ⋯ and the profile menu).
- [ ] With a friend: People tab → 👑 next to them → confirm: they are the host, you are a guest; they can hand it back.
- [ ] With a friend: start a new (non-Shorts) YouTube video or file: both screens count 3, 2, 1, then it plays for both
  at once. Settings → Room rules → "3-2-1 countdown" turns it off.
- [ ] Leave the room, open the home page: "Continue where you left off" with the room's name, who is inside and what
  plays; its button takes you back, ✕ hides it.

**0.9.93.1 (computer + phone):**
- [ ] Create a room from the home page: the invite window opens by itself (link, Copy, WhatsApp, QR code; on the
  phone also "Share"). Scan the QR code with the phone: it opens the room. Untick "show this when I'm alone": a new
  room opens without it; 🔗 Invite still opens it.
- [ ] Shorts view: ＋ (Add) and ♾ windows look right (box and button on one row, nothing overflowing, results scroll
  inside the window). On the phone the ＋ sheet has a title and ✕.
- [ ] Copy a YouTube link, click an empty spot in the room and press Ctrl+V: it goes to the queue (plays if nothing
  plays). Dragging a link onto the page does the same.
- [ ] With a friend: switch to another tab, let them write: the room's tab title shows "(1) …".

**0.9.93 (computer, YouTube):**
- [ ] Move the mouse to the video's right edge: the button column opens at once (the video makes room); move away: it
  closes almost at once. A mouse move in the middle of the video does not bring it. Same in fullscreen.
- [ ] ⋯ → "Keep the controls open": the column stays; Settings → My screen shows the same switch, turning it off there
  lets it hide again. (If you hid the controls in 0.9.92.8, they are back.)
- [ ] With a friend: their emoji flies over the video again.

**0.9.92.9 (computer, YouTube):**
- [ ] "Everyone ready" wait, a game invite or "start the next one" shows above the message box in the chat (above the
  video when the side panel is hidden), not on the video. A video file still shows them on the video.

**0.9.92.8 (computer + phone):**
- [ ] Computer, a YouTube video: no bar under the video; move the mouse onto the video: the button column appears
  beside it and the video makes room; rest the mouse: the column goes, the video is full size again. ⋯ has speed,
  sync, next, hide/show the side panel and "Hide the controls" (then "Controls" above the video brings it back).
  (0.9.93: replaced by the right edge + "Keep the controls open", see above.)
- [ ] A video file: the buttons sit over the video's edge as before; also no bar under the video.
- [ ] 🔍 Search next to the link box (words → YouTube results).
- [ ] Phone sideways (no fullscreen): video left, one big ⛶ right; ⛶ → fullscreen; upright again → back. Games only in
  ⋯ (a dot on ⋯ when a game is minimized). ⋯ → Dil asks English / Türkçe. Person sheet → small / medium / large changes
  the camera picture size.
- [ ] Turn off Wi-Fi / data in a room: the "can't reach the room" card has "Try again" and "Test the connection"; the
  test page has "Back to the room".

**0.9.92.7 (computer):**
- [ ] Open a room on the laptop and the big monitor: the video fills much more of the screen, less empty space on
  the sides; the chat panel is a bit wider on big screens. ⇥ (hide the side panel) still works.
- [ ] The first screen of a room (name + avatar) is bigger.

**0.9.92.6 (your phone feedback, on your phone):**
- [ ] Today's recap fits the screen; the Shorts chat covers about half the screen.
- [ ] ♾ while a feed runs opens the feed window with "On now: … · Stop"; it only stops with Stop.
- [ ] Turn on your camera: one picture in a row under the faces (your face stays your avatar), no floating camera
  window; tap the picture: it opens big.
- [ ] ⛶ next to ⋯ opens a real fullscreen (no address bar) and turns the phone sideways. In fullscreen 💬 on the right
  opens / closes the side panel (faces, chat, message box). Turned sideways by hand, the extra ⛶ on the right column
  hides the address bar.
- [ ] Type a message (keyboard open): nothing jumps, no fullscreen. Invite: only the phone's share sheet, no grey box.

**0.9.92.5 (phone step 3, on your phone):**
- [ ] Open the site: an app start screen (Create room, Join with a code, your saved rooms); "How does it work?" opens
  the rest. Nothing scrolls until you open it.
- [ ] In a room with a video, ＋ → Game → a game: it takes the whole screen; the video keeps playing small at the top
  left with 🎙 next to it. Tap the small video: back to the video, and 🎮 with a dot waits in the faces row; tap it:
  back to the game.
- [ ] The room should feel lighter (no blur behind menus); the first YouTube video may take a moment longer to start.

**0.9.92.4 (phone step 2, on your phone):**
- [ ] Open a Short on the phone: the video takes almost the whole screen; under it one slim bar with the faces, 💬 😀
  ▲ ▼ ⋯. A friend's message shows in the bar for a few seconds (tap it: the chat opens).
- [ ] 💬 opens the chat as a sheet; ⋯ has mic, camera, add, feed, games, loop, invite, settings and room view; the
  add window closes when you tap the video.
- [ ] Swipe up / down on the bar: the next / previous Short. Sideways: the bar is a column right of the video.
- [ ] A normal video, phone sideways: the video fills the screen and a slim column 💬 😀 🎙 📷 ⤢ sits next to it (not on
  it: the player's own volume / fullscreen buttons stay free); 💬 opens the message box.

**0.9.92.3 (phone room as an app, on your phone):**
- [ ] Open the site in a fresh browser (or a private window): it starts in English; TR in the menu switches and is
  remembered (owner, 2 Nov 2026: English first everywhere).
- [ ] Open a room on the phone: no top bar, the video at the top edge to edge, faces under it, chat, message box with
  😀 and ＋ at the bottom; nothing slides or scrolls except the chat.
- [ ] ＋ → Video ekle: paste a link or search, "Şimdi aç" plays it; the queue is in the same sheet.
- [ ] ⋯: invite, queue, people, games, recap, film time, profile, settings, language all open.
- [ ] Join voice with 📷: your face in the strip shows your camera; a friend's camera shows in their face; tap a face
  → their camera big.
- [ ] Android back button closes an open sheet instead of leaving the room.
- [ ] Turn the phone sideways while a video plays: fullscreen with the dock; upright: the room again.

**0.9.92.2 (Shorts rail):**
- [ ] On the laptop open a Short: the buttons are a column right of the video, the top bar is gone, the video fills
  the height. 💬 (or Enter) opens the message box, ⋯ (or the mouse at the very top) shows the top bar.
- [ ] On the big monitor: the top bar stays, the rail is there too, the video is taller than before.

**0.9.92 (phone hotspot):**
- [x] (owner, 31 Oct 2026: works, no problems) Laptop on the phone's hotspot: open the site and a room. It should get in within ~7 s (first time) and work:
  chat, a YouTube video in sync with a friend, voice. A reload should be quick.
- [x] (owner's result, 31 Oct 2026: page loads, 200 kB answer over h3 in 116 ms, every WebSocket hangs 10 s, fallback opens in 153 ms, room answers in 306 ms, round trip 183 ms → TCP path broken on the tether, UDP fine; Mac, Chrome 156) On the same hotspot open `/connection`, press "Sonucu kopyala" and paste the text to Claude (tells which cause it
  is: the `guess:` line).
- [ ] If the site's home page itself doesn't open on the hotspot (not only the room), tell Claude: that is a
  different cause (DNS / filtering of workers.dev → own domain).

**Accounts (owner only):** Microsoft Partner Center for Edge Add-ons (free, steps in `web-store.md`), with the Chrome
Web Store submission at 1.0.

## Last full test pass (28 Oct 2026, 0.9.82, cloud)
- **0.9.91:** unit 204/204 (page tokens, shorts-only, next in answers), e2e all files green except `room.mjs` (local
  workerd can't fetch YouTube titles here, known), browser check of the feed with mocked search (search → "📱 Shorts
  akışı" → Shorts view, 8 queued, next page only when < 3 left, no overfill, no page errors), rail = stage bottom at
  1280/1366/1600 px, embed 103/103, voice 66/66.
- **0.9.90.9:** voice on the site 66/66 (Shorts: Ali's camera in his seat circle, no tiles, bottom bar only 🎙 / 📷, 🎙
  mutes).
- **0.9.90.8:** voice on the site 62/62 (pill stays with no camera, grows from its corner, has 🖥️; 3 buttons under
  the cameras), streams 19/19 (no camera stream option; screen + camera in the corner is a generated track, frames
  reach the viewer), film-page voice 28/28.
- **0.9.90.7:** unit 201/201 (new `parseMediaList` cases), browser check: 3 links + a film page pasted → the
  first plays, 2 queued, "1 link left out" note, no page errors.
- **0.9.90.6:** voice on the site 58/58 (pre-join window: level bar moves, device lists, camera preview, "join
  muted" really joins muted, "🎛" switches the mic in voice and the other side keeps hearing), voice on the film page
  28/28 (permission tab path still opens: caught a `join(quiet, mic)` mix-up there), sound effects harness green.
- **0.9.90.5:** unit 197/197, voice on the site 53/53 (free tiles: own window, drag, resize both ways, place
  remembered per person, size presets, hide for me + "👁 1", line up, one-window switch, fullscreen corner, the tile
  never vanishes during a reconnect — fails without the fix), voice on the film page 28/28 (each tile an island),
  embed 103/103. Note: on 29 Oct the 0.9.90.3 deploy's live e2e failed once in `quiz.mjs` (the live 4 s reveal alarm
  came > 9 s late twice, retry too); 0.9.90.4's run passed. Watch for it; if it repeats, look at alarm latency.
- **0.9.90.4:** unit 182/182, e2e 202 checks incl. new `search.mjs` (all files green, YouTube reachable), browser
  check of the search list with mocked answers 24/24 (desktop + phone: results, Esc, outside click, arrows, page
  cache, pick = play / queue, quota note, links don't search).
- Typecheck ✅, unit 157/157 ✅, e2e 172 checks ✅ (only `room.mjs` hangs because YouTube is blocked here; known).
- Voice on the site 24/24 ✅ and voice on the film page 28/28 ✅, **both only with `VOICE_A`/`VOICE_B`**: without them
  both Chromes use the same fake beep and the echo canceller removes it, so the "really hears" checks fail (not a
  code bug; the harness should default to two different sounds).
- **0.9.87:** unit 165/165, e2e 181 (+ `room.mjs` blocked by the YouTube proxy here), embed harness 93/93, voice 38,
  plus a browser check of every change (⚙️ spot, Film time chips/card/banner/clear, empty sticker tab, hint bubble
  closing, avatar Esc vs. "Tamam").
- **0.9.85:** voice harness 38/38 (person menu, pin, mute for me, controls under cameras, vertical resize).
  Careful: after `git stash`/checkout while `npm run dev` runs, Vite may keep serving an old module — restart it.
- **0.9.84:** voice harness 29/29 (new: game open/close keeps cameras, reconnect keeps one tile, muted mic stays
  muted), film-page voice 28/28, e2e 174 (new `prev` checks in handover.mjs).
- **0.9.86** (re-run after merging 0.9.85: unit 165/165, e2e 181 + `room.mjs` blocked by the YouTube proxy, voice 39
  checks, streams, film-page voice, embed harness all green; first run below): unit 165/165, e2e 192 (YouTube reachable here, `room.mjs` passed too), embed harness 92/92 (Vite),
  voice 29/29 + streams 17/17 + film-page voice 28/28, plus a browser check of the security fixes (24 checks:
  no CSP violation on any page incl. YouTube, emoji migration/collection/add dialog, voice notice, frame guard).
  Embed harness against the **production build** (CSP on) 89/92: the 3 misses use dev-only hooks
  (`import('/src/themes.ts')`, `window.__swm`), not product bugs.
- **0.9.83:** embed harness 92/92 (flash fixed with `#swm-cover`), voice 24/24 and 28/28, unit 162/162.
- Extension (embed harness, 0.9.82) 91/92: **"no flash when going from the site to the film page" failed in both runs**: the
  film page is visible for one frame (~60 ms) before the cover. Cause: on the first transition from the site the film
  origin has no `sessionStorage` `swm-cover`, so the cover waits for the async `storage.session` read
  (`content.ts` `checkSessions`) and the first paint wins the race. Timing-dependent. Fix planned for 0.9.83.

Side sessions started 28 Oct 2026 (results come as PRs from their branches; integrate them here):
- Name ideas: session `session_015Fyri2xNPa9YWMwBanhQXV`, branch `claude/name-ideas` (merged into main with 0.9.91.16).
- Browser support (31 Oct 2026): session `session_015Fyri68eMHWNiGtk1pUdpw`, branch `claude/browser-support-research`.
- Security review 1: session `session_015Fyri6wwCuwDm697YF5dv6`, branch `claude/security-review-1` → shipped as
  0.9.86.

## Pending decisions (owner's)
- **Product name** (keep "Sidelit" or rename): research in `name-research.md` (no registered mark found in web
  searches; descriptive name, crowded category; best alternatives Sofaloop / Yanyana / Seyirdaş). The owner should
  run the 30-minute database check described there. Decide before the store submission and the domain.
- **Domain:** e.g. `screenwithme.app` (~14 $/year), bought together with the final name.
- **Cloudflare Realtime card:** Cloudflare asks for a card even for the free quota and has no spending cap → voice
  stays peer-to-peer. If a card is added: Worker secrets `REALTIME_APP_ID` + `REALTIME_APP_SECRET`, the code switches
  to SFU by itself (see `ses-goruntu.md`); a budget brake is mandatory then. The same card would also allow hiding
  IP addresses in voice, camera and streams (TURN relay or SFU for all three; owner: later, ROADMAP Phase 2).
- **Chrome Web Store submission:** with 1.0.
- **Trademark filing, donations, legal entity:** see `ROADMAP.md` §4.

## History (short)
- **0.9.97 (3–5 Nov 2026), side games and more players, then the road to 0.9.98:** the side games (Snack Bar, Window
  Garden, Five Frames) with their polish, how-to-play cards and the tip jar / cuttings; the games gallery, Classics with
  dama, chess and backgammon against Glowbeam, the CL2 redesign; Vimeo, podcasts, the move code; the owner's two test
  rounds (R1–R27, BH2–BH10: knock, private messages, the order of things, fullscreen messages, the YouTube rail, the
  film page's games and fullscreen); security reviews 3 and 4 (R3-x, R4-x); the Test Lab (DL1–DL5); a lighter room
  chunk; the privacy policy for KVKK + GDPR. Gate check for 0.9.98: `docs/internal/gate-0.9.98.md`.
- **2 Nov 2026, live e2e first-attempt flakes:** wait.mjs "timeout waiting d" was a deploy restarting the test's room
  object mid-test (all four connections closed with 1006; reproduced locally by reloading `wrangler dev` at the same
  moment). The deploy job now waits for the new version on the Worker and a Durable Object (`/api/version`,
  `scripts/wait-live.mjs`) instead of a fixed 30 s; a pass on the retry is a CI warning. The owner's ordered checklist
  to 1.0 lives at https://claude.ai/artifact/EtqKiBo8k5vgR422rq14K5 (ticks are saved; Claude ticks its own rows).
  The first deploy with the wait (#113) still had two first-attempt failures after the version settled (host.mjs
  "timeout roster", xox.mjs "timeout not player"), so the probe now starts a fresh object each time and every e2e file
  logs server-closed sockets (`trace.mjs`): the next deploy shows whether those were restarts or something else.
- **0.9.60:** manual video pick ("🎯 Video seç"), ads step 2 (ad tabs closed with "Geri aç", "Filme geri dön" after ad
  redirects, "📺 reklamda" doesn't make the room wait), voice chat on the film page (offscreen document, ducking).
- **0.9.61:** site audit (11 bugs, phone layout, first load ~55 → ~24 KB).
- **0.9.62–0.9.75:** PlayWithMe games (XOX, Connect Four, Draw & Guess, Quiz); since 0.9.75 they live inside the room
  (no separate game pages).
- **0.9.63 / 0.9.65:** video chat on the site / on the film page (local WebRTC bridge); limits always visible.
- **0.9.64 / 0.9.66:** screen share and camera streaming (peer-to-peer, one stream, ≤4 viewers), stage 2 (quality
  modes, host can stop, `liveHostOnly`).
- **0.9.67:** Mehtaplı Geceler sultan mascot. **0.9.68:** push-to-talk (V) + "Ali paused" notice.
- **0.9.70:** PWA. **0.9.71:** hide side panel. **0.9.76:** room layout "Cinema Rail" (design A).
- **0.9.77:** home page "Showcase" + theme picker. **0.9.78:** extension version = site version; old pages reload.
- **0.9.79:** networks that can't connect: retry, warning, `/connection` diagnostics (the owner's phone-hotspot test
  result is still pending).
- **0.9.80:** room UI pass (chat bubbles, settings dialog, reaction tray, clean top bar).
- **0.9.81:** free camera windows (drag, resize, inside the video in fullscreen; also on the film page).
- **0.9.87–0.9.89:** ⚙️ next to the profile picture, Film time, rooms independent (name/avatar per room), images
  and links in chat, voice join/leave in activity, popup goes back to an open room tab.
- **0.9.90.1:** one remote on the site (YouTube/video files without their own controls, our bar in the window and
  fullscreen, volume + CC), fullscreen messages flow up from the message box; four-part version numbers start.
- **0.9.90.4:** YouTube search in the link box (key on the Worker, cached, quota-aware).
- **0.9.90.3:** one remote on the film page in fullscreen (known players' bars + native controls hidden, our
  click/volume, "⚙ Filmin ayarları" brings theirs back, unknown players: video above our bar). Embed harness 103/103.
- **0.9.90:** film-page tools in the middle of the top bar; the room view fits the window (no scrolling).
- **0.9.86:** security review 1: room-only custom emojis + local collection, IP notice, CSP/headers, frame guard,
  `Origin` check, per-IP limits, GIF metadata stripped.
- **0.9.85:** Meet/Discord-style voice: 🎙/📷 under the cameras, person menu (volume / mute for me, show camera
  big, hide myself, host: remove), camera window resizes both ways, M toggles the mic.
- **0.9.84:** reconnect drops the old connection at once (`hello.prev`), keeps mic/camera state, lost voice
  connections are rebuilt, one camera tile per person, people counted once.
- **0.9.83:** popup opens the room in a new tab, "reload the page" instead of a false "outdated extension",
  film ducking off by default and only on real speech, film-page cover flash fixed.
- **0.9.82:** copy pass: all site/extension/privacy/README/store texts rewritten (glossary in CLAUDE.md), the owner's
  slogans, privacy policy aligned with the code.
- **README refresh (2 Nov 2026, docs only):** `README.md` + `README.tr.md` rewritten as a short "What's inside"
  overview (0.9.90 → 0.9.92.x features: one remote, Shorts / TikTok, search, phones, HTTP fallback, games) instead of a
  release log; Quality table shortened (251 unit tests).
- Design canvases (claude.ai artifacts, old account — may not be accessible any more): room alternatives
  https://claude.ai/artifact/Beiq1ueBUUHjUkRbL5LTHL, room UI options https://claude.ai/artifact/3v3MennhEPMFedeW9bNDQQ.

## Lane A handoff of 16 Nov 2026, 18:30 (replaced by the next lane A session)
- [ ] Lane A (handoff 16 Nov, 18:30; the session hit its context limit; a fresh lane A session continues from here):
  - [x] Merged 16 Nov: SR2 #460, BUD2 #481, GR1 #476, UI2 #469 (cards archived); SH1 item 2 #486 (live v0.9.97.150);
    SH1 item 3 #471 (`claude/sh1-ring`, speaking ring); EC1 #465 (`claude/ec1-end-card`); SH1 Test Lab `shorts.state`
    `start` #495 (`claude/sh1-start-offset`); SH1 item 4 #489 (`claude/sh1-tiktok-small`: `vm.`/`vt.` links in a
    pasted list, harness `shorts-mixed`, which also checks a swiped TikTok starts at 0:00). SH1 is complete on main.
  - [x] STOP THE LINE lifted 16 Nov 18:33: run 43923095993 green, tagged v0.9.97.153 (cause: object restarts, B2 note
    below). Was: no merges to main until live e2e is green again. Main runs 43917089949 and
    43921749258 deployed but failed live e2e (games: Sea seats / fleets, duel result, sea ws drops, game keepalive;
    HTTP-fallback 429; emoji rain "40 sent, 0 reached"); a lane B session investigates. Not tagged since v0.9.97.151.
  - [ ] When live is green: EC1 + SH1 Done lines (PRs above, the live version), both cards verbatim to
    `archive/cards-done.md` (DOCS2), and these owner hand tests: (1) swipe Shorts with a friend, how long the pause
    before each Short feels; (2) speak in voice in the Shorts view: your face and your friend's get a green ring;
    (3) with auto-next off, a video that ends shows a centered "Video ended" dialog (▶ Play next / Close); (4) paste
    several TikTok app links (vm.tiktok.com) together with YouTube Shorts: they queue in paste order.
  - [ ] SH3 (Shorts chat panel on a computer): not started; branch it from main. Today the rail's 💬 opens only a message
    box (`.shorts-chat-wrap`, `setShortsChat` in `room.ts`); `.room.shorts > .side` is `display: none`. Idea: reuse the
    side panel's chat (`createChatPanel`, `#chat-list`, `#chat-badge`) as a column right of the rail when 💬 is on,
    without covering `#seats-r` or the player; `shortsChat:<room>` memory; Test Lab `shorts.chat`; QA1 at 1366 / 1920 /
    tablet-land. Then VC1 + VC3 → MSG1.
  - [ ] UI2 `rail-speed` flake (games-more): "the row and the picker show 1.55×" read 1.5× right after both people's
    `rail.speed` said 1.55 (CI on #486 and #489; 1 in 13 local runs). #491 made the check wait; if it still fails, the
    room's rate itself goes back to 1.5 after a quick 1.5 → 1.55 (suspect a late `ratechange` or a `rate` from stale
    state in `sync-engine.ts`): find it and add a `sync-engine.test.ts` scenario.

## B2: live e2e red on 16 Nov evening (closed 16 Nov 2026, 21:20)
  - [x] Live e2e red again 16 Nov evening (runs 43938199779, 43941157478): not overlapping deploys; drops are
    restarts near each shard's runner, retried fine; the red came from latency races in sea-many, duel, knock, fallback,
    shorts-start (no drop). Fixed on `claude/live-e2e-races` (reference.md CI "16 Nov 2026"). Then: green + tag,
    lane A's VC3 #502 (update from main) deploy + live e2e.
    Done: #505 merged, v0.9.97.155 green on the first attempt (SH3 + VC1 live); #504 merged; VC3 #502 merged, v0.9.97.156 green.

## Owner's hand tests passed (moved from STATUS C)
- [x] 27w. [VC1] On a YouTube video drag YouTube's own volume slider: it follows the mouse (the cloud can't test real
  YouTube).
  Passed: the owner, 17 Nov 2026 (via the Planner).

## Lane A handoff lines, archived 17 Nov 2026 (verbatim)
- (handoff PR, 17 Nov 2026: RC1 and UI4 live)
- [ ] Lane A (session 17 Nov, 05:00; card group FD1b → RC1 → ops look; older lane A lines are in
  `archive/status-history.md` "Lane A handoff lines, archived 17 Nov 2026"). Open: tag `v0.9.97.113` (8ce4385) is
  still missing (the owner's Releases page or a session allowed to push tags).
  - [x] FC1 live (#539, v0.9.97.163); RC1 merged (#536); both cards archived in UI4's PR. Hand tests 27ae, 27af.
  - [ ] UI4 polish: `claude/ui4-polish` (rail ⋯ More menu, no feed pill, Drive-In default, picker centred +
    "Subscription services · Coming"); hand test 27ag. After merge: deploy, live e2e, tag, Done + archive.
- (UI4 PR, 17 Nov 2026: FC1 live in v0.9.97.163, RC1 merged as #536)
  - [x] FC1 feed country: #539 (`claude/fc1-feed-country`) merged; hand test 27af (live spot-check: owner).
  - [ ] RC1 session recap: #536 (`claude/rc1-session-recap`), merged after FC1 is live; server `recap-show` /
    `recap-end` / `recap-ask` + lab `recap-gap`, e2e `recap.mjs`, harness `recap`, Lab `recap.show` / `recap.state`,
    privacy page updated (EN + TR), hand test 27ae. After merge: deploy, live e2e, tag; RC1's Done line + archive.
- (UI4 PR, 17 Nov 2026; done in #536: the playlist harness reads the queue once it stops changing)
  - Note: the CR2 "YouTube Music playlists" harness once found 2 of the album's 3 tracks on the phone (Game Studio's
    CI, passed on re-run): make it deterministic when that harness is next touched.

- [ ] Lane A (handoff 17 Nov, 00:00; the session stopped: no lane A card is ready without the owner):
  - [x] SH3, VC1, VC3, MSG1 (#509, v0.9.97.157) and CR2 (#512 + #520, v0.9.97.158) live, Done lines in
    `archive/cards-done.md`; hand tests 27u–27y (+ CR2's 27z); 27w passed (archive). Branches `claude/msg1-delete-message`,
    `claude/cr2-yt-playlists`, `claude/cr2-playlist-404` merged. Tags: `v0.9.97.141` back-filled by TAG_TOKEN;
    `v0.9.97.113` (8ce4385) still missing (a tag push from a session was refused: owner's Releases page or a session
    allowed to push tags).
  - [ ] Lane A (handoff 17 Nov, 02:10; card group SRC2 → FD1 → RC1, all owner's pick A; the session stopped at its
    context limit):
    - [x] SRC2 big source picker: #527 (`claude/src2-source-picker-grid`), live in v0.9.97.160 (the first deploy's
      live e2e failed only `quota.mjs` "13th HTTP-fallback session gets 429 (11 opened, 2 refused)": the live shards
      seem to share an address; it passed in .160). Done line in `archive/cards-done.md`; hand test 27ab.
    - [x] FD1a feed drawer + pill + host rule: #529 (`claude/fd1-feed-drawer`), live in v0.9.97.160; hand test 27ac.
  - [x] FD1b the Shorts view tidy: #535 (`claude/fd1b-shorts-tidy`) live in v0.9.97.161 (live e2e green on its re-run after Cloudflare object drops); FD1's Done line in the archive.
  - [x] FC1 feed country (owner's priority): #539 (`claude/fc1-feed-country`) merged; `feedSearchParams` with the
    country's language, words + kind + country combined, chart fallback, Lab `feed.region`, hand test 27af. Live
    spot-check of JP / TR / US / BR / DE: the cloud session's network can't reach the live site, so it is the owner's
    hand test (and the Planner's, if a session with that host allowed runs it).

## Game Studio handoff line, archived 19 Nov 2026

## Game Studio handoff line, archived 19 Nov 2026 (BG1 #549 merged 17 Nov; Game Studio 2, QZ4)
- [ ] Game Studio (17 Nov f, handoff; session ends): GMP2 #538, GW5 #537, LH2 #546, LH3 #547, XO1 #548 live
  (v0.9.97.163–170); [ ] BG1 #549 (CI → merge → live → hand-test line; whoever picks it up). Ready is empty. Open: the
  owner's pick on Five Frames' home at 1366 (kept as is); stale branch `claude/xo1-board-tablet` (delete refused by the
  remote; safe to delete). Notes: games-sweep size `tabup` (upright tablet); `stage.ts` grows an overflowing own box.

## Lane A handoff lines, archived 19 Nov 2026
- [ ] Lane A (handoff 17 Nov, 05:50; no unmerged lane A branch; older lane A lines are in `archive/status-history.md`
  "Lane A handoff lines, archived 17 Nov 2026"). Open: tag `v0.9.97.113` (8ce4385) is still missing (the owner's
  Releases page or a session allowed to push tags). FC1 (v0.9.97.163), RC1 (v0.9.97.165), UI4 (v0.9.97.166) live and
  archived; hand tests 27ae, 27af, 27ag.
  - [x] CAM2 live (#555, v0.9.97.173; hand test 27ai). [ ] TG1 (`claude/tg1-together-compact`): PR → live; 27aj.
  - [ ] Next: DM1 (Dailymotion) when the owner gives the Player ID.
  - [ ] UI2 `rail-speed` flake (games-more): "the row and the picker show 1.55×" read 1.5× right after both people's
    `rail.speed` said 1.55 (CI on #486 and #489; 1 in 13 local runs). #491 made the check wait; if it still fails, the
    room's rate itself goes back to 1.5 after a quick 1.5 → 1.55 (suspect a late `ratechange` or a `rate` from stale
    state in `sync-engine.ts`): find it and add a `sync-engine.test.ts` scenario.
  - Notes: `scripts/harness/phone/run.cjs` (not in CI) already fails on main (strip tools, games tab, sideways
    column): stale. `feed` harness failed once on #499's CI (friend's `#feed-row-pause` not visible), passed on the
    re-run and 4 local runs.

## B2 finished lines, archived 19 Nov 2026 (STATUS size limit)

## Ticked task-queue lines, archived 19 Nov 2026 (Game Studio 2, QZ4: STATUS over its size limit)
  - [x] CI3 closed (#490); SH2 live (#488, v0.9.97.151); both cards in `archive/cards-done.md`.
  - [x] Live e2e red 16 Nov (runs 43917089949, 43921749258; no tag after v0.9.97.151): not the code. Both runs show
    1006 drops on the test's own game object *and* on unrelated canary rooms at the same moments (an object restart on
    Cloudflare's side; the HTTP-fallback quota and room counters were reset with it, hence "13 opened, 0 refused").
    Run 43923095993 (105eadc, the same server code as 1caaf0e) went green on the first attempt with no drop in any
    shard: tagged v0.9.97.153. Merges may resume. If it comes back, compare the canary drop times with the deploy's
    "Wait for the new version" end before blaming a PR.

## Idea line shortened, archived 20 Nov 2026 (GPH1 part 3 fixed its Sea Battle part; STATUS size limit)
- **Old game layout points (Game Studio's first look, 16 Nov):** phone Sea Battle "Play against Stub" line wraps beside
  Easy / Medium; tablet: an empty band above the game; Draw & Guess round choices "1 / 2 / 3" in EN but "1 tur" in TR.

## Game Studio handoff line, archived 20 Nov 2026 (GPH1 done; no Game Studio branch left)
- [x] Game Studio (handoff 20 Nov): GPH1 done (#566, #567); leftovers in `design/games/phone-review-gph1.md`.

## B2 CI note, archived 21 Nov 2026 (lane A2, RAIL2: STATUS size limit)
  - CI note: `games-more` was flaky on several branches on 16 Nov afternoon (a different step each run; passes locally);
    `rail-speed` got a redraw wait in #488. Game Studio owns the state-matrix drag / hover flake.

## STATUS header, archived 21 Nov 2026 (Planner)
> Live: site and extension **0.9.97.121** (11 Nov 2026), tagged `v0.9.97.121`. What to work on: `ROADMAP.md` "Focus:
> now / next / frozen" and the Ready cards in `CARDS.md`. What each release changed: `CHANGELOG.md`. Everything
> finished that used to be in this file (old task queue, every per-release hand-test block, the Lab test round, the
> design sweep, the last full test pass, the short history) is verbatim in `docs/internal/archive/status-history.md`
> (card DOCS2). Keep this file short: a finished item leaves it in the PR that finishes it.

## Owner's to-do replaced 21 Nov 2026 (Planner; the secrets move was done 17 Nov)
- [ ] GitHub: the `production` environment holds the deploy secrets and `LAB_CODE`; private vulnerability reporting on;
  Dependabot alerts and security updates on (Settings → Code security). [0.9.97.49, .69, .3]

## Owner's to-do done 21 Nov 2026 (Secret Protection + Push protection on, auto-merge and head-branch deletion on)
- [x] GitHub (21 Nov): Code security → Secret scanning + Push protection on. Auto-merge and "Automatically delete head
  branches" are on; `github-playbook.md` lists the rest.

## Owner's hand tests superseded by later releases (moved 21 Nov 2026, Planner)
These describe layouts that GW3 (games only in the video's place or a free frame), GW5, GFIT1 and PH4 (a sideways
phone shows only the video) replaced; the newer tests cover the same screens. Verbatim:
- [ ] 16c. [QW1–QW5, 0.9.97.124] Tablet upright and sideways, a video playing: Snack Bar never covers the video
  (sideways the right column down to the message box, upright the column beside the chat); the rail's 🎮 hall shows
  whole; a sideways phone's hall shows all six tables in a row. Laptop, chess with a video playing: "Video paused for
  the game" under the window's top bar, its buttons read "Game hall · Leave table · Close table · Back to video".
  Phone upright, a table: one top row (the small video with "‹" = back, the name, ?, 🎙, 🎮, ⋯ holding Leave / Close,
  Close asks first); sideways Leave / Close sit in that row. Cinema mode (T) then Snack Bar: cinema mode ends, the
  window sits off the video.
- [ ] 17. [W121, 0.9.97.121] Snack Bar on a laptop and a big screen: its window covers the chat column from the top to
  just above the message box and you can still type; drag, resize, double-click the top bar: back to the column.
- [ ] 21. [Q1–Q2, 0.9.97.114; P2–P4, 0.9.97.112; W1–W5, 0.9.97.111] Game windows: a side game keeps the video playing,
  a table pauses it for everyone with a note; side games open as a window on the right; the hall slides out of the
  window's left; hovering the corner moves nothing; drag, resize, reopen and reload keep each game's spot; no ⛶.
- [ ] 26. [L1–L3, 0.9.97.96] Phone sideways: a game fills the screen; a stream's small picture top right; a big
  monitor's bigger Snack Bar keeps its size.

## Task-queue lines replaced 23 Nov 2026 (Planner batch; lanes idle, their cards done)
- [ ] Lane A: idle (PTT1, TG2, CI4 done 21 Nov). Tag `v0.9.97.113` (8ce4385) missing. DM1 waits for the owner's
  Player ID, FILM1 now (owner, 22 Nov). UI2 `rail-speed` flake: if it fails again, add a `sync-engine.test.ts` scenario.
  CI4: count 10 PR runs from #608 with no first-attempt failure on games-shorts / Sea zoom / shorts-tidy / phone-sideways.
- [ ] Game Studio: idle (LH4, QZ5b done 21 Nov; no Ready game card).
- [ ] B2 (handoff 16 Nov, 17:00; no unmerged B2 branch; nothing left in B2's lane until YTQ1):
  - [ ] YTQ1 day-of work, after `sidelit.app` is live: shots + screencast on the live domain, the usage table from the
    owner's JSON, `node scripts/check-yt-audit.mjs https://sidelit.app` (pack: `docs/internal/youtube-audit/`).

## Owner's hand tests A–C, moved to the board's "Earlier tests" group (23 Nov 2026, Planner; verbatim)
**A. One sitting with a friend** (a friend in Chrome on another computer, or your phone as the second person) [BH10]
- [ ] 1. YouTube together: join by the invite link; play, pause, seek, speed and ← / → from both sides stay in step.
- [ ] 2. Fullscreen on YouTube: the rail comes at the right edge and goes; Enter opens the message box; the friend's
  messages come in on the right, never over YouTube's bar.
- [ ] 3. Voice + camera: the mic check, then Join; hear each other without echo; M mutes; the camera window drags and
  resizes; a reload keeps voice, mic and camera as they were.
- [ ] 4. Screen share: share a tab with sound, the friend watches and hears it, and it comes back after their reload.
- [ ] 5. Knock + host: "Ask before letting people in", let the friend in; 👑 Make host: the next knock goes to them.
- [ ] 6. Private message: only the friend sees it, marked 🔒; ✕ goes back to the room chat.
- [ ] 7. Phone by QR code: YouTube in sync; sideways ⛶ "Watch fullscreen"; 💬 beside the video; voice for a minute.
- [ ] 8. Phone, Shorts: swipe on the bar under the video or ▲ ▼; both move together; "waiting…" only in that bar.
- [ ] 9. The extension in Chrome on a legal demo film page (Video.js / Plyr): Go to the film, the room view, sync, the
  film's own ⛶ with our rail, 🎮 over the film, voice on the film page.

**B. Games with the same friend** (about 20 minutes) [BH13-G G1–G11]
- [ ] 10. Classics: dama to the end (sounds, the result card, Rematch); "🎲 Change game" → chess; a reload keeps the seat.
- [ ] 11. Sea Battle on a phone: tap aims, second tap fires; Wi-Fi off 10 s mid-game, the game goes on.
- [ ] 12. Quiz, then Draw & Guess, to the end: the podium, "Play again" / "Waiting for …", "Everyone got it!".
- [ ] 13. Last Heart to the end (How to play cards, the result card). Alone against Glowbeam in chess or dama: he
  answers in about a second.
- [ ] 14. Friend's phone data off 2 minutes during a Quiz: offline after ~1.5 min, the lobby 20 s later, back on returns.
- [ ] 15. While a film plays: Snack Bar earns (×10, Max, 📋 Upgrades, the usher), Window Garden grows, Five Frames in
  Turkish. Does buying in Snack Bar feel like a choice?

**C. Recent releases** (each one line; the release's own wording is in the archive under its version)
- [ ] 15d. [W135, 0.9.97.135] Tablet sideways, a video: Snack Bar's window starts just right of the link box ("Şimdi aç" whole), full height.
  Phone upright, open a game: the small video shows on top with "▶ Videoya dön" under it (a tap goes back to the room).
- [ ] 15c. [PH2, 0.9.97.130] Phone, upright: open Snack Bar, then a table with a friend (Quiz or Dama): it plays in
  the Oyunlar tab, the video a strip on top (a tap on it goes back to the room), nothing cut off or tiny. Turned
  mid-game: the PH4 note. Draw & Guess: draw with the tools and 🎨. Tavla: a tap just beside a point counts.
- [ ] 15d. [0.9.97.134] Laptop and a sideways tablet, with a friend in the room and the film playing: Büfe shows every
  text whole (the income, 👥 +%…, the stand names), and the BÜFE sign is whole in the picture.
- [ ] 15a. [QA3, 0.9.97.126] The four table lobbies look alike: 👑 / "(sen)", the "Bekleniyor…" chair, the grey
  "Oyunu başlat" (Duel: "Hazır") with its hint under it. In Five Frames typing T / M / F / Boşluk writes letters, no
  cinema mode. Matinee: Five Frames and Snack Bar are light. Window Garden on an upright tablet and an upright phone:
  the album under the window sill, Sula / Stub'un ışığı inside their card.
- [ ] 15b. [0.9.97.128] Phone, upright: open any table (Draw & Guess, Quiz, Sea Battle…), tap ⋯ in its top bar:
  "Masadan kalk" and "Masayı kapat" can be tapped, and "Masadan kalk" leaves the table.
- [ ] 16. [QA2, 0.9.97.123] Games on phones: sideways Quiz / Last Heart rules read in full, the Duel card fits; XOX
  shows "Stub'a (bota) karşı oyna" with Kolay / Orta and "👁 0 izliyor"; Snack Bar sideways lists the popcorn machine; in
  Turkish Snack Bar numbers read 0,5 / 6 B; Matinee: the games hall covers are warm posters.
- [ ] 16a. [M1–M3, Q1–Q5, 0.9.97.122] On a laptop and a big screen the room reaches the window's foot, and the
  Queue / People tabs are there before any video. A table under a YouTube video, or in the video's place, stays whole.
  On a phone held sideways: no tip over "Watch fullscreen"; on an iPhone SE the empty room fits; Invite (WhatsApp
  included) and every Settings category fit. On a phone there is no 🧩 in the top bar, and the extension page says it
  is for computers. Turkish: a nameless room gets a Turkish name; Settings → Sound shows "%70"; the Test Lab says
  "Test Panosu". Sinema / Lokum: the chosen invite tab and Settings category are lit, and the new scene art stays
  clear of the text.
- [ ] 18. [L1–L2, 0.9.97.120] Test Lab on a phone: no floating 🐞 upright (⋯ has the Test Lab tile); sideways a small
  🐞 bottom right, never over the video; none in fullscreen.
- [ ] 19. [Y1–Y7, 0.9.97.118] Plain 🎙 / 📷 before voice (red only when muted in voice); ➤ inside the chat box on a
  tablet; T cinema mode with its "✕ Leave cinema mode · T" button; the Matinee WhatsApp button; a readable greyed
  "Next ⏭"; Stub in the phone's empty room; the tablet's Queue / People tabs.
- [ ] 20. [M1–M4, 0.9.97.116] Matinee: calm paper, the video in a framed screen (fullscreen black), edge to edge on a
  phone, the film page unpainted; a table's "?" works on the first click right after entering.
- [ ] 22. [LAB1, 0.9.97.109] `?debug=<your code>` on phone and computer: 🐞 stays after a reload; 🧪 "Test turu" rows run and undo.
- [ ] 23. [C1–C5, 0.9.97.107] A calmer room screen; ⚙️ categories without scrolling (phone chips too); About, Move,
  the mic check without the IP window; the join card's ⓘ.
- [ ] 24. [S1–S4, 0.9.97.105; N1–N4, 0.9.97.102] Stub in each theme's costume, Neon's new look, scene themes' sky behind
  the title, Matinee by day, the theme colours on the home page, the Sidelit font, the camera window's spot.
- [ ] 25. [F1–F2, 0.9.97.100; T1–T2, 0.9.97.98] The seven fonts (Turkish letters, kept after reload); picture themes'
  text readable; the search and chat boxes visible in each theme.
- [ ] 27. [Q1–Q6, 0.9.97.93 and .95] On a hotspot or the backup connection, and with a background tab, an idle table and
  five tabs of one room for 10 minutes: no "reconnecting", nothing "too many connections".
- [ ] 27a. [PH1, 0.9.97.127] On your own phone: the four tabs at the bottom (Room, Search, Games, Me) each one tap;
  typing swaps 🎙 📷 for ➤; 😀 sends a reaction and "🖼 Send an image"; Search adds and plays a video; the Me tab;
  sideways ⛶ / 💬 / 🎙 with a message count; the welcome sound starts with the picture; the line "Sidelit is made for
  computers…" under "Enter room".
- [ ] 27i. [CH1, 0.9.97.141] In a room, chat a while with a friend (or use 🐞 Test Lab → "Chat: add 250 numbered messages" on a
  test server), leave and come back later: the earlier messages are still there; scroll up and older ones load.
- [ ] 27f. [SRC1, 0.9.97.136] In a room (computer, then the phone's 🔍 Search tab): press ⠿ → Vimeo, type a few
  words + Enter: before the VIMEO_TOKEN secret the tile and the search say "Not available yet" (the real search is
  27g). ⠿ → Search the web: a new tab opens with your words; come back, the box asks for the link.
- [ ] 27h. [SH1, 0.9.97.137] On your phone, play a Short, ⋯ → ↩ Room view, then tap "📱 Shorts view" in the strip
  under the video; repeat a few times. On a computer the same button is beside Next above the video.
- [ ] 27g. [SRC1, 0.9.97.136] After the VIMEO_TOKEN secret is set and a deploy has run: in a live room, ⠿ → Vimeo,
  search a few words, press ▶ Play now on a result: it plays for everyone.
- [ ] 27e. [0.9.97.133] On a laptop with a friend: play a video, open Snack Bar from 🎮; when the friend writes, the
  message shows as a note beside the game window. On a phone held sideways: open 🚩 Report; the reasons are one row
  you can slide, the note box shows two lines.
- [ ] 27d. [PWA1, 0.9.97.132] On your Android phone: install Sidelit (Chrome menu → Install app); in the YouTube app,
  Share a video → Sidelit: a new room opens and plays it once you enter; let it play a few minutes, the screen stays on.
  Long-press the Sidelit icon → "Create room". On an iPhone (Safari), the home page shows the "Add to Home Screen" hint
  once.
- [ ] 27b. [AV1, 0.9.97.129] On your phone: open the character picker (join card or profile), scroll down, tap a
  character: the list stays where it was and the one you tapped stays in view.
- [ ] 27c. [SAFE1, 0.9.97.131] In a real room with a friend: tap their face → 🔇 Block for me; their new messages and
  emojis disappear for you only (ask them: they still see yours); reload, still hidden; 🔈 Unblock brings the lines
  back. Then 🚩 Report: pick a reason, open "See what is sent", send; tell the Planner when the report issue arrives in
  the private feedback repository. On the phone the same two buttons are on their row in the People list.
- [ ] 27h. [GMP-a, 0.9.97.138] With a friend at Sea Battle and your phone as a third person: open 🎮 on the phone and
  Join the table: you watch, and you see both fleets as they are shot; the friend never sees yours. Same in the Five
  Frames Duel: the phone shows both boards with their letters. Five Frames in English and Turkish: new everyday words
  are accepted (Turkish forms such as "evler", "kitabı"), and the day's word is a common, clean word.
- [ ] 27l. [GP1] On a computer, open 🎮 and pick Classics, then Snack Bar: each shows at once, pictures complete, no
  blank moment. On an iPad held sideways, open Five Frames: its letters and the ticket numbers are easy to read.
- [ ] 27j. [ST1, 0.9.97.139] With a friend sharing a tab (on a computer): the stream has one button, "⛶ Fullscreen";
  it fills the screen, "🪟 Window" brings it back; drag the window anywhere and resize it from its corner; reload and
  watch again: it comes back where you left it. With a YouTube video playing, drag it onto the video: it moves beside it.
- [ ] 27i. [YTQ1, 0.9.97.140] Search a few words in the room, then open the Shorts view's ＋ and ♾: under each list the
  YouTube logo (red icon + "YouTube" word: white on dark themes, near-black on Matinee) sits before "Results from
  YouTube"; clicking the logo opens youtube.com in a new tab.
- [ ] 27p. [WG2] Window Garden while a film plays: tap each pot, water, pick a bloom: no button or the
  window moves. 🎨: try the four window views and pot colours; compost 5 petals into a seed.
- [ ] 27m. [QZ2a] Quiz with a friend on a phone and a computer: every answer counts on the first tap or
  click, also when the friend answers at the same moment.
- [ ] 27n. [QZ2b] Quiz with a friend, Turkish and English: the new topics (Languages and words, The human
  body, World and cultures); a typed question: type with a small typo or without Turkish letters, it still counts; the
  friend's answer shows only at the reveal. Tell the Planner any question that looks wrong.
- [ ] 27o. [QZ2c] Quiz with a friend: pick Tournament, 1 pick each; each of you picks a round's topic in
  turn. Try ×2 (Double) and ↺ (Second chance: answer wrong first, then try again). The winner has the most round wins.
- [ ] 27p2. [GMP-b] With two or more friends (phones and computers): open Sea Battle, the others press "Take the seat"
  before the battle. On your turn tap a friend's chip, then fire on their sea; a sunk player is crossed out and only
  watches; at the end the card lists 1st to last. Then the Five Frames Duel with three or more: the race goes on after
  the first one solves, and the end card shows the places.
- [ ] 27q. [SH1, 0.9.97.153] Swipe Shorts with a friend: each Short starts from 0:00 for both of you; tell the Planner
  how long the short pause before each one feels.
- [ ] 27r. [SH1] Join voice in the Shorts view and talk: your face and your friend's get a green ring while speaking.
- [ ] 27s. [EC1, 0.9.97.153] Auto-next off, let a video end: "Video ended" opens in the middle of the screen (▶ Play
  next / Close; Esc and a click outside close it too).
- [ ] 27t. [SH1] Paste several TikTok app links (vm.tiktok.com) together with YouTube Shorts: they queue in paste order.
- [ ] 27u. [SH3, 0.9.97.155] Computer, Shorts view: 💬 opens the chat beside the video; a friend's messages show there
  and count on 💬 while it is closed.
- [ ] 27v. [VC1, 0.9.97.155] In voice press 🎧: you hear nobody, your mic goes off, your friend sees a crossed 🎧 on your
  face; 🎙 brings everything back.
- [ ] 27x. [VC3, 0.9.97.156] With a VPN on, join voice: after ~10 s "Your voice isn't reaching the others" and an ⓘ.
- [ ] 27y. [MSG1, 0.9.97.157] With a friend: open ⋯ on your message (on a phone, press and hold it), "🗑 Delete for
  everyone": you both see "… deleted a message"; as the host delete your friend's message; reload: the lines stay.
- [ ] 27z. [CR2, 0.9.97.158] In YouTube Music open an album or a playlist → Share → Copy link, paste it in the room:
  its songs go into the queue in order and play one after another (the cloud can't test real YouTube Music).
- [ ] 27aa. [GW3, 0.9.97.159] Open a table (Classics) with a YouTube video and with a video file: it fills the video's
  place, never the whole screen; chat, voice and the rail at the video's right edge still work; 🪟 makes it a frame you
  drag anywhere, ▣ / Esc back; 📱 Shorts view → a small frame beside the Short, "Room view" brings it back unchanged.
- [ ] 27ab. [SRC2, 0.9.97.160] Press ⠿ beside the search box (or "🔍 Search a video" in an empty room): "What are we
  watching?" shows big tiles and chips. Try a chip (Music), pick Podcasts and search words, open ▶ Video feed and 🎮
  Games from it; with a YouTube video playing it opens in the side panel's place and never covers the video; on the
  phone it slides up from the bottom; Esc closes it.
- [ ] 27ac. [FD1a, 0.9.97.160] With a friend: ♾ / ▶ opens the feed drawer on the right (from the bottom on a phone),
  the video stays visible; picking a tile only selects it, "▶ Start feed" starts it; you both see "Feed: … · N left ·
  by …" in the Queue's feed row; in Room rules turn on "Only the host can start a feed": your friend can pause but not start
  or stop; when someone stops a feed the chat says who.
- [ ] 27ad. [FD1b] A Short with a ♾ Shorts feed running: on a laptop the buttons beside the Short sit in three
  groups (Talk · Watch · Room) with their names, ▲ ▼ say "12 left", and a note like "the feed stopped" shows under or beside the Short, never over the buttons. On the phone the bottom bar
  shows 💬 Chat · 😀 React · ♾ Feed (lit) · ▲ 12 left ▼ · ⋯ More.
- [ ] 27ae. [RC1] With a friend, watch together for 30 minutes: a ✨ with a gold dot appears beside the video. Your
  friend's ✨ offers "🙋 Ask the host"; you get one toast. Press "✨ Show to everyone": after 3-2-1 you both see the same
  scenes in the video's place (the video pauses), with a soft tune (🔇 turns it off). "✕ Close for me" closes it only
  for one of you; "▶ Back to the video" ends it for both and the video plays on. ✨ is then gone for this session.
- [ ] 27af. [FC1] Start a ♾ Shorts feed with Japan: the Shorts are Japanese. Then 🔥 Popular + type "hay" + Japan:
  "Will play" says so, and the most watched Japanese Shorts about hay come. Try Turkey, US, Brazil, Germany the same
  way. Paste a video link instead of words: the kinds and the country grey out with a one-line reason.
- [ ] 27ag. [UI4] In a private window the site opens in Drive-In; your usual window keeps its theme. No feed strip
  above the video or a Short. In the Shorts view press ⋯ More beside the Short: a menu with Invite … Settings opens
  (laptop, big screen); on a phone ⋯ opens its sheet. "What are we watching?" sits in the middle with a
  "Subscription services · Coming" row at the bottom.
- [ ] 27ah. [GD1] Play a table with a friend for 20 min: lock your phone 30 s, switch Wi-Fi, background the tab.
  You are never thrown out; a table that closes says why.
- [ ] 27ai. [CAM2] On your laptop: join voice and press the camera button: your camera window opens with your picture
  (even if you had made it small with "−" before) and your friend sees you. Leave voice and press the camera button on
  the rail beside the video: you join with the camera on, and your friend sees you within a second. Block the camera
  for the site (the lock icon at the left of the address bar → Camera → Block), press the camera button: a message next
  to it says the browser blocked it and how to allow it.
- [ ] 27aj. [QZ5, QZ4, QZ3] Quiz: no true / false or typed words; a number field (closest wins 200/100/50);
  tournament ends with a 5-guess finale; Film & TV, Games, Travel topics; ×2 after answering doubles a right one.
- [ ] 27ak. [TG1] At 1366 open Five Frames beside the chat: the Together card gets short, "Join voice" and "Share" stay
  visible and work (in voice too). Put the game away (✕): the full card comes back.
- [ ] 27al. [PH4] Phone, a video playing, turn it: video, ⛶, 💬, 🎙 as before. Turn it in Oyunlar, Ara, Ben, a game,
  the invite window, the home page: a "📱↻ Telefonu dik tut" note, nothing under it reacts; upright, all as it was.
- [ ] 27am. [PH3] Phone upright, an empty room, open a game: the small strip on top shows Ara / Davet et whole.
- [ ] 27an. [FW1] Five Frames: odd words refused; 🌍 Countries: gold hint, a country is a guess.
- [ ] 27ao. [GPH1] Phone: Son Kalp shows all 5 🤖; Büfe / Bahçe "closed" note below art.
- [ ] 27ap. [GPH1] Phone: chess still at start, XOX # lines, quiz bar clear, Beş Kare picker by 🔥. PC: Büfe note off art.
- [ ] 27aq. [RAIL2] Computer, a video playing: the rail beside it stays. Its last small button: the rail now opens at
  the right edge only; pressed again it stays; a reload remembers. ⋯ has no such item. YouTube ⛶: the rail waits for the edge.
- [ ] 27dg. [DG2] Draw & Guess with 2+ friends: results after each drawing fit and the game keeps its size; big canvas,
  tools beside it; on a phone too.
- [ ] 27gn. [GN1] With a friend: open a Sea Battle table. The friend sees a chat line with its picture and Join; Join
  takes them to the table. Close it: the line greys out with "The table closed".
- [ ] 27em. [EMO1] Phone: 😀 React → Hands → pick a skin tone → send 🫶. The friend sees it in that tone; the tone stays
  after a reload; the second hand page is reached with >.
- [ ] 27ar. [CAM3] With 2–5 friends' cameras: the camera window starts framed (one window), tiles same size in rows
  like 3 + 2, faces whole; pull any edge or corner of the window: it resizes and the cameras re-row.
- [ ] 27aw. [GFIT1] Laptop and a big screen: press 🪟 on a table, then open another table: it opens in the video's place
  again. Classics there (chess, backgammon, Four in a Row): the board as tall as the box, the score, Stub, players and status in a
  narrow column beside it, names whole.
- [ ] 27rc. [RC2a] With a friend, the recap only after 2 h together (or Test Lab `recap.button`): ✨ shows for both,
  nothing pops up by itself, either person's one press starts it for both, the music starts softly, ✨ is gone after.
- [ ] 27fw. [FW2] Five Frames Duel, 3 players: the first finder stays "1st"; points show at the end (+10 / +6 …);
  "⏱ 1 min": the clock counts down, at 0 the rest are out; laptop: my board big, the others smaller. Solo: Easy /
  Medium / Hard each have their own word and stay after a reload; "?" ends with "Which words count".
- [ ] 27lh. [LH4] Last Heart, 3 players: Shield out of turn doesn't reset the other player's 30 s; the showdown says
  "takes N from the middle", each seat shows +/−, only the winner's cards are gold. Laptop, video's place: a round
  table, rivals on top with ♥ chips, big shared cards, buttons on the right; cards and chips fly, new sounds; 🪟 brings
  the window layout back. Phone Games tab: my two cards show their rank.

- [ ] 27qz. [QZ5b] Computer or tablet, Quiz in the video's place: card + players column fill it (no empty band), big
  question on a big screen; a 🏆 tournament with 4–5: one row each, names whole, "🏆 n" in a gold pill, a used joker a
  grey button; upright tablet: the topic chip stays on one line.
- [ ] 27vc. [VC4] With 5+ friends with cameras: 6 cameras fit, the 7th says it's full; the chat shows one note
  recommending 4 cameras / 6 people (once per room), even with room activity hidden.
- [ ] 27pt. [PTT1] In voice, push-to-talk on, the key button, press B: holding B talks, V doesn't; M is refused with a
  hint; the updated extension on a film page: the chosen key talks too. Chrome on a computer: "🪟 Talk window" opens a small window; in another tab hold its button: friends hear you.
- [ ] 27tg. [TG2] Together card at 1366 and on a phone: no title or counter, icons in one row; 🔊 opens sound settings;
  the voices slider changes how loud friends are.
- [ ] 27rc2. [RC2] After 2 h (or Test Lab `recap.button`) press ✨: the sign's lights chase, the first sign reads "Now
  showing / Our movie night", the music starts quiet; with the system's "reduce motion" the lights stay still.
- [ ] 27fr. [FR1] Chrome + extension, a film page with 2 people: the host presses ⭐ on the rail, both answer (try a
  half star), both see the same results card; the guest has no ⭐.
- [ ] 27sb. [SB2] Sea Battle with a friend: drag a ship (gold outline = where it lands, R turns), pick Pirates / Bath
  toys; sink a fleet: the explosion + "ALEX SANK!". With 3 players: the big box follows whose sea the shooter aims at.
- [ ] 16d. [TH3] Home page in Neon: the name, slogan, buttons and devices glow, calm; Tab shows a clear
  ring. Any theme: four faces under the devices and "4 kişi izliyor · 2'si seste"; the balloon drifts across all three
  screens in step (and stands still with "reduce motion" on).

## Pending-decision line superseded 23 Nov 2026 (Sidelit dropped as a name; verbatim)
- **Domain** with the own address (`custom-domain.md`); the name is Sidelit (decided 3 Nov 2026), a trademark database
  check before the store submission (`name-research.md`).

## Ideas done, moved 23 Nov 2026 (SRC3 built the players; CI5 #679 fixed the dropped early link in `room.ts` `addMedia`; verbatim)
- **More players without the extension:** Vimeo + podcasts first (Planner's proposal; card under Proposed in `CARDS.md`).
- **A link pasted while the room is still connecting:** it is dropped without a note (`connection.send` drops while
  the socket is not open); queue it until open or show "still connecting" (lane A, 16 Nov).

## Lines finished or superseded 24 Nov 2026 (Seatlit picked, NAME4 built; CI8 done; verbatim)
- [ ] Planner (23 Nov 2026): the owner's name pick (Seatlit 35 / Sofalight 32, NAME3 `research/name-3.md`): ask in
  the Planner chat at every reply until he answers; the domain and the handles are bought / claimed the same day.
- **Name:** Sidelit is dropped (sidelit.com is a photographer's adult-flagged site, sidelit.app another company's
  app; `research/domain-name.md`, `research/name-2.md`). Finalists Seatlit, Sofalight, Lumisofa get a deep check
  (NAME3); the owner picks after it. The domain is bought the day the name is chosen.
- **Name and domain:** the owner picks from Seatlit / Sofalight / Lumisofa after NAME3 (23 Nov 2026); then the
  domain (`custom-domain.md`) and the move.

## Lines finished or superseded 27 Nov 2026 (store not rushed, tab model, handoff 8 done; verbatim)
- [ ] Planner: Fri 27 Nov reminders (scheduled): the Seatlit domain purchase decision (then the handles), NX3 b
  (Dailymotion) / c (creator hosts), the owner's KeePass folder rename to Seatlit (then `CLAUDE.md` §5's folder name).
- [ ] Planner: store submission (STORE2) after Wed 26 Nov, the Edge / Brave hand test (D 36) first.
- [ ] Planner handoff 8 (`planner-handoff.md`, a fresh Planner, re-bind the daily check) after the store submission.

- [ ] 8. [CAM5, 0.9.97.211, extension] Camera on, go to the film page: the friend still sees you; 🏠 Back to the room:
  the camera is still on; no new camera permission prompt.
- [ ] 14. [EXT9, 0.9.97.214, extension] A film page whose old address redirects: "Go to the film": the room view stays
  and the film sits in it, the card does not keep coming back; a friend with an old extension sees "Your extension is
  out of date…".
- [ ] 15. [EXT9, 0.9.97.211, extension] A film page where an ad video gets picked: "Not the film?" in the corner;
  🎯 Pick the video → the card goes; 👁 Show page opens the page; ✕ hides it for that film.
- [ ] 20. [HW1, 0.9.97.220] On a slow connection paste a film page link and click "🪟 Watch in a window" at once: the
  film window still opens.

## Planner batch queue 22–27 Nov 2026 (the outgoing Planner's raw notes, worked through by the docs batch of 27 Nov; verbatim, headings one level down)
## Planner batch queue (raw notes, 22–27 Nov 2026)

The outgoing Planner's running log of done cards, hand tests, decisions and follow-ups not yet moved into STATUS,
CARDS, cards-games, archive or the owner's board. The next Planner works through it, then deletes this file.
Everything before "## Docs batch PR #698" that PRs #698 / #705 / #727 already handled can be skipped.

### VC2 done (live v0.9.97.215) — VC2.1 #684 voice rejoin, VC2.2 #687 camera sharpness (640x480 ladder), JS budget 154→155 kB
Hand tests:
1. Two computers, both in voice with camera; one leaves+rejoins voice 5x: other camera back within ~2 s each time (Test Lab voice.rejoin 5).
2. Two people, camera in frame/fullscreen: friend's picture sharper (cam.quality shows L0 640x480).
3. Optional 3–4 people: cam.quality steps down (3=L1, 4=L2 427x320), no freezing.
4. Optional weak Wi-Fi/hotspot: picture shrinks a step instead of freezing, back after ~15 s calm.
### CI6 (test video range server + 1 s keyframes) in CI5's #690; QZ7 #689 (quiz 360px + sea watch button)
### RC3 done (live v0.9.97.217) — #680 + #685 recap group photo (Premiere default, Lantern night, Scrapbook; camera-if-on; privacy updated)
Hand tests:
1. Two computers, cameras on, show recap: after poster picker bar appears, 3-2-1 same on both, ⬇ downloads PNG.
2. One picks 🚫 Not me: no picture/name of them in any copy.
3. Camera off → default 🙂 avatar; camera on → 📷.
4. Phone upright: picker under video, buttons easy.
5. ↻ One more: new 3-2-1 for everyone, max 3 takes.
6. Extension film page: everyone drawn as avatar with one-line note.
### CI5 + CI6 done (main green, run 45129272883): #679 #681 #683 #688 #690. Product fix in #679: link sent before first welcome was dropped (room.ts addMedia).
New card candidate HW1: "Watch in a window" click before hand-sync chunk loads opens nothing on slow networks → preload chunk when dialog opens (lane A, small).
Tracked flakes: snack-bar-3 eight stands; Draw&Guess 3-turn loop; Twitch 2:00 (fixed by VS2 #686).
### SLOT1 done (live v0.9.97.217) #674 frame owner. Hand tests (two browsers, video playing):
1. Table in video's place in A: A's video stops+disappears; B keeps watching.
2. A moves table out (🪟) → "The room is watching X — join in?" → Join loads at room time.
3. Rail ⋯ → Close the video: only that browser stops; Join brings back.
4. Stream in B, join in A: opens in frame; ⧉ Pop out / ▣ back.
5. Camera in frame unloads video (after CAM6).
6. Shorts: no join prompt, free frames.
7. Fullscreen with table = table big; ⤢ Bigger = cinema with chat.
8. Phone layouts as before.
Follow-up CAM6: camera stage claims the frame via camFrame()/frameOwner.claim('camera').
Local-only failures seen by SLOT1 (main CI green): cinema 1920 size, game-proportions wide quiz/duel, yt-room emoji → check later.
### QZ7 done (live v0.9.97.217) #689 quiz phone fit + sea watch button. Hand tests (phone ~360 px):
1. Quiz with a friend: long questions + 4 answers whole, readable, easy taps, nothing scrolls.
2. Players as small chips 2/row under question; 3–4 players no scroll.
3. After a closest-guess question, result table shows all; chips return next question.
4. End: result card then "Settings and scores": podium and settings fit.
Follow-up QZ8 (Game Studio): P1 long questions shrink game at 1366/tablet in video's place; P2 Stub bubble over chip/button on phone; P3 0–0 tie podium; P4 TR tie line copy; P5 TR table head cut at 1366; P6 quiz-guess flake.
### VS2 done: #673 (live .212, Shorts 1.60→1.07 s alone, 1.32 s two people) + #686 (live .216). Hand tests:
a. Twitch/YouTube: play then seek far ahead within ~0.5 s: friend jumps too, nobody pulled back.
b. Optional slow machine: join while playing; stutters but keeps place, never restarts at 0:00.
Open owner question (VS2's): playback start 3-2-1 countdown 3 s / 2 s / end when everyone ready → route to a fresh session when answered.
### Reminder: when another branch needs deleting by the owner, remind him about five-frames-categories too (owner, 23 Nov).
### CAM6 #691 live, HW1 #692 merged (deploy running), CAM7 #694 open auto-merge. Weak chip wording: (a) kept (Planner's call).
Hand tests:
1. CAM6: two browsers, video file playing; one opens cameras bar, presses 🖼: its video stops, other keeps playing; ▶ Join returns in sync; cameras out of frame: Join button not hidden behind camera window.
2. HW1: slow connection, paste film-page link, click 🪟 Watch in a window at once: film window opens.
3. CAM7: in voice with camera + friends: picture stays clear; weak link shows "📶 Bağlantın zayıf" on own tile, friend's "📶 zayıf bağlantı" and freezes instead of going blurry.
### QZ8 done #693 live v0.9.97.221. Hand tests:
1. Computer ≥1366, Quiz in video's place, TR: long questions stay big, game doesn't shrink.
2. Same on tablet sideways + upright.
3. 0–0 game: both on same gold step; line "Berabere! Bir el daha oynayıp kazananı belirleyin."
4. Phone, a question everyone misses: Stub's "Zorlu bir soruydu!" top-left of card, covers nothing, gone next question.
5. Computer: title "Bilgi yarışması", "Robin açtı" never cut.
Polish ideas (Game Studio small card later): result card shows lobby at edges; lose line "Çok yaklaştın" after big loss; sideways tablet empty space under answers; podium off-centre on sideways tablet. scenario.wait flake: probably fixed by CAM6 dev's withVideo fix (#691) — check ci-flakes.md.
### Docs batch PR #698 (auto-merge). Next batch: move CAM7 + GN2 to done after live tag; add GN2 hand tests; place QA4/QA5 (#635 #637 #638 #640), QA-15..QA-23, OBS1 cards; update Cloudflare/Google Cloud owner to-do lines.
### Owner 23 Nov: camera opens in a free window outside the video when frame holds video/game; in the frame only when empty (card CAM8). → Update CLAUDE.md §7 'frame belongs to one thing' invariant line in next Planner PR.
### AP1 done #695 live v0.9.97.223 (+ wording follow-up A by device). Hand tests (Chrome):
1. Room, start video, F5, touch nothing: keeps playing muted, "🔊 Ses için tıkla" pill at top.
2. Click pill: sound on, no stop/jump, friend unaffected.
3. Repeat 1, click chat box instead: sound on, pill gone.
4. Repeat with YouTube and Vimeo.
Ideas: file video's own mute next to our pill; phone room no play/pause/progress over a file video; tablet empty chat box large.
New cards: DG4 Draw & Guess themes + target score (session_015Fyri6StxqqApsMHBdq7BT). CAM8 camera opens free window outside video when frame busy. NAME3 done #699 (Seatlit 35, Sofalight 32, Lumisofa out) — waiting owner pick.
### GN2 #696 live .223, QZ9 #697 live .224. Hand tests:
1. GN2: Sea Battle open, pick Quiz: dialog "Açık bir Amiral Battı masan var. Kapatıp Bilgi yarışması masası açalım mı?"; Oynamaya devam keeps; Kapat ve aç: Quiz opens, second device's Sea Battle gone.
2. GN2: side game while table open: switches without asking.
3. 1366 TR Quiz head: "Bilgi yarışması" + button words, no "Robin a…".
4. QZ9: big loss → "Bu tur senin değildi. Bir tur daha?"; close loss → "Çok yaklaştın. Bir tur daha?".
5. QZ9: end card covers lobby; two-player podium centred.
6. QZ9: sideways tablet answers fill the card.
TR switch wording → A ("… masası açalım mı?") sent to DG4 session. CI7 camera flakes → camera dev session after CAM8.
### AP1 wording #701 live .225. Flake to watch: 'Video start time' two people, Sam's first frame never came (main e995ed7, green on re-run) → add to CI7 or ci-flakes.
### Live: HW1 #692, CAM7 #694, CAM8 #700. CI7 #704 pending (voice-rejoin answerer re-asks offer if answered conn still "new" after 5 s; frame-owner waits). Watch 3 green runs via ci-flakes.md.
CAM8 hand tests (computer):
1. Video playing, press 📷: cameras open at the bottom of side panel over chat; video keeps playing, nothing covered.
2. Same with a table in video's place: table stays, cameras beside it.
3. Empty room, 📷: cameras fill the video's place.
4. Camera window open, press 🖼: cameras into video's place; "Join in?" when they leave.
5. Camera off in empty room, then play a video: plays at once, no "Join in?".
### DG4 #702 live .225 (13 themes incl. Kids, EN+TR ≥150 each; "Game ends": after 1/2/3 rounds or first to 500/1000/1500/2000), TR switch copy #703 live .226. Multi-theme: not built (Planner: A, not needed now).
Hand tests (two browsers):
1. Lobby rows: Game language, Theme, Game ends; nothing scrolls, also phone.
2. Theme Animals: drawer's 3 words animals, "Theme: Animals" above, head shows Animals under "Drawing 1".
3. First to 500: ends at end of turn someone reaches 500; result card "First to 500 points: game over!".
4. Türkçe + "Çocuklar (kolay)": easy Turkish words.
5. New table same browser: last theme + ending preselected.
6. Game switch TR question "… masası açalım mı?".
Video start time flake seen twice today (e995ed7) → watch.
### CI7 #704 live (run 45186561987, 2nd attempt). Flakes to watch: frame-owner 'Sam: closing the table leaves Join in?' (no diag; maybe 2-min CI film ends), game-windows quizLong, Video start time. → small CI card next round if they repeat.
### Owner 23 Nov evening: working name Seatlit (spelling "Sealit" in his msg → confirm), buy decision Fri 27 Nov (reminder trig_01GHk752x6cQQyKGGL3QdWVi). No rename work before.
New sessions: CAM9 camera round 2 (session_015Fyri5t3HGhAj6n8zxdi52), UI6 lane A small fixes incl. remove Podcast (session_015Fyri4LFom8HxHu1Je5qN9), GC2 words + quiz fixes (session_015Fyri6NY2Etnp8QW3FDedA).
Idea post-1.0: bots in rooms like Discord bots → ROADMAP phase 2 / STATUS ideas.
Answered: film search by name not built (FILM1 parked).
### Owner 23 Nov: FILM1 / TMDB film details → after 1.0 (ROADMAP Phase 2 line).
### Owner 23 Nov 20:35: name = Seatlit, integrate now (NAME4 session_015Fyri2fWsSJRsJYkfVuK1H). Repo name/domain/workers.dev address kept for now. Domain buy decision still Fri 27 Nov (reminder kept). SRC4 Twitch/Kick sync session_015Fyri2Yet7WCLqYroGyrhD.
### GC2 (games session_015Fyri6NY2Etnp8QW3FDedA): GC2a #710 quiz kick = Tab→Leave table + Enter-Enter (danger confirm), GC2b #717 TR glosses, GC2c #714 Five Frames TR 9,210 guesses, GC2d #718 draw EN/TR pairs; GC2e (cross-language guess) added. Decisions (Planner): Five Frames no place names; Draw accepts other-language guess. Deploy run 2147 pending.
Hand tests: 1 Tab to Leave table + Enter → Cancel focused, Enter again stays. 2 Mash keys 10 s → game stays. 3 TR quiz Oyunlar/Teknoloji → English glosses "(Connect 4)". 4 Beş Kare TR: zübük, küvöz, evden, gelip accepted; küvez refused. 5 Draw EN+TR players same theme → same kinds of words.
UI6e: danger confirm for chat delete/kick/saveOff/clearStickers → lane A.
NX3: research #722, no compliant way; owner question A/B/C open (A recommended). SRC4 #719 Twitch fixes.
### Owner 23 Nov 22:20: NX3 'a' = keep as is for now; b/c later — reminder Fri 27 Nov 10:05 Istanbul. Asked: can an adult site be synced via extension (theory) → answered; idea: adult-site policy (block or not) pending owner.
### NAME4 done #720 code + #721 docs (CLAUDE.md renamed). Not live yet (last tag .229). Watch next tag.
Hand tests: 1 site name + tab title Seatlit. 2 Settings→Font first choice "Seatlit", own pick kept. 3 reload extension: "Seatlit – Watch Videos Together in Sync", popup "Seatlit'i aç". 4 recap photo seatlit-….png. 5 link preview Seatlit (cache may lag). 6 old phone home-screen app name may stay Sidelit until re-added.
Owner by hand: GitHub About description; social preview upload docs/internal/design/github/social-preview.png; store package is Seatlit (not submitted yet, so no withdraw question). KeePass folder rename question open (a rename / b keep).
### CAM9a–f live v0.9.97.230 (#708 #713 #716). JS budget 159→161 kB. Leftover branch claude/cam9b-cameras-beside-game to delete (with five-frames-categories reminder).
Hand tests: 1 cams in frame → rail emojis/⋯/🎮 open on top. 2 side game, no video, camera on → small own window, not covering game. 3 click friend's camera → menu (Pin, Mute for me, Hide for me); hide → back via face in Together card. 4 two people in frame: one ⋮ beside each name, no overlap. 5 phone friend switches app/shade → camera back in a few s. 6 film page 🖼 → note "only in room view".
### Owner: KeePass folder → Seatlit, he'll do it Fri 27 Nov; then update CLAUDE.md §5 'Sidelit' folder name.
### UI6a–e live (#707 #711 #712 #715 #724), CI8 #725 live. Store texts: remove podcasts (lane A follow-up).
Hand tests: 1 volume slider 0% empty / 100% full. 2 empty room, game in video's place then close → start screen back. 3 phone: game card question has Cancel; back button closes it, stay in room. 4 no Podcasts tile/chip. 5 chat Delete for everyone opens on Cancel; Enter twice doesn't delete.
Open owner question: VPN/TURN timing a (after store, fallback-only + brake, needs card) / b after 1.0 / c never.
### SRC4 #719, NX3 #722, CI8 #725 all live. Leftover branches to delete: claude/src4-twitch-kick-sync, claude/nx3-no-extension-sync, claude/ci8-rebalance-e2e, claude/cam9b-cameras-beside-game (+ five-frames-categories, owner).
SRC4 hand tests: a Twitch VOD two browsers play/pause/seek both. b Twitch live pause with Twitch's button → other pauses, play resumes live. c Kick VOD link → dialog says Kick shows only live channels.
### Owner 24 Nov: phone simplification PH5 (games full screen, fixed cams, fix half-visible cam, Five Frames system keyboard, remove broken features; REMOVE list to confirm) — session started.
### PH5 done live v0.9.97.233 (#729 #730). Hand tests (real phone + computer):
1 phone game from 🎮 fills screen, no video/tabs; computer keeps playing. 2 in game 💬 chat + 🎙. 3 leave game → Room tab "join in?" → video back in sync. 4 cams 3–4 devices while watching: whole pictures, faces clear, "+k" with 4+. 5 no video, cams on → big tiles; start video → row. 6 game with cams → fixed row above game. 7 Five Frames tap word → phone keyboard, TR letters, delete, Enter, no zoom. 8 Shorts: ↩ Oda at right end of bar returns to room. 9 sideways fullscreen 💬 → small chat box.
Known: phone harness sideways part fails on main (not in CI) → small card later.
### 25 Nov: audit PR #733 (qa-sweep-25nov, security-review-6, store-readiness). STORE3 lane B (session_015Fyri4z5e7EvCinUpBDufi): #735 merged (listing text), #734 pending (fullscreen guard only in room tabs, use_dynamic_url, R6-1, embed harness). QA25 lane A (session_015Fyri4neK1jFZe5psFQJ5q). Blocker: games-sweep tr/snackBusy htp-open overlap.
STORE3 hand tests: 1 room film page, film's own ⛶ → room fullscreen. 2 normal tab, fullscreen works. 3 submission day: plyr.io, videojs.com, JW demos with extension → video found.
### Owner 26 Nov: NX3 answer = b → window mode removed (card NX5, QA25 session). SRCPICK source picker card. Idea from owner: extension two-tab model (film in separate tab with injected panel, room stays) → design/prototype card EXT10, timing question asked.
### Owner 26 Nov: leaning to two-tab extension before store (b) but wants council+research first → EXT10 research session. STORE submission waits for this decision.
### Owner 26 Nov: extension model — run PNL0 1-hour probe first, then decide (council #748 recommends side panel only, then submit once; store submission postponed, ~4–6 weeks if panel). PNL0 session_015Fyri59ipubbFdMHtwNezR. CLAUDE.md §10 'submitted ~25 Nov' and STATUS STORE2 need updating in next Planner docs PR.
### Owner wants persistent reminders until PNL0 probe tested (reminder 26 Nov 10:00 + every reply).
### QA25 done live v0.9.97.238 (#736–#743). Hand tests: 1 laptop Snack Bar/Five Frames: can type in chat, Join voice visible. 2 iPad upright Snack Bar: Join voice + tabs visible, chat works. 3 phone in voice: "🚪 Leave voice" under video. 4 (obsolete after NX5). 5 camera on → 📷 green. 6 iPad sideways Tic-tac-toe: bigger head buttons "↩ Leave"/"⏹ End". 7 TR Shorts laptop "↩ Odaya dön" full. 8 group photo captions never "…".
Open owner question: camera tiles A equal tiles ~80% fill (rec) / B today's fill rule / C me as normal tile for 4 and 6.
Flake: video-start "slow buffer first frame" 3× → CI card. Branch claude/nx4-hand-card to delete.
### STORE3 done live v0.9.97.238 (#734 #735). Hand tests: 1 film page in room, film's ⛶ → room fullscreen. 2 normal tab fullscreen normal. 3 STORE4 day: plyr/videojs/jwplayer demos video found. CI10 session opened for 3 flakes.
### NX5 #747 + SRCPICK #750 live v0.9.97.239. Hand tests: 1 Chrome w/o extension paste film link → dialog 🧩/Add anyway/Cancel; Add anyway → card with one "🧩 Get the extension". 2 phone/Firefox → "needs extension on a computer", small "Open the site". 3 search box "▶ YouTube ▾" → pick Radio, search, reload → YouTube. 4 keyboard only. 5 phone "▶ ▾" list, placeholder not cut. QA25 hand test 4 obsolete.
### CI10 done (#751–#755), 4 green runs. Leftovers to watch: phone-sideways note flake (run 45723206286), game-proportions wide 2560 lobby <28% (not in CI), Five Frames compact card flake, sea corner tap cause open.
### CAM10 done #756 live v0.9.97.243 (equal tiles, 2 = corner). Hand tests: 1 two people: friend big, you corner. 2 three–five people: equal boxes, 5 = 3+2 centred. 3 ⛶ fullscreen same layout.
### Owner 26 Nov: probe kit confusing → ALT1 card: two real alternative extensions (Alt1 film window, Alt2 film tab) downloadable on extension.html; panel-probe removed. Session started. Side panel not included unless owner asks.
### ALT1 done #757 live v0.9.97.244: alt extensions (window/tab) on extension.html, probe removed. Owner test pending; question after testing: which model (a keep overlay / b Alt1 / c Alt2 / d drop).
### Owner 26 Nov: Alt 1 works; ALT2 card: our trimmed layer in film window (picker, voice controls shared with room tab, Show room, no back-to-room; closing film keeps room+voice). Open: chat/emoji in film window?

### Idea (owner, 26 Nov): Quiz conquest mode (QZC)
- Owner: a conquest mode for Quiz, genre of trivia-conquest games (answer to take regions, battle other players).
  Owner sets the rules himself. Our own map/name/look, never a copy of an existing game.
- Planner draft rules sent; waiting for owner's answers (map, round shape, duel, win). No card until answered.
- ALT2 (26 Nov): #758 drafted (trimmed version); being reworked to full overlay in film window/tab, shared voice via room tab, same cid, "🏠 Show room". Quiz conquest design talk session: session_015Fyri2nKQKT42ojvgCdMon.
- Quiz conquest: PARKED by owner 27 Nov. Add to STATUS "Ideas waiting for the owner's pick": "Quiz conquest mode (basic): map regions taken by questions, attack neighbours, capital; owner parked it 27 Nov 2026, rules not chosen yet. Open choices: map (own island recommended), pawn vs neighbour rule, round style (everyone picks a target + one shared question recommended), catch-up rules, ending (N rounds + early win recommended), mode inside Quiz vs separate table (inside Quiz recommended)." Bigger board-game-like idea kept in owner's planner (Proje Fikirleri). Session archived.
- ALT2 done: PR #758, v0.9.97.245. Full overlay in Alt1 window / Alt2 tab, "🏠 Show room", one voice (room tab) mirrored, same cid (people count persons), closing film keeps room+voice ("🎬 Open the film again"). Lab ext.altLayer. Room JS budget 163 kB. Flake noted: "Voice leave and rejoin" round 15 10.1 s (camera reconnect) once. Hand test = 6 steps (board item alt2).
- ALT3 card (owner 27 Nov): confirm before opening film window/tab; clearer first steps on film page (start video → is it your film / pick it) in all builds; side panel in Alt layer without games. Session session_015Fyri4ynGtfWy6qG1P3yjT. Owner leans to Alt 2 (tab) as default, decision after his Alt 2 hand test.
- 27 Nov owner: drop Alt 1 window; tab model becomes main extension (ALT3 extended, all night, karpathy-guidelines, review doc research/tab-model-review.md). Old in-place overlay kept as alt zip pending owner Q (delete or keep?). GL1 Game Studio session session_015Fyri6VHpjZjnTmf81KtSv: rail no auto-expand during games + game layout pass.
- NOTE: owner's screenshot showed a piracy site as film page; never name it in repo/docs; sessions never open it.
- Owner 27 Nov: old in-place overlay mode DELETED too; one extension = tab model. Update CLAUDE.md §7 extension rule / §8 extension description in the docs batch after ALT3 lands.
- ALT3 PR3 uses EXT_COMPAT 'out of date' notice for old in-place extensions (store never submitted). Fix CLAUDE.md §10 'submitted ~25 Nov' -> postponed.
- Night 27 Nov (until 05:00 UTC): QA26 session_015Fyri5y1uwQUUzcqoSHyUt, Security review 7 session_015Fyri4gBcSruzGcGoERs6D, LOAD1 session_015Fyri2wuMrcsdLpRXjpZbe, THEME9 session_015Fyri6hAhq6hLnhUZcaQGx, + ALT3, GL1. Checks scheduled 02:30, 04:15, wrap 05:05 UTC. After 08:00 Istanbul: owner approval needed to continue.
- Security review 7 PR #761: no high/medium. SEC7-1/2/4 -> ALT3; SEC7-3 moot (Alt builds removed); SEC6-2 + SEC6-4 -> QA26.
- ALT3: #759 live v0.9.97.246 (confirm, first steps, side panel no games); #763 merged (tab = one build, Alt1 gone). PR3 in progress.
- GL1: #760 merged (rail held out while game in frame). In flight #765 Duel layout, #772 Sea Battle + Backgammon, #778 Draw & Guess.
- QA26: #782 SEC6-4/6-2 (privacy retention YouTube 24h/Vimeo 24h/radio 1h/TikTok week; dated Changes). Open: #762 #764 #766 #767 #769 #771 #775 #776 #780.
- LOAD1: #774 load test+doc, #781 clock ping 5 min, #783 fewer writes. First Free limit = DO duration 13k GB-s/day: ~15–50 busy 2-h room evenings/day (60–200 people) talking, ~170 watching. Paid ~0.65 cent/busy room-hour; 100 rooms nightly ≈ 21 $/mo. Burst >30 joins → Planner chose 'busy' + auto-retry (MAX_UNJOINED stays 30).
- Security 7 done (#761, addendum #784), archived. Before any store upload: re-read web-store.md listing + permission justifications for the tab model (opens a tab). Its 'under review' note is stale: never submitted.
- LOAD1 #785 join_busy + retry; e2e join-burst.mjs 45 at once all in; 50/50 in 3.2 s.
- QA26 #769 merged (settings one-time room line muted).
- LOAD1 #783 merged.
- GL1 #778 merged (Draw & Guess canvas gap). FLAKE: 'Voice leave and rejoin' e2e failed again (#772; also #758) — card CI11 candidate.
- THEME9: #786 themes-gaps.md; #768 (hover/contrast all themes AA), #779 (Matinee Join-in readable) merged; #770 rail ink + Ocean, #773 scene blur in CI. Kick 'Remove' danger colour -> QA26.
- QA26 merged #775 (dropped connection says Reconnecting), #780 queue feed ✕ framed, #776 TR wording, #767 web-page dialog buttons one row. Open #762 #764 #766 #771 #782.
- ALT3: #777 PR3 remove in-place mode in CI; PR4 tab-model-review (review doc, first-open cover, SEC7-1/2/4, S1 pause-after-play fix, reloaded room tab refinds film tab, host buttons both tabs, run.mjs tab model). Actions runners jammed (30–40 min queue); main runs cancel each other.
- LOAD1 #781 merged.
- QA26 #791 destructive confirm (kick red), extended to all irreversible confirms; #789 phone kick text, #790 Shorts rail voice/cam state.
- #791 destructive red on: kick, delete for everyone, clear room emoji, stop saving room, home stop saving, reset browser, close/switch table, Classics end match (+#789).
- GL1 #772 merged (Sea Battle + Backgammon). Deploy: no main run finished since v0.9.97.246 — merges cancel running deploys; will land together once merges pause. Check at wrap that final deploy + live e2e green and tag.
- v0.9.97.247 live (#763 tab = one extension). #777, #787 rebased (privacy.html conflict both lines kept), CI queued.
- GL1 #765 merged (Five Frames Duel layout). 4/4 on main; continuing with Quiz/Classics/Last Heart/side games.
- QA26 merged #764 (recap controls 360 px), #766 (search result length on narrow phones), #782. Open #762 #771 #789 #790 #791.
- LOAD1 #774 merged (load test doc + costs.md). #793 docs tables/fallback/alarm; idle table ≈150 GB-s/h → LOAD1 implementing 5-min ping Classics/Sea + slower ghost alarm. Flakes: camera rejoin round, phone Draw&Guess layout.
- ALT3 #777 merged (in-place removed, EXT_COMPAT 2, offscreen permission gone!). #787 CI.
- QA26 merged #771 (recap touch <760 '2 / 2'), #789, #791. Open #762 #790.
- Snack Bar TR overflow 5px returned (games-more on #790) -> GL1. CI11 voice-rejoin flake session session_015Fyri2Vtg9iLPbmnmcUiUy (stop 05:00).
- CI11 #795: real product bug — pair signal limit (L2) refill 2/s starved quick voice rejoin → dark camera until 15 s watchdog. Refill 2→6/s (burst 40). Next Security pass: one-line check of L2 loosening.
- CI11 #795 merged 04:11 UTC; session archived.
- LOAD1 DONE (archived): #774 #781 #783 #785 #793 #794. Free: busy 4-room ≈465 GB-s/h → ~14 two-h nights ≈55 people/day busy; quiet room 38 GB-s/h → ~170 nights ≈700 people/day. Paid: busy room-h 0.65¢, quiet 0.06¢; 100 rooms/night ≈ $21/mo, 1000 ≈ $200/mo. CPU 2–10%, p50 10–40 ms. Ghost alarm: Planner decided leave as is (90 s). Check deploy run 45938489287 (#794+#795) green.
- THEME9 DONE (archived): #768 #770 #773 #779 #788 #786. Left: art placement (Design): Drive-In screen cut 1366, Cinema sconce, Night Express clock hidden 1920, 1001 Nights palm, Neon tubes; Sunset banding; game tile art. Hand tests T1–T5 (Matinee join-in readable + rail brown + warm dim; scene themes blurred in room; Ocean hover/aqua; Moonlit red; games hall What's new colour).
- ALT3 DONE (archived): #759 #763 #777 #787. Hand tests A1–A8 (ask → new tab; first steps 1·Start 2·Is this your film; side panel no 🎮, Show room; one voice; pause right after play syncs; reload room tab still follows; close film tab keeps room/voice; 10 min background still connected). Owner Qs: Q1 faces while watching (A PiP camera window / B cams in film tab / C keep); Q2 room tab empty frame (A big cameras / B film still / C text); Q3 ask before film (A once per room / B every time / C first time on this computer). Store screenshots need renewing. Proposed S2 one connection per person (later).
- QA26 DONE (archived): 13 fixes #762 #764 #766 #767 #769 #771 #775 #776 #780 #782 #789 #790 #791; doc #796 qa-sweep-27nov.md. Hand tests Q1–Q8 (in doc, Turkish). Planner decisions (technical/copy, owner not needed): Q1 host-reload noise → (a) server keeps seat+host ~10 s (card QA27a); Q2 end card → (a) "Up next: …" (QA27b); Q3 copy pass → (a) one small text PR (QA27c). Left: door card over 'Şimdi aç' laptop, TR search placeholder cut 1024.
- GL1 #797 Snack Bar TR 5px fix (counter pic shrinks <460 px); #792 Quiz-only layout (Last Heart part dropped).
- GL1 DONE (archived): #760 #765 #772 #778 merged; #792 Quiz phone + #797 Snack fix open (auto-merge). Hand tests G1–G6. Last Heart phone gap Q: Planner chose A (keep, Stub's spot). Later card: games-sweep iphoneSide/smallSide sizes stale (upright rule); Pixel 7 Duel revealed letters 0 px mini grid.
- 05:06 UTC wrap: tag v0.9.97.248 exists; main run for #796 FAILED (site: 'Phone held sideways' — known flake); #792 run in progress; #797 open. Need: green main → deploy → tag. All night sessions archived.
- OWNER PICKS 27 Nov 08:05: cameras while watching = floating PiP window; room-tab empty frame = keep text + line saying cameras are on (where); confirm = once per room; continue with small work (1–2 sessions). Sessions: ALT4 session_015Fyri4zsG5S7NdQAhq6UmH; QA27 session_015Fyri3dvecUvXJ33i4SFvt. Planner to do docs batch (STATUS/CARDS/archive, CLAUDE.md §7 extension rule → tab model, §8 extension description, §10 store not submitted + offscreen gone) + board update.
- 05:53 UTC: v0.9.97.249 LIVE (all night work through #792). #798 merged. #797 still open. New PRs: #799 #800 #802 (QA27), #801 (ALT4).
- ALT4 DONE #801 (v0.9.97.251): faces PiP from room tab, "📷 Put faces on top" in film tab top bar (Planner keeps A: top bar), room note, ask once per room (altNoAsk:<room>). Lab ext.facesPip. Hand tests F1–F6. Room JS 164 kB budget.
- QA27 DONE #799 (seat+host hold 10 s, SEAT_GRACE_MS, LEFT_CLOSE_CODE 4100; acting host handover now after 10 s), #800 (Up next), #802 (copy pass + TR placeholder). Left: door card over 'Şimdi aç' laptop; TR shortcuts card single-word wrap. Hand tests R1–R4. Both sessions archived. Fri NX3/Cloudflare/domain → Sat 28 Nov 12:30 trigger trig_01MtvYUmtKatPRoDi1iQ4SV9.

## Owner's decisions (23 Nov 2026)
- **Scope: a soft freeze.** Only the cards on the board and fixes; new ideas go to "Ideas waiting for the owner's pick".
- **0.9.98:** one evening of the hand tests above (🌙 group, ~18 on the board), then the bump. A closed beta comes later
  (the Planner proposes how).
- **Store submission:** after Wednesday 26 Nov, the Edge / Brave test (D 36) first (card STORE2).
- **Name: Seatlit** (owner, 23 Nov 2026 evening, after NAME3; built in NAME4). Sidelit is dropped (sidelit.com is a
  photographer's adult-flagged site, sidelit.app another company's app; `research/domain-name.md`, `research/name-2.md`). Kept: the repo name, the workers.dev address,
  storage keys. The domain purchase is decided **Fri 27 Nov**; the owner renames his KeePass folder to Seatlit the same day.
- **FILM1 / TMDB film details:** after 1.0 (ROADMAP Phase 2).
- **Podcast source removed** (UI6d, store text #726). **Five Frames:** no place names (GC2c). **Draw & Guess:** a guess
  in the other game language counts (GC2e).
- **NX3 (no-extension film sync):** a (keep as is) for now; b (Dailymotion) or c (creator hosts) decided **Fri 27 Nov**.
- **Cloudflare:** a paid plan is acceptable if it is needed.
- **Playback start countdown** stays 3 s. **A camera is never below 480×360** (CAM7).
- **Open questions stay open** until the owner answers (`CLAUDE.md` §4); the Planner asks again at every reply.
- **Game switch:** picking another table while mine is open asks first (GN2).
- **Branch `five-frames-categories`:** the owner deletes it himself, together with the next branch he deletes.
- **Cameras:** they open in a free window beside the video when the frame holds a video, game or stream; straight
  into the frame only when it is empty (CAM8).
- **Draw & Guess themes:** one theme or Mixed for now; several themes at once is not built (DG4).
- **AP1 pill wording by device:** "🔊 Click for sound" with a mouse, "🔊 Tap for sound" on touch.

## Local hand-test rounds 2 + 3 (30 Nov 2026, local session, reports processed by the Planner)
- PASS (board items removed): tab6, gl2a, gl3c, qz10a, gc2c, ui6e, msg1, gn1, src4c, nx5p, gl1, theme9, q3; privacy
  and terms content present (the owner's own read and a lawyer remain). About 25 PARTIALs trimmed on the board.
- FAIL already fixed by GL4 #827: Five Frames free window over "Join voice" / Together card at 1366 (qa25w, tg1); Quiz
  end card with the lobby showing (qz9). New FAIL → card QA3 (lane A): friend messages missing in YouTube
  fullscreen (t98-2). Portrait-tablet emulation (qa25t, room1t) and other game leftovers → card GL5; a real iPad
  check stays the owner's.
- Stay the owner's (tools cannot): extension film-tab overlay, mic / camera / screen, network switching, real phone /
  tablet, the muted autoplay start (ap1, fresh profile), file-video volume in fullscreen (ui6a), rail edge mode with a
  real mouse (rail2), Test Lab code items.

## Local hand-test round (30 Nov 2026, local session, report processed by the Planner)
- PASS: Classics picker 2×3, Quiz short score box + big jokers, Sea placing panel, Five Frames open without a jump,
  Reversi seat name, host reload (47), "Up next" (48), no-extension card (49), source picker (50), red kick (54, Neon),
  game switch question (25), no Podcast (31), seek sync (1, partial), tab model room tab stays (40, by the owner).
- FAIL → card GL4 (Game Studio): Quiz end card podium unreadable in Matinee and the lobby shows under the card (26);
  Five Frames free window covers Join voice (55); Five Frames keyboard jumps when its message line appears; Quiz
  answers break mid-word at 800 px; another player's Quiz pick shows before the reveal; mashing keys popped a table out.
  Shots: `docs/internal/design/games/qa-30nov/`.
- Planner calls: Settings → Font lists "device font" first, Seatlit second: fine (34 passes). Extension tests stay the
  owner's (Claude in Chrome cannot drive pages under our `chrome-extension://` overlay).
- Dailymotion (NX3): the owner's free account has no Players section, so no Player ID; b is out unless a paid account.
- Repo: a stray `http:/localhost:5300/video.webm/` folder broke Windows checkouts; removed and ignored.
- Owner's computer: `gh auth login` needed (its GitHub CLI token is invalid).

## Owner's decisions (24–27 Nov 2026)
- **Extension = the tab model** (27 Nov): the room stays in its tab; "Go to the film" asks once per room, then opens
  the film in a new tab with our overlay + side panel (no games there); one voice, owned by the room tab; faces float
  in a Document Picture-in-Picture window opened from the room tab; the room tab's empty frame keeps its text plus a
  line saying where the cameras are. The window mode (NX5), Alt 1 / Alt 2 builds and the old in-place overlay are
  deleted; `EXT_COMPAT` 2 tells old installs to update; the offscreen permission is gone. Review:
  `research/tab-model-review.md`. Later, only if rooms grow: S2 one connection per person.
- **Store:** not submitted, no rush (26–27 Nov); new screenshots and the Edge / Brave test first.
- **NX3:** b (Dailymotion) chosen on 26 Nov → the hand-sync window mode went (NX5); b vs c details on Sat 28 Nov.
- **Quiz conquest mode:** parked (27 Nov), rules not chosen (Ideas below).
- **Planner calls (technical, 27 Nov):** `MAX_UNJOINED` stays 30 (a join burst gets "busy" + retry); the ghost alarm
  stays 90 s; Last Heart's phone gap stays (Stub's spot); "📷 Put faces on top" stays in the film tab's top bar.

## Local hand-test round 5 (30 Nov 2026, live 0.9.97.263, processed by the Planner)
- PASS 5 (q2, neon2, qa4-phone, avatar129, radio) removed; 15 PARTIALs trimmed on the board. qa3 works ("In window",
  file video, reactions, saved title). gl4d / gc2a still failed on .263: fixed in GL6 (#846, .264) after the round.
  Findings → card QA5 (lane A). Owner question: the Balcony Snack Bar on a phone opens light, not in a night look.

## Local hand-test round 4 (30 Nov 2026, processed by the Planner)
- PASS 14 (gl4a–c, gl4e, gl4p, gl5p, qz9, gc2b, qz2b, ui6b, qa4, gw4, fw2-solo, lh4-phone) removed from the board;
  fr2 works end to end with a file video (the film-page part stays the owner's). FAIL: Esc after a Quiz answer still
  pops the table out (gl4d, gc2a) → GL6; Snack Bar / Five Frames over the chat on a portrait tablet only with mouse
  emulation (gl5t; a touch profile did not, real iPad decides). Findings → QA4 (lane A) and GL6.

<!-- Moved from STATUS.md by the Planner on 6 Dec 2026 (STATUS.md size limit). -->
## Owner's decisions (28 Nov 2026)
- **GL2 picks → card GL3:** Sea Battle lobby: a cleaner right panel (ship tray in the empty right area, a nicer score
  and "Play vs bot"); Classics picker: two rows of three big cards at 1920+; Quiz: the score box ends after the last
  name, the jokers go big into the bottom-right space with a short explanation, and every growing player list shows the
  top N then "…" and your own rank. **General rule: no big empty spaces in the UI.**
- **KeePass folder renamed to Seatlit** (done by the owner; `CLAUDE.md` §1 / §5 updated).

## Owner's decisions (30 Nov 2026)
- **FR2:** the end-of-film rating offer stays off for YouTube (films and file / film-page videos only).
- **NAME-a (30 Nov):** keep the name Seatlit with a plain sub-line ("Seatlit · watch together") wherever the name
  alone does not say what it does (store, link previews). Blind name tests (3 fresh assistants): warm and easy, but
  "seat" reads as ticket booking; Turkish readers think of the SEAT car brand and may say "se-at-lit". A local
  session researches alternatives that meet the same rules (report `docs/internal/inbox/<date>-name-ideas.md`);
  the domain is bought after that report.
- **Money (30 Nov):** running costs stay ≈ 0 $ until the store and real users; the main cost is the owner's AI plan
  (a development cost). Income order: GitHub Sponsors after the store and regular users, a supporter pack (cosmetic
  extras, never limiting the free product) from ≈ 1 000 monthly users; the TURN card waits for that. Tax (GVK 20/B,
  a financial advisor) and payment platforms usable from Turkey: research later, when the owner opens it.
- **Balcony Snack Bar on a phone:** stays light (no night look), 30 Nov.
- **Saved rooms keep their owner (HOST1):** the host key never moves for good in a saved room; acting host only.
- **Name:** the owner asks friends and tells the Planner himself when he decides (1 Dec: don't re-ask); leaning to Movimigo (`research/name-ideas-round1.md`, `name-ideas-international.md`, `name-ideas-migo.md`);
  the domain waits.
- **Loop and room settings (2 Dec):** anyone may use loop; "Everyone can use loop" is on by default and the host
  may turn it off; only important settings stay host-only (ROOM2).
- **Film-page rail (2 Dec):** stays as it is (no 📷 / 🎮; cameras and games live in the room tab, ALT2 / ALT3).
- **EXT-FS (2 Dec):** when a film site puts its bare video in full screen, the room's rail and chat stay visible (A).
- **Chat reactions (2 Dec, Planner):** the host's "Disable emojis" turns off flying emojis only, not reactions on
  messages; the owner may ask to change it.
- **P-LEGAL-B (1 Dec): no click-to-load gate** for TikTok / Twitch / Kick / SoundCloud players; the privacy page
  discloses them; one question for the lawyer.
- **R8-21 (1 Dec):** watchers keep seeing Sea Battle ships and Duel letters live (option B); the owner: a stranger
  joining the room is noticed anyway. The cheat risk is written in the games reference.
- **FR3 (1 Dec):** the film rating results card takes design A (verdict tiles).
- **Own camera mirrored (CAM11):** like Meet / Zoom, my own front-camera preview is a mirror; others see me unmirrored.
- **NX3: none.** No creator-host adapters (Bunny, Gumlet, Cloudflare Stream, Wistia) and no Dailymotion: the
  extension is enough; closed, not a 1.0 item.

## Local hand-test round 6 (1 Dec 2026, live 0.9.97.266, processed by the Planner)
- PASS 6 (gl4d, gc2a, qa4, t98-5, makehost, gfit1). FAIL ec1 (file video end: no end card, ghost pause) and partial
  failures (SoundCloud ghost seek, Sea Battle placing at 1000×680) → cards QA6 (lane A) and GL7 (Game Studio). The board
  was cleaned the same day: obsolete or superseded items dropped, tablet checks merged into one item.

## Task queue lines retired on 14 Dec 2026 (local move, LOCAL1)
One handoff per lane or role; each session updates only its own lines and deletes them when done.
- [ ] Planner: owner's open questions, asked again at every reply: the Seatlit domain (+ handles), the Cloudflare card
  for the TURN relay (NX3 closed 30 Nov: none).
- [ ] Planner: 2 Dec work all live (0.9.97.286: LAB2, EXT-REVIEW, CAM14, ROOM2, CHAT1, EXT-FIX2, EXT-FS, CI13, QA7, GL9); no session running; next: the owner's hand tests on the board, then Proposed EXT-SHADOW, EXT-FIND, GL10, CI14; the owner names the product himself. Planner handoff 10 written 2 Dec (`planner-handoff.md`).

## Owner's decisions of 6 and 7 Dec 2026 (moved verbatim from `STATUS.md` on 15 Dec 2026, card NIGHT1)

### Owner's decisions (6 Dec 2026)
- **Music lists into the room (MUS1 → MUS2, MUS3, MUS5), before 1.0** (owner: paste a link, the list is pulled in and
  queued by itself; the method is the Planner's call): a pasted song list, a YouTube Music link, or a screenshot of any
  app's list (Spotify, Apple Music, Deezer) fills the queue; each song is found on YouTube one song ahead, with a shared
  match cache and a per-room daily cap until YTQ1 raises the quota. Spotify / Apple Music / Deezer links can't be read
  (Spotify's Feb 2026 API rules, scraping forbidden; Deezer's developer terms of 27 Oct 2026, so MUS4 is dropped):
  their link shows a card that offers the screenshot route. No scraping, no Spotify playback. The reader and the
  matching run only on the person's action; safe search, queue lock, 50-song cap, no image leaves the device. Note:
  `docs/internal/research/music-playlists.md`.

### Owner's decisions (7 Dec 2026)
- **A new video while a table is in the frame:** the table keeps the frame and the new video plays docked beside it
  (current behaviour, QUIET-START / DOCK2 / GW-BIG; no card).
- **An iPhone stream filled with ⛶:** kept as is (iOS has no element full screen): a new video still takes the frame
  and the stream goes to its small window (no card).


## Task queue line moved out on 17 Dec 2026 (NIGHT2 wrap-up, STATUS.md over 30 KB)
- [x] Local move (LOCAL1, 14 Dec 2026): done; the main local session runs on the owner's Windows PC (Node 26, npm 11:
  esbuild / workerd install scripts run once by hand, see the night report). The cloud Planner's daily check runs again
  (owner, 15 Dec: "no need to stop it"), read-only: it never deletes inbox notes or edits STATUS / CARDS / handoff.

<!-- Moved from STATUS.md on 18 Dec 2026 (superseded: the name is Moviemigo). -->
## Owner's decisions (14 Dec 2026)
- **Name, for now: Screen Tonight** (10 people, 30 votes: Screen Tonight 4; Screen Hang, Lumisofa, Vidimigo 3 each;
  "Screen …" family 14, "-migo" family 11, Moviemigo 2). Not final: card NAME5 checks it in depth first (known so far:
  `.com` free; two social handles taken; a close "StreamTonight" iOS app). The 10th voter's "3, 14, maybe 11" came
  from the ranking list like everyone else's (Screen Tonight, Seatlit, Moviemigo; owner, 15 Dec 2026): closed.
- **Work moves to local sessions** (LOCAL1): CLAUDE.md §4 / §10 rewritten, project skills `resume` and `wrap-up`.


## Owner's decisions (15 Dec 2026, the night picks)
- **Cinema mode:** the top-edge peek brings the link row (⠿, the link box) under the top bar. **Fonts:** the site's own
  font is first in the list and called "Default" / "Varsayılan", never the product's name (the name changes).
  **Chat:** a playlist / several links are one line that counts up ("Alex queued 16 videos"). **Ads:** clips under 60 s
  still count as ads (kept). All in PR `claude/night-picks`.
- **Cloud:** the cloud Planner session stays (not archived, for now and then); its daily check
  `trig_01YZe3WWdVSZWtzGr8GNwPNM` runs again (owner, 15 Dec: "no need to stop it"), rewritten read-only: it reads the
  inbox, PRs and main's runs, keeps the board, and never deletes inbox notes or edits STATUS / CARDS / handoff.

# Planner handoff: the states of 14, 15 and 17 Dec 2026 (moved verbatim from `planner-handoff.md` on 24 Dec 2026)

## State on 17 Dec 2026 (night run NIGHT2, local main session)

**The night (card NIGHT2):** every board item tried in five lanes plus Android 16 (emulator), Firefox, WebKit, Edge,
Brave and Opera (installed tonight). Report `docs/internal/qa/night-17dec.md`. Fixes #1023–#1032 (+ #1033, a check
#1027 added that turned main's e2e red in Turkish). The owner's board (Artifact) is updated: passed items moved to the
"🤖 Claude denedi" group, notes on the rest, five decisions asked:
1. "Boş kalan oda: herkes çıkınca oda videoyu bitirmiyor, durduğu yerde bekletiyor; dönünce '▶ Devam et' çıkıyor.
   Böyle kalsın mı, yoksa video süresi dolunca sıradakine mi geçsin?" (keep (recommended) / move to the next).
2. "Dik tablette yan oyunlar … nereye açılsın?" (over the Queue / People column (recommended) / keep over the chat).
3. "Telefonda Beş Kare: kelime seçici 🔥'ün altında kendi satırında. Böyle kalsın mı?" (keep (recommended) / beside 🔥).
4. "Telefonda arkadaşların sesini kısıp açan 🔊 yok. Eklensin mi?" (no need (recommended) / add).
5. "Telefonda Balkon temasında Büfe açık renkli. Uygun mu?" (fine (recommended) / the night look).

**Name:** the finalist vote is open (STATUS "Name finalists"); nothing is bought before it ends.
**Day follow-up (17 Dec):** Twitch never started in the room: Twitch refuses to play while anything covers its frame;
fixed in #1037 (layers kept off the frame, its own pauses stay local). Android emulator checks t98-cam, cam9e, cam7,
vc6 passed on live. Report section "Follow-up on 17 Dec". **Next:** the owner's answers; check Twitch on live after
#1037 (two people, VOD 2960555530); Kick live and a real TikTok link; fc1 as a card; the Opera film-tab relay (after
the store); the room-idle candidate fix only if the owner sees it again.

## State on 15 Dec 2026 (night run NIGHT1, local main session)

**Name (18 Dec update):** Moviemigo, final; NAME6 renamed the product; the owner buys `moviemigo.com` and submits to
the store soon (task queue). **The night (card NIGHT1):** PRs #1008–#1014, report
`docs/internal/qa/night-15dec.md`, inbox note `inbox/2026-12-15-night1.md`. The extension was the focus (owner: "the most
important part, check every failure case"): every embed harness passes on Windows (Chromium, Edge, Brave); new
`real-sites.mjs` (legal demo players + local page shapes, the local ones in CI). Fixed: web-component players
(archive.org), blob frames, closed shadow roots (card EXT-FIND done), "film page didn't open" for a site that is down,
an HTTP-error page (404) says so, Brave's camera window, extension FAQ. CI's `game-windows` jump (Snack Bar, Linux
only) was reproduced under Linux Chromium in WSL (`scratchpad` script; see the report) and fixed.

**All six answered the same morning (owner, 15 Dec; `STATUS.md` "Owner's decisions (15 Dec 2026)"):** 1 link row in
the peek, 2 the default font first, named "Default" (not the product's name), 3 one counting line, 4 keep 60 s, 5 the
ranking list (closed), 6 the cloud Planner stays for now and then; its daily check runs again, read-only (owner, 15 Dec). Built in PR
`claude/night-picks`. The questions as asked:
1. "Sinema modunda ⠿ Kaynaklar düğmesine ulaşılamıyor: üst kenar şeridi bağlantı satırını da göstersin mi, yoksa bu adım
   kalksın mı?" (options: show the link row in the top-edge peek (recommended) / drop the step).
2. "Yazı tipi listesinde Moviemigo en üstte mi olsun?" (Moviemigo first (recommended) / keep "my device's font" first).
3. "YouTube Music listesi 16 sohbet satırı yerine tek satır '16 şarkı eklendi' mi yazsın?" (one line (recommended) / keep).
4. "60 saniyeden kısa videolar reklam sayılıyor; böyle kalsın mı?" (keep (recommended) / lower to 30 s).
5. "10. oyu verenin '3, 14, belki 11' sayıları sıralama listesinden mi okundu?" (yes / no, the 22-name list).
6. "Buluttaki günlük kontrol (trig_01YZe3WWdVSZWtzGr8GNwPNM) dursun mu?" (stop it and archive the cloud Planner
   (recommended) / keep).

**Live:** 0.9.97.310 (#1009 / #1012 / #1013 / #1014 deploying as the next number at the end of the night). Open PRs: #1017
(this docs PR, auto-merge), Dependabot ones and #43 / #970 (old). Background: nothing.

**Next (Planner's call):** EXT-SHADOW (overlay in a closed shadow root), GL10, CI14; the tablet first-tip overlap (low);
NAME6 after the owner's week of asking about the name.

## State on 14 Dec 2026 (handoff 11: cloud → local; cloud Planner session_015Fyri4EGtFotG8TasGTBoP)

**From now on the owner works locally** (CLAUDE.md §4): one main session wears every hat; start with the `resume`
skill, end with `wrap-up`. Speak Turkish to the owner, plain, no flattery; ask with clickable choices and plain text;
re-ask an open question at every reply.

**Live:** v0.9.97.308. No other session running. Open PRs: only old Dependabot ones and #43 (old name-ideas branch).

**Done since handoff 10 (all in `archive/cards-done.md`):** music lists (MUS2, MUS3, MUS5, MUS6, YT-SONG30), Sources
picker in the middle (SRC-DOCK), the video docked beside games (DOCK2, DOCK-FIX), tables only big (GW-EVAL, GW-BIG),
ROOM-IDLE, VIDEO-LEAVE, QUIET-START, STREAM-CARD, CAM-FILM, RAIL-ALWAYS, MUS-UI, JS1 (room JS 148 kB), ROOM-POLISH,
SNACK-CI, CAM-TABS (call window on every tab switch, one toggle in ⋯), STORE5, GL11.

**Open with the owner:**
- Name: Moviemigo (owner, 18 Dec), renamed by NAME6. Then the "day of the name" order in
  `docs/internal/youtube-audit/README.md`: buy the domain, move, YTQ1 submission, store submission.
- Not yet confirmed: the 10th voter's numbers "3, 14, maybe 11" were read from the ranking list (Screen Tonight,
  Moviemigo, Moviemigo), not the 22-name list (Sofaduet, Movie With You, Screen With Us). Ask once more.
- His to-dos (`STATUS.md`): the board's hand tests ("6 Aralık" and "12 Aralık" groups; CAM-TABS needs a friend and
  Chrome), `WIPE_TOKEN`, Cloudflare / Google Cloud checks, legal reading before the store.

**The cloud Planner stays (owner, 14 Dec 2026: "stay online too"):** session_015Fyri4EGtFotG8TasGTBoP and its daily
check `trig_01YZe3WWdVSZWtzGr8GNwPNM` keep running. The local main session leads; the cloud one pulls `main` before
every answer, and the two never edit `STATUS.md`, `CARDS.md` or this file at the same time (the one that starts first
says so in the chat; the other waits or works on a different file).

**Next work after NAME5 (Planner's call):** Proposed `EXT-SHADOW`, `EXT-FIND`, `GL10`, `CI14`; the "Ideas waiting"
leftovers in `STATUS.md` (7 and 13 Dec first looks). The board Artifact: https://claude.ai/artifact/NWZG7GLH4JzAnZt1rNgrJo
(newest group "🆕 Önce bunlar: 12 Aralık işleri"); if a local session can't edit it, add hand tests to `STATUS.md`
"Owner's hand tests" and tell the owner.

## Owner's decisions (16 Dec 2026; moved here 25 Dec 2026)
- **Name finalists (closed 18 Dec: Moviemigo, above):** Movimigo / Moviemigo, Seatlit, Screen Tonight, Screen Hang; every other name is out (Lumisofa
  and Moviemates removed 17 Dec). Finalist votes so far (two friend groups + 5 more, 17 Dec): Movimigo / Moviemigo 9,
  Seatlit 7, Screen Tonight 6, Screen Hang 1. All four checked one by one:
  `research/name-finalists.md` (17 Dec; Seatlit cleanest, Movimigo / Moviemigo usable, Screen Tonight risky). Screen Tonight stays the working name until he closes the poll. Buy no domain or handle
  (planned Fri 18 Dec) before that; if Movimigo / Moviemigo wins, a NAME5-style check comes first (known:
  Instagram "movimigo" taken, a "Cinemigos" app, no trademark search yet; `research/name-ideas-migo.md`).

## Owner's decisions (20 Dec 2026)
- **No move to React for now** (asked whether React is better long-term): the site stays plain TypeScript; the
  framework-free `packages/shared` is what a phone app reuses; React Native is a candidate for that app after 1.0.

## Owner's decisions (18 Dec 2026)
- **Name: Moviemigo**, final (closed the finalist vote, `archive/status-history.md`). Kept on purpose as before: the live address, the repo
  name, storage keys, `swm` prefixes, the extension id, the font id `sidelit`.
