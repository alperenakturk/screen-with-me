# Sidelit remembers: the group photo (card RC3)

_Design session, 22 Nov 2026, for card RC3 (the owner's idea of 22 Nov). Status: **3 concepts, waiting for the owner's
pick** (the Planner asks). Build after the pick (lane A). Mock-ups: `recap-photo/` (JPEG previews of the SVGs;
`make.mjs` draws them, `render.cjs` renders them with the site's fonts). Faces are drawn silhouettes and the site's own
drawn avatars; no real people._

## The idea in one paragraph
At the end of the session recap show (RC1 / RC2, the marquee look), one last scene: a frame drawn for Sidelit
appears in the video's place, and everyone in the room gets a spot in it: their **live camera** if it is on, their
**avatar** if not. A visible 3-2-1 runs for the whole room at the same moment, a soft "click", and the scene becomes a
keepsake with the room's name, the date, the names, what we watched and "Sidelit remembers…". Everyone can save it
as a PNG. **Nothing is uploaded:** each browser draws its own copy from the cameras it already shows.

## What every concept shares
- **Size and place:** a 16:9 scene in the player box, like the other recap scenes (never fullscreen by itself, never
  over the YouTube player; `.rc-on` hides the player). The saved file is 1920 × 1080 PNG.
- **Brand:** night-gold palette, the D1 logo + "Sidelit" in a corner, the logo's light cone in the scene, Glowbeam
  (`happy` on the keepsake, `wow` during 3-2-1).
- **Type** (all fonts are already self-hosted, OFL):
  - room name: **Sidelit Title** (Bricolage Grotesque) 800, the biggest text;
  - date and the "Sidelit remembers…" line: **Fraunces italic** 500 (`fraunces-latin*.woff2` is already in
    `apps/web/public/fonts/`; it gives the nostalgic, printed feel), shown as e.g. "Saturday, 22 November 2026";
  - names: Sidelit Title 800 on small plaques / tags; small info ("We watched: …") in **Sidelit Body** (Figtree) 600;
  - the **old-camera date stamp** "’26 11 22" in orange (`#ff8a2a`, monospace, bottom-right): the nostalgic touch in
    every concept.
  - TR UI: "Sidelit hatırlıyor…", "Birlikte 3 sa 12 dk", "İzlediklerimiz: …", dates in Turkish; the keepsake follows
    each viewer's own UI language.
- **What is written:** room name (a one-time room without a name: "Our movie night" / "Film gecemiz"), local date,
  time together, the last video title + "and N more" (from the recap's facts, cut at 48 characters), the names of the
  people in the photo. People who chose "🚫 Not me" are not drawn and not named.
- **Up to 12 spots.** 13 or more people: the first 12 by join order get spots; the rest are named on one line ("Also
  with us: Dana, Eli, Finn"). Under 2 people the scene is skipped (the recap is "together" only).

## The three concepts

### A · Front row (recommended)
`recap-photo/a-front-row.jpg` · layouts `layouts-a.jpg` · themes `themes.jpg` (top row)
> Preview: the room becomes a tiny cinema. A cream screen at the top holds the caption ("SIDELIT REMEMBERS…",
> the room name, the date); below it everyone sits in a velvet seat, the face in the seat's arched window, the name
> on a brass plaque. Glowbeam's projector light falls across the seats.

- Layout: 2–4 people one row of big seats; 5–8 two rows (back row 80 %, raised so its plaques show, like real cinema
  rows); 9–12 two rows of up to 6; 13+ as above with "Also with us" on the screen. The screen shrinks for two rows.
- Camera in the shape: a cover-crop centred on the upper third of the frame (faces sit high in webcams) into an
  arch (rounded top, soft bottom corners). Avatars fill the arch on a dark backing.
- Why recommended: it is the most "us" (Sidelit = watching together, the recap's marquee already lives in a theatre),
  reads clearly at 2 and at 12, the caption has one fixed, safe place, and it follows the marquee scene naturally.

### B · Lanterns
`recap-photo/b-lanterns.jpg` · `layouts-b.jpg` · `themes.jpg` (middle row)
> Preview: a night sky; everyone floats in a round glowing lantern on a gold string, and all the strings meet in
> Glowbeam's hand at the bottom. Room name top-left, "Sidelit remembers…" under it, the date top-right.

- Layout: hand-placed arches for 2–8 (sizes from 175 to 98 px radius on 1600 × 900), two staggered arcs for 9–12.
- Camera in the shape: a circle crop (the friendliest for faces), warm rim, name tag hanging under each lantern.
- Strength: the warmest and most playful, a lovely gentle bob while waiting. Weakness: many strings get busy at 10+,
  and circles waste space, so faces are smallest at 12.

### C · Film strip
`recap-photo/c-film-strip.jpg` · `layouts-c.jpg` · `themes.jpg` (bottom row)
> Preview: a printed keepsake card, slightly tilted, on the night table; the room is a strip of 35 mm film with
> sprocket holes, one frame per person (frame numbers 1A, 2A… on the edge); a hand-written-looking caption below.

- Layout: one strip for 2–5, two offset strips for 6–12; the names also listed under the caption.
- Camera in the shape: square-ish film frames, the easiest crop (most like the camera itself), a faint warm tint.
- Strength: the most "nostalgic print", best for sharing on social media. Weakness: the least "cinema room", the
  card on a card is a bit small on a phone, and the cream card is the same on dark themes (Neon gets a dark card).

## Themes
`recap-photo/themes.jpg` shows each concept in **Night** (default), **Neon** and **Matinee** (the only light theme).
- **Night:** as above (`#22174f → #08061a`, gold `#ffc65a`, cream `#fff3d6`, seats `#7a1f2b`).
- **Neon:** dark violet `#1a0b33 → #0a0618`; every frame is a glowing tube, alternating magenta `#ff2bd6` and cyan
  `#2ee6ff`; the room name glows; the screen / card turns dark with a cyan rim.
- **Matinee (light):** warm paper `#f7f0e4 → #e8d8bc`, deep red `#b03f1c` seats / rims / plaques with cream text, ink
  `#2a1a12`; no stars, soft orange dots. Text contrast ≥ 4.5:1 on every surface.
- The other themes take their swatch from `themes.ts` (`SWATCHES[id]`): background = swatch 0, rims / plaques =
  swatch 1; Sinema and Açık hava suit A best. The stamp stays orange and Glowbeam stays gold in every theme.

## Flow
`recap-photo/flow.jpg` (A, 4 people)
1. **Get ready (10 s).** After the poster scene the show moves on to the photo scene by itself (it is part of the
   show the room already chose to watch). A card asks each person "How do you want to be in it?": **📷 Camera**,
   **🙂 Avatar**, **🚫 Not me**. Default: 📷 only if your camera is already on for the room, else 🙂. Your seat shows
   the live preview at once, so you see exactly what will be taken. "Remember my choice" (Settings → Sound & camera,
   browser only) skips the question next time.
2. **3 · 2 · 1** for everyone at the same moment (`ServerClock`), a big gold ring, Glowbeam `wow`; live cameras keep
   moving in their seats. `aria-live` reads "Photo in 3, 2, 1".
3. **Click:** a single soft white fade (≤ 0.8 opacity, one flash only; with reduced motion a plain cross-fade) and a
   short shutter sound only if room sounds are on.
4. **The keepsake** lands like a print: **⬇ Save photo** (PNG; on phones with `navigator.canShare({ files })` also
   **↗ Share**), **↻ One more** (anyone, up to 3 per show) and the host's **▶ Back to the video**. "✕ Close for me"
   works at every step. Replays of earlier recaps ("Earlier recaps", alone) end at the poster: no photo, nothing kept.
- **Who starts it:** nobody separately. The recap show is started by anyone once per session (RC2); the photo is its
  last scene. A host who wants no photo can end the show at the poster (`recap-end`), as today.

## Phone
`recap-photo/phone.jpg`
- Upright: the photo in the 16:9 video box; the three choice buttons (48 px) and the countdown text under it, where
  the chat starts; chat stays usable below.
- Sideways: the photo fills the screen like a video; the choice buttons sit in the empty floor area under the seats
  during "get ready" (never over a spot), and "⬇ Save photo" bottom-right after the click.
- The phone's own camera is the front camera; its preview in the seat is shown unmirrored, as the others see it.

## Recommendation
**A · Front row**, in every theme, with the flow above and the default "📷 only if your camera is already on".

## Dev brief (lane A, after the pick)

**Where:** a new lazy chunk `ui/recap-photo.ts` (+ its own `TEXT` EN + TR, `check-game-text.mjs` style), loaded by
`ui/recap.ts` when the show reaches the photo scene (`loadChunk`, null-checked; a failed load just ends at the poster).
Styles in `ui/recap.css` (room only). Frame art drawn by code in the chunk (like `make.mjs`), no new files.

**Live scene (DOM):** the frame as inline SVG in `.rc-stage`; each spot holds a `<video muted playsinline>` with the
person's existing `MediaStream` (`srcObject`, reused from voice / `cam-float`, no new connection), clipped with CSS
`clip-path` to the concept's shape; avatars as `<img>` of `/avatars/<id>.svg`.

**The picture (canvas, in each browser):** at the shot time draw a 1920 × 1080 canvas: the frame (paths drawn with
`Path2D`), text with `fillText` after `document.fonts.load()` for Title / Body / Fraunces, each camera with
`drawImage(video)` cover-cropped into its clip, avatars via `Image` from our own origin (no taint). Remote WebRTC
frames don't taint the canvas, so `toBlob('image/png')` works. File name `sidelit-<room-slug>-2026-11-22.png`.
The blob lives only in memory (an object URL revoked when the show ends); never in `localStorage`, never in the
saved recap. If a camera has no frame (hidden for me, not received yet, black): that person's avatar, in that copy
only. On an extension film page the show already runs in the room view; if the cameras live only in the offscreen
page there, everyone is drawn as an avatar in that copy and a one-line hint says why (check this first).

**Protocol (optional fields only, no `PROTOCOL_VERSION` bump during the store review):**
- `RecapShow.photo?: { at: number; take: number }`: the server adds it when it builds the show (`at` = get-ready
  start, the shot at `at + 13 s`; `take` 1–3). Old clients ignore it and simply end at the poster.
- client → server `{ t:'recap-pose', pose:'cam'|'avatar'|'out' }` (validated, copied into a new object; only while a
  show with `photo` runs; one per person per second). The server keeps poses **in memory on the show** (by the public
  person id the people list already uses, never `cid`), broadcasts `{ t:'recap-pose', id, pose }`, sends `poses` in
  the welcome `recapShow` for late joiners, and drops them with the show.
- `{ t:'recap-photo-again' }` (anyone, `take < 3`, one per 20 s) → a new `photo` with `at = now + 3 s` (no second
  get-ready).
- Check that the current client ignores unknown server message types (it must, so a stale tab survives a deploy).

**Privacy (KVKK / GDPR):** a camera picture is personal data, so the consent step is the core of the design: a clear
choice before every shot, a visible countdown, "Not me" leaves no trace (no picture, no name), defaults never turn a
camera on. Our server never receives a picture; it only relays the pose choice during the show and forgets it.
`privacy.html` changes, **both languages** (help harness checks they match), with a dated "Changes" line:
- "Voice, camera and streams": a new point: at the end of a session recap the room can take a group photo; it is
  made in each person's browser from the cameras that browser already shows, is never sent to or stored on our
  server, and anyone in the room can save their own copy, so choose 🙂 Avatar or 🚫 Not me if you don't want to be in
  it. Your choice is passed to the room through our server during the show only.
- The browser storage list: the "Remember my choice" setting (e.g. `opt:photoPose`).

**Accessibility:** buttons with names and `:focus-visible`, 44 px on phones, `aria-live` countdown, reduced motion =
no flash / no bob, nothing flashes more than once, text ≥ 4.5:1 in every theme.

**Tests (Done when):**
- Test Lab hook `recap.photo` (people count 2 / 4 / 6 / 8 / 12 / 15, fake cameras from a canvas `captureStream`
  test pattern, theme switch, "take now"), `LabText` pairs.
- Unit: the layout function (spot rects per count, nothing off-frame, ≥ 24 px gaps), the pose validator.
- e2e (`scripts/e2e/recap.mjs`): `photo` present in the show, poses relayed and in the welcome, `out` hides the name,
  "one more" limit 3 and its rate limit, invalid pose refused.
- Shots (`scripts/shots.cjs`): the scene and the keepsake at 1366, 1920, tablet, phone upright and sideways, Night /
  Neon / Matinee; the QA1 first look.
- Room JS budget unchanged (all in the lazy chunk).
