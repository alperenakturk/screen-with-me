# Camera window: how the big call apps do it (card CAM4, 22 Nov 2026)

The owner (22 Nov 2026): "In the framed camera window I see mostly the frame's background, not the camera: the camera
should fill ~90–95 % of the window. Study Meet, Zoom and the other apps one by one. It must resize easily from all four
sides, work well in the first layout it opens with, let people pin someone, hide themselves. On the phone keep it simple."

How this was researched: official help pages (Google, Zoom, Microsoft, Apple) through search summaries (their pages
did not load from the cloud session), university IT guides and vendor forums. Forum points are user reports
(2020–2025). Sources at the end.

## What we measured first (before CAM4, drawn cameras, `camera.grid`)

| Window | 1 cam | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|
| 1366 × 768, default place | 77 % | 67 % | 62 % | 83 % | 64 % | 77 % |
| 1920 × 1080, default place | 83 % | 71 % | 62 % | 83 % | 64 % | 77 % |

("%" = camera picture area ÷ window area.) The losses: a fixed title bar (≈ 32 px) above the picture, 6 px padding,
the gaps, and above all **every tile is held at exactly 4:3**, so any window shape that is not a whole number of 4:3
tiles leaves empty bands (3 cameras: a short last row with two empty corners; 2 cameras in a set-height window: bands
above and below). A window the person pulls to a wide or tall shape gets much worse: one camera in a wide window is a
4:3 box in the middle of a lot of background, which is what the owner saw.

## Google Meet (web)
- **Tiles:** since March 2025 "Auto" (dynamic layouts) is the default: tiles have a **flexible shape**, even portrait,
  and the picture is **cropped to fill** the tile (faces first). "Tiled (legacy)" keeps fixed 16:9 tiles, also
  cropped. "Show my full video" (on my own tile) turns cropping off for me, for sign-language users.
- **Chrome:** dark background, small gaps; controls are one bottom bar; each tile's buttons (pin, ⋮) **appear on hover**.
- **Picture-in-picture window:** up to 4 tiles, moved by its top bar, **resized from any edge**, "back to tab".
- **Pin** is a hover button on the tile (several people can be pinned). **Spotlight** = one person fills the window;
  **Sidebar** = one big picture + a strip. A slider limits the tile count; "Hide tiles without video" is a toggle.
- **Self view:** with 3+ people a floating self view or a tile; "Remove this tile" hides me from my own grid only.
- **Phone:** landscape tiles only, simpler.
- **Makes the picture worse:** portrait crops cut hands; too many small tiles (hence the opt-outs).

## Zoom (desktop)
- **Tiles:** gallery tiles 16:9, thin dark gaps, cropped (forum: even "original ratio" crops on Android).
- **Floating video panel** (minimised or sharing): active speaker, a thumbnail strip or a small gallery; an arrow
  collapses it to a **thin bar**. **Resized only from the bottom corners**; on macOS users find no resize cursor
  (forum): the most common complaint, together with the panel covering the shared content.
- **Pin** (mine only, up to 9) vs **Spotlight** (host, for everyone): tile "…" menu or right-click.
- **Hide self view** in my tile's "…" menu, back from the View menu; **Hide non-video participants** with a counter
  ("N non-video participants") to undo it.
- **Phone:** my own video is a small draggable inset; swipe between speaker and gallery.

## Discord (desktop)
- **Grid** or **Focus** (one big stage + a strip); tiles cropped to fill; controls are a hover overlay.
- **Pop-out** window resized freely; complaint: in a small pop-out my own preview takes the space (forum).
- "Show non-video participants", "Show my camera" (hide self) in the right-click menu.
- Complaints: tiles jump around when people join or leave.

## Microsoft Teams
- Gallery, Large gallery; **per tile "Fit to frame" (whole picture) vs "Fill frame" (cropped, closer)**.
- **"Pin for me"** vs "Spotlight for everyone"; **"Hide me"** hides my video from my own view only.
- Minimised meeting = a small corner window; a 2026 change makes the compact view video-free by default.
- Complaint: "Fill frame" cuts off heads.

## Apple FaceTime (macOS / web)
- Window almost entirely video; controls are a hover overlay. **Automatic prominence**: the speaker's tile grows;
  "Grid" (top right on hover) gives equal tiles. Complaint: moving tiles ("moving faces").

