# Draw & Guess scoring (card DG3)

Owner's friend, 23 Nov 2026: "a guesser often scores more than the drawer, so there is no reason to draw well." The
old rule paid the drawer the guessers' **average** × the share who guessed: the first, fast guesser always scored more
than the drawer, and a good drawing earned no more than an average guess.

## What skribbl.io does (public descriptions)

skribbl.io publishes no formula. Its help text and player write-ups agree on the shape:
- **Guessers** score by speed: the sooner the right guess, the more points; the first guessers get the most.
- **The drawer** scores for **every player who guesses** the word, more when they guess fast: a drawing that many
  players recognise quickly is the round's best score.
- The round ends early when everyone has guessed.

We keep our own numbers (round values, no random rounding) but adopt that shape.

## The rule (server: `packages/shared/src/games/scoring.ts`, applied in `apps/server/src/draw.ts`)

Round time `T` = 80 s; `share` = time left / `T` at the moment of the guess (1 at once, 0 at the last second).

| Who | Points |
|---|---|
| Guesser | `200 × (0.3 + 0.7 × share) × 0.8^(rank − 1) × tries`, at least 10. `tries`: the first two wrong guesses are free, then −10 % each, never below 0.5. (Unchanged.) |
| Drawer, per correct guess | `60 + 60 × share` (60 … 120). Wrong tries and the guesser's place do not lower it: it measures how readable the drawing was. |
| Drawer, all guessed | +80 when every possible guesser got it (everyone online but the drawer, plus those who guessed and left). |
| Nobody guessed | the drawer gets 0. |

The drawer's points are paid at the end of the round and shown on their own line in the results
("✏️ Robin +298", highlighted), above the guessers' chips.

## Example rounds (everyone guesses at the same moment)

| Players | Time left | Guessers | Drawer |
|---|---|---|---|
| 2 | 100 % | 200 | 200 |
| 2 | 50 % | 130 | 170 |
| 2 | 0 % | 60 | 140 |
| 4 | 100 % | 200 / 160 / 128 | 440 |
| 4 | 50 % | 130 / 104 / 83 | 350 |
| 4 | 0 % | 60 / 48 / 38 | 260 |
| 8 | 50 % | 130 / 104 / 83 / 67 / 53 / 43 / 34 | 710 |

The drawer always gets at least the best guess of the round, and from two guessers on clearly more. Over a whole game
everyone draws the same number of times, so guessing still matters: with 4 players a player guesses three rounds for
every one they draw (about 3 × 100 vs 350).

## Checks
- Unit: `packages/shared/src/games/scoring.test.ts` (the drawer beats every guess with 4 players at any speed; ≥ the
  guesser with 2; more guessers, more points).
- e2e: `scripts/e2e/draw.mjs` (4 players: the drawer's points are 3×60+80 … 3×120+80 and above the first guess).
- Harness: `scripts/harness/draw-layout/run.cjs` (the drawer's line shows whole at 1366, 1920 and a phone).
- Test Lab: `draw.scoring` prints this table's numbers in the table's chat; `draw.reveal8` previews 8 players' results.
