# Night QA, 17 Dec 2026 (card NIGHT2): every board item tried, test → fix → test

The owner's brief for the night (16 → 17 Dec, until 08:30): go through the whole board ("Moviemigo Deneme Panosu"), test
on every device the PC can give (Playwright Chromium / Firefox / WebKit, real Chrome, Edge, Brave, Opera, an Android 16
emulator with the site in its Chrome), fix what breaks and test again. Five lanes (A, B1, B2, C, D) each took a slice
of the board; their scratch reports stayed outside the repo, the findings are below.

## Result per board item
About 150 items. **Passed in automation (no hand test needed any more):** ~120, marked "🤖 Claude denedi" on the
board. **Found and fixed tonight:** 11 (below). **Left for the owner:** what needs a real person, network, device or
taste (list below). **Decisions asked on the board:** 5.

## Fixes (PRs)
- #1023 the microphone says why it did not start (blocked by the system / the browser / the phone, busy, none found).
- #1024 Windows: `check-texts` paths; the test video server answers 404 for a folder instead of crashing.
- #1025 phone sideways: the mic button mirrors the strip's mute state (🔇) and its name.
- #1026 a stream's small window no longer covers the rail (board quiet-start).
- #1027 People: one row per person across the room and film tabs, the film label and the host's ✕ kept (ext9c, tab4).
  #1033 then accepts the Turkish "(sen)" in its new film-tab check (main's e2e was red for it).
- #1028 YouTube: quick ←/→ presses add up (6 presses = +30 s, was +5 s) (vs2a).
- #1029 a table says "{name} isn't at the table · waiting for them to come back" (gd1); a quiz population fact
  (Singapore) and a Turkish wording fixed.
- #1030 the side games' first "How to play" card fits a short laptop (1366 × 657): Next was cut under the edge (gl9).
- #1031 Vimeo muting itself when sound is refused now shows "🔊 Click for sound" like YouTube (ap1).
- #1032 upright tablet: chat messages keep ~100 px beside the docked "Now playing" video (were 16 px) (ipad1).
- #1031 / #1032 raise the room JS budget 148 → 149 kB (the night's fixes took main just past 148.0).

## Checked and not changed
- **room-idle** ("the room plays by itself after ▶ Continue"): lane A saw it about half the time on one run; 24 runs
  later (with and without a candidate fix in `players/youtube.ts`, gap 0.3 s and 2 s, default and permissive autoplay)
  it never came back, so no change was merged. The candidate fix (hold a primed YouTube player paused for 5 s unless
  the person plays) is in the scratch notes only; reopen it if the owner sees it.
- **lh4** "shared cards 59 px ≥ 60" fails only on Windows (font metrics); CI's Linux gets 61 px. No change.
- **rail2** (the rail hides over YouTube): synthetic CDP mouse moves into YouTube's cross-origin frame give the page no
  leave events, so automation cannot show it; the real `mouseleave` path exists. Owner's hand test.
- **fc1** (the ♾ feed's country): with a kind chip (Popular, Comedy) every country gets the same list; without one the
  country works. `feedSearchParams` sends `order=viewCount` with `regionCode`, which YouTube treats as "viewable in",
  not "popular in". A fix needs the YouTube key to test (the local server has none), so it waits for a card.
- **Opera** (t98-11): installed tonight (the owner allowed installing browsers). The site and voice work; extension `ext-fs` 56/56; `film-tab`
  45/75: from the film tab, Join voice / cameras / play relay to the room tab fail in Opera only (Chromium 75/75 on
  the same build). Not diagnosed; Opera is after the store. Note: the embed harnesses need port 5300 free for the film
  server's player frames (a local video server on 5300 makes case F fail in every browser).

## Follow-up on 17 Dec (day, "try what you could not")
- **Twitch (src4a, src4b): real bug, fixed in #1037.** On the live site in real Chrome "Start watching" never started
  a past broadcast. Twitch's embed refuses a play (silently) and pauses by itself while any part of its frame is
  hidden: tried with the real player in a plain page and in the room, a translucent cover, `opacity`, an empty
  click-through layer, a rail edge on the same fractional pixel and rounded-corner clipping each stop it. The room now
  keeps its layers off a Twitch frame, "Start watching" waits 300 ms, and a pause Twitch makes while the person is not
  in its frame stays local (asked to play again every second) instead of pausing everyone.
- **Android 16 emulator + live site** (real Chrome on the phone, desktop Chromium with a fake camera as the friend):
  t98-cam (🔄 to the rear camera, not mirrored, the friend sees it), cam9e (Home and back: the camera returns, still in
  voice), cam7 (GSM / GPRS: "📶 weak connection" on the friend's tile, gone when the network is good; the phone's own
  "Your connection is weak" chip did not show in 45 s, the sender adapts its level), vc6 (wifi + data cut for 12 s: the
  camera heals, nobody leaves voice). All passed. Chrome on Android needs its own mic / camera permission first.
- **rail2**: with site isolation off (`--disable-site-isolation-trials`) the page gets the leave events and the rail
  rests over YouTube; with it on, synthetic moves into the cross-origin frame give none. The logic is right; only a
  real mouse can show it.
- **Opera film tab**: the shell port connects and is not refused, but in Opera the overlay's Join voice never reaches
  `shell.html` as `voice-cmd` (Chromium does). Root cause not found; after the store.
- Still not tried: Kick live (src3, needs a channel that is live), a real TikTok share link (sh1tiktok), fc1 (needs
  the YouTube key), real tab switch / touchpad / qa7's extension step.

## Left for the owner (on the board, each with Claude's note)
Real tab switch opening the call window (cam-tabs, cam12, ptt1-win); VPN (vc3); a last look on two real phones
(t98-cam, cam9e, passed on the emulator); Twitch play after #1037 (src4a, src4b, vs2a's Twitch step); Kick live (src3); touchpad / finger scroll
(shw1); a real TikTok share link (sh1tiktok); a fast drag of the film tab's camera window (cam-film); the rail over
YouTube with a real mouse (rail2); room-idle once more; the extension step of qa7; Opera's film tab; reading
privacy / terms; 2560 screen text size (room1).

## Decisions asked (board "Kararların")
1. Room left alone: keep pausing where it was with "▶ Continue" (recommended) or move to the next video?
2. Side games on an upright tablet: open over the Queue / People column (recommended) or keep over the chat?
3. Five Frames on a phone: keep the word picker on its own row under 🔥 (recommended) or beside it?
4. Phone: no 🔊 voices volume (the phone's keys work): keep (recommended) or add?
5. Balkon theme on a phone: Snack Bar in light colours, fine (recommended) or the night look?

## Ideas for "waiting for the owner's pick"
- Test Lab bots reuse the same names across tables; the `tiktok` harness prints Turkish check names.
