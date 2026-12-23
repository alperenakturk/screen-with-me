# Code audit: what a native app can reuse

Repo at `a1d85380`, read only, 23 Dec 2026. Line counts are lines of code, not effort. "RN" = React Native (JavaScript runtime Hermes, no DOM). Paths are relative to the repo root; `S/` = `packages/shared/src/`.

## Verdict

- **The rules and the network layer are reusable; the screens are not.** Of the 16,311 lines of shared code that matter to a client, **13,872 (85 %) run in RN**: 8,304 unchanged, 5,568 with small polyfills. The other 2,439 need WebRTC, Web Audio or a `<video>`; 1,493 of those (voice and streaming) should run on a native WebRTC library. [READ, measured]
- **The website itself gives almost nothing as code.** Only 16 of its files (1,736 of 55,736 lines) type-check without a DOM, and 26,379 lines of CSS have no native use. Counting site and shared code together, about **a quarter** of the client TypeScript carries over. [READ, measured]
- **A native client can join a room today, with no server change.** A missing `Origin` header is accepted, and so is the one RN adds by itself. [READ]
- **The sync engine works behind an asynchronous web-view bridge without edits**, if samples are stamped inside the page. This was simulated, not tried on a phone.
- **Dart, Kotlin or Swift reuse 0 lines of this code.** The join/sync/chat core has to be rewritten: ~3,700 lines, plus its tests. Only data (texts, art, word lists) carries over.
- **Largest hidden cost:** the room's client logic lives inside `apps/web/src/room.ts` (5,656 lines, one closure) and `ui/voice.ts` (1,626), mixed with DOM calls.

## 1. Shared modules

How it was measured: (a) type-check with only `ES2023` types: 106 of 134 files clean; (b) again with RN-like globals declared: 115 clean; (c) each module bundled and run with ECMAScript built-ins only: 133 of 134 load; (d) the repo's own 1,014 shared tests rerun with browser globals removed: 985 pass. Of the 29 failures, 15 are the tests' own fake storage, 14 are missing `crypto`.

| Class | Files | Lines | Meaning |
|---|---|---|---|
| **A** | 45 | 8,304 | Unchanged (games 5,174; the rest 3,130) |
| **B** | 16 | 5,568 | Needs a polyfill or a guard |
| **C** | 9 | 2,439 | Needs WebRTC / Web Audio / canvas / `<video>` |
| **D** | 64 | 12,340 | Not for an app: quiz bank 8,312, server only 3,115, extension and tests 913 |
| Tests | 76 | 11,407 | Not counted above |

The quiz bank (2 MB of source) is loaded **only by the server**, so it does not enlarge an app. I checked this with an import graph of site, server and extension.

**A, general:** cam-grid 167 (camera tile layout) · cam-quality 89 (camera quality steps) · cam-repair 73 (repair ladder) · clock 82 (server clock estimate) · feed 144 (feed rules) · feedback 158 (feedback validation) · film-rate 208 (rate a film together) · hand-sync 155 (manual start together) · keepalive 49 (free ping text) · mention 70 (@mentions) · move 152 (move my things to another device) · player 90 (`PlayerAdapter` interface) · recap 359 (session recap facts) · recap-photo 360 (group photo layout) · room-logic 241 (queue and playback rules; server today, usable for optimistic UI) · settings-access 37 (who may change settings) · shot-lines 181 (song lines from a screenshot) · song-list 186 (song list parsing) · sound-policy 183 (which sound, when) · speech-detector 57 (is someone talking) · themes 32 (theme ids) · vimeo-protocol 57 (Vimeo player messages).

**A, games:** backgammon 235 · board 49 (common board type) · catalog 282 (game facts, news) · chess 383 · dama 218 · draw 285 · draw-themes 5 · duel 276 · five-frames 442 · four 63 · garden 545 · poker 719 · protocol 122 (board messages) · quiz-categories 6 · reversi 142 · scoring 59 · sea 369 · snack-bar 765 · xox 56 · words/en, tr, uncommon, retired 153 (126 KB of word lists).

