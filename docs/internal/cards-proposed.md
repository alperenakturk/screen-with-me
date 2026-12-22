# Proposed cards (Security / Research suggestions)

Moved out of `CARDS.md` on 15 Nov 2026 to keep the board small (the owner's round of 15 Nov). The Planner and the
owner decide whether a card here becomes Ready; then it moves back to `CARDS.md` "Ready".

### Security: Worker and Durable Object hygiene (R4-6, R4-7, R4-8; lane A)
- Severity: low
- Why: small gaps against Cloudflare's best practices: the usage book loses updates under concurrent requests, some abuse
  buckets live only in memory, failed feedback sends burn the daily cap, `/api/youtube/usage` is unlimited, the poker
  deck uses `Math.random`, the probe WebSocket never closes, one floating promise, a heavy room constructor, API answers
  without `nosniff` / `no-store`, observability without traces.
- Done when: `usage.ts` reads the body before `get`/`put`; feedback checks the token before the gate and has fetch
  timeouts; `/api/youtube/usage` has a limit; the server shuffles with crypto randomness; the probe socket closes after
  10 s; `fallback.ts:271` goes through `finish()`; the room loads small keys in one `get([...])` and images at join time;
  a JSON helper sets `X-Content-Type-Options: nosniff` and `Cache-Control: no-store`; `observability.traces.enabled`.
- Tests: unit (usage book under two interleaved adds, shuffle source); e2e existing suites; a header check in e2e for
  one `/api/*` answer.
- Owner's pick: none needed.

### Security: custom-domain hardening checklist (R3-3)
- Severity: medium (do it together with the domain purchase)
- Why: on `workers.dev` there is no WAF, rate-limiting rule, bot protection or HSTS setting; when the domain comes,
  the old address and preview URLs must not stay open beside it.
- Done when: `wrangler.jsonc` has the custom domain, `"workers_dev": false`, `"preview_urls": false`;
  `allowedOrigin`, the extension's `SITE_URL` and the CSP name the new origin; production `localhost` origins are
  gone; `_headers` sends HSTS; the owner has turned on Always Use HTTPS, minimum TLS 1.2, DNSSEC and one rate-limiting
  rule on `/api/*` (Bot Fight Mode only after a test that WebSockets, the fallback and the extension still connect).
- Tests: live e2e against the new domain; the old `workers.dev` address no longer answers (or redirects); embed
  harness with the extension built for the new origin.
- Owner's pick: needed (the domain itself, and the zone settings in the dashboard).

### Security: TV link hardening before the TV leaves the lab (M8)
- Severity: medium (only while `?tvlab=1` hides the TV)
- Why: a TV token is the whole person including host rights, a QR shown by someone else can phish it, and pairing
  codes can be guessed (limit keyed on a browser id the client chooses).
- Done when: a `tv:true` connection may only send ping / tv / listen-only voice / react; the phone confirms before
  pairing; `tv-link` is limited per IP hash and per room (plus a Worker rate limit); codes are 8 digits.
- Tests: e2e `tv.mjs` (TV connection's `kick` / `make-host` / `settings` refused; brute-force attempts limited),
  harness `tv/run.cjs`.
- Owner's pick: none needed (part of the TV version after 1.0).

### Security: room server tidy-ups from review 9 (S9-2, S9-4, S9-6, S9-7, S9-9; lane A)
- Severity: low / info (`docs/internal/security-review-9.md`)
- Why: a few small server gaps:
  - a room's `/info` can store a row in an object that has no alarm to delete it;
  - guest-allowed settings write and broadcast even when nothing changed;
  - client `X-SWM-*` headers are stripped on one path, not on all of them;
  - `SWM_LAB_OPEN` is not tied to localhost like the other lab switches;
  - a replaced connection runs `onLeave` twice.
- Done when:
  - `/info` writes nothing to an empty object, or it schedules the alarm;
  - a settings message that changes nothing writes and sends nothing;
  - every Worker → object path drops client `X-SWM-*` headers;
  - `SWM_LAB_OPEN` works only on localhost;
  - `onLeave` runs once.
- Tests: e2e (settings no-op sends nothing; `/info` on a fresh id leaves no row on the lab server); unit for the
  header strip. Test Lab: none (server only).

### Security: game tables from review 9 (G9-1, G9-2, G9-3, G9-5, G9-6; Game Studio)
- Severity: low / info
- Why: smaller game gaps:
  - Quiz still sends a question id with the question (card SEC8-11 meant to remove it);
  - the Duel's daily first word can be worked out ahead of time;
  - Draw's undo limit counts per connection, not per person;
  - a connected Sea Battle / Duel player can stall a turn for ever;
  - SEC8-1's closed-socket drop has no e2e in the games.
- Done when:
  - Quiz sends no `qid` until the reveal;
  - the daily word's seed is secret on the server;
  - Draw's `undoLimit` is keyed by person;
  - an idle turn ends after a set time (owner picks the time);
  - an e2e checks that a closed game socket's move is dropped.
- Tests: the games e2e and harnesses; Test Lab hook per game where it applies.
- Owner's pick: the idle-turn time.

### Security: room page hardening from review 9 (W9-1, W9-3, W9-4, W9-5; lane A)
- Severity: low / info
- Why:
  - the hidden-click guard of the room layer (`ui/shell-visible.ts`) fails open if its chunk does not load;
  - the whole room page carries `'wasm-unsafe-eval'` that only the OCR worker needs;
  - the R8-16 / R8-17 headers have no regression test;
  - a `/r/<id>#back` link skips the join card for a returning visitor.
- Done when:
  - the guard fails closed (buttons inert until it is loaded) and counts unobserved buttons as hidden;
  - `'wasm-unsafe-eval'` only on the worker's own policy;
  - `scripts/e2e/preview.mjs` asserts the headers;
  - `#back` is honoured only for a room this browser was in.
- Tests: `hostile.mjs` guard part, the preview e2e, the room harness. Test Lab: `polish` / existing hooks.

### Security: extension tidy-ups from review 9 (E9-2, E9-5, E9-6, E9-7, E9-9, EXT-ID; lane B)
- Severity: low / info
- Why:
  - the overlay's inner site frame gets the same "is it ours" check as the outer frame (SEC9-2);
  - while a room is open, tabs that are not film tabs still connect briefly before going quiet;
  - the film page can see a few room-view marks on `<html>`;
  - `shell.js` need not be web-accessible;
  - content scripts can read `chrome.storage.local` (the site settings, browser id included).
- Done when:
  - shell.ts reloads a re-navigated inner frame at once and reports repeats (like `HIJACK_LIMIT`);
  - non-film tabs read the local `swm-live` flag before connecting;
  - the `<html>` marks carry nothing about the room's layout;
  - `web_accessible_resources` lists only `shell.html`;
  - the site settings move behind the background (not readable by content scripts).
- Tests: `hostile.mjs` (new inner-frame part), `film-tab.mjs`, the CI local film pages.

### Privacy leftovers from the 22 Dec check (lane A + ops)
- Severity: low
- Why: `security-review-legal-2.md` §7 "Still open: developer":
  - `breach-plan.md` is missing four secrets and the current session process;
  - the feedback issue template and the policy word the e-mail deletion differently;
  - `terms.html` "never published outside the room" leaves out the join screen;
  - a room wipe does not reach its game tables.
- Done when:
  - the four texts are aligned (both languages, a dated change line where the policy or terms change);
  - optionally, the wipe is passed on to the table objects.
- Tests: the help harness (both languages); e2e `room-wipe.mjs` if the wipe reaches tables.

### Ops: wrangler's local test server dependency (npm audit, `ws` via miniflare)
- Severity: low (development only: the live Worker runs on Cloudflare, nothing of wrangler ships)
- Why: `npm audit` reports `ws` < 8.22.3 (memory exhaustion via automatic pong replies) through `wrangler` →
  `miniflare`.
- Done when: wrangler moves to a release whose miniflare uses a fixed `ws` (or an `overrides` entry), and CI's
  server-backed jobs stay green.
- Tests: the full CI.

### Test: phone-sideways checks its own wait for the video (CI, 22 Dec 2026; lane A)
- Severity: test flake (first seen in PR #1065, CI run 50937801147, iPhone 13 EN: "sideways with a video: no note",
  the lab hook said `watching: false`; not in the 60 runs before it)
- Why: `scripts/harness/phone-sideways/run.cjs` part (2) waits for `.room.has-item` with `until` but ignores the
  result, so a slow video start (or a dialog, or a player error) fails later checks with no hint of which.
- Done when: the wait is a check of its own (`the friend's test video reaches Alex's room`) with a longer limit, and
  a `watching: false` failure prints which of `watching()`'s conditions failed (no item, another tab, player error,
  a game, a dialog); the harness passes 10 times in a row locally.

### Test: classics-switch waits for a board before Glowbeam moves (CI, 22 Dec 2026; Game Studio)
- Severity: test flake (PR #1066, e2e: "backgammon on the table" after "backgammon → xox"; the switch itself is
  unrelated to that PR)
- Why: `scripts/e2e/classics-switch.mjs` `onBoard()` asks for a fresh board that has not started, but Glowbeam may
  start it (its own first move or roll) before the check looks.
- Done when: `onBoard()` accepts a fresh game Glowbeam has opened (no winner, at most Glowbeam's first move), or
  the bot waits for the person's first move after a switch if that is the intended rule (Game Studio decides); the
  file passes 10 times in a row locally.

### More players without the extension: which services and how (Research first; owner's idea, 2 Nov 2026)
- Why: Watch2Gether's search box has a source picker (YouTube, Vimeo, Dailymotion, SoundCloud-like audio, podcasts,
  web radio…); embeds play on our site for everyone without the extension.
- Done when: Research lists candidate services with: official embed / player API, can we play / pause / seek / read the
  time (sync), search API and its cost, terms (overlays, commercial use, audits), CSP hosts, and a ranked shortlist;
  the owner picks which to build and when (not before 0.9.95).
- Tests: none (research); each built service later gets its harness like `tiktok/run.cjs`.
- Research (2 Nov 2026, `research/more-players.md`), ranked: 1 Vimeo (player.js, full control, rate only on PRO
  videos → 1×), 2 podcasts (iTunes Search → RSS → audio file in today's `html5` kind), 3 SoundCloud (Widget API, links
  only, 1×), 4 Dailymotion (needs a Player ID from the owner's free account), 5 Twitch (after the domain move:
  `parent=`), 6 web radio (CSP `media-src https:` needs a security look). Not recommended: Spotify, Apple Music,
  Streamable, Kick, Mixcloud, Bilibili.
- Owner's pick: needed (which, and when: not before 0.9.95); Planner's proposal: Vimeo + podcasts first.

### G1–G5. Growth after 1.0 (owner agreed 3 Nov 2026; ROADMAP §7 "Growth plan")
- G1 Store listing for search words + reviews from the first 20 users (with the store submission).
- G2 Search pages (EN first): Shorts together, W2G without ads, free Teleparty alternative, TikTok with friends.
- G3 A weekly 15–30 s clip (TikTok / Reels / Shorts); tools: `hyperframes` / `video-use` / `earshot` on the owner's
  computer (his catalogue).
- G4 Communities + a Product Hunt day; copy polished with `humanizer`.
- G5 Every room a referral: shareable recap image, one-click "Add to Chrome" on the film card (store link once listed).
- Done when / tests: each becomes its own Ready card when 1.0 is near; the Planner details them then.
- Owner's pick: agreed (3 Nov 2026).

## From the competitor field research (15 Nov 2026)

Research's suggestions for the Planner and the owner (`CLAUDE.md` §4: Research writes "Proposed" cards; the Planner
decides whether each moves to `CARDS.md` Ready, and when). Evidence and sources:
`research/competitors/overview.md` §4 and the profile named on each card. All are new features: under `ROADMAP.md`
"Focus" they wait until after the 0.9.98 gate unless the Planner says otherwise; CR1's texts fit the 1.0 launch content.
None of them adds an account, ads, a paywall, re-broadcasting or any DRM workaround.

