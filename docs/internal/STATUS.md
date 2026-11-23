# Status: where we are (every session reads this first)

> What to work on: `ROADMAP.md` "Focus" and the Ready cards in `CARDS.md`; what each release changed: `CHANGELOG.md`.
> Finished items live verbatim in `docs/internal/archive/status-history.md` (DOCS2). A finished item leaves this file
> in the PR that finishes it.

## Task queue (continue from the first unchecked item; keep it in sync with the session's task list)
One handoff per lane or role; each session updates only its own lines and deletes them when done.
- [ ] Planner (23 Nov 2026): the owner's name pick (Seatlit 35 / Sofalight 32, NAME3 `research/name-3.md`): ask in
  the Planner chat at every reply until he answers; the domain and the handles are bought / claimed the same day.
- [ ] Planner: store submission (STORE2) after Wed 26 Nov, the Edge / Brave hand test (D 29) first.
- [ ] Planner: put each finished card's hand tests on the owner's board in batches (🌙 group first); 0.9.98 after the
  evening set.
- [ ] Planner: CI8 watch: frame-owner "Sam: closing the table leaves Join in?" (needs a diagnostics line), game-windows
  `quizLong`, e2e "Video start time" two people (Sam's first frame); a CI8 card only if they repeat in `ci-flakes.md`.
  Also watch snack-bar-3 "eight stands", Draw & Guess 3-turn loop, Test Lab `scenario.wait`; check later (seen
  locally by SLOT1): cinema 1920 size, game-proportions wide quiz / duel, yt-room emoji.
- [ ] Planner: place QA-15..QA-23 (`qa-sweep-22nov.md`) and OBS1 as cards or ideas; refresh the Cloudflare / Google
  Cloud owner to-do lines.
- [ ] Planner: JS1 (room JS back toward 145 kB) after the store review.
- [ ] Planner: remind the owner of the `five-frames-categories` branch with the next branch he deletes; tag
  `v0.9.97.113` (8ce4385) still missing.
- [ ] Planner handoff 8 (`planner-handoff.md`, a fresh Planner, re-bind the daily check) after the store submission.
- [ ] B2: YTQ1 day-of work once the own domain is live: shots + screencast on the live domain, the usage table from the
  owner's JSON, `node scripts/check-yt-audit.mjs https://sidelit.app` (pack: `docs/internal/youtube-audit/`; the
  address changes with the new name).

## Owner's hand tests (things only the owner can try; ask Claude "what should I test?" and it reads this list)
One ordered list, most useful first. Tick on the owner's board (`CLAUDE.md` §2) or tell the Planner. The board holds
every older open test in its group "📦 Earlier tests (if you have time)"; their wording is in
`archive/status-history.md` "Owner's hand tests A–C" (search the ID in brackets).

**🌙 Tonight, for 0.9.98** (owner, 23 Nov 2026: one evening of these, then the bump; mostly a friend or two browsers)
- [ ] 1. [VS2, 0.9.97.216] YouTube with a friend: play and seek far ahead within half a second: the friend jumps too,
  nobody is pulled back; the same on a Twitch video; optional: joining on a slow computer keeps the place, never 0:00.
- [ ] 2. [SRC3-fix1, 0.9.97.209] A 4:3 Vimeo video: the box is narrower, centred, nothing white beside it; an upright
  video: a tall column with the rail beside it; 16:9 as before; a table in the video's place uses the whole box, closing
  it gives the video's shape back; "Start watching" reads "Your browser didn't let the video start by itself", one click plays.
- [ ] 3. [SET1b, 0.9.97.210] Empty room: the cursor is in the search box; a room with a video playing: no cursor, Space
  pauses without a click; cursor in the box and a friend adds a video: Space works at once; typed words keep the cursor.
- [ ] 4. [SLOT1, 0.9.97.218] Two browsers, video playing: a table in A's video place stops and hides only A's video;
  🪟 out → "The room is watching X — join in?" → Join loads at the room's time; rail ⋯ → Close the video stops only
  that browser, Join brings it back; fullscreen with a table = the table big; ⤢ Bigger = cinema with chat.
- [ ] 5. [SLOT1, 0.9.97.218] A friend's screen share: joining opens it in the video's place; ⧉ pops it out, ▣ puts it
  back; Shorts view: no join prompt, free frames; the phone room looks as before.
