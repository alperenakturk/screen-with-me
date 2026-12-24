# Moviemigo app, step 2 "Safety": implementation plan

_24 Dec 2026, card APP6. For whoever builds it: task by task, test first, tick the boxes._

**Goal:** whoever meets somebody unpleasant can stop seeing them, tell us, or (as host) remove them, and finds every setting on one plain page. After this step the app is ready for the first person outside.

**Spec:** `mobile-app-spec.md` §4 (person, report, settings), §8 (data), §9 (safety), §12 step 2; drawings `mobile-app/phone-8-safety.png`, `phone-12-settings.png`, `phone-13-people.png`; the "before the first external tester" list in `../research/mobile-app/security.md`.

**Stack:** what steps 0 and 1 brought. The server already has everything this step needs: `kick`, `unban`, `bans`, `make-host`, `knock-answer`, the room settings and `POST /api/feedback` (`kind: 'report'` and `bug` / `idea` / `other`). **No server, site or shared change in this step.**

**Pull requests:** A = tasks 1-3 (people), B = task 4 (host), C = tasks 5-6 (settings), D = task 7 (build and small things).

## Global constraints

- As in step 1: nothing of ours touches the player; English first, Turkish beside it, the glossary's words (`CLAUDE.md` §6); a room link, a name or a chat line never in a log or an error text.
- Blocking happens on this phone only. The server and the other person never hear of it.
- A report holds what the drawing says and nothing else: room, shown name, the last 5 chat lines of that person, reason, note.
- The server decides who may do what; a button that would only bring a "no" is not shown.

## Decided here (additions to the spec)