### CR1. "Do I need the extension?" table and tested players (Research, 15 Nov 2026; lane A + Planner for copy)
- Why: the first question of every newcomer; SyncUp answers it with one table, Teleparty with a service list
  (`research/competitors/syncup.md`, `teleparty.md`). We have no such page, and we say nothing about what does not work.
- Done when: help and `extension.html` show one table (source → works on the site / needs the extension / on a phone)
  in EN + TR, generated from one list in code so it can't drift from `media.ts`; a "Tested players" block names player
  stacks (not film sites) with a last-checked date; the store text (`web-store.md`) gets the same short version; a
  Test Lab hook opens help at the table.
- Tests: the help harness checks both languages have the table with the same rows; `check-texts.mjs`.
- Owner's pick: the wording (public text); no service name unless it really works (`CLAUDE.md` §6).

### CR3. More sources without the extension, first wave: SoundCloud, HLS / audio files, Twitch (Research, 15 Nov 2026; lane B)
- Why: SyncUp and Watch2Gether play these without an extension; we don't. Research's order (`no-extension-sources.md`,
  correcting `more-players.md`): SoundCloud widget (no key, 1× lock) → HLS `.m3u8` + audio files in the `html5` kind
  (lazy `hls.js`, Apache-2.0, a third-party notice line) → Twitch live / VODs / clips via the official embed (works on
  `workers.dev` now: `parent` = `location.hostname`; 400 × 300 minimum; seeks only while playing; ads per viewer) →
  a "live channel" kind (Twitch live, Kick live iframe, no sync needed).