| B | Lines | Purpose | What it needs |
|---|---|---|---|
| protocol | 1,481 | Messages, validation, limits | `URL`; `crypto.subtle` + `TextEncoder` only in `stickerId` |
| sync-engine | 895 | Keeps the player with the room | Timers, `performance.now` (RN has both) |
| socket | 507 | WebSocket, then HTTP fallback | `WebSocket`, `fetch`, `AbortController`; `sessionStorage` and `sendBeacon` are guarded |
| youtube-search | 398 | Search and feed parsing | `URL`, `URLSearchParams` |
| media | 371 | Link detection | A complete `URL` (see below) |
| games/quiz | 356 | Quiz rules and protocol | `btoa` / `atob` |
| connection | 315 | Room connection, reconnect | Same as socket |
| twitch-player | 262 | Twitch player control | Timers; the player itself needs a web view |
| qr | 237 | QR code generator | `TextEncoder` |
| logo, mascot | 166, 154 | SVG strings | One DOM function each, unused by an app |
| cam-links | 146 | Weak-link policy | WebRTC types; `getStats()` |
| vimeo-search, room-id, radio, ice-watch | 116, 72, 65, 27 | Search, room ids, radio, blocked-ICE check | `URL`, `crypto.getRandomValues`; ice-watch only types |

| C | Lines | Blocker |
|---|---|---|
| voice-p2p | 945 | `RTCPeerConnection`, `MediaStream`, `getUserMedia` |
| live-p2p | 336 | The same, plus `getDisplayMedia` |
| voice | 212 | The same (server-relayed voice); its first 30 lines are pure |
| intro-sound, sounds, intro, level-meter | 315, 201, 86, 56 | Web Audio, DOM |
| video-element | 145 | `<video>`; an app writes a native-player adapter instead |
| sticker-file | 143 | Canvas, `File` |

**D:** server only: chat-store 144, chat-react 117, chat-delete 62, waiting 123, upload-budget 97, uptime 102, yt-usage 100, ip-hash 75, lab-pass 55, games/{bot 327, draw-pairs 743, draw-words 43, quiz-pick 278, quiz-trim 796, quiz-giveaway 48, words/blocked 5}; quiz bank: quiz-questions(-2…-8), quiz-bank-4/5/7 (42 files, 8,312). Extension and tests: shell 246, embed 113, film-cam 69, sha256 66, games/lab-positions 82, shot-lines.fixtures 337.

**Two traps in Hermes / RN**
- **RN's built-in `URL` breaks link detection.** Its hostname regex treats everything before `@` as a login, so `https://www.tiktok.com/@name/video/…` gets the host "name". `new URL('wss://…').host` is empty and some setters are missing. With an RN-like `URL`, 10 more shared tests fail (media, room-id, protocol, YouTube channel links). A full `URL` polyfill fixes it without touching the repo. [READ the RN 0.89.1 source; the test used my own copy of its behaviour]
- Lookbehind and `\p{…}` patterns (`cleanText`, protocol.ts:984) are listed as supported in Hermes' own docs. I did not run Hermes.

## 2. Joining a room from a native client

**Is a native WebSocket client without `Origin` accepted? YES:** `apps/server/src/index.ts:55` (`if (origin === null || origin === url.origin) return true`), used by `guardSocket` (:73-74). `Upgrade: websocket` is needed (:93), otherwise 426. RN adds an `origin` of the server's own host on both platforms (Android `WebSocketModule.kt` `getDefaultOrigin`; iOS SocketRocket), which also passes. [READ]

**Steps:** open `wss://<host>/api/rooms/<id>/ws` (id 4-32 characters `[A-Za-z0-9_-]`, made by the client; no "create room" call exists) → within 15 s send
`{t:'hello', v:3, name, avatar?, cid?, client?:'web'|'ext', prev?, tv?}` (protocol.ts:560, version :12, `ClientKind` :315) → receive `welcome` with state, queue, members, chat, settings and tables → clock pings. `cid` is an id the app creates once and keeps. It decides host rights and bans, so **a reinstall loses host rights** unless moved with the existing 6-digit "move" feature. An unknown `client` value is silently ignored (parsing at :1266), so a new one is no protocol break.

