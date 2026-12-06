# Framed tables: are table games worth keeping in a free frame? (card GW-EVAL, 6 Dec 2026)

The owner (6 Dec 2026): table games in a free frame look bad, above all on a laptop; Sea Battle is tiny in the Shorts
view and in other modes; a video makes sense in a frame, a focus game hardly does. Keep them for now; evaluate.

This report is the evaluation. No product code changed. Solo side games (Snack Bar, Window Garden, Five Frames) are
out of scope: they keep their windows.

## How the shots were taken

- Local build of `main` (0.9.97 series, 6 Dec 2026), `wrangler dev` with the lab flags, a direct video file playing in
  the room (Shorts: a stand-in YouTube Short, `fake-youtube.cjs`).
- Each table **in play**, not in its lobby: Classics = chess against Stub; Sea Battle = battle against Stub
  (`sea.bot`); Draw & Guess, Quiz, Last Heart = the Test Lab's 🤖 friend sits (`games.friend`), Start pressed.
- Modes: **place** (the video's place, the default), **big** (⤢: the side panel goes), **frame** (🪟 the free
  window, `games.frame frame`), **shorts** (the room in the Shorts view; a table there is always a window beside the
  Short, so its "frame" is the same picture).
- Sizes: laptop 1366 × 768, desktop 1920 × 1080, tablet 1180 × 820 (touch: no ⤢ big mode there, as designed).
- Numbers from the Test Lab's `games.fit` (scale, box, smallest text on screen; the owner's floor is 13 px).
- The script lives outside the repo (a one-off); the 29 shots committed are in `framed-tables-shots/` (every laptop
  shot, every Shorts shot at 1920, Sea Battle on the tablet, Last Heart's frame at 1920; JPEG, ≤ 1366 wide).
- First look (QA1): a fresh subagent saw only the 55 pictures and a neutral brief; its findings are merged below, and
  two of them (the Shorts window over the rail on a tablet, the frame over "Join in") were checked by hand.

## The numbers

Scale (1 = the table's own size) and smallest text in screen px. **Bold** = under the 13 px floor.

| Table | Size | Place | Big | Frame | Shorts |
|---|---|---|---|---|---|
| Classics (chess) | laptop | 1.00 · 13 | 1.12 · 14.6 | 1.00 · 13 (540 × 720) | **0.63 · 8.2** (343 × 457) |
| | desktop | 1.36 · 17.7 | 1.60 · 20.8 | 1.21 · 15.7 | **0.98 · 12.7** |
| | tablet | 1.00 · 13 | — | 1.00 · 13 | **0.53 · 6.9** |
| Sea Battle | laptop | 1.00 · 13 | 1.12 · 14.6 | 0.99 · **12.9** | **0.49 · 6.3** (381 × 274) |
| | desktop | 1.36 · 17.7 | 1.60 · 20.8 | 1.41 · 18.3 | **0.75 · 9.8** |
| | tablet | 1.00 · 13 | — | 1.00 · 13 | **0.45 · 5.8** |
| Draw & Guess | laptop | 1.00 · 13 | 1.12 · 14.6 | 0.93 · **12** | **0.45 · 5.8** (387 × 270) |
| | desktop | 1.36 · 17.7 | 1.60 · 20.8 | 1.40 · 18.2 | **0.68 · 8.9** |
| | tablet | 1.00 · 13 | — | 0.98 · **12.8** | **0.45 · 5.8** |
| Quiz | laptop | 1.00 · 13 | 1.12 · 14.6 | 1.00 · 13 | **0.56 · 7.3** |
| | desktop | 1.36 · 17.7 | 1.60 · 20.8 | 1.36 · 17.6 | **0.86 · 11.2** |
| | tablet | 1.00 · 13 | — | 1.00 · 13 | **0.47 · 6.1** |
| Last Heart | laptop | 1.00 · 13 | 1.12 · 14.6 | 0.93 · **10.2** | **0.45 · 4.9** (387 × 270) |
| | desktop | 1.36 · 17.7 | 1.60 · 20.8 | 1.40 · 15.4 | **0.68 · 7.5** |
| | tablet | 1.00 · 13 | — | 0.98 · **10.8** | **0.45 · 4.9** |

Reading it: the video's place and big mode never go under the floor; the frame does on a laptop and tablet for the
three wide tables; the Shorts view is under it for **every table at every size**, down to 4.9 px.

## Why the Shorts view is so small (cause, not a guess)

`stage.ts` `besideShorts()` puts a table's window in the strip right of the Short and its rail, and `floatZoom()`
lets it go below the table's own smallest size there (`MIN_ZOOM`, GW3) so it never covers the rail. At 1366 that strip
is ≈ 420 px; the tables' smallest sizes (`packages/shared/src/games/catalog.ts`) are 540–790 px wide. So the window
is forced to 45–63 % of the table's size. On a tablet (1180 wide) the strip is narrower still, and the window ends up
**over the Shorts rail** (Add / Feed / Loop / Games / Room view hidden: Sea Battle, Draw & Guess, Last Heart). A
table is a wide, dense layout; it cannot be legible in a ≈ 400 px column beside a vertical video. No tuning of the
zoom fixes that: the space is not there.

## What the frame costs on a laptop

- It always covers the room: the side panel (chat, queue, people; only "Say something" stays), and the frame's
  "The room is watching … Join in?" (cut on a laptop, the Join in button fully hidden at 1920 for Draw & Guess and
  Last Heart). Classics' tall 540 × 720 window also covers Invite / avatar / settings; Quiz's covers Add to queue.
- It gains nothing over the video's place: behind it is my own frame, which SLOT1 already emptied (my video was
  unloaded for the table). The room is the same size either way; the frame just leaves a dead, covered half.
- At 1920 the frame is fine to play in (scale 1.2–1.4), but it still covers the side panel and sits on the screen's
  right / bottom edge with its grip in the corner.
- The head row differs between modes (icons only in Classics' place head, full words in Last Heart's frame head,
  ≈ 20 px words at 1920); Quiz's jokers shrink to unlabeled ½ / ×2 / ↻ circles in the frame; Last Heart's frame
  leaves 200–250 px empty under Sam and the pot.

## Per game

### Classics (chess and the other boards)
- Place: comfortable everywhere (board ≈ 430 px laptop, 720 desktop, 425 tablet); the side column floats in empty
  space at 1920 and the laptop head is icons only. Big: best.
- Frame: the only table whose shape suits a tall window (a board + a strip); playable at every size, but at 1366 it
  covers the top bar and the side panel. Shorts: board ≈ 250 px, squares 25–30 px, text 8 px: too small, untappable
  on a tablet.
- Recommendation: **the video's place and big mode only.** Its frame is the least bad, but nothing it does needs a
  free window, and one rule for every table is simpler to explain.

### Sea Battle
- Place: good (enemy cells ≈ 40 px laptop, 65 px desktop). Big: best (the grey hover cell reads a little like a
  shot; a separate small item). Frame: large enough at 1920, at the floor on a laptop, covers the whole video on a
  tablet. Shorts: the worst of all, as the owner said: 381 × 274, cells ≈ 20 px, 6 px text; over the rail on a tablet.
- Recommendation: **the video's place and big mode only; never beside a Short.**

### Draw & Guess
- Place: good at 1920 (canvas ≈ 780 × 585), usable at 1366 (≈ 500 × 370); on a tablet the colour swatches are
  ≈ 24 px and the brush sizes spill to a third row (a touch-size fix, separate). Big: best (wide canvas, palette
  under it). Frame: 12 px text on a laptop, Join in hidden at 1920. Shorts: unusable for drawing (swatches 10–14 px).
- Recommendation: **the video's place and big mode only; never beside a Short.**

### Quiz
- Place: good; at 1920 the answer cards are tall with little in them. Big: best for reading. Frame: the answers
  become a clean list, but the jokers lose their names and the player column is mostly empty. Shorts: the least bad
  (readable at 1920), still 7–9 px and ≈ 28 px buttons on a laptop / tablet.
- Recommendation: **the video's place and big mode only.** (Quiz is the one table that could live in a narrow
  column later, if the owner ever wants a "Shorts quiz"; it would need its own narrow layout, not the scaled one.)

