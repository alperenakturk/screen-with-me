# THEME10: the light theme from scratch (Design, 30 Nov 2026)

The owner (30 Nov): Matinee is "too light, not aesthetic, and doesn't fit many places"; on a live test, the Quiz end
card's podium text was dark on dark. He picked: **redo it from scratch**. This file covers the audit of today's Matinee
and three new directions. The owner picks one; a building session then puts it in the `matinee` slot (the id stays, so
nobody's saved theme breaks).

Files in `theme10/`:
- `a-ticket.css`, `b-daylight.css`, `c-balcony.css`: each direction's full proposal.
- `common.css`: the rules every direction needs. Put it in first: a direction's end-card rules then override it.
- `shots.cjs`: the screenshots. It injects a direction into the Matinee slot for the shot only, the way GL2 and MATINEE2
  did.
- `<a|b|c>-<screen>.jpg`: the same five screens at 1920 × 1080 for each direction, plus one phone shot (iPhone 13,
  half size).
- `now-room.jpg`, `now-quiz-end.jpg`: today's Matinee.

## 1. Audit of today's Matinee (live code, 1920 + phone)

Contrast is not the main problem. The `themes-2/audit.cjs` run (real pixels behind every text) finds 0 failures on the
home, the room, Room rules, the games hall and a Classics window, with the worst text at 5.3:1. The failures are
elsewhere:

| # | What fails | Where |
|---|---|---|
| 1 | **The Quiz end card's podium is dark on dark.** The result card (`games/result.css .gr-card`) is night-gold navy in every theme, but `.game-podium li b` and `.game-podium-score` use the page's `--text`. In Matinee that is `#26201a` ink on `#17123a`, about 1.1:1. The same applies to every points game's podium (Quiz, Draw & Guess) and to anything else in the card that reads a page token. The audit missed it because none of its screens shows the card. | `now-quiz-end.jpg` |
| 2 | **One beige everywhere.** The page `#e8dfcf`, the cards `#f1eadd` and `surface-2` `#e2d7c5` sit within 0.1 luminance of each other. The panels, the inputs and the side panel melt together, so nothing has a level. This is the "not aesthetic" part. | every screen |
| 3 | **A brown, muddy room.** MATINEE2's mat (`#ddd1bc`), the umber bezel, the umber screen and the umber rail make a heavy brown block around the film. The rust accent `#9a3517` on buttons, chat bubbles and tabs adds more brown. | `now-room.jpg` |
| 4 | **The games are night art on paper.** The quiz lobby, the tables and the end card were drawn for the night themes. In Matinee they get the beige surfaces, or stay navy (the end card) and clash. ART-C recoloured the hall covers to browns, which dulls them. | games hall, a table, the end card |
| 5 | **The dialog dim turns the whole page brown.** The umber backdrop plus blur, and the Invite window's active "Link" tab is a pinkish mud. | the Invite dialog |
| 6 | **The phone is all one tan:** the strip, the chat and the input bar. | phone |

## 2. Three directions

Each direction is a full token set (`--bg`, `--surface`, `--surface-2`, `--border`, `--field-border`, `--text`,
`--muted`, `--accent`, `--accent-hover`, `--accent-btn`, `--on-accent`, `--danger`, `--ok`, `--warn`, `--rail-ink`,
`--chrome-text`, `--art`, and `--mat` / `--bezel` / `--screen` / `--screen-lit` for the video's place). Each also has
rules for:
- the video's place;
- the dialog dim;
- the tables' end card.

`common.css` does two things in all three:
- It removes ART-C's brown cover recolour, so the covers keep their own art.
- It gives the end card its own ink, which fixes #1 at the root: the card no longer reads the page's tokens.

**Contrast:** `audit.cjs` at 1920 × 1080 checked 154 texts per direction (home, room, Room rules, games hall, a
Classics window). **There are 0 failures in every direction.** The worst text per direction:
- A: 5.2:1
- B: 5.9:1
- C: 5.5:1

The token pairs below are each colour on page / surface / surface-2:

| | A · Ticket Stub | B · Daylight | C · Balcony |
|---|---|---|---|
| text | 12.0 / 15.2 / 13.0 | 13.3 / 15.4 / 13.8 | 13.4 / 15.4 / 13.4 |
| muted | 5.7 / 7.2 / 6.2 | 6.2 / 7.2 / 6.4 | 6.7 / 7.7 / 6.7 |
| accent as text | 5.2 / 6.6 / 5.7 | 6.3 / 7.4 / 6.6 | 6.2 / 7.1 / 6.2 |
| white on the button (hover) | 7.5 (6.0) | 8.2 (6.5) | 8.0 (6.3) |
| ok / warn / danger on surface | 5.7 / 5.7 / 6.6 | 5.9 / 6.0 / 5.8 | 5.9 / 5.9 / 6.0 |
| field border on surface (≥ 3) | 4.7 | 4.3 | 4.8 |
| end card: name / line / win title | 14.0 / 6.7 / 6.1 | 14.7 / 6.9 / 7.0 | 16.1 / 11.1 / 11.4 |
| rail icons (white) | 16.8 | 17.0 | night tokens (Night's numbers) |

C's night parts use Night's own tokens: text 14.9, muted 7.4, link 6.4, white on the button 5.5.

### A · Ticket Stub (warm cinema matinee)
A deeper sand page `#e2d6c3` with clear ivory cards `#f6f0e6` one real step up, charcoal ink `#211a14`, a cinema red
`#a3202b` for actions, and the logo's gold `#c9962e` as the screen's hairline frame. MATINEE2's brown mat goes. The
screen is a clean near-black `#15110e` and the rail a warm charcoal. The end card becomes an ivory ticket with a gold
edge.
- Fits: the name "Matinee", Glowbeam's warm light, the night-gold logo.
- Risk: closest to today's look, so the owner may feel it is "the same beige, redder".
- Shots: `a-room.jpg`, `a-dialog.jpg`, `a-hall.jpg`, `a-quiz-end.jpg`, `a-home.jpg`, `a-phone-room.jpg`.

### B · Daylight (soft cool daylight)
A blue-grey page `#dce2eb`, cool white cards `#eff2f7`, navy ink `#141a2b` (the logo's own night) and an indigo accent
`#3b3db8`. The screen and the rail are the logo's deep navy. The end card is a cool white card with the logo's gold
edge.
- Fits: the most "clean app" look; the logo's navy and gold read well on it.
- Risk: generic, and the least "cinema" of the three. The games' night art still sits on a light page.
- Shots: `b-room.jpg`, `b-dialog.jpg`, `b-hall.jpg`, `b-quiz-end.jpg`, `b-home.jpg`, `b-phone-room.jpg`.

### C · Balcony (gentle two-tone) — recommended
The talk around the film is daylight: warm grey-white panels `#f5f2ec` on `#e7e3db`, ink `#1c1a24` and a violet accent
`#4a3fb0`. The film's card, its rail, the games and the top bar sit in the logo's night: they take Night's tokens,
scoped to `.topbar` and `.theater`. That has three effects:
- The screen never jumps from paper to black.
- Every game, end card and cover keeps the night art it was drawn for. This removes the "doesn't fit many places"
  problem at its cause, instead of re-tinting each game for paper.
- The night-gold logo sits on its own night.
- Risk: the scoped night tokens need a check on every dialog that opens from inside `.theater` (game windows, the
  frame-join screen). The light half is plain enough that it should not date.
- Shots: `c-room.jpg`, `c-dialog.jpg`, `c-hall.jpg`, `c-quiz-end.jpg`, `c-home.jpg`, `c-phone-room.jpg`.

## 3. For the building session (after the pick)
- **Tokens:** replace the `:root[data-theme='matinee']` block in `styles.css` with the picked direction's token block.
- **Rules:**
  - Put the video's-place and end-card rules in `room.css`. They replace MATINEE2's `.theater` / `.player-wrap` block
    there, and keep its `:not(.shell-film)` scope (the extension hole).
  - Put the dim rules in `styles.css` next to THEME9's `.dialog-backdrop` line.
  - Remove the `--alc-*` block from `gallery.css`.
- **The end card's own ink** (`common.css`) is a fix for **every** theme, not only the light one: `.gr-card` sets its
  own `--text` / `--muted` / `--surface*`. Add an end-card screen to `scripts/harness/contrast/run.cjs`; it never
  covered the card, which is why #1 got through.
- **Game themes that carry their own Matinee rules** (`five-frames.css`, `garden.css` and others; `grep -rn matinee
  apps/web/src/games`) read the tokens:
  - With A or B, re-check them.
  - With C, drop them if the game shows in `.theater` (it gets Night's tokens there). Keep them for the free window.
- **Done when:**
  - `audit.cjs` with `SIZE=1920x1080 THEMES=matinee` shows 0 failures;
  - the contrast harness, including the new end-card page, passes;
  - `shots.cjs` with no CSS matches the picked direction's shots;
  - the first look (QA1) runs at 1366, 1920, tablet and phone;
  - a Test Lab check: `quiz.result` in Matinee reads the podium.
- **Mascot:** `--mascot` stays `matinee-maskot.svg` for all three. The theme's Glowbeam needs no change, since its
  light is warm on every palette.
