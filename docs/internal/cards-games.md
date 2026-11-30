# Game cards (Game Studio and Game Studio 2)

Part of the card board (`CARDS.md`), split out on 15 Nov 2026 to keep each file small. Same rules as `CARDS.md`:
a finished card moves verbatim to `docs/internal/archive/cards-done.md`. Order (21 Nov 2026): one Game Studio session per game: GFIT1 (stage + Classics) first, then DG2, SB2, FW2, QZ5,
LH4 in parallel, each only in its own game's files (the stage and shared lobby CSS belong to GFIT1).

## In progress

## Ready

Every game card below shares these rules (owner, 21 Nov 2026): a table always opens in the video's place first (free
window only when the player picks it); in the video's place the game itself fills the space: the side column (players,
chat, menus) stays narrow and the board / play area is as large as it can be, centred and balanced when its shape
leaves room; check at 1366, 1920 and a phone. Each card: Test Lab hook, harness / e2e, first look, EN + TR.

### FF5. Five Frames: two layout leftovers (lane A first look, 22 Nov 2026; next Game Studio)
- Why: on a phone the "Daily word" picker is cut to "Dail…"; on a laptop the Five Frames free window sticks out ~20 px
  past the side panel toward the video (both already on main).
- Done when: games sweep at phone + 1366 shows both fixed; Test Lab hook `games.open.word`; first look.

### GL5. Games: small-window and tablet leftovers (Game Studio GL4 + local hand tests, 30 Nov 2026; Game Studio)
- Why: found while fixing GL4 and in the local rounds, all on main: at a 1000×680 window with the side panel the Quiz
  lobby / podium and Five Frames scale under 13 px; at 768×1024 the Five Frames free window is tiny (~9 px text);
  Draw & Guess on a sideways tablet: small canvas with a band under it; phone Quiz lobby has ~250 px bands above and
  below the card; Five Frames on a phone shows its title twice and says "Günlük" in one place, "Günün kelimesi" in
  another; the Turkish Last Heart deck choice wraps lopsided; the Draw & Guess head is cut to "Hayvanlar · 500 p…" at
  1920; in a portrait-tablet emulation (820×1180, mouse) Snack Bar "Under the video" covers the side tabs and chat box
  and Classics opens as a whole-screen stage over "Join voice" (shot
  `docs/internal/design/games/qa-30nov/2026-11-30-r3-snackbar-tablet-portrait-covers-chat.jpg`; check whether a
  real touch iPad does the same before changing it). Open design call: the Duel uses the daily word, so a friend who
  plays it learns today's solo word (decide, note it in the game's design file). THEME10's first look adds: the games
  hall popover covers the chat on a tablet, and on a phone the hall's second row sits under the tab bar.
- Done when: games sweep at win1000, tabup768, a sideways tablet and a phone shows no text under 13 px and no big
  bands; one Turkish name for the daily word; Test Lab hooks named in the PR; first look.
- Tests: games sweep sizes; owner's hand tests room1t, qa25t on a real iPad.
- Owner's pick: none needed.