| Address | Works without `Origin`? |
|---|---|
| Room and six game sockets, HTTP fallback (`?http=open\|poll\|send\|close`) | Yes |
| YouTube / Vimeo / radio search, TikTok resolve, `/info` | Yes |
| `POST /api/feedback` (also "report"), `POST …/unsave` (index.ts:304), `/api/lab/check` | **No, 403.** The app must set the header itself |

Images and custom emojis go through the room socket (data URL ≤ 280,000 characters); there is no upload endpoint.

**Limits per IP address** (a daily hash of the whole IPv4 or an IPv6 /64): `wrangler.jsonc:69-82` 60 new connections/min, **10 uncached searches/min**, 60 room lookups/min, 3 feedback/min, 1,200 fallback requests/min; `limits.ts` 12 connections per room, 12 fallback sessions, 10 MB of pictures a day. A mobile carrier can put many customers behind one IPv4, so strangers would share 10 searches and 60 connections a minute. IPv6 softens this. Voice signalling is limited per person and pair, not per IP (`room.ts:466-477`).

| Change an app might want | Kind | Avoidable? |
|---|---|---|
| `client:'app'` so others see who is on the app | Optional field | Yes, send `web` |
| Feedback / report / unsave from the app | None, or a small server rule | Yes, set `Origin` |
| Rate limits by device as well as IP | Server only | Yes at small scale; no if carriers block users |
| "In the background" flag: do not wait for me, keep my seat longer | Optional field | Partly. A dropped seat is held 10 s, a silent one is closed after 150 s (games 90 s) |
| Push notifications (token storage, sending) | New endpoints, plus privacy page | Yes, leave push out |
| Links that open the app (`/.well-known/…` for iOS and Android) | Two static files | Only by giving up direct links |
| A bare player page on our own address for the web view | New static page | Maybe, with local HTML and a base address |
| Accept two protocol versions at once | Server rule | **No, in the long run** |

The last row matters most. Today a wrong version is refused and closed (`room.ts:2076`) and a web page just reloads. An installed app cannot, so any future bump of the room version, or of one of the six games' own versions, locks out old installs until the store update arrives. **Nothing incompatible is needed now.**

## 3. PlayerAdapter and SyncEngine through a web-view bridge

The engine reads synchronously: `getTime, getDuration, isPaused, isEnded, getRate`, plus optional `canPlayThrough, getVolume, isMuted`. Commands `pause, seek, setRate` return nothing; `play()` is a promise (`'ok' | 'blocked'`). [READ `S/player.ts:6-60`]

**A template exists.** `players/vimeo.ts` (233), `tiktok.ts` (197) and `soundcloud.ts` (211) are already message-only adapters: they cache the last report and compute `time + elapsed` while playing. A native bridge adapter is the same idea.

I ran the repo's unchanged `SyncEngine` in virtual time against a fake bridge (10 minutes, a friend acting every 40 s). [Model, not a device]

| Bridge delay (each way) | Samples stamped | Read error p95 | Sync error median / p95 | Needless jumps |
|---|---|---|---|---|
| 10 ms | In the page | 0 ms | 11 / 17 ms | 0 |
| 50 ms | In the page | 0 ms | 58 / 73 ms | 0 |
| 50 ms | On arrival | 88 ms | 58 / 73 ms | 0 |
| 200 ms | In the page | 0 ms | 215 / 257 ms | 0 |
| Polled every 1 s, no extrapolation | – | 985 ms | 15 / 20 ms | **130** |
| 50 ms, player buffers 0.4-0.5 s | In the page | 0 ms | 476 / 756 ms | 0 |
| Rebuffering, messages held back 2 s | In the page | – | 599 / 3,026 ms | **4 false seeks sent to the room** |

