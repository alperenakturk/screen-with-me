# Game cards (Game Studio and Game Studio 2)

Part of the card board (`CARDS.md`), split out on 15 Nov 2026 to keep each file small. Same rules as `CARDS.md`:
a finished card moves verbatim to `docs/internal/archive/cards-done.md`. Order (21 Nov 2026): one Game Studio session per game: GFIT1 (stage + Classics) first, then DG2, SB2, FW2, QZ5,
LH4 in parallel, each only in its own game's files (the stage and shared lobby CSS belong to GFIT1).

## In progress

## Ready

### GW-BIG. Tables play only in the video's place and big mode (owner, 6 Dec 2026, GW-EVAL option 1; Game Studio, after DOCK2)
- Why: GW-EVAL (`design/games/framed-tables.md`): in a free frame three tables fall under 13 px on a laptop and cover
  the chat; beside a Short every table is at half size or less. The owner picked "only big".
- What: the five tables (Classics, Sea Battle, Draw & Guess, Quiz, Last Heart) open only in the video's place or ⤢ big
  mode on a computer / tablet; the table's 🪟 frame button and path go (stage.ts); opening a table in the Shorts view
  switches to the room view and opens it in the video's place; with DOCK2 the video keeps playing docked beside.
  Side games keep their windows; phones keep their layouts. Update the lab (`games.frame`, `games.place`), the
  game-proportions and games-sweep modes, the reference ("Frame owner", SLOT1).
- Done when: no table in a free frame or beside a Short at 1366 / 1920 / tablet; the games sweep green; Test Lab hook
  `games.bigOnly`; QA1 first look. Later polish (not in this card): head rows differ between tables, Quiz jokers'
  names, tablet touch sizes (Draw & Guess swatches, Last Heart raise buttons).

