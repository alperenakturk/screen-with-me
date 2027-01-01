# Cameras on the film page (card CAM-FILM, 6 Dec 2026)

**Owner's picks (6 Dec 2026): (a) A1** (cameras in the side panel; the column beside the rail in full screen) and
**(b) B1** (a smaller call window with three buttons on hover). A2, A3 and B2 stay here only as the options he was shown.

The owner and a friend: on the film tab the cameras open in the browser's picture-in-picture call window (CAM12,
`cam-pip-meet.md`): the site's address on top, big tiles, a 56 px bar of seven buttons. "It takes so much room."

Two parts:
- **(a)** a film page with our extension's overlay (the shell): the cameras show **inside our overlay**, in the room's
  own camera look, and the call window does not open there;
- **(b)** any other tab: the picture-in-picture window stays (Chrome draws its address bar; a page can't hide it), made
  smaller and simpler.

Mockups: `film-cameras/mockups.html` (rendered: `film-cameras/options.png`). The film page is drawn at 1366 × 768 in
room view: the film in the hole on the left, the side panel on the right (reference "Shell").

![All options](film-cameras/options.png)

## Rules for every option in (a)

- **Keep-out band:** nothing of ours over the film's own controls: the bottom **96 px of the hole** (120 px in full
  screen), full width. Also never over the hole's top-left 56 × 56 (many players put "back" / title there).
- **The room's look:** the room's `.cam-tile` (4:3, 10 px radius, green `--ok` glow on the speaker, name chip bottom
  left, the person's ⋮ menu), not the call window's Google greys.
- **Video only:** voice stays in the room tab (§7); the overlay only shows pictures (CAM-FILM "research the lightest
  way first"). A muted mic shows as the red badge on the tile, as in the room.
- **My own tile** shows in the side panel (A1) or under the film (A3), but not in the full-screen column or A2's strip
  (small spaces: other people first).
- **No call window** opens on a switch from the room tab to its shelled film tab; it still opens for any other tab (b).
- Remembered per browser: `opt:filmCams` = `panel` | `float` | `folded`.

## (a) Options

### A1 · Cameras in the side panel (recommended; **owner's pick**)

- The Together card's faces turn into camera tiles while at least one camera is on: a 2-column grid of 4:3 tiles,
  full card width (≈ 280 px → tiles ≈ 137 × 103). 1–2 cameras: one row; 3–4: two; 5–6: three. People without a camera
  stay as faces in a row under the tiles.
- The chat keeps at least 160 px; if the tiles would take more, they shrink (3 columns) rather than scroll.
- Head line: camera icon + "4 cameras", then two icon buttons: **▣ Pop out** (the tiles go into a free window inside
  the overlay that follows A2's rules: drag, snap, keep-out band) and **⌄ Fold** (back to faces only; the head line
  stays as "📷 4 · ⌃").
- **Full screen (EXT-FS):** the film fills the screen, our rail on the right. The cameras become one column left of the
  rail: top 16 px, width 15 % of the screen (160–240 px), gap 8 px, as many tiles as fit above the keep-out band (the
  rest scroll inside the column, the one place a scroll is allowed: a list that can grow). They fade to 35 % while the
  mouse rests over them (the film behind shows through) and come back when it leaves. The rail's camera button hides /
  shows the column (`opt:filmCamsFs`).
- Why recommended: covers nothing of the film at any size, uses the place the faces already have, the same in every
  film site, no dragging needed.

### A2 · A small strip over the film's top corner

- Up to 4 tiles of 150 × 113 in one row (no own tile) in a dark glass strip (`--bg` at 72 %), at the hole's top right,
  14 px in. Drag by ⠿ anywhere in the hole except the keep-out band; on release it snaps to the nearest of the four
  corners (bottom corners sit just above the band). — folds it into a "📷 3" pill. At < 900 px hole width the tiles
  become 112 px.
- Closest to how cameras look over YouTube in the room; but it always covers part of the picture (and the site's logo
  or subtitles placed at the top).

### A3 · A strip under the film

- The hole gets 120 px shorter (the film keeps its shape, so it is ≈ 8 % smaller) and a centred row of 140 px tiles
  (own one last) sits under it. Covers nothing; the film is smaller for as long as one camera is on, and the layout
  jumps when the first camera turns on.

## (b) The picture-in-picture window on other tabs

Today: 480 × 400 (4 people) / 360 × 320, the bar has mic, camera, | frame, free window, full screen, ↩ Room. Frame,
free window and full screen all jump back to the room tab first, so they duplicate "back".

### B1 · Small, three buttons on hover (recommended; **owner's pick**)

- **Size:** cameras on: 320 wide; tiles in the room's grid rules (`camFill`), 4 px gaps, no bar strip: with 4 people
  320 × 240 of tiles. Nobody's camera on: one row of faces, 320 × 80 (avatars 52 px with the speaking glow). Chrome may
  enforce a bigger minimum; ask for the size and accept what comes.
- **Buttons:** only **mic**, **camera**, **back to the room** (↩ icon; name in title / aria-label). Round, 34 px, in a
  glass pill centred 12 px above the window's bottom, shown while the pointer is in the window and 2 s after it leaves
  (always shown while focus is inside, for the keyboard).
- **Kept visible without hover:** my muted mic (red badge on my tile), the speaker's glow.
- **Colours:** the room's tokens (`--bg`, `--surface-2`, `--ok` glow, `--danger` for off), not Google's greys and blue.
- Removed: frame, free window, full screen (they are in the room tab, one click away via ↩ or a click on a tile).

### B2 · Pictures only

280 × 240 (cameras) / 280 × 76 (faces), no buttons at all; a click anywhere goes back to the room, where mic and camera
are. Smallest, but muting needs a trip to the room tab.

## Checks for the build

The embed harness with the film server: cameras show in the overlay per the picked option, nothing inside the keep-out
band (measure against the hole's rect), no call window on the switch to the shelled film tab, voice untouched; full
screen column above the band at 1366 and 1920; Test Lab hook `cams.film` (place, tiles, band check). For (b) the
`cam-call` harness updated: the bar's buttons are `mic`, `cam`, `back`; window size as specified.
