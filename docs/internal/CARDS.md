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

### VOL1. A friend's volume on a phone, as Discord does (owner, 17 Dec 2026, board decision tg2; 🔨 Developer lane A)
- Why: the owner, asked whether phones need the 🔊 voices volume: "do it as Discord does". Discord's phone app opens a
  person's own volume and "mute" when they are tapped. Our phone faces open the People sheet, which had no volume, and
  iPhone / iPad Safari ignore `audio.volume`, so the computer's slider would do nothing there.
- What: in the phone People sheet a person in voice (picture or name) opens their person menu (volume 0–100 %, Mute
  for me, …) as a bottom sheet; a voice turned down on iPhone / iPad plays through a Web Audio gain (`ui/voice-gain.ts`).
- Done when: the phone menu opens from the sheet only when both are in voice; the slider changes the voice on the plain
  path and on the gain path; nothing changes on a computer. Test Lab `voice.volumes` (`gain on` / `gain off`).
- Tests: harness `phone-volume` (CI site job beside `deafen`); the owner's real iPhone on the board.

### NIGHT2. The whole board in one night: test → fix → test (owner, 17 Dec 2026; 🧭 Planner + 🔨 Developer)
- Why: the owner, 16 Dec night: "test and fix until 08:30, finish every board item", with every device the PC can
  give (Android APKs / emulator, Chrome, other browsers installed locally, the extension in a test browser).
- What: every board item tried in five lanes; one PR per fix; the board marked (🤖 notes, decisions asked); report
  `docs/internal/qa/night-17dec.md`.
- Done when: every board item is either passed in automation, fixed, or left for the owner with a note saying why.
- Tests: each fix carries its own harness or unit check (listed in its PR).

### FC2. The ♾ feed's country with a kind chip (NIGHT2 board fc1, 17 Dec 2026; 🔨 Developer lane B)
- Why: with Popular or Comedy picked, every country gets the same list (Hindi comedy Shorts, "Wait for the end…");
  Popular + words gives the same off-topic list everywhere. Without a chip the country works, and the ▶ video chart
  (`/api/youtube/chart`) is right per country. `feedSearchParams` (`packages/shared/src/youtube-search.ts`) sends
  `order=viewCount` with `regionCode`; YouTube reads `regionCode` as "viewable in", so view order returns the world's
  most viewed.
- What: with a country picked, keep relevance order (as the no-chip search does) and let the chip choose the category;
  "Popular" with a country takes `relevanceLanguage` + a recent `publishedAfter` window instead of world view order.
  Check the quota cost stays the same (one `search.list` per refill).
- Done when: JP / TR / BR / DE each give their own Popular and Comedy Shorts (titles in the country's language), and
  Popular + "hay" + JP gives Japanese "hay" Shorts; the summary line is unchanged.
- Tests: unit (`feedSearchParams` for country + chip, country + words, world); a live check with the YouTube key
  (the local server has none: a deploy preview or the live site after merge).
- Owner's pick: none needed (the owner said "try it" on 17 Dec).

### GL5T. Upright tablet side games in the Queue / People place (owner, 17 Dec 2026, board decision gl5t; 🎮 Game Studio, lane A)
- Why: on an upright iPad the side games (Snack Bar, Five Frames, Window Garden) opened over the chat (messages only as
  toasts) and, on a small tablet, over Join voice. The owner picked "in the Queue / People place".
- What: `stage.ts` `homeBox` upright: the column beside the chat, under the tabs when readable, else from the Together
  card down over the tabs (hidden while covered); never the chat or Join voice.
- Done when: iPad 820 × 1180 and Android 768 × 1024 keep the chat, the message box and Join voice free with text ≥ 11 px.
  Test Lab `gameWindow.clear` (existing hook).
- Tests: harnesses `tablet` and `game-window-head`.

### NIGHT1. Overnight QA, fixes and proposals (owner, 15 Dec 2026; 🧭 Planner + 🔨 Developer + 🎨 Design + 🔎 Research)
- Why: the owner, before leaving for the night: run the board's hand tests non-stop with Claude in Chrome and anything
  else locally, fix the bugs, review the design with the design skills, propose structure changes with the coding
  skills, tidy the md files and line up the future ideas; decide everything, explain the decisions in the morning.
  Every PR with green CI merges and goes live (owner's pick, 15 Dec 2026).
- What: (1) the board's tests, newest group first, in the owner's Chrome (Alex) + the app's own browser (Sam), on the
  live site and on a local server with test powers; results in `docs/internal/qa/night-15dec.md`; (2) one PR per bug
  fix; (3) design findings `design/night-review-15dec.md`; (4) structure proposals `research/structure-review-15dec.md`
  as Proposed cards; (5) md tidy and the ideas list sorted against `ROADMAP.md`; (6) a morning report in
  `docs/internal/inbox/`. Not tonight: NAME6 (the owner asks people about the name first), anything with his accounts.
- Done when: the report lists every test run (pass / fail / can't-run-alone), every PR, every decision.
- Tests: each fix carries its own unit / harness test and Test Lab hook where it touches the room.


## Ready
Run order (18 Dec 2026, local sessions): NAME6 first (rename to Moviemigo; the owner buys the domain and submits to the store soon). Room JS is at its 148 kB
budget (44 bytes free), so the next room card moves code out first. YTQ1 and the store wait for the name.

### NAME6. Rename the product to "Screen Tonight" (owner, 15 Dec 2026; 🔨 Developer lane B + 🎨 Design)
- **18 Dec 2026: the name is Moviemigo, not Screen Tonight** (owner); everything below reads Moviemigo.
- Why: the owner closed the finalist vote (18 Dec 2026, after his own research in a cloud chat): "our name is Moviemigo
  now", change it everywhere (site, GitHub, docs) without asking. He buys `moviemigo.com` soon and submits to the Chrome
  Web Store.
- What: every user-facing "Seatlit" becomes "Moviemigo" (site texts EN + TR, page titles, extension `manifest`
  name and popup, `store/listing.mjs`, `web-store.md`, README + README.tr, privacy / terms with a dated "Changes"
  line in both languages, the YouTube audit pack, `scripts/check-name.mjs` rule); the logo wordmark (Design picks the
  lettering, the mascot stays); new store screenshots (`npm run store`). CLAUDE.md §1's "kept on purpose" list stays
  as it is. The domain move (`site.config.json`, `custom-domain.md`) only after the owner has bought the domain.
- Done when: `check-name.mjs` passes with the new name, the site and extension show Moviemigo in both languages,
  the Test Lab shows the name (`debugHooks` hook that lists the product name source), new store shots are in
  `store/`, and the owner has the step-by-step for the domain and the store submission.
- Tests: `npm run typecheck && npm test`, name / domain checks, first look at 1366 / phone (§9 2b).
- Owner's pick: name chosen (18 Dec 2026), "without asking me": the wordmark keeps D1's lettering with the new name.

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
- Flake (13 Dec, #999): `games-youtube` "in the room's fullscreen the table stays in the video's place" failed once, passed on its re-run. Fixed 18 Dec (a harness race: fullscreen asked for before the Sea Battle switch landed; `ci-flakes.md` "Fixes").

### EXT-SHADOW. The overlay in a closed shadow root (EXT-REVIEW P1, 2 Dec 2026; lane B)
- Why: ad blockers' hide rules and page CSS can hide or bend the overlay iframe; a custom element in a closed shadow
  root with no inline style is out of their reach. No visible change.
- Done when: the overlay lives in a closed shadow root; the guard and `hostile.mjs` still pass; a harness page with a
  cosmetic-filter-like hide rule keeps the overlay visible.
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