- **The store leaves blocked people out, not the screens.** Every place that shows chat or reactions (room, a game's chat, later voice) reads the same filtered state, so none can forget it.
- **Six reasons as drawn, today.** The server knows four. "A child may be at risk" and "Someone is in danger" go as `other` with their English name as the first line of the note. Own labels on the server are a later, separate change the owner is told about first.
- **A tap on a name in the chat opens that person's menu too**, also when they have left (then only "Block for me" and "Report"). Whoever writes something bad and leaves can be reported.
- **A private message never becomes a public one.** While the field writes to one person it says so; if they leave, it stays closed until the X is pressed.
- **"Make host" is offered only to the real host** (the server refuses a stand-in) and only for somebody who is here.
- **Deleting my data asks every room I made to go.** `SavedRoom` remembers that a room is mine. If some rooms could not be reached, the page says how many before the phone forgets them.

## Review focus

1. **A blocked person changes their name, locks the phone, or comes back:** they stay blocked for as long as the room shows it is the same person. → Task 1
2. **Block, then "Undo":** what they wrote meanwhile is there again, no old reaction jumps up, no light moves. → Task 1
3. **A report without network, or the fourth one in an hour:** what was typed is still there, and the page says what to do. → Tasks 2, 3
4. **The host changes while a menu is open:** the buttons follow; a tap that comes too late brings the server's "no" in words. → Tasks 3, 4
5. **"Delete my data" with the network gone, or while in a room.** Nothing half deleted without a word. → Task 6

---

## Part A: people

### Task 1: Blocking
**Files:** create `src/core/blocks.ts` + test; modify `src/core/room-store.ts`, `room-session.ts`, `visits.ts`, `src/room/people.ts`, `src/phone.ts`.
**Interfaces:**
- `createBlocks(plain): Blocks` = `{ list(): readonly Blocked[]; room(roomId): RoomBlocks; remove(entry): void; subscribe(f): () => void }`; `Blocked = { room; name; avatar: Avatar | null; at; keys }`, at most 200, newest first, broken storage = empty
- `RoomBlocks = { has(who: Member): boolean; add(who): void; remove(who): void; meet(members): void; subscribe(f): () => void }`. `keys` = person key(s) and member id(s); `meet` learns a new one when an old one matches.
- `createRoomStore(now, blocks?)`: `RoomState.blocked: readonly string[]` (member ids here), `linesBy(who, count): string[]` (also of blocked people); `close()`.
- [ ] Tests first (review focus 1, 2; two rooms do not share a block; a full phone), then the code.

### Task 2: The report
**Files:** create `src/core/report.ts` + test; modify `src/core/site-api.ts` + test.
**Interfaces:** `REASONS: readonly Reason[]` in the drawing's order; `reportOf({ reason, room, name, lines, note }): Report`; `SiteApi.send(message: Report | Feedback): Promise<'sent' | 'busy' | 'off' | 'failed'>` with our own `Origin`, waiting 20 s (the server itself waits 8 s for the place reports go to).
- [ ] What `reportOf` makes passes the server's own `validateReport` unchanged, with the longest name, note and lines; the two danger reasons carry their name in the note.
- [ ] 429 = `busy`, `{error:'off'}` = `off`, anything else = `failed`; never throws.

### Task 3: Menu, report, private message
**Files:** create `src/room/sheets/{person,report}.tsx`, `src/ui/row.tsx`; modify `src/ui/{sheet,icon}.tsx`, `src/room/{chat,composer,room-screen}.tsx`, `sheets/{people,types}.ts(x)`, `src/texts/*`.
- [ ] People: "8 in the room", rows with state words and "›"; blocked people marked. My own row leads to the settings once they are there (task 5).
- [ ] Person: face and name in the head; "Message privately", "Block for me" (at once, with "Undo" in its place), "Report", "Remove from the room" (asks once more).
- [ ] Report in two steps and "Report sent", as drawn; while typing the send button stands in the title line; on failure the words stay and an e-mail address is offered.
- [ ] `npm run room`: a private word from a phone reaches only that person; a block hides chat and reactions; a removed person cannot come back.

## Part B: the host

### Task 4: Rules, the removed, handing over
**Files:** modify `src/core/room-store.ts` (`bans`), `sheets/about.tsx`, `sheets/person.tsx`; create `sheets/removed.tsx`.
- [ ] "This room" for the host: "Only the host controls", "Ask before letting people in", "Lock the queue", "Removed people" with their number and "Let back in". Name and "Keep this room" only for the real host.
- [ ] "Make host" with a question that says what changes.
- [ ] The door: a second person waiting is said ("Alex and 2 more are at the door"); "No" can be undone under "Removed people".
- [ ] `npm run room`: each rule, a guest is refused, unban lets back in, handing over.

## Part C: settings

### Task 5: The plain page
**Files:** create `src/app/settings.tsx`, `src/app/blocked.tsx`, `src/app/help.tsx`, `src/ui/plain/*` (list rows in the phone's own look, light and dark); modify `src/app/index.tsx`, `src/go.ts`.
- [ ] As drawn (`phone-12`): face and name, language, "People I blocked", privacy and terms, help and report a problem, "Delete my Moviemigo data". Opens from the first screen and from my own row in a room; the room stays open behind it.
- [ ] Help: something broke / an idea / something else, a text, an optional e-mail address; sends app version and system only when switched on.

### Task 6: Delete my data, parts switched off
**Files:** create `src/core/forget.ts` + test; modify `saved-rooms.ts` (`mine`), `visits.ts`, `app-config.ts` use in `find.tsx`.
- [ ] `forgetRooms(rooms, open): Promise<{ failed: number }>`: for each room of mine connect as present, wait until the room says it is mine, `settings saved:false`, wait for the room's answer, leave; 8 s a room, three at a time.
- [ ] The question says what goes, what stays (what was written in other people's rooms) and how many rooms could not be reached. Afterwards the app begins like new.
- [ ] `search` switched off in `app-config.json`: Find takes links only and says so.

## Part D: the build

### Task 7: Small things
- [ ] The player tells a touch (`pressed()`, card SYNC3) once that card is on `main`.
- [ ] CI's Android job: downloads that fail are tried again; the cache is filled from `main`.
- [ ] Touch feedback for the games (`setHand`), if the package is clean and the phone needs no question for it.
- [ ] The signing key can come from outside the repository. The key itself is the owner's step.
- [ ] A release build on the emulator writes no room link, name or chat line to the system log.
- [ ] `architecture/mobile.md`, the external-tester list ticked with evidence, pictures looked at by a fresh reviewer.
