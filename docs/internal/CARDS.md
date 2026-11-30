# Job cards (the board)

One board for every session (owner, 2 Nov 2026). The **Planner** writes, orders and routes cards and assigns versions;
a **Developer** or **Game Studio** takes the top **Ready** card of its lane, moves it to **In progress**, and when it is
live writes `Done: <PR link>`. **Security** and **Research** add suggestions under **Proposed**; the Planner and the
owner decide whether they become Ready. Roles, who edits what and how the owner is asked: `CLAUDE.md` §4. What to work
on now: `ROADMAP.md` "Focus: now / next / frozen". The owner's tick view is the Planner's board Artifact (`CLAUDE.md` §2).

**A finished card leaves this file in the same PR that writes its `Done:` line**: it moves verbatim to
`docs/internal/archive/cards-done.md` (DOCS2, 11 Nov 2026). CI (`scripts/check-docs.mjs`) proves no card heading or
backticked identifier is lost in a move.

Card format:

```
### <ID>. <short title> (<who asked, date>; <lane>)
- Why: <one line>
- Done when: <what can be checked, including its Test Lab hook or scenario>
- Tests: <unit / e2e / harness / owner's hand test>
- Owner's pick: <link or "none needed">
```

## Lanes

| Lane | Role | Owns (files) | Where its work stands |
|---|---|---|---|
| A | 🔨 Developer: room / site | the site, the room page and the room server, their tests and reference sections | `STATUS.md` task queue "Lane A" |
| B (+ B2) | 🔨 Developer: players, Shorts, extension, ops | players, Shorts, the extension, CI and the shared test tooling | QA1 below |
| W | 🔨 Developer: game windows (opened by the Planner when needed) | `apps/web/src/games/stage.ts`, game-window head / drag / fit, `catalog.ts` sizes, the game-window rules in `room.css` | idle (0.9.97.121 live) |
| Games 2 | 🎮 Game Studio 2 (opened 15 Nov 2026) | the Quiz and Window Garden files only (QZ2, WG2) | its PRs |
| Games | 🎮 Game Studio | the games' code, art, sounds, tutorials, server objects, `docs/internal/design/games/` | `STATUS.md` task queue "Game Studio" |
| — | 🛡️ Security · 🔎 Research · 🎨 Design | their own docs; cards go to Proposed | — |

Two sessions never edit the same lines; the Planner splits work by files.

## In progress