- Done when: each source is a `PlayerAdapter` (or the `html5` kind) with link parsing, `cleanMedia` validation (optional
  new kind, no protocol bump), CSP hosts in `_headers` (`w.soundcloud.com`, `player.twitch.tv`, `embed.twitch.tv`,
  `player.kick.com` only for the live kind), a privacy-policy line in both languages, and a Test Lab hook / fake-player
  harness like `tiktok/run.cjs`; phones checked at 390 px (Twitch's minimum height).
- Tests: unit (parsing), a fake-player harness per kind, e2e for the new kinds, the owner's real check (computer +
  phone).
- Owner's pick: needed: which sources and when (this replaces the ranking in the "More players without the
  extension" card); never extraction (yt-dlp), page proxies or a cloud browser.

### CR4. "Make a room with this video" link and a better invite preview (Research, 15 Nov 2026; lane A)
- Why: one click from a Discord / community post to a ready room (W2G, GroupTube); Discord's own Watch Together is
  YouTube-only with ads and, since Mar 2026, age checks (`research/competitors/others.md`).
- Done when: `/new?v=<url>` creates a one-time room with that video queued (same validation as a pasted link,
  rate-limited per IP hash on the server, no new data stored); the invite link's preview (title, image) reads well in
  Discord and WhatsApp in both languages; a Test Lab hook opens `/new?v=` with a fixture URL.
