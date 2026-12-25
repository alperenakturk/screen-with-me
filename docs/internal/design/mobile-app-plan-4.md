# Moviemigo app, step 4 "Shorts": implementation plan

_25 Dec 2026, card APP7. For whoever builds it: task by task, test first, tick the boxes._

**Goal:** Shorts fill the phone's width, everybody can swipe on from the strip under the picture, a topic keeps new ones coming, and nobody loses the others on the way.

**Spec:** `mobile-app-spec.md` §4 (Shorts, Find), §7 (Shorts, away), §10 (motion, goals), §12 step 4, §13 ("one player instead of two"); `mobile-app.md` §10 (YouTube's rules); drawings `mobile-app/phone-3-shorts.png`, `phone-9-first-times.png`, `phone-11-small.png`, `phone-14-large-text.png`, `tablet-3-shorts.png`.

**Stack:** what steps 0 to 2 brought; gesture handler, reanimated and haptics are already in the app. The server has everything (`next`, `prev`, `feed`, `feed-played`, the daily pool). **No server, site or shared change, no new package.**

**Pull request:** one, with everything (first planned as two).

## Global constraints

- Nothing of ours in front of YouTube's player, seen or unseen; a swipe counts only when it **begins** in our strip; the player is never cropped and never smaller than 200 × 200.
- Never two players. The one we have never plays where nobody can see it.
- A phone nobody touches never moves the room.
- English first, Turkish beside it, the glossary's words (`CLAUDE.md` §6).

## Measured before the plan (emulator, 8 moves by somebody else, real Shorts)

A new Short showed its first moving picture 2.0 to 3.5 s after the move, 2.6 s in the middle. The room itself starts a Short at the latest 1.5 s after the move. YouTube loads nothing until a video is told to play (0.2 to 1.3 s from there to the first picture), and our phone tells the room "ready" as soon as the video only stands there.

## Decided here (additions to the spec)

- **One player, not two** (spec §13). A second player that only stands ready would save nothing, because YouTube does not load it. Instead the one player **warms up**: it plays without sound until the first picture, goes back to the start and waits, as on the site (card VS1). Then the phone says "ready", and the room starts everybody.
- **The page follows the finger inside the video's own window.** The player moves up with the finger and the next Short's picture comes in under it, never over it. The player comes to the new page when it has let go of the Short before, and before anything of the new one moves: YouTube must not play where nobody can see it, and the old picture must not come along. (Waiting for the first moving picture would have looked smoother and broken that rule; YouTube's own dark loading screen may be seen for a moment.) For somebody else's swipe the page turns by itself. "Reduce motion": nothing slides, the player changes where it stands.
- **On the phone that swiped, the old Short stops at once**; if the room says no or nothing within 2.5 s, the page goes back and it plays on where the room is.
- **Full width only while nothing else needs the screen.** Chat, sheet or keyboard: the smaller view with the chat. What the room has to say (door, line lost, paused, "tap the video") stands in the pill with a gold edge; a tap leads to the chat view, where its buttons are.
- **"Next" becomes "Add"** when nothing is left and no feed runs.
- **Faces that talk need voice.** The big faces with a gold ring, the setting "Faces during Shorts" and the free faces on a tablet come with step 3; the strip keeps their place. Until then small faces and words: "Sam swiped", and the last message.
- **The feed runner is a copy of the site's** (`apps/web/src/ui/shorts-feed.ts`), Shorts only, for topics and for whatever feed somebody on the site has started. The Queue shows it and stops it.
- **Light tick** for a new Short, with a switch in the settings that counts for the games too.
- **A swipe belongs to the Short it began on** (added while building): when somebody else has moved in the same moment, or up to 0.4 s before, mine does not count. Else two people who swipe together skip one nobody has seen.
- **A Short that starts again by itself has ended** (added while building): in one of YouTube's looks the state "ended" never comes; the page sees it and says so.

## Review focus

1. **Two people swipe at the same moment:** the room moves once, and no page turns twice or jumps back. → Tasks 2, 4
2. **A swipe without an answer, in a room where only the host controls, or with the line gone:** back within 2.5 s, the video goes on with the others. → Tasks 2, 4
3. **The start comes while the phone still warms up:** the Short plays with sound from where the room is. It never stays silent, and the warming up is never taken for somebody's play or pause. → Task 1
4. **The one whose phone fetches the topic's Shorts locks it, leaves, has no network, or the day's searches are used up:** the row goes on with somebody else or stops with a word, and never floods the queue. → Task 3
5. **Large letters, a small old phone, reduced motion, a screen reader, a lying phone, the keyboard:** every way on stays reachable, nothing touches the player. → Tasks 5, 6

---

## Part A: logic

### Task 1: Warming up
**Files:** modify `src/player/page.ts`, `bridge.ts`, `youtube-view.tsx` + tests, `test/fake-page.ts`.
**Interfaces:** `PlayerView.prime(): void`; `Bridge.prime(): Promise<void>` (the shared engine calls it by itself during a Short's lead-in and says `primed` when it is done).
- [x] The page: `prime` plays without sound; the first picture pauses it, brings it back to where it stood and gives the sound back. While it does so, and until somebody plays it, the page reports "ready to start" (5), so nothing looks like a person's play or pause. Given up after 8 s, as on the site. A video the room starts in a moment is loaded this way in one step (`load` with the time of the start); if it is not there by then, it simply plays on.
- [x] `play` meanwhile: sound on, it just goes on. `pause`, `seek`, `load`: the warming up ends, the sound is back.
- [x] Tests: the page's script against a small stand-in for YouTube (order of commands, sound always back on); the engine says `primed` only after it; review focus 3.

### Task 2: On and back
**Files:** modify `src/core/room-session.ts`, `room-store.ts` + tests; create `src/room/shorts/pages.ts` + test.
**Interfaces:**
- `RoomSession.next(): boolean`, `prev(): boolean` (false = not sent). After either, the player here is quiet until the room has answered or 2.5 s are over.
- `PlayerState.moving: 'next' | 'prev' | null`: what I asked for and the room has not answered.
- `turned(pages, state): Pages`, `Pages = { at; here; shorts; on }`: Shorts lie under each other at numbers; the window looks at page `at`, the player lies on page `here`. `pictures(pages, queue)`: what the pages beside it show. `swipeOf(dy, velocity): Way | null`. While the room has yet to answer, no second swipe counts.
- [x] Tests first: review focus 1 and 2; prev by somebody else is told from next by what this phone has seen.

### Task 3: The feed
**Files:** create `src/core/shorts-feed.ts` + test; modify `src/core/room-store.ts` (`feed`), `room-session.ts`, `site-api.ts`, `visits.ts` + tests.
**Interfaces:** `SiteApi.feed(source, options): Promise<SearchAnswer>`; `RoomState.feed: FeedInfo | null`; `RoomSession.feed: { start(label, source): void; stop(): void }`; notes (`end`, `quota`, `off`, `locked`) come out as the store's `notice`.
- [x] As on the site: under 3 waiting → 8 more, 300 ms apart; what the room has played is skipped; three empty pages end it; busy or no answer → again after 30 s. While the app is out of sight it fetches nothing.
- [x] `npm run room`: a topic started by a phone fills the queue; a second phone goes on with it when the first one leaves; stop.

## Part B: screens

### Task 4: Full width
**Files:** create `src/room/shorts/{strip,pager}.tsx`; modify `src/room/room-screen.tsx`, `src/ui/icon.tsx`, `src/texts/*`.
- [x] Black behind the status bar, player, strip (pill with up to three small faces, words and last message; "Next" or "Add"); a tap on the pill opens the chat, the drag bar on the panel, Android's back or a swipe down on the bar closes it.
- [x] Swipe on the strip: up = next, down = previous; from 16 points or a quick flick; the strip's own height is the only place that listens.
- [x] The first time: "Swipe up here for the next one" until this phone has swiped once.
- [x] Screen reader: "Sam went to the next video"; every swipe has a button.

### Task 5: Chat view and tablet
- [x] Previous and Next with words, up and down, beside the small Short; on a tablet "Sam swiped to this one" over the two buttons.
- [x] Layout tests for all windows stay green; the new pieces are in them.

### Task 6: Topics
**Files:** modify `src/room/sheets/{find,queue}.tsx`, `src/app/settings.tsx`, `src/hand.ts`, `src/phone.ts`.
- [x] Find with "Shorts" chosen and nothing typed: six topics; a tap starts the row for the room and closes Find. Not offered without the right to add, or when search or Shorts are switched off from the site.
- [x] Queue: "Animals: new Shorts keep coming", "Stop". Settings: the switch for the tick.

### Task 7: Proof
- [x] Emulator: twenty Shorts in a row, three people, all of them swiping; every one's place compared (goal: within 1 s of the room after the first two seconds; on the busy computer 6 of 20 were over it for a while, worst 1.95 s), the start time measured again.
- [x] Pictures: phone, small phone, large letters, tablet both ways, Turkish, reduce motion; a fresh reviewer for the pictures, one for the code.
- [x] `architecture/mobile.md`, card, task queue, report.

## Picture review (25 Dec 2026)
A reviewer who had never seen the app looked at nine pictures (phone, 320-point phone, both tablets, large letters).
- **Fixed:** where one face fits in the strip it is a friend's, not mine; more air between a narrow Short and the strip;
  "Previous" and "Next" on an upright tablet are as wide as the Short; the line over the topics says what keeps coming.
- **Not a fault:** the lying tablet and two others were photographed in the middle of a turn; taken again, they are right.
- **Kept, with a reason:** the strip has no play button of its own, because YouTube's large one is in the middle of the
  Short and plays for everybody; "Sıradaki" is the word the whole room uses.
- **Ideas for later:** a small mark for unread messages on the strip; the next two or three Shorts in the empty part of the
  tablet's panel; one side margin for everything in the raised sheet; "Queue" and "Invite" in the head look like plain words.
