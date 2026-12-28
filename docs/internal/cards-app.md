# Cards of the phone and tablet app (`apps/mobile`)

Part of the card board (`CARDS.md`), split out on 27 Dec 2026 to keep each file small. Same rules: a finished card moves verbatim to
`docs/internal/archive/cards-done.md`. Order: the picks (APP11 to APP21), then step 3 "Voice" of `design/mobile-app-spec.md` §12 as soon as the owner's phone is
connected; what the owner reports from the phone goes first.

## In progress
(built and tried on an emulator; each says what is missing for "done", mostly a real phone)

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

## Ready

**The owner's picks of 27 Dec 2026 (APP11 to APP23).** Built in this order, each card its own pull request; what waits for something says so. For all of them:
- What it must feel like is the demo named in the card (`design/mobile-app/choices/demos/`), the picks are `design/mobile-app.md` §9, what to watch out for `research/mobile-app/app-ideas.md`.
- Nothing of ours over a video, no new button in the room's row, both languages, "Reduce motion", screen readers, small phone and tablet; unit tests, the emulator with friends on a local server, pictures
  looked at by a fresh reviewer (instead of a Test Lab hook). A change of the server is an optional field (no new protocol number), tested in `protocol.test.ts` and e2e, and an old page or app goes on working.
- Owner's pick: 27 Dec 2026.

### APP16. 3-2-1 for the whole room (🔨 Developer; server, app, site)
- What: one countdown of the server that everybody sees at the same moment. (1) `starts`: a video chosen while a friend is still on the way stands ready and starts with 3-2-1 when they are in and loaded; the invitation says so before the tap that
  joins; "Start now" is always there. (2) "One minute": a pause with a reason (tea, door), "I'm back" counts 3-2-1.
- Done when: two phones and a browser start within 0.3 s of each other; somebody who never comes blocks nobody; the site shows the countdown too.
- Open: is waiting a switch of the room or a choice per video? Tried first as "while I am alone in the room and have just sent an invitation".
- Decided while building (28 Dec 2026): the server already counts 3-2-1 for a video that starts with two people (`countdown` in `room.ts`: `updatedAt` lies ahead); the app never showed it.
  - `PlaybackState.hold?: { why: 'friend' | 'tea' | 'door' | 'minute'; by: string }` on a paused state (like `idle`); any play, load or new item drops it.
  - `{ t: 'expect' }`: I have just sent an invitation. The room keeps only the time (30 min, gone when somebody joins or on "Start now"); while it lasts and I am alone, a video that starts from its beginning stands
    paused with `hold: friend`. The room's preview says so to whoever opens the link.
  - A second person joins: the room plays with `updatedAt` up to 8 s ahead (loading), and as soon as everybody's player is `primed` 3 s ahead. Numbers are shown only for the last 3 s. Whoever never loads blocks nobody.
  - `{ t: 'hold', why }` pauses with a reason, `{ t: 'go' }` starts from the same second with 3-2-1 (alone, or with the countdown switched off: at once). Both need the right to steer the room.
  - App: the number stands under the video, never on it, with a light tap of the phone; after my own pause the line under the video offers tea / door / one minute, then "I'm back". Site: the same line and the numbers.

### APP17. Both say yes (🔨 Developer; server, app; needs APP16)
- What: the same cards on everybody's phone, yes or no in secret; the first card all say yes to starts with 3-2-1 (`two-yes`). A page of "Add", no new button.
- Done when: nobody can see another's no, also not in what the server sends; pictures and titles from YouTube unaltered, no player under a card; one person leaving does not stop it.

### APP18. Who is behind, who is new, small helps (🔨 Developer; app, a little server)
- What: a phone that is behind for more than two seconds: its face steps back, the reason under it (`in-step`: loading, ad, phone locked); "first time here" beside a phone a saved room has never seen (`really-sam`); "Sam jumped to 12:40 · Undo"
  for a few seconds; "Alex picked this" with the title in large letters when a video starts; a link is checked before it is added; "Something is wrong" in "About this room" checks sound, video, sync and connection in turn.
- Done when: a face does not step back and forth more than once in five seconds; "first time here" says nothing about who somebody is; an undone jump moves everybody once. New data kept by the room → privacy page.

### APP19. House lights (🔨 Developer + 🎨 Design)
- What: a real pause lights the room and enlarges the faces, play darkens it again (`house-lights`). Never for loading, an ad or the server waiting for somebody.
- Done when: ten pauses in a minute do not flicker; with party lights on only the faces grow. The microphone part is in APP22.

### APP20. Hold a hand (🔨 Developer; server, app)
- What: in a room of exactly two: hold the friend's face, their phone hums; both hold, both beat together (`hold-hand`). Ends with the finger, a switch of its own in the settings, never from somebody blocked.
- Done when: both beats start within 0.1 s; a third person ends it; without vibration (iPhone with a camera on, a tablet) the light shows it.

### APP21. Sounds of the foyer (🎨 Design + 🔨 Developer)
- What: the twelve sounds of `sounds/foyer` at their events, quiet beside a film, off with one switch and with the phone's silent switch.
- Done when: they do not stop or lower the video on Android and iPhone; none plays while somebody talks. Loudness is measured, the owner listens.

