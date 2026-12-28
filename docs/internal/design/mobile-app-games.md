# Table games in the phone and tablet app: design and plan (card APP4)

_24 Dec 2026. The owner, that night: bring our games into the app, "find different solutions for them", and earlier: "not the web in an app version … something integrated that works in an app". So these are the app's own screens with
touch, not the site's pages. The look is the approved one (`mobile-app.md` §9-§10). Lines marked **(my call)** are Claude's; he can change any of them. Open questions: §9._

## 1. What it is

Everything the site's tables do, on the same servers: a phone, a tablet and a browser sit at one table. Rules, messages, words, questions and the computer opponent come from `packages/shared/src/games/`; the server is unchanged.

**In:** Draw & Guess, Quiz, tic-tac-toe, Four in a Row, reversi, draughts, chess, backgammon, playing against Stub. Then Five Frames Duel and Sea Battle.
**Not in:** Last Heart (a betting-style card game can raise the store's age rating; the owner has not decided), Snack Bar and Window Garden (made for "beside the video on a computer").

## 2. Finding, starting, joining, watching, leaving

| Moment | What happens |
|---|---|
| Find | "Play" beside "Watch" in the room's **Add** sheet **(my call)**. One list: open tables first, then every game with its picture. The six boards stand there one by one; the site's "Classics, then a shelf" is one step more than a thumb needs |
| Start | A tap on a game opens its card: how it is played in three or four lines, then "Play with friends" and, for boards, "Play the computer" (Stub). No other question before the game |
| Hear of it | Everyone in the room gets a small ticket above the chat: "Sam opened chess · Sit down". It stays while the table is open and says what is going on: "Sam and Alex are playing · Watch" |
| Join | One tap. The server gives a free seat to whoever comes first; with both seats taken you watch, and "Sit down" appears when one gets free |
| Look away | **"Back to the room" does not give up a board game.** The table stays connected, the ticket above the chat says "Your turn" (with one tick of the phone), a tap goes back. Draw & Guess and Quiz run against the clock: there the same button asks first |
| Leave | "Leave the table" in the table's menu. In a running game it asks once and says what happens: "Your seat stays free for you until somebody sits down" |
| Lock the phone | The line closes; the seat is tied to this phone's id for the room, so coming back means sitting in the same place |
| End | A ticket with the result, Stub happy or sorry, "Play again" and "Change game" (the six boards change at the same table, nobody has to leave). Boards count wins beside the name |

One person, one table at a time. Four tables per room, as on the site.

## 3. The video, faces, voice and chat meanwhile

**The video either stays, whole and untouched, or it is gone. Never something in between.** YouTube allows nothing of ours over its player and no player under 200 x 200, so a game is never laid over it and the video is never made a
thumbnail.

| Window | Boards | Draw & Guess, Quiz, Five Frames Duel |
|---|---|---|
| Phone | The video stays above the board (his pick of 27 Dec 2026, card APP14) wherever every square stays at least 40 (chess, draughts, reversi: 38; backgammon: points of 24; Sea Battle: 26, aimed at through the glass): from about 360 x 780 on. On a smaller phone it rests; tic-tac-toe keeps it everywhere. One button in the top line gives the board the whole screen and brings the video back | The video rests: with the keyboard or the four answers there is no room for 200 points of it, and a film's sound against the clock helps nobody. The duel's seven rows and its keys take the whole height too |
| Tablet, foldable | It stays above or beside the board | Quiz and the duel: it stays where it fits. Draw & Guess: it rests, because the keyboard would take its place at every guess and YouTube would start again |

Rests = this phone takes YouTube's page away; the room plays on for the others and nobody waits for this phone. Back in the room the video is at the room's second. The choice of the button is remembered on the phone, for every game
and room. On a lying tablet "the whole screen" takes the chat beside the board along too: it becomes the row at the bottom and opens at the right edge, where the game makes room for it.

- **Voice goes on** untouched. **The light still means one thing: talking.** So whose turn it is is never shown with light or a gold ring; the player's plate turns cream and says "Your turn" / "Sam's turn".
- **Chat:** the bottom strip known from Shorts: the last message (a tap opens the chat as a sheet over the game), the microphone when voice comes. In Draw & Guess the guesses are the game's own and stay apart from the chat; what somebody I have blocked writes there is left out.
- **Reactions** to a move are the table's eight emojis, in one row under the board. The row gives way before the board does.

## 4. Touch: how each game works on glass

A finger covers what it touches and cannot hover. Three ideas, used everywhere, instead of the site's click:

1. **Press to see, slide to change, lift to play** (tic-tac-toe, Four in a Row, reversi, Sea Battle). Pressing shows the piece where it would land, and in reversi the discs that would turn. Sliding moves it, each new place ticks. Lifting plays; sliding off
   the board takes it back. Nobody plays a wrong square by touching a wrong square.
2. **Tap and tap, or drag** (chess, draughts, backgammon). A tap on a piece lights the places it can go; a tap there moves. Or drag it: the piece rises above the finger, 1.5 times as large, and the square under it is marked.
3. **A touch counts for the nearest place that means something.** Squares are 41 to 48 points on phones, but at any moment only a few can be used. Every usable place answers within 24 points of its middle (48 across), and between two the nearer one wins. That is how small
   squares keep the 48-point rule. Tested as a pure function (`touch/aim.ts`).

| Game | Phone solution |
|---|---|
| Draw & Guess, drawing | The paper is as wide as the phone. All 20 colours stay in view, three rows of seven under the thumb, so nothing opens and closes while the clock runs. Two fingers tap = undo (there is a button too). The bucket works on shapes, not pixels: `draw/fill.ts` finds the area and turns it into an outline |
| Draw & Guess, guessing | The keyboard is up from the start. Paper, word and field always fit above it; the guesses take what is left. "So close!" shakes the field once and ticks |
| Quiz | Four answers in the lower half, whole width, one thumb. The time is **a beam that shortens** with the seconds in figures beside it. Closest-guess questions have our own number keys, so the question never jumps behind a keyboard |
| Tic-tac-toe | A 3 x 3 board as wide as the phone allows, at most 420 |
| Four in a Row | The whole column is the target. The disc hangs over the column while you slide |
| Reversi | The preview turns the discs over half way; the count changes with it |
| Draughts, chess | You always sit at the bottom. In check the king's square says "check" in words. Promotion: four large pieces in a row above the board |
| Backgammon | On a phone held upright the board is **turned: two columns of twelve points, your home at the bottom right**, so a point is 30 high and half the board wide; the site's lying board would give 26 x 26 |
| Five Frames Duel | Our own letter keys (QWERTY, or the Turkish Q rows without q, w and x), no system keyboard, so nothing jumps and each key wears the best mark its letter has had. A key counts when the finger comes down, every finger for itself, so two quick thumbs lose no letter; the gap between two keys belongs to them. Marks: gold with a check, an amber ring with a dot, dark with a cross. One rival's newest row stands large beside their small board, two to five rivals stand narrow in a row. Who has found the word, has no tries left or only watches sees everybody's board side by side, the same picture as at the end |
| Sea Battle, placing | A ship follows the finger, a dashed outline shows where it lands (the nearest place the rules allow, never more than two squares away; over another ship the line says "Ships cannot touch each other"), a tap turns it. "Shuffle" lays out a new fleet, "Ready" waits for the others and can be taken back |
| Sea Battle, shooting | A phone shows one sea at a time: theirs while you shoot, yours while they do; the sea just shot at stays 0.9 s after a miss. A tablet shows theirs large and yours beside it; the one being shot at has a bright edge, the other steps back. **Pressing opens a glass** above the finger (beside it in the upper rows) with the square's name and the water around it; slide to another square, lift to fire, slide off the sea to take it back. The glass never leaves the game's part of the screen, so it never lies on the video. Marks by shape: a ring is a miss, a burst a hit, crosses on a dark hull a sunk ship, a dot a square that must be empty. With three to six people the names are buttons while you shoot: a tap chooses whose sea |

**Haptics** (one switch, off with the phone's own setting): a light tick on a new square, a firmer one when a piece lands, a double one when it becomes your turn, a win. On Android only through the view (`performAndroidHapticsAsync`), so
the app still asks for no vibrate permission.

**Colours never alone:** the sides differ in shape or mark too (X and O; discs with a ring or a star; light and dark pieces with an outline), marks in Quiz and Five Frames have a sign. **Reduce motion:** pieces appear instead of flying,
the beam jumps by seconds. **Screen readers:** every square is a button with its name and content ("c4, empty, you can play here"), moves are said ("Sam: knight to f6"), and the board games work with double taps alone.

## 5. Layout

One pure function, `src/games/table-layout.ts`, like the room's: window, safe edges, keyboard, text size and the kind of table go in, rectangles come out; the test runs it over thousands of windows. No screen does its own arithmetic.

| | Small phone 375 x 667 | Phone 390 x 844 | Tablet 820 x 1180 / 1180 x 820 |
|---|---|---|---|
| Top row | Back, the game's name, menu: 48 | 48 | 48 |
| Video | – | 200 to 219 high above the board, or – | above (upright) / right (lying) |
| Other player | plate 48 | 56; where the squares would get too small, both people share one row over the board | 64 |
| Board | 351 square (43 a square on 8 x 8) | 366 (45) | up to 640 (80) |
| You | plate 48 | 56 | 64 |
| Actions, strip | 52 | 52 + 52; without room for the strip a speech bubble in the top line (gold dot = something new) | chat panel beside the board when lying |

Rules it keeps: nothing touches the video; the video is absent or at least 200 x 200; buttons at least 48 (56 with large text); the board is a whole number of points a square; plates give way before the board, the strip before the plates. Under 480 of
height (a phone lying down) the board stands left and everything else in a column on its right.

## 6. Look

Night ground, cream words, gold for the one thing to do. **Every table is a tray lifted from the dark**, not a green felt and a brown board: squares in two violets, pieces in cream and in amber on ink, so the board belongs to this app and the pieces have 3:1 against both
squares. Two sides: **cream** (with a small star) and **amber** (with a ring), the two ends of the light. The last move is a cream outline on both of its squares; in backgammon a ring on the checkers that came and a dashed one where they left. Pieces are drawn by us (`react-native-svg`), because phones show chess letters as emoji.

## 7. Parts

| Part (`apps/mobile/src/games/`) | Job |
|---|---|
| `line.ts` | One connection to a table: `openSocket`, hello, keepalive, finds a dead line, comes back by itself, away and back |
| `clock.ts` | The table's clock against the phone's, seconds left |
| `match/`, `draw/`, `quiz/` … `store.ts` | The server's messages in, one readable state out; no React and no phone inside. Beside it the rules of touch for that game |
| `desk.ts` | The table I am at, held outside the screens, so going back to the room does not leave it; what the ticket above the chat says |
| `table-layout.ts`, `touch/aim.ts` | Places, and what a finger means |
| `hall.tsx`, `table-row.tsx`, `table-place.tsx` | All games; the row above the chat; the table's screen with the room's chat and video around it |
| `*.tsx` | Screens, made of the app's own pieces in `src/ui` |
| `texts/common.ts`, `<game>/words.ts` | Words, equal keys tested |

A table's id for this phone is the room's own id of the phone (`identity.ts`), so tables of two rooms cannot be compared, and the server keeps the seat after a restart.

**What the room gives:** the hall in a sheet (`room/sheets/games.tsx`), the row above the chat (`room-places.ts` says where), and the table's screen in place of its own. The table says where the video goes before anything is painted; at `null` YouTube's page is taken away. Somebody at the door is said at the table too: in the chat's row, or in the top line where that row has no place.

No page with fake people in the app (planned at first): the server is the site's, so the second player for a try is the site in a browser.

## 8. Steps and state

Each step is its own pull request with tests, pictures at three sizes and a fresh reviewer who sees only the pictures.

| Step | State |
|---|---|
| 1. This page, connection, clock, layout, aim, desk | done |
| 2. Match frame, tic-tac-toe, Four in a Row, Stub, result ticket, hall | done |
| 3. Draw & Guess | done |
| 4. Quiz (classic and tournament) | done |
| 5. Reversi, draughts, chess, backgammon | done |
| 6. The room shows the games: row above the chat, table, going back and forth | done; the hall opens from the row. The button that opens it while no table is open waits for the owner's answer (§9, first question) |
| 7. Haptics, and a try on a real phone | open: `feel.ts` waits for `expo-haptics` |
| 8. Five Frames Duel | done |
| 9. Sea Battle | done |

**Checked how:** unit tests for every store, rule of touch and rectangle; `test/games.check.ts` (`npm run room`) opens a table in a room, sits two phones at it and plays every game against a real local server; the screens themselves are played in a browser by two fake users (react-native-web, kept out of the
repository) and photographed. What only a real phone can show (haptics, smoothness of drawing, a wet thumb) stays on the owner's list.

## 9. Questions for the owner

**Answered on 27 Dec 2026:** games live in "Add" beside "Watch" (built); on a phone the video stays above a board, and whoever wants can give the board the whole screen (card APP14; Draw & Guess, Quiz and the duel rest it as
before, there is no room); night colours (built); Snack Bar and Window Garden come later, redrawn for a phone (APP23); Last Heart stays out. "Who sent this?" is not wanted. The questions as they were asked:

| Question | Recommendation |
|---|---|
| Where do games live in the room? | "Play" beside "Watch" in the Add sheet, and the ticket above the chat |
| Does the video rest or stay above the board on a phone? | Boards: it stays where it fits (waiting for the other's move is when one looks up at the film), and the menu puts it away. Draw & Guess and Quiz: it rests. He chose: it stays, with a button for the whole screen |
| Last Heart in the app? | Leave it out until the store's age rating is decided. Apple's table (developer.apple.com, "Age ratings values and definitions", read by the main session on 24 Dec 2026) puts frequent simulated gambling at 18+ and infrequent at 13+; Google Play's rule is not looked up yet |
| Snack Bar and Window Garden in the app? | Leave them out; they live beside a video on a computer |
| Boards in our night colours, or wood and felt like the site? | Night colours |

## 10. A wish for the server (nothing changed there)

The room only knows that somebody opened "classics", not which board. If the table told the room its board, the row above the chat could say "Sam opened chess" instead of naming the board games as a whole.
