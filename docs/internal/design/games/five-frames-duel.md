# Five Frames Duel (card FFDUEL)

A table game in the games hall: two players race to the same five-letter word, each on their own board, in the
language the table picks (English or Turkish). It is the solo Five Frames turned into a race with a friend.

## Rules (Game Studio's calls)

- **The word:** the table's first game is the **Duel's word of the day** ("Duel of the day #N"; until GL5 it was the
  solo game's word, see below). Every rematch is a **practice word**, picked at random by the server, never the day's
  word. Reason: the day's word should be shared once, and a rematch on the same word would be pointless.
- **Guesses:** the solo game's checks: five letters of the language, a word from the list, no repeat, seven tries.
  A refused word costs nothing.
- **Winning:** the **first to solve wins at once**; the other board stops. If one runs out of tries, the other plays
  on and wins by finding the word. If **both use all seven tries without the word, it is a draw**: both used the same
  number of tries, so "fewer guesses" can't decide it, and we keep it simple instead of inventing a score of marks.
- **Two winning guesses at the same moment:** the server handles one message at a time, so the one it gets first wins;
  the other player is told "too late, the game was already decided". Everyone sees the same winner.
- **Language:** either seated player picks EN / TR while waiting; a change asks both to press Ready again.
- **Seats:** the first two people sit; a reload or a dropped connection keeps the seat and the board (the browser id);
  someone else can take a seat only between games (a free seat, or one whose player left).

## Hidden information (the Sea Battle / Last Heart pattern)

The server (`apps/server/src/duel.ts`) holds the word and every guess. Until the game is over a player gets their own
words, and the other board only as marks (✓ right place, • in the word, × not in it); watchers get marks only. The word
and every word on both boards go to everyone once the game is over. The e2e (`scripts/e2e/duel.mjs`) checks every
message a player and a watcher got: none names the word or the other player's letters before the end.

## Look

The solo game's ticket look: my seven tickets on the left, the other player's marks in a small grid on the right (a
watcher sees both players' grids), the alphabetical letter tray under them while the game is on, Glowbeam and one
status line ("Find the word before Sam does!"). On a phone the other board becomes a strip under mine (one column per
guess, five squares down) so everything fits the screen. The result card (the one every table uses) shows the winner,
the word, and "Play again".

## Load

One message per guess (plus Ready / language), far under the per-connection limit (QUOTA1a, 20 a second).

## NG1 (0.9.97.103, owner's picks)

- **Own cover** in the games hall: two ticket boards with a gold "VS" between them.
- **Best of three** (lobby choice "Games: One game / Best of three"): game 1 is the day's word, games 2 and 3 practice
  words; the match ends at two wins or after three games (a draw game counts as played, so 1–1 after three is a tied
  match). The bar shows "Game 2 of 3 · Alex 1 – 0 Sam"; "Next game" between games; the result card names the match
  winner once it is over. Settings change only between matches.
- **Hard mode** (lobby choice, the same for both): every letter found so far must be used again; a ✓ stays in its
  place, a • appears somewhere, counted (two • E's need two E's). A guess that breaks it is refused with the letter
  (and place) and costs nothing, in English and Turkish. The tag and the result card say "Hard mode".
- Not taken: Glowbeam as the second player.

## FW2 (21 Nov 2026, owner's card)

- **Places:** a solver's "You are 2nd" is their place in the finishing order (`place` from the server), never the
  count of solvers (two players both read "2nd").
- **Time limit** picked in the lobby: none, 1, 2, 3 (default) or 5 minutes a game. The server's alarm ends the game:
  every board not done is out; the first to solve wins, nobody = a draw. A guess after the time is refused.
- **Points:** 7 for finding it on the first guess down to 1 on the seventh, +3 for the first finder; others 0. The bar
  shows the table's points; the places list at the end shows each game's points.
- **My board big:** in the video's place my tickets take the full height; one other player is a small 7 × 5 grid,
  three to six others a column of one-line strips (name, tries, a column of five squares per guess).

## The Duel's word of the day (GL5, 30 Nov 2026, Game Studio's call)

- **The question (GL5):** the Duel's first game used the solo game's word of the day, so a friend who played the Duel
  learned today's solo word (and one who had solved it alone won the Duel at the first guess).
- **Decision:** the Duel has **its own word of the day**: the same at every Duel table that day, language and level
  (so friends can still compare "Duel of the day #N"), walked from the level's playable words with its own shuffle
  (`duelAnswer`, `packages/shared/src/games/five-frames.ts`), and **never** a word the solo game plays today or tomorrow
  at any level (`soloWordsNear`). Practice words skip those words too. The tag says "Duel of the day #N" /
  "Günün düellosu #N", so the solo game's "Daily word" / "Günün kelimesi" stays the one name for the solo word.
- **Not taken:** practice words only (the first game would lose its "#N" that friends share); the solo word with a
  warning (spoils it anyway); hiding the Duel until the solo word is solved (a table is for friends who may not play solo).
- Tests: `five-frames.test.ts` "GL5: the Duel's word of the day" (60 days, both languages, every level).
