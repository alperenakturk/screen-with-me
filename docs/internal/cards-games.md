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

### GL7. Sea Battle placing at small windows; how-to-play over a result (local hand tests round 6, 1 Dec 2026; Game Studio)
- Why: GL6 said Sea Battle placing at a 1000×680 window puts the board big on the left with the buttons beside it, but
  live it is still a ~194 px board with Shuffle / Turn / Ready under it (shot
  `docs/internal/design/games/qa-30nov/r6-sea-battle-placing-small-1000x680.jpg`; 1920 is fine). The first-time
  "how to play" carousel (Quiz, Sea Battle, Classics) opened over the Quiz result card at 1000×680 and hid it until
  Skip. On a phone the Games tab is blank for about a second before the hall draws; a profile window opened from Me
  stayed on top of a Quiz question that started meanwhile.
- Done when: placing at 1000×680 matches GL6's promise (check the live build, not only the sweep), the carousel never
  covers a result or a running question, the hall paints at once (a placeholder), a starting question closes or
  yields over profile windows; games sweep; first look.
- Tests: games sweep at win1000 with 2 seated players; owner's hand test gl6 step 4.
- Owner's pick: none needed.

