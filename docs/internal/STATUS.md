# Status: where we are (every session reads this first)

> What to work on: `ROADMAP.md` "Focus" and the Ready cards in `CARDS.md`; what each release changed: `CHANGELOG.md`.
> Finished items live verbatim in `docs/internal/archive/status-history.md` (DOCS2). A finished item leaves this file
> in the PR that finishes it.

## Task queue (continue from the first unchecked item; keep it in sync with the session's task list)
One handoff per lane or role; each session updates only its own lines and deletes them when done.
- [ ] Planner: owner's open questions, asked again at every reply: the Seatlit domain (+ handles), the Cloudflare card
  for the TURN relay (NX3 closed 30 Nov: none).
- [ ] Planner: 2 Dec work all live (0.9.97.286: LAB2, EXT-REVIEW, CAM14, ROOM2, CHAT1, EXT-FIX2, EXT-FS, CI13, QA7, GL9); no session running; next: the owner's hand tests on the board, then Proposed EXT-SHADOW, EXT-FIND, GL10, CI14; the owner names the product himself. Planner handoff 10 written 2 Dec (`planner-handoff.md`).
- [ ] Planner: store submission (STORE2) is not submitted and not rushed (owner, 26–27 Nov); before it: new store
  screenshots for the tab model, re-read `web-store.md` (listing + permission justifications), the Edge / Brave hand test (D 36).
- [ ] Planner: next Security pass: one-line check of CI11's pair-signal refill change (L2, 2 → 6 per second, burst 40).
- [ ] Planner: put each finished card's hand tests on the owner's board in batches (🌙 group first); 0.9.98 after the
  evening set.
- [ ] Planner: CI flakes watch (CI8 #725 rebalanced the jobs): frame-owner "Sam: closing the table leaves Join in?" (needs a diagnostics line), game-windows
  `quizLong`, e2e "Video start time" two people (Sam's first frame); a CI card only if they repeat in `ci-flakes.md`.
  Also watch snack-bar-3 "eight stands", Draw & Guess 3-turn loop, Test Lab `scenario.wait`; check later (seen
  locally by SLOT1): cinema 1920 size, game-proportions wide quiz / duel, yt-room emoji.
- [ ] Planner: place QA-15..QA-23 (`qa-sweep-22nov.md`) and OBS1 as cards or ideas; refresh the Cloudflare / Google
  Cloud owner to-do lines.
- [ ] Planner: JS1 (room JS back toward 145 kB; 161 kB since CAM9) after the store review.
- [ ] Planner: leftover branches for the owner to delete together: `claude/cam9b-cameras-beside-game`,
  `five-frames-categories`, `claude/qa3-ci-baseline`, `claude/cam11-mirror-self` (+ `claude/src4-twitch-kick-sync`, `claude/nx3-no-extension-sync`,
  `claude/ci8-rebalance-e2e` if still there); tag `v0.9.97.113` (8ce4385) still missing.
- [ ] B2: YTQ1 day-of work once the own domain is live: shots + screencast on the live domain, the usage table from the
  owner's JSON, `node scripts/check-yt-audit.mjs https://<own domain>` (pack: `docs/internal/youtube-audit/`; the
  Seatlit domain once bought).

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
- [ ] 29. [CAM9a/c/d, 0.9.97.230] Cameras in the video's place: the rail's emojis, ⋯ and 🎮 open on top of them; a
  click on a friend's camera opens its menu (Pin, Mute for me, Hide for me), a hidden one comes back from their face in
  the Together card; two people in the frame: one ⋮ beside each name, nothing overlaps.
- [ ] 30. [CAM9b/e/f, 0.9.97.230] A side game open, no video, camera on: the cameras get a small own window, the game is
  not covered; a phone friend switches app or pulls the shade down: their camera is back within a few seconds; 🖼 on
  the film page shows a note that it works only in the room view.
- [ ] 31. [UI6, 0.9.97.231] A volume slider at 0 % is empty, at 100 % full; empty room, a game in the video's place,
  close it: the start screen is back; phone: a game card's question has Cancel and the back button closes it (you stay
  in the room); no Podcasts tile or chip; chat "Delete for everyone" opens on Cancel, Enter twice deletes nothing.