- Tests: e2e (room created, video queued, limit enforced), a preview check of the meta tags.
- Owner's pick: none needed (the invite slogan stays the owner's).

### CR5. Ad-break hold on the film page (Research, 15 Nov 2026; lane B)
- Why: most of Teleparty's recent release notes are sync fixes for ad-supported plans (`research/competitors/teleparty.md`);
  today, after an ad, the person just jumps to the room's time (reference "Resilience to ads"), and nobody sees why
  they were gone.
- Done when: when a person's extension sees an ad (the existing short-video rule), the room shows "Sam is in an ad"
  beside their name; a room setting (default off) lets the room wait at the end of that person's ad and start together
  with the existing "3-2-1"; never skips or hides an ad (`CLAUDE.md` §7); a Test Lab scenario fakes an ad.
- Tests: an embed-harness scenario (film → 30 s "ad" video → film), a `sync-engine.test.ts` scenario if the engine
  changes, e2e for the new presence state.
- Owner's pick: none needed (default off).

### CR6. Subtitles stay free on a sideways phone (Research, 15 Nov 2026; lane A)
- Why: Kosmi users complain the chat covers subtitles in landscape (`research/competitors/kosmi.md`).
- Done when: on a sideways phone, chat bubbles, floating reactions and the rail never cover the bottom band of the video
  where subtitles sit (a measured band, not a guess); a Test Lab hook draws that band so the owner can see it.
