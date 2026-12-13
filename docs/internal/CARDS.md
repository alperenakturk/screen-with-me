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
Run order (12 Dec 2026): one lane A session: SNACK-CI (it unblocks CI) → CAM-TABS. Room JS is at its 148 kB budget, so a room card moves code out
first. Both 7 Dec owner's questions answered: keep as is (`STATUS.md`).
YTQ1 and the store wait for the name.

### SNACK-CI. Snack Bar's busy view fits its snug window on CI (lane A report, 12 Dec 2026; lane A, Game Studio's files by the Planner's leave)
- Why: the `games` job fails on some days only, on `main` too (cdb93a8 passed on 7, 8 and 11 Dec and failed on 9, 10
  and 12 Dec): `laptop/tr/snackBusy` measures `.htp-open` 23×23 and `.sb-mode` 23 px high. The fixed 28 px button
  shrinks, so `refit` scales the whole busy Snack Bar to ≈ 0.83: the Turkish busy layout overflows the 300×418 snug
  window on CI's runner. It does not happen locally with the CI fonts. It blocks every PR (CAM-TABS #997).
- What: the games job uploads the sweep's shots for that pass (`SHOTS=` + upload-artifact) so CI's busy view can be
  seen; find the element that overflows (likely a Turkish line that wraps taller, maybe one that changes with the
  date or random guests); make the busy snug layout fit without scaling (no 24 px floor raised to hide it).
- Done when: the games job is green three runs in a row on different days' data (or with the date / random lines
  pinned in the sweep); Test Lab hook `snack.fit` reports the scale (1 at the snug size); no look change at other sizes.
- Tests: games-sweep in CI, the Snack Bar harnesses; QA1 first look of Snack Bar snug / busy in EN and TR.
- Owner's pick: none needed.

### CAM-TABS. The call window opens on every tab switch, like Meet; one switch in ⋯ turns it off (owner, 12 Dec 2026; lane A)
- Why: since CAM14 a ✕ on the call window (the cameras over other tabs, `ui/cam-pip.ts`) is remembered per room
  (`callPipOff:<room>`), so the cameras stop showing on other tabs until "↻ Show cameras on other tabs" in ⋯; the owner
  wants the opposite default, like Meet: always shown, and a person who doesn't want it turns it off in ⋯.
- What: (1) a ✕ closes the window for now only: the next time I leave the room tab while in voice it opens again; no
  per-room memory (old `callPipOff:*` keys are ignored and removed). (2) The camera ⋯ menu always offers one toggle,
  "Show cameras on other tabs" (✓ when on), the same setting as Settings → Sound & camera → "Open the call window when
  I switch tabs" (`opt:callPip`, default on, `swm-callpip`): one switch, two places. Off = no automatic window; a
  pop-out by hand still works. (3) Unchanged: CAM-FILM (the film tab's overlay shows the cameras, so the room tab closes
  Chrome's automatic window there), the silent keeper (`keepRoute`) only while armed, voice in the room tab.
- Done when: ✕ then another tab switch opens the window again; the ⋯ toggle and the settings switch stay in step both
  ways and survive a reload; Test Lab `cam.call` reports the setting and no `off` memory (a `toggle` action); harness
  `cam-call` part 6 rewritten for the new rule; reference "Card CAM14" paragraph updated; texts in EN + TR; room JS
  within its 148 kB budget (removing the memory code should pay for the menu item); QA1 first look of the ⋯ menu.
- Tests: harness `cam-call`, typecheck, unit; owner's hand test (Chrome: in voice, switch tabs → window; ✕; switch
  again → window again; ⋯ → off → switch → no window).
- Owner's pick: none needed (owner, 12 Dec 2026, chat).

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
