# Feature reference (how things work)

Purpose: every technical fact about how Moviemigo works: files, protocol messages, constants, storage keys, invariants
and the tests that cover them. The bullets below are the "Architecture principles (do not break!)" section of
`CLAUDE.md` as it stood on `main` at 0.9.97.92, moved here **verbatim** by card DOCS1 (9 Nov 2026). `CLAUDE.md` keeps
only the rules and a one-line pointer per invariant.

**One file for now.** It is split into area files (`docs/internal/architecture/<area>.md`: sync engine, rooms and
protocol, chat and reactions, networking, shell and extension, players, room UI, phone / tablet / TV, voice / camera /
stream, sound, tables, side games, Test Lab, security, CI and release) as each area is touched; the split, the
contradictions below and the glossary are resolved inside each area file then. Plan: `docs/internal/OPTIMIZATION.md`,
mapping: `docs/internal/docs-sprawl.md` §2.2.

**Rule:** a developer who changes a feature updates its section here (or its area file once split) in the same PR.
Release notes go to `CHANGELOG.md`, never here as "since 0.9.x" narration.

**Not yet here:** some facts lived only in the old `CLAUDE.md` "Live:" line (Last Heart / poker, `GameSocket`,
`ghost.ts` / `GHOST_MS`, `room.css`, `i18n-tr.ts` / `loadLang`, the uptime cron, `zoomRange`,
`STATS_SAVE_MS`, `FEED_MAX_ITEMS`, `SEEK_STEP`, `.yt-notices-shorts`, `resultCard` / `showPointsResult`, `tableHowTo`,
`gameHint`, `overYoutube` / `clearOfChat`, `SIDE_TOP`, `markHit`, `tvOn`, `quiesce`, `aimAt`, `setGameLive`,
`introOver` / `removedHere` / `swm-joined`, `sendBans` …; full list: `docs/internal/docs-sprawl.md` §1.3). Until they
are mined into area files, read them in `docs/internal/archive/claude-md-history.md` (the "Live:" paragraph, newest
release first).

## Contents

Each entry is a top-level bullet below; search for `- **<title>`.

1. The server is the single source of truth
2. Sync engine
3. Everyone ready
4. Protocol
5. Shorts view
6. YouTube search
7. TikTok
8. Vimeo
9. Podcasts (removed, UI6d)
10. Media kinds
11. Extension rules
12. Security
13. Shell
14. Resilience to ads
15. Manual video pick
16. Rate lock in the extension
17. The extension does not run on our site
18. Kicks and the same browser
19. Shared settings
20. Knock, "Ask before letting people in"
21. Handing the host role on
22. Host handover
23. Sleep resilience
24. HTTP fallback for networks without WebSockets
25. Networks that cannot connect
26. Site
27. First-time path
28. Ghost connections
    - Free plan quota guards (QUOTA1a: free keepalive, limits, measuring; QUOTA2: the HTTP fallback; ERR1: errors)
29. Avatars
30. Intro sound
31. Player controls
32. Phones
33. Phone room as an app screen
34. Room chunk
35. Accessibility
36. Tablets
37. TV version
38. Sound effects
39. Message position
40. Back from the film to the room
41. Outdated extension notice
42. Dead extension bridge
43. Pins
44. Custom emojis
45. Reaction display
46. Hint bubbles
47. No sync when alone
48. Voice chat
49. PlayWithMe
50. Solo side games
51. 🐞 Test Lab
52. Move to another device
53. Browser blocks direct connections
54. Video chat
55. Cameras on phones
56. Streaming / screen share
57. PWA
58. "Back to the room" notice
59. Keyboard
60. Host modes
61. Voting
62. Scheduled start / "Film saati"
63. Sync test
64. Feedback
65. The site's address
66. Saved rooms
67. Session recap
68. Simpler room
69. Tabs
70. Room UI 0.9.80
71. Who-paused notice
72. Room layout "Cinema Rail"
73. Home page
74. Bigger room on a computer
75. One remote
76. Invite window
77. Hide the side panel
78. Private messages
79. Chat images and links
80. Rooms are independent
81. Room actions in chat
82. Disable emojis
83. Emoji bar
84. Rate
85. Default language is English
86. Avatar choice
87. Avatar lists have no pages
88. CI
89. Scene top space and sides
90. Video events in the extension
91. Save the room
92. Queue

## Known stale or contradicting statements

The bullets were written release by release, so some older sentences are still worded as current although a later
bullet changed the behaviour. Trust the later bullet (and the code). From `docs/internal/docs-sprawl.md` §1.5:

1. **Toolbar under the video:** "Player controls" ("In the window our buttons are the toolbar under the video"), "Hide
   the side panel" ("⇥ in the toolbar under the video"), "PlayWithMe" ("🎮 (`#game-btn`) in the toolbar under the video
   → menu (XOX, Dört Taş, Çiz-Bil, Bilgi yarışması)") and "Room UI 0.9.80" ("Under the video … labelled buttons") are
   superseded on computers by "One remote" (0.9.92.8) and "one rail everywhere" (0.9.93.9); the menu is now the games
   gallery with Classics.
2. **Games open in the video's place** ("PlayWithMe", "Tablets") vs CL2: every room game opens in the free mini window
   by default.
3. **Phones turn sideways → fullscreen** ("Phones (0.9.91.2)") vs "One remote / Phones (0.9.92.8)": turning sideways
   no longer opens fullscreen by itself.
4. **Settings dialog on phones:** "sections are horizontal at the top" vs "Settings is a full page on a phone".
5. **Avatars:** "Avatar lists have no pages: … the grid scrolls" and "Avatar choice … In the extension a panel covering
   the whole window" (the extension has no UI) vs R27 "no tabs, one grid"; the Avatars bullet still explains the parody
   pipeline (`avatars-2/full`, "Parodies only hint at a style") after R20 removed 32 of the 33 parodies.
6. **Room width:** "Scene top space: Room content is centered, at most 1280 px" vs "Bigger room: `main` has no 1280 px
   cap"; "Cinema Rail: the right rail (320 px)" vs `--side-w` `clamp(300px, 21vw, 400px)`.
7. **Emoji bar:** "custom emoji pages via ▲▼ (fullscreen and Shorts)" vs Shorts uses the tray since 0.9.91.7.
8. **Side games gallery:** "Window Garden and Five Frames as 'Soon' until built" (both are built).
9. **Debug panel:** `ui/debug-panel.ts` (card 12) no longer exists; it is the Test Lab (`ui/test-lab.ts`).
10. **CI bullet (resolved by card GH1, 30 Nov 2026):** its opening now lists today's jobs; the QA1 timings table
    (`lab-sweep` as a job) is history from before CI3.
11. **Message position:** "In the extension's room view messages are in the chat panel" vs the later fullscreen /
    film-page messages (R21 / R25); "Message position (0.9.90.1 …)" describes the `#fs-chat` flow that only applies to
    the sync test now.
12. **Five Frames** says "green / gold / grey" and then "were green / gold / grey until the IP audit" in the same
    paragraph (now: solid / dashed / faded frames, no fills).
13. **Pinned numbers** (harness check counts such as "39 checks", "71 checks", "embed 115"; chunk sizes) drift every
    release; the script output is the truth.
14. **Turkish UI labels used as names** ("Oturma odası", "🎲 Keşfet", "✨ Bunun gibi", "Sese katıl", "Filme git",
    "🏠 Odaya dön", "👁 Sayfayı göster", "Herkesi bana eşitle", "Ekranım", "Oda kuralları", "Tamam", "Film saati" …):
    the English label is primary now (`i18n.ts` is English, `I18nKey`); the area files will name the English label +
    i18n key.
15. **Lane tags** inside bullets ("Room chunk (card SZ, lane B)", "Test Lab (lane B leads)") are history: lanes and
    who owns what are in `CLAUDE.md` "Roles".
16. "**PlayWithMe**" is a retired name for the room games (tables); "ghost" means three different timeouts (stale room
    connection 150 s, silent game connection `GHOST_MS` 90 s, lingering camera tile 12 s); see the glossary in
    `CLAUDE.md`.

## Reference

- **The server is the single source of truth.** `PlaybackState { item, paused, position, rate, updatedAt }`;
  position = `position + (serverTime − updatedAt) × rate`. Clients estimate server time with `ServerClock` (in the
  extension the background sends `offset` → `OffsetClock`).
- **Sync engine (`sync-engine.ts`):**
  **Tab-model review S1:** for `LOCAL_HOLD_MS` (2 s) after a change of mine, `receive` ignores a room state of the same item older than that change (`updatedAt` < my `at`): a late echo of my earlier seek no longer makes the engine think the room is paused and drop the pause I press just after a play. Test: `sync-engine.test.ts` "tab-model review S1".
  - Every command to the player goes through `command()`; expected events are counted. Within the window (1 s) only
    **expected** events are swallowed; every unexpected event comes from the user.
  - `enforce()` only commands what is really different (an unchanged message opens no window).
  - **CI15:** `enforce()` leaves a playing room alone (no seek, no play) until the server's clock is known
    (`clock.synced`); before the first sample a local clock days off would seek past the end and end the room for
    everyone. The tick asks again every `TICK_MS` while the room plays and the player does not, so ROOM-IDLE's past-end
    check still sees a fresh player that never started.
  - Pause: sent **immediately** on a normal `<video>`; only for `seekNoise` players (YouTube) we wait 300 ms, and a
    message arriving during that wait does not restart playback.
  - Seeks are detected from unexpected jumps in time (YouTube has no seek event).
  - Drift: >1 s → jump (3 s cooldown); smaller → close it with ±5% rate on `fineRate` players, and with a tried step on
    YouTube (card SYNC2, below).
  - Play retry at most once every 3 s (so we don't fight the user during loading/ads).
  - If you change it, add a scenario to `sync-engine.test.ts` (fake clock + fake player).
  - **"3-2-1, together" (0.9.93.2):** a playing state whose `updatedAt` lies in the future is a held start: the engine
    treats it as paused at `position` (`current()`, `holdLeft()`), reports no stall, and a timer enforces the play at
    `updatedAt`; everyone starts at the same server moment (measured 5 ms apart in the harness). The server sets it in
    `RoomObject.countdown`: the first time an item starts playing from ≤ 1 s with ≥ 2 people (by browser, no TVs),
    `COUNTDOWN_MS` (3 s) ahead; not for Shorts / TikTok / film pages / the sync test (`countdownMedia`), a resumed saved
    video, or with `settings.countdown === false` (Room rules, host); once per item (`counted`, storage). The page shows
    the seconds over the video (`showCountdown`, `.countdown`), counted only on the server's time (`clock.synced`): the
    first state comes before the first `pong`, and on a computer whose clock ran ahead no numbers came, on one that ran
    behind "…" flashed over a running video (date sweep, 28 Dec 2026); `pong` looks again (`countAlong`, harness
    `room-idle` with a clock an hour off either way). A user's play during the hold starts the room at once.
    A Short (`isShortMedia`: YouTube Short or TikTok) gets no countdown but a silent lead-in instead (card SH1 (2)):
    the server holds it at 0:00 for at most `SHORT_LEAD_MS` (1.5 s, alone too). Each viewer's engine, when it
    attaches a player during the lead-in (loaded, holding at 0:00; since card VS1 a YouTube player first primes, see "Fast
    start"), sends `{t:'ready', primed: itemId}`; once every
    joined non-TV viewer is primed the server moves the start to `SHORT_START_MARGIN_MS` (250 ms) from now (`primed`,
    memory-only `lead`) and broadcasts it as a SYSTEM `play`. `showCountdown` draws nothing for a Short (nothing of
    ours over the YouTube player). e2e `shorts-start.mjs` measures swipe → start: both primed at once ≈ 0.3 s, one
    primed after 0.8 s ≈ 1.1 s, one never primed = the 1.5 s cap. Each tab records where a Short's player started
    moving (`measureSwitch` → `shortStart`, seconds, always on for Shorts; the ⏱ badge stays behind `?measure=1`):
    Test Lab `shorts.state` → `start` (0 = from its very start, null = not started yet).
  **Card QA5 (4), 30 Nov 2026: a seek the player takes late.** SoundCloud's widget answered our own `seekTo` late: its position stayed where it was (or a stale `playProgress` reported the old place once more) for over the 1 s settle window, then landed on our target, and `jumpedSince` took the landing for the person's own seek ("Sam seeked to 0:07" in the chat, nobody touched anything). `seekTo` remembers `ownSeek` (`from`, `to`, `wall`); for `LATE_SEEK_MS` (5 s) a jump that lands on `to` (or back on `from`), plus the time the player could have run since, is not a seek of mine (counted in `syncStats().lateSeeks`, the Test Lab's 📊 Status line "My seeks the player took late (not sent)"). A real jump elsewhere is still sent. Scenarios: `sync-engine.test.ts` "a player that takes our own seek late (SoundCloud)".
  **Card QA6 (2), 1 Dec 2026: a player that flaps while it settles.** QA5's late-seek window was not enough: after a track opens (and after our seek / play / pause) SoundCloud's widget also says "pause", "play" and reports old positions by itself for a few seconds ("Alperen seeked to 0:20", "paused", "Sam pressed play" with nobody touching it). `PlayerAdapter.settleMs` (SoundCloud: `SETTLE_MS` 6 s): from `attach` and from each of the engine's own seeks (not its play / pause: a quick move of the person's right after someone else's must still go out, e2e `players` harness) until `noiseUntil` the engine keeps to itself the player's jumps that land within `SETTLE_NEAR_SECONDS` (5 s) of the room's position (a jump far away, to 2:00, is still the person's), and holds a play / pause for `SETTLE_CONFIRM_MS` (1.5 s, on `pauseTimer`, so the tick does not correct it meanwhile): it is sent only if the player still differs from the room then (a person's own move holds; the widget's flap, a pause and a play back, does not) and counts what it kept in `syncStats().settleNoise`; after it settles everything is sent at once as before. Test Lab 📊 Status "My seeks the player took late · its own noise (not sent)". Scenarios: `sync-engine.test.ts` "a player that flaps while it settles (SoundCloud, QA6)".
  **Card SYNC2, 24 Dec 2026: YouTube in step to about a tenth of a second.** YouTube is not `fineRate` (its list of
  speeds has steps of 0.25), so a gap under `DRIFT_SEEK_SECONDS` stayed for the whole video: 0.13-0.57 s for a late guest
  or after a jump. The real player takes finer speeds. Measured on the embed (muted headless Chromium 153 and Chrome 159
  on Windows; two videos from 0.9 to 1.1, a Short and two live streams at 1.05 and 0.95; YouTube documents none of it):
  - A speed is rounded **down** to 0.05: 1.01-1.04 → 1 (no event at all), 1.05-1.09 → 1.05, 0.96-0.99 → 0.95,
    0.92 → 0.9. The picture really runs at that speed (0.9499, 1.0500), pitch kept (`preservesPitch`).
  - `getPlaybackRate()` and `onPlaybackRateChange` tell the new speed 2-3 ms after the call. `getCurrentTime()` is within
    5 ms of the `<video>` inside.
  - Leaving speed 1 loses 22-28 ms once, coming back 3 ms; no buffering, no held frame, no hole in the sound.
  - The speed stays for the next video in the same player (`cueVideoById`), not for another player or after a reload,
    and nothing is stored. YouTube's own menu shows "Speed 1.05x" during a step.
  - Shorts are the same. Live streams take it too, but have nothing ahead to hurry to. **Adverts were never shown in
    these tests**, and phones were not measured.

  What the engine does (`stepTowards`): a player that says `mayNudge()` (the site's `players/youtube.ts`, the app's
  `bridge.ts`; true only while playing and not live) is asked for ±5 % when the gap is over `STEP_START_SECONDS` (0.06)
  and the video has run evenly for `STEP_STEADY_MS`; at `STEP_STOP_SECONDS` (0.015) it goes back to 1. A tick closes
  25 ms, so it lands within 0.015 s, four times nearer than where the next step begins: it does not hunt.
  - **Read back:** a player that is at any other speed after `STEP_ANSWER_MS`, rounds to 0.75 / 1.25, or is not there
    after `STEP_MAX_MS`, is not asked again (`stepRefusedBy`); its small gaps stay, as before the card.
  - **A step ends at once** when the video stops running evenly (buffering, an advert, a jump, ticks more than
    `STEP_TICK_MAX_MS` apart), on a pause, a seek, another room speed, or when the engine lets go of the player (`cutStep`,
    `seekTo`, `detach`); the next one waits `STEP_REST_MS`. Never on a TV (`relaxed`) or in a room at another speed than 1.
  - **The room never hears of it:** a step's `ratechange` is told from a person's by the speed itself (`answersStep`), not
    by the `expected` count, because a refused step brings no event. `command('step')` therefore opens no window. A
    speed a person picks during a step goes to the room as always.
  - **A late answer (28 Dec 2026):** on a slow phone the answer to a step came after the engine had let go of the player
    and taken it again (`detach`, `attach`); the step was forgotten by then, and 1.05 became the speed of the room. A
    step now belongs to its player and is remembered until that player answers or another one comes.
  - Everybody aims at the room's clock, not at each other. After a jump all players are late by their own loading time and
    all speed up, so two of them come together only once the quicker one has arrived.
  Test Lab: 🎬 `video.drift` with `-0.4` on a YouTube video, 📊 Status "Small speed steps on YouTube". Scenarios:
  `sync-engine.test.ts` "card SYNC2", `youtube-player.test.ts`, the app's `bridge.test.ts`. The stand-in player
  (`fake-youtube.cjs`) rounds the same way. Real YouTube in headless Chromium stops with error 5 about 43 s after the
  start (also without any speed change), so long runs need the stand-in or a person's browser.
  **Card SYNC3, 24 Dec 2026: a pause pressed right after someone else's jump.** After our own seek the engine takes a
  `seekNoise` player's first play and first pause of the next second for the player's own. A person's press in that second
  went with it: the video played on, for them and the room. Now the browser is asked (`PlayerAdapter.pressed`,
  `navigator.userActivation`: a press inside YouTube's frame counts for the page around it, measured with mouse and
  keys; `pauseVideo()` does not). A play / pause the room does not have counts when nobody had pressed anything at our
  seek (`calmSeek`) and somebody has now; it then takes the usual way (`PAUSE_DEBOUNCE_MS`, so dragging the bar is
  still no pause).
  - **Everything else stays noise**, on purpose: a false pause stops the whole room. So a person who had pressed
    something in the last seconds before the jump (Chrome remembers a press for about 5 s) still has to press again,
    and so does everyone in a browser without `userActivation` and in the app (its `bridge.ts` tells no presses yet).
  - Measured on the real embed: about 25 jumps while playing brought "buffering" and "playing", never "paused". Adverts and
    jumps far past the loaded part could not be measured (headless YouTube stops loading).
  - Two headless browsers, real YouTube, a real click on Sam's player 0.6 and 0.85 s after Alex's jump: before, both
    played on; now both stop. Five jumps with nobody pressing: nobody stops. At 0.35 s YouTube itself ignored the click.
  Scenarios: `sync-engine.test.ts` "card SYNC3". No Test Lab command: one run by script counts as a press.
  **Card SYNC4, 26 Dec 2026: play / pause from our own controls** (the button, a click on the picture, K / Space, the TV's
  remote) goes through `SyncEngine.requestPlay(play)`; the page's `press` tells the player itself only while no player is
  attached. YouTube says "not paused" from our `playVideo()` on but reports "playing" only when it moves, so in a paused
  room the tick paused the loading video again and the press was lost. Now a press waits up to `PLAY_PRESS_MS` (15 s) for its
  answer: until then the tick and `enforce()` leave the video loading, and the play that comes is the person's, whatever
  else is expected or settling. The room hears it when the video really starts, as with YouTube's own button. The press is
  over when the room plays by then, another video comes, the browser refuses, or the person presses pause. A pause gets
  the same for one second: pressed right after an own ← / → it was taken for the jump's noise.
  - Real YouTube (headless Chrome, Sam joins a paused room and presses K once): 10 of 10 presses counted, before 2 of 5.
  - Scenarios: `sync-engine.test.ts` "card SYNC4"; harness `keys` "a slow line". Test Lab: `keys.map` shows paused / time.
  **Card SYNC5, 27 Dec 2026: joining a paused room starts it for nobody.** YouTube starts a video that has never played when it is told to jump (its
  documents say so; measured 0.65 s after `seekTo`). The engine put a new guest at the room's place with a jump, and that "playing" came after its one
  second for own commands: taken for a press, it started the room for everyone. Now, while the room is paused, the engine, the seek bar and the pins ask
  `PlayerAdapter.place(seconds)` first. YouTube's (`players/youtube.ts`) cues the video there (`cueVideoById` with `startSeconds`): it stands still, makes
  no noise, and whatever plays afterwards was pressed by somebody. It says false once the video has played or is about to; then it is a jump as before.
  A playing room is joined as before (jump + play). Other players never start on a jump and have no `place`.
  - **`standsAt`:** YouTube tells the new place late and says 0 for about 160 ms when a cued video is told to play. Until it plays, `getTime()` therefore
    gives the place it was put at; without that the 0 would look like somebody's jump to the start.
  - Pressed on YouTube's button before its player was ready (it loads although we never told it to): it starts, from the room's place.
  - The cost: a guest's video is not loaded ahead any more (that was a side effect of the wrong start), so it starts about half a second after the room
    does, like one that joins a room paused at 0:00.
  - Real YouTube (headless Chrome): of 18 guests who only watched a paused room none started it (before: 3 of 3 did); a click on YouTube's own button counts from 0.3 s after its
    frame appears (before: from about 1.2 s).
  - Scenarios: `youtube-player.test.ts` "card SYNC5"; harness `keys` (two guests, a pinned moment, one press). Test Lab: `keys.map`.
- **The muted start when the browser refuses sound (card AP1, 23 Nov 2026; owner: "why doesn't it start by itself,
  does he really have to press?"):** browsers let a page play with sound only once the person has clicked, tapped or
  pressed a key in it (Chrome's autoplay policy; a muted video is always allowed). Before this card every refusal
  stopped that person's video behind the "Start watching" card, which the owner met too often on live.
  **Measured** (real Chromium with `--autoplay-policy=document-user-activation-required`,
  `scripts/harness/autoplay/run.cjs`): a fresh invite link never needs it (the name step's "Join" is the gesture, so
  the video starts with sound); a **reload in the same tab** (the name step is skipped, `in:<room>`), the room opened
  from a saved room, a tab the person left open and came back to, and the extension's `#back` are the cases that have
  no gesture. The refusal belongs to the browser, not the player: every kind can meet it (file / HLS and the muted
  fallback are checked in CI; iframe players — YouTube, Vimeo, Twitch, TikTok, SoundCloud — get the page's gesture
  delegated through `allow="autoplay"`, and the Test Lab's pretend rule covers their engine path).
  **What happens now:** `SyncEngine` option `mutedFallback` (the site; the extension keeps the old behaviour, the film
  page's own video is not ours to mute): a `play()` that comes back `'blocked'` is tried **once more muted**
  (`setMuted(true)`), so the video runs in step with the room, and `onAutoplayMuted(true)` shows the pill (also when a play comes back `'ok'` but a player that was not muted is muted now or `SELF_MUTE_CHECK_MS` later: Vimeo mutes itself when sound is refused; night 17 Dec 2026)
  `#sound-tap` (with a mouse "🔊 Click for sound" / "🔊 Ses için tıkla", `soundClick`; on touch "🔊 Tap for sound" /
  "🔊 Ses için dokun", `soundTap`; `hasMouse()` asked each time it shows, Planner's pick A; `room.css .sound-tap`: top centre over the video,
  clear of the player's own bar at the bottom, which would otherwise take the tap). One tap unmutes. Only a browser
  that refuses even a muted start gets the old card (the sound setting is put back first). A player the person muted
  themselves is never claimed (`isMuted()` is checked first), and the room is never told anything: both plays run
  through `command('play')` and nothing is sent (`sync-engine.test.ts` "autoplay: card AP1").
  **Every gesture counts** (`engine.gesture(unmute)`, `room.ts` `sawGesture`): one `pointerdown` / `keydown` listener
  on the window (capture) brings the sound back to a muted start and asks a refused player again, so the name step,
  "Join", any button, a chat line or a key is enough and we never ask for a press of our own. A press **inside** the
  pill or the "Start watching" card is left to that button's own `click`: hiding it under the finger dropped the
  release on the video behind it and the player's own bar paused the film for everyone (seen in the harness, and it
  had been true of the "Start watching" card since SRC3-fix1). While my TV plays the film the player stays muted
  (`mutedForTv` → `gesture(false)`: only the pill goes). A new player ends the muted state (`attach`).
  **Test Lab** `player.autoplay`: `engineMuted` + `soundPill` in its report; the argument `refuse-sound` /
  `refuse-all` makes the engine act as the browser's rule until the next gesture (`labRefuseAutoplay`, any player
  kind), `block` is still the old one-off refusal. **Harness** `scripts/harness/autoplay/run.cjs` (CI job `site`,
  "Muted start when the browser refuses sound"; the test file needs an **audio track** — `scripts/ci-test-video.sh
  sound` — and the **full** Chromium, because the headless shell ignores the rule; it also checks the stand itself
  first). Playwright's own `page.evaluate` runs **with** a user gesture, which would unlock the page: the harness
  reads everything through a raw CDP `Runtime.evaluate` with `userGesture: false`.
- **Everyone ready (`waiting.ts` + engine):** while the room plays, a client whose video has not advanced for 1.5 s
  sends `{t:'ready', ready:false}`; the server (`WaitTracker`) pauses the room as `SYSTEM` and broadcasts the
  `waiting` list. It resumes when everyone is ready or after at most 12 s; the same person cannot make the room wait
  again within 30 s; a manual play/pause/seek cancels the wait (after a jump or another speed the room plays on, 28 Dec 2026); the host can turn it off (`settings.waitForAll`).
  **Still behind** (card APP18): whoever is not ready when that wait ends, or stops while the room plays, gets `Member.slow` (`markSlow`, at most one change in 5 s a person) until their `ready: true` or an advert; the app shows it, nothing is stored.
- **First time here** (card APP18; `packages/shared/src/first-visit.ts`, server `metBefore`): a room keeps under `known` a scrambled code of each browser id (the room's salt + the id, never the name) and when it first came, the last 200. In a
  **saved** room whoever came for the first time within the last 6 hours carries `Member.first`, and `KnockEntry.first` at the door. The room's first evening flags nobody; a room older than this memory (it already has a host) only learns for 30
  days, or every old friend would be new. It says nothing about who somebody is, and the texts say so. Deleted with the room. Test Lab server: `{ t: 'lab', op: 'known-past' }` = a day later; tests: `first-visit.test.ts`, e2e `first-visit.mjs`, harness `knock`.
  Card SH1 (2): a wait that starts in a video's first `WAIT_REWIND_S` (3 s) pauses at 0:00 (`waitPausePosition`), so
  a slow viewer never makes everyone lose the start.
  System actions arrive with `by.id === SYSTEM_MEMBER_ID`.
- **Fast start, never a silent black screen (card VS1, 22 Nov 2026):** the owner waited ~8 s on black after opening a
  video, sometimes until a reload, even alone. Measured step by step (harness `scripts/harness/video-start`, Test Lab
  `video.startTiming`; the YouTube stand-in `fake-youtube.cjs` takes `readyMs` 900 / `bufferMs` 1200–2500 / `aheadS`,
  `dropPlays`, `deadPlayers`): our own steps are fast (server answer ~10 ms, YouTube's player code ~40 ms when cached);
  the time went to three faults of ours on top of YouTube's own load:
  (1) **The room's clock ran while the player loaded.** A video starts "playing from 0:00 now"; a player ready 1–2 s
  later was sought ahead to the moving target, which threw its loading away and made it load again (alone: first frame
  at 2.2 s but from 0:01, then a jump; slow buffer 3.5 s with two seeks). (2) **A held YouTube player loads nothing.**
  The "3-2-1" and the Shorts lead-in hold the player paused, and YouTube does not load a video it was never asked to
  play, so the hold was wasted and the slow one then stalled, made the room wait (`WaitTracker`, up to 12 s) and was
  paused mid-load (two people, slow buffer: no first frame within 15 s; normal: 4.3 s). (3) **A dropped play was never
  asked again.** YouTube sometimes drops a play sent right after `onReady` or a seek and sits UNSTARTED; the adapter
  then reports "playing" (`wantsToPlay`), so the engine's paused-retry never fired and only a drift seek seconds later
  woke it, or nothing did (three dropped plays: 10.2 s).
  Fixes: **prime** (`PlayerAdapter.prime`, YouTube only): during a hold the player plays muted until its first frame,
  then waits paused at its start (its events are swallowed, `quietPause`); the engine sends `{t:'ready', primed}` only
  once the prime is done (it used to on attach). **Alone lead-in** (server `countdown()`): a video starting from its
  beginning alone (no "3-2-1": that needs two people) is held silently at 0:00 for at most `START_LEAD_MS` (3 s) and
  starts the moment my player is primed (no `SHORT_START_MARGIN_MS` when alone); the page draws no countdown for it
  (`showCountdown` needs two non-TV people). **Engine `fastStart`** (the site only; the extension keeps the old
  behaviour until it opts in): before a player's first moving frame (`hasStarted`), a room at most `START_GRACE_S` (4 s)
  ahead of where it stands is not chased (`lateStart`), the drift correction brings it in once it plays; a player that
  says it loads but never moved is told to play again every `STUCK_RETRY_MS` (4 s) and after `STUCK_REBUILD_MS` (8 s)
  `onStuck` → the room builds the player anew once (`rebuildStuck`, never the reused YouTube player); a second time the
  error line says "The video won't start.", with "Try again". The YouTube adapter also re-sends a play that
  has not begun loading after `PLAY_RESEND_MS` (0.8 s; the prime every 0.8 s). **Loading note:** while my video has not
  moved for 1.2 s and the room means to play (no "3-2-1" on screen), `#waiting-banner` says "⏳ Loading the video…"
  ("…trying again…" after a rebuild): on a computer in the "Now playing" row right above the video (`#now-loading`; first look: in the chat panel it was easy to miss), on phones / the Shorts view / fullscreen in `#waiting-banner`, one of the notes `placeNotices` keeps beside a YouTube player, never on it. The YouTube wrapper (`players/youtube.ts`) and `ui/start-timing.ts` became lazy chunks fetched as the room opens (room page budget: 144.0 → 143.8 kB).
  Measured after (same stand-in): alone 2.3 s from 0:00 (floor 2.1 s), dropped play 3.1 s, three dropped 4.3 s, slow
  buffer 3.5 s, dead player rebuilt 13.7 s; two people 3.1 s (the 3 s countdown) and slow buffer 3.5 s, together.
  `video.startTiming` (🎬 tab): per video the ms from the link (when this tab sent it) to `state`, `api`, `ready`,
  `attach`, `play`, `frame` (two steady steps, not a seek), `rebuild`; plays / seeks before the frame, `startAt`,
  `roomAhead` (`ui/start-timing.ts`, nothing is sent). Unit scenarios `sync-engine.test.ts` "card VS1"; e2e
  `countdown.mjs` (alone: a ≤ 3 s lead-in that a primed message ends at once). Real YouTube timing is the owner's hand
  test (the cloud cannot play YouTube).
- **The next Short waits cued in a spare player (card VS2, 23 Nov 2026; `docs/internal/research/start-speed.md`):**
  measured on the stand-in, a move to the next Short was YouTube's cue (fetching the video's details, ~0.4 s) + its
  buffer + ~0.3 s of ours, all serial. `ui/shorts-spare.ts` (a lazy chunk loaded with the Shorts view, never on a
  phone: `isPhone()`) keeps a second YouTube player in a hidden `.slot.spare` (`room.css`: `visibility: hidden`;
  `inert`, `aria-hidden`) cued with the queue's first item when it is a YouTube Short (`spareNextId` in `room.ts`). It
  never plays (YouTube's rules: no playback before the player is visible). `afterStart` (every new video, and once as
  the chunk loads) waits until the playing video moves (playing, past 0.2 s: not the engine's `hasStarted`, up to 1 s
  late) so the cue never shares the line with a starting video, then `prepare` builds or re-cues the spare. In
  `applyState`'s YouTube → YouTube branch `take(id, current)` hands it over when it holds that Short: the two slots
  swap, the old player is paused and becomes the spare (re-cued after the new one moves), volume and mute carry over,
  and the engine attaches the new player (it primes from CUED as usual). A queue change by a person (`queue` with a
  `change`) re-cues it; a plain move (`change: null`, its `state` follows) does not. Anything else (no spare, a different
  Short, a film, a rebuild) takes the old path (`load` in the playing player). `closeCurrent` and leaving the Shorts
  view drop it. Queries for the visible YouTube frame use `#player .slot:not(.spare) iframe`. Also: alone, a `primed`
  inside the lead-in's last `SHORT_START_MARGIN_MS` starts the room at once (it was ignored and the cap started it);
  adding a YouTube link fetches YouTube's player code at once; `StartTiming` marks `go` (the room's start after a
  lead-in), ▲ / ▼ / wheel / keys start a timeline, and a reused player's methods are wrapped once. Test Lab
  `video.startTiming` → `spare` {holds, ready, built, cued, used, missed}. Harness `start-speed` (CI `site` job);
  unit scenarios `sync-engine.test.ts` "card VS2"; e2e `shorts-start.mjs` (alone, late prime).
  **A slow player still counts as started (VS2 follow-up, CI 23 Nov 2026):** the engine's `started` (first frame) needed
  one 0.5 s tick with a step over 0.05 s; a fresh player on a starved machine (choppy html5 decoding) moved less per
  tick, stayed "not started", was sought every 3 s by the drift correction and after `STUCK_REBUILD_MS` rebuilt from
  0:00 (seen: 12 s behind, then back to 0:18). Now its forward steps while playing add up (`crept`, never a seek's jump)
  and `CREPT_STARTED_S` (0.25 s) of them count as started too; a player that never moves is still rebuilt. Scenarios
  `sync-engine.test.ts` "a fresh player attached in a video's first seconds catches up". **A refused move is undone:**
  the engine moves its own copy of the room as soon as I play / pause / seek (`localChange`); when the server refuses
  that message, `room.ts` hands the engine the room's real state again (`engine.receive(roomState)`). That used to
  happen only for `not_host`; since this follow-up `rate_limited` does the same (otherwise the page followed a room that
  did not exist, saw no drift and stayed behind for good). **My jump is not undone by a room state that is older than it** (CI5, Twitch
  "Sam jumps to 2:00" failed once): a player without seek events is only seen to jump on the next 0.5 s tick, so when
  the room's echo of my own play / pause arrived first, `enforce()` sought me back and the jump was lost. `receive()`
  now first checks the player against its last sample (`jumpedSince`, the tick's own test): a jump of mine takes the
  room state, sends the jump on top of it (`localChange('seek')`) and only applies play / pause.
- **Shorts move like Reels (card SHW1, 22 Nov 2026, `ui/shorts-motion.ts`, a lazy chunk loaded with the view and its `shorts.css`, so the room page pays 0 kB):** every input moves
  one Short per gesture through `scrollStep(dy)`: a gesture ends after `GESTURE_GAP_MS` (220 ms) without steps and
  moves once, when its steps add up to `MOVE_AT` (40 px), at most every `MOVE_EVERY_MS` (450 ms), so a trackpad flick
  with its long momentum tail is one move and each separate mouse-wheel notch is one. **Wheel over the video:**
  YouTube's frame is another site, so its wheel events never reach our page (the old wheel handler only worked
  beside the video). A wheel the frame does not use scrolls the nearest scrollable box around it, so in the Shorts
  view `#player` is that box: `overflow-y: scroll` with no scrollbar, an invisible `--catch` (240 px) margin above
  and below (`#player::before`), the slot in the middle. Its `scroll` event is read as a step and it goes straight back
  to the middle (`restCatcher`, also on resize and on entering the view). Nothing of ours is drawn over the player.
  The `.stage` wheel handler (beside the video) feeds the same `scrollStep` (line / page deltas count as a 100 px notch).
  ↑ / ↓ / PageUp / PageDown keep their keydown handler (KB1's key router takes them over when it lands). Phone swipes
  keep the `.stage` touch handler. A finger's scroll on the frame reaches the catcher where the browser passes it on;
  headless Chromium doesn't, so that is the owner's phone hand test. Each move is the room's `next` / `prev`, so
  everyone moves together. **Slide** (`swipe(dir, oldItem)`): the new Short's slot comes in from below
  (`short-in-up`) while `.short-ghost`, the old Short's picture (`i.ytimg.com/vi/<id>/hqdefault.jpg`, covering), goes
  out at the top (`short-out-up`). They move side by side inside `.player-wrap`'s rounded clip, never on top of each
  other; back is the other way. The player itself is reused (`cueVideoById`), so the old frame cannot be kept. TikTok
  slides without a picture. With reduce motion there is no animation and no picture. Test Lab `shorts.slide`: steps
  (`events`), `gestures`, `moves`, the last slide (`dir`, `ghost`), the catcher's rest / position and the playing
  id. Harness `scripts/harness/shorts-slide` (CI `site-more`): two people; a 30-step trackpad burst over the frame,
  one notch beside it, ↓, ↑ and an upward burst each move exactly one Short for both; the video sits back in place
  with no scrollbar; with reduce motion too; a phone swipe.
- **Protocol (`protocol.ts`):** the server validates everything from clients and copies it into a new object. On a
  backward-incompatible change bump `PROTOCOL_VERSION` (old clients get a "refresh the page" error; extension users
  must update, careful). Optional new fields (avatar, cid, hostId…) can be added without a bump.
- **Shorts view ("Oturma odası", site `ui/seats.ts` + `room.ts` "Shorts view"):** a `youtube.com/shorts/…` link becomes
  `{kind:'youtube', id, short: true}` (optional field; the same video added via a normal link stays horizontal). When
  a Short is playing, `.room.shorts`: right panel, link box and toolbar hidden; vertical video in the middle, people
  on both sides (at most 6, the rest "+N"; on phones one row under the video), a 6 s bubble from the avatar of whoever
  writes, emojis rise from the avatar (above the video if they have no seat). At the bottom: message box + emoji bar
  + 🔁 Loop + "↩ Oda görünümü" (remembered per tab, `sessionStorage` `shortsOff:<room>`; back with "📱 Shorts
  görünümü" in room view: since 0.9.97.137, card SH1, `#shorts-enter` sits in the "Now playing" row beside Next on a
  computer (the toolbar it was in is hidden in rail mode), and a phone's Room tab has `.ph-shorts-back` at the front of
  the strip's tools, shown exactly when `#shorts-enter` is (`phone-room.ts` mirrors its `hidden`); Test Lab
  `shorts.state` reports the view and the way back; harness `scripts/harness/shorts-back`, CI `site-more`; QA-T1 (25 Nov
  sweep): the Turkish `shorts.roomView` is "Odaya dön" (the glossary's words; "Oda görünümü" was cut in the 132 px
  rail), and the harness checks no Shorts bar label is cut on a computer in EN and TR). Speaking ring
  (SH1 3): `voice.ts` samples every level every 100 ms (the people I hear and, now, my own microphone, so
  my face rings too; `#voice-people` / camera tiles keep their `.speaking` class), smooths it (rises at once, falls
  slowly; lit for 600 ms after the last sound) and hands `onSpeak(map)` to `seats.speak()`; `ui/speak-ring.ts`
  `ringFace()` puts a green ring + glow growing with the level and `scale(1–1.08)` on the seat's `.seat-av` as inline
  styles (the room CSS budget is full), and only the ring under `prefers-reduced-motion`. Leaving voice clears every
  ring. `shorts.state` adds `speakers` (names) and `rings` (lit seat faces); harness `scripts/harness/speak-ring`
  (computer + phone with Chromium's fake microphone, mute, reduce motion, leave), CI `site-more`. View changes use View Transitions (video `view-transition-name: swm-player`; without
  rendering, no transition after 0.6 s). ↑/↓, PageUp/Down, ▲▼ and the mouse wheel (outside the video, once per 0.9 s):
  ↓ = `next` (not sent when the queue is empty, a note appears), ↑ = `{t:'prev', from}`: the server keeps recently
  played items in `played` (30, in storage), opens the previous one, puts the current one at the head of the queue
  (both only the host when `hostOnly`; a guest gets the `hostLock` hint). Short to Short: the new video slides in from below (going back: from above). Loop
  is `settings.loop` (everyone's unless the host turned `loopHostOnly` on, card ROOM2): when the video ends the client sends `{t:'next', end: true}`; if loop is on and the video
  is a Short the server applies `restart` (seeks to start; not again if position < 2 s, simultaneous "ended" messages
  count once). A manual "Next" skips even in loop. **0.9.90.1 (owner: "working is not enough, make it great"):**
  A Short that starts while I'm in fullscreen leaves fullscreen so the Shorts view shows (0.9.91.16, owner; not on
  the TV). YouTube → YouTube switches reuse the same player (`PlayerAdapter.load` = `cueVideoById`; no new iframe, switching
  used to take 1–2 s), phones swipe up/down on the stage (≥60 px, mostly vertical, ≤0.8 s; not on chat / emoji bar),
  and the wheel scrolls (since 0.9.91.18 beside the video, not on it: YouTube's own bar is there; phones swipe on the
  stage's margins or use ▲▼). Next
  ideas in `STATUS.md`. Test: `scripts/e2e/shorts.mjs`. **0.9.90.7:** many links pasted in the link box at once
  (`parseMediaList` in `media.ts`: only tokens that look like links, YouTube / video files, no film pages, duplicates
  dropped, at most `MEDIA_LIST_MAX` 30) go to the queue one by one 300 ms apart (the server's command limit is 4/s; with
  "Şimdi aç" the first one opens now); while a Short plays the next queued YouTube item's thumbnail is fetched ahead
  (`warmNextShort`) so the cued player shows it at once.
  **0.9.90.9 (owner's idea):** in the Shorts view there are no camera tiles (`html.shorts-view .voice-cams` hidden);
  a person's camera fills their seat's avatar circle (`seats.setCams`, fed by voice's `onCams` with the cameras on
  screen, hidden ones and "hide myself" left out; videos kept between redraws, mine a mirror for a front camera (card CAM11), green ring); the bottom
  bar has only 🎙 / 📷 (`#shorts-voice`; not in voice yet, 🎙 joins); seats are bigger there (card ROOM2: `--seat` in `shorts.css`, medium 96 px by default, small 80, large 116; 60 / 52 / 72 under 861 px; the upright phone bar's faces 0.72× that; Settings → My screen `#opt-seatsize`, `localStorage` `opt:seatSize`, `html[data-seats]`, set by `settings.ts`; Test Lab `shorts.state` `seats` / `seatPx`).
  **0.9.91.7 (owner):** the Shorts bar's emojis are the room's "😀 Tepki" tray (`.tray-bar`: custom emojis, the three
  recent) and "＋ Ekle" (`#shorts-add`) queues links (one or many, same paths as the link box; words point to the ♾
  feed); on a phone Tepki shares a row with 🎙 / 📷 and ↩ / 🔁 lose their text. **0.9.91.12:** words in "＋ Ekle" search
  YouTube Shorts only (`ui/shorts-search.ts`; the box itself is the lazy `ui/shorts-add.ts` since card ROOM2, made on ＋'s first press; the feed's `short=1` search, ≈ 1 % of the day's quota per new query,
  cached); a row's ＋ queues it as a Short; before joining voice 🎙 / 📷 look plain (never red: since the YT5 batch, red = off only while in voice). **0.9.91.13:** a game in
  the Shorts view is always a free window (`games/stage.ts` `shortsView`: opening the view with a game open saves
  `gamePlace:<kind>` = float and sizes it to fit right of the video, `besideShorts`; it stays free back in the room
  view); 🎮 in the Shorts bar (`#shorts-game`, `extraButtons`: the hub moves next to the button pressed); a new ♾ feed
  dequeues the old feed's Shorts still waiting (`feedAdded:<room>`).
  **0.9.91.18 (owner: "finish Shorts"):** nothing of ours over the YouTube player in the Shorts view (YouTube's
  Required Minimum Functionality, checked in the API audit): no catcher, no own bar, emojis rise from the seats
  (`seats.react`, the "+N" seat for people without one), never `reactions.show` there. The room view (flying emojis,
  dock, toasts over YouTube) is a separate job before the audit. **🎲 Keşfet** in the ♾ popup: chips Popüler / Müzik
  / Oyun / Komedi / Hayvanlar / Spor (`POOL_KINDS`) start a feed from `/api/youtube/pool?kind&hl&page` (Worker
  `youtubePool`: the most watched Shorts of the last 14 days, `videoCategoryId`, `order=viewCount`, region TR / US,
  `safeSearch=strict`, 50 per page; one shared answer per kind + language + UTC day in `caches.default`, `yt-pool1`;
  rooms shuffle it). **✨ Bunun gibi** (top of the ♾ popup): `/api/youtube/like?id&hl&page` (`youtubeLike`: the
  video's channel → uploads playlist → its Shorts, 4 units; `next` = `LIKE_SEARCH_PAGE` switches to a search on the
  title's words, `titleWords`, 101 units a page; `yt-like1`). Feed sources are `FeedSource` (`topic` / `pool` /
  `like` / `channel`, `sessionStorage` with the feed). **Card 10 (0.9.96.1):** a channel link / @handle in the ♾ window →
  `/api/youtube/channel?c=UC…|@handle` (`youtubeChannel`: channels.list by id or `forHandle`, the uploads playlist, its
  page of 50, videos.list = 3 units a page, `yt-chan1` per channel + day). **Card CR2:** a YouTube Music / YouTube
  playlist or album link (`/playlist?list=`, `parsePlaylist` + `isPlaylistId` in `media.ts`; mixes `RD…` and `LL` /
  `WL` / `LM` are not lists; `watch?v=…&list=` stays one video) pasted in the link box (or anywhere, `takeLink`) →
  `/api/youtube/playlist?list&hl&page` (`youtubePlaylist`: playlistItems 50 + videos.list = 2 units, usage kind
  `playlist`, `yt-list1` per list + day; a YouTube 4xx other than quota = no items) → `addPlaylist` / `queuePlaylistItems` in `room.ts`
  queue the first page in the playlist's order with titles, 300 ms apart, only as many as `QUEUE_MAX_LENGTH` leaves
  room for ("Play now": the first one loads); `playlist.*` texts for empty / quota / failed. Test Lab `queue.playlist`
  (three fixture tracks); harness `scripts/harness/playlist` (endpoint faked, CI `site-more`); e2e `search.mjs` (input
  rules). Album `browse/MPREb_…` links are not read (no API for them): help says Share → Copy link. Discover's `region` (`opt:poolRegion`, 🌍 select:
  auto = `cf.country`, world, or `POOL_REGIONS`), the pool cache is per kind + region + language + day (`yt-pool4`). **Card FC1 (17 Nov 2026), the country really counts:** on `search.list` `regionCode` only means "viewable in", so every feed search now goes through `feedSearchParams` (`@swm/shared/youtube-search`): `regionCode` + that country's language as `relevanceLanguage` (`REGION_LANGUAGE`, `regionLanguage`; the page's language only for `world` or an unlisted country) + the kind chip (`videoCategoryId`; Popular = no category) + words; for `world` only, without words or with Popular, `order=viewCount`. **Card FC2 (17 Dec 2026):** with a country the order stays relevance (view order returned the world's most viewed Shorts for every country, Hindi comedy in Japan); `relevanceLanguage` steers relevance and the pool's 14-day `publishedAfter` keeps it recent; cache keys bumped (`yt-pool4`, `yt-search4`, `yt-chart2`). A topic feed carries `region` (also `auto` = `cf.country`) and `pool` (`/api/youtube/search?…&region&cat`, cache `yt-search4`), so words, kind and country combine (Popular + Japan + "hay" = Japanese "hay" Shorts). The ▶ chart (`chart=mostPopular`) is per country already; when YouTube has no chart for a kind in a country (400 / 404) it falls back to that kind's most viewed videos of the last week by search. The drawer: a kind chip and the own words are picked independently (a second click takes the chip off); a video link or a channel greys the chips and the country with one line (`#feed-no-combine`). Test Lab `feed.region` (the running feed's request and the YouTube selection); harness `feed` (the combined query, the grey-out); unit tests `youtube-search.test.ts`, `feed.test.ts`. **Switch measurement:** `?measure=1` (the old `?olcum=1` too) once in a tab → `#shorts-measure` by
  ▲▼ shows how many ms after the room switched (server time, `state.updatedAt`) this Short started moving, and the
  average of the last 5 (`measureSwitch`; nothing is sent).
  **Card FD1b (17 Nov 2026, `design/feed-start.md` §5), the tidy Shorts view:** the Shorts view's styles are a lazy
  stylesheet `apps/web/src/shorts.css` (the room's CSS budget is full): `room.ts` `loadShortsCss` warms it when a Short is
  the room's item and `renderShorts` switches the view only once it is in (`shortsCssReady`; a failed load still
  switches), so nothing shows unstyled. It holds the Shorts-only blocks that were not needed before the first Short
  (＋ Add search results, the player-error card, the whole `ph-shorts` phone layout) and the tidy: the rail has three
  `.rail-head` headings (Talk · Watch · Room: 💬 😀 🎙 📷 · ＋ ♾ 🔁 · 🎮 ↩ ⋯) and, from 1200 px wide, a 132 px column of
  40 px buttons with names beside the icons (🎙 / 📷 names come from `data-label`, set in `voice.ts`); `#shorts-left`
  reads "12 left" (`shorts.leftShort`, the full sentence in its title). **QA7:** the rail's ♾ button always reads
  "Feed" / "Akış" (`shorts.feed`; it opens the feed drawer for Shorts and videos alike), with or without a feed running;
  a running Shorts feed marks it on (`.on`, `aria-pressed`) and its title names the topic (harness `shorts-tidy`). **UI4:** the FD1b feed pill (`#feed-pill`,
  `placeFeedPill`, `ui/feed-row.ts` `renderPill`, `--pill-h`) is gone: the feed shows only in the Queue's row and the
  feed drawer (Test Lab `ui.feedPill` reports none; `shorts.tidy` writes `pill: false`). A `flashHint` from the rail / ▲▼ /
  phone bar (`hint.ts` `shortsSpot`) sits under the Short when there is room, else at the Short's foot on its left,
  and over the bar on a phone: never on the rail, the chat panel or the player. The phone bar: 💬 Chat · 😀 React ·
  ♾ Feed `#ph-shorts-feed` (presses `#shorts-feed`, mirrors its `aria-pressed` as `.on`) · ▲ "N left" ▼ · ⋯ More, with
  `.ph-cap` captions in `.ph-cell` columns (only "N left" when sideways)
  (hidden on a phone held sideways, where ♾ shows the feed). Test Lab `shorts.tidy` (heads, named buttons, left,
  pill place, overlaps, the note's place, the phone captions) and `shorts.note` (a sample feed note); harness
  `scripts/harness/shorts-tidy/run.cjs` (`site-more` job); shots screen `shorts-feed`.
  **0.9.92.2 Shorts rail (owner chose C on https://claude.ai/artifact/FDEUP6Msgo6UbxYtAu9379: "too small on my
  laptop"):** above 860 px wide the `#shorts-bar` is a column of 48 px icon buttons right of the video (grid column 3,
  ▲▼ `#shorts-nav` at its foot; names in the titles): 💬 `#shorts-chat-btn` (or Enter) opens the chat panel (card SH3,
  below), 😀 tray, 🎙 / 📷, ＋, 🎮, ♾, 🔁, ↩. **Card SH3 (16 Nov 2026), the chat panel:** on the rail layout (≥ 861 px,
  not `html.ph-room`) 💬 / Enter toggles `#shorts-chat-panel` (`aside`, head "Chat" + ✕ `#shorts-chat-close`): the side
  panel's own chat tab `[data-panel="chat"]` is lent into it (`drawShortsPanel` in `room.ts`; `chatLent` keeps it shown
  and `chat.setVisible(true)` whatever the tab; closing or leaving the view puts it back and `tabs.refresh()`). Since card
  ROOM2 (owner: "the chat should just open", it used to push the video left) it takes the right seats' column
  (`grid-column: 4`, `width: min(100%, 380px)`, as tall as the video, `contain: size` so a long chat scrolls inside)
  and `#seats-r` joins the left column (`justify-self: start`): the grid's columns and `main` keep their width, so the
  video and the rail never move; the seats' bubbles hide while it is open (they repeat the chat). Open / closed: `localStorage` `shortsChat:<room>`. While closed
  `#shorts-chat-badge` on 💬 counts single new chat lines from others (a `MutationObserver` on `#chat-list`, as the
  phone's `ph-unread`). The bar's own message box (`#shorts-chat`) is only for narrow windows now; phones keep their 💬
  sheet. Test Lab `shorts.chat` (`open`, `shown`, `unread`, `panel`, `overPlayer`); harness `scripts/harness/shorts-chat/run.cjs`. Its windows open right
  of the rail; `fitRailPops` slides one back on screen when the window is small. (0.9.93.1: the rail's 48 px square-button rule skips
  buttons inside its windows (`.shorts-feed-pop *`, `.react-tray *`, `.game-menu *`); a window is capped to the screen
  and scrolls inside; `fitRailPops` also runs when results arrive (`childList`); ＋ Add = box + button on one row, with
  a title + ✕ as a phone sheet; the player's "can't be played here" note is a card in the empty bottom left.) The video is `100dvh − 103px` (cap
  1100). Under 900 px tall the top bar folds (`position: fixed`, off screen) and the video is `100dvh − 40px`: the
  mouse at the very top edge adds `html.topbar-peek`; an outside click / Esc / leaving the view folds it again. **UI4
  (owner: "Other does nothing"):** the rail's ⋯ More `#shorts-more` shows at every computer size and opens the room's
  More menu beside the rail (`createRoomMoreMenu(…, 'beside')`: right of the rail, else left; bottom at the button's,
  inside the window) with 🔗 Invite first and ⚙️ Settings last around `roomMoreItems`; Test Lab `shorts.more` presses
  it (the phone's `#ph-shorts-more` on a phone) and writes the rows; `scripts/harness/shorts-tidy` checks it. Under 760 px tall the rail is slimmer (40 px). ≤ 860 px (narrow windows) keep the bottom
  bar; phones have their own slim bar (0.9.92.4, "Phone room as an app screen"). `besideShorts` measures from the rail's right edge. Probe sizes: 1366×768 → 410×728 (was 314×558). Test: `scripts/harness/shorts-rail/run.cjs` (22 checks).
  **0.9.91 endless Shorts feed (`ui/shorts-feed.ts`):** "♾ Shorts akışı" in the Shorts bar (topic box) or "📱 Shorts
  akışı" on a search's results starts it; when fewer than 3 are queued (and nothing but Shorts is playing) it asks
  `/api/youtube/search?short=1&page=…` (Worker: `videoDuration=short`, "#shorts" added, 25 per page, `nextPageToken`
  passed on as `next`, only ≤ 180 s non-live results; cached per words + page) and adds up to 8 unseen ones (rest kept
  as `pending`), 300 ms apart, then pauses until they are in the queue. Runs in the tab that started it
  (`sessionStorage` `feed:<room>`); stops on quota / off, when the topic runs dry or after 3 empty pages, and when only
  the host may change the queue. Each page ≈ 1 % of the day's quota. Since 0.9.92.6 ♾ always opens its window; a running
  feed shows on top (`#shorts-feed-now`, "On now: …" + Stop) and stops only from there (it used to stop on the press).
- **Songs from a screenshot (card MUS5, 6 Dec 2026):** the Spotify / Apple Music route (their lists can't be read from a
  link). **Card MUS6 (6 Dec 2026):** the door is the last item of the search-source menu (`source-pick.ts`, "▶ YouTube
  ▾"): "📷 Songs from a screenshot" (`.src-pick-shot`, `role=menuitem`, no check mark; a second line `.src-pick-hint`
  "A playlist picture → its songs queued", 13 px; i18n `srcpick.shot` / `srcpick.shotHint`), which clicks the file
  picker `#shot-pick` (`image/*`) inside the click (the gesture a picker needs); the old `#media-shot` button of the add
  box is gone. A picture **pasted** (Ctrl+V / Cmd+V) or **dropped** into the link box `#media-input` opens the same box
  with that picture (`shotIn` in `room.ts`: the first `image/*` file of the clipboard / drop; not in the film page's
  shell). **Only these start the reader** (owner, 6 Dec 2026): nothing on page load, no background work; a picture
  pasted elsewhere on the room or a chat image never does. Card MUS-UI (6 Dec 2026): on a phone the source menu spans
  the whole box (`html.phone .src-pick-pop`); Vimeo's "not available yet" row reads in the text at 75 % (13 px), not a
  55 % fade; the screenshot box's hint and count are 14 px at 85 %, and in a phone room the box ends above the tab bar.
  Test Lab `addbox.layout` (hook `addbox-layout`, in the lazy `music-lab.ts`): the menu, the card and the box each
  whole on screen, the card not over the video's place, the box above the tab bar, small texts ≥ 13 px. Test Lab `ocr.paste` (hook `ocr-paste`; `drop`, `nolist`,
  `open`) fires a real paste / drop event at the box. `room.ts` holds only that stub; the picked file goes to the lazy
  chunk `ui/shot-list.ts` (its box, `TEXT` EN + TR, `shot-list.css`), which loads `ui/shot-read.ts` (Tesseract.js
  7.0.0, Apache-2.0, its ESM build `tesseract.js/dist/tesseract.esm.min.js`, typed by `ui/tesseract-esm.d.ts`).
  **The phone app reads with the same code (card APP54):** `apps/web/src/read-picture.ts` is a second entry of the build, `/ocr/read-picture.js` (`window.readPicture(picture, languages)` → `progress` / `lines` / `problem` to the app's unseen page; `mobile.md`). That page stands at another address, hence `Access-Control-Allow-Origin: *` on `/ocr/*` and `/assets/*` (public files only) and `read(…, site)`.
  **On the device only:** the picture is drawn on a canvas (grey, a dark picture inverted, the long side ≤ 2600 px,
  narrow ones enlarged to 1000 px) and read by a worker from our own address: `/ocr/worker.min.js`, the engine
  `/ocr/tesseract-core-{,simd-,relaxedsimd-}lstm.wasm.js` (the worker picks the build the browser runs) and the language
  data `/ocr/{eng,tur}.traineddata.gz` (tessdata `best_int`). `scripts/ocr-files.mjs` is the Vite plugin that copies
  them from node_modules into `dist/ocr/` (≈ 17 MB, served from node_modules in dev); `workerBlobURL: false`,
  `cacheMethod: 'none'` (nothing in IndexedDB; the browser's file cache serves a second use). English always, Turkish too
  when the site or the browser speaks Turkish. Page segmentation 11 (sparse text); each line is split where its words
  are more than two line-heights apart (a table's columns become separate pieces). The picture is never sent and never
  shown to others; the box's thumbnail is drawn on a canvas (no object URL, CodeQL). **Pieces → songs:** `songLines` in
  `@swm/shared/shot-lines` (pure, no app-specific layout rules; every regex one character class or anchored, linear on
  any text): `cleanPiece` (token based) drops track numbers, times, the explicit "E" box, "Song • / Şarkı •" kinds,
  icons, a bar read for "I", a final full stop; `isAppNoise` drops whole pieces that are the app talking (`APP_WORDS`
  EN + TR: "Spotify", "Liked Songs", "Shuffle", "Karıştır", headings, buttons; counts and lengths: "1,234,567 plays",
  "12 songs, 38 min"); pieces below 40 % confidence or with < 2 letters go; the song column is the left edge most pieces
  share (± 1.6 line heights; the header, album and date columns start elsewhere); the steps between line tops come in
  two sizes in a two-line list (`twoSizes`, Otsu in one dimension, long ≥ 1.35 × short): a short step pairs a title with
  the artist under it → "Artist – Title" (an "Artist • Album" line keeps its first part); one size = a one-line list,
  lines kept as they are; repeats dropped; **fewer than `SHOT_LINES_MIN` 2 song-like lines = no song list** (the box
  says "No song list found in this picture…", adds nothing); at most `SHOT_LINES_MAX` 50. The box shows the picture, a
  progress bar ("Getting ready…" while loading, then "Reading the song names…"), the lines in an editable textarea (the
  person always sees, fixes or deletes them first), "＋ Another screenshot" (its new lines go below), "Add N to the
  queue" (disabled at 0 or > 50) and ✕ / Esc / a click outside. "Add" closes the box and hands the lines to MUS3's song
  list (`handToAddBox` → `takeSongs` in the lazy `ui/song-list.ts`, the entry a paste in the add box uses): they join
  the queue as songs still to find. A browser without
  WebAssembly / workers says "This browser can't read pictures. Try on a computer, or paste the song names."
  **CSP:** `'wasm-unsafe-eval'` only in `/ocr/*`'s own policy (`default-src 'none'; script-src
  'self' 'wasm-unsafe-eval'; connect-src 'self'`: the worker runs under its response's policy, so the room page needs
  none, W9-3; e2e `preview.mjs` checks both); no new host. Notices:
  `third-party-notices.txt` (Tesseract.js, core, Tesseract, Leptonica, the worker's bundled MIT / BSD parts, tessdata).
  Test Lab `ocr-list` → `ocr.sample` (the bundled `/lab/ocr-sample.png`, nine made-up songs: lines, right n/9, ms; the
  box closes after the answer so the lab sweep gets the keys back, `ocr.sample open` keeps it) and
  `ocr.sample nolist` (`/lab/ocr-nolist.png`, a drawn photo with one caption: nothing added, the plain message);
  registered by the lab itself (`ui/test-lab.ts`), to keep it out of the room's JS. Tests: unit `shot-lines.test.ts`
  (the reader's real output for the eight samples in `shot-lines.fixtures.ts`, ≥ 90 % right each, `cleanPiece`,
  `isAppNoise`, `twoSizes`, the two-line minimum, hostile long texts in linear time); harness
  `scripts/harness/ocr-list/run.cjs` (CI `site`: every sample under the real CSP, nothing leaves the site, more
  screenshots, "Add" as one paste, a pasted picture starts nothing, the no-list photo, Esc, the lab hook both ways,
  phones); samples made by `scripts/harness/ocr-list/make-samples.cjs` (synthetic app-like lists, made-up songs in
  `songs.json`, a drawn photo; never real art).
- **Song lists (card MUS3, 6 Dec 2026):** a pasted list of songs becomes queue items the room finds on YouTube one
  song ahead. **Parsing** (`@swm/shared/song-list`, pure, unit-tested): `songLinesFrom(text)` → `SongLine[] | null`
  (≥ 2 song lines, no links; "Artist – Title" with any dash, "Title by Artist" turned around, numbering / bullets
  dropped, a trailing `m:ss` becomes `len`, tab-separated tables keep their first two text columns; most lines must
  have an artist–title shape unless every line is short; duplicates by `songKey`; ≤ `SONG_LIST_MAX` 50, ≤
  `SONG_TEXT_MAX` 120 chars). `songKey` = the cache key (lower case, accents, "(Official Video)" / "[Lyrics]" /
  "Remastered" / "feat." gone; "(Live)" kept). `rankSongResults` orders a search's results: " - Topic" art tracks +3,
  the artist's channel +2, live / cover / remix / sped-up etc. −3 unless asked, a known length > 10 s off −4, > 15 min
  −3, ties in YouTube's order, top `SONG_PICKS` 5. **Client:** the lazy chunk `ui/song-list.ts` (own `TEXT`, EN + TR); the room's chunk only sets `songHold.room`
  (`ui/lazy.ts`: `send`, `queue`, `state`, `can`) and has a paste stub, `takeSongs` in `room.ts` (a multi-line paste
  without links, in the link box or anywhere in the room → loads the chunk). **The chunk's `takeSongs(text)` is the
  one entry point** (MUS5's screenshot box calls it too): a song list is sent as `{t:'songs', list}` with "♪ N songs
  added" under the box and the phone's ＋ box folds; not a list → the text goes into the box as words. `addSongList`
  is the sending half. On load the chunk sets `queue.setSongRow` (a song's second line: still to find / looking / why
  not + "Find", or "From your list: <text>" + "Wrong song?") and `songHold.room.now`, which puts "♪ Wrong song?"
  beside "Next" in the now-playing bar (what was pasted is its tooltip; no extra line, the video keeps its height).
  ▶ is off on a song still to find. Room JS cost ≈ 0.26 kB gzip. **Protocol (optional, no bump):** media kind
  `{kind:'song'}` (server-made only; `cleanMedia` never accepts it), `QueueItem.song: QueueSong {q, len?, pick?, miss?,
  finding?}` (`miss`: `cap` / `quota` / `busy` / `none` / `failed` / `off`), client messages `{t:'songs', list}` (up
  to `SONGS_MESSAGE_MAX` 16 000 chars, each `q` through `cleanText`, `len` 1…3600) and `{t:'song', id, op:'find' |
  'other'}`, error `song_last`, lab op `song-cap`. **Rules** (`room-logic.ts`): `toFind(item)`; a song still to find
  never starts an empty room, can't be jumped to, and `next` plays the first playable item (songs stay queued);
  `replaceItem` puts a found song back where it is; `songs` appends as many as fit. **Server** (`room.ts`):
  `songAhead` after every `apply`: nothing playing → a found item starts; else the first song still to find, unless a
  playable item comes first (`none` / `failed` are passed by; `cap` / `quota` / `off` / `busy` stop there).
  `findSong` marks `finding`, asks `songHitsFor` (the room's own `songHits`, ≤ 120 keys, 30 days, storage
  `songHits` → the shared cache → a search), then the item becomes `{kind:'youtube'}` with the hit's title (`titleAt`,
  Y2's 30 days) and `song.pick 0`, or keeps `miss`. **30 days from YouTube's answer (card YT-SONG30, III.E.4.d):**
  `SongAnswer.at` is when YouTube answered; the shared cache body is `{at, hits}` (`songCacheAt` in
  `@swm/shared/song-list`: an old bare list, a future time or one past 30 days → searched again), and both
  `songHits[key].at` and the item's `titleAt` (`findSong`, `songOp`) take that time, never the copy's. `pruneSongMemory`
  (`freshSongMemory`) drops entries past 30 days from memory and storage in the alarm and in `freshenTitles`;
  `scheduleAlarm` wakes the room at `songMemoryDue` (the oldest entry + 30 days) + 50 ms, so a saved room nobody uses
  forgets them too. Lab op `age-songs` (local lab server only) moves every entry 31 days back, runs `alarm()` and
  answers in the chat "Lab: song memory N → M"; Test Lab `limits.ageSongs` (🎬, hook `video`) fails unless M is 0. `songOp`: `find` retries one song; `other` ("Wrong song?") takes
  result `pick + 1` from the same hits (no new search): a queued one changes in place, the playing one is `load`ed as
  a new item from 0:00 (not kept in `played`); past the last → `song_last`. Locks: `songs` / `find` / `other` on a
  queued item are queue edits (`lockQueue`), `other` on the playing one is playback (`hostOnly`). **Search**
  (`youtube.ts` `youtubeSong`): cache key `yt-song1?k=<songKey>` (30 days, `SONG_TTL_S`; the Cache API may do nothing
  on `*.workers.dev`, then only the room's own memory saves searches); a miss searches only if the room may (`songDay`,
  storage, ≤ `SONG_DAY_CAP` 40 searched songs per room and UTC day; cache hits are free and pass the cap), the address
  may (`SEARCH_LIMIT`, `spendBudget`) and the quota is not used up (`yt-quota`): search.list `videoCategoryId=10`,
  10 results + videos.list (101 units), usage kind `song`. A local lab server without a key answers `labSongHits`
  (stable made-up ids, "… · lab result n"; a song with "nomatch" finds nothing) through the same cache and cap.
  Privacy: `privacy.html` "Song lists" (both languages). Misuse: `safeSearch` moderate + embeddable only, the queue lock
  covers lists (`not_host`), ≤ 50 per paste, `cleanText` per line, < 2 song lines = nothing queued; `songKey` / the
  parser cut lines first and use single-space patterns (no polynomial regex, unit-tested on 100 000 spaces). Test Lab
  hook `music-list-paste`, registered in the lab's chunk (`ui/test-lab.ts`): `songs.paste [n]` (ten classical pieces
  through `addSongList`), `songs.state`, `songs.wrong`, `songs.skip` (plays the first found lab song), `songs.noise`
  (random text → nothing queued), `songs.clear` (last first); scenarios `songList` (ten songs, two wrong matches
  fixed; on a server without search it says so and skips) and `songNoise`;
  e2e `songs.mjs` (live: waiting, cleaning, refusals, zero searches; lab: one ahead, wrong song, no match, cap +
  shared cache); harness `scripts/harness/song-list` (paste, play, wrong song, no match; EN computer, TR phone).
- **A music-service list link explains what to do (card MUS2, 6 Dec 2026):** `musicList` in `@swm/shared/media`
  (`MUSIC_LISTS`: `open.spotify.com/[intl-xx/]playlist|album/…`, `spotify.link/…`, `spotify:playlist|album:…`,
  `[embed.]music.apple.com/[cc|library/]playlist|album/…`, `[listen.]tidal.com/[browse/]playlist|album/…`, `deezer.com/[xx/]playlist|album/…`, `link.deezer.com/…`,
  `deezer.page.link/…`; one word
  only) → the service's name ("Spotify", "Apple Music", "TIDAL", "Deezer"; no new player kind, no API call, no key). Deezer joined when MUS4 was dropped (its developer terms
  forbid combining its metadata with video and keyless use, 6 Dec 2026); a YouTube Music list still queues (CR2); a Spotify track stays a page. The add
  box's submit checks it before `parsePlaylist` (so a link pasted anywhere, `takeLink`, ends there too) and loads the
  lazy `ui/music-link.ts`: `showAddBoxCard` puts one card under `#media-form` (`.music-card.in-add`, ✕, a new link
  replaces it; card MUS-UI: a full-width row in the page's flow, `#media-form:has(> .music-card.in-add)` wraps, so it
  never lies over the video's place; its tip 14 px): "🎵 Moviemigo can't open <service> lists from a link.", **📷 From a screenshot** (primary, MUS5's picker; MUS6 keeps it on this card while the add box's own 📷 moved into the source menu),
  **Paste the song names** (MUS5's box, empty: `openShotList(null)`) and "Or move the list to YouTube Music and paste that link." (`TEXT` EN
  + TR, `music-link.css`). In the chat the lazy `chat-extras.ts` `decorate` adds the same card (no ✕) under a message
  whose text has such a link (`musicListIn`). The buttons act by themselves, so `room.ts` carries no code for them:
  📷 clicks the room's `#shot-pick` synchronously inside the click (the user gesture a file picker needs), "Paste the song
  names" loads `ui/shot-list.ts` and calls `openShotList(null)`. Test
  Lab `music-list-link` → `music.link` (`ui/music-lab.ts`, registered by the lab, `ui/test-lab.ts`: each service's made-up sample link
  through the add box, the YouTube Music form, a chat line). Tests: `media.test.ts` (every link form, the ones that are
  not), harness `scripts/harness/music-link/run.cjs` (CI `site`: computer EN, phone TR, the four services, the
  picker, the empty box, YouTube Music without a card, the chat card, the lab hook, nothing fetched from the
  services).
- **Room feeds: ♾ Shorts and ▶ videos, steerable from the Queue (card SH2, 16 Nov 2026):** the feed lives on the room
  object (`packages/shared/src/feed.ts`: `FeedIn` / `FeedInfo {kind: shorts|videos, label, source, paused, by,
  steers}`; storage key `feed`), so everyone sees it. Client `{t:'feed', feed}` starts / steers / pauses (`null` stops;
  a locked queue locks it, `not_host`); the server broadcasts `{t:'feed'}` and sends it in `welcome.feed`. Same source +
  label = pause / resume (the runner stays, unless they left); same kind, other source = a steer (`steers + 1`, the one
  who steered runs it); another kind = a new feed. Sources (`FeedSource`): `topic {q, region?}` (search.list, 100
  units, cached per words + region; ▶ uses `long=1`: no Shorts), `pool {pool, region}` (♾ Discover pool; ▶
  `/api/youtube/chart`: videos.list `chart=mostPopular` by country and category, 1 unit, cached per hour), `like {id}`
  (`/like`, ▶ adds `videos=1`), `channel {c, order?}` and `chanOf {id, order?}` (`/channel?c=` or `?of=<video>`, the
  channel looked up with 1 more unit; ▶ `videos=1`; `order=popular` sorts a page by views with `statistics`, `random`
  is shuffled in the tab). **The runner** (`ui/shorts-feed.ts`, the tab whose member id is `by`) asks `{t:'feed-played'}`
  once (the room's played ids, oldest first), then fills the queue below 3 Shorts / 2 videos with up to 8 / 3 new ids,
  `enqueue` with `feed: true` (`QueueItem.feed`); a start or steer first dequeues the queued `feed` items, so the next
  videos follow it at once. A runner who left: the first remaining person (by member id) who may add takes it over.
  **Memory:** every YouTube item that starts playing is remembered (`feedMemory`, `[id, at][]`, `rememberPlayed`):
  ids only, at most `FEED_MEMORY_MAX` 2000 for `FEED_MEMORY_DAYS` 30, wiped with the room (`deleteAll` + reset in the
  alarm). **UI:** the Queue's `#feed-row` (`ui/feed-row.ts`): no feed → "♾ Shorts feed" / "▶ Video feed"; running →
  label, ⏸ / ▶, 🧭 Steer, ✕. **The drawer (card FD1, owner's pick A, `design/feed-start.md`):** `ui/feed-window.ts` +
  `.css` (a lazy chunk with its own `TEXT`; opened by the Queue row, the Shorts bar's ♾ and SRC2's feed tiles) is a
  `role=dialog` **without** `aria-modal` and without a backdrop, fixed on the right edge below `.topbar` (an upright
  phone: a half sheet, `max-height: 64dvh`, standing on `.ph-tabs`), so the video stays visible. Three steps on one
  screen: 1 ♾ Shorts / ▶ Videos (radio tiles with a line), 2 six pool tiles (`POOL_KINDS`, a line each; dropped under
  820 px tall) or the own box (words / a video link / `@channel`, with "Topic: … / Videos like this one / Channel: …"
  under it; ▶ + a channel shows the order select), 3 country; the `#feed-summary` line ("Will play: … for everyone",
  "replaces Sam's feed") and **only `#feed-start` starts** (tiles and Enter in the box only select). A running feed
  shows "{kind}: {label} · by {name}" with ⏸ / ✕ (tooltip "for everyone"), then four steers whose lines are tooltips +
  `aria-describedby` (📺 more from this channel = `chanOf`, ✨ more like this one = `like`, 🌍 same, other country, 🔤
  new topic), then the picker ("▶ Start this feed instead"; folded behind "Start a different feed ▾" on an upright
  phone or under 700 px tall). Esc / ✕ close with no change, focus back to the opener. **No pill (UI4):** FD1's
  `#feed-pill` above the video is removed; the Queue's feed row (`ui/feed-row.ts`) has ⏸ / 🧭 / ✕. **Host rule:** `RoomSettings.feedHostOnly` (Room rules
  switch `#opt-feedhost`, optional field, no `PROTOCOL_VERSION` bump): the server refuses start, steer and stop from a
  non-host with `feed_host`; pausing / resuming the same feed (`sameFeed`) stays open; guests see no ✕ and the
  drawer's button `aria-disabled` with "🔒 Only the host can start a feed in this room". A stop broadcasts
  `{t:'feed', feed:null, stopper:<member id>}` → everyone's chat line "Robin stopped Sam's feed".
  Test Lab `feed.state` (active feed, mine, steers, remembered, pill), `feed.start` (opens the drawer, picks ▶ 🔥 Popular
  or `<kind> <pool>`, starts through `#feed-start`), `feed.drawer` (the drawer's state). Tests: `feed.test.ts`,
  `e2e/shorts.mjs` (feed part + the host rule + `stopper`), `e2e/search.mjs` (chart / `of=` inputs), harness `feed` (CI
  `site`, computer + phone: select-then-start, right edge / no backdrop, the friend's pill, pause, steer, stop). Shots:
  `feed-drawer`, `feed-window`, `feed-queue`.
  **Card ROOM2 (4), 2 Dec 2026:** a `feed` broadcast that starts a feed or changes its label / kind (not a pause)
  shows everyone, the starter too, one card (`ui/feed-notice.ts` + `.css`, a lazy chunk with its own `TEXT`):
  `#feed-notice` (`role=status`, 7 s, kept while hovered or focused, ✕) with ♾ / ▶, the runner's avatar + "Sam started
  a Shorts feed" / "You started…" / "…steered…", the label large and one line on what a feed does. Never over the
  video: top right in the room view, the empty column left of a Short, a compact strip over the bottom bar on a phone.
  The runner's own `feed.started` / `feed.steered` hints are gone. **(3):** the drawer's `refreshFeedWindow` (any room
  change: queue, feed, rules) waits while the focus is in one of its text boxes and redraws when it leaves; `render`
  itself keeps the focused box's words and caret (the redraw used to put a new box with the caret at its start:
  "yazı" came out scrambled). Harness `room2`.
  **Card QA5 (JS1's first step), 30 Nov 2026:** the runner (`ui/shorts-feed.ts`) is a lazy chunk. The room holds `ui/feed-lazy.ts` `createLazyFeed` (the same API: `info`, `runner`, `remembered`, `set`, `played`, `start`, `startTopic`, `pause`, `stop`, `tick`): it keeps the running feed (`info`, from the welcome and `feed`) so the Queue row (`feed-row.ts`), the ♾ button and the feed drawer (`feed-window.ts`, type `LazyFeed`) draw without the chunk; the chunk loads when a feed runs in the room (`set` with a feed) or someone starts, pauses or stops one, and gets what came before (`set`, `played`). Test Lab `feed.region` is registered by the facade and runs `feedRegion(info)` in the chunk (loaded on first call); `feed.state` stays in `feed-row.ts`.
- **YouTube search (0.9.90.4, `packages/shared/src/youtube-search.ts`, Worker `src/youtube.ts`, site `ui/search.ts`):**
  words instead of a link + Enter in the link box → `POST /api/youtube/search?hl` with the words as a form body `q` (since 0.9.96.20, security M6: never in the logged address; `wordsRequest`, `readWords`; Vimeo and radio search the same) (only on Enter, never while
  typing). The Worker holds the key (`YOUTUBE_API_KEY`, a `production` environment secret; the deploy job uploads it with
  `wrangler deploy --secrets-file`; without it the answer is `{error:'off'}`, as locally and in CI), calls search.list
  (`type=video`, `videoEmbeddable`, 12 results) + videos.list for durations = 101 of the 10 000 free daily units
  (≈ 100 searches/day). Same words + language are answered from `caches.default` for 24 h; a quota error is remembered
  for 10 min (refused calls cost nothing, so search reopens by itself after YouTube's midnight-Pacific reset); only
  calls that reach YouTube count against `SEARCH_LIMIT` (10/min per IP hash); a foreign `Origin` gets 403. Answers:
  `{items:[{id,title,channel,duration,live,short?}]}` or `{error: quota|busy|off|failed}` (`short`, 0.9.91.12: videos.list
  also asks `player` with `maxWidth=100`; an embed taller than wide + ≤ 180 s = a Short, marked 📱 in the list and
  opened in the Shorts view; the cache key is `yt-search4`) (each has a friendly note; links
  always still work). The thumbnail is built from the id (`i.ytimg.com`, already in the CSP); the page also caches
  full answers in memory. A row adds to the queue (plays at once in an empty room), "▶ Şimdi aç" loads it. Privacy
  policy has a "YouTube search" section (YouTube API Services, YouTube Terms, Google privacy policy). Every YouTube result
  list (search, the Shorts view's ＋ Add search, the ♾ Discover window) ends with `.yt-attrib`: **YouTube's own full logo**
  (YTQ1, 0.9.97.140; YouTube Branding Guidelines: the logo beside the API results, linking to YouTube; `ui/yt-logo.ts`
  `ytLogo()` / `ytLogoHtml()`, `a.yt-logo` → youtube.com, never over the player). The files are YouTube's PNGs byte for
  byte (`public/brand/yt_logo_fullcolor_{white,almostblack}_digital.png`, originals and rules in
  `docs/internal/youtube-audit/brand/`), only scaled by the browser: `YT_LOGO_HEIGHT` 40 px with the clear space inside
  the file, so the drawing is 20 px tall (the brand page asks 100 px; it can't fit the 260 px Shorts windows or a phone,
  Planner's call, written in the audit's self-check row 8). White wordmark on the dark themes, Almost Black on Matinee
  (`room.css` hides `.yt-logo-w` / `.yt-logo-a` by `[data-theme]`). Then "Results from YouTube ·
  YouTube Terms of Service" (Y1). A quota increase needs Google's API compliance audit (card YTQ1; the pack is
  `docs/internal/youtube-audit/`). Test: `scripts/e2e/search.mjs` (live: real results or
  `quota`).
  **First ideas and "Show more" (card FROM-APP-2, 2 Jan 2027; the app had them):** both live in the lazy `ui/search-list.ts`
  with their own `TEXT`. `ideas()`: a press into the empty box (or ⠿ YouTube) while nothing is on and nothing waits shows
  six words to start with in the results' place; never by itself when the room opens, gone with the first letter, and
  nothing is asked of YouTube before one is pressed. `moreButton()`: an answer with `next` has "Show more" under the list,
  which asks `&page=<next>` (one search of the day's limit, only on a press), adds what is new to the list and to the
  answer the page remembers, and puts the focus on the first new row.
- **TikTok (0.9.91.19, PDF item 2, `players/tiktok.ts`):** `{kind:'tiktok', id, user?}` (optional new kind, no version
  bump: `cleanMedia` validates `TIKTOK_ID` / `TIKTOK_USER`). Links: `tiktok.com/@user/video/<id>`, `/v/<id>`,
  `/embed/v2/<id>`, `/player/v1/<id>` (`parseTikTok`); short share links `vm.` / `vt.tiktok.com` go through the
  Worker (`/api/tiktok/resolve`, `tiktok.ts`: follows redirects only on tiktok.com, cached a week, `SEARCH_LIMIT` on
  real lookups). Played in TikTok's official embed player `https://www.tiktok.com/player/v1/<id>` (TikTok's own bar,
  `rel=0`, no fullscreen button) driven by its postMessage API (`x-tiktok-player`: play / pause / seekTo / mute /
  unMute; onPlayerReady / onStateChange / onCurrentTime / onMute / onError; commands wait for ready). Always the
  Shorts view (`isShortItem`), loops like a Short, always 1× (`maxRateFor` → `TIKTOK_RATE`; the server lowers the rate
  when one opens). Titles from TikTok's oEmbed (needs the @handle; else "TikTok · @user"). CSP `frame-src
  https://www.tiktok.com`. Privacy policy "TikTok videos". The cloud can't reach tiktok.com: harness
  `scripts/harness/tiktok/run.cjs` replaces the player with a fake page speaking the same protocol (8 checks); the
  real player is the owner's check.
  - **Many links with TikToks (card SH1 item 4):** `parseMediaList` also takes `vm.` / `vt.tiktok.com` share links;
    they come back in `items` as strings, in paste order, at most `TIKTOK_SHORT_MAX` (8, the Worker allows 10
    lookups a minute; more are `skipped`); `media` keeps only the links that need no lookup. `room.ts` `addMany`
    walks `items` in order, looks each share link up (`lookupTikTok`, one at a time), sends 300 ms apart and shows one
    `tiktokResolveFailed` note for any that fail. While a TikTok plays, the ♾ window's Shorts tab shows `#feed-tiktok`
    (card SH2's `ui/feed-window.ts`: no public feed, add or share links); there is no TikTok search or feed. Harness
    `scripts/harness/shorts-mixed/run.cjs` (CI job `site`): a pasted YouTube / TikTok share link / TikTok / YouTube
    list swipes through in that order on a computer (↓) and a phone (▼), the share-link lookup stubbed; each TikTok's
    `shorts.state` `start` must read 0 (card SH1 (2)).
- **Vimeo (card P1, `players/vimeo.ts`):** `{kind:'vimeo', id, hash?}` (optional new kind, no version bump: `cleanMedia`
  validates `VIMEO_ID` / `VIMEO_HASH`). Links (`parseVimeo`): `vimeo.com/<id>`, `/<id>/<hash>` (unlisted),
  `/channels/<c>/<id>`, `/groups/<g>/videos/<id>`, `/showcase|album/<n>/video/<id>`, `player.vimeo.com/video/<id>?h=`;
  other Vimeo pages stay film pages. Played in Vimeo's own embed player `player.vimeo.com/video/<id>?h&dnt=1` (its own
  bar; no `fullscreen` in `allow`, the room's fullscreen holds it) driven by player.js's postMessage protocol spoken
  directly (no SDK script; wire format in `packages/shared/src/vimeo-protocol.ts`, unit tested, matching @vimeo/player
  2.30): `{method, value}` out (`addEventListener` per event after ready, `play` / `pause` with `value: {}` like
  player.js, `setCurrentTime`, `setMuted`, `getDuration`, `ping`), `{event, data}` / `{method, value}` in, objects or
  JSON strings; ready = the `ready` event or the answer to our `ping` (`{method:'ping'}`). **Autoplay (card
  SRC3-fix1):** only `NotAllowedError` on `play` = blocked ("Start watching", `vimeoPlayFailure`); `PasswordError` /
  `PrivacyError` = the video's error; anything else, and no "play" back within `PLAY_CONFIRM_MS` (Vimeo loads the
  video on its first play), settles `'ok'` and the engine asks again (before the fix a slow first play read as blocked:
  the owner's "prompt + Loading the video" on live). `play` / `playing` events and three advancing `timeupdate`s in a
  row mark it playing. The engine's `onAutoplayCleared` hides the prompt when the player plays after all (late, or
  from Vimeo's own bar; any player); `watchLoading` shows no "Loading the video…" while the prompt waits
  (`engine.isAutoplayBlocked()`). Test Lab `player.autoplay` (reads prompt / loading note / engine state; `block` acts
  as a refusal, `engine.labBlockAutoplay`); harness `scripts/harness/vimeo-autoplay/run.cjs` (CI job `site`: slow
  start, refusal + one click + later seeks, play from Vimeo's bar, the lab command). Since card AP1 a refusal is first
  retried **muted** on every site player (see "The muted start when the browser refuses sound"). **Letterbox (part 2):** our pages are `color-scheme: dark`; a light,
  transparent embed (Vimeo's default `transparent=1`) in a dark-scheme frame gets an opaque white canvas from Chrome
  (white side bars on a 4:3 video). `room.css` `.slot iframe { color-scheme: light }` makes every player frame either
  transparent over our `#000` or dark; `player.autoplay` reports `frame: {host, scheme}`; harness
  `scripts/harness/player-letterbox/run.cjs` (CI `site`; Vimeo, SoundCloud, Twitch). TikTok: still `buffering` when
  `PLAY_CONFIRM_MS` runs out = a slow start, not blocked. SoundCloud's widget never reports a refusal, so its timeout
  still reads as blocked; `onAutoplayCleared` takes the prompt away once it plays. **Box ratio (part 3, owner: "the box takes the
  video's ratio"):** `PlayerAdapter.getAspect?()` (picture width ÷ height or null; html5 / HLS `videoWidth/Height`,
  Vimeo `getVideoWidth` / `getVideoHeight` after ready and on the first play; YouTube, SoundCloud, Twitch none);
  `boxAspect` (`packages/shared/src/player.ts`, unit tested: null for unknown or within 3% of 16:9, clamped 9:16 …
  21:9). `room.ts` `watchAspect` asks every 300 ms for up to 20 s after attach and sets `#theater.has-ar` +
  `--video-ar`; `closeCurrent` clears it. `room.css` (computer only, `min-width: 861px`, not phone / tablet / Shorts /
  film page / fullscreen / cinema): the box keeps its height, `aspect-ratio: var(--video-ar)` on the content box,
  centred (`align-self`), `max-width: calc(100% - 58px)` (a wider picture keeps the full width with thin black bands);
  the shown rail is `padding-right: var(--rail-w)` so the box grows by it and the picture keeps its ratio; a table in
  the video's place (`#game-stage.stage`) gets the full box back. Cinema mode: `--cw` and the box height use
  `var(--video-ar, 16 / 9)`. Test Lab `player.autoplay` (`picture`, `boxRatio`); harness `scripts/harness/video-aspect/run.cjs` (CI `site`).
  The "Start watching" text says "Your browser didn't let the video start by itself." (Planner pick, EN + TR). `seekNoise: false` (a seek
  gives `seeked`, no play / pause). Always 1× (`VIMEO_RATE`; speed only on paid accounts). Room view, gets the
  countdown. Titles from Vimeo's oEmbed (`titles.ts`), title key `vm:<id>`. CSP `frame-src https://player.vimeo.com`.
  Privacy policy "Vimeo videos". Harness `scripts/harness/vimeo/run.cjs` (fake player, 12 checks); the real player is
  the owner's check.
- **Podcasts (card P2, 0.9.96.5 → removed by card UI6d, owner 23 Nov 2026: "not needed now"):** the "🎧 Podcasts"
  button on YouTube results, the ⠿ picker's 🎙 Podcasts tile, `ui/podcasts.ts`, the Worker's `/api/podcasts/search` and
  `/api/podcasts/episodes` (`apps/server/src/podcasts.ts`), shared `podcasts.ts` (+ its unit test), e2e `podcasts.mjs`
  and harness `podcasts` are gone, with their EN / TR texts. **Kept on purpose:** `{kind:'html5', url, poster}` (the
  optional `poster`, only `https://*.mzstatic.com`, `POSTER` in `protocol.ts`; the html5 player shows it) and the CSP
  `img-src *.mzstatic.com`, so an episode already in a saved queue or history still plays with its art; no protocol
  change. Privacy policy "Podcast episodes" + a dated change line in both languages; help page; README.
- **Search box source picker (card SRCPICK, 26 Nov 2026, `ui/source-pick.ts`, built by `sources.ts`):** inside the
  room's search box, at its left edge, `#src-pick` "▶ YouTube ▾" (icon + short name + ▾; `#media-input` sits in a
  `.media-field` wrapper, the button is absolute in it and a `ResizeObserver` sets the input's `padding-inline-start`
  from the button's width, so typed text starts after it in every language). A menu button (`aria-haspopup=menu`,
  `aria-expanded`, label "Searching {source}. Change where to search"): `.src-pick-pop` holds `#src-pick-menu`
  (`role=menu`, four `role=menuitemradio` rows with `aria-checked` and a ✓: ▶ YouTube, 🎞️ Vimeo (+ "not available yet"
  when `/api/vimeo/status` says off), 📻 Radio, 🌐 Web; no podcasts) and, outside the menu's items, the footer
  "Pasting a link from any site also works". Keys: Enter / Space / ↓ open on the current source, ↑ on the last; ↑ ↓
  Home End move; Enter / Space pick (focus back in the box); Esc closes (focus on the button); Tab or a click outside
  closes. The pick is `sources.ts` `choose`, the same one ⠿'s big tiles make: for this page only, never stored (card
  SET1), a reload is on YouTube. Styles in `room.css` (`.media-field`, `.src-pick*`; the box's flex rules moved from
  `.media-form input` to `.media-form .media-field`, also in `tablet.css` and the phone's `.ph-panel` rules). Texts
  `srcpick.*` (EN + TR). Test Lab `search.source` (state; an argument picks a source). Harness `srcpick/run.cjs` (CI
  `site`: laptop keyboard only, Vimeo picked → Vimeo's stubbed results, Esc, reload → YouTube; iPhone 13 in Turkish:
  inside the box, the list on screen, a tap picks Radio). Shots `search-source`.
- **Card ROOM-POLISH (7 Dec 2026), small copy and look fixes:** my own table's head says "· started by you"
  (`game.byYou`; short form `you`); a table's ⤢ is titled "Cinema mode" / "Leave cinema mode" like the room's own
  (`game.bigger` / `game.smaller`); the Sources picker's ✓ (the search box's source; it read as "playing now") comes with
  that tile's line "In the search box" (`inBox`) and the title "The search box searches here"; each tile keeps its
  line (one line, ellipsis) down to a 63 px content box (badge 28 px, line 11.5 px under 84 px; a phone's sheet shows
  them too), names are one line and shrink with the tile (`clamp(12.5px, 8.6cqw, 15px)`); TR queue toggle "Bitince sıradakine geç"; Sea Battle's setup card's gaps give way
  in a short box so it ends above the box's foot; a card centred on the player (`.end-card`) stays left of the rail;
  the screenshot songs' thumbnail is `clamp(110px, 28%, 180px)` wide; a phone's dialog backdrop is 72 % black; the
  stream's free window in the Shorts view keeps clear of the Shorts bar too (`live-float.ts` `clearOfPlayer`). Test Lab
  `polish.copy` (lab-page.ts) writes these facts as JSON.
- **⠿ Sources picker (card SRC1, 0.9.97.136; card SRC2 "What are we watching?", 17 Nov 2026):** a ⠿ button after the
  link box (`#media-sources`, computer room and the phone's 🔍 Search tab, since `#media-form` moves there) and the
  empty room's "🔍 Search a video" (`#empty-sources` in step 2 on a computer, `#empty-search` on a phone after the
  Search tab shows) open one picker, built by the lazy chunk `ui/sources-pop.ts` (`createPicker`; its own `TEXT` pair,
  checked by `check-game-text.mjs`) with `ui/sources.css`. Design: `docs/internal/design/source-picker.md` option A.
  - **Layout:** `#sources-pop.srcp` (`role=dialog`): a head (the theme's mascot, "What are we watching?"), a chip row
    (All · Videos · Shorts · Music · From a link, `aria-pressed`; the chip resets to All on each open; Games only
    under All), a `role=list` grid of 11 `.sources-tile` buttons (`data-source`: youtube, shorts, videos, tiktok,
    vimeo, ytmusic, radio, link, web, extension, games; UI6d took 🎙 Podcasts out; our own glyph in an `--accent` ring + the
    name + one line, never a brand logo), one dashed row `.srcp-subs` "🎬 Subscription services · Coming" (UI4: no
    service named; a press writes how it will work in the status line), a status line and ✕ last in the Tab order.
    UI4: the block is centred in its place (`justify-content: center`, head and rows ≤ 900 px wide; `sources.picker`
    writes `balance` top / bottom) on an opaque `--surface` over `--bg`. Brand marks (UI4 check): YouTube / YouTube
    Music need YouTube's brand-use approval and its minimum sizes, TikTok needs prior written permission, Vimeo allows
    descriptive use under its API Addendum and media kit, Dailymotion publishes no rules: every tile keeps our glyph. Arrow keys move in 2-D (columns
    read from the grid), Esc / ✕ close and give the focus back to whatever opened it; a redraw keeps the focus.
  - **Placement** (`room.ts` `placement()`, settled by `sources-pop.ts` `settle`): a phone room (`html.ph-room`) →
    `sheet` (fixed bottom sheet standing on `.ph-tabs`, 3 a row, the name only; sideways 6 a row); nothing loaded →
    `video` (over `#theater`, 4 a row, ≤ 128 px tall tiles); any item inside the extension's shell → `side` (absolute
    over `.room > .side`, 3 a row; a hidden side panel is shown first with `#side-toggle`, hidden again on close), the
    film is not ours to move; any other loaded item (computer, tablet) → `dock`.
  - **Dock (card SRC-DOCK, owner, 6 Dec 2026):** one place for ⠿ on a computer: `dock` opens the picker in the video's
    place (`video`) and `ui/video-dock.ts` (in the picker's lazy chunk) moves the loaded video to the lower part of the
    side panel meanwhile. **Layout only:** an empty spot `.video-dock` (`aria-hidden`) goes above `#chat-form` when the
    chat shows (the side panel's chat tab, or an upright tablet's chat column), else at the end of `.tabs-card`;
    `#player.docked` gets `position: fixed` with the spot's box, re-measured every frame while open (a tab, a new
    message or a resize moves the spot; the box is corrected by what it really got). The player node, its iframe /
    `<video>` / canvas are never moved or re-created (a moved iframe reloads), so it plays on in sync. Height 16:9 of
    the panel's width; a player in a frame (YouTube, Vimeo, Twitch, TikTok) at least 200 px (YouTube's 200 × 200
    minimum; letterboxed). `html.video-docked .theater { z-index: 801 }` (video-dock.css; above the cameras' free window, 800): `.player-wrap` paints as its own
    layer, so the fixed player can't rise above the side panel alone; the picker stays on top inside the theater and
    nothing of ours is over the docked player. A hidden side panel (cinema) is shown for the time. While docked a
    click in the side panel doesn't close the picker (tabs and chat stay usable) and Esc from there (a tab, an empty
    box) closes it; ✕, Esc and a tile close it as before and the video goes back. `dockVideo` refuses (full screen,
    the Shorts view, no visible place ≥ 200 px wide, nothing in `#player`): then today's place, `side` for a player in
    a frame, `video` otherwise. §7 "the frame belongs to one thing per person": the picker is not a game or stream, so
    the video is moved, not unloaded. Test Lab `sources.dock` (`open` keeps it open: placement, `dock` {docked, spot,
    player, media boxes}, `sameNode`), scenario `scenario.sourcesDock` (a friend, the sync test, docked, in sync,
    back on close).
    The host gets `.srcp-host` (`position: relative`). Tiles shrink with `grid-auto-rows: minmax(…)`; a container
    query hides the line under the name, then shrinks the badge, so no size scrolls.
  - **Tiles:** source tiles (YouTube, Vimeo, 📻 Radio, Search the web) set the search source, `aria-pressed` + a ✓
    on the one in use, close, focus the box with "Type here: the search uses …". Actions: ♾ / ▶ feeds →
    `openFeed('shorts' | 'videos')` (SH2's window); ♪ TikTok → the SR2 door below; YouTube Music (CR2 is live) and
    Paste a link → close and focus the box with a paste hint; Any film page → `/extension.html` in a new tab; Games →
    the phone's Games tab or `pressMoreGame()` (the hall). Dailymotion is **Coming** (DM1): the word on the tile and in
    its name; a press writes "Dailymotion is coming soon." in the status line and keeps the picker open.
  The source lasts for this page only (card SET1, owner, 22 Nov 2026): every room opens with `youtube`; the old
  remembered `localStorage` `searchSource` is removed by `createSources` and never read. The room becoming mine
  (`swm-joined`) calls `sources.ready()` once, right away (never later, so it can't take the keys from someone who
  already clicked the video): on a computer the box takes the focus unless something else already holds it; not on a
  touch screen / phone layout (no keyboard popping up), the film page's overlay or a TV. **Card SET1b (Planner, 23 Nov
  2026; KB1's "keys work without clicking"):** only in an empty room: with a video loaded (`roomState.item`) or queued
  (`queue.items`) `ready(true)` skips the focus, so Space / arrows / T work at once. And when a video starts while the
  box holds the focus with nothing typed, `applyState` (new `itemId`) calls `releaseReadyBox()` (`ui/keys.ts`, also
  used by `addGameKeys`), which blurs it; typed words keep the cursor. `sources.state` (Test Lab) adds `focused` and
  `readySkipped` (true: the room opened busy, or overlay / TV). Harness: `scripts/harness/keys` (SET1b block). The source sets the box's placeholder (`sources.ts` owns it; `#media-input` has no `data-i18n-placeholder`, `langchange` relabels).
  `room.ts` `searchWords` sends typed words where ⠿ points:
  - **YouTube:** today's `search.search` (unchanged).
  - **Vimeo:** `search.vimeo` → lazy chunk `ui/vimeo-results.ts` (own `TEXT`, checked by `check-game-text.mjs`, the
    YouTube rows' classes) → `POST /api/vimeo/search` (words in the body) → Worker `vimeo.ts`: Origin check,
    `normalizeQuery`, no `VIMEO_TOKEN` → `{error:'off'}`, a day's cache by the words, `SEARCH_LIMIT` for real calls,
    then `api.vimeo.com/videos` with the token only in the `Authorization` header (`vimeoSearchUrl`, `fields` limited);
    `parseVimeoSearch` (`packages/shared/src/vimeo-search.ts`) keeps only `privacy.view=anybody`,
    `privacy.embed=public`, playable videos, max 12, id / title / user / duration / an `i.vimeocdn.com` thumbnail
    (CSP `img-src`). A pick plays as `{kind:'vimeo', id}` in our Vimeo player. `GET /api/vimeo/status` → `{on}` lets the
    tile say "Not available yet" before a search; a search answering `off` says the same and points to ⠿.
  - **Search the web:** `window.open('https://www.google.com/search?q=<words>', '_blank', 'noopener')` (Google, the owner's pick in 0.9.97.137; one engine, no site
    filter or list), the box empties, and the next `visibilitychange` / `focus` back in the room focuses it with the
    "Found a video? Paste its link here." hint. No in-page browser, no scraping.
  - **♪ TikTok (card SR2):** a tile, not a source (no `aria-pressed`, the pick
    stays): TikTok has no search API. It opens `tiktokUrl(words)` (`https://www.tiktok.com/search?q=<words>`, the home
    page with no words or a link in the box) with `window.open(..., '_blank', 'noopener')`; on a phone the TikTok app
    takes the link when installed. Coming back (`visibilitychange` / `focus`) shows `#sources-paste` "📋 Paste and play"
    (a sibling after `#media-form`, borrowed into the phone's Search tab with it; it hides after 2 minutes or on any
    submit). A tap reads `navigator.clipboard.readText()` (the browser may ask; refused or empty → the box gets focus
    with "Paste the video's link here"), puts the text in the box and `requestSubmit`s with the box's "Play now" button:
    one link plays, several queue after the first. No TikTok logo (a plain ♪), no scraping, no extension.
  Test Lab `sources.state` (source, Vimeo on, last search or TikTok action, `pasteShown`), `sources.picker` (open,
  placement, `dock`, chip, tiles shown, columns, smallest tile, box, on screen, scrolls, last tile, status line),
  `sources.open`, `sources.dock`. Deploy: GitHub secret `VIMEO_TOKEN` (an unauthenticated
  Vimeo app token, scope public) goes up with the other Worker secrets. Tests: `vimeo-search.test.ts`, e2e
  `search.mjs` (Vimeo input checks, `off`, status, no token in an answer), harness `scripts/harness/sources` (CI
  `site`: computer EN + phone TR, stubbed Vimeo → plays, web tab, paste hint, `off` tile, SR2's row tap / ＋ Queue,
  TikTok tab and Paste and play; SRC2: the empty room's door, 12 tiles / columns / no scroll, chips, Coming, 2-D
  arrows + Esc focus return, ▶ Video feed, SRC-DOCK over a Vimeo and a (stand-in) YouTube video: docked above the
  message box, the same node, ≥ 200 × 200, never covered, back on Esc, cinema mode shown and hidden again, 🎮 Games). Shots: `sources`, `sources-youtube`, `sources-music`.
- **Results rows (card SR2):** every results list under the link box (YouTube `ui/search.ts`, Vimeo
  `ui/vimeo-results.ts`, radio stations `ui/radio.ts`) builds its rows with `ui/result-row.ts` `resultRow`: the
  row's `.search-main` button plays now (`'load'`, the list closes and the box empties; on a phone the Search tab goes
  back to the Room tab, `phone-room.ts`), and `.search-queue` "＋ Queue" / "＋ Sıraya" queues (`'enqueue'`; `room.ts`
  `addMedia(..., fromList)` keeps the box's words and the list open; the button reads "✓ Added" for 2 s). Arrow keys
  still move between rows' `.search-main`; Tab reaches the queue button. `resultRow`'s last argument `tail` (the length,
  "LIVE") sits in `.search-meta-tail`, which never shrinks: a long channel name takes the ellipsis (QA26; `sources`
  harness checks it). The list's styles are `ui/search-list.css`, loaded with the tiny `ui/search-list.ts` chunk on the first
  search (room CSS budget); context rules (film page, Shorts view, phone tab) stay in `room.css`. Test Lab
  `search.results` (each row's title, play name, queue label and sizes). The Shorts bar's "＋ Add" search
  (`shorts-search.ts`) is a queue-only list and keeps one tap = queue.
- **Media kinds:** `youtube`, `html5`, `tiktok`, `vimeo`, `soundcloud`, `twitch`, `live` and `test` play on the site; `page` (any other web address) plays on the film
  site itself, everyone in their own tab, with the room overlay opened by the extension (see "Shell").
  `html5` = a link whose path ends in a file extension the browser plays (`VIDEO_FILE` in `media.ts`): video
  (`.mp4 .m4v .webm .ogv .ogg .mov`) and, since card SRC3, audio (`.mp3 .m4a .aac .oga .opus .flac .wav`,
  `AUDIO_FILE` / `isAudioFileUrl`). An audio file without cover art shows `AUDIO_POSTER` (`players/html5.ts`,
  `public/audio-poster.svg`, a music note; a file, not a `data:` URI, for the room's JS budget) as the video's poster,
  class `audio-cover`. No protocol change: it is the same `html5` kind.
  Test Lab `player.<kind>` (`players/lab.ts`, titles in `ui/lab-texts.ts`): writes what a link (argument or a fixture)
  parses to and what plays here now; it loads nothing, so the sweep can run it. One fixture per SRC3 source.
- **SoundCloud (card SRC3):** `{kind:'soundcloud', user, track, secret?}` (optional new kind, no protocol bump;
  `cleanMedia` checks `SOUNDCLOUD_SLUG`, `SOUNDCLOUD_SECRET` = a private track's `s-…` key). `parseSoundCloud`
  (`media.ts`) takes `soundcloud.com|m.|www./<user>/<track>[/s-key]` only; profiles, sets, likes and SoundCloud's own
  pages stay `page` (a set would move on inside the widget where the room can't follow). `players/soundcloud.ts`
  (lazy chunk) puts `w.soundcloud.com/player/?url=<track page>&auto_play=false&visual=true…` in an iframe and speaks
  the Widget API's postMessage protocol directly (no `api.js`): host sends JSON strings `{method, value}` (`play`,
  `pause`, `seekTo` ms, `setVolume` 0–100 for mute, `getDuration`, `addEventListener`); the widget answers
  `{widgetId, method, value}` (`ready`, `play`, `pause`, `seek`, `finish`, `playProgress` `{currentPosition}` ms,
  `error`, getter answers). No "play" back within 4 s = autoplay blocked. Always 1× (`SOUNDCLOUD_RATE`), gets the
  3-2-1 countdown. Title: the server asks SoundCloud's oEmbed (`titles.ts` `oembedTitle`, `titleKey` `sc:user/track`).
  CSP `frame-src https://w.soundcloud.com`; privacy policy line (EN + TR). Harness: `scripts/harness/players/run.cjs`
  (site job, "More players"): a fake widget, link → both players, play / pause / play / seek reach the other person.
- **Twitch and Kick (cards SRC3, SRC4):** `parseStream` (`media.ts`): `twitch.tv/videos/<n>` / `player.twitch.tv/?video=v<n>`
  → `{kind:'twitch', video}` (synced); `clips.twitch.tv/<slug>`, `twitch.tv/<ch>/clip/<slug>`, `clips.twitch.tv/embed?clip=`
  → `{kind:'twitch', clip}`; `twitch.tv/<ch>` / `?channel=` → `{kind:'live', site:'twitch', channel}`;
  `kick.com/<ch>` / `player.kick.com/<ch>` → `{kind:'live', site:'kick', channel}` (Kick has no embed for past
  broadcasts or clips: those stay `page`; `isKickPage` makes the "web page" dialog say so, `extDialog.kickText`, and the
  extension syncs them on Kick itself). `NOT_CHANNEL` keeps the sites' own pages out. Optional kinds, no protocol bump
  (`TWITCH_VIDEO`, `TWITCH_CLIP`, `LIVE_CHANNEL`). `players/twitch.ts` (lazy chunk) `createStreamPlayer`:
  - a past broadcast (`vod`) or a Twitch live channel (`live`, card SRC4):
    `player.twitch.tv/?video=v<n>|channel=<ch>&parent=<location.hostname>&autoplay=false`, driven by the shared state
    machine `packages/shared/src/twitch-player.ts` (`createTwitchControl`; the web adapter only wires the frame's
    messages, checked for origin and source). Twitch's embed protocol spoken directly (no `embed/v1.js`; Twitch
    documents only `Twitch.Player`, so the protocol could change: the harness fake is the contract we rely on): commands `{namespace:'twitch-embed-player-proxy', eventName: 2 pause
    | 3 play | 4 seek s | 10 muted | 11 volume}`; events `{namespace:'twitch-embed', eventName: ready | play | playing
    | pause | seek | ended | offline}` and `UPDATE_STATE` `{currentTime, duration, muted, volume}`. Twitch seeks only
    while playing (a seek while paused is held until the next play) and snaps to its segments: the gap after our own
    seek (≤ `TWITCH_SNAP_SECONDS` 6) is taken off the reported time so the engine does not jump again and again; a
    position report far from our target within `TWITCH_SEEK_WAIT_MS` (3 s) is one sent before the seek landed and is
    skipped (it used to make a held seek run twice). 1×, 3-2-1. `live`: play / pause both ways (Twitch's own bar too;
    Twitch plays from the live edge again); the reported time is our own clock, so nothing is ever seeked and
    `getDuration` is 0. Scenarios: `sync-engine.test.ts` "Twitch (card SRC4)" (the real state machine against a fake
    Twitch with snapped seeks).
  - a clip or a Kick live channel: `follower` adapter (no official control API: Twitch documents none for clips,
    Kick's player reads only `autoplay` / `muted`; the room's play / pause, Space / K, still drive it). The frame stays `about:blank` until the room plays,
    then opens with autoplay (everyone's clip starts together; live is live) and goes blank on pause; it reports the
    engine's own time back, so it never shows a gap. No "ended" (the room does not move on by itself).
  **Twitch plays only while no part of its frame is hidden** (17 Dec 2026: "Start watching" never started a VOD):
  it refuses a play, without a word, and pauses by itself while anything lies over it (an empty click-through layer
  counts), a rounded corner clips it, or a neighbour's edge shares a fraction of a pixel with it. So the frame gets
  `data-twitch` and the video's place `.player-wrap.twitch-on` (`room.css`): no flying-emoji layer, logo intro or
  action notice over it, no rounded corners, 2 px clear of the rail, never under a resting rail. "Start watching"
  waits `TWITCH_UNCOVER_MS` (300 ms, `room.ts`) after hiding itself before it plays. A pause while the person is not
  in Twitch's frame (`TwitchLink.inFrame`: the frame has the focus after a click or tap in it) is Twitch's own: it
  never reaches the room, and the play is asked again every `TWITCH_RESUME_MS` (1 s) until Twitch plays; the engine
  then seeks it back to the room's time. Scenarios: "Twitch pausing by itself …", "a room pause stops asking …";
  harness `players/run.cjs` (nothing over or touching the frame at 1280, 1100, 940 px; a pause by itself stays
  local).
  `parent` is the page's own host name, so it works on workers.dev and on any later domain. Twitch's player needs at
  least 400 × 300 px (narrow upright phones may show its "too small" note); Twitch / Kick show their own ads and
  mature-content click-throughs. Titles: none from the server (no keyless service); the queue shows `Twitch · <n>` /
  `🔴 <channel> · Kick`. CSP `frame-src` `player.twitch.tv clips.twitch.tv player.kick.com`; privacy policy line (EN +
  TR). Test Lab `player.twitch`, `player.kick` (also write `sync`: `full` / `play-pause` / `start-together` /
  `room-only` / `extension`). Harness: the same `players/run.cjs` (fake Twitch with snapped seeks; a Twitch live
  channel's play / pause between Alex and Sam with no seek; the Kick past-broadcast dialog; fake Kick).
- **HLS streams (card SRC3):** an `.m3u8` link is the `html5` kind (`VIDEO_FILE`, `isHlsUrl`). `players/html5.ts` gives
  it to the `<video>` itself where the browser plays HLS (Safari, iOS, current Chrome:
  `canPlayType('application/vnd.apple.mpegurl')`), else loads `players/hls.ts` with `loadChunk` (hls.js 1.7.4 light
  build, Apache-2.0, ≈ 115 kB gz, only for a room that plays HLS; `third-party-notices.txt`), which attaches the stream
  to the same `<video>` (`enableWorker: false`: `worker-src` has no `blob:`), so the engine syncs it like a file. hls.js
  fetches the playlist and pieces itself: CSP `connect-src 'self' https:` on the room's path only (`/r/*` in
  `_headers`, which first removes the general policy with `! Content-Security-Policy`; every other page keeps
  `connect-src 'self'`, security review 5, R5-1), and the stream's host must send CORS. A
  fatal hls.js error shows the player error. `players/hls-light.d.ts` types the light build. Test Lab `player.hls`.
  Harness: `players/run.cjs` plays a real VP9 fMP4 stream (`scripts/harness/players/hls/`, served at a fake https
  host) with one person forced onto hls.js and one native; a seek reaches the other.
- **Web radio (card SRC3):** the ⠿ picker's 📻 Radio tile (source `radio`: typed words search stations; it holds the
  "Dailymotion · Coming" place until DM1, Planner 22 Nov 2026: 15 tiles don't fit the grid, so 🔗's line says "Video,
  music or live link" for SoundCloud / Twitch / Kick) or "📻 Radio" on the link box's results (`search.ts` `radio`) → `ui/radio.ts` (lazy, own `TEXT`)
  → `POST /api/radio/search` (words in the body) → `apps/server/src/radio.ts` asks Radio Browser
  (`all.api.radio-browser.info/json/stations/search?name=…&hidebroken=true&order=clickcount`, keyless, `User-Agent:
  Moviemigo/1.0`), cached 1 h per words, `SEARCH_LIMIT`. `packages/shared/src/radio.ts` `parseRadioBrowser` keeps https
  streams with `lastcheckok`, no HLS, codec MP3 / AAC / AAC+ / OGG / OPUS, deduped, ≤ `RADIO_RESULTS` 20;
  `parseRadioAnswer` checks the answer again in the page. A station is `{kind:'radio', url}` (optional kind, https only,
  `isPublicMedia`; the `load` / `enqueue` title is accepted for it: the station's name, which the server's `withHost`
  follows with the stream's host, "Station · stream.example", security review 5, R5-4). `players/radio.ts` (lazy): a
  `<video>` with `AUDIO_POSTER`, class `radio-stream`; a live stream has nothing to seek, so it reports the engine's
  own time; play opens the stream fresh (`src` = url), pause closes it (`src` removed). Its own commands report
  their play / pause event (the engine counts the events its commands cause; the Twitch / Kick `follower` does the
  same); a press on the browser's controls plays / pauses the room; the browser's "pause" from reopening the stream
  (`readyState` 0) is ignored. 1×, no countdown, no "ended". `.search-head` wraps on a narrow phone. Privacy policy
  line (EN + TR). Test Lab `player.radio` (the stream open or not). Harness: `players/run.cjs` (stations stubbed, a WAV
  as the stream: plays for both, pause closes it for the other, play reopens it).
- **Extension rules:** does nothing while not in a room (frames check `LIVE_KEY`). While some tab has a room's film, every
  tab's frames ask the background once (a film tab may land on any site); only the film tab's look for a video, the
  others hear `idle` and sleep without a look at their page (E9-5, `hostile.mjs` part `quiet`). The background picks the best video (based on the frames' scores). The extension has no UI of its
  own; the only things it adds to a page are the overlay iframe and, when autoplay is blocked, the "İzlemeye başla"
  card (closed shadow DOM). **Which frames (card NIGHT1):** `content.js` runs in every frame (`all_frames`), also
  in frames a page builds itself: `match_about_blank` (about:blank + `document.write`, `srcdoc`) and
  `match_origin_as_fallback` (a frame loaded from a `blob:` / `data:` address, matched by the page that made it;
  without it the video in such a frame was found by nobody and play / pause never reached it). Our own site stays out
  by `exclude_matches` and `ancestorOrigins` as before. `film-server.mjs` pages `/written`, `/srcdoc`, `/blobframe`;
  `real-sites.mjs` runs them with the real demo pages. A clip under 60 s ranks as an ad (`scoreVideo` × 0.1), so a
  page whose only "film" is a short demo (w3schools, MDN) follows its own ad video until 🎯 Pick video: by design.
  **Shadow-DOM players (card NIGHT1):** `focus.ts` `likelyPlayer` looks for videos in open shadow roots too
  (`findVideos`), and `playerBox` climbs across a shadow root to its host and never marks an element inside one (the
  page's focus rules can't reach it): archive.org's `<play-av>` is the hole's box, not the page row around it. A box
  guessed before the video existed is measured again once the video comes (`currentVideo`; `unfocused` takes the
  growth off for the measurement), not kept because it holds the video. Page `/shadow` in `film-server.mjs`.
  Card EXT-ARCH (18 Dec 2026): while the hole holds only a guess (no video yet, or the blank page), `content.ts` `scan`
  measures the videos through `focus.ts` `asPageShows` (our focus rule off for that synchronous measure): a player that
  builds its `<video>` later outside the guessed box (archive.org's JW Player in `<play-av>`) looked hidden to
  `describeVideo`, scored 0 and was never picked. Checked by hand with `real-sites.mjs archive-org`.
  A review (18 Dec) asked whether a video that leaves the DOM after it was in the hole keeps `currentVideo` pointing at
  it, so a new `<video>` built outside the old box would look hidden: the page `/rebuild` (CI `e2e`, `local-rebuild`)
  swaps its video one second after the film plays. It failed in CI (the hole kept the old box, the new video looked
  hidden): `asPageShows` now measures as the page shows it once `currentVideo` has left the page. Also noted, not
  reproduced: a top frame with its own videos whose hole holds a sub-frame (`currentVideo` null) turns the focus rule
  off and on at every scan (`SCAN_MS`), two layouts a second; a cost to watch if a page shows it.
  The same page then failed on main's nightly run (19-20 Dec): the browser pauses a playing `<video>` the page removes,
  and that pause reached the engine as the person's, so the room paused for everyone and the new video waited.
  `video-element.ts` `wrapVideoElement` passes on no event of a video that is no longer on the page
  (`isConnected`; unit test in `video-element.test.ts`). The harness had passed only when it caught the old video's
  one second of play; `local-rebuild` now also asks the swapped-in video to play on.
  Closed shadow roots (card EXT-FIND): `video-element.ts` `setShadowReader`; the content script sets
  `chrome.dom.openOrClosedShadowRoot`, so `findVideos`' deep scan (every fifth scan) and the focus reach a `<video>` a
  player keeps in a closed root (page `/closed-shadow`, which names its video as `window.__filmVideo` for the harness).
  Also checked (CI `e2e`, real-sites.mjs local pages): a sandboxed player frame from another address (`/sandboxed`)
  and a film page with a strict CSP of its own plus Trusted Types (`/strict-csp`): the layer, the hole and sync work.
  A film link whose site is down (`local-down`): Chrome's error page takes no script, `checkReach` reads "showing error
  page" and sends `blocked: 'error'`; the room tab says the film page didn't open (`ui/film-blocked.ts`), never
  "reinstall Moviemigo". A new film sent while that error tab is still open goes to the same tab (`altGoNow` reuses it)
  and the room says the film plays in its own tab. `real-sites.mjs` runs `local-down` last and closes error tabs
  between pages; a local server keeps "local links allowed" with each socket (`Attachment.dev`), so a room object that
  slept between two pages doesn't refuse the next local link as `bad_link` (production never allows them).
  A film link to a page that is there but answers an HTTP error (404 missing, 500 …; `local-missing`): `pushPage`
  reads the top frame's `performance` navigation entry (`responseStatus`, `chrome.scripting`, no new permission) and
  sends `status` with the `page` message; the overlay's first step (`ui/film-help.ts`, `filmStepError`) says "This
  page answered with error 404: the link may be wrong or the film removed" instead of "press play" (Test Lab
  `ext.filmHelp` shows `status` and the text).
  **Review 8 (hostile film pages, `scripts/harness/embed/hostile.mjs`, pages `/hostile/<name>` in `film-server.mjs`,
  CI job `checks` step "Hostile film pages"):** SEC8-5 (R8-5): every key and pointer handler the content scripts use for our
  features drops `!event.isTrusted` events (`content.ts` keydown / keyup / mousemove / mousedown / wheel / touchstart,
  the picker's "Sync this one", the "Start watching" card): a film page's own `KeyboardEvent('keydown', {code:'KeyV'})`
  opened the mic through push-to-talk (the key is in the layout every frame gets) and fake digits sent reactions.
  **SEC8-4 (R8-4, R8-7, R8-14), the overlay talks only to its own room and tab (`EXT_COMPAT` 3):**
  - *Port nonce:* each `shell-open` to the top frame carries a fresh `nonce` (`background.ts`, memory only). The content
    script hands it to its own shell.html on every real `load` of the overlay iframe (postMessage to
    `chrome-extension://<id>`, `SHELL_KEY_SOURCE`), and shell.html connects only with it (`hello {nonce}`). The
    background gives a `swm-shell` port the room only if its first message is that `hello`; each nonce works once, so a
    copy of shell.html the film page frames itself never gets the room and never replaces the real port. After a
    background restart the top frame reconnects and its new nonce goes to the same overlay, which reconnects with it.
  - *Bind check (SEC9-2, review 9):* when a port binds with its nonce the background tells the top frame
    `shell-bound`. After every trusted `load` of the overlay iframe and every re-issued nonce the top frame waits
    `BIND_MS` (5 s) for it (`expectBind`); without it the frame does not hold our shell.html, so `loadShell` + `shell-again`
    load ours again. `HIJACK_LIMIT` (3) misses in a minute remove the layer for that room in that tab (`refusedRoom`,
    until a reload). Harness `hostile.mjs` part `hijack`.
  - *Our own frame inside it (E9-2, review 9):* the manifest's `content_security_policy` has `frame-src <site>/r/`, so Chrome
    itself refuses any other address in shell.html's frame, whoever navigates it: a film page that sends our room page's
    frame elsewhere gets Chrome's "blocked" page there, never its own, and `reopenSite` brings ours back after 4 s.
    Harness `hostile.mjs` part `inner`. (Tried and dropped: hiding the frame on our page's `pagehide`; that message is
    lost now and then when another site's page replaces ours.)
  - *No address in the page:* the overlay iframe has no `src`; `loadShell` sends its (blank) frame to
    `chrome.runtime.getURL('shell.html')` with `contentWindow.location.replace`, so the per-session address is in no
    attribute or timing entry (the film site can't frame a copy or recognise Moviemigo by it). The content script never
    runs in that blank frame (`isShellFrame`).
  - *Room token:* shell.html opens `/r/<room>?shell=1&alt=1#swm=<token>` (24 random bytes, never sent to a server).
    `storage.ts`: no token = no shell mode (`isShell` also needs a `chrome-extension://` parent and `/r/<id>`), so a
    film page that navigates the inner frame (a top page may navigate any nested frame) gets `framedElsewhere`.
    `postToExtension` adds `token` + `room` to every message; shell.html drops the frame and opens a fresh one with a
    new token (`reopenSite`) on any message from it with another origin, token or room, and on every `load` it sends
    `ping` and expects `pong` within 4 s (a page that isn't ours never answers). Until the current document proved
    itself only `ping` and `store` go to it. In shell mode the site starts only after shell.html's `store` answer
    (`syncStore` → false after three 3 s tries, `main.ts` stops), so a made-up token joins nothing.
  - *No browser id in the frame:* the overlay keeps its settings (`cid` included) in memory only and clears the
    partitioned `localStorage` it may have from older builds (`memoryOnly`); any later document in that frame finds
    nothing. Harnesses check "one person" by the room's person key (`pk`), not by reading `cid`.
  - *Older extensions:* the room tab holds "Go to the film" for a tab build with contract < 3 and says it is out of
    date (`unbound` in `showExternal`; `mixed.mjs` counts such a build as out of the film steps).
  - *Not closed (R8-14):* `isShell` still accepts any extension's page as the parent; pinning it to our id needs a
    fixed id (an unpacked install's id comes from its folder) and waits for the store id. Another extension that frames
    our room with a made-up token gets no store answer from us and starts nothing.
  **SEC8-7 (R8-8, R8-9) and SEC8-11 (the extension's info items):**
  - *Cover marks (R8-9):* the first-arrival mark is `#swm-cover=<coverMark(origin)>` and the tab's sessionStorage
    `swm-cover` flag holds the same value (`cover-key.ts`: SHA-256 (`@swm/shared/sha256`, synchronous, since the check
    runs at document_start) of this browser session's dynamic shell host + the origin, 22 base64url characters). The
    site bridge makes it for the film origin and sends it with `site-go`; the background only checks its form
    (`COVER_MARK_PATTERN`; its own `getURL` names the extension id, not the dynamic host). Any other mark or flag (a
    page's own, the old `#swm-cover` / `1`) is left alone: no cover, the address untouched, so a site outside a room
    can't tell Moviemigo is installed. A cover-mark hop to another origin falls back to the `LIVE_KEY` site check.
  - *Overlay guard round 2 (R8-8):* past 20 restores in a second the attribute guard keeps restoring every 250 ms
    (`guardLater`), so the page's last change never stays; a `MutationObserver` on `<html>` (`placeGuard`) and the 2 s
    timer put the overlay back the moment it is not a direct child of `<html>` (removed, wrapped in a faded element,
    moved), load it again and ask for a fresh nonce (`shell-again`, each nonce works once). The top layer (an open
    popover / dialog of the page, drawn above our overlay whatever we do) is watched by the top frame
    (`checkTopLayer`: `toggle` / `close` events, every scan and layout) and reported as `top-layer` → the site
    (room.ts sets `<html data-swm-page-top>`; `ui/shell-visible.ts` is a lazy chunk loaded only in the layer). In the layer, Join voice, camera, mic and
    play / pause (`#voice-join`, `#voice-cam`, `#voice-mic`, `#fs-play`, `#dock-play`) do nothing while the page's top
    layer is open or IntersectionObserver v2 (`trackVisibility`) says the button is not seen (it counts the page's
    ordinary elements over the overlay, not its top layer), unless something of our own overlaps it (`ownCover`: a note
    bubble, a flying reaction); the button's note says the film page covers Moviemigo (`shellCovered`). W9-1 (review 9), it fails
    closed: until the chunk runs, room.css gives the same buttons `pointer-events: none` (`html.shell:not(.guarded)`, no
    room JS), and a press on a button the observer has not spoken about yet waits for its answer (~0.1 s). CI14: a button the
    room itself hides (Join voice while I am in voice; `entry.boundingClientRect.width` 0) is forgotten, so a press the
    moment it comes back waits too instead of being refused by the old answer; hidden again before the answer, it is dropped.
  - *Storage (SEC8-11):* `chrome.storage.session` is `TRUSTED_CONTEXTS` again (room ids, film addresses and room tabs
    are for the extension's own pages: background, popup). Frames read only `LIVE_KEY` in `chrome.storage.local`
    (`{ on, sites }`, the film sites as `siteKey` hashes; written by `persist`, cleared on browser start). `restore`
    checks `ROOM_ID_PATTERN`. The site's settings (`cid` included) left `chrome.storage.local` with E9-9: see "Shared
    settings".
- **Security:** user data is never written with `innerHTML`; every typed text others see goes through `cleanText` (L1). Rate limits live on the server. Host/kick use a
  persistent browser identity (`cid`, not an account); a kicked person cannot rejoin until the host lifts the ban
  (the `bans` list only goes to the host, removed with `unban`; cids are never sent to clients). Host checks are per
  person (`isHost`): the same person's site tab and extension tab are both host. **Deleting one room on request**
  (card P-LEGAL-D, KVKK 11 / GDPR 17): `POST /api/admin/wipe/<room>` with `X-Wipe-Token` = the Worker secret
  `WIPE_TOKEN` (≥ 32 chars, `wipe.ts`, compared with `sameText`, guesses limited by `ROOM_INFO_LIMIT`; unset = 403) →
  the room object's `/__wipe` (only the Worker can call it, header `X-SWM-Wipe`) marks every connection `closed`,
  closes it with 4014 `room_deleted`, then `forgetEverything` (the same as the empty-room deletion: `deleteAll` + the
  in-memory records, SEC9-3 included: a running recap show, photo poses, `endedItem`, tip jar, titles, `lateRateIps`,
  `lead`, wait cooldowns) and `deleteAlarm`. The room's game tables are separate objects and expire on their own
  (24 h). Runbook: `docs/internal/breach-plan.md`; e2e `room-wipe.mjs` (the local CI server has a throwaway token and
  lab powers: a recap show running at the wipe must be gone for a newcomer; live checks the refusals only).
  **Only a connection makes a room store something (S9-2, review 9):** the site's origin and the room's id are written in
  `learnAddress`, called by `admit`; when the connection ends, the empty room's alarm deletes them. `/info` on an id nobody
  ever opened, or a fallback step with a made-up session id, writes no row (such an object has no alarm to delete it).
  e2e `quota.mjs` part 9 (the lab meter's rows). Nothing a closed or closing
  connection sends is acted on, in the room or a game (SEC8-1, see "Kicks and the same browser").
  Ids used as keys of plain objects (`CLIENT_ID`, item ids) never take an `Object.prototype` name (`__proto__`,
  `constructor` …: the `NOT_PROTO` look-ahead in `protocol.ts`, SEC8-3); the game objects file a person with
  `personKey()` (`apps/server/src/person-key.ts`, the second lock) and the room reads `memberIds` with `Object.hasOwn`.
  Tests: `proto-ids.test.ts`, e2e `proto-cid.mjs`.
  **Hardening (0.9.86, `docs/internal/security-review-1.md`):** the Worker accepts WebSockets only from its own origin
  and `localhost` (`index.ts` `guardSocket`), at most 60 new connections per IP and minute (rate-limit binding
  `CONNECT_LIMIT` in `wrangler.jsonc`), and passes the room a short hash of the IP in `X-SWM-Ip` (since 0.9.96.19, security M5: HMAC-SHA-256 with a random key made per UTC day by the `IpKeys` object (binding `IPKEYS`, migration `v10`), `ip-key.ts` `ipKey`, shared `ip-hash.ts`; an IPv6 address is keyed by its /64 (`ipPrefix`, SEC8-8, review 8 R8-10: one line has 2^64 addresses), IPv4 whole; the old key is overwritten, so yesterday's hashes can't be linked to an address; if the object can't be reached an isolate-local key is used) (set only by
  the Worker; kept in the connection's attachment, never stored or sent to clients; used for emoji upload limits).
  Security review 4 (0.9.97.49): no request-scoped promise in a global (R4-2: `dailyKeyCache` keeps only the resolved
  key, the object call has a 3 s timeout); `/api/probe`'s plain GET is limited per address and ≤ 200 kB (R4-3); a
  new third-party action is pinned by commit SHA with its version in a comment, and secrets for the deploy belong in the
  `production` environment (R4-5).
  Security headers live in `apps/web/public/_headers` (CSP: scripts only from us + YouTube's two script paths,
  `/iframe_api` and `/s/player/`, SEC8-10 R8-16; no inline scripts, so
  static pages load `extension.js` / `gizlilik.js` / `offline.js`; if you add a third-party script, image or frame host,
  add it to the CSP). On the site `frame-ancestors` is impossible (in the shell the film site is an ancestor), so `main.ts`
  refuses to run in any frame except the extension overlay (`isShell`). The static pages (help, privacy, terms, thanks,
  extension and their old names, at `/x` and `/x.html`) never show in the overlay and get a second policy
  `frame-ancestors 'none'` + `X-Frame-Options: DENY` (SEC8-10, R8-17); `offline.html` doesn't (the service worker can
  show it in the overlay). `Permissions-Policy` names only features
  Chromium knows (QA4 dropped `bluetooth`, which logged "Unrecognized feature" on every page; `a11y/run.cjs` checks).
  **`connect-src` on the room page is not an exfiltration barrier (SEC6-2, review 6 R6-2, accepted risk):** since SRC3
  (HLS / web radio streams from any host) `/r/*` allows `connect-src 'self' https:` (and so `wss:` to any host). The
  room page holds the host key (`hostKey`), the browser id (`cid`) and the live chat, so an XSS there would have a
  two-way channel out; the only guard is §7's "never `innerHTML` with user data" + `cleanText`. Other pages keep
  `'self'`. If HLS / radio ever move to a lazy page of their own (an iframe on a separate path), `/r/*` can go back to
  `'self'`; later reviews should not count on the room's CSP to stop data leaving.
- **Shell (room overlay, `packages/shared/src/shell.ts`):** when a `page` opens in the room, the site sends
  `{source:'screenwithme-site', type:'go', roomId, url}` → site-bridge → background `site-go` (records the tab in
  `shells`, `storage.session`) → the tab goes to the film page. The person who opened it goes there directly; others
  get a "Filme git" card (we never redirect anyone without asking). On the film page the top frame opens the
  `chrome-extension://…/shell.html` iframe full-screen (the room id is NOT in the URL/attributes: the film site can
  read the overlay element; shell.html gets the id from the `swm-shell` port with `{type:'room'}`, and the background
  refuses if the tab is not in `shells` → a shell.html embedded in some other page opens nothing), which in turn opens
  our site `/r/ROOM?shell=1&alt=1#swm=<token>` (our site is not subject to the film page's CSP, the film site cannot
  reach into it; SEC8-4: the iframe has no `src`, the port needs the content script's nonce and the site the token,
  see "Extension rules").
  The **site** in the overlay holds the room connection (the same person appears once); the extension is only a
  relay: site ⇄ shell.html (postMessage, origin-checked) ⇄ background (`swm-shell` port) ⇄ film frames (`swm` port).
  Site → film: `embed` requests (`state`, `clock`, `control`, `detach`); film → site: `reply` (`send` only if
  `isRelayable`, `status`, `key`), `page` (the tab's address), `video` (found or not), `fullscreen`. The site reports
  `layout`: `full` (always while there is a film, even before the video starts: room view; `hole` = `.player-wrap`,
  `islands` = cards/controls inside the hole) or `open` (something the site plays itself, no hole). The top frame
  applies `clip-path: path(evenodd …)` to the overlay (clicking the hole clicks the film player); `focus.ts` fits the
  video into the hole (if there is no video yet, `likelyPlayer`: the largest video/frame or a box close to 16:9; the
  overlay starts in `open`; `bar` is no longer used). In the shell the site's backgrounds do not paint the hole
  (`shell-film`, `--hole-cut`); messages inside the hole are semi-transparent (the overlay iframe and shell.html use
  `color-scheme: dark`: our site declares a dark scheme, and with different schemes Chrome paints the frame's
  background opaque grey). While the film page opens, a `[data-swm-cover]` cover stays until the overlay is up
  (document_start, if the address ends with `#swm-cover` (added by the background on `site-go`, removed with
  `replaceState` before any page script; 0.9.83, fixes a one-frame flash on the first arrival), `sessions` contains
  this site or the tab's `sessionStorage` `swm-cover` is set; it swallows
  clicks and is removed on the first layout reported by the site (`fromSite`; not on the background's placeholder),
  at most 8 s). On first open the hole opens two frames after focus, and the top frame says `{type:'hole'}`: only then
  does the site turn on `shell-film` (transparency) (turning it on earlier showed the film site for one frame). If
  nothing resembling a player exists in room view, the page stays hidden (`blank`). In fullscreen the film fills the
  screen with its own player bar and our dock sits on the right (see "Player controls"; mouse movement on the film page
  reaches the site as `activity` → `fullscreen.poke()`); islands are always clipped to the hole. "👁 Sayfayı göster" (top, in the shell):
  the overlay becomes `bar` (48 px strip) and the film page is shown as is (to close ads/popups); "↩ Oda görünümü"
  goes back; if no video is found 10 s after the film opens, the button is suggested (`flashHint`). The focus box
  does not clip overflow (that cut off subtitles) but draws no scrollbars (0.9.91.3: a scrolling player box showed one on the film's right edge) and dispatches `resize` when its size changes (subtitles). If the video is in an inner frame,
  the right frame grows through the `swm-focus-here` chain. In the shell the site skips the name step; the extension
  link, main logo and footer are hidden; "🏠 Odaya dön" + "👁 Sayfayı göster" + "🎯 Video seç" sit together in the
  middle of the top bar (`.shell-tools`, 0.9.90; icons only under 1100 px). **The room view never scrolls on the film
  page (0.9.90):** the right rail fits the window (`.side` flex column, `max-height: 100vh - 110px`, tabs card takes
  the rest) and the hole has `max-height: 100vh - 250px` (it may be wider than 16:9; the film keeps its shape inside).
  Scrolling moved the hole and the film video followed a few frames late (it "slid out of its frame"); if a tiny
  window still scrolls, `scroll` reports the layout every frame. "🏠 Odaya dön" (`navigate` → the room on the site, overlay goes
  away). When another `page` opens in the room: "Filme git"; when something the site plays opens: the overlay opens
  and the film engine stops (`detach`, no "pause" goes to the room). Fullscreen: our ⛶ makes the whole film page
  fullscreen and the room switches to `.theater.fake-fs` (`:is(:fullscreen, .fake-fs)`); the film site's own ⛶ does the
  same (below; outside room view it only shows the video). If the user navigates from the film site to another site (the last two labels of the domain
  change) the overlay is removed (`Shell.site`). When the site is ready it says `shell-ready` (earlier `page`/`video`
  messages are re-sent). On leaving the page the site closes its connection (`pagehide`; otherwise the bfcache page
  made the person appear twice). In the shell there is no queue tab and no link box (go back to the room to pick
  the next item); the logo and "🏠 Odaya dön" ask first (`ui/confirm.ts`). While one of the site's dialogs is open
  (avatar, theme, recap, confirm) the hole closes completely (the dialog is in front of the video). The film site's
  fullscreen is redirected to the room's: `fullscreen-guard.ts` runs in the page's world (MAIN world); while
  `<html data-swm-room>` is set it does not call `requestFullscreen` but dispatches a `swm-fullscreen-request` event;
  if the video's built-in ⛶ is used, the content script exits and requests the room's fullscreen. **Card STORE3 /
  SEC6-3 (review 6 R6-3):** the guard is no manifest content script any more: `background.ts` `guardFrame` injects
  the packaged `fullscreen-guard.js` (`chrome.scripting.executeScript`, `world: 'MAIN'`, `injectImmediately`) into
  each frame of a **shelled** tab when that frame's content script connects (every page load), so pages outside a room
  keep the browser's native `requestFullscreen` (a `__swmFullscreenGuard` marker on `window` stops a double wrap).
  **Card EXT-FS (owner's pick A, 2 Dec 2026):** the wrapper that goes full screen instead of a bare `<video>` (or a
  player box) is the page root: it already holds the overlay and the film fitted into the hole, so nothing is moved or
  wrapped, and leaving (Esc, the site's own exit, our ⛶) leaves the page exactly as it was. In the top frame the guard
  calls the browser's own `requestFullscreen` on `document.documentElement` at once, inside the site's click (no round
  trip through the room, which could outlive the click's permission), and hands the site that real promise; the
  content script's `fullscreenchange` reports `fullscreen-changed` and the room follows (`syncShell`, `.fake-fs`). The
  prefixed `webkitRequestFullscreen` is answered with the standard request too (Chrome fires only
  `webkitfullscreenchange` for a prefixed one, which nobody of ours follows). Asked again while the root is full screen,
  it leaves (EXT1). A frame inside the page can't put the top page in full screen: it dispatches
  `swm-fullscreen-request` as before, and so does a refused root request. The video's native ⛶ (no page script) is
  still caught on `fullscreenchange` and switched to the root. Outside room view ("Show the page") the site's own full
  screen is untouched. Harness `scripts/harness/embed/ext-fs.mjs` (film-server `/barefs`, CI `e2e`): bare video,
  prefixed call + the site's exit button, a player box, the native ⛶, "Show the page", a player frame of another
  origin, and (owner: "the same as our normal site") the film page's full screen against the room's own with a video
  file: the same rail place and size, the same buttons apart from games (ALT3), camera (voice lives in the room tab,
  ALT2) and the host's ⭐ (FR1), Enter opens the rail's message box, the same message bubble, the same film box (shots
  `ext-fs-test-g-film.png` / `-g-site.png`). Chrome ignores an Esc sent by test tools, so `exitFullscreen()` stands
  in for it.
  `web_accessible_resources` lists only `shell.html` (its own `shell.js` needs no listing, E9-7) and has
  `use_dynamic_url: true`: no site can probe `chrome-extension://<id>/shell.html`;
  `content.ts` gets the per-session address from `chrome.runtime.getURL`, and the background accepts the shell port
  by path (`isShellPage`: `chrome-extension:` + `/shell.html`), since the dynamic host is not the extension id. On the main site,
  "Şimdi aç" + a film link first asks with a short explanation. Test: `scripts/harness/embed/run.mjs`.
- **The store package (card STORE4, 1 Dec 2026):** `store/listing.mjs` is the one place for the product name
  (`PRODUCT`) and the English + Turkish listing; `build.mjs` writes the manifest's `name` / `description` as
  `__MSG_extName__` / `__MSG_extDescription__` with `_locales/en` + `_locales/tr` from it (`default_locale: en`), and
  `short_name` / `default_title` = `PRODUCT`; the popup header, the shell's frame title, the overlay's `aria-label` and
  the popup's `{name}` texts read `chrome.runtime.getManifest().short_name`. `scripts/store-listing.mjs` writes the
  paste-ready `store/listing-<lang>.txt` (`--check` in CI: limits, banned words, files current).
  `scripts/store-capture.mjs` captures the real screens (`store/src/captures/`: room tab, invite, film tab, film tab
  in voice, call window, games) with the dev extension, the local server (lab flag), friends in their own browser
  profiles and a local `films.example` demo page (`--host-resolver-rules`); `store/src/shots.html` draws the browser
  window and headline around them; `scripts/store-shots.mjs` (`npm run store`) writes the PNGs (5 screenshots, small
  and marquee promo tiles, Edge logo, `og.png`), the listing texts and the zip. Form guide `docs/internal/web-store.md`,
  check `docs/internal/store-checklist.md`.
- **The tab model (cards ALT1 / ALT2 / ALT3; the one extension since ALT3, owner 27 Nov 2026):** `node build.mjs`
  builds it (`dist/`, `apps/web/public/screenwithme-extension.zip`, `npm run store`); the experimental "Alt 1 — film
  window" build, its zip, `static-alt/` icons and the `--alt` flag are gone, and so is the old in-place overlay (the
  room's own tab going to the film, "🏠 Back to the room" and its question, the `home` notice, the overlay's
  offscreen voice and cameras, the `offscreen` permission). `config.ts` `EXT_KIND` = `'tab'`. The site bridge writes
  `data-swm-kind` (`tab`; absent = an older extension = overlay; an old Alt 1 install's `window` counts as `tab`;
  `storage.ts` `extKind()`). The film tab opens with `#swm-cover` (`withCover`; content.ts covers the page before
  its scripts run and removes the mark), so the film site never shows before the layer (tab-model review F1).
  SEC7-1: a cross-site hop while arriving is followed only before the first commit (`landed === null`, an HTTP
  redirect); a scripted one after a commit is `strayed` (film-server `/slowhop`). SEC7-2: `content.ts` `guardShell`
  puts the overlay iframe's fixed styles back at once when the film page changes them (opacity, transform, `hidden`
  …; values compared as the browser reads them back; at most 20 restores a second). SEC7-4: the room tab's
  `autoDiscardable` is set back to `true` when its film tab closes; `go` no longer carries the room's name. Review:
  `docs/internal/research/tab-model-review.md`. `EXT_COMPAT` 2 = the tab model: an older in-place extension gets "Your Moviemigo extension
  is out of date: the film now opens in its own tab. Update it" (link to `extension.html`) in the film card, and
  "Go to the film" (also the automatic one) waits (`room.ts` `inPlace`). **EXT-FIX (30 Nov 2026), two extensions on
  at once** (an old in-place build left on beside the tab model, e.g. a new zip loaded from another folder, which Chrome
  counts as a second extension): every site bridge hears `go`, and the old one took the room's own tab to the film with
  its old overlay. `storage.ts` `syncStore` counts the `store` replies to the startup `store-hello` for 2.5 s
  (`countBridges`; every bridge answers it, old ones too); a second one sets the site's own `<html data-swm-ext-many>`
  (`extensionsMany()`). The film card then says "Two Moviemigo extensions are on … remove the old one" (`extensionMany`),
  hides "Go to the film", skips the automatic one and `send()` refuses to post `go`. Test Lab `ext.follow` → `many`,
  `kind` (the bridge's `data-swm-kind`) and `trail`: the last 12 steps "Go to the film" took here with times (click,
  asked: open / cancel, go sent / navigate / held, going ok / failed, no answer in 4 s, film tab open / closed), so a
  hand test can report which path it took (`film-tab.mjs` checks the trail). The background never sends a room tab (one whose site
  bridge is connected, `isRoomTab`) to a film address: `navigate` and `altGo`'s reuse of an open film tab skip it (a
  stale `shells` entry then gets a new tab instead). A film site's own script can't move the room tab: the film tab is
  opened by the background (`chrome.tabs.create`), so it has no `window.opener` to the room.
  Harness `scripts/harness/embed/two-ext.mjs` (the v0.9.97.245 in-place build + this one, both load orders; e2e job
  "Two extensions on at once"). **EXT-FIX3 (24 Dec 2026), one bridge per page:** a page of ours that was loading while the
  extension went in got the bridge twice (the manifest's own and the one `onInstalled` adds to open tabs), so the room
  took one extension for two. `addBridge` asks the page first (`swmBridge` in the bridge's own world, `BridgeWorld`) and
  adds it only to that same document. `ext-review.mjs` part F. **EXT-FIX2 (1 Dec 2026), a film tab Chrome keeps Moviemigo off:** on a managed Chrome
  ("Your browser is managed by your organization") a policy (`ExtensionSettings` → `runtime_blocked_hosts`) keeps every
  extension off a site, and Chrome's own site access ("on click", "on specific sites") does the same: the film tab
  opened as the plain film page while the room said it played there and the popup said "the room is open over the film
  page". `background.ts` `loaded()` (a shelled tab's `status: 'complete'`) runs `checkReach` 1.5 s later: no top frame
  connected → a test `chrome.scripting.executeScript` tells why (`FILM_BLOCKED`: its error names a policy → `policy`;
  "cannot access" / permission → `access`; "showing error page" → `error` (card NIGHT1: the site is down or the link
  is wrong); it runs but our script never started → `none`). `Shell.blocked` (persisted)
  rides on the room bridge's `film` message (`filmState`, optional `blocked`; cleared when the top frame connects, e.g.
  site access granted and the tab reloaded). The room tab's film card hides "The film is playing in its own tab" and
  shows `#alt-blocked` (the lazy `ui/film-blocked.ts` with its own `TEXT`: what to do, in plain words); the
  popup says the same (`popupBlocked*`); Test Lab `ext.follow` → `blocked` and a trail step `film tab open (blocked:
  …)`; `extension.html` FAQ `#blocked` (with `chrome://policy` → ExtensionSettings). `isRoomTab` is async now: a bridge
  connected **or** the tab's address on our site (a bridge not reconnected after a background restart, an orphaned one
  after an update), so no path of ours navigates a tab that shows our site. Content script: `giveNonce` never posts to
  the overlay iframe while it is still the blank page on the film page's origin (`frameIsPages`; its first load event, a
  re-attach), which logged "The target origin provided ('chrome-extension://…') does not match the recipient window's
  origin" on the extension's Errors page. `extension.html` update steps: a new empty folder, Remove the old card, Load
  unpacked the folder with `manifest.json` inside (`#update`, `#cant-load`: a half-extracted folder or the zip itself
  gave "file can't be accessed"). Harness `scripts/harness/embed/ext-fix2.mjs` (e2e job: the film page wraps the
  overlay and the room moves the film tab, no origin message; a managed policy file written with sudo blocks
  `127.0.0.1`: the room tab stays, the note, `blocked: "policy"`, again after a reload). **The trail without the Test
  Lab:** the background keeps its last 24 steps with tabs in `chrome.storage.session` (`TRAIL_KEY`, `note()`): its start,
  `go from room tab N → host`, `new film tab N (window …)` or `new tab failed: <Chrome's error>`, `film tab N reused`,
  `navigate film tab N` / `navigate refused`, `film tab N ended`, `no page script (…)`, and `ROOM TAB N went to <host>
  (sent by Moviemigo / not sent by Moviemigo)` (a tab that had our site's bridge, `roomTabs`, compared with `sentAt`, the
  last time this background sent that tab somewhere). The popup shows it under "Details for a bug report" (collapsed,
  with "this tab N"), so a hand test's report is one screenshot of the open popup. Hosts only, never full addresses.
  **EXT-REVIEW (2 Dec 2026), the background restarting (research + review: `docs/internal/research/extension-architecture.md`):**
  Chrome stops the worker after ~30 s without messages and the next event reaches the listeners before `restore()` is
  done. `tabs.onUpdated` / `onRemoved` / `onReplaced` run after `ready` (in order); `ready` never rejects. `restore()`
  drops a saved film tab whose address is on our site or whose room tab is gone, and marks restored tabs `layoutLost`
  (no `pushLayout` until the overlay sends its layout again; frame 0's disconnect resets the layout only when no new top
  frame is there). `film-show` / `film-close` refuse a tab that shows our site (`isRoomTab`, the entry ends). `go` is
  queued per room tab (`goQueue`: two at once made two film tabs); the film tab opens in the room tab's window only
  when it is `normal` (`filmWindow`: an app or popup window → the last normal window or a new one); the reach check
  also runs `REACH_LATE_MS` (8 s) after the tab opened. A shell port that drops while the worker stays up gets a new
  nonce through the top frame (`reissueNonce`); shell.html never retries a used nonce (`usedNonce`) and keeps a live
  port when a new nonce comes. shell.html forgets its last `state` / `clock` on `detach` (a restart replayed them and
  the old film played again). A room tab in another room asking for the same film page rebuilds the overlay (new
  nonce). `navigate` to our own site ends the layer and focuses the room tab (never sends the film tab there).
  "Strayed" (an ad redirect) lasts only while hops come within `REDIRECT_MS` of each other. Content script: an orphaned
  copy (`chrome.runtime.id` gone after an update) and a frame that finds no live room while it still has the overlay
  `sleep()`. The popup's "Back to the room" looks for the room on every site address. Harness
  `scripts/harness/embed/ext-review.mjs` (CI job `e2e`, "Extension background restarts") closes the worker's CDP
  target (asked up to three times: a busy worker now and then ignores the first close, card NIGHT1): a film tab sent to our site meanwhile, the room tab closed meanwhile, the old film after the room moved on,
  two `go` at once, two restarts while the film plays. Every shell page is the film tab's layer
  (`main.ts` adds `alt-shell`; `alt=1` is still sent). The room never leaves its own
  tab: "Go to the film" asks first (ALT3, below), then sends `go` (+ `name`, the room's name), and the background
  (`altGo`) opens the film in a new tab right after the room's tab, marks the room tab `autoDiscardable: false`, and
  records a `shells` entry for the film tab with `roomTab` and `room`. The room tab's site bridge connects a
  `swm-bridge` port (our site's top frame only). The film's tab has today's overlay, which drives the film, and the
  bridge carries only the film tab's open / closed state, "show / close" and voice (below). The room's frame shows "The
  film is playing in its own tab" with "🎬 Show the film" / "✕ Close the film" (`film-show` / `film-close`). Closing
  the film's tab → `{type:'film', open:false}` → the room shows the film card with "🎬 Open the film again" (never
  reopened by itself). While the film's tab is open, a new film page in the room sends it there by itself; the room
  tab's reload finds it again (`hello` → `film` open, same page not reloaded). Test Lab: `ext.kind` (kind, version,
  film open, playing). Harnesses: `scripts/harness/embed/film-tab.mjs [site] [ws]` (CI job `e2e`, "The film in its own
  tab"); `mixed.mjs` (CI, the previous release's build beside this one) knows both kinds (`kindOf`: the overlay's tab
  goes to the film, the tab model's film is a tab of its own, which follows a moved film by itself; a tab-model person
  is two connections, the room tab and the film layer; an in-place build older than contract 2 must get the update
  notice and stay in the room). `prev-extension.mjs` builds the previous tag with that tag's own `@swm/*` packages
  (before ALT3 the whole `node_modules` link made it use this checkout's `@swm/shared`). `cdp.mjs` `useTab(urlPart)`
  points a harness at the film's tab (`film-help.mjs`, `recap/shell.mjs`); `voice/shell.mjs` (offscreen voice) is gone. `extension.html` (EN + TR) and `docs/internal/web-store.md`
  describe the tab model; the store screenshots still show the in-place layout.
- **The film tab's overlay (card ALT2):** owner: "the same as the current extension, just
  opened in another window; the new-tab one the same way". The film's window / tab gets today's overlay exactly as
  the normal extension does it (cover, shell.html + our site `?shell=1`, hole layout, fullscreen guard, rail, chat,
  reactions, people, 👁 / 🎯 picker, "Not the film?"); `shell.port` is that shell.html again and it drives the film.
  shell.html adds `&alt=1` (`storage.ts` `isAltShell`). Differences from the overlay: (1) the top bar's 🏠 is
  "Show room" (`altShowRoom`; `returnToRoom` → `room-show` → the background focuses the room's tab / window; never
  navigates, no question); (2) **voice is ONE connection, the room tab's:** the room tab's `voice.ts` tells `onRemote`
  after every render, `room.ts` `sendAltVoice` posts `voice-state` (`AltVoice`: available, active, mic, deaf, ptt,
  talking; deduplicated) → site bridge (`alt-voice`, resent after a reconnect) → background (`roomVoice` per room
  tab, given to an overlay that connects later on its `hello`) → shell.html (kept in `latest` until the site is
  ready) → the overlay site's `voice.mirror`. The overlay's voice card runs `createVoice(…, remote = true)`: a
  stand-in client (`mirrored`) that opens nothing; its join / mic / deafen / leave / push-to-talk send `voice-cmd` →
  shell.html → background → the room tab's bridge → `voice.remote(cmd)`, which presses the room card's own buttons
  (join at once only when the microphone permission is granted and voice isn't full; otherwise the room tab comes up,
  `room-show`, and presses its own join with its check window). No offscreen voice page; `welcome`, `caps` and
  `rejoin` do nothing in the mirror. (3) The overlay is a second connection with the same browser id (`cid`, the
  site's shared storage): People and the counts show **people, not connections** (`room.ts` `onePerPerson`: one row
  per `personOf`, keeping my own connection first, else the host's, voice / stream from either, `client: 'ext'` from either so the 🎬 Film page label shows; People gets the host row's kept id, so the host is "(you)" with host buttons in the film tab too: night 17 Dec 2026, `film-tab` checks both; `isAlone` too). (4) The room
  tab keeps its "The film is playing in its own window" card; its bridge only says `hello` / `film-show` /
  `film-close` / `room-show` and hears `film` open / closed (the overlay plays the film). Closing the film's window /
  tab ends that shell (`film` closed → "Open the film again") and touches neither the room nor voice. Test Lab
  `ext.altLayer` (my voice, what was sent to the overlay, the last voice command from it and whether it worked).
  **Card ALT3:** (1) **ask before opening:** in the room tab "Go to the film" / "Open the film again" (and the automatic
  go after I added the film) first shows `confirmDialog` "The film opens in a new tab · Your room stays here,
  with the chat and voice. OK?" [Cancel] [🎬 Open the film] (focus on Open). **Card ALT4:** it asks only for the first
  film in each room in this browser: a "yes" saves `altNoAsk:<room>` = `1` and later films open at once (ALT3's "Don't
  ask again" box is gone); Cancel sends nothing and asks again next time. The overlay's own "Go to the film?" question
  (`goFilmTitle`, "this tab goes to that site") is skipped with the Alt builds (it would ask twice and say the wrong
  thing). (2) The film page's first steps guide (see "Not the film?" below). (3) **Side panel without games:** the film
  layer is the overlay's room page with `html.alt-shell` (`main.ts`): it shows the room's side panel as the room does
  (chat, queue: the `.tab[data-tab='queue']` the plain overlay hides, people; the rail's side-panel button opens and
  closes it, settings, pins, voice) but hides every way into the games (`#dock-game`, `#game-btn`, `.game-menu-wrap`,
  `.chat-game-join`, `#shorts-game`, `#ph-games-open`; the room tab keeps them). The link box stays hidden as in the
  overlay (new films are added in the room tab). Test Lab `ext.firstSteps` (room tab or film layer): `ask` (times asked,
  last answer), `noAsk`, `guide` (shown, step) and `games` (a games entry is visible).
  Harness `film-tab.mjs`: the overlay is our room page with `alt=1`, the full layer, "Show room", the same `cid`, voice
  join / mute / deafen / leave mirrored both ways, no offscreen page, the picker, play / pause both ways, closing keeps
  room + voice; ALT3: the question before opening (Cancel opens nothing; ALT4: no question on the reopen), the side
  panel with chat / queue / people and no games entry, no page scrolling, first steps 1 → 2 on `/late`.
  **Card ALT4: the floating camera window (faces on top).** While the film plays in its own tab, the friends' cameras
  can float over every tab in a Document Picture-in-Picture window (`ui/cam-pip.ts`, CAM5's all-cameras window). Only
  the room tab has the cameras (one voice connection) and Chrome's `documentPictureInPicture.requestWindow` needs a
  user activation **in that tab** (a click in the film tab does not count), so it opens on a room-tab click: "Go to
  the film" (or the question's 🎬 Open, before `go`), "🎬 Show the film", or the note's "📷 Put faces on top"
  (`#alt-cams-open`); Chrome's own automatic picture-in-picture on a tab switch during a call (`enterpictureinpicture`,
  CAM5) still works too. The `cam-pip.ts` chunk is preloaded (`pip.warm()`) while a friend's camera is on so the click
  opens it at once. Tiles: one friend fills the window; me + one friend: the friend fills it and my picture sits small
  in the bottom-right corner (`.pip-tile.corner`, like CAM10 in the frame); 3+: equal `camFill` tiles. It closes by
  itself when no friend's camera is left (`cam-float.ts` `update`; voice left, cameras off) and with the room page.
  Room tab note: under "The film is playing in its own tab" a line `#alt-cams` "📷 Cameras are on." + [📷 Put faces on top]
  while it is closed, "📷 Cameras are on, in the floating window." while it is open, nothing with no friend camera.
  Film tab: "📷 Put faces on top" (`#shell-faces`, top bar beside 🏠) shows while `AltVoice.faces` > 0 and not
  `facesOpen` (two optional fields the room tab adds to its `voice-state`); it sends `voice-cmd` `faces` (new in
  `ALT_VOICE_COMMANDS`); the room tab answers with `room-show` and marks its button (primary, focused, the hint
  "Press to put your friends' cameras over the film:"); after that click the film tab comes back (`film-show`). An
  older extension drops `faces` (the button then does nothing; the room tab's own button still works). Test Lab
  `ext.facesPip` (room tab; `open` opens it): `supported`, `friends`, `open`, `tiles`, `layout` (`corner` / `grid`),
  `asked`, `note` (shown, text, button). Harness `film-tab.mjs` `facesCheck`: Jo (a second browser context, fake
  camera) turns a camera on → note + film-tab button; the film tab's button → the room tab is asked; its click opens
  the window with Jo's camera; note and button follow; Jo's camera off closes it (`FILM_TAB_SIZE` also saves
  `-film-faces.png` and `-pip-page.png`, a copy of the window's page, for QA1).
  **Card CAM12 (owner, 30 Nov 2026): the call window, like Meet** (design note `docs/internal/design/cam-pip-meet.md`).
  `ui/cam-pip.ts` (lazy) is now a call window, not a cameras-only one: a tile for everyone in voice (`callPeople()` in
  voice.ts: one per person, others first, me last; a shown camera tile's stream, else the avatar via `avatarNode` with
  an absolute picture address, the speaking glow from the speaking loop's `speakNow` — redrawn only when who speaks
  changes —, a crossed mic `.pip-mute` when muted), Test Lab drawn cameras too (`pipPeople` in cam-float.ts), two
  people = me in the corner, else `camFill` above a 56 px bar. Bar (`CallControls`, cam-float.ts `pipControls`): 🎙
  (presses `#voice-mic`) and 📷 (`opts.camera.press`) in place; with cameras on and a frame here, "frame" or "free
  window" (whichever moves them) and ⛶ (`camsFullscreen()`, or the rail's `#dock-full` with no camera), and "↩ Room":
  these and a click on a tile run the action in the room tab, then `window.focus()` (that uses up the click's activation,
  so the action goes first), and close the window 0.4 s later once the room tab shows. It opens by itself on a tab
  switch: `syncCall()` (cam-float.ts, run from `update` and voice.ts `render` via `callChanged`) sets the
  `enterpictureinpicture` handler while I am in voice (`opts.call.active`: the room tab only, never the film tab's
  overlay) and Settings → Sound & camera → "Open the call window when I switch tabs" (`#opt-callpip`, `opt:callPip`,
  default on, hidden without Document Picture-in-Picture or on the film page; a change fires `swm-callpip`) allows it;
  it keeps the chunk warm while in voice and closes the window when I leave voice (ALT4 closed it with the last friend
  camera). Texts `pip.*`, `settings.callPip*`. Test Lab `cam.call [open|mic|cam|frame|free|fs|back]` (`auto`,
  `setting`, `inCall`, `open`, tiles / cams / faces / me / speaking, the bar's shown buttons). Harness `cam-call`
  (`site` job: armed in voice, a "tab switch" — the page's handler run on a real click — opens it with two avatars and
  my tile, mic and camera in place, free / frame / full screen act in the room tab, a tile goes back, the setting, leaving
  voice closes it); `film-tab.mjs` `facesCheck` now expects my tile (corner) and the window to stay after Jo's camera goes.
  **Card CAM-FILM B1 (the owner's pick, 6 Dec 2026, `design/film-cameras.md`): smaller and in the room's look.** The
  window asks for 320 × 248 with a camera on and 320 × 80 with none (Chrome may keep a bigger minimum or the size the
  person gave it); a page's colour tokens (`--bg`, `--surface`, `--surface-2`, `--text`, `--accent`, `--ok`,
  `--danger`) are copied into its `<style>` at open (`TOKENS`), so it follows the room's theme, not Google's greys.
  No bar strip: the tiles fill the window (4 px gaps); with nobody's camera on, `body.faces` draws one row of 52 px
  faces (names in the title only). Only three round 34 px buttons (`mic`, `cam`, `back` ↩) in a glass pill over the
  tiles' bottom, shown while the pointer is in the window and 2 s after it leaves (`body.hover`,
  `BAR_LINGER_MS`) and always while focus is inside (`:focus-within`); frame / free window / full screen left the
  window (they are in the room tab, one click away). Kept without hover: the red `.pip-mute` badge (`--danger`) and
  the speaker's `--ok` glow. `cam.call`'s `buttons` now lists those three. Harness `cam-call`: three buttons, the asked
  size (headless Chromium gives the window the page's size, so `requestWindow`'s options are checked), the faces row,
  buttons hidden without hover, the room's colours, my red badge while muted.
  **Card CAM14 (owner, 2 Dec 2026): a ✕ is remembered, and the window opens beside a playing film too.** (1, replaced
  by CAM-TABS below) `cam-pip.ts`
  tells a ✕ from the other closes: `close()` (voice ended, "↩ Room" / a tile) marks `byUs`; on `pagehide` of any other
  close it looks 0.6 s later whether the room tab is still hidden (Chrome closes its automatic window when the room tab
  comes back, so that close finds it shown). Hidden = the person's ✕ → `dismissed()` → cam-float.ts saves
  `callPipOff:<room>` = `1` (`opts.room`) and `syncCall()` disarms the handler for that room (also after a reload). It
  is armed again by ⋯ "↻ Show cameras on other tabs" (`cam.showOnTabs`, `.cam-menu-tabs`, offered only while it is
  off), by turning the settings switch on (`swm-callpip`), or by a pop-out by hand (`pip.open()`; Chrome's own call is
  `pip.open(true)` and changes nothing). (2) Chrome runs `enterpictureinpicture` only from the frame its media
  session is routed to: the top-most frame with a playing player; voice / camera streams are not such players. With the
  cameras in the frame (no film) the room page held the session; a film playing in a YouTube (or any) iframe took it,
  and the room's handler was never asked (the owner: "only when the cameras are full screen"). `keepRoute(on)`
  (cam-pip.ts, run by `syncCall()` with the handler's state) plays a silent looping sound of the room page's own (a 6 s
  8 kHz 8-bit WAV of silence made in memory, a `blob:` `Audio` outside the DOM; nothing is heard, the tab shows no
  speaker) while armed, so the session stays on the room page; Chrome's media controls then list the room tab
  (play / pause from there still reaches the film, Chrome's default for a session without those handlers). Not seen in
  this container's Chromium (its automatic picture-in-picture never fires headless or under Xvfb): the owner's hand
  test checks it. Test Lab `cam.call` adds `off` (closed for this room), `kept` (the keeper plays) and `show`. Harness
  `cam-call` part 6: armed → `kept`; closed while the room shows → still armed; ✕ with the page told it is hidden →
  `off`, disarmed, keeper stopped, still off after a reload; `show` and the ⋯ item arm it again.
  **Card CAM-TABS (owner, 12 Dec 2026): the call window opens on every tab switch, like Meet; one switch turns it
  off.** CAM14's part (1) is gone: a ✕ closes the window for now only (`cam-pip.ts` no longer tells closes apart, no
  `dismissed` / `byUs`); the handler stays armed, so the next tab switch in voice opens it again. No per-room memory:
  `camPip()` (the lazy chunk, so the room chunk doesn't carry it) removes old `callPipOff:*` keys (`save(key, '')`, an
  empty value is a removed setting). The one setting is `opt:callPip` (default on): Settings → Sound & camera → "Show
  cameras on other tabs" (`#opt-callpip`, renamed from CAM12's "Open the call window when I switch tabs": one name for
  one thing, the Planner's pick B) and the cameras' ⋯ item "Show cameras on other tabs"
  (`.cam-menu-tabs`, `role="menuitemcheckbox"`, `aria-checked`; room.css draws the ✓ as `::before`, hidden but keeping its space while off, so the text stays in line; always offered where Document
  Picture-in-Picture exists) are the same switch: cam-float.ts `setTabs` saves it and fires `swm-callpip`; room.ts's
  settings box follows that event, `syncCall()` re-arms or disarms (and starts / stops the `keepRoute` keeper with it).
  Off = no automatic window; a pop-out by hand (⋯ "Pop out") still works. CAM-FILM is unchanged (the film tab's
  overlay shows the cameras; the room tab closes Chrome's automatic window there). Test Lab `cam.call`: `setting`
  (the switch), `auto`, `kept`, no `off`; `cam.call toggle` flips the switch (replaces `show`). Harness `cam-call` part
  6: armed + keeper; ✕ with the page told it is hidden → still armed, keeper on; the next "tab switch" opens it; an old
  `callPipOff:<room>` = `1` is ignored and removed after a reload; ⋯ shows "✓ Show cameras on other tabs"
  (menuitemcheckbox, checked); pressing it disarms, stops the keeper and unticks the settings switch; ⋯ then shows it
  without ✓; off survives a reload; the settings switch on → armed and ⋯ ✓; `toggle` off and on, the switch follows.
  QA1 shots `camera-menu-tabs` (all sizes) and `camera-menu-tabs-off`. Chrome's automatic picture-in-picture never
  fires in the cloud container: the owner's hand test checks a real tab switch.
  **Card CAM-FILM (owner + a friend, 6 Dec 2026): the cameras on the film tab itself, in the room's camera look.**
  The picture-in-picture window "takes so much room"; the film tab already carries our overlay, so the friends'
  cameras show there. **The transport (picked after weighing three ways):** (a) the overlay opening its own receive-only
  links to each friend would cost every friend a second upload of their camera and a server / mesh change; (b) frames
  copied through the extension's messaging (canvas → `ImageBitmap` / JPEG) would be heavy and choppy; (c) **chosen:**
  the room tab, which already receives every friend's camera on its ONE voice connection, forwards those pictures to
  the overlay over a **local WebRTC link** (same computer, `iceServers: []`: nothing goes through our server or a STUN
  server, nothing leaves the computer; friends send nothing more; video tracks only, never an audio track, so voice
  stays in the room tab, §7). Cross-document `MediaStreamTrack` transfer doesn't exist and the overlay's storage is the
  film site's partition (no `BroadcastChannel`), so the link's setup goes through the extension. **Messages**
  (`packages/shared/src/film-cam.ts` `FilmCamSignal` + `cleanFilmCamSignal`, a module of its own so the room chunk
  doesn't carry the cleaner): `hello` (overlay → room, a new `peer` id per receiving link), `ask` (room → overlay: say
  hello again), `offer` / `answer` / `ice`, `map` (which received `mid` is whose camera: the room's member ids, which
  the overlay's own room connection knows too), `shown` (overlay → room: film tab visible, cameras playing there),
  `bye`; ids `[\w.:-]` ≤ 64, SDP ≤ 64 kB, ≤ 12 tracks. **Path** (`{type:'cam-film', signal}`, cleaned at every hop,
  never cached): room page → `site-bridge.ts` → background (bridge port → the shell of that room tab; dropped with no
  film tab) → `shell.html` → overlay page, and back (`handleShell` → only that shell's own room tab's bridge). An older
  extension drops it: no `hello` reaches the room tab and nothing changes (ALT4's window still works), so no
  `EXT_COMPAT` bump. **Sides** (`apps/web/src/ui/film-cams.ts`, a lazy chunk, started by `ui/first-steps.ts`
  `registerFirstSteps`, the chunk every page with the extension already loads, with voice.ts's `faces` (its `pip` and
  `film` = `onRemoteVideo`): the room page's own chunk gains only those two fields, its JS budget being full). It hears
  `cam-film` itself (`onExtensionMessage`). The **room tab** (sender) says `ask` once loaded (an overlay's `hello` may
  have come earlier) and starts a link on each `hello`; its cameras are read from its own drawn tiles
  (`.cam-tile[data-voice-id]:not(.mine) video`: cameras I hid and my own stay out), looked at every 300 ms while a link
  is up (member + track ids); one `sendonly` transceiver per camera (`maxBitrate` 1.5 Mbps), re-used with
  `replaceTrack` when cameras come and go, a new offer only when a camera needs a new slot (a re-used slot's `map` goes
  before that offer, so a name never stays on another person's picture); changes run one at a time (`queueSync`); an offer without an answer in
  8 s starts the link over (`bye` + `ask`); the link ends on `bye` (the overlay's `pagehide`), `failed` or this page's
  `pagehide` (`pageshow` from the back-forward cache says `ask` again). The **overlay** (receiver) says
  `hello` at once (with no camera nothing flows), answers (its messages one at a time), and gives each picture to its
  mirrored voice card (`faces.film`), so the room's own camera tiles draw it (`renderCams`, cam-float's free window in
  the shell, an island of the hole: never over the film's controls); a stalled link (`disconnected` 6 s+, slower each
  time, or `failed`) starts again with a new `peer`; `shown.tiles` counts only tiles really drawn with a moving picture
  (a hidden camera or a folded window don't count), checked each second while pictures come. **Picture-in-picture:**
  the film tab's "📷 Faces on top" (ALT4) is hidden (`style.display`) while cameras are drawn there and comes back
  when they aren't; the room tab closes its call window (`pip.close()`, not a ✕, so nothing is remembered) only when
  it is Chrome's automatic one (cam-float `pip.byChrome`, set by `open(auto)`), the room tab is at the back and the
  overlay says it is visible with cameras drawn (checked every 300 ms); a window opened by a click stays; other tabs
  keep the automatic one. Nothing reopens it if the cameras then stop on the film tab (no click to open it with). **Layout (the owner, 6 Dec 2026, replacing the A1 side-panel pick):** no fixed
  place: the room's own free camera window (cam-float), movable, resizable, folded and remembered as in the room over
  YouTube, with a place of its own on the film page (`camFloat:spot:film` / `camFloat:fsSpot:film`, `spotKey`: the
  room's spot is often over the side panel, where the film page has its chat). Its default spot (no saved one) is the
  film's bottom right, above the film's own controls (`FILM_BAR` 96 px, `FILM_BAR_FS` 120 px in full screen),
  clear of the "Not the film?" card at the top left; CAM8's move beside the video (`offVideo`, over the side panel)
  doesn't run on the film page. The lab's round reset clears the film keys too. Test Lab `cams.film` (room tab: `peer`,
  `state`, `slots`, `sending`, `members`, `offers`, `shown`, `pipClosed`; overlay, when its lab is on: `state`,
  `members`, `playing`, `tiles`, `restarts`). Harness `film-tab.mjs` `facesCheck`: Jo's camera on → a playing tile in
  the overlay, the room tab sends one camera and hears it shown, no `<audio>` and no audio track in the overlay, no
  "Faces on top" there, the tile on screen (`-film-cams.png`); Jo's camera off → the tile goes, the link stays.
- **Resilience to ads (`docs/internal/reklamlar.md`):** a video with a known duration under 60 s (ad/preview) is not
  attached to the engine: nothing goes to the room and it is not seeked to the room's position; when the source of the
  same `<video>` changes we don't attach until the duration is known (at most 3 s); once it is long (the film) we
  attach and the person jumps to the room's position. Scoring lowers short (×0.1), muted looping (×0.2) and small
  corner-pinned (×0.3) videos; frames of known ad networks (`AD_HOSTS`, short list, nothing is blocked) have no
  candidates. In room view, videos playing with sound other than the film's player are muted (unmuted when the room
  ends; if a film is chosen later its sound is restored). We do NOT ship our own ad-block list, `window.open`
  wrapper, or ad skipping (store "single purpose" policy, easy to break). The extension page suggests uBlock Origin
  Lite. 0.9.60: **a5** in room view, a tab opened from the film tab ≤3 s after a click on the film page that goes to
  another site within its first 5 s is closed (background `tabs.onCreated` `openerTabId`; Ctrl+T's
  `chrome://newtab`, links from our site `open-ok` and "Geri aç" `reopen` are untouched; `opt:closeAds`), the site
  shows a "kapatıldı · Geri aç" note; **a6** if the film tab navigates to another site ≤4 s after a click, the overlay
  stays (`Shell.strayed`, `page.strayed`) and the site says "Filme geri dön"; **a3** while a short video plays in the
  active frame and the film is not playing: `{t:'ready', ready:false, ad:true}`: the server does not make the room
  wait, the member gets `ad: true` ("📺 reklamda"), cleared when the film comes (the site also clears it when
  closing). Test: film-server `/popup` `/redirect` `/preroll` (`FILM_AD`).
- **Following a film that moved (card EXT9-1):** film sites often move to a new address and redirect the old one
  (often to another domain). Before EXT9-1 the background closed the overlay on any cross-site address change that
  wasn't an ad redirect, and the overlay's site compared only the tab's own address with the room's (`samePage`), so a
  redirected film showed "Go to the film" forever (the owner's "page not found" evening, 23 Nov 2026; mixed extension
  versions were not the cause: 0.9.97.70 → current follow each other, `scripts/harness/embed/mixed.mjs`). Now
  `site-go` / `navigate` call `sendTo()`: for `ARRIVE_MS` (15 s, until the first click on the film page) every address
  change of the tab is that address arriving: `Shell.landed` follows it, `Shell.site` moves to the new site, the
  overlay stays. **Card STORE3 / SEC6-1 (review 6 R6-1):** arriving ends at the first `status: 'complete'` of the
  landed page (`Shell.loadedAt`); a film site that moved redirects before that. Inside the 15 s window, a cross-site hop
  after the load and without a click is the page's own scripted redirect (an ad): `strayed` ("This page took you to
  another site · Back to the film"), never followed (film-server `/scripted`, embed harness R6-1 case). `pushPage` adds `via` (the address we sent the tab to) while the tab is on the landed path; the site's
  `onRoomPage(url, via, roomUrl)` takes it as the room's film. `caps.version` (the extension's version) tells the
  overlay an old extension (no version) is in it: after "Go to the film" for the same item the card says
  `extensionFollow` ("update the extension") instead of the same button again; before that, the card says
  `extensionOld` when the extension is older (in the overlay: no `caps.version`; on the site: `ext-update.ts` sets
  `<html data-swm-ext-old>`, `extensionIsOld()`): an old build still closes the overlay on a cross-site redirect. No protocol change, no new message
  (optional fields only). Test Lab `ext.follow`; film-server `/hop` (302 → `127.0.0.3`); harness
  `node scripts/harness/embed/mixed.mjs <old-build-dist> [new-build-dist]` (two Chromes, Alex old, Sam new).
  **EXT9-1b, the contract number:** `EXT_COMPAT` (`packages/shared/src/shell.ts`) moves only when the site needs
  something an older extension doesn't do (1 = follows a moved film); never per release. The bridge marks
  `<html data-swm-compat data-swm-store>` (`store` = the manifest has `update_url`, a Web Store install; `fromStore()`
  in `store.ts`), the overlay sends `caps.compat` / `caps.store`. `ext-update.ts`: a lower contract → the dot, the
  bubble (once per contract, `extUpdateSeen` = `c<n>`) and the film card's notes, worded "Chrome updates it by itself"
  for a store install (`extUpdateStore`, `extensionOldStore`, `extensionFollowStore`); the same contract with an older
  release → nothing for a store install, only the quiet dot for an unpacked one. CI (`e2e` job, "Site against the
  previous release's extension"): `scripts/harness/embed/prev-extension.mjs` builds the highest `v*` tag's extension and
  this one (development builds retargeted to the local server), `mixed.mjs` runs the site against both. On Windows (card
  NIGHT1) it links the packages with junctions (a symlink needs an administrator there) and exports the old tag with
  `git archive` instead of a worktree, leaving out top-level names Windows can't write (an old release carries a stray
  `http:` screenshot folder). `scripts/harness/embed/real-sites.mjs` (by hand: needs the internet; its local pages in CI `e2e`) runs the real
  extension against legal demo player pages (Plyr, Video.js, hls.js, Shaka, MediaElement, archive.org, Wikimedia,
  w3schools, MDN, TED): the film tab, the layer, the join, the video found, play and pause from the room reaching it
  (videos in shadow roots and frames included), one line per page; the film tab is followed by target, since a page
  may move to another host (videojs.com → videojs.org). Harness
  `ext-update/run.cjs` covers the wording rules.
- **Manual video pick (0.9.60, extension `picker.ts`):** in the shell "🎯 Video seç" → the overlay becomes a strip
  (`peek = 'pick'`), every frame draws a "Bunu senkronla" button over its videos (closed shadow DOM); the chosen video
  becomes `picked` in its frame (score `PICKED_SCORE`, synced even if short), the old video stops, another frame's
  pick is cleared with `unpick`. Test: `/two`.
- **"Not the film?" (card EXT9-2, `docs/internal/design/film-ads.md`):** an ad video (a betting banner) can win the
  automatic pick. On the film page `ui/film-help.ts` (a lazy chunk only the overlay loads) puts `#film-help` (a `.player-wrap` child, so an island) sits over the film's top-left
  corner for the first `FILM_HELP_MS` (20 s) of each film and again while no video is found after 10 s: "Not the film?
  An ad may be in its place." + 🎯 Pick video (`setPeek('pick')`) + 👁 Show page (`setPeek('page')`) + ✕. Any of them
  (or the top bar's 🎯 / 👁) keeps it away for that film (`helpClosedFor`). It replaced the one-time `peekHint` bubble.
  No extension change. Test Lab `ext.filmHelp`; harness `scripts/harness/embed/film-help.mjs`.
  **First steps (card ALT3, every build):** the card is now a two-step guide with a round step number
  (`.film-help-step`, `data-step`): step 1 while no video is found (`videoFound` false), from the film's start:
  "Start the video: press play on the film page's player." + 👁 Show page + ✕ (no 🎯: nothing to pick yet); step 2
  once a video is found, for `FILM_HELP_MS` from that moment: "Is this your film? If it's an ad or the wrong video, pick
  it yourself." + 🎯 Pick video + 👁 Show page + ✕ (the old "Not the film?" text and its 10 s wait are gone). ✕ / 🎯 / 👁
  still close it for that film. Harnesses: `film-help.mjs` (step 2 over the wrong video), `film-tab.mjs` (film-server `/late`:
  1 → 2). Test Lab `ext.firstSteps` (below) and `ext.filmHelp` (`step`, `fullscreen`). **Card QA7 (4):** the card is
  hidden while the film page is in full screen (EXT-FS: the room's theater is `:fullscreen` / `.fake-fs`), where it sat
  over the film's top-left corner, and comes back after it while still within its time (room tick, ≤ 0.5 s; harnesses
  `film-help.mjs` and `ext-fs.mjs`, every case).
- **Rate lock in the extension:** the engine in the film frame uses `lockRate: true`; the rate only changes from our
  speed menu; changes by other speed extensions are not spread to the room and are reverted (with a stubbornness
  limit). Off on the site.
- **The extension does not run on our site:** the content script is never injected into our pages
  (`exclude_matches`) and does nothing in frames inside our site (`ancestorOrigins`: YouTube player, the site in the
  shell).
- **Kicks and the same browser:** same `cid` + different name → only that name is banned (`cid|n:name`); same cid +
  same name → the host's own tab, closed with a ban-less "kicked".
  **A closed connection is done (card SEC8-1, review 8 R8-1):** a client that never answers the server's Close frame
  keeps a CLOSING socket whose messages still reach `webSocketMessage`. The room drops every message from a socket that
  is not `OPEN` or whose attachment carries `closed`; kick, a refused knock and the flood close go through `shut(ws,
  close)`, which marks `closed` first, closes, then runs `onLeave` once (member list, voice, stream, waits), and
  `webSocketClose` / `webSocketError` skip a socket already marked. Every game object drops a gone socket's messages
  with `isGone` (`ghost.ts`: not `OPEN`, or closed as a ghost / flooder). The HTTP fallback had no such hole (`send` on
  a closed session answers 410). On the client, `voice-p2p.ts` `receive` drops every signal (offer, ask, answer,
  heal) from a connection id not in the latest `members`, so a lingering removed socket never gets an answer with
  the microphone. e2e `closed-ghost.mjs` (a raw TCP client that ignores Close, 30 s each case).
- **Our own dialogs, never the browser's (card UX7, 22 Nov 2026):** the site and the extension never call `confirm()`,
  `alert()` or `prompt()` (their "<address> says:" box; `scripts/check-texts.mjs` fails CI on one). `ui/confirm.ts`:
  `confirmDialog({ icon, title, text, yes, no?, extra?, focus? })` → `Promise<boolean>` (`.dialog-backdrop.confirm-backdrop`
  > `.confirm-dialog`, centred, themed; Esc / a click outside / Cancel = no; Enter outside a button or field = yes,
  a focused button answers by itself; Tab stays inside via `ui/dialog-focus.ts`; `no: false` → one OK button,
  `role="alertdialog"`; `danger: true` (card GC2a, 23 Nov 2026: owner thrown out of Quiz by mashed keys, Tab had
  reached "Leave table" and the confirm opened on its yes) → opens on Cancel, Enter outside a button answers nothing,
  a held (auto-repeat) Enter / Space presses nothing: used by the games' Leave table / Close table (`stage.ts` `sure`),
  the hall's switch (`pickTable`) and Classics' end-match ask (`match.ts`), Snack Bar's new cinema and the How-to-play reset (GC2e); card UI6e: also every destructive question in the room: chat "Delete for everyone", remove from the room (`kickDialog`), hand over the host role, clear the room's emoji, stop saving the room, the home page's "stop saving" and Reset this browser's data; harness `danger-confirms` (site job: each opens on Cancel, a held Enter presses nothing, Enter, Enter changes nothing), `knock` checks the kick question opens on Cancel). **`destructive` (QA26):** the yes button becomes `.btn.primary.danger`
  (`--danger` fill, `--bg` text, ≥ 4.5 : 1 in every theme, hover too, `styles.css`) for every question that removes or
  ends something for good: kick, chat "Delete for everyone", clear the room's emoji, stop saving the room, the home
  page's "stop saving", Reset this browser, close a table / switch tables (closes mine), Classics' end match. "Make host",
  "Leave the table" and the non-danger questions keep the accent. `knock` measures the kick button in all ten themes;
  `danger-confirms` checks red vs accent per question. **Phone back (card UI6c):** in the phone layout the dialog pushes a history entry of its own
  (`history.state.swmConfirm` = its id) and the back button answers no; a button answer gives the entry back
  (`history.back()`) and resolves after that `popstate` (≤ 400 ms), so code that navigates after a yes never races it;
  `phone-room.ts`'s sheet keeps itself when the state after a `popstate` is still its own (`phSheet`). Harness
  `confirm-back` (site job: GN2's "Close it and open …?" on an iPhone, EN + TR: a Cancel-type button, back / Esc / no
  close it and stay in the room, over the People sheet back closes only the question). The rarer ones live in the lazy chunk `ui/confirm-more.ts` (its own EN / TR `TEXT`;
  `confirm.ts` exports thin wrappers that load it): `noticeDialog(title)` replaces `alert()` (chat image / custom emoji
  errors); `copyTextDialog(title, text)` replaces `prompt()` (invite link when the clipboard is refused: a selected
  read-only field); `kickDialog(name)` = "Remove {name} from the room?" + what happens, used by the People tab and the
  voice person menu. Also: unsave a room (`saveOffTitle`), remove my saved room from
  the home list (`unsaveHostTitle`), the lab's "first-time visitor". `confirm.ts` is imported by `app.ts` so it sits in
  the first chunk the home page and the room share (no extra file in the room budget). The room's "keys stay out of
  the room while a dialog is open" guard (`room.ts`) lets Enter through to a confirm dialog. The removed person sees
  the room's own `#kicked` screen ("You were removed"). Test Lab: `ui.kickDialog [name]` (opens it for a made-up
  person, logs yes / no; the lab sweep skips it), `voice.myCamTransform` (my camera pictures' transforms, all
  `none`). Harness: `scripts/harness/knock/run.cjs` (CI `checks` job: names the person, centred, focus, ≥ 24 px,
  Tab trap, Esc keeps, Enter removes, no native dialog); `cam-phone` checks no picture is a mirror. Shots: `kick-dialog`.
- **Who is on the film page (card EXT9-3):** the overlay's site sends `hello.client: 'ext'` (`isShell`; the site sends
  `'web'`), the server's `memberOf` relays it as `Member.client` (a coarse kind, never an address). `ui/presence.ts`
  `whereOf(member, members)` = `'film'` / `'room'`, or null while nobody is on a film page (then nothing is shown): People
  puts "🎬 Film page" / "🏠 In the room" ("Film sayfasında" / "Odada") under the name (`.person-name-box` `.where-badge`, the title says
  "{name} is on the film page"), the together card a small 🎬 on that person's face (`.where-mark`), and the site's film
  card's existing "🎬 Still watching the film: …" line now really fills. Test Lab `people.where`; harness
  `scripts/harness/presence/run.cjs` (CI job `e2e`, next to safety).
  **⏳ still loading (card FROM-APP-2):** the same mark and word (`presence.ts` `whereOf` → `loading`) for whom the room waits
  for (`waiting`, kept by person in `loading`) and for whom it went on without (`Member.slow`, "Still behind"): on the face
  in the together card and in the Shorts seats, and "⏳ Loading" in People. Away comes first.
- **Away (card APP3, 24 Dec 2026; only the phone app says it, spec `design/mobile-app-spec.md` §6.3):** a phone that is
  locked or shows another app. Client `{t:'away', on}` (`RoomConnection.setAway`, which also puts `away: true` into the
  hello of any connection opened meanwhile); without voice the app then closes with `AWAY_CLOSE_CODE` 4101 and connects
  again on return, in voice the connection stays. The server relays `Member.away`, and `Member.owner` on the away real
  host only. Optional additions, no protocol bump.
  **Four lists in `room.ts`:** `joined()` = connected; `seated()` = connected or any seat held (member list);
  `inside()` = connected or away with the connection closed (votes, `/info`: a page that just closed does not count);
  `present()` = connected and not away. Whatever needs eyes on the room asks `present()`: `hostId`, `settleHost`, the
  "everyone ready" wait, the start of a Short, the countdown, the film rating, the runner of a feed, the shared minutes.
  New code picks one of the four on purpose.
  **Seat:** `seatFor` gives an away seat (`AWAY_SEAT_MS`, 10 min) for code 4101, and for someone away and not in voice
  whose connection drops or goes silent; in voice a drop is today's 10 s; 4100 leaves at once. Away seats and people
  together stay ≤ `MAX_MEMBERS`, and one address's away seats + connections ≤ `ROOM_IP_CONNECTIONS` (counted in memory by
  the address hash, which is never stored; a seat from before the object slept counts for every address); past either
  the seat is a reload's, except the host's, which is always an away seat. A newcomer finds the room full when people and
  away seats make `MAX_MEMBERS` (`join`; `admit` counts connections only). The host's 20 s (`hostGoneAt`) start when the
  away seat ends. A connection replaced by `prev` goes through `shut`: a dead one can end minutes later, and a second
  leave would take the seat of its person, away by then. "away" has its own rate limit (`awayLimit`): a burst of other
  commands must not swallow the one word a phone says.
  **Only away people left:** `awaySince` (storage; `idleSince()` = it or `emptySince`): the room pauses after
  `IDLE_PAUSE_MS` like an empty one, and says so to whoever is still connected. Somebody waiting at the door is not
  somebody watching (`someoneHere`). While `awaySince` is set the alarm looks for dead connections every `STALE_MS`, in a
  paused room too: an away phone in voice whose network died would keep the room from ever being deleted. Deletion keeps
  using `emptySince` (connections). **Film rating:** the results come out when everyone present has answered, asked after
  each answer and when someone leaves or goes away (`settleRate`). **Feed:** `handFeed` gives it to the acting host or the person here longest. **Removing:** the host can
  remove an away person whose connection is closed (`kickSeat`, by member id); a stand-in can't remove the away host.
  **Plain requests:** `?http=close&code=4100|4101`; any other code counts as an ordinary close. A fallback connection
  that goes back to a WebSocket closes with its own `UPGRADE_CODE` 4102, which is never sent (it was 4100, "left").
  **Site:** "🌙 Away" / "🌙 Uzakta" in People and a 🌙 on the face (`presence.ts`), no 👑 button for anyone away and no ✕
  for the away host, no chat line when the role only rests with someone else meanwhile (`setMembers`, `hostTold`; the line comes when the
  away host is gone for good), no 3-2-1 for someone alone with away people. A private message to someone away whose
  connection is closed is not kept: `private_gone` ("They can't be reached right now"). Test Lab
  `friends.away [n] [seconds]` and the scenario `away`; lab server op `away-fast` (seats of 3 s, an away
  connection counts as dead after 5 s). e2e `away.mjs` (`raw-socket.mjs`: a phone whose network died), harness
  `presence`.
- **Shared settings (`storage.ts` + extension `store.ts`):** every `save()` on the site also goes to the extension with
  its write time (`__at`). *Card E9-9 (review 9):* the extension keeps them in its own IndexedDB (`swm-settings`, one row
  per setting; a write and its "is it newer?" look are one transaction, so two quick saves never lose one), which no
  content script can open; before, they were in `chrome.storage.local` (`site:<key>`, and the older single object
  `siteStore`), readable from every page's content script. Only `background.ts` opens it (`store.ts`); the site bridge
  and shell.html ask with `store-get` / `store-put` (`store-client.ts`), answered only for our own origin and for the
  overlay of a room's film tab (`mayUseSettings`). `moveOld()` runs at every background start: it copies what an older
  build left (the newer of its two places) and removes it there only after the copy is saved. The language alone also
  stays in `chrome.storage.local` (`LANG_KEY`) for the extension's own texts in content scripts. An asleep background
  answers in about 30 ms (the bridge's port has woken it by then). Test: `ext-review.mjs` part G. On startup
  `syncStore()` reconciles (newest wins), then `app.ts` loads (language/theme correct on the first frame). On the
  main site the bridge is site-bridge; in the shell it is shell.html (the shell site's own storage may be separate or
  blocked; then in memory). Shell mode only if the top frame really is `chrome-extension://` (so another site can't
  read settings with `?shell`).
  An empty value (`save(key, '')`) means "removed": `syncStore` removes such a key instead of writing ''.
- **"Reset this browser's Moviemigo data" (card SET1, owner, 22 Nov 2026):** Settings → About `#settings-reset` → lazy
  chunk `ui/browser-reset.ts` (own `TEXT`, `check-game-text.mjs`): `confirmDialog`, then `resetBrowserData()`:
  `storage.ts` `freezeStore()` stops every later write on this page (`save`, `rawSet`, `sessionSave`: a `pagehide`
  save such as `rememberRoom` would bring a key back) and returns the keys it knows; with the extension it asks for
  its copy (`store-hello`), sends every key (≤ 64 chars) as `{ v: '', at: now }` with the existing `store-push`
  (no new message, no `PROTOCOL_VERSION` bump, works with every extension version) and repeats `store-hello` until the
  copy shows them all empty (≤ 2.5 s); then `localStorage.clear()` + `sessionStorage.clear()` (the browser id `cid`
  too) and `location.reload()`. Resetting in the film page's overlay empties the extension's copy, so the main site's
  next `syncStore` removes its old values. Test Lab: `settings.resetState` (key counts and names). Harness:
  `scripts/harness/settings/run.cjs` (a stand-in bridge keeps the extension's copy across the reload).
- **Knock, "Ask before letting people in" (card R12, 0.9.97.9):** `settings.knock` (host, default off; Room rules
  `#opt-knock`, the invite window's `#invite-door` for the host). In `RoomObject.join()` `mustKnock()` runs before the
  connection gets a name: a browser key not in `admitted` (storage, 24 h after it was last in (`admit24h` on leave),
  ≤ `MAX_ADMITTED` 500; cleared on the empty-room reset) and not the host's waits as a knocker (`Attachment.knock`,
  no `welcome`, no member, a second `hello` refused). The host's tabs get `{t:'knocks', list: KnockEntry[]}`
  (`sendKnocks`, after every join / leave), knockers `{t:'knock-wait', hostHere}`; `{t:'knock-answer', id, allow}`
  (host only): allow → admitted + `join`, refuse → banned like a kick (`kicked`, 4003). Limits: `MAX_KNOCKS` 8 at the
  door, `KNOCKS_PER_IP` 2 (`knock_busy`, 4010), `KNOCK_MAX_MS` 10 min (4011). Turning it on admits everyone present.
  BH3 (0.9.97.19): the list goes to whoever acts as host (`hostId`: the real host, or the oldest person during their
  absence; the rule `answerKnock` checks), everyone else gets an empty list (so "Make host" moves the cards); the same
  browser knocking again replaces its older knock (4005); turning the switch off lets whoever waits in at once.
  Site: the join card becomes `#knock-wait`, the host's `.knock-card`s top right (`drawKnocks`, `roomJoin` sound).
  Tests: e2e `knock.mjs`, harness `scripts/harness/knock/run.cjs`.
- **Handing the host role on (0.9.93.2):** `{t:'make-host', id}` (host only, not to a TV): `hostKey` becomes that
  person's key for good (all their tabs), the old host is a guest; everyone gets `members` and the chat says "X is now
  the host"; the new host gets the removed list (`bans`, BH4). UI: 👑 next to each person in People (`people.ts`) and "👑 Make host" in the person menu (`voice.ts`), both
  after a confirm (`askMakeHost`). Only the real host (`hostKey`) may, not a guest acting as host during the reload grace (M2). Test: e2e `host.mjs`.
- **Host handover:** when the host's last connection leaves, `hostGoneAt` is written; if they return within 20 s
  (`HOST_GRACE_MS`) they stay host (page reload); otherwise on the next join hosting moves permanently to the oldest
  person in the room (`settleHost`); the old host cannot take it back. **Card HOST1 (owner, 30 Nov 2026): not in a saved
  room.** There `settleHost` never moves the host key: while the owner is away the oldest person acts as host
  (`hostId`; playback, room rules, kicks and the knock cards, as QA4's acting host; never save, rename, "Make host" or
  the 👑), and the owner's browser is host again the moment it is back, however long it was away. The members message
  carries the optional `ownerAway: true` while a saved room's owner is away (no protocol bump); Test Lab `room.owner`
  shows it. One-time rooms hand the room on for good as before. E2E `scripts/e2e/host.mjs` "HOST1" (a saved and a
  one-time room side by side, one 21 s wait).
- **Held seats on reload (card QA27a):** when a person's last connection closes with 1000 / 1001 / 1005 / 1006 (a
  reload or a dropped network; never a kick 4003, a ban, a TV or `LEFT_CLOSE_CODE` 4100 = a real leave: the TV remote's Leave, a Test Lab friend leaving), `holdSeat` keeps them in `seats` (storage key
  `seats`, by browser key) for `SEAT_GRACE_MS` (10 s). `seated()` = joined people + held seats feeds `membersMessage`
  and `hostId`, so the others' member list does not change and nobody else becomes acting host (`isHost` is false for
  everyone while the host's seat is held). The same browser coming back (`takeSeat` in `join`) takes the seat; with
  the same member id (`prev`) it keeps its old `joinedAt`, so the others see nothing (no "left / is host / joined"
  lines). A seat nobody took is let go by the alarm (`releaseSeats`: members, bans, knocks sent) and the normal lines
  follow. Voice, a stream, a table and an ad break are not held. e2e: `handover.mjs` (end). A longer seat for a locked
  phone: "Away (card APP3)".
- **Sleep resilience (DO):** the "everyone ready" state (`WaitTracker.snapshot`) and `emptySince` are written to
  storage; a single alarm covers both the 12 s wait and the 24 h room deletion (`scheduleAlarm`). Never rely on
  in-memory `setTimeout`.
- **A room left empty (card ROOM-IDLE, owner 6 Dec 2026):** the owner came back to a room 12 hours later: "Now playing:
  …" on a black player that never started, also after a reload. Cause: a playing room whose only connection had gone
  silent (a frozen background tab, a sleeping phone: the socket stays open, nothing more is heard) never counted as
  empty, because stale connections (`STALE_MS`, 150 s) were only dropped when someone sent a message or joined; so
  `emptySince` stayed null, nothing paused it, and its place ran hours past the video's end. Real YouTube loaded beyond
  its end can stay black without ever saying "ended" (the engine then retried play forever); a file ends, the room
  stops on it past the end, and a reload does the same again.
  Fix, server (`apps/server/src/room.ts`): while the room plays, `scheduleAlarm` adds `firstStaleAt()` (the least
  recently heard connection + `STALE_MS` + 1 s) and the alarm runs `pruneStale` then (through `shut`, so a late close
  event does not run the leave twice); a play / pause starting or stopping the room reschedules, and so does every join
  into a playing room (a connection counts only once it has a name). When the silent ones were the last in,
  `emptySince` becomes the moment the last one was last heard, or the last real leave (`lastLeftAt`) if later. Then `freezeIfLongEmpty` runs from the alarm too (as well as at a join): empty for
  `IDLE_PAUSE_MS` (2 min, so a reload never counts; the lab's `idle-fast` makes it 3 s for that room, `labIdleFast`)
  while playing → paused at `expectedPosition(state, emptySince)` with `PlaybackState.idle: true` (optional field, no
  protocol bump); tables close as before. Any play / pause / seek / item (`apply`, a `stateAction`) drops `idle`, and
  so does every pause or play the room makes itself (`noIdle`: the scheduled start, the "everyone ready" wait, a
  recap show). `next` with `past` counts only when the room's place is ≥ `PAST_MIN_S` (60 s) into the item and, in a
  host-only room, from the host (`pastAllowed`; otherwise the video is simply over); with "auto next" off the server adds `hold`
  (never read from a client) and the room empties keeping its queue.
  Client: the room's engine has `pastEnd` on (`SyncEngine` option; never in the extension, where an ad or a preview may
  be the video for a while): with the server's clock known, my player never having played this item (a natural end,
  even one a throttled tab notices late, keeps its "Video ended"), the player at its own end (not an ad or an old
  length) and the room's place more than `PAST_END_S` (60 s) past that length, for `PAST_HOLD_MS` (3 s) → the normal
  "ended" path steps aside (`pastLike`) and `onEnded(id, true)` goes once per item → `{t:'next', from, end,
  past}`; `room-logic` `next` with `past` and nothing queued empties the room (`item: null`), with something queued plays
  it. "▶ Continue": `room.ts` `idleCard()` loads `ui/idle-card.ts` (lazy, its own EN / TR `TEXT` and CSS) while the
  state is `idle`, paused, with an item that is not a film page, my frame shows the video and not in the shell (read
  again once the chunk is in): a card centred in the video's place, left of the rail ("The room paused while everyone
  was away." + a 44 px button; a guest in a host-only room gets "The host can continue it." instead); a press sends
  `play` at the paused place, for everyone. It shows only while paused, so it is never over a playing YouTube player.
  **A pause with a reason, and waiting for a friend (card APP16, 28 Dec 2026; asked for from the phone app, shown on the site too):**
  `PlaybackState.hold` = `{ why, by, pk }` on a paused state (`pk`: the person, names repeat). `{ t: 'hold', why: 'tea' | 'door' | 'minute' }` sets it, `{ t: 'go' }` plays
  on from the same second `COUNTDOWN_MS` later (alone, or with the countdown off: at once); play or a new item drops it, a
  seek does not. Both need the right to steer. `{ t: 'expect' }` = "I have just sent an invitation": `expecting` (stored,
  `EXPECT_MS`, only when nobody else is here); while it lasts `countdown()` lets a video somebody **chooses** (`load`, `enqueue` into an empty room; never the next one of a list, never with a film time) that would get the 3-2-1 stand at 0:00 with `why:
  'friend'` (nobody can send that one). `settleHold` (somebody joins or comes back from another app): with two people
  watching the room plays `FRIEND_LEAD_MS` (8 s) ahead, and `primed` from everybody makes it 3 s (`lead.margin`); an old page that never says so
  only costs the 8 s. A film time set meanwhile wins: nothing starts before it. With the countdown off it is `START_LEAD_MS`. `/info` says `waits: true` (not with a door, not when nobody is there any more). A reason nobody came back from is an ordinary pause for whoever is
  alone there after `HOLD_STALE_MS`. The engine primes a player that stood in place while the room was paused (`prime()`, once per item).
  Site: `idle-card.ts` says why, with "Go on" / "I'm back" / "Start now"; the join screen says "The video starts when you are in";
  `runCountdown` shows numbers only for the last 3 s; whoever learns of the start from `welcome`, or of the second person only after it, counts too (`countAlong`). Lab: `room.hold`. Tests: e2e `hold.mjs`; harness `room-idle` (4); unit `room-logic`, `protocol`, `sync-engine`.
  **After a pause, a jump and an invitation (card FROM-APP, 1 Jan 2027; the app had them since APP16 / APP18):** `room.ts`
  `afterAct(was, action, by)` → `ui/after-acts.ts` (lazy, loaded with the room's first pause or jump; `told()` hears every
  later `state`; both it and `idle-card.ts` read the room through `cardRoom()`, type `CardRoom`). One line, `#after-act`
  (`.home-ask`): my own pause with another person in the room (not a TV, not a Short, not a guest in a host-only room) asks
  "Tell the others why" for `WHY_MS` (20 s; tea / the door / 1 minute → `hold`); a jump of 6 s or more (`@swm/shared/jump`
  `jumpOf`, shared with the app: several of one person are one, so one press of an arrow key, 5 s, asks nothing and two do (`small` steps are remembered); the way back is none) says who and where to with "Undo" for
  `JUMP_MS` (7 s, sends `seek`) to everybody who may steer, instead of the short "Sam jumped to …" note. On a film page (the
  room tab and the shell), where `idle-card.ts` shows nothing, the line also says a friend's reason with "Go on" / "I'm
  back"; a new reason ends the offer of an older jump. The setting "Alex paused" note off: neither question, the reason stays.
  Place: `NOTICES` (YouTube and Twitch, whose player stops while anything lies over it: by the chat, or in the open tab, `ui/ask-place.ts` `intoOpenTab`, shared with "Pick together");
  an upright phone always by the chat (its video is small). `.after-act` hides while something else has my frame.
  Invitations: copying, sharing, WhatsApp or the QR picture (`openInviteDialog(…, sent)`, `shareInvite`) send `expect`.
  The reason is its own activity line ("You are making tea.", `CardRoom.log`), instead of a second
  "paused". The chat keeps its newest line in view when its list gets smaller (`chat.ts`, a `ResizeObserver`).
  Lab: `room.acts`. Tests: `jump.test.ts`; harness `after-acts`, `film-tab` (the real extension).
  Known leftovers: a saved room's `history` for a dropped silent connection keeps the drop time; a knocker who was
  never let in still keeps the room from counting as empty. Lab: `room.idle` (`ui/lab-room.ts`, registered by the lab: `idle-now` pauses the
  room as the alarm would; `past` = `idle-past`, the playing room's place moves 12 h on; `fast` = `idle-fast`; writes
  paused / idle / Continue shown). `rail.speed` and `join.links` moved to `ui/lab-room.ts` too (the room's JS budget; `RoomLab.state()`).
  Tests: e2e `idle.mjs` (a reload inside the grace changes nothing; lab: past the grace the room is paused where it was,
  idle; play drops the mark; `next past` empties or moves on; live: the ops are refused) and `idle-ghost.mjs` (local:
  a silent connection, 156 s later the room is paused near where it was last heard and the connection is gone); unit
  `room-logic.test.ts`, `protocol.test.ts`, `sync-engine.test.ts` (ROOM-IDLE); harness `room-idle` (Continue at 1366 /
  1920 / tablet, beside the rail, plays for everyone; a place past the end empties the room or plays the next one,
  also after a reload).
- **HTTP fallback for networks without WebSockets (0.9.92, owner's phone hotspot, `docs/internal/hotspot-connection.md`):**
  every room / game connection goes through `openSocket` (`packages/shared/src/socket.ts`): a WebSocket first; not
  open within 6 s (`WS_OPEN_MS`) or failed before opening → `HttpSocket` on the same address with `?http=open|send|poll|
  close` (POST open → `{sid}`; POST send = JSON array of message strings, ≤ 40, ≤ 1.1 MB; GET poll held ≤ 20 s, answer =
  messages one per line; `410 {code}` = closed). Server `apps/server/src/fallback.ts`: `PollHub` per Durable Object,
  `PollSocket` shaped like a hibernatable WebSocket (send / close / readyState / attachments); the objects' socket lists
  are `ctx.getWebSockets()` + `polls.sockets()` and every message goes through the same `webSocketMessage`; new
  connections are set up in `admit()` (shared by both ways). The Worker's `connect()` routes both (only `open` counts
  against `CONNECT_LIMIT`; origin checked; `X-SWM-Ip` / `X-SWM-Room` set only by the Worker). Sessions are in memory
  (idle 45 s → closed, never polled 10 s after `open` → closed; BH8: closed in the object's alarm (`PollHub.sweepDue`, the
  objects' `scheduleAlarm` include `nextDue()`, `open` calls the `schedule` handler), never from a bare `setInterval`:
  the room's leave run from a timer long after the last request reset the live object now and then (every socket 1006); a restart → `410` → reconnect with `prev`). Limits (0.9.93.8, security review 2 H1): `send` bodies read as a stream up to `SEND_BODY_BYTES`, ≤ 11 M characters queued per session (one full join with every emoji + chat image fits), ≤ 24 M per object (`HUB_BYTES`); `hello` is accepted once per connection (`bad_message` after), votes count only people in the room (≤ `MAX_MEMBERS`). Once needed, the tab prefers it (`sessionStorage`
  `swm:http`, 30 min); the room's socket probes `/api/probe` (Worker-only WebSocket, says "ok") after 1, 2, 4 … 10 min
  and closes with `UPGRADE_CODE` 4102 to reconnect over a WebSocket. A closing page hands its member id to the next
  page of the tab (`swm:prev:<room>`, 30 s) so a reload replaces the old connection at once; the fallback's close goes
  as a beacon. The room's alarm never deletes a room with `emptySince === null` (starts counting instead). The site
  marks `<html data-swm-transport="ws|http">`. The TV pairing socket stays WebSocket-only. Tests: e2e `fallback.mjs`,
  unit `socket.test.ts`, harness `scripts/harness/hotspot/run.mjs` (proxy swallowing upgrades in front of
  `wrangler dev` serving the built site).
- **Networks that cannot connect (0.9.79):** on some mobile networks (the user's phone hotspot) the page loads but the
  room's WebSocket neither opens nor closes (stuck on "Bağlanıyor…"). `RoomConnection` closes a connection that does
  not open in time and retries (`OPEN_TIMEOUT_MS`, 16 s since 0.9.92, `onFailures`); after 2 failed attempts the room shows
  "📶 Odaya bağlanılamıyor" (`.net-hint`, suggests another network / DNS 1.1.1.1); once the page has been connected
  (`everOpen`), the same card says "📶 Connection lost · Reconnecting…" (`netHint.lostTitle` / `lostText`) instead, since
  a drop is not the network blocking us (QA26; `offline-reload` harness part 4). `/connection` (`diag.ts`, the old `/baglanti` redirects): page
  protocol (h3 = UDP), plain request, WebSocket open, welcome, ping; "Sonucu kopyala" (0.9.92: + a 200 kB answer, a tiny
  WebSocket, the HTTP fallback and a `guess:` line). The HTTP fallback shipped in 0.9.92 (above); an own domain is still
  recommended (workers.dev may be filtered).
- **Site:** on reload (same tab, `sessionStorage` `in:<room>`) the name step is skipped and the intro animation is not
  shown again. ⟳ calls `connection.reconnect()`. If a ping gets no answer for 15 s, `RoomConnection` reconnects (don't
  only look at "silent for long": Chrome throttles background-tab timers to once a minute).
- **First-time path (0.9.91.20, PDF item 1, owner chose "one screen" + "3 tips"):** the join step is one card
  (`room.ts` `renderRoom`): "🍿 Ali seni bekliyor" / "Ali ve 2 kişi…" + "Şu an: <title>" from `GET /api/rooms/:id/info`
  (`count` = people by cid without TVs, `people` = up to 3 names, the ones here longest first, `faces` = their avatars in
  the same order or null (card APP3, for the app's invite ticket), away people included even with their connection
  closed: whoever sends the link from the phone's share window has just left the app, `playing` = the current item's
  title or null; names are already visible to anyone in the room; with `settings.knock` on, `people` and `faces` are `[]` and `playing` null, so the
  link alone shows nothing behind the door: SEC8-8, review 8 R8-12), the avatar is a button next to the name (`openAvatarDialog`; its ✎ badge `.join-avatar-edit` uses the primary button's
  colours, `--accent-btn` / `--on-accent`, ≥ 5.3:1 in every theme: NIGHT1 M2), one
  "Odaya gir". The first time in any room (`localStorage` `tipsSeen`) `ui/first-tips.ts` shows 3 bubbles: 🔗 Davet et
  → the link box (＋ on phones) → 🎙 Sese katıl ("Sonraki" / "Anladım", ✕ / Esc end them; not in the shell / TV).
  Card QA4: one run per tab; Esc ends them only while a bubble shows (the Esc that closed the invite window used to mark
  them seen while the waiting tip still came back); `show()` stops once `tipsSeen` is set and a `storage` event ends
  them in every tab of the browser. A bubble avoids the main buttons (`KEEP_CLEAR`: Invite, the link box, Join voice,
  ⋯): centred under its button first, then slid so the arrow is near one end (≥ 10 px), then above. A note at a button
  (`.hint-bubble`, "No microphone found") goes before a tip: one in its way is hidden until the note is gone (CLEAR-WIN). Test Lab
  `tips.show` (forget and start again; Undo ends them), `tips.state` (seen, running, the bubble's text and step, what it covers,
  `done`: the tips skipped now); harness `qa4`.
  NIGHT1 (H1, M3): `KEEP_CLEAR` also holds the link row's ⠿, 🔍, Add to queue, Play now and the rail `#fs-dock` (a bubble
  over Play now swallowed its click); `place()` also tries the spots right beside each of them and, when none is clear
  (1366 × 768: Join voice sits under Invite), takes the one covering least, the link row and the rail counting double.
  Each tip has a `done()` and is skipped once its step is done: Invite when the invite window was shown in this visit
  (`ui/invite.ts` sets `html[data-invited]`), the link box when it holds text or a video plays (`.room.has-item`),
  voice when Join is hidden or disabled; the count ("1/2") counts only the tips still to come.
  LAB3: on a phone held sideways (`html.phone.sideways`) a tip waits hidden (and the first one waits to start) until the
  phone is upright again, so it never covers "Watch fullscreen"; the sideways empty room's box takes the column's full
  height (`.player-wrap` `aspect-ratio: auto`, `100dvh`) and the right column is `min(53%, 380px)` with a 13 px
  placeholder (only `html.sideways.ph-room`; QA4: the rule had no `.ph-room` and every landscape computer got it too), so an iPhone SE fits it and "Say something…" stays whole. Since PH4 the turn note covers a sideways
  phone's empty room (the layout stays under it). Harness `phone-sideways` (site job).
  Extension install while the "Filme git" card waits: the extension has the `scripting` permission and on
  `onInstalled` (`install`) injects `site-bridge.js` into open site tabs; the site watches `data-swm-extension` and
  redraws the card ("✓ Eklenti kuruldu!"). Store-time follow-up: a one-click store link on that card.
- **Ghost connections:** the server keeps each connection's last message time (`seen`); connections silent for 150 s
  are closed and dropped (`pruneStale`, on join and at most every 20 s). **Reconnects (0.9.84):** `RoomConnection`
  remembers its member id from `welcome` and sends it as `hello.prev`; the server closes that old connection at once
  (`4005 replaced`) if it has the same `cid` — before, the old one stayed in the room (people count went up, a frozen
  camera tile) until the stale check. The room title counts people (name + avatar), not connections.
  **Same member id on reconnect (0.9.91.16, owner: "why does it throw me out of voice and put me back"):** the server
  keeps `memberIds` (id → cid, storage, 24 h, at most 200) and gives `hello.prev` back as the new connection's id when
  the browser id matches and nobody holds it (also after a server restart / deploy, when the old socket is gone).
  The site then keeps voice as it is (`P2pVoice.resume()`: only re-announces mic / camera; no leave + rejoin), and
  `P2pVoice.sync` waits before closing a vanished person's connection (15 s if they left the list, 2.5 s if they are
  still in the room without voice). Voice-join sounds skip people who come back within 30 s. The film page (ExtVoice)
  still rebuilds. Tests: e2e `handover.mjs`, `voice/run.mjs` (the same camera track survives ⟳).
  **Quick leave → rejoin (card VC2, CI flake in `cam-laptop`):** the offerer (smaller member id) kept a connection it
  had made for the friend's previous voice session (the friend joined, left and joined again before answering; the
  2.5 s grace kept it, the room had dropped the offer): a connection in "new" never fails, so it stayed "new/new" and
  no camera came. Now (`packages/shared/src/voice-p2p.ts`): (1) every offer carries a fresh connection id `c`
  (optional `Signal` field, validated in `cleanSignal`; no protocol bump), the answer and each candidate carry it
  back, and an answer or candidate for another id is dropped (a late answer to the old offer was applied to the new
  connection); (2) someone back in voice after a short absence gets a link that was never `connected` dropped and made
  again; (3) the answerer that gets no offer from someone in voice asks for one (`{ ask: true }`, after
  `ASK_AFTER_MS` 2.5 s, then every 4 s, at most 5; the offerer drops what it has unless its offer is under 1.5 s old,
  crossing the ask, and calls again; old clients ignore it; card CI7: the answerer also asks when the connection it
  answered is still `new` `STUCK_AFTER_MS` (5 s) after it was made: the offerer had dropped it and had none, so only
  the watchdog rebuilt it); (4) a link not `connected` within `CONNECT_TIMEOUT_MS`
  (15 s) is handled like a failed one (`lostPeer`, the usual backoff); (5) after the other side's DTLS goodbye the
  room's voice list is checked again 1.5 s later (they may already be back in voice); (6) card CI11: the room relays
  signals within a per-pair budget (`pairSignalLimit` in `apps/server/src/room.ts`, burst 40, refill 6 a second, was 2;
  per person 120 + 12/s, security L2): a few quick rejoins (an offer + 4-7 candidates each) emptied the old one and the
  next offer was dropped silently, so the camera waited for the watchdog. Tests: `voice-p2p.test.ts` (a
  fake room that relays only between people in voice; each case fails on the old code), harness `voice-rejoin` (two
  Chromiums, both cameras on, 20 rounds: plain, the CI order with the rail's 📷 refused first, and a flash join → leave
  → join; both pictures move again within 10 s, ~1.2 s here; the old code failed 4 of 20 at "new/new"; `checks` job),
  Test Lab `voice.rejoin [n]` (📊: leaves and joins n times, my camera as it was, and says how long until every link is
  up again).
  **Camera sharpness per people count (card VC2 part 2, Planner):** the camera opens at 640×480, 24 fps
  (`CAM_CONSTRAINTS` from `CAM_CAPTURE`; it was 320×240, 15 fps, soft in the frame / fullscreen). Voice is a mesh, so
  each friend's connection gets its own encoding (simulcast would add nothing): `P2pVoice.tune` sets
  `scaleResolutionDownBy`, `maxBitrate` and `maxFramerate` from `packages/shared/src/cam-quality.ts`. The room's step
  `camGroupLevel(others in voice, cameras on)`: L0 640×480 900 kbit/s 24 fps (two people) · L1 640×480 600 kbit/s 20 fps
  (three) · L2 480×360 400 kbit/s 15 fps (four or five, or 3–4 cameras) · L3 480×360 280 kbit/s 15 fps (six or more, or
  5+ cameras) · L4 480×360 180 kbit/s 12 fps (only a weak link). **CAM7 floor (owner, 23 Nov 2026, "never go below 480p
  or 360p"):** no step is smaller than `CAM_FLOOR` 480×360 (4:3) or slower than `CAM_MIN_FPS` 12 — more people or a
  weak link lower the frame rate and bitrate, not the size. Re-tuned when the voice list changes the step and when a
  link comes up. Each person's camera traffic, every link healthy and all cameras on: 2 people 0.9 Mbit/s up and down,
  4 people 1.2, 6 people 1.4 (= before), more people `(n−1) × 280` as before (`camTraffic`, unit-tested). **Weak
  links:** in voice, every 5 s each link older than 15 s (the browser's estimate ramps up first) is read (`cam-links.ts`,
  a lazy chunk: remote-inbound `fractionLost`, the nominated pair's `availableOutgoingBitrate`, outbound
  `qualityLimitationReason`): losses over 8 %, an estimate under 70 % of the step's cap or a `cpu` hold step that friend
  one down at once (`MAX_DROP` 4, down to L4); at L4 still weak (CAM7) the copy **pauses** (`LinkState.paused` →
  `encoding.active = false`: the friend keeps my last frame, frozen, their picture unchanged below 360p); three calm
  looks in a row (losses under 2 %, the estimate 1.5× the step's cap) start it again, then step back up. The `bandwidth`
  hold is ignored (reported on every new link while the estimate ramps up; the browser already shrinks the picture for
  it). **CAM7 notice:** a small "📶 weak connection" chip (`.cam-weak`, `voice.weakMine` / `voice.weakFriend`) shows on
  a tile — my own when most of my copies struggle (`me`), a friend's when their camera reaches me badly (`sampleInbound`,
  `inboundWeak`: > 8 % of its packets lost or no new frame), never a friend's while mine shows; on after one weak look,
  off after three calm looks (~15 s, `stepNotice`). `P2pVoice.onLinkNotice(me, weak[])` drives it; `linkNotice()` reads
  it. Test Lab `cam.quality` (📊, `ui/voice-lab.ts`, lazy): per friend the step, the size asked and really sent, fps,
  kbit/s sent against the cap, plus the same as JSON; `cam.weak [me|friend|off]` fakes the chip. Harness `cam-quality`
  (rooms of 2 / 4 / 6 / 8, every friend's step and that no copy is under 480×360; the friend receives > 320 px with two
  people; the `cam.weak` chip on the right tile; prints the measured uploads; `checks` job, `site` is at its time limit).
- **A frozen camera heals by itself (card VC6, 30 Nov 2026; `cam-repair.ts`, `voice-p2p.ts`, `cam-links.ts`):**
  **Cause found:** the CAM7 pause could last for good. A paused copy sends no video, so the friend's loss report for it
  is never renewed (the stale `fractionLost` stays over 8 %) and the browser's estimate does not climb on voice alone:
  `adaptLink` never saw three calm looks, the friend's picture froze on my last frame with "📶 weak connection" over it,
  and only a voice rejoin (fresh `LinkState`) ended it; camera off / on kept the paused `LinkState`. Now:
  (1) **a pause is bounded** (`pauseLooks`: tried again at the floor after 15 s, then 30 s, then every 60 s;
  `LinkState.pauses` / `looks`; the first look after a try has `grace` and is not judged weak; a step back up forgets the
  pauses). (2) **The receiver's repair ladder** (`stepRepair`, run on every `checkLinks` look of a warm, connected
  friend whose `voice.cam` is on and not switching): `framesDecoded` unchanged for `STALL_LOOKS` (2) looks → step 1
  `ice`: a `{ heal: 1, c }` signal (protocol, optional, no bump; old clients ignore it) makes the friend reset their copy
  for me (`resetCopy`: pause forgotten, track set again, `tune`), and the side that makes the offers renegotiates in
  place with `restartIce()` + `createOffer({ iceRestart: true })` (the answerer answers an offer with the same `c` on
  the connection it has, `stable` only); `STEP_WAIT_MS` (8 s) later still stalled → step 2 `video` (`heal: 2`: the
  sender `replaceTrack(null)` then the track, a fresh encoder and key frame, plus the renegotiation) → step 3 `rebuild`
  (offerer: close + `call`; answerer: `{ ask: true }`); still stalled → rest (`REST_MS` 1 min, 2 min, then 5 min; kept
  per member in `P2pVoice.repairs`, so a rebuilt connection never restarts the ladder: no loop). A new frame at any
  look = `healed`. A friend's heals reset my camera copy at most once per `HEAL_DEBOUNCE_MS` (`Peer.resetAt`; SEC8-10,
  review 8 R8-13: a peer could make my camera stutter ~6×/s). A heal the friend asks within `HEAL_DEBOUNCE_MS` (3 s) of my own renegotiation is not renegotiated
  again (both sides noticed). Signals per step: a heal, an offer, an answer and a few candidates, far under CI11's pair
  limit. (3) **ICE trouble** on a connection that was up: `disconnected` → `ICE_RESTART_AFTER_MS` (2 s) → the same
  ICE restart heal, `failed` → at once; not `connected` `ICE_RESTART_WAIT_MS` (10 s) later → `lostPeer` (the old
  rebuild with backoff). Before VC6 a `disconnected` link was closed after 5 s. (4) **Camera on** (`setCam(true)`):
  every friend's `LinkState` starts over (`drop` 0, `grace`), the new track goes in and each pair heals at step 1 (the
  offerer renegotiates; the answerer sends `heal`), so camera off → on fixes a frozen picture. **UI:** while a repair
  runs, `P2pVoice.onRepair(id, on)` → `cam-watch.ts` `markRepairing` → that friend's picture shows
  "Reconnecting the camera…" (`voice.camRepairing`, the same `data-cam-note` as "camera changing…"; ends at the next
  look with a frame). Test Lab: `voice.camFreeze` (🎬: my copy to every friend paused for good, `LinkState.labHold`)
  and `voice.heal [on|off]` (📋: this tab's ladder on / off, each friend's step, rests and my copy's pause;
  `repairStates()`). Tests: `cam-repair.test.ts`, `voice-p2p.test.ts` "card VC6", `cam-quality.test.ts` VC6. Harness
  `cam-heal` (`contrast` job): the ladder heals a frozen picture (~10 s) with the note shown; with the receiver's ladder
  off the picture stays frozen 15 s (the old bug) and camera off → on heals it; UDP on the loopback dropped for 10 s
  (`iptables`, `sudo -n` on CI) and both pictures come back, nobody leaving voice. Streams (`live-p2p.ts`) are not
  covered (they ignore `heal`).
  Since QUOTA1a "last message" means the later of `seen` and the runtime's last free-keepalive answer (`heardAt`, below).
- **Durable Objects and their migrations** (`apps/server/wrangler.jsonc`; all SQLite-backed, a new class = a new
  migration tag, never an edited one): `v1` `Room` (`ROOMS`), `v2` `Game` (`GAMES`), `v3` `Draw` (`DRAWS`), `v4` `Quiz`
  (`QUIZZES`), `v5` `TvLink` (`TVLINKS`), `v6` `Poker` (`POKERS`), `v7` `FeedbackGate` (`FEEDBACK`), `v8` `MoveLink`
  (`MOVELINKS`), `v9` `YoutubeUsage` (`USAGE`), `v10` `IpKeys` (`IPKEYS`), `v11` `UploadGate` (`UPLOADS`), `v12` `Sea`
  (`FLEETS`), `v13` `FallbackGate` (`FBGATE`), `v14` `Duel` (`DUELS`, Five Frames Duel, 0.9.97.99).
- **Free plan quota guards (card QUOTA1a, 0.9.97.93; `docs/internal/OPTIMIZATION.md`, `docs/internal/security-review-cf.md`
  CF-1 / CF-3 / CF-5):** every message that reaches a Durable Object is billed, an awake object is billed by the second,
  and on Free a used-up quota stops every object until 00:00 UTC (a full storage until rooms expire).
  - **Free keepalive** (`packages/shared/src/keepalive.ts`, `apps/server/src/keepalive.ts`): pages send the exact text
    `KEEPALIVE` (`{"t":"hb"}`); every object answers it through `ctx.setWebSocketAutoResponse` (`startKeepalive`), so it
    neither wakes nor bills the object and a room where people only watch can hibernate. The room page sends it every
    10 s (`ROOM_KEEPALIVE_MS`) and a real `{t:'ping', c}` (a `ServerClock` sample) every 30th tick (5 min, `ROOM_CLOCK_EVERY`; LOAD1: each one wakes the room for ~10 s of billed duration; `ServerClock` drops samples older than `SAMPLE_MAX_AGE_MS` 12 min) plus the burst after
    opening; game pages every 15 s (`GAME_KEEPALIVE_MS`) and a real ping every 4th tick (their clock offset; Classics and Sea Battle every 20th, 5 min, `TABLE_CLOCK_EVERY`, LOAD1: an idle table of 2 was awake a third of the time). Any answer
    counts as "heard" for `RoomConnection`'s 15 s silence check; the answer never reaches `onMessage`. Liveness checks read
    `heardAt` = max(`seen`, `getWebSocketAutoResponseTimestamp`): the room's 150 s stale check and the games' `GHOST_MS`
    (`ghost.ts` takes a `heard` function). The HTTP fallback can't be auto-answered: its keepalive reaches the object,
    which answers it (`answerKeepalive`). Old pages' `{t:'ping'}` still works as before. Draw & Guess and Quiz phases that
    are overdue are nudged by the page's explicit ping (the keepalive no longer wakes them). Text not matching exactly
    reaches the object as before.
  - **Limits** (`apps/server/src/limits.ts`): a default in code and a Worker variable of the same name
    (`wrangler.jsonc` has `keep_vars`, so one set in the dashboard survives deploys): `MSG_RATE` 20/s + `MSG_BURST` 120
    (a token bucket per connection, `FloodGuard`; real pings count, the keepalive doesn't; `DRAW_MSG_RATE` 40 for the
    drawer's strokes): over it the room sends `{t:'error', code:'flood'}` and closes with 1008 (the page shows
    `error.flood` and reconnects after 10 s, doubled for a repeat within 2 min of coming back, up to 2 min:
    `RoomConnection` `FLOOD_FIRST_MS` / `FLOOD_MAX_MS`, no reconnect storm), a game sends `rate` and closes it the same way (`closeAsGone`, the leave runs once).
    `ROOM_IP_CONNECTIONS` 12 connections per IP hash per room (carrier NAT and families; CI's local server is unpaced and
    skips it, no live e2e file holds more than 12 in a room): the 13th gets `room_ip_full` (`error.room_ip_full`, the
    page stops reconnecting). LOAD1 join burst: when only the line of connections still saying hello is full (`MAX_UNJOINED` 30, security L5)
    but the room has places, the answer is `join_busy` (close 4013), not `room_full`; the page says "Lots of people are
    joining right now, one moment…" and connects again after 2–3 s, up to 5 times (`JOIN_BUSY_TRIES`), then asks for a
    reload; refused sockets no longer count in that line (e2e `join-burst.mjs`: 45 at once, all get in). A socket refused during its upgrade (also `room_full`) is marked `refused` and closed on its
    first message (a close made during the upgrade never reaches the page and blocks a later one) or by the unjoined sweep.
    Image budgets `UPLOAD_IP_BYTES` 10 MB / `UPLOAD_DAY_BYTES` 150 MB per UTC day and `UPLOAD_WINDOW_BYTES` 3 GB over 30
    days (`upload-budget.ts`; the window bounds what the account's rooms can hold, well under Free's 5 GB; answer `store`).
    Chat images run out 24 h after their message (7 days in a saved room; `CHAT_IMAGE_TTL_MS`, the alarm drops them, the
    message stays with its placeholder). Not done on purpose (council): deferred playback writes, a cross-room gate on
    hello.
  - **Measuring:** `scripts/harness/do-load/run.mjs` (8 people with the real `RoomConnection`, a video, a Classics table;
    `busy` with chat + reactions, `quiet` = only watching) reads the lab meter `/api/lab/meter` (`meter.ts`, only with
    `SWM_LAB_SERVER`: requests, WebSocket messages, rows written, awake time per object kind). On 9 Nov 2026, per minute
    for room + table: quiet 65 → 11 requests, 174 → 33 s awake; busy 129 → 83 requests, 118 → 106 s awake (reactions
    every 8 s keep a busy room awake by nature), rows unchanged (13.7).
    **Load test (LOAD1):** `scripts/load/run.mjs` (local only, refuses any non-localhost address): `costs` = what each
    action costs (meter read around it in a 4-person room), `scale NxM [s]` = many rooms of the page's own
    `RoomConnection` with evening traffic (`--quiet`, `--fallback <share>`, `--voice <share>`, `--storm`), printing
    latency, errors, the meter per minute and per room-hour and the local `workerd` CPU. The meter also counts Worker
    requests by route (`meterWorker`, in the Worker's `fetch`), rows read (`get` keys, `list` rows) and alarms set.
    Results and the Free / Paid capacity: `docs/internal/research/load-test.md`.
  - **Test Lab** (🎬 tab): "Send too much at once" (`limits.flood`), "Open 12 more connections to this room"
    (`limits.crowd`), "Chat images run out now" (`limits.ageImages`, local lab server: `{t:'lab', op:'age-images'}`).
    Tests: e2e `quota.mjs` (keepalive answers, flood, the per-address cap against a paced server, image expiry on a lab
    server), `ghost.mjs` (players sending only the keepalive stay online), unit `keepalive.test.ts`,
    `connection.test.ts`, `upload-budget.test.ts`.
  - **Writes only on change (LOAD1):** `saveWaits` writes the waits snapshot only when it changed (`savedWaits`; every leave and every `ready` used
    to write it), and a connection that never joined (refused at a full room, a knocker, no hello) sends nobody a member
    list or the bans when it closes. e2e `quota.mjs` part 8 checks both with the lab meter.
  - **The HTTP fallback (QUOTA2, 0.9.97.95; CF-2):** one address holds at most `FALLBACK_SESSIONS_PER_IP` (12) fallback
    sessions across every room and table. `FallbackGate` (`fallback-gate.ts`, binding `FBGATE`, migration `v13`) is one
    small object per IP hash (no single gate for everyone): the Worker takes a lease on `open` (`takeFallbackLease`,
    header `X-SWM-Lease`, stripped from anything a client sends) or answers 429 `busy`; the object holding the session
    gives it back when the session is forgotten (`PollHub` `flushLeases`, after each request and in the alarm) and renews
    it every 10 min from the alarm (`LEASE_MS` 30 min, so a lease an object forgot runs out). A gate that can't be
    reached lets the session through; CI's local server (unpaced) skips it. Over the fallback the page never sends the
    keepalive: `HttpSocket` answers it itself when a poll was answered in the last 25 s (`KEEPALIVE_FRESH_MS`), else on
    the next answer. Every fallback message goes through `webSocketMessage`, so the same `FloodGuard` bucket counts it.
    Idle polls (`idlePolls`, Worker variables `FALLBACK_IDLE_AFTER_MS` / `FALLBACK_IDLE_HOLD_MS` / `FALLBACK_IDLE_GAP_MS`):
    a session without news for a while gets a shorter hold and `X-SWM-Next` (the page waits that long before its next
    poll, cut short by a keepalive); **off by default** (gap 0): objects are billed until about 10 s after their last
    request, so only a wait over ~10 s saves anything, and a hotspot user would then get others' actions that much
    later. Measured (do-load, quiet room, 2 of 8 on the fallback): 36 → 20 requests a minute (≈ 28.7 → 12.4 billed).
    Test Lab: "Open 13 backup connections in other rooms" (`limits.fallbackCrowd`). Tests: e2e `quota.mjs` (the fallback
    in the ceiling; the cross-room cap and a closed session giving its place back, against a paced server), unit
    `socket.test.ts`.
  - **Errors (ERR1, 0.9.97.95; CF-6 / CF-7 / CF-12, `errors.ts`):** the Worker's `fetch` catches whatever `route` throws:
    one JSON line (`logError`: message, `routeOf` = the path with its id masked, the error's name, `retryable` /
    `overloaded`; never an IP, id, name or text) and a 503 `{"error":"unavailable"}` (`busy` when the object is
    overloaded), never Cloudflare's HTML page. Calls to objects without a body go through `stubFetch`: tried once more
    when the error is `retryable` and not `overloaded`. The room's 12 s wait timer and the bots' timers end in
    `.catch(logError)` (no floating promise; the alarm still covers the wait). Every client-sent
    `X-SWM-*` header is dropped once, before any route sees the request (`withoutInternalHeaders` in `ip.ts`, S9-6;
    unit `server-headers.test.ts`). Test Lab: "Make one server request fail" (`limits.serverError`, local
    lab route `/api/lab/fail`). Tests: unit `server-errors.test.ts`, e2e `quota.mjs`.
  - **Logs (CF-8, LEGAL3, 18 Dec 2026):** `wrangler.jsonc` keeps Workers Logs on for our own `console.*` lines but sets
    `observability.logs.invocation_logs: false`: Cloudflare's per-request invocation logs store the request headers
    (`cf-connecting-ip` among them) and `cf` location fields, which `privacy.html` ("never your IP address", ≤ 7 days)
    does not allow. A new log line never carries an IP, a room id in clear, a name or typed text.
- **Avatars (`protocol.ts` `AVATAR_PAGES`):** 2 pages since card R20 (0.9.97.30): themed drawn characters and "Genres"
  (our own archetypes, Design's `avatars-3`; the parody pages were removed after the IP audit). Before: parody film / series / anime / game. Animal emojis were removed in 0.9.57 (those who had one get a random themed character). Since card R27
  the picker (site `ui/avatar.ts`) has no tabs: one grid of `AVATAR_GRID`, every avatar in a fixed seeded shuffle (the same on every open and device); the random pick for newcomers stays themed (`randomAvatar`, `AVATAR_PAGES[0]`).
  A drawn avatar's value is an id (`wizard`); the image is `/avatars/<id>.svg`; where text is needed `avatarText()`
  gives an emoji equivalent. New avatar: `DRAWN_AVATARS` + `AVATAR_PAGES` + `scripts/avatars.mjs` + site i18n
  `avatar.<id>` (a test checks every drawn avatar is on exactly one page). **Since card R14 (0.9.97.10)** the parody
  pictures are Design's redraw in `docs/internal/design/avatars-2/full/<id>.svg` (generator `full.mjs` there):
  `scripts/avatars.mjs` copies every file of that folder over its own drawings, so a new or changed parody is drawn
  there; the themed page is still drawn in `avatars.mjs`. Parodies only hint at a style: no
  series/character names, logos, exact costumes, or real actors' likeness (store and copyright).
  A removed avatar goes into `REMOVED_AVATARS` (card R20: 32 parodies), so saved copies are replaced. New avatars are our
  own archetypes only (no one character's silhouette + palette + prop).
- **Intro sound (`intro-sound.ts`):** no file, generated with Web Audio; `createIntro` plays it. Variants A–F (bell,
  marimba, music box, piano, rustle+bell, warm pad); the one playing is `INTRO_VARIANT` (the user chose F). All land on
  the animation beats (0 / 0.72 / 1.1–1.4 s) (site + extension). If the browser blocks audio it gives up within 250 ms
  (late sound feels odd). To listen, `scheduleIntroSound` can render to WAV with an offline context.
  **The picture (card 6f, 0.9.95.6, Design's storyboard `docs/internal/design/intro/`, built 1:1 from `preview.html`):**
  `intro.ts` `createIntro`: the logo pops in with its light off, at 0.72 s the light (`logo-light` group: cone + bloom)
  bursts from the triangle's tip (`scaleX`, `transform-origin: 29px 32px`, view-box), the eyes fade in and blink, at
  1.1 s the logo slides left while the mascot (Stub since card NP3; `createMascot`, happy) springs out of the light, "Enjoy the show!" rises,
  fade out at 2.16–2.7 s (card R7, 0.9.97.16: `startRoom` works out `introDue` = not a TV, not the shell, `in:<room>` not yet set in this tab, and `playIntro()` runs on the first `welcome`); sizes scale with `--s` = min(26vmin, 140px); reduced motion = one still frame fading in and
  out. Harness `scripts/harness/intro/run.cjs` (seeks every animation to each beat).
- **Player controls (option A, 0.9.91.1, owner's choice on https://claude.ai/artifact/SjcRcwoKd8n93W1cK4c6TC):**
  YouTube and video files keep **their own** player bar (YouTube from `host: https://www.youtube-nocookie.com` since
  0.9.93.14, card 6a, its `iframe_api` loaded only with the first YouTube item, never ahead; the cloud blocks that host,
  so harnesses route it to www.youtube.com with `scripts/harness/via-youtube.cjs`; YouTube `controls: 1, fs: 0, iv_load_policy: 3`: quality,
  caption language, chapters come back; video files `controls`), and so does the film page (the film is never made
  smaller, nothing is hidden). In the window our buttons are the toolbar under the video. In fullscreen our buttons are
  a **vertical dock on the right edge** (`#fs-dock`, `.theater.dock-mode`, `ui/fullscreen.ts`; since 0.9.91.7 in the
  window too, `.dock-window`, when the video is ≥ 480×360 and not on an upright phone, its last button opening
  fullscreen): talk (💬 message box,
  😀 emojis — the flat 8-slot bar in a window to the dock's left, 📌 pin) · together (🎙 / 📷 / 🖥️, `#dock-voice`, the
  same quick buttons as the Shorts bar in `ui/voice.ts`; not in voice: 🎙 joins; QAS-12: their 📷 is `.on` +
  `aria-pressed` while my camera is on, checked in `cam-laptop`) · watch (speed `#dock-speed-pop`,
  ⏭, exit). Line icons (`ui/icons.ts`), each button named with its shortcut ("Mesaj yaz · Enter"); one window at a
  time, lined up with its button, closed by a click elsewhere or Esc; Enter opens the message box. **The dock comes and goes with
  the player's own bar (0.9.91.7, owner):** `.dock-idle` hides it (opacity 0, and no island on the film page) after
  2.5 s without a mouse move or when the mouse leaves the video; a move on the video (on the film page reported by the
  film frames as `activity` → `poke()`), hovering the dock, an open window of it or a paused video show it. A YouTube
  frame keeps its mouse moves, so there it shows when the mouse comes onto the video and hides 2.5 s later (like
  YouTube's bar at rest). Touch screens keep it at 30 %. Real fullscreen: windows / hints / the person menu added to
  `<body>` move into the fullscreen element while it lasts (`ui/fs-layer.ts`). Messages come down from the top
  right, just left of the dock, in the window and in fullscreen (`ui/toasts.ts`; 0.9.93.4, owner: at the dock's foot
  in fullscreen they covered YouTube's own bar). Since 0.9.97.132 (`dodgeGame`, GS QA1 finding 3) they never cover an
  open game window (`#game-stage` as a free window up to 85 % of the video's width): they go to its left when they fit,
  else below it, else above it (inline `!important`, since cinema's strip is placed with !important rules; `place()`
  clears it). Since 0.9.97.133 (B2 on .132) a game window covering the side panel's chat (a side game's free window lines up over it, and opening one leaves cinema mode) also brings the messages as toasts: `room.ts` `gameCoversChat()` (computer, `#game-stage` over more than half of `#chat-list` both ways) sets `.room.game-over-chat`, which shows `.toasts` outside cinema / fullscreen, and counts the message as seen (no chat sound). Harness `scripts/harness/toast-game` (CI `games-more`) uses a real Snack Bar window: cinema toast, then Snack Bar open (cinema left, chat covered) → a toast clear of it, then ✕ → no toast. **Card QA3 (1), 30 Nov 2026:** a friend's message never showed when a Chrome add-on offering "Windowed / In-window / Fullscreen" answered ⛶ with its own fullscreen: `document.fullscreenElement` is the theater but `:fullscreen` never matches, so the room's fullscreen CSS (`.fs-only`, the toasts) never came. `fullscreen.ts` `markLent()` (on `fullscreenchange`) gives such a *lent* fullscreen `.lent-fs` + `.fake-fs` (our own fullscreen look, as on an iPhone). An add-on that stretches the theater over the tab without saying so is caught by `gameCoversChat()` too: the middle of the visible `#chat-list` lies inside `#theater`'s own box (computer, not cinema / side-hidden / Shorts) → `.game-over-chat`, toasts. The theater's own box only, never `elementFromPoint`: a side game's free window over the chat (inside `#theater` in the DOM) counted as covering, and the Together card's compact switch then changed the window's height (Snack Bar's "opens steady again after a reload" failed on CI). Test Lab `fullscreen.state` (`active`, `real`, `lent`, `own`, `messagesShown`). **Card QA5 (1), 30 Nov 2026:** in such an add-on's in-window fullscreen the friend's message showed in Times New Roman: the add-on styles the stretched element (`#theater`) with its own font. `room.css` `.theater > *` sets `font-family: var(--font, …)` again (the custom property still inherits through it), so the messages, the fullscreen chat box and the rail keep the site's font; `fullscreen.state` adds `siteFont`, and the harness's add-on stand-ins reset the theater's font (`font-family: initial`). Harness `scripts/harness/fs-messages` (CI `site-more`, step "Room leftovers"): two people, Sam writes in the side chat while Alex is in the browser's, a lent and a covering fullscreen, YouTube and a video file. In the shell the dock and its open window are islands
  (`reportLayout`); our catcher is never an island there (the film player takes the clicks). The camera pill has no 🎙 / 📷 / 🖥️
  any more (0.9.91.7: they are on the dock; the dock's and the Shorts bar's 📷 also shows outside voice and joins with
  the camera on, `joinWithCam`) and automatic camera tiles start left of the dock. **Our own bar** (`#fs-controls` + `#fs-catcher`, the 0.9.90.1 "one remote") is only for players
  it is the remote of (`current.own`), and since 0.9.91.13 only in the Shorts view's window: elsewhere they get the
  dock too (`.own-dock`: ⏯ `#dock-play`, volume `#dock-vol`, our catcher stays for click / wheel): only the sync test
  since 0.9.91.18 (Shorts use YouTube's own bar, `controls: 1`: YouTube's rules forbid anything of ours in front of
  its player, owner: "in Shorts too, its player; our menu is at the bottom"); there click = play/pause, double click =
  fullscreen, volume is local (`opt:volume`, `opt:muted`). Every YouTube player is reused for the next YouTube video. The extension can still hide known film players' bars (embed
  `{action:'skin'}`, `KNOWN_PLAYER_CONTROLS`) and set the film's volume (`{action:'volume'}`), but the site no longer
  asks for it (the 0.9.90.3 "⚙ Filmin ayarları" and the "Tam ekranda video" setting are gone). Tests:
  `scripts/harness/embed/run.mjs` (film page: their bar stays, film fills the screen, dock islands, messages by the
  dock).
- **Phones (0.9.91.2, owner: "the phone experience should be great, and easy to grow into a store app"):** phone-only
  CSS lives in `apps/web/src/phone.css` (after `styles.css`), device facts in `apps/web/src/device.ts` (`isTouch`,
  `isIOS`, `isStandalone`, `isApp`, `canElementFullscreen`, `canShareSheet`, `lockLandscape`, `onTurn`; `<html>`
  classes `is-touch` / `is-ios` / `is-standalone` / `is-app`; `isPhone()` = touch + ≤ 700 px wide or ≤ 500 px tall, not
  tablets): ask there, never sniff in feature code. **Themes on phones (0.9.91.7, owner):** only the plain ones
  (gece / matinee / okyanus / gunbatimi / neon, Matinee since card NP1; Neon without its scene) are offered; a saved scene theme shows as Gece there and stays saved
  (`themes.ts` `shown`, `offered`). Store-app path
  (Google Play TWA, App Store shell, what Apple requires: report / block for user content, push, universal links):
  `docs/internal/apps.md`. At ≤ 700 px
  wide every popover (profile, share, speed, games, emoji tray, person menu, Shorts feed, theme) is a **bottom sheet**
  (`position: fixed` at the bottom, full width, handle, `!important` over JS positions). An upright phone (≤ 700 px,
  portrait, ≥ 540 px tall) gets the **app layout**: body = 100dvh, the page never scrolls, the stage (video +
  toolbar) on top, `.side` takes the rest and scrolls only if voice / cameras need more (the tabs card keeps ≥ 170 px,
  the chat box stays on screen). While something plays (`.room.has-item`) the link box folds into ＋
  (`#add-toggle`, `.room.adding`; closes after adding); toolbar in one row (😀 only, recents in the tray), "Birlikte"
  in one row (faces without names + buttons), card cameras a swipeable row. **Fullscreen:** where there is no
  element fullscreen (iPhone) `ui/fullscreen.ts` uses its own (`fake` + `.pseudo-fs`: the theater is fixed over
  the window, Esc / dock exit leave it); on Android after a real fullscreen a landscape video locks the screen sideways
  (`screen.orientation.lock`, not for Shorts, `landscape` option). Turning a touch phone sideways while a video plays
  opens the pseudo fullscreen and upright closes it if it was opened that way (Settings → Ekranım "Yan çevirince tam
  ekran", `opt:rotateFs`, `.touch-only` row, default on). Held sideways (≤ 500 px tall) the dock is compact. Shorts on
  a phone fit 100dvh (bigger video, send ➤, 🔁 without text). Touch: inputs ≥ 16 px (no iOS zoom), `touch-action:
  manipulation`, push-to-talk hidden, footer ad-block tip hidden; viewport `viewport-fit=cover,
  interactive-widget=resizes-content` + safe-area paddings. Test: `scripts/harness/phone/run.cjs` (iPhone 13 /
  Pixel 7 emulation, 19 checks). **TV version:** see "TV version" below.
- **Phones: upright only, except the video (PH4, owner, 19 Nov 2026: "everything upright, except watching the
  video; if we can't control the turn, show a note"):** `ui/turn-note.ts` (`startTurnNote()`, from `app.ts`, not in the
  extension's shell) keeps one `#turn-note` (`role="alertdialog"`, last in `<body>`, z-index 2147483647, `var(--bg)`,
  rules at the end of `styles.css`, `html.turn-noted` stops page scroll). It shows when `isPhone()` and `isSideways()`
  and not `watching()`: watching = the room has a video (`.room.has-item`), the phone room is on its Room tab
  (`html[data-ph-tab]`), `#player-error` is hidden, no game window or games hall shows and no `[aria-modal]` /
  `.dialog-backdrop` shows except the 💬 chat sheet (`data-sheet="shorts-chat"`). So the room's sideways view (the
  video, ⛶ Watch fullscreen, 💬, 🎙) and the video's fullscreen stay; the Games / Search / Me tabs, any game, dialogs,
  sheets, the room before its first video, joining and the home page get the note "📱↻ Turn your phone upright" /
  "Telefonu dik tut" (`phone.turnNote`, `phone.turnNote.why`). While it shows every other child of `<body>` is `inert`
  (no tap, no key reaches them, and the focus leaves the page; the note itself is not focused, so no ring); it asks `device.ts` `lockPortrait()` once per showing (works on Android in fullscreen or
  an installed app: the page turns and the note goes by itself) and lets go of that lock (`screen.orientation.unlock`)
  as soon as only the video is on screen. It watches `<body>` for dialogs, tabs and games only while a phone is
  sideways (or held upright by it). Tablets and computers never see it. Test Lab: `phone.turnNote` (shown, phone,
  sideways, watching, locked, the text). Harnesses: `phone-sideways` (site job: Galaxy S5 EN, iPhone SE TR, iPhone 13
  EN; home, joining, the empty room, the Room tab with a video and 💬, the three tabs, the invite window, a computer and
  an iPad with no note), `game-window-head` (a table in the Games tab turned sideways), `safety` (the report dialog).
- **Phone room as an app screen (0.9.92.3, owner's picks 1A 2B 3A 4B 5A 6B 7A 8A 9A 10A 11A on
  https://claude.ai/artifact/MsCuFRZjQ6EyDAX8YFtEQu; step 1 of 3, `ui/phone-room.ts` + phone.css):** `<html class=
  "phone">` = `isPhoneLayout()` (≤ 700 px wide, or touch ≤ 500 px tall; `device.ts`, live). `ph-room` = phone + room,
  not the Shorts view / TV (set by `createPhoneRoom`, not in the shell). **`ui/phone-room.ts` is a lazy chunk (card
  BUD2):** room.ts loads it when the phone layout is on at start or first turns on (`onPhoneLayout`), so a computer
  never downloads it, and a phone starts fetching it while the name form is up (`renderRoom`), so the layout is there when the room opens. Harnesses wait for `html.ph-room` on a phone-sized page before looking (`scripts/harness/phone-ready.cjs`). room.ts makes the Games tab's hidden 🎮 (`#ph-games-open`) itself and hands it in
  (`deps.gamesButton`), since games/stage.ts takes its triggers when the room starts. The desktop DOM stays: `.stage`, `.side`,
  `.together-card`, `.tabs-card` are `display: contents`, so the column is the theater (edge to edge, `order` 1) → the
  faces strip `.together-strip` (`#voice-people` + `#strip-voice` quick 🎙 / 📷 / 🖥️ (voice.ts quick id `strip`; 🖥️ only
  while someone streams) + `#strip-more` ⋯ with the connection dot from `.room-title-dot`) → the chat panel → the chat
  form with `#chat-react` 😀 (presses `.toolbar .react-open`) and `#chat-plus` ＋. No top bar / footer / tabs / now-playing
  / together card rows / camera tiles on a phone. The toolbar is `position: fixed` 0-high and `visibility: hidden`; its
  windows (tray, games, speed) stay visible as bottom sheets (`html.phone` sheet rules). Our sheets (`.ph-sheet`, one
  at a time, grip / ✕ / backdrop / Esc / pull down / the back button via a `history` entry): ＋ (Add a video, game,
  image (`#chat-attach`), and with a video pin, speed, sync, next, fullscreen; sync test when empty), ⋯ More (room
  line, invite, queue, people, games, recap, film time = settings `schedule`, profile, settings, language), Add a
  video (borrows `#media-form` + its search results, `#media-done` and the queue panel; "Play now" closes it) and
  People (borrows the people panel). Borrowed nodes go back on close. Cameras: `setCams` (room's `onCams`) puts a
  `<video class="face-cam">` into the face (`.voice-face.has-cam`, re-placed after each redraw); the person menu gets
  a big `.person-cam`. Settings is a full page on a phone. Sideways out of fullscreen: video left, strip + chat right.
  `first-tips` anchors fall back to ⋯ / ＋ / strip 🎙. **PH5c (owner, 24 Nov 2026: "half of a camera shows"):** the row below is fixed: it never scrolls or shrinks, at most `CAM_ROW_MAX` (3) whole tiles share its width (≤ 150 px wide, 104 px tall so faces read, the others first, mine last); with more, 2 tiles + a "+k" chip `.ph-cam-more` (opens People, `phone.camsMore`). While a game takes the screen the row moves to the top of the Games panel (`.ph-cams-top`, centred, tiles ≤ 120 × 84 px) and back after. **PH5e:** with nothing in my frame (no video: `.room` not `has-item`, no game) the cameras fill the video's place as a grid of big tiles (`.ph-cams-big` inside `.player-wrap`, over the empty card, up to `CAM_BIG_MAX` 6, `--ph-cam-cols` 1 / 2 / 3) and step back to the row as soon as a video or game starts (`seat()`, a MutationObserver on `.room`'s class). Test Lab `phone.cams` (cameras, tiles, mode row / top / big, "+k", whole, smallest tile height, row / page scroll; `draw N` adds N drawn test cameras beside the real ones). **0.9.92.6 (owner's phone feedback):** cameras are a row
  `.ph-cams` under the strip (tile = video + name, tap = that person's sheet with `.person-cam`); faces never show a
  camera (the Shorts seats still do) and the computer's camera windows / pill are hidden on phones. "Sideways" is
  `device.ts` `isSideways` / `onTurn` / `<html class="sideways">`, worked out only when the page's width changes (the
  keyboard only changes the height and used to open fullscreen); phone.css uses `html.sideways`, never
  `(orientation: landscape)`. `#strip-fs` ⛶ (while something plays) presses `#fullscreen`: the browser's fullscreen +
  landscape lock; `#dock-full` upgrades the turned-sideways pseudo fullscreen to the real one (Android, a tap is
  needed). Sideways in fullscreen `#dock-chat` is the dock's own quick chat (PH5, owner, 24 Nov 2026: the `.ph-fs-side`
  panel with the strip, cameras and chat beside the video is gone). The Shorts chat sheet is 56dvh.
  **Step 2 (0.9.92.4):** Shorts on a phone = `ph-shorts` (phone +
  Shorts view): no top bar, the video takes the screen (`width: min(100%, (100dvh − 60px − safe areas) × 9/16)`), one
  slim `.ph-shorts-bar` under it: `.ph-faces` (the `#seats-l` / `#seats-r` nodes moved in, put back when it ends),
  `.ph-toast` (someone else's newest chat line for 4 s, tap = chat), 💬 `#ph-shorts-chat` (chat sheet borrowing the chat
  panel), 😀 (presses the Shorts bar's tray), ▲ ▼ with the queue count, ⋯ `#ph-shorts-more` (mic, camera, ＋ add,
  recap, invite, settings; PH5 (owner, 24 Nov 2026): 🎮 and ↩ left it, and ↩ `#ph-shorts-room` "Room" is the bar's last
  cell, in plain sight, clear of the notes at the bottom left; upright, the notes sit just above the bar, full width:
  CI13 fixed them showing as a cut 10 px strip: the slot's `top: 8px` is reset and the bar clips only sideways,
  `overflow: clip visible`; harness `shorts-rail`). The desktop `#shorts-bar` stays hidden (fixed, 0 high); its windows
  are bottom sheets. `.ph-pop-backdrop` sits behind the room's own small windows (tray, add, feed, games, speed): a tap
  on a YouTube frame never reaches the page, so the backdrop is what "outside" means; the Shorts add window also closes
  on an outside press / Esc. Sideways the bar is a column right of the video; swipes start on the bar. **Sideways
  fullscreen (4B):** on a phone in landscape the dock is a slim column (52 px + safe area) beside the video, never on it
  (`.player` / `.fs-catcher` end at its edge, so the player's own bar stays free), always visible, only 💬 😀 🎙 📷 and
  exit (🖥️ only while someone streams: `data-idle` on `#dock-live`); its windows open left of it (`overflow: visible`).
  **Step 3 (0.9.92.5; replaced on phones by PH2 below):** games (10A): on a phone `games/stage.ts` always uses `full` (also held sideways wider than 860 px: `narrow` counts `isPhoneLayout()`, LAYOUT1); a free window (computers, tablets) starts at `min(width / 1366, height / 768)` of the game's size, at least 1 and at most its largest size, until resized (`floatZoom`, LAYOUT1 B2); dialogs (`.dialog-backdrop > *`, not settings or the image viewer) get `zoom` 1.2 from 2200 × 1100 and 1.35 from 2500 × 1300 (`styles.css`, LAYOUT1 E; card ROOM1 R4: the room's side panel `.room > .side` likewise gets `zoom` 1.2 with a 400 px column from 2200 × 1100 and 1.38 with 460 px from 2500 × 1300, `room.css`, so its chat text is ≈ 16 px at 2560) and sets `html.ph-game` (not in
  the Shorts view); phone.css shrinks the theater itself (CSS only, the player is never reloaded) to a 92×52 preview
  at the left of the game's head; `::after` over it catches the tap, `phone-room.ts` turns it into the head's
  `.game-minimize`; the strip's `#strip-voice` moves into the head while `ph-game` (only 🎙 shows there) and back
  after; a minimized table shows `#strip-game` 🎮 with a dot in the faces strip (mirrors `#game-btn.game-waiting`,
  presses it); the place switch is hidden on phones. Home (11A, `html.in-home`, `home.ts`): the page fits the
  screen: pill, title, big "Create room", the save box, "Join with a code" as a second big button, the saved rooms,
  `#home-how` "How does it work?" (`home-intro-open` shows the preview, themes, steps, doors, features and the
  footer); the link box is hidden (videos are added in the room). Speed: no `backdrop-filter` and no drifting
  `body::before` on `html.phone`; the YouTube API is not preloaded on a phone (loads with the first video);
  `ui/recap.ts` is a lazy chunk. **0.9.93.6 (card "Phone: next speed steps"):** more lazy chunks: the TV room and
  phone remote with `tv.css` (`loadTv()` before the room starts, only with the lab switch; the pairing record moved to
  `tv-lab.ts` so the room no longer loads `tv.ts` + the QR encoder), the invite window (`openInvite`; the option is
  `ui/invite-option.ts`), the first-time tips and `sticker-file` (emoji / chat image preparation). The room page went
  from JS 142.1 → 134.5 kB and CSS 35.7 → 34.0 kB gzipped. `scripts/size-budget.mjs` (CI, after the build) fails when
  the room page's static JS / CSS pass their budgets (145 / 38 kB since cards SZ and PERF1b, and every page's first stylesheet 12 kB; a PR that has to raise one says why in the script, the Planner's rule); `scripts/harness/phone-speed/run.cjs` opens the
  built site as a Pixel 7 with a 4× slower CPU and a 4G-like network (home, join card, in the room: medians 556 / 478 /
  369 ms in the cloud container; budget 1500 each). Voice, live and camera windows stay in the room chunk (tightly
  tied to it); a phone-only stylesheet was not worth it (most rules are shared). Test: `scripts/harness/phone/run.cjs` (71 checks).
- **Phone room with bottom tabs (card PH1, 0.9.97.127; layout option A of `design/phone-room.md`, the Planner's
  "phone essentials" list in `CARDS.md`):** this replaces the ＋ / ⋯ / Add sheets, `#strip-more`, `#chat-plus` and
  `#strip-fs` of the bullet above. `ui/phone-room.ts` adds `nav.ph-tabs[role=tablist]` (`#ph-tab-room|search|games|me`,
  arrow keys, the selected one `tabindex=0`) and three `section.ph-panel[role=tabpanel]` to `.room`; `<html
  data-ph-tab>` holds the tab and `sessionStorage` `phTab:<path>` keeps it over a reload (restored in a microtask, after
  the room has set itself up, so the Me tab can read the room). The video stays on top on every tab; the other tabs
  replace the strip, the chat and the input row. **Room:** the strip = the faces (a tap opens the People sheet with
  🔗 Invite) + `.ph-strip-tools` 📌 🔄 ⏭ (press `#pin-btn` / `#sync-all` / `#skip`; a disabled one shows its reason;
  only while something plays) + `.ph-voice-leave` "🚪 Leave voice" (QA-S7, 25 Nov sweep: presses `#voice-leave`; only
  while `#voice-on` shows, CSS `:has`; before, leaving was only in my face's menu; harness `cam-phone` part 7), the
  chat with the room's activity shown by default on a phone (`opt:chatEvents`), then
  one input row `#chat-invite` 🔗 · `#chat-input` · `#strip-voice` (🎙 📷, moved here) · `#chat-send` · `#chat-react`
  😀; while the box has text ➤ replaces 🎙 📷 (`:has(#chat-input:placeholder-shown)`, CSS only). 😀 opens the tray
  sheet, which gets a `.ph-tray-image` row "🖼 Send an image" (re-added by a MutationObserver when the tray redraws).
  The empty room shows `.ph-empty-actions` 🔍 Search a video (→ Search tab) and 🔗 Invite; the steps and the sync test
  are hidden. **Search:** borrows `#media-form`, `#media-done` and the queue panel under "Queue" ("Sıra", card QA27c); "Play now" goes back
  to the Room tab. **Games:** a hidden `#ph-games-open` trigger (passed to `createGameStage`'s `extraButtons`) opens the
  hall inside the panel; a waiting table puts a dot on the tab. **PH2 (0.9.97.130): games play inside the Games tab.**
  In `ph-room` (not the Shorts view) `stage.ts` `place()` moves `#game-stage` into `.ph-panel[data-ph-panel="games"]`
  (class `in-tab`, still `full` / `data-place="full"`) and sets `html.ph-game-tab` instead of `ph-game`. The video
  stays on top and the tabs at the bottom; `room.css` (end) drops the panel's padding and hides the hall's wrap, the
  head's 🎮 and a table's ✕. The head is one row: name, `.game-head-slot` "?", 🎙 (borrowed by `phone-room.ts`), ⋯
  with Leave / Close (`tightHead`). A side game's ✕ closes it (`leave(false)`; its progress is in storage) and the
  hall comes back. `phone-room.ts`: `ph-game-tab` turning on opens the Games tab, the hall's "closed without a game →
  Room" step waits while a game shows, coming back to 🎮 shows the game (not the hall), and `syncGamesDot` puts the
  dot on 🎮 for a minimized table or a game left running on another tab. (PH5b: tables no longer pause the video; the game takes my frame instead.)
  Fit: a game not in `TAB_LAYOUT` (Game Studio adds each one with its own tab layout) lays out at `TAB_H` (600 px, its
  height on the phone's whole screen) and is scaled into the panel; one in it fills the panel and only overflow shrinks
  it (QA-4, QA4 sweep: `xox` and `four`, the Classics board page opened as tables of their own, are in it too; outside
  it they were scaled to 0.75 and their 44 px buttons were 33). Upright only (PH4 replaced PH2's `holdUpright` / `html.upright-turned` scaled column): held sideways, the
  turn note ("Phones: upright only, except the video") covers the Games tab; the game keeps running under it. **PH5b (owner, 24 Nov 2026, replaces PH2's video strip,
  0.9.97.135's "▶ Back to video" bar and PH3's strip checks):** any game (table or side game) showing in the Games tab
  takes my frame (`games/stage.ts` `syncPlaced` claims `frameOwner` `game` when `in-tab`; `tabYielded` keeps it out
  after a stream took the frame, until the game closes), so my video unloads like a computer's and nothing pauses for
  anyone (`autoPause` returns on `phoneTab()`). `room.css` hides `#theater` and `.ph-tabs` under
  `html.ph-game-tab[data-ph-tab='games']`: the game fills the screen; its head holds 💬 `#ph-game-chat` (opens the chat
  sheet with its message box, `phone.gameChat`), 🎙 and ⋯ Leave / Close. When the game closes and the room plays
  something, `phone-room.ts` opens the Room tab, where "The room is watching X — join in?" shows; with nothing playing
  the hall comes back. Test Lab `phone.game` (tab, game, frame owner, video / tabs / 💬 / 🎙 / join-in shown, the
  stage's box, page scroll); harness `phone-games-tab` (site job: iPhone SE, Galaxy S5, iPhone 13, also PH5c / PH5d).
  A sideways tablet's side-game home starts 2 px right of
  `#media-form` when the link row reaches over the window, at least `minSize[0]` wide (its right edge up to `EDGE` past
  the panel's, never off screen; Snack Bar's text needs that width for 13 px), and under the link row only when that
  does not fit (`homeBox`, `isTablet()`; the 1366 laptop keeps its ≈ 4 px). The whole-screen `ph-game` is
  left only for a phone-narrow window outside the phone room (the TV); its video-thumbnail rules are gone. Test Lab:
  `phoneGames.state` (the tab, the game, `inTab`, the dot, upright / sideways, the panel and window sizes, the
  scale, in the panel, anything cut off). Harnesses: `game-window-head` (phone: in the tab, video above
  and tabs below, paused, ⋯, the dot, back to the game, turned sideways the note covers it, upright again it is back) and
  `phone` (a table in the Games tab, the dot). **Game layouts in the tab (Game Studio):** every game is in
  `TAB_LAYOUT`. While a game shows (`html.ph-game-tab[data-ph-tab='games']`) the video is a strip
  `clamp(80px, 100dvh − 556px, 180px)` tall (room.css; the player takes no taps, a tap on `#theater` goes back to the
  Room tab), so the game gets 450 px on any phone 640 px tall or more; `#game-stage.in-tab .game-fit` has no padding.
  Each game's tab rules sit at the end of its stylesheet (`#game-stage.in-tab …`): Classics (players in one row, the
  board at 44 px a square, one status row with Stub's level / ✕ / 👁 on its right; waiting: the bar on its own row;
  `data-n` on 👁 hides an empty one; the picker 2 × 3 without descriptions), lobby.css (lobby cards: badge beside the
  title; running Quiz: 44 px answers, the card wraps, the scoreboard scrolls; running Draw & Guess: the 4:3 canvas in
  the height left, players as chips, the drawer's tools in two 44 px rows with the 20 colours behind 🎨
  `.draw-color-open`, the guess box and feed hidden while I draw), poker.css (one-line seats, the pot beside the
  shared cards, Fold · Call · ± · Raise in one row, the amounts `.pk-amounts` open from ± `.pk-amount-open`
  (`amountsOpen` in poker.ts), the moves in one row), sea.css (one-row bar), five-frames.css (44 px keys, the rows
  give way), snack-bar.css (44 px modes, an 80 px scene). Backgammon's points are about 23 px wide on a phone: the
  sweep counts a `.bg-point` ≥ 88 px tall and ≥ 22 px wide (Planner, 13 Nov), and with a checker picked a tap within
  12 px of a legal point goes to it (match.ts `SNAP_PX`; a disabled point lets taps through to the board). Games have
  no sideways-phone rules any more. Checks: games-sweep at `iphone` and `small` (360 × 640) with the running tables
  (`quizPlay`, `drawPlay`, `pokerPlay`, `chessPlay`, `backgammonPlay`). GPH1: on a phone ≤ 760 px tall the Duel's other
  board is one line (name and count) and its rows share the height left; once the game is over (`data-phase='over'`, two
  players) the other's strip grows to 18 px squares with 13 px letters, the letters the server sends everyone at the end
  (GL9 follow-up; CI's games-sweep `GAMES=duelOver SIZES=pixel`). GPH1 part 2: Last Heart with three or more opponents shows them all, three small cards a line (name and ♥ life, what they did beside two 20 px cards; no face, no life bar; on a game box ≤ 500 px tall 32 px shared and own cards), my "waiting for …" line spans my seat at 44 px; Snack Bar's and Window Garden's closed / resting note sit under the counter picture / at the scene's foot, never over the art (the phone shows its title only); the album's eight plants lose their gaps under 400 px; a passing Snack Bar note comes over the foot; every board's wrap gets up to 12 px gutter (`clamp((100% - 360px) / 2)`, none on a 360 px phone so chess keeps 44 px squares). GPH1 part 3: in the tab a Classics table waiting for an opponent keeps the playing rows (players, board, one row with "Play against Stub" and "Just watch"; the status goes, the empty seat says "Waiting…"), so chess's board doesn't jump at the start; the seat's "(you)" is its own span (`.xox-you`), visually hidden in the tab, and an empty seat loses its dashed circle; tic-tac-toe draws # lines between flat cells (everywhere) with a 12 px gutter in the tab; Four in a Row's board leaves room for its 3 % stand; Sea Battle in battle hides the level not in play and the head's "Their sea" under the switch; Last Heart on a game box ≥ 540 px tall (and ≤ 3 : 4) has 60 px shared cards and 50 px own cards, and a move's name stays on one line (TR "Bedava çekil"). GPH1 part 3b: running Quiz in the tab puts the count and the jokers on the top bar's first line and the topic chip on a second (the three columns overlapped); on a game box ≥ 540 px tall its question is 20 px and answers 56 px. Five Frames on a tab ≤ 480 px tall puts the word picker in the head's row (`.ff` becomes a grid; the day's number goes, the picker 13 px), so the ticket rows get its height; on a computer the round "?" is 24 px like EN / TR. Snack Bar's closed note and Window Garden's resting note use the phone placement in a computer's free window too (`[data-place='float']`; the garden's shows its title only, under the pots). Lab `games.phoneSweep` (lab-tools.ts) judges the open game as the sweep does (own size, 44 px targets with the sweep's three exceptions, nothing covering a control, no text under 13 px); the sweep runs it on every phone page and fails when it disagrees. The sweep's `PROBE='<js>'` prints a value per page. **Me:** `meHead`
  (avatar + name, a tap opens the profile menu: name, picture, colour theme, language) and the settings sections
  `me`, `room`, `sound`, `about` lent by `settings-dialog.ts` `setInPage(true)` (`.ph-me` CSS hides "move to another
  device", the volume and devices rows, and the extension / thanks / licences links), then 🐞 Test Lab when unlocked.
  `settingsDialog.setRedirect(openMe)`: any "open settings" on a phone lands on the Me tab. Not on a phone (computers
  and tablets keep them): ⏩ Speed, camera size presets (hidden: `.person-pop-sizes`), ✨ Recap, setting ⏰ Film time,
  editing 👑 Room rules, the font, the Shorts ⋯ ♾ Feed and 🔁 Loop, the first-time tips, starting a screen share
  (watching one stays). **Sideways with a video:** `.ph-turn` = ⛶ Watch fullscreen · `#ph-side-chat` 💬 (the chat
  sheet, with an unread count) · `#ph-side-mic` 🎙 (it presses `#strip-mic` and copies its `aria-label` and `.off`: Join voice / Mute / Unmute, 🔇 while muted; night 17 Dec 2026); the tabs and the input row hide. Before the first video sideways
  keeps the strip, chat, tabs and a slimmer input row (38 px, no 🔗). **Shorts:** `#ph-shorts-chat` carries the same
  unread count (`.ph-unread`); opening the chat clears it. "Fast": no shadow or grip on sheets, one 44 px radius-10
  button shape, sheets as `.ph-row` lists. **Touch note:** `.touch-note` (`touchNote` text) under "Enter room" and
  "Create room", shown by `html.is-touch:not(.has-mouse)` (styles.css). Home on a phone hides `.hm-ext`. Test Lab:
  `phoneRoom.state` (📱 Screen tab) logs `{ on, tab, typing, sheet, unread, visible }`. Harnesses: `phone` (text and
  role selectors), `phone-sideways`, `settings`, `room-more`, `shorts-rail`, `home`, `test-lab`, `lab-sweep`,
  `feedback`, `tv`, `yt-attrib`.
- **Room chunk, card JS1 (7 Dec 2026):** 164.3 → 147.8 kB JS (budget 148), CSS 37.7 → 35.2 kB (budget 38).
  **Texts:** the English texts only lazy chunks name live in `i18n-more.ts` (its own top-level `en`, the same
  `I18nKey`); every file that names one imports it (`import './i18n-more.ts';`), which calls `i18n.ts` `addTexts` as
  its chunk loads; `t()` reads Turkish, then `en`, then those. `check-texts.mjs` compares `en` + the `-more` table with
  `i18n-tr.ts` and fails a file that names a `-more` key (quoted, or a `…${x}…` template that can make one) without
  the import, or an HTML page whose `data-i18n` names one. A new text the room page uses goes into `i18n.ts`; one only
  a lazy chunk uses may go into `i18n-more.ts`. **Lazy lab hooks:** `debug-lab.ts` `lazyLabHooks(name, load)` keeps a
  feature's hooks in a chunk (`ui/voice-lab-hooks.ts`, `lab-hooks-room.ts`; their state comes through a getter
  context, `voice.ts` / `room.ts` `labContext()`): with the lab on in the tab it loads at once, otherwise on the lab's
  first look; `__swmLab.run` / `undo` (and the fake friends' runs) wait for one still loading, `__swmLab.ready()`
  resolves once all have registered. **Also lazy:** the mascot's drawing (`@swm/shared/mascot`, out of the logo
  module every page draws), the confirm dialog (`ui/confirm-dialog.ts`, fetched at idle; `confirm.ts` keeps the
  types and the loader), the extension version check (`ext-update-check.ts`; `ext-update.ts` keeps the marks' readers),
  the phone's turn note and the dialog focus trap (started by `app.ts`). **CSS:** room.css rules whose selectors name
  the game window (`#game-stage`, `.game-stage…`, `.game-fit`) or a class only one lazy chunk's code uses (Classics,
  Quiz, Draw & Guess, the recap) moved to that chunk's stylesheet, in their order, only where no later rule of the same
  specificity (in room.css, phone / tablet CSS or any lazy stylesheet) could override them on the same element; the
  rest stay (the games hall's art classes are built outside its chunk, so its rules stay too). Unused selectors went.
- **Room chunk (card SZ, lane B):** the room page's static JS went from 145.0 to 136.6 kB gzipped (budget 145) by
  moving what is needed only after a press, or only in the shell, into lazy chunks: `ui/voice-ext.ts` (loaded by
  `renderRoom` before the room starts, only in the shell, passed to `createVoice` as `Ext`; `isExt(client)` replaces
  `instanceof ExtVoice`), the pre-join check `ui/voice-check.ts` (its small device helpers live in `ui/voice-devices.ts`,
  still in the room chunk), the stream engine `ui/live-engine.ts` (live-p2p + live-float +
  live-compose; `live.ts` makes it on `ensure()`: someone streams, a hover / focus / touch on Share or Watch, a press,
  a signal; until then "not streaming, not watching"), the TikTok / Vimeo / sync-test players, the sound recipes
  (`@swm/shared/sounds`, loaded on the first press; a sound whose recipes come > 300 ms late is dropped, as before),
  the shortcuts card and the Shorts search list. **The games window (`games/stage.ts`, budget step after BUD2: room JS
  139.1 → 124.8 kB):** room.ts makes `games/stage-lazy.ts` `createLazyGameStage`, which loads the real stage on a
  press of any games button (held, then pressed again once it is there), when the room lists a table, at once when the
  Test Lab is on or this tab was at a game before a reload (`swm:table:<path>`), else on `whenIdle`; calls before that
  are replayed in order (`membersChanged` only matters once the hall is drawn, so it is dropped). First presses stay instant: `ui/lazy.ts` `whenIdle` fetches the voice
  windows and the stream engine 4 s after the room starts, when the browser is idle. **Load a lazy chunk with
  `loadChunk(() => import('./x.ts'))` and check for null; never chain onto `import()`:** main.ts handles a failed chunk
  (`vite:preloadError`, one reload "for the new version") and Vite then resolves the import to nothing, and a `.then`
  chained onto `import()` runs inside Vite's wrapper, so its errors vanish too. **Offline never reloads (BH13-G, 0.9.97.88; OFFLINE2, 0.9.97.89: also when the site doesn't answer while
  `navigator.onLine` is true, see the Live line):** `reloadForNewVersion` does nothing while `navigator.onLine` is false (a reload then showed the browser's
  offline page and threw the room away after a Wi-Fi blip); chunks missed offline are fetched again on `online` and the
  page reloads only if one still fails (in Chrome always: it keeps a failed module import for the page's life); harness
  `games-pair` (`OFFLINE_CHUNK=1`, the drops) checks it on the built site. **Never a silent reload in a room (card
  GR1):** `staleChunk` in main.ts routes every failed chunk; in a room (`/r/<id>`) it shows `#update-note` ("Moviemigo was
  updated · ↻ Refresh", styles.css, built without any chunk) and reloads only on the tap; elsewhere it is
  `reloadForNewVersion` as before. Harness `scripts/harness/offline-reload` (CI) checks both the gone chunk and the
  network-back path; Test Lab `app.staleChunk` fires a `vite:preloadError`. Voice, streams and watching fail closed when
  their chunks can't load (harness `scripts/harness/lazy-gates/run.cjs` in CI blocks `voice-check` and `live-engine`;
  the IP notice chunk it used to block was removed by card SIMP1). Measure a module's share of the
  room chunk with a sourcemap build (`npx vite build --sourcemap`; gzip of separate files overstates the saving).
- **Accessibility (card A11y, 0.9.96.13, Design's `docs/internal/design/a11y-1.md`):** `#skip-link` is the first Tab stop
  (index.html; in the room `room.ts` turns it into "Skip to the video" → `#theater`). A Tab press wakes the resting
  rail (`fullscreen.ts`), so its buttons follow the video. `ui/dialog-focus.ts` (started in `app.ts`): every
  `.dialog-backdrop` dialog keeps Tab / Shift+Tab inside and gives the focus back to the element focused before it
  opened. `ui/menu-keys.ts`: our menus (⋯ More) open on their first item, ↑ ↓ Home End move, Esc returns to the button.
  The games hall is `role="dialog"` with plain buttons; the XOX board a named group, cells "Row r, column c, X /
  empty". The room name is the page's `h1`. New UI: give buttons a name, keep focus rings (`:focus-visible`), never
  `outline: none`, keep white text on a button ≥ 4.5:1, targets ≥ 24 px. QAS-7 (25 Nov sweep): `extension.html`'s
  Download button has its own shades (#6d4cf5 / hover #5b3ce0, white 5.25 / 6.63 : 1) and is in the a11y harness's axe
  pages; the Shorts feed button's "on" label uses `--text` (the accent tint was 4.28 : 1); in the Shorts view `#player`
  (the scrolling wheel catcher) gets `tabindex="0"`, `role="region"` and the name "Shorts view" (axe
  `scrollable-region-focusable`), removed outside it; the recap show's `.rc-btn` controls are 44 px on touch
  (`is-touch` without `has-mouse`; `recap/run.cjs` checks it); on touch with a stage under 760 px the "2 / 2" count
  stands in for the filmstrip, whose scene buttons got squeezed to ~16 px; on a stage ≤ 400 px wide (a 360 px phone)
  the "2 / 2" count hides too and "▶ Back to the video" shrinks with an ellipsis so the row fits (QA26,
  `recap/run.cjs` checks both). Harness `scripts/harness/a11y/run.cjs` (axe
  WCAG 2.1 A + AA, every visible button ≥ 24 × 24 px on each page it opens (QA4: the top bar's TR / EN were 23 px;
  `.lang button` has `min-height: 24px`), + a keyboard tour) runs in CI; locally `npm i --no-save axe-core@4.10.2` once.
- **Tablets (card T, 0.9.96.10, owner's pick B, `docs/internal/design/tablet.md`):** `device.ts` `isTabletUpright()`
  (touch, no mouse, not `isPhoneLayout`, upright by width like `sideways` so the keyboard never flips it, ≥ 701 px) sets
  `<html class="tablet-up">` (`onTabletUpright`). `apps/web/src/tablet.css` is a lazy stylesheet (loaded by `checkTablet`
  only on a touch screen without a mouse outside the phone layout, so it is not in the room's CSS budget). Upright: body
  = 100dvh, no footer, the link box on one row, the theater ≤ 52dvh tall; `.side` is a grid: `.chat-panel` (1.5 fr, its
  own card) | `.together-card` + `.tabs` + Queue / People panels (1 fr), `.tabs-card` `display: contents`, no Chat tab.
  `ui/tabs.ts` split mode (`createTabs(root, onChange(tab, chatShown), split)`, `chatShown`, `refresh`): the chat is
  always shown, the tabs choose Queue / People. Games open in the video's place (`games/stage.ts` `narrow` is false on
  `tablet-up`). On every touch screen without a mouse (not phones) the side rail stays at full opacity with 44 px
  buttons; the upright Shorts bar is icons only on one row. "Fullscreen when turned sideways" (`opt:rotateFs`) is
  opt-in ('1') since sideways is the computer layout. Test: `scripts/harness/tablet/run.cjs` (iPad + Android tablet).
  **Card ROOM1 R5 (28 Nov 2026):** a table in the video's place (`.player-wrap:has(#game-stage.stage:not([hidden]))`)
  drops the 16:9 box upright: the theater takes the full width and the frame `calc(72dvh - 150px)` tall (≈ 700 px at
  820 × 1180; at least `min(56.25vw, 52dvh)`), so the chat below keeps its box and a few lines instead of a mostly empty
  half. Not lower: Quiz's lobby / podium card fits a box under 380 px or ≥ ≈ 655 px; between, its settings fell under
  13 px (games sweep `quizLong tabup`).
- **TV version (owner chose A + C, 30 Oct 2026; 0.9.91.4, 0.9.91.5, 0.9.91.14, `docs/internal/tv-design.md`):** the TV
  shows the room, the paired phone is its remote. **Hidden since 0.9.91.14** (owner: slow on his TV's browser; the
  real version comes after 1.0 with Google Cast, ROADMAP Phase 2): the TV button and `/tv`, `/tv/<code>`, `/tv-test`
  work only on a device with the lab switch (`tv-lab.ts`, open any page with `?tvlab=1`, `?tvlab=0` turns it off;
  without it those pages fall back to home); the code, server pairing and tests stay. 0.9.91.14 also: the TV uses the
  calm engine profile (`SyncEngine` `relaxed`: drift jump at 2.5 s, 10 s cooldown, no ±5 % nudging, never reports
  stalls so it never makes the room wait; `syncStats()` feeds the TV's sync status line), and the TV button shows
  only on touch devices, opening a 3-step explainer with the code box. **Pairing:** `/tv` (`tv.ts`) picks a random 6-digit code (`TV_CODE`), shows
  it big + a QR (`packages/shared/src/qr.ts`, in-house encoder, byte mode, level M, versions 1–6) of
  `/tv/<code>`, and waits on `/api/tv/<code>/ws` (Durable Object `TvLink`, binding `TVLINKS`, migration `v5`, nothing
  stored, 10 min then a new code; a second TV with the same code gets `taken`). A phone in the room sends
  `{t:'tv-link', code}` ("📺 TV" button in the top bar → dialog, or `/tv/<code>` from the QR → pick a room →
  `sessionStorage` `tvPair` → sent after `welcome`); the room makes a link token (`TV_TOKEN`, storage `tvTokens`:
  person key + name + avatar, 12 h after last use, at most 50) and posts it to the `TvLink`, which hands
  `{t:'paired', room, token}` to the TV (`localStorage` `tvLink`) → `/r/<room>?tv=1`. The Worker passes the room its
  own id (`X-SWM-Room`). **The TV is the same person:** `hello.tv` = token → the server gives the connection the
  person's cid (never sent), name and avatar, `Member.tv = true` (host rights, kicks, counted once; a rename on the
  phone renames the TV; `tv_token` error → back to `/tv`). Phone ⇄ TV: `{t:'tv', op}` (`TV_OPS`: unlink, chat,
  volume, voice, play, state) relayed only between the person's TV and their other connections; the server sends the
  phone `present` true / false and `linked`. **TV mode** (`ui/tv-room.ts`, `tv.css`, `html.tv-mode`): the theater is
  pinned in the room's own fullscreen (`fullscreen.pin()`), top bar / side / dock / our bar hidden; faces at the top
  (people, not connections; green ring in voice, breathing ring while speaking via `voice.speakers()`), messages big
  at the bottom right (`tv-no-chat` hides them), a note when nothing plays or a film page (can't play on a TV). Keys
  in the capture phase (the room's own shortcuts never see them): OK = bar (⏯, 😀, 💬 on/off, 🔊 100/70/40/0 %, 🎧
  listen on/off, 🚪), ▲ = emojis, ←/→ move, Back (Escape, GoBack, key codes 4/8/27/461/10009 or `popstate`) closes /
  asks "leave?", media play/pause keys toggle. The first key press starts voice audio (autoplay). The TV joins voice
  **listen-only** (`P2pVoice.join(false, true)`: a `recvonly` audio channel, no getUserMedia) while someone other than
  me is in voice; p2p mode only. **Phone remote** (`ui/tv-remote.ts`): card at the top of the side (sticky on
  upright phones) while my TV is present: big push-to-talk (the microphone is off between presses, the phone plays
  no voices: `voice.silence`), leave voice, camera, play/pause, TV messages / volume / listening, "Kulaklık takılı"
  (`tv:earphones`: open mic, voices on the phone), "TV'yi ayır" (`unlink` also drops the tokens); my own player is
  muted (`mutedForTv`). **TV test (0.9.91.4, `tv-test.ts`, `/tv-test`):** connection, YouTube, hearing voice (local
  WebRTC loopback), mic, sound, fullscreen and the remote's key names; nothing stored. Tests: e2e `tv.mjs`, harness
  `scripts/harness/tv/run.cjs` (TV 1920×1080 + iPhone + a friend in voice, 32 checks; needs the built site on a
  server and a local video, e.g. `python3 -m http.server 5300` in a folder with `video.webm`).
- **Sound effects (0.9.90.2, owner's choice on the proposal page https://claude.ai/artifact/SPrx6qse6qiKJGJCynqdfy):**
  no files, generated with Web Audio. `packages/shared/src/sound-policy.ts` (pure, `sound-policy.test.ts`): the
  registry `SOUNDS` (group voice / room / game, level, per-sound `gap`, `softDuringFilm`), families by group (voice +
  room → **A warm pad**, the intro's world; games → **B glass marimba**), `soundGain`, `SoundLimiter` (same sound at
  most once per `gap`, e.g. 3 s for joins = one sound for a burst; at most 4 room/voice sounds per 2 s; game sounds
  only per `gap`), `JoinFilter` (a person = name + avatar; a reload/reconnect within 30 s or a second tab is not a new
  arrival). `packages/shared/src/sounds.ts` `scheduleSound` (the recipes, same F-major notes in both families; works
  with an offline context). Site `apps/web/src/sound.ts` `playSound(id)`: one shared AudioContext created only after
  the person touched the page (`userActivation`), a suspended context gets 300 ms then the sound is dropped (never
  queued), a compressor as limiter, fires `swm-sound` (tests). Settings → Ekranım: "Sesler" (`opt:sounds`, default
  on) + "Ses düzeyi" (`opt:soundVolume`, default 70, a sample plays when the slider is let go; every range slider drops the text box's padding, border and background in `styles.css` so its fill matches the thumb at 0 and 100 %, card UI6a, checked by the settings harness); room sounds at half
  volume while the room's video plays (`setFilmPlaying`); "reduce motion" does not mute. Works on the film page as
  the site is the overlay (iframes have `allow="autoplay"`). **Which events** (others' actions unless said): voice
  join / leave (only while I'm in voice), my voice join / leave, my mic on / off (button or M), push-to-talk press /
  release; someone new in the room (not leaving: reloads would be false alarms), a chat message only when it is
  nowhere on my screen (page hidden, or another panel tab open; not in fullscreen / side hidden / Shorts where it shows
  as a toast or bubble), a message with my @name (`mention`, CHAT1: always, chat on screen or not, full volume during
  the film, instead of the chat sound), stream start (others) / stop (the one I watch), film time reached, "back to the room?" card,
  game invite; XOX / Connect Four every piece (both sides; the opponent's = "your turn"), win / lose / tie
  (spectators: win); Draw & Guess my turn to draw, my correct guess, someone else's, "close", hint letter, my wrong
  guess (quiet) and others' (very quiet, max one per 2 s), last 5 s ticks; Quiz new question, my answer locked
  (quiet), right / wrong at the reveal, last 3 s ticks while I haven't answered, podium. **No sound** for: camera
  on/off, someone leaving, play / pause / seek, the everyone-ready wait, reactions, pins, kicks, strokes, my own
  messages / stream. New sound: add it to `SOUNDS` + a recipe in `scheduleSound` + the call site. Test:
  `scripts/harness/sound/run.mjs` (Playwright, two browsers, `npm run dev` first).
- **Message position (0.9.90.1; with the dock since 0.9.93.4 they come down from the top right, left of the dock, in
  the window and in fullscreen):** in fullscreen with our own bar (Shorts, sync test) chat messages flow up from the quick message box (`ui/toasts.ts`,
  anchored to `#fs-chat`, above the seek line, left-aligned; newest closest to the box; they don't fade while the box
  is focused). The old draggable "💬 Mesajlar burada" handle and `toastPos` are gone. With the side panel hidden (window)
  they sit at the top right of the video. In the extension's room view messages are in the chat panel.
- **Back from the film to the room:** "🏠 Odaya dön" in the overlay → the tab goes to `/r/ROOM#back` (the site enters
  without asking the name), the overlay goes away. The **popup** (0.9.83) never navigates the film tab: "🏠 Odayı ayrı
  sekmede aç" switches to an open tab of that room or opens `/r/ROOM#back` in a new tab next to the film. Outside a
  film tab (0.9.89), if a room is open in another tab the main button is "🏠 Odama dön" (switches to it) and "Moviemigo'yu
  aç" is the second button. Test: `scripts/harness/popup/run.cjs` (Playwright, `channel: 'chromium'` loads extensions).
- **Outdated extension notice (0.9.91.13, `ext-update.ts`):** the site compares the bridge's `data-swm-extension` with
  `/extension-version.json` (written by the extension build); older → a dot on the top bar's "Eklenti" link and a
  one-time bubble (`extUpdateSeen`). The extension page explains that ↻ only re-reads the folder it was loaded from.
- **Dead extension bridge (0.9.83):** an extension updated/reloaded while our site tab is open leaves a site-bridge cut
  off from the extension (sendMessage throws). "Filme git" then gets `going ok:false` or no answer within 4 s and the
  card says "reload the page" (`extensionStale`) instead of the misleading "your extension is outdated".
- **Pins:** `{t:'pin', note?}` → the server computes the moment from its own `PlaybackState`, stores the pinner's
  persistent key (`owner`) but never sends it to clients; the full list is broadcast with `{t:'pins'}`, newcomers get
  `welcome.pins`. Remove your own pin (the host: any) with `unpin`; at most 50; reset when the video changes. Site:
  strip under the video (prominent while the mouse is on the video; not shown in fullscreen), 📌 button / P → note box.
  Same on the film page (the UI is the site itself). (The old "reaction strip"/heat was removed entirely.)
- **Custom emojis (stickers):** `{t:'sticker-add', data}` (`data:image/png|gif|webp|jpeg;base64`, at most
  `STICKER_MAX_CHARS`; no SVG). The general message limit is 4 KB (`MAX_MESSAGE_BYTES`); only `sticker-add` may be up to
  `STICKER_MESSAGE_MAX` (real images used to be rejected because of this; e2e now tries a ≈200 KB emoji). Id = first 12
  hex digits of SHA-256 (`stickerId`, both sides compute it). At most 24 per room, the oldest goes when full; storage
  `sticker:<id>` + `stickers` order (SQLite-backed DO; the big emoji is also tried in live e2e). On join, after welcome,
  one `{t:'sticker'}` each (1 MB message limit). Reaction: `{t:'react', sticker}`. UI: 🖼️ always visible at the end of
  the emoji bar (site: panel; extension: the strip switches to custom emojis) — don't bury it between pages. File
  preparation in `sticker-file.ts` (images 160 px webp; GIFs keep their frames but lose comment/XMP blocks,
  `stripGifMetadata`). **NIGHT1 (H2, H3):** the bar's ▲▼ (`.reaction-page`, 24 × 19 px, glyph 10 px, an invisible
  `::before` strip on the outer side makes each take clicks over 24 px) and the tray's ‹ › are named "Previous emojis" /
  "Next emojis" (`prevReactions` / `nextReactions`, `pageButton()` in `ui/reactions.ts`). A custom emoji's ✕
  (`.sticker-x`, 17 px circle) takes clicks over 25 px (`::before` ring; 27 px on touch, more would cover the emoji
  under it and a tap there would delete instead of send) and shows always on `html.is-touch` (no hover there). Test Lab
  `reactions.targets` writes their names, drawn sizes and click sizes. **Room-only (0.9.86, owner's decision after security review 1):** nothing is uploaded on join;
  adding opens a dialog (preview, "added to this room only", unchecked "Koleksiyonuma da kaydet"). My collection:
  `localStorage` `stickerCollection` (max 12, shared with the extension, never uploaded by itself); tray chips
  Emojiler · Bu odada · Koleksiyonum (tap = add that one to this room); an empty "Bu odada" shows a note and never opens the file picker by
  itself (0.9.87), "🖼️ Ekle" is at the bottom of every view. The old auto-uploaded `myStickers` list is
  moved to the collection once (`stickerNote` one-time note). The server sends `mine: true` only to the uploader
  (✕ works after a reload); the host can remove all with `{t:'sticker-clear'}` (Settings → Oda kuralları). Limits:
  `stickerLimit` per IP hash + at most 60 uploads per room and day (`stickerDay`) + the cross-room daily byte budget
  (`UploadGate`, R4-1; chat images too).
- **Reaction display:** rises from a random spot at the bottom of the video and fades (3 s; small avatar + name below);
  each press flies separately (no "×2"), no default cooldown. The host sets a per-person gap with
  `settings.reactionGap` (0/1/3/5/10 s, `REACTION_GAPS`) (the server enforces it via `lastReaction`, the client dims
  the buttons); server limit `RateLimiter(12, 5)` per person (`keyOf`, browser); `react` and `home` do not consume the
  general `commandLimit` (an emoji storm must not lock play/pause). Client: no key-repeat, at least 150 ms between two
  emojis. In the shell islands are merged without overlap with `mergeRects` (the clip path uses even-odd: two
  overlapping islands cancelled each other and showed emojis half/faded). Users can turn them off: Settings →
  "Emojiler videonun üstünde uçuşsun" (`opt:reactions`). In the shell each flying emoji's path is an island.
- **Hint bubbles (`ui/hint.ts` `flashHint`, 0.9.87):** close by themselves, on any click elsewhere, Esc or scroll;
  pressing the same button again closes it (the IP "Neden?" bubble is 7 s).
  Card ROOM1 R1: an anchor with no box (a hidden button) puts the bubble at the top centre of the video's place
  (`homeSpot`), never at 8,8 over the logo and the room head; the games' notes (`hint` in `room.ts`, e.g. "Alex closed
  the table", `hub.closedBy`) anchor on `gamesAnchor()`, the games button that shows (the rail's 🎮 on a computer).
  A button in an upright rail (`#fs-dock` a narrow column) gets its bubble on its left, level with it (`railSpot`), so
  it never covers the rail button above it or runs past the screen edge.
- **Why a video does not play (`#player-error`, cards ROOM1 R2, VIDEO-WHY):** `packages/shared/src/video-fault.ts`
  `faultOf(kind, code)` names the reason: `refused` (YouTube 101 / 150), `gone` (100, 2; the real
  YouTube says 150 about a number that does not exist, too, so for `refused` our server is asked and its `gone` wins), `stuck` (YouTube's other
  codes, a player that did not start in a second player either, code that did not load), `file` (our own `<video>` /
  `<audio>`), `here` (the other services only say that something is wrong). `playerFails` / `showFault` in `room.ts` show a
  plain line at once, the lazy `ui/video-fault.ts` gives it the reason's words and its buttons: "Try again"
  (`reopen()`: a new player), "Next video" (something waits and I may skip), "Open on YouTube" (no link for `gone`).
  While it shows, `video-fault.css` hides the player's slot, so nothing of ours lies over a player, and
  `engine.cannotPlay(true)` (card APP48) says "ready" to the room and keeps it there: before, a player that stood still
  for good counted as loading, the room waited up to 12 s for it and the app showed the person as "Video loading". What is not `sure`
  waits `FAULT_WAIT_MS` (1.5 s), and a player whose time goes on (`movesOn`: two small steps, a seek is none) takes the
  notice away: some Vimeo videos report an error and play on (VIMEO-NOTE). Nothing shows, and late errors are not heard,
  while something else has my frame (`away`, STREAM-NOTE). In the Shorts view it stands in the Short's place too.
  A phone held sideways shows "Turn your phone upright" instead. Test Lab `player.fault`. Tests: `video-fault.test.ts`,
  harness `video-why`, and `scripts/harness/players/run.cjs` `brokenFile` (a 404 `.webm`, EN + TR: the file's words, no
  "owner", no iframe).
- **"Is something wrong?" (card FROM-APP-2, 2 Jan 2027; the app had it since APP18):** `packages/shared/src/health.ts`
  `healthOf(facts)` is the one rule for the app and the site: the line, the video, being together, the sound, in this
  order; it stops at the first thing that is wrong and names the one fix (`retry`, `again`, `join`). The site's window is
  the lazy `ui/trouble.ts` (own `TEXT`, `trouble.css`), opened by every `[data-trouble]` button (Settings, About; the
  profile menu). `room.ts` hands it what it has at hand, `factsOf` makes sense of it; it looks again every 0.45 s while
  open, and also leads to `/connection`, the help page and feedback. Nothing of it is sent. Test Lab `room.trouble`.
- **The full room (card FROM-APP-2):** on `room_full` / `room_ip_full` the room closes its line, voice, stream and player as
  for somebody who was removed, and the lazy `ui/room-full.ts` shows a page of its own (`#room-full`, the look of
  `#kicked`) with "Try again" (a reload) and "Home". If the chunk cannot load, the old line says it. Test Lab `room.full`
  (`address` = too many from one internet address). Harness for all five: `scripts/harness/from-app` (CI site-more).
- **A pasted link is asked about (card VIDEO-WHY, `ui/link-ask.ts`, lazy):** one YouTube or Vimeo link from the link box,
  a paste, a drop or the Shorts bar's ＋ Add goes to `GET /api/link` first (`apps/server/src/link.ts`: our origin only,
  `LINK_LIMIT` 30 / min per IP hash, the service's public oEmbed address, 2 s, nothing kept; the browser itself meets the
  service only once a video plays). `gone` / `locked` → a `.music-card` under the box, the link stays in it, "Add anyway"
  adds it; `there`, `unknown`, no answer in 2.5 s → added as before. Two links sent one after the other keep their order
  (`linkTurn`). Lists, several links at once and search results are not asked about. A local lab server never asks the
  real services: `LabLinkGone`, `LabLinkLock`, `LabLinkGood` answer as named, all others `unknown`. Tests: harness
  `video-why`, e2e `links`.
  Card QA4: a failed player's line (`showError(text, true)`, class `.on-player`) is moved into `.player-wrap`
  (`placeNotices`, which watches the line's class / hidden) as a card in the middle of the black picture (light text on
  a dark card, danger border, only its buttons take a press); other errors (server answers) keep their place
  (above the message box on a computer; the bottom-left corner of the Shorts view). Harness `qa4` (1366, 1920).
- **No sync when alone:** on the site "Herkesi bana eşitle" and the sync test are dimmed; pressing shows a "you are
  alone" bubble (`isAlone`, `ui/hint.ts` `flashHint`); on the server there is no "everyone ready" wait when fewer than
  2 distinct cids are present.
- **Voice chat (`packages/shared/src/voice.ts`, `voice-p2p.ts`, site `ui/voice.ts`, plan `docs/internal/ses-goruntu.md`):**
  **Card ALT3 (27 Nov 2026): the in-place overlay is gone, and with it the film page's own voice and cameras (`offscreen.ts`, `mic.html`, `ui/voice-ext.ts` / `ExtVoice`, `shellDeviceCheck`, the `offscreen` permission, `{type:'voice'}` / `caps` voice): the film tab's layer mirrors the room tab's one voice connection (see "The film tab's overlay"). The film-page parts below are history.** 
  "🎙 Sese katıl" in the Together card; after joining 🎙/🔇, 🎧, 📷, 🔊 and Leave (icons since TG2); the card shows avatars of people in the room
  (those in voice have a green ring, the speaker glows, `getSynchronizationSources`), 🎙/🔇 in the people list. Those
  who didn't join hear nobody. Member field `voice: {mic, track?}` (no version bump); `{t:'voice', on, mic}`. Transport
  is `welcome.voiceMode`: **p2p** (default, no card/account): each person has a separate WebRTC connection with
  everyone in voice (the smaller id makes the offer), the server relays `{t:'signal'}` only if both sides are in voice
  (IPs are only visible to people in voice), at most `VOICE_MAX_P2P` (8 since VC4), STUN Cloudflare only (every STUN server
  sees each user's IP). **No IP notice (card SIMP1, owner, 10 Nov 2026):** the 0.9.86 dialog before voice / a stream /
  watching and the "🔒 People in voice can see your IP · Why?" line are gone (`ui/ip-notice.ts` deleted; old
  `opt:ipNotice:*` keys are harmless leftovers). The legal place is `privacy.html#voice` (EN) / `#voice-tr` (TR), linked
  from Settings → Sound & camera ("Who sees what", `data-privacy-link="voice"`; `translate` adds the anchor, `-tr` in
  Turkish). Nothing starts before the press: the microphone only after "Join voice" (then the pre-join check), a
  stream after Share → Screen / Camera, watching after "Watch".
  Hiding IPs (TURN relay / SFU for voice + camera + streams) is a Phase 2 goal, needs the card. **sfu**: if the
  Worker has `REALTIME_APP_ID`/`REALTIME_APP_SECRET`, Cloudflare Realtime (`apps/server/src/realtime.ts`, `{t:'rtc'}`
  requests, session on the server, `VOICE_MAX` 10). Cloudflare requires a card and has no spending cap, so p2p for now
  (user's decision, Oct 2026). **Guard (card P-LEGAL-C, 1 Dec 2026):** `privacy.html` names the mode it describes in
  `<meta name="voice-mode" content="p2p">`; `scripts/check-voice-privacy.mjs` (CI `checks`: the meta and the "never
  through our server" text agree in both languages) and `--live` (the deploy job after `check-domain --live`, and every
  Uptime run) compare it with `welcome.voiceMode`, so setting the Realtime keys fails the deploy and turns the Uptime
  run red until the page is rewritten (both languages, a Changes line, meta `sfu`). `VOICE=off` turns everything off. **In the shell (0.9.60)** voice runs in the
  extension's offscreen document (`offscreen.ts`, permission `offscreen`): the site relays `{type:'voice', msg}` with
  `ExtVoice` (`ui/voice-ext.ts`) (sends signal/rtc/"in voice" through its own connection), offscreen runs
  `P2pVoice`/`VoiceClient`, plays audio and sends levels (`LevelMeter`, `levels` + `me`). Without permission the
  background opens `mic.html` (offscreen can't ask; asked from the overlay the permission would go to the film site)
  as a small popup window over the film's window that asks at once and closes itself (0.9.91.7; a tab before); when the film page reloads the new site sends `hello` →
  `reset` (the mic stays). **Mic and camera survive reconnects (0.9.84):** `join(mic)` starts with the person's last
  choice (the track is disabled before anyone hears it); site reconnect keeps mic and camera, a page reload uses
  `voiceMic:<room>`; it used to come back with the microphone **on** (friends' "random mic"). A silent rejoin is
  skipped when another tab of mine (same name + avatar) is already in voice; my other tab's audio is muted and its
  camera never shown as someone else. **One person is never linked to themselves (card VC5):** `voicePartners` /
  `sameVoicePerson` (`packages/shared/src/voice.ts`) leave out my own other connections (another tab or browser, the
  film tab, a reloaded tab's seat held by `SEAT_GRACE_MS`): same server person key `pk` (browser + name), or same name
  + avatar; P2P `sync()` makes no link to them (an existing one closes after the leave grace), `receive()` ignores
  their offers and asks (an older version still calls), the SFU `VoiceClient` pulls no track of theirs and the camera
  step counts only partners. Before, only the site muted "my other tab" by name + avatar, so a tab with another avatar
  (same `pk`) played my own microphone back (the owner heard his clicks and keys). Test Lab `voice.selfTwoTabs`
  (`ok`, `linkedToMe`, `playingMe`); unit tests in `voice-p2p.test.ts` / `voice.test.ts`; if a person appears twice only their newest connection gets a tile. Lost
  peer connections (`failed`, or `disconnected` > 5 s) are closed and the offerer calls again after 2 / 5 / 10 s;
  only then "couldn't connect" is shown. ExtVoice does not leave on `pagehide`; the background sends `end` when the tab closes / goes
  back to the room. Being in voice is remembered with `voice:<room>`: moving between site and film rejoins silently if
  permission exists. While someone really speaks the film's volume is lowered (embed `duck`, ×0.35; untouched if the
  person changed the volume): **off by default since 0.9.83** (`opt:duck2`; the old `opt:duck` key defaulted to on),
  and only real speech counts — `SpeechDetector` (`packages/shared/src/speech-detector.ts`, levels every 100 ms, ≥4 loud
  samples in 800 ms, 1.2 s hold) ignores clicks and knocks. Old extensions don't send `caps` → the card is hidden in the shell. Tests:
  `scripts/e2e/voice.mjs`, real audio `scripts/harness/voice/run.mjs` (two Chromes, fake mic, measures incoming audio
  energy) and `voice/shell.mjs` (on the film page). **Both need `VOICE_A`/`VOICE_B`** (two different wavs): with the
  same fake beep the echo canceller removes it and the "really hears" checks fail.
  **🎧 Deafen (card VC1, 16 Nov 2026):** `#voice-deaf` beside 🎙 in the voice card (and "🎧 Deafen" in my own person
  menu). On: every voice I play goes to volume 0 (`volumeOf`, also the extension's `volumes` on the film page), the
  stream I watch is muted (`ui/deafen.ts` `setDeafNow` → `deafchange` → `live.ts`), my mic goes off and push-to-talk
  does nothing. Every `voice` message then carries the optional `deaf: true` (no protocol bump); the server keeps
  `voice.deaf` and forces `mic: false` while it is set, and `memberOf` sends it, so the others show a crossed 🎧
  (`headphones-off` icon in the face's `.voice-muted` badge). Off: the mic comes back as last chosen (`voiceMic:<room>`;
  push-to-talk keeps it off); 🎙 while deafened undeafens with the mic on (Discord-like). Kept per room
  (`voiceDeaf:<room>`): a rejoin or reload stays deafened with the mic off. The film's own sound is untouched. Test Lab
  `voice.deafen` (arg `on` / `off`); e2e `voice.mjs`; harness `scripts/harness/deafen/run.cjs`.
  **Push-to-talk key (card PTT1, 21 Nov 2026):** `ui/ptt-key.ts` (the picking itself, `refusal` and the lab command: `ui/ptt-pick.ts`, lazy since FROM-APP). The key is any single key, matched by
  `KeyboardEvent.code` (the physical key: Shift and the keyboard layout don't change it) and saved per browser
  (`opt:pttKey` = code, `opt:pttLabel` = what the key printed when picked; default `KeyV` / "V",
  `DEFAULT_PTT_CODE` in `packages/shared/src/embed.ts`). `#voice-ptt-key` (shown while push-to-talk is on) waits for
  the next key: Esc or a click elsewhere cancels; a modifier alone (Left / Right Shift, Ctrl, Alt) counts when let go
  without another key; a modifier + key is refused as a combination; the room's shortcuts (1–8, P, M, K, T, ?, Enter,
  Space, Tab, arrows, Page Up / Down, Home, End, Backspace, Delete) and the system's (Meta / OS, Context Menu, Caps
  Lock, F5, F11, F12, media / browser keys) are refused with a hint (`refusal`). `isPttEvent` matches a key event
  (other modifiers held turn it into a shortcut, unless the key itself is a modifier); a forwarded event without a
  `code` (extensions before PTT1 send `key: 'v'` only) still counts when the key is V. The shortcuts card shows
  `pttLabel()`. **Film page:** while push-to-talk is on and I'm in voice (`setPttLive`, from `voice.ts` `render`),
  the overlay's full layout carries `ptt: <code>` (`ShellLayout`, cleaned by `cleanLayout` / `cleanPttCode`; no
  protocol change). The content script captures only that code (keydown and keyup, never shown to the film site),
  and sends `{type:'key', key, code, ptt: true, up?}`; the background passes it on with the clean `code`; the site's
  shell player dispatches a `KeyboardEvent` with that `code`. The other forwarded shortcuts are `isShortcutKey`
  (1–8, Enter, P): V is no longer swallowed on the film page while push-to-talk is off. Old extensions keep
  forwarding V (`isForwardedKey`). Test Lab `voice.pttKey` (`KeyB`, `ControlRight`, `reset`; reports the code, the
  label and what the film page gets). Harness: `voice/run.mjs` (picker refuses M, takes B; V silent, B talks) and
  `voice/shell.mjs` (Right Ctrl talks from the film page).
  **Talking from another tab (PTT1 research, 21 Nov 2026):** a browser never gives key events to a tab that isn't in
  front, and no web API listens to keys globally (Discord's web app has the same limit; its desktop app uses OS-level
  hooks). Options looked at: (1) the extension's `chrome.commands` with `"global": true`: works with Chrome in the
  background, but global suggestions are limited to Ctrl+Shift+0–9, `onCommand` fires once per press (no key-up, so
  it can only toggle the mic, never hold-to-talk), ChromeOS has no global commands, and it is a manifest change (a
  new store review; no permission warning). Not built. (2) **Document Picture-in-Picture** (built): `ui/talk-window.ts`.
  `#voice-talk-window` ("🪟 Talk window", only while in voice and when `documentPictureInPicture` exists in a top-level
  page: Chrome / Edge / Brave / Opera 116+ on a computer; not in the film page's overlay, an iframe, where the API
  throws) opens a small always-on-top window (260 × 170) of our own: one big button (hold to talk with push-to-talk,
  else mute / unmute via 🎙) and a line naming the key; the push-to-talk key works while it is in front, and its blur
  ends talking. The room window's own blur ends talking unless the focus went to the talk window (checked 60 ms
  later). It closes from the same button or when I leave voice. Needs a click, no permission, no extension, nothing
  over the YouTube player. Harness `voice/run.mjs` (opens it, B in it talks, closes).
  **Focus after a click in the YouTube player (VC1, with R26):** R26 takes the keyboard focus back from the player's
  frame after a click there; doing it at once ended a drag on YouTube's own volume slider. `fullscreen.ts`
  `focusBackFrom` now watches the player's volume / mute: unchanged after 400 ms → focus back (Enter etc. work again);
  changing → it waits until they rest 1.2 s (at most 10 s). Test Lab `player.focus`; harness
  `scripts/harness/yt-focus/run.cjs` (the drag is played by changing the volume from the page).
  **Voice that can't connect (card VC3, 16 Nov 2026):** with a VPN or a strict network the direct path is blocked and
  a link sits in "new" / "checking" without ever failing. `voice.ts` `watchLinks` (every second, peer to peer only)
  times each other person in voice whose link with me isn't `connected` (`P2pVoice.peerStates()`); after
  `LINK_WAIT_MS` (10 s) they go into `badLinks`: the voice card shows `#voice-unreachable` ("Your voice isn't reaching
  the others…", plain words, owner's pick: a note only, no relay server yet) and their face an ⓘ `.voice-link-bad`.
  Both clear by themselves when the link connects or they leave voice. Help: "Voice and VPNs" (EN + TR). Test Lab
  `voice.blocked`; harness `scripts/harness/voice-blocked/run.cjs` (drops every ICE candidate on both sides).
- **PlayWithMe (in-room games; since 0.9.75 there is NO separate game page/room, user's decision):** 🎮 (`#game-btn`)
  in the toolbar under the video → menu (XOX, Dört Taş/Connect Four, Çiz-Bil/Draw & Guess, Bilgi yarışması/Quiz) →
  `{t:'game', kind}`. A room holds one game at a time (`RoomGame {kind, id, by, at}`, storage `game` + opener's
  persistent key; `welcome.game`, on change `{t:'game', game, by?}`); only the opener or the host changes/ends it
  (`{t:'game', end:true}`), others get `game_busy`. The game id is a fresh `newId()` from the room; the game itself
  runs in the objects below. Site `games/stage.ts` (a lazy chunk behind `games/stage-lazy.ts`, see Room chunk): the game opens in the video's place as a "game stage"
  (`#game-stage`, child of `.player-wrap`: an island in the shell automatically; at ≤860 px moved to body and
  fullscreen `.full`); opens immediately for the opener, others get an "Ali opened XOX · Join / Later" card
  (`#game-invite`), "▶ Videoya dön" minimizes it (connection stays open, a blinking dot on 🎮), a grey chat line.
  Game pages are mountable pieces: `mountMatch` / `mountDraw` / `mountQuiz` (the returned function closes the
  connection and timers; name/avatar/cid come from the room). In Shorts, while a game is open, the wheel doesn't
  change the video (the arrows: the key router, card KB1 in the Keyboard section). In a room empty for more than 2 min the game closes (`freezeIfLongEmpty`, ROOM-IDLE). Old `/oyun…` URLs fall
  back to the home page. Test: `scripts/e2e/roomgame.mjs`.
  **Games quality (card BHG):** a tab remembers the table or side game it has open and whether it is minimized
  (`sessionStorage` `swm:table:<path>`, `rememberAt` in `stage.ts`) and reopens it from the entry list after a reload;
  Quiz and Draw & Guess wait `FEW_GRACE_MS` (60 s, both since GD1 / QZ3; `fewSince`) with fewer than two players online before a running game
  goes back to the lobby (one player's reload used to end it for both). Harnesses `games-sweep` (every game × 4 sizes ×
  EN / TR: no inner scrollbar, text ≥ 13 px on screen (the fit scale counted), nothing cut off, a fair-sized board, no
  page scroll, GPH1: nothing drawn over a control (`elementFromPoint` at its middle is the control); sizes `iphoneSide`
  / `smallSide` run only when named; `FRIENDS=n` adds fake friends) and `games-resume` (move + sound, named buttons, axe, minimize / restore,
  reload for every Classics board, the side games, Quiz and Draw), both in CI's "Games quality" step (the sweep on
  laptop + iPhone there). Run the sweep after every game layout change. **GPRO (`docs/internal/design/games/games-pro.md`):**
  sweep size `side` (iPhone 13 landscape; local runs, `SIZES=side`) with a board check against the window's smaller
  side; sideways-phone layouts under `html.phone.sideways` (never bare `html.sideways`, which a laptop has too):
  Classics boards and Sea Battle (board / one sea at the full height on the left, the rest on the right), Five Frames,
  Snack Bar (`fitRows` counts the rows' own column in real pixels), Window Garden (pots ≤ the scene's height:
  `container-type: size`, `min(23cqw, 48cqh)`), the Classics shelf in one row, the lobbies full width. The window
  head's "in the video's place" icon (`place-stage`) is a frame filled by the game, distinct from ⛶. The Last Heart
  lobby is the same tinted card as Quiz / Draw & Guess (`games/lobby.css`, which the poker chunk imports too: the room page's CSS budget is full).
  **Game window head and free window (lane W, bugs W1–W5 + 0.9.97.112, owner 10 Nov 2026):** the head is (placement
  switch) · 🎮 · ↩ Leave (tables) · ⏹ End (tables, opener or host) · ✕ (minimize), plus the game's own
  slot (`.game-head-slot`: "?" How to play, Classics' shelf), and for tables ▣ / 🪟 (GW2 + GW3, below). A side game's free
  window lives inside the video's fullscreen while there is one. **Where a game plays
  (`placeOf`, owner 10 Nov 2026):** the side games always play in the free window, without a switch on a computer
  (narrow screens keep their below / large pick, `gamePlace:<kind>`). **GW-BIG (owner, 6 Dec 2026, from GW-EVAL `design/games/framed-tables.md`): a table on a computer or
  tablet plays only in the video's place or ⤢ big mode.** The tables' 🪟 frame (GW3's `.game-mode` button,
  `setTableMode`, the `gameMode` key, GP1's `frameForced` / `READ_ZOOM` strip beside YouTube) is gone: `place()` sets
  `mode = 'stage'` for any table on a non-narrow screen (an old saved `gameMode` = `frame` or frame spot is ignored).
  Something else taking my frame (a stream, the camera stage, Join in) now puts my table away (`onLost`, read in a
  microtask once the frame has its new owner → `minimize`, a dot on 🎮; no way back to the Shorts then); "Close the
  video" with nothing docked only empties the frame (`none`), and the table takes it again. **Shorts view:** a table never plays beside a Short. Opening (or bringing back) a table there leaves the
  Shorts view for me (`exitShorts` presses `#shorts-exit`, room.ts `setShortsOff(true)`; until the class goes the
  table neither claims nor floats), and the Short docks beside it (DOCK2); when the table goes off my screen (✕, Leave,
  closed) `place()` presses `#shorts-enter` to go back (`leftShorts`, also in the tab's session, `swm:leftShorts:<path>`,
  read back on a reload's resume). Pressing 📱 Shorts view while the table shows puts the table away (a capture-phase
  document click listener on `#shorts-enter`, before room.ts switches the view). A Short that turns the view on by itself while
  I'm at the table (room.ts `apply`'s `join()` takes the frame) takes me straight back to the room view. Others keep
  their view. Side games keep their free windows (and `besideShorts`); phones keep their layouts. Lab `games.bigOnly`
  (`ok`: in the video's place, not floating, not in the Shorts view, no `.game-mode`); `games.frame` now only reports
  (`mode` always `place`, `big`, `leftShorts`). Harnesses: `games-sweep` checks `games.bigOnly` for every table on a
  computer or tablet, `game-proportions` measures a table in `stage` and `big` (and fails if one is ever `float`),
  `games-scale` checks only that a table opens in the place, `games-shorts` the Shorts hand-off (sockets kept). The
  GW3 / GP1 notes below on the table's frame are history.
  **GW3 (owner, 17 Nov 2026: "only videos ever go
  fullscreen"; it replaced GW2's ⛶ real full screen):** a table on a computer or tablet plays **in the video's place**
  (mode `stage`: `#game-stage` inside `.player-wrap`, scaled to that box by `refit` from its own or wide shape; the
  side panel, chat, voice and the top bar stay usable beside it; on a computer the rail comes out beside the table as beside the video: hidden at rest, out at the right edge, always on a touch screen, the table making room meanwhile; `games/stage.css`, the window's own lazy stylesheet. Five Frames Duel for 3–6 puts the others' marks in two narrow columns there, so its letters keep 24 px) or in its **🪟 frame** (the free window), switched any
  time with the head's `.game-mode` button (▣ / 🪟, words "In the video's place" / "Frame"; `setTableMode`), **and only
  with it: GL6 (owner's hand tests round 4, 30 Nov 2026) took out the bare Esc (place → frame)**, which also fired after
  a click on an answer (focus on the page body) and with ⚙️ Settings open over the table (Esc closed Settings and popped
  the table out). Esc now only closes what is open over the table (each dialog, menu and the hall listens for it). Lab
  `games.escKeeps` presses Esc on the body, a game button and the game and writes where the table was before and after
  each; harness `scripts/harness/games-esc` (CI `games`: 1920 EN + win1000 TR, after an answer, on the body, over
  Settings, then the head's button out and back); **GFIT1 (owner, 21 Nov 2026): every table opens in the video's place**, even after the frame was
  used (`open` saves `gameMode` = `place` on a fresh open; a reload back to my table, `resume`, keeps the mode it had).
  **Filling the video's place (GFIT1):** a game whose root (the element it mounts into `.game-fit`) carries `data-fill`,
  set in the game's own file, is laid out at the box itself instead of its design shape (`refit`'s `fills()` branch):
  the box is read at `FILL_BASE` 1000 × 560 (smaller boxes lay out at scale 1 and shrink only on overflow; bigger ones
  scale up in proportion, at most `MAX_FILL` 1.6), and `#game-stage` gets `.fill`. Its side column (players, chat,
  menus) is one narrow width for every game, `--game-side` (264 px, 232 px in a layout under 900 px; `--game-gap`
  16 / 12 px; `games/stage.css`), and the board / play area takes the rest. A game without `data-fill` keeps PROP's
  scaled design shape. The Test Lab's `games.frame` line reports `fill`, `fit` and `own`; the status says "fills the
  place". **No game ever calls `requestFullscreen`** (`scripts/check-games-fullscreen.mjs`
  in CI over `apps/web/src/games` and the shared games; `game-window-head` W1 checks no button, key or double click
  makes anything full screen). **SLOT1 (owner, 23 Nov 2026; it replaced 0.9.97.114's "the video's place pauses the
  room's video for everyone"):** my table in the video's place takes **my** frame (`syncPlaced` →
  `frameOwner.claim('game')`, see "Frame owner" below), the room and the others keep playing. **Card DOCK2 (owner,
  6 Dec 2026):** my video no longer unloads: `syncPlaced` docks it first (`dockVideo('game', { corner: true, bar })`,
  ui/video-dock.ts, see "⠿ Sources picker" → Dock) in the side panel's lower part, or in ⤢ big mode (no side panel) in
  a corner window of the video's place (320 px wide; 354 × 200 for a player in a frame), with a bar above the picture
  ("Now playing" + ✕ = `frameOwner.closeVideo()`, which then unloads only the video; the table keeps the frame). It
  plays on in sync, the same player node, nothing over it (`html.video-docked .theater` z 801; the corner window's view
  lets the player show through and only its bar takes clicks). Not in a phone's Games tab. When it can't dock (nothing
  loaded, the Shorts view, full screen) the claim unloads the video as before (YouTube too, so nothing is over a playing
  YouTube player). While my video is docked beside my table, `overYoutube()` (games/stage.ts) is false: nothing of the
  table is over it, so big mode and the room's full screen keep the table in place (the corner window goes inside the
  full-screen element; no side panel there). Leaving the place (🪟, Esc, ✕, Leave, close) releases the frame: with the video beside it, straight back to
  `video` (`release('video')`, still playing, no "Join in?"); with the video closed, "Join in?". Test Lab `dock.game`
  (frame owner, table, mode, big, dock state, `sameNode`, DOCK-FIX's `covers` / `onScreen` / `strip` / `tallerChat`). **Card DOCK-FIX (7 Dec
  2026):** the docked video never covers anything of the table and stays on screen. An upright tablet's chat column is
  too short for it under a table, so the table gives up that height once (`setTallerChat` → `--dock-taller-chat`,
  video-dock.css trims tablet.css's `72dvh − 150px` box) and the video docks above the chat's box as on a computer (night 17 Dec 2026: the height counts the column's message box and room-activity row, and the messages keep `CHAT_ROOM` = 100 px; the first guess may grow up to `TALLER_MAX` = 400 px; `dock-fix` checks the list ≥ 90 px). The
  corner window (big mode) gets `avoid: frame` (the table's `.game-stage-body`) from `stage.ts`; `cornerSpot` (checked
  every 250 ms; a kept spot only looks at what is near it) keeps it inside that box, on screen and clear of the rail,
  and away from the table's content (`content`: buttons, links, fields, tab stops, canvases, pictures, panels and cards
  with a background or border, the line boxes of its words; not the ground filling the area, nothing hidden,
  see-through or under 2 px; 8 px clear): the bottom-right corner first, then the other corners, at full size, then
  halfway, then the floor (200 px wide; a frame player stays 356 × 200); a spot still free is kept. When no corner is
  free the area gives up a strip (`setStrip`: a right or bottom margin on `.game-stage-body`, whichever leaves the game
  more room; the game re-fits) and the window sits in it, until the screen or the area's full size changes (⤢) or the
  video undocks. Known limit: a strip taken in one phase of a game (setup) stays for the later ones. Harness `dock-fix`
  (every table at 1366 / 1920 big, 1920, both tablet orientations, a video file and YouTube; the rail's buttons and,
  in the side panel, the table's box checked from the page too). Something else taking my frame (a stream, the camera stage, Join in) moves
  my table away (GW-BIG; it was its 🪟 frame before). `autoPause` (a pause for
  everyone) is left only for a phone's Games tab (`in-tab`); `pausedForPlace` stays false in `games.frame`. ⤢
  `.game-big` (`game.bigger` / `game.smaller`, only in the video's place on a computer) is the place made big: it
  presses `#side-toggle` (cinema mode: the side panel goes, the rail's message box is the chat), never the browser's
  full screen. In the video's own
  fullscreen a table is a frame inside that view and ▣ / 🪟 hides (a game never fills the screen); entering it over
  YouTube still tucks the game away (YTG). **Shorts view:** before GW-BIG games were free frames there (place → frame in Shorts → place again); now a table
  leaves the Shorts view (above). The
  window only moves between parents (`place`): the game's DOM, its socket and the room's socket stay as they are
  (harness `games-shorts`, CI games-more: the same sockets, none closed, across two round trips in each mode at 1366
  and 1920). In Shorts a table's frame may shrink below its smallest size to fit beside the Short and its bar
  (`floatZoom` low = `MIN_ZOOM` there; at 1366 the strip is ≈ 420 px): over the bar it hid "↩ Room view". A table's
  frame starts at the right edge at its own size grown with the screen (`SPOT_HOME`; `homeBox` is the side games'),
  may cover part of a video file there, keeps beside a YouTube player (under it, `below`, when nothing fits), and a
  frame smaller than the table's own size scales the table's own layout down. **A frame I moved or sized myself goes
  anywhere, over a YouTube player too** (CLAUDE.md §7's one exception: `clearOfPlayer` and the strip-beside size limit
  only apply to its home). Narrow screens and PH2's Games tab keep their placements. Lab: `games.frame` (`place` /
  `frame`; writes the mode, `view` = place / frame / shorts / below, `gameFullscreen` (always false), `pausedForPlace`,
  `forced`, the box). Harnesses: `state-matrix` (both modes in every state; the video's place is inside the player's
  box, never full screen), `games-youtube`, `games-shorts`, `game-proportions` (the `stage` rows).
  **GP1 (owner, 15 Nov 2026: "Classics stutters while opening"):** opening the hall (`setHub(true)` → `warmSolo`) loads
  the side games' chunks and then the tables' chunks one after another (match, sea, duel, quiz, draw, poker), so a card
  picked from the hall draws at once; Snack Bar's art is inline SVG in its chunk (no late images). `markOpened` records
  the time from the click (`openTable` / `openSolo`) to the first frame with the game (Lab `games.openTime`). Measured on
  a laptop: every game 40–110 ms; at CPU 4× with 150 ms latency, Classics and Snack Bar 230–320 ms. The game window's
  Lab commands (`gameWindow.*`, `games.frame`, `games.openTime`, `phoneGames.state`) live in `lab-tools.ts`
  (`registerWindowLab`), loaded with the lab only, so the room page doesn't carry their texts (size budget). On a phone the
  "video paused for the game" note shows in the head's title line (`.game-paused-note`, 2.8 s), never over the game;
  since GW4 on every device (under the head it covered Sea Battle's "My sea").
  **GW5 (owner, 17 Nov 2026: "every game looks the same at any size, only bigger or smaller"):** a free window (side
  games, a table's 🪟 frame) lays out once at its design size (`frameDesign`: a side game's `minSize`, a table's `size`;
  catalog shapes are proportional) and is scaled as a whole: the game's box is the design's inside (the head's design
  height kept per game, `headHeights`), `--fit` = window / design, and the head itself gets `zoom` = window width /
  design width, so it shows the same words at every size (the head's own container `ghead` answers its queries:
  `classics.css`, `how-to-play.css`; a side game's compact head is always on). The side games' home keeps their shape
  too: as wide as the panel column, at its foot just above the message box (Together and voice stay in view), or as
  tall as a short column, right-aligned; an upright tablet's column beside the chat keeps it at the top. Snack Bar's
  design grew to 320 × 480 (size 400 × 600); its head is one line at every size (coins, income, ?): the room's pills
  (▶ / ⏸, 👥, 🫙) sit on the counter picture's top left (`.sb-scene-pills`), the 📋 menu mark on the stand's picture
  (`.sb-menu-mark`), and in the small design a stand's name and line keep one line, so three stands show even at the
  busiest (games-sweep `snackBusy`); "+N more" under the stands is a button that turns the list (GL10). Window
  Garden's 🎨 page keeps its title, petals line and ✕ in sight and scrolls its shop rows inside (`.wg-decor-list`, like
  Snack Bar's Upgrades): they need ≈ 630 px of the 444 px design. In the video's place a box smaller than the
  table's own size lays the table out in the box at full size instead of scaling it under 13 px (a sideways tablet),
  unless that would shrink it more than the scaled design. **LH2:** Last Heart running in the video's place on a short,
  narrowish box (a sideways tablet, ≈ 718 × 556; `poker.css` container query + `#game-stage[data-place='stage']`, never a
  free window) has its own compact layout: opponents as rows (two per line), pot and board below them, my hand, one row of
  Fold · Call · ± · Raise (amounts in the ± card, as in the Games tab) and the four moves 2 × 2, all at 13 px. In the wide
  video's place (a computer) three or more opponents take the same compact rows. A game whose own fixed box (`own`)
  overflows no longer shrinks by scale alone (it fell to `MIN_FIT` 0.4: six at Last Heart): `shrinkToFit` grows the box
  to its content and scales the whole into the window (**SB5:** also by what a clipping `FIT_INSIDE` box inside lacks, e.g.
  the Snack Bar's head wrapping to two lines in a wider font; `.sb-head` is `flex: none`, so nothing lies over its ?). **LH3:** the same compact table also takes a very short, wide
  video place (an upright tablet, ≈ 714 × 349; container query `or` branch), with tighter opponent rows and the pot's
  feed down to its newest line there; in a phone's Games tab the five shared cards use the pot box's width (≤ 40 px) and
  the feed shows its newest line. games-sweep size `tabup` (820 × 1180), CI: game-proportions `upright`, games-sweep
  `tabup` Last Heart row. **XO1:** a Classics table still waiting for an opponent in a not-wide video place (a sideways
  tablet) puts its note and "Just watch" on one row (`classics.css`, as the phone's Games tab), so the board keeps the
  height (tic-tac-toe was 256 px); CI's tabland games-sweep row includes xox. **BG1:** in a very short, wide video place
  (an upright tablet) backgammon's board takes 46 % of the width (was 54 %: the players' rows pushed the 🏆 off the edge
  and the game was scaled to 12.6 px), and "0 watching" hides there as on a phone; games-sweep's "board is the hero"
  check accepts the side-by-side layout of a wide video place; CI's tabup row covers xox, chess and backgammon.
  Lab `poker.compact` (five 🤖 friends sit, the hand starts);
  games-sweep `pokerSix`. Lab `games.scaleCheck` (`min` / `mid` / `max`: size, shape, scale, a fingerprint of
  the game's heights); harness `games-scale` (CI games-more, with a sideways-tablet sweep of Sea Battle, the Duel, Quiz,
  Draw & Guess and chess).
  **GW4 (owner, 17 Nov 2026): opening a game never moves the room.** The room's "fill the window's height" layout
  (`room.css`, QA2-A #8, `--stage-over`) stays on while a game is open (it used to switch off, so the video shrank and
  the side panel moved 32 px); a table in the video's place scales to that box and a free window lies over the page.
  Only the phone's Games tab changes the room on purpose (PH2: the video becomes a strip). Lab `games.layoutStable`
  (arg: a game kind, default `word`: opens it, minimizes it, writes the video's and side panel's boxes before / during /
  after and `stable`); harness `games-layout` (CI `games`: every game at 1366 with a file and YouTube, 1920, phone).
  **GL2 (owner, 28 Nov 2026): a game's first painted layout is its final one** (Five Frames "shrank, jumped around,
  then came back once I typed"). Causes found: Five Frames drew a different layout until its word list chunk came (no
  keys, a "Loading the words…" line; ≈ 1.5 s live), and every table drew an empty skeleton until its first `state`
  (the Duel's six opponent grids, a lobby without its head …). Now Five Frames draws the tickets, legend and keys while
  the list loads (`aria-busy` on the board, the loading words in its label); `stage.ts` marks a table's page
  `data-pending` when it mounts (hidden, "…" in its place, `stage.css`) and the table calls `tableDrawn(app)`
  (`answered.ts`) after rendering its first state; a table that has not answered in 4 s shows anyway. Snack Bar and
  Window Garden let go of their one-tab lock on `pagehide` (a reload saw its own last tab as "another tab" for 4 s).
  `games/steady.ts` `watchSteady(ms, tol, when)` measures the game's blocks (three levels, layout boxes × the window's
  scale, so designed fade / slide entrances do not count) after every painted frame and reports each move, resize,
  appearance or disappearance; Lab `games.openSteady` (arg: a game kind, default `word`) opens the game and watches 3 s;
  harness `game-steady` (CI `game-windows`, laptop + phone in Turkish) opens every game, reloads it (the file injected
  before the page loads), runs the Duel's race start and its 🪟 frame reload, with the word list held back 1.5 s.
  Fonts (card NIGHT1): a Turkish "ş" / "ğ" pulls the font's latin-ext file only when it first shows, so a game fitted
  a frame before that file came jumped (CI `game-windows`, laptop/tr/snack after the day's ⭐ special changed; Five
  Frames and Window Garden on a reload with slow font files). `stage.ts` `afterFonts` lays the window out when a game
  mounts, loads every face its text needs (`document.fonts.check` / `load` per font in use: `status` can read 'loaded'
  just before a file starts), keeps the game hidden (`#game-stage[data-fonts] .game-fit > *`; the window head with 💬 / 🎙 stays) until they are in (again if more start), refits,
  and on every open shows it only once the window and the game keep their size two frames (800 ms / 10 frames at most;
  Snack Bar refit a frame after showing under Linux Chromium even with every face there). Checked with
  `FONTDELAY=400 node scripts/harness/game-steady/run.cjs` (the font files held back) and under Linux Chromium in WSL.
  **GL8 (1 Dec 2026): only the newest open mounts.** `stage.ts` `open()` / `openSolo()` take a number from `openSeq`
  before loading the game's chunk and mount only if it is still the newest open (and the table / side game is still the
  one wanted); an older one returns without mounting. Two opens overlapped while a chunk loaded (the welcome reopening
  the game a reload remembers while I opened it too; a table replaced by a newer one), and Vite's preload can resolve
  the newer import first, so the older one mounted over the live game, stopped at once and took the table's Test Lab
  hooks with it (`debugHooks` keeps one factory per name), or left a second side-game copy that saw the first one's tab
  lock and showed "open in another tab". `game-steady` checks a side game opened twice at once.
  **CI13 (2 Dec 2026): the newer choice wins.** Joining someone else's table (`open()` of a table not opened by me) or
  opening a side game drops my pending ask (`wanted`): the room's late "opened" for my own table used to open it over
  the table I had joined meanwhile, even after I had put it away (my frame went back to the game seconds later). The
  asked-for table, nobody at it, closes by itself after `TABLE_EMPTY_MS`. Harness `frame-owner` (`SLOW_ROOM=600`).
  **GL3 (owner, 28 Nov 2026: "no big empty spaces"; capped player lists):** **Capped player lists:** `ui.ts`
  `capRows(ranked, isMe, max, row)` shows a ranked list's top `max` rows, then an `li.game-cap-gap` "…" (its label
  "{n} more players", `games.more`) and, when I am below, my own row with my place (`.game-cap-place` "15."); a list only
  one row longer than `max` shows whole. Used by Quiz's side list (`listMax`: 4 in a phone's tab; on a computer as many as
  the side column holds above the jokers, 3 to 10), Draw & Guess's (4 tab / 6 short box / 8), the Duel's and Sea
  Battle's result places (5; today's 6 seats never cut), and the points result card (`result.ts` `withMyPlace`: "…" and
  "7. Robin (you) · 120" under the podium when I placed below the top three). `lobbyPlayers(…, max = 6)` shows at most 6
  faces (host and me first) and a "+2" chip naming the rest. Last Heart's seats and the Duel / Sea opponent boards are a
  table, not a list (6 seats at most), and are not capped. Lab `quiz.crowd` (14 made-up players ahead of me, toggles);
  games sweep `quizCrowd`. **Quiz jokers in the side column:** each joker has a big twin (`.quiz-joker-big`: icon, name,
  a short line: "Removes two wrong answers", "Press now: double this answer" once answered, "Used") in
  `#quiz-joker-panel` under the players; in fill mode on a computer the side column is two cards (the players' box hugs
  its rows, the jokers sit at its foot) and the top bar's small jokers hide; a phone's tab and a box ≤ 440 px tall keep
  the small ones. Lab `quiz.jokers`; the sweep checks it on computer sizes. **Classics picker:** two rows of three
  bigger cards when it fills the video's place in a box ≥ 480 px tall (1366 and up, a sideways tablet; first look: one
  row of six left bands at 1366 too), the row's width following the height (`(100cqh - 130px) * 1.45`). **GL4 (owner, 29 Nov 2026: pick B and "no big empty spaces"):**
  the big Quiz jokers sit right under the players' box (no `margin-top: auto`); a phone's tab ≥ 650 px tall grows the
  answers (`clamp(44px, 10.5cqh, 80px)`; the bank's longest question still fits unscaled, sweep `quizLong`). The Classics picker in a phone's tab is title + a
  2 × 3 grid taking the height left (`grid-auto-rows: 1fr`, pictures `(100cqh - 110px) / 3 - 46px`, 64–150 px); in a box
  ≥ 700 px wide the grid is 680 px, and "2 players · or against Stub" breaks only after "·" (`.cl-nowrap` parts). Last Heart: a tab ≥ 580 px tall
  (≤ 3 : 4) lets the pot box take the height left with bigger own cards and buttons (not with 3+ rivals); in fill mode
  ± shows "± Amount" (`poker.amount`) where it is a wide button, a rival's name runs over its cards and "Put in 4" under them (`'top top' 'life cards' 'status status'`), and a box
  ≥ 560 px tall grows the side column's buttons and moves. Sea Battle's battle uses the GL1 column layout from 6 : 5 (a
  sideways tablet's ≈ 740 × 600) too. Draw & Guess: a box ≥ 760 px tall and ≥ 4 : 3 puts the drawer's tools in one bar
  under the canvas (the canvas takes the full width; no band under it at 1920 / 2560). The Duel's waiting card is
  1000 px wide with more air in a box ≥ 700 px tall (game-proportions `wide`: 24 % → 35 %). The table head measures its
  buttons' words with "· started by …" hidden (`fitHeadLabels`: that part gives way first), so a Turkish head keeps its
  words where they fit. "X opened a table" is the chat's GN1 game line only (`setTables` no longer adds an activity line;
  `game-chat` harness checks a phone with activity shown says it once). **GL4 hand tests (owner, 30 Nov 2026):** the result card
  sets its own light tokens (`.gr-card` `--text`, `--muted`, `--surface(-2)`, `--border`), so a light theme's dark ink
  never lands on it (Matinee's podium), and over a points game's lobby its layer is solid. Quiz answers stand in one
  column when `.quiz-body` (a `quizbody` inline-size container) is ≤ 400 px, so no answer breaks inside a word (sweep
  size `win1000`). Esc never moves a table out of the video's place (GL6; GL4 had only kept it while the game had the
  focus). **GL6 (owner's hand tests round 4, 30 Nov 2026):** while the result card is up, the lobby behind it is
  not drawn (`.draw-page:has(> .gr-layer:not([hidden])) .lobby-card`; at 1000 × 680 the lobby was taller than the page
  and its "2 players ready" showed past the layer); the Quiz players' strip puts "(you)" in its own `.quiz-you` span that
  never shrinks (only the name gets "…"); Stub's bubble in the Quiz card sits 14 / 12 px in from the card's clipped
  corner and hides "Question 3/10" under it while he speaks; the Duel's "Duel of the day #N · Level" tag has a line of
  its own under the score on a phone during the race (it was hidden); a phone's Classics buttons under the board keep
  to 44 px (a 48 px phone button made the row 8 px taller than Stub's line, so the board moved after "Play vs bot");
  Four in a Row in a phone's Games tab gets a board row of the board's own height, the players, board and the row under
  it centred together (no bands inside); Sea Battle's placing in a 6 : 5 or wider box 400–440 px tall (a 1000 × 680
  window) puts my sea at the full height on the left and the bar, Stub's line and Shuffle / Turn / Ready in a 168 px
  column (board 243 → 338 px). **GL7 (local hand tests round 6, 1 Dec 2026):** live still showed a ~194 px placing
  board at 1000 × 680: with something playing, the room's "Now playing" line takes 42 px off the video's place (≈ 542 ×
  386 inside), under GL6's 400 px, and the sweep had nothing playing. Sea Battle's placing (GL6) and battle (GL5) column
  layouts now start at 320 px tall, and the battle keeps both seas there (the ≤ 560 px "one sea at a time" rule hid my
  sea in the column). Test Lab `sea.layout` measures the box, the board and whether the buttons (placing) or my sea
  (battle) stand beside it; the games sweep's `seaFilm` / `seaPlayFilm` (a stand-in YouTube film playing, Sam seated
  from a socket) run it at `win1000` in CI, and every computer `sea` / `seaPlay` page runs it too. The first-time
  "How to play" cards (`how-to-play.ts`) watch their game (`hidden` / `data-phase` changes) and close while a result
  card shows (`.gr-layer`) or the game says it is busy (`tableHowTo`'s `busy`; Quiz: any phase but lobby and over);
  first-time cards closed that way are not marked seen and come back once the game is calm (Test Lab
  `games.tutorialYields`). A Quiz question that starts closes the room's profile menu (`.profile-pop`, through its own
  button) unless I am typing in it (`yieldToQuestion`; Test Lab `quiz.yields`). The games hall's chunk loads once the
  room has settled (`whenIdle` in `stage.ts`), and until it is there the hall shows its title and grey tab / card shapes
  (`hubPlaceholder`, `.hub-wait`, the Games tab's full width; Test Lab `games.hallPaint`: under 300 ms from the press).
  Harness `games-gl7`. Five Frames' flash lines ("Five letters, please", "Not in the word list")
  lie over the result row (`.ff-result.flashing`), so the keys never move. A free window we place (home or a remembered
  spot) on a computer never covers the side panel's Together card (`clearOfTogether`: moved below it, else shrunk in
  its shape there, a table never under its `minSize`; tablets keep card GT's room);
  a drag during the visit still goes anywhere.
  **GL5 (small windows and tablets, 30 Nov 2026):** a free window smaller than its design (`refit`: window / design
  < 0.995) is `snug`: the game lays out at its own size in the window (no `zoom` on the head, `--fit` 1 unless something
  still overflows) instead of being scaled to 12 px text; `.game-fit` keeps 4 px of padding there (stage.css) and Five
  Frames has `snug` rules (keys touching with a transparent 1 px edge, so eleven Turkish keys stay ≥ 24 px; slimmer rows
  in a window ≤ 430 px tall). The side games' catalog `fit` is 280 wide (Snack Bar 280 × 380), so a ≈ 284 px column
  (a 1000 × 680 window, an upright 768 tablet) lays them out at scale 1. `placeFloat`'s home keeps a snug window's whole
  height (the shape rule is for scaled windows), and on a computer a home reaching left of the side panel is cut back
  to the panel (FF5: it stuck out ≈ 20 px toward the video at 1366); the game is then snug. Short boxes (≤ 560 px tall
  and narrower than 16 : 10) give the Quiz, Draw & Guess, Last Heart (lobby.css) and Duel (duel.css) lobby cards the
  phone's compact shape; a tall phone tab (≥ 590 px) gives them the computer's (badge above the title, roomier rows).
  Draw & Guess: a box narrower than 3 : 2 and ≥ 480 px tall (a sideways tablet) puts the tools in a bar under the canvas
  (two colour rows beside ✏️ 🧽 🪣 / ↶ ↷ 🗑, sizes under them); a box ≤ 600 px wide has a 200 px players' column; the
  hint never shrinks under 13 px (`HINT_MIN`); a ≥ 900 px wide box shows the whole theme (`.draw-theme` 18em). The hall
  (`keepHubOnScreen`) on a tablet moves up inside the video's card (at most to its top); in a phone's Games tab its
  head shows only the count (at the tabs' row end), What's new is one line and the covers are 16 : 6, so both rows of
  tables show on an iPhone 13. Snack Bar's day tag is a short "×2" on the stand's picture on an upright tablet and in every small window (`.sb-tag-short`, GL10). Five Frames' own
  title is hidden everywhere (the window's head names it); the daily word is "🎟️ Daily word" / "🎟️ Günün kelimesi"
  (the only Turkish name), "🎟️ #30" in a small phone's head row (`dailyLabel`, a box ≤ 480 px tall). The Duel's word of
  the day is its own (`duelAnswer`, never a solo word of today or tomorrow, `soloWordsNear`; tag "Duel of the day #N" /
  "Günün düellosu #N"; design: `design/games/five-frames-duel.md`). Test Lab `games.fit`: the open game's scale, box,
  `snug` and smallest text. A narrow window with a mouse (820 × 1180) is the phone layout (`narrow`); a touch iPad at
  that size keeps the tablet layout (checked: the table in the video's place, the side game beside the chat).
  **Sea Battle placing panel:** two seats, me seated, placing, in a game box ≥ 5 : 4 and ≥ 440 px tall: the side column
  is one card (`.sea-dock-bg` spans the column's rows behind them): `.sea-scoreboard` (me | – | the other seat: face,
  name or "Free seat", wins), the bar with "Play vs bot" as one 44 px button (the bar's "0 – 0" and an empty 👁 hide),
  Stub's waiting line, `.sea-side-themes` ("Ship style": the five theme tiles; the head's boats hide and its label says
  "My sea" again via `.sea-lbl-sea`), and Shuffle | Turn over a full-width Ready (the theme's main button colour) at
  its foot. Phones, short boxes, three or more and watchers keep the old layout.
  **Last Heart's side column** (fill) stretches the table's height and stands its group in the middle
  (`justify-content: safe center`, the feed right under the moves), no band under it at 1920.
  **A table's frame never starts unreadable beside YouTube** (Planner, 16 Nov 2026: no frame with text under 11 px):
  without a spot of mine, a frame that would get less than `READ_ZOOM` (0.85) of the table's size in the strip beside
  the player opens under the player when the screen has room for it there (`below`), else in the video's place
  (`frameForced`; on a computer's usual screens the strip is ≈ 350–430 px, so the video's place; 🪟 then opens the frame
  at a readable size over part of the player as my choice). A frame I placed before (its spot saved) still opens there
  and may sit over the player; a double click forgets the spot (the video's place again). Side games keep their own
  homes and, once dragged, may go over the video too. Lab `games.frame` also writes `forced`.
  Connect Four's column highlight follows a mouse only. In the free window Five Frames' keys end 24 px above the window's foot, clear of the corner resize grip (QA7).
  Five Frames has a compact tier for windows under 430 px tall (a
  sideways tablet's side-game window, catalog `fit` 388 px), so it keeps 13 px text instead of being scaled down.
  Harness `game-open` (CI games-more): every game opens with one click, Classics and Snack Bar in ≤ 300 ms, and on a touch
  tablet real taps open the hall, the Classics table, Connect Four, seat Stub and drop a disc, each on the first tap.
  The free window's **home** (`homeBox`): **on a computer (QA-5, QA4 sweep)** it is the chat's own area: under the
  side panel's Chat / Queue / People tabs (`.side .tabs`), right-aligned to the panel, foot-aligned, the game's shape,
  never below its `minSize` (text ≥ 13 px). In order: inside the panel above `#chat-form`, leaving `CHAT_KEEP` (200 px)
  of chat above it when it can; as wide as `minSize` needs, out over the theater card's padding but never over the
  video (a 1366 panel is 300 px, the side games 320); on a short screen (QA-G1, 25 Nov sweep: it used to reach down
  over the message box, so nobody could chat) the game keeps its own size above `#chat-form`, then its smallest size;
  past that (**card QA7**, owner 2 Dec 2026: the tabs always show; the old `roomier` step hid `.side .tabs` at
  1366 × 768) the window takes the whole space under the tabs above the message box, the panel's width, when that is at
  least `SQUEEZE` (0.85) × the game's catalog `fit` height: the game lays out there (`snug`, Five Frames' short tiers)
  and is scaled only as far as it must, and the window's head is slimmer (`.tight`, room.css: no vertical padding,
  32 px buttons), so at 1366 × 768 the side games keep ≈ 13 px text and 24 px targets. ROOM2 (8): the Together card
  keeps its full size (`roomy` is a no-op step). The tabs and `#chat-form` are never covered (Test Lab
  `gameWindow.clear`: tabs shown and uncovered, message box uncovered, the corner grip's gap to the game's nearest
  button). It follows the cards above the tabs (`followHome` observes them). **Card GL9:** the side games' catalog
  `fit` height is 250 (`SOLO_CATALOG`), so a short laptop window (1366 × 657, ≈ 300 × 307 under the tabs) takes that
  home too; each game has a short tier for a `game` container ≤ 300 px tall under `#game-stage.snug` (Snack Bar: 48 px
  counter picture with the "closed" note on it, one-line stands with the bar a 3 px line, 24–28 px buttons, two stands;
  Window Garden: Water beside the pot's name, 28 px album strip, the sill takes the rest; Five Frames: the picker in the
  head's row, no legend, tickets share the rest above 24 px keys, a flash over the head's row, the finished result in
  the keys' place), all at scale 1 with text ≥ 13 px. The grip (22 px) stays clear: Snack Bar's foot ends 14 px short of
  the right edge, Window Garden's album 14 px, Five Frames' Enter 18 px in the short tier (its tray's 24 px foot margin
  elsewhere). Harness `game-window-head` checks 1366 × 657. A window shorter still: the older home below.
  Before QA-5 (and still on tablets): with the
  side panel showing, the window lines up with it (its top and right
  edge, down to just above `#chat-form`, at least the game's `minSize` wide, never over the video box itself), so no
  sliver of chat shows and the message box stays free (0.9.97.117, Game Studio's review); otherwise the column right of the theater, under the top bar, over the side panel,
  right-aligned at its top, as big as the column allows up to `maxSize` and never below `minSize` (a column narrower
  than that: the window sticks out over the video's edge by the difference); over YouTube it shrinks to the column (or
  the largest strip beside the player, `largestClear`) so it never covers the player; phones and the video's
  fullscreen use `SPOT_HOME`. QA2 (owner's rule "never over the video", 0.9.97.124): tablets line up with the side panel
  too (sideways: the right column like a computer, QA-G1: from under `.side .tabs` down to `#chat-form` (`tabsBottom`),
  with `roomy` / `roomier` when the game's own size needs it (Five Frames at 1180 × 820);
  upright, QA-G1 + **GL5T** (owner, 17 Dec 2026: "in the Queue / People place"): the column beside `.chat-panel`, never
  over the chat, `#chat-form` or `#together` (Join voice): under the Queue / People tabs where the game is readable there
  (`SQUEEZE`), else from the Together card's foot down over those tabs (`overTabs` → `#game-stage.over-tabs`, stage.css
  hides `.side .tabs` and the Queue / People panels so nothing shows half beside it; a dragged window shows them again)
  (CI's `tablet` and `game-window-head` harnesses); the whole
  panel only without that column; on a tablet the panel may be 15 % shorter than `minSize`, the game fitted to it); a 1366
  laptop's window keeps its `minSize` width even where that reaches ≈ 4 px over `#media-form`'s edge (a gap to "Play now"
  would shrink its text below 13 px; the Planner's call); a window at
  its home follows the theater's size (a `ResizeObserver`: the first frame grows the player). A side game leaves cinema
  mode like a YouTube table (T puts it away again). Over YouTube in cinema mode (`cinemaOn`: the player fills the page, "under it" would be
  below the screen) a game brought up leaves cinema mode (`#side-toggle`), and turning cinema on with a game open puts
  the game away, as fullscreen does (YTG). Opening any game ends the room's intro (`endIntro`: `.swm-intro` over the video took the first
  click on a game's head; room.ts's observer sees it leave). **A table pauses the video** (`autoPause`, 0.9.97.114): opening a table (not coming back
  to it after a reload) in the video's place while the video plays calls the room's `pauseVideo` (`room.ts`: the player's
  own pause, which the sync engine sends to everyone; nothing in a host-only room for a guest), once, with the note
  `game.pausedForGame` in the head's title line for 2.8 s, beside the game's name in the place of "· started by …"
  (`.game-stage-title.noting`, stage.css; QA-9, QA4 sweep: it used to replace the name). When it doesn't fit it takes
  `game.pausedShort`, then ⏸ alone (its words `sr-only` and as the tooltip), also when the name would be cut (a
  phone); measured by the text's own width (`Range`), as whole-pixel `scrollWidth` missed a 0.2 px cut.
  No bubble above the head any more (QA-7: on a tablet it floated over "Now playing"); closing the
  table doesn't play it again. **The head's words** (`fitHeadLabels`, QA2): `.head-labels` on the stage shows each
  button's words whenever they fit beside the game's name (else icons only; never on a phone). QA-G7 (25 Nov sweep): on
  a touch tablet (`is-touch` without `has-mouse`) the head's buttons are 44 px (room.css), and when the words don't fit
  ↩ / ⏹ keep a short word (`.head-short`, `hub.leaveShort` "Leave" / `hub.end` "End" (not "Close": it sat beside ✕); icons only if even that
  won't fit); `games-sweep` checks it for tables at `tabland` / `tabup`. QA-G6: on touch (not a phone) Duel's selects
  have less inner space, so "Normal mode" fits a 130 px select. QA-G5: Window Garden's water line is two spans
  (`waterLeft` + `waterThen`); the tail shows only where the meters are ≥ 340 px (EN) / 390 px (TR) wide (container
  `wgmeters`), the row's tooltip keeps the whole line (`waterLine`, TR now with its verb). **A phone's head** (QA2,
  Planner's pick 1): one row, the video thumbnail is "back" (a "‹" on it; "‹ Back to video" only with no video), the
  game's name with "…", the "?" (`tableHowTo` puts it in `.game-head-slot` on phones too), 🎙, 🎮 and, upright with a
  table, ⋯ (`game-more`): Leave / Close move into a `.live-menu` sheet (`phoneHead`, `tightHead`); sideways they sit in
  the head.
  `#game-stage[data-place]` mirrors the mode for the games' CSS. **The free window:** positioned in `posRoom` (the page,
  or the fullscreen view; tablets clear of the chat), its size limited by `area` (the strip beside a YouTube player);
  over YouTube `clearOfPlayer` settles it beside the player on the nearest side that fits, keeping its side while dragged
  (`SIDE_STICK`). Once moved or resized, each game remembers its spot (`gameFloat:at:<kind>`; the older
  `gameFloat:spot[:<kind>]` keys are ignored, so every game first opens in its home) and zoom (`gameFloat:zoom:<kind>`,
  saved as it leaves its home). A drag follows the mouse once per frame; drag and resize live only while the button is
  held, so hovering the corner never moves the window. The resize ends on `buttons` / `lostpointercapture` /
  `pointercancel`; the drag (0.9.97.117) hears its moves and release on the page too (a capture that didn't take still
  drags), ignores a move with no button held (another pointer), and a drag whose release was never heard ends at the
  next press where the window stands (never replaying the old pointer). A double
  click on the head (or `gameWindow.reset`) forgets the spot. **🎮 in the head** (`hubFromHead`): the hall moves into a
  fixed `.head-game-wrap` (inside `document.fullscreenElement` while there is one); from a free window it slides out of
  the window's left side, level with its top (its right side when there is no room), elsewhere it hangs under the 🎮
  (`data-side` on the wrap); a drag closes it. On a tablet the rail's 🎮 hangs the hall from the same fixed wrap left of
  the button, moved up to show whole (`hubBeside`, QA2: in the video's frame its second row was cut); a sideways phone's
  hall sheet takes the full height with six cards a row. Test Lab: `gameWindow.reset`, `gameWindow.hall`,
  `gameWindow.autoPause`, `gameWindow.more` (the phone head's ⋯) and a 📊 status line (placement, home, where the hall
  opened, head words, the last automatic pause). Harness: `scripts/harness/game-window-head` (CI `games-more`).
  Game engines: kind `xox` | `four` (`games/match.ts`; a seat kept for someone who left or lost the link reads "· offline", and on their turn the status says `awayTurn` "… isn’t at the table · waiting for them to come back", never "is thinking": night 17 Dec 2026, `games-pair` checks every board). Two-player board games share a shape (`games/board.ts`
  `BoardState`, rules `GAME_RULES`: `xox.ts`, `four.ts`: 7×6, pieces drop into a column, four in a row wins;
  `move.cell` is the column in Connect Four). The first arrival sets the kind; another kind cannot join that code
  (`kind`). Version 2: state `{t:'state', kind, game}` (old saved `xox` field is still read). Separate Durable Object
  `Game` on the server (`apps/server/src/game.ts`, binding `GAMES`, migration `v2`), `/api/games/:id/ws`, its own
  protocol (`packages/shared/src/games/`: `protocol.ts` validation + `GAME_PROTOCOL_VERSION`, `xox.ts` rules). The
  first two people sit as X/O (seat tied to persistent `cid`: a reload keeps the seat), others watch; if the owner is
  not connected a spectator can `sit`; the server validates moves, keeps score, `rematch` swaps who starts. No chat,
  only fixed emojis (`GAME_EMOJIS`). An empty game is deleted after 24 h. New board game: `GAME_KINDS` + `GAME_RULES`
  + rules file + board drawing in `match.ts` + `ROOM_GAME_KINDS` (`protocol.ts`) + `stage.ts` (icon, which piece
  mounts) + i18n `games.<kind>.title/text`. Test: `scripts/e2e/xox.mjs` (XOX + Connect Four).
  **Classics in the video's place (GFIT1):** `.xox-page.mt` carries `data-fill` (match.ts), so it fills the box
  (stage.ts `fills`). From a 6 : 5 box (`classics.css` "GFIT1") the board's column is the biggest square the height
  allows (backgammon 1.45 : 1, Four in a Row 7 : 6), capped by the width left beside the shared `--game-side` column;
  the bar (score and 👁 on one line, Stub and its button on their own), seats, status (three lines) and buttons stack in
  that column, the two centred as one block. Its rows are `min-content`, not `auto` (QA-3, QA4 sweep): in an upright
  tablet's short box (≈ 714 × 304) auto rows were squeezed below what they hold and the "Waiting…" seat covered Stub's
  Easy / Medium; now the table overflows and `refit` scales the game a little. Under 720 px of layout "(you)" is for screen readers only and backgammon's
  home / pips line gives way with "…" so names stay whole. `game-proportions` checks the square boards are ≥ 80 % of
  the room left beside the column.
  **Classics (0.9.97.35, Game Studio, `docs/internal/design/games/classics.md`):** room kind `classics` (`ROOM_GAME_KINDS`) is
  one table in the `Game` object holding any board of `GAME_KINDS` (`xox`, `four`, `dama`): hello `classics: true` lets
  the table take a board's kind, `{t:'switch', game}` changes the board while no game is in progress (`in_progress`),
  state carries `classics` / `started`. Turkish dama (`games/dama.ts`): 8×8, men move forward / sideways, flying kings,
  capturing is mandatory and the longest capture must be taken, a king never turns back 180° within a chain, 60 quiet
  moves = a draw; move = `from * 64 + to`, one jump per message while a chain lasts (`chain`). Bot (`games/bot.ts`
  `botMove`): alpha-beta, depths xox 1 / 9, four 2 / 5, dama 1 / 3, easy plays a random move 35 % of the time; it sits in
  seat O (`BOT_KEY`, `GamePerson.bot`) and answers after `BOT_DELAY_MS` 700; a person can take its seat. SEC8-9
  (security review 8, R8-19): Stub's turn is a time in the table's state (`botAt`), played by the object's alarm (§7;
  an eviction or a deploy never loses the move), its think comes then (≤ `BOT_BUDGET_MS` on top for a deep chess move);
  Sea Battle does the same with `SEA_BOT_DELAY_MS`. The hall hides
  the XOX / Four in a Row cards (`HALL_KINDS` in `gallery.ts`); `match.ts` `mountMatch(app, tableKind)` draws the shelf
  (`#cl-shelf-open`), the dama board (`.dama-board`, `.dama-cell` picked / target / movable / king), the referee
  (`.cl-ref-mascot`) and the bot offer (`.cl-bot-level`: since GP1 one "Play vs bot" button, no Easy / Medium choice; it sends level 2, tic-tac-toe level 1 because level 2 there is perfect play; the server and protocol still take both levels). Tests: unit `dama.test.ts`, `bot.test.ts`, e2e `classics.mjs`,
  harness `scripts/harness/classics/run.cjs`. **Chess (P7, 0.9.97.46):** kind `chess` in `GAME_KINDS`, rules
  `games/chess.ts` (`ChessState`: `kinds` one letter a cell, `castle`, `ep`, `halfmove`, `seen`, `check`, `end`
  mate / stalemate / fifty / repeat / material, `from`), checked by perft counts in `chess.test.ts`; the page's chess
  texts are a local `TEXT` in `match.ts` (not `i18n.ts`). **Backgammon (P8, 0.9.97.46):** kind `backgammon`, rules
  `games/backgammon.ts` (`BackgammonState`: `pts` X positive / O negative, `bar`, `off`, `dice` left, `rolled`, `passed`;
  X moves 23 → 0, home 0–5; a move is `ROLL` or `from * 32 + to`, from 24 = bar, to 25 = off; a roll with no legal step
  passes the turn), dice only from the server (`diceRandom`), the board `.bg-board` (two rows, bar, off tray) and
  `.bg-tray` (dice, `#bg-roll`, pips). Tests: `backgammon.test.ts`, e2e `classics.mjs`, harness `classics`. **Reversi:** kind
  `reversi`, rules `games/reversi.ts` (`ReversiState`: 8 × 8, dark X moves first, a disc must close a line, every closed
  line turns over (`flipped`), a side without a move passes (`passed`), the disc count decides when neither can move;
  a move is the cell 0–63), Glowbeam `evaluateReversi` (corners, the cells next to an empty corner, edges, `mobility`;
  easy depth 1, medium 4), the board `.dama-board.rv-board` (green felt, `.rv-cell.target` = a legal cell on my turn,
  `.flip`), seats show the disc count, texts in `match.ts` `TEXT` (never "Othello"), lab position `lastmove`. Tests:
  `reversi.test.ts`, e2e `classics.mjs` (a whole game) + `classics-switch.mjs` + `lab-server.mjs`, harness `classics`,
  `games-resume`, `games-sweep`. Okey comes later. **CL2 (0.9.97.59, owner: "design it properly" + "I picked chess once and then couldn't switch"):** every
  room game opens in the free mini window by default (`GAME_CATALOG` `place: 'float'`; "in the video's place" stays a
  choice remembered per kind, `gamePlace:<kind>`; phones unchanged); a Classics window is sized per screen
  (`CLASSICS_SIZES`: picker, then each board; `stage.ts` `sizeOf` reads `.xox-page[data-board]`, the page fires
  `swm-game-size`). A table opens on its picker alone (`.cl-picker`, cover cards, until someone picks: state `chosen`);
  "Change game" (`#cl-shelf-open`) sits in the window's head (`.game-head-slot`). A board is one column (`.mt`): bar
  (score, Glowbeam's chips, 👁 watchers popover), the other seat, the board as large as the row allows (container
  query units), my seat, the backgammon tray, one status line, the buttons of the moment; captured pieces / off counts
  beside the names. Switching (`{t:'switch', game, end?}`): before the first move or after a finished game at once;
  during a game a plain switch is refused (`in_progress`) and the page asks "End this game and change?", then sends
  `end: true` (any seated player decides, not only the opener / host); everyone at the table gets the fresh board.
  Draw & Guess / Quiz lobbies are one centred card with the players as chips (`lobby.css`, `ui.ts` `lobbyPlayers`).
  **PROP (0.9.97.113, owner: "in the video's place the games look out of proportion; the same experience in both
  modes"):** in "stage" (the video's place) `stage.ts` `refit` no longer stretches a game's layout over the box at
  scale ≤ 1: like the free window, it lays the game out at one of its own shapes and scales that to the box (up to
  `MAX_STAGE` 2.2), picking the shape that shows it bigger: the catalog `size` or its `wide` shape (every
  `GAME_CATALOG` / `CLASSICS_SIZES` / `SOLO_CATALOG` entry; about 2 : 1, e.g. 820 × 440, the head included like
  `size`). In the wide shape the game box is ≥ 16 : 10, and each game's CSS reflows for it with
  `@container game (min-aspect-ratio: 16 / 10)`: a Classics board on the left at the full height and the bar, seats,
  status and buttons in a column (`classics.css`, the picker's cards in one row); Five Frames' tickets left, head,
  result and letters right (`five-frames.css`); the Duel's boards left, referee, buttons and letters right
  (`duel.css`); Last Heart's seat in two columns (cards and actions | special moves) and its lobby card in two
  columns (`poker.css`, new, with the poker chunk); the Draw & Guess lobby card in two columns and the canvas beside a
  360 px column (`lobby.css`); Quiz (its 7 : 4 rule), Sea Battle, Snack Bar and Window Garden reflow as they were.
  Sea Battle: the seas full height on the left, bar, Stub's line and buttons on the right (`sea.css`); the result card
  with a podium in two columns (`result.css`). With every table reading well there, `stage.ts` `STAGE_READY` is on
  (W's switch from 0.9.97.112): tables always play in the video's place with no switch (over YouTube beside the
  player), `GAME_CATALOG` `place` is 'stage' for all of them; side games keep the free window / video's place choice.
  The free window, phones and narrow screens are unchanged. Lab command `games.place` flips an open side game between
  the two placements (a table answers that it always plays in the video's place). Harness `scripts/harness/game-proportions/run.cjs` (games-more: laptop, desktop, tablet): every
  game and a game going with the 🤖 friend, in both placements; on the screen the usual text is ≥ 11.5 px (≥ 16 in a
  box ≥ 700 px each way), nothing under 8.5 px, the game covers ≥ 28 % of the video's place, and there it is shown at
  least 85 % as big as in the free window.
  Lab commands `classics.picker`, `classics.pick.<board>`. Tests: e2e `classics-switch.mjs` (every from → to pair
  against Glowbeam, a finished game, Glowbeam moving first, two people), `games-sweep` (the board is the largest thing
  and nothing sits beside it; lobbies without a side column), harness `classics` (Change game asks, Cancel, End and
  change).
  **🃏 Last Heart rules (GP1 bug hunt, 22 Nov 2026):** the engine is `packages/shared/src/games/poker.ts` (`PokerEngine`,
  pure, `poker.test.ts`), the table `apps/server/src/poker.ts`, the page `apps/web/src/games/poker.ts`. A randomized run of
  ~80k hands (2–6 players, jokers, every move) kept life conserved and never stuck. Fixed then: `PokerData.game` counts
  games (state and `cards` carry it, optional); the server sends cards once per `game:hand` in any dealt phase (a rematch
  ending like the last game at hand 1 got none, a hand whose blinds were all-in went straight to the showdown without
  them) and the page keys my cards, peeks, feed, flips and the result card by `hid(game, hand)`; `PokerData.winner` is
  fixed when the game ends (a newcomer seated afterwards took a left winner's seat and "won"; that seat is kept now, and
  the end podium lists only who played); before the showdown the part of the top bet nobody matched goes back
  (`HandResult.returned`, never "won": it read as a split pot and blocked the loser's shield, which pays half of what was
  really at risk); a short all-in big blind still leaves the full big blind to call; a short all-in does not reopen the
  betting (who already acted may call or fold, `options().maxTo` = the call); a disqualify with fewer than 3 in the hand
  answers `need_three` (it said "You need at least 2 players"). e2e `poker.mjs` plays a heads-up game out and checks the
  rematch deals again.
  **🚢 Sea Battle (Game Studio, owner's pick C, `docs/internal/design/games/sea-battle.md`):** room kind `sea`, its own
  object `Sea` (`apps/server/src/sea.ts`, binding `FLEETS`, migration `v12`, `/api/sea/:id/ws`) on the Poker pattern.
  SEC8-9 (security review 8, R8-18): a seat notes since when its player is gone (`awaySince`, set in `left` / `hello`
  by `noteAway`, never sent); past `SEAT_GRACE_MS` 60 s (3 s on a local lab server) the alarm's `freeAwaySeats` frees
  it while placing (the others start once all are ready, `startIfReady`) and in battle counts its fleet out (the turn
  moves on; the last fleet afloat wins). The Duel does the same: between games the seat is freed with its match wins,
  during a game its board counts as finished (`timeUp`, then `duelOutcome`); R8-20: `sit` resets the seat's
  `matchWins`. e2e `game-seats.mjs` (lab server only). **G9-5, the idle minute (owner's pick, 28 Dec 2026)** is for
  a player who is connected but does nothing. Sea Battle: `seaClock` (shared) says whether the turn's clock runs: only
  while another person with ships afloat is here (never against Stub). `SEA_TURN_MS` 60 s from the turn's start or the
  last hit; then the alarm's `turnPasses` gives the turn on (`late` in `state` until the next shot). When everybody's
  minute has run out in a row it answers `asleep`: no alarm any more until a shot or `{t:'wake'}` of somebody who
  still plays. `state.turnLeft` carries the milliseconds; both clients show the clock only for the last `SEA_WARN_MS`
  20 s. The Duel, only without a time limit (`time` 0): `duelHoldsUp` marks the boards a finished player waits for, each
  gets `idleAt` (`DUEL_IDLE_MS` 60 s, again with each own guess), then `timeUp`; `left` is my own minute, or the longest
  one for whoever waits or watches. Lab op `idle` in both ends the minute at once through the real alarm (Test Lab
  `sea.idle`, `duel.idle`). Unit tests of both rules, e2e `game-idle.mjs`, harness `sea`. R8-21 (owner's pick B, 1 Dec 2026): watchers keep seeing every
  Sea Battle fleet and every Duel word live; a known cheat risk (a seated player can open a second identity in another
  browser and watch), accepted because a stranger joining the room is noticed anyway. Otherwise:
  both fleets live only there and every connection gets its own view (`view`: my ships, the other sea's shots and sunk
  ships; both fleets once the game is over). GMP: a watcher (a connection that said hello and has no seat) gets both
  fleets live; a seated player never does (`seaShipsVisible(viewer, side, watcher, over)` in the shared rules, unit
  tested; e2e `sea.mjs` checks no player message carries the other fleet). A watcher's phone looks at the sea being
  shot at. Lab `seaBattle.state` (phase, seat, turn, players, watchers, `seasWithShips`). Rules, protocol and the bot in
  `packages/shared/src/games/sea.ts`: `SEA_RULES` holds the owner's rule picks in one place (sea size, fleet, shoot
  again after a hit, may ships touch), `checkFleet`, `randomFleet`, `shotResult`, `sunkShips`, `knownEmpty` (water around
  a sunk ship when ships may not touch); Glowbeam `botShot` (easy: random, then next to a hit; medium: counts how the
  ships afloat could lie and follows a hit along its line), 0.7 s a shot, a seat of its own (`bot`). Messages `place`
  (checked), `shuffle`, `ready`, `shot` (my turn, a new cell), `bot`, `sit`, `rematch` (swaps who shoots first), `lab`
  (`oneLeft`, `reveal`, local lab server only). The page `games/sea.ts` + `sea.css` (lazy chunk, own `TEXT`, class prefix
  `sea-`; Snack Bar owns `sb-`): placing shows only my sea (tap a ship, tap water; Turn / R; drag; Shuffle; Ready), the
  battle both seas side by side on a computer (theirs bigger, the sea being shot at outlined in gold), one sea at a time
  with a "Their sea / My sea" switch in a narrow window, flipping to their sea on my turn; marks are shapes (ring,
  burst, dark gold outline), cells named "A1: water"; sounds `seaMiss` / `seaHit` / `seaSunk`. Last Heart (LH4): `pokerDeal` / `pokerChip` / `pokerFold` / `pokerStreet` / `pokerMove` (`last-heart.md`). Lab commands `sea.bot`,
  `sea.oneLeft`, `sea.reveal`. Tests: unit `sea.test.ts`, e2e `sea.mjs` (no message ever carries a hidden ship) +
  `lab-server.mjs`, harness `scripts/harness/sea/run.cjs` (in CI's "Games quality"), the `games-sweep` entries `sea` /
  `seaPlay`. KEYREP (0.9.97.94): a held R turns the ship once (`event.repeat` ignored); its repeats sent a `place` each,
  ~30/s, past the server's per-connection message limit (QUOTA1a); the sea harness holds R for 40 repeats.
  NG1 (0.9.97.103, owner's pick 7B): on a phone layout (`isPhoneLayout`) the first tap on their sea zooms that quarter
  (`zoomQ`, `quarterOf`; the grid sits in a `.sea-zoom` frame, `.zoomed` + `data-q` = `transform: scale(2)` with a
  `transform-origin` per corner, no transition under reduced motion) and aims; a second tap in the same quarter fires,
  a tap in another quarter moves the zoom; "Whole sea" (`.sea-whole`, 44 px, always shown while zoomed) goes back; a
  shot or a lost aim ends the zoom. Lab command `sea.zoom` (shows the zoom on any screen, next quarter each run); the
  sea harness checks zoom, Whole sea, quarter change and fire on a phone.
  GMP b (2–6 players): `SEA_MAX_SEATS = 6`; the first two people sit by themselves, a watcher presses "Take the seat"
  (`sit`) to add a seat before the battle (a new seat un-readies everyone; the battle starts when ≥ 2 sit and all are
  ready; Stub only at a table of two, else `error too_many`). A `shot` carries `target` (the seat attacked; with two it
  may be left out); not my own sea, not a sunk fleet, else `error bad_target`. A fleet that sinks goes on `out` (in
  order) and keeps watching; a miss passes the turn to `nextAlive`; when one fleet is left afloat the shooter wins and
  `ranks` (`seaRanks`: the winner 1, the last one sunk 2, …) goes into the view; `last.target` names the sea shot at.
  The page: with three or more a row of sea chips in the bar (`.sea-targets`: face, ships left, ✕ when sunk, the
  shooter outlined) picks the sea in the big box (a player's target; a watcher's or a sunk player's default is the sea
  last shot at, the small box shows the shooter's); in a narrow window the chips are 44 px rounds with a badge and
  replace the two tabs (my own chip shows my sea); the score chip hides and the result card lists the places
  (`.sea-places`). Lab `seaBattle.state` adds `target`, `out`, `ranks`, `lastTarget`. Tests: unit `sea.test.ts`
  (`nextAlive`, `seaRanks`, target parsing), e2e `sea-many.mjs` (3 and 6 players: targets required, own sea refused,
  hidden fleets, a sunk fleet never gets the turn, places; a seventh can't sit; the driver reads ship cells from a
  watcher so the live run stays short), `games-sweep` `seaSix` (five players join from the script).
  SB2 part 1 (card SB2): a ship is dragged straight onto the sea with pointer capture on my grid (`drag`: ship, held
  cell, `down`; 6 px before it counts as a drag); while it moves its old cells get `.lifting` and a ghost
  (`.ghost`, `.ghost.bad` when nothing fits within 2 cells) shows the nearest valid spot (`nearestPlace(rules, places,
  ship, row, col, down, reach)` in the shared rules, unit tested); letting go puts it there (`place`), R mid-drag turns
  it. A tap on the picked ship turns it (Turn / R as before; when it can't turn in place, the nearest spot within 2
  cells). A ship that sinks wobbles under (`.sinking`, 0.9 s); a fleet whose last ship goes (`left` 1+ → 0 between two
  states) gets the "ALEX SANK!" moment (`.sea-sank`: a burst, the name in capitals, "YOUR FLEET SANK!" for me, 2.2 s,
  `aria-live`), its chip / head pops its ✕ (`.just-out`), and the result card waits until it is over (`sankUntil`).
  Lab `sea.sank` plays it in this tab; `seaBattle.state` adds `sank` and `dragging`. Sea harness: ghost mid-drag, R
  turns it, the drop lands on the ghost, a tap turns the picked ship, the end's moment before the card.
  SB2 part 2 (three or more): the shooter's page sends its live aim `aim {target, cell|null}` (a mouse over their sea,
  a phone's first tap, a chip pick; at most one per 150 ms, only on change: `queueAim`). The server (`Sea.aim`) passes
  it as `aim {by, target, cell}` to every other connection that said hello, only from the seat whose turn it is, at a
  fleet afloat that isn't its own; never stored or saved, its own budget (`RateLimiter(10, 8)`, extra ones dropped
  silently), no error answers. On someone else's turn the page follows the shooter (`following()`, `follow`): the big
  box shows the sea they aim at (else the sea they last shot at), their pointer pulses on that cell (`.peer-aim`, on my
  own sea when they aim at me), the status says "Lee aims at Max's sea" / "Lee aims at you!"; aimed at me, my own sea
  is the big box (`.sea.following` swaps the columns). A chip picked by hand wins until the turn changes; my own turn
  brings back my last target (`myTarget`). Lab `seaBattle.state` adds `following`, `follow`, `peerAim`. Tests: unit
  (`aim` parsing), e2e `sea-many.mjs` (relayed to players and the watcher, not to the shooter; out of turn / own sea
  dropped), sea harness (Kim's hover reaches the sockets; Lee's aim at Kim and at Max on Kim's page).
  SB2 part 3, ship themes: `games/sea-ships.ts` draws every ship as our own SVG (`shipSvg(theme, len)`, lying left to
  right, one cell = 100 units; themes `navy` (default), `pirate`, `toys`, and since GP1 (22 Nov 2026) `viking` (shields, striped sail, dragon head) and `snacks` (banana, watermelon slice, hot dog, long sandwich); previews and their renderer in
  `docs/internal/design/games/sea-ships/`; the head's picker shows all five; on a phone, or where the head (as wide as the board) is under about 340 px, the avatar and "Ships" label give way). GP1 also made the bot offer one "Play vs bot" button (`.sea-bot-level`, level 2; Stub's name and ✕ once seated), as in the Classics. Each sea's grid has a `.sea-fleet` layer under the cells (rows `z-index 1`):
  one `.sea-ship` per known ship (mine, a watcher's or the end's `ships`, every sunk ship), placed by `--r` / `--c` /
  `--len` over the grid's 4 px padding, a ship running down is the same drawing turned (`container-type: size`,
  `100cqh` wide); ship cells stay see-through so hits, the sunk cross, the ghost and the picked outline show on the
  drawing; `.picked`, `.lifting`, `.sunk` (dimmed), `.sinking`, `.faint` (Lab reveal) on the ship. The theme is this
  tab's own (`sea:theme` in storage, nothing sent): while I place, my sea's head shows the picker (`.sea-themes`, three
  small boats, `aria-pressed`) instead of the ships-left pips. Lab `sea.theme` (next theme); `seaBattle.state` adds
  `theme`, `shipsDrawn`. Sea harness: five drawn ships in Navy, Pirates redraws and is remembered.
  GFIT1: the root carries `data-fill`; in the video's place the side column is `var(--game-side)` and, in battle, the
  sea in play takes two thirds of the width (the full height), the other sea one third (swapped while `.following`). GL1 (owner, 27 Nov 2026): in battle (not watching or following, a box at least 440 px tall) `.sea-seas` is `display: contents`: the sea I aim at takes the full height on the left (its column as wide as the square, both columns centred) and the side column is one vertically centred group: the bar, my sea (`--game-side` wide), Stub's line and the buttons. Nobody watching, its "👁 0" pill hides there. A small sea (≤ 300 px, its own size container) has slimmer marks and face; "My sea" ends with "…" instead of running over them. Backgammon's seat line ("0/15 home · Pips 167") wraps at word breaks in a box at least 440 px tall (was cut with "…"). GL2 (positioning pass): in the video's place (a box at least 440 px tall) a seat with a count (reversi's discs, chess / dama captures, backgammon's home / pips) is a two-row grid: the name on top, the count under it (two lines at most), the piece, avatar and wins beside both (`classics.css`); "Robin (you)" was cut to "Robin (yo…" beside reversi's count. Draw & Guess's guess box has an arrow send button (`.draw-send`, "Send" as its title and label, as the room chat) and the shorter hint "Only guessers see this…"; Five Frames' row numbers and streak are 14 px off phones (a window scaled by ≈ 0.985 took 13 px to 12.8). The games sweep has 1440 × 900 (`wide`) and 2560 × 1440 (`qhd`) sizes, run when named.
  **FW2 levels:** `packages/shared/src/games/five-frames.ts` `LEVELS` (`easy` / `medium` default / `hard` / `mixed`),
  `levelWords(words, bands, level)` (bands 1 / 1–2 / 2–3 / all; missing bands = all), `levelAnswer` (each level its own
  salt, Medium 0), `categoryAnswer(…, level, bands)`; the word modules carry `BANDS` (one digit per answer) and
  `CATEGORY_BANDS` (scripts/words/build-words.py `BAND_SEEN`). The solo game keeps `save.level` and the other levels'
  games in `save.lv` (`en:easy`, `en:countries:hard`; Medium daily stays in `games`, Mixed categories in `cats`); its
  level select `.ff-level` sits beside the category select; the share line names a level other than Medium. The Duel's
  `settings` take `level` (state `level`, the tag shows it); the table's day word is the solo game's word at that level.
  Both "?" guides end with "Which words count". Lab `fiveFrames.level` (arg a level) switches it and reports the word count and today's answer.
  **FW4 categories and word sources (22 Nov 2026, the owner's pick):** `CATEGORY_IDS` gained `body`, `clothes`,
  `plants` (only ever appended: a category's shuffle uses its place); lists `scripts/words/<lang>-cat-<id>.txt`, English
  picked by us from Open English WordNet candidates (CC BY 4.0, credited in `third-party-notices.txt`), Turkish from
  Wikidata's Turkish labels (CC0) checked against Zemberek; ≥ 21 words each, none shared with another category
  (`words.test.ts` "Five Frames categories (FW4)"); names in the chunk's `TEXT` (🫀 Body / Vücut, 👕 Clothes / Giysiler,
  🌱 Plants / Bitkiler). English stopped using FrequencyWords (CC BY-SA): what shipped is frozen in
  `en-answers-v2.txt` (answer + band), `en-guesses-v2.txt`, `en-catbands-v2.txt` (so no day's word moved: answers,
  bands and the first seven categories are byte-identical), and SCOWL's size levels decide anything new
  (`GUESS_SIZE` 60, `CATEGORY_SIZE` 70, `BAND_SIZE` 20 / 35; country and city names only count inside their category).
  Turkish keeps the subtitle filter (no permissive Turkish frequency list). `python3 scripts/words/build-words.py
  --check` stays the CI guard. Lab `fiveFrames.category` takes the new ids too.
  **GC1 word trim (22 Nov 2026):** `words/retired.ts` (`RETIRED["<lang>:daily" | "<lang>:<category>"]`, `RETIRED_FROM_DAY` 25)
  names obscure, odd and crude answers (EN 140 daily + 7 cities, TR 41 daily + 11 in categories); the words stay in
  the lists and stay allowed guesses. `answerFor(…, retired)`: from day 25 a list with retired words plays a fresh walk
  over the rest (`RETIRED_SALT`), days 1–24 keep drawing from the whole list, so no past day moves; `levelAnswer` /
  `categoryAnswer` pass `retiredWords(lang, list)`; the Duel's practice words skip them too. `retired.ts` is frozen from
  day 25 on (a later trim needs a second trim day). Test `five-frames.test.ts` "Five Frames answer trim (GC1)" (a
  fingerprint of days 1–24 from before the change; 400 days from 25 without a retired word; categories keep ≥ 21).
  Lab `fiveFrames.day` (arg 3 = 25 Nov) shows a day after the trim. Review: `docs/internal/design/games/five-frames-word-trim.md`.
  **QZ10 everyday words (28 Nov 2026, owner: Normal gave absurd words):** `words/uncommon.ts` (`UNCOMMON[lang]`,
  `COMMON_FROM_DAY` 30) names band 1–2 answers that are real but not everyday (EN 330, TR 252; read word by word).
  From day 30, Easy and Medium (the default, so the daily word) walk only `playableWords` (level words minus retired
  minus uncommon) as a fresh walk (`COMMON_SALT`); days 1–29 and Hard / Mixed are unchanged; the words stay allowed
  guesses and Hard answers. The Duel's practice words use `playableWords`; Lab `fiveFrames.level` counts them. Frozen
  from day 30 like `retired.ts`. Test "Five Frames everyday words (QZ10)": fingerprint of days 1–29, 400 days at Easy /
  Medium without an uncommon word, Hard / Mixed equal to the old walk.
  **⚔️ Five Frames Duel (card FFDUEL, `docs/internal/design/games/five-frames-duel.md`):** room kind `duel`, its own
  object `Duel` (`apps/server/src/duel.ts`, binding `DUELS`, migration `v14`, `/api/duel/:id/ws`) on the Sea pattern:
  the word and every guess live only there; each connection's `view` carries my own words, everyone's marks (`score`),
  `solved` / `out`; the word (`answer`) and all words only once the game is over. Rules and protocol in
  `packages/shared/src/games/duel.ts` (`duelGuess` = the solo game's `guess` checks, `duelOutcome`: the first to solve
  wins, both used up = draw; `practiceWord`; FW2 `duelPlace`: a solver's place in the finishing order, sent as `place` on their seat so the page never counts solvers); FW2 time and points: the lobby's `settings` carries `time` (`DUEL_TIMES` 0 / 60 / 120 / 180 / 300 s, 180 by default); `start` sets `endsAt`, `scheduleAlarm` includes it and `alarm` (or a guess that comes after it, answered `error` `time`) calls `timeUp` → `duelTimeUp` (every board not done gets `timeUp`, the first solver wins, else a draw); `state.left` is the milliseconds left while a game runs (the page counts it down, `.duel-clock`). `finish` gives `duelPoints` (7 → 1 by the guess it took, `FIRST_BONUS` 3 to the first finder) as each seat's `gained` and adds it to its `points` (the bar shows points; best of three still counts matches). In the video's place the Duel's root carries `data-fill` (GFIT1: laid out at the box itself) and my tickets share the full height (rows ≤ 64 px, cells 26–58 px) and three to six others are one-line strips; GL1 (owner, 27 Nov 2026): in a wide box at least 440 px tall (not an upright tablet's short one) and not watching, `.duel-main` is `display: contents`, my tickets stand alone on the left (their frame hugs the rows, which grow with a big box up to 92 px) and the score line, the others' marks (three to six: strips three a row), the referee, the buttons and the letters are one group in the right column (≤ 620 px), vertically centred; the result card covers that column under the score line; games-sweep `duelOver` (Lab `duel.win`) shoots the end; below the wide layout (a sideways tablet) and on a phone `.duel-main` centres the tickets and marks in its height; the lobby's settings after the word language are selects (two a row under 520 px). Lab `duel.timeup` ends the time at once (lab server only). the word lists moved to `packages/shared/src/games/words/` (the server
  unpacks them with `decodeWords`). Phases `wait` (both press Ready; a seated player picks EN / TR, which resets Ready)
  → `play` → `over` ("Play again" = ready; both = the next game). The table's first game is the day's word (`daily` =
  day number, `answerFor` on the server's UTC day), every next one a practice word (secure random, never the day's).
  A guess after the game was decided gets `error over` (two winning guesses at once: the first processed wins).
  `sit` only between games (a free or away seat). The page `games/duel.ts` + `duel.css` (lazy chunk, own `TEXT`,
  reuses `five-frames.css`; `.ff.duel`, `data-table` = the table id): my tickets left, the other's marks right (watchers:
  both, GMP: with their letters live, `duelWordsVisible` in the shared rules; players get letters only at the end; on a
  phone a watcher sees both boards whole); lab `duel.state` (phase, seat, players, watchers, `boardsWithLetters`); on a phone their marks are a strip (one column per guess); the alphabetical tray while playing; the keyboard
  types only while the board has the focus. GPRO: while the table waits, a lobby card (`.duel-lobby`: title, rules,
  faces, EN / TR chips; Glowbeam's line and Ready move into it) like the other tables' lobbies. Lab commands `duel.answer`, `duel.win`, `duel.match`, `duel.silent` (`lab` op `answer`,
  local lab server only). Tests: unit `duel.test.ts`, e2e `duel.mjs` (no message carries the word or the other's
  letters before the end, reconnect, a simultaneous finish, rematch = practice, a draw), `games-sweep` `duel` /
  `duelPlay` (Sam joins as a socket), `games-pair` `duel` (reload, network drop; GMP: Robin watches Sea Battle and the Duel on a 360×640 phone; in CI).
  NG1 (0.9.97.103): own cover (`art/covers/duel.svg`); two lobby choices, message `settings` (`bestOf` 1 | 3, `hard`),
  only between matches, resets Ready (mid-match `error in_progress`). Best of three (`matchOver`, `matchWinner`;
  saved `matchWins`, `matchGames`): game 1 is the day's word, the next ones practice words; the bar shows "Game n of 3 ·
  a–b" and "Play again" reads "Next game" until someone has two wins or three games are played; a seat's `wins` counts
  matches. Hard mode (`hardModeMiss`): every ✓ letter stays in place and every ✓ / • letter is used again (counted),
  checked against all my earlier guesses; a miss is `error hard` with `letter` (+ `at`) and costs nothing; the tag and
  the result card say "Hard mode". View fields `bestOf`, `hard`, `match`. Lab command `duel.match` (best of three, hard
  on). Tests: `duel.test.ts` (hard mode EN + TR, match end), `duel.mjs` second table (settings, refusal mid-match, hard
  refusal names letter and place, a full match with a solver that keeps to the marks, a new match at 0–0).
  GMP b (2–6 players): `DUEL_MAX_SEATS = 6`; extra people sit with `sit` between games (a new seat un-readies
  everyone; the race starts when ≥ 2 sit and all are ready). Two players keep the old rule; with three or more
  (`duelOutcome(boards, answer, by, solved)`) the race goes on until every board is done, the first to solve wins
  ('draw' when nobody did); `solved` keeps the finish order and `duelRanks` the places (non-solvers share the place
  after the last solver), sent as `ranks` once over; `matchWinner` = the one seat with the most wins. The page: the
  others' boards as a grid of minis (80 px for a player, 124 px for a watcher), a phone player's chips in 3 columns
  with the tray hidden in play, lobby faces wrap from three, the result card lists the places (`.duel-places`). Lab
  `duel.state` adds `seats` and `ranks`. Tests: `duel.test.ts` (a 3-player race and places, six with no solver, an empty
  seat), e2e `duel-many.mjs` (3 players: no letter or answer leak, the race goes on after the first solve, places; 6:
  a seventh gets `full`, six used-up boards = a draw), `games-sweep` `duelSix`.
  **Draw & Guess (0.9.72):** separate object `Draw` (`apps/server/src/draw.ts`, binding `DRAWS`, migration `v3`,
  `/api/draw/:id/ws`), protocol and pure rules in `packages/shared/src/games/draw.ts` (guess matching: lower case +
  Turkish letters optional, 1 letter off = "close"; hint letters at 40/60/80% of the round; scoring in `games/scoring.ts`, DG3 below), words `draw-words.ts` (P10: categories a language, `DRAW_CATEGORIES` / `DRAW_WORD_SETS`, the host picks one or all (`settings.topic`); DG4 below; TR/EN, room language from the first arrival; tools: pen, 🧽 eraser, fill, undo, redo `{t:'redo'}` (the server keeps the last 20 undone actions until a new stroke; Ctrl+Y)). 2–8 players
  (persistent `cid`), round: lobby → choose (15 s, words only to the drawer) → draw (80 s) → reveal (6 s) → next.
  Timers via storage alarm, and since 0.9.93.2 any message (the page pings every 15 s, and once the time is up) moves
  an overdue phase on (`overdue` / `advance`; Quiz the same): live alarms ran > 25 s late right after a deploy. The drawing only in memory (1000×750 grid, 50 ms chunks, latecomers get `strokes`).
  Guessers/drawer chat privately with `secret`. Piece `games/draw.ts`. Test: `scripts/e2e/draw.mjs`. Ctrl+Z / Ctrl+Y
  send one undo / redo per press, never per key-repeat (KEYREP, 0.9.97.94), and never while the focus is in a text box
  (`isTextBox`, ui/keys.ts; security review 5 R5-6: the chat box's own undo was blocked and the drawing undone).
  **DG2 layout (21 Nov 2026):** Draw's own styles are `games/draw.css` (its chunk), scoped to `.dg-page` (Draw's page
  only; Quiz shares the `draw-*` classes and keeps room.css / lobby.css). A computer (the video's place and the free
  window): `.draw-left` is a grid `tools | top, bar, canvas`; the canvas sits in `.draw-canvas-cell`, a size container
  (`dgcanvas`), as the biggest 4 : 3 that fits (`min(100cqw, 100cqh * 4 / 3)`), at the cell's top (GL1: right under the word and time bar, level with the tools; the height left over goes below); the drawer's tools are a 104 px column
  beside it (icons only, 4 × 5 colours of 24 px); a running game carries `data-fill` (GFIT1: laid out at the video's
  place itself) and the side column is `var(--game-side)` (players compact, two columns from five players without
  avatars / badges; the chat takes the rest at 15 px). The lobby and podium drop `data-fill` (a filled card stood small)
  and keep the catalog's design scale; Draw's `wide` is 820 × 500 (was 440: an empty band). The reveal's results are wrapping chips in an overlay that can never
  overflow (`.draw-gains` shrinks and clips): an overflowing `.draw-overlay` (stage.ts `FIT_INSIDE`) made `refit` divide
  the scale by the overflow four times, the "results shrink the game to ~10 %" bug. A phone's Games tab: players a grid
  whose columns follow the width (a score or ✅ never adds a row), five+ results without faces or the big word, the
  guesses ≥ 44 px. Test Lab `draw.reveal8` (eight made-up players' results for one reveal's time, this screen only);
  harness `draw-layout` (3 players: page + two `GameSocket` guests; 1366, 1920, iPhone; CI `games-more`).
  **DG4 themes and target score (23 Nov 2026; note `docs/internal/design/games/draw-themes.md`):** 13 themes
  (`draw-themes.ts` `DRAW_CATEGORIES`, a module of its own so the page's chunk never carries the word lists; `kids`
  added) with EN and TR words, combined in `draw-words.ts` (`mix` = all themes without duplicates). **GC2d (23 Nov
  2026):** the two separate lists became one list of pairs, `draw-pairs.ts` `DRAW_PAIRS[theme]` = `[en, tr]` naming
  the same concept (185–215 a theme, 2,600+ pairs), so mixed-language friends draw the same things; `draw-words.ts`
  derives `DRAW_WORD_SETS` from it. A side is null only for a word with no everyday name in the other language (12
  Turkish dishes such as lahmacun, 6 English foods such as burrito); `draw.test.ts` "GC2d" reports them (console) and
  allows at most a tenth of a theme and 30 in all. A new word goes in as a pair. **GC2e (23 Nov 2026, Planner's pick):** a right
  guess in the other language counts: the server matches with `isCorrectEither` (draw-words.ts: the room's language
  or any `drawPartners(word, lang)`, plain letters as before), for the "correct" and for the insiders' secret check;
  `isClose` stays in the room's language. Test Lab `draw.guessOther` (local lab server: `{t:'lab', op:'guessOther'}`
  makes me guess the current word's partner); `draw.test.ts` "GC2e"; e2e `draw.mjs` (the English game's second turn
  is guessed in Turkish). The hint (`#draw-hint`) keeps one line: `fitHint` shrinks its font to fit (≥ 11 px, refit when
  the row's width changes); only a hint still too long gets `.wraps` (GC2d's longer phrases, up to 20 letters, wrapped
  the "_ _ _" hint and shrank the canvas between drawing and the reveal: `draw-layout` on CI). The server picks with `pickDrawWords` (shared, tested): the
  three offered words go into `recent` too (`RECENT_WORDS` 90), so an unpicked word is not offered again soon. How the
  game ends: `settings.target` / `state.target` ∈ `DRAW_TARGETS` (0 = after the rounds, the default; 500 / 1000 / 1500 /
  2000). With a target the turns go round without the rounds limit, and `nextRound` asks `drawTargetEnd` at every turn's
  end: someone ≥ target → `over` with `state.end = 'target'`; `DRAW_TARGET_MAX_TURNS` (40) turns → `'turns'`; by rounds
  → `'rounds'`. Optional fields only (no protocol bump). The page: lobby rows Theme (drop-down) and Game ends (one drop-down:
  after 1 / 2 / 3 rounds or first to N; the old Rounds row is in it, a fourth row made the phone's lobby too small); the head shows the turn and, under it, a picked theme (not Mixed) and "first to N" (`.draw-theme`, at most 8.5em so the hint keeps its room); the
  drawer's word pick names the theme; the result card's line starts with how it ended (`draw.endedTarget` /
  `draw.endedTurns`). The host's picks are remembered in this browser (`draw:picks`) and sent once when the same
  browser is the host of a new table's lobby (`restorePicks`). Test Lab `draw.theme <id>`, `draw.target <n>` (host, in
  the lobby). Tests: `draw.test.ts` (lists ≥ 150 per theme and language, no duplicates, letters only, ≤ 20 characters;
  pick; target end; settings parse), `scripts/e2e/draw.mjs` (kids + first to 500 ends past one round each).
  **DG3 scoring (23 Nov 2026, after skribbl.io's model; rule and numbers: `docs/internal/design/games/draw-scoring.md`):**
  a guesser gets `drawGuessPoints` (200 × time 0.3–1 × order 0.8^(rank−1) × tries, ≥ 10, at once); each correct guess
  also credits the drawer `drawerCredit` (60 + 60 × the time share left; kept in `Saved.credits`, reset each round); at
  `endRound` the drawer gets `drawerPoints` = the sum + `DRAW_ALL_BONUS` 80 when every possible guesser (online
  non-drawers + those who guessed and left) got it. Nobody guessed → 0. No protocol change (`gained` per player as
  before). The reveal shows the drawer on a line of their own (`.draw-drawer-gain`, `draw.drawerGot`) above the guessers'
  chips. Tests: `scoring.test.ts` (the drawer beats every guess with 4 players at any speed, ≥ the guesser with 2), e2e
  `draw.mjs` (drawer between 3×60+80 and 3×120+80 and above the first guess), harness `draw-layout` (the drawer's line
  shows whole); Test Lab `draw.scoring` writes example rounds (2 / 4 / 8 players) into the table's chat.
  **Quiz (0.9.74):** object `Quiz` (`apps/server/src/quiz.ts`, binding `QUIZZES`, migration `v4`, `/api/quiz/:id/ws`),
  `packages/shared/src/games/quiz.ts` + `quiz-questions.ts` + `quiz-questions-2.ts` (P9: 1175 questions, the second bank with a difficulty `d` 1–3; a game goes from easy to hard; the browser keeps the last 600 question ids it saw (`quiz:seen`) and sends them as a base64 bitmap in its hello (`encodeSeen`), the table avoids them and its own recent ones; the stars show the difficulty) (general knowledge, TR/EN, no film/series names; options
  shuffled every game). 2–8 players, 10 questions × 15 s, correct = 100–200 points (faster = more), reveal when everyone
  answered or time is up (4 s: correct option + who chose what), podium at the end; the correct option is not sent
  before the reveal. Piece `games/quiz.ts`: a question's nodes are built once (`buildQuestion`) and later states only
  patch them; an option answers on `pointerdown` (keys and screen readers come as a click; `answer` counts once), so a
  state arriving mid-press no longer swallows the answer (QZ2, 16 Nov 2026; harness `quiz-click`).
  **QZ2 questions (16 Nov 2026):** `quiz-questions-3.ts` (`QUIZ_BANK_3`, 587 more (1762 in all), written by subagents and fact-checked
  line by line) adds the categories `language`, `body`, `world` and typed-answer entries (`typed`, `a` = accepted answers,
  the first shown at the reveal; no options, `QUIZ_TYPED_MS` 20 s). An answer is `{t:'answer', n, text}`: `parseQuizMessage`
  runs `cleanText` and caps it at `QUIZ_TYPED_MAX` (40); the server checks it with `matchTyped` (`foldAnswer`: case, accents,
  ı / İ, punctuation, a leading "the" ignored, a number's minus kept; one typo (Damerau) on non-numeric answers of 5+ letters)
  and keeps it as `said`, sent only in the reveal with the right `answer` (a player's `pick` there is 0 right / 1 wrong).
  Points × `quizLevelBonus` (easy 1, medium 1.2, hard 1.5; typed × 1.3). `QUIZ_PROTOCOL_VERSION` 3. Test Lab
  `quiz.typed` (lab op `typed`: the next game asks only typed questions; local lab server). e2e `quiz.mjs` typed part.
  **QZ2 jokers and tournament (16 Nov 2026):** jokers `QUIZ_JOKERS` (`{t:'joker', n, kind}`, no kind = 50:50), each kind
  once a game and one per question (`used`, `jokerAt`); the texts are the chunk's own (`tq`): 50:50 (typed: `typedHint`, first letter + a dot per letter),
  Double (×2 if right) and Second chance (`armed[key].tried`: a first wrong answer is kept aside, only that player gets
  `{t:'again', n, wrong?}`, the second try scores half; time up = the first answer stands). Tournament (`mode`, `laps`
  1 / 2): `pickers` = the players at the start, `rounds` = players × laps; phase `pick` (`quizOffer`: 3 categories,
  `QUIZ_PICK_MS` 10 s, time up or the picker away = a random one), then `QUIZ_ROUND_QUESTIONS` (3) questions; question
  numbers run on across rounds (`base()` / `qn()`, so a joker or a 50:50 on one round's question 1 never matches
  another's); `roundWinners` (best round score, all tied, nobody at 0) add a win; the state's `round`, `rounds`,
  `picker`, `offer`, `roundWin`, a player's `wins` / `round`; standings `tournamentOrder` (wins, then points; the podium
  shows `label` "🏆 wins · points", `ui.ts` `podium`). Client: the three jokers are icon buttons in the top bar (full
  name as aria-label), the pick view is built once per round. Test Lab `quiz.tournament` (the host starts a one-lap
  tournament; the 🤖 friend picks on its turn). e2e `quiz-tournament.mjs` (3 players, no lab powers). Test:
  `scripts/e2e/quiz.mjs`. Plan for more games:
  `docs/internal/oyun-fikirleri.md`.
  **QZ4 levels, kinds and topics (19 Nov 2026):** the fourth bank `quiz-questions-4.ts` (`QUIZ_BANK_4`, one file per
  category in `quiz-bank-4/`, written by subagents to a spec, checked for shape and duplicates) brings the bank to about
  3× its QZ2 size, adds the categories `music`, `myths`, `inventions`, `puzzles` (TR / EN names in `i18n.ts` /
  `i18n-tr.ts`, `quiz.cat.*`) and the kinds `k`: `first` (which came first / bigger, two options, shuffled), `odd`
  (odd one out), `year` (four years); true / false and typed as before. Every entry has a level `d`: the first bank's
  come from `QUIZ_LEVELS_1` (one digit per entry). The host's `level` (`QUIZ_LEVELS`: `mix` default, `easy`, `medium`,
  `hard`; `{t:'settings', level}`, saved as `Saved.level`) filters `quizPool` / `pickQuestions` / `quizOffer` (a level
  short of questions tops up from the topic's others); a picked question carries `level`, sent as the state's `lv`
  (the stars beside the topic), so the client no longer imports the bank. `SEEN_CHARS` 1200 (7200 ids) and the
  message cap 1600 for the bigger seen bitmap. Optional fields only: `QUIZ_PROTOCOL_VERSION` stays 3. Lobby: a
  "Level" select under the topic / length rows (both modes). Test Lab `quiz.level` (the host's level moves on). Tests:
  `quiz.test.ts` (every entry has a level, a topic, both languages for ≥ 97 %; every topic × level ≥ 15 per language),
  e2e `quiz.mjs` (a Hard game asks `lv` 3).
  **QZ3 ×2 after answering (19 Nov 2026, the owner's rule):** Double can be played after answering, until the reveal
  ("double points for this one"): the server's `joker` case lets `double` through when the player already answered and
  sets that answer's `gained` with `doubledAfter` (right ×2, wrong stays 0). Played before answering it still doubles a
  right answer, but `quizPoints(…, rankBonus = false)` drops the first-answer bonus. When everyone answered and someone
  could still press ×2, the reveal waits `QUIZ_DOUBLE_GRACE_MS` (2.5 s) instead of coming at once. Client: ×2 stays
  enabled after my answer and glows (`.quiz-joker.ready`, `room.css`); its tooltip and How to play card 2
  say when to press it (the lobby's rules line stays short so the small phone's lobby fits at 13 px). Test Lab `quiz.joker.double`. Tests: `quiz.test.ts` / `scoring.test.ts`, e2e `quiz.mjs`
  QZ3 block (×2 after a right answer doubles, after a wrong one 0, once a game).
  **QZ5 closest guesses and the finale (21 Nov 2026, the owner's rules):** true / false (`tf`) and typed-word entries
  are retired (`isRetired`; their ids stay, so browsers' seen lists keep meaning the same questions) and never asked;
  the fifth bank `quiz-questions-5.ts` (`QUIZ_BANK_5`, files in `quiz-bank-5/`) rewrites the good true / false ones as
  four-option questions, adds closest-guess entries (`k: 'guess'`, a number `n`, the same in both languages) for every
  category, and the categories `screen` (film and TV, never a title), `games`, `travel` (`quiz.cat.*`). An old typed
  question whose first accepted answer is the same plain number in both languages counts as a guess (`guessValue`).
  `quizPool(…, kind)` keeps `choice` and `guess` apart; `pickQuestions(…, guesses)` puts `quizGuessCount(count)` (5 → 1,
  10 → 2, 15 → 3) guesses spread out, the last one closing the game (a topic or level short of guesses tops up from the
  topic's other levels, then from every topic). A guess question: no options, `QUIZ_GUESS_MS` 20 s, the state's
  `guess: true`; the answer is `{t:'answer', n, num}` (finite, ≤ `QUIZ_GUESS_MAX`, two decimals; the browser reads what
  people type with `parseGuess`: "1 440", "1.440", "3,14"); no joker, no option pick, no speed or first-answer bonus, no
  streak change. At the reveal `guessPoints` gives places (1 + how many were strictly closer: a tie shares the better
  place) and `QUIZ_GUESS_POINTS` 200 / 100 / 50 to the first `min(3, players − 1)` places (2 players 200 / 0, 3 players
  200 / 100 / 0; players = those online plus those who guessed); the reveal sends `value` and each player's `guess`,
  with `rank` = place. Tournament: `rounds` = players × laps + 1, the last round (`Saved.finale`) is the finale: no pick,
  `QUIZ_FINALE_QUESTIONS` (5) guesses from every topic; it is a round like the others (its best scorer gets a round win)
  and its points add up; the state says `finale: true` and no `picker`; `total` = topic rounds × 3 + 5. Saved tables
  from before QZ5 have no `finale` and end as before. `QUIZ_PROTOCOL_VERSION` 4 (text answers gone). Client: the number
  field reuses `.quiz-type` (`inputmode="decimal"`), "🎯 Closest guess wins" above the question (in the finale
  "🏁 Finale: closest wins 200 / 100 / 50", the ladder this table's player count pays; numbers under 10 000 ungrouped), the reveal lists the
  guesses by place (`.quiz-said`; GP1, 22 Nov 2026: `.quiz-said.quiz-gr`, a grid with subgrid rows: "Right answer" big on top (`.quiz-gr-answer`), column names Guess / Off by / Points (`.quiz-gr-head`), one `.quiz-gr-row` per player (name, guess, how far off or "Exact!", points; the winner `.right` with 🎯, mine `.me`); the number field hides in the reveal so the table fits; one number format per table (separators from 1000 up only when a number reaches 10 000); five players or more get tighter rows and a smaller question (`.quiz-gr.many`) so eight fit; harness `quiz-guess` at 1366 EN and a phone TR, 3 and 8 players), the head says "🏁 Finale · i/5", the joker row is off on a guess; Stub cheers an exact
  hit. Test Lab `quiz.guess` (lab op `guess`: the next classic game asks only guesses) and `quiz.finale` (lab op `finale`:
  the next tournament plays only its finale), local lab server only. Tests: `quiz.test.ts` (no true / false or typed
  in any pool or game, the ladder, ties, `parseGuess`, placement), e2e `quiz.mjs` (the 5th of 5 is a guess; lab part:
  200 / 0, hidden until the reveal, jokers and picks refused) and `quiz-tournament.mjs` (the finale: 200 / 100 / 0 five
  times, a round win, +1000 / +500 / 0).
  **QZ6 equal points, closest-only guesses, balance, winner rule (22 Nov 2026, the owner's rules):** `quizLevelBonus`
  is gone: every option question is worth the same (`quizPoints` only), whatever its level; the host still picks a
  level, but the state no longer sends `lv` and the topic chip shows no stars. `guessPoints(guesses, value, order)`:
  only the closest guess scores; equally close guesses (distance rounded to two decimals) are ranked by answer order
  (the server stores `at` on a guess answer): `QUIZ_GUESS_POINTS` 200 / 150 / 100 / 50 (4th and later 50), the rest 0;
  `rank` = 1… among the closest by speed, the others 1 + how many were strictly closer. The same in a classic game and
  the finale. Client: "🎯 Closest! +200" or "🎯 Tied for closest · #2 to answer · +150" (`guessWin` / `guessTie`).
  Balance (`quiz-pick.ts`): `questionShape` (`quiz-questions.ts`) reads a question's shape (guess, odd, first, year,
  capital, who, number, where, how, which, meaning, what) from `k` or the English (else Turkish) text; `drawIds` caps
  each named shape at a quarter of the game, draws a third of each level in Mixed, and in Mixed one topic per game at
  most (the guesses come from topics the option questions did not use); `balance` orders them with a short search
  (equal questions tried once, ≤ 4000 steps, ~1 ms) so no named shape and (Mixed) no topic follow themselves and no
  level comes three times in a row, closest to an easy → hard ramp, falling back to the least-clash greedy order. The
  sixth bank `quiz-questions-6.ts` (`QUIZ_BANK_6`) adds where / how / what / which questions, EN + TR. Tournament winner
  (`QUIZ_WIN_BY`: `points` default, `trophies`; `{t:'settings', win}`, `Saved.win`, the state's `win`): the lobby's
  "Winner" row; `tournamentOrder(players, by)` (points then round wins, or round wins then points) orders the
  scoreboard, the result card and the podium (`podiumPoints` / `podium` labels). Optional fields only:
  `QUIZ_PROTOCOL_VERSION` stays 4. 🤖 friends guess 100 / 500 / 1000 / 2000 (ties happen). Test Lab
  `quiz.guessPoints` (in a guess reveal: checks the points against the rule) and `quiz.winBy` (switches the rule).
  Tests: `quiz.test.ts` (2, 3, 4 and 8 players with ties, decimals, shapes, no shape / topic repeats in 400 games,
  no three levels in a row, the winner orders), e2e `quiz.mjs` (no `lv`, a hard right answer ≤ 200) and
  `quiz-tournament.mjs` (default `points`, only the host sets trophies; finale 200 / 0 / 0, an exact tie 200 / 150, a
  three-way distance tie 200 / 150 / 100; +900 / +300 / +200). Sources for more questions: `docs/internal/research/quiz-sources.md`.
  **QZ10 style families and the medium-heavy mix (28 Nov 2026, owner: three "population of …" in one game):**
  `questionStyle` (`quiz-questions.ts`, `QUIZ_STYLES`) tags every question, option and closest guess alike, from `k`
  or the English (else Turkish) text: odd, first, born, founded (founded / discovered / invented / built …), year,
  population, height, length, area, distance, capital, maker (who wrote / painted / invented …), who, country, place,
  count, meaning, how, most (the largest / longest …) and `other` (plain what / which, about half the bank).
  `styleFamily` groups near-repeats (owner: "when was A born / B born / C born / D discovered" back to back): born,
  founded and year are `when`, maker and who `person`, capital, country and place `where`; the caps and "not twice in
  a row" below count families. Nothing is stored: ids and the bank are unchanged. `pickQuestions(…, before)` takes the ids this game already asked (the server's
  `Saved.played`, reset at `start`, grown by `choose`), so a tournament's rounds and finale count as one game. Caps:
  a named style at most `styleCap(total)` times in the game (1 up to 5 questions, 2 up to 20, then a tenth) and
  `styleCap(count)` in one pick (a round of three: three different styles; the finale: five different guess styles);
  `other` at most half a pick. Guesses are drawn first, then option questions, sharing the style and topic tallies.
  Levels in Mixed: `levelPlan(count, beforeLevels)` gives `[easy, medium, hard]` so the whole game comes to
  `QUIZ_MIX` (round(20 %) easy, round(20 %) hard, the rest medium; 10 → 2 / 6 / 2); guesses take medium first. `order`
  (was `balance`) lays out choices and guesses together, the guesses on their fixed places, with the previous round's
  last question as the start: no named style twice in a row (two `other` only when nothing else fits), in Mixed no
  topic twice in a row, no three easy or three hard in a row (medium may run), closest to the easy → hard ramp; a
  search that finds no clean order tries again letting two `other` ones meet, before the least-clash greedy order. Test
  Lab `quiz.plan` (local lab server: `{t:'lab', op:'plan'}` → `{t:'plan', lines}`, `questionPlan`): one line per
  question so far, "n. level · style · kind · topic". Tests: `quiz.test.ts` QZ10 (600 seeded classic games and 120
  whole tournaments: no family repeat, caps, level counts (exact in Classic, ±1 in a long tournament), no topic repeat;
  the style reader). The caps give way only when nothing else fits (about 1 tournament in 400 goes one over).
  **GC2b Turkish terms (23 Nov 2026, owner: "klasik dörtlü bağlama" read like the instrument):** questions stay
  Turkish; a term that is ambiguous or best known by its English name gets the English in parentheses ("Dört Taş
  (Connect 4)", "Tarayıcı (scanner)", "yeşil perde (green screen)"); a gloss on a term the question asks for goes on
  all four options (never only the right one). Sweep of the games, tech and screen banks + a grep of the rest: 21
  questions, two mistranslations fixed ("Kabuk bağlar", "Anahtarlar"). `quiz.test.ts` "GC2b" holds the risky terms
  and the gloss each needs (a new risky term goes into its table).
  **WD1 questions from Wikidata (22 Nov 2026, the owner's pick):** `scripts/quiz-import/` builds the seventh bank
  (`quiz-questions-7.ts`, one file per family in `quiz-bank-7/`) from Wikidata facts (CC0; credited in
  `third-party-notices.txt`). Steps: `queries/*.rq` (one SPARQL query per family; `#BATCH countries` runs one per 15
  countries) → `NODE_USE_ENV_PROXY=1 node scripts/quiz-import/fetch.mjs [family]` (needs `query.wikidata.org`; writes
  the checked-in snapshot `data/*.json`; without arguments only missing families, `REFETCH=1` all) →
  `node --experimental-strip-types scripts/quiz-import/build.mjs` (offline, seeded per item: questions, wrong options of
  the same type, same continent and similar fame, levels by fame thirds; checks: duplicates against the earlier banks,
  the answer not in the question, no two readings alike, length, a UN-member and disputed-territory blocklist
  (`CONTESTED`, `DISPUTED_SIZE`), counts not projections (populations ≤ 2024), caps per family and per answer;
  writes `.cache/quiz-import/` and `review.md`) → a review pass reads `review.md` and adds turned-down ids with a
  reason to `review-rejects.json` → `node scripts/quiz-import/emit.mjs` (writes the bank files, one entry a line with
  `// wd:Q…` naming its source). Turkish: Wikidata's Turkish labels without their disambiguation, `trGenitive` for
  the apostrophe suffix (`FRONT` lists names said with a front vowel: Nepal'in). Families: capital, city, currency,
  language, population (guess, millions), area (guess, km²), element (symbol ↔ name, atomic number as a guess),
  mountain (guess, m), river (guess, km). Once released a family file only grows at its end (ids are positions); a
  wrong fact is fixed in place. `SEEN_CHARS` 1800 (10 800 ids) and the hello cap 2200 for the bigger bank (older
  browsers send a shorter bitmap). Test: `quiz.test.ts` "Quiz bank from Wikidata" (bilingual, well formed, a source
  per line).
  **GC1 trim and Psychology (22 Nov 2026):** `quiz-trim.ts` (`QUIZ_TRIM`, 771 `[id, reason, start of the question]`:
  unknowable, silly, useless, duplicate, repetitive, wrong) takes questions out of play without moving ids: `QUIZ_BANK`
  marks them `trimmed` and `isRetired` skips them (pools, offers, the help page's count). To take out more, append a
  line (the start must match the bank's English text, else its Turkish). Topic `psychology` (last in
  `QUIZ_CATEGORIES`, `quiz.cat.psychology`), eighth bank `quiz-questions-8.ts` (210, each line names its OpenStax
  "Psychology 2e" chapter, CC BY 4.0 in `third-party-notices.txt`). Review and the full list:
  `docs/internal/design/games/quiz-content-trim.md`. Test: `quiz.test.ts` "Quiz content trim and Psychology (GC1)".
  **WD2 no giveaways (23 Nov 2026):** `quiz-giveaway.ts` (`givesAway`: the right option shares a name or stem with
  the question, Rwanda / Rwandan, the symbol Ca / Calcium, and no wrong option does; `templateWords` are a family's
  own words, ignored). `build.mjs` picks wrong options of the answer's shape (`shape` in `distractors`), asks a
  currency by its unit alone (`unitOf`: "Franc", "Lira"; spelling kin such as krona / krone never side by side) and
  marks what still gives itself away (`⚠ giveaway` in `review.md`). `emit.mjs` fixes a released family in place: it
  only refreshes option lists of lines whose source and question match, never adds, drops or reorders; a giveaway is
  retired in `quiz-trim.ts`. Design: `docs/internal/design/games/quiz-giveaway.md`. Test: `quiz-giveaway.test.ts`.
  Lab: pick Psychology in the table's topic list (with `quiz.level` for each level); no new hook, the topic list is the scenario.
  **QZ5b: Quiz fills the video's place (21 Nov 2026).** `.quiz-page` carries `data-fill` (quiz.ts, always: the lobby
  and podium keep lobby.css's card, centred in the box). Its own chunk stylesheet `games/quiz.css` (the older `.quiz-*`
  rules stay in room.css / lobby.css): in a question, reveal or topic pick the card (`.quiz-main`) takes the box's whole
  height and what `var(--game-side)` leaves of its width; `.quiz-body` is a size container (`quizbody`), so the question
  and the four answers grow with the card (clamped `cqh` sizes; a box under 480 px steps them down). The side column is
  one compact row per player (eight fit; six or more in a short box drop the faces). A short box (≤ 380 px, an upright
  tablet) tightens the lobby's gaps so it fits at full size. Readability: the topic chip shortens with "…" (never a
  second line), an unavailable joker is a plain grey button at full opacity (was 40 %), the 🏆 round wins are 14 px in
  a gold pill, 🔥 / jokers used 13 px. Test Lab `quiz.fill` (during a game in the video's place: card and column the
  box's full height, else a red line); the games sweep runs it on `quizPlay` (computers and tablets). Five Frames' solo
  legend words are 14 px in a free window (`tabup/tr/word` read 12.8 px at the window's 0.98 scale).
  **QZ7: Quiz on a small phone (23 Nov 2026).** In a phone's Games tab (360 × 640: the game gets ≈ 360 × 450) the
  bank's longest question (151 characters in Turkish) or longest answers made the card plus the players taller than the
  tab, and stage.ts's `refit` shrank the whole game (12.2 px text, 42 px answers). `games/quiz.css` "QZ7": while a game
  runs, `.draw-main` is a column, the card (`.quiz-main`) keeps its full height and the players (`.draw-side`) take
  what is left, at least one row; the list (`#quiz-players.quiz-players`) is compact chips two to a row (four players in
  two short rows) and scrolls only at a full table (a list that grows); a closest-guess reveal whose table lists
  the players' guesses hides it. GL1 (27 Nov 2026): with a few players the card takes the height left (`.quiz-main` `flex: 1 0 auto`, `.quiz-body` centres the question and answers) and the players' panel is as tall as its chips (`flex: 0 1 auto`), shrinking and scrolling at a full table; the answers grow with the tab's height (44–72 px). In a tab under 540 px: question
  16 px, answers 15 px (28 px letters), 4 px gaps, so the reveal's line under the answers still leaves a row of players.
  The lobby after a game gets a smaller winner's face and 4 px gaps there. These selectors carry `.quiz-page.draw-page` (one class more than
  lobby.css's tab rules, which load after quiz.css). The quiz page also carries `data-phase` and `data-kind` (`4`, `2`,
  `guess`) for harnesses. Test Lab `quiz.long` (lab op `long`, local lab server only): the next classic game asks
  `longestQuestions(lang)` (quiz-pick.ts: the longest four-answer question, the four-answer question with the longest
  answers, the longest two-answer one, the longest number question; options in a fixed order) and starts it when I host
  with two online. Games sweep `quizLong` (CI: games-more, `SIZES=small`, EN + TR) measures each question, its reveal,
  the result card and the podium after "Settings and scores": 13 px, 44 px, no scroll, nothing covered, players in sight.
  Test Lab `quiz.toEnd` sends a lab `skip` every 350 ms until the game is over; it stops at the first lobby / over the
  page sees (`endings` counter), so a rematch started before its next step is left alone (it used to skip the new
  game's questions too: quiz-click's rematch check failed now and then in CI). quiz-click checks no skip is sent after
  the end and the rematch stays on question 1.
  **QZ8: Quiz in the video's place on a computer or tablet (23 Nov 2026).** In fill mode (`#game-stage.fill`) the
  question and the answers grow with the card (`cqh`); the longest questions (TR at 1366, tablets) ran past the card and
  `refit` shrank the whole game (≈ 10 px at 1366, ≈ 6 px on tablets). quiz.ts `fitCard` (after every render and on a
  `ResizeObserver` of `#quiz-body`): in fill mode outside the lobby it tries `.quiz-main.qz-s1` … `qz-s3` (quiz.css
  "QZ8": a smaller question, lower answer buttons; at the last step 15 px text, 44 px buttons) until the card no longer
  overflows. The trial classes are not watched by stage.ts; the step it settles on is written to `data-squeeze`, which
  stage.ts's `MutationObserver` watches, so `refit` runs again with the card fitted. Stub the referee (Quiz only) sits
  in the card's top left (`.quiz-main > .rf`, 32 px, the bubble to his right; over "Question 3/10", no control there);
  `Referee.hide()` puts his line away when the game reaches the lobby / podium (the result card) or a new question starts. `podium()` (ui.ts):
  equal scores share a step (place = 1 + players above), so a 0–0 tie is two gold steps of one height. stage.ts
  `fitHeadLabels`: the head goes icons-only when the name would need its own row (no two-row head in the video's
  place); "· started by Robin" cut beside the words says "· Robin" (`data-full` / `data-short` on
  `.game-stage-title-by`, widths measured on a canvas so the text changes only when it must) and keeps the words (QA2);
  when even that is cut it goes (GN2's first look: words before the opener). Test Lab `quiz.long`; games sweep `quizLong` runs in CI
  at laptop, tabland and tabup (EN + TR, step "Quiz's longest questions" in the game-windows job: games-more is at its 20 min). quiz-guess: the eight fake players' sockets
  join again when one closes or still connects after 3 s, and the reveal table is read once the window has settled.
  (Local runs: start `wrangler dev` with `SWM_LOCAL_UNPACED:1`, as CI does: back-to-back runs otherwise hit the 60 per
  minute connection limit and look like flakes.)
  **QZ9: the end card and the tablet's answers (23 Nov 2026, QZ8's first look).** `showPointsResult` (result.ts) picks
  the lose line by the margin: `PointsLines.lose` when I was within max(100, a quarter of the winner's score), else
  `loseBig` when the game gives one (Quiz: "Not your round this time. One more?" / "Bu tur senin değildi. Bir tur
  daha?"; Draw & Guess's kind line fits any margin). Over a points game's lobby the result layer is near-opaque
  (`.draw-page > .gr-layer`, 0.92; no blur, phones switch blur off for speed). `podium()` with two players draws two
  columns (`.game-podium.two`), centred. In fill mode Quiz's side column is at most a quarter of the box (min 200 px) and
  the answers' grid grows into the card's height (`grid-auto-rows: 1fr`, at most 70 cqh), so no empty band stays under
  them. Test Lab `quiz.result` (arg "mine-theirs", "0-189" when empty) shows the end card with made-up scores and
  returns its line. Harness `scripts/harness/quiz-end` (CI game-windows: sideways tablet and laptop, EN + TR).
- **Players thrown out of tables (card GD1, 19 Nov 2026):** three causes found and fixed. (1) **The room's "at
  this table" mark** lives on the room connection's attachment (`{t:'at', table}`, `setAt`); a new room connection
  (a deploy, a phone wake, a Wi-Fi switch) started without it, and the client re-sent it only when it reopened the
  table, never when the table was still open. With both players reconnected the room counted the table empty and
  closed it after `TABLE_EMPTY_MS` (2 min), throwing both out. `stage.ts` `rejoined()` now says `at` again after every
  room welcome. (2) **A table line that died without a close event:** game pages had no dead-line check (the room's
  `RoomConnection` had one), so a half-open WebSocket stayed "open", the page froze, and the object closed it as a
  ghost after `GHOST_MS`. `games/link-watch.ts` `watchLink` (in `match.ts`, `sea.ts`, `duel.ts`, `draw.ts`,
  `poker.ts`, `quiz.ts` (QZ3)): nothing heard for `QUIET_MS` 20 s, the tab coming back
  into view, or the browser back online → one free keepalive; no answer within `DEAD_MS` 8 s → the page drops that
  socket (ignoring its late close) and connects again; the seat is tied to the browser id, so the player is back in it
  silently. WebSockets only (the HTTP fallback finds its own failed requests); the lab's "go silent" is left alone.
  (3) **Draw & Guess's "too few players" grace** `FEW_GRACE_MS` 20 → 60 s (a phone locked for half a minute ended the
  game for both). **Logs:** `ghost.ts` logs `[game drop] ghost: silent N s` and `noteClose(kind, code)`
  `[game drop] <kind>: closed <code>` for closes other than 1000 / 1001 / 1005 (no personal data). **Test Lab:**
  `game.drop` (`game.drop.cut`: answers stop counting for 15 s, the page reconnects; `game.drop.background`; status
  "Table line drops"); the "ghost" case stays `<game>.silent`; `game.at` status "At my table (room)". **Tests:** unit
  `packages/shared/src/ghost.test.ts`; harness `scripts/harness/games-drop/run.cjs` (`games` job; fails without (1));
  e2e `ghost.mjs` (Draw's grace 60 s).
- **Solo side games ("Play on the side", 🎮 Game Studio since 4 Nov 2026):** they move only in a room: while their
  window is open (or minimized) in a room page and **somebody else is in the room, film or not** (GAMES-TIME, owner's
  pick 1 Jan 2027: nobody is rewarded for watching, as YouTube's rules ask; before it they moved with the film); nothing
  is paid, grown or dried for the time away or alone (owner, 0.9.97.31). Their window has no close (✕ minimizes, ↺ "Start over" in the game is the only reset,
  0.9.97.31). pure rules in `packages/shared/src/games/` (`snack-bar.ts`,
  `garden.ts`, `five-frames.ts`, each with one versioned JSON save in `localStorage`, cleaned field by field), the
  window is the games stage: `catalog.ts` `SOLO_KINDS` / `SOLO_CATALOG` (size / fit), `stage.ts` `solo` next to
  `current` (one game in the window at a time: opening a solo game leaves my table, opening a table closes the solo
  game), the hub's "Play on the side" section, `openSolo`; the room passes `room: soloContext` (others = people by name + avatar without my tabs and TVs; voiceOthers = those in
  voice while I am; `item {duration, title}` only for what a customer says and the album page's line). **🍿 Snack Bar** (`games/snack-bar.ts` + `snack-bar.css`, a lazy chunk; art copied from
  `docs/internal/design/side-games/snack-bar/` to `games/art/snack-bar/`, inlined with unique ids): ticks once a
  second, saves every 5 s / on close / `pagehide`; income only while `others ≥ 1`, +10 % per other person, +5 % per one in
  voice with me; no "while you were away" pay since 0.9.97.31; a tap on the scene serves. The receipt comes after every hour together: `save.shift
  {time, served, coins}`, `SHIFT_S` 3600, `receiptFor` / `collectReceipt` (an old save's `film` record goes on as the
  shift; the keys `stats.films` / `watched` and the badge ids `film-*` keep their names). **Economy v2 (card SB3,
  `SNACK_VERSION = 2`, design + balance tables `docs/internal/design/games/snack-bar-3.md`):** 8 stands (popcorn …
  second counter, hot dog, ice cream, arcade), each with its own price growth 1.08–1.15 (`costOf`, bulk = geometric
  sum); ×2 milestones at 10/25/50/100/200/300/400; 3 recipes per stand (×2 each, `RECIPE_STEPS`, `buyRecipe`);
  the menu +10 % per stand at level ≥ 25 (`menuFactor`); staff kept over cinemas (`hire`: tip box, usher serves after
  `USHER_DELAY_S`, long line halves the wait, manager); today's special ×2 (`specialOf(dayNumber())`, passed as
  `ctx.special`); new cinema from `PRESTIGE_MIN` 100 B, stars ⌊∛(earned / 6.4 M)⌋, +2 % each; places cycle lobby,
  drive-in, rooftop, art house, seaside (customers ×2), planetarium (+25 % with exactly one other person). `loadSnack` migrates v1 (stars ×2.5
  rounded up, nothing earns less; unit test). The page: buy bar ×1 / ×10 / Max (`snackBar:buyMode`), "📋 Upgrades"
  panel (recipes + staff, dot when affordable), rows = open stands + the next locked one, as many as fit (`fitRows`,
  real pixels × the window's `--fit`; the rest "+N more"). Balance: `scripts/snack-sim.mjs --check` (CI `checks` job);
  harness `scripts/harness/snack-bar-3/run.cjs` (CI `games-more` job). One tab at a time (`snackBar:tab` heartbeat,
  "Play here" takes over); its buttons never keep the focus (`mousedown` preventDefault), no key handlers; sounds
  `snackServe` / `snackBuy` / `snackMilestone` / `snackCinema` (game family B). At least three rows always show. Its texts live in the chunk (`TEXT` in `snack-bar.ts`, EN + TR), not in `i18n.ts`: the room page's
  JS budget (`scripts/size-budget.mjs`) is nearly full.
  NG2 (0.9.97.104): `.sb[data-place]` sets the place's colours (`--sb-panel`, `--sb-night`, `--sb-wall-a/b`,
  `--sb-shelf`, `--sb-counter-a/b`, `--sb-stripe`); the scene's wall, shelf, counter and stripes read them through
  `var()` (replaced in `decorated`). Seasonal stand: `SEASONS` (cocoa, lemonade, cotton-candy, caramel-apple),
  `seasonWeek` (Monday weeks, UTC), `seasonOf`, save field `season { week, level }` (optional, old saves load with
  null), `seasonCost` (60 s of income without itself, min 50, ×1.5 a level), `buySeason`, `seasonFactor` (+5 % a
  level, in `globalFactor`), `rollSeason` (in `tick`, `ctx.week`), badges `season-<id>` at level 5; shown on top of
  Upgrades (`.sb-season`), a line when the week changes. `managerReport` (top three stands by share, `next` = the
  fastest payback among stand levels, open recipes and the seasonal stand) on the receipt (`.sb-report`, replaces
  "Best stand"). Milestone sounds per stand (`STAND_SOUND`: `snackPop`, `snackFizz`, `snackCrunch`, `snackCandy`,
  `snackBell`, `snackSizzle`, `snackScoop`, `snackArcade`). Lab commands `snackBar.report`, `snackBar.season` (moves
  the week on, `labWeeks`). Tests: `snack-bar.test.ts` NG2 block, harness `scripts/harness/snack-bar-ng2/run.cjs`
  (CI `games-more` job).
  **Tip jar and cuttings (side games 2, picks 5 + 8):** the room's only side-game messages. `{t:'tip'}` (Snack Bar's serve
  and customer serve, `SoloRoom.tip`) counts only while another person is here (my other tabs and TVs do not count), ≤ 1 per 2 s per person
  (`tipLimit`); the room object keeps `tipJar {fill, until}` in memory (`TIP_JAR_SIZE` 60), broadcasts `{t:'tipjar',
  fill, size, until, by?}` every 5 coins and when full (`until` = server time, `TIP_JAR_MS` one hour from now: +10 %
  `TIP_BOOST`, 0 = none; the 🫙 pill `.sb-jar`), and sends it after `welcome`. `{t:'gift', to, plant}` (Window Garden "🎁 Give a cutting" on a bloom, one per
  bloom `Pot.gifted`, ≤ 1 per 30 s per person) goes only to the recipient person's connections (not myself, not TVs,
  only `PLANT_IDS`); the page keeps it in `windowGarden:gifts` (`rememberGift`) until the garden takes it into
  `giftSeeds` (≤ 9, planted with `plantGift`, "🎁 Mint" on an empty pot). Tests: e2e `sidegames.mjs`, harness
  `scripts/harness/side-gifts/run.cjs` (15).
  **🎮 Games gallery (card GG, owner's pick B "two tabs", 0.9.95.3):** `#game-menu` is drawn by `games/gallery.ts`, a lazy
  chunk with the Design session's covers (`games/art/covers/`, inlined with unique ids) and its own texts (`TEXT`);
  `stage.ts` keeps the state and passes it in (`renderGallery`, also `gameIcon` / `avatarNode`, so the chunk shares no
  module with the room page's split; importing them made Rollup split `sound` / `avatar` chunks and broke the budget).
  "👥 Together": a two-line "What's new" note, the room's tables, a cover card per room game (3 a row; Last Heart's cover
  came with #166); "🍿 On the side": Snack Bar (cover, line, progress "🪙 12.4K"), Window Garden and Five Frames as
  "Soon" until built. The last tab is remembered (`opt:hubTab`); `keepHubOnScreen` slides the window back on screen
  (`translate`) when its button sits near an edge; phones: a bottom sheet as tall as its content. Harness
  `scripts/harness/games-gallery/run.cjs` (24 checks).
  NG3 (0.9.97.106): the hall's badge styles live in the lazy `games/gallery.css` (room CSS budget); a cover card's
  NEW / UPDATED badge sits on its own line under the title. **Table badges:** `scripts/game-badges.mjs` draws one set
  (`games/art/badges/<kind>.svg`: a rounded tile in the table's tint, a cream line icon) for classics, draw, quiz,
  poker, sea and duel; worn on the hall's covers (`.hub-card[data-kind] .hub-cover::after`) and on the lobby cards
  (`h3::before` in `lobby.css` / `duel.css`, replacing the emoji).
  **Stub, the games' mascot (MASCOT3, NG3, 0.9.97.106):** `games/stub.ts` holds every pose from Design's set
  (`docs/internal/design/mascot-3/`, copied to `games/art/stub/`): `stubArt(pose, cls)` / `setStubPose` (unique ids
  per copy): the referee `referee` / `cheer` / `gasp` (`referee.ts` by mood; Classics and Sea Battle through
  `syncRefereePose` from their `react-*` / `cheer` classes), the bot's face `opponent` (seat avatars), `small` (the
  bot buttons' label), the result card `plain` → `win` / `sorry` by the outcome (`resultCard` sets it; `resultStub()`),
  Snack Bar's cashier (the counter scene's `#cashier` group) and receipt (`win`), Window Garden's lamp = Stub's usher
  torch (`art/garden/stub-lamp.svg`). Every game text says "Stub" (Turkish "Stub’a karşı"); the server names the bot
  "Stub"; the saved bot key `bot:glowbeam` stays (old seats keep working). The room and the home (lane A, NP3) draw
  Stub from `logo.ts`.
  **Motion (NG3, owner's pick 10: 4):** `games/motion.ts`, Web Animations from code (no room CSS), all skipped under
  `prefers-reduced-motion`: `slideIn` (the game window comes up as `stage.ts` opens it; `translate`, so the window's
  fit transform stays), `slidePiece` (chess / dama: a copy of the moved piece slides from the old square inside the
  board, `.dama-board` is the cells' offset parent; the real one waits as `.arriving`; chess sends `from`, dama finds
  the mover's emptied square), `flipIn` (Last Heart: a card that turns face up flips, 70 ms stagger, once per hand).
  Harness `scripts/harness/motion/run.cjs` (CI `games-more` job): the window animates, both chess moves slide and leave no
  copy, nothing animates under reduced motion.
  **🌱 Window Garden (0.9.95.4, the owner's look A "window sill"):** `games/garden.ts` + `garden.css` (lazy chunk, own
  `TEXT`, art from `docs/internal/design/side-games/garden/` in `games/art/garden/`). The scene's `#pot-1..3` groups are
  hidden and three pot buttons stand on the sill (26 / 50 / 74 %); a pot shows seed → sprout → the plant at 72 / 86 /
  100 %, a 💧 when water < 25 %, ✿ and a soft sway in bloom. The action bar acts on the chosen pot: 💧 Water, ✿ Pick,
  or 🌰 seeds to plant; the album strip shows all 8 plants (found in colour). **GP1 (meters):** the pot's card is a grid (name + buttons on the first row, the text across the card under them; one column ≤ 420 px and in the wide-low layout); the text area is three lines (one column ≤ 420 px); a growing plant shows three meter rows (`.wg-meters`): 🌱 growth bar with a tick per stage and "Next stage in N min" (the bud: "Blooms in N min"; ✨ with Stub's lamp), 🌸 "Blooms in M min", 💧 water bar with "N min of water, then 4× slower" / "runs out in N min" (gold, under 25 %) / "Dry: grows 4× slower". While the garden rests the lines say "Next stage: N min together" (nothing runs then). Times are minutes together from shared `secondsTo(pot, target, lampLeft)` / `nextStageAt` / `waterSecondsLeft` (no more watering assumed; unit tests in `garden.test.ts`); the Water button's tooltip says what watering does. Lab `garden.dry` empties every growing pot's water. The garden harness checks the meters. Ticks once a second with `room()`
  (`SoloRoom`: `catalog.ts`). Seeds (GAMES-TIME): a common one every 30 minutes together, a better one every hour
  (`HOUR_SEED_S`, save field `hourClock`; rare 1 in 5), a rare one after a long evening; `TickResult.seeds` says why each
  came (`time` / `hour` / `evening`). Stub's lamp shines for an hour together (`LAMP_S`, `lamp {pot, left}`; an old
  lamp tied to a film loads with a full hour), then it is free for another pot. `games/side-gifts.ts` keeps the cuttings
  that came while the garden was closed.
  Saves every 5 s, on a seed / bloom, on close and `pagehide`; one tab at a time (`windowGarden:tab`). Sounds
  `gardenPlant` / `gardenWater` / `gardenSeed` / `gardenBloom` / `gardenPick` / `gardenNew`. Gallery progress
  "🌱 2 growing · 📖 3/8". Harness `scripts/harness/garden/run.cjs` (39 checks, CI game-windows since GL10).
  **WG2 (16 Nov 2026):** nothing moves while playing: the pot's card keeps one height (the name on one line, two lines
  kept for the text, the buttons beside it, or always under it in a game box ≤ 380 px), so the sill above (`flex: 1`)
  no longer jumps when the text changes; numbers are tabular. The 🎨 page adds a window view (`GARDEN_VIEWS`: `lights`
  = the scene's own lights, `sea` / `hills` / `city` = silhouettes in `.wg-view` clipped to the glass, tinted by
  `data-time`) and a pot colour (`POT_COLORS`: CSS recolours the clay `#c46a3a` / `#d98250` of every pot art,
  `.wg[data-pots]`), both free and saved (`view`, `potColor`, defaults for older saves), and the compost
  (`COMPOST_PETALS` 5 → a common seed). With two or more thirsty pots the Water button waters them all (`waterAll`).
  Test Lab `garden.decor` (+20 petals, the page opens). Harness `garden-steady` (every button's box after each step; CI
  games job).
  **🎟️ Five Frames (0.9.95.5, card "Daily word game", board A "ticket row", name owner's pick):** `games/five-frames.ts`
  + `five-frames.css` (lazy chunk, own `TEXT`), rules `@swm/shared/games/five-frames`, word lists as their own chunks
  per language, generated by `scripts/words/build-words.py` (GMP, then FW1 "real words only": `en.ts` 7,716 guesses
  from ENABLE + SCOWL, 2,036 answers; `tr.ts` 7,657 guesses from the Zemberek-NLP lexicon, Apache 2.0, lemmas plus the
  five-letter forms we make from them, 2,056 answers; a guess must be seen ≥ 5 times and an answer ≥ 20 times in the
  OpenSubtitles frequency list, used offline as a filter only, `<lang>-keep.txt` the exceptions; how, sources and the
  eye review: `docs/internal/research/word-game.md` "Shipped lists"; `build-words.py --check` re-checks the shipped
  lists against the sources and the rules; **GC2c, 23 Nov 2026:** Turkish guesses 7,657 → 9,210: Zemberek's
  `non-tdk.dict` too, more forms (ablative, aorist, -ış, -ıp, -ıcı, possessive + case, negative / conditional verb
  forms, the voicing + doubling fix ret → reddi), lemmas and forms from 3 uses (-cı / -ca forms still 5), no forms of
  rude roots, hand picks `tr-guess-extra.txt`; English 7,925 → 7,934 (SCOWL 70 brought back FW1's odd words, so only
  hand picks `en-guess-extra.txt`); answers, bands and categories unchanged (same daily words); `words.test.ts` "GC2c"):
  `WORDS` = all guesses glued together (five letters each), `ANSWERS` = base-36 positions in it (not plain text), our
  own picks of common words (no suffixes, no grim words). `words/blocked.ts` (LDNOOBW five-letter words + our excludes)
  is read only by `words.test.ts` (≥ 7,000 guesses, ≥ 2,000 answers, Turkish lower case, no blocked answer, odd
  dictionary-only words gone, every category ≥ 21 words). **Categories (FW1):** each module also exports `CATEGORIES`
  (`countries`, `cities`, `animals`, `food`, `jobs`, `nature`, `home`; packed five-letter words, hand-written in
  `scripts/words/<lang>-cat-<id>.txt`, ≥ 21 each, seen ≥ 3 times in the subtitles). A select under the head
  (`.ff-cat`, `fiveFrames:cat`; FF5: in the phone layout the daily option reads `catDailyShort`, "🎟️ Daily" /
  "🎟️ Günlük", and a streak of 0 hides in the compact head, so the picker is no longer cut to "Dail…") picks the daily
  word or a category; the picked category stays in view as the hint
  (gold). A category has its own daily word (`categoryAnswer`, its own shuffle), its own game per language
  (`save.cats['en:countries']`, `todayIn`), its words are guesses while playing it (country / city names are not in
  `WORDS`), its share line names it (`🍿 Five Frames #12 · 🌍 Countries · 4/7`); stats and the streak stay the daily
  word's (the streak hides in a category). Tickets (FW1, lane A's first look): the cells centre on the whole ticket
  (`30px 1fr 30px`), the stub is a darker end (no dashed tear line or notches; the Duel keeps `30px 1fr`). Credits,
  the SCOWL notice and the Apache licence text: `apps/web/public/third-party-notices.txt` ("About the word lists" in
  the game). Seven ticket rows (stub, tear line, five cells: gold ✓ / gold outline • / faded), alphabetical tray (10 a
  row, Turkish 11), ⌫ + gold Enter; EN / TR switch (`fiveFrames:lang`, each its own day and stats); the result line,
  "📋 Copy result" (`🍿 Five Frames #12 · 4/7`), "a new word in …". The physical keyboard types only while the board
  (`tabindex=0`) has the focus: its `keydown` stops letters / Enter / Backspace from reaching the room; otherwise
  every key stays the room's. **BUG6 (owner: "the keyboard goes straight to the word"):** `games/word-keys.ts`
  `grabKeys(board)` gives the board the focus when the word is ready (`start()`: open, the EN / TR switch, a new day)
  and, in the Duel, when a race begins (phase → `play`, seated); never on a touch-only device (the tray is the
  keyboard; **PH5d (owner, 24 Nov 2026):** there Five Frames also lays a see-through `input.ff-sys-input` (16 px, no
  autocorrect / capitals, `enterkeyhint=go`) over the board: a tap opens the phone's own keyboard; real key events
  reach the board's keydown, text-only keyboards (Android) are read from the box, which always holds two marks
  (`SYS_MARK`: shorter = Backspace, new text = letters, Turkish ç ğ ı i ö ş ü through `normalize`; composition is read
  at `compositionend`); computers (a mouse) never get it; Test Lab `ff.keyboard` [letters]), never from a text box that has the focus (chat), never under open "How to play" cards (their
  `htp-close` event grabs then). `keepKeys(box, board)`: a press anywhere on the game (not a text box) and Esc in a
  text box outside the game give the keys back. Lab status "Keyboard goes to" (Five Frames); harness
  `scripts/harness/word-focus/run.cjs` (games-more). No tab lock (a save after each guess, other tabs follow by `storage`). **Card GP (0.9.97,
  Design's `docs/internal/design/side-games-polish.md`):** cells were green / gold / grey until the IP audit
  (0.9.97.31, owner's "make it ours"): a solid gold frame ✓ / a dashed gold frame • / a faded ×, never a fill colour
  (`--ff-mark`), the cover's words CLOSE / STAGE / SCENE, typed cells outlined; a legend (`.ff-legend`) shares the result slot until the first guess is scored; after
  Enter the row turns over cell by cell (`reveal`: 110 + 110 ms per cell, 80 ms apart, typing held, the tray and the
  result's sound after the last cell, a solved row hops, an unknown word shakes; reduced motion = a 150 ms colour fade,
  a red outline); the credits link left the game ("Licenses" in the footer and on the Help page).
  **SIDE340 (0.9.97.115):** the three side games read well down to 320 px wide, so on a 1366 or 1440 laptop they open in the
  column right of the video (W's `homeBox`, about 354 px) instead of over the video's edge: `SOLO_CATALOG` `fit`
  312 × 400 / 384 / 448 and `minSize` 320 × 460 / 444 / 508 (the window keeps `size`'s shape); a narrow game box
  (`@container game (max-width: 360px)`, height ≤ 420–540) slims Five Frames' rows (33 px), cells and keys, hides its
  title (the window's head shows it) and wraps its legend; Snack Bar's cinema line takes its own row, the scene is
  80 px, rows 40 px and the Upgrades rows 34 px (three stand rows, "+N more"); Window Garden's bar is tighter (a short
  "📖 n/24" album chip). **0.9.97.137:** on an upright tablet (`html.tablet-up`) a stand's tag (the day's "⭐ ×2
  today", 📋) stays on its name's line and gives way first (ellipsis, words in its title), so the day's special never
  makes its row taller or the game smaller; elsewhere it shows whole. Harness `scripts/harness/snack-special` (each
  stand forced to be the special by the page's day, CI games-more); `snack-bar-3` runs on a pinned day.
  **Card SNACK-DAY (28 Dec 2026):** on a phone the tag may still take a line of its own. `fitRows` counts the stands with
  the average height of those on show (not the first one's times their number), shares the spare height among the stands
  that will show, and a count that did not fit is not tried again (`rowCap`). Before, on a day whose special was the first
  stand on show, a phone went back and forth between two counts in every frame, or stayed scaled down with 42 px buttons.
  `snack-special` goes through all eight days on two phones in both languages with letters as wide as CI's.
  **0.9.97.134 (B2):** Snack Bar shows every text whole: its head wraps (the ? right after the
  rate, so the pills take the second line; under 360 px the paused pill is just ⏸, `.sb-state-word`), names wrap beside their tag, the counter picture is `xMaxYMin slice` (the
  sign at its top right is never cropped) and shrinks 104 → 64 px (`.sb-scene-box` flex basis) before the window
  scales; under 470 px the "closed" note is one line on the counter's edge, under 420 px the cinema line hides and
  GL1: in a game box under 460 px tall the counter picture may shrink to 48 px (spare room for a head that wraps on
  CI's wider font: laptop/tr/snackBusy ended 5 px taller than its column at two stands), while `fitRows` keeps counting
  it at `SCENE_FLOOR` (64 px), so that room never buys another stand.
  **Card SNACK-CI (12 Dec 2026):** the games job failed on some days at laptop/tr/snackBusy (buttons 23 px): in the snug
  300 × 418 window the busy column (a head on two lines, stands of up to three lines on CI's fonts) overflowed at its
  fewest stands and the stage scaled the game to 0.83–0.87 (locally the TR busy column fills its 375 px exactly: stands
  of 79 + 61 px). GL11's snug check now goes down to one stand (`rowRoom > 1`, `rowCap` floor 1) instead of letting the
  window scale. Test Lab `snack.fit`: the stage's `--fit` (1 = fits at its own size), `snug`, the box, the column's client / scroll height, the stands shown and
  their heights, each block's height (`over` when it overflows), the foot's width and each foot item's width.
  games-sweep logs it for every Snack Bar page (`fit  <label>: …`).
  **Card GL10 (25 Dec 2026):** "+N more" is a button (`button.sb-more`, 24 px; 44 px on a phone): each press shows the next
  stands (`rowPage`; every page as many as the first, then the first again), as side games open only in their own window and
  the other stands could not be reached in a small one. `MORE_RESERVE` / `MORE_RESERVE_TAB` keep its height, none when every
  stand fits. The counter picture takes the column's leftover height up to its whole drawing (`30cqw`; taller, the popcorn
  machine left the picture); on a phone few stands grow too (`--row-extra` ≤ 56 px) and what is left spreads, so no empty
  band stays. The day's short tag never takes a line of its own, and between 300 and 420 px of height gaps, picture and
  buttons give back what "+N more" took: three stands at 1366 × 768, two at 1366 × 657. The badge wall has ten or eleven
  columns of 24 px in a small window; the decorations' names take two lines there and their heading is for screen readers
  only (with CI's wider font it cut the badges' last row). Five Frames in a window ≤ 360 px tall
  (an upright tablet's) shows no legend (? says it), so its tickets keep their height. A side game's low window takes the column's width up to `SNUG` of its
  design (`lowWidth`, stage.ts), so an upright tablet has no empty band beside it. The How-to-play card drops its picture
  in a game box ≤ 260 px tall (its words were scaled to 10.5 px). Harness `snack-bar` (48 checks, CI game-windows). CI showed the cause: the busy Turkish head on two
  lines (64 px) at two stands; now one stand, `fit` 1. (Still open: a sideways tablet's busy English window was seen at
  `fit` 0.948 with three stands; its buttons stay over 24 px.)
  `fitRows` may keep two stands (`SHORT_H`, or a head on two lines: `HEAD_ONE_LINE`), drops one more while the
  column still overflows (a taller stand further down; `rowCap` keeps that count for the height; the stands never
  shrink, `.sb-rows { flex-shrink: 0 }`; GL11: in a `snug` window a `--fit` under 0.995 counts as that overflow, since
  the stage has already scaled it away; it is read two frames on, after the stage's refit, so a scale left from a longer
  list never drops a stand that fits; `rowCap` matches within 2 px; a new count checks again next frame, as it may
  leave the same stands showing) and adds the column's blocks up
  one by one (a box with room to spare reports its own height as `scrollHeight`: a big busy window showed three stands); `fit` is 312 × 380; the stage also refits when something in the game is shown or hidden (`hidden` in its
  MutationObserver: rows hidden after a scale-down otherwise left the game shrunk). games-sweep `snack` / `snackBusy` (three friends,
  the film playing, every stand at level 30) check `whole`: no "…" and the sign inside the picture, at laptop and
  `tabland` (1180 × 820). A 1440 × 900 screen (column 341 px) also gets the column. Snack Bar's badge wall has 14 columns in the wide
  box. Harnesses `game-window-head`, `snack-bar-3`, `snack-bar-ng2` follow the new home. Snack Bar's Upgrades panel
  (`.sb-panel-upgrades`) scrolls inside with a sticky ✕ when the list is long (snack-bar-3 checks it with every stand).
  "How to play" (`how-to-play.css`) in a wide box (`@container game (min-aspect-ratio: 16 / 10)`): picture left at the
  box's height, words / dots / buttons right; `game-proportions` checks every card fits in the video's place. In a taller box the picture gives way (`max-height: calc(100cqh - 210px)`, ≥ 72 px), so Next stays whole on a short laptop: night 17 Dec 2026, `side-games-polish` checks the three first cards at 1366×657.
  **All three (GP):**
  `SOLO_CATALOG` sizes 400 × 575 / 555 / 635 so `--fit` is 1 at 1366 × 768 (fit 380 × 520 / 500 / 580), text ≥ 13 px
  (15 px body, muted `#b9b0dc`), a solo window's title is just the game's name (`.solo-game`; "just you, on the side"
  is its tooltip) with 36 px head buttons under 440 px; **How to play** (`games/how-to-play.ts` + `.css`, shared by the
  three chunks): picture cards from `games/art/tutorial/` (Design's, no words in them, ids prefixed `htpN-`), texts in
  each game's `TEXT`, shown on the first open (`snackBar:howSeen`, `windowGarden:howSeen`, `fiveFrames:howSeen`, set on
  close) and from the "?" (`.htp-open`) in the game's own top bar; ✕ / Esc / ← → / Enter while it has the focus (it never
  takes it); the game keeps ticking behind it. Harness `scripts/harness/side-games-polish/run.cjs` (39 checks). A Classics
  board's cards wait for the table's answer to the pick (`pickedBoard`, match.ts): until then the old board is drawn, and
  on a slow connection its cards opened. `table-how` holds the answer back 1.5 s.
  **THEMEG:** the card is drawn in the room theme's tokens (`--surface-2` → `--surface` over `--bg`, so it stays opaque on
  the scene themes; `--text`, `--muted`, `--accent`, Next in `--accent-btn`); the tables' "?" (`.htp-head`) looks like
  the head's other `.btn`s; the side games' round "?" keeps its game's dark bar colours. Classics: the pink / blue turn
  ring is for the X / O boards only, the other boards ring the turn in `--accent`; backgammon's dice are `--text`. The
  hall's UPDATED badge is an accent tint and `.game-menu` sits on `--bg` (gallery.css). Checks: `table-how` (Matinee).
  **GT1 (16 Nov 2026):** the tables' head button is "❓ How to play" (`tableHowTo`: ❓ + `.game-head-text`, words while
  they fit, `fitHeadLabels`; it sends `swm-game-size` so the head measures again); the cards say a little more (Sea
  Battle adds a 4th card for three or more seats, `many()`; Duel 2–6 and places; Draw & Guess 80 s and hints; Classics
  draws / stalemate); `draw()` clamps the card index when the list shrinks. Test Lab `games.tutorial` (lab-tools.ts)
  opens the open game's cards; `table-how` checks the words, the head fitting and the hook, `lab-games-all` runs it on
  every table. Quiz's cards wait for Game Studio 2's QZ2.
  0.9.97.117 also: "Skip" (`.htp-skip`, words, hidden on the last card) sits in `.htp-actions` instead of a corner ✕;
  hall text ≥ 13 px and What's new unclamped (gallery.css); a NEW / UPDATED badge only while `badgeFresh(note,
  SITE_VERSION)` (the note's release or the next; `SITE_VERSION` read from `.footer-version`); Window Garden's Water
  button always "💧 Water" (`.wg-btn.full` when the pot is full), 🌙 for resting; Classics' wins pill and score carry
  🏆, the backgammon tray a title, "Just watch" hidden on your own turn. Harness
  `scripts/harness/five-frames/run.cjs` (20 checks: marks against the real list via the dev server's modules). Harness `scripts/harness/snack-bar/run.cjs` (25 checks).
  **ART-L (0.9.97.119):** Design's light-theme art: the tutorial SVGs (`games/art/tutorial/`) and Window Garden's
  `art/garden/window-sill.svg` write each colour as `var(--al-<hex>, #<hex>)`; the variables are set only under
  `:root[data-theme='matinee']` (end of how-to-play.css), so every other theme draws the original colours. Window
  Garden's body in Matinee maps its `--wg-*` variables to the room tokens (end of garden.css; the garden harness checks
  Night stays dark and Matinee is light). Sea Battle's "Whole sea" lives in their board's `.sea-head` (re-added after
  `seatHead()` redraws it; the sea harness checks it sits outside the zoomed grid). Backgammon: dice 44 px, `.bg-die.used`
  struck through, `.bg-off-o` gets a light rim, the chosen `.cl-bot-level.on` is filled.
  **QA2 games (0.9.97.123):**
  - Classics:
    - `.xox-status` clamps at two lines;
    - the Four in a Row stand is `.four-board::after`;
    - the wide layout centres its column with `1fr` rows at both ends;
    - the picker's hover lift applies only under `(hover: hover)`;
    - an upright phone's `.mt-bar` wraps, giving `.cl-bot` its own row.
  - Lobby rules are no longer clamped on a sideways phone (lobby.css). `.duel-lobby` is `flex: 0 0 auto` with `safe
    center`.
  - Snack Bar:
    - `shownRows` drops the locked "next" stand before an open one;
    - `fitRows` on a sideways phone measures from the list's top to the window's bottom;
    - `formatCoins(value, lang)` uses Turkish units and a decimal comma for `tr` (unit test);
    - `.sb-rest` sits at the scene's bottom.
  - Five Frames:
    - `.ff-row` is `30px 1fr 30px`;
    - Enter spans 3 keys and ⌫ spans 1;
    - `.ff-result` wraps;
    - `.ff-title` is hidden except on phones.
  - The Duel sends `lang` = the page language once, when I sit alone at a fresh table.
  - Texts: `classics.bot` / sea `bot` say "Stub (our bot)"; watchers show as `watchShort` "👁 {n} watching"; `hub.title`
    reads "Games hall".
  - What's new: each `\n` in a GAME_NEWS note is one bullet (a phone shows two).
  - ART-S: `art/stub/small.svg` and the garden scene's Matinee variables (garden.css).
  - ART-C: the 11 covers in
    `art/covers/` read `var(--alc-…)` (no theme sets them since THEME10: the covers keep their own art). Checks: snack-bar (sign clear,
    cinema line, sideways stands), table-how (hall title, bullets), five-frames, side-games-polish (scale 1 since
    .121).
  - QA3 (0.9.97.126):
    - one lobby family: every table's lobby card is two halves, `.lobby-intro` (badge, title, rules, faces) and
      `.lobby-setup` (settings, Start, the hint under Start): `lobbySplit()` in `ui.ts` for Last Heart and Draw &
      Guess, Quiz's own `.quiz-intro` / `.quiz-setup`, the Duel's section. lobby.css (`.lobby-card`) puts them side
      by side at `@container game (min-aspect-ratio: 16 / 10)` (card width 820 px) and stacks them otherwise; the
      settings are one grid (labels in their own column); one Start size; a disabled Start (the Duel's Ready while
      waiting) is muted text on `--surface-2` with a dashed edge. `langChoices` lists English first. The Duel's first
      seat wears 👑 (the table host); its waiting bar is hidden on phones. Harnesses count
      `.pk-lobby .lobby-player:not(.lobby-free)`;
    - word games keep their keys: a board that takes the keys is `[data-takes-keys]` (Five Frames, the Duel), and
      `isTyping` (`ui/typing.ts`, used by every room shortcut and voice's M / push-to-talk) counts it as typing.
      Checks: word-focus (T / M / F / Space on both boards), Test Lab `fiveFrames.keys`;
    - Matinee: `.ff` (Five Frames and the Duel) and `.sb` take the room's tokens (end of five-frames.css /
      snack-bar.css); the side games' round `htp-open` buttons get a tinted disc (how-to-play.css);
    - Window Garden: on a sideways phone and in `@container game (min-aspect-ratio: 3 / 2) and (min-width: 600px)`
      the grid is `'bar bar' 'scene action' 'album album'`, the pot's card a column, the album one row of eight
      (44 px cells on a phone); a narrow or phone bar shows `🌙` without its word and the short album count. Checks:
      garden ("wide, low window", "the album stays inside the window", "Water / Stub's lamp stay inside").
  - 0.9.97.128: the head's ⋯ sheet (`.game-more-pop`, "Leave table" / "Close table" on an upright phone) is appended
    to `body`, so on a phone it takes `z-index: 1150` (room.css) above the full-screen stage (1100); the other sheets'
    980 left it under every table's lobby. Checks: game-more (every lab "Open a table" kind on an iPhone: ⋯ and both
    sheet buttons on top, Leave leaves); games-sweep `GAMES=snack SIZES=side` in CI (Snack Bar's sideways stands).
- **🐞 Test Lab (card DL, lane B leads; DL1 0.9.97.44; grows from card 12):** `?debug=1` once in a tab switches it on
  (it survives reloads; `?debug=0` or "Turn the lab off" removes it). **Locked (card LABLOCK):** on a local server
  (localhost / 127.0.0.1, all harnesses) `?debug=1` opens it as before; anywhere else only `?debug=<code>` does: the
  page asks `POST /api/lab/check` (`apps/server/src/lab-check.ts`, our Origin, `ROOM_INFO_LIMIT` `lab:` key, body ≤ 1 KB),
  which compares the code's SHA-256 with the Worker secret `LAB_CODE` (`@swm/shared/lab-pass`, constant-time) and
  answers a 30-day pass `<expiry>.<HMAC(LAB_CODE)>` kept in `localStorage` `swm:labPass` (never the code); later
  `?debug=1` and every reload of a lab tab show that pass to the check first (a hand-set `swm:debug` without one is
  dropped; a new `LAB_CODE` ends old passes). No secret = shut on live; `wrangler dev --var SWM_LAB_OPEN:1` accepts any
  code, on a localhost address only (S9-7, like `SWM_LAB_SERVER`). Tests: unit `lab-pass.test.ts`, e2e `lab-check.mjs` (`LAB_CODE=<code>` with a local `--var LAB_CODE:<code>`),
  harness `lab-lock` (a made-up host `lab.test` mapped to 127.0.0.1 acts as live; CI's server has a throwaway code). Off = not loaded: `debug-lab.ts` (always loaded, tiny) holds only the switch, the error recorder, the
  hook registry and a null-checked message tap; the lab itself is the lazy chunk `ui/test-lab.ts` + `test-lab.css`.
  **Hook API (for every feature, no monkey-patching):** `debugHooks.register(name, () => ({ commands?: LabCommand[],
  status?: () => [label, value][] }))` returns the unregister function; the factory runs only while the lab is open
  (a throwing factory is skipped with a red log line). `LabCommand` = `{ id: 'snackBar.coins', title, help (one
  line: what you will see), tab: 'status' | 'friends' | 'video' | 'games' | 'scenarios' | 'screen' | 'log', where?,
  available?: () => true | reason, run(arg?), undo? }`. **Texts (card LABTR):** title / help / where / reasons / status
  rows / results are `LabText` = a string or `{ en, tr }` written inline (`title: { en: 'Drop my connection for 6 s',
  tr: 'Bağlantımı 6 sn kopar' }`). **A command registered by a module in the room's own chunk leaves `title` / `help` /
  `where` out and puts them in `ui/lab-texts.ts` under its id (card BUD1, the room's JS budget):** that file is part
  of the lab's lazy chunk and `test-lab.ts` `allCommands` fills them in, so nobody without the lab downloads them,
  while `run` / `available` / `undo` stay with the feature and every hook is registered before the lab opens; a thrown `labFail({ en, tr })` shows in the page's language; the lab chunk picks the
  side (`ui/lab-text.ts` `say`, `both` for the search). Plain words that say what happens, no jargon in Turkish
  (WebSocket, HTTP, peer, ICE… are said in words); `check-texts.mjs` fails a lab command without a pair. Every lab
  harness takes `LAB_LANG=tr`; every run goes through `runCommand` (a throw / rejection = a red log line, never a broken
  room; Undo is offered right after). The room taps its messages (`debugTap('in' | 'out', message)` in `room.ts` `send` /
  `handleMessage`) and hands the lab its status facts (clock offset `ServerClock.offsetMs`, playback, members, host:
  `DebugRoom.facts`, worded by `roomRows` in `ui/lab-texts.ts` since QA6, so the words live in the lab's chunk);
  `voice` / `live` register their peers' states (`P2pVoice.peerStates()`, `LiveP2p.peerStates()`, read only). The log
  keeps 2 min / 600 lines, `redact` drops browser ids, IP hashes, tokens and `data:` images. **UI:** 🐞 bottom left (LABFAB: in a phone's room
  upright there is no floating 🐞, ⋯ More / the Shorts ⋯ has a `.ph-lab-tile` that clicks it and ⋯ is ringed red on
  errors; held sideways with a video a 34 px 🐞 sits bottom right beside the video, none in fullscreen (the rail's foot is full on an
  iPhone SE); the tile reads "Test Lab · errors" while there are errors; rules in
  `test-lab.css`, `labTile` in `phone-room.ts`, checks in the test-lab harness; LAB3: in Turkish the lab is "Test Panosu"
  everywhere (drawer, tile, "Pano: …" commands; the glossary's name), the facts' name column is `fit-content(45%)` so long
  names wrap, and a touch screen without a mouse shows "🔎 Commands" instead of "⌘ Ctrl+K") or
  Ctrl+Shift+D opens a drawer on the right (`--lab-w`, the page makes room with `html.lab-open` so it never covers the
  rail; in real fullscreen it moves into the fullscreen element on the left; on a phone a bottom sheet); tabs 📊 Status
  (card 12's facts + hook lines + a 60 s drift graph + switches + errors), 👥 🎬 🎮 🧪 🖥 (the commands registered for
  them, "comes in a later step" until then), 📜 Log (filter, pings hidden by default, pause); Ctrl+K = the command box
  (type to narrow, ↑ ↓, Enter runs; keys typed there never reach the room); "🐞 This is a bug" shows the exact text it
  copies (versions, state, errors, last 2 minutes of the log). Lab commands of its own: `lab.bug`, `lab.mark` (+ undo),
  `lab.clearLog`, `lab.clearErrors`, `lab.selfTest` (a command that throws), `lab.reload`, `lab.firstVisit`, `lab.off`.
  **👥 Fake friends (DL2, `ui/lab-friends.ts`, part of the lab chunk):** up to `MAX_FRIENDS` 5 pretend people in the room the
  lab is open in. Each is an ordinary client: its own `RoomConnection` with a random in-memory browser id, the normal
  hello and the server's normal limits, "🤖 Ada / Ben / Cleo / Dev / Eli" with a random themed avatar, `handover: false` (a
  `RoomConnectionOptions` field: it neither takes nor leaves the tab's `swm:prev:<room>` member id). Commands (👥 tab rows
  with quick buttons, and the command box; a number picks the friend, otherwise a random one): `friends.add` / `add3`
  (with knocking on they wait at the door), `removeAll`, `say`, `react`, `pause` / `play` / `seek` (+30 s, from their own
  copy of the room's state), `stall` (`ready: false` for 5 s: the room waits), `bounce` (leave, back after 5 s with the
  same member id), `host` (the room's 👑 Make host message through `DebugRoom.makeHost`; host only; kept out of the room page's budget), `chatty`
  (they write / react by themselves every 2, 5 or 10 s). All leave when the lab is turned off and on `pagehide`.
  `window.__swmLab` (`run(id, arg)`, `undo(id)`, `list()` (every command with its tab, texts, availability and whether it
  has an Undo), `log()`, `bugText()`) exists only while the lab is on (harnesses). `friends.host` has an Undo since LAB2:
  the friend hands the role back (`make-host` from their own connection, they are the real host then).
  **🧪 Test round (card LAB2, 0.9.97.109, `ui/lab-round.ts`, part of the lab chunk):** one command per test on the owner's
  board, `round.<id>`: `s1`–`s4`, `n1`–`n4` (+ `n2old`), `f1`, `f2` (STATUS "Owner's hand tests") and `t1`–`t11` (the
  0.9.98 round's items 1–11, "Next round, start here"; item 7 is Game Studio's 🎮 tab). Each sets the stage the lab can
  (themes / fonts on this page only, a fake friend who pauses / plays / jumps, writes three lines in fullscreen, knocks
  at the door, writes privately; the invite's QR tab; the Help or home page in a new tab) and returns one line of what to
  look at; tests that need a real person or device (t3, t4, t9, t10, t11) only say so. `n2old` (saves the removed Ocean
  Liner theme) and `n4` (forgets the camera window's place) reload the page; their Undo puts the saved values back from
  `sessionStorage` `lab:roundKept` and reloads. Shown under the scenarios in the 🧪 tab (`.lab-round`). Scenarios whose
  friends need room send earlier fake friends away first (at most `MAX_FRIENDS`), and "a video plays" starts a paused
  video again. Harness `scripts/harness/lab-sweep/run.cjs` (LAB2, in CI): every command of every tab (🎮 is Game
  Studio's) run once and undone on a live-like host (`lab.localhost`: Chromium sends it to this computer by itself; a
  `--host-resolver-rules` name gets its WebSockets refused in the cloud container), computer + Pixel 7, EN + TR: no red
  line except the self-tests, every tab, the command box, "This is a bug", the N2 reload check; `DEVICES=`, `LANGS=`,
  `TABS=` narrow it. One address may open 60 new connections a minute (`CONNECT_LIMIT`): the sweep waits a minute after
  🎬 "Open 12 more connections" and between runs, and the scenarios' "did not get in" says so. **Rule for
  every new card from DL1 on:** its "Done when" includes its lab hook or scenario. Harness `scripts/harness/test-lab/run.cjs`
  (39 checks, in CI): off = no chunk and no lab object, the drawer, tabs, status lines, the rail never under the drawer,
  the log (in / out, redacted, filter), the command box (run, undo, typing never reaches the room), a failing command
  keeps the room working, the bug text = the copied text, a page error, a phone sheet, Turkish, off again. Harness
  `scripts/harness/lab-friends/run.cjs` (in CI): five at most, each action reaching me, the wait, leave and back, chatty,
  the knock card, the host role, off and a reload send them away.
  **LAB2 (2 Dec 2026, people and AI testers):** the drawer has nine tabs (📊 👥 🎬 🎮 🧪 🖥 📜 + 🗺 Coverage + 🤖 For AI,
  `View` in `test-lab.ts`) and one search field over every tab's commands (`.lab-find`, both languages, the area's
  name too). Command lists are grouped under their **area** (the coverage map's first area naming the command's hook,
  `commandArea`) with a tally line ("✓ n · ✗ n · – n", `data-lab-tally`), and each row shows its **last result**
  (`.lab-last` ✓ / ✗ with the line; `results`, kept per tab in `sessionStorage` `lab:results`; recorded by
  `runCommand`, an unavailable run counts as fail). **AI-friendly:** every row has `data-lab-command` (the stable id),
  `data-lab-area`, `data-lab-state` (idle / ok / fail), `data-lab-result`, `data-lab-can-run`; run buttons
  `data-lab-run="<id>"`, tabs `data-lab-tab`, the 🐞 button `data-lab-open`, the drawer `data-lab-view`;
  `manifest()` (the 🤖 tab shows it as plain JSON text, `[data-lab-manifest]`) lists every area and command with id,
  area, hook, tab, texts, `canRun` / `whyNot`, Undo and last result, plus the status lines and errors.
  `window.__swmLab` gained `manifest()`, `results()`, `clearResults()`, `open(view?)`, `media()`. The local hand-test
  round uses it (`docs/internal/inbox/README.md` "Standing job" 3b). **Coverage map** `ui/lab-coverage.json` (read by
  the lab and by `scripts/check-lab-coverage.mjs`, CI "Test Lab coverage"): every `.ts` of `apps/web/src` and
  `apps/extension/src` is in one area (`files`, `games/*.ts` style patterns, a named file wins) or in `helpers`; every
  area names its hooks (`debugHooks.register` / `registerSideLab` names; an area without one needs a `gap` { en, tr });
  every registered hook is in an area; and every `changelog/next/<branch>.md` whose slug starts with a card id
  (`claude-cam14-…` → CAM14, ids from the card files' `### ID.` headings) needs `"CAM14": "<hook>"` or
  `"none: <why>"` in `cards`.
  **How to add a feature's lab hook now (every building session, from LAB2 on):** (1) register as before:
  `debugHooks.register('<name>', () => ({ commands: [{ id: '<area>.<what>', title: { en, tr }, help: { en, tr } (what
  you will see), tab, available?: () => true | reason, run, undo? }], status? }))` (a room-chunk module puts the
  texts in `ui/lab-texts.ts`); ids stay stable once shipped, because AI testers and reports call them by id. (2) In
  `ui/lab-coverage.json`, add each new source file to its area's `files` and the hook name to that area's `hooks` (a
  new area: `title` { en, tr }, `files`, `hooks`). (3) Add `"<CARD>": "<hook>"` to `cards` (or `"none: <why>"` for a
  card with nothing to test in a page). (4) Run `node scripts/check-lab-coverage.mjs`. Commands then appear by
  themselves in their tab, under their area, in the search, 🗺, 🤖 and `__swmLab.manifest()`; `available` must say why
  a command can't run (the AI tester reads it), and a command that needs a second person or a camera uses the
  stand-ins (`friends.*`, `media.fake`) rather than asking the browser.
  **Stand-ins (`ui/lab-media.ts`, hook `media`, part of the lab chunk):** `media.fake` replaces this tab's
  `getUserMedia` / `getDisplayMedia` / `enumerateDevices` and the camera / microphone `permissions.query` with a drawn
  camera ("Me · test camera"), a soft beep every 2 s and a drawn screen (no browser question; the one place the lab
  replaces browser functions, only while on; Undo and the lab off restore them; kept per tab in `lab:fakeMedia` and
  switched on again when the lab mounts). `friends.voice` / `voiceAll` / `mute` / `camOff` / `leaveVoice`: a fake
  friend runs its own `P2pVoice` (drawn camera with its name, its own beep pitch) through its own room connection
  (`FakeFriend.listeners` gets every server message: `signal`, `members`, `welcome` → `resume`; `FakeFriend.leaving`
  closes it), so cameras and voice of several people are real direct connections inside one page; refused when the
  room's voice is not p2p (`FakeFriend.voiceMode`). `ext.pretend [old]` sets `data-swm-extension` / `data-swm-compat`
  (+ `data-swm-lab-ext`, kept in `lab:fakeExt`; reload for the update dot); nothing answers the film tab. Status rows
  show each. `labPeer`'s words live in the lab chunk (`lab-text.ts` `peerWords`, set by `setPeerWords` when the lab
  mounts), saving 0.17 kB of the room page. Harness `scripts/harness/lab-ai/run.cjs` (EN + TR, in CI's Test Lab step): the manifest, data attributes,
  results after a run and a reload, search in both languages, 🗺 and 🤖, the test camera / mic / screen, a fake friend's
  drawn camera reaching me, mute / camera off / leave voice, the pretend extension, the real functions back when off.
  **🎬 Video & network (DL4, `ui/lab-video.ts`, part of the lab chunk):** accidents on this tab's own side only, through
  `DebugRoom.lab` (`RoomLab` in `debug-lab.ts`, filled by `room.ts`): `net.drop` (my connection breaks and stays down N s,
  `RoomConnection.labDrop`), `net.restart` (reconnect now with my member id, as after a deploy), `net.slow` (every
  message in and out waits N ms, `labLatency`; undo), `net.http` (force the HTTP fallback, `labForce`; undo), `net.normal`,
  `video.drift` (my video N s off the room as our own seek, `SyncEngine.labDrift`: the drift correction must bring it
  back), `video.stall` (my video counts as stuck N s, `labStall`: the room waits), `video.adFilm` (queues the
  film-server's `/preroll` page, local server only). The connection / engine hooks are inert unless the lab calls them;
  turning the lab off resets latency and a forced fallback, and removes `window.__swmLab` (it used to stay). Harness
  `scripts/harness/lab-video/run.cjs` (27, in CI).
  **🧪 Scenarios (DL5, `ui/lab-scenarios.ts`, part of the lab chunk):** one-click scripted checks with ✓ / ✗ per step, run
  with the fake friends and the 🎬 accidents: `basics` (a friend joins, writes, pauses / plays the sync test, leaves),
  `wait` (a stuck friend: the room waits and plays on), `knock` (host only: the door on, a friend knocks, Let in on their
  card), `private` (a private line reaches the first of two friends only), `reconnect` (my connection drops while a friend
  writes: back with the same member id, the line arrives), `away` (a friend's phone locks: "🌙 Away", no chat line, back as
  the same person; last, because its 4 s would end the 12 s sync test before `sourcesDock`), `selfTest` (fails on purpose). A scenario stops at its first ✗
  (the rest "–"), a failed one is a red log line, and it always cleans up (its friends leave, a setting goes back).
  A scenario that needs a playing video (`withVideo`) starts a fresh sync test when the current one has less than
  `TEST_RUNWAY_S` (8 s) left at the room's time (`playback().left`): one played past its 12 s end can't play on.
  New scenario: a `Scenario` in `SCENARIOS` with steps that throw on failure (`ctx.until`, `ctx.memo`, `ctx.cleanup`);
  they use only `DebugRoom.lab`, the friends (`FakeFriend.heard` keeps the chat they received) and the page. Harness
  `scripts/harness/lab-scenarios/run.cjs` (in CI).
  **Games (DL3a, Game Studio):** `games/lab-tools.ts` is loaded only with the lab on (the games stage imports it
  dynamically when `swm:debug` is set, so it is not in the room page's budget; the side games' chunks import it). The hall's
  commands (`games.open.<kind>` for every table and side game, `games.speed` ×10 side-game time (each tick runs `labTicks()`
  times, still capped like a real second), `games.together` "pretend a friend is here" (`labRoom` gives the side games one
  other person, "Lab friend"; nothing is sent), `games.restore`); each side game registers its own while its window is open
  (`registerSideLab`): Snack Bar `snackBar.coins` / `.customer` / `.receipt` / `.badges` / `.place` / `.upgrades` (open recipes + all staff) / `.levels` (every stand to 30), Window Garden
  `garden.grow` / `.dry` / `.bloom` / `.seeds` / `.hybrid` / `.sky` / `.rain` / `.visitor`, Five Frames `fiveFrames.answer` / `.day` / `.category` (FW1: a category or `daily`; logs its word count, hint and today's word).
  **Sandbox:** before a game's first cheat its real save is copied to `lab:real:<key>` (localStorage only, never synced);
  `games.restore` writes every copy back through `save` and fires `swm-lab-restore`, which the open games reload from.
  Harness `scripts/harness/lab-games/run.cjs` (25 checks, in CI). **Server powers (DL3b):** only a local test server has
  them: `wrangler dev --var SWM_LAB_SERVER:1` (CI's local server and `npm run dev`) AND a localhost address
  (`apps/server/src/lab.ts` `labServer`, each object's `this.lab`); the flag is never in `wrangler.jsonc` or the deploy.
  LABWAKE: an object rebuilt after hibernation (≈ 20 s quiet, wrangler dev too) has no request, so `labOnRequest` keeps
  the yes in the object's storage (`swm:lab`, written only on a lab server) and a lab message reads it back with
  `labRemembered` (only while `SWM_LAB_SERVER` is set); `lab-server.mjs` checks a lab message after 25 s of quiet.
  **LAB2 (0.9.97.108, the owner's test round):** every 🎮 command answers honestly: a command that needs a state says
  why it can't run now (`available`: a game going, the battle / race on, a seat taken), and the server-power ones say
  "local test server only" off localhost (`games/lab-server.ts` `labServerHere`, `LOCAL_ONLY`). **🤖 friend at a table**
  (`games/lab-table-friend.ts`, loaded on first use): `games.friend` seats a pretend player at the open Quiz, Draw &
  Guess, Last Heart, Duel or Sea Battle table (its own random `cid`, the normal hello through `openSocket`, "🤖" in its
  name; at the Classics it points to Stub; CI13: always a WebSocket, `force: 'ws'`, never this tab's HTTP fallback,
  whose long polls, one per friend, starved the page's own past Chromium's six connections per host; the room's fake
  friends in `ui/lab-friends.ts` likewise, `labForce('ws')`; `games-sweep` `HTTP=1`). It answers questions, draws a circle / guesses words, checks or calls,
  presses Ready and tries real words, places a fleet and shoots; it never presses Start. CI10: `games.friend` and
  `games.seats` first wait (up to 10 s) until this tab's own table page has been answered on its connection
  (`games/answered.ts` `tableAnswered`, set by `link-watch.ts`): a friend connected first would become the table's host
  and the person could not start. GMP2: `games.seats` seats three
  friends at a Sea Battle or Duel table (four players with me); a third or later friend takes a seat with `sit`, and in
  Sea Battle it names a `target` (any fleet still afloat but its own). `games.friendQuiet` (no message
  for 2 min: the table marks it offline at ≈ 90 s), `games.friendLeave`. Shortcuts: `quiz.toEnd` / `draw.toEnd` (skips
  every phase to the result card, local server), `snackBar.milestone` (popcorn one level below its next milestone, with
  the coins for it). The tables' commands carry their names (`Masa aç: Bilgi yarışması`). Harnesses
  `scripts/harness/lab-games-all/run.cjs` (every command, laptop / phone × EN / TR; `LIVE=1` on a live-like host:
  local-only ones say so) and `scripts/harness/lab-table-friend/run.cjs` (the friend at each table), both in CI's
  `games-more`. The owner's steps: `archive/status-history.md` "Test round with the Lab: games".
  Messages: room `{t:'lab', op:'tipjar'}` (the tip jar fills, for an hour; elsewhere `bad_message`), Classics
  `{t:'lab', position}` (`games/lab-positions.ts` `LAB_POSITIONS`: chess `mate1`, dama `chain`, backgammon `bearoff`,
  each checked by its board's state check; a player; elsewhere `lab_off`), Quiz / Draw `{t:'lab', op:'skip'}` (the phase
  ends now; elsewhere `lab_off`). Lab commands: `classics.position.<name>`, `quiz.skip`, `draw.skip` (registered by the
  table pieces while mounted), `games.tipjar`. e2e `lab-server.mjs`: with `LAB_SERVER=1` (CI's local run) they work;
  in the live run after every deploy every one is refused and nothing changes.
- **Move to another device (0.9.96.4, card "Move my things to another device"):** Settings → Me → 📲 Move
  (`#settings-move`; card SIMP1 took it out of the profile menu)
  or the other device's QR (`/#move=<code>`, `app.ts` `openMoveFromHash`, also on `hashchange`) → `ui/move-device.ts`
  (lazy chunk + `move-device.css`, own texts). Shared `move.ts`: `MOVE_KEYS` (snackBar, windowGarden, fiveFrames,
  savedRooms, stickerCollection, name, avatar; nothing else ever moves), `packMove` (emoji images dropped oldest
  first above `MOVE_MAX_CHARS` 900 k), `decodeMove`, `mergeMove` (games keep the save that got further:
  `progressOf`; saved rooms joined by id, newer name (`cleanRoomName`), `mine` kept, ≤ 20; emoji collection joined,
  only `isStickerData` (raster, no SVG), ≤ 12; name (`cleanName`) / avatar (`isAvatar`) only fill empty ones; SEC8-10,
  review 8 R8-15). The receiver writes nothing until it presses "Take them" (`data-move="take"`; "No" =
  `data-move="keep"`): a `#move=` link someone sent may come from their device. Server `move-link.ts` (`MoveLink`, binding `MOVELINKS`, migration `v8`,
  `/api/move/<code>/ws?role=send|get`, `guardSocket` so `CONNECT_LIMIT` counts every try): the sender waits (10 min
  alarm), a receiver is announced (`asking`) and nothing moves until the sender's person presses Send (`send {data}`;
  `refuse`), the text is handed over once and both close; `taken` 4009, `none` 4404, `busy`, `refused` 4403; nothing
  stored. Tests: unit `move.test.ts`, e2e `scripts/e2e/move.mjs` (12), harness `scripts/harness/move/run.cjs` (13).
- **Browser blocks direct connections (0.9.91.17, `packages/shared/src/ice-watch.ts`):** with Chromium's WebRTC policy
  "Disable non-proxied UDP" (Brave / Vivaldi setting, uBlock Origin's WebRTC option, Opera's VPN) no ICE candidate is
  gathered and a connection stays "new" forever (never "failed"). `watchIceBlocked` on every voice and stream peer
  connection reports "gathering complete with zero candidates" → `onBlocked` → once per page a 15 s hint
  (`voice.blocked`) with the fix per browser; on the film page offscreen sends `{op:'blocked'}`. Test:
  `scripts/harness/voice/blocked.mjs` (Playwright's Chromium: the full Chrome binary ignores
  `--force-webrtc-ip-handling-policy`; `POLICY=default` is the control run). Browser research: `browser-support.md`.
- **Video chat (0.9.63, peer-to-peer only, on the site):** 📷 in voice → `P2pVoice.setCam` (320×240, 15 fps,
  **Card ALT3 (27 Nov 2026): the in-place overlay is gone, and with it the film page's own voice and cameras (`offscreen.ts`, `mic.html`, `ui/voice-ext.ts` / `ExtVoice`, `shellDeviceCheck`, the `offscreen` permission, `{type:'voice'}` / `caps` voice): the film tab's layer mirrors the room tab's one voice connection (see "The film tab's overlay"). The film-page parts below are history.** 
  ≤280 kbit/s; the video channel is always created with the connection, turning the camera on/off only does
  `replaceTrack`, no renegotiation; old versions' audio-only offers have no video). Member `voice.cam` (no version
  bump), `{t:'voice', on, mic, cam}`; no video on the Cloudflare path. Site: tiles (`#voice-cams`, my own preview
  a mirror for a front camera or a webcam, card CAM11); **0.9.81 free windows** (`ui/cam-float.ts`, user's request): the same tile set lives in the card
  ("⧉ Serbest bırak"), in a floating window on the page (drag anywhere, resize from the bottom-right corner, "−"
  minimizes, "⤓" puts it back in the card, double-click resets position; `localStorage` `opt:camFloat`,
  `camFloat:spot` as a ratio) or automatically inside `.player-wrap` in fullscreen (separate spot `camFloat:fsSpot`).
  Videos are replayed after moving. **0.9.85 (Meet/Discord-style, owner's request):** in the floating window and in
  fullscreen, round 🎙 / 📷 buttons under the tiles (`.cam-controls`; they press the card's own buttons; red = off); the
  window resizes in both directions (`Spot.h`, `.sized`: tiles fill it); **M** toggles my mic on the site. Clicking a
  face in the "Birlikte" card or a camera tile (a still click, not a drag: `onTileClick`) opens the **person menu**
  (`.person-pop`, an island in the shell; on myself (0.9.88): mic / camera on-off, leave or join voice, "change my name and
  avatar"): volume for me 0–100 % and "mute for me" (`localStorage` `voiceSound`, by
  person = name + avatar; in the shell sent to offscreen as `{op:'volume'}`, old extensions ignore it; **VOL1**, owner 17 Dec
  2026 "as Discord does": on a phone the faces open the People sheet, and there a person in voice (picture or name,
  `li.ph-person-open`, `.person-name-box` role button, `phone-room.ts` `markPeople`, both in voice: the face's
  `data-in-voice`) closes the sheet and opens this menu as a bottom sheet; iPhone / iPad Safari ignore `audio.volume`, so
  `ui/voice-gain.ts` plays a turned-down voice through a Web Audio gain with its `<audio>` muted, built only for a level
  between 0 and 1 and full volume while the engine waits for a tap; Test Lab `voice.volumes` (`gain on` / `gain off`
  tries that path anywhere), harness `phone-volume`), "📌 show
  their camera big" (`.cam-tile.pinned`, first and full width; this tab only), "🙈 hide myself" on my own tile
  (`opt:hideSelfCam`, others still see me), and for the host "🚪 remove from the room" (same kick + confirm as the
  people list). In the shell the floating window is `data-island` (visible over the hole); while
  dragging, the `swm-layout` event updates the island immediately. The old `#cam-dock` is gone.
  **0.9.90.5 camera layout 2 "free tiles" (owner's choice, proposal https://claude.ai/artifact/UPW29vM3kkGvWKD9hkBTrm):**
  floating / fullscreen cameras default to `opt:camLayout` = `free`: the box (`.voice-cams.free`) covers the page or
  the video and lets clicks through; every tile is its own window (drag, corner `.cam-tile-resize` both ways, double
  click = back in line, touched tile comes to the front); places per person (`tile.dataset.person` = name|avatar) in
  `camTiles:spot` / `camTiles:fsSpot` (at most 30, no x/y = attached: since 0.9.91.7 the automatic column hangs under
  the pill (above it when the pill is in the lower half) and follows it while the pill is dragged). A
  pill (`.cam-pill`, own spot `camPill:spot` / `camPill:fsSpot`) holds 📷 N, "👁 N" (hidden cameras), ⊞ line up (keeps
  widths), ↺ reset, ▣ / ⊡ switch to the old single window (`group`), −, ⤓ and the 🎙 / 📷 buttons. In the shell the box
  is not an island, each tile and the pill are (`room.ts` `reportLayout` reads `.free` children inside the hole). Person
  menu: in the free layout size presets (small / medium / large, `camWindow.setSize`) instead of "show big"; "show
  big" now also works on myself; "🙈 hide their camera (for me only)" (`localStorage` `camHidden`, back via the menu or
  "👁 N"). A person whose connection drops keeps their tile for 12 s with "📶 yeniden bağlanıyor" (`ghosts` in
  `ui/voice.ts`; only when the member left the room, not on camera off / leaving voice). In fullscreen, idle controls
  make tiles 85 % and the pill 30 % opaque. Tests: `voice/run.mjs` (53 checks), `voice/shell.mjs`.
  **0.9.90.8 (owner's feedback):** while I'm in voice the floating / fullscreen box stays even with no camera tile
  (`camWindow.update(n, hidden, inVoice)`: the pill with 🎙 / 📷 stays; in the card an empty box still goes away); the
  pill grows / shrinks from its corner (`.cam-pill-resize`, `transform: scale` 0.7–1.8, `camPill:scale`, ↺ resets it);
  a 🖥️ button in the pill presses the stream card's own buttons (share my screen / ⏹ stop mine / ▶ watch someone's).
  **0.9.93.3 (owner):** the one window is at least wide enough for its cameras side by side (`ROW_TILE_W` 150 px each,
  up to three, at most `ROW_MAX_SHARE` half of its container) and the fullscreen default is 26 % wide (it was 15 %:
  in fullscreen the cameras stacked in a narrow column). Test: `scripts/harness/cam-fs/run.cjs`.
  **Card NP1 (owner's C2, like Meet):** the one window starts at the video's bottom-left corner (the page: `.player-wrap`'s
  box; fullscreen: the video), `PLAYER_BAR` (72 px) above the video's bottom edge so the player's own bar stays free,
  on a computer and a tablet (phones have the camera row). A spot that was never moved is not saved (`camFloat:spot` /
  `camFloat:fsSpot` absent or `'null'`), so the default follows the video's size; double-clicking the bar brings it
  back there. Layout harness: "camera: starts at the video's bottom left, above its bar".
  **0.9.91.16 spotlight:** in the one-window (group) layout a pinned camera fills the left and the others sit in a
  4:3 strip on the right (`.cam-grid.spotlight`, `--cam-others`, set in `cam-float.ts` `markTiles`); the old
  "full width + span 2" pushed the others out of a sized window. The share menu lifts the side panel over the
  floating cameras while it is open (`.side:has(.live-menu:not([hidden]))`).
  **0.9.90.6 pre-join check (`ui/voice-check.ts`):** "Sese katıl" (not in the shell) opens a
  small window: camera preview (only when "Kameram açık girsin" is ticked), my voice level, mic / camera / speaker
  selects (`enumerateDevices`; speaker only where `setSinkId` exists), "Mikrofonum kapalı girsin", "Kameram açık
  girsin", "Sese katılmadan önce bunu sor". Saved in `opt:micDevice` / `opt:camDevice` / `opt:speakerDevice` /
  `opt:joinMuted` / `opt:joinCam` / `opt:voiceCheck` (`skip`). P2pVoice / VoiceClient get `getMic` / `getCam` that
  open the chosen device (exact id, falls back to the default when it is gone); voices play through `applySpeaker`.
  "🎛 Mikrofon ve kamera seç" on myself opens the same window (settings mode); in voice a new mic switches in place
  (`P2pVoice.switchMic`: `replaceTrack` on every connection, nobody sees me leave), a new camera re-opens it.
  `joinVoice(mic, quiet)` hides that ExtVoice's `join` takes `(quiet, mic)` (calling `join(mic)` on the film page
  turned a muted mic back on after a reconnect, fixed here). Tests: `voice/run.mjs` 58 checks.
  **0.9.91.15 film page devices (owner: "my mic is quiet on the film page"):** device ids are per origin, so picks are
  also saved by label (`opt:micName` / `opt:camName` / `opt:speakerName`, `devicePicks()`; older id-only picks get
  their names once on the site, `rememberDeviceNames`); ExtVoice posts `{op:'pick', devices}` before each join and on
  a change; offscreen opens the device with that label (exact id, default if gone), moves the mic in place
  (`switchMic`) and sets the speaker. "🎛" on myself in the shell asks offscreen for `{op:'devices'}` (labels only) and
  opens `shellDeviceCheck`. `mic.html` asks microphone + camera in one prompt (audio only if that fails), and the
  site's pre-join check asks both at once when both are still unanswered and the camera is wanted. Test:
  `voice/shell.mjs` (🎛 lists the extension's mics, voice survives a switch).
  **Voice without a microphone (card VOICE-LISTEN, 1 Jan 2027):** "Just listen, without a microphone" in the pre-join
  check joins with no microphone at all (`P2pVoice.join(mic, listen)`, `listening`); the sound line is made both ways, so
  `speak()` (🎙, push-to-talk, the phone remote) puts a microphone on it later and nobody sees me leave. When no
  microphone opens, the check says why, ticks it by itself and its button becomes "Just listen"; after "don't ask
  again" the check comes back once for that. Saved as `opt:joinListen` (not when only a missing microphone ticked it)
  and `voiceMic:<room>` = `none`, so a reload comes back listening without asking for the microphone. Not on the film
  page (`canListen` needs `speak`). Test Lab: `voice.blocked` tells `listening`. Test: `voice-listen/run.cjs`.
  **On the film page (0.9.65):** cameras run in offscreen (`voice` `cam`; without permission `mic.html?cam=1`);
  incoming streams + my own preview (`me`) reach the site in the overlay through a **local WebRTC bridge**
  (`{op:'loop'}`: offscreen makes the offer, `cams` = mid → member; the bridge restarts on every change; no `data` = no
  camera). Old extensions don't send `caps.cam` → button hidden. My own voice level: a bar under 🎙 (`LevelMeter`
  "me"; in the extension offscreen `me`). At most `CAM_MAX` (6 since VC4) cameras at once (server `cam_full`). **Limits always
  visible** (user's request): "Seste 3/8 · 📷 1/6" in the card, yellow at the last slot, red when full; a full button is
  dimmed (`.is-full`) and pressing it explains why (peer-to-peer, upload speed) via `flashHint`. Tests:
  `voice/run.mjs` (camera frames are counted), e2e `voice.mjs` (cam_full).
  **Card VC4 (owner, 21 Nov 2026: 5 in voice and 4 cameras ran without trouble):** `VOICE_MAX_P2P` 6 → 8, `CAM_MAX`
  4 → 6 (server-checked; no protocol bump: only the numbers change, old clients just show the old maximum). What we
  recommend is `CAM_RECOMMENDED` (4) cameras and `VOICE_RECOMMENDED` (6) people in voice: past either, `crowdNote` in
  `ui/voice.ts` (on every `members`) puts one grey line in the chat (`voice.crowdNote`, EN + TR, "…we recommend up to 4
  cameras and 6 people in voice"), once per room in this browser (`localStorage` `voiceCrowd:<room>`). It is a local
  line through `VoiceRoom.note` → `chat.note()` (a `system` line with `note: true`, class `.chat-note`), shown even
  while room activity lines are hidden (`.hide-events` skips it, the "no messages yet" text hides for it). Test Lab
  `voice.crowdNote` (📊; `[cameras] [people]`, `reset`); e2e `voice.mjs` (8 voices / 6 cameras accepted, the 9th / 7th
  refused); harness `cam-grid/run.cjs` part 4; shots screen `voice-crowd-note`; the help page states 8 and 6.
- **Cameras on phones (card CAM1, the owner's test with a friend):** a second capture of the camera while the voice
  camera is live froze or blacked out what the others saw on phones, so the pre-join / 🎛 window shows the live camera
  (`voiceCheck({ live })`) and a pick switches it in place. `P2pVoice.switchCam(open)`: the new track goes into every
  connection with `replaceTrack` (no renegotiation, the camera never goes off for the others; a phone that can't open
  two cameras gets the old one closed first), while it runs `{t:'voice', …, switching: true}` (optional field,
  `MemberVoice.switching`, the server keeps it only with `cam`) shows "Camera changing…" over that picture; a camera
  track the system ended is reopened (`watchCam`, ≤ every 5 s). **Card CAM9e (owner, 23 Nov 2026):** a phone that
  switches apps or opens the notification shade gets no camera while hidden, so an `ended` heard then waits; when the
  page shows again (`visibilitychange` / `pageshow`, `ui/voice.ts` `recoverCam`) `VoiceP2P.recoverCam()` reopens a camera
  meant to be on whose track ended or stays muted (`camNeedsReopen`, `cam-quality.ts`, unit-tested) and puts it back in
  place (`switchCam`, `replaceTrack`, no renegotiation). Test Lab `voice.camHide [s]` (the track ends, the page "shows"
  after s s); harness `cam-phone` part 6. `ui/cam-watch.ts` watches every camera picture (tiles,
  the phone's row and sheet): replays a paused one, on `unmute` and `visibilitychange` at once, "Waiting for the
  picture…" (`data-cam-note`, CSS `::after`) after 2 s without a frame, a fresh `srcObject` after 5 s. **Card CAM11
  (owner, 30 Nov 2026; replaces UX7's "never a mirror"):** my own preview from a front camera or a laptop webcam is a
  mirror on my screen, like Meet / Zoom, whatever the phone's camera app does; a rear camera is not. `mirrorMine(track,
  chosenName)` (`ui/cam-mirror.ts`): `getSettings().facingMode` (`environment` → no, `user` → yes), else the track's
  label or the camera picker's choice (`opt:camName`) with "back / rear / environment / world / arka" → no, else yes.
  voice.ts `renderCams` decides it again on every render (a front ⇄ rear switch follows) and sets `html.cam-mirror`;
  room.css flips `.cam-tile.mine video`, `.seat-cam.mine`, `.face-cam.mine`, `.person-cam.mine`; the check window's
  preview gets `.voice-check-video.mirror` from its own track; the call window (CAM12) flips my tile (`.pip-tile.mirror`).
  Only on my screen: what the others get is never mirrored; the group photo's live preview flips my face too
  (`FaceSource.mirror`, recap-photo.ts `liveSource`, drawn flipped in `drawFrame`) but the PNG (`shoot`:
  `createImageBitmap` of the picture as sent) never is. Settings → Sound & camera → "Mirror my video" (`#opt-cammirror`, `opt:camMirror`, default
  on, per browser; a change fires `swm-cammirror`). `html[data-swm-cam-facing]` stays for the lab and the harness.
  Test Lab `voice.myCamTransform` (`facing`, `mirror`, each of my pictures' transform). Harness `cam-phone` part 4
  (webcam and phone front camera mirrored, the setting off / on, rear not, others never). The phone's faces strip
  has 🔄 `#strip-flip` (camera on, 2+ cameras; also "Switch camera" in my person menu) cycling the device's cameras.
  Test Lab: `voice.switchCam`, `voice.camPause` (🎬), "My camera" / "Camera pictures" (📊). Harness
  `scripts/harness/cam-phone/run.cjs` (computer + iPhone 13, in CI).
- **Compact Together card beside a game (card TG1, owner, 19 Nov 2026; automatic compaction removed by card ROOM2 (8),
  owner 2 Dec 2026: "the voice / people box keeps its normal size"; GL4's `clearOfTogether` already places the window
  below the card, so Join voice and Share stay clear. Since BLOCK2 `ui/together-compact.ts` is a lazy chunk of the Test
  Lab's (`togetherLab`), outside the room's first download; nothing watches the window any more;
  `together.compact` still reports `gameOverPanel`; the harness checks the full card beside three side games and a
  table, in and out of voice. What follows is the TG1 design kept for `on`):** a side game's free window lines up with the
  side panel down to the message box, so at 1366 a tall one (Five Frames) covered "Join voice" and "Share".
  `ui/together-compact.ts` (`watchTogetherCompact`, from `room.ts`) watches `#game-stage` (its `hidden`, `style`,
  `data-place`; the stage arrives with the games chunk, so `body`'s children are watched too) and window resizes: while
  the window lies over at least half the side panel's width (not on a phone), `#together` gets `.compact` (room.css): a
  grid with the title, small faces (28 px, no names) and the counts in one row, the actions in one row (push-to-talk's
  switch and the headphones hint hidden; in voice Share shows its icon only, its name kept as `title` and for screen
  readers). The share menu lifts the side panel over the game window (`z-index` 960) while open. Test Lab
  `together.compact` (🎬; `on` / `off` / `auto`, reports compact, game over panel, Join / Share clear). Harness
  `scripts/harness/together-compact/run.cjs` (`site-more` job), shots screen `together-compact`. Since TG2 the compact
  card is the faces in one row and the six icon buttons + Share in the next.
- **A cleaner Together card + 🔊 sound settings (card TG2, owner, 21 Nov 2026):** `#together` has no title (its name
  stays as `title` / `aria-label`) and no "Voice 1/8 · 📷 0/6" counter (VC4's chat note says when a room has many;
  a full room still dims Join, and pressing it explains; `voice.limit` / `camLimit` / `lastSeat` texts removed). In
  voice the row is 🎙, 🎧, 📷, **🔊** (`#voice-sound`) and **Leave** (`#voice-leave`), all line icons with names
  (`data-i18n-title` → `title` + `aria-label`), then **Share** (`#live-share`, screen icon only, no "▾"), one row on a
  computer (`.together-actions` no wrap unless a stream's line is shown; buttons 8 px side padding, 4 px gaps).
  🔊 opens `#sound-pop` (`role="dialog"`, `data-island` so it shows on the film page, absolute under the buttons
  inside the card): push-to-talk switch (`#voice-ptt`, `opt:ptt`), its key (`#voice-ptt-key` row, only while on;
  card PTT1), 🪟 Talk window (PTT1), **voices volume** (`#voice-out-volume`, 0–100, `opt:voicesVolume`, a factor in
  `volumeOf` for every voice here, also the extension's volumes on the film page), "🎛 Microphone, camera and speaker"
  (the existing device check: `changeDevices` / on the film page `changeShellDevices`) and a note that noise
  suppression and echo cancellation are always on (`AUDIO` constraints; no switch: Chrome doesn't reliably change
  them on a live track). No mic input volume (auto gain control levels it; a gain stage on the sent track would be
  new audio processing). Esc, ✕, 🔊 again, a click outside or leaving voice closes it; focus goes into it on open and
  back to 🔊 on close. Phones keep their own strip (push-to-talk stays computer-only). The profile menu is unchanged
  (language, shortcuts, name, avatar, theme, recaps, links: nothing of sound lives there). Test Lab `together.layout`
  (🎬; every visible control with name and size, unnamed ones, ones outside the card, whether the old title /
  counter is back; `sound` opens the window and says whether it fits). Shots `together`, `sound-settings`; harnesses
  `together-compact`, `live-card`.
- **Cameras on a laptop (card CAM2, the owner, 19 Nov 2026: "the camera doesn't show on my laptop"):** three causes,
  all fixed. (1) The camera window's "−" (`opt:camFolded`) was remembered for good, so every later camera came as a bare
  "📷 1" strip: `createCamWindow` opens the window whenever cameras come back after none (`update`), and `reveal()`
  opens it when my own camera turns on (`camOpened` in `voice.ts`); "−" still folds while cameras stay. (2) A refused
  camera said one vague line for 6 s, placed at the card's 📷, which was still hidden while a quick 📷 joined voice (so
  it sat in the page's top-left corner): `camFailed` names the reason from the browser's error (`camErrorKey` in
  `voice-devices.ts`: `voice.camBlocked` / `camBlockedPhone` / `camBlockedSystem` ("Permission denied by system") /
  `camBusy` (`NotReadableError`) / `camNone`, else `camDenied`) for 12 s next to the 📷 pressed (`camFrom`; else the
  card's, a quick 📷 on screen, the join button); the pre-join window's preview says the same. A refused microphone says why the same way (night 17 Dec 2026: an Android Chrome without the system permission said "try again in a moment"): `micErrorKey` (`voice.denied` / `micBlockedPhone` / `micBlockedSystem` / `micBusy` / `micNone`, else `voice.failed`) for the join button and the check window; `cam-laptop` checks three refusals. (3) Someone who left voice
  and joined again waited ~11 s for the others' voice and camera when the other side made the offers: that side kept
  the dead connection (`connectionState` says "connected" for seconds) until it failed and was retried. `P2pVoice.peer`
  watches the DTLS transport: the other side's goodbye (`state` "closed") closes the connection at once (no call from
  there: the goodbye comes before the room's voice list, and an offer to someone not in voice is never answered; the
  next `sync` calls them). Test Lab `camera.open` (🎬; a drawn picture instead of the camera, `fold`, or a refusal
  `blocked` / `system` / `busy` / `none`), 📊 "Camera refused" / "Camera window: folded". Harness
  `scripts/harness/cam-laptop/run.cjs` (1366 and 1920, `site` job); `scripts/shots.cjs` screens `camera-on`,
  `camera-refused` (the shots' browser has a fake microphone and camera).
- **Camera window: start framed, any edge, a real grid (card CAM3, owner 21 Nov 2026):** (1) the layout switch is
  saved under a new key `opt:camView` (`free` / `group`); the old `opt:camLayout` is no longer read, so every browser,
  old or new, starts in the one window ("framed") and the free layout stays one press away. (2) Eight resize handles
  (`handles()` in `ui/cam-float.ts`, `data-edge` n / s / e / w / ne / nw / se / sw): on the one window `.cam-edge`
  (the "se" one keeps the old `.cam-resize` grip), on free tiles `.cam-tile-edge` (the "se" one is `.cam-tile-resize`).
  The opposite edge stays put (`resized`); a side handle of the one window changes only its width, a handle with a
  top or bottom sets its height (`.sized`). A free tile always keeps 4:3 (its larger pull leads; a saved `h` from
  before is ignored), so only `x`, `y`, `w` are saved. A redraw during a pull no longer puts the piece back (`apply`
  returns while `drag` is set). The default width rule (`ROW_TILE_W`) applies only to the never-moved default.
  (3) The grid: `packages/shared/src/cam-grid.ts` `camGrid(n, w, h, gap, ratio)` tries every row count, splits the
  tiles as evenly as possible with the extra ones on top (`splitRows`: 5 = 3 + 2, 7 = 3 + 2 + 2, never 3 + 3 + 1) and
  keeps the count that gives the biggest 4:3 tile (ties: fewer rows); `camGridBoxes` centres each row and the grid.
  `layoutGrid` in `cam-float.ts` places the tiles absolutely in `.cam-grid` (no set height: the grid is as tall as it
  needs at most ¾ of its width; a set height: it fills it). A pinned camera (spotlight) takes the left ¾ and the
  others form their own grid in the right strip (the old CSS spotlight rules are gone). Videos use `object-position:
  50% 30%` so a crop takes the sides and the bottom first. How others tile (read 21 Nov 2026): Google Meet's auto /
  tiled view picks the column count from the window's shape for the biggest tile and centres a shorter last row;
  Zoom's gallery fills equal rows and centres the last; Discord packs equal 16:9 tiles row by row; all keep every tile
  the same size and shape. Unit test `cam-grid.test.ts` (1–8 cameras, three shapes); Test Lab `camera.grid` (🎬, 0–8
  drawn cameras with no one in voice: `labGrid`, answers the rows and tile sizes); harness
  `scripts/harness/cam-grid/run.cjs` (`site` job: fresh and old profile start framed, 1–8 cameras at three shapes,
  all eight handles, free tile edges keep 4:3); `scripts/shots.cjs` screens `camera-grid`, `camera-grid-4`.
- **Camera window: cameras fill it (card CAM4, owner 22 Nov 2026; research `docs/internal/research/camera-ui.md`;
  the "fill ~90–95 %" rule and "a shorter last row gets bigger tiles" are replaced by CAM10's one tile size, below):**
  measured before: the framed window was 62–83 % camera (1–6 drawn cameras at 1366 / 1920; a fixed title bar, 6 px
  padding, every tile forced to 4:3). Now ≥ 90 % (91–95 % measured). (1) **Fill:** `camFill(n, w, h, opts)` in
  `packages/shared/src/cam-grid.ts`: every row spans the width, all tiles share one shape between `minRatio` 1 and
  `maxRatio` 16:9 (the space's height decides it), so a shorter last row gets bigger tiles instead of empty corners
  (5 = 3 small + 2 big); the picture is cropped to fill (`object-fit: cover`, `object-position: 50% 30%`; a 4:3 camera
  loses at most a quarter, `cropShare`); the row count with the most cover minus half a point per point of crop wins
  (ties: fewer rows); `rowCount` forces a strip. `camNaturalHeight(n, w, maxH, { minTileW })`: a window with no set
  height is as tall as its rows of 4:3 tiles, with as few rows as keep each tile ≥ `minTileW` (cam-float passes
  max(120, 9 % of the page); QA-12: never more than a near-square grid allows, so a narrow window on an upright tablet
  gets 2 × 2, not one tall column). A fresh window's width grows with the count (`DEFAULT_SHARE`: 1 → 20 % of the page,
  2 → 30 %, 3 → 36 %, 4 → 30 % as 2 × 2 …, ≤ `ROW_MAX_SHARE`; fullscreen × 1.3). (2) **Chrome:** `PAD` 3 px frame,
  `TILE_GAP` 4 px; the title strip (`.cam-bar`) lies over the top of the pictures (absolute, a dark gradient) and shows
  on `:hover` / `:focus-within` / `.dragging`, always on a touch screen with no mouse (`html.is-touch:not(.has-mouse)`)
  and while folded. The resize handles sit above it (`z-index: 5`). (3) **Hug:** `hug(anchor)` shrinks a window with a
  set height (`.sized`) to the space its tiles use (`usedNow`): when a resize ends (the side opposite the pulled handle
  stays) and on every `apply` (a camera came or went: the edges nearer the container's edges stay; the saved size is
  not changed, so it never ratchets smaller). Every handle now sets the size: a side handle (n / s / e / w) resizes in
  proportion (the window keeps its shape; n / s grow sideways from the middle), corners give any shape, then hug.
  (4) **Pin / hide on the tile:** `tools()` adds `.cam-tile-tools` (📌 `.cam-tile-pin`, 🙈 `.cam-tile-hide`, bottom
  right, shown on hover with a mouse or with the keyboard inside) to every tile; `onTileTool(tile, 'pin' | 'hide')`
  in `ui/voice.ts` does what the person menu does (pin for me; hide myself `opt:hideSelfCam`; hide for me
  `camHidden`). Hiding myself now counts in "👁 N", whose click also shows me again. 📌 shows with 2+ cameras, not in
  the free layout or a strip. Pinned: the big picture takes ¾ of the width (a wide window) or of the height (a tall
  one, the others in one row underneath). (5) **Strip (▭ / ⊞, `.cam-strip`, `opt:camStrip`):** one row (a column when
  the window is ≥ 1.2 × taller than wide), a fresh strip `STRIP_TILE_W` 128 px per camera; toggling keeps the place
  and drops a set height. Phones: unchanged (the floating window is hidden there; the phone room has its own camera
  row). Test Lab `cam.layout [1–8] [grid|strip|pin] [W×H]` (🎬: drawn cameras, optionally the window pulled to W×H,
  answers the window size, % camera and rows; drawn tiles' 📌 / 🙈 work locally, `labLayout` / `labFill`). Unit test
  `cam-grid.test.ts` ("camera fill (CAM4)"); harness `cam-grid/run.cjs` (CAM3 checks now allow square–16:9 tiles,
  equal within a row, ≥ 90 % camera after every pull, side handles keep the shape; `cam4()`: 1–6 fresh ≥ 90 %, hover
  strip, 📌, 🙈 + "👁 1", ▭ / ⊞, a 900 × 200 pull hugs); `scripts/shots.cjs` screens `camera-1` … `camera-6`,
  `camera-pin`, `camera-strip`, `camera-hover`. Room JS budget 146.5 → 149 kB (`size-budget.mjs`, with SRC3: 147.7).
- **Camera tiles like Meet / Zoom (card CAM10, owner 26 Nov 2026, answering QA-S2 / QA-S3 of
  `docs/internal/qa-sweep-25nov.md`; replaces CAM4's "fill ~90–95 %" rule):** every tile has **one size**.
  `camFill` (`packages/shared/src/cam-grid.ts`) no longer lets a shorter last row grow: `rowsIn` gives all tiles the
  size of the top row's cells (shape still clamped square–16:9, the picture cropped to fill), each row is centred and
  the block is centred, so 3 = 2 + 1, 4 = 2 × 2, 5 = 3 + 2, 6 = 3 + 3 in a video frame (empty corners accepted: ≈ 74 %
  for 3, ≈ 82 % for 5, ≈ 99 % for 4 / 6). The row count is still the one with the biggest tiles minus half a point per
  point of crop (a 4:3 window takes 5 as 2 + 2 + 1). `camNaturalHeight` stacks rows as tall as the top row's tiles.
  **In the frame** (`layoutGrid` in `ui/cam-float.ts`): with exactly two cameras the friend fills it and I'm small in
  the corner (`.corner`, ⤢ "Show me big" as before); from three cameras I'm a normal tile and ⤢ is not offered (bar ⋯
  `.cam-menu-self`, tile menu `.cam-tile-big`: only with two). The same holds in fullscreen (the frame on the whole
  screen), the free camera window and the pop-out (all use `camFill`); a pinned camera and a strip keep their layouts;
  the phone's camera row (PH5) is its own. Test Lab: `camera.grid [0–8] [frame]` (the window, or with `frame` the
  video's place, the first drawn camera me) and `cam.layout` now say whether the tiles are one size (± 2 px), the rows
  centred and none overlapping (`labTiles` in cam-float.ts); `cam.frame` as before. Unit test `cam-grid.test.ts`
  ("equal tiles like Meet / Zoom (CAM10)": 3–6 at three frame shapes). Harness `cam-grid/run.cjs` part 10: 2 in the
  frame keeps the corner, 3–6 in the frame and in fullscreen (the bar's ⛶) are one size ± 2 px, rows 2+1 / 2+2 / 3+2 /
  3+3 centred, no overlap, me a tile; with 6 my menu has no ⤢; the window's `gridOk` wants one size across rows and
  centred rows (≥ 75–80 % camera with an odd last row, ≥ 90 % with even rows). Shots `camera-frame-1` … `camera-frame-6`
  (laptop, desktop, tablet).
- **Cameras: three ways, like Meet (card CAM5, owner 23 Nov 2026):** the free layout (every camera its own window, the
  pill, `opt:camView` / `camTiles:*` / `camPill:*`, the person menu's size presets on a computer) is gone; `ui/cam-float.ts`
  has exactly three places. (1) **In the frame** (`.voice-cams.in-frame`, inside `.player-wrap`, ending left of the rail; card CAM9a: the rail and the windows it opens — emojis, ⋯, the games hall — lie above them, `#fs-dock` `z-index` 7 while they are in the frame, Test Lab `cam.rail`, harness `cam-grid` `railOverCams()`):
  the others fill it with `camFill` (no set height), my own tile small in the bottom-right corner over them (CAM10: only
  with two cameras; from three I'm a tile like everyone) (`.corner`,
  `SELF_SHARE` 20 % of the frame, 140–300 px, 4:3; not when I'm the only camera, pinned, or ⤢ / ⋯ "Show me big",
  `opt:camSelfBig`). The cameras claim the frame through `ui/cam-frame.ts` (`claim()` / `release()` / `onLost`), the
  camera side of the frame slot model (lane A, card SLOT1, `frameOwner.claim('camera', onLost)` returning the release), which stops and unloads my video for me only;
  until that model lands the stand-in announces a `swm-frame` event (`{ owner: 'camera' | null }`) and gives the frame
  back when another owner announces. Default (card CAM8, owner 23 Nov 2026): cameras that come on with none before go
  into the frame only when it is empty for me (`VoiceRoom.frameBusy`, room.ts: false when the owner is `none`, or
  `video` with no video loaded, and no game is open — card CAM9b: a side game in its free window never takes the frame, but
  counts; `offVideo()` keeps the window off the game's free window too, harness `cam-grid` `camsBesideGame()`); with a video (even paused), a table or a stream in my frame they open in the free
  window, which `offVideo()` (`cam-place.ts`, lazy since CAM14) moves off the video and the rail when it lies over them: the column right of
  them, docked to the side panel's width at its foot just above the chat's message box (the Together card's buttons stay
  free), else the strip below (an upright tablet: at the chat's foot too), left or above, shrunk to fit (never under `MIN_WIDTH`; no room
  beside it: it keeps its place); the new place is remembered. My video keeps playing. 🖼 still claims the frame by
  hand as before. The last camera going off releases the frame (and with nothing to watch the frame is the video's again
  at once, room.ts `frameOwner.onChange`, so the next video loads with no "Join in?"). Not on the film page (the film is the frame there; card CAM9f: 🖼 stays on the bar there, `filmPage` in `createCamWindow`, and a
  press only shows a plain `.cam-notice` for 4 s, `cam.frameRoomOnly`; Test Lab `cam.filmFrame` presses it as on the film
  page), a phone (its own row) or in the Shorts view (free frames only).
  (2) **Fullscreen**: the bar's ⛶ puts them in the frame and asks fullscreen for `#theater`; ⛶ again or Esc leaves
  fullscreen and they stay in the frame; taking them out of the frame while fullscreen leaves fullscreen. The rail's ⛶
  is unchanged (a playing video fullscreen; the window floats inside it, `.in-fs`). (3) **The window**: the CAM3 / CAM4
  window as before (eight handles, hug, strip, pin). The bar (`.cam-bar`) shows only the count, 👁 N (hidden cameras,
  kept in view while any are hidden), 📷 (`.cam-mine`, presses the card's 📷, or joins voice with the camera like the
  rail's; red while off), in / out of the frame (`.cam-frame-btn`, icons `place-stage` / `place-float`), ⛶
  (`.cam-fs-btn`) and ⋯ (`.cam-more` → `.cam-menu`, `role="menu"`: strip / grid, Minimize, back to the default place
  and size — window only; Show me big / in the corner — frame only; Pop out the cameras; show the hidden ones; Esc or a
  click outside closes it); `＋` shows only while minimized. **Card CAM13:** the bar's buttons are 34 px (icons 20 px), 44 px on a touch screen
  without a mouse; 🖼 and ⛶ have a name (`.cam-btn-label`: `cam.placeFrame` "Frame" / `cam.placeFree` "Free
  window" / `cam.placeFs` "Full screen" / `cam.placeFsExit` "Exit"), since **CAM14** a small tag under the button on
  hover or keyboard focus (absolute, so no button grows or pushes its neighbours; it opened beside the icon and moved
  the buttons under the pointer), always shown inside the pill on touch while in the frame (the free window keeps icons
  only; room.css, end of file). **Card CAM14 (owner, 2 Dec 2026: "right to left the buttons move and I miss the next
  one"):** a mouse click on 🖼 or ⛶ (`keepUnder` → lazy `ui/cam-place.ts` `stick()`) lifts the bar out of the cameras
  (fixed, over everything, inside `document.fullscreenElement` while there is one; grip and count hidden) and keeps the
  pressed button under the pointer while the view changes (re-placed on `fullscreenchange` / `resize` for 1.5 s when
  full screen comes or goes, 0.3 s otherwise; a leave in that time is ignored), so the next button is right beside the
  pointer; it goes home into `#voice-cams` when the pointer leaves it, on a press elsewhere, on another of its buttons
  (⋯ then opens its menu in place), on Esc, or 2 s after a settle the pointer never came over. In the frame the bar sits
  8 px in from the corner and the count (`.cam-bar-title`) is a dark pill (it was plain text glued 3 px from the edge:
  `.voice-cams.in-frame .cam-bar` never won over the `.floating:not(.folded)` rule). `cam-place.ts` also holds CAM8's
  `offVideo()` (moved out of the room's first load). Test Lab `cam.stick` (`stuck`, `underPointer`, `countInset`);
  harness `cam-call` part 7 (real mouse clicks ⛶ → ⛶ → 🖼, the pressed button under the pointer each time, the next one
  beside it, home on leave, the count ≥ 6 px in). **Card CAM9c + CAM9d (owner, 23 Nov 2026):** a still click on a camera (or its
  own ⋮, `.cam-tile-more`, the tile's only control, at its bottom left beside the name — the old bottom-right 📌 / ⤢ lay
  under my corner tile in the frame) opens that camera's menu (`.cam-tile-menu`, `role="menu"`, `menu-keys.ts`: ↑ ↓,
  Esc gives the focus back to the ⋮): 📌 pin (two cameras or more, not a strip), ⤢ me big (mine, in the frame), 🔇 mute
  for me (`tileSound` → the person menu's `voiceSound` mute; friends I hear), 🙈 hide for me (`hideCam` in
  `ui/voice.ts`: someone's → `camHidden`, mine → `opt:hideSelfCam`); a pinned tile shows a 📌 mark beside its ⋮; CAM7's
  weak chip sits above them. Test Lab `cam.tileMenu`; harness `cam-grid` `tileMenus()`, `cam-laptop` (real cameras:
  the menu has Mute / Hide); shot `camera-tile-menu`; a click on a hidden person's face in the Together
  card brings it back instead of opening the person menu (the person menu stays on the faces). **Bug a** (owner: "a friend's camera window grows and shrinks by itself near its edges"): a pull whose
  button-up was never heard (released over the YouTube frame or outside the window, capture lost on a redraw) stayed
  armed, so plain hovering pulled it; a `pointermove` with `buttons === 0` and `lostpointercapture` now end the pull.
  **Bug b** (a thin dark line inside a tile while the window moved): the window no longer turns see-through while
  dragged, and the picture is drawn 1 px past the tile on every side on its own layer (`will-change: transform`). Not
  reproducible headless; the owner's eye confirms it. **Bug c** (another tab showed one camera): every tile video has
  `disablePictureInPicture`; `ui/cam-pip.ts` (a lazy chunk) opens a Document Picture-in-Picture window with every
  camera on screen in a `camFill` grid (names, speaking ring, Test Lab drawn cameras too), by ⋯ "Pop out" or by Chrome
  itself when I switch tabs during a call (`navigator.mediaSession` action `enterpictureinpicture`, set while any camera
  is shown). **Bug d** (the camera went off going to the film page and back): `voiceCam:<room>` remembers whether I last
  had it on (📷, the pre-join choice, Leave); `rejoin` → `reopenCam` turns it on again when the browser already allows
  the camera (`permissions.query`), on the film page with `{op:'cam', on, quiet: true}` (optional field: the extension's
  offscreen page then never opens the permission tab, `cam-error` instead; old extensions ignore it). Test Lab
  `cam.frame [1–8|off]` (🎬: drawn cameras, the first one me, in the frame; answers frame size, % camera, rows, my corner)
  and `cam.pip` (🎬: opens the pop-out and checks it shows every camera); card CAM11 (the room's JS budget): the camera
  window's lab methods and the `camera.grid` / `cam.layout` / `cam.arrive` / `cam.frame` command bodies live in the lazy
  `ui/cam-float-lab.ts` (`camWindow.lab()` hands it a kit of the window's insides; `run(name, …)` is each command); `camera.grid` / `cam.layout` put the drawn
  cameras in the window. Harnesses: `cam-grid` (`cam5()`: 2 / 4 / 6 in the frame, the bar's four buttons, ⤢, ⋯ + Esc,
  out and in, bug a with a pull whose button-up is lost, the pop-out), `cam-laptop` (part 5 with real cameras: the frame
  by default, friend big and me in the corner, click to hide and the face to bring back, bug c, bug d after a reload;
  waits up to 20–25 s for moving pictures, CI's runners are slow); shots `camera-frame-1/2/4/6`, `camera-menu`.
- **Streaming / screen share (0.9.64, `packages/shared/src/live-p2p.ts`, site `ui/live.ts`, plan + decisions
  `docs/internal/yayin.md`):** bottom part of the "Birlikte" card (`#live-card`): "🖥️ Ekranını paylaş"
  (`getDisplayMedia`, 720p/30, tab audio) / "📹 Kamerayla yayın" (720p); one stream per room (`live_busy`), at most
  `LIVE_MAX_VIEWERS` (4, `live_full`) with "▶ Yayını izle". Member `live: kind`, `watching`; `{t:'live'}`,
  `{t:'live-watch'}`, `{t:'live-signal'}` (the server relays only between the streamer and their viewers, under `signalLimit` and not
  the person's command limit: four who begin at once are about 40 messages, and lost ones meant "too fast" and no picture;
  `RTC_MESSAGE_MAX` for large offers). One-way: the streamer offers to each viewer (sendonly, ≤2.5 Mbit/s screen,
  `contentHint`), viewers only receive (no permission prompt). When the streamer leaves/stops, viewers are released.
  The picture is in a video corner `#live-window` (⤢ enlarge = covers the video; an island in the shell). Its
  `<video id="live-video">` is in the page only while a stream shows (card ROOM2: an idle hidden one at 0,0 got a
  browser speed extension's "1.00" badge over the logo); `live.ts` puts it in and takes it out. No starting a
  stream in the shell, only watching. NO film re-broadcasting (user's decision; no `tabCapture` in the extension).
  Tests: e2e `live.mjs`, real `voice/live.mjs` (camera and screen; headless Chrome needs
  `--auto-select-desktop-capture-source`). **Stage 2 (0.9.66):** screen quality `text` (sharp text: 15 fps, `detail`,
  `maintain-resolution`) / `motion` (smooth: 30 fps, `maintain-framerate`), changeable while streaming
  (`localStorage` `opt:liveQuality`); the host stops a stream with `{t:'live-stop'}` (streamer gets `live_stopped`);
  with `settings.liveHostOnly` others cannot start one, and turning it on ends a running stream.
  **0.9.90.8 (owner):** no separate "📹 Kamerayla yayın" any more (voice already has cameras); the share menu has
  "📷 Kameram da köşede görünsün" (`opt:liveCam`) instead: `ui/live-compose.ts` draws every screen frame with my newest
  camera frame in the bottom-right corner (MediaStreamTrackProcessor → OffscreenCanvas → MediaStreamTrackGenerator, so
  the screen's frames drive it and a background tab doesn't freeze it; hidden where unsupported); quality changes go
  to the real screen track; the browser's "Stop sharing" ends the composed track too. `LiveKind` 'camera' stays in the
  protocol for old clients. Test: `voice/live.mjs` (19 checks).
  **SLOT1 (owner, 23 Nov 2026): a stream I watch opens in the video's place** (`where()` = `frame`, `.in-frame`: it
  fills `.player-wrap`, no drag, no grip) and claims my frame (`frameOwner.claim('stream')`, my video unloads, the
  others are unaffected); `#live-pop` "⧉ Pop out" (`live.popOut`) makes it ST1's free window below and frees my frame
  ("Join in?"), "▣ In the video's place" (`live.toFrame`) puts it back. Each time the window shows again (a new stream,
  watching again, a reload) it starts in the frame. Never for my own preview or in the Shorts view (`canFrame` in
  `live.ts`; the html `class` is watched). Something else taking my frame pops it out. Lab `stream.frame` (`free` pops
  out); `stream.view` mode `frame`. Harness `voice/live.mjs`.
  **ST1 stream viewer (0.9.97.139, owner: "one button: fullscreen or a window I can put anywhere; simple"; `ui/live-float.ts`):**
  a viewer has **one** control in the window's bar, `#live-mode`: "⛶ Fullscreen" ⇄ "🪟 Window" (`live.fullscreen` /
  `live.window`, titles `live.fullscreenHint` / `live.windowHint`; under 280 px wide it shows the icon only). The old ⧉ / ⤓
  (in the video ⇄ on the page, `opt:livePlace`) and ⤢ ("bigger / smaller") are gone. On a computer the window always
  floats on the page (`.free`, `data-island`): drag anywhere, the corner grip resizes (16:9 kept), double click resets;
  place and width are shares of the screen in `liveSpot:free`, so they survive a reload. "⛶ Fullscreen" is the browser's
  fullscreen for `#live-window` alone (a `.filled` cover-the-screen fallback where the Fullscreen API is missing; Escape
  leaves it); "🪟 Window" goes back to the same place and size. In the room's fullscreen (real or `.fake-fs`) the window
  lives inside the video (`liveSpot:fs`); under 700 px (a phone) it stays inside the video (`liveSpot:video`, at least
  150 px, `PHONE_MIN_WIDTH`), the phone room's own sideways behaviour unchanged. With a YouTube player (`.yt-rail` on the
  theater, not a phone) the free window never covers it: `clearOfPlayer` moves it beside the player on the nearest side
  where it fits, else shrinks it (16:9, ≥ 200 px) to the roomiest side, on drag, resize and every placement. In the
  room's fullscreen on a YouTube player the window hides (`.yt-away`; RMF: nothing of ours over the player) and
  `#dock-stream` "📺" (`live.backToStream`, made by `live-float.ts` in the rail's first group) leaves fullscreen and shows
  it again; other players keep the window inside their fullscreen. The grip and
  fullscreen rules live in `ui/live-float.css`; with no saved place the window first opens over the video's top right (`firstFree`), never over the side panel or the rail (`#fs-dock` inside the wrap: it opens left of it; night 17 Dec 2026) (loaded with the lazy `live-engine` chunk; room.css stays in its budget).
  🙈 hides my own preview (`opt:liveSelfHidden`; viewers still get it), "Show my stream" (`#live-preview`) in the stream card brings it
  back. Test Lab `stream.view` (🎬 tab): the viewer's mode, box, on screen, over a YouTube player (never). Test:
  `voice/live.mjs` (`SWM_W` / `SWM_H`; run at 1366, 1920 and 1180 × 820): one toggle, a free window, drag, corner resize,
  ⛶ → fullscreen → 🪟 back to the same place, remembered after a reload, inside the room's fullscreen, beside a YouTube
  player, hide my own.
  **Card STREAM-CARD (owner's pick A, 6 Dec 2026; `design/stream-card.md`; replaces R23's column beside the faces):**
  while someone streams, `#stream-card` is a row of its own right after `.together-actions` (under the voice buttons),
  built by `ui/stream-card.ts` + `stream-card.css`, both in the lazy `live-engine` chunk (`createStreamCard`, made in
  `live.ts` `ensure()`; the room page has no room for it, and nothing streams before that chunk is there). `#live-card`
  keeps only the idle Share button (`.live-card.active` is hidden; `voice.ts`'s quick stream buttons still read its
  `hidden`). `live.ts` `render()` passes a `CardState` (who, kind, mine, watching, viewers, `canKill`, quality, whether
  the watched / sent stream has an audio track). Line one `#live-status`: LIVE badge · name ("You") · Screen / Camera
  (+ "sound on" / "no sound" for my screen) · `#live-limit` eye + `n/4` (+ "watching" from 340 px, a container query;
  `near` / `full` colours; the full sentences are titles). Line two: not watching → one wide `#live-watch` "▶ Watch
  stream" (primary; the same button reads "Stop watching", eye-off, while I watch); watching → the stream's sound
  (mute + slider), Stop watching, ⋯ (host only, `#live-kill` "Stop stream for everyone" in its menu); mine →
  `#live-quality` (Smooth / Sharp text, long labels as titles) + red-outlined `#live-stop` "End stream", and
  `#live-preview` when my preview is hidden. Icons: `icons.ts` play / volume / volume-off plus the card's own eye,
  eye-off, stop, more (kept out of the room's `icons.ts`). Texts are the chunk's own `TEXT` (EN + TR).
  **The stream's own sound:** only `#live-video` (`volume`, `muted`), never the voices; remembered as `opt:liveVolume`
  (`"70"`, `"70m"` = muted); unmute goes back to the last level (≥ 10 %). No audio track → the mute is `volume-off`,
  disabled, title "This stream has no sound"; 🎧 deafened → shown muted and disabled (`deafchange` re-renders); my own
  preview is always muted. The stream window's bar has the same mute (`#live-mute`, before `#live-pop`), bound to the
  same state. **Phone (`html.phone`, `ph-room` order 3 under the faces strip, Room tab only):** one 52 px line: LIVE ·
  name · eye n/4 left; mute + stop watching (44 px) right, no slider; "▶ Watch" when not watching; "End" for mine. The
  chat panel is ~85 px shorter while a stream is on (on purpose, owner's pick). Test Lab `stream.card` (🎬 tab, hook
  `stream-card`): reads the state (idle / offered / watching / mine, full, sound, 🎧, volume, video volume / muted, cut
  parts); args `volume:<n>`, `mute`, `menu`, `show:<offered|watching|mine|full|nosound|host>` (draws a made-up stream;
  the first-look screens `stream-*` in `scripts/shots.cjs` use it). Harness `scripts/harness/live-card/run.cjs` (1366,
  1920, phone: under the voice row, nothing cut, one line on a phone, slider / mute act on `#live-video` and are
  remembered with a shared tab that has sound, the host's ⋯) and `voice/live.mjs`.
  **Card R1 (0.9.97.8, owner's test round 1: "a game throws people out of the room / the stream, opens only on the
  second press"; root cause: every deploy restarts the room's object and closes every room connection, the owner tested
  while ~10 versions went live):** like voice since 0.9.91.16, a welcome with my old member id keeps the stream
  (`live.ts` `welcome` → `LiveP2p.resume()` re-announces `live` / `live-watch`; the direct connections were never
  touched); `LiveP2p.sync` keeps a peer whose member is missing for `LIVE_RETURN_MS` (15 s), or listed but not (yet)
  flagged for `LIVE_FLAG_MS` (4 s), and a viewer whose streamer came back asks to watch again (the server let go of
  the viewers when the streamer's connection closed). A reload keeps the member id too, but the page is new: `watch()` (a
  fresh watch, never `resume()`) sends the streamer `{ask: true}`, and a connection older than `ASK_FRESH_MS` (3 s) is
  replaced by a new offer (BH2). `games/stage.ts`: a table asked for while the room connection was
  down (`send` returned false) or whose "opened" was lost goes out / opens after the next welcome (`rejoined`,
  `WANTED_MS` 20 s). Tests: e2e `gamestream.mjs`, harness `scripts/harness/game-drop/run.cjs` (7 checks; 4 fail on
  0.9.97.6).
- **PWA (0.9.70):** `public/manifest.webmanifest` + `icons/` (generated by `make-icons.mjs`: 192, 512, maskable,
  apple-touch) + `public/sw.js`: does NOT cache files (nobody should enter a room with old code), only shows
  `offline.html` when a page load has no internet. Registered at the end of `app.ts`, only in the top window (not in
  the shell); app.ts may load after "load", so `readyState` is checked. If you change the SW, bump the `CACHE` name.
  **Since 0.9.97.132 (card PWA1):** the manifest is English (`lang: en`, `dir: ltr`; `id: "/"` kept so installed apps
  stay the same app), with two `screenshots` (`public/screenshots/home-phone.jpg` 1080×1920 narrow, `home-wide.jpg`
  1920×1200 wide; remade by `scripts/pwa-screenshots.cjs` after a home page change), a "Create room" `shortcut`
  (`/?new=1`) and a `share_target` (GET `/` with `share_url` / `share_text` / `share_title`). `home.ts` `launched()`
  reads both first: `?new=1` → a new room; a share → `sharedLink()` (`packages/shared/src/media.ts`: the first http(s)
  link in url, text or title, closing punctuation trimmed) → `start:<room>` in sessionStorage → the new room, which
  plays it on the first welcome (the same path as a pasted home link); a share with no link stays on the home page with
  the address cleaned. **Wake lock** (`ui/wake-lock.ts`): `room.ts` `applyState` calls `wakeLock.set(item && !paused)`
  (never in the shell), `pagehide` releases; it is asked for again when the page becomes visible and still plays; no
  API = nothing. **iOS hint** (`home.ts` `iosHint`, `device.ts` `isIOSSafari`): once on iOS Safari outside the
  installed app, a card under the two start buttons (never over a button) with iOS's Share glyph, ✕ stores `iosHintSeen`. While it shows,
  `html.ios-hint-on` hides PH1's "made for computers" `.touch-note` (one of the two at a time), and `html.is-standalone`
  hides that note inside the installed app (`styles.css`). The home harness (`scripts/harness/home`, now in CI `site-more`)
  checks the first screen still fits on an iPhone with the hint. Test Lab `pwa.state` (status tab):
  installed, the wake lock's state, the share target's action. Checks: `scripts/check-manifest.mjs` (CI `checks`:
  English, icon and screenshot sizes, shortcut, share target), harness `scripts/harness/pwa/run.cjs` (CI `games-more`,
  for the :5300 webm; the wake lock API is stubbed). Standalone notes: the in-app back button is the system one (no
  router, rooms are real pages); invite links open in the installed app where the OS hands over in-scope links
  (Android WebAPK), otherwise in the browser.
- **"Back to the room" notice:** in the shell, "🏠 Odaya dön" → `{t:'home'}` → the server sends `{t:'home', by}` to
  **Removed in card ALT3:** the tab model never leaves the film for the room, so nobody sends `home` any more (the server still relays it; the site ignores it).
  everyone except the sender (once per 30 s per person, `homeLimit`); people on the film get a "join them?" card over
  the video (`askHome`, 20 s; at most once a minute from the same person).
- **Keyboard:** 1–8 that page's emojis/custom emojis, Enter message, P pin, the push-to-talk key (V unless changed,
  card PTT1 in the voice section; when push-to-talk is chosen in voice chat, the mic is on while held; `opt:ptt`;
  key-up also arrives from the film page: embed `key` `up`) (site
  `reactions.ts` + `room.ts`, fullscreen `fullscreen.ts`). On the film page (shell) keys are captured in the capture
  phase and forwarded to the site, never shown to the film site: players seek with digits (3 = 30%), otherwise
  sending an emoji would seek everyone.
- **Key router (card KB1, 22 Nov 2026; owner: "every shortcut works without clicking first"):** `ui/keys.ts` is heard
  before every other key listener (the window's capture phase, added when the module loads) and decides who gets a key,
  top first: (1) typing in a real text box (`isTextBox`: input, textarea, select, contenteditable; a word game's
  `[data-takes-keys]` board is not one); (2) an open modal (`.dialog-backdrop:not([hidden])`, `.recap-backdrop`,
  `dialog[open]`) or a focused `[role=dialog|menu|listbox]` / `.lab-drawer`; (3) the open game (`addGameKeys`: Five
  Frames and the Duel's letters / Enter / Backspace via `games/word-keys.ts` `routeKeys`, Sea Battle's R while placing,
  the How-to-play cards' ← / → / Enter / Esc while they show), the game opened last asking first;
  (4) a focused tab list, radio group, slider or grid keeps its arrows, Space, Enter, Home, End; a button reached with
  Tab (`tabbing`: a Tab since the last mouse press or move) keeps Space and Enter; (5) the room's keys (`addRoomKey`,
  `room.ts`): `play` Space / K (everywhere a video shows: room view, fullscreen, Shorts, with a side game or chat open;
  `fullscreen.playPause` → `SyncEngine.requestPlay`, card SYNC4), `seek` ← / → (5 s, YTK rules: not in Shorts, the film page or a TV; `SyncEngine.requestSeek` builds a press within `KEY_SEEK_CHAIN_MS` on the last jump's target, since YouTube reports the old time for a moment: night 17 Dec 2026), `shorts` ↑ / ↓ and
  Page Up / Down (card SHW1 adds its slide inside this key), `cinema` T. A claimed key is `preventDefault` +
  `stopImmediatePropagation`, so a letter typed into Five Frames never also opens cinema mode. Keys nobody claims
  (Enter, 1–8, P, M, push-to-talk, ?, Esc) go on to their own listeners as before. No game needs a click or the focus
  for its keys any more (BUG6's `grabKeys` focus stays harmless); after a click in the YouTube player R26's
  `focusBackFrom` gives the focus back (≈ 400 ms), then every key works. The shortcuts card (`ui/shortcuts.ts`) says
  "Play / pause the video" and that an open game gets its keys first. Test Lab `keys.map` (status tab): the table, who
  took the last key and `now` (paused, time, Shorts, cinema, focus; `setKeyInfo` from the room). Harness
  `scripts/harness/keys/run.cjs` (CI `games-more`, after word-focus): Space / → / T on the page, Space / ← after a click
  in the (stand-in) YouTube player, Space / T typed in the chat box, Five Frames' letters with the focus elsewhere while
  Space and → stay the room's, Space and ↓ in the Shorts view. The extension is unchanged (the film page still forwards
  only 1–8, Enter, P and the push-to-talk key).
- **Who may change a room setting (card ROOM2, owner 2 Dec 2026: "only important settings host-only"):** one table,
  `packages/shared/src/settings-access.ts` `SETTING_ACCESS`, read by the server (`case 'settings'`: a non-host's message
  is refused whole with `not_host` unless every field passes `guestMay`) and the site (switches enabled from it). Three
  kinds:
  - **Everyone, unless the host takes playback (`play`)**: `autoNext`, `countdown`, `waitForAll`. A guest may play,
    pause and seek anyway, so a host switch over these meant nothing; with "Only the host controls playback"
    (`hostOnly`) on they lock with the rest of playback.
  - **Everyone, the host may turn it off (`loop`)**: `loop` (🔁 in the Shorts bar). Room rules switch "Everyone can use
    loop" (`#opt-loopall`) writes `RoomSettings.loopHostOnly` (optional field, absent = on; no `PROTOCOL_VERSION` bump).
    Host mode does not lock it: only its own switch does.
  - **Host only (`host`)**: `hostOnly`, `lockQueue`, `loopHostOnly`, `feedHostOnly`, `liveHostOnly` (who may change the
    room's power: moderation), `noReactions`, `reactionGap` (moderation), `knock` (who gets in: privacy), `startsAt`
    (the room's plan, played as `SYSTEM`), `saved` / `name` (the room's life and name; the real host key only, QA4).
  - Site: a guest's Room rules show the summary (host-only rules, ✓/–) plus the open switches (`.set-row.open`:
    `#opt-wait`, `#opt-countdown`; `.guest-only` line "Anyone in the room can change these:"; room.css hides the
    rest for `.host-box:not(.mine)`); the Queue's `#opt-autonext` follows `guestMay`. Tests: `settings-access.test.ts`,
    e2e `shorts.mjs` (guest loop, mixed message refused whole, `loopHostOnly`, host mode) and `wait.mjs`, harness
    `room2` (CI `site-more`). Test Lab `shorts.state` adds `loop` (may I switch it).
- **Host modes (`settings.hostOnly` / `lockQueue`):** the server answers `not_host` to a non-host's play/pause/seek/
  rate/load/jump/prev/next (hostOnly) or enqueue/dequeue/move (lockQueue). A `next` with `end` (a player says the video is over)
  counts from everybody, so the room moves on whoever's player ends first; from a guest only while the room plays (HOST2).
  The site adds `end` to a film page's `next` (`fromFilm`, `embed.ts`): the extension asks only when its film is over. On `not_host` the client returns the player to the room state (site `engine.receive(roomState)`; in the
  extension the background re-sends state + a note). The `settings` message is partial: only present fields change.
  One that changes nothing (`sameSettings`, S9-4) writes nothing, leaves the alarm alone and is answered to its sender
  only. "Never set" is not "off": `autoNext` and `countdown` are on until someone turns them off.
- **Voting:** `{t:'vote', id, up}`; voters' persistent keys stay on the server (`voters`; clients only get
  `QueueItem.votes`); the queue is ordered by votes (ties by insertion order). My votes: site `localStorage` `myVotes`.
  A vote that changes nothing writes nothing and broadcasts nothing; a real change is limited to one a second per
  person (`voteLimit`, 3 burst) (SEC8-2, review 8 R8-2: every vote used to send everyone the whole queue, ~239 KB
  full). SEC9-1 (review 9): every queue change (`enqueue`, `dequeue`, `move`, `songs`, `song`, `vote`) also passes
  `queueEditLimit` (per person, `keyOf`: 60 burst, 2 / s) and `queueEditIpLimit` (per IP hash: 80 burst, 2 / s; the burst
  fits a pasted list or a 50-item playlist, which the site sends one add every 300 ms), on top
  of the per-connection `commandLimit`; they are not forgotten when a connection leaves. A refused change gets
  `rate_limited`. e2e `vote-flood.mjs` (part 3: once the burst is used, four connections editing reach the host ≤ 26 times in 10 s);
  harness `chat-history` still pastes 30 links in one go.
- **Scheduled start / "Film saati" (`settings.startsAt`, server time):** the single alarm checks this too; when the
  time comes the plan is cleared and a paused video plays as `SYSTEM`. Countdown banner on the site (says when no video
  is picked yet). 0.9.87: Settings → Film saati has quick picks (15 / 30 / 60 min rounded to 5 min, tonight 21:00), a
  card with the planned time + time left, "🔗 Saatli daveti kopyala" (slogan + time + link) and clear.
- **Sync test (`media.kind === 'test'`):** no file; `players/test.ts` draws a 12 s counter on a canvas and behaves like
  a `<video>`. While playing, a "you're in the same spot (≈N ms apart)" badge.
- **Feedback (card 9, 0.9.96, Design `docs/internal/design/feedback-and-thanks.md` §1, security review 3 R3-7):**
  `packages/shared/src/feedback.ts` (`validateFeedback`, `neutralise`, `buildIssue`, limits) is shared by the form and
  the Worker. `POST /api/feedback` (`apps/server/src/feedback.ts`): our own `Origin` required, body read as a stream
  ≤ `FEEDBACK_BODY_MAX` (8 KB), `FEEDBACK_LIMIT` burst binding, then the `FeedbackGate` object (binding `FEEDBACK`,
  migration `v7`, one instance `gate`: `FEEDBACK_PER_IP_HOUR` 3 per IP hash, `FEEDBACK_PER_DAY` 50 per UTC day) →
  `{error:'off'}` without the `FEEDBACK_GITHUB_TOKEN` secret (fine-grained, Issues: write on this repository only;
  only the deploy step gets it, uploaded with `--secrets-file` like the YouTube key), else a GitHub issue labelled
  `feedback` + `feedback:<type>`. Never stored: IP, room id, names, chat. The dialog `ui/feedback.ts` + `feedback.css` is
  a lazy chunk with its own `TEXT` (EN / TR), opened by ⋯ More (`more.feedback`, before Help), `#profile-feedback` and
  the Help page's `/#feedback` (home opens it); draft in `sessionStorage` `feedbackDraft`; "attach technical details"
  unticked, its exact lines shown (`technicalInfo`: site / extension version, browser · OS · window, transport,
  `diagLast` from `/connection`). Privacy policy `#feedback`. Tests: unit `feedback.test.ts`, e2e `feedback.mjs` (live:
  refusals only), harness `scripts/harness/feedback/run.cjs`.
- **Block for me and Report (card SAFE1, 0.9.97.131; BLOCK2, Jan 2027: as complete as in the app):** for anyone, on each other person (never on me or a TV):
  the person menu (`voice.ts` `openPersonMenu`: `🔇 Block for me` / `🔈 Unblock`, `🚩 Report`, from `VoiceRoom.isBlocked`
  / `toggleBlock` / `report`) and the People list rows (`people.ts` `PeopleSafety`: `.safety-block` with `aria-pressed`,
  `.safety-report`; on a phone a face opens this list as the People sheet, so the rows are the phone's way in).
  **Block** (`ui/blocks.ts` `createBlocks`) is local only, nothing is sent. The list is the app's own
  (`shared/blocks.ts`: name, avatar, time, the keys the room knows that person by; `fromNames` reads the `key → name`
  object kept before), one room's in `block:<room>`; `room.ts` shows it everybody it hears of (`meet`: member lists, chat).
  Another tab's change counts at once (`storage`). **Everywhere (BLOCK2):** voice, cameras and streams get the people
  through `blocks.quiet` (a blocked person without `voice` / `live` / `watching`), so `client.sync` closes the link and none
  is opened; `signal` / `live-signal` of a blocked sender are dropped, `volumeOf` is 0 until the link is gone, and the other
  side is told nothing. No joined / left voice lines or sounds for them, no held hand (`BothRoom.blocked`), and at the
  drawing table their guesses are left out by name (`shared/silent.ts`, as in the app). A name in the chat of somebody who
  has left opens the person menu with only Block and Report (`createChatPanel` `gone` → `voice.personMenu`). **"People I
  blocked"** (`ui/blocked-list.ts`, lazy, `#blocked` above the bans in the People tab) takes a block back.
  `room.ts` passes `blocks.has` to `createChatPanel`, which keeps a blocked person's lines in memory but never draws them
  (unblock redraws; no unread count, toast, Shorts bubble or sound), and drops their `reaction`s. **Report** (lazy chunk
  `ui/report.ts`, own `TEXT` EN / TR checked by `check-game-text.mjs`, styles from `feedback.css`; on a sideways phone, 0.9.97.133, the chips stay on one row that scrolls and the note box keeps ≥ 2 lines, checked at 844 × 390 EN / TR and 667 × 375 TR by the safety harness): reason chips
  `REASONS` (`shared/report.ts`, the app's six: "A child may be at risk" and "Someone is in danger" go as `other` with that
  sentence first in the note, and the window then says to call the emergency number), an optional note, "Also block
  {name}" (ticked; hidden when already blocked), our e-mail address whenever sending fails (on a small phone `.fb-scroll`
  scrolls; that note and the buttons stay in view), at the end "Remove {name}" for the
  host or "Leave the room" (not in the film page's layer), "See what is sent", a link to
  `terms.html#abuse`; posts `{kind:'report', reason, room, name, lines, note?}` to `/api/feedback` with the chat's
  `linesBy(member, REPORT_LINES)` (their last 5 lines). The Worker tries `validateReport` first (room must match
  `ROOM_ID_PATTERN`; name ≤ 40, lines ≤ 5 × 300, note ≤ 500; every other field dropped, so no `id` / `pk` / `cid` / IP
  can pass) and `buildReportIssue` (everything fenced and `neutralise`d, labels `report` + `report:<reason>`), with the
  same Origin check, body cap, burst binding and `FeedbackGate` counts as feedback. Privacy policy `#report`. Test Lab:
  `safety.state` (status tab) writes the blocked names and the last report's result. Tests: unit `feedback.test.ts`,
  `blocks.test.ts`, `report.test.ts`; harness `scripts/harness/block-everywhere/run.cjs` (three in voice with cameras, a shared
  screen, the drawing table, a reload, the list, somebody who left, the report with its block and ways out);
  harness `scripts/harness/safety/run.cjs` (CI `checks`: computer + phone in Turkish, a third person still sees
  everything, reload, unblock, the report body, the Worker accepting / refusing, the 24-hour Turkish chat clock).
  Chat times follow the site's language (`tr-TR` / `en-US`), not the browser's.
- **The site's address (card R3-3, `docs/internal/custom-domain.md`):** one value, `site.config.json` (`origin` +
  `aliases`), read by `scripts/site-config.mjs`; the extension build (`SITE_URL`, `isSiteOrigin`, `sitePatterns`,
  `homepage_url`, site matches), the site build (`%SITE_ORIGIN%` og:image, `__SITE__` in `site.ts`, the generated
  `/domain.js` for the static pages), CI's live checks (`check-domain.mjs --live`: a network error with no HTTP answer is tried twice more, 3 s apart) and the monitor follow it. Never write the address anywhere else
  (`check-domain.mjs` fails). On an alias (not the shell) `main.ts` → lazy `domain-move.ts` carries the browser's
  saves once in `#handoff=` (accepted only with an alias referrer, move keys merged, other keys fill empty ones) and
  moves to the main address; harness `domain-move`. The target is always the main address (`alias-target.ts`
  `aliasTarget`: leading slashes / backslashes collapsed, so `//evil.example` is a path, never a host; the Test Lab
  pass `swm:labPass` is never carried; SEC8-6, review 8 R8-6). Moving to an own domain = the steps in that doc.
- **Saved rooms (`saved-rooms.ts`):** "Oda oluştur" on the home page → one-time / saved (name required; the name is
  carried to the room via `sessionStorage` `create:<room>`, the first person in, as host, sends `settings {saved,
  name}`). The list lives in the browser (at most 20); anyone entering a saved room gets it in their list
  automatically (unless they removed it: `savedDismissed`). Each row shows how many people are inside:
  `GET /api/rooms/:id/info`. The host's ✕ also removes the room's saved status: `POST /api/rooms/:id/unsave {cid}`
  (host cid only). **Card QA4 (security):** a row is 👑 "mine" only for the room's real host: `welcome.owner` (this
  browser's key is `hostKey`) and `{t:'owner', value}` (sent by `moveHostKey` to the old and new owner's connections on
  "Make host" and `settleHost`), kept in room.ts `owner`; never `amHost()`, which is also true for a guest acting as
  host while the host is away. The save / rename form (`renderSaved`) and the home page's "create a saved room" follow
  `owner` too. Test Lab `room.owner` (owner, acting host, this room's row); harness `qa4`, `saved-host`; e2e `host.mjs`. "My room" and recent rooms were removed.
  **Who is there (card FROM-APP, 1 Jan 2027):** the rows and "Continue where you left off" say names ("Sam and Alex are there", `home.ts` `whoIsThere`, from `/info` `people` + `count`), without my own name in that room (my seat stays for a moment, another tab may be open); a room with a door only says how many.
  **Card QA6 (3)–(4), 1 Dec 2026:** the row counts people, not connections (two tabs of one browser said "3 inside" for 2 people). A saved room resumed a finished film at its very end (1:31:45 of 1:31:44, and the host got "rate it together?" at once): the room used to "play" on past the end when nothing was queued and autoplay was off. Now a video that played to its end (`endedItem`, storage `endedItem`, set on `queueEnded`) and still stands there when the room moves on is forgotten like one passed with "next", and a resumed spot within `RESTART_NEAR_END_S` (60 s) of the end is started over by the one who opened it once the player knows its length (`restartNearEnd` in room.ts; the server never knows a video's length). Harness `qa6` parts (3), (4).
- **The ticket after an evening (card TICKET1, 1 Jan 2027; the app had it since 24 Dec 2026):** the rules are one file for
  both, `packages/shared/src/evenings.ts` (ten minutes with somebody make an evening, the same room within three hours goes
  on with it, at most 60, a YouTube title and id go after 30 days) and `evening-words.ts` (day, time, what was on,
  `toSend`); how the app uses them: `mobile.md` "The ticket after an evening". On the website:
  - **Writing:** `ui/evening.ts` (lazy; `setMembers` in `room.ts` loads it once somebody else who is not a TV is there,
    never in the film page's overlay) looks at the room once a second and saves to `localStorage` `evenings` at most once a
    minute. Two tabs of mine in one room are one evening: a Web Lock (`evening:<room>`) lets one of them write, the next
    goes on when that one is closed; my own second tab is no company (`pk`). A hidden tab is woken once a minute, so only
    a silence of more than 150 s counts as being away (`asleep`; the app: 40 s). People I blocked are not on it.
  - **Showing:** `ui/tickets.ts` (lazy; `home.ts` loads it only when there are tickets): "Your tickets" on the home page,
    the newest six (three on a phone) and "Show all"; a press opens the whole ticket (Share, "Throw it away", which asks
    first, Done). Leaving the room in the same tab opens a new ticket by itself once (`sessionStorage` `ticket`, written on
    `pagehide`), or the old one when it has grown by half an hour. Being removed or losing the line never does.
  - **Left out on purpose:** the video's picture (the home page would fetch it from YouTube just by being opened) and the
    ticket's back with the recap's loud moments. Paper keeps its colours in every theme.
  - Nothing of it reaches our server; with the extension the list is mirrored in its store like every setting, and it moves
    along to a new address of the site (`domain-move.ts`, up to 60 kB a key).
  - Test Lab `evening.now` (what is noted; "wait 12": twelve minutes pass for the ticket), harness `evening-ticket`.
- **Session recap (`packages/shared/src/recap.ts`, site `ui/recap.ts` + `ui/recap.css`, a lazy chunk):** the server's
  `StatsTracker` counts play time (`statsTick` before the room state changes; not while the room is empty), rate,
  videos, per-person messages/reactions/pins/pauses/seeks and the busiest moment (storage `stats`; people by cid,
  recaps only carry name/avatar). Session: the first action `SESSION_GAP_MS` (4 h) **or more** after the last starts a
  new session (watching past midnight stays one session). `{t:'recap'}` sends the recap from session start to now only
  to the requester (alone, nothing resets); empty → `recap_empty`. `{t:'recap-save'}` still saves the session (20 in
  saved rooms, otherwise 5; 90 days), list broadcast with `{t:'recaps'}`.
  **Card RC1 (17 Nov 2026, owner's picks all A, `design/session-recap.md`):** `togetherMs` counts only play time with
  two or more people (`tick(…, together)`); `ready()` = 30 min together (`RECAP_READY_MS`) and not shown this session.
  The room learns `recap-status` `{ sec, at, shown, since }` (welcome `recapStatus`, then whenever the together minute
  or `shown` changes; the client adds the time since `at` while the room plays with two or more). The host (acting host
  counts) sends `{t:'recap-show'}` → refused with `recap_shown` (once per session, the lock `shownAt` is set when the
  show starts) or `recap_not_ready`; else the server picks the facts once (`chooseFacts`, 6) and broadcasts
  `{t:'recap-show', show: { id, at: now + 3 s, facts, recap, by }}` (stored as `recapShow` with its own `resume` flag,
  never sent; welcome `recapShow` for late joiners until `recapShowEnd`), pausing the video if it played. `recap-end`
  (host only) → `{ show: null, by }` and the video plays on if it was playing. `recap-ask` (guests; one per person per
  `RECAP_ASK_GAP_MS`, in memory only) → `{t:'recap-ask', name}` to the host's tabs only. When a session ends its full
  recap goes into the list (`StatsTracker.ended`, written by `saveStats`, `shown: true` if it was shown). Lab
  `{t:'lab', op:'recap-gap'}` moves the session 4 h back; `recap-show` `lab: true` skips the 30 min on a lab server.
  Client (`room.ts` "Card RC1"): ✨ `#dock-recap` (room view rail) / `#shorts-recap` (Shorts rail, Room group) appear
  when ready with a gold dot (`.rc-new`) until opened; Profile ✨ `#recap-open`, ⋯ More and the phone's Shorts ⋯ press
  the same flow (`openRecapFlow`): not ready → my own recap alone; ready → `recapCard` (host: "✨ Show to everyone",
  guest: "🙋 Ask the host"); the host gets one `askToast` (names merge). `playRecap` puts `.rc-stage` into
  `.player-wrap` (`.rc-on` hides the player, never covers it): a 3-2-1 with Glowbeam, one scene per fact on its own
  background (night sky, emoji rain, bubbles, film reel, front row, popcorn, poster) with the logo and its light cone,
  a filmstrip (a click moves only me), ⏸ / ‹ › / ← → (only me), 🔊 / 🔇 (our own Web Audio pad in F major, low, off
  with room sounds off), "✕ Close for me", host "▶ Back to the video" (`recap-end`); text scales with the box (`cqi`),
  `aria-live` reads each scene, reduced motion = no motion. A Short playing: the room leaves the Shorts view during
  the show (`renderShorts` `!recapStage`) and comes back. Earlier recaps (Profile list, N4) replay alone
  (`playAlone`). Nudges (once per person per session, `recapNudge:<room>` = `since`; "Don't remind me" =
  `opt:recapNudges`): N1 the queue ran out (`onEnded`, host "✨ Show…", guest "🙋 Ask…"), N2 late and long (≥ 90 min
  together after 23:00, or 3 h), N4 the last session ended unshown (a chip for 10 min into the next, plays it alone,
  `recapLast:<room>`); never in the Shorts view, never over the video (under it in `#theater`). Test Lab `recap.show`
  / `recap.state`; e2e `scripts/e2e/recap.mjs` (RC1 part); harness `scripts/harness/recap/run.cjs` (`site-more` job);
  shots `recap-show`, `recap-summary`.
  **Card RC2 rules (21 Nov 2026, owner: "too loud, and it should not appear by itself"):** `RECAP_READY_MS` = 2 h
  together (was 30 min). No nudges any more: `room.ts` no longer calls `recapNudge` (late, end of queue) or the N4
  "last time" chip, so the recap never offers itself; ✨ (`#dock-recap` / `#shorts-recap`) shows for everyone once
  ready and **one press by anyone** starts it for the whole room (owner's pick A): `recap-show` straight away (no
  `recapCard`); the server no longer requires the host for it (only the host's `lab: true` skips the 2 h; `recap-end`
  stays the host's). Once per session as before (`shownAt`). Music: RC1 multiplied
  the pad by `soundVolume()` as if 0–1 (it is 0–100: gain 3.5 at the default 70, clipping); now
  `RECAP_MUSIC_LEVEL` (0.035) × volume / 100, faded in from silence over `RECAP_FADE_S` (3 s); `state().level`
  reports it. Lab `{t:'lab', op:'recap-together'}` sets `togetherMs` to 2 h (Test Lab `recap.button`). Owner's picks: look C (marquee sign) and music 1 (our own pad, re-voiced), built in part 2
  (`design/recap-cinema/`). Harness `scripts/harness/recap` (CI `site-more`).
  **RC2 part 2 (look + music, 21 Nov 2026):** every scene is `.rc-scene.rc-marquee` (night sky `.rc-sky`, the cone,
  the scene's own `decor`) with `marquee(board)`: `.rc-sign` > `.rc-sign-frame` (a 3 × 3 grid: bulb rows
  `.rc-b-top` / `.rc-b-bottom` of `MARQUEE_BULBS.across` (22), columns `.rc-b-left` / `.rc-b-right` of `.down` (6),
  rows run clockwise; every third `.rc-bulb` lights together, `rc-chase` 0.9 s, so the light runs round; still and lit
  with reduced motion) round the cream `.rc-board`, plus `.rc-post`. `signLines` gives each fact a kicker, a big red
  headline and a small line: the time fact reads "Now showing · Our movie night · <time> · <people>" (`TEXT`
  `nowShowing` / `ourNight`), the others title · big · sub; the summary keeps its grid and "⬇ Save image" (the kicker
  hides in a narrow box). Under a 520 px box the sign is 92 % wide below the logo pill, every other bulb hides. The
  saved image gets the gold frame and bulbs. Music 1: `createMusic` re-voiced: `RECAP_MUSIC_LEVEL` 0.025, one chord
  per `RECAP_CHORD_S` (5.2 s), sine + triangle pairs under a 620 Hz low-pass (warm), two soft sine "piano" plucks per
  chord (an octave up, 12 ms attack, 2.6 s decay) past it, all under an 1.8 kHz low-pass. `recapCard`, `nudge` and
  their texts are deleted (unused since part 1). `state().sign` = `{ bulbs, chasing, lines }` (Test Lab
  `recap.state`); the harness checks the sign, the first sign's words, reduced motion and gain ≤ 0.025.
  **Card RC4 (23 Nov 2026, owner's report: a friend on the film page never got the host's show, and guests could open
  this session's recap alone):** only the host (acting host counts) starts the show: the server refuses a guest's
  `recap-show` (lab too) and a guest's `{t:'recap'}` (this session alone) with `not_host`; nobody watches the current
  session alone any more (the client no longer sends `recap`; the Profile list of earlier recaps still replays alone,
  `playAlone`). Buttons (`renderRecap`, also on `members` and welcome; the labels come from the chunk,
  `labelButtons(host)`, `TEXT` `showRecap` / `ask` / `asked`, to keep the room page's budget): host ✨ "Show the recap
  to everyone", guest 🙋 "Ask the host for the recap" → `recap-ask` + a hint; before ready / once shown a hint
  (`error.recap_not_ready` now says 2 h, `error.recap_shown`); Profile / ⋯ More / phone press `#recap-open` (the same
  flow). Delivery to every view: the stage
  lives in `.player-wrap`, so `keepRecapInView` makes that place visible: on the film page `leavePeek()` leaves "👁 Show
  the page" / "🎯 Pick the video" (the room view was a 48 px strip there, the stage had no size: the owner's case) and
  asks the extension out of the film's own fullscreen (`{type:'fullscreen', on:false}`); the Shorts view gives way
  (`renderShorts`); `html.rc-showing` hides `#game-stage` (not `.in-tab`) in `recap.css` while it plays; a 1 s watch
  re-checks while the show runs (`watchStage` in the chunk; `StageOptions.keep`, room mode adds `rc-showing` itself). On the film page the stage counts as a window in `reportLayout` (the
  hole closes whole: no seam). Timing: the broadcast and welcome copies carry the server's `now` (`RecapShow.now`,
  optional, `publicShow`); a client whose `ServerClock` is not synced yet plays from receipt time + that offset (`StageOptions.synced`, in the chunk). End:
  the alarm (`scheduleAlarm` adds `recapShowEnd`) ends a show a minute after its last scene for everyone
  (`endRecapShow(SYSTEM.id, false)`: `recap-show` `show: null`, the video stays paused); `liveRecapShow` no longer
  deletes it silently. Test Lab: `recap.state` adds `role` (`show` / `ask`), `visible` (the stage's `state().visible`).
  Harness `scripts/harness/recap/run.cjs` (CI `site-more`): guest 🙋 reaches the host, no show; the host's press reaches host + guest
  + a late joiner whose clock is 7 min ahead (same scene, on screen). `scripts/harness/recap/shell.mjs` (real Chrome +
  extension, local like the embed harness): Alex on the site, Sam on the film page, Robin in "Show the page"; all three
  see the show, Robin's strip gives way, "Back to the video" ends it for all. e2e `recap.mjs`: guest `recap` refused,
  guest lab show `not_host`, `show.now`.
- **Session recap group photo (card RC3, 23 Nov 2026; `packages/shared/src/recap-photo.ts`, site `ui/recap-photo.ts` +
  `ui/recap-photo-draw.ts` + `ui/recap-photo.css`, a lazy chunk loaded by `ui/recap.ts`; Premiere's lines and places are
  in `packages/shared/src/recap-photo-art.ts` since card APP45, the phone app draws from the same; design
  `docs/internal/design/recap-photo.md`):** the last scene of a room's recap show. Owner's picks: all three designs
  ship (`PHOTO_DESIGNS`: `premiere` "Premiere" / TR "Gala", `lanterns` "Lantern night" / "Fener gecesi", `scrapbook`
  "Scrapbook" / "Albüm"), the default is Premiere (`PHOTO_DEFAULT_DESIGN`); each person picks the design of their own
  copy (`opt:photoDesign`, last pick); the designs never read the room theme. The pose before anyone picks is one
  constant, `PHOTO_DEFAULT_POSE`: `'camera-if-on'` (owner, 23 Nov 2026: 📷 if my camera is already on for the room,
  else 🙂; 10 s to change); `'avatar'` (always 🙂) is the other rule. A default never turns a camera on; every copy
  works out an unpicked person's default the same way (their camera reaches it or not).
  Server: `recap-show` adds `photo: RecapPhoto { at, take }` to the show (`at` = the poster's start +
  `PHOTO_AFTER_POSTER_MS`); old clients ignore it and end at the poster. `{t:'recap-pose', pose:'cam'|'avatar'|'out'}`
  (validated, only while a show with `photo` runs, one per person per `PHOTO_POSE_GAP_MS`) is kept in memory
  (`photoPoses`, by the public member id, never `cid`) and broadcast `{t:'recap-pose', id, pose}`; the welcome's
  `recapShow.photo.poses` brings late joiners up to date; the poses go with the show. `{t:'recap-photo-again'}` (anyone)
  → `nextTake`: only after this take's shot, at most `PHOTO_TAKES` (3) per show, one per `PHOTO_AGAIN_GAP_MS` (20 s)
  room-wide → `{t:'recap-photo', photo}` with the 3 · 2 · 1 `PHOTO_AGAIN_LEAD_MS` (3 s) ahead (no second get ready).
  `recapShowEnd` keeps a show with a photo until its last shot + `RECAP_PHOTO_KEEP_MS` (3 min). No `PROTOCOL_VERSION`
  bump (optional field, new message types; a stale client ignores unknown types). Lab `{t:'lab', op:'recap-photo'}`
  moves the running show's photo to now (lab server only).
  Captions (QAS-2, 25 Nov sweep: "…togeth…", "25 November…", "HERKES Gİ…" were cut): a caption's `TextOpts.least`
  lets `shrunk` make it smaller to fit `max` before `fit` cuts it with "…" (room name, date · time together, the watched
  line, the tickets' words); only film titles past `least` may still be cut. `fit` records every cut in `photoCuts`;
  Test Lab `recap.photoCaptions` (`labCaptions`) draws the three designs with the longest words (a September
  Wednesday, 23 h 58 min, a 25-letter room name) and lists the cut captions per design; `recap/photo.cjs` checks it is
  empty in English and Turkish.
  Timeline (`photoPhase`): `ready` (`PHOTO_READY_MS` 10 s, take 1 only), `count` (`PHOTO_COUNT_MS` 3 s), `done` at
  `shotAt`. Client: `playRecap`'s `draw()` starts the scene (`startPhoto`) once the server clock reaches `photo.at`
  (room mode, with `StageOptions.photo` from `room.ts`: the room name, `members`, `myId`, `seatCams` = the cameras this
  browser shows, `isShell`, `send`); fewer than `PHOTO_MIN_PEOPLE` (2) people (a paired TV is no person) = no photo, the
  show stays on the poster. `.rc-stage.rc-photo` hides the show's head, filmstrip and scene buttons (mute, the host's ▶
  Back to the video and ✕ Close for me stay); room messages reach it through `Stage.on`. The scene: one 1920 × 1080
  canvas (`.rp-canvas`, 16:9 in the space above the picker bar, nothing covers a spot), redrawn at `LIVE_FPS` (15)
  from three layers (`buildLayers`): `base` and `top` are SVG images (the designs ported from the mock-ups' `make.mjs`,
  drawn on the 1600 × 900 design frame), the faces between them (`drawFrame`: each spot's clip, a camera
  cover-cropped on its upper third from a hidden `<video>` per stream, else the avatar `/avatars/<id>.svg` on the
  design's backdrop, else the name's first letter), every word with `fillText` after `document.fonts.load` (an SVG
  image can't use web fonts). Layouts are pure (`photoLayout`, `spotParts`, `fixedBoxes`; unit-tested: on the frame,
  ≥ 24 px apart, clear of the caption / ticket / mascot, 1–15 people): Premiere one row of seats for 2–4, rows B
  (behind, 82 %) and A for 5–12; Lantern night a zig-zag row up to 8, alternate columns in two rows for 9–12;
  Scrapbook one row up to 4, two rows for 5–12, fixed tilts (`printTilt`). Names are cut to fit their plaque / tag /
  print; `framePeople` drops "🚫 Not me" (no spot, no name), the first `PHOTO_MAX_SPOTS` (12) get spots and the rest
  are one line ("Also with us: …"). Words follow the viewer's language (`photoWords`: the room name or "Our movie
  night", the date, time together = `recap.watchSec`, the last title cut at 48 + "and N more", the old-camera date
  stamp `dateStamp`). Get ready: the picker bar (`.rp-pick`: the title with the seconds, three live thumbnails as a
  labelled radio group, 📷 / 🙂 / 🚫, "Remember my choice" = `opt:photoPose`, a note when my camera is off, I am out,
  or on the film page where the cameras live in the room view and everyone is drawn as an avatar). While the picture
  is live `html.rp-shooting` fades the floating camera window (`#voice-cams`, still playing). 3 · 2 · 1: a gold ring
  (`.rp-count`, `--rp-turn`), "Smile! Cameras stay live", `aria-live` "Photo in 3 / 2 / 1". The click: each camera's
  frame → `createImageBitmap`, one soft flash (≤ 0.8, `.rp-calm` with reduced motion), a short shutter only with room
  sounds on, the print lands (`.rp-print`). Keepsake (`.rp-keep`): design chips redraw the same moment from the same
  bitmaps, ⬇ Save photo (`toBlob` PNG, `photoFileName` = `moviemigo-<room-slug>-<date>[-take].png`), ↗ Share (touch,
  `navigator.canShare({ files })`), ↻ One more (hidden after take 3). Phone upright: the picker and the keepsake's
  bar go under the video (`.rp-dock` after `.player-wrap`); buttons 44 px; while the dock shows, the faces strip hides
  (QA-G4, 25 Nov sweep: on a 360 px phone it pushed the message box under the tab bar; `recap/photo.cjs` checks it
  at Galaxy S5 size). Nothing is uploaded; bitmaps, the canvas
  and the blob live in memory and go with the scene. Test Lab `recap.photo` (local preview with made-up people and
  test-pattern `captureStream` cameras: count 2–15, a design, `avatars`, `now`, `out`, `close`; `room` = the running
  show's photo now, lab server) and `recap.photoState` (phase, take, design, my pose, names, camera / avatar per
  face, poses, picture); unit `recap-photo.test.ts`; e2e `scripts/e2e/recap.mjs` (RC3 part: `photo` in the show, poses
  relayed and in the welcome, bad pose refused, one more after the shot and its 20 s gap); harness
  `scripts/harness/recap/photo.cjs` (CI `site-more`: three browsers, two fake cameras, one avatar and "Not me"). Privacy:
  `privacy.html` "Voice, camera and streams" + the device list, both languages.
- **Hold a hand (cards APP20 and APP31, 28 Dec 2026):** `{t:'touch', on}` is passed on to the other one (`{t:'touch',
  by, on}`, `by` = a member id) only while exactly two people are in the room, away seats counted (`touchLimit`: 10 at once, then 2 a
  second). Nothing is kept, no echo, no stats. E2E `touch.mjs`. How the app uses it: `mobile.md` "Hold a hand"; the rules both share: `packages/shared/src/hand.ts`.
  **On the site** (`ui/hand.ts` + `.css`, a lazy chunk loaded when the room page is idle; `startHands`): a press of 350 ms on the other
  one's face in `#voice-people` (pointer, or Space / Enter) sends `touch`, again every 2 s; a shorter press opens the face's menu as
  before, and the click a hold ends in is swallowed. The face gets `data-hand` = `mine` / `theirs` / `both` (a ring of light; with `both` the two rings
  beat on the room's clock, `untilBeat`; still with reduced motion). The faces are drawn anew at every change in the room, so an
  observer puts the ring back. "Sam is holding your hand" is said once a minute at most. Only the window's own `blur` ends a hold: the box
  somebody was writing in loses the focus with every press on a face. No switch on the site: nothing is felt there. Test Lab `hand.state`, `hand.show`,
  `friends.hand`; harness `pick-together`.
- **Pick together (cards APP17 and APP31, 28 Dec 2026; `packages/shared/src/both.ts`, what one person sees `both-view.ts`, shared with the app):** the same cards for
  everybody, yes or no in secret, the first card that all of them want starts. `{t:'both', op:'open', cards}` (2 to 20
  YouTube videos, `cleanBothCards`; paced like queue changes; in a host-only room the host alone), `join` / `leave` /
  `close` `{id}` (closing: the opener or the host), `say {id, card, yes}`. The room answers `{t:'both', both, mine?,
  found?}`: `both` = `{id, by, cards, in, over?}` for everybody, `mine` = that person's own answers, sent to them alone.
  **Nobody hears that somebody else has answered**: an answer goes back to its sender only, and the round's count is never
  sent. A card is found when at least two people take part and everybody who is here said yes (`bothState`); somebody who
  is away is not waited for, but their "no" counts. Found: the video is loaded like any other (so it starts with 3-2-1) and
  the round is gone; `over`: no card is left that all could want (written into the round, so it stays over when somebody leaves it). Stored as `both`, dropped after an hour
  (`BOTH_MAX_AGE_MS`, the room's alarm) and with the room (privacy.html). An old page ignores the message. Unit
  `both.test.ts`, e2e `scripts/e2e/both.mjs`.
  **On the site** (`ui/both.ts` + `.css`, a lazy chunk with its own `TEXT`): opened by `#both-open` in the Queue tab and by ⠿'s twelfth
  tile `both` (only for whoever may change the queue); a round that runs changes the button's words. It stands in the drawer (below), never over
  a YouTube player. Cards come from six topics, own words (the room's search) or the queue's own YouTube videos (`queueCards`; their titles through
  `media-info.ts` `foundTitle`, as the server often sends a title later). A card is pushed, answered by a button or with ← / →. The others are asked where
  the room's notes go (`#both-invite`; in the tab in view, `#both-ask`, while the notes' place is hidden). The chat's activity line says
  "Picked together: …" instead of "opened". The video's picture stands whole with nothing on it. A phone lying down has no room for it: hidden there.
  **The drawer** `ui/drawer.ts` (from the feed's, which uses it too): beside the video at the page's right, or under it; it follows the
  player's size (`ResizeObserver`), says its height as `--drawer-h` and gets the class `short` below 480 px (the ticket lies down).
  Test Lab `both.state` / `start` / `join` / `say`, `friends.pick` (four open films, `lab-cards.ts`); harness `scripts/harness/pick-together` (CI `site`).
- **Rate the film (card FR1, 21 Nov 2026; `packages/shared/src/film-rate.ts`, site `ui/film-rate.ts` + `.css`, a lazy
  chunk):** "⭐ Rate the film" `#dock-rate` sits in the rail's first group and shows only on the film page (`isShell`)
  for the host (`renderRateButton`, on `members` and every `rate`). `{t:'rate-start'}` (host only, else `not_host`;
  a running poll is re-sent instead of a new one; `commandLimit`) snapshots the named people (`RatePerson`, at most
  `RATE_PEOPLE_MAX` 16) and the browser keys it waits for (`expect`) and broadcasts `{t:'rate', rate: FilmRate}`
  (`id, by` (name), `at, people, answered, waiting, results?`). `{t:'rate-answer', id, stars, most?, least?, again?,
  word?}` (validated by `cleanRateAnswer`: half stars 0.5–5, ids ≤ 40, `RATE_AGAIN`, `RATE_WORDS`) counts once per
  browser key; a key not in `expect` (not here at the start) answers only while `expect` and `answers` are under
  `MAX_MEMBERS`, and once per address (`lateRateIps`, IP hashes in memory only; SEC8-2, review 8 R8-11, so a new
  browser id per reconnect can't stuff it); when every expected key still here has answered the server adds `results` (`tallyRate`: `votes`, the
  average to one decimal, a 10-step `hist`, `most` / `least` picks with names and counts, `again`, `words`).
  `{t:'rate-end'}` (host): results now, or, when they are out, closes it (`rate: null`). Stored as `filmRate`
  (`{ pub, answers, expect }`; answers and keys never leave the server), sent in `welcome.rate`, dropped an hour after
  it started (`RATE_MAX_AGE_MS`, by `liveFilmRate` and the room's alarm) and on the room's deletion (privacy.html).
  Client: `showRate(rate, ctx)` opens a `.dialog-backdrop` (the film page's hole closes) with five steps (stars as
  ten half buttons, most, least, again, one word; Back / Skip / Not now; the last waits for "Send ✓"), sends once,
  then "N of M answered" (the host: "Show the results now"), then the results card (average, stars, bars, picks,
  again, the top word, "Why? Tell each other in the chat 💬", host "Close for everyone", "💬 To the chat"). "Not now"
  / ✕ / Esc close it for this tab (`rate:closed:<ask|results>:<id>` in sessionStorage; `rate:sent:<id>`). Test Lab
  `film.rate` (start it anywhere, host only) / `film.rate.state`; unit `film-rate.test.ts`; e2e
  `scripts/e2e/film-rate.mjs`; harness `scripts/harness/film-rate/run.cjs` (CI `site-more`); the embed harness clicks ⭐ on
  the film page; shots `rate-ask`, `rate-results`.
  **Card FR2 (30 Nov 2026):** six questions: "Your score" (the hint says everyone sees the scores), "Who liked the film
  most?", "Who liked it least, do you think?", "Would you watch it again?", "Who should pick the next film?" (`next`, a
  person id) and "Describe the film in one word" (`word` is now typed: an `input.fr-word`, Enter or "Send ✓"; the
  server cleans it with `cleanRateWord` = `cleanText` at `RATE_WORD_MAX` 24, a non-string or > 200 chars is
  `bad_message`, an empty one is dropped). The server stores each answer with `by` (`RateEntry`: the answerer's id,
  name, avatar; never the browser key) and `tallyRate` adds `next` picks, `scores` (each answerer's stars with their
  name, highest first) and `words` as a cloud (`{w, n}[]`, case-insensitive, first spelling, at most `RATE_CLOUD_MAX`
  20; until FR2 a record of fixed words, which the client ignores). Who picked whom and who typed which word stay on
  the server. Results card (**card FR3, 1 Dec 2026, the owner's pick A "verdict tiles"**, `docs/internal/design/fr3-rating-card.md`; `resultsBody` in `ui/film-rate.ts`, `.fr-results` in `film-rate.css`): the big average and
  stars ("from N people"), then everyone as a row of seats (`.fr-seat`: face, name, own ★; `n2` two centred, `n3` / `n4`
  one row, 5–8 `many`: two rows of four), then two tiles "Liked it most / least" (`.fr-tile v-right|wrong|split|same`,
  mint / rose / lilac on the card's night) with the verdict (`.fr-verdict .fr-hit|miss|split|same`: 🎯 Spot on! / 🙈
  Nope! / 🤝 Split, emoji + word, never colour alone) over "Guess" (the most-voted picks) and "Really" (`actualPicks`
  with ★); when every score is equal (`allSameScore`, `guessVerdict(..., scores)` → `same`, before `split`) one tile
  "🟰 Same score for everyone · Nothing to guess this time." replaces both (FR2 listed everyone as most and least);
  `guessVerdict`'s `split` (a 1–1 tie, card QA4) is never 🎯. Then two small boxes (Watch it again? 👍 🤔 👎 · Picks the
  next film), the one-word cloud (bigger = typed more, "×N" in gold), and Close (for everyone, the host) · "Why? Tell
  each other in the chat" (hidden on a phone) · 💬 To the chat. Names never wrap: one line, "…", the whole name in
  `title`; a tie shows the first person and "+N" (`.fr-more`, the others in its `title`); on a phone the tiles' small
  faces go so the names keep their room. FR2's histogram and score chips are gone. Fits without scrolling at 1366,
  1920, iPhone 13 and iPhone SE with 2, 4 and 8 people, EN + TR, every theme (the card keeps its own night gold; only
  the primary button follows the theme). Test Lab `rate.tie` (a tied card in this tab; its Undo brings the room's real
  poll and window back) and **`rate.demo`** (2 / 4 / 8 with long names / same: a made-up card, and whether it fits,
  scrolls, wraps a name, its verdicts; Undo: close). Unit test `film-rate.test.ts`; harness `film-rate` (the real flow,
  then `rate.demo` at four sizes × EN / TR, every theme at 1366); shots `rate-results`, `rate-demo-4|8|same`. **End-of-film offer:** room.ts
  `checkFilmEnd` (every 5 s and from the player's `onEnded`) offers the host `offerRate` (a calm `.fr-offer` card at
  the bottom, no backdrop: "The film is over — rate it together?" No thanks / ⭐ Rate it → `rate-start`) once per item
  (`rate:offer:<room>:<item>` in sessionStorage) when the item is a video file, a film page (in the shell, through the
  extension) or Vimeo (never YouTube, TikTok, SoundCloud, radio, streams), at least 40 minutes long (`RATE_FILM_MIN_S`),
  no poll is running, and the player reached the end (≤ 2 s left, or `onEnded`) or the room is paused in the last 3 %
  (credits). A poll starting closes it. Test Lab `rate.filmEnded` (fakes the end for the host), `rate.fill` (answers
  the open questions and sends; Undo closes the poll for everyone), `film.rate.state` adds `offer`; shots `rate-word`, `rate-offer`; privacy.html
  (both languages, 30 Nov) says the scores show with names.
  **Card QA6 (4), 1 Dec 2026:** `people` (the names one can pick) has one entry per person: two tabs of one browser were listed twice ("Liked it most: Alex, Alex"). `rate-start` keeps `pids` (person key → their id in `people`, server only) and an answer's `by.id` is that id, so the results match whichever tab answered. Test Lab `film.rate.state` → `people`. Harness `qa6` part (4).
  **Card QA5 (2), 30 Nov 2026:** a co-host on "Join in?" (frame away) kept the old "The film is over — rate it together?" two items later: only the watching path of `applyState` removed `.fr-offer`. Both paths now call `movedOn()` when the item changes (closes the "Video ended" card and the offer, and cancels an offer whose chunk is still loading: `offerFilmRate` remembers the item in `rateOfferFor`). Harness `scripts/harness/qa5` part (2) (Test Lab `frame.close`, `rate.filmEnded`, `film.rate.state`).
- **Film page without the extension (card NX5, 26 Nov 2026, owner's decision; replaces NX2 "Watch in a window" and
  its HW1 / QAS-11 follow-ups, all removed):** a film page (`media.kind === 'page'`) for someone without the extension.
  A page can't read or control another site's video, so there is no hand sync any more: the card says one thing.
  Extension users see no change (`#external-ext`, the overlay). **Adding:** `#ext-dialog` ("This link is a web page")
  offers 🧩 Get the extension (`/extension.html`, new tab), **Add anyway** (`#ext-add`, `extDialog.add`: adds the
  item; the frame then shows the card) and Cancel. **The card** (`#external-noext` in `#external`, `showExternal` in
  `room.ts`; `#external` gets `.noext`): the "This video is on another site" label hides; the site shows once as
  `🌐 <host>` (`#external-host`; no third-party favicon: it would need a new `img-src` host and would tell a favicon
  service or the film site who is in the room before anyone chose to go there); the page's title (`#external-title`)
  shows only when it is a real title (not the address or the host; a late `title` message redraws the card); one line
  and ONE button. `device.ts` `canInstallExtension()` (a computer, not iOS / Android / a phone / a touch-only device,
  a Chromium browser, not Firefox): yes → `noext.text` "This video plays on its own site. Get the Moviemigo extension to
  watch it together in sync." + `#external-get` "🧩 Get the extension"; no → `noext.cant` "This site needs the Moviemigo
  extension on a computer (Chrome, Edge or Brave)." with no button and a small `#external-open` "Open the site" link
  (`target=_blank`, `noopener noreferrer`, http(s) only; no sync claim). **Server:** a `{t:'hand'}` from a tab still
  open from before is dropped (the protocol keeps the message, no `PROTOCOL_VERSION` bump; `packages/shared/src/
  hand-sync.ts` stays for its validation), nothing is stored; a room's old `hand` storage key is deleted when the
  object loads (privacy.html "Changes", 26 Nov 2026). **Tests:** harness `noext/run.cjs` (CI `site-more`: the dialog has no
  🪟, Chrome 1366 EN + 1920 TR: one line + one button, a phone and Firefox: "needs a computer" + Open the site, fit and
  ≥ 24 px targets, 1024×600, the Test Lab hook agrees), `help/run.cjs` (the card fits at 1366 and 1024×640 in EN and
  TR), Test Lab `film.noext` (shown, installable, text key, button, link, host) and 🧪 scenario `filmNoext`; shots
  `film-dialog`, `film-noext`.
- **Party lights (card PARTY1, owner 25 Dec 2026):** soft coloured light behind the room, for everyone, switched by anyone.
  - *Truth:* `RoomSettings.party` (`true` or absent). Message `{t:'party', on}` → server `case 'party'`: with `hostOnly` on, only the
    (acting) host, others get `not_host`; no change → the settings go to the sender only; else `setParty` stores it and everyone gets
    `{t:'settings', settings, by}` (`by`: who pressed, sent only with this change, optional; no protocol bump). It is a mood, not a rule:
    `freezeIfLongEmpty` switches it off once the room has been empty for the idle grace (2 min; the alarm runs for it even with nothing
    playing), so a reload keeps it. It is not part of the `settings` message.
  - *Switch:* `roomMoreItems({party})` = the first row of ⋯ More (computer, tablet and the Shorts rail's ⋯ More; `menuitemcheckbox`, On /
    Off at its end, a drawn mirror ball `.party-ball` in `room.css`); on a phone the row `.ph-tray-party` in the 😀 sheet
    (`phone-room.ts`). Locked with the `hostLock` reason for guests of a host-only room. `swm-party` (window event) redraws both.
  - *Lights:* `ui/party.ts` + `party.css`, a lazy chunk loaded when they first go on (`drawParty` in `room.ts`, called from `applyState` and
    the `settings` message). `.party-lights` hangs on `<body>` (`position: fixed; z-index: -1`, no pointer events, `aria-hidden`): over the
    theme's scene, under everything else. Four gels (gold, rose, teal, plum) and the ball's flecks, one SVG two screens wide. The
    layer's own ground dims the scene; while `html.party-on`, `.theater`, the top bar and the side cards go a little sheer (the player
    stays opaque). Nothing in full screen, on a TV, in the phone's Shorts view or on the film page; in the film page's room
    view it is cut by `--hole-cut`.
  - *Calm:* drifts 47–61 s, colours 34–44 s, a fleck takes over 6 s to brighten a point, on / off / dim (`.dim`: the video is paused) fade over
    `--party-fade` 6 s; only `transform` and `opacity` move; a hidden tab pauses them (`.held`); reduced motion: a still glow, no flecks.
  - *Said once:* the others get `#party-note` (the "Alex paused" pill, same setting `opt:actionNotice`) in the widest gap of the top bar,
    beside a Short, or over the bottom edge, never over a video or a button; everyone gets a room activity line (a phone only
    that). Texts: the chunk's `TEXT`; the switch's in `i18n.ts` (`party`, `party.d`).
  - *For me only:* Settings → My screen `#opt-party` (`opt:party`, '0' = off; on a phone in the Me tab).
  - *Tests:* `protocol.test.ts`; e2e `modes` (anyone, `not_host`, no browser id) and `idle` (reload keeps, empty room resets); harness
    `party`; contrast page `party` (every gel at full, three places of the drift, all themes); Test Lab `party.lights [on|off]`.
- **Simpler room (0.9.93.13, card 6, owner's picks C + D):** `ui/room-more.ts` `roomMoreItems` = the room's "⋯ More"
  list (games (phones), film time (host), save, recap, shortcuts (computer), sync test (dimmed while something plays),
  rules; R9, 0.9.97.16: nothing else, Help · Feedback · Privacy are one small line at the foot of the profile menu,
  `.profile-links`, and the profile has no ⟳ Reconnect),
  shown by the computer's `#room-more` menu and the phone's ⋯ sheet in the same order; `settingsDialog.open(section)`
  opens Settings at that category (⚙️ = `view`, ⋯ → Save = `room`), the category list always beside it (card SIMP1
  ended card 6b's "solo" sections); ⋯ → Games goes through the invisible `#more-game` anchor (games
  `extraButtons`). `.room.fresh` until the first item: on a computer no queue / people tabs or sync-test button (Share stays since
  0.9.96.23: the owner missed screen share in an empty room; it needs no video). Test: `scripts/harness/room-more/run.cjs`.
- **Tabs:** 💬 Chat, 🎵 Queue, 👥 People (equal widths); 👤 Profile is not a tab: the button at the top right (my
  avatar; ⚙️ Settings sits right of it, the only settings entry point since 0.9.87) opens a menu below it (`.profile-pop`; closes on outside click/Esc;
  in the shell the hole closes while it is open). Everyone starts on 💬 Chat; a reload in the same tab keeps the tab
  (`sessionStorage` `tab:<room>`). A tab the person picks before the room's first answer is kept: the first-tab choice (`chooseFirstTab`) does not take it back (a capture-phase click on `[data-tab]` sets `tabChosen`; harness `scripts/harness/tab-early`, CI `site-more`).
- **Room UI 0.9.80 (user chose 1B 2C 3B 4A 5A, design page `oda-arayuzu`):**
  - **Chat bubbles** (`ui/chat.ts`): mine on the right in the accent color (no avatar), others on the left with avatar
    + name; consecutive messages from the same person within 3 min merge (`.cont`); room actions centered between thin
    lines; send arrow (`#chat-send`) inside the box.
  - **Chat kept until the room is deleted (card CH1, 0.9.97.141):** the server keeps the chat in pages
    (`packages/shared/src/chat-store.ts` `ChatStore`): `chatp:<n>` = 50 messages each (≤ 128 KiB a value), `chatMeta` =
    `{first, last}`; a message rewrites only the last page (written with the room's first message too, so a short chat
    survives a restart); past `CHAT_KEEP` (1000) the oldest page goes (1000–1050 kept); deleting the room
    (`deleteAll`) is the only other wipe; a pre-CH1 room's single `chat` key moves into page 0 on load. `welcome.chat` =
    the newest two pages (≤ 100) + `chatMore` (the page to ask for); `{t:'chat-older', page}` → `{t:'chat-older', page,
    messages, more?}` (optional new types, no protocol bump; `chatOlderLimit` 4 burst, 1/s; a bad page is
    `bad_message`, a missing one empty). Pictures go much earlier on their own (IMG2 time limit, `MAX_CHAT_IMAGES`,
    counted from the in-memory pages), their messages stay. Client (`ui/chat.ts`): "Show earlier messages" on top and
    scrolling to the top ask for the next page, which is prepended with the reader's place kept; up to 1200 chat lines
    stay loaded and room-activity lines have their own cap of 150 (they used to share one 120-line cap, which pushed
    chat out in a busy room). The "Show / Hide activity" pill (`#chat-events`, 13 px since QA4) floats in the panel's top-right corner;
    while it shows, the list's scroll area starts below it (`margin-top`, `room.css`, QA26), so no message scrolls under
    it. Test Lab `chat.history` (loaded, activity lines, older page) and lab-only `chat.fill`
    (250 numbered messages, `{t:'lab', op:'chat-fill'}`); e2e `chat-history.mjs`; harness `scripts/harness/chat-history`
    (CI `site-more`).
  - **Delete a chat message for everyone (card MSG1):** `{t:'chat-delete', id}` (optional new types, no protocol
    bump). The server keeps who sent each message in `ChatOwners` (`packages/shared/src/chat-delete.ts`, storage
    `chatOwners`, newest `CHAT_OWNERS_MAX` = 1050 entries, never sent to clients): `k` = a salted 16-hex tag of the
    browser key (`ownerTag`, without the name, so a rename or reload keeps ownership), `p` = the two person keys of a
    private message (its text is never kept). `canDeleteChat`: the sender always; the (acting) host anyone's room
    message, never a private one; a message with no owner record (sent before MSG1) only the host. A room message is
    replaced in its page (`ChatStore.replace`, older pages read from storage) by `deletedChat`: `text: ''`, no `image`,
    `deleted: {by}` (who deleted it), then `{t:'chat-deleted', message}` goes to everyone and unused images are pruned;
    a private one sends a bare line (`id`, `deleted`) only to its two people, whose clients keep their bubble's
    sender, recipient and time. Refused: `not_host`; a second delete does nothing; `chatDeleteLimit` 5 burst, 1 per
    2 s (`rate_limited`). Client (`ui/chat.ts`): `⋯` (`.chat-more`, shown on hover / focus) on lines I may delete
    (`isMe`: my member id or my person key; `amHost` for others' room messages) opens `.chat-menu` ("🗑 Delete for
    everyone", `menuKeys`; since CHAT1 the menu, its keys and the question live in the lazy `ui/chat-extras.ts` with
    its stylesheet `chat-menu.css`, the ⋯ does nothing for the moment before it loads), a long press (500 ms touch timer, or `contextmenu` from touch) opens it on a phone; a
    question (`confirmDialog`), then the send. A deleted message draws as `li.chat-deleted` ("Alex deleted a message",
    to its writer "You deleted a message" (`chat.deletedMine`, QA4) / "Alex (host) deleted Sam's message", not a `.chat-line`, so unread counters skip it) and breaks bubble grouping.
    Test Lab `chat.delete` (deletes my newest message, no question). e2e `chat-delete.mjs`; harness
    `scripts/harness/chat-delete` (CI `site-more`); shots screen `chat-delete`.
  - **@mentions and reactions on messages (card CHAT1, 2 Dec 2026):** the client side is the lazy chunk
    `ui/chat-extras.ts` (+ `chat-extras.css`, the room's JS / CSS budget), loaded when the room calls `chat.link({
    members, content, stickers })` (after `createReactions`); helpers the room already has (`avatarNode`, `menuKeys`,
    `confirmDialog`) are handed over in `tools`, not imported, so the room page's chunk split stays as it was. `chat.ts`
    calls `extras.decorate(li, message)` for every drawn line (a `render(true)` once the chunk is here). It also holds
    the Test Lab commands `chat.history`, `chat.gameInvite`, `chat.fill`, `chat.delete` (moved out of room.ts, titles in
    `ui/lab-texts.ts`) and its own `chat.mention` (types "@…" into the box, lists the names offered) and `chat.react`
    (reacts to the newest room message, 😂 or the emoji given).
    **Mentions** are plain text, no protocol field: `@` + a room name as the box's list writes it ("@Alex Smith ").
    `packages/shared/src/mention.ts` (pure, `mention.test.ts`): `mentions(text, name)` (case-insensitive, a non-word
    character or the edge on both sides, so "@Alexander" and "sam@alex.com" are not "@Alex"), `mentionParts` (longest
    name first), `mentionQuery` (what is typed after "@" before the caret), `mentionMatches` (others whose name starts
    with it, me left out, at most 6). Each client checks its own current name (`members`), so it works in history,
    after a reload and in private messages. The list (`#mention-pop`, `role=listbox`, the box gets `aria-controls` /
    `aria-activedescendant`) sits above the box; ↑ ↓ move, Enter or Tab pick (the form is not sent), Esc closes (both
    caught in the capture phase, before the private bar's Esc and the send). A line that mentions me: `.mention-me`
    (outlined bubble), names in it `.mention` (`.mention.me` for mine). room.ts `case 'chat'`: `chat.mentionsMe(m)` →
    `playSound('mention')` wherever the chat is (on screen, another panel tab, cinema, Shorts, a hidden tab) instead of
    the `chat` sound; a hidden tab's title gets "(@ N)" (`hiddenMention`, cleared with the count on return). Not for
    my own messages (`isMe`) or someone I blocked (SAFE1 stops earlier).
    **Reactions:** `{t:'chat-react', id, emoji}` / `{t:'chat-react', id, sticker}` toggles mine (optional new types, no
    protocol bump; validated: `isItemId`, `isReaction`, `isStickerId`). Server (`reactToChat`): own `chatReactLimit`
    (10 burst, 2 / s, per browser `keyOf`; `chat-react` is "cheap", it does not use the `commandLimit`); only a
    message in the newest two pages (`chatStore.recent`), not deleted (private messages are never stored, so none); a
    custom emoji must be in the room. `packages/shared/src/chat-react.ts` `ChatReactStore` (`chat-react.test.ts`):
    `chatr:<id>` = [kind, owner tags][] (kind = the emoji or `s:<sticker id>`; the MSG1 `ownerTag`, never sent),
    index `chatrIds`; at most 8 kinds a message, 100 people a kind, the newest 100 reacted messages (older ones are
    dropped with their keys); `forget` on delete, `dropKind` when a custom emoji leaves (sticker-remove / clear / the
    oldest pushed out; those messages are sent again), `reset` with the room. Out: `{t:'chat-reacts', list:
    [{id, r: [{k, n, me?}]}]}` — after a change to every connection with its own `me` (`broadcastReacts`, one tag per
    browser), after `welcome` and after `chat-older` to that connection for the listed messages that have some
    (`sendReacts`); an empty `r` = none left. Who reacted is never sent. Client: chips `.chat-reacts` / `.chat-react`
    (`aria-pressed` on mine, "React with 😂 (2)" / "Take back your 😂 (2)") under the bubble, a click toggles; ☺+
    (`.chat-react-add`, shown on hover / focus, always on a touch screen) opens `.chat-react-pick` as a quick bar, as in
    messaging apps (owner's clarification, 2 Dec 2026: "okay, I'll be there in 5" → 👌 in one tap): `QUICK` 👍 ❤️ 😂 😮 😢
    🙏 👌 and "+" (`.chat-react-more`), which opens ❤️ and every emoji of the emoji bar (`REACTIONS` without duplicates,
    hands without a tone; ❤️ is `CHAT_REACTIONS` in protocol.ts, accepted by `isReaction` but not on the bar's pages) and the room's custom emojis; `menuKeys`, below the whole message so no chip is covered, inside the
    chat list's width. A long press on a touch screen (chat.ts, the MSG1 timer) on any room message opens the quick bar
    over the message (`longPress`), and on one I may delete MSG1's menu under it too. No sound for reactions. `settings.noReactions` (the flying emojis) does not turn
    them off. Privacy page: the reaction tags. e2e `chat-react.mjs`; harness `scripts/harness/chat-react` (CI
    `site-more`, computer EN + phone TR); the mention sound in `scripts/harness/sound/run.mjs`.
  - **Switching tables from the hall (card GN2, 23 Nov 2026):** a table game's card in the hall goes through stage.ts
    `pickTable(kind)`: with no table of mine open it is `openTable`; while a table I opened is open (the one I am at,
    else the first with `by.id` = me) it asks in `confirmDialog` "You have a {game} table open. Close it and open
    {next}?" (`hub.switchAsk`, `hub.switchAskText`, `hub.switchYes` "Close and open", `hub.switchNo` "Keep playing").
    Yes sends `{t:'table', close}` for my table (it ends for everyone, as its "Close table" does: the opener ends a table
    for the whole room) and then `openTable(kind)` (the new table opens in my frame, SLOT1); no changes nothing. A table
    someone else opened never asks; side games switch without asking (`openSolo`); the lab's `games.open.<kind>` opens
    directly. **GC2a:** stage.ts notes why a game last left my screen (`noteExit`: Leave table, ✕ Back to video, the
    table closed by someone, a side game opened, cinema mode / fullscreen / no room putting it away) and whether a key
    or a pointer did it (with the focused button): `console.info('[game] off screen: …')` and Test Lab
    `game.lastExit` (lab-tools.ts `registerWindowLab`). Harness `scripts/harness/quiz-keys` (CI `games`): Leave table
    asks on Cancel, a held Enter keeps the table, 600 random keys (no Tab; `TABS=1` adds it, `SEED=` repeats a run)
    leave the Quiz on screen. Test Lab `game.switch` (arg: a table kind, Quiz when empty; resolves `opened` / `kept` /
    `closed-and-opened`). Harness `scripts/harness/game-switch` (CI `games`, EN + TR, Alex and Sam).
  - **A game table in the chat (card GN1, 21 Nov 2026):** a `tables` message with `opened` posts `li.chat-game`
    (`ui/chat.ts` `gameOpened`, a `Line` of kind `game`, local to the tab like activity lines and capped with them, but
    never hidden by "Hide activity"; it counts as unread except for the opener): the game's cover (`games/gallery.ts`
    `coverOf`, loaded lazily with the hall's chunk; 🎮 until then), "Alex opened a Sea Battle table" (`hub.opened`) and
    Join (`hub.join`, `games.join(id)` → stage `join`, the same open as the invite card; not on the opener's own line).
    Every `tables` / `welcome` calls `gameTables(ids)`: a line whose table is gone redraws greyed with "The table
    closed" and no Join. One line per table id. Card ROOM1 R3: the time is a muted lead in the line (not its own row);
    a closed card drops its third column (48 px cover, "The table closed" under the line), so at 1366 it reads in two
    lines. Tables have no seat limit (others watch), so there is no "full" state.
    Test Lab `chat.gameInvite` (JSON of the lines). Harness `scripts/harness/game-chat` (CI `games-more`: open, the line on a
    computer and a phone, Join from it, greyed on close).
  - **⚙️ Settings dialog** (`ui/settings-dialog.ts`, `#settings-dialog`): not a tab; a centered dialog with its
    categories on the left, the same order on every device (card SIMP1, 0.9.97.107): 👤 Me (`me`: open the profile menu,
    📲 Move to another device) · 🖥️ My screen (`view`) · 🏠 Room (`room`: the room's name and people count
    `#settings-room-name` / `#settings-room-count`, filled by `drawRoomTitle`; save / rename / unsave, the old `save`
    section; `open('save')` still lands here) · 👑 Room rules (`rules`) · ⏰ Film time (`schedule`, host only) · 🔊 Sound
    & camera (`sound`: sounds, volume, ducking on the film page, 🎛 microphone and camera = `voice.devices()`, "Check
    before joining voice" = `opt:voiceCheck`, the "Who sees what (privacy)" link) · ℹ️ About (`about`: the version read
    from `.footer-version`, Help, Feedback, Privacy, Terms, Extension, Thanks, Licenses). `createSettingsDialog`'s
    `onShow(section)` fills Room / About / the voice switch when shown. The window is as tall as its longest category
    (`height: auto`, ≥ 540 px, ≤ the window) so none scrolls on a computer; on ≤ 640 px the categories are a wrapping
    row of chips; a phone shows it full screen. Room rules come in two groups, ▶️ Playback (wait, host-only, lock
    queue, countdown) / 🏠 In the room (knock, emojis, streams, clear emojis, emoji rate): `.rules-groups` chips set
    `.rules-box[data-show]`, rows carry `data-group` (Planner's pick C: nine switches scrolled on a phone). Rows are title + short
    description + toggle (`.set-row`, `input.switch`, `role=switch`). Non-hosts don't see the rule toggles; they see
    `#rules-summary` (✓/– summary, "X sets the rules"). The dialog is always in the page (hidden): selectors for open
    dialogs are `.dialog-backdrop:not([hidden])` (closes the hole in the shell, swallows shortcuts). Test Lab: 🖥️ Screen
    → "Settings: <category>" (`settings.<section>`). Harness `scripts/harness/settings/run.cjs` (CI site job): phone,
    tablet, laptop, desktop × EN, TR.
  - **Under the video** (`ui/reactions.ts` `.tray-bar`): "😀 Tepki ▴" tray (Ready-made / Mine, 8 slots, ‹ 1/3 ›,
    🖼️ Add; pressing inside doesn't close it, outside/Esc closes) + the three most recent emojis next to it
    (`localStorage` `recentReactions`); on the right labelled buttons 🎮 Game · 📌 Pin · 🔄 Sync · ⏩ 1× (opens
    `#speed-pop`: the speed picker, below) · ⇥ · ⛶; icons only at ≤1180 px. Fullscreen and Shorts bars stay flat (8 slots +
    ▲▼). In the shell, popups opening over the hole (`[data-island]`: tray, speed, game menu) are islands; they have no
    opening animation (measurements shifted).
    **Card EMO1 (21 Nov 2026): Hand signs** (owner's name: "El işaretleri"). `protocol.ts` `HAND_PAGES` (two pages
    of eight: 👍 👏 🙌 👋 🤞 🫶 ✌️ 👌 · 🤙 🤘 👊 🙏 🤟 💪 ✋ 👐) are pages 4–5 of `REACTION_PAGES` (`HANDS_PAGE` = 3,
    before the room's custom emoji pages); `isReaction` also takes each hand with one `SKIN_TONES` modifier
    (`handInTone`: the tone replaces ✌️'s U+FE0F; no protocol bump: additive). The tray's chips: Emojis (pages 0–2) ·
    Hand signs · In this room · My collection; on a hand page a labelled row of six ✋ tones (`.tray-tones`,
    `reactTray.tone0–5`, `opt:handTone`, per browser) sits above the grid and every hand page (the flat rail /
    fullscreen / Shorts bars too, reached with ▲▼) carries the tone. Test Lab `react.hands`. Harness
    `scripts/harness/hands` (CI `site-more`: phone EN / TR, a toned 🫶 received, the tone after a reload, the rail's ▼). Unit test `packages/shared/src/reactions.test.ts`.
  - **Top bar** (`html.in-room`): "Bağlı" text, ⟳, 🎨 and TR/EN hidden in the room; the connection is the dot of the
    room name (`.room-title-dot` green/yellow/red, short text next to it when not connected, click reconnects; on
    phones only the dot). Language and ⟳ sit at the top of the profile menu (`.profile-actions`); ⚙️ is its own button
    right of the profile picture (`#settings-open`, 0.9.87).
  - **Together card:** "🎙 Sese katıl" + 🖥️ Share (an icon since TG2) on the same row (`.together-actions`); the Share menu has screen /
    camera and a limits note; while streaming the row is full width (`.live-card.active`), quality only for my own
    screen stream. People who can't share (shell, phones without screen sharing) don't see this part while idle.
  - Fixes: an empty pin strip takes no space (`.pin-strip.empty` hidden), the "same spot" badge is one line.
- **Who-paused notice (0.9.68):** when someone else plays/pauses/seeks/changes rate, top-left of the video for 2.6 s:
  avatar + "Ali durdurdu" (`#action-notice`, an island inside the hole; not for my own actions or `SYSTEM`); can be
  turned off in Settings (`opt:actionNotice`).
- **Room layout "Cinema Rail" (0.9.76, user's choice; design canvas A):** the top bar shows the connection dot
  (`.room-title`; card SIMP1: the room name and "· N people" stay in the page for screen readers and harnesses but are
  not shown, they live in Settings → Room; the room has no footer line, `html.in-room .footer` hidden, its links and
  the version in Settings → About; the join screen hides the footer too and puts help behind the join card's ⓘ,
  `.join-info`; **card P-LEGAL-A, 1 Dec 2026 (LEGAL2 review, KVKK art. 10 "at the time of collection"):** privacy and
  terms are a visible small line `.join-legal` right under the name field, "🔒 Privacy · Terms" (13 px, muted,
  underlined, `?lang=` from `translate`), not behind ⓘ; Test Lab `join.links`; harness `settings` (EN / TR, every size)) and "🔗 Davet et" (`#invite-btn`: copies the link,
  share sheet on phones; `prompt` if the clipboard is blocked); the right rail (320 px) has the "Birlikte" card
  (`#together`: title + "Seste 2/6 · 📷 0/4", avatars and names of people in the room (at most 8, "+N"; one person's two
  tabs count once), voice buttons (`#voice-card` is now a row inside the card), below it the stream section
  `#live-card`) and the tabs. The old invite card is gone. On phones the room name and "Davet et" text are hidden in
  the top bar (only 🔗), ⟳ hidden while connected. If the room changes, re-capture the store images (`scripts/store-capture.mjs`, card STORE4).
  **0.9.91 (owner):** on wide screens the right rail ends exactly with the video card (`.side` is 0 tall for the grid
  row and stretches to 100 % of it; the tabs card takes what the Together card leaves) instead of hanging below it.
  Voice / camera / stream buttons use line icons (`ui/icons.ts`, drawn in-house, `setIcon`), red when off.
- **Home page (card 15b, 0.9.96.12, the owner's 1A "Light beam" · 2A · 3A; Design's notes
  `docs/internal/design/home-15b.md`):** `home.ts` + `home.css` (a lazy chunk; its texts are `TEXT` in `home.ts`, no
  `home.*` keys in `i18n.ts`). First screen (`.hm-first`, the window minus the top bar, `--hm-top`): text (`.hm-text`:
  pill, the owner's slogan with its second line in gold, one line, "Create room" (`#start-form`, gold) + "Join with a
  code" (`#join-toggle` → `#join`), the save box (`#start-save` → `#create-name`, `create:<room>`), the continue line
  `#continue` (`lastRoom`, "↺ Continue: name · N inside · Open")) and the art (`.hm-art`, inline SVG: the mascot
  (Stub since card NP3, in the shown theme's costume since card 15d, `placeMascot`; `createMascot({ mood: 'happy', torch: true })` until it loads) shines on a laptop, a tablet and a phone showing the same moment (card 15c) with a sync pill, an opaque chat bubble and four faces (card TH3: `artFaces()` picks woman / man / woman / man from the
  neutral pools `ART_WOMEN` = detective, rocker, astronaut and `ART_MEN` = driver, chef, explorer, spy on every load,
  the first two with the green voice ring; never the culture-tied or costume avatars; text "4 watching · 2 in voice"
  at x 148) (a phone hides the art's words); `aria-hidden`; the bar runs 6 s, the beam breathes, and the screens'
  picture `#hm-pic` (the sunset) carries a hot-air balloon (`.hm-move`, `hm-drift`: 6 s, ease-in-out, alternate,
  ±16 units so the phone's narrow crop shows it; the same spot on all three screens since all three are `<use>` copies
  on one clock); nothing moves with reduced motion. **Freezing the art (TH3):** `html.hm-frozen` stops the bars at
  half and the beam; the balloon is inside the `<use>` copies, where a selector on `<html>` doesn't reach, so it stops
  through the inherited custom property `--hm-drift: none`. Test Lab `home.art` (`registerArtLab` in `home.ts`): the
  next theme on this page only + the frozen art, Undo puts both back; `scripts/shots.cjs`'s `home` screen sets
  `hm-frozen`. **Neon home (NEON2 "Night City", Design's `docs/internal/design/neon2.md`; replaced TH3):** the last block of `home.css`, every rule under `html.in-home[data-theme='neon']`: the slogan's second line in tube letters (`--neon-core` + `--tube`, the tube tokens live in styles.css' Neon block, which also lights the wordmark on every page and sets Neon's focus ring), an outlined cyan pill, a magenta button with dark ink + `--glow` and an outlined cyan second button, magenta / cyan (tablet) `drop-shadow` frames on the devices (each device group's first `<rect>` is its frame), a magenta light cone, glass feature cards with a cyan edge; static), the three feature cards (`.hm-feat`) at its foot.
  Then `#how`: three steps, the extension card, saved rooms (`#recent`), a Help line. No video link box (3A) and no theme strip; 🎨 in the top bar (back since card 15d). Computer / sideways tablet: two columns (slogan 64 px); upright tablet: one centred
  column with the art on top (72 px); phone (`html.phone`): art on top, full-width buttons, compact tiles (40 px). A
  scene theme gets a quiet zone behind the text column (THEME1: `.hm-text::before`, a blurred block of `--hero-scrim`;
  the second section's heading and help line get the same block). The footer shows the site version (`index.html`
  `.footer-version`, bump on every release). Plain themes (gece/matinee/okyanus/gunbatimi; neon has a scene since NEON2) have one layered `--art`
  (gradient + star dust or a pattern; THEME1 removed the corner glows and the drifting `--aura`). **Solid windows (card
  CLEAR-WIN):** six looks have a see-through `--surface`, so their scene shines through the panels; what floats over the
  page (menus, windows, notes, tips) paints itself with `--window` / `--window-2` (the surface over `--bg`) instead; a `.card` that opens over the page (every dialog, the Shorts "Add" box) too. Checked by
  `scripts/check-windows.mjs` (CI) and harness `solid-windows`. **Theme tokens
  (THEME1, Design's `docs/internal/design/themes-2.md`):** `--field-border` (inputs, selects, the switch's off edge;
  `--muted` 62 % into `--surface`, ≥ 3:1) and `--hero-scrim` (`--bg` at 88 % on the six scene themes, `none` on plain
  ones) are worked out in `styles.css` from each theme's own colours, so is `--rail-ink` (card THEME9: the rail's glass,
  `--bg` 62 % into black; Matinee's warm umber `#2e251d`; the games hall's "What's new" box is `--accent`, not `--warn`;
  Ocean's home light is aqua); my chat bubble, the chat's ➤ and primary buttons use
  `--accent-btn` (Gece `#6a4cf2`, white text ≥ 4.5:1); their hover darkens it on Night and Matinee (white ink) and
  turns to the theme's own `--accent-hover` on the dark-ink themes (THEME9, `docs/internal/design/themes-gaps.md`). **The home follows the theme (card NP1, owner's 3A):**
  `home.css` `html.in-home` sets `--hm-accent` / `--hm-accent-fill` / `--hm-accent-ink` to `--accent` /
  `--accent-btn` / `--on-accent` (slogan, pill, "Create room", the step numbers, the help link, the art's progress bars
  and chat bubble); Night (`gece`, or no theme) keeps the brand gold; its soft text is `--hm-soft` (from `--text` and
  `--muted`); the home's thin edges and fills are `--text` mixed with transparent (not fixed white), so they show on a
  light theme too. **Themes (card NP1, owner's 2B):** ids in `@swm/shared/themes` (`THEME_IDS`, ten: gece, matinee,
  okyanus, gunbatimi, neon, lokum, binbirgece, sinema, acikhava, tren; `resolveTheme` gives nothing saved the
  default, Drive-In (`DEFAULT_THEME = 'acikhava'`, card UI4; a phone shows Night for it as for any scene theme), and
  turns a removed one (`REMOVED_THEMES`: uzay, siber, opera, gemi) or anything unknown into Night (`FALLBACK_THEME`);
  a saved choice is never overwritten; Test Lab `theme.default`, home harness checks; unit test `themes.test.ts`); swatches
  and pictures in `themes.ts`. **Balcony** (`matinee`: the id is kept so saved picks work; card THEME10, owner's pick 30 Nov 2026,
  Design's `docs/internal/design/theme10.md` direction C; replaced Matinee / MATINEE2) is the only light theme
  (`color-scheme: light`, its own `--field-border` / `--danger` / `--ok` / `--warn`): a two-tone. The talk around the film
  is daylight (`#e7e3db` page, `#f5f2ec` cards, ink `#1c1a24`, violet `#4a3fb0`); the top bar (styles.css) and the
  film's card `.theater` (room.css, scoped `:root[data-theme='matinee']:not(.shell-film)` so it never paints over the
  film page's hole) take Night's own tokens, so the screen, the rail, "Join in?", games in the frame and their end cards
  keep their night art. Inside `.theater` ART-L's `--al*` recolour is unset and the side games' daylight rules
  (five-frames / garden / snack-bar / how-to-play.css) skip it with `:not(.theater *)`; in a free window, the games tab
  or on a phone they stay daylight. The dim (`.dialog-backdrop`, `.dialog::backdrop`) is the logo's night at 50 %, not
  the image viewer's. ART-C's cover recolour (`--alc-*`) is gone: the covers keep their own art. **The tables' end card
  carries its own ink in every theme** (`.gr-card` sets `--text` / `--muted` / `--surface*` / `--border`, result.css),
  so its podium never reads the page's dark ink (Test Lab `theme.endcard` logs the podium's contrast). The games hall
  inside the rail takes `--text` back (the rail's
  text is white), and the hall's "New" badge keeps the bright amber. Ocean Liner (`gemi`) is gone (scene, mascot,
  i18n). **In the room the scene is soft light (card THEME9):** `room.css` blurs and dims `body::before` under
  `html.in-room:not(.shell)` (its landmarks showed as sharp slivers in the gaps between the cards); the home keeps it sharp. Sunset's sun glow sits at 82 % (it was behind "How it works"). Test Lab `themes.next`, `themes.<id>` (this page
  only, `applyTheme(id, { remember: false })`) and a status line (`registerThemeLab`). Harness
  `scripts/harness/contrast/run.cjs` (CI, `site` job): every theme's text against the real pixels behind it (WCAG AA,
  4.5:1 or 3:1 for large text; the worst 15 % of the background counts; one run per line of a wrapped text) on home and
  the room at 1366 and 1920, help, join, settings, the games hall, the Queue and People tabs, the Invite window and a
  Classics table (a room of its own with `?debug=1`, lab `games.open.classics`; card THEME9) at 1366, the tables' end card
  (`endcard`: `quiz.result` over a Quiz lobby, only the card rated; card THEME10) at 1366, 1920 and phone, and the plain themes on a Pixel 7;
  `REPORT_ONLY=1` for audits. **Font (card FONT1, Design's
  `docs/internal/design/fonts.md`):** `fonts.ts` (`FONTS` sidelit (Bricolage + Figtree) / device / poster (Fraunces +
  Manrope) / polished (Bricolage + Plus Jakarta Sans) / readable / rounded / easy, `DEFAULT_FONT` sidelit (the id is kept after the Seatlit rename, card NAME4: it is a saved setting; its label is "Default" / "Varsayılan" and it is first in the list, owner 15 Dec 2026, so a rename never touches it; card NP1,
  owner's pick A; a page without `data-font` asks for no text font, so the device-font choice downloads nothing), `localStorage` `font`, `applyFont` sets `data-font` on `<html>` (`device` too) from `app.ts` before the
  page is drawn, `fontchange` event); styles.css has one `@font-face` pair per family (latin + latin-ext by
  `unicode-range`, self-hosted OFL variable cuts in `public/fonts/` with their licences, also in
  `third-party-notices.txt`; never a font CDN) and maps `data-font` to `--font` / `--font-title`, so only the picked
  font is fetched. The home titles use `--font-title` (`'Moviemigo Title'`, the variable Bricolage Grotesque: the
  wordmark cut lacks ğ ş ı İ). Setting: ⚙️ My screen `#opt-font` (`ui/settings.ts`); Test Lab `fonts.next`,
  `fonts.<id>` (this page only) and a status line. Saved with `save()`, so the extension's overlay gets it too. Harness
  `scripts/harness/fonts/run.cjs` (CI, `site` job). Card 15e (0.9.97.33): one soft cone, a tidy device row, equal margins (see the Live line). **Stub (card NP3, Design's MASCOT3 `docs/internal/design/mascot-3.md`):** the mascot is
  Stub, a cinema ticket with the logo's ink eyes on the D1 light, drawn in `packages/shared/src/logo.ts` `mascotTree`
  (moods default / happy / watching / waiting / wow / sorry, `small` = the ≤ 32 px cut, `torch` = the usher's torch in
  the right hand); `mascot.svg` / `mascot-happy.svg` come from `make-icons.mjs`; the theme costumes are copied from
  `docs/internal/design/mascot-3/costumes/<theme>.svg` by `scripts/theme-art.mjs` (every costume holds the torch). The
  home's light starts at the torch lens (`LAMP` = 0.908 / 0.561 of the mascot box) and its cone (`beamPath`) is drawn
  from `BEAM_BACK` units behind the lens so it is wide enough for the laptop next to it. Stub also stands beside the help
  page's title and on the extension's "Start watching" card (`start-card.ts`, `createMascot`, waiting). The scenes keep
  their landmarks out of the home's text column: Moonlit Nights' tile panel, column, arch and kandil are mirrored to the
  right edge (one cypress), Drive-In's sign mast stands by the screen and its bulb chain sags low, Night Express's clock
  tower stands left of the locomotive. **Neon** is Night City (card NEON2, `docs/internal/design/neon2.md`): violet-black `#0a0618`, magenta
  `#ff2bd6` tube, cyan `#00f0ff` second tube, a skyline scene `public/themes/neon.svg` (copied by `theme-art.mjs` from
  `neon2/options/a-scene.svg`; `--scene: none` on a phone in `phone.css`, where Neon stays a plain theme: `themes.ts`
  `PLAIN_THEMES` + `hasScene`), the room's cards with a thin cyan edge (`room.css`), Stub's headphones refitted. The games' Stub art and texts are Game Studio's. Harness
  `scripts/harness/home/run.cjs` (5 sizes × EN + TR).
- **Bigger room on a computer (0.9.92.7, owner: "too much empty space"):** above 860 px wide (not the film page,
  Shorts view, TV or phone) `main` has no 1280 px cap; the room's grid is `minmax(0, max(--stage-w, 560px))` +
  `--side-w` (`clamp(300px, 21vw, 400px)`), centred, where `--stage-w = (100dvh − 252px) × 16 / 9 + 28px`: the video's
  card is as wide as the height allows (1920×1080: 1422 px wide video, was 878). The join card (name + avatar) is
  bigger above 700 px (580 px card, 84 px avatar, 58 px field).
- **Frame owner (card SLOT1, owner 23 Nov 2026, `ui/frame-owner.ts`; it replaced "nothing of ours over the YouTube
  player" as a layout rule with "nothing of ours over a PLAYING YouTube player"):** the frame is the video's place in
  the room view, and each person's frame has one owner, local to that screen (nothing goes to the server, no protocol
  field): `video` (default), `game`, `camera`, `stream`, or `none`. `frameOwner.claim(kind, onLost?)` returns the release
  function; one claim at a time (a new claim runs the old one's `onLost`, which moves it out to a free window);
  `release(kind, next = 'none')` (DOCK2: `'video'` hands the frame straight back); `closeVideo()` (DOCK2: while a
  game claim has my video beside it — its `beside` callback undocks — only the video goes: the listeners run again
  with the same owner and room.ts unloads it); `join()` (frees any guest, back to `video`); `onChange(fn)`; `current()` /
  `watching()`. room.ts applies it: any owner but `video` (and, DOCK2, but `game` while `.video-dock` is up) sets `away` → `engine.detach()`, `closeCurrent()` (the player
  is destroyed: no sound, no YouTube iframe, `.yt-rail` goes), `{t:'ready', ready:true}` (nobody waits for me), wake lock
  off; `applyState` keeps the room's state but builds no player while away. Owner `none` with an item shows
  `#frame-join` (`.frame-join`, room.css): "The room is watching “X”. Join in?" (`frame.joinIn`, `frame.join`; card
  ROOM-POLISH: alone in the room (a TV and my own other connections don't count) "“X” is still playing in this room. Watch it?" /
  "▶ Watch", `frame.joinInAlone`, `frame.joinAlone`, redrawn when the people change, its text set only when it changes); Join →
  `frameOwner.join()` → `currentItemId = null`, `applyState(roomState)`: a fresh player that the engine syncs to the
  room's time. `none` with nothing playing goes back to `video` by itself, at once (card UI6b: the `onChange` handler joins in a microtask when the room has no item, and coming back sets `#empty` from `roomState.item` because `applyState` returns early for no video → no video), so the classic start view (`#empty`: mascot, invite, Search a video) shows, never a dark frame. "Leave the video" (card VIDEO-LEAVE, 6 Dec 2026: a rail
  button of its own, `#dock-leave` after ⏭ with the `leave` icon, `aria-label` `frame.close`, title `frame.close: frame.
  closeHint`; it was "⏏ Close the video" in the rail's ⋯; shown only while my frame plays a room video that is not a
  film page) → `closeVideo()`; the host's room playback is not changed; my cameras can then take the frame (🖼 / ⛶)
  until a new item starts (CAM13); DOCK2's ✕ on the docked video calls the same `closeVideo()`. Hidden in the
  Shorts view (it always watches) and in a phone's sideways full screen (the owner's 4B column); pressed from the
  keyboard, focus moves on to "Join in". Lab `video.leave` (`ui/lab-frame.ts`,
  registered by the lab) presses the rail button (`join`: Join in) and writes the frame, the player and "Join in?";
  harness `video-leave` (1366 / 1920 / tablet: leave, the room plays on for Sam, join back in sync; computers: the cameras in
  the freed frame and out again when a new item starts, a stream I watch in the frame ending or popped out leaves "Join
  in?"). **Shorts view (rule 4):** side games stay free frames and
  never claim (a table takes me out of the Shorts view first, GW-BIG), the stream keeps its window, and entering the view joins in (`renderShorts` → `apply`), so no prompt
  there; back in the room view a table whose mode is "the video's place" claims again. Owners: games/stage.ts
  (`syncPlaced`, tables in the video's place on a computer or tablet; phones keep their layouts; GW-BIG: a table
  opened in the Shorts view leaves it for the room view and claims there, the Short docked beside it), ui/live-float.ts (a
  stream I watch), the cameras (`ui/cam-frame.ts`, CAM5 + CAM6: `camFrame()` claims `camera` when the camera stage goes into the
  frame — 🖼 on its bar, ⛶ (the frame, then the room's fullscreen), or cameras arriving into an empty frame (CAM8; a busy frame keeps its owner and they open beside it) — never in
  the Shorts view or on a phone / the film page (`canFrame`); `onLost` puts them back in their window; 🖼 again or the
  last camera leaving releases the frame, and the window, back as a free frame, moves off "Join in" (`avoid` →
  `keepClear`, above the button or below it)). `html[data-frame]` carries the owner for CSS and tests.
  **Card CAM13 (owner, 30 Nov 2026): a video starting takes the frame back from the cameras.** In `applyState`
  (room.ts), a new item, or the room's paused item played, while my owner is `camera` runs `camsLeaveFrame()` →
  `frameOwner.join()`: the cameras' `onLost` puts them in their free window and the video loads here (no "Join in?").
  Games and streams keep their claim (only the cameras move). They go back into the frame only by 🖼 / ⛶ by hand;
  CAM8's arrival rule does not bring them back since the frame is then busy. Lab `frame.videoStarts` runs the same
  step and answers whether they moved (`frame.state` tells where); harness `frame-owner` step 5b (Alex's cameras in the frame → Sam starts
  a YouTube video → Alex's cameras free, the YouTube player loads, they stay out; the bar's frame button ≥ 32 px with
  its name).
  Lab: `frame.state` (owner, player loaded, prompt shown, `start`: the start view shows, `cams`: the camera stage is in my frame, `camsAt`:
  `frame` / `free` / `none`, item), `frame.close`, `frame.join`, `frame.videoStarts` (CAM13, below); `cam.frame [n|off]` puts drawn cameras into / out of
  the frame; `cam.arrive [n|off]` (CAM8) has drawn cameras come on with no forced place and reports where they went and
  whether the window covers the video or the rail. Harness
  `frame-owner` (two people: Alex's table in the place, Alex's video docked beside it (DOCK2: same node, in the side
  panel, not under the table) while Sam keeps playing, the dock's ✕ unloads only the video, ✕ (table put away) → Join in →
  in sync again, mixed owners, Close the video, the camera stage in the frame (Alex unloaded, Sam playing, Join →
  in sync, cameras out → "Join in?" not covered; CAM8: cameras that come on into an empty frame, beside a playing video
  or a table without covering it, the video still playing), a YouTube player docked beside a table (≥ 200 × 200, not
  covered) and back in its place after it; Sam's table with Sam's video beside it, closed → straight back). Harness
  `frame-empty` (UI6b, games job: an empty room, a table in the place and out again (corner, 🪟) and `frame.close` all
  end on the start view, no "Join in?"; GW-BIG: no 🪟 in the table's head).
  **Card RAIL-ALWAYS (owner, 6 Dec 2026): the rail works in every frame state.** The owner's bug: on "Join in?" no rail
  button responded. Cause: `#frame-join` lies over the whole video's place (`inset: 0`) at z-index 5 and the rail
  (`.fs-dock`, a child of `.player-wrap` like it) was at 4, so the card took every click meant for the rail (and, as a
  sibling layer, would have done the same for any later layer above 4). Fix: `.fs-dock` is at z-index 8, above every
  layer of the video's place (`#frame-join` and `#game-stage` 5, `#live-window` and `#pin-form` 6, `.sound-tap` 7); the
  emoji layer (`.reactions-layer`, no pointer events) went to 9 so emojis still fly over everything; the intro (10) stays
  above for its few seconds. CAM9a's own "rail above the cameras in the frame" rule is now covered by the same z-index. The
  old `games/stage.css` rule that set the rail to 6 with a table in the place is gone (it would now lower it). Like
  `.player` / `.empty` / `.overlay`, the "Join in?" card and a stream in the frame (`.live-window.in-frame`) end at the
  rail's edge in the side-rail layout (`right: var(--rail-w)`), so the card is centred in the free space and the
  stream's own bar (✕, mode, 🙈) is never under the rail. Known leftover: on a 480–580 px player the end card's right
  edge can sit under the rail.
  Lab `rail.sweep` (registered by the lab, `ui/rail-sweep.ts`, lab chunk): in the state my frame is in now, every rail
  button that shows must be what `elementFromPoint` finds at its middle (a ✗ is a red line; `rail.sweep json` only
  reports; a button under the lab's own drawer is skipped); buttons with a window of the rail's own (emojis,
  ⋯, speed, volume, quick chat) open and close for real, the others' clicks are caught in the capture phase (nothing
  happens, 🎮 included since it brings an open table back); in the Shorts view the Shorts bar and ▲▼ are swept; a resting
  rail is woken by a mouse move first, and a View Transition in progress (room ↔ Shorts, ≈ 0.4 s, every hit goes to the
  root) is waited out. Scenario `railSweep` walks video → "Join in?" → cameras → a table. Harness `rail-always` (games
  job; 1366, 1920, a tablet: an empty room, the video, "Join in?" also with the rail resting at the edge and a real mouse
  click on ⋯, a table in the place, cameras in the frame, a stream in the frame at 1366, the Shorts view, the scenario at
  1920); the film page: `embed/film-tab.mjs` checks the overlay's rail the same way. The harness fails on the old CSS
  with `#frame-join` named as the cover.
  **Card QUIET-START (owner, 6 Dec 2026): a new video does not interrupt someone in full screen.** The owner watched a
  friend's stream full screen and saw "everyone starts, 3, 2, 1" for a video that never started on his screen. Rules
  (owner's answer, 6 Dec, applied with DOCK2 and GW-BIG): *quiet* = the browser's full screen (any element: the room's
  theater, the stream's own ⛶) or the room's own `.fake-fs`, while a game, a stream or my cameras hold my frame and my
  video is away (`quiet()` in room.ts; a table that keeps my video docked beside it is not away). Quiet, a video someone
  else starts takes nothing and shows no countdown; only the chat line tells it. With a stream (a new item) or my
  cameras (any start, as CAM13), `html[data-quiet]` holds the item (cleared when my frame shows the video again);
  leaving full screen (`fullscreenchange`, `onActive` for the fake one: `quietEnd`), if it still plays and the stream or
  the cameras still hold my away frame, `frameOwner.closeVideo()` sends them to their window and the frame asks "Join
  in?". Not quiet, a new item now takes the frame from a stream too (`camsLeaveFrame(fresh)`; not on a phone's layout,
  PH5b), with the countdown. A table keeps the frame in every case (GW-BIG: a table has no small window and takes an
  emptied frame back at once; DOCK2: a docked video plays the new item beside it). The "3, 2, 1" shows only while my
  frame shows the video or "Join in?" (`frameOwner.current()` `video` / `none`), never over a game, a stream or the
  cameras (a docked table included). My own start in full screen takes the frame (QA5 (3)). Lab `start.quiet`
  (`ui/lab-page.ts`, with `film.noext` and `app.staleChunk` moved there for the room's JS budget) and the scenario
  `startQuiet` (needs a video and its own ▶ Run click: my cameras, ⛶, a fake friend's sync test waits, leaving full
  screen → "Join in?"); harness `quiet-start` (site-more job; 1366 / 1920 / tablet: a docked table gets the new video
  in the dock with no countdown over it; full screen then a table: nothing taken, no countdown, nothing on leaving;
  full screen then my cameras: the video waits, "Join in?" after; a stream gives way with the countdown, in its own
  full screen the next one waits; the scenario). Known leftover: an iPhone's stream filled by its own ⛶ (no element
  full screen) is not "quiet".
  **Card QA5 (3), 30 Nov 2026:** with an empty frame (`none`: a table closed, or "Close the video") and something playing, pressing "Start now" on a new link asked its own starter "The room is watching … Join in?". The room's `state` message names the action and who did it: `load` by me sets `startedHere`, and `applyState` then joins the frame at once for that new item (a game, camera or stream in my frame keeps it; a friend's new video still asks). Harness `scripts/harness/qa5` part (3) (Test Lab `frame.close`, `frame.state`).
- **One remote (0.9.92.8, owner's picks 2A / 3A / 4A changed on https://claude.ai/artifact/LP8aB9RzKFZh3N6sAkEDvG):**
  on a computer (not the film page, phones or the Shorts view) the toolbar under the video is hidden whenever the
  dock is shown in the window (`.dock-window`); the dock is the only remote: 💬 (only in fullscreen or with the side
  panel hidden), 😀, 📌, 🎮 `#dock-game` (an `extraButtons` of the games stage, its hall opens left of the rail), 🎙 / 📷,
  🖥️ only while someone streams, ⋯ `#dock-more` (`#dock-more-pop`: one "⏩ Speed · 1×" row `#dock-speed-row` that
  opens the speed picker in place, sync, next, side panel, "keep the controls open"), ⛶. `#dock-speed` / `#dock-skip` are hidden there. YouTube (`.theater.yt-rail`, set when the player is
  YouTube): the rail is a 58 px column beside the video, never on it: `.player` / `.fs-catcher` end at its edge while
  it shows (a mouse move, hovering it, an open window of it, a paused video, always on touch screens) and fill the
  width when it rests (`.dock-idle`), in the window and in fullscreen. **0.9.93 (owner: "not on every move; open when
  the mouse comes to the right side, close at once when it goes"):** on a computer on the site (not the film page, not
  touch) the dock waits for the edge (`edgeMode`, `.rail-edge-mode`): `setNear` opens it when the mouse is within
  `EDGE_IN` (72 px) inside / `EDGE_OUT` (28 px) outside the video's right edge (document `mousemove`) or on
  `#rail-edge` (a see-through strip over the right edge, clear of YouTube's own top / bottom buttons, only while the
  dock rests: a YouTube frame keeps its mouse moves), and closes it `HIDE_MS` (250 ms) after the mouse leaves (the
  dock, the edge, the video) unless one of its windows is open; a new video shows it for 2.5 s. Since 0.9.93.2 a rail
  window (emojis, ⋯, speed, the games hall; not the message box while it holds text) closes `LEAVE_MS` (450 ms) after
  the mouse leaves the rail, and when the page loses focus to a frame inside the theater (a click on the YouTube video
  never reaches the page), by the same synthetic outside `pointerdown` the windows listen for (`closeRailWindows`); in
  0.9.93 an open window kept the rail out in fullscreen (owner). **0.9.93.5 (owner's screenshot: the rail stayed
  in fullscreen while YouTube's bar had gone):** a rail button keeps the focus after a click, and any key press (Esc
  closing its window, a shortcut) makes it `:focus-visible`, which `railBusy` counted as "busy" for good. Now the rail
  lets go of the focus when the mouse leaves it or its windows close (`letGoOfRail`; not the message box while it holds
  text), and focus only holds it for keyboard users (`tabbing`: a Tab press, cleared by a mouse move / press). **0.9.93.7 (owner: "the rail never goes away in YouTube fullscreen"):** a touch-screen laptop can report its primary
  pointer as coarse; `isTouch()` then made the room treat it as a tablet: no edge mode, and the "rail stays on touch
  screens" CSS plus `dock.contains(activeElement)` in the non-edge `dockBusy` held the rail out for good after any
  pressed rail button (🎙 / 📷 outside voice). Now `device.ts` `hasMouse()` (`(any-pointer: fine) and (any-hover:
  hover)`, `<html class="has-mouse">`) keeps the edge mode and the resting rail wherever a mouse exists (the touch-only
  rules are `html.is-touch:not(.has-mouse)`), a button's focus holds the rail only for keyboard users in every mode, and
  `hoveringControls` is double-checked with `dock.matches(':hover')`. Tests: `yt-room` (a simulated touch-screen
  laptop: fails on 0.9.93.6), `embed/run.mjs` (film page: after a focused rail button the dock still rests). **Card RAIL2 (owner,
  21 Nov 2026): the rail is fixed by default** (`.rail-pin`, never rests). Its own last button `#rail-pin` (`.rail-hide`,
  a short button under the last group, 26–28 px, a panel-with-arrow icon; `aria-pressed` = fixed; label `rail.hide` / `rail.keep`) and
  Settings → My screen `#opt-railpin` switch it to waiting for the edge: `opt:railAuto` = '1' (a new key, so everyone
  starts fixed; the old `opt:railPin` is no longer read), `RAIL_PIN_EVENT` keeps both in step. It is no longer in ⋯.
  Fullscreen YouTube keeps its own rules: there the rail always waits for the edge (`pinWanted`, re-checked on the
  theater's class changes and `fullscreenchange`). Touch screens without a mouse have no edge and no button. Test Lab
  `rail.pin` (saved choice, fixed now, edge mode, resting). Harnesses `yt-room` (fresh = fixed, the button on the rail,
  nothing in ⋯, pinned yet resting in YouTube fullscreen), `rail-speed`; `one-rail`, `embed` start with `opt:railAuto`
  = '1' for their edge checks. **Card GL1 (owner, 27 Nov 2026):** a game in my frame (`frameOwner.current() === 'game'`:
  a table in the video's place, big mode, its fullscreen, a phone's Games tab) holds the rail out whatever the saved
  choice (`gameInFrame` in `pinWanted`, re-checked on `frameOwner.onChange`): waiting for the edge, the rail came and went
  while a player typed on Five Frames' letter keys (inside the edge's 72 px, and each open or close moved the game under
  the mouse). Meanwhile `#rail-pin` is disabled with the label `rail.game`; the choice applies again when the video comes
  back. `rail.pin` also writes `game`; harness `frame-owner` (1b: edge mode, mouse at the table's bottom-right corner and
  away, the rail neither comes nor goes; back to the edge with the video). "Hide the controls" (`opt:railOff`, `#rail-show`) is gone and no longer read. Since 0.9.93.9 (card 2,
  "one rail everywhere") every docked theater is `side-rail`: video files and the sync test use the same column, the
  empty room gets it too (`rail-bare`, always out, 📌 / ⛶ dimmed) and the film page has no toolbar either: its rail is
  a column beside the film, the hole being `#player` left of it (`reportLayout`). **Card 2b (0.9.93.17, owner's B):** the
  film page's rail opens and closes at the edge too: the resting film leaves a 14 px gutter of our overlay where `#rail-edge`
  hears the mouse, it opens after `OPEN_MS` (140 ms, a mouse passing by doesn't make the film jump) and goes `HIDE_MS`
  (450 ms) after the mouse leaves; the film narrows / widens with the player's `right` transition (`reportLayout` on a
  `#player` ResizeObserver + `transitionend`). The overlay often never hears the mouse leave (it jumps into the film's
  hole), so a move reported by the film's frames (`poke`) counts as leaving (`leftRail`, not within 300 ms of reaching
  the edge), the shell's rest rules ignore a stale `:hover`, and Chrome's replay of the last position after the film
  widens is ignored (`staleXY`). Embed harness: run it under `xvfb-run -a` (headful) for the real mouse; headless pins the
  rail and skips only those checks. **Card R5:** the extension's film frame also says when the mouse enters / leaves the last
  `FILM_EDGE` (40 px) of the synced video (`activity` with `edge`, at once on the change), which opens the rail the same
  way (`poke(edge)` → `setNear`, after `OPEN_MS`); extensions without it fall back to the gutter. 6 / 7 stay as they are (the owner accepts that risk). **0.9.92.9 (5B,
  YouTube only, not the film page / fullscreen notes / Shorts):** (1B, emojis rising from the sender's face, was undone
  in 0.9.93 and is back since 0.9.93.10: card 2a, the owner's D, nothing of ours over the YouTube player by itself;
  the countdown is a note; `#rail-edge` sits in a 14 px gutter beside the resting player; fullscreen on a computer had a
  column `#fs-side` for notes, cameras and messages (cards 2a / 6d / R3) until card R15 (0.9.97.26, owner: "never open a
  menu on the side"): since then YouTube fullscreen is like other players: messages over the video at the top right,
  left of the rail, notes on the video, cameras floating over it.) **Card QA3 (2), 30 Nov 2026:** a table in the video's place
  (`#game-stage:not(.float)`, `room.ts` `tableInFrame()`) gets the same rule for any player: emojis rise beside it from
  the sender's face / the rail's 😀 (`reactions.showFrom`), never over the play area (an emoji crossing Quiz's answers
  read as another player's pick); emojis still flying over the video are removed when a table takes the frame
  (`frameOwner.onChange` → 'game'). A table in a free window keeps its own `.reactions-layer`. Test Lab
  `reactions.place` (`last.beside`, `tableInFrame`, `overTable`); harness `scripts/harness/reaction-table`. The room's notes and cards (`#waiting-banner`, `#sync-badge`, `#game-invite`, `.end-card`) move out of
  `.player-wrap` into `.yt-notices` above the chat's message box (`.yt-notices-top` above the video with the side
  panel hidden; `placeNotices`, MutationObservers); fullscreen, video files and film pages keep them on the video.
  "Who paused" (`#action-notice`) is hidden with YouTube outside fullscreen (it is in the chat's activity). Test:
  `scripts/harness/yt-room/run.cjs` (13 checks). **🔍 Search** (`.media-search`, the first submit
  button, so Enter keeps working): words search YouTube, a link goes to the queue, an empty box gets the focus.
  **Phones (0.9.92.8):** turning sideways no longer opens fullscreen by itself (`fullscreen.ts` skips `rotateFs` on
  `isPhoneLayout`); sideways without fullscreen the room shows the video left and `.ph-turn` right (one big ⛶ "Watch
  fullscreen", or "hold the phone upright"; no chat / faces / cameras); a fullscreen opened there closes when the phone
  turns upright. Games live only in ⋯ (not in ＋, no `#strip-game`; a minimized table puts a dot on ⋯). ⋯ → Language
  opens a small sheet (English / Türkçe). (PH5, owner, 24 Nov 2026: the person sheet's small / medium / large
  camera sizes, `ui/phone-cams.ts`, are gone: the row has one size.) **Can't reach the room:** the `.net-hint` card has "⟳ Try again"
  (`connection.reconnect()`) and "Test the connection" → `/connection?room=<id>` (same tab), whose first button is
  "← Back to the room" (`/r/<id>#back`) and "⟳ Run it again".
- **Invite window (0.9.93.1, owner: "an invite screen when I enter the room, with a QR code, like other watch sites";
  `ui/invite.ts`):** the room link with Copy, the share sheet (touch devices), WhatsApp (`wa.me/?text=`, the owner's
  slogan "Sana bir koltuk ayırdım 🍿" / "I saved you a seat 🍿"), a QR code (`@swm/shared/qr` `qrSvg`; since 0.9.93.11 its own
  "QR code" tab with "Copy image" (PNG to the clipboard, else a download), the WhatsApp button with WhatsApp's glyph in its
  green on the theme's plain button, YT5 batch) and "show this when I'm alone in a room" (`opt:autoInvite`, default on). It opens by itself 1.7 s after
  the first `welcome` when nobody else (TVs aside) is in the room (`maybeAutoInvite`; not after a reload, in the shell
  or on a TV; skipped if someone arrived or another dialog is open); while it is pending `html.invite-pending` holds the
  first-time tips back. 🔗 Invite (and ⋯ → Invite on a phone, which presses it) opens it; the empty room's "Copy invite
  link" still copies at once. Automated browsers (`navigator.webdriver`) only get the automatic window with
  `opt:autoInvite` = '1' (the harnesses would be covered). **0.9.93.2 (owner's picks):** rooms without a saved name
  show a friendly name worked out from the id (`room-id.ts` `friendlyRoomName`, 32 × 32 English words, the same for
  everyone; top bar, tab title, join card, saved-name placeholder; card QA3 (3), 30 Nov 2026: a saved room's tab title
  is its own name from the first paint: until the room's settings come, `roomNameNow()` takes the name from this
  browser's saved list or the name form's `/info` answer (`joinInfoName`), else the tab says just "Moviemigo", never
  the auto name; Test Lab `room.tabTitle`, harness `scripts/harness/saved-title`); "Continue where you left off" on the home page
  (`home.ts` `renderContinue`; since 0.9.93.12 one thin line above the title, cut with an ellipsis, card 5: `lastRoom` = {id, saved name, at} written on `welcome` and `pagehide` (not on a TV);
  shown for 24 h, or longer while the room is saved; name / who is inside / what plays from `/api/rooms/:id/info`; ✕
  forgets it); the keyboard shortcuts card (`ui/shortcuts.ts`, `?` outside a text box, ⋯ and the profile menu's ⌨️,
  computers only; its rows are the room's real keys). Test: `scripts/harness/room-extras/run.cjs` (24 checks; needs a
  local video on :5300). **Paste / drop a link (0.9.93.1):** Ctrl+V outside a text
  box or a dropped link (`text/uri-list`, no files) goes through the link box's submit (`takeLink`; not in the shell,
  not while a dialog is open). **Unread in the tab title:** chat from others while `document.hidden` → "(n) title",
  cleared on `visibilitychange` (`drawTabTitle`, `baseTitle` from `renderSaved`). Test: `scripts/harness/invite/run.cjs`
  (22 checks).
  **Card OG1 (owner, 19 Dec 2026: "Turkish in Turkish, English in English"): the invite preview in the inviter's
  language.** Link previews (WhatsApp, Telegram, Discord…) read the og tags of `apps/web/index.html` without running
  scripts, so they were one language for everyone. `room.ts` `inviteUrl()` adds `?lang=tr` to a link copied, shared,
  shown as a QR code or put in the film-time invite while the room is in Turkish; `wrangler.jsonc` sends `/r/*` through
  the Worker (`run_worker_first`) and `src/index.ts` `roomPage` returns the static page, its `og:title` /
  `og:description` (and `twitter:*` if present) rewritten with `HTMLRewriter` to `OG_TR` for `?lang=tr`; any other
  link gets the page untouched (headers, CSP included). The joining page itself ignores the parameter (its language is
  the visitor's own). Each room page load is now one Worker request (free plan: 100,000 a day). e2e `preview.mjs`.
- **QA2-A (B2's full sweep, room / site; Planner's decisions 6, 7, 8, 10, 11, 13, 14):** the computer room fills the
  window's height (`room.css` "QA2-A #8": `main` is a flex column, `.room` / `.theater` / `.player-wrap` grow; the
  card's 16:9 width uses `100dvh − var(--stage-over)`: 212 px, the real overhead now that the footer is hidden, set on
  `main` with the flex column; when the width limits, the video's box grows taller and the picture sits in it). **Card UI5 (owner's pick A, 22 Nov 2026):** `main`
  ends a plain band `--room-band` (`clamp(16px, calc(6dvh - 31px), 56px)`: 16 px on a 768-px-high laptop, ≈ 34 px at 1080 px high) above the
  window's bottom (`padding-bottom`, as specific as the bigger room's `main` padding), so the video's card reads as
  centred and the side panel ends on the same line; `--stage-over` grows by the band minus the old 12 px. Computer only
  (not `.tablet-up`, a phone, the film page, the Shorts view or a TV); the owner's pick after two game checks: on a 1366 × 768
  laptop a bigger band shrinks Last Heart's shared cards under 60 px (LH4, 18 px band → 59 px) and Draw & Guess's
  drawer canvas under 80 % of the guessers', because the band narrows the video's place). Not while
  a game is open (`:has(#game-stage:not([hidden]))`: in the video's place, under it, or a window beside a YouTube player):
  then the room keeps the old geometry (254 px, no growth) the games are sized for (state-matrix: a table under a YouTube video at
  1366 was pushed off the screen; games-youtube: after fullscreen the window beside a wider player overlapped it; game-proportions: a sideways tablet's 798 × 594 box shrank poker's text). Five Frames in
  the narrow column keeps its compact sides and key gaps by width alone (`@container game (max-width: 340px)`), so the
  Turkish row of 11 keys stays ≥ 24 px in the taller column. The Queue / People tabs show from the start (the fresh room hides
  only `#sync-test`); cinema mode has one leave hint (the pill, `cinemaHint` gone). The invite window's styles live in
  `ui/invite.css` (loaded with its lazy chunk, out of the room's 38 kB budget); on `html.phone.sideways` it is a two-column
  grid (head, tabs, door | link pane). Settings on a phone: the fade at the list's foot is `.settings-main::after`
  (sticky, also the list's bottom padding); sideways the category column is tighter and scrolls as the last resort;
  upright the "⚙️ Settings" title shows. Settings categories share plain buttons (no `primary`), the host line
  (`settings.youAreHost`) in Room (`#room-host-line`) and Film time, "Feedback" styled as a link, and the room-name
  placeholder `roomNameExample`, a fixed example ("e.g. Friday film club" / "Örn. Cuma film kulübü"; QA4: the room's
  own generated name there read as a name already set; `settings/run.cjs` checks). Generated names follow the page language (`friendlyRoomName(id,
  lang())`, 32 × 32 Turkish words); `percent()` in `i18n.ts` writes "%70" in Turkish. Phones never show the top bar's
  🧩 Extension link (`styles.css`); the extension page shows a "for computers" note and a quiet download on
  `(hover: none) and (pointer: coarse)`. The Test Lab drawer lies over the room on a touch screen without a mouse (no
  `padding-right` on `body`). The join card on a short screen keeps the room's name and hint. "Fullscreen when turned
  sideways" stays hidden on phones on purpose: a browser needs a tap for fullscreen, so a sideways phone offers "Watch
  fullscreen" instead (PH4: anything else sideways gets the turn note). Tests: `phone-sideways` (the turn note), `room-more` (the
  room reaches the window's foot at 1366 / 1920 / 2560 wide, with and without a video), `test-lab` (sideways tablet).
- **🎞 Cinema mode (card 14, 0.9.96.7; `room.ts` `side`, CSS `html.cinema-on` in `room.css`, harness `cinema`):** T, the
  rail's ⋯ or `#side-toggle` (the old "hide the side panel") turns the page around the video dark and gives the video the
  largest 16:9 beside the rail; the top bar comes back at the top edge (`#cinema-edge`, `cinema-peek`) and, since
  15 Dec 2026 (owner's NIGHT1 pick), the link row with it (`#media-form` fixed under the bar at `--peek-top`; it stays
  while the mouse or the focus is in it, or the search list / sources window is open; ⠿ leaves cinema mode to show
  "What are we watching?"; harness `cinema`), chat lines come in
  under the video, 💬 counts unread; per tab (`sessionStorage`), computers only (`cinemaOk`, a mouse). Leaving: T, Esc
  (when no window of ours is open) or, since the YT5 batch, the quiet `#cinema-exit` button ("✕ Leave cinema mode · T",
  bottom-left of the page, clear of the video and the chat lines); the first two times a hint says "press T or Esc to
  leave" (`cinemaHint`).
- **Hide the side panel (0.9.71):** ⇥ in the toolbar under the video (`#side-toggle`): `.room.side-hidden`, the video
  takes the full width, chat messages appear in the video corner as in fullscreen (`toasts`), unread count on the
  button; `localStorage` `opt:sideHidden`; not in the shell or on narrow screens (≤860 px).
- **Private messages (card R13, 0.9.97.14):** `{t:'chat', text, to: memberId}` (text only, no image; `cleanChatText`,
  `chatLimit` like chat). `RoomObject.sendPrivate` sends `{t:'chat', message}` with `message.to` (the recipient
  `Member`) only to the recipient's connections (their `keyOf`, not their TV) and the sender's; never into `chat`
  (the 50-message history), the recap's counters or anyone else; to myself or to someone not in the room →
  `private_gone`. Site `ui/chat.ts`: `privateTo` (a press on someone's name in a bubble, on a private bubble's label,
  or the person menu's "🔒 Message privately" via `openPrivate` in `room.ts`, `VoiceRoom.messagePrivately`) puts a
  `.chat-private` bar above the box ("🔒 Only Alex will see this", ✕ / Esc = back to the room chat); private bubbles
  are `.chat-line.private` with a dashed frame and "🔒 Private · to / from Alex"; toasts and Shorts bubbles prefix 🔒.
  **Card QA6 (5), 1 Dec 2026:** the bar and the box's placeholder follow the person's current name (`chat.privateMembers` from `setMembers`; a rename used to leave the old one). Test Lab `chat.private` (with a fake friend's number: write to them; without: who and what the bar / box say) and `friends.rename` (`ui/lab-friends.ts`). Harness `qa6` part (5).
  Tests: e2e `private.mjs`, harness `scripts/harness/private/run.cjs` (computer + iPhone).
  **Card CHAT-KEEP, 1 Jan 2027:** when they leave, the bar says so (`chat.privateLeft`), the send button is off and
  Enter does nothing until ✕ (or until they are back, also with a new member id after a reload). The words stay with that
  person: ✕ never carries them into the box for everybody, whose own unsent words come back (`drafts`). Pictures
  cannot be sent from a private box (they go to everyone). See "Words that did not go out".
  R16 (0.9.97.24): sender and recipient are compared by person key (`pk` = browser + name), so another name in the
  same browser is someone else and gets the message on that name's connections only.
- **Words that did not go out (card CHAT-KEEP, 1 Jan 2027):** `packages/shared/src/chat-outbox.ts` keeps what I said until
  the room shows it to me (a chat message has no number; answers come in the order of the questions). `ui/chat.ts` `say`
  is the one way to send chat (the chat box, fullscreen's two quick boxes, the Shorts view's): false = the line is down,
  the words stay. `refused(code)`: `rate_limited` gives back the oldest one, `private_gone` the private one. `opened()` +
  `set()` (a new connection and its welcome): what the room's chat does not have was lost and comes back; a private word is
  in nobody's history, so the line only says that nobody can tell. `giveBack` puts words into the box they were written
  in when it is empty (several join), otherwise the line `.chat-kept` over the box quotes them; for the quick boxes a toast
  says it. Sending and enlarging a picture is the lazy `ui/chat-picture.ts`. Tests: `chat-outbox.test.ts`, harness
  `scripts/harness/chat-keep/run.cjs`, Test Lab `chat.kept`.
- **Chat images and links (0.9.88, owner's feedback):** 🖼️ `#chat-attach` in the chat box, paste or drop → `fileToChatImage`
  (≤1024 px WebP, smaller until it fits `STICKER_MAX_CHARS`; GIFs as they are without metadata) → confirm with preview
  (typed text = caption) → `{t:'chat', text, image}` (text may be empty). The server keeps `chatimg:<id>` (+ order
  `chatImages`; only images of messages still in the 50-message history, at most `MAX_CHAT_IMAGES` 12; per IP
  `imageLimit`, `CHAT_IMAGES_PER_DAY` 100 per room), broadcasts `{t:'chat-image', id, data}` before the message and
  sends the history's images one by one after `welcome`; `ChatMessage.image` is the id (placeholder until the data
  arrives). Click = full-size viewer (`.image-viewer`, a `.dialog-backdrop`). Links: found by `packages/shared/src/links.ts`
  (the phone app uses it too), drawn by `ui/links.ts` `linkify` (http(s)
  and `www.`, trailing punctuation left out, never HTML) → "Bu sayfadan ayrılıyorsun" confirm → `window.open` in a new
  tab (in the shell `open-ok` first, so the extension doesn't close it as an ad). Test: `scripts/e2e/chatimage.mjs`.
- **Rooms are independent (0.9.88, owner's decision):** my name and avatar are stored per room (`me:<room>`, newest 50
  in `meRooms`; `storage.ts` `roomIdentity` / `saveRoomIdentity`); changing them in a room never changes another room.
  `name`/`avatar` are only the default the join step of a new room offers. Shared between rooms only what the owner
  names (e.g. the custom emoji collection).
  Since R17 (0.9.97.24) each tab also keeps its own copy in `sessionStorage` `me:<room>` and reads it first: two tabs of one
  browser with two names keep their names over reloads (the shared `localStorage` copy is only the default for a new tab).
  BH7: never in the film page's overlay (`isShell`): its session storage is its own partition kept for the whole tab, so it
  held the name of the last film-page visit after a rename on the main site; the overlay reads the shared record only.
- **Room actions in chat:** always written but hidden by default; voice join / leave are room actions too (0.9.88); "Show room activity (N)" / "Oda olaylarını göster (N)" (card QA27c) at the top right of the
  chat (`localStorage` `opt:chatEvents`). The old setting was removed. The button shows only once there is a room
  action to show or hide (QA4: a phone, where they are shown by default, said "Hide activity" over an empty chat;
  `phone/run.cjs` checks). One person's adds less than 3 s apart (a playlist or album, several pasted links) are one
  line that counts up, "Alex queued 16 videos" (owner, 15 Dec 2026; `room.ts` `addRun`, `chat.grow` redraws it while it
  is still the last line; harnesses `playlist`, `chat-history`; Test Lab `queue.playlist` returns the line).
- **Disable emojis (`settings.noReactions`):** host only; the server drops reactions (host included); site
  `.no-reactions`, extension `.no-react` hide the emoji bar.
- **Emoji bar:** 8 fixed slots per page (missing ones stay empty so neighbouring buttons don't move); no "+",
  🖼️ = add GIF/photo; custom emoji pages via ▲▼ (fullscreen and Shorts; under the video it's the tray, see 0.9.80).
- **Rate:** `MAX_RATE` 4 (HTML5), YouTube at most 2 (`YOUTUBE_MAX_RATE`; the site clamps the request, the server lowers
  the rate to 2 when a YouTube video opens).
- **Default language is English** on every device, whatever the browser's language (owner, 2 Nov 2026; 0.9.92.3;
  site `i18n.ts` `detect`, extension `i18n.ts` / `mic.ts`, `offline.js`); a chosen TR / EN is remembered (`lang`).
  The UI harnesses read Turkish labels, so they pick Turkish in a fresh browser (`embed/cdp.mjs`, phone, TV).
- **Avatar choice:** on the site "Avatarı değiştir" → a large centered dialog (`openAvatarDialog`); since 0.9.87 a pick
  is only applied (and seen by others) with "Tamam" or a double-click; ✕ / Esc / outside cancel. In the extension a
  panel covering the whole window. Hover wobbles, the selected one floats (CSS; off with `prefers-reduced-motion`).
  Since 0.9.97.129 a pick only moves `aria-checked` in place (`renderAvatarPicker`): the grid is not redrawn, so its
  scroll and the focus stay where they were (owner's phone bug; `avatar-picker` harness in CI's `site-more` job).
- **Avatar lists have no pages:** with many avatars in a tab the grid scrolls (no ‹ ›; the user didn't want them).
- **CI14, a main merge with no Tests run:** `.github/workflows/monitor.yml` job `missing-run` (every 30 min) starts
  `test.yml` on main by `workflow_dispatch` when main's newest commit is over 15 minutes old and has no Tests run at
  all (GitHub once created none for #932, so nothing deployed it). Its own token has `actions: write` only for that.
- **CI (`.github/workflows/test.yml`):** **The jobs today (checked 30 Nov 2026, card GH1):** `settle` → `changes` →
  `checks` (push + PR) and the test jobs `e2e`, `site` + `site-more` (split in two halves of ~10 min, card CI12,
  1 Dec 2026), `games`, `games-more`, `game-windows` (+ the state matrix),
  `contrast` (+ the Test Lab sweep) → `test` (the required check) → on main `deploy` → `live-e2e` (3 shards) → `tag`;
  the nightly `date-sweep`. Which step runs in which job, with the commands: `docs/internal/cloud-testing.md` "What CI
  runs". A PR runs `checks` and, when the site / shared code / harnesses / workflows changed (`web`), every test job;
  a docs-only change none. A push to `main` runs `checks` and runs the test jobs again only when main's code is not
  byte for byte what a green PR tested (`proven`, CI3 below). On push to `main` (or Actions → "Run workflow"), if
  tests pass, the `deploy` job: build →
  `wrangler deploy` → `scripts/wait-live.mjs` (waits until `/api/version` answers the deployed version id from the
  Worker and a Durable Object 8 times in a row: objects started on the old code restart later and close every
  connection, which made live e2e files fail on the first attempt, e.g. wait.mjs "timeout waiting d") → e2e against
  live (a file passing only on its retry prints a `::warning::`; every e2e file runs with `scripts/e2e/trace.mjs`, which
  logs each socket the server or network closed with its code and time). Deploy keys are secrets of the `production` environment (`CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`,
  `YOUTUBE_API_KEY`, `USAGE_TOKEN`, `FEEDBACK_GITHUB_TOKEN`, `LAB_CODE`, `WIPE_TOKEN`; variable `FEEDBACK_REPO`; owner, 17 Nov 2026); the only
  repository secret is `TAG_TOKEN` (the tag job);
  without them the job is skipped with a warning.
  **CI diet (Nov 2026; owner's testing rule: "run as many tests as needed, none on unrelated parts, never give up
  quality"):** a first `changes` job (`scripts/ci-changes.mjs`, its own test `scripts/ci-changes.test.mjs` runs
  first) diffs the change (a PR: `HEAD^1..HEAD` of its merge commit; main: from the last successful run on main, because
  the concurrency group keeps one pending run and a newer push cancels an older pending one, so a docs-only push after a
  cancelled code push must still deploy that code; a manual run or an unknown base: everything) into `code` (anything besides `docs/**` and `*.md`) and `web`
  (`apps/web/`, `packages/shared/`, `scripts/harness/`, the workflows). Docs-only: the test job and the deploy are
  skipped by their `if` (a skipped job reports success for a required check; never use `paths-ignore`, which leaves a
  required check pending for good). The browser harnesses (a11y, Test Lab) run only when `web` is true. A new push to a
  PR cancels its older run (`concurrency`, PR runs only); a push to main runs `checks` (typecheck, the name check, unit
  tests, the build, the size budget …) and, only when its code is not `proven`, the test jobs before the deploy, and
  the full e2e against live after every deploy; CI's local server runs `wrangler dev --var SWM_LOCAL_UNPACED:1` (the
  Worker skips the per-IP connection limit only with that flag and a localhost address; never set it in
  `wrangler.jsonc` or live) and e2e runs with `SWM_E2E_UNPACED=1` (no waits between files: local e2e 463 s → ≈ 205 s);
  Playwright's browser is cached. Its system part (apt) gets 3 tries of at most 45 s, 30 s apart, with short apt timeouts
  (`scripts/ci-playwright.sh`, via the prepare action and the e2e job's help step). On an unreachable Ubuntu mirror the job goes on with the runner
  image's own libraries (it skips only the extra CJK / Thai fallback fonts) after checking Chromium's libraries (`ldd`)
  and the emoji and Latin fonts; if anything is missing it fails with a clear error. The harnesses' test video
  (`scripts/ci-test-video.sh`, :5300) gets its ffmpeg from PyPI (`imageio-ffmpeg`), not from apt. **Card CI2: parallel jobs.** `checks` (typecheck, texts, unit tests, build, size
  budget; push + PR), and on a PR only `e2e` (local e2e + the help harness), `site` (the site's browser harnesses) and
  `games` + `games-more` (games quality, split in 0.9.97.106 when one job passed its 20 minutes on a slow runner:
  `games` = the sweep and the tables' harnesses, `games-more` = YouTube, tablets, Snack Bar and motion); each starts with the composite action `.github/actions/prepare` (Node, `npm ci`, build,
  `server: 'true'` = the local server, `playwright: 'true'` = axe + Playwright + Chromium). The job named `test` (the
  ruleset's required check, `if: always()`) fails when any of them failed or was cancelled; `deploy` needs it. A new
  harness goes into the job of its kind (`e2e` when it needs no `web` change, else `site` / `games`); move a step to
  another job, never make one job much longer than the others (wall-clock is the longest job).
  **Card CI8 (23 Nov 2026):** `e2e` passed its 20 minutes twice (≈ 13.4 min on a good runner, next to `games` 13.6 and
  `contrast` 13.9); "Shorts start time" (≈ 1.4 min) moved to `games` and "Camera quality per people count" (≈ 1.8 min)
  to `contrast`, so `e2e` is ≈ 10 min. Both are client harnesses, so they now run only when `web` changed.
  **Card QA1: measured timings** (`node scripts/ci-timings.mjs [--steps] [--runs 10]`: median and slowest of the last
  finished runs per job and step, PRs and main apart; needs `gh`). Before QA1 (10 Nov 2026, last 10 runs):

  | PR job | Median | Biggest steps |
  |---|---|---|
  | site | 12:10 | Theme contrast 5:27, Test Lab 2:33, a11y 0:45 |
  | games | 8:34 | games-resume + Sea Battle + how-to-play + result 5:20, games sweep 2:39 |
  | e2e | 8:14 | local e2e 7:28 (ghost.mjs alone 110 s of waiting) |
  | games-more | 5:57 | Test Lab games 2:17, tablets 1:20 |
  | lab-sweep | 5:48 | Test Lab sweep 5:09 |
  | checks | 0:34 | unit tests 0:10 |
  | **whole PR run** | **12:27** | the longest job |
  | main: deploy | 13:37 | live e2e 13:13 (paced: one address may open 60 room connections a minute) |

  Setup is not the cost: `.github/actions/prepare` takes ≈ 0:30 a job (`npm ci` 3 s with npm's cache, the build 1 s,
  the local server 2 s, Playwright with its cached browser and system libraries ≈ 14 s), so caching `node_modules` or
  the apt libraries would save seconds, not minutes. QA1 changed what runs where: the theme contrast check is its own
  `contrast` job, `game-proportions` (6.5 min, which had made `games-more` 12.5) is the `game-windows` job, and the PR's local e2e runs three files at a time (`SWM_E2E_PARALLEL=3`, only with
  `SWM_E2E_UNPACED` on localhost; the files in `run.mjs` `SOLO` that count per address or for the whole server run alone
  after the others; each file's output prints in one piece with its time). The live e2e stays one file at a time:
  its pacing is per address. **QA1 part 1b:** it runs as the `live-e2e` job, in shards on separate runners (three since CI3; separate
  addresses) after `deploy` (which now deploys, waits for the version and checks the domain; output `deployed`):
  `SWM_E2E_SHARD=<i>/<n>`, `scripts/e2e/shard.mjs` puts each file in the lightest shard by its measured live time
  (`LIVE_SECONDS`; a new e2e file is added there, `shard.test.mjs` fails until it is), `fail-fast: false`. The workflow's
  concurrency group runs main's runs one at a time and never cancels one once it is past `settle` (CI3), so no deploy
  restarts objects under a shard.
  `tag` needs `deploy` and `live-e2e`; `tag-live.mjs` `wentLive` counts a commit live when its deploy and every shard
  passed (older runs had no shards).
  **The phone app (card APP2):** `apps/mobile` is not a workspace and not "code" of the site: a change only there runs
  `mobile` (and `mobile-apk` when the app itself changed), neither the site's jobs nor a deploy; `packages/shared`,
  `site.config.json` and the workflow run both. `test` fails if `mobile` had to run and did not (after a push it only warns: the
  app never holds back a release of the site). More: `mobile.md`.
  **Card CI3: the release train** (16 Nov 2026; before it a PR was updated from main, re-ran its ≈ 10 min CI and waited
  for its own ≈ 13 min deploy before the next could start: three ready PRs ≈ an hour).
  - *Green PRs merge as they are.* A green PR whose files don't overlap main's newer changes is merged without
    "update from main"; main's run checks the combination.
  - *Main tests what no PR tested.* `ci-changes.mjs` prints `tree`, a hash of every code file at HEAD (docs left out:
    a docs-only merge in between changes nothing). The `test` job of a green PR saves a tiny cache `tested-code-<tree>`
    (`actions/cache/save`; caches are listed across branches by the API, `actions: read`). On main, `proven` is true
    only when that exact cache exists: main's code is byte for byte what a green PR run tested, so main goes straight
    to the deploy. Otherwise (two PRs merged without updating, main moved under a PR) the PR test jobs (`e2e`, `site`,
    `contrast`, `games`, `games-more`, `game-windows`; the state matrix and the Test Lab sweep run inside the last
    two; still only those `web` asks for)
    run on main first, and `test` must pass before `deploy`. Forced case: `ci-changes.test.mjs` "two PRs, each green
    on its own, merged together".
  - *Merges close together, one deploy.* The first job on a push to main, `settle` (`scripts/ci-settle.mjs`, the
    only job with `actions: write`; it always runs and its steps act only on a push, because a skipped job would skip
    every job after it: on #464's first run all test jobs were skipped and `test` still went green, so `test` now
    fails when code changed but `checks` did not run), waits until main's head is this run's commit and 2 min old (`SETTLE_S`). If main
    moved on meanwhile, the run cancels itself: the newer run is pending behind it (the concurrency group keeps one)
    and its range starts at the last successful run, so it tests and deploys this code too. API trouble or a refused
    cancel: it goes on (never a lost deploy). Once past `settle` a run is never cancelled.
  - *No result depends on the date.* The nightly date sweep (`schedule`, 02:17 UTC, its own concurrency group, never
    deploys) runs every test job on main's code with the browser pages 1–60 days ahead (`SWM_TEST_DAYS=sweep`, from
    the run number): `.github/actions/prepare` writes `export NODE_OPTIONS=--require scripts/harness/forced-date.cjs` to
    a file that every later bash step loads (`BASH_ENV`; GitHub refuses `NODE_OPTIONS` in `GITHUB_ENV`, and that step
    only logged an error, so the nights of mid-Dec 2026 ran on the real date) and checks the shift is on (else the job
    fails), and the preload moves `Date` in every page Playwright opens (time still runs; `require` and
    `import` alike; a harness that sets its own day, e.g. `snack-special`, still wins). Only the pages' clock moves: a time
    that a script writes into a page (a saved game, a handoff) comes from `pageNow()` of `forced-date.cjs`, else it is days
    old there (`forced-date.test.cjs` looks for the known cases). A failed night opens or updates
    the issue labelled `date-sweep` with the date; the next green night closes it. A sweep can also be started by hand
    (Run workflow → `sweep`, any branch; never deploys). Locally:
    `SWM_TEST_DATE=2027-02-28 NODE_OPTIONS="--require $PWD/scripts/harness/forced-date.cjs" node scripts/harness/<x>/run.cjs …`.
  - *Live e2e in three shards* (7.4 min for the longer of two → ≈ 5).
  - *Fewer runners per PR (Planner's pick, 16 Nov 2026).* The first real 3-PR batch took 38 min (first merge 13:39 →
    live e2e end 14:18): ≈ 9 min waiting for the previous main run to finish deploying and 4–9 min waiting for free
    runners, because five sessions' PR runs (≈ 11 jobs each) share the account's 20 concurrent jobs; the tests
    themselves took ≈ 10. So the state matrix now runs inside `game-windows` and the Test Lab sweep inside `contrast`
    (≈ 11 min each, timeout 25): 7 test jobs per PR instead of 9, none longer than `games-more`.
  - *No version of its own:* CI3 is infrastructure; it shipped without a footer bump or a CHANGELOG block (Planner).
  - *A flake made deterministic:* the state matrix's "a head button lights up under the mouse" waits for the hover
    style itself (up to 2 s, polled) instead of a fixed 450 ms (it failed now and then on a slow runner). The same rule for
    `snack-special` (waits up to 20 s for `.room.has-item` instead of 8) and the games sweep's Duel race (waits for the
    table's `data-table` id before Sam's socket joins, and up to 20 s for the race; read too early, the id was
    undefined and Sam joined no table). The state matrix's first page waits for the room's live connection and for the games' Test Lab commands
    (registered by the lazily loaded `lab-tools.ts`), and a game that does not open is tried for 8 s and reported with
    the lab's answer: on a slow runner the first cell's six tables all "did not open" (16 Nov 2026, run 43855473075).
  - *Trustworthy CI (card CI5, 23 Nov 2026; ~1 in 4 PR runs needed a rerun).* Three tools: `scripts/check-waits.mjs`
    (`checks` job) fails a harness / e2e file that has more fixed waits over 300 ms (a polling loop's step is not one) (`waitForTimeout(n)`, `wait(n)`,
    `sleep(n)`, `setTimeout(r, n)`) than its count in `scripts/check-waits-baseline.json` (a ratchet: 997 waits in 166
    files when it came in; `--update` lowers the counts, never raises them); a wait that is right on purpose (nothing may
    happen for a while) says so with `// wait-ok: <why>` on its line or the line above. A PR fails only for waits it adds (a file may keep its count on the PR's base: a PR that merged without the check never fails the others); on main it only warns. `scripts/ci-flakes.mjs` reads the
    last days of "Tests" runs (every attempt), takes the first `FAIL` / `::error` lines of each failed job's log and writes
    `docs/internal/ci-flakes.md`: the repeat offenders and whether the same commit passed elsewhere (flaky) or not; the
    "CI flakes" workflow runs it daily as a summary + artifact (read-only). Fixes of the first round: `games-shorts`,
    `games-youtube` and `shorts-tidy` lost their first link / tab pick when it went out before the room's first welcome
    (a product bug: `addMedia` now sends a link pressed before the connection first opens once it opens, checked by
    games-shorts with a 400 ms network); the table's socket and the `games.frame` state are polled, not slept for;
    `draw-layout` and `game-proportions` measure once the layout holds still (three equal looks), and the Quiz going
    there is pinned to typed closest-guess questions (`quiz.guess`) and measured during a question; the offline-chunk
    check waits for the reload's `load` and the room's welcome before pressing "?"; `snack-bar-3` waits for the rows and
    prints how its count was made when it fails. `cam-laptop`'s rejoin failure (Sam's voice link stays `new/new` after a
    quick leave → rejoin) is a product race in the voice code, not a wait: a voice follow-up card.
  - *A test that hangs is ended (card CI17, 24 Dec 2026).* ROOM2 once waited on something without a limit until its job's
    20 minutes ran out, and the log went with the job. `.github/actions/prepare` now loads
    `scripts/harness/quiet-limit.cjs` into every later node process (the same `BASH_ENV` file as the date sweep): a script
    of `scripts/harness` or `scripts/e2e` that prints nothing for 6 minutes ends with an error that names its last line.
    A step that is silent for longer on purpose sets `SWM_QUIET_MIN` (`game-proportions` 12, the Test Lab sweep 8; every
    other harness prints at least once a minute). The servers the tests use (`SERVERS`: `video-server.mjs`,
    `embed/film-server.mjs`) are left out: the first try ended the silent video server after 6 minutes and the tests after
    it had no video. Tests: `quiet-limit.test.cjs` (also: no script CI starts in the background has the limit),
    `ci-workflow.test.mjs`.
  - *Rules the flakes of CI17 taught.* The Sync test lasts 12 s and then opens "Video ended" over the page: a harness that
    clicks on for longer plays the 2-minute :5300/video.webm instead. Wait for the live connection
    (`.room-title-dot[data-status="open"]`) before a person does anything: what they press earlier never reaches the room.
    A games hall button is waited for, not slept for (a lazy chunk). `scripts/harness/*` files that are random (a Sea
    Battle fleet) handle the rare draw: 1 fleet in 2,700 has no ship that can turn.
  - *A seek-safe test video (card CI6, 23 Nov 2026).* `scripts/ci-test-video.sh` makes the shared :5300/video.webm with
    a keyframe every second (`-g 24`) and serves it with `scripts/harness/video-server.mjs`, which answers byte ranges.
    Python's `http.server`, used before, sent the whole file each time, so Chrome could not seek: a seek to 60 s landed
    at 0.03 s (SLOT1 lost 4 seeks to it). `scripts/harness/video-seek/run.cjs` (games-more, before Tablets) checks that
    the video is seekable and that seeks to 30 s, the middle, 80 % and 7.5 s land within 1 s and play on from there.
  - *CI numbers every release (card CI3b, Planner's pick, 16 Nov 2026).* A PR carries no version: no footer bump, no
    extension bump, no `### <version>` block in `CHANGELOG.md`. Its user-facing lines go into
    `changelog/next/<branch>.md` (plain English bullets; `changelog/next/README.md`). The `deploy` job's first step,
    `scripts/release-version.mjs --apply`, numbers the batch: the series in `release-series.txt` (three parts, e.g.
    `0.9.97`; it changes only when the owner moves the third part, and the next release is then `<series>.1`) + the
    highest fourth part already used + 1 (CI3c: used = tagged, or recorded as released, or committed on main; the
    tag job saves a cache `released-<version>` after every green live e2e even when GitHub refuses the tag, as it did
    for 0.9.97.141, whose commit's workflow files differed from main's; the deploy job lists those records with
    `actions: read`; the committed footer / extension number is the last per-PR one), written into the footer (`apps/web/index.html`) and the extension
    (`apps/extension/package.json`) of the checkout before the build, never committed, so both always show the same
    number. The `tag` job tags it (`RELEASE_VERSION` → `tag-live.mjs`) only after every live e2e shard passed; a
    failed run makes no tag, and the next run gives the same number again (none burnt). The tag job then publishes a
    GitHub release `v<version>` (on the tag, or on the run's commit when the tag was refused; if that is refused too,
    the notes stay in the run's summary) whose notes are the `changelog/next/` files added since the previous tag
    (`scripts/changelog.mjs notes`). Now and then a docs PR runs `node scripts/changelog.mjs fold`: one block per tag
    not yet in `CHANGELOG.md` (newest first, the same text) and the folded files deleted. The PR check
    `scripts/check-version-edits.mjs` (in `changes`, PRs only) fails a PR that changes the footer or the extension
    version, leaves them on different numbers, or adds a block for an untagged version. The repository's footer and
    extension files keep the last per-PR number (the one local builds show).
  - *Open tabs survive a deploy (card GR1, 16 Nov 2026).* Every file in `assets/` is named by its content's hash,
    and a deploy used to replace the whole set. A tab opened before it that then lazily loaded a chunk (opening a
    game, pressing Play) asked for a file that was gone, got `index.html` back (the assets' single-page fallback, `200
    text/html`), the module import failed ("Expected a JavaScript module … MIME type text/html") and `main.ts`
    (`vite:preloadError` → `reloadForNewVersion`) reloaded the page, out of the room. More deploys (CI3) made it more
    frequent. Reproduced locally: a room open, the game hall's chunk removed as a deploy does, 🎮 → one reload. Fix,
    server side: the deploy job runs `scripts/keep-assets.mjs <live origin>` after the build. It reads the live site's
    `assets-kept.json` (`build`: that build's files; `kept`: older files still served → when they were replaced), or
    on the first deploy follows the links from the live pages and chunks; copies every live file the new build lacks
    and every kept file younger than 7 days (`KEEP_DAYS`) from the live site into `dist/assets` (a 200 that is not the
    HTML fallback), and writes the new `assets-kept.json`. Never fails the deploy (a file it can't fetch is a warning
    and that tab reloads as before). The client part (no silent reload; a "Moviemigo was updated · ↻ Refresh" note) is
    lane A's.
  - Expected: one PR whose code a PR run tested: settle 2 + checks 1 + deploy 4.5 + live e2e ≈ 5 → ≈ 13 min. Three
    PRs merged within 2 min: one run, the PR test jobs on the combination (≈ 10.5, `games` the longest) → ≈ 23 min
    from the first merge.
  **QA1 part 4 (canary rooms, `scripts/e2e/canary.mjs`):** idle room connections that say hello and send the free
  keepalive; the server never closes one by itself, so a close not ours means objects were restarted. Of the last 30
  live runs (10 Nov 2026) the drops came 2.5–5 min after the deploy (after `wait-live.mjs`'s 2 min settle) and once
  10–12 min after it. `wait-live.mjs` now also waits for 120 s with no drop of 4 canaries (at most 4 min more, then a
  warning; 60 s until 13 Nov 2026, when .130's rooms restarted 41 s after a 60 s quiet spell);
  `run.mjs` keeps 2 canaries open beside the live suite and, when a file fails, prints whether the server dropped
  canaries meanwhile ("objects were restarting"), whether its own connection got a 1006 from the server (objects
  restart one at a time, so a canary in another room can miss it: "an object restart or a crash in that object"), or
  neither ("the cause is likely the code or the test"). After a restart (the first two), the file's one retry waits
  until the canaries have been quiet for 45 s (at most 4 min) so it doesn't land in the same wave; after "likely the
  code" it retries at once.
  **16 Nov 2026 (runs 43938199779, 43941157478; no tag after .154):** not overlapping deploys (the concurrency group
  serialises main's runs; the next deploy began after the previous live e2e ended). Canary drops came 0.5–12 min after
  the deploy, *after* `wait-live.mjs`'s quiet spell, only while the shards ran, and each shard saw drops only on its
  own rooms (shard 1 none while 2 and 3 had many), also during pure limit waits: object restarts on Cloudflare's side
  near each runner, not a test's load. Every file a drop hit passed on its retry; the runs were red because of files
  that failed **with no drop at all**, in tests that read another person's state without waiting (or used fixed sleeps
  / absolute timings) and broke when live latency rose in that window: `sea-many` / `duel` (a player's or the
  watcher's last state checked right after Alex's), `knock` (fixed 800 ms sleeps), `fallback` (a signal sent before
  the server had Alice in voice: the room relays signals only to someone in voice), `shorts-start` (upper bounds
  now allow one measured round trip). Rule for live e2e files: wait for what another connection should see
  (`until` / `wait`), never a fixed sleep, and measure timings against the round trip.
  **For people, not only tests:** a deploy restarts room and game objects one at a time for several minutes (seen 2.5–5
  min after it, once 10–12 min), so a real person in a room during a release can see one reconnect too (the site
  reconnects by itself). Every release deploys, so an owner's hand test right after a release may meet one; that is a
  deploy, not a bug, unless it repeats away from a release. Results are not
  changed: a file that fails its retry is red either way. `host.mjs` / `modes.mjs` timeouts name the socket's close code
  and the last messages.
  **First look (QA1 part 3, `scripts/shots.cjs`):** screenshots of every screen a change touched at laptop 1366×768,
  desktop 1920×1080, upright tablet 820×1180 and phone (iPhone 13), EN by default (`--langs en,tr`), into `.shots/<branch>`
  (git-ignored) with `index.md` (what each picture is) and `REVIEW.md` (the brief for a fresh reviewer subagent: CLAUDE.md
  §6 product rules + what to look for; it gets only that folder). Screens: `--screens list`; without `--screens` it maps
  `git diff --name-only origin/main...HEAD` through `SCREEN_FOR`. Room screens open as the first person with `?debug=1`
  (Test Lab commands `settings.<section>`, `games.open.<kind>`; the lab's 🐞 is hidden before the shot); a video file
  from `--video` (default the film server's `http://localhost:5300/video.webm`). Run it against the built site on the
  local server with the lab flag. QA2 additions:
  - `--themes gece,matinee,sinema` sets theme ids (Night is the shots' default; any other theme is added to the file
    name).
  - The sizes `tablet-land` (1180×820) and `phone-land` (iPhone 13 sideways) exist but are not in the default set.
  - New screens: `invite`, `games-hall` and `lab-drawer`.
  - A game screen opens over a playing video file.
  - A room shot waits for the room intro to fade first.
  - A full sweep runs batches in parallel with separate `--out` folders.
  **State matrix (QA1 part 2, `scripts/harness/state-matrix/run.cjs`):** every game the lab can open (`games.open.*`) in
  each placement its head offers × side panel open / closed (cinema) × no video / a file / YouTube (`via-youtube.cjs`) ×
  1366, 1920 and an upright tablet: the window and its controls whole on screen, nothing over a YouTube player, a free
  window never over the video unless dragged; once per size, every head button visibly changes something (a real mouse
  click at its middle; the placement already in use is skipped) and, on a computer, hover / drag by the head / resize
  from the corner (in proportion) / double click back home. Three states at a time; ≈ 2.5 min headful under
  `HEADFUL=1 xvfb-run -a`. W's allowed placements are notes, not failures (1366 side panel open ≤ 48 px over the
  video's edge, cinema mode's SPOT_HOME, the tablet keeping clear of the chat). Its findings so far: YouTube + cinema
  put the head below the screen (W, .114) and the room's intro took the first click on a game (W, .116). In CI it
  was its own `state-matrix` job until CI3; it now runs as the last step of `game-windows` ("Game windows in every
  state", headful under `xvfb-run`).
  Shared pointer (16 Nov 2026, the "lights up" / "dragging moves" failures now and then): the three headful windows
  share one X pointer, so a window opening, closing or going ⛶ elsewhere sends a page a buttonless pointer move at the
  real cursor and can take its pointer capture. The harness opens and closes windows and drives the real mouse in turn
  (`withMouse`, the front window), and tries a hover a window-system event took away up to three times. The drag
  (`stage.ts`) no longer ends on `lostpointercapture`: it takes the capture back on the next move with the button held,
  ignores buttonless moves and ends on `pointerup` / `pointercancel` or the next press; the matrix drops the head's
  capture after the drag's first step to prove it.
  **Tags (card TAG1):** the `tag` job runs `scripts/tag-live.mjs`: this run's version at this run's commit, and a catch-up
  for any earlier version (from `FIRST_TAGGED` 0.9.97.70) whose commit has a successful `deploy` job but no tag. Its token
  has `contents: write` + `actions: read`, never `workflows`: GitHub refuses it a tag on a commit whose
  `.github/workflows` differ from main's head, so that case (and any refused push) is a `::warning::` with the owner's
  steps (Releases → new release → tag `v<version>` → target the commit), never a red run. `ci-workflow.test.mjs` checks
  the permissions; `tag-live.test.mjs` the plan. **TAG2:** GitHub checks a new tag against main's current workflow
  files, so any release that changed `.github/workflows` lost its tag as soon as a later one changed them again (v0.9.97.74,
  .99, .103, .107; .107 even though it was main's head when it deployed, because #385 merged during its run). With the
  repository secret `TAG_TOKEN` (fine-grained, this repository only, Contents + Workflows read and write; only the tag
  step gets it) every untagged live version is pushed with it and the catch-up (`LOOKBACK` 80 first-parent commits)
  back-fills the missing ones; without it the job behaves as before.
  The repo is public since Nov 2026, so the minutes are free; the diet keeps runs short.
  **No required step waits on a third party (card CI4, 21 Nov 2026):** harnesses that only need a YouTube video in the
  room load `scripts/harness/fake-youtube.cjs` (`fakeYouTube(ctx)`: the `iframe_api` address answered with a stand-in
  `YT.Player` that keeps time like the real one, black embed pages, thumbnails answered empty); a real Short took up to
  15 s on a busy runner and failed `games-shorts` on many first attempts. `yt-focus` (clicks inside YouTube's own
  player) is the one real-YouTube step, `continue-on-error`. Sea's zoom check waits for the zoom-out transition to end
  before the next tap. `cam-phone` part 5 fails only inside cloud containers (`docs/internal/cloud-testing.md`).
- **Scene top space and sides:** the scene (1600×900) is bottom-aligned and covers the screen; on wide screens the top
  is cropped and also covered by the top bar: don't put decorations above y≈200. Room content is centered, at most
  1280 px; the user mostly looks at it while watching, so main decorations (moon, castle, dragon, caravan) stay at the
  scene's edges (x < 260 or x > 1340). When the theme changes images are preloaded first (applyTheme → preload), color
  and image change together.
- **Video events in the extension:** when the source of the same `<video>` changes (`emptied`) the engine re-attaches
  (so nobody is sent back to the start); when a video shorter than 60 s ends, "next" is not requested (ad/preview).
- **Save the room (`settings.saved`):** the real host only (card QA4: `saved` and `name` in `settings` need the
  sender's key to be `hostKey`, else `not_host`, like "Make host" M2; a guest acting as host keeps the other rules); an empty room is kept for 30 days (`emptyTtl`). When the video
  changes, the old one's position + pins are written to `history` (`titleKey` → record, at most 30), also when the
  last person leaves; when the same video opens again (>15 s) it starts from there and its pins come back, the `state`
  message carries `resumed`. A video skipped with "Next" counts from the start. Turning saving off deletes `history`.
  Every room: a room that stayed empty for more than 2 min while playing pauses where the last person left, from its
  alarm (`freezeIfLongEmpty`, card ROOM-IDLE in "Sleep resilience"). Listed under "Kaydedilen odaların" on the home page.
- **Speed picker (card UI2):** one picker everywhere (`room.ts` `speedPicker`): in the rail's ⋯ (behind the
  "⏩ Speed · 1×" row; open, `#dock-more-pop.picking` hides the menu's other rows so it fits a short video, and it
  closes again with the menu), the rail's own ⏩ pop `#dock-speed-pop` and the toolbar's
  `#speed-pop`. It holds the ready speeds `PRESET_RATES` (0.5 / 1 / 1.25 / 1.5 / 2, `[data-rate]`, `.on` +
  `aria-pressed` for the room's speed) and − value + (`[data-step]`). `fitRate` / `stepRateFor`
  (`packages/shared/src/protocol.ts`) keep a custom speed between 0.25× and `CUSTOM_MAX_RATE` 3× in 0.05 steps; on
  YouTube they snap to / step through `YOUTUBE_RATES` (its player plays nothing else), TikTok and Vimeo stay 1×. `room.ts`
  `requestRate` fits every request; `showRates` paints all pickers and the ⋯ row; one delegated click handles − / +
  and the ready speeds outside the rail (the rail's own handler closes its pop). The engine plays and shares a custom
  rate once (scenario in `sync-engine.test.ts`). Phones: targets ≥ 44 px; the speed is in the sideways / fullscreen
  rail only (the toolbar is hidden in the phone room). The rail is fixed unless someone presses its hide button (card RAIL2,
  `opt:railAuto`). Test Lab `rail.speed` (speed, ready / ± values for this media, picker open, ⋯ height, rail fixed or
  not). Harness `scripts/harness/rail-speed` (CI games-more).
- **Queue:** `settings.autoNext` (on by default); when off, the next item does not start when the video ends and the
  end card shows "Sıradaki: <title>" and "▶ Başlat" (EN "Up next:", "▶ Play next") (in the extension `RoomInfo.autoNext`). Voting note in the queue panel.
  **"Play next" (card FROM-APP-2):** ⤒ from the third row on sends `move` to 0 (only who may edit the queue); in the second
  row ↑ does the same and carries the name.
- **"Video ended" card (card EC1):** `ui/end-card.ts` `showNextCard` (from the engine's `onEnded` and the film page's
  `next`, only when autoNext is off and the queue has more; in host mode only on the host's screen). Outside the Shorts view it is a centered page dialog: a
  shared `.dialog-backdrop.end-backdrop` on `body` (`fs-layer.ts` lifts it into fullscreen; on the film page it closes
  the hole like every dialog) with `.end-dialog` ("Video ended" small, then "Up next:" (`endUpNext`, muted) + the **next** item's title (`queue.first`, card QA27b; it used to show the ended one) as plain text clamped to 2 lines, the
  link only as a 24 px ↗ `.end-link`, Close + ▶ Play next side by side; on a phone a 1fr 1fr grid of 44 px buttons).
  Focus starts on Play next; Esc, a click outside, Close or Play next close it, and it closes itself after 60 s or when
  the item changes (`closeNextCard` in `applyState`). The dialog (`openDialog`) and its styles
  (`ui/end-card.css`) come with the `ui/end-card-css.ts` chunk, loaded when it first opens (room JS and CSS budget). It never appears before a video ended and is a
  page dialog, never a layer on the YouTube player (RMF). In the Shorts view the old small `.end-card` stays in the
  notes corner (`placeNotices`, card BH12). Test Lab `endcard.show` (Video tab: opens a sample, run again to read what
  is open). Harness `scripts/harness/end-card` (CI games-more, with the :5300 webm).
  **Card QA6 (1), 1 Dec 2026: the end of the queue.** A video file played to its end with nothing queued showed no card, and the chat said "Sam paused" (nobody did): the first player to reach the end sends `next` with `end: true`; with an empty queue `applyRoomAction` stops the room on its last frame (`stateAction: 'pause'`) and the server told it as that person's pause. Not a regression of QA5's lazy chunk: the card was only ever for autoNext off with more queued. Now `RoomUpdate.queueEnded` makes the server broadcast that `state` with `by` = the system and `ended: true` (optional field, no protocol bump; not counted as anyone's pause in the recap), and every client opens the card with `last` (`showNextCard(..., last = true)`): the ended video's title, "Nothing else in the queue." and "↻ Watch again" (a `play` from 0:00 for everyone; the card closes for everyone when the room plays again, `endedCardFor`). With autoNext off and nothing queued the client now sends `next` too (the room used to "play" on past the end), also from the film page (`startFilm` `onSend`). The chunk's own `TEXT` (`ui/end-card-css.ts`, `check-game-text.mjs`). Test Lab `endcard.show last`. Scenarios: `sync-engine.test.ts` "the end of a video with nothing queued (QA6)" (the room's stop arriving just before my own end is not sent back as my pause); `room-logic.test.ts`. Harness `scripts/harness/qa6` part (1), which fails on the code before it ("Sam paused", no card).
  **Card EC2, 24 Dec 2026: never over another dialog.** A video that ended while someone was in Settings, the invite window or feedback opened the card on top of it, moved the focus to "▶ Start next" (the next key press started a video) and hid what they were doing. `showNextCard` now looks every 0.3 s (`OTHER_DIALOG`: a visible `.dialog-backdrop`, the recap, an open `<dialog>`) and opens once that dialog is closed; if the room moved on meanwhile it never comes. Test Lab `endcard.show` answers `{"waiting":true}` while it waits. Harness `end-card` (computer and tablet: Settings; phone: the invite window).
  **Card QA5 (JS1's first step), 30 Nov 2026:** `ui/end-card.ts` is a lazy chunk. `room.ts` keeps two small module functions with the same names: `showNextCard` loads the chunk and opens the card unless a newer card or the room moving on came first (`endCardSeq`), `closeNextCard` bumps that counter and closes an open card once the chunk is in. Test Lab `endcard.show` is registered in `room.ts` and runs the chunk's `labShow()`.
