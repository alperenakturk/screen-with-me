# QA sweep, 25 Nov 2026 (pre-store audit)

A full look at Moviemigo on a local build of `main` (`3b4ecd7`, 0.9.97.141) before the Chrome Web Store submission.
Role: 🔎 Research + 🛡️ Security (read-only), asked by the Planner. Nothing in the product was changed; every finding
ends in a proposed card (end of file). Companion files: `security-review-6.md` (security + KVKK / GDPR) and
`store-readiness.md` (store review risks).

**How it was done**
- `npm run build`, `wrangler dev` with the lab flags (CI's `prepare` action), a generated 11-min test video on
  `film-server.mjs` (YouTube is the CI4 stand-in, so YouTube's own player is not judged here).
- `scripts/shots.cjs` over every screen it knows: **EN** 74 site screens + 11 games + 4 group-photo designs at
  **7 sizes** (laptop 1366 × 768, desktop 1920 × 1080, upright tablet 820 × 1180, sideways tablet 1180 × 820,
  iPhone 13, a 360 px Android, a sideways iPhone): 525 pictures. **TR** 22 screens + 11 games at laptop, tablet,
  phone: 94 pictures. Each folder went to fresh reviewer subagents with only `REVIEW.md` (CLAUDE.md §9 2b); their
  "bugs" were checked by hand where it mattered (marked ✔ = seen by me in the picture or the code).
- Extension: `popup/run.cjs` (all pass) and `embed/run.mjs` with the dev extension under real Chromium (see QA-E1).
- Accessibility: the `a11y` (axe + keyboard tour), `keys` and `contrast` harnesses (all green), plus an own sweep of
  every `shots.cjs` screen at laptop + phone: axe WCAG 2.1 AA, unnamed controls, targets < 24 px (< 44 px for game
  controls on a phone), inner scrollbars, sideways page scroll (§3).
- Speed: `perf/run.cjs`, `phone-speed/run.cjs`, `size-budget.mjs` and a source-map breakdown of the room chunk (§5).
- Texts: `check-texts`, `check-game-text`, `check-name` (green) plus scans of every EN / TR string (§6).

Screenshots are not committed; rebuild one with
`NODE_PATH=$(npm root -g) node scripts/shots.cjs --screens <screen> --sizes <size> [--langs tr]`.

Severity: **store** (could hurt the store review or a reviewer's first run) · **bug** (broken, or against a §7 rule)
· **ux** (works, but confuses) · **polish**.

## 1. Result in short

- **Nothing blocks the store submission in the product itself.** The store-facing risks are in the listing text and
  one extension script (`store-readiness.md` S-1 … S-3).
- **Extension overlay works** (popup harness green; the film page opens as the room, the video sits in the hole). The
  embed harness is stale after SLOT1 and fails from its game step on (QA-E1, harness only).
- **Accessibility is in good shape:** axe finds 3 issues over 149 screen runs, the keyboard tour and the contrast
  harness pass. Real gaps: two contrast misses (one on the extension page's download button), game controls under
  44 px on phones / touch tablets, and the group-photo / recap controls on phones.
- **The phone got slower:** room 473 → 877 ms (`phone-speed`, budget 1500) and home 618 → 892 ms since 8 Nov; the
  English dictionary (56 kB of text) is in the entry script of every page (§5).
- **Biggest visible bugs:** side games' free window covers the chat box on a laptop (QA-5 of 22 Nov, still open,
  now QA-G1); on a phone "Watch in a window"'s main button is unreadable under a "Loading the video…" pill (QA-S1);
  the 5-camera grid and CAM5's 4-person frame have uneven tiles (QA-S2, S3); group-photo captions cut
  ("…togeth…", "25 November…"); on a 360 px phone the group photo pushes the chat box under the tab bar and the games
  hall's second row is cut; Turkish labels cut ("Oda görün…", "HERKES Gİ…").
- **22 Nov items rechecked:** QA-1, QA-2 fixed; QA-3 fixed (the bot button shows on the tablet); QA-14 fixed
  (`bluetooth` gone from Permissions-Policy); QA-5, QA-6, QA-9 (partly), QA-17, QA-18, QA-22 still open (below).

## 2. Findings

### 2a. Games and the group photo (EN, 7 sizes)

| Id | Sev | Screen · size | What is wrong | Files (likely) |
|---|---|---|---|---|
| QA-G1 ✔ | bug | Snack Bar, Window Garden, Five Frames · laptop, sideways tablet, upright tablet | The side game's free window covers the side panel: on a laptop the chat box ("Say something…") is hidden, so nobody can chat while a side game is open; at 1180 × 820 it covers the Chat / Queue / People tabs and sticks out ~10 px past the panel; on the upright tablet it hides Join voice, Queue and People. (QA-5 of 22 Nov, still open.) | `games/stage.ts`, `stage.css` |
| QA-G2 ✔ | bug | Group photo "Lantern night" · all sizes | The red ribbon caption is cut: "…3 h 12 min togeth…" | `ui/recap-photo-draw.ts` |
| QA-G3 ✔ | bug | Group photo "Scrapbook" · all sizes | The torn-paper caption is cut: "Moviemigo remembers… Wednesday, 25 November…" (the year never shows) | `ui/recap-photo-draw.ts` |
| QA-G4 ✔ | bug | Group photo "get ready" · 360 px phone | The picker (designs + Camera / Avatar / Not me + Remember) and the avatar strip take the height; the chat composer is pushed under the bottom tab bar (only the tops of its buttons show). On the other photo screens at 360 px "No messages yet…" is cut by the composer. | `ui/recap-photo.css`, `phone.css` |
| QA-G5 | bug | Window Garden · every size | The pot card's water line is cut: "25 min of water, then 4× slow…" (TR misses its verb too: "…sonra 4 kat yavaş") | `games/garden.ts` / `.css` |
| QA-G6 | bug | Five Frames Duel · upright tablet | Mode select reads "Normal mo…" (QA-6 of 22 Nov, still open) | `games/duel.css` |
| QA-G7 | bug | table games · upright tablet, sideways tablet (touch) | Header buttons ❓ 🪟 🎮 ↩ ■ ✕ are icon-only and ~38 px on a touch tablet (§7: game controls 44 px on touch; CLAUDE.md §6 tablet = phone). ↩ (leave) and ■ (close the table) can't be told apart without a hover tooltip. Classics and Quiz show text labels in the same place. | `games/stage.ts`, `stage.css` |
| QA-G8 | bug | Four in a Row, Sea Battle · phone | Measured: Four in a Row's column buttons 41 × 42 px, Sea Battle's cells 37 × 37 px (< 44, §7). Sea's 10 × 10 grid can't reach 44 on a 390 px phone: needs a rule decision (cells as one big target with a cursor, or a zoom) | `games/match.ts`, `games/sea.css` |
| QA-G9 | bug | Snack Bar, Window Garden, Five Frames · touch tablet | ×1 / ×10 / Max, the garden's top-row icons, Five Frames keys and EN / TR chips ~25–30 px on a touch tablet; the window's resize grip overlaps the Enter key | side-game CSS |
| QA-G10 | ux | group photo · every size | The seat codes (A1, B2…) and name plaques are ~5–6 px at laptop / tablet size; small numbers ("1", "2", "h 1"…) are half-clipped at the frames' bottom-left on the placeholder faces (probably the lab's fake camera picture, to confirm); the lone ✕ at bottom-left doesn't say whether it skips or closes | `recap-photo-draw.ts` |
| QA-G11 | ux | every game · sideways phone | A game or the group photo in the video's place shows only "Turn your phone upright / Only the video plays sideways"; the note could name what is waiting ("Your Quiz table is upright") | `ui/phone-room.ts` (PH4 turn note) |
| QA-G12 | ux | table titles · laptop, desktop | "Tic-tac-toe · Alex" ("started by" dropped; Alex reads like part of the name) at laptop size, while Quiz / Classics keep "started by Alex"; TR "Amiral Battı · Alex" vs "… · Alex açtı" | `games/stage.ts` (QA-9 follow-up) |
| QA-G13 | ux | Five Frames Duel · all | Four drop-downs without labels ("Medium", "One game", "3 min", "Normal mode") | `games/duel.ts` |
| QA-G14 | ux | Quiz · all | The 🏆 chip after 5 / 10 / 15 questions has no hint of what it means | `games/quiz.ts` |
| QA-G15 | ux | Classics · all | No ❓ How to play in the header, unlike every other table (QA-18) | `games/match.ts` |
| QA-G16 | ux | Snack Bar, Window Garden | A bare ↻ beside achievements: unclear that it restarts (the GC2e confirm exists, but the button itself has no label) | `games/snack-bar.ts`, `garden.ts` |
| QA-G17 | polish | games hall · phone vs desktop | The Duel table is "Five Frames" on the phone and "Five Frames Duel" elsewhere (QA-17, open); Five Frames' mode is "Daily" on the phone, "Daily word" on tablet / laptop | `games/gallery.ts`, `five-frames.ts` |
| QA-G18 | polish | table lobbies | Lobbies still differ (QA-18): "Ready" (Duel) vs "Start the game"; Sea Battle has no 🏆 and no player list; "👁 0 watching" shown when nobody else is in the room; "Alex (you)" on laptop, "Alex" on tablet; Five Frames says EN / TR where others say English / Türkçe | `games/*` |
| QA-G19 | polish | phone games | Header buttons and "Play vs bot" / "Just watch" ~43 px (1 px short); Four in a Row's holes touch the board's edge; Garden's ▶ touches the screen edge; Quiz's card has ~250 px empty above it | game CSS |
| QA-G20 | polish | desktop 1920 | Draw / Quiz / Poker / Duel setup text scales to ~26 px while the header buttons stay ~13 px | `games/stage.css` |
| QA-G21 | polish | Poker | "Hold'em", "Blinds start at 2/4" (TR "Kör bahisler") is jargon for a general audience; an orphan last line "5 hands." on laptop | `i18n.ts` `poker.*` |
| QA-G22 | polish | group photo · laptop | While the photo screen is up, the "Search YouTube" box shows a focus ring (focus went there, not to the photo) | `ui/recap-photo.ts` |

### 2b. Turkish (laptop, tablet, phone)

| Id | Sev | Screen | What is wrong | Fix |
|---|---|---|---|---|
| QA-T1 | bug | Shorts rail · laptop | "Oda görün…" cut (the TR label is longer than "Room") | "Odaya dön" (glossary) or let it wrap |
| QA-T2 | bug | group photo "get ready" · all | Ticket text cut: "HERKES Gİ…" | fit or shorten |
| QA-T3 | bug | recap summary | The heading "ÖZETLE" is an imperative ("summarise!") | "ÖZET" / "GECENİN ÖZETİ" |
| QA-T4 | ux | Quiz lobby | "Hızlı ve ilk cevaplar daha çok puan alır, her soru aynı değerde; yalnızca en yakın sayı tahmini puan alır" reads as a contradiction | "Doğru ve hızlı cevap daha çok puan alır; sayı sorularında en yakın tahmin kazanır." |
| QA-T5 | ux | Snack Bar | "6 B" (milyar?) and "Sev. 1" are cryptic abbreviations | "6 milyar", "Seviye 1" (or a short unit the EN side also explains) |
| QA-T6 | ux | ⚙️ Sound | The text says the film plays at "yarı sesle" while the slider shows 70 % | make the text follow the setting |
| QA-T7 | ux | ⏏ Kick dialog | "Alex hemen odadan çıkar" + button "Çıkar" reads as both "leaves" and "remove" | "Alex hemen odadan çıkarılır…" |
| QA-T8 | ux | games hall | "Stub kim, artık yazıyor" and "Kenarda 3" read oddly (reviewer; to recheck in the hall's "What's new") | rephrase |
| QA-T9 | polish | rate the film | "3.5 / 5": Turkish uses a decimal comma ("3,5 / 5"; Snack Bar already does) | `toLocaleString('tr')` |
| QA-T10 | polish | Watch in a window dialog | "…kendi sitesinde senkronlar" (slang); title "Bu link bir web sayfası" could say "film sayfası" (glossary) | "eşitler" |
| QA-T11 | polish | home hero | "Senkron · 30 ms" (a unit in the UI, §6) and the bubble "işte bu kısım! 😄" starts lowercase | "Tam senkron" |
| QA-T12 | polish | ⚙️ Me | "Adın, resmin ve teman": the join card and photo say "avatar" | "avatarın" |
| QA-T13 | polish | Draw & Guess, Poker lobby | awkward rule lines; "Kör bahisler" jargon | see the reviewer's wording in §7 cards |
| QA-T14 | polish | sources | chip "Linkten" reads oddly | "Link" |

Glossary checks were clean in Turkish: no "isim", "buton", "video sayfası" or "katman" in any user-facing string.

### 2c. Site screens (EN, 7 sizes)

Reviewed: laptop (70 pictures), iPhone 13 (57), upright tablet (59), and 49 key screens at desktop, sideways
tablet, 360 px phone and sideways phone. Reviewer items that come from the test setup were dropped (raw YouTube ids
as titles and broken thumbnails: the CI4 YouTube stand-in with YouTube blocked; Vimeo "Not available yet": no Vimeo
key on a local server, same as 22 Nov; the host "removing" Alex: the shot's own data; "Rate the film" over an empty
room: the lab opens it).

| Id | Sev | Screen · size | What is wrong | Files (likely) |
|---|---|---|---|---|
| QA-S1 ✔ | bug | Watch in a window (NX2) · phone, 360 px | The "⏳ Loading the video…" pill is drawn on top of the "🪟 Show the film window" button: both labels overlap and the main button can't be read. On every size the "Loading the video…" pill stays up for a film page that never loads in the room (it plays in the person's own window). | `ui/hand-sync.ts`, `room.ts` loading pill |
| QA-S2 | bug | 🎥 camera window, 5 cameras · laptop, desktop, sideways tablet | The two bottom tiles are ~1.5× the size of the top three and span the full width (CAM3 says equal 4:3 tiles, 2 centred below). Same as QA-12 of 22 Nov, still open. | `ui/cam-float.ts`, `shared/cam-grid.ts` |
| QA-S3 | bug | cameras in the frame, 4 people · laptop | Bands of ~110 px each side; 2 small tiles on top, one wide below; my own corner tile sticks out past the grid into the band. 6 people: the top row is much shorter than the bottom row. | `cam-grid.ts` (CAM5) |
| QA-S4 | ux | camera window in an **empty** frame · laptop, desktop, sideways tablet | The camera window opens over the empty room's guide ("No video yet", "Invite your friends", "Copy invite link", "Search a video"), leaving "o yet", "e link" visible. §7: in an empty frame the cameras go *in* the frame. | `ui/cam-float.ts`, `frame-owner.ts` |
| QA-S5 | bug | games hall · 360 px phone | The second row of game tiles is cut by the bottom tab bar ("Classics", "Sea Battle", "Five Frames" sliced through) | `games/gallery.ts`, `phone.css` |
| QA-S6 | bug | ⚙️ Settings on a phone (View / Rules / Schedule) | `settings-view`, `settings-rules`, `settings-schedule` all show the top of the Me tab (the jump to the section doesn't happen on a phone); at 360 px the "SOUND & CAMERA" heading is cut by the tab bar | `ui/settings-dialog.ts`, `phone-room.ts` |
| QA-S7 | ux | room on a phone | 📌 🔄 ⏭ are bare icons; 🔄 (sync) has no label or caption; the voice card hides when I am in voice (no faces, no Leave) on the phone (`together` phone) | `phone-room.ts` |
| QA-S8 | ux | Watch in a window · phone | The dialog's focused main button is "🧩 Get the extension", which the extension page says is for computers only | `ui/hand-sync.ts` / dialog |
| QA-S9 | ux | kick dialog · phone | Says to lift a ban in "People tab → Removed"; the phone has no People tab (Room, Search, Games, Me) | `i18n.ts` kick text by device |
| QA-S10 | ux | camera refused · phone (iOS) | Steps name desktop Chrome ("lock icon", "⋮ → Site settings") on Safari iOS | voice refusal text by browser (`device.ts`) |
| QA-S11 | ux | camera refused · laptop | The error bubble covers "Play now" ("Play nov") and my avatar instead of sitting by the red 📷 | `ui/voice.ts` |
| QA-S12 | ux | cameras on, not in voice · laptop | My camera is on in the frame, yet the voice card offers "Join voice" and the rail's 📷 doesn't look on | `ui/voice.ts` |
| QA-S13 | ux | Watch in a window · laptop | Text says "…then press ✅ Ready" when I am already ready; "Alex paused everyone… pause yours" shown to Alex (should be "You"); ✅ Ready and ▶ Start together look the same; "Cancel" wraps alone | `ui/hand-sync.ts` |
| QA-S14 | ux | games hall popover · laptop, desktop, sideways tablet | Covers the middle of the **playing** video and on 1180 × 820 runs past the player card's bottom edge (§6 / §7 frame rules: no free window over the video) | `games/gallery.ts` |
| QA-S15 | ux | search results, TikTok back · laptop | The page is taller than 768: the side panel's bottom edge is cut and the page scrolls; in TikTok-back the full-width "📋 Paste and play" bar pushes everything down; its hint floats near Invite, far from the button | `ui/search.ts`, `room.css` |
| QA-S16 | ux | Shorts · desktop | Two rails at once: the icon rail inside the player and the labelled Shorts bar (React, Games, Voice, Camera, More); Voice / Camera look "on" when not in voice | `shorts.css`, `fullscreen.ts` |
| QA-S17 | ux | Shorts more · laptop | "Feed" vs "Shorts feed" for the same button; "Sync test" greyed out with no reason | `ui/shorts-feed.ts` |
| QA-S18 | ux | ⚙️ Room · laptop | (QA-11 of 22 Nov, still open) the generated room name is shown as the title and the text says "Give it a name to keep it" | `room.ts` |
| QA-S19 | polish | sources picker · all | "Music" shows two tiles and a large empty area above "Subscription services"; 11 tiles leave a gap in the last row; at 360 px the tiles lose their subtitles | `ui/sources-pop.ts` |
| QA-S20 | polish | feed drawer · laptop, phone | The drawer cuts "Play now" ("Pla") and "Next" ("Ne") and hides the rail; on the phone the sheet's top edge cuts "Search a video" / "Invite" | `ui/feed-window.ts` |
| QA-S21 | polish | invite · all | "Anyone who opens this link comes into this room…" wraps at half the dialog width; at 360 px no dimmed backdrop (QA-21 of 22 Nov) | `ui/invite.ts`, `phone.css` |
| QA-S22 | polish | home · laptop, desktop, phone | "Scroll Shorts together" card's left edge (x 52) doesn't line up with the feature row (x 119); a ~120 px empty band on desktop; star dots over the headline and the "Join with a code" border on a phone | `home.ts`, `styles.css` |
| QA-S23 | polish | room · laptop | Two stray specks at x ≈ 1043 between the video column and the side panel (y ≈ 322, 585) | `room.css` (to find) |
| QA-S24 | polish | voice ring · phone | The green speaking ring around my avatar is cut by a square box on its right | `phone.css` |
| QA-S25 | polish | rail speed · laptop | "1.25×" chip text touches the chip's edges | `ui/fullscreen.ts` |
| QA-S26 | polish | activity toggle | "Hide activity" (open) on phones vs "Show activity (1)" (closed) on desktop / tablet for the same screen (by design since QA-2? to confirm) | `ui/chat.ts` |
| QA-S27 | harness | `shots.cjs` | `frame-join` at laptop was not captured in this run (listed, missing); the `camera-*` screens use the computer's camera-window lab commands, so on a phone they show an empty room: the phone's camera row (PH5e) has no first-look screen | `scripts/shots.cjs` |

Screens the reviewers found clean at laptop size: help, privacy, terms, extension, join, room, room-video,
shortcuts, sound-pill, chat-delete, camera-arrive, voice-crowd-note, every ⚙️ tab but Room, rate-results,
recap-summary.

### 2d. Extension

| Id | Sev | Where | What | Status |
|---|---|---|---|---|
| QA-E1 | harness | `scripts/harness/embed/run.mjs` (not in CI) | Passes its first 46 checks (overlay opens, video in the hole, ad-tip, reload, window in front, reaction tray, games hall). From the Classics step on it fails: since SLOT1 a game in the frame unloads that person's video and leaves "Join in?"; the harness never presses ▶ Join in, so later checks (Riley plays → film plays, emoji islands, pins, fullscreen) find no video, and it crashes at l. 767 (`Object.assign(cover, cover2)` with `null`). Not a product bug (the "Join in?" card is correct per §7 "frame belongs to one thing"). | open (harness) |
| QA-E2 | ux | overlay on the film page, Snack Bar open | The side game's window covers the voice card and the chat tabs, same as QA-G1 | with QA-G1 |
| QA-E3 | polish | `mic.html` (extension permission page) | EN text says "video page" twice (glossary: "film page") | `apps/extension/src/mic.ts` |

## 3. Accessibility

Harnesses: `a11y` (axe on 6 screens + the keyboard tour), `keys` (the key router) and `contrast` (every text run):
**all green**. Own sweep (149 screen runs, laptop + phone, every `shots.cjs` screen, axe WCAG 2.1 AA with the test
context bypassing the CSP):

| Id | Sev | Where | What | Fix |
|---|---|---|---|---|
| QA-A1 ✔ | bug | `extension.html` "Download" button | white on `#7c5cff`, 4.34 : 1 (< 4.5, §7 "white text on a button ≥ 4.5 : 1"); the page the store reviewer may open | darken to the site's primary hover shade |
| QA-A2 ✔ | bug | Shorts feed label (`#shorts-feed-label`) · laptop | `#9f86ff` on `#2f305f`, 4.28 : 1 | a lighter tint |
| QA-A3 ✔ | ux | Shorts feed (`#player` scroll list) · laptop + phone | `scrollable-region-focusable`: the scrollable Shorts list can't get keyboard focus (keys ↑ / ↓ work through the key router, so this is a screen-reader / Tab issue) | `tabindex="0"` + a label on the list |
| QA-A4 ✔ | bug | Four in a Row / Sea Battle · phone | game targets 41 px / 37 px (QA-G8) | — |
| QA-A5 ✔ | ux | recap show controls · phone | Pause / Next scene / Music / Close are 32 × 32 px (pass 24, but they are the show's only controls on a touch screen); "⬇ Save image" 131 × 32 | 44 px on touch |
| QA-A6 ✔ | bug | game stage | the stage's `aria-label` is `'PlayWithMe'` (`games/stage.ts` l. 263): a screen reader says the old name, in English in both languages (§6 glossary: never "PlayWithMe") | a translated "Game" / "Oyun" + the game's name |
| QA-A7 | ux | table headers on touch | icon-only ↩ / ■ / 🪟 rely on `title` (no hover on touch) | visible labels (QA-G7) |
| — | ok | everywhere | no control without a name (buttons, links, inputs, tabs, menu items); no page-wide sideways scroll at 390 px; no `outline: none` without a ring (contrast + a11y harness) | — |

Inner scrollbars found (§6 "no scrolling inside a view"): the phone's ⚙️ Me / Room / Rules / About panels and the
games hall panel scroll on an iPhone 13 (long lists: acceptable, they grow with options); the Test Lab drawer
(dev only). The settings toggles' `<input>`s are under 24 px but sit inside full-width labels (the label is the
target): fine.

## 4. Store-facing first run

What a reviewer sees in the reviewer-note flow (home → Create room → paste a page → Go to the film): the home, join
card, room and extension page screens show no bug at laptop size (see §2c); QA-A1 is on the extension page itself.
The listing / manifest risks are in `store-readiness.md`.

## 5. Performance

**Timings** (local build under `wrangler dev`, cloud container; median of 3 fresh visits; 8 Nov from `perf-1.md`):

| Step | Phone 8 Nov | Phone 25 Nov | Laptop 8 Nov | Laptop 25 Nov |
|---|---|---|---|---|
| Home → "Create room" visible (`perf`) | 681 ms | 1078 ms | 265 ms | 315 ms |
| Join card → name field | 537 ms | 903 ms | 215 ms | 454 ms |
| Room: Enter → live connection | 478 ms | 1163 ms | 172 ms | 235 ms |
| Game: Classics asked → picker | 314 ms | 591 ms | 75 ms | 178 ms |
| `phone-speed` (budget 1500 each) home / join / room | 618 / 528 / 473 ms | **892 / 717 / 877 ms** | — | — |

Container speed varies between sessions, so read the trend, not single numbers: the phone room step nearly doubled
in 17 days while staying inside its budget.

**Weight** (`size-budget.mjs`): room page JS **160.3 kB** gzipped in 20 files against a budget of **161** (card JS1's
target: ≤ 148, toward 145); CSS 36.5 / 38; first stylesheet 5.8 / 12. Largest files on the room page:
`room-*.js` 104.6 kB, `index-*.js` (entry) 26.1 kB, `app-*.js` 9.5 kB.

**What is inside** (source-map breakdown of the minified room chunk, 342 kB raw / 107 kB gz):

| Source | Raw kB | Needed at room load? |
|---|---|---|
| `room.ts` | 90.3 | yes (the room's markup and wiring) |
| `ui/voice.ts` + `shared/voice-p2p.ts` + `shared/voice.ts` + `ptt-key`, `voice-devices`, `talk-window`, `cam-watch`, `cam-grid` | 61.2 | only the "Together" card's faces; the WebRTC, devices, push-to-talk and camera grid only once someone joins voice |
| `ui/cam-float.ts` | 20.9 | only when a camera is on |
| `ui/fullscreen.ts` | 13.3 | the rail is; the fullscreen layer itself only on ⛶ |
| `ui/chat.ts`, `reactions.ts`, `sync-engine.ts` | 31.2 | yes |
| `ui/live.ts` (streams) | 6.6 | only when someone streams |
| `ui/shorts-feed.ts` | 4.5 | only with Shorts |

**Entry chunk** (`index-*.js`, loaded by every page, counted in the room budget): 75 kB raw of which **`i18n.ts`
(the English dictionary) is 66.5 kB**. By key prefix, ~21 kB of it is text for things that are lazy or on other
pages: `poker.*` 6.6, `games.*` 3.1, `tv.*` + `tvtest.*` 3.9, `draw.*` 2.1, `quiz.*` 1.6, `hub.*` 1.4, `diag.*` 1.4,
`game.*` 0.9.

**Quick wins, ranked** (estimates in gzipped kB on the room page):
1. **Move game / TV / diagnostics texts out of `i18n.ts`** into their chunks' `TEXT` tables (the pattern
   `check-game-text` already checks): −6 to −7 kB on **every** page, home included. No behaviour change.
2. **Lazy voice + cameras:** keep a small "Together" faces module in the room chunk; load `voice-p2p`, devices, PTT,
   talk window, camera grid and `cam-float` on the first Join voice / 📷 or when the welcome says someone is in voice
   or has a camera on: −12 to −18 kB. Needs care with the Test Lab hooks (they must load the chunk on first call, as
   JS1 says) and the voice harnesses.
3. **Lazy streams and Shorts feed:** `live.ts` on the first stream message, `shorts-feed.ts` when a Short plays:
   −3 kB.
4. Lazy link parsers for rare sources (already noted in `OPTIMIZATION.md` "Ideas").
Items 1 + 2 bring the room to ~138–142 kB, under JS1's 148 and back toward 145, and should take back part of the
phone-time growth (less script to parse on a 4× slower CPU).

**Slow start paths seen:** none new beyond the weight. The first phone home visit (1650 ms in run 1 of `perf`) is the
cold font + script fetch; later runs 1020–1080 ms.

## 6. Text check (every EN and TR UI string)

`check-texts` (3618 strings, each EN + TR), `check-game-text` (12 game tables) and `check-name` (779 files, no old
name) are green. Scans of every value in `i18n.ts`, `i18n-tr.ts` and the 411 inline `{ en, tr }` pairs found:

| Id | Sev | Where | What | Fix |
|---|---|---|---|---|
| QA-X1 | bug | `games/stage.ts` l. 263 | `aria-label: 'PlayWithMe'`: old name, banned by the glossary, untranslated (= QA-A6) | translated label |
| QA-X2 | ux | `i18n.ts` `games.classics.text`, `games.dama.title` | The English text says "…Four in a Row, dama, chess…" and the game is titled "Dama": a Turkish word in English copy (TR is right) | "Turkish draughts (dama)" in EN, or "Draughts" |
| QA-X3 | polish | `five-frames.ts` `how4`, `duel.ts` `how4Line` (EN) | "no names of people or places (like Fırat)": a Turkish example in English text (CLAUDE.md §3: English examples) | "(like Paris)" |
| QA-X4 | polish | `i18n.ts` `settings.waitForAll` "Wait for anyone buffering"; store screenshot 3 "still buffering" | technical word (§6) | "Wait for anyone still loading" |
| QA-X5 | polish | `syncGood` / `syncBad` / `tv.syncBehind` / `tv.syncAhead` / `shorts.measureHint`; home hero "Sync · 30 ms" | "ms" in the UI (§6 no technical words); the measure hint is a lab-ish readout | "about a frame apart" / "✓ in sync" |
| QA-X6 | polish | `public/help.html` EN + TR | ".m3u8 streams" and "our server's clock" still there (QA-22 of 22 Nov, open) | "live streams (HLS)"→"live stream links"; "the room's clock" |
| QA-X7 | polish | `apps/extension/src/mic.ts` (2×), `public/extension.html` "2. Paste the video page" | "video page" (glossary: film page) | "film page" |
| QA-X8 | polish | `i18n.ts` `classics.botPlay` "Play vs bot" / Sea `botPlay`, while the bot is named "Stub" everywhere else | one name | "Play against Stub" |
| QA-X9 | polish | `voice.blocked` | quotes Brave's own setting name "WebRTC IP handling policy" (needed to find it; keep, but say "the setting called …") | — |
| — | ok | all | no "Sidelit" in user-facing text (only the dated privacy / terms "Changes" lines and README "formerly"); no TR glossary violations; no untranslated TR string in the app | — |

Test Lab texts (`lab-texts.ts`) use "katman" / "overlay": developer-facing, not checked against §6.

## 7. Proposed cards

Lanes: **A** = site / server / extension, **GS** = Game Studio, **P** = Planner (copy choice). Every card's "Done
when" includes its Test Lab hook or harness (§7).

- **QAS-1 (GS, bug):** side games' free window never covers the chat composer or the side panel's tabs (laptop,
  sideways and upright tablet): open beside / below, or shrink the panel's list instead (QA-G1, QA-E2, was QA-5).
  Done when: `together-compact` / `side-games-polish` harness checks the composer and the tabs are uncovered at
  1366 × 768, 1180 × 820 and 820 × 1180 with each side game open; Test Lab `games.open.snack|garden|word`.
- **QAS-2 (A, bug):** group-photo captions fit (Lantern ribbon, Scrapbook date, Premiere "HERKES Gİ…" ticket) in EN
  and TR, by measuring and shrinking the text (QA-G2, QA-G3, QA-T2). Done when: a `recap` harness case renders the
  three designs with the longest EN and TR caption and checks no text is cut; hook `recap.photo` lab op.
- **QAS-3 (A, bug):** 360 px phone: the photo's "get ready" picker and the chat composer both fit (QA-G4). Done when:
  `phone` harness at Galaxy S5 size checks the composer is inside the viewport during `photo-ready`.
- **QAS-4 (GS, bug):** touch targets for games: 44 px for table header buttons on touch tablets (with text labels or
  a visible caption for ↩ / ■), side-game controls on touch tablets, Four in a Row's columns on phones; a rule
  decision for Sea Battle's 10 × 10 grid (QA-G7, G8, G9, A4, A7). Done when: the a11y sweep's target check (game
  controls ≥ 44 px on phone and touch tablet) runs in `games-sweep` and passes; Test Lab `games.open.*`.
- **QAS-5 (GS, polish):** lobby and label pass: Duel's drop-down labels, Quiz 🏆 hint, Classics ❓, ↻ labels,
  "started by" kept at laptop size, Duel name on the phone, "0 watching" hidden, Garden water line (QA-G5, G6,
  G12–G18, QA-18). Done when: first-look shots of all lobbies at the 4 sizes show none of these; hooks `games.open.*`.
- **QAS-6 (A + P, polish):** text pass EN + TR: QA-X1…X8 and QA-T1, T3–T14 (the Turkish rewordings are the
  reviewer's proposals; the Planner picks where it is copy). Done when: `check-texts` green, a TR first-look of the
  touched screens finds none of them; no hook (text only; say so).
- **QAS-7 (A, a11y):** QA-A1 (extension page button contrast), QA-A2, QA-A3, QA-A5. Done when: the a11y harness adds
  `extension.html` and the Shorts feed to its axe pages and passes; recap controls ≥ 44 px on touch; hook
  `recap.show` lab op.
- **QAS-8 (A, perf):** JS1 quick wins 1 and 2 (§5): move non-room texts out of `i18n.ts`; lazy voice / camera chunk.
  Done when: `size-budget` ≤ 148 kB with the budget lowered; `phone-speed` room ≤ 600 ms in CI; voice / camera
  harnesses green; Test Lab voice hooks load the chunk on first call; a note in `OPTIMIZATION.md`.
- **QAS-9 (A, harness):** bring `embed/run.mjs` up to SLOT1: press ▶ Join in after the game steps (or open the
  games after the playback checks), and fail cleanly instead of crashing at l. 767 (QA-E1). Done when: it passes
  locally under the cloud-testing sequence; no product change.
- **QAS-11 (A, bug):** Watch in a window: no "Loading the video…" pill for a film page watched in a window, and the
  phone's buttons never overlap it; "You" for my own presses; the instruction follows my ready state (QA-S1, S8,
  S13). Done when: the `hand` harness checks on phone and laptop that the pill is absent and "Show the film window"
  is fully visible and clickable; Test Lab `hand.*` hooks.
- **QAS-12 (A, cameras):** equal tiles for 5 cameras (QA-S2), CAM5's 4- and 6-person frames without bands or a stuck-out
  corner tile (QA-S3), cameras into an empty frame instead of a window over the start guide (QA-S4), "on" state of
  📷 and the voice card while only my camera is on (QA-S12), the refusal bubble next to 📷 (QA-S11). Done when:
  `cam-grid` / `cam-fs` harnesses measure equal tile sizes for 3–6 and no overlap with `#frame-empty`; hooks
  `camera.grid`, `cam.layout`.
- **QAS-13 (A, phone):** 360 px phone and iPhone fixes: games hall second row (QA-S5), Settings sections jump to
  View / Rules / Schedule and headings not under the tab bar (QA-S6), a label or caption for 🔄 and the voice card
  with Leave while in voice (QA-S7), phone-aware texts for "People tab → Removed" and the camera-permission steps on
  iOS (QA-S9, S10), invite backdrop (QA-S21). Done when: `phone` harness at iPhone 13 and Galaxy S5 checks each; hooks
  `phone.*`.
- **QAS-14 (GS + A, ux):** the games hall popover never covers a playing video (QA-S14): open it in the side panel or
  as a sheet. Done when: `games-gallery` harness checks no overlap with the playing player at 1366, 1920, 1180 × 820;
  hook `games.hall`.
- **QAS-15 (A, harness):** `shots.cjs`: phone camera-row screens (PH5e) with 1–6 lab cameras, and a retry for a screen
  that silently produced no file (QA-S27). Done when: `--screens camera-row --sizes phone,phone-small` gives pictures
  with tiles.
- **QAS-16 (A, polish):** sources picker, feed drawer, search height at 768 px, Shorts double rail, home alignment,
  rail speed chip, stray specks (QA-S15–S17, S19, S20, S22–S25). Done when: first-look shots of those screens at the
  4 sizes are clean; hooks as the shots use.
- **QAS-10 (GS, ux):** a sideways phone with a game or the photo in the frame names what is waiting in the turn note
  (QA-G11). Done when: the phone harness's sideways part checks the note's text with a game open.
