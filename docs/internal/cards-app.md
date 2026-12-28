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
- 28 Dec 2026: drawings of all three sent to the owner in the chat; not built before the owner has answered. In the app they grow with the time spent in a room with friends, never with a video playing (YouTube allows no reward for watching).

### APP40. Five small things the website has (owner, 28 Dec 2026, evening: "you can do these too, start"; 🔨 Developer, main session)
- What: (1) "Scroll Shorts together" from the first page, one tap; (2) what is on right now in each saved room on the first page; (3) the time on chat messages; (4) hiding flying emojis only for me; (5) a button that opens a video the app cannot play in the phone's browser.
- Done when: each works on the emulator with the website beside it, in both languages, with large letters and with TalkBack's names. Tests: unit tests per rule, the room test.
- Built 28 Dec 2026 ([#1134](https://github.com/alperenakturk/screen-with-me/pull/1134), waits for the owner's yes to go in): all five.

### APP41. Voice and cameras, the rest of it (owner, 28 Dec 2026, same words; 🔨 Developer; after APP40)
- What: the film gets quieter while somebody talks (a setting, as on the website); a friend's camera larger, or hidden for me; push to talk. Done when: tried on the emulator with website friends; how much quieter is judged on a real phone.
- Built 28 Dec 2026 ([#1136](https://github.com/alperenakturk/screen-with-me/pull/1136), waits for the owner's yes): all three. Left: the owner's ear.

### APP42. A shared screen in the app (owner, 28 Dec 2026, same words; 🔨 Developer; after APP41)
- What: first watching a friend's shared screen, then sharing the phone's own (Android asks each time; the note says it runs). Privacy page in both languages. Done when: website and app see each other's screen on the emulator.
- Built 28 Dec 2026 ([#1137](https://github.com/alperenakturk/screen-with-me/pull/1137), waits for the owner's yes): both ways, tried with a drawn picture, never a real screen.

### APP43. Sending a picture into the chat (owner, 28 Dec 2026, same words; 🔨 Developer; after APP42)
- What: the phone's own picture chooser (no permission for all photos), made small on the phone as on the website, the place in it removed; the website's rules about who may send. Done when: a picture from the app shows on the website and the other way round.
- Built 28 Dec 2026 ([#1138](https://github.com/alperenakturk/screen-with-me/pull/1138), waits for the owner's yes).

### APP44. Videos beyond YouTube (owner, 28 Dec 2026, same words; 🔨 Developer; after APP43)
- What: the website's own list of services, each only with its official player; first a look at each one's rules inside an app. Done when: every one that is allowed plays in step with the website; the rest keep APP40's button.
- Built 28 Dec 2026 ([#1140](https://github.com/alperenakturk/screen-with-me/pull/1140), waits for the owner's yes): Vimeo and video files. Twitch, Kick, SoundCloud and TikTok keep the button; why is in `architecture/mobile.md` "Vimeo and video files".

### APP47. A first page that does not look made by a machine (owner, 28 Dec 2026, 22:03; 🎨 Design, then 🔨 Developer; next after APP43)
- What: the owner about the first page: a triangle, a light that looks artificial and does not come out of anything, shapes pushed into each other. New drawings first (still pictures, several directions), the owner picks, then it is built. Done when: the owner has picked, the page works from the smallest phone to a tablet, with the largest letters (today "New room" is cut there), with no room, one, several, a shared link and tickets.
- 28 Dec 2026: four drawings sent to the owner in the chat: 1 Auditorium (recommended), 2 Door, 3 Sign, 4 Projector. Not built before the owner's pick.

### APP45. The evening's recap and the group photo (owner, 28 Dec 2026, same words; 🎨 Design + 🔨 Developer; after APP23)
- What: next to the ticket: what was watched, who was there, the loudest moments; the group photo only from cameras whose people said yes, as on the website. Done when: it says the same as the website's recap of the same evening.
- Built 29 Dec 2026 ([#1141](https://github.com/alperenakturk/screen-with-me/pull/1141), waits for the owner's yes): the show in the video's place, the group photo (Premiere; share, save), the page in "About this room", the back of the ticket. How: `architecture/mobile.md` "The evening's recap".

### APP46. Themes and letters (owner, 28 Dec 2026, same words; 🎨 Design + 🔨 Developer; after APP45)
- What: the website's ten looks and its letters in the app's own drawing; the room's theme and mine as on the website. Done when: every screen is readable in every look (4.5 : 1, checked by a test).
- Built 29 Dec 2026 ([#1142](https://github.com/alperenakturk/screen-with-me/pull/1142), waits for the owner's yes): the ten themes beside the app's own look ("Default"), six fonts and the phone's own, chosen in Settings → Look, on at once. A theme belongs to one phone only, as on the website, where it belongs to one browser. Tickets, the mascot and the boards keep their colours in every look.

## Proposed (found while building, 28 Dec 2026; each waits for the owner's yes)

### APP39. What the website has and the app does not (the owner asked for the list on 28 Dec 2026)
- **Small, useful every evening (recommended first):** "Scroll Shorts together" from the first page; what is on right now in each saved room on the first page; the time on chat messages; hiding flying emojis and notes only for me; a link that opens a video "that plays on a computer".
- **Bigger:** sending pictures and GIFs (the app only shows them); watching a friend's shared screen, later sharing one's own; Vimeo, direct video files, SoundCloud, TikTok; the evening's recap with a group photo; the video over the whole screen of a lying phone; themes and fonts;
  the volume of the room's sounds; moving name and rooms to another phone; pasting a list of songs; own emojis; "Sync everyone to me"; rating a film (never for YouTube); radio.
- **Has cards already:** Snack Bar and Window Garden (APP23), whispering and the good-night light (APP22).
- **Not planned for a phone:** films on any site (the stores do not allow it), Last Heart (age limits), TV as a second screen, keyboard shortcuts, floating windows.
- **Picked by the owner on 28 Dec 2026, evening:** the small ones (APP40), voice and cameras (APP41, APP42), pictures (APP43), the first page (APP47, asked for later that evening), other videos (APP44), the games alone (APP23), the recap (APP45), themes (APP46), in this order.
- Still waiting for a pick: the video over the whole screen of a lying phone, the volume of the room's sounds, moving to another phone, a list of songs, own emojis and hand colours, "Sync everyone to me".