- [ ] 6. [CAM5, 0.9.97.211] Cameras with a friend, no video: the friend fills the video's place, you small bottom
  right (⤢ makes you big); the bar is 📷, frame, ⛶, ⋯ only; ⛶ fills the screen, Esc back; "Pop out the cameras" gives
  the movable window; a click hides a friend's camera (👁 1), a click on their face in the Together card brings it back.
- [ ] 7. [CAM5, 0.9.97.211] Mouse over a camera window's edges and corners without clicking: it never resizes or moves
  by itself; dragging shows no thin line; another tab during a call: the small picture-in-picture shows everyone.
- [ ] 8. [CAM5, 0.9.97.211, extension] Camera on, go to the film page: the friend still sees you; 🏠 Back to the room:
  the camera is still on; no new camera permission prompt.
- [ ] 9. [VC2, 0.9.97.215] Two computers in voice with cameras: leave and rejoin voice 5 times: the friend's camera is
  back within ~2 s each time, never stuck "connecting".
- [ ] 10. [VC2, 0.9.97.215] Two people, cameras in the video's place or fullscreen: the friend is sharper than before;
  3–4 people: a little smaller, never frozen; weak Wi-Fi / a hotspot: a step down, back after ~15 s calm (see 21).
- [ ] 11. [UX7, 0.9.97.208] As host, ✕ beside a friend in People: our own dialog with their name (not the browser's
  box); Esc keeps them, Remove shows them our "removed" screen; written paper held to the camera (computer and phone,
  front and back) reads correctly, not mirrored; ✕ on a saved room on the home page: our own dialog too.
- [ ] 12. [RC3, 0.9.97.217] Two computers, cameras on, the host shows the recap: the design bar after the poster;
  3-2-1 together; ⬇ saves a PNG; "🚫 Not me" leaves that person out of every copy; camera off = 🙂 avatar, on = 📷;
  ↻ One more: a new 3-2-1 for everyone, three at most.
- [ ] 13. [RC4, 0.9.97.211] Guest: ✨ on the rail is 🙋, pressing it tells the host ("🙋 … asks to see the recap");
  the host's ✨ starts the same scene for all three; a friend on the film page with 👁 Show the page sees it too; a
  late joiner or a reload lands on the same scene; "▶ Back to the video" ends it for all; untouched, it ends a minute
  after the last scene.
- [ ] 14. [EXT9, 0.9.97.214, extension] A film page whose old address redirects: "Go to the film": the room view stays
  and the film sits in it, the card does not keep coming back; a friend with an old extension sees "Your extension is
  out of date…".
- [ ] 15. [EXT9, 0.9.97.211, extension] A film page where an ad video gets picked: "Not the film?" in the corner;
  🎯 Pick the video → the card goes; 👁 Show page opens the page; ✕ hides it for that film.
- [ ] 16. [EXT9, 0.9.97.214, extension] One on the film page, one in the room: People shows "🎬 Film page" / "🏠 In
  the room", a small 🎬 on the face, and the film card names who keeps watching.
- [ ] 17. [QZ7, 0.9.97.217] Phone, Quiz with a friend: a long question and four answers whole and readable, nothing
  scrolls; players as small chips two to a row; after a closest guess everyone in the table, then the chips return;
  the end card and "Settings and scores" fit.
- [ ] 18. [DG3, 0.9.97.210] Draw & Guess with 3: when everyone guesses, the drawer has their own top line with the
  round's highest points; ❓ How to play (EN + TR) says the drawer earns for each guesser, plus a bonus when all guess.

**New since the board's evening set** (the Planner adds them to the board)
- [ ] 19. [CAM6, 0.9.97.219] Two browsers, a video file playing: one opens the cameras bar and presses 🖼: its video
  stops, the other keeps playing; ▶ Join returns in sync; cameras out of the frame: "Join in" is not under the window.
- [ ] 20. [HW1, 0.9.97.220] On a slow connection paste a film page link and click "🪟 Watch in a window" at once: the
  film window still opens.
- [ ] 21. [CAM7, 0.9.97.222] In voice with cameras and a few friends: your picture stays clear, never a tiny
  blurry box; a weak link shows "📶 Bağlantın zayıf" on your own tile, a friend's "📶 zayıf bağlantı", and they freeze
  instead of going blurry.
- [ ] 22. [QZ8, 0.9.97.221] Computer (1366+) and a tablet sideways and upright, Quiz in the video's place in Turkish:
  long questions stay big, the game never shrinks; the title shows "Bilgi yarışması" and "Robin açtı" is never cut.