- **Stamp with `Date.now()` inside the page and extrapolate.** `performance.now()` has a different origin on each side.
- What remains is the player's own buffering: the engine tolerates 1 s of drift for players without fine speed control (YouTube).
- **The real risk is late messages.** If the bridge stalls about 2 s while the video rebuffers, the engine takes the stale jump for a person's seek and moves everyone. Raising `settleMs` did not help. The adapter must drop reports older than ~1 s.
- Constants that matter (`S/sync-engine.ts:6-69`): `TICK_MS` 500, `PROGRAMMATIC_WINDOW_MS` 1000, `DRIFT_SEEK_SECONDS` 1, `SEEK_DETECT_SECONDS` 0.75, `STALL_REPORT_MS` 1500, `PLAY_RETRY_MS` 3000, `STUCK_RETRY_MS` 4000. The `relaxed` option (2.5 s drift, 10 s cooldown, used for TVs) is a ready calmer mode.

## 4. Shorts view

- **Model:** the room has one current item, a queue (≤ 100) and the last 30 played. A Short is a YouTube item with `short: true`, or a TikTok item. A swipe up sends `{t:'next', from:<current id>}`, a swipe down `prev`.
- **Two people cannot swipe independently and stay together.** Every swipe moves the whole room. With simultaneous swipes the first one wins: the server ignores a `next` / `prev` whose `from` is no longer current (`S/room-logic.ts:175-177, 202-203`). Independent browsing would be a new room concept. `hostOnly` limits swiping to the host.
- **On a swipe** the server broadcasts the new state with a start up to 1.5 s ahead (`SHORT_LEAD_MS`, protocol.ts:886); each player loads and answers `ready`; once all have, it starts 250 ms later (alone: at once).
- **Latency:** the repo's own measurement with a fake player gives 1.6 s from press to first frame without preloading (`docs/internal/research/start-speed.md`). A spare, cued player removes the 0.2-0.6 s loading part, but runs **on computers only**.
- **Feed:** the server keeps the feed and 2,000 seen ids; one person's client finds the next videos (`ui/shorts-feed.ts`, 276 lines, no DOM, best candidate to share). If that phone goes to the background, another client has to take over.
- **A native pager needs:** previous / current / next from the shared state, thumbnails on the neighbours, a local slide confirmed or undone by the server, at most one cued neighbour, and pages locked until the new state arrives.

## 5. Voice and cameras

- **Pure logic:** cam-grid, cam-quality, cam-repair, speech-detector, sound-policy, `voicePartners` / `sameVoicePerson` (voice.ts:16-29), most of cam-links.
- **Touching WebRTC:** `voice-p2p.ts:738` and `live-p2p.ts:305` create the connection, `:754` / `:316` a `MediaStream`; the microphone and camera are opened at `:226` and `:471`.
- **Can the implementation be injected?** Microphone, camera and screen: yes, through options (`getMic`, `getCam`, `capture`). `RTCPeerConnection`: **not through an option, only as a global**. The unit tests replace it exactly that way (`voice-p2p.test.ts:190`), and `react-native-webrtc` (155.0.2, MIT) offers `registerGlobals()`, which sets the same names. So the class should run unedited. [READ both sources; not run]
- **Gaps in that library's source:** no `getSynchronizationSources`, so `levels()` returns 0 and the "who is talking" ring needs `getStats()`; no `sender.transport`, so someone leaving is noticed later. Both are guarded with `?.` and do not crash.
- `ui/voice.ts` (devices, push-to-talk, volumes, rejoining, camera tiles) is tied to the DOM and has to be rewritten.
- Room limits: 8 in voice, 6 cameras, 4 stream viewers. Everyone uploads a copy to everyone, which costs a phone battery and data.

## 6. Games

Every table game is decided on the server; the page only draws the state and sends moves. Drawing is plain DOM + CSS, with SVG art; only Draw & Guess uses a canvas for play. Difficulty and fit are my estimates. [GUESS]