- Tests: a phone harness check at sideways sizes (`html.sideways`), `scripts/shots.cjs` first look.
- Owner's pick: none needed.

### CR7. Local file together, nothing uploaded (Research, 15 Nov 2026; lane A; after 1.0)
- Why: WatchParty.me, Kosmi and SyncUp let people watch a file from their own computer (`research/competitors/others.md`,
  `syncup.md`); our rule is never to re-broadcast, so each person opens their own copy.
- Done when: "Play a file from this device" lets each person pick a file; the `html5` kind plays a `blob:` URL; the room
  shares only the file's name, size and duration (no upload) and warns when someone's copy differs; works on phones;
  `privacy.html` says nothing is uploaded; a Test Lab hook loads a fixture file.
- Tests: e2e with two fake people and the same fixture, the owner's real check.
- Owner's pick: needed (after 1.0, or earlier).

### CR8. Safety kit before any store app or public room (Research, 15 Nov 2026; lane A; after 1.0)
- Why: Rave lost the App Store over moderation (`research/competitors/rave.md`, `research/competitors-how.md` §2); we have kick
  and ban, but no report, block or chat filter.
- Done when: "Report this person" (sends the existing feedback with the room id and recent messages, capped, no `cid`),
  "Block" (hide their chat and reactions for me), an optional word filter for chat, and the abuse contact
  (`terms.html#abuse`) one tap away in the room; privacy texts updated in both languages; Test Lab hooks for each.
- Tests: e2e (report reaches the feedback store, block hides messages for one person only), unit for the filter.
- Owner's pick: needed (before `apps.md` work or any public rooms).

## Proposed: structure review (Research NIGHT1, 15 Dec 2026)

From `research/structure-review-15dec.md` (measurements, risks and first PRs there). None changes behaviour; each is
argued by a measured cost to the team, the Planner and the owner pick (`CLAUDE.md` §4: nothing is reworked for tidiness
unless clearly broken). The Windows build bug found on the way (`scripts/ocr-files.mjs:10`) is not a card here: it is a
fix for tonight.

### STRUCT1. Split `reference.md` into area files in one scripted pass (Research NIGHT1, 15 Dec 2026; 🔎 Research → 🧭 Planner, docs)
- Why: 637 KB in one file, touched by 567 commits since 15 Nov; the most common merge conflict, too big for any session
  to read; "split as each area is touched" has not moved in five weeks.
- What: `scripts/split-reference.mjs` moves the 92 sections verbatim into ≈ 15 area files by the `docs-sprawl.md` §2.2
  mapping; `reference.md` becomes an index (title → file); CLAUDE.md §2 / §4 / §7 pointers updated by the Planner.
- Done when: every section lives in one area file; the index finds each §7 "ref:" title; open PRs merged or parked
  first; Test Lab: none (docs only), the Test Lab section keeps its "adding a hook" steps intact in `test-lab.md`.
- Tests: the script asserts byte-identical section bodies; `node scripts/check-docs.mjs --against origin/main`.

### STRUCT2. A typed room state seam, then cut `startRoom` into area modules (Research NIGHT1, 15 Dec 2026; 🔨 Developer lane A)
- Why: `startRoom` in `apps/web/src/room.ts` is one 5 243-line closure (104 inner functions, 109 `let`s) touched by
  22 % of all code commits; its state can't be named, so lazy hooks get a 67-getter `any` context.
- What: `room-ctx.ts` `RoomCtx` interface; `labContext()` returns it; then one PR per cluster into `room/messages.ts`,
  `room/film-tab.ts`, `room/shorts.ts`, `room/add-media.ts`, `room/people.ts`, `room/recap.ts`, each depending only on
  `RoomCtx`. Pure moves, no logic edits.
- Done when: `startRoom` only wires modules together; `lab-hooks-room.ts` has no `any`; the room JS budget is not
  raised; the Test Lab sweep (`scripts/harness/lab-sweep`) passes with every room hook.
- Tests: typecheck; e2e, `site` and `games` CI jobs unchanged; `size-budget.mjs`; no `sync-engine.test.ts` change needed.

