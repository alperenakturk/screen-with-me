# Start speed: why YouTube videos and Shorts start slowly (card VS2, 23 Nov 2026)

The owner (23 Nov 2026): YouTube videos still start slowly and Shorts take "ages" to switch, after card VS1. This note
measures every step from the press to the first moving frame, says which part is ours and which is YouTube's, and
lists what was fixed. Numbers come from the cloud container (local `wrangler dev`, headless Chromium); real YouTube
cannot play there (`youtube-nocookie.com` and `*.googlevideo.com` are blocked, and headless Chromium has no H.264),
so YouTube's player is the stand-in `scripts/harness/fake-youtube.cjs` with real-world delays, and the real-YouTube
numbers are the owner's hand test (end of this note).

## How a start works (the chain)

**A normal video** (VS1): link → server `state` (~10 ms locally, one round trip on live) → YouTube's player code
(`iframe_api`, cached after the first video) → the player is built (`onReady`, YouTube's iframe) → **lead-in**:
alone a silent hold of at most `START_LEAD_MS` (3 s) that ends when my player is primed; with two or more people the
"3-2-1" countdown (`COUNTDOWN_MS`, 3 s, fixed, the owner's feature) → the player **primes** (plays muted until its
first frame, then waits paused at 0:00) → `{t:'ready', primed}` → the server starts the room → play → first frame.

**The next Short** (SH1 (2), VS1): press → `{t:'next'}` → server `state` with a silent lead-in (`SHORT_LEAD_MS`
1.5 s cap) → the same YouTube player is reused: `cueVideoById` (YouTube fetches the new video's details) → prime
(muted play until the first frame: YouTube's buffering) → `primed` → once every viewer is primed the server starts
the Short `SHORT_START_MARGIN_MS` (250 ms) later (alone: at once) → play → first frame.

## Measured (stand-in with real-world delays)

Delays: player build `readyMs` 900 ms, a switch to another video `cueMs` 400 ms (new in VS2: YouTube fetches the
video's details before it can load it), a play from an unbuffered spot `bufferMs` 900 ms (normal video 1200 ms),
`aheadS` 20 s. Harnesses: `scripts/harness/start-speed` (Shorts, new), `scripts/harness/video-start` (normal, VS1).
Milliseconds from the press (this tab) to each step, Test Lab `video.startTiming` marks.

### Shorts, before VS2 (median of 4 moves)

| Case | state | ready (cued) | primed | go | play | first frame |
|---|---|---|---|---|---|---|
| alone | 16 | 415 | 1320 | — (ignored) | 1511 (the 1.5 s cap) | **1617** |
| two people (Alex) | 18 | 419 | 1323 | — | 1511 | **1620** |
| two people, Sam buffers 2.5 s (Alex) | 18 | 419 | 1323 | — | 1511 | **1619** (Sam 3001) |
| instant player, alone | 16 | 67 | 147 | 151 | 151 | 318 |

What the time is: **YouTube's cue (400) + YouTube's buffer (900) = 1300 ms of the 1617**; ours: ~200 ms because the
server ignored a `primed` that arrived inside the lead-in's last 250 ms even when alone (it waited for the cap), plus
~100 ms of play → frame detection. Everything is serial: the cue cannot start before the room's `state` arrives, and
the buffer cannot start before the cue is done.

### Shorts, after VS2

| Case | ready | go | play | first frame | spare used |
|---|---|---|---|---|---|
| alone | 16 | 921 | 921 | **1067** (−34 %) | 4 / 4 |
| two people (Alex) | 17 | 921 | 1177 | **1318** (−19 %) | 4 / 4 each |
| two people, Sam buffers 2.5 s (Alex) | 16 | — | 1511 | **1618** (same: the cap) | Alex 4 / 4, Sam 3 / 4 |
| instant player, alone | 17 | 101 | 101 | 267 | 4 / 4 |

`ready` drops from ~415 to ~16 ms: the cue already happened in the spare player while the previous Short played.
What is left is YouTube's own buffer (900 here) plus, with two people, the 250 ms start margin that makes everyone
start the same moment (SH1 (2)'s rule; kept). Moves were ~2 s apart (a quick swiper): the spare is cued as soon as the
playing Short moves (playing and past 0.2 s), not when the sync engine notices its first frame (up to 1 s later),
or a quick swiper would outrun it. The same harness against `main` (the timeline starts at the room's answer there,
~16 ms after the press): 1601 ms in all three real-world cases.

### Normal video (VS1's harness, unchanged by VS2)

| Case | api | ready | play | first frame |
|---|---|---|---|---|
| alone, real-world delays | 75 | 977 | 2182 | **2327** (floor: build 900 + buffer 1200 = 2100) |
| alone, YouTube drops the first play | 39 | 941 | 3023 | 3142 (the 0.8 s re-send) |
| alone, three dropped plays | 39 | 943 | 3023 | 4292 (cap 3 s, then play) |
| two people | — | — | — | **3137 / 3129** (the fixed 3 s "3-2-1") |
| two people, slow buffer 2.5 s | — | — | — | 3569 / 3535 |

A normal video alone already starts within ~0.2 s of YouTube's own time. With two people the fixed 3 s countdown is
the whole wait (the players are primed after ~2.1 s and then wait for "1"). That is a product choice, not a delay of
ours; a question for the owner is below.

## The questions, answered

- **Waiting for all clients / the slowest peer:** a Short waits for every viewer's prime, at most 1.5 s
  (`SHORT_LEAD_MS`); a slow friend never holds the others longer (measured: Alex 1.6 s with Sam at 3.0 s). A normal
  video does not wait for anyone beyond the countdown.
- **Sync handshake:** one `primed` message and one `state` back: one round trip (~50 ms locally, 0.1–0.6 s measured on
  live in Nov 2026) plus the 250 ms margin with two people. Alone the server ignored a late `primed` (fixed).
- **`enforce()` seeks:** none before the first frame in any case (`seeks 0`; VS1's `START_GRACE_S` holds).
- **Buffering pauses / everyone-ready wait:** none in these runs; a viewer whose video does not move for 1.5 s while
  the room plays still makes the room wait (the owner's "everyone ready" feature, unchanged).
- **Lazy chunk loading:** the YouTube wrapper and the timing chunk are fetched as the room opens (`api` 24–75 ms).
  VS2 also starts YouTube's player code the moment I add a YouTube video, not when the room answers.
- **Iframe recreation vs `loadVideoById`:** the room already reuses one player per Short (`cueVideoById`); VS2 goes
  further with a second, pre-cued player (below). No new iframe per Short.
- **Cueing vs loading:** cueing first then priming costs the cue (YouTube fetching the video's details) on every move,
  serially. Pre-cueing the next Short removes it from the move.
- **YouTube API itself:** the cue and the buffer are YouTube's and are most of what is left. Real numbers depend on the
  line and on YouTube's servers; on a home line expect roughly 0.2–0.6 s cue and 0.4–1.5 s buffer.
- **Voice / camera bandwidth:** measured four people with voice + cameras (fake cameras, `getStats`): **~570 kbps up
  and down per person** (voice only: ~74 kbps). Cameras are capped at 280 kbps per friend (`CAM_MAX_BITRATE`,
  320×240 at 15 fps), so with four real cameras the worst case is ~0.9 Mbps each way. A YouTube Short at 1080p needs
  ~2–5 Mbps, so on a normal home line (≥ 10 Mbps down, ≥ 2 Mbps up) cameras are not the cause; on a weak line
  (< 5 Mbps, or a phone hotspot) they can add to the buffer time. Screen sharing (`live`, up to 2.5 Mbps) is the
  heavy one.
- **"Start locally at once, then sync":** for a Short this would save the one round trip and the 250 ms margin
  (~0.3 s with two people) but people would start up to a second apart and the drift correction would then seek the
  later one (a seek that can rebuffer). SH1 (2) chose "everyone lands on 0:00 together" on purpose; not changed.
  Alone the start already is local in effect (the server starts it the moment I am primed).
- **Preload the next Short:** yes, done as a **cued** spare player. Playing a hidden player muted to fill its buffer
  would be faster still, but YouTube's Required Minimum Functionality forbids starting playback before the player is
  visible (more than half on screen), so the spare only cues (no playback, nothing loads but the video's details).

## What VS2 changed

1. **A spare YouTube player holds the next Short, cued** (computer, Shorts view;
   `ui/shorts-spare.ts`, a lazy chunk loaded with the Shorts view; `.slot.spare` in `room.css`). Built once the
   playing Short moves (so it never shares the line with a starting video), it cues the queue's next Short. A move to that Short swaps the two players: the spare's
   slot becomes the visible one, the old player is paused, hidden and becomes the spare for the Short after. Volume
   and mute follow the person. A queue change by someone re-cues it; any other move falls back to the old path (cue in
   the playing player). Phones do not get it (memory). Test Lab `video.startTiming` → `spare` (holds, built, cued,
   used, missed).
2. **Alone, a late `primed` still starts at once** (server `primed`): inside the lead-in's last 250 ms it used to be
   ignored, so the room waited for the 1.5 s cap (~0.2 s lost per Short alone).
3. **YouTube's player code is fetched the moment I add a YouTube video** (not when the room's answer arrives).
4. **Timeline mark** `go` (the room's start after a lead-in), and the press of ▲ / ▼ (and wheel / keys) starts a timeline (`link`).
5. `StartTiming.watch` wrapped a reused player's `play` / `seek` again for every Short (wrappers piled up); it now
   wraps the player's own methods once.
6. The stand-in `fake-youtube.cjs` learned `cueMs` and a new video's empty buffer, and no longer lets a load timer of
   the previous video start the next one.

## Open question for the owner (via the Planner)

The "3-2-1" countdown with two or more people is a fixed 3 s; the players are usually ready after ~2 s. Options:
A (recommended) keep 3 s (everyone sees the numbers, it feels deliberate); B 2 s countdown; C the countdown ends as soon
as everyone is primed (the numbers may jump from 2 to "go").

## Owner's hand test (real YouTube; the cloud cannot play it)

On a computer, Chrome, two windows (or a friend), the live site:
1. Paste 6+ Shorts links, open the Shorts view, wait until the first one plays, then move with ▼ every ~3 s.
   Before VS2: each move showed black / the old frame for ~1.5–2.5 s. Expected now: ~0.5–1 s faster per move from the
   second move on (the first move after opening may still be the old speed while the spare loads). Both windows start
   the new Short together.
2. Test Lab (🐞) → 🎬 → "How fast did the video start?": the last lines show `ready` close to `state` (under ~50 ms)
   and `spare.used` growing with each move; `missed` stays 0 when you move slower than every ~2 s.
3. Turn voice + cameras on in both windows and repeat 1: the times should be about the same.
4. Alone, one normal YouTube video: first frame within ~2 s (VS1), unchanged.
