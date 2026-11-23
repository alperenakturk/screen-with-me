# Game cards (Game Studio and Game Studio 2)

Part of the card board (`CARDS.md`), split out on 15 Nov 2026 to keep each file small. Same rules as `CARDS.md`:
a finished card moves verbatim to `docs/internal/archive/cards-done.md`. Order (21 Nov 2026): one Game Studio session per game: GFIT1 (stage + Classics) first, then DG2, SB2, FW2, QZ5,
LH4 in parallel, each only in its own game's files (the stage and shared lobby CSS belong to GFIT1).

## In progress

### GN2. "Close my table and open the new game?" (owner, 23 Nov 2026; Game Studio)
- Why: picking another game while my own table is open left two tables or did nothing clear.
- What: when the opener of a table picks another table game in the games hall, an in-page dialog (UX7 style) asks
  "You have a {game} table open. Close it and open {new game}?" [Keep playing] [Close and open] (TR "Açık bir {oyun}
  masan var. Kapatıp {yeni oyun} açalım mı?" [Oynamaya devam] [Kapat ve aç]); "Close and open" closes the old table
  the way tables close today and opens the new one in the frame (frame owner, SLOT1); side games switch without asking.
- Done when: games harness (open Sea Battle, pick Quiz → dialog → Close and open → Quiz open, Sea Battle gone for the
  other client too); Test Lab hook `game.switch`; EN + TR; reference + changelog; live.
- State: PR #696 merged 23 Nov; waiting for the deploy + live e2e and the hand tests.

### QZ9. Quiz polish from QZ8's first look (Game Studio, 23 Nov 2026; Game Studio, after GN2)
- Why: four plainly broken details seen in QZ8's first look.
- What: the result card no longer lets the lobby show around its edges; the lose line depends on the margin ("So
  close. One more round?" only after a close loss); no empty space under the answers on a sideways tablet; the
  podium centred on a sideways tablet. One PR.
- Done when: shots at 1366, 1920, sideways / upright tablet and phone (EN + TR); Test Lab hook `quiz.result` (or the
  existing `quiz.toEnd`) shows the result card; first look; live.

## Ready

Every game card below shares these rules (owner, 21 Nov 2026): a table always opens in the video's place first (free
window only when the player picks it); in the video's place the game itself fills the space: the side column (players,
chat, menus) stays narrow and the board / play area is as large as it can be, centred and balanced when its shape
leaves room; check at 1366, 1920 and a phone. Each card: Test Lab hook, harness / e2e, first look, EN + TR.

### FF5. Five Frames: two layout leftovers (lane A first look, 22 Nov 2026; next Game Studio)
- Why: on a phone the "Daily word" picker is cut to "Dail…"; on a laptop the Five Frames free window sticks out ~20 px
  past the side panel toward the video (both already on main).
- Done when: games sweep at phone + 1366 shows both fixed; Test Lab hook `games.open.word`; first look.