| Game | Rules | Web UI + CSS | Drawn with | Native | Phone / tablet |
|---|---|---|---|---|---|
| Tic-tac-toe, Four, Reversi | 56, 63, 142 | 1,017 + 890 for all six boards | DOM grid | **S** | Good / good |
| Dama, Chess | 218, 383 | (same file) | DOM grid | **M** | Good / good |
| Backgammon | 235 | (same file) | DOM, own board | **M** | Tight / good |
| Quiz | 356 | 1,023 + 443 | DOM buttons | **S-M** | Good / good |
| Five Frames (solo) | 442 | 787 + 389 | DOM grid + keys | **M** | Good / good |
| Five Frames Duel | 276 | 928 + 352 | DOM | **M** | Good / good |
| Sea Battle | 369 | 1,387 + 562 | DOM grid, SVG ships, dragging | **M** | One sea at a time / good |
| Draw & Guess | 285 | 852 + 335 | Canvas, strokes as messages | **L** | Usable / best |
| Last Heart | 719 | 1,083 + 1,339 | DOM, heavy CSS animation | **L** | Tight / good |
| Window Garden | 545 | 1,103 + 390 | DOM + SVG | **M** | Good / good |
| Snack Bar | 765 | 1,617 + 459 | DOM + SVG | **L** | Good / good |

**First natively:** the six boards (one screen, one protocol, and the shared move generators already highlight legal moves), then Quiz, then Five Frames and the Duel. Sea Battle next; Draw & Guess and Last Heart last.

**Shortcut:** all games mount through functions such as `mountMatch(app, kind, gameId, name, avatar)`, so a web view could show them all. But no address opens a game alone (only `/r/<room>` and a few pages), so that needs a small new page.

## 7. Texts, themes, art, sounds

| Asset | Amount | Reuse |
|---|---|---|
| UI texts | **2,634 strings per language** (EN + TR): 1,348 in `i18n*.ts`, 1,286 in the chunks' own tables; ~76,000 English characters | As data: plain key/value with `{name}` slots, no HTML. The 1,286 sit inside UI files and need extracting. Some name keys, the mouse or the extension |
| Themes | 10; about 12 colours each | As data, but the values live in `styles.css` `[data-theme]` blocks |
| Theme scenes and mascots | 17 SVG, 224 KB | 6 files use filters; `react-native-svg` lists turbulence and displacement as not supported. Export those as bitmaps |
| Avatars | 31 SVG, 128 KB | Yes. Fetch unknown ids from the site, so old installs show new avatars |
| Game art | 85 SVG, 377 KB; ships as SVG strings | Yes; check the 151 `<text>` elements |
| Logo, mascot (six moods) | `logo.ts`, `mascot.ts` | Yes, `logoSvg()` / `mascotSvg()` return strings |
| Sounds | ~59, generated with Web Audio, no files | Render once to audio files. `sound-policy.ts` works unchanged |
| Fonts | 8 families, OFL 1.1, 17 `woff2` | Licence allows it; apps usually need the original TTF |

**Licences** (`apps/web/public/third-party-notices.txt`): word lists from ENABLE / SCOWL / Zemberek (Apache 2.0), word categories partly CC BY 4.0, quiz facts Wikidata CC0 and one CC BY 4.0 source. An app must show the same notices.

## 8. Logic trapped in the web UI

Candidates to share later. **List only, not a proposal to change files.**

