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

### QA6. File-video end card gone and ghost pauses, SoundCloud echo, resume at the end (local hand tests round 6, 1 Dec 2026; lane A)
- Why: (1) a file video played to its natural end shows no "Video ended" card (queue empty, autoplay on) and the chat
  gets a pause nobody pressed ("X paused"), on computer and phone, 3 of 3 times; likely a regression of QA5's lazy
  end card (`ui/end-card.ts`) or its end handling (shots `docs/internal/design/games/qa-30nov/r6-file-end-*.jpg`);
  (2) SoundCloud still logs seeks and pauses nobody made ("Alperen 0:20 anına sardı", "durdurdu / oynattı") right
  after a track opens or changes, so QA5's late-seek window is not enough (shot `r6-soundcloud-ghost-pause-seek-1920.jpg`);
  (3) a saved room resumes a finished film at its very end (1:31:45 of 1:31:44), so it opens on the last frame and the
  host gets "rate it together?" at once: resume from the start when the saved spot is within the last minute;
  (4) two tabs of the same person count twice ("liked it most" lists Alperen twice, home says "3 inside" for 2
  people): count people, not connections (`personOf` like VC5); (5) the private-message placeholder keeps a friend's
  old name after a rename.
- Done when: each fixed with a harness or e2e step and a Test Lab hook; sync-engine scenarios for (1) and (2) if they
  are echoes; first look.
- Tests: harness for (1)–(5); owner's hand tests ec1, qa5 step 4.
- Owner's pick: none needed.

### FR3. Film rating results card, design A "verdict tiles" (owner pick, 1 Dec 2026; lane A, after QA6)
- Why: the owner found the results card cluttered; he picked direction A in `docs/internal/design/fr3-rating-card.md`
  (shots `docs/internal/design/fr3/shots/a-*`).
- Done when: the card matches A at 1366 / 1920 / phone with 2, 4 and 8 people, EN + TR, every theme, no scrolling,
  long names with "…"; the histogram and duplicate chips gone; the "🟰 Same score for everyone" case; build notes in
  the design doc followed (`guessVerdict` "same", `.fr-same`, an 8-people long-name Test Lab scenario); first look.
- Tests: film-rate harness and unit tests updated; owner's hand test.
- Owner's pick: A (1 Dec 2026).

### STORE4. Chrome Web Store package ready, old material removed (owner, 1 Dec 2026; lane B; owner submits)
- Why: the owner wants the extension ready to submit. STORE2's listing, screenshots and permission notes predate the
  tab model, CAM12's call window and the 30 Nov fixes.
- Done when: `docs/internal/web-store.md` and `docs/internal/store-checklist.md` rewritten for today's extension (EN
  + TR listing, short and long description, category, permission justifications per permission, single purpose, data
  use answers that match `privacy.html` after LEGAL2); new screenshots (1280×800) and promo tiles from `store/src/`
  with the current room, film tab and call window; `npm run store` builds the zip from the live version; manifest
  reviewed (least permissions, no remote code, host permissions justified); old in-place / Alt / window-mode wording
  removed from the store files and `apps/web/public/extension.html`; a step-by-step Turkish submission list for the
  owner sent to the Planner. The product name sits in one place so a rename (NAME pick pending) is a one-line change.
- Tests: `npm run store`, the extension harness, `check-name.mjs`, the store checklist; owner submits.
- Owner's pick: none needed (submission is the owner's).

### LEGAL2. Privacy, terms and KVKK / GDPR refresh before the store (owner, 1 Dec 2026; Security role writes, lane B builds)
- Why: many features changed since the last legal pass (film tab, call window, film rating with names, saved rooms
  30 days, chat 1000 messages, camera mirror, voice healing, Test Lab trail); the store review reads the privacy page.
- Done when: a KVKK / GDPR review (the `kvkk-gdpr-denetim` skill from alperenakturk/my-awesome-list) of what the
  code really collects, stores, sends and keeps, written to `docs/internal/security-review-legal-2.md`; `privacy.html`
  and `terms.html` updated in both languages with a dated "Changes" line, matching the code; `SECURITY.md` and
  `third-party-notices.txt` checked; the help harness passes (both languages match).
- Tests: help / privacy harnesses; owner reads the pages (and a lawyer before the store).
- Owner's pick: none needed.

### SEC8. Security review 8 and a full bug sweep (owner, 1 Dec 2026; Security, read-only)
- Why: a lot shipped on 28–30 Nov (host ownership, extension guard, call window, voice healing, lazy chunks). The owner
  asked for a serious review of everything, missing nothing.
