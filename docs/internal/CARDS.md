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
Run order (owner, 6 Dec 2026; 7 Dec): lane A done (next: JS1 alone after the others land, then ROOM-POLISH). Lane A2: RAIL-ALWAYS → ROOM-IDLE → VIDEO-LEAVE →
QUIET-START (A and A2 both touch `frame-owner.ts` / `room.ts`: rebase on `main` before each PR). Lane B: STREAM-CARD. Game Studio: GW-BIG after DOCK2 (`cards-games.md`). YTQ1 and the store wait for the name.

### ROOM-IDLE. A room left empty does not come back as a dead video (owner, 6 Dec 2026; lane A2 + server; bug)
- Why: everyone left; 12 hours later the room still showed "Now playing: Coldplay …" on a black player that never
  started, even after a reload (re-adding the same link worked).
- What: find why the player stays black (likely a "playing" state whose position ran hours past the end). Fix: when
  the last person leaves (after a grace of a few minutes, so a reload does not count; from the alarm), the server
  pauses the room at the current position. Coming back shows that video paused, with one clear "▶ Continue" in the
  frame; a press plays it for everyone. A position past the end moves to the next item, or to an empty room.
- Done when: an e2e leaves a room empty past the grace (lab clock) and comes back to a paused item that plays on
  "Continue"; a reload inside the grace changes nothing; Test Lab hook `room.idle`.

### VIDEO-LEAVE. A plain way to leave the video (owner, 6 Dec 2026; lane A2)
- Why: someone who wants to play a game, talk on camera or watch a stream should be able to stop the video on their
  own screen without starting something else. Today "close video" (`frame.close`) hides in the rail's ⋯.
- What: a visible rail button (icon + name, e.g. "Leave the video") → `closeVideo()`; the frame shows "Join in?"
  (the video's place is where you join it back). After leaving, cameras can be put in the frame (🖼 / ⛶) and stay
  until a new item starts (CAM13; QUIET-START may change that). A stream I watch closing, or going to its small
  window, leaves "Join in?" in the frame.
- Done when: leave and join back at 1366 / 1920 / tablet; the room plays on for others; Test Lab hook `video.leave`.

### QUIET-START. A new video does not interrupt someone in full screen (owner, 6 Dec 2026; lane A2)
- Why: watching a friend's stream full screen, the owner saw "everyone starts, 3, 2, 1" for a video that never
  started on his screen.
- What: when my screen is in full screen with something that is not the video (a stream, the cameras, a game), a
  new item or play does not take the frame and shows no countdown; only the chat line ("X started …"); leaving full
  screen shows "Join in?". With the frame empty or holding the video: as today (the video, the countdown).
  Owner's pick (6 Dec 2026): a stream / game / cameras in the frame, not full screen, when a new item starts → the
  video takes the frame with the countdown; they move to their small (free) window (CAM13 widened to games and
  streams). DOCK2 still docks a playing video when a game is put in the frame later.
- Done when: no countdown and no take-over in full screen of each kind; Test Lab scenario `start.quiet`.

### STREAM-CARD. A clean stream card with the stream's own volume (owner, 6 Dec 2026; Design, then lane B)
- Why: the card in the voice panel ("● X is live · 👁 1/4 · Stop watching · Stop stream") looks odd and unpolished.
- What: Design proposes 2–3 clean layouts (who is live, viewers, watch / stop, stop my stream) using the design basics
  (hierarchy, spacing, one accent, icons with names); the owner picks in the Planner's chat; lane B builds it. Add the
  stream's own volume and mute (the shared tab's sound, apart from the person's voice).
- Done when: the picked layout at 1366 / 1920 / phone, QA1 first look; volume and mute work for a stream with sound;
  Test Lab hook `stream.card`.
- Owner's pick (6 Dec 2026, `design/stream-card.md`): option A, a stream row of its own under the voice buttons ("LIVE
  Sam · Screen · 👁 1/4", then the stream's volume + "Stop watching"; the host's "stop for everyone" in ⋯); the
  phone gets the card too; the live-card harness's "chat keeps its height" check (R23) changes on purpose.

### JS1. Trim the room page JS back toward 145 kB (Planner, 22 Nov 2026; lane A, after the store review)
- Moved up (Planner, 7 Dec 2026), now Ready: room JS is at 164.80 / 165 kB and room CSS at 37.98 / 38 kB: every new card has to move code
  out first. Run it alone, after A2, STREAM-CARD and GW-BIG land (it touches many room files). Earlier: the room page budget grew 145 → 157 kB in two days (SRC3, KB1, SHW1, NX2, SET1, UX7, CAM5, EXT9, VC2, SLOT1,
  CAM7), each step with a dated reason in `scripts/size-budget.mjs`; a heavier first load hurts weak phones.
- What: measure what each part adds (source map / bundle report); move cold paths into lazy chunks (link parsing for
  the new sources, dialogs, Test Lab hooks that are not needed at load, rarely used menus); no behaviour change.
- Done when: the room page JS is ≤ 148 kB and room CSS has ≥ 2 kB free with the budget lowered to match; every harness green; Test Lab hooks still
  answer (lazy ones load on first call); a note in `OPTIMIZATION.md`.
- Tests: size budget in CI, the full harness set, first look on the room page.

### ROOM-POLISH. Small copy and look leftovers from the 6 Dec first looks (Planner, 7 Dec 2026; lane A)
- Why: QA1 on SRC-DOCK, DOCK2, MUS-UI and RAIL-ALWAYS saw small faults outside those cards.
- What: my own table says "started by Alex" instead of "you"; "Join in?" wording when I am alone in the room; the
  YouTube tile keeps its ✓ while another kind of video plays (it marks the search source: make that clear); tile
  subtitles drop on tablet / phone; TR "Herhangi bir film sayfası" tight in its tile; TR table-head labels and the TR
  queue toggle wrap at tablet width; dim rail icons below the divider; "Leave cinema mode" vs "⤢ Bigger" naming; a
  focus ring on a game card without a mouse; the screenshot thumbnail is small; the phone dialog's backdrop dims the
  chat row only lightly.
- Done when: each fixed or answered in the PR; QA1 first look clean on those screens; Test Lab hook `polish.copy`.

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

## Proposed
### GL10. Side games first-look leftovers and old game harnesses (GL9, 2 Dec 2026; Game Studio)
- Why: empty bands below the side games at desktop and on a phone; Five Frames' cells off-centre (phone, laptop,
  desktop); the upright tablet's free window leaves an empty band on its left; Snack Bar on the upright tablet sits at a
  thin 0.005 margin in `snack-special`; old harnesses not in CI fail: `snack-bar` ("On the side" tab, badge wall),
  `garden` (796 × 460 wide-low), `side-games-polish` (1920 opens at 1.25, Five Frames' first cards), `five-frames`
  (needs Vite dev).
- Done when: each fixed or answered with a reason; the old harnesses pass and join the games job, or are deleted with a
  reason in the reference; first look.
- Owner's pick: none needed (owner's rule 28 Nov: no big empty spaces).