- [ ] 32. [GC2a/b, 0.9.97.229] Quiz: Tab to "Leave table" + Enter: Cancel is focused, Enter again keeps you in; mash
  keys for 10 s: the game stays; Turkish Quiz, Games / Technology: English names in brackets ("(Connect 4)").
- [ ] 33. [GC2c/e, 0.9.97.232] Five Frames in Turkish: zübük, küvöz, evden, gelip accepted, küvez refused; Draw & Guess
  with one English and one Turkish player, same theme: the same kinds of words, and a guess in the other language counts.
- [ ] 34. [NAME4, 0.9.97.230] The site name and tab title say Seatlit; Settings → Font: the first choice is "Seatlit",
  your own pick kept; reload the extension: "Seatlit – Watch Videos Together in Sync", the popup "Seatlit'i aç"; the
  recap photo saves as `seatlit-….png`; a link preview says Seatlit (its cache may lag; an old phone home-screen app
  may keep the old name until re-added).
- [ ] 35. [SRC4, 0.9.97.230] Two browsers: a Twitch past broadcast plays, pauses and seeks for both; a Twitch live
  channel paused with Twitch's own button pauses the friend, play resumes at live; a Kick past-broadcast link: the
  dialog says Kick works only with live channels.

**🆕 New since 24 Nov (tab model and the 27 Nov night; on the board's 🆕 group, first)**
- [ ] 40. [ALT3, 0.9.97.246–.248, extension] "Go to the film" asks once ("opens in a new tab, your room stays here"),
  then the film opens in a new tab behind a cover; its side panel has chat, queue and people, no 🎮; "🏠 Show room"
  goes back; a friend with an old extension sees "Your extension is out of date" with a link.
- [ ] 41. [ALT3, extension] The film tab's first steps: "1 · Start the video", then "2 · Is this your film?" with Pick
  video beside it.
- [ ] 42. [ALT3, extension] One voice: join in the room tab, switch to the film tab, the friend still hears you and the
  film tab's voice buttons mirror the room's; closing the film tab keeps room + voice ("🎬 Open the film again"); 10 min
  on the film tab, the room is still connected.
- [ ] 43. [ALT3, extension] A pause right after play on the film tab reaches the friend; reload the room tab, then the
  next film: the film tab still follows; the host keeps the host's buttons on the film page.
- [ ] 44. [ALT4, 0.9.97.251, extension] In voice with cameras, go to the film: friends' cameras float in a small window
  over every tab; "📷 Put faces on top" in the film tab's top bar (or the room) reopens it; the room tab says where the
  cameras are; cameras off closes the window.
- [ ] 45. [ALT4, extension] The "opens in a new tab" question comes once per room: the second film opens at once, a new
  room asks again.
- [ ] 46. [STORE3, 0.9.97.238, extension] The film's own ⛶ on the film tab gives the room's fullscreen; an unrelated
  tab keeps the browser's own fullscreen.
- [ ] 47. [QA27a, 0.9.97.250] Host reloads the room with a second browser in: no "left / is now the host / joined"
  lines; still host after the reload.
- [ ] 48. [QA27b, 0.9.97.250] "Video ended" shows "Up next:" with the next title; "Play next" starts it.
- [ ] 49. [NX5, 0.9.97.239] Chrome without the extension, a film-page link: 🧩 Get the extension / Add anyway / Cancel
  on one row; Add anyway gives a card with one "🧩 Get the extension"; on a phone the card says it needs a computer,
  with a small "Open the site".
- [ ] 50. [SRCPICK, 0.9.97.239] The search box shows "▶ YouTube ▾"; pick Radio and search; a reload goes back to
  YouTube; works with the keyboard only; the phone's "▶ ▾" list and placeholder are not cut.
- [ ] 51. [CAM10, 0.9.97.243] Two people: the friend big, you in the corner; 3–5 people: equal boxes, five = 3 + 2
  centred; ⛶ fullscreen the same.
- [ ] 52. [GL1, 0.9.97.249] A game in the video's place: the rail stays open, never slides; Five Frames Duel: your board
  left full height, score and keys right; Sea Battle: the target sea left, your fleet beside; Draw & Guess: the canvas
  right under the word; Quiz on a phone fills the screen, a thin players' strip.
- [ ] 53. [THEME9, 0.9.97.249] Matinee: "Join in?" readable, the rail warm brown, dialogs dim warm; illustrated themes
  blur into a glow inside the room; Ocean hover aqua; Moonlit Nights red readable.
- [ ] 54. [QA26, 0.9.97.249] Remove / Delete for everyone / Reset are red (Night and Matinee), Make host stays the
  theme colour; Wi-Fi off ~20 s: "📶 Connection lost · Reconnecting…", gone by itself; Shorts view not in voice: only
  ♾ lit. The rest of QA26's eight: `qa-sweep-27nov.md` "Hand tests for the owner".
- [ ] 55. [QA25, 0.9.97.238] Laptop Snack Bar / Five Frames never cover the chat box or Join voice; upright iPad the
  same for the tabs; the camera button looks pressed while on; phone in voice: "🚪 Leave voice" under the video;
  sideways iPad Tic-tac-toe: bigger "↩ Leave" / "⏹ End".
- [ ] 56. [CI11, 0.9.97.248] Leave and join voice a few times quickly with cameras on: the friend's camera never stays
  dark (with 9).

**D. Before the store submission (STORE2, not rushed)** (the Planner reminds the owner first)
- [ ] 36. The extension in Edge, Brave and Opera: install unpacked, room + YouTube sync, voice, camera, tab share, the
  film page and voice there, fullscreen, sounds; Brave Shields + "Disable non-proxied UDP" shows the "blocks direct
  connections" note; Edge "Strict" tracking prevention; Opera's ad blocker, VPN and GX limits; write down each version.
- [ ] 37. The site without the extension in Firefox, Safari (Mac) and on an iPhone: room, YouTube, chat, a game, voice +
  camera, screen share (Firefox: picture only), fullscreen, "Add to Home Screen".
- [ ] 38. On your own phone: the 20 no-code release tests of `is-akislari/yayina-hazirlik.md` part C (in the owner's
  guide repo); Claude turns them into a Seatlit list when asked.
- [ ] 39. Real YouTube / TikTok (the cloud can't play them): ♾ → 🎲 Discover chips and ✨ More like this; the Shorts view's
  bar; `?measure=1` switch times with a friend (then decide on a hidden preload player); TikTok links play and loop;
  a fresh invite opens on one screen; the extension's install card turns into "Go to the film" by itself.

## Owner's decisions (6 Dec 2026)
- **Music lists into the room (MUS1 → MUS2, MUS3, MUS5), before 1.0** (owner: paste a link, the list is pulled in and
  queued by itself; the method is the Planner's call): a pasted song list, a YouTube Music link, or a screenshot of any
  app's list (Spotify, Apple Music, Deezer) fills the queue; each song is found on YouTube one song ahead, with a shared
  match cache and a per-room daily cap until YTQ1 raises the quota. Spotify / Apple Music / Deezer links can't be read
  (Spotify's Feb 2026 API rules, scraping forbidden; Deezer's developer terms of 27 Oct 2026, so MUS4 is dropped):
  their link shows a card that offers the screenshot route. No scraping, no Spotify playback. The reader and the
  matching run only on the person's action; safe search, queue lock, 50-song cap, no image leaves the device. Note:
  `docs/internal/research/music-playlists.md`.

## Owner's decisions (28 Nov 2026)
- **GL2 picks → card GL3:** Sea Battle lobby: a cleaner right panel (ship tray in the empty right area, a nicer score
  and "Play vs bot"); Classics picker: two rows of three big cards at 1920+; Quiz: the score box ends after the last
  name, the jokers go big into the bottom-right space with a short explanation, and every growing player list shows the
  top N then "…" and your own rank. **General rule: no big empty spaces in the UI.**
- **KeePass folder renamed to Seatlit** (done by the owner; `CLAUDE.md` §1 / §5 updated).

## Owner's decisions (30 Nov 2026)
- **FR2:** the end-of-film rating offer stays off for YouTube (films and file / film-page videos only).
- **NAME-a (30 Nov):** keep the name Seatlit with a plain sub-line ("Seatlit · watch together") wherever the name
  alone does not say what it does (store, link previews). Blind name tests (3 fresh assistants): warm and easy, but
  "seat" reads as ticket booking; Turkish readers think of the SEAT car brand and may say "se-at-lit". A local
  session researches alternatives that meet the same rules (report `docs/internal/inbox/<date>-name-ideas.md`);
  the domain is bought after that report.
- **Money (30 Nov):** running costs stay ≈ 0 $ until the store and real users; the main cost is the owner's AI plan
  (a development cost). Income order: GitHub Sponsors after the store and regular users, a supporter pack (cosmetic
  extras, never limiting the free product) from ≈ 1 000 monthly users; the TURN card waits for that. Tax (GVK 20/B,
  a financial advisor) and payment platforms usable from Turkey: research later, when the owner opens it.
- **Balcony Snack Bar on a phone:** stays light (no night look), 30 Nov.
- **Saved rooms keep their owner (HOST1):** the host key never moves for good in a saved room; acting host only.
- **Name:** the owner asks friends and tells the Planner himself when he decides (1 Dec: don't re-ask); leaning to Movimigo (`research/name-ideas-round1.md`, `name-ideas-international.md`, `name-ideas-migo.md`);
  the domain waits.
- **Loop and room settings (2 Dec):** anyone may use loop; "Everyone can use loop" is on by default and the host
  may turn it off; only important settings stay host-only (ROOM2).
- **Film-page rail (2 Dec):** stays as it is (no 📷 / 🎮; cameras and games live in the room tab, ALT2 / ALT3).
- **EXT-FS (2 Dec):** when a film site puts its bare video in full screen, the room's rail and chat stay visible (A).
- **Chat reactions (2 Dec, Planner):** the host's "Disable emojis" turns off flying emojis only, not reactions on
  messages; the owner may ask to change it.
- **P-LEGAL-B (1 Dec): no click-to-load gate** for TikTok / Twitch / Kick / SoundCloud players; the privacy page
  discloses them; one question for the lawyer.
- **R8-21 (1 Dec):** watchers keep seeing Sea Battle ships and Duel letters live (option B); the owner: a stranger
  joining the room is noticed anyway. The cheat risk is written in the games reference.
- **FR3 (1 Dec):** the film rating results card takes design A (verdict tiles).
- **Own camera mirrored (CAM11):** like Meet / Zoom, my own front-camera preview is a mirror; others see me unmirrored.
- **NX3: none.** No creator-host adapters (Bunny, Gumlet, Cloudflare Stream, Wistia) and no Dailymotion: the
  extension is enough; closed, not a 1.0 item.

## Local hand-test round 6 (1 Dec 2026, live 0.9.97.266, processed by the Planner)
- PASS 6 (gl4d, gc2a, qa4, t98-5, makehost, gfit1). FAIL ec1 (file video end: no end card, ghost pause) and partial
  failures (SoundCloud ghost seek, Sea Battle placing at 1000×680) → cards QA6 (lane A) and GL7 (Game Studio). The board
  was cleaned the same day: obsolete or superseded items dropped, tablet checks merged into one item.

## Owner's to-dos (settings and accounts; tell the Planner when done)
> **The Planner reminds the owner of these in the Planner chat** (owner, 3 Dec: "remind me as always", reminders live
> here, not in his calendar or his own planner). Remind at the dates below and at every summary until done.
- [ ] Sunday 6 Dec (owner's plan): update the extension the new way (new empty folder → Remove the old card → Load
  unpacked) and run the board's "🆕 2 Aralık işleri" tests, the Mac film-tab test first.
- [ ] `WIPE_TOKEN` (3 Dec, owner said he will add it; before the store at the latest): KeePass 40 letters + digits →
  GitHub → Settings → Environments → production → Add environment secret `WIPE_TOKEN`; then "WIPE_TOKEN eklendi".
- [ ] Cloudflare (22 Nov, `playbooks/cloudflare.md`): confirm 2FA and the members list; usage notifications at 50 / 80 %
  (Workers requests + Durable Objects) and the error-rate alert; open one invocation log so Claude can compare its
  fields with the privacy policy (CF-8).
- [ ] Google Cloud: confirm 2FA and that the YouTube key is restricted to the YouTube Data API + our site.
- [ ] The private feedback repository: Watch → Custom → Issues, so an `outage` issue reaches your phone. [0.9.97.92]
- [ ] Before the store: the Microsoft Partner Center account for Edge Add-ons (`web-store.md`).
- [ ] Legal (LEGAL2, 1 Dec; owner 3 Dec: he reads them right before the store): read the 1 Dec "Changes" lines of privacy and terms (one new terms rule: no recording or
  passing on others' voice, camera or group photo without permission). Before the store, a lawyer on the points in
  `docs/internal/security-review-legal-2.md` (KVKK art. 9 transfer route for Cloudflare / GitHub / Google, VERBİS
  exemption, no EU representative, 13–16 without age check, EU consumer clauses, privacy page as aydınlatma metni,
  third-party players load without a click (P-LEGAL-B)).
- [ ] Chrome Web Store + Edge submission (STORE4 #874, 1 Dec): only after the Planner says "ready" (EXT-SEC live, name
  picked). Steps: `docs/internal/web-store.md` and `docs/internal/store-checklist.md`; the Planner gives them in Turkish.
- [ ] GitHub by hand (GH1, 1 Dec): repo → ⚙ About: description "Seatlit: watch any video together with friends, in
  sync. Free, no accounts. A website + a browser extension for any HTML5 video. Source-available.", website the live
  address, topics watch-party, video-sync, watch-together, synchronized-playback, chrome-extension, browser-extension,
  cloudflare-workers, durable-objects, websocket, webrtc, typescript, youtube; Settings → Social preview: upload
  `docs/internal/design/github/social-preview.png` (check it says Seatlit). Wait for the name pick if it may change.

## Pending decisions (owner's)
- **Domain:** buy seatlit.com (+ .app) after the local name-ideas report (NAME-a, 30 Nov; `custom-domain.md`); then the
  handles and the move.
- **NX3:** closed 30 Nov (none).
- **Open: VPN / TURN timing** (asked 23 Nov 2026; the Planner asks again at every reply): a after the store, a
  fallback-only relay with a budget brake (needs a card on Cloudflare; recommended) / b after 1.0 / c never.
- **Cloudflare Realtime card:** Cloudflare asks for a card even for the free quota and has no spending cap, so voice
  stays peer-to-peer. With a card: Worker secrets `REALTIME_APP_ID` + `REALTIME_APP_SECRET`, the code switches to SFU
  by itself (`ses-goruntu.md`), a budget brake is mandatory, and the same card could hide IP addresses in voice,
  camera and streams (ROADMAP Phase 2).
- **Chrome Web Store submission:** not submitted, no rush (owner, 26–27 Nov; card STORE2). **Trademark filing, donations, legal entity:** `ROADMAP.md` §4.
- **Film page intro** (play the room intro on the film page or not; Planner recommends not): decided right before the store
  submission, not now (owner, 17 Nov 2026).
- **After 1.0:** a Firefox extension (L), a TURN relay (Phase 2). Not planned: a Safari extension, Opera's own store.
- **TV (owner, 17 Nov 2026):** all three, in this order: short term a TV-browser mode joined with a short code
  (after 1.0 for now, maybe earlier), medium term Google Cast / Google TV (one-time developer fee), long term an Android
  TV app. Cards are written when the first one is due.

## Ideas waiting for the owner's pick
Claude's and the sessions' ideas that came up mid-task (`CLAUDE.md` §4: never built without a card). The full list
with what became of each (built in 0.9.93.2, Test Lab, not planned …) is in `archive/status-history.md`.
- **Small leftovers (1 Dec night):** TR "▶ Başlat" on the "Up next" card → "Sıradakini başlat"; the phone end card's
  backdrop is not blurred; the old `room-more` harness (not in CI) has 4 stale failures; `contrast` (19 min) and
  `games-more` (16–19.5 min) near their 25-min limit; Quiz category chip cut to "Tra…" at 1000×680.
- **Small leftovers (lane A reports, 30 Nov):** lab-video's drift check should wait for the room to play before
  `video.drift` (one CI flake); in the feed drawer, room buttons peek out cut off at the edge (FD1 layout).
- **Room first-look leftovers (QA4, 30 Nov):** Leave voice is icon-only on computers (easy to mix up with Share);
  Settings > Room says "Give it a name to keep it" while a generated name shows; the phone empty room's mascot sits
  alone in a corner; room activity shown by default on the phone but hidden on the computer; "4 watching" on home has
  low contrast over the yellow glow; the tie card lists Liked most / least names in opposite order.
- **Games, tall phones (GL6 first look, 30 Nov):** Quiz, Duel and chess leave empty bands above and below on a tall
  phone; Sea Battle on an upright tablet shows Ready not in the primary colour. Next Game Studio group.
- **The room at 2560 (THEME10 first look, 30 Nov):** the UI does not scale up on very wide screens; a later look.
- **Invite with the film time:** the invite window also offers "invite with the film time" when one is set (agreed for
  0.9.95, not built yet).
- **A TV can keep the host role:** fix with the TV work above (Google Cast step).
- **Screenshot on failure for the feed harness:** `scripts/harness/feed/run.cjs` failed once on main (the friend's
  `#feed-row-pause` never visible) and CI kept no picture (B2, 16 Nov).
- **Old game layout points (16 Nov):** tablet: an empty band above the game; Draw & Guess rounds "1 / 2 / 3" vs "1 tur".
- **Quiz conquest mode (basic, owner parked 27 Nov):** map regions taken by questions, attack neighbours, a capital.
  Open choices: map (own island recommended), pawn vs neighbour rule, round style (everyone picks a target + one shared
  question recommended), catch-up rules, ending (N rounds + early win recommended), inside Quiz (recommended) vs a table.
- **Later (27 Nov night):** S2 one connection per person (tab model, only if rooms grow); games-sweep `iphoneSide` /
  `smallSide` sizes still assume sideways phone games; theme art placement for Design (themes-gaps.md "Left").
- **Later ideas (21 Nov):** an extension shortcut to toggle the mic from any tab (`chrome.commands`, toggle only,
  needs a store update); a noise-suppression switch; Sea Battle's pirate sails and paper boat redrawn.
- **Game leftovers (21 Nov):** Test Lab 🤖 friends can share the player's name (`lab-table-friend.ts`); room.css's
  global `.slot` rule hits any game element with class `slot`. Phone Games tab: Last Heart's ± amounts panel covers the table while open.
- **Small leftovers (Planner, 20 Nov):** upright-tablet Shorts bar has no ⋯ More; the feed drawer cuts room text
  mid-word; live e2e `quota.mjs` flake (shards share one address); `side-games-polish` harness stale since GW5.
- **Leftovers (23 Nov):** the frame-owner harness keeps its own range film server: switch it to CI6's shared test
  video (SLOT1); Draw & Guess pre-existing items from DG3's first look: a phone hides the big word with 5+ results,
  "(you)" cut in the phone player grid, "started by Ro…" cut in the table head, ❓ has no text label on a laptop.
- **Room bots like Discord bots** (owner, 23 Nov 2026): after 1.0 (ROADMAP Phase 2).
- **Adult-site policy for the extension** (owner's question, 23 Nov 2026): block such sites or not; open, the owner
  decides.
- **Leftovers (24–27 Nov):** QA27: the door card sits over "Şimdi aç" on a laptop; the TR shortcuts card wraps a
  single word. QZ8 polish: the result card shows the lobby at its edges, a lose line after a big loss, sideways-tablet
  space under the answers. Pixel 7 Duel's revealed-letters mini grid is 0 px; games-sweep `iphoneSide` / `smallSide`
  sizes stale. CI watch: phone-sideways note flake, game-proportions wide 2560 lobby, Five Frames compact card, sea
  corner tap, "Voice leave and rejoin" round 15 (camera reconnect).
- **AP1 leftovers (23 Nov):** a file video's own mute button sits next to our sound pill; the phone room has no play /
  pause / progress over a file video; a tablet's empty chat box is a large empty area.

## Testing in the cloud
The tested sequence moved to `docs/internal/cloud-testing.md` (21 Nov 2026).