- Done when: `docs/internal/security-review-8.md` covers server (every message validator, rate limits, host / owner
  rules, saved rooms, storage caps, alarms), client (`innerHTML`, `cleanText`, CSP, frames), extension (permissions,
  bridge, messages, tab guard), privacy leaks (cid, IP hash, owner) and a bug sweep of the main flows; each finding
  has severity, steps and a proposed card under "Proposed"; the Planner turns them into fix cards.
- Tests: none (read-only); proofs with local runs where useful.
- Owner's pick: none needed.

### GH1. GitHub page, README and test docs rewritten from the current product (owner, 1 Dec 2026; lane B docs)
- Why: the README, the repo's About text and the test documentation lag behind the product.
- Done when: `README.md` + `README.tr.md` rewritten together (what Seatlit is, how to use the site and the extension
  today, screenshots from the live UI, the source-available licence, no "open source", no film or piracy names),
  the repo description and topics set through the API, `docs/internal/cloud-testing.md` and the testing parts of the
  reference describe the real CI jobs, harnesses and commands, `CHANGELOG.md` folded from `changelog/next/`, broken
  links fixed (`check-docs`, `check-name`, `check-domain` pass).
- Tests: docs checks; owner reads the README.
- Owner's pick: none needed.

## Proposed
### SEC8-1. A closed socket must not act: kick, refusal and flood close really end a connection (Security, 1 Dec 2026; lane A + games)
- Severity: **high** (`docs/internal/security-review-8.md` R8-1, reproduced locally)
- Why: `webSocketMessage` never checks `ws.readyState`; a kicked / refused / flood-closed client that ignores the
  Close frame keeps chatting, queueing and sending voice signals while invisible and unkickable.
- Done when: `room.ts` and the six game objects return early unless `ws.readyState === WebSocket.OPEN`; `kick`, the
  knock refusal and `closeFlooder` set `refused` on the attachment before closing; `voice-p2p.ts` drops an offer from
  a connection id that is not in the latest members; Test Lab hook `room.ghostKick` (lab server: a socket that
  ignores Close, readout of messages broadcast after the kick = 0); `reference.md` Kicks section updated.
- Tests: e2e: kick a raw client that ignores Close (and one after a flood close); nothing it sends reaches anyone.
- Owner's pick: none needed.

### SEC8-2. Vote and film-rating limits (Security, 1 Dec 2026; lane A)
- Severity: medium (R8-2, R8-11)
- Why: every `vote` writes storage and broadcasts the whole queue (~239 KB at 100 items) even when nothing changed;
  film-rating answers can be stuffed with new browser ids and `answers` / `expect` have no cap.
- Done when: `vote` returns early when the voter set is unchanged, has a per-person limiter and broadcasts a small
  order / counts message; `rename` returns early when unchanged; rating answers only from keys present since
  `rate-start` (capped at `MAX_MEMBERS`), `answers` capped; Test Lab hook `queue.voteSpam` (readout: broadcasts per
  vote burst).
- Tests: e2e: 20 identical votes give one broadcast; a second browser id after `rate-start` beyond the cap is refused.
- Owner's pick: none needed.

### SEC8-3. Browser ids that can't touch `Object.prototype` (Security, 1 Dec 2026; lane A shared + Game Studio)
- Severity: medium (R8-3, proven in node)
- Why: `CLIENT_ID` accepts `__proto__`; five game objects key plain objects by it and write the attacker's name,
  avatar, score onto `Object.prototype`.
- Done when: `CLIENT_ID` matches what `clientId()` makes (24 lowercase hex, after checking older clients) and never a
  prototype name; game records (`people`, `answers`, `used`, `fifty`, `armed`, `streak`, `matchWins`) are
  `Object.create(null)` / `Map` or prefixed keys; Test Lab: the lab-server table friend can send that id and is refused.
- Tests: vitest: every `parse*Message` rejects `cid: '__proto__'`; e2e one game hello with it is refused.
- Owner's pick: none needed.

### SEC8-4. The overlay talks only to its own room (Security, 1 Dec 2026; lane B + site)
- Severity: medium (R8-4, R8-7, R8-14; proven in Chromium)
- Why: a film page can navigate the overlay's inner frame to another room of our site and `shell.ts` hands it the
  person's settings; the page can also read the shell's address, frame its own copy and take over the shell port;
  the site trusts any `chrome-extension://` parent.
- Done when: a one-time token in the inner frame's fragment is echoed with the room id in every site → shell message
  and checked by `shell.ts` (mismatch → reset `frame.src`, no `store`); a per-open nonce from the background in the
  shell's `hello`, one live shell port per tab; `isShell` pinned to our extension id(s); Test Lab / harness
  `ext.shellNav`.
