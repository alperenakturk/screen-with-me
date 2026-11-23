# Draw & Guess: word themes and target score (card DG4)

Owner, 23 Nov 2026: "like word-guessing party games, themes to pick; and set the score the game ends at."

## Themes
- The table opener (host) picks one theme in the lobby; **Mixed (all themes)** stays the default. 13 themes:
  Animals, Food & drink, Objects at home, Places, Transport, Nature, Jobs, Sports and games, Things, Movies & stories,
  Fairy tales, Actions, Kids (easy).
- Each theme has its **own English and Turkish list** (not translations of each other), 150+ words each: a 10-turn game
  rarely sees a word twice, and the server also keeps the last 90 offered words out.
- Our own lists. Rules for every word: common, easy to draw, known to everyone; lower case letters and single spaces,
  at most 3 words and 20 characters; no brands, film / series / character / person names ("Movies & stories" is only
  generic things: popcorn, ticket, robot, pirate…), nothing religious, political, gory or rude. `kids` may repeat easy
  words of other themes. `draw.test.ts` checks the counts, duplicates and the letters.
- A picked theme shows under the turn in the table's head (Mixed does not: it tells nobody anything) and above the drawer's three words.
- Several themes at once: not built (the card made it optional); an open question to the Planner.

## Target score
- **Game ends** (one drop-down, which also holds the old Rounds row): "After 1 / 2 / 3 rounds" (default 2, as before)
  or "First to 500 / 1000 / 1500 / 2000 points". With a target the turns go round until, **at the end of a turn**, someone has
  the target; the result card's line says "First to N points: game over!".
- Typical turn (DG3 numbers): a fast guesser ≈ 150–200, the drawer ≈ 120 per guesser + 80 when all guessed, so 500 is
  about 3 turns for two players and 2000 a long evening game.
- A safety stop: 40 turns (nobody guessing for ever); the card then says nobody reached N and the highest score wins.

## Remembered picks
The host's theme, rounds and ending are kept in this browser and set again when the same browser opens the next table.
