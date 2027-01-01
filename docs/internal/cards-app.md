# Cards of the phone and tablet app (`apps/mobile`)

Part of the card board (`CARDS.md`), split out on 27 Dec 2026 to keep each file small. Same rules: a finished card moves verbatim to
`docs/internal/archive/cards-done.md`. The picks APP11 to APP21 and APP24 to APP30 are built (28 Dec 2026). Now, by the owner's word of 28 Dec 2026: voice (APP37) and cameras (APP38)
without waiting for a phone on the cable; what only a real phone can prove is said as open. What the owner reports from the phone goes first.

## In progress
(built and tried on an emulator; each says what is missing for "done", mostly a real phone)

### APP37. Voice in the app: step 3 (owner, 28 Dec 2026: "let's add voice and camera to the phone now"; 🔨 Developer, main session)
- Why: the second core feature after watching together; the site has it, the app does not.
- What: `design/mobile-app-spec.md` §12 step 3 and `design/mobile-app.md` "Decided while drawing": join, mute, leave, up to eight, the light on whoever talks, a friend's volume and mute, goes on with a locked phone; the shared `voice-p2p.ts`; the
  phone's microphone is asked for only by the tap that needs it; what others see of me is said before the first talk; the privacy page in both languages.
- Done when: app and site hear each other on the emulator, locked too; the owner has heard a friend beside a film on a real phone (`research/mobile-app/device-test.md` 1, 2, 5).
- Tests: unit tests, `npm run room` with a real server, emulator with a browser.
- State (28 Dec 2026): built (`architecture/mobile.md` "Voice"). On the emulator app and website hear each other, also with a locked screen; mute, listen only, a friend's volume, block, leaving from the note and by leaving the room are tried. Missing for "done": a real phone (how a voice sounds beside a film, headphones, mobile data, battery).

### APP38. Cameras in the app: step 5 (owner, 28 Dec 2026, same words; 🔨 Developer, main session)
- Why: the site has faces, the app only drawings of them.
- What: my camera on, off and turned round; others' cameras in the seats, at most four live (`design/mobile-app.md` "Cameras"), never over a video; off when the app goes to the back.
- Done when: app and site see each other on the emulator; heat and battery on a real phone (`device-test.md` 4).
- Tests: as APP37.
- State (28 Dec 2026): built and tried on the emulator with the website (`architecture/mobile.md` "Cameras in voice"). Missing for "done": a real phone (heat, battery, mobile data, a real face in the picture).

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
- State (24 Dec 2026): all of it built and tried on an Android emulator. **Missing for "done":** the app's id and keys (owner), a real phone, an iPhone. The look into the file with MobSF is done (28 Dec, `research/mobile-app/security.md` §12).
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

