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
### LAB2. PRIORITY: a much better Test Lab for people and for AI testers (owner, 2 Dec 2026; lane A2, first)
- Why: the owner wants local sessions (Claude in Chrome) and himself to test every feature through the Test Lab,
  including what a browser test can't reach today (several people, cameras, voice, extension, games, Shorts, timers).
- Done when: (1) a cleaner Test Lab UI (search, groups by area, each hook says what it does and what to expect, one
  click per scenario, results readable at a glance); (2) every feature area has hooks (a coverage map lists areas
  without one; CI fails on a new area or card id without a hook); (3) an AI-friendly mode: plain, stable labels and
  `data-` attributes, a machine-readable list of hooks and their last result, fake people / cameras / voice to stand in
  for friends; (4) `docs/internal/inbox/README.md` "Standing job" points local sessions at it; the lab code never in
  reports. Test Lab texts as `LabText` pairs.
- Tests: harness for the lab itself; a local session round uses it; owner's look.
- Owner's pick: none needed.

### EXT-REVIEW. The extension, reviewed by a team and checked against how others do it (owner, 2 Dec 2026; lane B)
- Why: the film tab still fails for the owner on his Mac (EXT-FIX2 not reproduced); he wants it solid before his next
  test, with a council-style review and research on how other watch-party / video-sync extensions open a new tab and put
  their own layer over a page.
- Done when: research note `docs/internal/research/extension-architecture.md` (public docs and source of watch-party
  and HTML5 sync extensions: tab handling, overlay vs side panel, frame / iframe video finding, update and install
  flows); several independent reviews of `apps/extension` (llm-council style); each confirmed problem fixed with a
  harness case; the owner's EXT-FIX2 popup trail steps still work. Never open or name piracy sites.
- Tests: embed harness, `two-ext.mjs`, `ext-fix2.mjs`, the owner's Mac hand test after.
- Owner's pick: none needed (big product changes go to the Planner first).

### CAM14. Camera window and buttons polish (owner, 2 Dec 2026; camera, lane A)
- Why: (1) the call window that opens on another tab (CAM12) comes back on every tab switch after the person closed
  it with ✕; (2) it only appears when cameras are in full screen, not when they are in the free window beside a playing
  video; (3) the camera mode buttons (camera, free, window, full screen) move under the pointer when going right to
  left, so the next click misses; (4) the "one person on camera" badge sits glued to the tile's top-left corner.
- Done when: (1) ✕ keeps it closed for that room until the person turns it on again from ⋯ ("Show cameras on other
  tabs"); (2) it also opens from the free-window mode; (3) the buttons keep their place whatever size the view becomes;
  (4) the badge has a proper inset; Test Lab hooks; first look.
- Tests: harness; owner's hand test with three cameras.
- Owner's pick: none needed.

### ROOM2. Shorts and room leftovers (owner, 2 Dec 2026; lane A)
- Why: (1) in Shorts the chat pushes the layout left when it opens; (2) the Shorts people circles are small: slightly
  bigger by default plus three sizes (small, medium, large; nothing huge); (3) typing in the feed search field jumps the
  caret and scrambles letters; (4) "a new feed started" reaches others as a small bottom toast: make it a clear, nice
  notice for everyone; (5) loop: anyone may turn it on; a room setting "Everyone can use loop" is on by default and only
  the host can turn it off; (6) audit the host-only settings: only the important ones stay host-only, the rest are
  free for everyone (list kept in the reference).
  (7) a side game moved over the side panel as a free window shrinks the voice / people box to small avatars: it keeps
  its normal size (owner, 2 Dec).
- Done when: each with a Test Lab hook or harness step; first look at 1366, 1920, tablet, phone.
- Tests: harness; owner's hand test.
- Owner's pick: none needed (owner, 2 Dec: loop free, host may switch it off).

### CHAT1. @mentions with their own sound, and emoji reactions on messages (owner, 2 Dec 2026; lane A2, after LAB2)
- Why: friends want to call someone in chat and react to a message without typing.
- Done when: (1) typing @ suggests people in the room; a mention is highlighted; the person mentioned hears a distinct
  mention sound whether the chat is open, closed or the tab is in the background, and the tab title shows it; (2) any
  message can get an emoji reaction from the existing emoji / custom emoji set, counts under the message, one click to
  add or remove; server validates (optional protocol fields, rate limit, `cleanText`); Test Lab hooks; new sound per
  "Sound effects" steps.
- Tests: unit + e2e for mention / reaction messages; harness; owner's hand test.
- Owner's pick: none needed.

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
### EXT-ID. Pin the overlay to our own extension id (SEC8 R8-14, 1 Dec 2026; lane B, after the store listing)
- Why: `isShell` trusts any extension origin; pinning needs a fixed id, which only the store gives.
- Done when: the site accepts the overlay only from the store id (and a dev id from the build); harness; reference.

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
