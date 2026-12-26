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

### HOST2. Host mode covers the next video (owner, 25 Dec 2026; 🔨 Developer lane A)
- Do: with "Only the host controls playback" on, "next" is the host's, like play, pause, seek and "previous". A video that ends moves the room on
  whoever's player says so first. The Shorts bar tells a guest why; "▶ Play next" (auto next off) comes up on the host's screen only.
- Done when: it works as above on the site and with a film in the extension (no new extension version needed); the phone app's buttons follow once
  #1111 and its Shorts are in main.
- Tests: e2e `modes`, `embed.test.ts`, harness `shorts-slide` (host mode) and `qa6` (2). Test Lab: `shorts.slide`, `endcard.show` (unchanged).

### PARTY1. Party lights for the room (owner, 25 Dec 2026; 🔨 Developer lane A)
- Why: the owner asked for new "modes" with a night-party feel, stylish and sweet, never cluttered.
- Do: anybody switches the room's party lights on or off (`RoomSettings.party`, message `party`); everybody sees soft coloured light drift behind
  the room's panels, never over a video, a face or a text. Switch: ⋯ More on a computer and tablet, the 😀 sheet on a phone; Settings → My
  screen "Party lights" switches them off for me only.
- Done when: it works as above, calm (no flashing, still with reduced motion), off again when everybody has left; Test Lab `party.lights`.
- Tests: `protocol.test.ts`, e2e `modes` + `idle`, harness `party`, contrast page `party` (all themes).
- Owner's pick: none needed. The phone app draws the same field in its own card.

### APP1. A real phone and tablet app: research, design direction, first designs (owner, 23 Dec 2026; 🔎 Research + 🎨 Design)
- Why: the owner wants a real app for the App Store and Google Play ("not the web in an app version"), phone and tablet, Shorts full
  screen like Reels; hoped for during his mid-year break. It comes before 1.0 now, next to the store work.
- What: (1) positions with evidence: `research/mobile-app.md` + its folder; (2) his answers to the open questions there (§13); (3) the design
  direction (`design/mobile-app.md` §8), then first designs of the main screens on phone and tablet; (4) the one-week proof on real
  phones (throwaway); (5) a design document he approves. Product code (`apps/mobile`) gets its own cards after that.
- Done when: his answers are written in §13, the direction is picked, the designs are approved, the proof's pass / fail list is filled in.
- Tests: the proof's four device tests (§12); the app's own test hooks come with the first product card.
- State (23 Dec 2026): (1), (2), (3) done, the direction approved and all main screens drawn (`design/mobile-app.md` §9-§10); (4) runs in its own session: the test app is built and rehearsed on an emulator, the owner's phones are still to be connected (`research/mobile-app/device-test.md`); (5) is written and checked by two fresh readers, `design/mobile-app-spec.md`: **approved by the owner on 23 Dec 2026**. Its steps 0-2 need no phone result; each step gets a card when it starts (APP2 = step 0).
- Owner's pick: §13 and `design/mobile-app.md` §9-§10. Unanswered questions stay open.

### APP5. Ideas and a page of choices for the phone app (owner, 24 Dec 2026; 🔎 Research + 🎨 Design)
- Why: the owner asked for ideas out of the study of other products, the sensible ones judged, and working demos "from sound to
  design to features" that ask him questions, on one page he picks from.
- Do: judged ideas in `research/mobile-app/app-ideas.md`; the page in `design/mobile-app/choices/` (its `README.md`), published as a
  private Artifact; the open questions of the app and games sessions on the same page.
- Done when: the page works on a phone and a computer, his answers are read from it and written into `STATUS.md` and
  `mobile-app.md` §9; each chosen idea has a card. Nothing is built from an unanswered question. No Test Lab hook (no product code).
