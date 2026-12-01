# Security review 8: full pass over server, games, site, extension and the main flows (card SEC8)

> Date: 1 Dec 2026 (night pass). Code reviewed: `main` at `6747277` (after #867), covering everything since
> review 7 (`1183525`, 27 Nov), which is 123 commits: HOST1 #856, QA4 #848, EXT-FIX #855, CAM12 #859, VC6 #860,
> CAM13 #858, QA5 #854, FR2, GL3–GL6. Areas that had not changed were read again as well, because the card asks for
> everything.
> Role: 🛡️ Security (read-only).
> Method:
> - The checklist was CLAUDE.md §7 plus the questions in the SEC8 card.
> - The code was read in four parallel passes: Room object and protocol, game objects, website, extension. I
>   verified the key findings again in the code myself.
> - Proofs were run locally only: `wrangler dev` with raw-socket scripts (R8-1), node runs of the parsers and of the
>   game code path (R8-3), and a throwaway extension in the pre-installed Chromium (R8-4, R8-5). The proof scripts
>   live in the session scratchpad and are not committed.
> - Nothing was run against live or any third party. No piracy sites were opened.
> - Findings are not fixed here. The Planner turns them into cards (§6).

## Summary

**One high finding (R8-1), sent to the Planner at once.** The server keeps processing messages on a socket it has
already closed. A kicked person (or a flood-closed or refused one) whose client ignores the Close frame keeps
chatting, queueing and sending voice signals, and nobody can see or kick them again.

| # | Finding | Severity | Area | Card |
|---|---------|----------|------|------|
| R8-1 | A closed socket still acts: kicked, refused or flood-closed people keep chatting, queueing and signalling while invisible and unkickable | **High** | `apps/server/src/room.ts:566-640` | SEC8-1 |
| R8-2 | `vote` always writes storage and broadcasts the whole queue (up to ~239 KB) even when nothing changed; any guest, 4/s | Medium | `room.ts:2572-2588` | SEC8-2 |
| R8-3 | A browser id `__proto__` (allowed by `CLIENT_ID`) pollutes `Object.prototype` in five game objects | Medium | `protocol.ts:852`; `poker.ts:197`, `sea.ts:207`, `duel.ts:242`, `quiz.ts:313`, `draw.ts:~312` | SEC8-3 |
| R8-4 | A film page can navigate the overlay's inner frame to another room of our site, and `shell.ts` answers it with the person's settings (name, avatar, browser id) | Medium | `apps/extension/src/shell.ts:199-206`; `apps/web/src/storage.ts:18` | SEC8-4 |
| R8-5 | Fake (untrusted) key events from the film page start push-to-talk (the mic opens in the room tab) and other room shortcuts | Medium | `apps/extension/src/content.ts:693-759` | SEC8-5 |
| R8-6 | `leaveAlias()` builds the target from `location.pathname`: `//evil.example` on an alias becomes an open redirect that hands over all of localStorage, `cid` included (latent: no alias today) | Medium (latent) | `apps/web/src/domain-move.ts:54-75` | SEC8-6 |
| R8-7 | The overlay's `chrome-extension://` address leaks into the film page's DOM; the page can frame its own copy and take over the shell port | Low | `content.ts:460`, `background.ts:484-501` | SEC8-4 |
| R8-8 | The SEC7-2 attribute guard has bypasses: a burst of changes, wrapping the iframe, or covering it from the top layer | Low (R7-2 part) | `content.ts:514-538` | SEC8-7 |
| R8-9 | `#swm-cover` is honoured on any top-level page, outside a room: a site can detect the extension and briefly cover itself | Low | `content.ts:865-916` | SEC8-7 |
| R8-10 | The IP key uses the full IPv6 address, so one /64 gets around every per-IP limit | Low | `apps/server/src/ip-key.ts:33-34` | SEC8-8 |
| R8-11 | Film rating: one person can answer many times by reconnecting with new browser ids, and `answers` / `expect` have no cap | Low | `room.ts:972-987` | SEC8-2 |
| R8-12 | `/api/rooms/:id/info` shows names and the playing title even when "ask before letting people in" is on | Low | `room.ts:494-509` | SEC8-8 |
| R8-13 | VC6 `heal` resets the camera sender on every message from the peer (no debounce): a peer can make your camera stutter ~6×/s | Low | `packages/shared/src/voice-p2p.ts:652-656, 842-847` | SEC8-10 |
| R8-14 | `isShell` trusts any `chrome-extension://` parent, not only ours | Low | `apps/web/src/storage.ts:18-19`, `main.ts:126-133` | SEC8-4 |
| R8-15 | A `/#move=<code>` link merges another person's data (saved rooms, emoji, game saves) without the receiver confirming; names are not cleaned and the emoji check lets SVG through | Low | `apps/web/src/ui/move-device.ts:262`, `packages/shared/src/move.ts:110,141` | SEC8-10 |
| R8-16 | `script-src https://www.youtube.com` allows the whole host | Low | `apps/web/public/_headers:12,19` | SEC8-10 |
| R8-17 | Static pages (help, privacy, terms, thanks, extension, offline) can be framed by any site | Low | `apps/web/public/_headers` | SEC8-10 |
| R8-18 | Bug: Sea Battle and Duel tables get stuck when a seated player leaves (the seat is never freed) | Low (bug) | `sea.ts:300,344`; `duel.ts:360,436` | SEC8-9 |
| R8-19 | Bug: Stub's moves run on a bare `setTimeout` (§7); Sea can stall after an eviction | Low (bug) | `game.ts:364,378`; `sea.ts:442` | SEC8-9 |
| R8-20 | Bug: a newcomer who takes a departed Duel seat mid-match inherits its match wins | Low (bug) | `duel.ts:436-447` | SEC8-9 |
| R8-21 | A seated Sea / Duel player can get the watcher view (all ships, all letters) with a second identity | Low | `sea.ts:518`, `duel.ts:515` | SEC8-9 (decision) |
| R8-22 | Info items: content scripts can read the session / local stores; EXT-FIX gaps; Quiz `qid` and the Duel daily word are computable from the public repo; table ids act as bearer tokens; Draw undo resends the drawing; `waitTimer`; Realtime `fetch` without a timeout; doc drift on the "IP notice"; `sw.js` offline cache; privacy-page gaps; live headers not verified from here | Info | §4 | SEC8-11 |

**Review 7 on `main`:**
- R7-1 is **fixed**: `background.ts:563-566` follows a cross-site hop only while `shell.landed === null`, and
  `:579` marks it as `strayed`.
- R7-2 is **partly fixed**: `content.ts:476-538` `guardShell`. What is left is R8-7 and R8-8.
- R7-4 is **fixed**: `autoDiscardable` is set back in `endShell` (`background.ts:200-201`), and `name` has been
  removed from `SiteGoMessage`.
- R6-2 and R6-4 are still open from review 7. They were not re-checked in depth tonight, so they are carried over
  in SEC8-11.

## 1. Server: Room object, Worker and protocol

### R8-1 · A closed socket keeps acting (High)
**Where:** `apps/server/src/room.ts` `webSocketMessage` (`:566-640`).

**Cause:**
- The handler never checks `ws.readyState`.
- The server closes a socket in these places, and none of them marks the attachment as gone:
  - `kick` (close 4003, ~`:2338`)
  - the knock refusal (~`:1420`)
  - `closeFlooder` (1008, `:583`)
  - `replaced` (4005) and `stale`
- Messages that arrive on that CLOSING socket still run the full handler with the old attachment (`name` set,
  `voice` set).
- Every list the host sees uses `openSockets()`, which returns OPEN sockets only. That covers `members`, `isHost`,
  `kick` and the per-IP count `ROOM_IP_CONNECTIONS` (`:553`).

**Proof:** local `wrangler dev`, with a raw TCP WebSocket client that never answers Close.
- Alex (host) kicks Sam. Sam receives `error kicked` and Close 4003, ignores both, and keeps sending.
- For 30+ seconds, until the test was stopped, Alex kept receiving Sam's `chat` lines and `queue` changes "by Sam".
- The same happens after a flood close: 200 pings, then `flood` and Close 1008. Three seconds later Sam's chat lines
  were still broadcast.

**Impact:**
- **The kick, the host's only moderation tool, does not work against a scripted client.** The ghost is not in
  `members`, and `kick` only searches `openSockets()`, so the host can't see it or remove it.
- **Voice is exposed (inferred from the code, not run in a browser).** Its `signal` messages are still relayed to
  voice members, because the attachment still has `voice` (`:689-696`). The client (`voice-p2p.ts` `receive`) answers
  an offer with the microphone attached and does not check the sender against the member list. A kicked person can
  probably listen to voice while invisible.
- **The per-IP cap is bypassed.** Ghost sockets aren't counted per IP, so one address can hold any number of
  message-sending ghosts. This brings back the quota-burn risk of CF-1.

**Fix:**
- `if (ws.readyState !== WebSocket.OPEN) return;` at the top of `webSocketMessage`, after the keepalive answer.
- Before `close()` in `kick`, the knock refusal and `closeFlooder`, set `refused` (or clear `name` / `voice`) on the
  attachment. Then even a message already in flight is dropped by the existing `refused` branch.
- Add the same guard to the six game objects. They use the same `openSockets()` pattern; for example, a socket
  closed by the flood guard in Draw should not keep drawing.
- On the client, `voice-p2p.ts` drops an `offer` from a connection id that is not in the latest `members`.
- e2e: kick a raw client that ignores Close and check that nothing it sends afterwards reaches anyone. Do the same
  after a flood close.
- Test Lab hook: `room.ghostKick` (lab-server only: a socket that ignores Close; the readout counts messages
  broadcast after the kick, which must be 0).

### R8-2 · `vote` amplification (Medium)
**Where:** `room.ts:2572-2588`, handled at `:648`.

**What happens:** every `vote` runs `storage.put({ room, voters })` and broadcasts the full queue, even when the
voter set did not change. Votes are allowed in locked queues and with host-only playback.

**Size (measured in node):**
- An enqueue with a 2,048-character html5 link is accepted (2,097 bytes; it passes `isPublicMedia`).
- A full 100-item queue message is **238,937 bytes**.

**Cost:**
- One guest connection may send 4 votes/s (`commandLimit`). That is about 4 × 239 KB × 49 recipients ≈ 47 MB/s out
  of the object, plus 4 storage writes/s.
- Twelve connections per IP in one room make twelve times that.
- Phones in the room drop their connection, and the writes count against the Free plan's 100k rows/day.

**Fix:**
- Return early when the set did not change.
- Add a per-person (`keyOf`) vote limiter, for example 1/s.
- Broadcast a small `{ t: 'votes', order, counts }` instead of the whole queue (protocol: optional, or a bump).
- Optionally cap the url and title length that goes out in queue broadcasts.
- `rename` also broadcasts when nothing changed (minor; same early return).

### R8-10 · IPv6 /64 rotation (Low)
**Where:** `ip-key.ts:33-34`.

**What happens:** `ipKey` hashes `CF-Connecting-IP` exactly as it comes. Every per-address control treats one
address as one actor: `CONNECT_LIMIT`, `ROOM_IP_CONNECTIONS`, `SEARCH_LIMIT`, the per-IP YouTube budget,
`UploadGate`, `FallbackGate`, `FEEDBACK_LIMIT`, `KNOCKS_PER_IP`. One IPv6 /64 gives 2^64 keys.

**Impact:**
- The global caps still hold (YouTube daily budget, upload budget, feedback 50/day).
- But one /64 can spend those caps for everyone and switch search, uploads or feedback off for the day.

**Fix:** when the address contains `:`, key on its first four groups (the /64).

### R8-11 · Film-rating ballot stuffing (Low)
**Where:** `room.ts:972-987`.

**What happens:** answers are keyed by `keyOf`, which is a browser id the client chooses. Each reconnect with a new
`cid` answers again, and `expect.push(key)` grows. Stars, picks and words can all be stuffed. The lists live for
the poll's hour and are bounded only by `CONNECT_LIMIT`, and not even by that with R8-10.

**Fix:**
- Accept answers only from keys present at `rate-start`, or that joined since, capped at `MAX_MEMBERS`.
- Cap `answers` at `RATE_PEOPLE_MAX * 2`.
- Optionally one answer per IP key.
- `vote` has the same pattern (12 connections per IP give 12 votes); the same fix applies.

### R8-12 · Room info shows names behind the door (Low)
**Where:** `room.ts:494-509`.

**What happens:** anyone with the room id gets up to three names, the count and the playing title. The comment says
"anyone with the link could join and see the same", which is no longer true when `settings.knock` is on.

**Fix:** when `knock` is on, return only `online` (or nothing).

### R8-7 (server part) · Small items (Info)
- `waitTimer` is a bare `setTimeout` (`:2411`). It is kept on purpose, and the alarm also covers it.
- `gift.to` is any string of up to 40 characters (`protocol.ts:1244`). It is only compared, so it is harmless.
- The Realtime `fetch` has no timeout (`realtime.ts:33`).
- A host without a `cid` (key `i:<id>`) can never come back to a saved room (`:1862`). This needs a very old client.

### Checked and sound (server)
- **Validation:**
  - Every case in `parseClientMessage` (`protocol.ts:1152-1342`) builds a new object from typed, length-checked,
    range-checked and enum-checked fields.
  - The only spreads are of the parser's own output (`cleanRateAnswer`, `cleanFeedIn`, literals).
  - Size gates: 4,096 bytes normally, 24,000 for rtc / signal, about 282 KB for an image.
- **Rate limits:**
  - Per connection: `flood` 20/s (120 burst), `commandLimit` 4/s, chat, older chat, delete, rtc, signal and tv.
  - Per person: reactions, home, tips, gifts, TV link, recap ask, person and pair signal limits.
  - Per IP: stickers and images, plus `UploadGate`.
  - At most 12 sockets per IP per room, and `CONNECT_LIMIT` 60 per minute.
- **Host, owner and acting host (HOST1, QA4):**
  - `hostKey` is set only by the first join, and moved only by `moveHostKey` (one-time rooms after the grace) or by
    `make-host` from the real owner.
  - A saved room never moves its key. The acting host gets playback and room rules only.
  - `settings.saved` / `name` need `keyOf === hostKey`, and `unsave` needs the owner's `cid`.
  - The `owner` flag is computed only by the server (`welcome` `:1874`, the `owner` message `:2280`); a client
    cannot claim it.
  - Reusing `hello.prev` needs the same `cid`.
  - The e2e `host.mjs` HOST1 and QA4 cases passed locally (§5).
- **Bans:** by `cid` (and `cid` + name for the same browser). After a kick, the HTTP fallback answers 410. The
  WebSocket path is the gap (R8-1).
- **Storage:**
  - Capped: bans 200, admitted 500, memberIds 200, tvTokens 50, chat 1,000, images 12, stickers 24, pins 50 per
    video, history 30, played 30, queue 100, voters ≤ 50 per item, feedMemory 2,000, stats 30, tables 4.
  - Not capped: film-rating answers (R8-11).
  - The alarm's `deleteAll` runs after 24 h empty (30 days for a saved room).
- **Body reads:** every request body read uses `readCapped`. There is no `request.json()`, `text()` or
  `arrayBuffer()` in `apps/server/src`.
- **Alarms:** one `scheduleAlarm` (`:1533`) covers waits, the empty TTL, images, the schedule, tables, fallback
  sweeps, stats, film rate, recap show and seats.
- **HTTP fallback:**
  - Session ids are 128-bit random and format-checked; `FALLBACK_LIMIT` is 1,200/min.
  - Bodies are capped at 1.1 MB, 40 messages per batch.
  - Queues are capped at 11 MB per session and 24 MB per hub.
  - 3 sessions per IP per object, plus the `FallbackGate` lease.
  - `X-SWM-Ip` / `X-SWM-Lease` sent by a client are stripped.
  - Every message runs the same `webSocketMessage` (so the R8-1 fix covers it as well).
- **Feedback:**
  - The GitHub token appears only in the outgoing header.
  - An Origin is required, the body is capped at 8 KB, and the limits are `FEEDBACK_LIMIT` 3/min plus the gate
    (3 per IP per hour, 50 per day).
  - Text is fenced. `@`, `#123`, `GH-123` and backtick runs are neutralised, and the title drops `` `*_[]<> ``.
- **Search quota:**
  - Origin is checked and the cache is read first.
  - `SEARCH_LIMIT` is 10/min, plus a per-IP and a global daily unit budget and a 10-minute "quota" cache.
  - oEmbed titles cost no quota.
- **Film rating (FR2):**
  - Only the host or acting host starts and ends a poll. It is deleted after 1 h.
  - Stars are 0.5–5 in half steps; picks are ids, tallied only for people present; the word goes through
    `cleanText` (24).
  - Clients get counts only, plus each answerer's own stars by name (by design). Answer keys never leave the server.
- **Voice signalling (VC6):**
  - Signals are relayed only within the room, between two voice members (or streamer and viewer).
  - Limits apply per connection, per person and per pair (6/s).
  - Size caps: SDP ≤ 20,000, candidate ≤ 1,000, message ≤ 24,000.
  - The gaps are R8-1 and R8-13.

## 2. Game objects

### R8-3 · `__proto__` as a browser id pollutes `Object.prototype` (Medium)
**Where:** the parser and the game objects.
- `CLIENT_ID = /^[A-Za-z0-9_-]{8,40}$/` (`packages/shared/src/protocol.ts:852`) accepts `__proto__`, `constructor`,
  `hasOwnProperty`, `toString`.
- The game objects use the id as a key of a plain `{}`:
  - `poker.ts:195-201`, `sea.ts:207-211`, `duel.ts:242-244` run
    `const person = d.people[key] ?? {…}; person.name = …; person.avatar = …`.
  - `quiz.ts:313-316` also sets `.seen`.
  - `draw.ts` (~`:312`) does the same.

**Proof (node, same code path):** a `hello` with `cid: '__proto__'` and the name Mallory gives:
- `({}).name === 'Mallory'` and `({}).avatar === '🐱'`
- `Object.keys(people)` is `[]`
- `d.people['__proto__']` is `Object.prototype`, which is truthy, so the later check `!this.data.people[me.key]`
  passes. The player is accepted with `pid === undefined`.

**Impact:**
- The pollution lasts for the life of the isolate. Other Durable Objects in that isolate can share it.
- Every object without its own `name` / `avatar` / `seen` / `score` then reads the attacker's values.
- Draw: a correct guess sets `Object.prototype.score = NaN`.
- Poker: the player is seated with no `id`, which breaks rendering at that table.
- Quiz: a `joker` throws a `TypeError`.
- The Room object keys its records `c:<cid>` / `i:<id>` (`keyOf`, `room.ts:237`), so it is not affected that way.
  Its `memberIds[hello.prev]` lookup reaches `Object.prototype` for `prev: '__proto__'`, but the `cid` and age
  checks then fail. Still worth the same hardening.

**Fix:**
- Tighten `CLIENT_ID` to what `clientId()` actually makes: 24 lowercase hex (`apps/web/src/storage.ts:325`), i.e.
  `/^[a-f0-9]{24}$/`. First check whether older clients ever made other forms; if they did, at least reject the
  `Object.prototype` names.
- Defence in depth: build the keyed records with `Object.create(null)` or as `Map`s, or prefix keys (`c:`) as the
  Room object does. Records: `people`, `answers`, `used`, `fifty`, `armed`, `streak`, `matchWins`.
- vitest: every `parse*Message` rejects `cid: '__proto__'`.
- e2e: a game hello with that `cid` is refused.

### R8-18 · Sea Battle and Duel tables get stuck (Low, bug)
**Where:** Sea Battle (`sea.ts`) and Duel (`duel.ts`).
- Sea: a start needs every seated player ready (`:300`). Only a newcomer can take an offline seat (`:344`). There is
  no `stand`, and seats only grow.
- Duel: the same pattern in `allReady` (`:360-362`) and `sit` (`:436`).

**Steps:**
- Three people sit at a Sea table while placing ships, then one closes the tab. The other two can never start, and
  Stub is refused because there are more than 2 seats.
- During play, if it is the departed player's turn, Sea has no turn timer, so the game never moves.
- In Duel, with 3+ seats and no time limit, the departed board is never "done", so the game never ends.

**Fix:**
- From the alarm, drop or skip seats whose owner has been offline longer than a grace period (as Quiz / Draw
  `FEW_GRACE_MS`).
- Skip offline seats in the ready check and in the turn order.
- Or let a seated player remove an offline seat.

### R8-19 · Stub on a bare timer (Low, bug)
**Where:** `game.ts:364,378` and `sea.ts:442` use `await new Promise(done => setTimeout(done, wait))` before the
bot's move.

**Problem:**
- An eviction or deploy in between loses the move. This goes against §7 "Durable work runs from the object's alarm".
- Classics recovers on the next `hello`.
- Sea's `hello` only calls `broadcast()`, so the table waits until someone sends `bot` / `sit`.

**Fix:** store `botAt` and run it from `scheduleAlarm`. At least, call `botTurn()` from Sea's `hello`.

### R8-20 · Duel match wins inherited (Low, bug)
**Where:** `duel.ts:436-447`.

**What happens:** `sit` between the games of a best-of-3 does not reset `d.matchWins[free]`, so the newcomer starts
with the departed player's wins.

**Fix:** reset `matchWins[free]` when the seat changes owner, or refuse `sit` until the match is done.

### R8-21 · Watcher view from a second identity (Low, product call)
**Where:** `seaShipsVisible` (`sea.ts:518`) and `duelWordsVisible` (`duel.ts:515`).

**What happens:** these show every fleet and every board to anyone who has no seat (the owner's call of 15 Nov:
"they are friends"). The key falls back to `conn:<id>` when `cid` is left out. So a seated player can open a hello
without a `cid` from devtools, or an incognito tab, and see the opponent's ships live.

**Fix:** a product decision. Either show ships to watchers only after the game, or after a delay, or keep it as it
is and write the cheat path down in the reference.

### Info (games)
- **Quiz:** `state.qid` (`quiz.ts:715`) is the bank index. The bank is public and lists the right option first, so
  the answer can be looked up before the reveal. Drop `qid` from `state` and send "seen" ids at the reveal.
- **Duel:** the day's first word (`duelAnswer(day, …)`, `duel.ts:289`) can be computed from public seeds. A secret
  server-side salt would close this.
- **Table ids:** they are 48-bit bearer tokens. A person kicked from the room keeps any table id they saw, and the
  game objects do not check room membership.
- **Draw:** undo / redo resend the whole drawing (up to 60k points) to up to 40 sockets. `undoLimit` is keyed by
  connection (`me.id`); keying it by `me.key` closes the multi-tab gap.
- **Quiz:** picks use `Math.random`. Nothing secret depends on them.

### Checked and sound (games)
- **Parsing:** every game message goes through a strict parser that builds a new object, with raw size caps
  (2,000 / 1,000 / 2,200 / 4,000):
  - Strokes are rebuilt by `cleanStroke`, guesses go through `cleanText(…, 40)`, names through `cleanName`, and
    avatars through an allow-list.
- **Limits:**
  - One flood guard per socket, plus per-connection `RateLimiter`s. Draw has its own budgets for strokes, guesses
    and undo.
  - Caps on sockets (30 / 40), people (60), players, points and seats (6).
- **Alarms:** game phase timers run from `scheduleAlarm`. Late answers are refused because `advance()` runs before
  the message is applied.
- **Authority:** the seat always comes from the server-side key. Turn checks run in Poker `act`, Sea `shot` and the
  Draw drawer actions. Start / settings / reset need the table host.
- **Hidden information:**
  - Poker hole cards go only to their owner, and the deck is never sent.
  - Quiz `correct` is sent only at the reveal.
  - The Draw word and choices go only to the drawer, and `close` goes only to the guesser.
  - Sea `places` go only to their seat, and the Duel answer only after the game.
  - No `cid` or IP hash is broadcast.
- **Client:** every game socket uses `openSocket`. `innerHTML` in `apps/web/src/games` is only for fixed templates
  and our own SVG.

## 3. Website and extension

### R8-4 · A film page can swap the room inside the overlay and get the person's settings (Medium)
**Where:**
- `shell.ts:199-206` accepts any message from `frame.contentWindow` whose origin is `SITE_ORIGIN`, and answers
  `store-hello` with `readStore()`.
- `apps/web/src/storage.ts:18` (`isShell`) only checks that the parent is some `chrome-extension://` page.

**Cause:** a top page may navigate any frame nested inside it, including the inner frame of an extension frame.

**Proof (local Chromium):**
- Setup: a web-accessible extension page with `use_dynamic_url` frames origin B.
- The top page at origin A runs `…contentWindow.frames[0].location = 'http://B/evil.html'`.
- The navigation works. The extension page sees a new `load`, and messages from the new document arrive from the
  same `contentWindow` with origin B.

**Attack:**
- The film page sets the inner frame to `<site>/r/ATTACKERROOM?shell=1&alt=1`. Our site loads in shell mode and
  sends `store-hello`, and `shell.ts` answers.
- The person is now in the attacker's room under their own name and avatar, with their browser id sent to that
  room's server object.
- The overlay shows the attacker's room, while its Join voice still sends `voice-cmd join` to the real room tab.
- `shell.ts:136-137` names exactly this threat in a comment.
- Other people never see the browser id itself (the server rule holds). But the person is put into a room they did
  not choose, and a host there can ban that browser.

**Fix:**
- `openSite` adds a one-time random token to the inner frame's fragment (`#swm=<nonce>`). The page can't read a
  cross-origin fragment.
- The site in shell mode reads the token and sends it, with its room id, in every message to the shell.
- `shell.ts` drops any message whose token or room id doesn't match, resets `frame.src`, and never answers
  `store-hello` for it.
- Also pin `isShell` to our extension id(s), which closes R8-14: another installed extension could frame
  `/r/<id>?shell=1` from its own page.
- Test Lab / harness: `ext.shellNav`, which navigates the inner frame from the film side and checks that `store` is
  never posted to it.

### R8-7 · The overlay's address leaks; a page can take over the shell port (Low)
**Where:** `content.ts:460` puts `chrome.runtime.getURL('shell.html')` into the `src` of an iframe in the page's DOM.

**What happens:**
- With `use_dynamic_url` that address stays the same for the whole browser session, so the page can read it.
- The page can then frame its own copy. The background accepts the new port, because `isShellPage(sender.url)`
  passes and the tab matches (`background.ts:484-501`).
- The background replaces `shell.port`, so the real overlay goes dead.
- The page's copy, whose styles the page controls, gets the real room. Full clickjacking is then possible, and
  `guardShell` never sees it.
- The same address also lets that site detect Seatlit on later visits in the same browser session.

**Fix:**
- The background makes a nonce for each shell open and sends it with `shell-open` to the top-frame content script.
- The content script posts it to the shell iframe (target origin = the shell's origin), and `shell.ts` sends it in
  `hello`.
- The background accepts only a matching nonce and refuses a second live shell port for the same tab.

### R8-5 · Fake key events start push-to-talk (Medium)
**Where:** `content.ts:732-759` (keydown / keyup) never checks `event.isTrusted`, and neither does `mousedown` /
`touchstart` (`:693-722`).

**Proof (local Chromium):**
- The page runs `window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyV' }))`.
- The content script's capture listener receives it with `isTrusted === false`.

**Path:**
1. The content script sends `{ type: 'key', ptt: true, code }`.
2. The background passes it on (`:298-302`) to `shell.ts` and then to the site.
3. The site dispatches a keydown (`apps/web/src/room.ts:2677`).
4. `ui/voice.ts:1599-1603` runs `talk(true)`, and `remoteCmd('talk-on')` opens the mic in the room tab.

**Who is affected:** anyone in voice with push-to-talk on while the room view is open. The page knows the key,
because `layout.ptt` is pushed to every frame, and it never needs to send keyup. Fake 1–8 / P / Enter keys also
send reactions, pins and chat focus as the person, and a fake `mousedown` changes the `lastClick` ad-redirect logic.

**Fix:** `if (!event.isTrusted) return;` in those listeners, plus an embed-harness case: a fake keydown from the page
never reaches the site.

### R8-8 · Ways around the attribute guard (Low)
**Where:** `content.ts:514-538` watches only the iframe's own attributes.

**Ways around it:**
1. More than 20 changes in one second make the guard stop answering (`:532`). In `open` / `bar` modes nothing
   re-applies the style later, so a final `opacity: 0` stays.
2. Wrapping the iframe in a `div` with `opacity: 0` is not an attribute change. `reattachTimer` only acts when the
   iframe is detached.
3. A top-layer decoy (`popover` / `<dialog>`) with `pointer-events: none` covers the overlay while clicks pass
   through to it.

**Fix:**
- Keep restoring on a timer during a burst.
- Re-append when `shell.parentNode !== document.documentElement`.
- For (3), only the site can tell: an IntersectionObserver v2 check (`trackVisibility: true`) on Join voice, camera
  on, unmute and the room's ▶ / ⏸ in shell mode. This was option 2 of SEC7-2; `trackVisibility` is still nowhere in
  `apps/web/src`.

### R8-9 · `#swm-cover` outside a room (Low)
**Where:** `content.ts:865-916` covers the page and removes `#swm-cover` from the address on any top-level page,
with no room check.

**What a site can do:**
- Load `https://site/x#swm-cover`. An inline script sees an empty hash and a `[data-swm-cover]` element, so it knows
  Seatlit is installed. This undoes review 7 §2's "detection closed".
- The cover also swallows clicks until `checkSessions` removes it (at most 8 s).

**Fix:** honour the mark only when the tab's address matches the session `target`, for example with a per-open
random fragment recorded by the background.

### R8-6 · Open redirect with localStorage handoff on an alias (Medium, latent)
**Where:** `apps/web/src/domain-move.ts:54-75`.

**What happens:**
- `new URL(location.pathname + location.search, SITE.origin)`: on `https://<alias>//evil.example/x`, the pathname is
  `//evil.example/x`, which `new URL` reads as protocol-relative and resolves to `https://evil.example/x`. Checked
  in node.
- Line 75 then appends `#handoff=` with every localStorage key except the move keys. That includes `cid`, which is
  the room owner credential (`hostKey` = `c:<cid>`), `swm:labPass`, `tvLink` and the per-room identities.
- The `alreadyHandedOff` branch (`:57`) is a plain open redirect.

**Why latent:** `site.config.json` has `"aliases": []`, so `onAlias()` is never true today. It goes live with the
custom-domain move (`docs/internal/custom-domain.md`).

**Fix:**
- Build the URL from `SITE.origin` and set `pathname` with the leading slashes collapsed
  (`.replace(/^[\/\\]+/, '/')`).
- Assert that `target.origin === SITE.origin` before `replace`.
- Leave `cid` and `swm:labPass` out of `extra` if the move code already carries what is needed.
- Unit tests for `//evil.com` and `/\evil.com`.
- **This card must land before any alias goes into `site.config.json`.**

### R8-13 · Heal without a debounce (Low)
**Where:** `voice-p2p.ts:652-656, 842-847`.

**What happens:** every `heal` from the peer calls `resetCopy`, and level 2 restarts the video sender. Only the
renegotiation is debounced (`HEAL_DEBOUNCE_MS`, 3 s). Within the per-pair limit (6/s), a peer can make your camera
stutter. This is griefing inside one room, nothing cross-room.

**Fix:** debounce `resetCopy` per pair the same way.

### R8-14 / R8-15 / R8-16 / R8-17 · Small site hardening (Low)
- **R8-14:** `isShell` trusts any `chrome-extension://` parent (`storage.ts:18-19`). Pin it to our ids (see R8-4).
- **R8-15:** `/#move=<code>` (`app.ts:104-109`, `move-device.ts:262`) connects and merges at once.
  - An attacker opens the sender side and sends the victim the link. The victim then receives saved rooms (with
    `mine: true`, which only shows 👑 and gives no power), emoji (`move.ts:141` lets `data:image/svg+xml` through;
    shown only in `<img>`, so no script), game saves, and a name or avatar if the victim has none.
  - Room names are cut to 60 but not cleaned (`move.ts:110`).
  - Fix: ask "Take … from the other device?" before `save()`; use `STICKER_DATA` and `cleanText` in `mergeMove`.
- **R8-16:** `script-src https://www.youtube.com` (`_headers:12,19`) allows any script on that host to run in our
  origin, which can read `cid`. Fix: list exact paths (`/iframe_api`, `/s/player/`) and check that the widget still
  loads.
- **R8-17:** the static pages have no `frame-ancestors`, and they don't run `main.ts`'s frame check. Fix:
  `frame-ancestors 'none'` for those exact paths. The overlay never frames them.

### Checked and sound (site and extension)
- **HTML sinks:**
  - `innerHTML` in `apps/web/src` only takes our own constants, numbers and SVG (`room.ts:230,378`,
    `home.ts:363,509`, games, `move-device.ts:160`).
  - No `eval`, `new Function`, `document.write` or `srcdoc`.
  - `el()` writes text nodes.
  - There is no `innerHTML` at all in `apps/extension`.
- **Links:**
  - Chat links (`ui/links.ts:15-21`) are http(s) only, with `rel=noopener noreferrer nofollow` and a "leaving"
    confirm.
  - Queue URLs come from `cleanMedia` (http(s)); radio / html5 are https only.
  - Every `target=_blank` and `window.open` uses `noopener`.
- **`cleanText`:** the server re-cleans names, room names, chat, pin notes, feed, titles (oEmbed `cleanTitle`), the
  film-rating word and game guesses. Emoji must match the raster-only `STICKER_DATA`, and SVG is rejected (tested
  in `protocol.test.ts:226`).
- **CSP:**
  - No `unsafe-inline` / `unsafe-eval` in `script-src`.
  - `object-src 'none'`, `base-uri 'none'`, `form-action 'self'`.
  - `frame-src` is an exact host list. `connect-src 'self'` (plus `https:` on `/r/*` for hls, see R6-2).
  - `nosniff`, `Referrer-Policy` and `Permissions-Policy` are set.
  - Checked on local `wrangler dev` (8787).
- **Frames:** `main.ts:118-133` with `ancestorOrigins`; Firefox fails closed.
- **postMessage:** the Twitch / TikTok / SoundCloud / Vimeo listeners check origin **and** source. The bridge checks
  `event.source === window` and the origin.
- **Call window (CAM12, `ui/cam-pip.ts`):**
  - No scripts of its own. Its DOM is built with `createElement`, and names are written with `textContent`.
  - Avatars are same-origin SVGs. The window inherits the opener's CSP.
  - It closes when the call ends. A kick calls `voice.end()` → `callChanged` → `syncCall` (read in code, not run).
- **Lazy privacy gates:** `voice-check.ts` fails closed (`voice.ts:49-53,1469,1526`), and `first-steps.ts` fails
  closed (`room.ts:3160`).
- **Test Lab:**
  - On live it needs `?debug=<code>`, checked by `/api/lab/check` against `LAB_CODE`, or a stored 30-day
    `swm:labPass`.
  - Never in the shell.
  - Server powers need `SWM_LAB_SERVER` plus localhost. None of the three lab variables is in `wrangler.jsonc` or the
    workflows.
- **Browser storage:**
  - No `hostKey` is stored on the client. The credential is `cid` (96 random bits).
  - Other bearer-like values: `swm:labPass` (30 days) and `tvLink` (12 h).
  - No IndexedDB.
- **Extension manifest** (`build.mjs:43-87`):
  - Permissions are `storage` and `scripting`, plus `<all_urls>` for content scripts.
  - No `tabCapture`, `webRequest`, `externally_connectable` or External listeners.
  - `exclude_matches` covers our site, and `site-bridge` runs in the top frame only.
  - The only web-accessible resources are `shell.html` / `shell.js`, with `use_dynamic_url` (but see R8-7).
- **Background:**
  - `site-go` needs our origin, the top frame, `ROOM_ID_PATTERN` and http(s), never our own origin.
  - The bridge port needs our origin and the top frame.
  - `navigate` is http(s) only and never moves a room tab.
  - No handler acts on a tab id the sender names or opens `javascript:`, `chrome:`, `file:` or `data:`.
  - The only MAIN-world injection is `fullscreen-guard.js`, and only in tabs with a room.
- **Forbidden behaviour:** no `window.open` wrapper, no ad skipping, no ad-block list, no `tabCapture`.

## 4. Privacy (KVKK / GDPR) and info items

**What goes to other people.** Every outgoing message type was listed:
- `welcome` and `members` carry `id`, `name`, `avatar`, `client`, `voice{…}`, `ad`, `live`, `watching`, `tv`,
  `table` and `pk` (a salted hash per room).
- `welcome` also has an `owner` boolean, true only for the owner.
- `members` has `ownerAway`.
- Pins carry `by{id, name, avatar}`, with `owner` stripped (`room.ts:2232`).
- `bans` go to the host only, `knocks` to the acting host only, and `recap-ask` to the host only.

**Never sent to any client:** `cid`, the IP hash, `hostKey`, sticker owners, `voters`, pin owners, rating answer
keys, chat owner tags, Realtime session ids, `memberIds` and `tvTokens`. The e2e line "the removed list reached the
host (browser id hidden)" passed.

The only gap toward people outside the room is R8-12.

**Info items (SEC8-11):**
- **Session store (`background.ts:31`):** content scripts can read `chrome.storage.session` (room ids, targets, room
  tabs for every film tab). They can always read `chrome.storage.local` (`cid`, identities). Only the isolated world
  keeps page scripts out, so a compromised renderer on any site could read room ids. `restore()` (`:161-169`) takes
  a `roomId` without `ROOM_ID_PATTERN`.
  - Fix: content scripts ask the background through a message, the session area goes back to trusted contexts, and
    `ROOM_ID_PATTERN` is checked in `restore()`.
- **EXT-FIX (#855):** it can't be triggered from a film page. A second bridge that arrives after the 2.5 s window is
  missed until a reload, and a `browser-reset` `askStore` inside that window counts twice. Neither is a security
  issue.
- **Privacy page (`privacy.html#device`):**
  - It doesn't say that the browser ID also proves you own your rooms (it does, through `hostKey`).
  - The one-tab `sessionStorage` `start:<id>` (a shared link) is not listed. Add both, EN + TR (LEGAL2 owns
    `privacy.html` tonight, so this goes to the Planner, not into that PR).
- **Doc drift:** card SIMP1 removed the IP notice, but `ui/voice.ts:186`, `ui/lazy.ts:9` and CLAUDE.md §7 "Lazy
  chunks" still name it as the privacy-gating chunk. The real gate today is `voice-check.ts`. The CLAUDE.md line is
  the Planner's.
- **`sw.js`:** it keeps `offline.html`, `offline.js` and `logo.svg` in the cache (`swm-offline-2`) for the offline
  page. This is documented in the file. §7 says "never caches files", so the rule could name that exception.
- **No `Cross-Origin-Opener-Policy`.** Optional: `same-origin-allow-popups`.
- **Live headers not checked from here:** the proxy blocks the workers.dev host. Whether `_headers` also applies to
  SPA fallback answers (`/r/*`, `/connection`) needs a `curl -sI` on live; a local session can do it.

## 5. Bug sweep of the main flows

**Local run:**
- `npm ci`, `npm run build`, `wrangler dev` on 8787, `npm run e2e` (scripts/e2e, fake users against the real server
  code).
- My first run was cut off after `quiz-tournament.mjs`, because a review pass killed the `workerd` process while
  cleaning up its own second server. Everything up to that point passed:
  - room, page, avatar
  - host: HOST1, QA4, kicks, bans, grace
  - handover, wait, pins, stickers, chat image, uploads, modes, saved, recap
  - film-rate, shorts, voice, live
  - xox, draw, quiz, quiz-tournament
- **Second full run against a fresh server: all 50 e2e scripts passed (1,040 `ok` lines, "all end-to-end tests
  passed")**, including roomgame, poker, search, tv, fallback, feedback, move, knock, private, chat history / delete,
  classics, sea, duel and duel-many. A few checks are skipped by design on a non-lab server (image expiry, storage
  rows, join burst). The e2e suite does not cover R8-1 (it never ignores a Close frame), which is why it stays green.

**Flows read for bugs:**

| Flow | Result |
|---|---|
| Create, join, invite, door (knock), kick | Kick bypass **R8-1**; info leak behind the door **R8-12**; the rest is sound (e2e green) |
| YouTube / file / SoundCloud / Twitch sync | No new issue in the code read; real YouTube playback is blocked here (`*.googlevideo.com`), so it stays the owner's check |
| Queue | Vote amplification **R8-2** |
| Chat, images | Sound (raster only, 280k, re-encoded, 24 h / 7 d TTL) |
| Voice and camera, call window | **R8-1** (ghost signals), **R8-5** (PTT), **R8-13** (heal) |
| Tables | **R8-3**, **R8-18**, **R8-19**, **R8-20**, **R8-21** |
| Film rating | **R8-11** |
| Saved rooms | HOST1 / QA4 sound (e2e green) |
| Extension film tab | **R8-4**, **R8-5**, **R8-7**, **R8-8**, **R8-9** |
| Phone room, reconnect (sleep, Wi-Fi drop) | Not run tonight (the phone harness needs the film video on :5300); reconnect is covered by host / handover / fallback e2e |

**Not done tonight:** the browser harnesses (embed, voice, phone, cam) and a real-browser proof that a kicked ghost
can hear voice (R8-1). These would make good proofs for the fix cards.

## 6. Proposed cards (priority order)

The cards themselves are in `docs/internal/CARDS.md` → "Proposed" (SEC8-1 … SEC8-11).

1. **SEC8-1 (lane A, server + games, now):** R8-1, the ghost socket.
2. **SEC8-3 (lane A + Game Studio, shared protocol):** R8-3, `CLIENT_ID` and records without a prototype.
3. **SEC8-5 (lane B, extension):** R8-5, `isTrusted`.
4. **SEC8-4 (lane B + site):** R8-4, R8-7 and R8-14, the shell token, the shell nonce and our extension ids.
5. **SEC8-2 (lane A, server):** R8-2 and R8-11, vote and rating limits.
6. **SEC8-6 (lane A, site; before any alias):** R8-6.
7. **SEC8-7 (lane B):** R8-8 and R8-9, overlay guard round 2 and `#swm-cover`.
8. **SEC8-8 (lane A, server):** R8-10 and R8-12, the IPv6 /64 key and room info behind the door.
9. **SEC8-9 (Game Studio):** R8-18 to R8-21, stuck seats, Stub on the alarm, Duel wins, and the watcher view
   (a decision).
10. **SEC8-10 (lane A, small hardening):** R8-13, R8-15, R8-16 and R8-17.
11. **SEC8-11 (Planner + lane B, docs / info):** the §4 info items, plus R6-2 and R6-4 still open.
