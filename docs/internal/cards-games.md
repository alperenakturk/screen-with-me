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

### GL6. Games: Esc still pops a table out, and small round-4 leftovers (local hand tests round 4, 30 Nov 2026; Game Studio)
- Why: GL4's Esc fix is not enough on live 0.9.97.262: with a Quiz table in the video's place, click an answer and
  press Esc (focus on the page body too) and the table jumps out into a free window; with ⚙️ Settings open over a
  table, Esc closes Settings AND pops the table out (shots `docs/internal/design/games/qa-30nov/r4-quiz-esc-pops-table-1920.jpg`,
  `r4-settings-esc-pops-table-1000.jpg`). Small: the Duel's "Duel of the day #N · Medium" label is hidden on a phone;
  Stub's speech bubble ("A tricky one!", "Everyone got it!") hides behind the question card's corner; "Sam (you)" is cut
  to "Sam (…" in the phone Quiz strip; the chess board moves up 8 px once after "Play vs bot" on a phone; at a 1000×680
  window the Quiz end card still shows the lobby's "2 players ready" line faintly. Parked from GL5: Four in a Row on a
  phone has big holes and bands; Sea Battle's placing panel at 1366 ends right under Ready, and its placing board at
  1000 px is 243 px.
- Done when: Esc never moves a table out of the video's place (only the ⧉ button does), Settings' Esc closes only
  Settings; the rest fixed; Test Lab hook for the Esc case; games sweep; first look.
- Tests: a games harness that presses Esc after an answer and with Settings open; owner's hand test gl4d.
- Owner's pick: none needed.

