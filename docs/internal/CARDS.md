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

(see `STATUS.md` "Task queue")

## Ready
### KB1. Every shortcut works without clicking first; one clear priority (owner, 22 Nov 2026; lane A)
- Why: today a key often needs a click on the player or the game first (focus is inside the YouTube iframe or
  nowhere useful); the owner wants keys to "just work" wherever they make sense.
- What: one key router for the room. Priority: typing in a text box > the open game (in the video's place or a free
  frame, the game gets every key it uses, e.g. Five Frames' letters, T, Enter, without a click on it) > the room's
  keys (Space = play / pause the video everywhere, also in the Shorts view and with a side game open; ← / → seek 5 s;
  ↑ / ↓ next / previous Short; T cinema mode; M mute in voice …). Focus never stays trapped in the YouTube iframe
  (after a click on the player, focus comes back to the page so keys keep working); no frame "selection" ring just
  to enable keys. A small "Keyboard shortcuts" list in help / `?` shows the table. Computer first; phones unchanged.
- Done when: a harness presses each key with focus in each place (body, YouTube iframe after a click, game frame,
  chat box) and checks the right action; Test Lab hook `keys.map` prints the active table; reference section; first
  look; owner's hand test.

### VS1. A video starts fast; never a silent black screen (owner, 22 Nov 2026; lane B)
- Why: opening a video sometimes shows black for ~8 s or needs a reload, even alone in the room; Watch2Gether
  starts at once.
- What: measure every step from link to first frame (`?measure=1`, server round trips, the everyone-ready wait, the
  YouTube iframe load, `command()` retries) alone and with 2 people; find why the black screen happens; start the
  video for whoever is ready (alone = at once) and show a clear "Loading video…" / "Waiting for Alex…" state, never a
  silent black; a stuck load retries by itself before asking for a reload.
- Done when: alone a YouTube video shows its first frame within ~2 s on the fake player harness and on live (timed);
  a `sync-engine.test.ts` scenario for the fix; Test Lab hook `video.startTiming`; the cause written in reference.

### SHW1. Shorts move like Reels: wheel, swipe and keys with a smooth slide (owner, 22 Nov 2026; lane B, after VS1)
- Why: the owner wants Shorts to scroll like Reels on a computer: the mouse wheel moves to the next one, and the
  move slides (the old one goes up while the new one comes in).
- What: in the Shorts view the wheel / trackpad moves one Short per gesture (debounced), with a slide animation
  (off with reduce motion); the same slide for ↑ / ↓ (keys come from KB1's router) and phone swipes; everyone in the
  room still moves together.
- Done when: harness: one wheel gesture = one move for both people; Test Lab hook `shorts.slide`; first look.

### CAM4. Camera window done properly, studied from Meet, Zoom and Discord (owner, 22 Nov 2026; a fresh session)
- Why: in the framed camera window most of the frame is background, not the camera (the owner sees ~5–10 % video);
  he wants it as good as the big call apps, on a computer first.
- What: research first (`docs/internal/research/camera-ui.md`: Meet, Zoom, Discord, Teams, FaceTime web: tile
  layouts, resize, pin, hide self, spotlight, minimise); then the camera fills ~95 % of its window, tiles reflow as
  the window is resized from all four sides and corners, pin a person, hide my own tile, a compact strip mode. Phone
  and tablet: keep it simple (only what is needed, nothing broken). Anything that would make the picture worse goes
  to the owner as a question instead.
- Owner's pick (22 Nov 2026): crop a little (never more than a quarter, face kept top-middle; window snaps to the cameras).
- Done when: research file; 1366 / 1920 shots with 1–6 cameras show ≥ 90 % camera area; resize harness; Test Lab hook
  `cam.layout`; first look; owner's hand test with friends.

### UI5. The room's video sits centred: a small empty band at the bottom (owner's friend, 22 Nov 2026; lane A, after KB1)
- Why: on a computer the video frame sits high; the friend wants it lower. The footer (privacy, terms…) stays gone.
- What: the room layout ends a little above the window's bottom: a plain empty band (no footer, no chat, no panel
  reaching into it), so the video frame reads as centred; the chat column ends at the same line. Computer only.
- Owner's pick (22 Nov 2026): A, a small band (~35 px at 1366, ~48 px at 1920).
- Done when: shots at 1366 and 1920 (before / after) to the Planner for the owner's pick; first look.

### NEON2. A new Neon theme: cyberpunk, bright, not dark-and-gridded (owner, 22 Nov 2026; Design, then lane A)
- Why: the owner dislikes today's Neon (dark, grid-like, odd mood, worst on the home screen) and Stub's Neon
  headphones do not sit on his head.
- What: Design makes 2–3 options of a cyberpunk neon look (colours, glow, home screen + room), and refits Stub's
  headphones; the owner picks in the Planner's chat; then a developer builds it (`themes.ts`, theme art scripts).
- Owner's pick (22 Nov 2026): A · Night City + the headphone refit (spec `docs/internal/design/neon2.md`).
- Done when: the pick is live; contrast rules (§7 Accessibility) hold; first look.

### NX1. Watching a film site without the extension (owner, 22 Nov 2026; Research, then lane A)
- Why: Watch2Gether lets people paste a film site link without an extension (it opens the site in a separate window
  and keeps its own room below); many people won't install an extension.
- What: research how Watch2Gether (and SyncUp, Teleparty, Kosmi) do it, what sync is possible without the extension
  (a page cannot read or control another site's video: manual "3-2-1 start together", room chat, voice), new tab vs
  new window and why; then a proposal: "Open the film in a window" + a simple sync remote for people without the
  extension, while extension users keep today's overlay.
- Owner's pick (22 Nov 2026): A, a film window + hand remote (Ready, 3-2-1, Pause everyone) + the always-on-top remote (built as NX2).
- Done when: `docs/internal/research/no-extension-films.md` + a build card the Planner sends to the owner.

### SRC3. Every source we can play without the extension (owner, 22 Nov 2026; Research, then lane B)
- Why: the owner wants YouTube Music, Spotify, Dailymotion, Vimeo, SoundCloud, Twitch and any other source that can
  work, added now.
- What: refresh `research/more-players.md` + `no-extension-sources.md` (what works today, what each needs: a key, a
  login per listener, our own domain); then build in order of value: Vimeo (needs `VIMEO_TOKEN`), Dailymotion (DM1,
  needs the Player ID), SoundCloud, HLS / audio files, Twitch (after the domain), YouTube Music links (already playlists:
  check albums / songs); Spotify only if full tracks work (research said previews only).
- Owner's pick (22 Nov 2026): "add everything that can work"; picker: keep 12 tiles, 🔗 tile "Video, music or live link", 📻 Radio in place of "Dailymotion · Coming" until DM1. Spotify / Apple Music: the owner is still deciding. "JartJurt": dropped.
- Done when: the research table to the Planner; each source as its own PR with a fake-player harness.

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
- Owner's pick: "Hemen gönder" (Planner chat, 21 Nov 2026).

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
  4. Meanwhile the code stays quota-light (SH2 rules: cheap calls first, cache searches, no search per video).
- Done when: the audit pack is in `docs/internal/youtube-audit/`, every self-check item passes, and the owner has
  submitted. Later: the granted quota is recorded in `costs.md`.
- Tests: the self-check list ticked with shots; QUOTA3 counters show daily use.
- Owner's pick: "important and urgent" (Planner chat, 15 Nov 2026).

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

## Proposed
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

## Done

Every finished card: `docs/internal/archive/cards-done.md` (and the release notes in `CHANGELOG.md`).
