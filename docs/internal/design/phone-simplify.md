# Phone: a simpler experience (card group PH5, owner, 24 Nov 2026)

Owner's ask (translated): "Make the phone experience much more basic; remove broken or pointless features. No
side-by-side watching while playing: a game takes the whole screen. Opening a game stops the video, closing it shows
'join in?'. Cameras sit fixed in a sensible spot, not draggable, no resizing. Cameras are buggy now: half of a camera
shows, even while just watching a video."

## How the audit was done (PH5a)
`scripts/shots.cjs --sizes phone,phone-small` (iPhone 13 390 × 664 and Galaxy S5 360 × 640, the new `phone-small`
size) on: the empty room, the room with a video, search results, invite, the Me tab, the games hall, Tic-tac-toe,
Five Frames, Draw & Guess, Snack Bar, the frame's "join in?", a table in the frame, the Shorts feed, voice + the crowd
note; plus a three-computers-and-one-phone camera run (four cameras on, a video playing). Sideways is covered by the
turn note (PH4): only the video turns.

## Findings

| Phone feature | Verdict | Why |
|---|---|---|
| Room tab: video, faces strip, 📌 🔄 ⏭, chat, one input row, bottom tabs | **keep** | Works, fits 360 px. |
| Search tab (link / search box, results, Up next) | **keep** | Works. |
| Me tab (profile, room, sound, about cards) | **keep** | Works. |
| Invite sheet (link, QR, WhatsApp) | **keep** | Works. |
| Camera row under the faces (`.ph-cams`) | **simplify (fixed, PH5c)** — **broken** | A sideways-scrolling row of 150 px tiles: with three or more cameras the third tile is cut at the screen's edge ("half a camera shows", seen while just watching a video). Now: one fixed row of whole tiles that share the width (up to 3; with more, 2 tiles + a "+k" chip that opens People); never scrolls, never cut. |
| A game in the Games tab with the video above it and "▶ Back to video" (PH2, 0.9.97.135) | **simplify (PH5b)** | The owner: no side-by-side on a phone. The game takes the screen and the frame (`frame-owner.ts`, like a computer): my video stops and unloads; closing the game shows "The room is watching X — join in?". |
| Video preview strip over a game / minimise to the video (`ph-strip-back`, the theater tap) | **remove (plainly replaced by PH5b)** | Nothing to go back to: the video is unloaded while I play. |
| Bottom tabs while a game shows | **hidden while playing (PH5b)** | The game takes the whole screen; chat and voice sit in the game's head (💬 opens the chat sheet, 🎙). Leaving / closing the game brings the tabs back. |
| Camera sizes small / medium / large per person (`ui/phone-cams.ts`) | **remove — ask** | Already hidden on phones since PH1 (dead code); the fixed row has one size. |
| Sideways fullscreen 💬 side panel (`.ph-fs-side`: faces, cameras, chat, message box beside the video) | **remove — ask** | Cramped at 360–390 px tall; on a phone the chat sheet (💬) does the same. |
| Shorts ⋯ More sheet (mic, camera, add, feed, games, loop, invite, settings, room view) | **simplify — ask** | Nine rows; games and the room view switch are rarely useful in Shorts on a phone. Proposal: keep mic, camera, add, feed, invite, settings. |
| Five Frames on-screen letter keyboard only | **simplify (PH5d)** | The phone's own keyboard now types too (hidden input), the on-screen keys stay. |
| Draw & Guess, Snack Bar, Classics, Sea Battle, Quiz on a phone | **keep** | They fit (QA4 sweep); now full screen they get more room. |
| Stream watching (🖥️) on a phone | **keep** | Watching only; sharing was never offered on phones. |

## Owner additions (24 Nov 2026, via the Planner)
- Camera tiles stay clearly readable: 104 px tall in the row (84 px while playing), never tiny.
- PH5e: no video and no game on the phone → the cameras fill the video's place as big tiles, back to the row when a
  video or game starts.
- Five Frames with the system keyboard: confirmed.

## REMOVE list (owner confirmed all three on 24 Nov 2026; done in the follow-up PR `claude/phone-remove`)
1. Per-person camera sizes (`phone-cams.ts`, hidden on phones already).
2. Sideways fullscreen 💬 side panel (`.ph-fs-side`).
3. Shorts ⋯ More: drop 🎮 games and ↩ room view rows.

Fixed or replaced right away (plainly broken, or the owner's own order): the cut camera row (PH5c), the video strip
over a game and "Back to video" (PH5b).

Owner's condition: Shorts on a phone keeps a clear way back to the room view. ↩ "Room" is now the last cell of the
phone's Shorts bar (in plain sight; the notes moved above the bar so they never cover it), checked by `shorts-back`.
On ≤ 380 px phones the bar's buttons are 36 px so a face and ↩ both stay whole. Sideways in fullscreen, 💬 is the dock's
quick chat box.
