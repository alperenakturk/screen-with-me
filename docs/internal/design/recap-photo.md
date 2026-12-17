# Moviemigo remembers: the group photo (card RC3)

_Design session, 22 Nov 2026, for card RC3 (the owner's idea of 22 Nov). **Round 2** after the owner's feedback on
round 1 (PR #651): no link to the room themes; instead three photo designs, and **each person picks one** when the
photo is taken. Status: **waiting for the owner's OK and the default design** (the Planner asks). Build after that
(lane A). Mock-ups: `recap-photo/` (JPEG previews of the SVGs; `make.mjs` draws them, `render.cjs` renders them with
the site's own fonts). Faces are drawn silhouettes and the site's own drawn avatars; no real people._

## The idea
At the end of the session recap show (RC1 / RC2), one last scene: a photo frame drawn for Moviemigo appears in the
video's place, and everyone in the room gets a spot in it: their **live camera** if it is on, their **avatar** if not.
A visible 3-2-1 runs for the whole room at the same moment, a soft "click", and the scene becomes a keepsake with the
room's name, the date, the names, the time together, what we watched and "Moviemigo remembers…". Everyone can save it
as a PNG. **Nothing is uploaded:** each browser draws its own copy from the cameras it already shows.

## Rules for the three designs
- **Independent of the room's theme.** The same three designs in every theme, today's and future ones; no theme
  variants, nothing added to `themes.ts` or the theme CSS. Each design is fully self-coloured.
- **Moviemigo's brand in all three:** night gold (`#22174f`, `#ffc65a`, `#fff3d6`), Glowbeam, the D1 logo, the site's
  own type: **Moviemigo Title** (Bricolage Grotesque 800) for the room name and names, **Moviemigo Body** (Figtree) for
  small info, **Fraunces italic** (already self-hosted, OFL) for the nostalgic lines ("Moviemigo remembers…", dates).
- **Every design carries:** the orange old-camera **date stamp** "’26 11 22", room name (a one-time room without a
  name: "Our movie night" / "Film gecemiz"), the date, time together, what we watched (last title, cut at 48
  characters, "and N more"), everyone's name. People who picked "🚫 Not me" are not drawn and not named.
- **The picker:** in the get-ready step each person picks the design of **their own copy**; the last pick is
  remembered in the browser. After the click the same moment can be redrawn in another design. Default for a first
  photo: the recommended design.
- **Size:** a 16:9 scene in the player box (never fullscreen by itself, never over the YouTube player); saved file
  1920 × 1080 PNG. Up to 12 spots; with 13+ people the first 12 by join order get spots and a line names the rest
  ("Also with us: Dana, Eli, Finn"). Under 2 people the scene is skipped.
- **Text language:** the keepsake follows each viewer's UI language (TR: "Moviemigo hatırlıyor…", "Birlikte 3 sa 12
  dk", "İzlediklerimiz: …", "TEK GECELİK", "HERKES GİREBİLİR", "en güzel gece ♥").

## The three designs

### 1 · Premiere (recommended as the default)
`recap-photo/1-premiere.jpg` · layouts `1-premiere-layouts.jpg`
> Preview: an art-deco picture palace. Red velvet drapes with gold tie-backs and a fringed valance, a deco sunburst and
> two spotlights; the caption sits on a cream screen in a stepped gold frame ("SIDELIT REMEMBERS…", room name, a gold
> rule with a diamond, the date and time together in Fraunces italic, what we watched). Everyone sits in a velvet seat:
> the face in the seat's arched window, a seat number (A1, B2…) engraved on top, the name on a riveted brass plaque. An
> "ADMIT ALL · ONE NIGHT ONLY" ticket stub with the date stamp and the logo; Glowbeam beside a striped popcorn box.

- Layout: 2–4 one row of big seats; 5–12 two rows (row B behind at 82 %, raised so its plaques show; row A in
  front). Seats keep clear of the ticket (left) and popcorn (right).
- Camera in the shape: cover-crop on the upper third (faces sit high in webcams) into the arch, a faint warm wash.
- Character: festive, "our big night out"; the most Moviemigo (watching together), and it follows the recap's marquee
  scene naturally.

### 2 · Lantern night
`recap-photo/2-lantern-night.jpg` · layouts `2-lantern-night-layouts.jpg`
> Preview: dusk over a sleeping town; paper lanterns with ribs, gold caps and red tassels float up, each holding one
> face in a round window, a paper name tag hanging below; all strings meet in Glowbeam's hand on the middle rooftop.
> A full moon, a faint milky way, lit windows below; the room name top-left with "Moviemigo remembers…" in gold
> italic, the date / time together / what we watched on a red ribbon, the logo and date stamp bottom-right.

- Layout: hand-placed arches for 1–8 (radius 160 → 74 on the 1600 × 900 frame, never overlapping); 9–12 two
  staggered rows.
- Camera in the shape: a circle crop (the friendliest for faces) with a cream rim and warm inner glow.
- Character: the warmest and most poetic, "let's remember this night"; a gentle bob while waiting (not with reduced
  motion).

### 3 · Scrapbook
`recap-photo/3-scrapbook.jpg` · layouts `3-scrapbook-layouts.jpg`
> Preview: a warm paper album page. Everyone is an instant photo, slightly tilted, held by striped washi tape in
> gold / teal / pink / lilac, the name written under the picture in Fraunces italic; the room name on a torn paper
> label with a Glowbeam die-cut sticker; a night-gold "ADMIT ALL" ticket with the time together, the title and the
> date stamp; small ink doodles and "best night ♥".

- Layout: one row for 2–4 (big prints), two loose rows for 5–12 (slightly overlapping, like a real page).
- Camera in the shape: a square print, the easiest crop, with a soft vignette and warm film tint.
- Character: the only light design, the most "print it and stick it on the fridge"; best for sharing.

## Flow
`recap-photo/flow.jpg`
1. **Get ready (10 s).** After the poster scene the show moves on to the photo scene by itself (part of the show the
   room already chose to watch). One card asks each person: **design** (three live thumbnails, the last pick
   preselected) and **how you appear**: **📷 Camera**, **🙂 Avatar**, **🚫 Not me**. Default: 📷 only if your camera is
   already on for the room, else 🙂. Your spot shows your live preview at once, so you see what will be taken.
   "Remember my choice" (Settings → Sound & camera, browser only) skips the question next time.
2. **3 · 2 · 1** for everyone at the same moment (`ServerClock`), a big gold ring, Glowbeam `wow`; cameras stay live.
   `aria-live` reads "Photo in 3, 2, 1".
3. **Click:** one soft white fade (≤ 0.8 opacity, one flash only; reduced motion: a plain cross-fade) and a short
   shutter sound only if room sounds are on.
4. **The keepsake** lands like a print: design chips (redraw the same moment), **⬇ Save photo** (PNG; phones with
   `navigator.canShare({ files })` also **↗ Share**), **↻ One more** (anyone, up to 3 per show), the host's **▶ Back to
   the video**. "✕ Close for me" works at every step. Replays of earlier recaps (alone) end at the poster: no photo.
- **Who starts it:** nobody separately. The recap show is started by anyone once per session (RC2); the photo is its
  last scene. A host who wants no photo ends the show at the poster (`recap-end`), as today.

## Phone
`recap-photo/phone.jpg`
- Upright: the photo in the 16:9 video box; the picker card (design thumbnails, then 48 px 📷 / 🙂 / 🚫) under it,
  where the chat starts; after the click ⬇ Save photo, ↗ Share and ↻ One more there. Chat stays usable below.
- Sideways: the photo fills the screen like a video; during get ready the picker is a bottom sheet over the lower edge
  (never over a spot); after the click ⬇ sits in a corner.
- The phone's front camera preview is shown unmirrored, as the others see it.

## Recommendation
Ship all three, with **Premiere as the default** for a first photo, the flow above and the default "📷 only if your
camera is already on".

## Dev brief (lane A, after the OK)

**Where:** a new lazy chunk `ui/recap-photo.ts` (+ its own `TEXT` EN + TR), loaded by `ui/recap.ts` when the show
reaches the photo scene (`loadChunk`, null-checked; a failed load just ends at the poster). The three designs are
drawing functions in the chunk (`premiere`, `lanterns`, `scrapbook`, each `(people, info) → scene`), ported from
`make.mjs`; no new image files, no theme coupling (they never read `data-theme` or theme CSS variables). Room-only
styles in `ui/recap.css`.

**Live scene (DOM):** the design as inline SVG in `.rc-stage`; each spot holds a `<video muted playsinline>` with the
person's existing `MediaStream` (`srcObject`, reused from voice / `cam-float`, no new connection), clipped with CSS
`clip-path` to the design's shape; avatars as `<img>` of `/avatars/<id>.svg`. The picker switches the design live.

**The picture (canvas, in each browser):** at the shot time grab one frame per camera into an `ImageBitmap`
(`createImageBitmap(video)`), kept in memory for the show; then draw a 1920 × 1080 canvas: the design with `Path2D`,
text with `fillText` after `document.fonts.load()` for Title / Body / Fraunces, each bitmap cover-cropped into its
clip, avatars via `Image` from our own origin (no taint). Switching design afterwards redraws from the same bitmaps.
Remote WebRTC frames don't taint the canvas, so `toBlob('image/png')` works. File name
`moviemigo-<room-slug>-2026-11-22.png`. Bitmaps and the blob live only in memory (closed / revoked when the show ends);
never in `localStorage`, never in the saved recap. A camera with no frame (hidden for me, not received, black): that
person's avatar, in that copy only. On an extension film page the show runs in the room view; if the cameras live only
in the offscreen page there, everyone is drawn as an avatar in that copy with a one-line hint (check this first).

**Local settings (browser only):** `opt:photoDesign` (last design), `opt:photoPose` (only with "Remember my choice").

**Protocol (optional fields only, no `PROTOCOL_VERSION` bump during the store review).** The design pick is local and
never sent.
- `RecapShow.photo?: { at: number; take: number }`: the server adds it when it builds the show (`at` = get-ready
  start, the shot at `at + 13 s`; `take` 1–3). Old clients ignore it and end at the poster.
- client → server `{ t:'recap-pose', pose:'cam'|'avatar'|'out' }` (validated, copied into a new object; only while a
  show with `photo` runs; one per person per second). The server keeps poses **in memory on the show** (by the public
  person id the people list already uses, never `cid`), broadcasts `{ t:'recap-pose', id, pose }`, sends `poses` in
  the welcome `recapShow` for late joiners, and drops them with the show.
- `{ t:'recap-photo-again' }` (anyone, `take < 3`, one per 20 s) → a new `photo` with `at = now + 3 s` (no second
  get-ready).
- Check that the current client ignores unknown server message types (a stale tab must survive the deploy).

**Privacy (KVKK / GDPR):** a camera picture is personal data, so consent is the core: a clear choice before every
shot, a visible countdown, "Not me" leaves no trace (no picture, no name), defaults never turn a camera on. Our server
never receives a picture; it only relays the pose choice during the show and forgets it. `privacy.html` changes, **both
languages** (the help harness checks they match), with a dated "Changes" line:
- "Voice, camera and streams": a new point: at the end of a session recap the room can take a group photo; it is made
  in each person's browser from the cameras that browser already shows, is never sent to or stored on our server, and
  anyone in the room can save their own copy, so choose 🙂 Avatar or 🚫 Not me if you don't want to be in it. Your
  choice is passed to the room through our server during the show only.
- The browser storage list: `opt:photoDesign` and `opt:photoPose`.

**Accessibility:** buttons with names and `:focus-visible`, 44 px on phones, the design thumbnails are a labelled
radio group, `aria-live` countdown, reduced motion = no flash / no bob, one flash at most, text ≥ 4.5:1 on every
surface of every design (checked on the mock-ups: cream on wine, ink on cream, cream on red ribbon, ink on paper).

**Tests (Done when):**
- Test Lab hook `recap.photo` (people 2 / 4 / 6 / 10 / 12 / 15, fake cameras from a canvas `captureStream` test
  pattern, design switch, "take now"), `LabText` pairs.
- Unit: each design's layout function (spot rects per count, nothing off-frame or overlapping a fixed element, ≥ 24 px
  gaps), the pose validator.
- e2e (`scripts/e2e/recap.mjs`): `photo` in the show, poses relayed and in the welcome, `out` hides the name, "one
  more" limit 3 and its rate limit, invalid pose refused.
- Shots (`scripts/shots.cjs`): get ready and the keepsake for each design at 1366, 1920, tablet, phone upright and
  sideways, in two different room themes (to show nothing changes); the QA1 first look.
- Room JS budget unchanged (all in the lazy chunk).
