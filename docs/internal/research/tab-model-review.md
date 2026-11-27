# Tab model review (card ALT3, 27 Nov 2026)

The owner asked: "develop it a lot, make it optimized: how can it be better, what should go, what should stay, how is
it more efficient". This is the review of the tab model (the one extension since ALT3: the room stays in its own tab,
the film opens in a new tab beside it with the room's layer over it). It follows the `karpathy-guidelines` skill: say
the assumptions, keep it simple, change only what is needed, and make every change checkable. Clear wins are built in
the same PR; anything a person would see differently is a question for the owner (section 5).

## 1. How it works now (one paragraph)

The room tab on our site keeps its room connection, voice, cameras, chat and games. "Go to the film" asks first, then
the background opens the film in a tab right after the room's tab, marks the room tab `autoDiscardable: false` and
records a shell for the film tab. The film tab gets the same layer as before (shell.html with our room page inside,
`?shell=1&alt=1`): it drives the film, shows chat, people, the queue and the rail, and mirrors the room tab's voice (its
buttons are commands to the room tab). Closing the film tab leaves the room and voice as they are.

Measured locally (headless Chromium, `film-tab.mjs`): "Open the film" → layer joined on the film page **≈ 0.6 s**;
JS heap **≈ 14 MB** in the room tab and **≈ 14 MB** in the film layer.

## 2. Friction points in the flow (room tab ↔ film tab)