### STRUCT3. Voice and cameras behind one lazy seam (Research NIGHT1, 15 Dec 2026; 🔨 Developer lane A)
- Why: the room JS budget has 44 bytes left; voice and cameras are ≈ 29 kB (≈ 20 %) of the room's first 148 kB, for
  a feature most visitors never open.
- What: eager `ui/voice-door.ts` (join button, who is in voice, a queue for early `rtc` / `signal` / `live-signal`);
  `voice.ts`, `voice-p2p.ts`, `cam-float.ts`, `live.ts` and the small voice files load as one `loadChunk` chunk on join,
  when someone is in voice or live, on a resumed voice session, or `whenIdle`.
- Done when: the room budget goes down by ≥ 15 kB in the same PR series; voice, cameras, streams, the call window and
  the Alt layer's mirrored voice behave as before; Test Lab hook `voice.loaded` (is the chunk in, and why).
- Tests: e2e `voice.mjs`, `live.mjs`; harnesses `cam-*`, `deafen`, `hands`, the embed harness; the owner's
  two-browser voice hand test. First PR: `cam-float.ts` on the first camera tile (−5 to −7 kB).

### STRUCT4. One `TableObject` for the six table Durable Objects (Research NIGHT1, 15 Dec 2026; 🎮 Game Studio)
- Why: `Draw`, `Duel`, `Game`, `Poker`, `Quiz`, `Sea` each re-implement the same 15 lifecycle members (≈ 540
  duplicated lines); a ghost, fallback or alarm fix has to land six times. The six web clients repeat their
  connect / keepalive / close code the same way.
