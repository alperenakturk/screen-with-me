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

### STORE5. Refresh the YouTube audit pack and the store package for everything since 1 Dec (owner, 6 Dec 2026; lane B docs)
- Why: the owner wants both submissions ready the day the name is picked. Since the last runs (STORE4 1 Dec, YTQ1 pack
  15–21 Nov) the product changed: song lists matched on YouTube (MUS3: a new API use, a 30-day match cache, a per-room
  cap), the screenshot reader (MUS5: CSP `'wasm-unsafe-eval'`, a third-party library), the music-link card (MUS2), the
  extension fixes (EXT-FIX2, EXT-REVIEW, EXT-FS), CAM14, CHAT1, LAB2, the privacy / terms changes of 1 and 6 Dec.
- Done when: `docs/internal/youtube-audit/` (`self-check.md`, `form-answers.md`, `quota.md`, `screencast.md`) and
  `docs/internal/store-checklist.md` + `web-store.md` are re-run against today's `main`, true and complete: every new
  YouTube API use described, the match cache checked against YouTube's data-storage rules (fix the code via a card if it
  breaks them), the quota arithmetic redone with song matching, permission and data-use answers re-checked, new store
  screenshots planned; every name / domain spot is one placeholder filled on the day; a one-page "day of the name"
  order (owner steps marked 👤) at the top of the audit README; `node scripts/check-yt-audit.mjs` and
  `node scripts/store-listing.mjs --check` green on the live site.
- Tests: the two scripts; docs CI.
- Owner's pick: none needed now (submission waits for the name and domain).


## Ready
Run order (owner, 6 Dec 2026): session 1 = MUS3 (queue, protocol, server); session 2 = MUS5 then MUS2 (add box, lazy
OCR chunk, link card). MUS5's screenshot box only puts its lines into the add box; MUS3 owns turning pasted lines into
songs. MUS4 dropped (Deezer's terms).

### MUS3. Paste a song list, the room finds each song on YouTube (Research MUS1, 6 Dec 2026; lane A + server)
- Why: the owner's wish ("a flow with a friend instead of adding songs one by one") for any service, without
  touching Spotify's API.
- What: a pasted text of ≥ 2 lines that look like songs ("Artist – Title", "Title by Artist", numbered) becomes a
  queue of "songs to find" (text items, ≤ 50, `cleanText`). The server matches the **next** song only (search.list
  with the Music category, prefer " - Topic" / the artist's channel, length check when known), caches the match by
  normalised text for 30 days (Cache API first), and counts it in the quota counters (Y3). Per-room cap (e.g. 40
  matches a day) and the per-address limit; when the quota or cap is used up, the song stays as text with "find
  later". The playing song shows "matched: <video title>" and a "wrong song?" button (next result from the cached
  page). Protocol: an optional new queue item field, no version bump. Privacy: the song names are sent to YouTube's
  search like a typed search (check `privacy.html` covers it).
- Done when: a 10-song list plays through with one search per song at most and zero for cached songs; the cap and
  quota states show plainly; Test Lab hook `music-list-paste` (fake search answers on `SWM_LAB_SERVER`) and scenario
  "list of 10, two wrong matches fixed"; works on computer and phone.
- Tests: unit (parser, normaliser), `sync-engine.test.ts` unchanged, a server e2e with a fake YouTube, the quota
  counter test.
- Owner's pick: owner 6 Dec 2026: before 1.0 (link or picture → the queue fills by itself). Start with the per-room cap; YTQ1 raises it later.

### MUS5. A screenshot of a playlist becomes a song list (Research MUS1, 6 Dec 2026; lane A)
- Why: covers Spotify, Apple Music and any app without touching their APIs; the owner's "AI" idea, done with OCR on
  the device.
- What: "📷 From a screenshot" in the add box opens a picture; Tesseract.js (Apache-2.0, self-hosted, a lazy chunk,
  EN + TR data) reads it in the browser; the lines go into an editable box; "Add" sends them to MUS3. The image never
  leaves the device. CSP: `'wasm-unsafe-eval'` for the room only (security review line), no new hosts;
  `third-party-notices.txt` line; size budget unchanged (lazy).
- Done when: a sample Spotify / Apple Music / YouTube Music screenshot (EN and TR UI) gives ≥ 90 % correct lines on
  a laptop; phone works or says "use a computer"; Test Lab hook `ocr-list` runs a bundled sample image.
- Tests: a harness with sample images, the size budget, the CSP check.
- Owner's pick: owner 6 Dec 2026: before 1.0. This is the Spotify / Apple Music / Deezer route (their lists can't be read from a link).

### MUS2. A music-service playlist link explains what to do (Research MUS1, 6 Dec 2026; lane A)
- Why: today a pasted Spotify / Apple Music / Deezer / Tidal playlist link is a dead end. We can't read those lists
  (MUS1: Spotify's 2026 API rules; scraping is forbidden), but YouTube Music playlists already play (CR2).
- What: `media.ts` recognises `open.spotify.com/playlist|album/…`, `music.apple.com/…/playlist|album/…`,
  `deezer.com/…/playlist|album/…`, `link.deezer.com/…`, `tidal.com/…/playlist|album/…` as `musicList` (no new
  player kind). The add box and a chat link show one short card: "Seatlit can't open <service> lists from a link.
  Add a screenshot of the list, paste the song names, or paste a YouTube Music link." with a "📷 From a screenshot"
  button that opens MUS5 (owner, 6 Dec 2026) (EN + TR texts). No API call, no key. Optional: the
  list's name and picture via Spotify oEmbed through the Worker (cached) — only if `connect-src` / `img-src` changes
  are accepted (`i.scdn.co`); default off.
- Done when: each service's link shows the card in the add box and in chat (computer + phone); YouTube Music links
  still queue as before; Test Lab hook `music-list-link` pastes each service's sample link and checks the card;
  `media.test.ts` cases for every link form.
- Tests: unit (link forms), the add-box harness, `check-texts.mjs`.
- Owner's pick: owner 6 Dec 2026: before 1.0, after MUS5; Deezer links too (MUS4 dropped); the card offers "📷 From a screenshot" (MUS5) and "paste the song names" (MUS3).

### GL11. Snack Bar text under 13 px at 1366 breaks the games CI job (lane A2 report, 6 Dec 2026; Game Studio)
- Why: the CI `games` job fails on clean `main` ("Games sweep" → laptop/en/snack: `.sb-pill.sb-state` 12.7 px,
  `.sb-level` 12.8 px, `.sb-tag-long` 12.7 px in a 300×418 window), so every code PR that runs it is red (MUS3, MUS5).
- Done when: the sweep passes at every size and language without lowering the 13 px floor or skipping the check; the
  cause is named (likely GL9's snug-window scaling); the Snack Bar Test Lab hook still opens the snug window.
- Tests: `scripts/harness/games-sweep/run.cjs` (all sizes), the games job green on the PR and on `main`.
- Owner's pick: none needed (a broken check).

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
