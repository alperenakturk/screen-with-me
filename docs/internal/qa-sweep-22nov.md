# QA sweep, 22 Nov 2026 (card QA4)

A full look at the site on a local build of `main` (180a4d1 + the QA4 fixes of #634), at 1366 × 768, 1920 × 1080, an
upright tablet (820 × 1180) and an iPhone 13, English (all screens) and Turkish (12 screens at laptop + phone), the
Night theme plus 8 other themes on home / room / settings (Neon skipped: being rebuilt today).

**How it was done**
- `scripts/shots.cjs` over 32 site screens + the 11 games (114 + 44 English pictures, 20 Turkish, 48 theme pictures),
  each folder given to a fresh reviewer subagent with only the pictures and `REVIEW.md`; every reviewer "bug" was then
  checked by hand (in the browser or the code) before it went into this list.
- A crawler (Playwright): console errors / warnings, failed requests, HTTP ≥ 400, every internal link and `#anchor` of
  the static pages, buttons without a name, buttons under 24 px, text cut with "…", inner scrollbars, page-wide
  sideways scroll, in EN and TR at laptop and phone, on home, help, privacy, terms, extension, an empty room, a room
  with a video file and with YouTube.
- `check-texts`, `check-game-text`, `check-name`: green (3877 strings, every one in EN and TR).
- Connection: `npm run e2e` against a local unpaced lab server; a script with two browsers and two tabs of one
  browser in one room playing a file: server restart, offline 10 s; the a11y and phone harnesses.

Screenshots are not committed (they are big and rebuilt in two minutes): the "Shot" column names the `shots.cjs`
screen and size (`node scripts/shots.cjs --screens <screen> --sizes <size>`; `game:<kind>` for a game).

## Result in short

- **Connection is healthy.** All e2e files pass (after fixing my own setup: `LAB_SERVER=1` for the lab files, and not
  rebuilding the site under a running `wrangler dev`). Server restart: every tab notices, reconnects in ~9 s, the video
  stays loaded and in sync (A 14.38 s, B 14.37 s), chat works. Two tabs of one browser stay connected side by side.
  HTTP fallback: `fallback.mjs` green. "Offline 10 s" could not be simulated: Chromium's DevTools offline mode keeps an
  open WebSocket alive, so the test only showed that a chat line and a pause sent meanwhile are there afterwards.
- **No console errors, no failed requests, no broken links, no missing translations** on the pages crawled. The only
  console line on every page is Chromium's `Unrecognized feature: 'bluetooth'` for our `Permissions-Policy` (QA-14).
- **Themes:** Drive-In, 1001 Nights, Sunset, Lokum, Matinee, Ocean, Cinema and Train look consistent on home, the room
  with a video and Settings (laptop; on a phone the scene themes fall back to Night by design). Nothing to fix.
- **2 bugs fixed** (#634). **6 game bugs** and **4 UX items** need another lane. **Dismissed:** 8 reviewer "bugs" that
  come from the test setup (end of this file).

## Findings

Severity: **bug** (broken or against a §7 rule) · **UX** (works, but confuses) · **design** (looks inconsistent) ·
**nit**. Status: **fixed** (PR) · **→ <lane>** (in a file another session owns today, or a product choice) · **open**.

| Id | Sev | Screen · size | What is wrong | Shot | Files | Status |
|---|---|---|---|---|---|---|
| QA-1 | bug | top bar, every page · laptop + phone | TR / EN buttons 22–23 px tall, under the 24 px target (§7 Accessibility) | `home` laptop | `styles.css` `.lang button` | fixed #634 (+ a11y harness checks every button ≥ 24 px) |
| QA-2 | bug | room, empty chat · phone | "Hide activity" shows over an empty chat (the phone shows activity by default; the computer case was fixed before) | `room` phone | `ui/chat.ts` `drawEvents` | fixed #634 (+ phone harness check) |
| QA-3 | bug | Tic-tac-toe, Four in a Row lobby · upright tablet | "Play against Stub: Easy / Medium" is hidden under the "Waiting…" player card: in the side-by-side grid the `bar` row gets 61.5 px for 88 px of content (the label is `nowrap` and takes the column's 248 px, so the buttons wrap below) | `game:xox` / `game:four` tablet | `games/classics.css` (`@container game (min-aspect-ratio: 6 / 5)`, ~l. 539; `.mt .cl-bot` l. 205) | → Game Studio (layout) |
| QA-4 | bug | Tic-tac-toe, Four in a Row lobby · phone | "Easy / Medium / Just watch" are ~30 px tall (`min-height: 30px`), game controls must be 44 px on a phone (§7) | `game:xox` phone | `games/classics.css` l. 207 | → Game Studio |
| QA-5 | bug | Snack Bar, Window Garden, Five Frames free window · laptop | the side game's window covers the side panel's Chat / Queue / People tabs (Five Frames: the whole chat) and sticks out ~20 px left of the panel; at 1920 the chat is squeezed to one line | `game:snack`, `game:garden`, `game:word` laptop; `together-compact` laptop/desktop | `games/stage.ts` / `stage.css` | → Game Studio (FF5) |
| QA-6 | bug | Five Frames Duel · tablet; Five Frames · phone | select texts cut: "Normal mo…", "Dail…"; the phone also drops the puzzle number | `game:duel` tablet, `game:word` phone | `games/duel.css`, `games/five-frames.css` | → Game Studio |
| QA-7 | bug | table games · upright tablet | the "■ Video paused for the game" pill floats over the game header's top edge, between "Now playing" and the title | `game:xox` tablet | `games/stage.css` | → Game Studio |
| QA-8 | bug | Window Garden top row · laptop | 🎨 ↻ ? icon buttons ~22 px (< 24 px) | `game:garden` laptop | `games/garden.css` | → Game Studio |
| QA-9 | UX | table games · laptop, desktop, phone | the header reads "Video paused for the game" where the game's name is on the tablet ("Tic-tac-toe · started by Alex"); on a computer nothing names the game | `game:*` laptop | `games/stage.ts` | → Game Studio |
| QA-10 | UX | chat · all | my own deleted message reads "Alex deleted a message"; everywhere else I am "You" | `chat-delete` | `ui/chat.ts` l. 256, needs a `chat.deletedMine` text | open (adds an EN + TR string to the room chunk: budget frozen, so it waits for an offset) |
| QA-11 | UX | ⚙️ Settings → Room, one-time room · all | the title shows the room's generated name ("Moonlit Hideout"), the text says "Give it a name to keep it", and the empty field's placeholder is the same name: it reads as if the name were already set | `settings-room` | `room.ts` (settings markup ~l. 776, `#save-status` l. 4411) | → Planner (copy choice: e.g. placeholder "Keep it as Moonlit Hideout" or a generic example) |
| QA-12 | UX | 🎥 camera window | reviewer: with 5 cameras the bottom 2 tiles are bigger than the top 3 (laptop / desktop); 2 + 2 + 1 on the tablet, the window over the search bar; no camera window on the phone; the window covers the empty room's guide. Not checked against CAM4's new layout (merged today) | `camera-grid` all sizes | `ui/cam-float.ts`, `ui/phone-cams.ts` | → Camera session (CAM4) to confirm |
| QA-13 | UX | queue feed row · desktop + phone | while "Loading the video…" the player box is plain white for a moment (Night theme) | `feed-queue` desktop | `players/` | → lane B (VS1) to confirm: may be the fake YouTube page in the shots |
| QA-14 | nit | every page · Chromium | console warning `Error with Permissions-Policy header: Unrecognized feature: 'bluetooth'` | crawler | `apps/web/public/_headers` l. 15 | → Security (keep for other browsers, or drop) |
| QA-15 | nit | any unknown address (`/nope`) | shows the home page with HTTP 200, no "page not found" | crawler | `app.ts` router, Worker assets | open (product choice) |
| QA-16 | nit | ⚙️ Settings → Room | the "one-time room" status line is brighter than the "you are the host" line above it (no `muted`) | `settings-room` | `room.ts` l. 778 | open |
| QA-17 | nit | games hall · phone vs desktop | the same game is "Five Frames" on the phone and "Five Frames Duel" on the computer | `games-hall` | `games/gallery.ts` | → Game Studio |
| QA-18 | design | table lobbies | start screens differ: framed card (Draw, Quiz, Last Heart, Duel) vs loose controls (XOX, Four, Sea); "Start the game" vs "Ready"; "Game language" vs "Word language" vs EN / TR chips; 🏆 score pill in XOX but not Sea Battle; Classics has no ❓ | `game:*` | `games/*` | → Game Studio (FF5 / a lobby pass) |
| QA-19 | design | ⚙️ Settings · laptop, desktop, tablet | fixed tall dialog: Me, Room, Film time, About fill the top third, the rest is empty (tablet: About is 3 lines in ~900 px) | `settings-*` | `ui/settings-dialog.ts`, `room.css` | open (design pass) |
| QA-20 | design | sources picker | thin line icons (YouTube, feeds, TikTok, Music, Vimeo) next to colour emoji (📻 🔗 🌐 🧩 🎮); "Shorts feed" is ♾ in the queue and the picker but 📱 in the search chips | `sources`, `search-results` | `ui/sources-pop.ts`, `ui/search.ts` | → Design |
| QA-21 | design | phone dialogs | invite and rate dialogs have no dimmed backdrop on the phone (the computer blurs the room), the buttons behind look pressable | `invite` phone, `rate-ask` phone | `phone.css` | open |
| QA-22 | nit | Help page | technical words in the help text (".m3u8 streams", "our server's clock") (§6 no technical words) | `help` | `public/help.html` (EN + TR) | open |
| QA-23 | harness | `scripts/harness/phone/run.cjs` (not in CI, `run-all.sh` only) | was stale: "Video ara" opens the sources sheet (SRC2) over "Şimdi aç"; fixed in #634. It still stops in its sideways part: the turn note (`#turn-note`) covers "Odaya gir" | — | `scripts/harness/phone/run.cjs` ~l. 438 | open (harness only) |

## Dismissed (test setup, not the product)

- Push-to-talk key "B" in Sound settings vs "V" in the shortcuts card: the `sound-settings` shot sets the key to B on
  purpose (lab `voice.pttKey KeyB`); the default is V.
- Vimeo greyed out as "Not available yet" while Help says Vimeo plays: the local server has no Vimeo key
  (`/api/vimeo/status` → off); live has one.
- Broken thumbnails, empty thumbnail gaps, a "✓ Added" row that differs from the queue: YouTube's image hosts are
  blocked here and the search answer is the shots' fixed list.
- A "dark square" left of "−" in the rail's speed picker: the test video's checkerboard seen through the translucent
  popover.
- "🐞 Test Lab" in the phone's Me tab: the shots open rooms with `?debug=1`.
- "Missing" Room rules / Film time on a phone: the phone's Me tab is me + Room + Sound + About by design (phone harness).
- `/#theme` and `/#feedback` links "broken": the home page handles both hashes and removes them (`app.ts`, `home.ts`).
- e2e `recap.mjs`, `lab-server.mjs`, `classics-switch.mjs` failures: my run lacked `LAB_SERVER=1` and rebuilt the site
  under the running server; all three pass when run correctly.