| # | Where it rubs | What it costs | Status |
|---|---|---|---|
| F1 | A fresh film tab showed the film site for a moment before the layer came up: the in-place overlay's `#swm-cover` mark was not sent by the tab path. | A flash of the film site (and its ads) on every first open. | **Fixed** (`withCover` in `altGo`; harness check). |
| F2 | The film layer still had the in-place mode's "Back to the room?" question, `home` notice, overlay voice relay, offscreen page and permission. | Dead code paths, one permission, 1.0 kB of room JS. | **Removed** (PR 3). |
| F3 | Friends' cameras are not shown on the film tab: the layer mirrors voice state but has no video of its own. | You don't see faces while you watch. | **Question Q1.** |
| F4 | The room tab's video area only says "The film is playing in its own tab". | A big empty frame in the tab you come back to. | **Question Q2.** |
| F5 | "Open the film?" is asked on every film unless "Don't ask again in this room" is ticked. | One extra click per film. | **Question Q3.** |
| F6 | A person on the tab model is two room connections (room tab + film layer); the site counts people, not connections (`onePerPerson`). | Every room message reaches that person twice; the server's per-room connection budget fills twice as fast. | Kept for now; see P1. |
| F6b | The room tab still sent the film's state and clock to the extension on every change; the background dropped them (since ALT2 the film tab's layer plays the film). | Useless messages through the service worker. | **Fixed** (site bridge no longer forwards them). |
| F6c | A reloaded room tab lost "the film's tab is open": the site bridge's answer came at document_start, before the room page listened, so the room stopped sending the film tab to new films. | After a reload of the room tab, friends' next film didn't reach your film tab. | **Fixed** (`film-ask`: the room page asks when it listens; the bridge repeats the last state; harness check). |
| F6d | The host's buttons followed one connection: after the room tab reloaded, it became the host and the film tab's layer lost ⭐ Rate the film, kick and the other host buttons (the server still accepted them from either: `isHost` is by browser key). | The host lost host controls on the film page. | **Fixed** (site `amHost` and the people list count my other connection by the server's person key `pk`; never by name, never on a TV). |
| F7 | `film-tab.mjs` "film → room: pause" failed in about 2 of 8 local runs: play at 120 s then an immediate pause on the film page; the room stayed playing. | A real race (a pause right after a play is lost) and a flaky CI check. | Finding; next card (S1). |

## 3. What should go, what should stay

**Gone (PRs 2–3):** the Alt 1 window build, the in-place overlay (its tab switching, "Back to the room", the home
notice, the overlay's offscreen voice and cameras, `mic.html`, the `offscreen` permission), the unused room name
sent with `go` (SEC7-4).

**Stays, on purpose:**
- The film layer as a full room page (chat, people, queue, rail, pins, settings): the owner's ALT2 ask, and it is what
  lets a person watch without switching tabs.
- One voice connection in the room tab (mirrored in the layer): no double microphone, no echo, and it survives the film
  tab being closed or moving to another site.
- `autoDiscardable: false` on the room tab while its film tab is open (Memory Saver would otherwise end voice); now
  restored when the film tab closes (SEC7-4).
- The question before opening (CLAUDE.md §7: never redirect anyone without asking).

## 4. Performance

- **Duplicate connections (P1).** Two WebSockets per person. Cost today is small (two small JSON streams), but every
  chat line, state and presence change is sent twice and the server's connection limits count both. A future option:
  the film layer could ride on the room tab's connection through the bridge (state, chat, reactions), connecting
  itself only when the room tab is gone. That is a protocol-level change (bridge carries room messages), so not
  tonight; worth a card if rooms get big.
- **Memory.** ≈ 14 MB JS heap per room page, two pages per person. Games, recap, the phone room and the TV are lazy
  chunks and the film layer never opens them (games are hidden there), so the layer stays at the room page's base.
  No change needed.
- **Background-tab throttling.** The room tab is in the background while the film plays. Chrome limits its timers
  (once a second; after 5 minutes hidden, chained timers once a minute) but not while it plays audio or holds a WebRTC
  connection, which is exactly when voice is on. Without voice the room tab only keeps its room connection: the server
  drops a connection after 150 s of silence (`pruneStale`); the client's keepalive timer still fires at least once a
  minute when throttled (`connection.ts` already allows for that), and a hibernated WebSocket still receives. The film is driven by the film tab, which is in front. Nothing to change; worth a hand test
  (Q-test 4 below) with voice off for 10 minutes.
- **Start-up.** ≈ 0.6 s from "Open the film" to the layer being in the room locally; most of it is the film page and
  the room page loading in the film tab. The cover (F1) hides the wait. The room tab's own page is not reloaded.
- **Reconnects.** The site bridge reconnects to the background every 500 ms after a drop and resends the last state,
  clock and voice; shell.html does the same. A restarted service worker restores shells from `storage.session`.
  Covered by the existing harness ("room tab reload finds the film tab again").

## 5. Questions for the owner (visible changes, not built)

- **Q1 · Faces while watching.** (A, recommended) a small floating window with the cameras that stays on top of every
  tab (Chrome's Document Picture-in-Picture, opened from the room tab with one press), (B) show the cameras inside
  the film layer (a second video connection per person: more data and battery), (C) keep as now (faces only in the
  room tab).
- **Q2 · The room tab's empty frame.** (A, recommended) show the cameras big there (the room tab becomes the "people"
  screen), (B) show a paused copy of the film's picture / poster, (C) keep "The film is playing in its own tab".
- **Q3 · Asking before every film.** (A, recommended) ask once per room, then open at once (today's "Don't ask again"
  ticked by default), (B) ask every time (today), (C) ask only the first time on this computer.

## 6. Security review 7 follow-ups (done in this PR)

- SEC7-1: a cross-site hop is followed only before the first commit (`landed === null`); a scripted redirect on a page
  that is still loading shows the "took you to another site" note. Harness: film-server `/slowhop`.
- SEC7-2: the overlay iframe's styles are put back at once when the film page changes them (opacity, transform,
  `hidden`, pointer tricks); a page that keeps fighting is not answered more than 20 times a second. Harness check.
  The optional IntersectionObserver v2 visibility check on Join voice was not added: the restore already keeps the
  overlay visible, and v2 needs an iframe-wide `trackVisibility` that costs on every frame.
- SEC7-4: the room tab's `autoDiscardable` comes back when its film tab closes; the unused room name is gone.

## 7. Next cards (proposed)

- **S1 · A pause right after a play is lost (F7).** Repro: `film-tab.mjs` step 3 (play at 120 s, then pause at once
  from the film page). Look at the film engine's expected-event window after a local play and add a
  `sync-engine.test.ts` scenario. Done when: 20 runs of that step in a row pause the room. Likely cause (read, not
  proven): setting `currentTime` then `play()` sends a seek and a play; the film layer's engine hears the room's echo
  of the seek (still paused) through the longer extension path after Sam's direct socket already shows "playing".
  `receive` takes that older state over the newer local play (`state.paused` true again), so the pause that follows
  is dropped (`case 'pause': if (state.paused …) break`), and the play echo then plays the film again. A fix would
  keep a local change until the room's state is at least as new as it (an ack by `updatedAt` / `by`), which touches
  the engine's core rules, so it is its own card with its own scenario.
- **S2 · One connection per person (P1)**, only if rooms grow (see section 4).