### CI14. Extension voice re-join flake and a missing push run (GL9, 2 Dec 2026; lane B)
- Why: #934's e2e failed once on "the overlay joins again" (extension voice re-join; passed on rerun); GitHub created
  no push run of Tests for #932's merge commit (dispatched by hand after 15 min).
- Done when: the re-join race found and fixed (cause in `docs/internal/ci-flakes.md`, never a skip); a guard that
  notices a main merge without a Tests run (e.g. the next run or a scheduled check dispatches it).
- Owner's pick: none needed.

- Seen 6 Dec 2026 (lane A, MUS3; each passed on re-run): cam-call "the drawn avatar picture loads inside the window", Sea
  Battle "a held R … sends one place", lab-video "the drift correction jumps back in step"; shorts-rail "big 2560×1440: the
  ♾ window stays on screen" fixed in #947 (the harness waits for the drawer's slide-in).
- Seen 6 Dec 2026 (lane B, CAM-FILM): film-tab "the overlay joins again" fails about one run in two in a cloud
  container, on untouched `main` too (the same race as above); offline-reload "Connection lost" failed once (#972),
  passed on re-run; site-more phone-sideways "watching" note once (#963).
### EXT-SHADOW. The overlay in a closed shadow root (EXT-REVIEW P1, 2 Dec 2026; lane B)
- Why: ad blockers' hide rules and page CSS can hide or bend the overlay iframe; a custom element in a closed shadow
  root with no inline style is out of their reach. No visible change.
- Done when: the overlay lives in a closed shadow root; the guard and `hostile.mjs` still pass; a harness page with a
  cosmetic-filter-like hide rule keeps the overlay visible.
- Owner's pick: none needed.

### EXT-FIND. Find video in blob / about frames and closed shadow roots (EXT-REVIEW P3, 2 Dec 2026; lane B)
- Why: some players hide the `<video>` in frames the content script can't reach (`match_origin_as_fallback`) or in
  closed shadow roots.
- Done when: harness pages with both cases are found and synced; manifest permissions unchanged or justified in `web-store.md`.
- Owner's pick: none needed.

### EXT-ID. Pin the overlay to our own extension id (SEC8 R8-14, 1 Dec 2026; lane B, after the store listing)
- Why: `isShell` trusts any extension origin; pinning needs a fixed id, which only the store gives.
- Done when: the site accepts the overlay only from the store id (and a dev id from the build); harness; reference.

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