(each session's state: `STATUS.md` "Task queue")

## Ready
### STORE2. PRIORITY: Chrome Web Store submission by ~25 Nov (owner, 21 Nov 2026; lane B, owner submits)
- Why: the owner wants the extension in the store before Spotify Wrapped (~3 Dec); review can take days to 3 weeks.
  This moves the store step ahead of 1.0 (ROADMAP "Then"), owner's pick.
- What: bring `docs/internal/web-store.md` and `npm run store` up to date with the live version (listing texts EN +
  TR, screenshots from `store/src/`, permissions justification, privacy fields, the public-text rules of CLAUDE.md §6);
  a pre-submission check redone from `docs/internal/store-checklist.md` (STORE1 dry run, 7 Nov) (manifest, permissions, no remote code, privacy page, support contact); a step-by-step
  Turkish list for the owner (Developer Dashboard → upload zip → fields to paste → submit), including the Brave / Edge
  hand test right before. No `PROTOCOL_VERSION` bump while the review runs (CLAUDE.md §7).
- Done when: the store zip + screenshots + texts are ready on `main`, the checklist passes, the owner's steps are
  sent to the Planner; the owner submits.
- Owner's pick: "Hemen gönder" (Planner chat, 21 Nov 2026). Moved by the owner (23 Nov 2026): submit after Wednesday 26 Nov,
  the Edge / Brave hand test first; if the product name changes before, the listing texts and the zip follow (NAME3).
  Owner (26–27 Nov 2026): not submitted, no rush; the extension became the tab model (ALT3), so new screenshots, the
  listing and permission justifications in `web-store.md` are redone first.

### YTQ1. PRIORITY: a bigger YouTube API quota through YouTube's audit (owner, 15 Nov 2026; Research + B2, owner submits)
- Why: the default quota is 10,000 units a day. One `search.list` costs 100 units, so roughly 100 searches a day across
  every room. The video and Shorts feeds (SH2), search and the Sources picker all depend on it. YouTube grants more
  quota for free after its "YouTube API Services Audit and Quota Extension" review. The owner: "important and urgent".
- What:
  1. **Research** (first, short): the current audit form and its requirements, how long reviews take, what gets
     rejected (Developer Policies, Required Minimum Functionality, branding, privacy, data storage limits), and whether
     the workers.dev address is acceptable or the own domain should come first. Write `research/youtube-audit.md`.
  2. **B2** (the pack):
     - a compliance self-check against the Developer Policies, with screenshots: no overlays on the player, YouTube
       branding, the privacy policy's YouTube section with the Google Privacy Policy link, the API data we store and
       for how long, and deletion;
     - fix anything that fails;
     - a quota-need estimate from our own usage numbers (QUOTA3 counters);
     - the form's answers drafted in English.
  3. **Owner:** submits the form from the Google Cloud project that owns `YOUTUBE_API_KEY` (his Google account). The
     Planner gives him the click-by-click steps with the drafted answers.
  3b. **Owner's picks (15 Nov 2026):**
     - The official YouTube logo, linked to YouTube, shows next to our YouTube result lists (search, Discover, feeds),
       never over the player. This replaces the earlier "text only" pick, for the audit. B2 builds it; Design checks
       the size and spacing rules.
     - The own domain comes first: `sidelit.app` (the owner buys it on Cloudflare; then `custom-domain.md`).
       23 Nov 2026: Sidelit is dropped as a name (NAME3); the domain is the chosen name's, bought the day he picks.
  4. Meanwhile the code stays quota-light (SH2 rules: cheap calls first, cache searches, no search per video).
- Done when: the audit pack is in `docs/internal/youtube-audit/`, every self-check item passes, and the owner has
  submitted. Later: the granted quota is recorded in `costs.md`.
- Tests: the self-check list ticked with shots; QUOTA3 counters show daily use.
- Owner's pick: "important and urgent" (Planner chat, 15 Nov 2026).

### QA5. Room leftovers from local hand tests round 5 (Planner, 30 Nov 2026; lane A, after QA4)
- Why: (1) friend messages shown in fullscreen (QA3) use Times New Roman, not the site font (`.chat-text` in the
  fullscreen bubble; shot `docs/internal/design/games/qa-30nov/r5-fullscreen-message-serif-font-1920.jpg`); (2) a
  co-host kept the old "The film is over — rate it together?" offer under its "Join in?" prompt after the room moved on
  two items; (3) after closing a table and pressing "Start now" on a new link, the host's own screen still asked "The
  room is watching … Join in?" for the item it had just started; (4) SoundCloud: a "Sam seeked to 0:07" chat line
  appeared although Sam did nothing (an echo of the embed's own seek?).
- Done when: each fixed with a Test Lab hook or harness step; (4) gets a sync-engine scenario if it is an engine
  echo; first look.
- Tests: harness for (1)–(3), `sync-engine.test.ts` for (4) if needed; owner's hand tests.
- Owner's pick: none needed.

### HOST1. A saved room's owner never loses it (owner, 30 Nov 2026; lane A, with QA5)
- Why: `settleHost` hands the host key for good to the oldest person when the host is away > 20 s and someone
  joins, in saved rooms too, so an owner can lose their own saved room by leaving while friends stay (found in QA4).
- Done when: in a saved room the host key never moves for good; the oldest person is acting host only while the owner
  is away (playback and room rules, never save / rename / 👑); the owner's browser is host again on return; one-time
  rooms unchanged; optional protocol fields only; Test Lab hook; reference "Host" section updated.
- Tests: `host.mjs` e2e and server unit tests; owner's hand test.
- Owner's pick: decided 30 Nov (keep the owner in saved rooms).

### CAM11. My own camera preview mirrored like Meet / Zoom (owner, 30 Nov 2026; lane A, with QA5; replaces UX7's rule)
- Moved 30 Nov: built by the camera UI session with CAM12 / CAM13, not with QA5.
- Why: the owner wants his own picture to move the way he moves (Meet / Zoom). UX7 (22 Nov) showed one's own
  camera unmirrored, which feels wrong to everyone.
- Done when: my own preview from the front (user-facing) camera, and a laptop webcam, is mirrored everywhere my tile
  shows; the rear camera is not; what others see is never mirrored (text readable); the group photo PNG unmirrored;
  `cam-phone` harness updated; Test Lab hook; reference updated.
- Tests: harness `cam-phone`; owner's hand test on a phone and a laptop.
- Owner's pick: decided 30 Nov.

### VC6. A frozen camera heals by itself, and camera off / on heals it too (owner, 30 Nov 2026; Voice + camera session)
- Why: with a shaky link the room says "connection problem", the friend's camera freezes on the other side (not on
  mine), and only leaving and rejoining voice brings it back. If a rejoin heals it, the link is there: we should heal
  it ourselves, and turning the camera off and on must heal it too.
- Done when: a frozen or dead remote video (no new frames for N s, `framesDecoded` stalls, ICE `disconnected` /
  `failed`) triggers an automatic repair (ICE restart, then renegotiation, then a rebuilt peer connection, with
  back-off) without anyone leaving voice; camera off → on renegotiates the video and fixes a frozen picture; the UI
  shows "reconnecting the camera…" briefly instead of a frozen frame; `voice-p2p.ts` / `live-p2p.ts` tests for each
  step; a harness that blocks the media path for 10 s and checks the picture comes back; Test Lab hook.
- Tests: unit + harness (two Chromiums, network cut); owner's hand test with a friend on a weak network.
- Owner's pick: none needed.

### CAM12. Meet-like floating call window when I leave the room tab (owner, 30 Nov 2026; Camera UI session)
- Why: today the floating window (ALT4 "faces on top", `ui/cam-pip.ts`) shows only when cameras are in the frame, and
  looks raw (a bare page with the site address). Meet shows a tidy call window whenever you switch tabs.
- Done when: switching away from the room tab (to the film tab or any tab) opens the floating window whenever I am
  in voice, whatever the cameras' place (frame or free) and even with no camera on; it looks like Meet: tiles for
  everyone (avatar with the speaking glow when the camera is off), my own tile, mic and camera toggles that work in
  place, and buttons for frame / free / fullscreen that bring the room tab to the front (fullscreen goes fullscreen
  there); clicking a tile also returns to the room; voice keeps working in the room tab; a setting to turn the auto
  window off (default on); EN + TR; a short design note with shots in `docs/internal/design/` first. Note: Chrome shows
  the site's address in the window's title bar and we cannot hide it (a custom domain makes it read better).
- Tests: harness for opening on tab switch (frame and free, voice only), toggles, return to room; first look.
- Owner's pick: none needed (follow Meet).

### CAM13. Cameras leave the frame when a video starts; bigger camera place buttons (owner, 30 Nov 2026; Camera UI session)
- Why: when cameras are in the video's frame and someone starts a video, people must hunt for tiny "frame / free"
  buttons to get the video back.
- Done when: a video starting (by anyone) while my cameras are in the frame moves them to the free place by itself
  (the frame belongs to the video, SLOT1); they go back into the frame only when I put them there again; the
  frame / free / ⛶ buttons over the cameras are bigger and labelled on hover (44 px on touch); Test Lab hook; first
  look at 1366 / 1920 / phone.
- Tests: harness (cameras in frame → friend starts a YouTube video → cameras free); owner's hand test.
- Owner's pick: none needed.

## Proposed
### JS1. Trim the room page JS back toward 145 kB (Planner, 22 Nov 2026; lane A, after the store review)
- Why: the room page budget grew 145 → 157 kB in two days (SRC3, KB1, SHW1, NX2, SET1, UX7, CAM5, EXT9, VC2, SLOT1,
  CAM7), each step with a dated reason in `scripts/size-budget.mjs`; a heavier first load hurts weak phones.
- What: measure what each part adds (source map / bundle report); move cold paths into lazy chunks (link parsing for
  the new sources, dialogs, Test Lab hooks that are not needed at load, rarely used menus); no behaviour change.
- Done when: the room page JS is ≤ 148 kB with the budget lowered to match; every harness green; Test Lab hooks still
  answer (lazy ones load on first call); a note in `OPTIMIZATION.md`.
- Tests: size budget in CI, the full harness set, first look on the room page.

### DM1. Dailymotion links play in sync without the extension (owner, 17 Nov 2026; lane A, after CR2)
- Why: Dailymotion is the most visited entertainment site in Turkey (research `docs/internal/research/video-sources.md`).
- What: a `dailymotion` media kind like Vimeo's (`players/vimeo.ts` as the model): links `dailymotion.com/video/<id>`
  and `dai.ly/<id>`; the official player with the owner's Player ID (from `site.config.json`, not a secret); play,
  pause, seek, time and ended through the engine's `command()`; Dailymotion's own ads covered by the everyone-ready
  wait; CSP hosts in `_headers`; privacy page line in both languages; public texts only say "Dailymotion links work".
  First verify web seek and whether the iframe's postMessage is enough without their SDK script.
- Done when: a Dailymotion link plays, pauses and seeks in sync for two people on a computer and a phone; Test Lab
  hook `player.dailymotion`; fake-player harness in the `site` job; the owner's real check.
- Owner step: a free Dailymotion account and a player (Player ID), given to the Planner (not a secret).
- Owner's pick: "Dailymotion ekleyelim" (Planner chat, 17 Nov 2026).
- Parked (Planner, 22 Nov 2026): Dailymotion now refuses embeds without a Player ID (their Sep 2026 changelog "API player ID required in embed URLs"; 403 without one) and Players are only for paid Edge publishers, so there is no free Player ID for us. Dailymotion pages still work through the extension. Revisit after 1.0 if Dailymotion opens Players again.

### FILM1. Film details from TMDB, host opt-in (Research LB1, 21 Nov 2026; lane A; owner's pick pending)
- Why: the recap and "Rate the film" could show a poster, year, genres and "3 films like this"; Letterboxd's API is
  closed to us, TMDB is free for non-commercial use with attribution (`research/film-data.md`).
- What: the host presses "🔎 Find film details" (off by default); the Worker cleans the page title, searches TMDB (key
  = Worker secret), the host confirms the match; the room keeps the TMDB id; RC2 / FR1 show poster + genres, the recap
  ends with 3 suggestions; KV cache ≤ 30 days; TMDB attribution (help, third-party notices, cards); `_headers`
  img-src; `privacy.html` dated line EN + TR; never on YouTube. Before donations go live the owner asks TMDB in writing.
- Owner's pick (22 Nov 2026): "start everything today" (unfrozen with KB1 … SRC3).
- FILM1b (owner, 22 Nov 2026): a "🎬 Film" search in the room opens a shared film card for everyone (backdrop, poster,
  year, runtime, genres, overview in each viewer's language with English fallback, director / cast, trailer link,
  "Where to watch" with JustWatch attribution, similar films); never automatic on YouTube.
- Done when: opt-in, confirm step, cache, attribution on a demo film page; no TMDB call without the host's press (e2e);
  Test Lab `film.details` with a fake response; privacy page; first look. Owner: a free TMDB account + API key.
- Paused (Planner, 22 Nov 2026): TMDB's terms allow free use for personal projects only; a commercial licence is about $150 a month, which does not fit a free product with planned donations / premium. PR #623 closed; the work is kept on branch `claude/film-details-tmdb`. Revisit after 1.0 with the income question.
- Owner (23 Nov 2026): after 1.0 (ROADMAP Phase 2).
## Done

Every finished card: `docs/internal/archive/cards-done.md` (and the release notes in `CHANGELOG.md`).
