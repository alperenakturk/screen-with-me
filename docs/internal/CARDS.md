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

### CAM7. Camera never below 480×360; a weak-link notice (owner, 23 Nov 2026; Camera / lane A)
- Why: the owner wants a friend's camera clear, never a tiny blurry box (VC2's ladder went down to 427×320).
- What: the per-friend quality ladder keeps a 480×360 floor at every step (only frame rate and bitrate fall, min 12
  fps); a link that cannot carry the floor pauses that copy (the friend freezes on the last frame, never under 360p);
  a small "📶 Your connection is weak" chip on my tile and "📶 weak connection" on a friend's (EN + TR).
- Done when: unit tests + cam-quality harness (2 / 4 / 6 / 8 people, no copy under 480×360, the chip on the right
  tile); Test Lab hook `cam.weak`; reference + changelog; live.
- State: PR #694 merged 23 Nov; waiting for the deploy + live e2e. Chip wording (a) kept (Planner's call).
- Owner's pick: "never below 360p" (owner, 23 Nov 2026).

### AP1. A blocked autoplay starts muted, in sync, with "🔊 Tap for sound" (owner, 23 Nov 2026; lane B)
- Why: "Your browser didn't let the video start by itself" shows too often (owner: "why doesn't it start by itself,
  does he really have to press?"). Browsers block autoplay with sound until the person has used the page.
- What: measure when it appears (fresh invite, reload, joining a playing room; YouTube, Vimeo, Twitch, file / HLS);
  count every gesture we already get (name / avatar step, Join, any click or key) as the unlock; if sound is still
  refused, start the video muted in step with the room and show a small "🔊 Tap for sound" pill (TR "🔊 Ses için
  dokun"); one click unmutes; the old card only when even muted play is refused. Never unmute without a gesture;
  never change other people's playback.
- Done when: a harness with `--autoplay-policy=document-user-activation-required` joins a playing room by invite: the
  video plays muted in sync with the pill; one click gives sound, still in sync; a `sync-engine.test.ts` scenario if
  `command()` paths change; Test Lab hook `autoplay.block`; reference + changelog; live.

### NAME3. Research: deep check of the three name finalists (owner, 23 Nov 2026; Research)
- Why: Sidelit is out (sidelit.com is an adult-flagged photographer's site, sidelit.app is another company's app;
  `research/domain-name.md`, `research/name-2.md`); the owner picks from Seatlit, Sofalight and Lumisofa after a
  complete check, so he does not have to do the trademark search himself.
- What: for each name: domains (.com .app .tv .io .co), trademarks (USPTO, EUIPO / TMview, WIPO, TÜRKPATENT; classes 9,
  38, 41, 42), existing products and handles, bad meanings in seven languages and filter flags, pronunciation; the
  50-point score of `name-2.md`; a recommendation.
- Done when: `docs/internal/research/name-3.md` merged; the Planner asks the owner in its chat (options, one
  recommended); the domain is bought the day he picks.
- Owner's pick: pending (asked again at every reply until answered).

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
## Done

Every finished card: `docs/internal/archive/cards-done.md` (and the release notes in `CHANGELOG.md`).