### APP21. Sounds of the foyer (🎨 Design + 🔨 Developer)
- What: the twelve sounds of `sounds/foyer` at their events, quiet beside a film, off with one switch and with the phone's silent switch.
- Done when: they do not stop or lower the video on Android and iPhone; none plays while somebody talks. Loudness is measured, the owner listens.
- Built 28 Dec 2026 ([#1129](https://github.com/alperenakturk/screen-with-me/pull/1129)): ten of the twelve on Android (`mobile.md` "The sounds of the foyer"). They play as the phone's own small sounds and never ask the video to be quiet (read on an emulator without a loudspeaker).
- Missing: the owner's ear on a real phone (loud enough, too loud beside a film?), the two microphone sounds (with the voice), an iPhone.

## Ready

**The owner's picks of 1 Jan 2027 (the board: everything marked "first").** Order: APP47, APP50, APP51, APP52, APP53, APP56, APP54, APP57, APP55, APP23; the website's five are in `cards-proposed.md` (FROM-APP-2). The rules of 27 Dec below hold for them too. All 🎨 Design + 🔨 Developer, main session.

### APP50. The video over the whole screen of a lying phone
- Why: the website has a full screen; a lying phone of the app keeps a column of faces or the chat beside the video.
- Done when: a button (and the way back) gives the video everything a 16:9 picture can take; nothing of ours lies over YouTube's player; the microphone in use, a question of the room and a new message still reach me; kept for the next time; unit tests over many windows; emulator.

### APP51. A friend's camera over the whole screen
- Why: the website's camera windows grow to the full screen; in the app a camera is at most as large as its place.
- Done when: a tap on the large camera fills the window, the video rests or stays whole beside it as YouTube's rules ask, back by tap, swipe and Android's back; the voice goes on; emulator with a website friend's camera.

### APP52. A look at my microphone and camera before joining voice
- Why: the website shows a moving bar and my own picture before I am heard or seen.
- Done when: the sheet before voice shows that my microphone works and how I look, and nothing of it goes to anybody before "Join voice"; no permission is asked for before the tap that needs it; everything is closed when the sheet closes.

### APP53. How loud the room's sounds are
- Why: the app knows only on and off; the website has a slider.
- Done when: three or more steps in the settings with a sound to try, kept on the phone, "off" stays; unit tests.

### APP54. A list of songs, or a screenshot of one, into the queue
- Why: the website turns a pasted list (MUS3) and a screenshot (MUS5) into videos of the queue.
- Done when: the same shared rules (one place for both), pasted text and a picture from the phone's picker, each song seen and chosen before it goes in, the room's limit on adding said in words; the picture never leaves the phone; emulator.

### APP55. My name and my rooms on another phone
- Why: the website moves name, saved rooms and keys with a QR code or a code.
- Done when: app to app and website to app and back; the same protection as the website's (the code is short-lived and works once); what is moved is said before; what it must never carry is tested; security section and privacy page in both languages.

### APP56. Own emojis, and the colour of the hands
- Why: both are on the website; the app shows a friend's own emojis and cannot make or choose any.
- Done when: making one from a picture of the phone with the website's limits, sending it, removing it; the hands' colour chosen once and used everywhere a hand is sent.

### APP57. Radio, and a search beyond YouTube
- Why: the website finds radio stations and Vimeo videos; the app searches YouTube alone.
- Done when: both are found and played in the app as on the website, each service named only where it really plays; the rules for apps of each service are read first and written down (`research/mobile-app/outside-films.md`).

**The owner's picks of 27 Dec 2026 (APP11 to APP23).** Built in this order, each card its own pull request; what waits for something says so. For all of them:
- What it must feel like is the demo named in the card (`design/mobile-app/choices/demos/`), the picks are `design/mobile-app.md` §9, what to watch out for `research/mobile-app/app-ideas.md`.
- Nothing of ours over a video, no new button in the room's row, both languages, "Reduce motion", screen readers, small phone and tablet; unit tests, the emulator with friends on a local server, pictures
  looked at by a fresh reviewer (instead of a Test Lab hook). A change of the server is an optional field (no new protocol number), tested in `protocol.test.ts` and e2e, and an old page or app goes on working.
- Owner's pick: 27 Dec 2026.

### APP22. With voice and cameras (after APP37 and APP38)
- What: whispering that the room can see (`whisper`; if the private way is not certain nothing is sent); the good-night light, voice ends half an hour after the last video (`good-night`); a microphone that opens at a pause only for those who
  switched that on (APP19); during my own Short a tap shrinks it and shows my friend's camera large (`their-face`; the player stays whole and at least 200 x 200).

### APP23. Snack Bar, Window Garden and Five Frames (alone) for a phone (🎮 Game Studio; after APP44; the owner sees a drawing before it is built)
- What: both drawn anew for one thumb and a small screen, not the site's page in a frame; a design page with pictures first, the owner sees it before it is built. Last Heart stays out of the app (the stores' age limits for simulated gambling).
- **Owner's pick, 1 Jan 2027 (the board): "fine, begin"**, all three as drawn on 28 Dec 2026: the train passes over the moon at the top of each; Window Garden is a window sill with pots and a watering can, its seeds on cards below; Snack Bar a counter with the guests in front of their wishes, trays below; Five Frames a strip of film per try. In the app they grow with the time spent in a room with friends, never with a video playing (YouTube allows no reward for watching).

### APP47. A first page that does not look made by a machine (owner, 28 Dec 2026, 22:03; 🎨 Design, then 🔨 Developer; next after APP43)
- What: the owner about the first page: a triangle, a light that looks artificial and does not come out of anything, shapes pushed into each other. New drawings first (still pictures, several directions), the owner picks, then it is built. Done when: the owner has picked, the page works from the smallest phone to a tablet, with the largest letters (today "New room" is cut there), with no room, one, several, a shared link and tickets.
- **Owner's pick, 1 Jan 2027 (the board): 1 Auditorium**, out of four (Auditorium, Door, Sign, Projector): a screen between curtains with a picture on it, two rows of seats seen from behind, in the front one the friends who are in the room and a lit seat that says "You"; below it the room's name, who waits, "Take your seat"; then "Your other rooms" as small screens, lit where somebody is in; then the three buttons.

## Proposed (found while building, 28 Dec 2026; each waits for the owner's yes)

### APP39. What the website has and the app does not (the owner asked for the list on 28 Dec 2026)
- **Small, useful every evening (recommended first):** "Scroll Shorts together" from the first page; what is on right now in each saved room on the first page; the time on chat messages; hiding flying emojis and notes only for me; a link that opens a video "that plays on a computer".
- **Bigger:** sending pictures and GIFs (the app only shows them); watching a friend's shared screen, later sharing one's own; Vimeo, direct video files, SoundCloud, TikTok; the evening's recap with a group photo; the video over the whole screen of a lying phone; themes and fonts;
  the volume of the room's sounds; moving name and rooms to another phone; pasting a list of songs; own emojis; "Sync everyone to me"; rating a film (never for YouTube); radio.
- **Has cards already:** Snack Bar and Window Garden (APP23), whispering and the good-night light (APP22).
- **Not planned for a phone:** films on any site (the stores do not allow it), Last Heart (age limits), TV as a second screen, keyboard shortcuts, floating windows.
- **Picked by the owner on 28 Dec 2026, evening:** the small ones (APP40), voice and cameras (APP41, APP42), pictures (APP43), the first page (APP47, asked for later that evening), other videos (APP44), the games alone (APP23), the recap (APP45), themes (APP46), in this order.
- What was left went into APP49 and was picked on 1 Jan 2027 (APP50 to APP57).

### APP49. Bigger things the website has (found 1 Jan 2027; what the board did not ask about)
- Picked on 1 Jan 2027 and split into cards of their own: APP50 to APP57 ("Ready").
- Still waiting for a word of the owner: choosing the microphone and speaker (headphones, loudspeaker); the volume of a shared screen; the two other group photos; the styles of Sea Battle's ships; rating a film (never for YouTube). TikTok and SoundCloud stay out (their rules for apps).
- **iPhone:** the code is there, without voice, cameras, sharing, pictures and sounds, and it was never built: it needs a Mac or a paid Apple account (owner).