- [ ] 23. [QZ8, 0.9.97.221] A 0–0 game: both on the same gold step with "Berabere! Bir el daha oynayıp kazananı
  belirleyin."; phone, a question everyone misses: Stub's "Zorlu bir soruydu!" top left of the card, covers nothing,
  gone by the next question.
- [ ] 24. [CAM8, 0.9.97.225] Computer, video playing, 📷: the cameras open at the bottom of the side panel over the
  chat, the video keeps playing; the same with a table in the video's place; an empty room: the cameras fill the
  video's place; 🖼 puts them in the frame ("Join in?" for the others); cameras off, then a video plays at once.
- [ ] 25. [GN2, 0.9.97.226] Sea Battle open, pick Quiz: "Açık bir Amiral Battı masan var. Kapatıp Bilgi yarışması
  masası açalım mı?"; Keep playing keeps it; Close and open: Quiz opens, the friend's Sea Battle is gone; a side game
  switches without asking; 1366 TR: the Quiz head reads "Bilgi yarışması", never "Robin a…".
- [ ] 26. [QZ9, 0.9.97.224] Quiz: a big loss "Bu tur senin değildi. Bir tur daha?", a close one "Çok yaklaştın. Bir tur
  daha?"; the end card covers the lobby; a two-player podium centred; sideways tablet: the answers fill the card.
- [ ] 27. [AP1, 0.9.97.225] Chrome, a video playing, F5 and touch nothing: it plays muted with "🔊 Ses için tıkla"; the
  pill (or a click in the chat box) gives sound with no jump, the friend unaffected; the same with YouTube and Vimeo.
- [ ] 28. [DG4, 0.9.97.225] Draw & Guess with a friend: lobby rows Game language, Theme, Game ends, nothing scrolls
  (phone too); theme Animals gives animal words and "Theme: Animals"; first to 500 ends at that turn's end with
  "First to 500 points: game over!"; Türkçe + "Çocuklar (kolay)" easy words; a new table keeps the last picks.

**D. Before the store submission (STORE2, ~25 Nov)** (the Planner reminds the owner first)
- [ ] 29. The extension in Edge, Brave and Opera: install unpacked, room + YouTube sync, voice, camera, tab share, the
  film page and voice there, fullscreen, sounds; Brave Shields + "Disable non-proxied UDP" shows the "blocks direct
  connections" note; Edge "Strict" tracking prevention; Opera's ad blocker, VPN and GX limits; write down each version.
- [ ] 30. The site without the extension in Firefox, Safari (Mac) and on an iPhone: room, YouTube, chat, a game, voice +
  camera, screen share (Firefox: picture only), fullscreen, "Add to Home Screen".
- [ ] 31. On your own phone: the 20 no-code release tests of `is-akislari/yayina-hazirlik.md` part C (in the owner's
  guide repo); Claude turns them into a Sidelit list when asked.
