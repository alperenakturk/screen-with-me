# Moviemigo app, step 1 "Room": implementation plan

_24 Dec 2026, card APP3. For whoever builds it: task by task, test first, tick the boxes._

**Goal:** a person opens or joins a room on a phone or tablet and watches YouTube together with others; locking the phone and coming back works.

**Two parts, two pull requests.** Part A teaches the server and the site what "away" is and goes live first. Part B is the app's room and uses it. Part B is planned in this file before its first line of code.

**Spec:** `mobile-app-spec.md` §6.3 (going away and coming back), §7 (changes outside the app), §12 step 1. The owner said yes to part A on 23 Dec 2026.

---

# Part A: "away" on the server and the site

**Architecture:** today every place in the room object that asks "who is here" counts open connections. Part A splits that question in two: who is **connected or keeps a seat** (the member list, voice, the invite ticket) and who is **present** (`present()`: connected and not away; host, waiting, Short start, feed, idle pause).

**Stack:** `packages/shared/src/protocol.ts`, `connection.ts`, `socket.ts`; `apps/server/src/room.ts`, `fallback.ts`; `apps/web/src/ui/people.ts`, `presence.ts`, `lab-friends.ts`, `lab-scenarios.ts`, `room.ts`.

## Global constraints

- Every protocol change is an addition: `PROTOCOL_VERSION` stays 3, open web pages go on working.
- The server checks every message and copies it into a new object; browser ids and address hashes never reach a client and never go to storage.
- Everything that happens later runs from the room's one alarm (`scheduleAlarm`), never from a bare timer.
- A room without an away person behaves and writes to storage exactly as before.
- New words on the site in English and Turkish; "away" is **uzakta** in Turkish.
- Untouched: `site.config.json`, `apps/server/wrangler.jsonc`, `apps/extension`, `store/`, privacy and terms pages.

## Decided here (additions to the spec)

- **`hello` may carry `away: true`.** A phone in voice with a locked screen changes from Wi-Fi to the mobile network and connects again; without this it would be "back" for a moment and take the host role from its stand-in.
- **A lost connection of an away person who is not in voice keeps the 10 minutes too.** The phone locks in a lift: the closing word may never arrive. In voice today's rules stay (10 seconds): killing the app during a call is leaving.
- **The real host, while away, is marked `owner: true` in the member list.** Whoever stands in must not remove them (the server refuses) and sees no button for it.
- **The invite ticket (`/info`) counts away people.** Sending the link from the phone's share sheet puts the app in the background: the friend who opens it must still see who is inviting.
- **Limits:** joined people and seats together never pass 50; away seats and open connections of one address never pass `ROOM_IP_CONNECTIONS`. Past either, the seat is held 10 seconds as today.
- **The plain-request connection sends its close code**, so "left" and "away" also work on networks without WebSockets.

## Review focus

1. **The host sends the invite link from the phone:** the role must be theirs when they come back, in a one-time room too, even if the friend joined meanwhile. → Task 2
2. **Everybody locks their phone in the middle of a video**, one of them in voice: the video waits where the last person left it, and nobody finds the room an hour further on. → Task 3
3. **Two people lock and unlock all evening:** no line in the chat each time, no sound, no jumping host line. → Task 5
4. **The room object sleeps while someone is away** (nothing in memory survives): seat, role and the idle clock must still be right. → Tasks 2, 3
5. **A stranger with the link** opens and "locks" many connections: the list must not fill with ghosts. → Task 2

---

### Task 1: The words both sides speak

**Files:** `protocol.ts`, `connection.ts`, `socket.ts`, `fallback.ts` + `protocol.test.ts`, `connection.test.ts`, `socket.test.ts`.

**Produces:** `{ t: 'away'; on: boolean }`; `hello.away?: true`; `Member.away?: true`, `Member.owner?: true`; `AWAY_CLOSE_CODE = 4101`; `RoomConnection.setAway(on: boolean)`; lab op `away-fast`.