## Patterns common to all
1. **The window is video.** Controls are hover overlays on the picture (FaceTime, Meet's tiles, Discord); a fixed bar
   is only the main call bar, never a title bar over a small picture.
2. **Tiles crop to fill** (cover), around 16:9 or flexible; a "show the whole picture" escape exists because crops can
   cut heads (Teams Fit / Fill, Meet "full video"). None of them leaves bands around a picture by default.
3. **Equal tiles in a grid, or one big + a strip** (Spotlight / Sidebar / Focus / Speaker view).
4. **Pin is personal** (only my view); spotlight for everyone is a host power. Reached from a hover button on the tile
   and from the tile's menu / right-click.
5. **Hide self** is local, in my own tile's menu, with an easy way back (a counter or a menu item).
6. **The small window collapses to a bar** and has a way back to the full view.
7. **Complaints to avoid:** resize only from corners / no resize cursor (Zoom), a panel covering what you watch, tiny
   tiles, my own preview eating the space, tiles jumping around.
8. **Phones** get a fixed strip or one inset, tap for controls, no free window.

## What Sidelit takes (CAM4)
- **Window = cameras.** The title strip becomes a hover overlay on the top of the picture (always shown while folded,
  while a menu is open or when the keyboard is inside the window); 3 px frame, 4 px gaps.
- **Tiles flex between 1:1 and 16:9 and crop to fill**, the face kept in view (`object-position: 50% 30%`, the
  webcam's upper middle). Our cameras are 4:3 (320 × 240), so the crop is at most a quarter of the width (square
  tile) or of the height (16:9 tile, the bottom first).
- **The window hugs its grid:** when a resize ends, the window snaps to the cameras' own size (the side opposite the
  handle stays put), so no band of background is ever left. Side handles resize in proportion (the window keeps its
  shape, like every free window on the site); corners give any shape, then snap.
- **Pin** (📌) and **hide** (🙈: hide myself / hide for me) as hover buttons on every tile, besides the person menu.
  A pinned camera takes the big place; the others become a strip on the right (wide window) or underneath (tall one).
  Hiding myself counts in "👁 N", which brings everyone back.
- **Strip** (▭): all cameras in one row (or one column when the window is tall), small, for watching with friends
  without covering the film.
- **First layout:** unchanged place (the video's bottom-left, above the player's bar); its size comes from the camera
  count and a 4:3 tile, so the default window is already ~95 % camera.
- **Phone / tablet:** no change (the phone room has its own camera row; the floating window is hidden there).
- **Not taken:** active-speaker auto-prominence (tiles jumping is a top complaint), a tile-count limit (we cap voice
  at the crowd note, VC4), a per-tile "fit / fill" switch (asked as a question to the owner, see the card's PR).

## Sources
- Google Meet: support.google.com/meet/answer/9292748, /10550593, /13665919, /15929512;
  workspaceupdates.googleblog.com/2025/03/dynamic-layouts-for-google-meet.html,
  /2023/06/enhanced-experience-picture-in-picture-google-meet-chrome.html,
  /2022/06/picture-in-picture-multi-pinning-google-meet.html
- Zoom: community.zoom.com/t5/Meetings/floating-thumbnail-view/td-p/94878,
  community.zoom.com/t5/Meetings/Stop-video-panel-from-floating-and-minimizing-during-screen/m-p/90184,
  community.zoom.com/t5/Meetings/Aspect-ratio-and-view-area-of-camera-image-from-Android-app/m-p/88047,
  utk.teamdynamix.com/TDClient/2277/OIT-Portal/KB/ArticleDet?ID=133099
- Discord: support.discord.com/hc/en-us/community/posts/360071186051, /4412969852311, /360061056012
- Teams: support.microsoft.com/en-us/office/use-video-in-microsoft-teams-3647fc29-7b92-4c26-8c2d-8a596904cdae,
  techcommunity.microsoft.com/discussions/microsoftteams/participant-video-framing-settings/1158366,
  mc.merill.net/message/MC1266027
- FaceTime: support.apple.com/guide/facetime/fctm35523/mac,
  macrumors.com/how-to/disable-automatic-prominence-facetime/
- Other crop switches: docs.aws.amazon.com/en_us/chime/latest/ug/uncrop-video-tile.html, help.webex.com/en-us/article/vh0mvy/