- State (24 Dec 2026): the page is ready (29 questions, #1082, #1084, #1086); it waits for his answers.

### APP3. The room: step 1 of the phone app (owner, 23 Dec 2026; 🔨 Developer, own session)
- Why: the first step a person can use: open or join a room and watch YouTube together on phone and tablet.
- What: spec `design/mobile-app-spec.md` §12 step 1; first a plan `design/mobile-app-plan-1.md`. Small server and site additions ("away", faces in `/info`,
  §7): the owner is told before they are touched.
- Done when: two phones and a browser watch together for 30 minutes; locking the phone and coming back works, and a host who locks the phone is still host.
- Tests: unit tests, the app against a real local server, a run on the emulator with a browser; the app's diagnostics page takes the place of the Test Lab hook.
- State (24 Dec 2026): part A live (#1079). Part B: the engine (#1080) and the room's screens, "Share" on Android included. 30 minutes together held on 24 Dec with one phone (emulator), a browser and two test users (`architecture/mobile.md`). **Missing for "done":** the same with two real phones; an iPhone and YouTube's own Share button were never tried; "Facts over the room" was never seen on a screen. No file for anybody yet (step 2).
- Owner's pick: none open for this step.

### APP6. Safety: step 2 of the phone app (owner, 24 Dec 2026; 🔨 Developer, own session)
- Why: before anybody outside gets the app, a person must be able to block, report and remove somebody and to delete their data.
- What: spec `design/mobile-app-spec.md` §12 step 2, plan `design/mobile-app-plan-2.md`: people menu, block, report, private message; host tools and the door; the plain
  settings page; delete my data. No server change. Not approved: a file for anybody, any account, store or purchase.
- Done when: the "before the first external tester" list of `research/mobile-app/security.md` is ticked with evidence, except the app's id and keys (owner).
- Tests: unit tests, `npm run room` against a real server, the emulator, pictures looked at by a fresh reviewer (the diagnostics page instead of a Test Lab hook).
- State (24 Dec 2026): all of it built and tried on an Android emulator. **Missing for "done":** the app's id and keys (owner), a look into the file with MobSF (a download, owner's yes), a real phone, an iPhone.
- Owner's pick: none open for this step.

### APP8. The app's design pass and the ticket after an evening (owner, 25 Dec 2026; 🎨 Design + 🔨 Developer, main session)
- Why: the owner wants the app to look beautiful, with a style of its own and as sweet as the site: no tiny menus, nothing squeezed together, nothing that bursts when a feature is added.
- What: seats for up to five that everybody keeps; a dock with words; games inside "Add"; ideas to start from; a tray of large reactions for the room and for a line of the chat; questions on our own card; a ticket after an
  evening together (his pick of 23 Dec); the first screen and the room on 360-point phones, tablets, in Turkish and with large text; the site's party lights (PARTY1). No server change of its own.
- Done when: the screens are looked at on a small phone, a phone and a tablet in both languages, a fresh reviewer has seen the pictures, and his page of choices has not been answered for him.
- Tests: `layout/room-layout.test.ts`, `layout/tray.test.ts`, `core/evenings.test.ts`, `evening-words.test.ts`, `room/people.test.ts`, `ui/ask.test.ts`, `core/glow.test.ts`; Diagnostics "Write three tickets" instead of a Test Lab hook.
- State (25 Dec 2026): a fresh reviewer saw ten pictures; of twelve findings seven are fixed. Left as they are: the settings in the phone's own light look (design), no headings over tickets and rooms, "Send a ticket" (his ticket
  idea), "Shorts / Videos / Paste a link" in Add (goes with card APP7).
- Open: sharing the ticket as a picture (a native part), how smooth the party lights are on a real phone, an iPhone.

### APP9. Pinned moments in the phone app (owner, 25 Dec 2026: "add on top of what the site has"; 🔨 Developer, main session)
- Why: the site lets people pin a moment and go back to it; the app showed nothing of it.
- What: the server's pins in "On now" at the top of the queue, a line in the chat for a new one, a tap takes everybody there. No new button in the room, no server change.
- Done when: pins of the site and of the app are seen on both sides and a tap jumps for everybody.
- Tests: `core/room-store.test.ts`, `room/words.test.ts`; tried on the emulator with two friends on a local server (instead of a Test Lab hook).
- Open: a note to one's own pin.

### APP10. Film time in the phone app (owner, 25 Dec 2026: "add on top of what the site has"; 🔨 Developer, main session)
- Why: a film time set on the site was invisible in the app, and the app could not set one.
- What: a page behind "About this room", the notice under the video with what is left, a ticket that says the time. No new button in the room, no server change.
- Done when: a time set in the app starts the video for everybody, and one set on the site shows in the app.
- Tests: `core/film-time.test.ts`, `room/film-words.test.ts`, `room/notice.test.ts`, `core/room-store.test.ts`; tried on the emulator with two friends on a local server (instead of a Test Lab hook).
- Open: the first screen and an invitation's ticket could say the time too (`/info` would have to carry `startsAt`, never behind a door); a reminder by the phone itself (needs notifications, a decision of the owner).