| Piece | Where | Size | Worth sharing? |
|---|---|---|---|
| Room message handling (~40 types) | `room.ts:1906` | 435 | **Yes, first.** An app needs the same state store |
| Apply room state: choose, reuse, rebuild the player, stale-load guard | `room.ts:2574`, `:2345-2409` | ~250 | **Yes**, without the DOM part |
| Engine and connection set-up, refusal and lost-connection texts | `room.ts:1652, 1776` | ~90 | Yes |
| Voice control: rejoin, remembered choices, devices, limits | `ui/voice.ts` | ~500 of 1,626 [GUESS] | Yes, with the voice work |
| Feed runner | `ui/shorts-feed.ts` | 276, no DOM | **Yes, almost as is** |
| Chat: unread, mentions, private, reactions, older pages | `ui/chat.ts` | ~250 of 595 [GUESS] | Yes |
| Identity, saved rooms, per-room name, settings keys | `storage.ts` 395, `saved-rooms.ts` 76 | 471 | Partly. `load()` is **synchronous**: pick a synchronous native store |
| Table connection: hello, dead-line check, reconnect | `games/link-watch.ts` 162 + a `connect()` in six games | ~400 | Yes, one client for all games |
| Solo game loops and saves | `garden.ts`, `snack-bar.ts`, `five-frames.ts` | ~300 [GUESS] | Later |
| Rate a film, recap, streaming | `ui/film-rate.ts` 629, `ui/recap.ts` 856, `ui/live.ts` 381 | Mostly drawing | Later |

## Result

**Reusable share:** 28,651 non-test shared lines → 16,311 matter to a client → A 8,304 (51 %) + B 5,568 (34 %) = **13,872**. With WebRTC +1,493. With text files +2,872. Together ~18,200 of 72,047 client TypeScript lines (**25 %**), and 0 of 26,379 CSS lines.

**Smallest set for "a native client joins a room, plays a YouTube video in sync and chats":**
1. Shared `connection, clock, sync-engine, protocol, media, player` and what they import: 5,241 lines, 53 KB minified, 18 KB compressed. Used as they are.
2. Polyfills: a complete `URL`, `crypto.getRandomValues`.
3. A synchronous key-value store for `cid`, name, avatar.
4. A web view with the YouTube player and an adapter written like `vimeo.ts`: stamped samples, extrapolation, old reports dropped.
5. A state store redoing the parts of `handleMessage` for welcome, state, queue, members, chat, settings and errors.
6. Three screens: enter room, player, chat.
7. Reconnect when the app returns to the foreground (`connection.reconnect()`), and a clear "update the app" message for error `version`.

Server changes needed for this: **none**.

**Risks, largest first**
1. Protocol bumps lock out installed apps; the server accepts one version only.
2. The background: the system stops the app, the seat goes after 10 s, a feed runner or host disappears. The room may also wait for a phone that cannot play.
3. Late bridge messages during rebuffering seek the whole room.
4. Two clients drift apart unless the room logic of section 8 is shared: every feature gets built twice.
5. Per-IP limits behind mobile carriers, especially 10 searches a minute.
6. RN's `URL` silently breaks TikTok and some YouTube links.
7. Mesh voice with 8 people on a phone.

## What could not be checked

- Nothing ran on a phone, an emulator or in Hermes; the bridge table is a model.
- I did not open a room connection from RN itself. The answer rests on the server code and RN's source.
- Whether YouTube's player accepts a web view's address and autoplays with sound: not a code question, needs a device.
- Whether RN's `fetch` sends an `Origin` by itself (feedback, unsave).
- `react-native-webrtc`: only the TypeScript side of the main branch was read, not the native code.
- Sizes marked [GUESS] and all S/M/L ratings are judgement from reading.

## Sources

- **Repo [READ]:** `S/*`, `apps/server/src/{index,room,limits,ip-key,feedback,ghost}.ts`, `apps/server/wrangler.jsonc`, `apps/web/src/{room,storage,i18n,themes,sound}.ts`, `ui/`, `players/`, `games/`, `docs/internal/architecture/reference.md`, `docs/internal/research/start-speed.md`.
- **Web, all read 23 Dec 2026 [READ]:** RN 0.89.1 `Libraries/Blob/URL.js` and `WebSocketModule.kt` (github.com/facebook/react-native) · SocketRocket `SRHTTPConnectMessage.m` (github.com/facebookincubator/SocketRocket) · Hermes `doc/RegExp.md` (github.com/facebook/hermes) · `react-native-webrtc` `src/*.ts` (github.com/react-native-webrtc/react-native-webrtc) and registry.npmjs.org/react-native-webrtc/latest · `react-native-svg` `USAGE.md` (github.com/software-mansion/react-native-svg).
