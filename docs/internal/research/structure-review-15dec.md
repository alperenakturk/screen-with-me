# Structure review of the codebase (card NIGHT1, 15 Dec 2026)

🔎 Research hat. Read-only review: no product code was changed. Builds on `docs/internal/OPTIMIZATION.md` (Parts A–D,
JS1's room-JS work and its "next candidates") and `docs/internal/docs-sprawl.md` (§2.2 area-file mapping); it does not
repeat them. Vocabulary from the deep-module design language: a **module** has an **interface** (everything a caller
must know) and an **implementation**; it is **deep** when a lot of behaviour sits behind a small interface; a **seam**
is where that interface lives. Every number below was measured on `main` at `992cbcec` (15 Dec 2026) unless marked.

## 1. What was measured

### 1.1 Checks

| Check | Result |
|---|---|
| `npm ci` (Windows, Node 26) | ok; install scripts of `esbuild`, `workerd`, `tesseract.js` not run (npm's `allowScripts`); none was needed for the checks below |
| `npm run typecheck` | green (all four workspaces) |
| `npm test` | green: 76 files, 1005 tests (vitest, `packages/shared` only) |
| `vite build --sourcemap` + `scripts/size-budget.mjs` | room page JS **148.0 kB** gzip (budget 148; with source-map comments 148.6), CSS 35.4 kB (budget 38) |
| `vite build` on Windows as checked in | **fails**: `scripts/ocr-files.mjs` resolves `new URL(...).pathname` (`/C:/...`) (§2.0) |

### 1.2 Size per area (TypeScript / scripts, tests excluded)

| Area | Files | Lines | Unit-tested files |
|---|---:|---:|---|
| `packages/shared/src` | 134 | 28 564 | nearly all logic (76 test files); untested: data tables (quiz banks, word lists), `live-p2p.ts` (336), `intro-sound.ts` (315), `sounds.ts`, `hand-sync.ts`, `logo.ts`, `mascot.ts` |
| `apps/server/src` | 36 | 10 332 | 3 (`errors.ts`, `ghost.ts`, `person-key.ts`, reached from `packages/shared` tests via `../../../apps/…`) |
| `apps/web/src` | 181 | 53 744 | 1 (`alias-target.ts`, same way) |
| `apps/extension/src` | 14 | 3 367 | 0 |
| `scripts/` (e2e, harnesses, checks) | 298 | 49 892 | 12 `check-*` / CI scripts have tests |

Everything in the apps is covered by 67 e2e files and 168 harness runners (32 535 lines), not by unit tests.

### 1.3 Biggest files

| File | Lines | Bytes | Note |
|---|---:|---:|---|
| `apps/web/src/room.css` | 11 295 | 245 KB | one stylesheet for the whole room |
| `apps/web/src/room.ts` | 5 613 | 305 KB | `startRoom` alone is lines 370–5613: **one 5 243-line closure** with 104 inner functions, 109 `let`s, 167 `const`s, 148 `addEventListener`, a 455-line `handleMessage` (41 message kinds) |
| `apps/server/src/room.ts` | 3 364 | 176 KB | one class, 105 methods; `webSocketMessage` is lines 638–1398: **one 760-line method** (59 message kinds) |
| `apps/web/src/games/stage.ts` | 2 170 | 129 KB | the games window |
| `apps/web/src/ui/voice.ts` | 1 623 | 79 KB | `createVoice` returns ~30 methods, all used by `room.ts` |
| `packages/shared/src/protocol.ts` | 1 481 | 74 KB | 132 exports, imported by 109 files |
| `apps/web/src/i18n-tr.ts` / `i18n.ts` | 1 390 / 966 | 77 / 52 KB | one table each |
| `apps/web/src/ui/test-lab.ts` | 1 193 | 65 KB | |
| `apps/extension/src/background.ts` / `content.ts` | 1 094 / 1 061 | 50 / 43 KB | reasonable for what they do |
| `apps/server/worker-configuration.d.ts` | 16 291 | 627 KB | generated, committed (stale per CF-9) |
| `docs/internal/architecture/reference.md` | 5 400 | **637 KB** | one file, 92 top sections; "PlayWithMe" alone 110 KB |

### 1.4 Churn: where the team's edits land (commits since 15 Nov 2026)

656 commits touched `apps/` or `packages/`. Files touched by the most of them:

| File | Commits | Share |
|---|---:|---:|
| `docs/internal/architecture/reference.md` | 567 | (docs; every feature PR) |
| `apps/web/src/room.ts` | 147 | 22 % |
| `apps/web/src/i18n-tr.ts` | 122 | 19 % |
| `apps/web/src/i18n.ts` | 120 | 18 % |
| `apps/web/src/ui/lab-texts.ts` | 107 | 16 % |
| `apps/web/src/room.css` | 103 | 16 % |
| `apps/web/src/games/stage.ts` | 48 | 7 % |
| `apps/web/src/ui/voice.ts` | 43 | 7 % |
| `apps/server/src/room.ts` | 41 | 6 % |
| `packages/shared/src/protocol.ts` | 33 | 5 % |

CLAUDE.md §4 splits parallel work "by files so no two touch the same lines". Six files take most edits, and four of
them are append-only tables (texts, lab texts, room styles, the reference), so two sessions collide on their last
lines almost every time.

### 1.5 The room page's first download, per source file (gzip share, from source maps)

148.0 kB in 17 files. Attribution: minified bytes per source (source maps), scaled to each output file's gzip size.

| Source | kB | | Source | kB |
|---|---:|---|---|---:|
| `room.ts` | 34.1 | | `shared/protocol.ts` | 2.9 |
| `i18n.ts` (English table) | 16.0 | | `shared/media.ts` | 2.7 |
| **`ui/voice.ts`** | **10.0** | | `themes.ts` | 2.5 |
| **`ui/cam-float.ts`** | **7.0** | | `shared/socket.ts` | 2.3 |
| `ui/fullscreen.ts` | 5.2 | | **`ui/live.ts`** | **2.2** |
| **`shared/voice-p2p.ts`** | **4.9** | | `ui/icons.ts` | 1.9 |
| `shared/sync-engine.ts` | 4.1 | | `storage.ts` | 1.9 |
| `ui/chat.ts` | 4.0 | | **`ui/ptt-key.ts`, `shared/voice.ts`, `talk-window`, `cam-watch`, `voice-devices`, `cam-grid`, `level-meter`** | **4.8** |
| `ui/reactions.ts` | 3.9 | | everything else (≈ 60 sources) | ≈ 30 |

**Voice and cameras are ≈ 29 kB (≈ 20 %) of the room's first download**, for a feature most people in a room never
open. JS1 named `cam-float.ts`, `ui/live.ts`, `ptt-key.ts` + `talk-window.ts` as one-file candidates; the measurement
says the seam belongs around the whole voice cluster, not around single files (proposal STRUCT3).

### 1.6 Interfaces and duplication

| Finding | Measure |
|---|---|
| `room.ts` → its lazy Test Lab hooks | `labContext()` hands **67 getters + 1 setter** typed `any` (`lab-hooks-room.ts`: "the room keeps these as locals of `startRoom`, whose types can't be named from here"). The closure has no nameable state, so every module cut out of it needs a hand-made, untyped context. |
| Six table Durable Objects (`draw`, `duel`, `game`, `poker`, `quiz`, `sea`) | each re-implements the same 15 members: `fetch`, `admit`, `hello`, `webSocketMessage` / `Close` / `Error`, `alarm`, `scheduleAlarm`, `save`, `sendTo`, `sockets`, `online`, `left`, `apply`, `constructor`. `sea` vs `duel` lines 132–240: ≈ 90 of 108 lines identical apart from the game name. ≈ 540 duplicated lines in all. |
| Six table clients (`apps/web/src/games/*.ts`) | each has its own `connect` / `ping` / `sendKeepalive` / `close` / `quiet` / `link` (≈ 40 lines each) around shared helpers. |
| Server JSON answers | `function json()` copied in `radio.ts`, `tiktok.ts`, `vimeo.ts`, `youtube.ts`; 18 `new Response(JSON.stringify(...))` sites; `secureRandom()` copied in `duel.ts`, `poker.ts`, `sea.ts`. |
| Harness runners | 164 of 168 define their own `check()`, 73 their own `until()`, 51 their own `wait()`; 4 read `CHROME`. Screenshots are written to `${process.env.SHOTS}/…`, sometimes unguarded (`rail-always/run.cjs:213` is guarded only inside an `if`, others not at all); a committed `undefined/` folder at the repo root holds 12 PNGs (3.6 MB, from #405). |
| `apps/web/src/ui/` | 116 `.ts` files in one flat folder; prefixes show the areas (`lab-*` 10, `cam-*` 7, `shorts-*` 6, `voice-*` 5, `live-*` 4, `film-*` 4, `feed-*` 4). |
| Board engines (`shared/games/chess`, `dama`, `four`, `reversi`, `xox`, `backgammon`) | the same `newGame` / `play` / `rematch` (+ `legalMoves`) interface with six adapters: a real seam, working as intended. |

### 1.7 Invariants that a script could check (CLAUDE.md §7)

| Invariant | Grep today | Checked in CI? |
|---|---|---|
| Lazy chunks: `loadChunk(() => import(...))`, never chain onto `import()` | **52** bare `import(...)` sites outside `loadChunk` in `apps/web/src`, e.g. `room.ts:123` (feedback), `room.ts:142` (invite), `room.ts:151` (TV), `home.ts:496`, `games/how-to-play.ts:221`, `games/stage.ts` (16), `games/lab-tools.ts` (6) | no |
| Durable work from the alarm, no bare timers | 10 hits in `apps/server/src`; one deliberate (`room.ts:2662`, the wait timer, commented as a backup for late alarms), the rest are request-scoped waits (fetch timeouts, uptime) | no |
| No `outline: none` | 9 `outline: none|0` in `apps/web/src` (may be paired with `:focus-visible` rings; not reviewed one by one) | no |
| Phone CSS uses `html.sideways`, never `(orientation: landscape)` | 2 hits | no |
| User data never via `innerHTML` | 2 template `innerHTML` writes with `${…}` | no |
| Texts in EN + TR | `check-texts.mjs`, `check-game-text.mjs` | yes |
| Address from `site.config.json` | `check-domain.mjs` | yes |

## 2. Top problems, ranked by cost to the team

0. **(Bug, fix tonight) Local builds are broken on Windows.** `scripts/ocr-files.mjs:10` passes
   `new URL('../apps/web/', import.meta.url).pathname` (`/C:/Users/…`) to `require.resolve`, which cannot find
   `tesseract.js-core` there, so `vite.config.ts` fails to load: `npm run dev`, `npm run build` and `npm run deploy`
   all stop on Windows. CI is Linux, so it never shows. Since 14 Dec the owner's sessions are local on Windows.
   Fix: `fileURLToPath(new URL('../apps/web/', import.meta.url))` (checked: with that one change the build passes).
1. **The reference is one 637 KB file that 567 commits touched in a month.** Every feature PR edits it, so it is the
   most common merge conflict, and no session can read it whole (≈ 160 k tokens). The plan "split as each area is
   touched" has not moved in five weeks (still `reference.md` + `last-heart.md`).
2. **The room page is one 5 243-line closure, touched by 22 % of all code commits.** No state in it can be named from
   outside, so each module cut out of it pays for a hand-made `any` context (67 getters today), and parallel sessions
   on room features meet in the same file.
3. **Append-only shared tables collide:** `i18n.ts` (120 commits), `i18n-tr.ts` (122), `ui/lab-texts.ts` (107),
   `room.css` (103). Every new feature appends to the end of the same four files.
4. **The room's JS budget has 44 bytes left**, and the biggest eager cluster is code most visitors never run (voice and
   cameras, ≈ 29 kB). Every card that adds a byte to the room now has to move something first.
5. **Server game objects are six copies of one lifecycle.** A fix to admission, ghost closing, the fallback or the
   alarm has to be made six times; the 0.9.97 history shows exactly such per-game follow-ups (SEC8-9 seat grace).
6. **The server Room's message switch is 760 lines in one method.** Protocol work, rate limits and security checks for
   59 message kinds sit in one place that only e2e tests reach.
7. **Rules that only reviewers remember:** 52 lazy-import sites break the "never chain onto `import()`" rule today,
   and nothing fails a PR for it.
8. **Server and site logic has almost no unit tests.** 10.3 k server lines and 53.7 k site lines are checked only by
   e2e and harnesses (minutes each, flaky ones tracked in `ci-flakes.md`); `npm test` runs only `packages/shared`.
9. **Harness boilerplate:** 168 runners copy the same helpers; a fix to `until()` (flakes) has to be made 73 times;
   unguarded `SHOTS` paths already committed an `undefined/` folder.

## 3. Proposals

Ordered by value for the cost. Each names what moves where, why, the risk, the size (S ≤ 1 PR of a few hours, M = 1–3
PRs, L = a series), how to verify it and which CLAUDE.md §7 invariant it touches. None changes behaviour; per CLAUDE.md
§4 ("nothing is reworked for tidiness unless it is clearly broken") each is argued by a measured cost, and the owner or
Planner picks.

### STRUCT1. Split `reference.md` into area files in one scripted pass (M)
- **What moves:** the 92 top sections of `docs/internal/architecture/reference.md` move **verbatim** into ≈ 15 area
  files using the mapping already in `docs-sprawl.md` §2.2 (`sync-engine.md`, `rooms-and-protocol.md`,
  `games-tables.md`, `voice-camera-stream.md` …). `reference.md` becomes an index: section title → area file, so
  CLAUDE.md §7's "ref: … (search `- **<title>`)" still finds every section. A script `scripts/split-reference.mjs`
  does the move from a mapping table, so it can be re-run on a fresh `main` (no hand merge).
- **Why:** problem 1; a session reads the 10–110 KB it needs, and two feature PRs stop editing the same file.
- **Risk:** low (docs only). The real risk is the cut-over: open PRs that edit `reference.md` conflict once. Mitigate
  as the council advised for DOCS1: merge or park open PRs, run the script, merge in one quiet window.
- **Verify:** the concatenation of all area files' section bodies equals the old sections byte for byte (the script
  asserts it); `node scripts/check-docs.mjs --against origin/main` (no identifier lost); CLAUDE.md §2 / §4 map lines
  updated by the Planner.
- **Invariant touched:** the "ref:" pointer of every §7 line; §4 "updates its reference section".
- **First PR:** the script + mapping table, run for the three biggest sections only (PlayWithMe 110 KB → `games-tables.md`
  with `last-heart.md` linked, Solo side games 29 KB → `games-side.md`, CI 26.5 KB → `ci-release-ops.md`): −165 KB
  (26 %) from `reference.md`, the index lines in place.

### STRUCT2. A typed room state seam, then cut `startRoom` into area modules (L)
- **What moves:** first, the long-lived state of `startRoom` (`$`, members, queue, the film-tab / Alt state, Shorts
  state …; today 67 `labContext` getters) gets a named, typed interface `RoomCtx` in `apps/web/src/room-ctx.ts`; the
  closure builds one object that satisfies it. `labContext()` returns it, so `lab-hooks-room.ts` drops `type R = any`.
  Then clusters leave the closure one PR at a time, each a module whose only dependency is `RoomCtx`:
  `handleMessage` (lines 1904–2359) → `room/messages.ts`; film tab / shell / Alt (2882–3365) → `room/film-tab.ts`;
  Shorts and feed (3633–3983) → `room/shorts.ts`; adding links / playlists / TikTok (4567–4909) → `room/add-media.ts`;
  people, waiting, watching (5006–5160) → `room/people.ts`; recap (5344–5430) → `room/recap.ts`.
- **Why:** problem 2; the deletion test passes (the logic is not a pass-through, it just has no seam). Each area gets
  locality, parallel sessions get separate files, and lazy chunks (STRUCT3, Test Lab hooks) get a typed interface
  instead of an `any` bag.
- **Risk:** medium. Closure locals captured by reference become object fields: a cut that copies a value instead of
  reading it live goes stale (the reason `labContext` uses getters). Each PR moves one cluster, no logic edits.
  Minified size can grow by a few hundred bytes (property access instead of renamed locals): measure every PR.
- **Size:** L (6–7 PRs); each PR M.
- **Verify:** `npm run typecheck`; the e2e, `site` and `games` CI jobs unchanged; `size-budget.mjs` (budget must not be
  raised for a pure move); the Test Lab sweep (`scripts/harness/lab-sweep`).
- **Invariant touched:** Sync engine (`applyState` and every `command()` call stay as they are, no scenario changes),
  Lazy chunks, Security (`cleanText` paths in chat move unchanged), Test Lab ("every card: hook or scenario").
- **First PR:** `RoomCtx` as a TypeScript interface naming the 67 fields `labContext` already exposes, `labContext()`
  typed as returning it, `lab-hooks-room.ts` typed against it. No code moves; 0 bytes in the build (types only).

### STRUCT3. Voice and cameras behind one lazy seam (L)
- **What moves:** a small eager module `ui/voice-door.ts` keeps what the room needs before anyone joins voice: the
  join button and its state, who is in voice (from `members`), and a queue for `rtc` / `signal` / `live-signal`
  messages that arrive before the chunk is there. The implementation (`ui/voice.ts`, `shared/voice-p2p.ts`,
  `ui/cam-float.ts`, `ui/live.ts`, `talk-window.ts`, `cam-watch.ts`, `voice-devices.ts`, `ptt-key.ts`,
  `shared/voice.ts`, `cam-grid.ts`, `level-meter.ts`) becomes one lazy chunk, loaded with `loadChunk` on the first of:
  I press join, someone in the room is in voice or live (others' cameras must appear), a resumed session was in voice,
  or `whenIdle` after the room settles (so a first press is instant, the same pattern as the IP notice).
  `createVoice`'s ≈ 30-method interface stays as the chunk's interface; `voice-door` forwards to it once loaded.
- **Why:** problem 4. ≈ 29 kB of the 148 kB first download; realistic saving 15–22 kB once the door's own code and the
  idle prefetch are counted. That is room for many cards without raising the budget.
- **Risk:** medium-high: incoming signals before load (the queue), the auto-rejoin after a reconnect (`welcome`),
  the frame-owner rules (a camera arriving in an empty frame), the call window and the Alt film layer's mirrored voice.
  `voice-check.ts` stays a separate chunk that fails closed.
- **Size:** L (2–3 PRs).
- **Verify:** `size-budget.mjs` (budget lowered in the same PR); e2e `voice.mjs`, `live.mjs`; harnesses `cam-call`,
  `cam-fs`, `cam-grid`, `cam-heal`, `cam-laptop`, `cam-phone`, `cam-quality`, `deafen`, `hands`; the embed harness for
  the Alt layer; the owner's two-browser voice hand test. Test Lab hook `voice.loaded` (is the chunk in, and why it
  loaded).
- **Invariant touched:** Lazy chunks (a privacy chunk fails closed), the frame belongs to one thing per person,
  Extension (voice stays in the room tab), Test Lab.
- **First PR:** `cam-float.ts` (7.0 kB, the largest single file of the cluster and JS1's first candidate) loads when the
  first camera tile is needed instead of at voice start; its lab hooks already live in the lazy `cam-float-lab.ts`.
  Expected: −5 to −7 kB.

### STRUCT4. One `TableObject` for the six table Durable Objects (M)
- **What moves:** `apps/server/src/table.ts` gets an abstract `TableObject<Data, Msg>` with the shared lifecycle:
  `fetch` (lab check, poll hub, WebSocket upgrade), `admit`, `webSocketMessage` (parse → `hello` / `ping` / game
  message), `webSocketClose` / `Error` (`noteClose`), `alarm` (empty TTL, polls, ghost check, away seats) and one
  `scheduleAlarm` that merges the times each game adds through `alarmTimes()`. `Draw`, `Duel`, `Game`, `Poker`,
  `Quiz`, `Sea` extend it and keep only their rules (`parse`, `apply`, `onAlarm(now)`, `alarmTimes()`). Class names
  stay (wrangler bindings and migrations do not change). `secureRandom` moves there once.
  On the client, the same pattern for the six table clients: `games/table-link.ts` (`connect`, keepalive, close,
  `watchLink`, `silence`) with each game passing its URL, hello and state handler.
- **Why:** problem 5; ≈ 540 server lines become ≈ 120; a ghost, fallback or alarm fix lands once.
- **Risk:** medium: per-game differences hide in the copies (Sea's out fleets, Duel's `endsAt`, bots). Move one game per
  PR and keep its e2e green before the next.
- **Size:** M.
- **Verify:** e2e `sea`, `sea-many`, `duel`, `duel-many`, `draw`, `quiz`, `quiz-tournament`, `poker`, `xox`,
  `classics`, `game-seats`, `ghost`, `closed-ghost`, `idle-ghost`, `fallback`; a new unit test for the alarm-time merge
  (STRUCT9 gives the server its own vitest); Test Lab `lab-server` table commands.
- **Invariant touched:** Durable work from the alarm (one `scheduleAlarm`), no DO reads an uncapped body, every game
  connection through `openSocket` / `GameSocket`, Protocol (validate and copy stays in each game's `parse`).
- **First PR:** `table.ts` with `nextAlarm(times)` and the shared `fetch` / upgrade helper, used by `Sea` and `Duel`
  only.

### STRUCT5. The server Room's messages in per-area handler modules (L)
- **What moves:** the 59 arms of `Room.webSocketMessage` (`apps/server/src/room.ts` 638–1398) move into handler modules
  by area: `room-chat.ts` (chat, chat-delete, chat-older, chat-react, sticker-*, react), `room-queue.ts` (enqueue,
  next, prev, load, song, songs, vote, feed, feed-played), `room-host.ts` (kick, unban, make-host, knock-answer,
  settings, rename), `room-voice.ts` (voice, rtc, signal, live*, hand), `room-recap.ts` (recap*, rate-*), `room-tv.ts`.
  Each exports `handlers: Partial<Record<ClientMessage['t'], Handler>>`; `webSocketMessage` keeps parsing, the flood
  guard and the lookup. A handler gets a narrow host interface (broadcast, sendTo, storage, the member) rather than
  the whole `Room`.
- **Why:** problem 6; the protocol work for one feature lives with that feature; handlers can be unit-tested with a fake
  host (two adapters: the real Room and the test fake, so the seam is real).
- **Risk:** medium; ordering inside the switch (early returns, the rate-limit preamble) must be kept. One area per PR.
- **Size:** L.
- **Verify:** typecheck; full e2e (`room`, `chat-*`, `private`, `stickers`, `pins`, `vote-flood`, `abuse`, `host`,
  `handover`, `knock`, `recap`, `film-rate`, `voice`, `tv`); unit tests per handler with the fake host.
- **Invariant touched:** Protocol (validate and copy before any handler), Security (`cleanText`, rate limits on the
  server, `cid` / IP hashes never sent), server as the single source of truth.
- **First PR:** `room-chat.ts` with the chat arms and a `ChatHost` interface; `Room` implements it.

### STRUCT6. Split the append-only tables by area, output byte-identical (M)
- **What moves:** `room.css` into ordered partials under `apps/web/src/room/css/` (`base`, `rail`, `side-panel`,
  `players`, `voice-cams`, `shorts`, `phone`, …) pulled in by `room.css` with `@import` in the **same order**, so the
  built `room-*.css` is unchanged; `i18n.ts` / `i18n-tr.ts` into `texts/<area>.ts` / `texts/<area>-tr.ts` spread into
  the same two tables; `ui/lab-texts.ts` likewise per area.
- **Why:** problem 3; four of the six most edited files are append-only. Area files spread new lines over many files,
  and the voice texts can later ride in STRUCT3's chunk.
- **Risk:** low for CSS if the build output is byte-identical (cascade order unchanged); low-medium for texts:
  `check-texts.mjs` parses the tables with rolldown's parser and must learn the spread form.
- **Size:** M.
- **Verify:** built `room-*.css` and the room JS chunk diffed before/after (identical, or the size budget unchanged);
  `check-texts.mjs`, `check-game-text.mjs`; `size-budget.mjs`.
- **Invariant touched:** Styles (room-only rules stay in the room's stylesheet chain, budgets), Texts.
- **First PR:** `room.css` → ordered partials, with a one-off check in the PR that the built CSS is byte-identical.

### STRUCT7. Invariant checks as scripts with a baseline (S each)
- **What moves:** new `scripts/check-invariants.mjs` (one file, one rule table) with a `check-invariants-baseline.json`
  like `check-waits-baseline.json`: it fails only on **new** violations. Rules: bare `import()` outside `loadChunk`
  (52 today), `setTimeout` / `setInterval` in Durable Object files (allow-list the commented wait timer), `outline: none`
  without a paired `:focus-visible`, `(orientation: landscape)`, `innerHTML` with a template `${…}`. Runs in CI's
  checks job.
- **Why:** problem 7; the rules exist (CLAUDE.md §7) but only memory enforces them, and 52 lazy-import sites already
  drifted (some chain `.then` onto `import()`, which the `loadChunk` comment explains loses errors after a deploy).
- **Risk:** low (a CI script); false positives handled by the allow-list.
- **Size:** S.
- **Verify:** `scripts/check-invariants.test.mjs` (a fixture per rule, as `check-waits.test.mjs` does); CI green on main.
- **Invariant touched:** Lazy chunks, Durable work from the alarm, Accessibility, Devices, Security (checks only).
- **First PR:** the lazy-import rule with the baseline of today's 52 sites, plus the fix of the three in `room.ts`
  (123, 142, 151) to `loadChunk` + null check.

### STRUCT8. One harness kit (M, first step S)
- **What moves:** `scripts/harness/kit.cjs` exports `check`, `until`, `wait`, `launch()` (reads `CHROME`, headless
  flags), `site()` (argv / default) and `shot(page, name)` (writes only when `SHOTS` is set). Runners switch to it when
  touched; a one-off codemod can move the 164 `check` copies at once.
- **Why:** problem 9; one flake fix in `until()` lands once; unguarded `SHOTS` writes stop (the committed
  `undefined/` folder: 12 PNGs, 3.6 MB, from #405, can go in the first PR).
- **Risk:** low (test code); keep the output format (`ok  ` / `FAIL`) that CI's flake tools read (`ci-flakes.mjs`).
- **Size:** M (S for the first step).
- **Verify:** the migrated harnesses pass in their CI job; `check-waits.mjs` still sees the waits.
- **Invariant touched:** CI (a harness stays in the job of its kind).
- **First PR:** `kit.cjs`, five runners migrated (the `SHOTS` writers: `cam-fs`, `fs-messages`, `game-chat`,
  `rail-always`, `reaction-table`), `git rm -r undefined/`, `undefined/` added to `.gitignore`.

### STRUCT9. Unit tests next to the server and site code (S → M)
- **What moves:** `apps/server` and `apps/web` get their own vitest setup and `npm test` runs every workspace
  (`npm test --workspaces --if-present`). The three tests that reach into `apps/server/src` from `packages/shared`
  (`ghost`, `server-errors`, `proto-ids` via `person-key`) and `alias-target.test.ts` move next to their code. New tests
  for pure modules that have none: server `limits.ts` (`FloodGuard`), `rate-limit.ts`, `fallback-gate.ts`, `meter.ts`,
  `titles.ts`; site `ui/start-timing.ts`, `ui/ptt-key.ts`, `ui/live-compose.ts`, `media-info.ts`,
  `games/sea-ships.ts`.
- **Why:** problem 8; a seconds-long check for logic that today waits for e2e, and the test surface STRUCT4 and STRUCT5
  need.
- **Risk:** low; the server's tests must not need `workerd` (pure modules only; `cloudflare:workers` imports stay out).
- **Size:** S for the setup and the moved tests, M with the new ones.
- **Verify:** `npm test` runs all workspaces in CI; the test count rises from 1005.
- **Invariant touched:** CI (unit tests stay in the `test` job).
- **First PR:** vitest in `apps/server`, the root `test` script over workspaces, the three moved tests, tests for
  `limits.ts` and `rate-limit.ts`.

### STRUCT10. Small server helpers: one `json()` answer (S)
- **What moves:** `apps/server/src/http.ts` exports `json(body, { maxAge, status })` that always sets
  `Content-Type`, `X-Content-Type-Options: nosniff` and `Cache-Control` (`no-store` unless `maxAge`); the four copies
  (`radio.ts`, `tiktok.ts`, `vimeo.ts`, `youtube.ts`) and the 18 `new Response(JSON.stringify(...))` sites use it.
- **Why:** duplication with a security edge: the proposed "Worker and Durable Object hygiene" card (R4-6–R4-8 in
  `cards-proposed.md`) wants exactly these headers on every `/api/*` answer; with one helper that is one line.
- **Risk:** low; check that no answer depended on missing `no-store` (cached `/api/*` answers set `maxAge`).
- **Size:** S.
- **Verify:** e2e `links`, `search`, `feedback`, `quota`; a header check for one `/api/*` answer in e2e.
- **Invariant touched:** Security (headers), Protocol (none: response bodies unchanged).
- **First PR:** the whole card fits one PR.

## 4. First step of each, one PR each

| Card | First PR | Size | Bytes in the room page |
|---|---|---|---|
| STRUCT1 | `split-reference.mjs` + mapping; move PlayWithMe, Solo side games, CI (−165 KB from `reference.md`); index lines | S | 0 |
| STRUCT2 | `RoomCtx` interface for the 67 `labContext` fields; `lab-hooks-room.ts` typed | S | 0 |
| STRUCT3 | `cam-float.ts` loaded on the first camera tile | M | −5 to −7 kB |
| STRUCT4 | `table.ts` (`nextAlarm`, upgrade helper) used by `Sea` and `Duel` | M | 0 (server) |
| STRUCT5 | `room-chat.ts` + `ChatHost` | M | 0 (server) |
| STRUCT6 | `room.css` → ordered partials, built CSS byte-identical | S | 0 |
| STRUCT7 | `check-invariants.mjs` (lazy-import rule + baseline) + the three `room.ts` fixes | S | ±0.1 kB |
| STRUCT8 | `kit.cjs`, five runners, remove `undefined/` | S | 0 |
| STRUCT9 | vitest in `apps/server`, root `npm test` over workspaces, moved tests, `limits` / `rate-limit` tests | S | 0 |
| STRUCT10 | `http.ts` `json()` everywhere | S | 0 (server) |

Suggested order: the Windows build fix (§2.0) tonight; then STRUCT7, STRUCT9, STRUCT10, STRUCT8 (small, they protect the
bigger moves); STRUCT3's first step whenever the room budget blocks a card; STRUCT1 in a quiet window; STRUCT2 → STRUCT5
and STRUCT4 as area work comes; STRUCT6 alongside STRUCT2.

## 5. How this was measured (to repeat it)
- Sizes: `wc -l` / `wc -c` over `git ls-files`; churn: `git log --since=2026-11-15 --name-only -- apps packages`.
- Room page attribution: `cd apps/web && npx vite build --sourcemap`, then for each file `size-budget.mjs` walks, map
  every source-map segment's minified bytes to its source and scale by the file's gzip size (`source-map-js` from
  `node_modules`). On Windows the build first needs the §2.0 fix applied locally.
- Duplication: method names per class (`grep` of `^  (private |override )*(async )?name(`), then `diff` of the
  lifecycle blocks; top-level function names defined in three or more files.
- Untested files: a source file counts as tested when some `*.test.ts` imports it by path.
