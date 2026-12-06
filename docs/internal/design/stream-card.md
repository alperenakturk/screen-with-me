# Stream card (card STREAM-CARD, 6 Dec 2026)

**Owner's pick (6 Dec 2026): option A** (stream row under the voice bar) + the phone line + the stream's own sound, as
specified below. B and C stay here only as the options he was shown.

The owner: the stream card in the voice panel ("● Sam is live · 👁 1/4 · Stop watching · ■ Stop stream") looks odd and
unpolished. This note says why, proposes three layouts and specs the new control for the stream's own sound. The owner
picked **A** (6 Dec 2026, in the Planner's chat); lane B builds it.

Mockups: `stream-card/mockups.html` (rendered: `stream-card/options.png`; shared look `mock-kit.css`). Today's card was
captured from a local room (3 people in voice, Sam shares a screen, the host Alex watches).

| Today, 1366 (host, watching) | Today, phone |
|---|---|
| ![Today's card at 1366](stream-card/today-1366.png) | ![Today's phone room: no card](stream-card/today-phone.png) |

## What is wrong today

1. **Four icon languages in one card:** 🔴 emoji, 👁 emoji, the ■ glyph inside a text button, and line icons in the
   voice bar right under it.
2. **No hierarchy:** "Stop watching" (mine, harmless) and "Stop stream" (the host ends it for everyone) are the same
   outlined pill, stacked, with different widths, left edges matching but right edges ragged.
3. **The count floats:** "👁 1/4" is pinned to the top right, away from what it counts.
4. **The column is squeezed:** a vertical divider and a ~150 px column beside the faces; the streamer's quality select is
   cut ("Smooth (games, m").
5. **No sound control:** the shared tab's sound plays at full volume; the only knob is 🎧 deafen (everything off) or the
   voices' volume (not the stream).
6. **Phone:** there is no stream card at all. The stream takes the video's place and the bottom bar's share button turns
   green; nothing says who is live, how many watch, or how to stop watching.

## Shared rules (all options)

- **One accent:** the theme's `--accent` only on the one primary action ("Watch stream"). Live red (`--danger`) only on
  the LIVE badge and on "End stream". Everything else `--surface-2` buttons with `--border`, like the voice bar.
- **Icons:** line icons from `icons.ts` (add `eye`, `eye-off`, `stop`, `volume`, `volume-x`; no emojis in the card).
  Every icon-only button has its name as `title` + `aria-label` (§7 accessibility); 32 px tall on a computer, 44 px on a
  phone.
- **LIVE badge:** 20 px pill, `color-mix(--danger 18%)` background, `--danger` text, 11 px / 800 / letter-spacing .06em,
  a 6 px dot. Text "LIVE" / "CANLI".
- **Line one is always:** LIVE · name (bold, ellipsis) · what ("Screen" / "Camera", muted) · count (eye icon + "1/4",
  muted; "1/4 watching" when the card is ≥ 340 px wide). Full sentences stay as the line's `title` (today's
  `live.theyScreen` …). The count turns `--warn` at 3/4 and `--danger` at 4/4 (today's `near` / `full`).
- **The host's "Stop stream for everyone"** leaves the card face and goes into a ⋯ menu (rare and destructive; ⋯ shows
  only for the host when someone else streams).

## Options

![The three options at 300 px, A at 410 px, and the phone line](stream-card/options.png)

### A · Stream row under the voice bar (recommended; **owner's pick, 6 Dec 2026**)

A full-width section under the voice bar, separated by a 1 px `--border` line, 12 px padding above. Two lines:
1. line one (above);
2. controls: not watching → one primary **▶ Watch stream** across the width; watching → the **sound control** (flex 1),
   **Stop watching** (eye-off; with its text from 340 px), **⋯** (host only); my stream → the quality picker (flex 1,
   no cut text: "Smooth" / "Sharp text", the long label in the menu) and **■ End stream** (red outline).

Clean, every control has room, the slider fits inline. Cost: the card grows by about 76 px while a stream is on, so the
chat is that much shorter (R23 kept the chat's height; this undoes that on purpose, only while a stream is on).

### B · Beside the faces, tidied

Keeps today's place (R23: the chat keeps its height). Line one splits into two short lines (LIVE + name; what + count),
then a row of equal 32 px icon buttons: sound (click mutes; press-and-hold or a hover shows a small slider popover above
it), stop watching, ⋯. Not watching: a full-column "▶ Watch". Streamer: quality as an icon button ("HD" / "Aa"), hide
preview, end. Tidy and compact, but every control is an icon and the slider hides behind a popover.

### C · Preview tile

Like A, with a 104 × 58 thumbnail of the stream left of the text (the live picture while I watch; an empty tile with ▶
when not). A click on the thumbnail brings the stream back to the video's place. Most visual; the tallest (about 40 px
more than A) and one more live `<video>` (the same stream, `srcObject` shared, muted).

### Phone (all options)

While a stream is on, one 52 px line under the faces strip: LIVE · name · eye 1/4 on the left; on the right **mute**
(volume / volume-x) and **stop watching** (44 px). Not watching: one "▶ Watch" button instead of both. No slider: the
phone's volume keys do that. My stream: "■ End" instead. Fits at 360 px.

## The stream's own sound (all options)

- **What it controls:** only the stream's `<video>` (`#live-video`): `.volume` and `.muted`. The voices' volume
  (`voice-out-volume`) and 🎧 deafen stay as they are.
- **Mute button:** volume icon (`volume`, or `volume-x` when muted or at 0). A click toggles mute; unmuting goes back to
  the last level (at least 10 %).
- **Slider:** 0–100, step 5, keyboard arrows; `aria-label` "Stream volume" / "Yayının sesi". Remembered per browser as
  `opt:liveVolume` (with the mute) and applied to every stream I watch.
- **No sound in the stream** (no audio track: a window or screen share without "share audio"): the button shows
  `volume-x` dimmed and disabled, the slider dimmed; title "This stream has no sound" / "Bu yayında ses yok".
- **🎧 deafened:** the control shows muted and disabled with title "You've turned all sound off (🎧)"; undeafening brings
  the saved level back.
- **The streamer** never hears their own preview (as today) and gets no slider; line one says "sound on" or "no sound"
  so they know whether the tab's sound goes out.
- **The same control on the stream itself:** the stream's window / frame (`live-float.ts`) gets the mute button in its
  hover bar too, bound to the same state.

## Texts (EN / TR)

LIVE / CANLI · Screen / Ekran · Camera / Kamera · {n}/{max} watching / {n}/{max} izliyor · Watch stream / Yayını izle ·
Stop watching / İzlemeyi bırak · Stream volume / Yayının sesi · Mute stream / Yayının sesini kapat · Unmute stream /
Yayının sesini aç · This stream has no sound / Bu yayında ses yok · Stop stream for everyone / Yayını herkes için
durdur · End stream / Yayını bitir · sound on / ses açık · no sound / ses yok.

## Checks for the build

1366, 1920, tablet and phone (`scripts/shots.cjs`, QA1); `live-card` harness updated for the picked layout (nothing cut,
the card inside the side panel; for A the chat's new height recorded); Test Lab hook `stream.card` (states: idle /
watching / mine / full / no-sound / deafened, and the volume); a stream with sound (`--use-fake-device-for-media-stream`
gives a beep) changes level with the slider and mutes with the button.