### Last Heart
- Place: good on computers; on a tablet the raise buttons are ≈ 28 px tall (a touch-size fix, separate). Big: best.
  Frame: the worst frame (10.2 px on a laptop, 10.8 on a tablet, empty lower left, Join in hidden at 1920). Shorts:
  unplayable (4.9 px, Fold / Call ≈ 14 px tall).
- Recommendation: **the video's place and big mode only; never beside a Short.**

## Recommendation (all five tables)

1. **Tables play only in the video's place and in ⤢ big mode; the 🪟 frame button goes from a table's head.** Side
   games keep their free windows. The frame was a way to "keep the room visible" while playing; the shots show it
   covers more of the room than the video's place does.
2. **With DOCK2 this loses nothing.** The one real reason to want a table in a window, "the video keeps playing
   while I play", is what DOCK2 gives the video's place and big mode (the video docked in the side panel's lower
   part, or a small window in big mode's corner, ≥ 200 × 200, in sync). The table stays big and the video stays on.
3. **The Shorts view: opening a table leaves the Shorts view for me** (my room goes back to the room view, the table
   takes the video's place; with DOCK2 the Short docks beside it like any video). Leaving the table returns me to the
   Shorts view where I was. Others keep their Shorts view. No table window beside a Short at any size.
4. Small items found on the way (not part of the decision, Game Studio can take them as one polish card): head row
   words / icons the same in every table; Quiz jokers named; tablet touch sizes (Draw & Guess swatches, Last Heart
   raise buttons: 44 px); Sea Battle's hover cell distinct from a shot.

If the owner picks this, the work is one Game Studio card (remove the table frame path in `stage.ts`, the Shorts
hand-off, the Test Lab's `games.frame` / `games.place` adjusted, `game-proportions` / `games-sweep` modes, reference
"Frame owner" / SLOT1 updated), best done **after DOCK2** lands so the docked video is there on day one.

## Options for the owner

1. **(Recommended)** Tables only in the video's place and big mode; no table frame; a table opened from the Shorts
   view leaves the Shorts view for me. With DOCK2 the video keeps playing beside the table.
2. Keep the frame for tables only on big screens (≥ 1600 px wide), remove it on laptops and tablets; Shorts as in 1.
   (More rules to explain, and the frame still covers the side panel at 1920.)
3. Keep every mode; only make the Shorts window use the free space and keep the frame off the chat. (The Shorts
   strip is ≈ 420 px at 1366: the tables still stay at about half size there.)