- [x] Tests: `parseClientMessage` takes `{t:'away',on:true|false}`, refuses other values, keeps `hello.away` only when it is `true`.
- [x] Tests: `setAway(true)` sends the message once when connected, says nothing when unchanged, and the next `hello` (after a drop) carries `away: true`; after `setAway(false)` it does not.
- [x] Tests: closing a plain-request connection with 4101 puts `code=4101` in the address; 1000 adds nothing.
- [x] The server's `close` operation takes `code` only from the list {4100, 4101}, anything else is 1000.

### Task 2: The seat, the role, removing

**Files:** `room.ts` + `scripts/e2e/away.mjs` (new; in the list of `run.mjs`).

**Produces:** `present(except?)`, `setAway(ws, attachment, on)`, `holdSeat` that answers `'away' | 'reload' | null`, `AWAY_SEAT_MS = 600_000` (lab `away-fast`: 3 s).

- [x] E2E, fake users: a guest closes with 4101 → still in the list with `away`, after 12 s too; comes back with `prev` → same id, no `away`, the others never saw them leave.
- [x] The host closes with 4101 → `hostId` is the guest who has been there longest, `isHost` powers work for that guest; the away host carries `owner: true`; a newcomer after 21 s does not take the role; the host is back → `hostId` is theirs again, `owner` message still true. One-time room.
- [x] The stand-in tries to remove the away host → `not_host`, no ban. The host removes an away guest → gone from the list, listed as removed, their return is refused with `kicked`.
- [x] `4100` leaves at once, also after "away".
- [x] Lab: the seat runs out after 3 s → the person has left; the host's 20 s start only then.
- [x] Voice: `{t:'away',on:true}` with an open connection → `away` in the list, voice kept, not host; `on:false` → back.
- [x] The seat in storage has no address hash.

### Task 3: Nobody present

**Files:** `room.ts` + `away.mjs`.

**Produces:** `awaySince` (storage; only written while away people are the only ones connected), `idleSince()`, `someoneHere(except?)`.

- [x] E2E (lab `idle-fast`): two people, one in voice goes away, the other leaves → after the grace the room is paused where it was, `idle: true`, and the away person's open connection is told.
- [x] They come back (`on:false`) → the state they have is the paused one; a play goes on from there.
- [x] The 24-hour deletion still counts from the last **connection**, and the alarm never fires in a loop while an away connection stays open.

### Task 4: Nobody waits for them

**Files:** `room.ts` + `away.mjs`.

- [x] E2E: a guest is stuck (`ready:false`) and the room waits; they go away → the room plays on at once. While away their `ready:false` pauses nothing.
- [x] E2E: a Short with one present and one away person in voice starts as if alone (no wait for the second player).
- [x] E2E: the runner of a Shorts feed goes away → everyone gets `feed` with `by` = the stand-in host; both ways of going away.
- [x] The film poll closes when everyone **present** has answered.

### Task 5: The site

**Files:** `people.ts`, `presence.ts`, `room.ts`, `room.css`, `i18n.ts`, `i18n-tr.ts`, `lab-friends.ts`, `lab-scenarios.ts`, `lab-coverage.json`.

- [x] People shows "🌙 Away" / "🌙 Uzakta" under the name (the place of the film-page line) and the face a little dimmer.
- [x] No ✕ and no 👑 button on the away owner, no 👑 button on any away person.
- [x] No "X is now the host" line and no line for me when the role only moves because someone went away or came back.
- [x] A feed is never taken over by an away person's id (`memberIds` leaves them out); "alone" and the shared-minutes counter count present people.
- [x] Test Lab: `friends.away` (a fake friend goes away for 5 s and comes back) and a scenario that checks the label, the quiet chat and the return.

### Task 6: Faces in the invite answer

**Files:** `room.ts`, `scripts/e2e/away.mjs`.

- [x] `/info` carries `faces: (Avatar | null)[]`, same order and length as `people`; with "Ask before letting people in" on, both are empty.
- [x] An away host alone in the room is in `people`, `faces` and `count`.

### Task 7: Out to everyone