- Tests: embed harness: the film page navigates the inner frame and frames its own shell copy; no `store` is posted,
  the real overlay keeps working.
- Owner's pick: none needed.

### SEC8-5. Only real key presses and clicks reach the room from a film page (Security, 1 Dec 2026; lane B)
- Severity: medium (R8-5; proven in Chromium)
- Why: `content.ts` key and mouse listeners don't check `event.isTrusted`; a film page's fake keydown starts
  push-to-talk and opens the mic in the room tab.
- Done when: `if (!event.isTrusted) return;` in the keydown / keyup / mousedown / touchstart listeners; Test Lab
  `ext.fakeKey` (film page dispatches a PTT keydown; readout: not forwarded).
- Tests: embed harness case: a synthetic keydown from the page never reaches the site.
- Owner's pick: none needed.

### SEC8-6. Safe alias handoff (Security, 1 Dec 2026; lane A; must land before any alias in `site.config.json`)
- Severity: medium, latent (R8-6)
- Why: `leaveAlias()` resolves `//evil.example` as another host and appends all of localStorage (`cid` included).
- Done when: the target is built from `SITE.origin` with leading slashes collapsed and asserted to stay on
  `SITE.origin`; `cid` / `swm:labPass` left out of `extra` if the move code carries them; Test Lab readout of the
  computed target for a given path.
- Tests: unit tests for `//evil.com`, `/\evil.com`, `/r/abc?x=1`.
- Owner's pick: none needed.

### SEC8-7. Overlay guard round 2 and `#swm-cover` only for our own film tab (Security, 1 Dec 2026; lane B + site)
- Severity: low (R8-8, R8-9; R7-2 remainder)
- Done when: the shell guard keeps restoring during a burst and re-appends a wrapped iframe; the site in shell mode
  checks visibility (IntersectionObserver v2 `trackVisibility`) before Join voice, camera on, unmute, ▶ / ⏸;
  `#swm-cover` honoured only when the address matches the session target; Test Lab `ext.shellGuard`.
- Tests: embed harness: opacity burst, wrapper div and top-layer decoy cases; a page with `#swm-cover` outside a room
  keeps its hash.
- Owner's pick: none needed.

### SEC8-8. IPv6 /64 keys and room info behind the door (Security, 1 Dec 2026; lane A)
- Severity: low (R8-10, R8-12)
- Done when: `ipKey` keys IPv6 on its /64; `/api/rooms/:id/info` leaves out names and the title when knock is on;
  Test Lab readout of the computed IP key for a sample v6 address (lab server).
- Tests: unit test of the /64 cut; e2e `/info` with knock on shows no names.
- Owner's pick: none needed.

### SEC8-9. Tables that don't get stuck (Security bug sweep, 1 Dec 2026; Game Studio)
- Severity: low (R8-18 – R8-21)
- Done when: Sea / Duel skip or free seats offline longer than a grace (from the alarm); Stub's move is scheduled
  from `scheduleAlarm`; a Duel seat taken mid-match starts at 0 wins; the watcher view of ships / letters follows the
  Planner's decision (see R8-21); Test Lab hook `table.leaveSeat`.
- Tests: e2e: 3 seated, one leaves while placing → the other two can start; Duel newcomer has 0 match wins.
- Owner's pick: needed only for R8-21 (watchers see ships live, or only after the game).

### SEC8-10. Small site hardening (Security, 1 Dec 2026; lane A)
- Severity: low (R8-13, R8-15, R8-16, R8-17)
- Done when: `resetCopy` debounced per pair; `#move=` asks before merging and cleans names / emoji
  (`STICKER_DATA`, `cleanText`); `script-src` lists exact YouTube paths; static pages send `frame-ancestors 'none'`;
  Test Lab readout `voice.healCount`.
- Tests: unit (`mergeMove` rejects SVG, cleans names); a header check for one static page; the YouTube harness still
  loads the widget.
- Owner's pick: none needed.

### SEC8-11. Review 8 info items and old leftovers (Security, 1 Dec 2026; Planner + lane B)
- Severity: info (security-review-8 §4; R6-2, R6-4)
- Done when: content scripts get session data through the background (session store back to trusted contexts),
  `restore()` checks `ROOM_ID_PATTERN`; `privacy.html` (EN + TR) says the browser ID also proves room ownership and
  lists `start:<id>`; the "IP notice" drift fixed in `voice.ts` / `lazy.ts` (and CLAUDE.md §7 by the Planner); Quiz
  `qid` out of `state`; live `curl -sI` of `/r/x` headers recorded; R6-2 / R6-4 done.
- Tests: existing suites; help harness (both languages match).
- Owner's pick: none needed.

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
