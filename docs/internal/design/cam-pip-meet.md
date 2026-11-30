# Call window like Meet (card CAM12, 30 Nov 2026)

The owner's ask: when I am in voice and switch to another tab (the film tab or any other), a tidy call window floats
over it, like Google Meet's. No owner pick needed (follow Meet).

## What Meet does (the model)

- Leaving the call's tab during a call opens a small floating window by itself (Chrome's automatic
  picture-in-picture for video calls). Returning to the tab closes it.
- Dark grey surface, rounded tiles; a person with the camera off shows their avatar in a circle, glowing while they
  speak; a small crossed mic on muted people; the name at the tile's bottom left.
- Two people: the other fills the window, I am small in a corner. More: an even grid.
- A bar at the bottom: mic, camera (red while off), and a way back to the call's tab.

## Ours

| | |
|---|---|
| ![Voice only: avatars, the speaker glowing, me in the corner](cam-pip-meet/voice-only.png) | ![Four people, two drawn cameras, the frame / full screen buttons](cam-pip-meet/with-cameras.png) |

- **When it opens:** in voice, cameras or not, on a switch away from the room tab (`enterpictureinpicture` set while in
  voice); also by ⋯ "Pop out" and ALT4's room-tab buttons. It closes when I leave voice. Settings → Sound & camera →
  "Open the call window when I switch tabs" (default on, `opt:callPip`).
- **Tiles:** everyone in voice, me too (last; in the corner with two people). Camera on: the picture. Off: the avatar
  (drawn avatars as pictures), the speaking glow (Meet's blue ring), a crossed mic when muted.
- **Bar:** 🎙 and 📷 act in place (voice stays in the room tab: the window only presses the room's own buttons). With
  cameras on, "frame" or "free window" (whichever moves them) and ⛶ bring the room tab to the front and act there;
  ⛶ makes the room tab full screen (the cameras when on, else the video). "↩ Room" goes back; a click on a tile too.
  After going back the window closes (Chrome closes its own automatic one anyway).
- **The film tab (extension):** the room tab holds the one voice connection, so its tab switch to the film tab is what
  opens the window; the film tab's voice card keeps mirroring the room tab (nothing changes there).

## What we cannot change

- **Chrome draws the site's address in the window's title bar** (`screen-with-me.swm-server.workers.dev`) and a page
  cannot hide or style it. A custom domain (`docs/internal/custom-domain.md`) would make it read better.
- The automatic opening is Chrome's (and Edge's) and needs the microphone or camera to be in use; Firefox and Safari
  have no Document Picture-in-Picture, so there is no window there (the setting hides itself).
- Bringing the room tab to the front from the window uses the click's user activation, so the action (full screen)
  runs first and the tab comes up right after.