### APP7. Shorts: step 4 of the phone app (owner, 23 Dec 2026; 🔨 Developer, own session)
- Why: the owner wants Shorts one swipe after the other, together with friends. By the approved order they come before voice while no real phone is connected.
- What: `design/mobile-app-plan-4.md`: full width, the strip with swipe and "Next", the smaller view with the chat, topics that keep new Shorts coming, a faster start. Only `apps/mobile`; no server or site change.
- Done when: twenty Shorts in a row with three people without losing each other; pictures of all sizes looked at by a fresh reviewer.
- Tests: unit tests of player, turning, feed and layout; `npm run room` with a real server; the run of twenty on the emulator (instead of a Test Lab hook: the app's diagnostics page).
- State (25 Dec 2026): built and tried on an Android emulator. Twenty moves in a row by three people: every one moved the room by exactly one Short; a new Short's first picture after 0.5 s in the middle (2 to 3.5 s before); whoever swipes on every 6 s still waits 2 to 3 s for most. On the busy computer the phone was more than a second off in 6 of 20 for a while (worst 1.95 s); a quieter run of nine stayed under 0.7 s.
- Missing for "done": a real phone (feel of the swipe, vibration, heat), an iPhone. Faces that talk and the faces' setting come with voice (step 3).
- Seen on the way, not changed here: the site's player (`apps/web/src/players/youtube.ts`) knows only YouTube's word "ended", so a Short in the look that never ends may start again there too; not checked.

### APP4. The table games in the phone and tablet app (owner, 24 Dec 2026; 🎮 Game Studio, own session)
- Why: the owner wants our games inside the app, as screens made for a phone and a tablet, with solutions of their own instead of the site's page.
- What: `design/mobile-app-games.md`: a shared base (connection, layout, touch, hall, ticket above the chat), then Draw & Guess, Quiz, tic-tac-toe, Four in a Row, reversi,
  draughts, chess, backgammon, playing against Stub; Five Frames Duel and Sea Battle after that. Last Heart, Snack Bar and Window Garden stay out until he decides. No server change.
- Done when: each finished game is played by two fake users against a real server through the app's screens; the room can open, join and leave a table; pictures of three sizes looked at by a fresh reviewer.
- Tests: unit tests of every store, touch rule and rectangle; `npm run room` plays each game against a local server (instead of a Test Lab hook: the server is the site's, so the site in a browser is the second player).
- State (24 Dec 2026): the hall, six boards, Draw & Guess, Quiz, Five Frames Duel and Sea Battle are built and played by two phones on a real server; the room shows an open table and goes to it and back; open: the button that opens the hall (owner's question), haptics, a real phone. Step by step: the design page, §8.
- Owner's pick: the questions of the design page, §9.

### NIGHT2. The whole board in one night: test → fix → test (owner, 17 Dec 2026; 🧭 Planner + 🔨 Developer)
- Why: the owner, 16 Dec night: "test and fix until 08:30, finish every board item", with every device the PC can
  give (Android APKs / emulator, Chrome, other browsers installed locally, the extension in a test browser).
- What: every board item tried in five lanes; one PR per fix; the board marked (🤖 notes, decisions asked); report
  `docs/internal/qa/night-17dec.md`.
- Done when: every board item is either passed in automation, fixed, or left for the owner with a note saying why.
- Tests: each fix carries its own harness or unit check (listed in its PR).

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
### SYNC5. Somebody joining a paused room must not start the video (found 26 Dec 2026; 🔨 Developer lane A; owner's go pending)
- Why: with the real YouTube, a person who opens a paused room sometimes starts the video for everybody, without pressing anything. Seen in all
  three logged joins and in several more, on an untouched line and with loading slowed by 0.7 and 1.5 s; the code before SYNC4 does it too.
- Cause, as far as the log shows: the engine seeks the new player to the room's place; YouTube starts a video that has never played when it is
  told to seek; its "playing" comes 1.3 to 2 s later, after the engine's one second for its own commands, and is taken for a person's press.
- Do: a play that nobody pressed, from a player that has only been put in place, is ours: pause it again, tell nobody. SYNC3's `pressed` and SYNC4's
  `requestPlay` already tell a person's press apart.
- Done when: twenty joins into a paused room, real YouTube and the stand-in with slow loading, never start it; a press on YouTube's own button right
  after joining still does.
- Tests: scenarios in `sync-engine.test.ts` (first red), two browsers with `fake-youtube.cjs` `{ bufferMs: 1500, aheadS: 20 }`, two with the real YouTube.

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