- What: `apps/server/src/table.ts` `TableObject<Data, Msg>` (fetch + upgrade, admit, message dispatch, close, alarm,
  one `scheduleAlarm` merging each game's `alarmTimes()`, `secureRandom`); games keep only their rules; class names and
  bindings unchanged. Then `apps/web/src/games/table-link.ts` for the clients. One game per PR.
- Done when: all six objects extend `TableObject`; no game file has its own `fetch` / `alarm`; Test Lab `lab-server`
  table commands still work for each game.
- Tests: e2e `sea`, `sea-many`, `duel`, `duel-many`, `draw`, `quiz`, `quiz-tournament`, `poker`, `xox`, `classics`,
  `game-seats`, `ghost`, `closed-ghost`, `idle-ghost`, `fallback`; a unit test for the alarm-time merge.

### STRUCT5. The server Room's messages in per-area handler modules (Research NIGHT1, 15 Dec 2026; 🔨 Developer lane A)
- Why: `Room.webSocketMessage` (`apps/server/src/room.ts` 638–1398) is one 760-line method for 59 message kinds;
  protocol, rate-limit and security work for every feature meets there, reachable only by e2e.
- What: `room-chat.ts`, `room-queue.ts`, `room-host.ts`, `room-voice.ts`, `room-recap.ts`, `room-tv.ts`, each exporting
  handlers by message kind against a narrow host interface; `webSocketMessage` keeps parse, flood guard and lookup.
- Done when: `webSocketMessage` is under 100 lines; each handler module has unit tests with a fake host; behaviour and
  protocol unchanged (no `PROTOCOL_VERSION` bump); Test Lab: existing server powers (`lab-server`) unchanged.
- Tests: full e2e (`room`, `chat-*`, `private`, `stickers`, `pins`, `vote-flood`, `abuse`, `host`, `handover`,
  `knock`, `recap`, `film-rate`, `voice`, `tv`); new handler unit tests (needs STRUCT9).

### STRUCT6. Split the append-only tables by area, output byte-identical (Research NIGHT1, 15 Dec 2026; 🔨 Developer lane A)
- Why: `i18n.ts` (120 commits since 15 Nov), `i18n-tr.ts` (122), `ui/lab-texts.ts` (107) and `room.css` (103, 11 295
  lines) are append-only; parallel sessions collide on their last lines.
- What: `room.css` → ordered partials pulled in by `@import` in the same order; `i18n.ts` / `i18n-tr.ts` →
  `texts/<area>.ts` / `texts/<area>-tr.ts` spread into the same tables; `lab-texts.ts` per area; `check-texts.mjs`
  learns the spread form.
- Done when: the built `room-*.css` is byte-identical and the room JS within its budget; no text key lost; Test Lab:
  `lab-texts` per area still list every hook's title and help in both languages.
- Tests: before/after diff of the build; `check-texts.mjs`, `check-game-text.mjs`, `size-budget.mjs`.

### STRUCT7. Invariant checks as scripts with a baseline (Research NIGHT1, 15 Dec 2026; 🔨 Developer lane B, ops)
- Why: CLAUDE.md §7 rules are enforced only by memory; 52 `import()` sites in `apps/web/src` sit outside `loadChunk`
  (e.g. `room.ts:123`, `142`, `151` chain `.then` onto `import()`).
- What: `scripts/check-invariants.mjs` + `check-invariants-baseline.json` (fails only on new violations): bare
  `import()`, timers in Durable Object files (allow-list the commented wait timer), `outline: none` without a
  `:focus-visible` pair, `(orientation: landscape)`, template `innerHTML`; in CI's checks job.
- Done when: CI runs it; the three `room.ts` sites use `loadChunk` + a null check; Test Lab: none (a CI check), the
  existing feedback / invite / TV lab hooks still open their windows.
- Tests: `scripts/check-invariants.test.mjs` with a fixture per rule.

### STRUCT8. One harness kit (Research NIGHT1, 15 Dec 2026; 🔨 Developer lane B, ops)
- Why: 164 of 168 harness runners copy `check()`, 73 `until()`, 51 `wait()`; a flake fix lands 73 times; unguarded
  `SHOTS` paths committed an `undefined/` folder (12 PNGs, 3.6 MB, #405).
- What: `scripts/harness/kit.cjs` (`check`, `until`, `wait`, `launch` with `CHROME`, `site`, `shot` only when `SHOTS`
  is set); runners move to it (first the five `SHOTS` writers); `git rm -r undefined/` and ignore it.
- Done when: no runner writes a screenshot without `shot()`; the output format `ok  ` / `FAIL` is unchanged for
  `ci-flakes.mjs`; Test Lab: none (test code only).
- Tests: the migrated runners pass in their CI job; `check-waits.mjs` still counts their waits.

### STRUCT9. Unit tests next to the server and site code (Research NIGHT1, 15 Dec 2026; 🔨 Developer lane A)
- Why: 10.3 k server lines and 53.7 k site lines have 4 unit-tested files (reached from `packages/shared` via
  `../../../apps/…`); `npm test` runs only `packages/shared`.
- What: vitest in `apps/server` (pure modules only, no `workerd`) and `apps/web`; root `npm test` over all workspaces;
  move `ghost`, `server-errors`, `proto-ids`, `alias-target` tests next to their code; new tests for `limits.ts`,
  `rate-limit.ts`, `fallback-gate.ts`, `meter.ts`, `titles.ts`, `ui/start-timing.ts`, `ui/ptt-key.ts`,
  `ui/live-compose.ts`, `media-info.ts`, `games/sea-ships.ts`.
- Done when: CI's test job runs every workspace; the moved tests pass in place; Test Lab: none (unit tests only).
- Tests: the new unit tests themselves; the count rises from 1005.

### STRUCT10. One `json()` answer for the server (Research NIGHT1, 15 Dec 2026; 🔨 Developer lane A)
- Why: `json()` is copied in `radio.ts`, `tiktok.ts`, `vimeo.ts`, `youtube.ts`, plus 18 hand-made JSON responses; the
  proposed Worker hygiene card (R4-6–R4-8) wants `nosniff` / `no-store` on every `/api/*` answer.
- What: `apps/server/src/http.ts` `json(body, { maxAge, status })` with `Content-Type`, `X-Content-Type-Options:
  nosniff`, `Cache-Control`; every JSON answer uses it.
- Done when: no `new Response(JSON.stringify(` left in `apps/server/src`; Test Lab: none (server headers only).
- Tests: e2e `links`, `search`, `feedback`, `quota`; an e2e header check on one `/api/*` answer.