- [x] `reference.md` (host handover, held seats, a room left empty, feed, `/info`), `changelog/next/claude-room-away.md`, spec §6.3 / §7 with the additions above, card, spec check (`check-docs`, `check-lab-coverage`).
- [x] Pictures of People at 1366, 1920, tablet and phone, looked at by a fresh reviewer; one fresh reviewer for the code and its safety.
- [x] Pull request (#1079), green CI, merged, main's live run looked at once (0.9.97.336, green on the first attempt).

---

# Part B: the app's room

**Goal:** a phone or tablet joins a real room and watches YouTube in step with a browser: first use, home, ticket, room, chat, queue, find, invite, away.

**Architecture:** the server's messages go into one plain store (`room-store.ts`), a session owns connection, clock and the shared `SyncEngine` (`room-session.ts`), the YouTube page looks like any other player to that engine (`bridge.ts`). Screens only read the store and call the session. Everything below `src/core` and `src/player/bridge.ts` runs in Node too, so it is tested against the real local server without a phone.

**Stack:** what step 0 brought (Expo 58, React Native 0.88, expo-router, reanimated, svg, webview), plus `react-native-qrcode-svg` only if its check is clean, else the site's own QR code.

**Three pull requests:** B1 = tasks 1-4 (no screens), B2 = tasks 5-8 (screens), B3 = task 9 (sharing from other apps, emulators, diagnostics, reviewer).

## Global constraints

- Nothing of ours touches the player; all places come from `room-layout.ts`. The player is paused by us whenever it cannot be seen, after the engine let go of it.
- English first, Turkish beside it, the glossary's words (`CLAUDE.md` §6). No technical words.
- A room link, a name, a chat line never in a log or an error text.
- Nothing connects before a tap. An address from outside never opens a room, only its ticket.
- One change outside `apps/mobile`: `RoomConnection` gets an optional `prev` (the member id kept over a restart of the app). The site does not use it.

## Decided here

- **The app opens only YouTube.** Another link in "Find" says "The app plays YouTube. Open this one on the website." What friends on the website open still shows as the second-screen card.
- **Find, queue, invite and room settings stand below the video** (beside it on a wide tablet) while something plays, because the player must stay in sight; with nothing on, Find takes the whole page as drawn.
- **Small lines in the chat** say who came, left, is host now and who started a video; pausing is said above the faces ("Sam paused", "Play for everyone").
- **A friend's reaction jumps from their face**, never over the video.
- **A new room is saved at once** (spec §6.1) and has the site's friendly name until the host gives one.
- Private messages can be read (marked "only you two"); writing them comes with step 2, as do block, report and remove. So this build goes to nobody but the owner.

## Review focus

1. **Two people press at the same moment, or press against the server's limits:** the screen shows the server's truth again within a second. → Task 3
2. **The phone is locked and unlocked quickly, several times:** one connection, one member, no "left" line for the others, the pause never reaches the room. → Task 4
3. **The page of the player is slow, silent or reports the previous video:** no jump of the whole room. → Task 3
4. **Long names, long words, 50 people, 300 chat lines, an emoji-only message, right-to-left text** stay inside their places. → Tasks 6, 7
5. **A link that only looks like ours** (`reddit.com/r/friends`, another host's `/r/…`, a sentence with a link in it). → Task 2

---

### Task 1: Close the package warnings
**Files:** `apps/mobile/package.json`, `package-lock.json`.
- [x] `overrides`: `domutils` 4.1.2, `css-what` 8.1.0, the fixed `minimatch`; `npm audit` clean, tests, types, both bundles still work.

### Task 2: Links, saved rooms, profile, the site's answers
**Files:** create `src/core/links.ts`, `saved-rooms.ts`, `profile.ts`, `site-api.ts`, each with a test.
**Interfaces:**
- `readLink(text, host): { kind: 'room'; id } | { kind: 'video'; id: string; short: boolean } | { kind: 'other' } | { kind: 'words'; text } | null`; `readRoom(text, host): string | null` (our link, or a bare code); `inviteLink(origin, id): string`
- `savedRooms(plain): { list(): SavedRoom[]; seen(room: SavedRoom): void; forget(id): void }`, at most 20, newest first; `SavedRoom = { id; name: string | null; at: number; me?: string; face?: string }` (`me` = member id for `prev`)
- `profile(plain): { get(): { name; avatar } | null; set(name, avatar): void }`; name through the shared `cleanName` (at most 32 characters)
- `createSiteApi(origin, fetch): { info(id): Promise<RoomInfo | null>; search(words, { short, page }): Promise<SearchAnswer> }`; answers are checked and copied, 8 s limit
- [x] Tests first (review focus 5; broken storage; strange answers), then the code.

### Task 3: Store, bridge, session
**Files:** create `src/core/room-store.ts`, `src/core/room-session.ts`, `src/player/bridge.ts` with tests; modify `src/player/page.ts` (`load(id, start, play)`, `loaded` in a state, a report each second while not playing), `messages.ts`; `packages/shared/src/connection.ts` (`prev?`).
**Interfaces:**
- `createRoomStore(now): { get(): RoomState; receive(m: ServerMessage): void; link(l: LinkState): void; subscribe(f): () => void }`; `RoomState` never changes in place. Unknown messages change nothing.
- `createBridge(io: { run(command: PlayerCommand): void; now(): number }): Bridge` = `PlayerAdapter` + `{ message(m: PlayerMessage): void; load(id, start, play): void }`
- `createRoomSession(options): RoomSession` = `{ store; engine; send(m); player(bridge | null); away(on); leave(); retry(); member(): string | null }`
- [x] Bridge: time runs on between reports for at most 1.5 s, a report older than 1 s moves no clock, a report about another video is ignored, `play()` answers `ok` / `blocked`, a lost first `play` is sent once more.
- [x] Session: `not_host` and `rate_limited` put the player back; `join_busy` tries again (5 times, 2-3 s apart); `kicked`, `room_full`, `version` end the connection and say so; `welcome` as owner of a new room saves it.
- [x] `test/room.check.ts` (`npm run room`): two app sessions and one fake site user against the local server: join, chat, queue, play, seek, next, reaction, door, away and back, host kept, killed and opened again within ten minutes. Runs in CI's `mobile` job, also when the server changes.

### Task 4: Away and back
Became a part of the session: `session.away(on)`, tested there; the screen only passes the phone's word on.
- [x] Background: engine lets go, player pauses, `away`, without voice close with `AWAY_CLOSE_CODE`. Active: connect or "back", engine takes the player again. `inactive` (iPhone's control centre) does nothing. The same state twice does nothing.

### Task 5: Pieces
**Files:** create `src/ui/{button,icon,face,ticket,light,sheet,stub,text-field}.tsx`, `src/ui/avatars.ts` (made by `scripts/avatars.mjs` from the site's drawings), `src/texts`.
- [x] Buttons at least 48, names for screen readers, reduced motion, text up to 200 %.

### Task 6: First use, home, ticket, waiting
**Files:** `src/app/index.tsx`, `src/app/me.tsx`, `src/app/ticket.tsx`, `src/ui/home-*.tsx`.
- [x] As drawn (`phone-1`, `phone-2`, `tablet-1`): empty and with rooms; name and face; the ticket with who is inside; the door; "please update"; no network.

### Task 7: The room
**Files:** `src/app/room.tsx`, `src/room/{room-screen,video-place,faces,chat,composer,tools,notices}.tsx`; `room-layout.ts` gets `sheet`.
- [x] As drawn (`phone-2`, `-6`, `-7`, `tablet-2`, `-4`), without microphone and camera until steps 3 and 5: alone, paused, connection lost, nothing on, second-screen card, video refused, removed.

### Task 8: Queue, find, invite, room settings
**Files:** `src/room/{queue,find,invite,room-settings}.tsx`.
- [x] Queue: vote, remove, play now. Find: words or link, Shorts / Videos, "Play now" and "Add to queue" only after a choice. Invite: share, copy, QR code. Host: name, "Keep this room".

### Task 9: On real screens
- [x] Android's "Share" of a YouTube link (native intent stays shut for everything else). It asks on the first screen or in the room instead of opening Find. Tried on the emulator by sending what an app sends; YouTube's own button: on a real phone.
- [ ] The iPhone keeps the app's store out of backups. Written, never compiled (needs a Mac).
- [x] Emulators: phone, small phone, tablet both ways; locked and back; text at 200 %.
- [ ] A browser in the same room for 30 minutes.
- [ ] Diagnostics shows the difference to the room's clock and the player's last reports. Built ("Facts over the room"), never looked at on a screen.
- [x] A fresh reviewer for the code, another one who sees only pictures.
