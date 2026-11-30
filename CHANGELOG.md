# Changelog

What changed for people using Seatlit, newest first. The website and the extension share one version number (shown
in the site's footer and on the extension page). Every version that went live after its tests passed is tagged in
this repository as `v<version>` (from 0.9.97.70 on).

Versions count in four parts before 1.0: the fourth part is a release, the third part moves for a bigger step.

## 0.9.97 — 3 to 8 November 2026

The step before 0.9.98: a door the host can open or close, private messages, two names in one browser told apart,
the Test Lab (fake friends, scenarios, network tricks, locked behind the owner's code), the terms of use and a privacy
policy rewritten for KVKK and GDPR, an uptime check, release tags and this changelog, four rounds of security fixes,
cameras that behave on phones, a lighter and faster site (only your language and only the page's styles are
downloaded), and many new games: the Classics table (tic-tac-toe, Four in a Row, Turkish dama, chess, backgammon,
Reversi) with Glowbeam as a referee and opponent, Sea Battle, a bigger quiz and Draw & Guess with topics, and the side
games' tip jar, cuttings and badges.

### 0.9.97.267 — 30 Nov

- When your cameras fill the video's place and anyone starts a video, the cameras move to their own window by
  themselves and the video plays. They go back only when you put them there again.
- The camera bar's buttons are bigger; the "Frame" / "Free window" and "Full screen" buttons show their name when you
  point at them (always in the frame on touch screens, with bigger targets).
- With two Seatlit extensions on in the same browser (an old one left on beside the new one), "Go to the film" no longer takes the room's own tab to the film: the room says to remove the old extension first.
- The extension never sends the room's own tab to the film: "Go to the film" always opens the film in a new tab.
- A saved room stays yours: if you are away for a while, the person who has been there longest only stands in for you
  (play, pause, room rules), and the room is yours again the moment you come back. One-time rooms work as before.

### 0.9.97.266 — 30 Nov

- Friends' messages in fullscreen keep Seatlit's font, also when a browser add-on's "in-window" fullscreen changes it.
- The "The film is over — rate it together?" offer closes as soon as the room moves on to another video, also for
  someone who closed the video for themselves.
- A video you start yourself with "Start now" plays for you at once, even after a table or the video was closed,
  instead of asking you "The room is watching … Join in?".
- SoundCloud: the chat no longer says that a friend jumped in the track when their player only caught up with the room.
- The room page loads a little less code at the start: the video feeds and the "Video ended" card load when needed.

### 0.9.97.265 — 30 Nov

- "Rate the film" no longer says "🎯 Spot on!" when the room's guesses tie 1–1: it says the room was split.
- The first-visit tips no longer come back after you close them (also in a second tab of the same room), and the
  "Invite" tip no longer covers "Join voice".
- A video file that can't play now says so on the player itself instead of in the chat column.
- A saved room shows 👑 on the home page only for its real host, not for a guest who looked after the room while the
  host was away; only the real host can rename or unsave it.
- Easier-to-read small text in the room: "Show room activity", names under the faces, counts and the chat's hint.
- Settings › Me names your avatar the same way in both of its lines.

### 0.9.97.264 — 30 Nov

- Pressing Esc no longer moves a game table out of the video's place, also after clicking an answer or while ⚙️ Settings is open over the table (Esc now closes only Settings). Only the table's own ▣ / 🪟 button moves it.
- Quiz: the end card no longer shows the lobby's "2 players ready" line behind it in a small window, "(you)" after your name stays readable in the phone's player strip, and Stub's speech bubble no longer hides behind the question card's corner.
- Five Frames Duel: on a phone, "Duel of the day #N · Medium" now shows under the score during the race.
- Classics on a phone: the chess board no longer jumps up after "Play vs bot"; Four in a Row keeps the players, the board and the buttons together without empty bands between them.
- Sea Battle: in a smaller browser window the board you place your ships on is much bigger, with the buttons beside it.

### 0.9.97.263 — 30 Nov

- In fullscreen, a friend's chat message now shows over the video even when a browser add-on gives its own "In-window" or "Windowed" fullscreen, with YouTube and with video files.
- Emoji reactions no longer fly over a game table in the video's place; they rise beside it, so they are never mistaken for a player's answer.
- Entering a saved room, the browser tab shows the room's own name straight away instead of a generated name first.

### 0.9.97.262 — 30 Nov

- Games: in a small browser window or on an upright tablet the games keep readable text: lobbies, Draw & Guess, Five Frames, Snack Bar and Window Garden lay out to fit instead of shrinking.
- Draw & Guess: a bigger canvas on a sideways tablet, the tools in a bar under it, and the whole theme in the header on big screens.
- Five Frames: on a laptop its window stays inside the side panel, the title shows once on phones, and the daily word has one Turkish name, "Günün kelimesi".
- Five Frames Duel: the first game of the day has its own word, so playing the Duel never tells you today's Five Frames word.
- Games hall: on a tablet it stays over the video instead of covering the chat, and on a phone both rows of tables show above the tab bar.
- Quiz and Last Heart: tidier lobbies on phones (no empty bands, the Turkish deck choice no longer wraps lopsided).

### 0.9.97.261 — 30 Nov

- When a long film ends (40 minutes or more, not YouTube), the host gets a calm "The film is over — rate it together?" card; one click starts the rating.
- "Rate the film" asks more fun questions: who liked the film most, who liked it least, who should pick the next film, and a word you type to describe the film.
- The results card now shows everyone's score, reveals whether the room guessed right about who liked it most and least, and shows the words as a small word cloud.
- Quiz: the end card reads clearly in every theme (Matinee's podium names and scores were dark on dark), and nothing of the lobby shows behind it.
- Quiz: in a small window the answers stand in one column instead of breaking a word in two.
- Games: pressing Esc while you play no longer pops the table out of the video's place.
- Five Frames: the keyboard no longer jumps when "Five letters, please" or "Not in the word list" appears, and the window never opens over the Join voice card.
- New light theme, Balcony, replaces Matinee (your saved pick moves over by itself): calm daylight panels around the film, while the top bar, the film's frame and the games stay in the logo's night.
- The tables' end card is readable in every theme: podium names and scores were dark on dark in the light theme.

### 0.9.97.260 — 30 Nov

- Quiz: on a big screen the three jokers sit right under the score box.
- Fewer empty areas in the games: on a phone the Classics game cards, Quiz's answers and Last Heart's table use the whole height; on a tablet Sea Battle's battle and Last Heart's buttons fill the side column; on a big screen Draw & Guess's tools sit under a bigger canvas and the Five Frames Duel's waiting card is larger.
- Last Heart: the "±" button says "Amount" where it has room, and a player's "Put in" line is no longer cut short.
- The game window's head keeps its button words in Turkish too when they fit.
- "X opened a table" now shows once in the chat, also while room activity is shown.

### 0.9.97.258 — 30 Nov

- A video file that can't be played now says why in its own words (a broken link or a format your browser can't play), instead of a YouTube-style message about the video's owner.
- "Alex closed the table" now appears beside the games button instead of over the Seatlit logo.
- Table cards in the chat read in one or two lines on a laptop; "The table closed" sits under the line.
- On very big screens (2560 px and up) the chat, its times and the room's activity grow with the screen.
- On an upright tablet a game in the video's place is taller, so the screen is not left half empty under it.

### 0.9.97.257 — 29 Nov

- Voice: when you are in a room from two tabs, two browsers or a reloaded tab, your own connections are never linked to each other, so you no longer hear your own microphone (clicks, keys) back in your headphones.

### 0.9.97.256 — 28 Nov

- Classics: on a computer or tablet the "Pick a game" cards are bigger, in two rows of three.
- Quiz: the score box ends after the last player, and on a computer the three jokers are big buttons under it, each with a short line on what it does.
- Quiz, Draw & Guess and the result cards: a long player list shows the top players, then "…" and your own row with your place, so the list never overflows.
- Sea Battle: while you place your ships on a computer or tablet, the right side is one tidy panel: a scoreboard with both names, a big Play vs bot button, the ship styles and Shuffle / Turn / Ready.
- Last Heart: on a big screen your buttons and special moves stand in the middle of the table's height, not at the top with an empty area under them.

### 0.9.97.254 — 28 Nov

- Classics boards (Reversi, Chess, Dama, Backgammon): in the side column your count sits under your name, so names are no longer cut ("Robin (yo…") and Backgammon's home / pips line no longer breaks into four squeezed lines.
- Draw & Guess: the guess box has an arrow send button, like the room chat, so its hint is no longer cut off.
- Five Frames: on an upright tablet the row numbers and the streak are no longer drawn below the readable size.
- On a small phone Five Frames' colour legend fits the screen again, and at the end of a Five Frames Duel the score is shown whole.

### 0.9.97.253 — 28 Nov

- Five Frames no longer shrinks and jumps while it opens: the tickets, the legend and the letter keys are in place from the first moment, even while the word list is still loading.
- Every table (Five Frames Duel, Sea Battle, Quiz, Draw & Guess, Last Heart, Classics) now appears in its final layout instead of an empty outline that rebuilt itself a moment later.
- Reloading the page with Snack Bar or Window Garden open no longer shows "playing in another tab" for a few seconds.

### 0.9.97.252 — 28 Nov

- Snack Bar in its small window: the busiest bar no longer runs a few pixels past the bottom in Turkish; the counter picture gives up a little height instead.
- Five Frames: from 30 November, Normal (the daily word) and Easy give only everyday words. Rarer words such as "edict" or "lütuf" now come only in Hard and Mixed, and they are still accepted as guesses. Past days keep their words.
- Quiz: games are now mostly medium questions, with about one in five easy and one in five hard (in a tournament over the whole game, finale included).
- Quiz: questions come in more different kinds: the same kind of question (population of, how high, who wrote, capital of, in which year …) never comes twice in a row (nor do near-repeats such as "when was … born" after "when was … founded"), and at most twice in a game of up to 20 questions; a tournament round and the finale ask a different kind each time.

### 0.9.97.251 — 27 Nov

- While the film plays in its own tab, your friends' cameras can float on top of every tab in a small window ("📷 Put faces on top"). It opens when you go to the film, or with the button in the room or on the film page, and closes by itself when the cameras go off.
- The room's tab now says where the cameras are while the film plays in its own tab ("📷 Cameras are on, in the floating window").
- "The film opens in a new tab. OK?" is asked only for the first film in each room; later films open at once.
- Clearer wording: "Tic-tac-toe" on the home page, "Show / Hide room activity" in the chat, "Queue" for the queue everywhere, and the Shorts feed always shows ♾.
- Turkish: "Oda olaylarını göster / gizle", the space key reads "Boşluk", the home intro speaks to everyone ("izleyin … görün"), and a shorter search placeholder that fits narrow laptops.
- Reloading the room page no longer fills the chat with "left / is now the host / joined" lines: your seat (and the host role) is kept for 10 seconds while the page comes back.

### 0.9.97.250 — 27 Nov

- The "Video ended" card now shows the next video's title with an "Up next:" label, so it is clear what "Play next" starts.

### 0.9.97.249 — 27 Nov

- Leaving and joining voice a few times in a row no longer leaves a friend's camera dark for up to 15 seconds.
- Quiz on a phone: the question and answers fill the screen, centred, and the players' strip under them is only as tall as its names.
- Game tables of Classics and Sea Battle let the server rest more between moves, so more games fit into a day on the free plan.
- Chat: a scrolled message no longer slides under the "Show / Hide activity" button (it covered message text on phones).
- Shorts view on a computer: Voice and Camera in the side rail no longer look switched on when you are not in voice.

### 0.9.97.248 — 27 Nov

- Draw & Guess on a computer: the canvas sits right under the word and the timer, level with the drawing tools, instead of floating with a gap above it.
- Five Frames Duel in the video's place: your board stands on the left at full height, and the score, the other players' marks, the status line and the letter keys sit together in the right column, centred, instead of leaving a big empty area above the keys.
- While a game is in the video's place (or big mode), the controls beside it stay open and no longer slide in and out when the mouse comes near the right edge, so typing on Five Frames' letter keys is calm again. Videos keep the controls you chose.
- Sea Battle in the video's place: the sea you aim at fills the height on the left, and the score, your own fleet and the status line sit together beside it, centred, instead of leaving an empty band under both seas.
- Backgammon in the video's place: the "checkers home · pips" line under each player wraps instead of being cut off.
- Rooms where people mostly just watch now let the server rest more, so more rooms fit into a day on the free plan.
- When a big group opens the same room link at the same moment, nobody is told the room is full any more: a few see "one moment…" and get in a couple of seconds later by themselves.
- When a working room connection drops, the card now says "Connection lost · Reconnecting…" instead of blaming your network or suggesting a DNS change.
- Queue: the ✕ that ends a running feed now looks like the Pause and Steer buttons beside it.
- The "This link is a web page" dialog keeps its three buttons on one row on a computer.
- Questions that remove or end something for good (remove someone, delete a message for everyone, close a table, stop saving the room, reset this browser) now have a red confirm button.
- On a phone, the "Remove from the room?" question now says where to lift the ban there (tap the faces → People → Removed).
- Settings → Room: the "one-time room" line is now a quiet helper line like the others.
- Session recap: on small phones (360 px) the recap controls fit the screen again (Pause and ✕ were cut off at the edges).
- Session recap on a phone held sideways: the tiny scene buttons give way to a clear "2 / 2" count.
- Search results: on narrow phones a video's length now always shows in full; a long channel name gets shortened instead.
- Turkish: the recap heading reads "Kısaca", star ratings use a decimal comma ("3,5 / 5"), and the profile line says "avatarın".
- The old way of watching a film page in the room's own tab is gone: the film always opens in its own tab now, and "🏠 Show room" brings your room back. An extension from before this change asks you to update it, with a link.
- The extension asks for one permission less: voice and cameras always run in your room's tab, never on the film page.
- The film's tab now opens behind a cover until your room is over it, so the film site no longer flashes up first.
- Safer film pages: a page that tries to hide the room's layer gets it back at once, and a page that jumps to another site by itself while it is still loading shows "This page took you to another site" instead of being followed.
- When you close the film's tab, your room's tab goes back to normal memory saving.
- A pause pressed right after you start the film on the film page is no longer lost.
- After you reload the room's tab, your film's tab still follows the room to the next film, and the host keeps the host's buttons on the film page.
- Themes: the controls beside the video take each theme's own night colour (warm brown on Matinee instead of a black strip), the games hall's "What's new" box follows the theme, and Ocean's home light is aqua.
- Illustrated themes: inside a room the scene turns into a soft glow behind the cards instead of showing cut-off pieces between them.
- Matinee: "Join in?" over the closed video is readable again, and dialogs dim the page in a warm tone; keyboard keys in the shortcuts card carry the theme's colour.
- Matinee: the "Video ended" and settings windows dim the page in the same warm tone as other dialogs.
- Themes: buttons with dark text now light up on hover instead of going darker, and the chat's send button matches your chat bubble.
- Moonlit Nights: red warnings are easier to read.

### 0.9.97.247 — 27 Nov

- The extension now works one way: "Go to the film" opens the film in a new tab beside your room, and the room (voice, cameras, chat, games) stays in its own tab. "🏠 Show room" on the film page takes you back to it.
- The experimental "film in a separate window" download is gone.

### 0.9.97.246 — 27 Nov

- Alternative extensions 1 and 2: "Go to the film" now asks first ("The film opens in a new tab / window. Your room stays here.") with Cancel and "Don't ask again in this room".
- The film's window / tab now shows the room's side panel with the queue too (chat, queue, people), without the games: those stay in the room's tab.
- On the film page, a short guide shows the first steps: "1 · Start the video" until the video is there, then "2 · Is this your film?" with "Pick video" right beside it, in case an ad or the wrong video was picked.

### 0.9.97.245 — 26 Nov

- Alternative extensions 1 and 2: the film's own window / tab now has the same room layer as the normal extension (chat, emoji reactions, people, the rail, "Show page", "Pick video"), with "🏠 Show room" in place of "Back to the room": it brings the room's window up and changes nothing.
- It is the same voice as in the room: joining, muting, deafening or leaving in either place shows in both at once, and closing the film keeps you in the room and in voice.
- People and the people count show people, not connections: the same person in the room and on the film counts once.

### 0.9.97.244 — 26 Nov

- Two experimental extensions to try on the extension page: "Alternative extension 1" opens the film in its own window beside the room, "Alternative extension 2" in its own tab next to the room. The room stays in its tab, so voice, cameras, chat and games are never interrupted, and play, pause and seek stay in sync both ways. The normal extension does not change.
- The old side panel test download is gone.

### 0.9.97.243 — 26 Nov

- Cameras now tile like Meet and Zoom: with three or more people every picture, yours included, is the same size, and a shorter last row sits in the middle (five people = three on top, two below). With two people your friend still fills the frame and you stay small in the corner.

### 0.9.97.239 — 25 Nov

- A film page on another site, without the extension, now shows one clear card: the site, one line and 🧩 Get the extension. On a phone, Firefox or Safari, where the extension can't be installed, the card says it needs a computer and offers a small "Open the site" link.
- "Watch in a window" (starting a film page together by hand) is gone: the link dialog now offers 🧩 Get the extension, Add anyway and Cancel, and the server no longer keeps "ready" ticks for film pages.
- The room's search box now shows where it searches, right at its left edge ("▶ YouTube ▾"). Open it to search Vimeo, radio stations or the web instead; pasting a link from any site works too. The pick lasts until you reload, then it's YouTube again. It works with the keyboard and screen readers.

### 0.9.97.238 — 25 Nov

- Turkish: the Shorts bar's way back reads "Odaya dön" (it was cut to "Oda görün…").
- The extension's fullscreen helper now runs only in the tab you watch with your room; every other page keeps the browser's own fullscreen untouched, and websites can no longer detect that Seatlit is installed.
- If a film page sends you to another site by itself right after it opens, the room view no longer follows it: you see "This page took you to another site · Back to the film" instead.

### 0.9.97.237 — 25 Nov

- The extension page's Download button has stronger contrast, and the Shorts feed button's label is easier to read when it's on.
- In the Shorts view the keyboard's Tab reaches the Shorts list, and the session recap's buttons are bigger on touch screens.
- The camera button on the video's side bar (and the phone's strip) now looks pressed while your camera is on.
- On a touch tablet the game table's top buttons are bigger (44 px), and Leave / End keep a short word so they can be told apart.
- Five Frames Duel's "Normal mode" choice no longer reads "Normal mo…" on an upright tablet.
- Window Garden's water line is no longer cut mid-word; the full line is in its tooltip (and the Turkish line has its verb back).
- Snack Bar, Window Garden and Five Frames no longer cover the chat's message box on a laptop or the Chat / Queue / People tabs and Join voice on a tablet: the game window fits in the space between them.
- Watch in a window: the "Loading the video…" note no longer shows (it covered "Show the film window" on phones), and your own presses read "You started it together" / "You paused everyone".
- Watch in a window: once you are ready, the remote says "You're ready" instead of asking you to press Ready again.
- On a phone in voice, the strip under the video now shows "🚪 Leave voice" (before, leaving was hidden in your face's menu).
- On a small phone the group photo's "get ready" no longer pushes the chat's message box under the bottom tabs.

### 0.9.97.236 — 25 Nov

- The group photo's captions (the Lantern night ribbon, the Scrapbook date, the Premiere ticket) now shrink to fit instead of being cut off, in English and Turkish.

### 0.9.97.235 — 25 Nov

- Snack Bar: with a wider system font the header's ? no longer slips under the counter picture; the game window grows to fit instead.

### 0.9.97.233 — 24 Nov

- Phone, Shorts: ↩ Room is now right in the bottom bar, so getting back to the room view is one tap; the ⋯ menu is shorter (no Games or Room view rows).
- Phone: the side chat panel in sideways fullscreen and the camera size buttons are gone; 💬 in sideways fullscreen opens the quick chat box.
- On a phone, a game now takes the whole screen: your video stops while you play (the others keep watching), and when you close the game the room asks "The room is watching … — join in?". Chat (💬) and voice (🎙) sit in the game's top bar.
- Phone cameras no longer show cut in half: the camera row stays put and shows up to three whole, bigger pictures, with a "+2" button for the rest. While you play, the cameras sit at the top of the game.
- On a phone with nothing playing, the cameras of the people in voice fill the video's place in big tiles; they step back into the row when a video or game starts.
- Five Frames on a phone: you can type with your phone's own keyboard too (tap the word), Turkish letters included; the on-screen letters still work.

### 0.9.97.232 — 23 Nov

- Draw & Guess: a right guess in the other language now counts too — type "kedi" when the word is "cat", or "cat" when it is "kedi".
- Draw & Guess: a long word's "_ _ _" hint stays on one line, so the drawing area keeps its size.
- Snack Bar's "new cinema" restart and a game's "reset what you learned" question now also open on "Cancel".

### 0.9.97.231 — 23 Nov

- Questions that can't be undone (delete a message for everyone, remove someone from the room, hand over the host role, clear the room's emoji, stop saving a room, reset this browser's data) now open on Cancel, and a held or repeated Enter no longer confirms them.

### 0.9.97.230 — 23 Nov

- With a game open, turning a camera on no longer fills the video's place with cameras: they open in their own window beside the game, and 🖼 still moves them in.
- A click on a camera no longer hides it at once: it opens that camera's own small menu (📌 pin, 🔇 mute for me, 🙈 hide for me), also reachable with the keyboard.
- Each camera now has one ⋮ button beside its name, so two cameras' buttons never sit on top of each other in the video's place.
- On a phone, a camera that went dark after switching to another app or pulling down the notification shade now comes back by itself when you return, like the voice already did.
- On the film page, the cameras' 🖼 now says plainly that cameras can go in the video's place only in the room view, instead of being missing.
- New name: the product changed from Sidelit to Seatlit. The address, your rooms, your settings and the extension stay
  the same; only the name changes (site, extension, home-screen app, store page, saved photos and files).
- Twitch live channels now pause and play together for everyone, also when someone uses Twitch's own pause button.
- A Twitch past broadcast that someone jumps in while it is paused now lands once, without a second jump.
- A Kick past broadcast or clip now says why it opens on Kick's own page: Kick lets other sites show only its live channels.
- When a game or the cameras leave the video's place and nothing is playing, the room's start screen (invite, search a video) comes back instead of an empty dark frame.
- On a phone, the back button now closes a question (such as "Close it and open …?" in the games) instead of leaving the room; every such question keeps its Cancel / Keep playing button.

### 0.9.97.229 — 23 Nov

- With the cameras in the video's place, the control column beside the video works again: its emoji, ⋯ and games windows open above the cameras instead of behind them.
- Quiz in Turkish: game, tech and film terms that read two ways now show their English name too, e.g. "Dört Taş (Connect 4)" and "Tarayıcı (scanner)"; two mistranslated answers are fixed.
- Five Frames accepts many more real Turkish words as guesses (about 1,500 more, such as "zübük", "küvöz", "reddi", "evden", "gelip") and a few new English ones ("vlogs", "merch"). The daily words don't change.
- Draw & Guess: the English and Turkish word lists now name the same things (about 2,600 words, 185+ per theme), so friends playing in different languages get matching words.
- Volume sliders now look empty at 0 % and full at 100 %: the coloured fill always ends at the knob.
- "What are we watching?" no longer has a Podcasts tile, and search results no longer have a 🎧 Podcasts button. Episodes already in a queue still play.

### 0.9.97.228 — 23 Nov

- Pressing keys at random during a game no longer takes you out of it: "Leave table" and "Close table" now ask with "Cancel" selected, so a stray Enter or a held key keeps you playing.

### 0.9.97.227 — 23 Nov

- After leaving and joining voice again very quickly, a friend's camera that got stuck connecting now comes back within a few seconds instead of about 15.

### 0.9.97.226 — 23 Nov

- Turkish: the question when you switch games now reads "… masası açalım mı?" (open a … table).

### 0.9.97.225 — 23 Nov

- The "sound is off" button now says "Click for sound" on a computer with a mouse and "Tap for sound" on a touch
  screen.
- Turning your camera on while a video or a game is in the video's place no longer takes it over: the cameras open in their own window beside the video, and your video keeps playing. In an empty room they still fill the video's place, and the 🖼 button still puts them there by hand.
- Draw & Guess: pick a word theme in the lobby (13 themes, including a new easy "Kids" one), each with 150+ words in English and in Turkish; the theme shows in the table's head and when you choose your word.
- Draw & Guess: choose how the game ends: after the rounds as before, or "first to 500 / 1000 / 1500 / 2000 points"; the result card says how it ended.
- Draw & Guess: the table's opener's picks (theme, rounds, how it ends) are remembered for their next table.

### 0.9.97.224 — 23 Nov

- Quiz's end card: a big loss no longer says "So close"; the line now fits the score.
- The end card of Quiz and Draw & Guess covers the lobby behind it, so it no longer looks like two screens on top of each other.
- With two players, the podium now stands in the middle.
- Quiz on a sideways tablet: the answers get more width and fill the card, with no empty space under them.

### 0.9.97.223 — 23 Nov

- A video the browser won't start with sound no longer stops you behind a "Start watching" card: it plays muted, in
  step with the room, and a small "🔊 Tap for sound" button over the video turns the sound on with one tap.
- Any click or key in the room now counts: joining, a button, a chat line or a key brings the sound back, so there is
  nothing extra to press.
- The card only shows for a browser that refuses to start the video even muted.
- Picking another game in the games hall while your own table is open now asks first: "Close it and open …?" Keep playing changes nothing; Close and open ends your table for everyone and opens the new game.

### 0.9.97.222 — 23 Nov

- Camera video never drops below 480×360 now, even in a big call or on a weak connection — it lowers smoothness instead of getting blocky.
- A friend on a very weak connection freezes on their last frame for you instead of turning into a tiny blurry picture.
- A small "📶 Your connection is weak" note shows on your own camera when your link struggles, and "📶 weak connection" on a friend's camera when theirs does.

### 0.9.97.221 — 23 Nov

- Quiz on a computer or tablet: the longest questions and answers now fit the card at a readable size, instead of the whole game shrinking.
- Quiz: Stub's little comment now sits in the card's top corner, so it never covers a player or the result card's buttons.
- Quiz and Draw & Guess: players with the same score share a step on the podium.
- Quiz: a tie now says "It's a tie! Play again to settle it."
- The game window's title no longer cuts who started the table: it shortens to their name, or the buttons switch to icons.

### 0.9.97.220 — 23 Nov

- "Watch in a window" now opens the film window even when you click it right away on a slow connection.

### 0.9.97.219 — 23 Nov

- Putting the cameras in the video's place now stops the video for you only; everyone else keeps watching, and "Join in" brings you back in sync.
- When the cameras leave the video's place, their window no longer covers the "Join in" button.

### 0.9.97.218 — 23 Nov

- The video's place is now yours: a game, a stream you watch (and soon the camera stage) opens there and your video stops on your screen only, while your friends keep watching. When you leave it, “The room is watching … Join in?” brings you back in sync with one click.
- “Close the video” (⋯ in the rail) stops the video on your screen only; Join in brings it back.
- Streams you watch open in the video's place first; “Pop out” puts them in a window you can drag anywhere.
- A table in the video's place has a “Bigger” button: the side panel steps aside and the game grows, the chat stays in the rail.
- Opening a table no longer pauses the video for everyone.

### 0.9.97.217 — 23 Nov

- Quiz on a small phone: the longest questions and answers now fit at full size, with readable text, full-size answer buttons and the players still in sight.
- Sea Battle no longer shows an empty little button in its bar while the table is still loading.

### 0.9.97.216 — 23 Nov

- On a slow computer, a video that plays choppily at first is no longer restarted from the beginning after a few
  seconds; it keeps its place and catches up with the room.
- If the room turns down one of your play, pause or seek actions because you sent too many at once, your video now
  goes back in step with everyone instead of staying behind.
- Jumping to another moment right after pressing play or pause now always reaches everyone; before, the room's
  answer to the play could pull you back to where you were.

### 0.9.97.215 — 23 Nov

- Cameras are sharper when only a few people are in voice: with two people your friend sees you at 640×480 instead of 320×240, stepping down automatically as more people or cameras join, and for a friend whose connection struggles.
- Leaving voice and joining again quickly no longer leaves a friend's camera and voice missing: the connection is rebuilt within a second or two.

### 0.9.97.214 — 23 Nov

- People now shows plainly who is on the film page (🎬 Film page) and who is in the room (🏠 In the room) while someone watches a film on its own site, and the faces at the top get a small 🎬. The film card's "Still watching the film" line now names them too.
- Group photo at the end of the session recap: after the poster, everyone gets 10 seconds to pick a design for their own copy (Premiere, Lantern night or Scrapbook) and how they appear (📷 Camera, 🙂 Avatar or 🚫 Not me), then a 3 · 2 · 1 for the whole room and a soft click.
- Save your copy as a 1920 × 1080 picture, redraw the same moment in another design, or take one more (up to 3). Each browser makes its own copy; nothing is uploaded.

### 0.9.97.213 — 23 Nov

- A video link pasted the moment a room opens is no longer lost: it plays as soon as the room's live connection is up.
- Quiz: currency questions no longer give their answer away. "What is the currency of Rwanda?" now offers four units (Franc · Cedi · Dirham · Pound) instead of one name that repeats the country, and the currency questions taken out for this are back.
- Quiz: chemical symbol questions offer wrong elements that start like the symbol too (C: Carbon · Chlorine · Cobalt · Copper); the few where only one element could fit, and official-language questions whose answer repeats the country's name, are no longer asked.

### 0.9.97.212 — 23 Nov

- The site now asks you to update the extension only when this version of Sidelit really needs a newer one, and a Web Store install is told that Chrome updates it by itself.
- Film page: when a film site has moved to a new address and sends you on to it, the room view now follows the film there instead of closing or asking you to "Go to the film" again and again.
- Film page: an extension too old to follow a moved film now says plainly that it needs an update.
- Shorts switch faster on a computer: the next Short is already prepared in the background while the current one
  plays, so moving to it skips one of YouTube's loading steps (about a third faster when alone in our tests).
- Alone in a room, a Short now starts the moment its video is ready instead of sometimes waiting a little longer.
- A YouTube video you add starts loading YouTube's player a moment sooner.

### 0.9.97.211 — 23 Nov

- Cameras now work like a video call, in three ways: in the video's place (your friends big, you small in the corner), full screen, or in a small window you can move. When cameras come on and nothing is playing, they take the video's place by themselves.
- The camera bar shows only four buttons: your camera, put the cameras in the video's place or take them out, full screen, and ⋯ for everything else (one row or a grid, minimize, back to the default place, show me big, pop out).
- Click someone's camera to hide it for you; the 👁 button or a click on their face brings it back. Pin stays on each camera.
- Switching to another tab during a call now shows every camera in the small window that stays on top, not just one.
- Your camera stays on when you go to the film page and back, or reopen the room, like a normal call.
- Fixed: a friend's camera window could grow, shrink or move by itself when the mouse passed near its edges.
- Fixed: a thin dark line could show inside a camera while the window was moved.
- Film page: when an ad (a banner video) shows in the film's place, a small "Not the film?" card over the film now offers 🎯 Pick video and 👁 Show page right there, for the first seconds of every film.
- The session recap now reaches everyone in the room when the host shows it, also people on the film page who were looking at the page itself ("Show the page"), people who join during it and computers whose clock is off.
- Only the host shows the recap of the current session, to everyone at once. Everyone else's ✨ button now reads "🙋 Ask the host"; earlier recaps in your Profile still replay just for you.
- A recap show no longer stays on screen forever when the host is gone: it closes for everyone a minute after its last scene.
- A game open over the video steps aside while the recap plays, and comes back after it.

### 0.9.97.210 — 23 Nov

- Draw & Guess: drawing well now pays. The drawer scores for every player who guesses the word (more for fast
  guesses) plus a bonus when everyone gets it, so a good drawing is the best round you can have. The results show the
  drawer's points on a line of their own, and "How to play" explains the new scoring.
- In a room where a video is already loaded or queued, the cursor no longer jumps into the search box when you join, so Space, the arrow keys and T work right away. An empty room still opens with the search box ready.
- When the search box has the cursor and someone starts a video, the cursor leaves the empty box so the keyboard shortcuts work without a click.

### 0.9.97.209 — 23 Nov

- On a computer, the video's box now takes the shape of the video: a 4:3 or upright video gets a narrower box, centred,
  with no bars beside it (also in cinema mode). Widescreen videos look as before.
- "Start watching" now says plainly why it is there: "Your browser didn't let the video start by itself."

### 0.9.97.208 — 22 Nov

- Removing someone from the room now asks in Sidelit's own window, which names the person and says what happens
  (Enter removes, Esc keeps them), instead of the browser's plain "… says:" box. The other questions and notices
  (unsaving a room, a picture that can't be sent, copying the invite link by hand) use the same window.
- Your own camera is no longer shown as a mirror image: you see yourself exactly as your friends see you, with the
  front or the rear camera.
- Last Heart: a new game right after one that ended on its first hand deals cards again (they were missing, and the last game's cards showed).
- Last Heart: the part of a bet nobody could match goes back to its owner instead of reading as a split pot; a shield now pays when you lose such a hand.
- Last Heart: the winner stays the winner when someone new sits down after the game, and the end podium lists only who played.
- Last Heart: a big blind all-in for less still leaves the full big blind to call, and a short all-in no longer lets players who already acted raise again.
- Last Heart: a disqualify refused for too few players says why.
- Quiz: a number question's result is now a small table: the right answer big on top, then each player's guess, how far off it was and the points, closest first.

### 0.9.97.207 — 22 Nov

- Classics: playing alone, one "Play vs bot" button seats the bot; the Easy / Medium choice is gone.
- Five Frames: from 25 November the word of the day no longer picks obscure or odd words (bare past forms, abbreviations, archaic or crude words); earlier days keep their words, and those words can still be typed as guesses.
- Window Garden: the pot's card now shows, in plain words, when the next stage comes, when the plant blooms and how long its water lasts (a dry plant grows 4× slower), with a growth bar and a water bar.
- Window Garden: the how-to-play page and the Water button explain what watering does.
- Videos narrower than the player (such as a 4:3 Vimeo video) now have dark side bars instead of white ones, in every
  player that comes from another site (Vimeo, SoundCloud, Twitch, TikTok).
- A TikTok video that is slow to start no longer asks you to press "Start watching".
- Quiz: a new Psychology topic with about 200 questions in English and Turkish: famous studies, the brain, sleep, memory, learning, personality and everyday effects.
- Quiz: about 770 questions nobody could know, silly ones, near-duplicates and over-used kinds (city, river and mountain lists) no longer come up; hard questions stay.
- Sea Battle: two new ship themes, Vikings and Snack boats.
- Sea Battle: playing alone, one "Play vs bot" button seats the bot; the Easy / Medium choice is gone.
- Every room now opens with YouTube search ready: the search source you pick (⠿) is no longer remembered, and on a computer the search box is ready to type in. On a phone no keyboard pops up.
- Settings → About has "Reset this browser's Sidelit data": after a confirm it deletes everything Sidelit keeps in this browser (name, avatar, saved rooms, settings, game progress, and the extension's copy), then reloads fresh.

### 0.9.97.206 — 22 Nov

- Five Frames: three new categories, Body, Clothes and Plants, in English and Turkish.
- Five Frames: a few hundred more everyday English words count as guesses.
- Quiz: hundreds of new questions about capitals, cities, currencies, official languages, populations, country sizes, chemical elements, mountains and rivers, in English and Turkish, built from Wikidata's open facts and checked by hand.
- Vimeo videos start like YouTube ones: a video that is slow to begin no longer shows "Your browser blocked autoplay"
  with "Loading the video…" over it; the prompt now shows only when the browser really refuses to play.
- One click on "Start watching" now clears the prompt for good, and pressing play in Vimeo's own bar takes it away too.

### 0.9.97.205 — 22 Nov

- Quiz: every question is worth the same points, whatever its level; questions no longer show difficulty stars (you still pick a level in the lobby).
- Quiz: in number questions only the closest guess scores (200). Equally close guesses are ranked by who answered first: 200, 150, 100, then 50 each.
- Quiz: questions are mixed better, so you no longer get "what year …" right after "what year …", and easy questions don't all come first. New "where is …", "how does … work", "what is …" and "which one …" questions in English and Turkish.
- Quiz tournament: the host picks how the winner is decided, by points (the default) or by trophies (most rounds won).

### 0.9.97.204 — 22 Nov

- Tic-tac-toe and Four in a Row on an upright tablet: "Easy / Medium" for playing against Stub are no longer hidden
  under the empty player's card.
- Tic-tac-toe and Four in a Row on a phone: the game uses the whole Games tab, so its buttons are big enough to tap.
- Snack Bar, Window Garden and Five Frames on a computer: the window now sits in the chat's area under the Chat /
  Queue / People tabs, so they stay in reach, and leaves more of the chat in view on big screens.
- Five Frames on a phone: the word picker reads "Daily" instead of a cut-off "Dail…".
- Games in the video's place: the header keeps the game's name while "Video paused" shows beside it, and no note floats
  over the room on a tablet.
- Draw & Guess: Ctrl+Z / Ctrl+Y in the chat box undo your typing again instead of your drawing.
- Quiz on a small phone: the "at least 2 players" line no longer sits on the card's bottom edge.

### 0.9.97.203 — 22 Nov

- On an upright tablet, four or more cameras sit in a near-square grid instead of one tall column over the search bar.
- On a slow connection, a tab you pick (Queue, People) right as you enter a room stays open instead of jumping back to Chat.

### 0.9.97.202 — 22 Nov

- The TR / EN language buttons at the top are a little taller, so they are easier to hit.
- On a phone, an empty room's chat no longer shows a "Hide activity" button with nothing to hide.

### 0.9.97.201 — 22 Nov

- Watch in a window: when the room moves on to another film page, "Open the film" opens that film in a window of its own instead of bringing back the old one.
- No extension? A film page link can now be watched in a window: "🪟 Watch in a window" opens the film beside the room, and everyone starts together by hand with ✅ Ready, ▶ Start together (a shared 3-2-1) and ⏸ Pause everyone (with "we're at 1:02:15").
- On Chrome and Edge, a small 📌 floating remote stays on top of the film window with the same buttons.
- The privacy policy says what "Watch in a window" keeps: who pressed ✅ Ready, until another video comes on.
- When you delete your own chat message, the line now says "You deleted a message".
- The room-name box in Settings shows a plain example ("e.g. Friday film club") instead of the room's own name, so it no longer looks as if the name were already set.
- Pages no longer log a browser warning about an unknown permission setting.

### 0.9.97.200 — 22 Nov

- The camera window is now almost all camera: the pictures fill it edge to edge (a thin frame, the title strip shows
  over the pictures only while the pointer is on the window), with 1 to 6 cameras.
- After you resize the camera window it fits itself to the cameras, so no empty background is left; pulling a side
  keeps its shape, a corner gives any shape.
- Each camera has its own 📌 (show it big, for you only) and 🙈 (hide yourself, or hide that camera for you) when you
  point at it; "👁" brings hidden cameras, yourself included, back.
- New ▭ button: all cameras in one small row, to keep more of the film in view; ⊞ goes back.
- Keyboard shortcuts work without clicking first: Space plays or pauses the video everywhere (room view, fullscreen, the Shorts view, with a side game or the chat open), ← / → move it 5 s, ↑ / ↓ change the Short and T opens cinema mode, also right after a click on a YouTube video.
- An open game gets the keys it uses straight away, with no click on it: type into Five Frames and the Duel wherever the focus is, turn a Sea Battle ship with R, page the "How to play" cards with the arrows. Space and the arrows stay the video's.
- Shorts scroll like Reels on a computer: one turn of the mouse wheel or one trackpad flick moves to the next Short, also with the pointer on the video, and everyone in the room moves with you.
- Moving between Shorts slides: the old one goes up while the new one comes in from below (back slides the other way; off when your system asks for less motion).
- Web radio: press 📻 Radio on the search results, pick a station, and everyone listens to it live together.
- Radio stations in the queue now show where their stream comes from.
- On a computer the room now ends a small empty band above the bottom of the window, so the video looks centred (most visible on larger screens).
- A video starts faster: alone it starts the moment it has loaded, right from 0:00, and the "3-2-1" with friends is now used to load the video, so everyone starts together without a pause.
- No more silent black screen while a video loads: "⏳ Loading the video…" shows beside the player, and a video that does not start is tried again by itself before you are asked to reload.

### 0.9.97.199 — 22 Nov

- The Neon theme is new: a city at night with hot magenta and electric cyan lights and a skyline along the bottom of the page (no skyline on a phone), lit card edges in the room, and Stub's headphones now sit properly on his head.
- HLS stream links (.m3u8) play right on the site, in sync, in every browser.
- Twitch: past broadcasts play in sync, clips start together for everyone, and live channels open for everyone.
- Kick live channels open for everyone too, right on the site.

### 0.9.97.198 — 22 Nov

- Audio file links (.mp3, .m4a, .flac, .wav, .opus …) now play right on the site, with a music card in place of the picture: no extension needed.
- SoundCloud track links play right on the site in SoundCloud's own player, in sync for everyone.

### 0.9.97.195 — 21 Nov

- Quiz in the video's place now fills it: the question and its answers grow with the space, and the players stand in a narrow column beside them.
- Quiz: the topic stays on one line, used jokers are easier to read, and a tournament's 🏆 round wins are bigger.
- Five Frames: the colour legend reads a little bigger in its window on a tablet.

### 0.9.97.194 — 21 Nov

- The Together card is cleaner: no title and no voice counter, Leave and Share are icons (their names show on hover),
  and everything fits in one row.
- A new 🔊 sound settings button holds push-to-talk and its key, the talk window, how loud your friends' voices play,
  and the microphone, camera and speaker choice.

### 0.9.97.193 — 21 Nov

- Last Heart has a new round table: in the video's place the game fills the whole space, the rivals sit along the top of a dark wine table with their bets in front of them, the five shared cards are far bigger, and the buttons sit in a narrow column beside it.

### 0.9.97.192 — 21 Nov

- Push-to-talk works with any key you choose: press the key button next to "Push to talk" and then the key you want.
  The room's own shortcuts and key combinations are refused, and Esc cancels.
- The chosen key also works on the film page with the browser extension.
- A new "🪟 Talk window" keeps a small hold-to-talk button on top of your other tabs and windows, so you can talk to
  your friends while another tab is in front (Chrome, Edge, Brave and Opera on a computer).

### 0.9.97.191 — 21 Nov

- Last Heart: a special move made out of turn no longer restarts the clock of the player whose turn it is.
- Last Heart: the hand's result says how much the winner took from the middle, and every seat shows its change in life (+4, −12).
- Last Heart: only the winning cards glow gold at the showdown; a losing hand gets a quiet outline.
- Last Heart: the table's feed shows each new street with its cards, repeated moves, and what a time-out did.
- Last Heart: dragging the raise slider is no longer interrupted when another player moves; life bars and the pot now ease to their new level.
- Last Heart: card ranks stay readable on small cards (phones), and the result is said once instead of twice.
- Last Heart: cards are dealt from the middle of the table, life flies into the flask with every bet, and the pot flies to the winner at the showdown (all of it off under "reduce motion").
- Last Heart: new sounds for the deal, a bet, a fold, a new street and every special move.
- New on the film page: the host can press ⭐ Rate the film. Everyone answers a few quick questions (half stars, who liked it most and least, would you watch it again, one word for it), then sees the results together, ready to talk about why in the chat.
- The session recap now plays on a theatre marquee sign: chasing lights round a gold frame and each moment of the night lettered on the board, starting with "Now showing: our movie night". The lights stay still if you prefer less motion.
- The recap's music is softer, slower and warmer, with a gentle piano note on each chord.
- Sea Battle: ships are drawn now. Pick your fleet's look while placing: Navy, Pirates or Bath toys (a rubber duck
  included); your pick is remembered.

### 0.9.97.190 — 21 Nov

- Voice now takes up to 8 people and 6 cameras at once (it was 6 and 4).
- When a room goes past 4 cameras or 6 people in voice, the chat says once that slow connections may stutter, and
  what we recommend.

### 0.9.97.189 — 21 Nov

- Five Frames: pick how hard the words are: Easy, Medium (the usual), Hard or Mixed. It works for the word of the day, the categories and the Duel; each level has its own word of the day, and odd or rare words now come only in Hard and Mixed.
- Five Frames: more cities in the "Cities" category (Amman, Busan, Haifa, Ibiza and more).
- Five Frames: the "?" now says which words count: no names of people or places, abbreviations, slang or rude words, and answers are never plurals.

### 0.9.97.188 — 21 Nov

- The camera window starts as one framed window for everyone again (the free layout is still one press away).
- The camera window resizes from any edge or corner, and free camera tiles do too while keeping the camera's shape.
- Cameras sit in a real grid: every tile the same size, rows that never hold more cameras lower down (5 = 3 + 2), and
  the layout that gives each face the biggest picture for the window's shape.
- Draw & Guess: the results after each drawing no longer shrink the game to a corner of the screen; the word and
  everyone's points now fit on the canvas, with up to eight players.
- Draw & Guess: a much bigger canvas in the video's place, the drawing tools in a slim column beside it, a narrow
  players list and a chat that is easy to read.
- Draw & Guess on a phone: players are small cells, so the canvas keeps its size as scores grow.
- Draw & Guess: a long two-word hint no longer makes the game smaller on a phone.

### 0.9.97.187 — 21 Nov

- The emoji picker has new Hand signs pages (👍 👏 🙌 👋 🤞 🫶 ✌️ 👌 🤙 🤘 👊 🙏 🤟 💪 ✋ 👐) with a skin tone
  choice that your browser remembers.
- Five Frames Duel: pick a time limit for each game in the lobby (none, 1, 2, 3 or 5 minutes; 3 to start with). When the time runs out, everyone who hasn't found the word is out.
- Five Frames Duel: points! Finding the word gives 7 points on the first guess down to 1 on the seventh, and 3 more to whoever finds it first. The bar keeps the table's points.
- Five Frames Duel in the video's place: your own board is big; the others are smaller (with three or more, one line each).
- Classics in the video's place: the board is now as big as the space allows, with the score, players and buttons in a narrow column beside it.
- On a phone, the "opened a table" card over the video now shortens a long line with "…" instead of cutting it off.
- Quiz: no more true / false statements; the good ones came back as four-option questions.
- Quiz: typed answers are gone. Instead, every game has 1–3 "closest guess" questions (a year, a height, a sum…): type a number, and the closest guess wins 200 points, the next 100, the third 50. No jokers on these.
- Quiz: a tournament now ends with a five-question closest-guess finale (200 / 100 / 50; with two players 200 / 0, with three 200 / 100 / 0). The finale counts as a round.
- Quiz: three new topics: Film & TV, Games and Travel, plus about 420 rewritten questions and 400 number guesses across every topic.
- Sea Battle with three or more players: while someone else shoots you see whose sea they aim at and their pointer
  moving live; when they aim at you, your own sea is the big one and it says so.

### 0.9.97.186 — 21 Nov

- The controls beside the video now stay put by default. A small button at the bottom of them hides them until the
  mouse reaches the video's right edge; press it again to keep them open. Your choice is remembered. In YouTube
  fullscreen they still wait for the right edge.
- The session recap's music no longer starts loud: it fades in softly at a low level that follows your sound volume.
- The ✨ recap button now appears only after 2 hours watched together, and the recap no longer pops up reminders by
  itself. Anyone in the room can start it with one press, once per session.
- Sea Battle: drag a ship straight onto your sea; a glowing outline shows where it will land (the nearest spot where it
  fits), R turns it while you drag, and a tap on a picked ship turns it.
- Sea Battle: a ship that sinks wobbles under, and when a whole fleet goes down a short explosion shouts "ALEX SANK!"
  before the result.

### 0.9.97.185 — 21 Nov

- Five Frames Duel with three or more: whoever finds the word first keeps "1st" while the others are still racing (two players could both read "2nd").
- Every table now opens in the video's place, even if you used the 🪟 frame last time; the frame is one click away in its head.
- When someone opens a game table, the chat now shows it with the game's cover and a Join button, so a newcomer
  can't miss it. The button goes grey once the table closes.

### 0.9.97.183 — 20 Nov

- Quiz on a phone: the question number, the topic and the jokers no longer overlap; on a tall phone the question and
  answers are bigger.
- Five Frames on a small phone: the word picker sits beside the streak and languages, so the guess rows are taller.
- On a computer, Snack Bar's "closed" note and Window Garden's "resting" note no longer cover the picture in a game
  window, and Five Frames' "?" matches its language buttons.

### 0.9.97.182 — 20 Nov

- Classics on a phone: the board no longer jumps when a game starts, your name shows whole in your seat, tic-tac-toe has
  real grid lines, and Four in a Row's stand keeps clear of the screen's edges.
- Sea Battle on a phone: mid-battle only Stub's level in play stays, and "Their sea" no longer shows twice.
- Last Heart on a tall phone: bigger shared cards and hand; "Bedava çekil" (Turkish) fits on one line.

### 0.9.97.181 — 20 Nov

- On a phone, Last Heart with six players shows every opponent, and whose turn it is never hides off screen.
- On a phone, Snack Bar's "closed until the film plays" and Window Garden's "resting" notes no longer cover the picture, and the garden's plant strip fits the screen.
- On a wider phone, the boards keep a small margin from the screen's edges.

### 0.9.97.180 — 20 Nov

- Five Frames: only real, everyday words count now, in English and Turkish: rare dictionary-only words are no longer accepted as guesses, and a few odd answers are gone (so today's word may differ from yesterday's list).
- Five Frames: new categories beside the daily word: Countries, Cities, Animals, Food & drink, Jobs, Nature and At home. Pick one above the board; the category stays in view as your hint, each has its own word of the day, and the copied result names it.
- Five Frames: the letter boxes sit in the middle of each ticket again, without the stray line after the row number.

### 0.9.97.179 — 20 Nov

- On a phone, a game in the Games tab of a room with no video yet: the small strip above it now shows the Search and
  Invite buttons whole instead of cutting them off.

### 0.9.97.178 — 20 Nov

- On a phone, the site is used upright. Turned sideways it keeps only the video: the video itself, ⛶ Watch fullscreen,
  💬 and 🎙 beside it. Anywhere else (games, search, settings, windows, the home page) a calm note asks you to turn the
  phone upright; where the browser allows it, the screen simply stays upright instead.
- A game in the phone's Games tab no longer shrinks into a small column when the phone is turned; the note covers it
  and the game is waiting as it was when you turn the phone back.

### 0.9.97.177 — 20 Nov

- Quiz: play ×2 after you answer, until the answer shows: a right answer scores double, a wrong one stays at 0. Pressed
  before answering it still works, but without the first-answer bonus.
- Quiz and Draw & Guess: a player whose connection drops for up to a minute keeps the game going; a quiz table that
  lost its line quietly reconnects to the same seat.

### 0.9.97.176 — 19 Nov

- With a side game open beside the chat, the Together card gets shorter, so "Join voice" and "Share" stay visible and
  work (on a laptop Five Frames used to cover them).

### 0.9.97.175 — 19 Nov

- Quiz has about three times as many questions, in English and Turkish, with four new topics: Music, Myths and
  tales, Inventions, Puzzles and riddles.
- New kinds of Quiz questions: which came first, odd one out and guess the year, next to true / false and typed answers.
- The Quiz host can pick a level in the lobby: Mixed (the default), Easy, Medium or Hard.

### 0.9.97.174 — 19 Nov

- Five Frames Duel on a phone: the other player's board no longer lies over your letter keys; on smaller phones it shows as one line with their name and guesses, and your rows fit the screen.

### 0.9.97.173 — 19 Nov

- Turning your camera on always shows your camera window, even if you had made it small with "−" before.
- When the browser or the computer refuses the camera, a message next to the camera button now says why and how to
  allow it.
- Leaving voice and joining again: your friends hear and see you again within a second (it could take ~11 s).

### 0.9.97.172 — 19 Nov

- Games: players are no longer thrown out of a table at random. A table stays open when everyone's connection comes back after an update or a phone wake, a game page notices a dead connection within seconds and quietly takes its seat back, and Draw & Guess now waits a full minute for a player whose phone locked before going back to the lobby.

### 0.9.97.171 — 17 Nov

- On a tablet held upright, backgammon's players and scores fit beside the board, every text readable.

### 0.9.97.170 — 17 Nov

- On a tablet held sideways, the Classics boards are bigger while the table waits for an opponent.

### 0.9.97.169 — 17 Nov

- Last Heart fits a tablet held upright too: the table under the video keeps every text readable.
- On a phone, Last Heart's pot shows the latest move in full and the shared cards are bigger.

### 0.9.97.168 — 17 Nov

- Last Heart fits a tablet held sideways: in the video's place it gets a compact table, so every text stays readable.
- Last Heart with five or six players no longer shrinks to a tiny table on a computer: the other players show as
  compact rows.

### 0.9.97.167 — 17 Nov

- Every game window now looks the same at any size, only bigger or smaller: resizing it no longer wraps lines, turns
  buttons into icons or leaves empty bands, and it keeps the game's shape while you drag its corner.
- A side game opens at the foot of the side panel, so "Together" and Join voice stay in view above it.
- On a tablet held sideways, the games in the video's place keep their text at a readable size.
- Snack Bar keeps its coins on one line and shows three stands even when the room is busy: the film and the
  together bonus now sit on the counter's picture.

### 0.9.97.166 — 17 Nov

- In the Shorts view, ⋯ More beside the Short now opens the room's menu (Invite, film time, save the room, recap, rules, settings) on every screen size.
- The feed no longer shows as a strip above the video or the Short: it lives in the Queue's feed row and the feed window.
- New visitors start in the Drive-In theme; a theme you already picked stays.
- "What are we watching?" sits in the middle of its space, and a "Subscription services · Coming" row says what is planned.

### 0.9.97.165 — 17 Nov

- The games hall now offers Sea Battle and the Five Frames Duel for 2–6 players (they already seated six; the label and
  the descriptions still said 2).
- Session recap, redesigned: after 30 minutes of watching together a ✨ appears beside the video. The host shows the
  recap to everyone in the video's place (the video pauses and comes back after); guests can ask the host to show it.
- The recap is a show of scenes, each with its own background (night sky, emoji rain, chat bubbles, film reel, front
  row, popcorn) and a soft tune of our own; a filmstrip lets you jump, "Close for me" leaves it just for you.
- It can be shown once per session; a new session starts after a break of 4 hours or more. A finished session's
  recap stays in the room's list, and if nobody showed it, the next visit offers it once.
- Fixed "1 people" and similar plurals; the recap is called "Session recap" (it was "Today's recap").

### 0.9.97.164 — 17 Nov

- Shorts view: on screens up to 860 px tall (a tablet held sideways, many laptops) the buttons beside the Short no
  longer run into ▲ ▼.

### 0.9.97.163 — 17 Nov

- Feeds: choosing a country now really gives that country's videos (a Japan feed brings Japanese Shorts), for Shorts
  feeds, video feeds and "same topic, another country".
- Feeds: your words, a kind (Popular, Music …) and a country combine: "Popular + Japan + hay" plays the most watched
  Japanese Shorts about hay. A video link or a channel plays as it is, and the window says why the kind and country
  don't apply then.

### 0.9.97.162 — 17 Nov

- Opening, playing or closing a game no longer moves or shrinks the video and the side panel: the room stays exactly as
  it was, and the game opens over it.
- "Video paused for the game" now shows for a moment in the game window's title line, so it never covers the game.

### 0.9.97.161 — 17 Nov

- Shorts view: the buttons beside the Short are in three named groups (Talk, Watch, Room) and show their names when the
  screen is wide enough; ▲ ▼ say how many videos are left ("12 left").
- Shorts view: a running feed shows its pill above the Short for everyone, and notes such as "the feed stopped" appear
  under the Short instead of over the buttons.
- Phones: the Shorts bar now has ♾ Feed (lit while a feed runs) and short names under its buttons.

### 0.9.97.160 — 17 Nov

- Starting a feed is clearer: the feed window now opens on the right side (from the bottom on a phone) so the video stays visible, asks three short questions (what to watch, where it comes from, which country), says what will play, and starts only when you press "▶ Start feed".
- While a feed runs, everyone sees it above the video: what it plays, how many videos are left and who started it, with pause and stop.
- New room rule: "Only the host can start a feed". Everyone can still pause it.
- When someone stops a feed, the chat says who stopped it.
- "What are we watching?": ⠿ beside the link box, and "🔍 Search a video" in an empty room, now open a big picker with category chips (All, Videos, Shorts, Music, From a link) and a large tile for every way to bring a video: YouTube, the Shorts and video feeds, TikTok, Vimeo, podcasts, YouTube Music, a pasted link, a web search, any film page with the extension and the games hall.
- The picker never covers a YouTube video: while one plays it opens in the side panel's place. On a phone it slides up from the bottom.
- Podcasts can now be the search source: typed words search podcasts directly.

### 0.9.97.159 — 17 Nov

- Games never go full screen any more: a table's big mode now fills the video's place, so chat, voice and the controls beside the video stay usable. 🪟 still turns it into a frame you can move anywhere, and Esc does the same.
- In the Shorts view a game is a small frame beside the Short and never covers "Room view"; going back to the room view puts the game back where it was, without reconnecting.

### 0.9.97.158 — 16 Nov

- YouTube Music: paste a playlist or album link (Share → Copy link) and its songs go into the queue, in order.

### 0.9.97.157 — 16 Nov

- Chat: delete a message for everyone. Open ⋯ on your message (on a phone, press and hold it) and pick "🗑 Delete for everyone"; everyone sees a short "Alex deleted a message" line in its place. The room's host can delete anyone's message. Private messages can be deleted by their sender.

### 0.9.97.156 — 16 Nov

- When voice can't get through (often a VPN or a strict school or work network), the room now says so after about
  10 seconds: "Your voice isn't reaching the others", with an ⓘ on the person it can't reach. It goes away by itself
  once voice connects. The help page has a short "Voice and VPNs" entry.

### 0.9.97.155 — 16 Nov

- In the Shorts view on a computer, 💬 now opens the room's chat as a panel beside the video: read the conversation,
  write, add emoji or a picture, and close it with ✕. It never covers the video, remembers whether you left it open,
  and while it is closed 💬 shows how many new messages came in.
- In voice, a new 🎧 button beside the microphone deafens you: you hear nobody's voice and no stream, your
  microphone goes off, and the others see a crossed 🎧 on your face. Press it again (or 🎙) to hear everyone again.
  The film's own sound stays as it is, and the room remembers your choice after a reload.
- YouTube's own volume slider can be dragged again: a click on it no longer stops the drag halfway.

### 0.9.97.153 — 16 Nov

- Dragging a game's free window by its head keeps following the mouse when the browser drops the drag for a moment
  (for example when another window opens).
- When a video ends and the next one doesn't start by itself, "Video ended" now opens in the middle of the screen
  instead of in the chat: the video's name, a small ↗ to its page, and **▶ Play next** or **Close**. Esc or a click
  outside closes it too, and it goes away by itself when someone starts the next video. Shorts keep their small card
  beside the video.
- Sea Battle for 2 to 6 players: on your turn pick whose sea to attack, then fire. A fleet that sinks is out but keeps
  watching; the last fleet afloat wins, and the result lists every place.
- Five Frames Duel for 2 to 6 players: everyone races on the same word, the race goes on until every board is done,
  and the result lists the places in finishing order.
- More people take a seat with "Take the seat" before a game; phones show six players without scrolling.
- Every table game has a "❓ How to play" button in its window's top bar (just ❓ when space is short) to see its picture cards again.
- Clearer How to play cards: Sea Battle explains playing with three or more, the Five Frames Duel explains places for up to six players, Draw & Guess mentions the 80 seconds and the letter hints, and the classic boards say when a game is a draw.
- In the Shorts view, whoever is talking in voice gets a green ring that glows and grows a little with their voice, on
  the computer's seats and in the phone's Shorts bar. Your own face shows it too, so you can see your microphone is
  heard. With "reduce motion" on, only the ring shows.
- Paste a list that mixes YouTube Shorts and TikTok share links (vm.tiktok.com / vt.tiktok.com): every link joins the queue in the order you pasted it.
- While a TikTok plays, the ♾ Shorts feed window says TikTok has no public feed and how to add TikToks instead.
- Rooms open a little faster: the games window now downloads in the background after the room has loaded (or at your first press of 🎮), not with the room itself.

### 0.9.97.151 — 16 Nov

- The Queue now shows the room's feed to everyone, with ⏸ Pause / ▶ Resume, 🧭 Steer and ✕; with no feed running it
  offers "♾ Shorts feed" and "▶ Video feed".
- New ▶ video feed: popular now (by country and category), like a video, a channel (newest, random or most viewed) or
  a topic; new videos come by themselves as the queue runs low.
- A simpler feed window: steer the running feed without starting over: continue from this channel, the same topic in
  another country, more like this one, or a new topic.
- A room remembers the videos it has played, so a new or steered feed doesn't bring them back.

### 0.9.97.150 — 16 Nov

- A Short now starts from its first second for everyone. When someone swipes, the room waits only until everyone's
  player is ready (on a fast connection, a fraction of a second; never more than 1.5 s), and a friend whose video is
  slow to load no longer makes the room skip the opening seconds.

### 0.9.97.149 — 16 Nov

- Window Garden keeps still while you play: tapping pots, watering or picking no longer makes the window or the
  buttons jump.
- 🎨 in Window Garden now has **window views** (Evening, Sea, Hills, City) and **pot colours** (Clay, Sky, Cream, Sage),
  both free, and a **compost**: 5 petals become a seed.
- With two or more thirsty pots the Water button becomes **💧 Water all**.
- The speed control is simpler: the ⋯ menu beside the video has one "⏩ Speed · 1×" row. It opens the usual speeds
  (0.5×, 1×, 1.25×, 1.5×, 2×) and − / + for any speed between 0.25× and 3× in small steps. Everyone in the room gets
  the same speed. On YouTube a custom speed goes to the nearest speed YouTube plays.

### 0.9.97.148 — 16 Nov

- Quiz **Tournament**: the host picks Tournament and 1 or 2 picks each. Each round is 3 questions on a topic that the
  players choose in turn; the best score in a round wins it, and the most round wins takes the tournament (a tie goes
  to points). The podium shows round wins and points.
- Two new **jokers** beside 50:50, each once a game and one per question: **×2 Double** (a right answer scores
  double) and **↺ Second chance** (a wrong answer may be tried once more, for half points). On a typed question 50:50
  shows the first letter and the length.

### 0.9.97.147 — 16 Nov

- After an update, a room no longer reloads by itself when a game or panel can't load: a small "Sidelit was updated ·
  ↻ Refresh" note appears instead, and the page reloads only when you tap it.

### 0.9.97.146 — 16 Nov

- A search result now plays when you tap or click it. Each result has a **＋ Queue** button beside it that adds it to
  the queue without playing; the list stays open, so you can queue several in a row. The same for YouTube, Vimeo and
  podcast episodes, on a computer and on a phone's 🔍 Search tab.
- ⠿ → **♪ TikTok** opens TikTok (a new tab, or the TikTok app on a phone) with your words. Copy a video's link there and
  come back: a big **📋 Paste and play** button plays it in the room.

### 0.9.97.145 — 16 Nov

- **Games open at once:** the games hall loads every game while you look at it, so Classics, Snack Bar and the others
  draw as soon as you pick them.
- **Five Frames on a sideways tablet** keeps its normal text size in the short window above the message box.
- **On a phone** the "video paused for the game" note shows in the game's title line instead of over the game.
- Connect Four's column highlight no longer stays behind after a tap on a touch screen.
- **Tables next to a YouTube video** open in full screen when the space beside the player is too small to read them;
  a frame you placed yourself still opens where you left it.
- ⛶ **Full screen or 🪟 frame for every table, any time:** the button in a table's head switches between the two, with
  or without a video, YouTube too. Full screen pauses the video and gives the whole screen to the game; leaving it (🪟,
  Esc, ✕ or Leave) plays the video again for everyone. A table opens the way you used last.
- The frame starts at the right edge at a size you can read, keeps beside a YouTube player, and stays wherever you drag
  it, over the video too. Side games work the same way.

### 0.9.97.143 — 16 Nov

- 🏠 **The home page:** the Neon theme now really glows: the name, the slogan, the buttons and the three devices are
  lit like neon tubes on a dark wall, calm and still. In every theme four people watch under the devices, two women and
  two men, and the line says "4 watching · 2 in voice". A small red-and-gold hot-air balloon drifts across the sunset,
  at the same spot on the laptop, the tablet and the phone at every moment (it stays still if your device asks for less
  motion).
- Quiz: **587 new questions** (about half again as many), all written for Sidelit in English and Turkish and checked
  one by one, with three new topics: **Languages and words**, **The human body** and **World and cultures**.
- Some questions are now **typed**: write the answer yourself (20 seconds). Capitals, accents and one small typo don't
  matter; what others typed shows only when the answer is revealed.
- Hard questions are worth more (×1.5, medium ×1.2), and a typed answer adds ×1.3.

### 0.9.97.142 — 16 Nov

- Quiz: your answer counts on the first click or tap. Before, an answer pressed just as another player answered
  sometimes needed a second press.
- Quiz: the first question of a rematch is fresh; it no longer showed your answer from the last game.

### 0.9.97.141 — 15 Nov

- A room's chat now keeps its last 1000 messages until the room is deleted (it was only the last 50, so older
  messages seemed to vanish). People who join get the newest messages; "Show earlier messages" or scrolling up brings
  older ones back. A busy room's activity lines no longer push messages out of the chat.

### 0.9.97.140 — 15 Nov

- YouTube search results, the Shorts view's search and the ♾ Discover window now show YouTube's own logo beside "Results
  from YouTube" (light or dark to match the theme); it links to YouTube.

### 0.9.97.139 — 15 Nov

- Watching someone's shared screen is simpler: the stream has one button, **⛶ Fullscreen** ⇄ **🪟 Window**. As a window
  it floats on the page: drag it anywhere and make it bigger or smaller from its corner; it keeps its shape, and its
  place and size are remembered when you come back. It never covers a YouTube video: it moves beside it, and in a
  YouTube video's fullscreen it steps aside; 📺 in the bar beside the video brings it back. The old
  "pop out", "put back" and "bigger / smaller" buttons are gone. Phones work as before.

### 0.9.97.138 — 15 Nov

- 👁 **Watch a game live:** join a full Sea Battle or Five Frames Duel table from the games hall and you see both
  fleets as they are shot, or both boards with every letter, while the players still see only their own. On a phone
  the watcher follows the sea being shot at.
- 🎟️ **Five Frames knows far more words:** over 11,000 English and 15,000 Turkish words are accepted as guesses
  (Turkish forms such as "evler" or "kitabı" too), and the daily word now comes from over 2,000 common, clean words in
  each language. The day's word changes with this update.

### 0.9.97.137 — 15 Nov

- After "↩ Room view", a playing Short always has a way back: on a phone a "📱 Shorts view" button sits in the strip
  under the video, and on a computer it sits beside Next above the video. It works as many times as you like.
- ⠿ → **Search the web** now opens Google Search.
- Snack Bar on an upright tablet: the day's special no longer makes the whole game smaller (its text stayed readable
  only on some days).

### 0.9.97.136 — 14 Nov

- ⠿ **Sources** beside the search box (on a phone, in the 🔍 Search tab) picks where your words search: **YouTube**
  (as before), **Vimeo** (films and clips; they play right in the room), or **Search the web**, which opens a new tab
  with your words; come back and paste the video's link. Your pick is remembered on this device.
- Vimeo search says "Not available yet" until it is switched on; pasted links keep working everywhere.

### 0.9.97.135 — 13 Nov

- On a tablet held sideways, a side game's window now starts just right of the link box, so it never covers the edge of
  "Play now", and keeps its full height and readable text.
- A game opened while the phone is sideways: the small video above it is easy to see, and a "▶ Back to video" bar
  under it goes back to the room. The sides around the upright screen take your colour theme instead of black.
- On a phone, "Video paused for the game" shows under the game's top bar, never over the small video.

### 0.9.97.134 — 13 Nov

- Snack Bar on a laptop and on a sideways tablet shows every text whole: the income per second and the 👥 bonus move
  to a second line instead of ending in "…", long stand names wrap, and the SNACK BAR sign is never cut off at the top
  or the side. In a very small window the game keeps two stands in view (the rest come with a bigger window) instead of
  shrinking its text.

### 0.9.97.133 — 13 Nov

- On a computer, a new chat message no longer goes unseen while a side game's window covers the chat: it shows as a
  short note beside the game window.
- On a phone held sideways, the Report window keeps its reasons on one row (slide it for more) so the note box has
  room for two lines.

### 0.9.97.132 — 13 Nov

- Sidelit as a home-screen app got better. On Android, share a video link from another app (YouTube's Share → Sidelit)
  and a new room opens with it playing as soon as you are in. A long press on the app's icon offers "Create room".
- While a video plays in the room, the phone's screen stays on; it may sleep again when you pause or leave.
- On an iPhone, the home page explains once, under the start buttons, how to add Sidelit to the Home Screen (Share →
  "Add to Home Screen").
- The app's install sheet shows English text and two pictures of Sidelit.
- On a computer, chat messages shown over the video (cinema mode, fullscreen) move aside instead of covering an open
  game window.

### 0.9.97.131 — 13 Nov

- 🔇 **Block for me**: in a person's menu (tap their face; on a phone, the People list) you can now block someone for
  yourself. Their messages, pictures and emojis disappear from your screen only; they are not told and still see
  yours. It stays in place after a reload, for that room, and 🔈 Unblock in the same place brings everything back.
- 🚩 **Report**: the same menu lets anyone report a person to the Sidelit team. Pick a reason, add a note if you like,
  and see exactly what is sent first: the room, their shown name and their last few chat lines. Nothing else about
  you or them. Reports are looked at within 72 hours. The privacy policy explains what a report holds and how long it
  is kept.
- On a Turkish screen, chat and room activity times show as 24-hour (14:05), whatever language the browser uses.

### 0.9.97.130 — 13 Nov

- On a phone, games now play inside the 🎮 Games tab: the video stays on top and the tabs at the bottom. Another tab
  keeps the game running, with a dot on 🎮. Turning the phone while a game is open changes nothing; when it closes, the
  room turns again. Tables still pause the video.
- While a game is open there, the video becomes a small strip so the game has room; a tap on it goes back to the full
  video. Every game fits a phone's screen as it is, with readable text and buttons big enough for a finger: the
  boards, the lobbies, Quiz, Draw & Guess, Last Heart, Sea Battle, the Duel, Five Frames, Snack Bar and Window Garden.
- Draw & Guess on a phone: the drawing tools are two rows of big buttons, and the colours open from 🎨.
- Last Heart on a phone: the raise amounts open from ± beside Fold, Call and Raise.
- Backgammon on a phone: a tap just beside a point you can move to counts for that point.

### 0.9.97.129 — 13 Nov

- Choosing a character no longer jumps the list back to the top: the list stays where you scrolled, and the one you
  picked stays in view.

### 0.9.97.128 — 13 Nov

- On a phone, the ⋯ in a game's top bar opens its "Leave table" / "Close table" sheet above the game again. In every
  table's lobby the sheet had opened under the game, so it could not be tapped.

### 0.9.97.127 — 13 Nov

- The room on a phone is now laid out like an app, with four tabs at the bottom: 🎬 Room, 🔍 Search, 🎮 Games and
  👤 Me. The video stays on top on every tab, and a reload keeps the tab you were on.
- Room tab: under the video, the faces (tap them for the people list and Invite) and 📌 Pin, 🔄 Sync and ⏭ Skip; then
  the chat with the room's activity in it; then one row to write in: 🔗 Invite, the message box, 🎙 and 📷, and 😀.
  While you type, ➤ takes the place of 🎙 and 📷. 😀 holds the reactions and "🖼 Send an image".
- Search tab: search or paste a link, and "Up next" (the queue) under it. An empty room has a "🔍 Search a video"
  button that goes there.
- Games tab: the games hall. Me tab: your picture and name, saving the room, sounds, "check before joining voice",
  help, feedback, privacy and terms.
- Phones get the essentials. Speed, today's recap, setting a film time, changing the room rules, the font, the Shorts
  feed and loop buttons, camera sizes, the first-time tips and starting a screen share stay on computers and
  tablets. A short line on the join card and the home page says so on phones and tablets.
- A phone held sideways shows the video with ⛶ Watch fullscreen, 💬 Chat (with a count of new messages) and 🎙 beside
  it. In the Shorts view 💬 shows the count too.
- The phone's home page no longer offers the browser extension (it only works on a computer).
- Entering a room, the welcome sound starts together with the picture, never late.
### 0.9.97.126 — 13 Nov
- One lobby look for every table: Quiz, Draw & Guess, Last Heart and the Five Frames Duel show what the game is
  (badge, rules, the faces with the host's 👑, "(you)" and an empty chair) beside its setup (the settings in one layout,
  Start, and the hint right under Start). English comes first in every language choice.
- "Start the game" (the Duel's Ready) before a second player arrives reads as "not yet" instead of a faded button.
- Typing T, M, F or Space in Five Frames or the Duel types the letter: it no longer turns on cinema mode, mute or
  fullscreen.
- In Matinee, Five Frames, the Duel and Snack Bar take the theme's light colours like Window Garden, and their round
  "?" and ↻ buttons are easy to see.
- Window Garden: in a wide, low window (an upright tablet's panel under the video) and on a sideways phone the window
  sill stands beside the pot's card with the album underneath; Water and Stub's lamp stay inside their card. In a
  narrow bar the album count and the acorns show whole.
- Snack Bar: the cinema line gets its own row in a narrow window; on a sideways phone the counter keeps its sign in
  view and the game shows at full size (it was scaled down, its text under 13 px).
- Five Frames: in a tall, narrow window the legend sits in the middle of the free space above the keys.

### 0.9.97.125 — 13 Nov

- Picture Palace: the film reel and its ribbon no longer peek out between the room's panels (they are gone), and the
  two wall lamps sit further in, so a tablet's picture shows them whole instead of as half lamps at the edges.

### 0.9.97.124 — 11 Nov
- On a tablet a side game never covers the video: held sideways it sits in the right column, upright it takes the
  column beside the chat under the video. Over a YouTube video too. Opening a side game in cinema mode leaves cinema
  mode so the game has its place.
- The games hall shows whole on a tablet, and on a phone held sideways all six tables fit in one row.
- "Video paused for the game" shows under the game window's top bar instead of over its buttons, and the buttons show
  their names ("Game hall", "Leave table", "Close table", "Back to video") whenever there is room.
- On a phone the game's top bar is one tidy row: the small video (tap it to go back), the game's name, ?, the
  microphone, 🎮 and ⋯, which holds "Leave table" and "Close table". Every table's "?" is up there now.
### 0.9.97.123 — 11 Nov
- Games read better on phones and in other languages:
  - Tic-tac-toe and Four in a Row: the "Waiting for an opponent" line wraps in full.
  - Sideways phone: the Quiz and Last Heart rules show in full, and the Duel's lobby card no longer runs over its edge.
  - Upright phone: the Classics shelf ends above the bottom edge.
- Snack Bar:
  - The stand you can buy stays in the list on a sideways phone.
  - Long names wrap instead of ending in "…", and the cinema line reads "Cinema 1 · ★ 0".
  - The "Closed until the film plays" note no longer covers the SNACK BAR sign.
  - Turkish numbers use Turkish formats (0,5 · 6 B · 1,2 Mn).
- "Play against Stub (our bot)" says who Stub is, and stays on phones; the eye chip says "👁 2 watching".
- The Duel's words start in your page's language. Five Frames' letter boxes sit in the middle of each ticket, with a
  wider Enter key.
- The Four in a Row stand sits right under its board.
- On a big screen, the column beside a Classics board is centred.
- Plants still to find, empty letter boxes and the waiting Stub are easier to see on the picture themes.
- In Matinee, Window Garden has a dusk sky and a wooden window frame, and the Games hall's covers are warm posters
  instead of dark blocks.
- The Games hall's "What's new" is a few short lines.

### 0.9.97.122 — 11 Nov
- On a computer the room fills the window from top to bottom: the video's card and the chat end at the window's foot,
  with no empty band below them (while a game is open the room keeps its usual size, so the game fits whole), and the
  Queue and People tabs are there from the start, also in an empty room.
- Phones held sideways: the invite window fits in two columns (the WhatsApp button is no longer cut off), every
  Settings category fits its column and a long settings list fades at its foot to show there is more, and the join card
  keeps the room's name and its hint with "Enter room" level with the name box.
- Settings look the same in every category: plain buttons, the host line in Room and Film time too, "Feedback" as a
  link like the others, and the room name box suggests "e.g. Velvet Lounge" instead of looking already filled in.
- Cinema mode shows one way out, the "Leave cinema mode" pill, now in bigger, full-strength text, and the scene themes read better: the chosen invite tab
  and settings category are lit in the theme's colour, Settings is no longer see-through on a tablet, and the Invite
  button's chain is drawn in the button's own colour.
- Phones never offer the extension (it only works in a computer's browser); the extension page says so on a phone or
  tablet and points to the site instead. In Turkish, generated room names are Turkish ("Kadife Salon") and percentages
  read "%70".
- The Picture Palace and Moonlit Nights scenes are redrawn so their landmarks stay clear of the page (a film reel and
  wall lights, a column, a lantern and the moon, a projector beam along the ceiling), with people-like seat heads.
- Phones held sideways: the first-time tips wait until the phone is upright again, so they never cover "Watch
  fullscreen", and a small phone's empty room (an iPhone SE) fits sideways without anything cut off.
- Testers only: in Turkish the Test Lab is called "Test Panosu" everywhere; on a phone its facts no longer squeeze their
  values off the screen, its top button says "🔎 Commands" instead of a keyboard shortcut, and on a sideways tablet
  the drawer lies over the room instead of squeezing it.

### 0.9.97.121 — 10 Nov
- On a computer, Snack Bar, Window Garden and Five Frames open in a window that lines up with the chat column: from its
  top down to just above the message box, so no cut-off strip of chat shows around it and you can still type.
- Dragging a game window by its top bar no longer stops halfway on a busy page, and a window you resized no longer
  jumps back to where you last dropped it when you click its top bar.
### 0.9.97.120 — 10 Nov
- Testers only: on a phone the Test Lab's 🐞 no longer sits over the video, the player's own buttons or the chat. Held
  upright, the room's ⋯ menu has a "🐞 Test Lab" tile instead (ringed red while the lab has errors); held sideways with a
  video, a small 🐞 waits in the bottom-right corner, clear of the video and its buttons (none in fullscreen).

### 0.9.97.119 — 10 Nov
- In the light Matinee theme the games' pictures are drawn in light colours too: every "How to play" picture and
  Window Garden's window sill, and the garden's body (its chips, the pot card and the album) is light with dark words.
  Other themes keep their night look.
- Sea Battle on a phone: "Whole sea" sits in the board's title line, so it never covers the zoomed corner of the sea.
- Backgammon: bigger dice (a used die is struck through), the tray's dark checkers have a light rim, and the bot level
  you picked is filled in.
- Window Garden: the 🎨 button is named "Decorations" for screen readers and on hover.

### 0.9.97.118 — 10 Nov
- Before you join voice, the microphone and camera buttons look plain instead of red; red now only means "off" while
  you are in voice.
- Cinema mode has a visible way out: a quiet "✕ Leave cinema mode · T" button in the bottom-left corner, and the hint
  now says "press T or Esc to leave".
- The invite window's WhatsApp button fits each theme: WhatsApp's green sign on the theme's own button.
- "Next ⏭" with nothing queued stays readable (greyed, but its frame and label still show).
- On an upright tablet the chat box's send arrow sits inside the box; on a phone the empty room shows a small Stub and
  the empty-chat line keeps its 👋 with the last word.
- Smaller things: an upright tablet shows the Queue / People heading from the start; "Run a sync test" alone in a room is
  readable instead of faded; "Show activity" appears only once there is activity; the invite window's first row lines
  up with the rest; Turkish step 1 says "Arkadaşlarını davet et".

### 0.9.97.117 — 10 Nov
- Games follow the room's theme: the "How to play" cards, the tables' "?", the dice and the turn ring take the theme's
  colours (a light theme gets a light card), and the games hall is solid on the picture themes.
- Backgammon no longer shows a pink "warning" ring: the player whose turn it is gets the theme's own colour, the dice
  are readable on light themes, the counters say what they count (🏆 wins), the How to play cards explain the gold
  rings (checkers that can move) and the pip count, and "Just watch" stays out of the way on your own turn.
- The games hall: text is at least 13 px, What's new reads in full, and NEW / UPDATED shows only for the release that
  brought the change and the next one.
- Window Garden: the button always says "💧 Water" (a full pot shows it outlined, not faded), and resting shows a moon.
- "How to play" cards have one way out: "Skip" beside Back / Next instead of a ✕ in the corner.

### 0.9.97.116 — 10 Nov
- The Matinee theme is calmer: warmer, softer paper instead of near-white cards, and the video sits in a framed screen
  (a darker mat, a thin dark frame, a warm deep-brown screen) instead of a black slab on light paper. Fullscreen stays
  black.
- Opening a game right after you enter a room no longer swallows your first click on the game's buttons.

### 0.9.97.115 — 10 Nov
- Snack Bar, Window Garden and Five Frames fit the narrow column beside the video on a laptop (down to about 320 px
  wide), so on a 1366 × 768 or 1440 × 900 screen their window sits next to the film instead of over the video's edge.
  Everything stays readable: Five Frames' tickets and keys are a little slimmer there, Snack Bar shows its three newest stands, and the
  badge wall in the video's place has more columns.
- Snack Bar's "📜 Upgrades" (recipes and staff) no longer runs off the bottom: a long list scrolls inside it and its ✕
  stays in sight.
- "How to play" cards fit the video's place: the picture on the left, the words and buttons on the right (Draw &
  Guess's card was cut at the bottom on a laptop).
- Stub, the games' ticket mascot, now appears on every game cover in 🎮 and on Snack Bar's first "How to play" card,
  where the old mascot was still drawn.

### 0.9.97.114 — 10 Nov
- When a table opens in the video's place while the video plays, the video pauses for everyone, so nobody misses the
  film under the game. A short note says "Video paused for the game"; press play when you want it again. (With a
  YouTube video the table sits beside the video and nothing pauses.)
- Snack Bar, Window Garden and Five Frames always play in their own window on the right; the button that moved them
  into the video's place is gone.
- With a YouTube video in cinema mode, a game you open no longer lands below the screen: the side panel comes back and
  the game sits beside the video; turning cinema mode on puts an open game away (as fullscreen does).

### 0.9.97.113 — 10 Nov
- Games look right in the video's place: a game you put in the video's place now fills it in proportion, with its
  board, cards and text as big as the place allows, instead of a small game stretched across a wide box. A board sits
  on the left with the players and buttons beside it; Five Frames and the Duel put the tickets on the left and the
  letters on the right; Last Heart, Sea Battle and Draw & Guess lay out their tables and lobbies side by side, and the
  end-of-game card with its podium fits too.
- The shared tables (Classics, Sea Battle, Draw & Guess, Quiz, Last Heart, the Duel) now always play in the video's
  place, with no switch (beside the player while a YouTube video plays). Snack Bar, Window Garden and Five Frames keep
  both: the free window beside the video when there is room, else the video's place.

### 0.9.97.112 — 10 Nov
- Snack Bar, Window Garden and Five Frames open on the right, over the chat, and never cover the video, when they fit
  there at a readable size (on a big screen); on a laptop they open as before. Their switch still moves them.
- From a game in its own window, 🎮 slides the games hall out of the window's side, so it shows even with the side
  panel closed.
- Moving the mouse over a game window's resize corner no longer makes the window jump.

### 0.9.97.111 — 10 Nov
- The 🎮 in a game window's bar opens the games hall again, right under the button.
- Games no longer have their own full-screen button: a game plays in the video's place or in its free window (also
  inside the video's full screen), never blown up over the whole screen.
- With a YouTube video in the room, a game can only sit beside the video (YouTube's rule), so the "in the video's place"
  button that did nothing is gone; hovering the window's bar says why.
- A game's free window can be dragged anywhere by its bar, also over a video file. Next to a YouTube video it slides
  along the player's edge instead of getting stuck. Each game remembers its own spot and size, and a double click on
  the bar puts it back.

### 0.9.97.110 — 10 Nov
- Five Frames and the Five Frames Duel take your keyboard as they open (and when a Duel race starts): just type the
  word, no click first. Click the chat to write there; Esc or a click on the game brings your typing back to the word.

### 0.9.97.109 — 10 Nov
- The Test Lab is ready for the big test round: a new "🧪 Test round" list has one button for each test on the
  owner's board. Each one sets the scene where it can (shows the themes or fonts one by one, brings in a pretend friend
  who pauses, writes or knocks at the door, opens the invite's QR code) and says in one line what to look at; tests that
  need a real friend or a second device say so.
- Fixes in the Test Lab itself: the video tricks wait for a video instead of failing without one, "make a fake friend
  the host" can be undone (they hand it back), the scripted checks make room for their own pretend friends and start a
  paused video again, and the lab explains when the server's limit of new connections a minute holds friends back.
- Sea Battle: the small ✕ that sends Stub away from his seat is a little wider, so it is easy to hit.

### 0.9.97.108 — 10 Nov
- Test Lab, 🎮 Games (for testing the games alone): a pretend 🤖 friend can sit at a Quiz, Draw & Guess, Last Heart,
  Five Frames Duel or Sea Battle table and play along, or lose its connection for two minutes. New shortcuts jump a
  Quiz or Draw & Guess game to its result card and bring a Snack Bar stand to one level before its next milestone. A
  command that can't run right now says why (and on the live site, which ones only work on a local test server); the
  tables' commands show the games' names.

### 0.9.97.107 — 10 Nov
- A calmer room screen: the top left shows only the connection dot, and the line at the bottom (privacy, terms,
  version) is gone. The room's name and how many people are in it are in ⚙️ Settings → Room; the links and the version
  are in ⚙️ Settings → About.
- ⚙️ Settings show their parts in a list beside them, in the same order on every device: Me, My screen, Room, Room
  rules, Film time (host), Sound & camera, About. Room rules come in two groups, Playback and In the room, so nothing
  scrolls on a phone.
- "Move to another device" is now in Settings → Me (it left the profile menu). Settings → Sound & camera has your
  microphone and camera, "Check before joining voice", and "Who sees what (privacy)".
- No more separate window before you join voice, start a stream or watch one. The privacy policy explains who can see
  your internet address and the room links to it; your microphone still turns on only when you press "Join voice".
- The join screen is cleaner: privacy, terms and help sit behind a small ⓘ.

### 0.9.97.106 — 10 Nov
- Stub, the cinema ticket, is now the games' mascot: the referee who cheers and gasps, the bot you play against in the
  Classics and Sea Battle, the cashier at the Snack Bar and the usher whose torch lights your window garden. He cheers
  on the result card when you win and looks a little sorry when you lose.
- Every table in the games hall wears its own drawn badge, the same one you see on its lobby card.
- A little motion: the game window slides in as it opens, chess and dama pieces slide to their new square, and Last
  Heart's cards flip over when they turn face up. If your device is set to reduce motion, none of it plays.

### 0.9.97.105 — 10 Nov
- Meet **Stub**, Sidelit's new mascot: a cinema ticket that came along to the show. Stub lights the way on the home page
  with an usher's torch, wears each theme's costume, waits in the empty room, sits on the Help page and on the
  extension's "Start watching" card. (The games get their Stub in a release of their own.)
- **Neon** has a new look: one warm neon sign on a dark brick wall, coral and amber instead of magenta and cyan.
- The home page's pictures in Moonlit Nights, Drive-In and Night Express moved their landmarks to the right, so nothing
  busy sits behind the title any more.

### 0.9.97.104 — 10 Nov
- Snack Bar: every place has its own shop-front colours; a seasonal stand comes each week (hot cocoa, lemonade, cotton
  candy, caramel apples) and earns its own badge at level 5; after each film the receipt has a short manager's report
  (what sold most and what to buy next); each stand plays its own little sound when it reaches a milestone. Your saved
  Snack Bar carries over.

### 0.9.97.103 — 10 Nov
- Five Frames Duel: pick "Best of three" in the lobby for a short match (the first game is the word of the day, then
  practice words, with the score between games), and "Hard mode", where every letter you found must be used again.
  The Duel has its own cover in the games hall.
- Sea Battle on a phone: the first tap zooms into that corner of their sea so the cells are easy to hit, the second tap
  fires; "Whole sea" goes back at any time.

### 0.9.97.102 — 10 Nov
- A new theme, **Matinee**: the first light theme, warm paper with ink-dark text and a rust accent, for watching in
  daylight. The video's own place stays black.
- The Ocean Liner theme is gone. If you had picked it, you now see Night; nothing else changes.
- The home page now takes its colours from your theme (the slogan, the main button, the steps and the little chat bubble
  in the picture), like the room already did. Night keeps the gold of the logo.
- Sunset's glow moved to the right, so "How it works" on the home page is easy to read again.
- New default font: Sidelit (Bricolage Grotesque titles with Figtree text). If you prefer your device's own font, pick
  it in ⚙️ → My screen → Font.
- On a computer or a tablet, the camera window now starts at the bottom left of the video, like Meet, just above the
  video's own controls. Moving it keeps your place as before; double-clicking its bar brings it back there.

### 0.9.97.101 — 10 Nov
- Games on a phone held sideways: chess, dama, backgammon, Reversi and the others show the board at the full height
  with the players and buttons beside it; Sea Battle shows one sea at a time, big; Five Frames, the Five Frames Duel,
  Snack Bar and Window Garden lay out in two columns; the Classics shelf fits in one row. Nothing is cut off or shrunk
  to tiny text any more.
- Every table with a lobby (Quiz, Draw & Guess, Last Heart, the Five Frames Duel) opens with the same card: the game's
  badge, a short rule line, who is here and the settings.
- In a game window's head, "in the video's place" and full screen now have clearly different icons and clearer
  tooltips.

### 0.9.97.100 — 10 Nov
- A new "Font" setting (⚙️ → My screen): keep your device's own font or pick one of six: Sidelit, Poster, Polished,
  Readable, Rounded or Easy reading. Only the font you pick is downloaded, and every Turkish letter is in each.
- The home page's big title now really uses the logo's typeface (it fell back to the device's font before).

### 0.9.97.99 — 10 Nov
- Games: new table, ⚔️ Five Frames Duel. Race a friend to the same five-letter word, in English or Turkish: you see
  their marks as they guess, never their letters, and the first to find the word wins. The first game is the word of
  the day, "Play again" brings a practice word. If neither finds it in seven tries, it is a draw.

### 0.9.97.98 — 10 Nov
- Easier to read in every theme: on the picture themes the home page's text now sits on a calm, darker area, so the
  picture behind it never hides a word (the Ocean Liner theme's light sky was the worst).
- Text boxes, the search box and switches have clearly visible edges in every theme.
- The plain themes are calmer: the drifting colour clouds and the corner glows are gone.
- Night theme: your own chat messages and the games hall's counts are easier to read.

### 0.9.97.97 — 10 Nov
- Games: Snack Bar grows into a proper snack-bar game. Eight stands (new: a hot dog grill, an ice cream cart and an
  arcade), each with its own price, recipes that double a stand, a menu bonus for keeping many stands busy, four staff
  to hire (one serves customers for you), a "special of the day" and two new places (by the sea, a planetarium). Buy
  ×1, ×10 or as many as you can afford. Your saved Snack Bar comes along: levels, coins and decorations stay, and your
  stars are converted so their bonus never drops.
- Games: a fresh look for the counter, the new stands and more kinds of customers.

### 0.9.97.96 — 10 Nov
- Phones: every game fills the whole screen when the phone is held sideways too (on big phones it used to open as a
  small window over the video).
- Phones: your own screen-share preview starts small in the top corner of the video, so the video's play and time bar
  stays free.
- Big screens: the side games (Snack Bar, Window Garden, Five Frames) open larger on big monitors, and dialogs such as
  the invite window grow a little on very wide screens.

### 0.9.97.95 — 9 Nov
- On networks where the room uses its backup connection (some phone hotspots), each tab now asks the server about half
  as often, and one network can keep up to 12 such connections open across all rooms.
- When something goes wrong on the server, the page gets a short, clear answer instead of an error page, and the server
  tries once more by itself where that is safe.

### 0.9.97.94 — 9 Nov
- Games: holding down R in Sea Battle turns the ship once, and holding Ctrl+Z / Ctrl+Y in Draw & Guess undoes or redoes
  once, instead of repeating so fast that the game could lose its connection.

### 0.9.97.93 — 9 Nov
- The site uses much less of its free server allowance, so a busy evening (or one person misusing it) can no longer
  stop every room for the rest of the day. A room where people only watch now costs about a sixth of what it did.
- A page that sends far too much at once is reconnected with a short note, and one network can hold up to 12
  connections in a room (enough for a family or a phone carrier sharing one address).
- Chat images are kept for a day (a week in a saved room); after that the message stays and shows "Image".
- Behind the scenes: lower daily totals for uploaded images, and a 30-day cap on what all rooms can store.

### 0.9.97.92 — 8 Nov
- Behind the scenes: the site now checks its own health every 15 minutes from inside its server and tells the team
  when it is down. Nothing changes for people using it.

### 0.9.97.91 — 8 Nov
- Games: after a reload, a Classics table says "Setting up the table…" until it is back, instead of flashing an empty
  tic-tac-toe grid for a moment.

### 0.9.97.90 — 8 Nov
- Behind the scenes only: the games' test tools keep working after a table has been quiet for a while, so our
  automatic tests no longer fail at random. Nothing changes on the live site.

### 0.9.97.89 — 8 Nov
- A room no longer turns into the browser's "no internet" page when your Wi-Fi stays connected but the internet drops
  (a weak phone hotspot, say). The page waits, checks every 10 seconds, and once the site answers again it reloads
  once, straight back into the room.

### 0.9.97.88 — 8 Nov
- Games: in Draw & Guess, Glowbeam's little cheer now pops up in the drawing's corner instead of over the chat's Send
  button. Behind the scenes, every table was played by two people with a reload and a dropped connection mid-game.
- Rooms: a short Wi-Fi drop no longer throws you out to the browser's "no internet" page; at worst the room reloads
  once by itself when the connection is back.

### 0.9.97.87 — 8 Nov
- A phone held sideways no longer offers "Watch fullscreen" next to a video that can't be played there.

### 0.9.97.86 — 8 Nov
- The "a new version of the extension is out" bubble no longer lands on top of the first-time tips in a new room (it
  waits for them), and no longer points at nothing on a phone or a narrow window.
- Shorts on a phone: a "waiting…" note and a friend's message no longer share the bar's slot at once; the note goes
  first.
- Test Lab: its 🐞 button no longer covers the Shorts notes, the phone's 😀 or the Shorts bar.

### 0.9.97.85 — 8 Nov
- Games: Last Heart ends on the same result card as the other tables (who won, the podium, Play again) and has the
  same picture cards for "How to play". Glowbeam now cheers or gasps in a corner of the Quiz, Draw & Guess and Last
  Heart tables at the big moments: everyone got it, a streak, a tricky question, a split or a big pot. Always kind,
  never about someone's mistake.

### 0.9.97.84 — 8 Nov
- Shorts: a "waiting for someone" note (or a game invite) no longer covers the Short you're watching; it waits in the
  empty corner left of the video on a computer and in the bar under the video on a phone.

### 0.9.97.83 — 8 Nov
- Faster first page: the home page and the connection test no longer download the room's styles, which load only
  when you open a room (the first stylesheet every page waits for is about seven times smaller). The room looks the
  same and is styled from its first frame.

### 0.9.97.82 — 8 Nov
- Behind the scenes: the game tests that run after every release now ride out a network blip the way the game pages
  do, so a release is no longer held back by one dropped test connection. Nothing changes in the games themselves.

### 0.9.97.81 — 8 Nov
- Games: every game window has a clear smallest and largest size: it can't be shrunk until its text is unreadable, and
  grown past its own size it shows the game bigger. A new ⛶ in every game's head puts the game alone on the whole screen
  (on a video page it fills the tab; Esc brings the window back). Five Frames' result is two tidy lines ("A new word in
  21 h 10 min"; in Turkish "21 sa 10 dk") and its copy button no longer changes size. Snack Bar and Window Garden no
  longer cut their labels short.

### 0.9.97.80 — 8 Nov
- Shorts: the "＋ Add" window has "▶ Play now" beside "Add": a pasted Short (or the first one a search finds) opens
  for everyone at once; with several links the first plays and the rest join the queue.
- Room view: ← / → move the video 5 seconds back / ahead for everyone (as a jump in the player does; rooms where only
  the host controls the video keep that rule). Enter still opens the chat. Listed in the keyboard shortcuts card.

### 0.9.97.79 — 8 Nov
- Faster pages: every page now downloads only the language it shows, so English pages are about 19 kB lighter and
  Turkish pages fetch their texts before they draw. The app icons and the link preview image are 10–25 % smaller with
  exactly the same pixels.

### 0.9.97.78 — 8 Nov
- Behind the scenes: a room saves the counters behind "Today's recap" (emojis, pauses, jumps) at most every 30 seconds
  instead of on every press, so a lively evening costs far fewer storage writes. The recap still counts everything.

### 0.9.97.77 — 8 Nov
- Podcasts: a show with a very large feed (thousands of episodes) now opens as fast as any other; the server reads
  only the first 200 episodes of a feed, where the newest ones are.

### 0.9.97.76 — 8 Nov
- Games: a player whose connection died without a word (a phone that lost its network) no longer stays "online" at a
  game table for ever: after about a minute and a half of silence they show as gone, and Draw & Guess or the Quiz
  carries on as when someone leaves. A tab that is only in the background is never dropped.

### 0.9.97.75 — 8 Nov
- Behind the scenes: the site's address now lives in one setting, ready for an own domain. Nothing changes today;
  once the domain is chosen, old links will move to it and carry each browser's saves (name, avatar, saved rooms,
  games) along once.

### 0.9.97.74 — 7 Nov
- Games: on a computer a game window never covers a YouTube video. It opens beside or under the video, "in the
  video's place" is off while YouTube plays (and says why), and going fullscreen tucks the game away.

### 0.9.97.73 — 7 Nov
- Games: Quiz and Draw & Guess end on the same card as the board games, with Glowbeam, the podium and "Play again"
  (the game's host starts it, the others see who will). Short game messages look the same in every game. Glowbeam
  plays chess a little smarter on medium: he now sees a knight fork, and still answers as quickly.

### 0.9.97.72 — 7 Nov
- The hidden test panel speaks plain English and Turkish, following the site's language (also when you switch it),
  with green / yellow / red dots for what is fine and what is not; its search finds a command in either language.

### 0.9.97.71 — 7 Nov
- Games: when a Classics game or a Sea Battle ends, one card comes up over the board with Glowbeam, the score and
  Rematch; "See the board" puts it away. Glowbeam beside the board cheers a good capture, gasps at a lost piece and
  calls "Check!". Boards and battles fade in softly (still with "reduce motion").

### 0.9.97.70 — 7 Nov
- Behind the scenes: this changelog, a version tag for every release that goes live, and a check of the live site
  every 30 minutes that tells us at once when it is down.

### 0.9.97.69 — 7 Nov
- The hidden test panel now opens on the live site only with the owner's code.

### 0.9.97.68 — 5 Nov
- Games on a phone: every button is big enough to tap; Glowbeam plays smarter on medium and fairer on
  easy; better "How to play" cards; easier aiming in Sea Battle.

### 0.9.97.67 — 5 Nov
- On an upright tablet the test panel opens as a sheet at the bottom; menus no longer offer cinema mode or keyboard
  shortcuts on a tablet without a mouse.
- The help page and privacy policy name the daily limit for uploaded images (20 MB per address).

### 0.9.97.66 — 5 Nov
- Terms of use, in English and Turkish, with a way to report abuse or a copyright problem (we answer within 72 hours).
  Linked from the footer, the join card, the profile menu and the help page.

### 0.9.97.65 — 5 Nov
- New on the Classics shelf: Reversi, against a friend or against Glowbeam.

### 0.9.97.64 — 5 Nov
- Cameras on phones: switching between the front and back camera happens in place ("Camera changing…" for the
  others), a camera picture that goes black or pauses recovers by itself, and only your own front camera is shown
  mirrored. A 🔄 button in the phone's faces strip switches camera.

### 0.9.97.63 — 5 Nov
- On a tablet a game's window opens beside the chat instead of over it.

### 0.9.97.62 — 5 Nov
- "📱 Scroll Shorts together" on the home page: one press makes a room that starts a feed of popular Shorts.

### 0.9.97.61 — 5 Nov
- New room game: 🚢 Sea Battle. Two hidden fleets, shots in turns, a hit shoots again; play a friend or Glowbeam.

### 0.9.97.60 — 5 Nov
- The privacy policy was rewritten for KVKK and GDPR: who is responsible, what is kept and for how long, your rights
  and how to use them.

### 0.9.97.59 — 5 Nov
- Every room game opens in its own small window. Classics starts on a game picker, and "Change game" works at any
  time (mid-game it asks first).

### 0.9.97.58 — 5 Nov
- Film page: the games hall shows inside the side rail, and the film's own fullscreen button now switches the room's
  fullscreen.

### 0.9.97.57 — 5 Nov
- Every game fits its window on a laptop and a phone with readable text; Quiz and Draw & Guess wait 20 s for a
  player whose connection drops; a reload reopens the game you had open.

### 0.9.97.56 — 4 Nov
- "Keep the controls open" now keeps the side rail out in the window too, not only in fullscreen.

### 0.9.97.52 to 0.9.97.55 — 4 Nov
- The room page loads less code up front (voice check, streaming and some players load when first needed).
- Rooms recover more reliably on networks without WebSockets.
- More tools in the hidden test panel for checking video, network and two-person scenarios.

### 0.9.97.47 to 0.9.97.51 — 4 Nov
- Security: uploaded images count against a daily budget across all rooms; tighter limits on diagnostics and usage
  requests; standard safety headers on every server answer.
- More tools in the hidden test panel for the games.

### 0.9.97.46 — 4 Nov
- Chess and backgammon on the Classics shelf, against a friend or Glowbeam.

### 0.9.97.44 and 0.9.97.45 — 4 Nov
- A hidden test panel (`?debug=1`) for finding and reporting bugs, with pretend friends that join the room.

### 0.9.97.40 to 0.9.97.43 — 4 Nov
- Draw & Guess: 12 word categories, an eraser and redo.
- Room shortcuts work right after a click on the video.
- In fullscreen, chat messages appear below the rail's message box and never jump.
- The home page's picture fills each screen; the avatar picker is one grid.

### 0.9.97.33 to 0.9.97.39 — 4 Nov
- A new look for the home page's light beam.
- Classics: one table for XOX, Four in a Row and dama, with Glowbeam as referee and opponent.
- Quiz: almost 1200 questions that go from easy to hard and avoid the ones you have seen.
- In fullscreen, chat messages come in on the right with bigger text.
- While someone streams, the Together card stays compact.
- The Opera Night theme was retired.

### 0.9.97.29 to 0.9.97.32 — 4 Nov
- Side games: a shared tip jar for Snack Bar, gifting a Window Garden cutting to a friend, customers, badges,
  new cinema places, hybrid flowers and an album with memories.
- Side games only move while a film plays in the room.
- Most parody avatars were replaced by our own genre characters.

### 0.9.97.20 to 0.9.97.28 — 4 Nov
- Two names in one browser count as two people; each tab keeps its own name after a reload.
- Clearer order on entering a room: the intro, then the invite window and tips; nothing shows while you wait at the
  door.
- English page addresses (`/connection`, `/extension.html`); the old ones still work.
- Home page: a laptop, a tablet and a phone showing the same moment, with Glowbeam in your theme's costume.

### 0.9.97.12 to 0.9.97.19 — 4 Nov
- Private messages in the chat.
- One place for each thing in the menus; the intro plays on your first entry into a room.
- A reloaded viewer gets the stream back; the knock cards follow whoever is host.

### 0.9.97 to 0.9.97.11 — 3 Nov
- "Ask before letting people in": a door the host can turn on.
- A stream and a game survive a short connection drop or a server update.
- Two people with the same name and avatar are told apart.
- Side games got "How to play" cards and a size that fits.
- Security fixes: TikTok links, deploy secrets, a privacy link everywhere, older data cleaned up on time.

## Earlier versions (summary)
- **0.9.96 (3 Nov 2026):** send feedback from the room, a thanks page, a hidden test panel, move your things to
  another device with a code, podcasts, cinema mode, tablet layouts, a new home page, accessibility pass, YouTube
  attribution and usage limits, many security fixes.
- **0.9.95 (3 Nov 2026):** the name Sidelit with its logo and mascot Glowbeam, the first side games (Snack Bar, Window
  Garden, Five Frames) and the games gallery.
- **0.9.93 (2–3 Nov 2026):** one side rail on every screen, the invite window with a QR code, "3-2-1, together"
  before a new video, a help page, Vimeo links, YouTube in privacy-enhanced mode.
- **0.9.92 (31 Oct – 2 Nov 2026):** rooms work on networks where WebSockets never open; the phone room rebuilt as an
  app screen; a bigger room on a computer.
- **0.9.90 and 0.9.91 (29–31 Oct 2026):** sound effects, YouTube search, endless Shorts feeds, TikTok links, camera
  windows, a check before joining voice, phone layouts.
- **Before 0.9.90 (October 2026):** synced YouTube and video files, the browser extension for films on other sites,
  voice and cameras, screen sharing, games, custom emojis, saved rooms and the daily recap.