### APP22. With voice and cameras (waits for steps 3 and 5 of the app)
- What: whispering that the room can see (`whisper`; if the private way is not certain nothing is sent); the good-night light, voice ends half an hour after the last video (`good-night`); a microphone that opens at a pause only for those who
  switched that on (APP19); during my own Short a tap shrinks it and shows my friend's camera large (`their-face`; the player stays whole and at least 200 x 200).

### APP23. Snack Bar and Window Garden for a phone (🎮 Game Studio; after APP22)
- What: both drawn anew for one thumb and a small screen, not the site's page in a frame; a design page with pictures first, the owner sees it before it is built. Last Heart stays out of the app (the stores' age limits for simulated gambling).

**What the site has and the app lacks (APP24 to APP28).** The owner, 28 Dec 2026, 05:13: "add the site's features, as many as possible, sorted into groups, no problem on a phone, everything about our name and privacy right".
A comparison of the code of both (28 Dec) found the list below. Order: APP28 (1) and (2) first (they are wrong today), then APP24, APP25, APP27, APP26. The rules above count here too.

### APP24. The chat like on the site (🔨 Developer; app)
- What: delete my own message, as the host anybody's (`chat-delete`); links can be opened after a question "leave the app?" (`links.ts`); see the pictures friends send (`chat-image`; sending needs moderation, later); @name with suggestions
  and a highlight (`chat-extras.ts`); a few words on a pin (`pin.note`); "Resumed at 41:10" (`state.resumed`); "Sam added / removed / moved" in the chat (`queue.change`).
- Done when: a deleted line is gone for everybody at once and stays gone after coming back; no address opens without the question; a picture never covers the video.

### APP25. Adding and the queue (🔨 Developer; app)
- What: a YouTube playlist puts up to 50 videos into the queue (`/api/youtube/playlist`; today the answer is wrong: "open this one on the website"); several links at once; the queue's order by hand (`move`), also without dragging.
- Done when: a full queue takes what fits and says so; two people who move at once end with the same order.

### APP26. The Shorts feed's sources (🔨 Developer; app)
- What: hold the feed without ending it (`feed.paused`); own words, a channel, "more like this", country and order as on the site; long videos without end (`kind: 'videos'`).
- Done when: the search quota is spent as sparingly as on the site; an old page in the same room goes on working.

### APP27. The room's rules and the player (🔨 Developer; app)
- What: next by itself, wait for slow friends, 3-2-1 on or off, loop a Short, emojis off or slower, feed only for the host (`settings`, rights from `settings-access.ts`), in groups with a sentence each; speed for YouTube (`rate`); the screen stays on while
  a video plays (`wake-lock.ts`; first measure whether YouTube's page does it by itself). This replaces spec §4 "apply but are not changed here" (owner, 28 Dec: as many features as possible).
- Done when: a guest sees what counts but can change only what the site lets them; a phone never dims in the middle of a film and dims again after a pause.

### APP28. Name, purpose, privacy and help right everywhere (🛡️ Security + 🔨 Developer; app, site)
- What: (1) under search results: from YouTube, with its logo and terms, as the site has it (`docs/youtube-audit/self-check.md` rules 1 and 9); (2) `privacy.html` and `terms.html` say what the app does: it is covered at all, rooms it opens are saved,
  the tickets and the room list on the phone, one id per room from a key in the phone's key store, "away" is seen by others, the clipboard only on "Paste", what a message to us carries, how to delete all of it; the app's agreement line names 13+;
  (3) app texts that disagree with it ("only your rooms see it", "even when everyone leaves"); (4) help and the licences of third parties reachable from the settings; (5) one screen that says in three pictures what Moviemigo is for.
- Done when: every sentence of the privacy page about the app is checked against its code; both languages match (help harness); a dated "Changes" line stands in both.

### APP29. A phone lying down (🔨 Developer; app)
- What: step 6 of the app, drawn and approved long ago (`design/mobile-app/phone-10-sideways.png`, `design/mobile-app.md` "Lying down"), never built: a lying phone shows the video and nothing else, so nobody sees who is here, who paused, the 3-2-1 or
  that the line is lost. Beside the video: the faces and the button for the chat; a notice (paused, lost, waiting, 3-2-1) with its one button in the same column; the chat opens as a panel, the video gives way down to its smallest size, and the way
  out, the queue and the invitation stand under it. Writing needs the phone upright, reactions do not.
- Done when: nothing touches the video at any window size (tests of the layout); every notice of the upright room can be read and answered; a Short keeps its place; large letters and Turkish fit.

### APP30. What Android gives (🔨 Developer; app)
- What: from `research/mobile-app/platforms.md` part B, each its own small change: (1) the phone's own "back" picture (predictive back) in a room, a sheet and a game; (2) the ticket shared as a picture; (3) a code to scan on the invitation (QR), for
  a friend in the same room; (4) hold the app's icon: "New room" and the last rooms; a link shared to a room directly (Direct Share); (5) a reminder of the phone itself at film time, asked for with one tap, off by default; (6) a small window on the home screen
  with the next film time. iPhone keeps what it has (same page, part A and C) until there is a Mac or a paid account.
- Done when: no new permission is asked before the tap that needs it; the merged manifest is read after each new library; room names leave the app only where the owner of the phone sees them, never an invitation key.