- [ ] 32. Real YouTube / TikTok (the cloud can't play them): ♾ → 🎲 Discover chips and ✨ More like this; the Shorts view's
  bar; `?measure=1` switch times with a friend (then decide on a hidden preload player); TikTok links play and loop;
  a fresh invite opens on one screen; the extension's install card turns into "Go to the film" by itself.

## Owner's decisions (23 Nov 2026)
- **Scope: a soft freeze.** Only the cards on the board and fixes; new ideas go to "Ideas waiting for the owner's pick".
- **0.9.98:** one evening of the hand tests above (🌙 group, ~18 on the board), then the bump. A closed beta comes later
  (the Planner proposes how).
- **Store submission:** after Wednesday 26 Nov, the Edge / Brave test (D 29) first (card STORE2).
- **Name:** Sidelit is dropped (sidelit.com is a photographer's adult-flagged site, sidelit.app another company's
  app; `research/domain-name.md`, `research/name-2.md`). Finalists Seatlit, Sofalight, Lumisofa get a deep check
  (NAME3); the owner picks after it. The domain is bought the day the name is chosen.
- **Cloudflare:** a paid plan is acceptable if it is needed.
- **Playback start countdown** stays 3 s. **A camera is never below 480×360** (CAM7).
- **Open questions stay open** until the owner answers (`CLAUDE.md` §4); the Planner asks again at every reply.
- **Game switch:** picking another table while mine is open asks first (GN2).
- **Branch `five-frames-categories`:** the owner deletes it himself, together with the next branch he deletes.
- **Cameras:** they open in a free window beside the video when the frame holds a video, game or stream; straight
  into the frame only when it is empty (CAM8).
- **Draw & Guess themes:** one theme or Mixed for now; several themes at once is not built (DG4).
- **AP1 pill wording by device:** "🔊 Click for sound" with a mouse, "🔊 Tap for sound" on touch.

## Owner's to-dos (settings and accounts; tell the Planner when done)
- [ ] Cloudflare (22 Nov, `playbooks/cloudflare.md`): confirm 2FA and the members list; usage notifications at 50 / 80 %
  (Workers requests + Durable Objects) and the error-rate alert; open one invocation log so Claude can compare its
  fields with the privacy policy (CF-8).
- [ ] Google Cloud: confirm 2FA and that the YouTube key is restricted to the YouTube Data API + our site.
- [ ] The private feedback repository: Watch → Custom → Issues, so an `outage` issue reaches your phone. [0.9.97.92]
- [ ] Before the store: the Microsoft Partner Center account for Edge Add-ons (`web-store.md`).

## Pending decisions (owner's)
- **Name and domain:** the owner picks from Seatlit / Sofalight / Lumisofa after NAME3 (23 Nov 2026); then the
  domain (`custom-domain.md`) and the move.
- **Cloudflare Realtime card:** Cloudflare asks for a card even for the free quota and has no spending cap, so voice
  stays peer-to-peer. With a card: Worker secrets `REALTIME_APP_ID` + `REALTIME_APP_SECRET`, the code switches to SFU
  by itself (`ses-goruntu.md`), a budget brake is mandatory, and the same card could hide IP addresses in voice,
  camera and streams (ROADMAP Phase 2).
- **Chrome Web Store submission:** after Wed 26 Nov 2026, before 1.0 (owner, 21 + 23 Nov; card STORE2). **Trademark filing, donations, legal entity:** `ROADMAP.md` §4.
- **Film page intro** (play the room intro on the film page or not; Planner recommends not): decided right before the store
  submission, not now (owner, 17 Nov 2026).
- **After 1.0:** a Firefox extension (L), a TURN relay (Phase 2). Not planned: a Safari extension, Opera's own store.
- **TV (owner, 17 Nov 2026):** all three, in this order: short term a TV-browser mode joined with a short code
  (after 1.0 for now, maybe earlier), medium term Google Cast / Google TV (one-time developer fee), long term an Android
  TV app. Cards are written when the first one is due.

## Ideas waiting for the owner's pick
Claude's and the sessions' ideas that came up mid-task (`CLAUDE.md` §4: never built without a card). The full list
with what became of each (built in 0.9.93.2, Test Lab, not planned …) is in `archive/status-history.md`.
- **Invite with the film time:** the invite window also offers "invite with the film time" when one is set (agreed for
  0.9.95, not built yet).
- **A TV can keep the host role:** fix with the TV work above (Google Cast step).
- **Screenshot on failure for the feed harness:** `scripts/harness/feed/run.cjs` failed once on main (the friend's
  `#feed-row-pause` never visible) and CI kept no picture (B2, 16 Nov).
- **Old game layout points (16 Nov):** tablet: an empty band above the game; Draw & Guess rounds "1 / 2 / 3" vs "1 tur".
- **Later ideas (21 Nov):** an extension shortcut to toggle the mic from any tab (`chrome.commands`, toggle only,
  needs a store update); a noise-suppression switch; Sea Battle's pirate sails and paper boat redrawn.
- **Game leftovers (21 Nov):** Test Lab 🤖 friends can share the player's name (`lab-table-friend.ts`); room.css's
  global `.slot` rule hits any game element with class `slot`. Phone Games tab: Last Heart's ± amounts panel covers the table while open.
- **Small leftovers (Planner, 20 Nov):** upright-tablet Shorts bar has no ⋯ More; the feed drawer cuts room text
  mid-word; live e2e `quota.mjs` flake (shards share one address); `side-games-polish` harness stale since GW5.
- **Leftovers (23 Nov):** the frame-owner harness keeps its own range film server: switch it to CI6's shared test
  video (SLOT1); Draw & Guess pre-existing items from DG3's first look: a phone hides the big word with 5+ results,
  "(you)" cut in the phone player grid, "started by Ro…" cut in the table head, ❓ has no text label on a laptop.
- **AP1 leftovers (23 Nov):** a file video's own mute button sits next to our sound pill; the phone room has no play /
  pause / progress over a file video; a tablet's empty chat box is a large empty area.

## Testing in the cloud
The tested sequence moved to `docs/internal/cloud-testing.md` (21 Nov 2026).
