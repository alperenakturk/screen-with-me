# The phone and tablet app (`apps/mobile`)

What is built, how it works, how to build and test it. Why it looks and behaves this way: `../design/mobile-app-spec.md`
(approved 23 Dec 2026), the pictures `../design/mobile-app/`, the research `../research/mobile-app.md`.
State: steps 1 "Room" (card APP3) and 2 "Safety" (card APP6): the way in, the room, its sheets and the settings stand and were tried on an Android emulator (phone,
smallest phone, tablet both ways, letters at 200 %, both languages) against a local server with real YouTube, and 30 minutes together with a browser
(24 Dec 2026: 133 looks, half of them within 0.02 s of the room, after minute 7 never more than 0.6 s; before that up to 4.8 s, while YouTube sent 720p that the
emulator could not play and the room waited for it). **Never tried:** a real phone, an iPhone (written and bundled, never compiled; needs a Mac), YouTube's own Share button
(only what an app sends when it shares).

## Where things are
| Part | File | Notes |
|---|---|---|
| Pages | `src/app/` | `index.tsx` first screen, `join.tsx`, `ticket.tsx`, `me.tsx` (name, face, language), `room.tsx`, `evening.tsx` (the ticket after an evening), `settings.tsx`, `blocked.tsx`, `help.tsx`; `dev.tsx` diagnostics; `+native-intent.ts`: an address that opens the app always leads to the first screen, never into a room |
| Ways | `src/go.ts`, `src/phone.ts`, `src/core/visits.ts` | See "The screens" |
| Room's screen | `src/room/`, `src/room/sheets/` | See "The screens" |
| Our part inside the phone | `modules/phone/`, `src/native.ts` | Android: takes what another app shares. iPhone: keeps the store out of backups (**never compiled**) |
| Pieces | `src/ui/` | `plain.tsx` the settings' plain rows, `ask.ts` + `ask-card.tsx` the app's questions. Buttons, faces, fields, sheets, the ticket, the mascot; `hall.ts` + `hall.tsx` the first page's hall, `tear.ts` how a ticket tears. `fit.ts` knows the real widths of the title font: a name breaks between words only |
| Look | `src/ui/theme.ts`, `looks.ts` | The only place for colours, fonts, sizes; `looks.ts` has the eleven looks and the fonts (see "Themes and fonts"); `theme.test.ts` holds text to 4.5:1 in every look |
| Texts | `src/texts/` | `en.ts` (keys), `tr.ts`; the test compares keys and `{placeholders}` |
| Places | `src/layout/room-layout.ts` | One function gives every rectangle of a room for any window; the test runs it over thousands of windows: nothing touches the video, the player is never under 200 × 200. Typing in a low window: first faces and buttons go, then `apart` says that the message field opens on a page of its own. Smallest window looked at: 260 × 320 |
| Identity | `src/core/identity.ts` | One secret in the phone's key store; per room `HMAC-SHA256(secret, "room:" + id)`, first 32 characters = the room's `cid` (`../research/mobile-app/login-backend.md` §4a). One answer for as long as the app runs. A key store that cannot be read gives an identity for now and writes nothing; after five such starts in a row a new lasting one |
| Off switches | `src/core/app-config.ts` | Reads `/app-config.json` of the site: `min` = oldest build that may be used, one for `android` and one for `ios` (CI refuses a number above `app.config.ts`), `off` = parts switched off. No answer or a strange one = the last good one |
| Links | `src/core/links.ts` | What somebody typed or pasted: our room (only our own address, other sites have `/r/…` too), a YouTube video, another page, or words to search for |
| Remembered | `src/core/saved-rooms.ts`, `profile.ts`, `packages/shared/src/blocks.ts` | The last 20 rooms with who I was there and whether the room is mine; behind them only rooms of mine, 40 in all (deleting has to know them); name and face; at most 200 blocked people. Never sent anywhere |
| Evenings | `packages/shared/src/evenings.ts`, `evening-words.ts` (the website's tickets use them too) | See "The ticket after an evening" |
| Questions to our server | `src/core/site-api.ts` | Who is in a room (`/info`), YouTube search. Answers are checked and copied, 8 seconds at most. `send`: a report or a message to us, 20 seconds |
| Room | `src/core/room-store.ts`, `room-session.ts` | See "The room" |
| Player | `src/player/` | `page.ts` our page around YouTube's player; `messages.ts` what it may tell the app; `bridge.ts` makes it look like a player to the shared engine; `addresses.ts` where it may go; `youtube-view.tsx` the only file that opens web pages |
| Phone's own storage | `src/core/phone-stores.ts` | Behind the small interfaces of `stores.ts`, so the logic is tested without a phone |

## The room
`room-session.ts` is being in one room. It owns the shared `RoomConnection`, `ServerClock` and `SyncEngine`, a store and the
bridge to the player. Screens read `session.store` and call the session; no screen sees a message of the server.
- **Store** (`room-store.ts`): messages in, one readable state out, never changed in place. It writes the small lines between
  the chat messages itself (came, left, host, removed, who started a video; not for Shorts, not for a locked phone) and
  keeps them and the private messages over a new connection, because the room does not send those again.
- **Bridge** (`bridge.ts`): the page reports four times a second while it plays, once a second otherwise. Between two reports
  the clock runs on here, at most 1.5 s. After `load` the engine gets the player when the page first speaks of the new
  video, after 4 s at the latest; a page that was silent while it played is such a fresh start too.
- **A phone nobody touches never moves the room**, however slow it is. Each command to the page carries a number, and the page
  answers with the number of the last one it has carried out (`done`). From that the bridge knows whose doing a word is:
  - A word from before our last command counts for nothing. After four seconds it counts all the same: that command got lost.
  - A "playing" we asked for stays ours however late it comes. A "paused" is ours for two seconds from when the page has done it,
    and always while our play has not begun to load.
  - What we asked for counts as done until the page says it: the time is where we sent the video, "playing" is what we wanted.
  - One jump at a time: "loading" at the old time is YouTube on its way (up to 10 s). Another jump close by would only begin the
    loading anew, so it is dropped; the engine asks again once the page is there. Meanwhile the room hears "not ready" and waits.
  - Where the video is after a silence, or after a jump that ended somewhere else, is a fresh start for the engine, not a jump.
  - A video that still stands on its first picture after our play **and** our jump has lost both: it counts as standing ready at
    the new place, so the engine asks again and the page loads it anew (1 Jan 2027: before, the engine only jumped for ever).
  - A video that only stands ready has the time we gave it. `page.ts` never sends a jump to one that stands ready or is over,
    because YouTube would start it.
- **A phone that lags jumps ahead:** when its jumps come half a second late or more, the next one goes that much further (at most
  3 s). Else a phone that needs a second and a half for each jump would jump every three seconds for ever.
- `room-session.test.ts` plays 600 random evenings against all this: slow commands, slow answers, long loading, locks, videos twice
  in a row; in every second one the phone is so busy that a command needs up to three seconds. A new rule for the player is tried
  there first, with a few thousand more. Of 13,000 (24 Dec 2026) one of the very busy ones still sent a needless jump.
- **Which video is up** is decided in one place (`settle`), called after every change of room, page or visibility. A video that
  does not start is asked for twice more, then `player.problem` says "stuck"; so does a page that failed (`session.failed`).
  YouTube's refusals (2, 100, 101, 150) say "refused". Then nobody waits for this phone, and the screen takes the page away:
  it stands only while `first()` has a video and there is no problem. "Try again" (`session.again`) means a new page.
- **Refused by the room** (`not_host`, `rate_limited`): the engine gets the room's state **as of now**. With the state as it
  came it would take it for a late echo of the time before my change and stay where I moved it (for two seconds).
- **"Play for everyone"** asks the room, not the own player: everybody starts together, however long this phone loads.
- **Away and back** (`session.away`, from the phone's "background" / "active"; the iPhone's "inactive" counts as here): the
  engine lets go first, then the player is paused. Without voice the line closes
  with `AWAY_CLOSE_CODE`; the server keeps the seat ten minutes. The seat's id is kept with the room (`onSeat`) and
  brought along as `prev` after a restart of the app.
- **A pause pressed right after somebody's jump** (card SYNC3): the view around the page tells when a finger went down on it (`touched`), so the engine can
  tell such a pause from YouTube's own noise. Not from the page's `userActivation`: an iPhone may count our own commands as a tap.
- **Checked against a real server:** `npm run room` (`test/room.check.ts`; address in `ROOM_SERVER`): phones with a stand-in
  for YouTube's page and a friend on the website, in eight real rooms at once, about 25 seconds.

## The screens
- **The visit lives outside the screens** (`visits.ts`, made in `phone.ts`): turning the phone, another text size or another page
  changes nothing about the connection. `goHome()` is the only way out; the phone's Back button in a room asks first.
- **A room's id is never in a page's address** (`go.ts` keeps where the next tap leads). Nothing connects before the ticket is
  torn or "Just come in" / "Back to the room" / "Go to this room" is pressed.
- **`room-screen.tsx` places, the parts draw.** It asks `roomLayout` for every rectangle and puts each part into its own. **The
  player keeps one place in the tree**, so a new layout, the keyboard, a sheet or a turned tablet never loads YouTube's page
  again. It is not drawn at all while a sheet takes the whole page or a low window gives typing a page of its own.
- **A new YouTube page only when the old one is gone:** `player.page` is the page's key. The session raises it when the phone
  ended the page in the background, or when it fails within three seconds of coming back; nobody sees an error for that.
- **A link that opens the app while it is open changes nothing** (`+native-intent.ts` answers `null`), so there is never a second
  room page with a second player. Two quick taps open or make a room once (`go.ts`, 700 ms).
- **One thing is said at a time** (`notice.ts`, the bar under the video): line lost, somebody at the door, "tap the video for
  sound", paused, over. A lost line is said after two seconds.
- **3-2-1 and waiting** (`count.ts`, `useCount`; card APP16, the room's side in `reference.md` "A pause with a reason"): when the room starts a video for two or more, the same bar says
  "Getting it ready for everyone", then a large 3, 2, 1 on the room's clock (nothing until the server has told the time: the phone's own may be wrong), with a light tap of the phone; never on the video, never before a Short. After my own pause it offers "Say why": tea, the door,
  one minute; everybody reads it, and "I'm back" / "Go on" counts 3-2-1. Sending or copying the invitation (`session.invited`) tells the room; the next video then says "Starts when your friend is here" with
  "Start now". With a film time set nothing waits. The ticket says "The video starts when you are in". Alone in the room my own pause offers no "Say why".
- **Undo a jump** (card APP18; `@swm/shared/jump`, `useJump`): whoever moves the video more than 5 s for everybody is named for 7 s, with the way back to where it would be without that. Several jumps of one person count as one; a guest in
  a room where only the host steers reads it without the button; a Short has none.
- **Who is behind** (card APP18; `Member.slow`, `reference.md` "Still behind"): their face steps back with an hourglass, the list says "Video loading". Where faces overlap the sign moves to the side that is seen (`Face.covered`). The same step back shows an advert and somebody who is away. Mine never does.
- **First time here** (card APP18; `Member.first`, `reference.md` "First time here"): the line "came in, for the first time", the word in the people's list, the bar when they stand at the door.
- **"Is something wrong?"** (card APP18; `room/health.ts`, `sheets/trouble.tsx`, the last row of "About this room"): looks at the line, the video, the step with the room and the sound, in this order, and stops at the first that is wrong, with
  what helps. The page tells `quiet` when its player is muted or at volume 0; the phone's own volume is not known.
- **A phone lying down** (card APP29; `lying` in `room-layout.ts`, `room/beside.tsx`): the video as large as the window allows, and beside it, never on it, a column: the faces, or the one thing to say with its button
  (`NoticeBeside`; what can be done comes from `notice-acts.ts`, for the bar under an upright video too), the last words for eight seconds (`Said`), and the way to the chat with how much is new (`Opener`; a die on it: a game waits for me).
  The chat, every sheet and every question open to the right (`besideWidth`, `questionWidth`), the video gets smaller (never under 356 × 200) and under it stand the faces and Leave, Add, Queue, Invite. Where a question has no place beside the video (half a screen, a very low window) it takes the lower edge and there is no video meanwhile. A sheet over the closed chat reads nothing: the number on `Opener` stays. A game's row takes the place of the room's words only where it fits then (`roomWithRow`). Nobody types lying down: where the message field would be there is
  one row of reactions and "Turn the phone upright to write". A Short has its chat beside it all the time, the buttons on its left, back and on at its right.
- **The film over the whole lying phone** (card APP50; `sideWhole` in `room-layout.ts`, `full` in its input, `Grow` in `room/beside.tsx`): the button at the top beside the film takes the faces away and gives it everything from edge to edge but a strip (56 to 116 wide) with the way back, the microphone in use, the chat button, the last words for eight seconds and what has to be said (in a
  strip too narrow for words the usual column stands there as long as that lasts). The player may be wider than 16:9: a 16:9 picture is as high as the window, a wider film larger than that. Nothing lies on the player. `wholeFilm` in `phone.ts` remembers it; the chat, a sheet or a question puts the smaller film beside them, and it is whole again after them; Android's "back" ends it. `alone` in `modules/phone`
  takes the phone's bar with "back" and "home" away meanwhile (a swipe from the edge shows it). Not for a Short, not on a tablet; a friend's shown screen has its own button (`live-place.tsx`).
- **People sit in cinema seats** (`faces.tsx`, `ui/seat.tsx`): up to three in large ones with names, then a row of small ones, as many as stand beside each other; one person more than that and the seats move together (six fit on a usual phone), from there on faces that
  overlap. `RoomLayout.seats` says how many stand beside each other. **Everybody keeps their seat while they are here** (`people.ts` `seatsOf`, mine is the second), so the light moves, not the
  people. Empty seats show somebody with a plus: the invitation.
- **The dock** (`dock.tsx`) is the row under the faces: Add, Queue, Invite, "Join voice" (the website's word), each with its word; `ui/fit.ts` `dockLetter` measures how large the letters can be. `room-screen.tsx` lists the buttons in the order they are shown (lying down the microphone comes second, because the last ones may not fit). **Anything new that is not used all evening goes into a sheet or the tray, never into this row.** Too low a window: drawings only, in one row with the faces.
- **Add** (`sheets/find.tsx`, `sheets/games.tsx`, `add-tabs.tsx`) has three pages, "Video", "Games" (owner, 25 Dec 2026) and "Pick together"; where only the host chooses videos the dock shows "Games" alone.
  Nothing typed yet: six chips to start from. They only fill in a search. One YouTube link is asked for at YouTube (oEmbed) before it is added (`core/link-check.ts`): a video that is gone or not allowed elsewhere is said there; no answer within 4 s adds it.
- **Pick together** (card APP17; `both.ts` what shows, `layout/deck.ts` how large, `sheets/both.tsx` and `sheets/deck.tsx`; the room's side in `reference.md` "Pick together"): the third page of Add. Whoever opens it chooses what the cards
  are about (a topic, words, or what waits in the queue), the others get a notice with "Join in". A card is a ticket with YouTube's own picture, whole and with nothing on it; pushed right or "Yes", left or "No". Back to an earlier card
  with the arrow, as often as wanted. When all want the same one its two halves come together and the 3-2-1 starts. Nobody is told that somebody has answered, how far they are or that a card was refused. In a low place the pages'
  tabs go, then the line over the card, then the buttons stand beside it, on each other where their words would break (`stack`). A notice that waits for my answer comes before the row with the open table (`waits`).
- **The chat looks like a film's subtitles** (card APP12; `titles.tsx`, sizes and rules in `titles.ts`): only what people wrote (card APP34, owner, 28 Dec 2026), the newest large above the message field, older lines smaller above it, the oldest on top (`lastWords`).
  Who came, what was added or opened stands only in "All messages". A line that does not fit whole is not drawn. A tap, a pull, the button "All messages" open the list (`reading` in `room-screen.tsx`): it gets the
  dock's place (`roomLayout` `reading`, the way back is `grip`, beside the faces; Android's back does the same). It is always the list while somebody types, beside a Short, at a table, on a tablet and where the name and two lines
  do not fit (`titlesFit`). A video that has just begun has its title there, with "Alex picked this" over it, until somebody speaks (card APP18). In a low place the words go before the button, a tap on them does the same. The large letters are never smaller than the list's, at any text size of the phone.
- **When something was said** (card APP40; `saidAt` in `film-words.ts`): in the list, after the name of a group's first line and after the small lines, in the phone's own way of writing hours: today the hour alone, within six days the weekday too, then the date.
  The large lines have none.
- **A video only the website plays** (card APP40; `onSite` in `video-place.tsx`): the card says so and "Watch on the website" opens this room in the phone's browser; the app stays in the room as a second screen. A film's own page (`page`) needs the extension, which a phone's
  browser does not have, so there it only says to watch on a computer.
- **The chat follows the newest line** (`chat.tsx`) until somebody scrolls up to read; then nothing pulls them away, and what they say themselves takes them back. The list's own following
  (`maintainVisibleContentPosition`) loses it when several lines come at once: they stood unseen under the edge until somebody scrolled (found and fixed 27 Dec 2026; tried with bursts on the emulator).
- **Everybody's name has a colour** in the chat (card APP12; `names` in `theme.ts`, `people.ts` `tintOf`): the room gives out the number (`Member.tint`, server `tintFor`, `packages/shared/src/tint.ts`), so it is the same on every phone,
  nobody here has the same until there are more than eight, and it stays theirs when others leave, when they come back and under a new name. The app only decides what a number looks like: eight colours,
  each 4.5:1 on every ground, none near gold (`theme.test.ts`). An older server sends none: the name is cream. The site does not show them.
- **Reactions** stand in a tray on the message field (`react-tray.tsx`, place and size in `layout/tray.ts`): eight to a page, every page the site has, in three parts with a way to each at the lower edge (`TABS`; dots where there is no room for them). The chat gives the room for it and keeps
  at least two lines; on a narrow phone (360 wide) the tray takes the chat's whole place instead (`cover`, never for a held line), and where even that is too small one row takes the field's place. A line held for a moment opens the same tray with the heart first, and the chat scrolls so that line stays in sight.
- **Emojis of one's own, and the skin tone** (card APP56; `core/emojis.ts`, `use-emojis.ts`, `sheets/emoji.tsx`): the third part of the tray holds a new one, the room's (`RoomState.stickers`, sent anew after every welcome) and, paler, those kept on this phone (`my-emojis`, at most 12) that the room does not have; a tap on such a one adds it. A new one comes from the phone's chooser at 160 px (`Pick.kt`) and is seen on my own face before the room gets it; keeping it is a choice that begins off, as on the website. Held: remove (mine, or any for the host). They jump out of faces like any reaction and stand under lines (`s:` and the id, `reactOf`). The tone: the hands' way tapped once more, or any hand held; kept as `hand-tone`, worn by every hand wherever it stands (`toned`).
- **"Flying emojis" off** (card APP40; `flying` in `phone.ts`, dropped in `room-store.ts`): only this phone does not show what others send; mine still jumps on my face, so I see that it was sent. Hearts and faces on a chat line stay.
- **What else a held line offers** (card APP24; `line-acts.ts`): Copy, and "Delete for all" for whoever wrote it and for the host (a private one: only its writer; no reactions there). It is a row under the reactions
  (`trayPlace` `must`, never left out), and where there is one row of them it stands before them. Deleting is asked first; the server decides. A deleted line says so, and whether the host did it.
- **What stands in a message** (card APP24; `chat-parts.ts`, drawn by `said-text.tsx` in the letters around it): addresses are found by the code the site uses (`packages/shared/src/links.ts`). A YouTube video
  goes to Add with the link in it, where I may add; **every other address leaves the app only after a question that names the site it really opens** (`siteOf`: `https://youtube.com@evil.example` says "evil.example").
  Names called with "@" stand out; my own is gold on a ground of its own, and the phone gives a short tap. The field offers the names while somebody writes "@" (`calling.ts`, `name-row.tsx`, place `namesPlace`), not in a private word.
- **Pictures** friends send from the site are in the list and in the large line where it is high enough (`pictureHigh`), and larger in a sheet under the video (`sheets/picture.tsx`); at a table they are told in words. The store keeps the newest
  twelve (`pictures`), like the room, only ones of the shape the site makes (`isChatImageData`), none of a deleted line.
- **Sending a picture** (card APP43; Android): the button at the field's end (`Field` `act`), away while something is written, in a private word (the server takes only text there), at a table and in a field narrower than 230.
  `Pick.kt` opens the phone's own chooser (`PickVisualMedia`, no permission: it hands over one picture), `pickPicture` in `PhoneModule` shares `OnActivityResult` with the shared screen (one code each) and reads the file on a thread
  of its own: drawn anew in the website's four steps (1024 / 80 … 480 / 60, WebP, at most `STICKER_MAX_CHARS`), upright, so nothing of the camera's notes is left; a GIF goes as it is and `core/pick.ts` cleans it (`stripGifMetadata`).
  While the chooser lies over the app the line to the room stays open (`session.choosing`, two minutes at most), or a picture chosen quickly would find no room to go to. Nobody chosen = `null`, `ERR_TOO_BIG` and everything else are said. The sheet `send` shows it whole with who sees it and for how long (a day, a week in a saved room) and a line of words; without a line to the room it stays open.
  **A picture the room did not take** (too fast, or the line died with it on the way): `picture_unsent` says so, its words go back into the field, the picture is chosen again. The large view has "Report"; the report says that the picture itself does not reach us. Where a picture cannot be seen, `pictureWords` tells it: beside words "(picture)", alone a sentence.
- **Who changed the queue, and from where a video goes on** are small lines (`queued`, `from`); several of one person within three seconds are one line with their number.
- **Party lights** (card PARTY1; `ui/party.tsx`, drawn by `Ground` behind everything): `settings.party` is the server's, the message is `party`, and `settings.by` makes the small
  line "Alex turned the party lights on". Four gels and the ball's flecks, moved by `transform` and `opacity` alone in eight small steps a second (`ui/drift.ts`; sixty a second kept the phone drawing without a pause and looked the same), a fade of six seconds; "Reduce motion" leaves a still glow, a paused video dims it. The switch is
  the row under the reactions (`trayPlace` leaves it out where the chat would get less than two lines) and in "About this room"; Settings → "Show party lights" is for this phone only (`core/glow.ts`). While
  it is on the chat stands on a dark pane of its own, because there is no one colour to fade into; the oldest line fades into the pane's darker upper edge. `theme.test.ts` holds the words at 4.5:1 on every gel at its brightest.
- **The lights of the house** (card APP19; `room/house.ts` when, `ui/house-lights.tsx` how): while somebody's pause lasts, after the film and before a film time, a lamp comes up on each wall and people come 6% nearer. Never while the video loads,
  the room waits for somebody or counts down. They wait 0.45 s, rise in 1.5 s and go on from where they stand, so many pauses in a row do not flicker. Behind everything; `theme.test.ts` holds every word on them at 4.5:1 (the lamps' own middle is at the wall, where
  no word stands). With party lights on only the people come nearer. Not beside a Short, not at a table.
- **Pinned moments** (the site's 📌; `room-store.ts` `pinned`, `pinsNow`): "On now" at the top of the queue (`sheets/on-now.tsx`) has the video, "Pin this moment" and the pins to go back to; a new pin is also a line in the
  chat, and a tap on it takes everybody there (`session.jump`; only where I may steer, only while its video is on). A video that comes back brings its old pins without lines. No pins on a Short. The button beside it opens a field for a few words; the room takes the second at which the pin arrives.
- **What else "On now" can do** (card APP48, the website's own buttons): "Next" beside the title while something waits; "Sync everyone to me" (`session.gather`, the engine's `syncEveryoneToMe`) and "Leave the video", both only
  while it runs on this phone and somebody else is here. **Left** is this phone's own (`player.left`): the page goes, `view(null)` tells the room that nobody waits, and a card in the video's place has "Join in". It ends with that, with a video I
  put on myself, or when nothing is on; friends' next videos and a new line leave it as it is. "Is something wrong?" then says that and offers the way back; the screen may go dark.
- **Small lines about voice** (`room-store.ts` `people`): who joined or left it, told from two lists of people after each other; not for me, not for somebody blocked, and not for somebody who comes or goes at the same moment.
- **Film time** (the site's ⏰, `settings.startsAt`; `core/film-time.ts` the choosing, `room/film-words.ts` the words, `sheets/film.tsx` the page): a row in "About this room" opens it; the host picks an hour in
  quarters (held down it runs) and one of seven days. While nothing plays, the notice under the video says the time and what is left (`notice.ts` `film`, in the place of "paused"), a line in the chat says a change, and the ticket somebody sends says
  day and hour. The server starts the video. Times are shown rounded to their minute: the room's clock is known to hundredths, so 21:00 can come back as 20:59:59.9.
- **The light** (card APP11; `ui/torch.tsx`, its shape and strength in `ui/torch-shape.ts`, its colours `torch` in `theme.ts`) goes to whoever acted last (`people.ts` `whoActed`) for three seconds
  (`use-room.ts` `LIGHT_MS`). Nobody did anything: it waits as a thin line under the film, where it was last, and comes down from there. It begins at the film's lower edge and never lies on the film.
  `Light` = line and torch, for seats, a row of faces and the strip under a Short; `Pool` = only the light's end, for faces under each other, where a beam would cross the others; `Rest` = only the line.
  `underFilm` (`room-layout.ts`) says whether it can come down at all: not on faces beside the film, not through a notice. While the video is paused or over it waits.
  **The light moves, not the people** (`people.ts` `lineUp`): friends first, me last; only whoever would be hidden behind "+3" takes the last place. Everybody else is drawn at `dim` (0.8); `theme.test.ts` and
  `torch-shape.test.ts` hold every letter, name and number beside the light at 4.5:1. Nothing in it moves by itself: a quiet room draws no frames (measured on the emulator, 27 Dec 2026: 0 in five seconds). "Reduce motion": it changes
  place without gliding. A reaction jumps out of the face, once, and never over the video.
- **Keep it coming** (card APP26; `sheets/flow.tsx`, what becomes of a choice: `room/flow.ts`): Shorts or long videos that come by themselves, from a topic, own words, a channel, a link, or from the video that is on ("More like it",
  "More from its channel"), with a country for topics and words and an order for a channel's long videos. What somebody types is read by the same code as on the site (`packages/shared/src/feed-input.ts`). Nothing is asked of YouTube before "Start". Two
  ways in: the queue ("Keep it coming", or "Change" where a row runs) and under the topics of Find, where one tap on a topic starts it at once. `Running` (`sheets/running.tsx`) says what runs and holds it without ending it, for everybody who may
  add; only who may start one stops it. The row fills the queue when it runs low, so with a full queue the note says that they come later (`cameWords`).
- **Tags for Shorts** (card APP35): under the topics of "Keep it coming" a row of tags; a tap starts Shorts for that word, and after a search for Shorts "Keep these coming" does the same with my words. The room follows a search, the site's own way (`tagFlow`), so
  a tag costs at most one search a day for everybody. Under a Short stands "Add" and no "Next": a swipe goes on; a screen reader has both ways as actions.
- **YouTube beside the room** (card APP36; Android; `Browse.kt`, `BrowsedActivity`, `youtubePage` in `links.ts`): "Browse YouTube" opens YouTube's own site in a tab of the phone's browser over the app (androidx.browser), with one button of ours in the browser's lower bar. A tap on it: the browser hands over the address of the open page,
  the tab closes, and the video waits in "Add" like something shared. **Never YouTube's site in a web view of ours and never a script in it** (YouTube's and Google Play's rules: `../research/mobile-app/outside-films.md`). YouTube's own app does not take the page over, because the tab is opened for that browser by name.
  No browser that can: the button is not there; "Share" in the YouTube app works everywhere.
- **Many videos in one go** (`core/links.ts`, `core/pour.ts`, `sheets/find.tsx`): a playlist or album (up to 50 videos, `/api/youtube/playlist`) or several links pasted together (up to 30) stand in "Add" as tiles
  with "Play all" and "Add all"; a tap on one tile takes only that one. They go to the room one by one, 300 ms apart (the server takes about four changes a second), also after the sheet is closed; without a line they wait, on leaving they end.
  The sheet says how many of them the queue still takes, and how many links are not YouTube's. A link with a video and a list (`watch?v=…&list=…`) is that one video, as on the site.
- **A list of songs** (card APP54; `sheets/songs.tsx`, `room/songs.ts`, `room/picture-reader.tsx`, `core/shot-reader.ts`): lines of songs pasted into "Add" (or shared from another app) or a screenshot of a playlist. The website's own rules read both
  (`songLinesFrom`; `readLink` gives `{kind: 'songs'}` only for several lines without an address). Every song stands there to be left out or put right; a second picture adds its songs below. They go as `{t: 'songs'}`: the room finds their videos one ahead and says in the queue where each stands
  (`songs.is.*`), "Look again" and "Wrong song?" are `{t: 'song'}`. **The picture never leaves the phone:** an unseen `LockedPage` loads the website's reader (`/ocr/read-picture.js`, built from `apps/web/src/read-picture.ts`) and is handed the picture;
  its policy lets it load from `/ocr/` and `/assets/` of our address and nothing else. The page stands at the app's own address (`https://<app id>`), the only one the web view lets speak to the app, so the site's `_headers` allow other pages to load those two folders, and the reader's worker begins as a `blob:` (`site` in `shot-read.ts`). Harness: `ocr-list` runs that very page at such an address. `pickPicture('list')` gives a larger picture (long side 2600) than the chat gets.
- **The queue's order** (`sheets/queue-row.tsx`, `room/order.ts`): the handle of a row moves it (a drag), a tap on the handle opens what does the same without dragging: "Play next", up, down, remove. The message is the site's `move`,
  by the video's id, so two people who move at once end with the same list. My own move stands at once; the room's next list takes over (after 2.5 s without one the old order is back). After a drag all rows are drawn anew: the old ones
  stood shifted in the new order for one picture (seen in a film of the screen).
- **Sheets** (`ui/sheet.tsx`) stand below the video, beside it on a tablet. Only Find with nothing on takes the whole page. While somebody types, title, tabs and field have to fit over the keyboard (`SHEET_HEAD` in `room-layout.ts`), else
  the sheet gets the window: Android takes no letters for a field that lies outside. On a low place the tabs of "Add" scroll along, and the list goes to what was found.
  The words in the message field and the place in the chat stay while a sheet is open.
- **A message is never lost quietly:** what the server turned away (too fast) or what a dropped line swallowed comes back into the
  empty message field (`unsent` in the store), or is said ("Not sent: …") when something new stands there. After a reconnect the session looks for its
  texts in the history; what I say on the new line before its `welcome` is on its way, not lost.
- **Notices of the room** ("Alex came in") stand where `toastPlace` says: never on the video, never on the message field.
- **What a person may not do is not offered** (`words.ts` `mayOf`); the server decides anyway. In host mode that is also "Next"
  (the line at a video's end, the cards for a video that plays elsewhere or will not open); a video that ends still says so (`end`).
- **Votes:** the server tells how many, never whose. Mine are remembered for the visit (`session.vote`).
- An old build (`app-config.ts` `mustUpdate`) sees only "please update".

## The first screen, the invitation, the icon (cards APP13, APP47)
- **The hall of the newest room** (owner's pick of 1 Jan 2027; `ui/hall.tsx`, every measure in `ui/hall.ts`): a screen between curtains, two rows of seats seen from behind. `hallOf` lays it out for any width and height: the front row has
  five to nine seats and mine in the middle ("You"), a low place has no second row; `seated` puts the friends who are in the room beside me first, then into the second row, `more` counts who shares the last seat ("+3") (`hall.test.ts`, many windows). They are `figures` (`assets/figures`, `npm run pictures`): the
  drawn avatars without their round ground and what is drawn on it. Nobody there: Stub keeps the seat next to mine. What is on in the room stands on the screen; nothing on: a night train goes by, rests, comes again, and waits while another page is open. Moviemigo cannot be reached: the screen is dark and Stub is sorry.
- The curtains open once per start of the app. "Reduce motion": they are open, the train stands. The hall is a picture of what the words under it say, so a screen reader passes it by; a tap on it goes in like the button.
- Its colours are `stage` in every look (`looks.ts`): worked out of the look's own colours in `dress`, by hand only for the light look; `theme.test.ts` holds the words on the screen and "You" at 4.5:1. It has no edge on the page because `Ground plain` is one dark
  wall and the curtains and the floor go into that colour.
- **The words need no estimate:** the page is one column; the words and the buttons take what they need, then the hall gets its least height, then the lists; what is left is the hall's (`Auditorium` measures it, under 106 it stays away). The largest letters on a small phone, or a shared video on one that has rooms to pick from: no hall (`bare`). A lying window has the hall on the left and
  the words on the right (`beside`); a lying phone (`low`) has the room's name where ours stands and no tickets.
- `buttonRow` in `fit.ts` gives the three buttons the widths their words need; if they still do not fit, the letters get smaller, never cut. `Words even`: two lines about as long as each other (Android).
- **Your other rooms** are small screens (`ui/small-screen.tsx`), lit with the friends' heads where somebody is in, with the play mark when something is on. A long press (or an action of the screen reader) forgets a room, the big one too.
- **Which rooms are asked for** (`useHome` in `index.tsx`, `askNow` in `core/who.ts`): the one in the hall every 20 s, the other ones of the newest six once a minute. What is said about them: `waitWords`, `countWords`, `nowWords` in `core/who.ts`.
- **"Shorts"** (card APP40; the goal `shorts` in `go.ts`, `core/begin.ts` `onceIn`): makes a room, the ticket as always, and once I am in the popular row starts, as the website's own door does. Only once, and never over something that is already on.
- **An invitation tears along its dotted line from either side** (`ui/tear.ts`, `TearLine` in `ui/ticket.tsx`, `app/ticket.tsx`): half the way is enough, less closes it again. The round button and "Just come in" tear it too. Nothing
  connects before it is torn. "Reduce motion": the line goes with the finger, nothing turns or flies. Whoever comes back from the name page finds it whole.
- **The icon is Stub's face** (`scripts/stub-icon.mjs` draws it from the mascot, `npm run icons -- <chromium>` makes the pictures): Android's front, back and one-colour picture, the iPhone's and the opening picture.
  `stub-icon.test.mjs` keeps the face inside the circle every launcher leaves.

## Shorts (step 4, `src/room/shorts/`)
- **Two views** (`roomLayout`): `short` fills an upright phone's width, with a strip under it; `short-chat` is the smaller one
  with faces, buttons and chat. The small one also comes for a sheet, a table, the keyboard and a question's card, because
  nothing of ours may lie on the video. A tablet and a lying phone keep one view; on an upright tablet "Previous" and "Next"
  stand under the Short. On a small phone the whole "Add" sheet scrolls (`low` in `find.tsx`), else the topics had no room.
- **Moving on and back** (`session.next`, `session.prev`): the message names the item it is meant for (`from`), so two people who
  swipe together move the room once. My own player stops at once and waits for the answer; without one it goes back to where
  the room is. "Previous" is only certain when this phone has seen the Short before (`sureBack`); otherwise nothing turns
  until the room says that there is one (else the notice `first`).
- **Pages** (`pages.ts`, `pager.tsx`): Shorts lie under each other, each with YouTube's picture; `at` = where the window looks,
  `here` = where the room is, `lies` = where the player lies. My move turns the window at once. The player comes to the new
  page only when it has let go of the Short before (`player.shows`, from the page's message `opens`): it never plays where
  nobody can see it, never shows the old picture on the new page, and nothing lies over it. YouTube's own dark loading
  screen may be seen for a moment; hiding it would be against its rules.
- **The roll** (`Roll` in `pager.tsx`, who is named: `seams` in `pages.ts`): between two pages lies a perforated strip, 44 points high, outside the
  window at rest and never on a page. While the page turns (0.62 s, slow at the end, so the name can be read) it says who turned it, "Up next" if the
  Short was over; at rest it holds what my finger would do, or that only the host moves on. `mover` gives strip and row the same person at the same moment.
  From my own move to a film the window jumps (`APART`), else the film slid in backwards. "Reduce motion": no slide, no strip.
- **The strip** (`strip.tsx`, words in `pill.ts`): the swipe is heard from the video's lower edge down, never on the video. The page follows
  the finger up to 40 %. A swipe counts only for the page it began on, and not within 0.4 s after somebody else's move
  (`meantBefore`). A tap whose finger was lifted elsewhere is a swipe that a slow phone has lost.
- **A faster start** (`page.ts`, "warm"): the room holds a new video's start for a moment. Meanwhile the page plays it without
  sound, stops at the first picture and starts with the room. Never without a start that is coming: a paused room only
  gets the picture.
- **The look in which a Short never ends:** YouTube gives some Shorts another look, and there a video turns over to its start
  without the state "ended". `page.ts` (`watch`) sees the jump from the last 0.7 s to the first second, stops it and
  says "ended" itself; a jump of ours to the end counts as the end too. Only up to 181 s (longer videos are no Shorts), and
  never while YouTube still tells of the video before (`old`) or knows no length yet: that once ended films nobody had seen.
- **A room that stands past the video's end** (everybody's phone was locked): YouTube begins such a video at 0. `bridge.ts`
  (`strayed`) takes that for a fresh start, not for a person's jump; the engine then brings it to the room's place, which is the end, and the next one comes.
- **A row that never ends** (`shorts-feed.ts`): the room says what it follows (`RoomState.feed`), one person's phone or tab keeps the
  queue filled, by the same rules as the site's (`apps/web/src/ui/shorts-feed.ts`); when they leave, the first one still here goes on.
  With a locked queue it waits, and the queue says so. Topics (`topics.tsx` in "Add") use the site's daily pool, which costs no search. The queue says what runs and has "Stop".
- **Small vibrations** on a turned page and in games: a switch in the settings (`unfelt` in `phone.ts`).
- **Checked by** `npm run room` (moves, the row, the hand-over) and by hand on an emulator (plan, "What was measured").

## People, safety, the host (step 2)
Nothing here needed a change of the server.
- **"Block for me"** (`shared/blocks.ts`, the website's too since BLOCK2) counts in one room and stays on this phone; nobody is told. **The store leaves blocked people out**
  (`RoomState.blocked`): their lines, private words, reactions and the light. The person stays in the list, dimmed and marked
  "Blocked". Whom a person is now it learns from the list of people and from who wrote what. "Unblock" brings back what they wrote meanwhile. A new screen that shows somebody's words asks the store, never the messages.
- **A person's menu** (`sheets/person.tsx`) opens from the list and from a name in the chat, there also for somebody who has left (block and
  report only). It shows what may be done now: the buttons follow when the host changes or the person goes. "Remove" and "Make host" look the person up
  again at the press, because the server says nothing about somebody who is no longer there.
- **A report** (`shared/report.ts`) is what the site sends: room, name, that person's last five lines, reason, note. The server knows four reasons; "A child may be
  at risk" and "Someone is in danger" go as `other` with that sentence in English first in the note. What was typed stays until it is sent, and the sheet
  cannot be closed on the way (`held`); if we cannot be reached, our e-mail address stands there. At the end the host can remove that person, a guest can leave.
- **A private word never becomes a public one:** `draft.ts` keeps one text for everybody and one for the reader; the X brings the public one back and
  drops the other. If the reader leaves, sending is closed until the X is pressed; a word that was refused or whose reader has gone comes back as private
  (`unsent.to`). When the line died with one on it, that is said (`private_unsure`), not sent twice.
- **The room's rules** (card APP27; `sheets/about.tsx`, which rule stands where and who may change it: `rules.ts`, by the site's own `settings-access.ts`) stand in three groups, each rule with one sentence: the room, "While
  watching" (next by itself, 3-2-1, wait for whoever loads, repeat a Short) and "Who may do what". A guest sees all of them and reads under the group's name that only the host changes them. "Only the host shares a screen" is among them since card APP48.
- **The time between two emojis** of one person (`settings.reactionGap`): the server drops one that comes too soon without a word, so `session.react` keeps the time itself and the room says how long it is.
- **Speed** (card APP27; `session.speed`, the site's `rate` message): a small button beside "Pin this moment" opens the speeds YouTube has; it counts for everybody, only where I may steer, not for a Short. A guest reads it when
  it is not the usual one. Whoever changes it in YouTube's own gear changes it for the room too (the engine's `ratechange`).
- **The screen stays on** while the room's video plays and the app is in front (`useAwake`, `expo-keep-awake`); after a pause the phone's own time counts again. A development build always stays on, so this can only be
  checked on a release file: `adb shell "dumpsys window | grep mHoldScreen"`.
- **The host:** "Removed people" in `sheets/removed.tsx` (the server sends the list only to the host). Name, "Keep this
  room" and "Make host" only for the real host, not for who stands in.
- **What cannot be taken back asks first**, on a card of our own at the lower edge, never over the video (`ask` in `ask.ts`; `tell` has one button). One question at a time; a second tap already on its
  way does not answer the next one. Beside the card, or Back, is "no". `AskCard` in `_layout.tsx` shows it over any page.

## The ticket after an evening
The owner's pick of 23 Dec 2026: a ticket with the date, the people and what was watched, on this phone only.
- `evenings.ts` writes it while the room is open (`visits.ts` feeds it; saved once a minute, so a phone that ends the app loses at most that). Ten minutes together with somebody who is awake make an evening; time asleep in
  the background does not count. The same room again within three hours goes on with the same evening, also when the ten minutes were not full yet
  (such a quick look is kept, unseen, for just those three hours). People this phone has blocked are not on it. At most 60 are kept.
- Leaving by oneself (`goHome(true)`) opens `/evening` when there is a new ticket, or when the old one has grown by half an hour; being removed or losing the line never does.
- The first screen shows the last twelve in a row (`evening-stub.tsx`), not in a low window. A tap opens the ticket: Share, "Throw it away" (asks first), Done.
- **Share** sends words, never the room's address (`evening-words.ts` `toSend`, held by a test). On Android a picture of the ticket goes with them (card APP30): `ui/evening-print.tsx` lies beside the screen, `sharePicture` in `modules/phone` draws
  that view into one PNG in the cache (always the same file, gone with "Delete my Moviemigo data") and lends it to the app somebody picks. Without the video's thumbnail: that is YouTube's, not ours to hand on.
- **What YouTube's page told us (a video's title and id) is dropped after 30 days** (YouTube's developer policies, III.E.4.d); the ticket then says how many videos it was. "Delete my Moviemigo data" clears the tickets too.
- Diagnostics → "Write three tickets" makes some to look at.
- **The back of a ticket** (card APP45; `packages/shared/src/moments.ts`, `ui/evening-back.tsx`, `ui/evening-paper.tsx`): when the evening's recap was shown while this phone was there, up to four of its lines ("Chattiest: Sam, 7 messages") are kept
  with the ticket (`Evening.loud`), never one of a person I blocked, never a video's title. A tap on the ticket or "Turn it over" turns it; with less motion asked for it changes at once. What is shared stays the front.

## The evening's recap (card APP45, `src/room/recap/`)
The website's recap (`reference.md` "Session recap") in the app's own drawing. The server, the facts (`chooseFacts`) and the group photo's timeline are the same code, so both say the same of the same evening.
- **Where:** in the video's place, instead of the player (the room pauses for it), so nothing of ours lies over YouTube. `use-recap.ts` says what runs, `core/recap.ts` `partOf` which part of it (3-2-1, scene, get ready, smile, photo) from the
  room's clock alone: whoever comes late is where everybody is. `show.tsx` draws it, `sign.tsx` the cinema sign, `backs.tsx` what moves behind it. A tap goes on or back **only for me**, a resting finger holds it; the photo brings everybody together again.
- **The page** (`sheets/recap.tsx`, from "About this room"; a small gold light on its button once it is ready): the time together, "Show it to everyone" for the host, "Ask the host" for the others, the photo, and earlier evenings, which play only for me. The app never starts it by itself.
- **The group photo:** Premiere only (`packages/shared/src/recap-photo-art.ts`: its lines and places, one drawing for the website and the app; the website's other two designs stay there). Ten seconds before it everybody is asked: camera, drawn face, not me.
  The first choice is the website's (a camera that is already on), with one difference: **a camera is only used when its owner had the question on the screen.** Another page open, the recap closed, the phone in the pocket: the app answers "drawn face" for them (`unasked`).
  `photo.ts`: one picture of every camera I see (`onePicture` in `modules/phone`), taken once a second while everybody smiles and at the click; a camera too slow for the click is there as it was a second before. **After the click no camera is read any more**
  (`isLate`): who opens the recap later sees drawn faces. People I blocked are not in my copy.
- **Where the photo stays:** in this phone's memory until I leave the room. "Share" and "Save" (`print.tsx`) draw it once at 1680 × 945 beside the screen, a moment after the click, because that drawing holds the phone for about a second; `Picture.toGallery` puts it into
  `Pictures/Moviemigo` (Android 10 and later, no permission; below that the button is not there).
- **What waits:** titles in earlier recaps older than 30 days are left out (`aged`; the server drops them too, `freshenTitles`).
- **Checked by** `npm run room` (asked for, too early, shown, the same facts for two phones, "not me", the click, kept as an earlier evening) on a server with the lab's powers, and by hand on an emulator: upright, lying, tablet, small phone with the largest letters, over an open game.

## What it is for, privacy, thanks (card APP28)
- **"What is this?"** (`app/about.tsx`, texts `what.*`; from the first screen and the settings) shows it instead of telling it: two little phones, a tap on
  one stops both (`ui/same-moment.tsx`, our own drawing, nothing is loaded), seats, a ticket (`SlipPaper` in `ui/slip.tsx`, shared with the evening's stub).
- **The settings' groups:** language; "In a room" (vibrations, sounds, hands, flying emojis, party lights); "Safety and privacy" (the people I blocked, privacy, terms); "About Moviemigo" (what it is for, help, questions, the work of others); delete my data. The pages open on the site, in the app's language.
- **`privacy.html#phone-app`** says what the app does differently from the site. Whatever the app starts to keep or send changes that section first (both languages).
- **Thanks** (`apps/web/public/app-notices.txt`): the licences of everything in the app, written by `node scripts/notices.mjs` from the bundle
  (needs the development server). A test fails when `package.json` has a library the page does not name.
- **Search says whose results they are** (`Source` in `sheets/find.tsx`: YouTube's own logo, unchanged, and a link to its terms).

## Settings and "Delete my Moviemigo data"
- Plain rows in the phone's own colours and font, light or dark (`plain` in `theme.ts`); the rest of the app wears the chosen look. From the first screen
  or my own row in a room.
- **The room stays open behind any other page, its YouTube page does not:** YouTube must not play where nobody sees it. Back in the room the
  video comes at the room's second, and nothing goes to the others.
- **Another name** counts for new rooms and for the one that is open, not for the others I was in.
- **Delete** (`deletion.ts` the order, `forget.ts` the rooms, `phone.ts` the phone): runs once and goes on when its page is closed. Leave the room, go into every room of mine and stop keeping it (the server deletes it a day after
  everybody has left), then clear the phone with its secret, the pictures of videos and what YouTube's page left in the app (`clearTraces` in `modules/phone`). The store's
  file is written anew, because deleted entries stay in its free pages. Rooms that did not
  answer (or did not know me, while the key store is locked) are counted and said before anything on the phone goes; the others are let go of already, and the question says that too. The language stays.
- `search` switched off in `app-config.json`: Find takes links only and says so.

## Move to another phone (card APP55)
- Settings → "Move to another phone" (`app/move.tsx`): this phone shows six digits, or takes the ones another device shows. The line, the server and the
  shape of what moves are the website's (`reference.md` "Move to another device"), so app to app, app to website and website to app are one thing.
- `core/move.ts`, pure, tested with a made-up line (`move.test.ts`): `myThings` turns the app's own stores into the website's keys and back,
  `createMover` is the order of the steps. **Two yeses:** whoever shows the code, before anything leaves; whoever typed it, before anything is written.
- **Never leaves:** the browser key and the host keys, who I was in a room (`me`), faces, reminders, tickets, blocked people, settings. Only `MOVE_KEYS` can be asked for.
  A list that says "mine" does not make this phone the host; the page says so and how to hand the room over.
- **What arrives:** rooms this phone does not know join the list, a name and a face count only together and only if there are none here, emojis join until the shelf is
  full, a solo game's save comes if it got further (`mergeMove`), at most 50 000 characters, and is kept under the website's key until the game is in the app.
- Leaving the page closes the line; the code is worth nothing then.

## Themes and fonts (card APP46)
Settings → "Look" (`src/app/looks.tsx`): the app's own look ("Default") or one of the website's ten themes, and one of its fonts. What is touched is on at once, everywhere, and only on this phone
(`src/core/wardrobe.ts`, kept as `look` and `letters`; "Delete my Moviemigo data" takes both off).
- **`looks.ts`**: a dark look is the app's own colours turned to another hue at the same brightness (`dress`), so what is readable in one is readable in all; Balcony (`matinee`), the light one, has every colour written down.
  `theme.test.ts` goes through every look: text on every ground, on the light and under the party lights 4.5:1, boards 3:1, the eight name colours told apart, a friend's name in the same hue in all of them, and no two
  dark looks with the same light. By day (`worn.light()`) the light on a face is weaker and the line where it waits is not drawn.
- **How a look is put on:** `wear()` in `theme.ts` writes the new colours into the same objects (`color`, `beam`, `font` …) and makes every style again. So a style that has a colour or font is made with
  `sheet(() => ({ … }))`, never `StyleSheet.create`; a screen and every `memo` part that draws colours calls `useWorn()`; no colour is copied into a constant when a file loads or read inside a worklet. `worn.test.ts` reads the
  source and names whoever breaks one of these.
- **What keeps its colours in every look:** tickets, the mascot and the pieces of the games (`paper`: they are our sign), the recap's stage, a friend's shown screen and the boards (`film`, `drawn`; words on them stand in
  `<OnDark value>`), the settings (`plain`).
- **The mascot is dressed for the look** in empty and waiting moments (`<Stub inLook>`, the costumes of `docs/internal/design/mascot-3/costumes/` through `npm run pictures`);
  they smile, so where something went wrong (`sorry`) it stands there without one.
- **Fonts** are single weights from `@expo-google-fonts/*` (OFL, texts beside them), named after their PostScript name, which both systems look for; a new one goes into `app.config.ts` too (a new build). "My phone's font" is offered on Android only.

## "Share" from another app (Android)
`ShareActivity` (its own page without a picture, open to every app) takes one text of at most 2000 letters, keeps it in memory and
opens the app the normal way. So the phone never remembers a shared text as the reason the app runs, and no old link comes back.
The first screen asks for it when it appears and whenever the app comes forward; `shared-link.ts` decides, a tap does the rest:
a video waits on a card ("Which room is this video for?") until a room is entered, and in a room Find opens with it; an invite
leads to its ticket, inside a room only to the hint to leave first; other sites and plain words say why nothing happens.
We did not take `expo-sharing` for this: it hands the old text back when the phone rebuilds a closed app (read in 58.0.24).

## The table games
`src/games/`, design and choices in `design/mobile-app-games.md`. Six boards (one `classics` table), Draw & Guess, Quiz, Five Frames Duel and Sea Battle, the site's server unchanged.
- **In the room:** `visits.ts` makes the desk with the session and closes it first. `room-screen.tsx` puts `TableRow` where `rowPlace` says (taken from the chat; not while somebody writes) and, while `front`,
  `TablePlace` over the window. The player keeps its one place in the tree and lies above the table: the table's frame calls `onVideo` in a layout effect (a place, `null` = rests, `undefined` = the room's own
  place counts again), so nothing is painted in between and a kept video is never loaded again. A page that was taken away comes back at the room's second and sends nothing (`test/room.check.ts`).
- **Android's back button** (`back.ts`, `useBack`): the last thing opened closes first: a table's menu or sheet, the table, the room's sheet, then "leave the room?".
- **`desk.ts`** (`createDesk({ room, sit })`) is the one table this phone is at. It lives beside the room's session, outside the screens: going back to the room keeps
  the line and the seat, `front` says whether the table or the room is on the screen, `news` why a table went away. The host, and whoever opened a table (`mayShut`, as on the server), closes it in the list of games (`shut`; asked first where somebody else is at it). `sit.ts` makes the session of a kind of table.
  `silent` (`shared/silent.ts`) has the names under which a table may know the people this phone has blocked (the room's `blocked`): a table has ids of its own and keeps the name
  somebody sat down with. Draw & Guess leaves out what they write (`heard`), on the screen and for a screen reader; that they knew the word stays, the points come from it.
- **`line.ts`** is the connection (`openSocket`, hello, keepalive, comes back by itself). Each game has a `*-store.ts` (messages in, one state out, no React), a
  `*-session.ts` (what the screen may do) and a `*-layout.ts` or shape (rectangles, whole numbers).
- **`table-screen.tsx`** is the frame of every table: way back, name, menu, rules, leaving, "Connection lost" (over the chat's row on a phone, never over a name).
  `table-layout.ts` says where the game, the video, the chat's row or panel stand; the video is whole and at least 200 x 200, or `null` and then YouTube's page is taken away.
- **The video above a board** (APP14): it stays by default wherever `canKeep` (each board's `least` square with the video over it; the test sweeps over ten thousand windows). The button in the top line (`either`: a video is on, it fits,
  not a phone's Quiz, Duel or drawing) switches `keep`; `wholeBoard` in `phone.ts` remembers it. `boardPlaces` puts the two plates into one `row` when that keeps the squares large enough; such a plate is `isNarrow` (sign on the face, brief lines `*.brief`).
  Without the chat's row the top line has the chat button; `newFor` (`room/chat-lines.ts`) gives it its dot. `chatSheet` opens the chat at the right edge of a lying tablet and the game moves over (`aside`).
- **`collapsable={false}`** on a view that gets its ground only later (a plate whose turn comes): Android (React Native 0.88) otherwise leaves it out and draws it with square corners when it comes back.
- **Boards:** `match/boards.tsx` is the list (shape, rules, pieces); `single-board.tsx` (tap), `pair-board.tsx` (from–to, tap or drag), `backgammon-board.tsx` (upright on a
  phone, lying where that gives larger squares). `touch/aim.ts` finds what a finger means: the nearest place that can be played.
- **A move shows at once** (`ahead`) and is taken back if the server refuses it.
- **Five Frames Duel** (`duel/`): `duel-store.ts` keeps the letters of the row being written; a guess on its way (`sent`) holds the keys until the table has judged or refused it, and the state
  says after a broken line whether it had arrived. `duel-layout.ts` has the places, the key rows of both languages and `boardsGrid` (every board beside each other). Without a time limit the table's `left` is somebody's idle minute (G9-5, `reference.md`): each message sets it anew instead of only ever shortening it.
- **Sea Battle** (`sea/`): `sea-store.ts` keeps my fleet as I put it (`moved`) until the table says the same, and decides which sea is shown (`seaShown`), whose I shoot at (`targetOf`) and how long the last one stays (`holdFor`). `turnEndsAt` is the idle minute of the turn (G9-5): `LastSeconds` (`time-bar.tsx`) shows its last 20 seconds beside the line, `mayWake` offers "Give them a minute" once nobody has played for a while.
  `touch.ts` has the finger's rules without a screen: which ship, where it lands, how it turns, which square, where the glass stands. `sea-layout.ts`: one sea or two. The aim goes to the others only with three or more
  people, at most every 160 ms (the table takes eight messages a second from one person). The view that takes the finger is the sea itself; its drawing is `pointerEvents="none"`, because a drawing that goes away under a finger takes the touch along.
- **`feel.ts`**: `src/hand.ts` gives it the phone's touch feedback (`expo-haptics`; on Android only the call that needs no permission). "Reduce motion" through `still.ts`.
- Checks: `npm test`; `npm run room` plays every game with two phones on a real server (`test/games.check.ts`).

## The games alone (card APP23)
Design: `../design/mobile-app-solo.md`. Rules, prices and saves are the website's (`packages/shared/src/games/`), the saves lie in the phone's plain store under the website's names, so "Move to another phone" takes them along.
- **`desk.ts` `solo`:** a game alone is only ever in front; `alone(game)` opens it, going back closes it, because everything worth keeping is written down at once. A table may wait behind it. Nothing of it goes to the room.
  `solo/solo.ts` is the list (`SOLO_GAMES`) and makes the sessions of one room (`createAlone`); they learn from the room who is there (`friendsIn`) and nothing about what is on. `solo/kept.ts` holds a save open while a game grows; what another phone brings meanwhile is not written over. `TablePlace` gives it the same film, chat row and way back as a table; `TableScreen` with `solo` has no "leave the table".
- **Five Frames** (`solo/frames/`): `frames-store.ts` (no React; the word lists are read when it is opened; language and category under `fiveFrames:lang` and `fiveFrames:cat`; a new day is noticed every minute and when the app comes back),
  `frames-layout.ts` (line, seven tickets, keys; the film fits above them from 360 x 780), `tickets.tsx` (a guess is a ticket), the keys are the duel's. The copied result has no letter in it.
- **Window Garden** (`solo/garden/`): `garden-store.ts` steps the shared rules every 2 s while somebody else is in the room, from its first opening until the room is left (on the website: open or put away), with no title of a film. `garden-layout.ts` (window, line, shelf; `spoutAt` keeps the can off the film),
  `art.tsx` (the eight plants, pots, packets, views; drawn for the phone, always evening), `can.tsx` (a drag from the window or the shelf holds the can), `tray.tsx`, `book.tsx`. A cutting is the room's message `gift`; one that comes is kept also while the garden is closed (`RoomState.gift`).
- **Snack Bar** (`solo/snack/`): `snack-store.ts` steps the shared rules every second, as the garden does. Unlike on the website a guest stays until served (up to three, seats in `snack-layout.ts`); a tap on a stand goes to whoever wants it, else over the counter. Nobody who is in the room has a guest's face.
  Every serve is a `tip` for the room's jar (`RoomState.tipJar`, its `until` on this phone's clock). The website's three separate taps (counter, guest, buy) are two: the picture serves, the gold tag below buys. `stands.tsx` holds the website's drawings, `scene.tsx` the foyer (other colours in every cinema), `office.tsx` recipes, staff, cinema and badges. Left out: the manager's report.

## The player's walls
The web view is treated as a stranger, because adverts and redirects run in it.
1. The page is ours, inside the app, with a content policy: scripts only ours and YouTube's, frames only YouTube's player.
2. A message counts only from our page's address, with the random key of this page, with sensible values, at most 40 a second (strangers do not count into the 40). A state names its video, so the time of the video before is not taken for the new one's.
3. `plugins/safe-webview.js` changes the library's code before each build. Android: microphone, camera, place, file picker,
   downloads and dialogs always refused; the whole view cannot move; frames cannot reach the app; a new window needs a tap,
   hands over one address and is thrown away. iPhone: dialogs, and messages from frames. The library's version and each
   changed method's fingerprint are fixed: **a new version of `react-native-webview` stops the build** until somebody has
   read its code. Each wall leaves its own word in the finished file, and `check-apk.mjs` looks for every one.
4. A page that takes the view's place anyway (a form can) is closed and the player says "YouTube did not open".
5. Links open in the phone's browser, only after a tap, only ordinary `https` addresses, one every 1.5 seconds at most.

Proof: the hostile page (`src/dev/hostile-page.ts`) in a development build, results in the pull request of card APP2.

## Vimeo, video files and the radio (cards APP44, APP57)
`src/core/playable.ts` says what this phone plays (`playableOf`): YouTube, Vimeo, a radio station and a file over `https` (`.mp4`, `.webm`, `.m3u8` …).
Each film that is not YouTube's gets a page of its own (`src/player/film-page.ts`) in the same locked web view, behind the same
gate (`messages.ts`, `film`), and speaks YouTube's numbers (-1, 0, 1, 2, 3, 5), so `bridge.ts`, the room and the engine know no difference.
- **Vimeo:** its own player with its own bar, title and maker's name, `dnt=1`, spoken to in the words of its own library. It loads
  nothing before its first play, so the room's second is told together with that play. A mistake without a command gets 8 seconds
  (Vimeo tries a protected copy first and then another one; DRM stays refused by our walls). A play that comes although we took it back is
  paused again and is nobody's press. Sound that Vimeo took away to get started is given back once.
- **A jump of ours that still loads:** the page says "loading" and the old time until it is there, as YouTube does. With the new time
  at once, the engine took the wait for a delay and jumped again and again.
- **No picture:** `src/room/still.tsx` shows a film icon and the short name of the place in the queue (Vimeo's picture only in the
  "Add" page, where its maker's own answer names it).
- **A file:** the phone's own `<video>` with its bar, no download, no referrer. A file somebody else put on waits for one yes for each
  address (`films.waits`, in the parts `useAsks`): whoever owns the place sees the phone's internet address. Who adds one reads the
  same first. While it asks, starting the room for everybody is the quieter button.
- **A file that has never played** says "stands ready" (5) and the second it was put to, never "over". Its bar works already: a second
  that is not the one it was put to is a person's, so from then on it says "paused" and its own time, and the room hears of it.
- **"Add" over the keyboard:** while a chosen link is being changed under a video, "Play now" and "Add to queue" step aside; both
  would lie over the field. They come back with the keyboard's "search".
- **A radio station (card APP57):** `{kind: 'radio'}` gets such a page too. What is on it is ours: a record (`RECORD`) that is one
  button. "On" opens the stream anew (what is on the air now), "off" takes its address away, so nothing more is loaded. It has no
  second to go to: the page's time is a clock that only follows the room (the website's `players/radio.ts` does the same), it never says
  "loading" (the ring around the record does), and it has one speed, no moments to pin and no "everybody to me". A stream that ends
  after ten seconds or more is opened once more; one that ends at once, or does not open, is "stuck". It asks like a file (`direct`).
- **Searching beyond YouTube (card APP57):** the sheet "Add" has a row Shorts, Videos, Vimeo, Radio (`Kind` in `sheets/find.tsx`).
  `site.vimeo` and `site.radio` ask our own server, which checks; `parseVimeoAnswer` / `parseRadioAnswer` check again. Vimeo is
  named only when `GET /api/vimeo/status` says that our server can search there. Stations are lines, not tiles: they have no pictures.
- **Not in the app, "Watch on the website" stays (28 Dec 2026):** Twitch (its player must be at least 400 × 300, an upright phone has
  no such place), Kick (no official way to steer its player), SoundCloud and TikTok (their rules do not say clearly that an app may).

## Build and test
```bash
cd apps/mobile && npm ci                      # its own packages and lock file, not part of the site's workspaces
npm test && npm run typecheck && npm run bundle
npm run room                                  # needs a local server on :8787 (or ROOM_SERVER=http://…)
node scripts/android.mjs release --abi x86_64 # .bundle/moviemigo-release-x86_64.apk; phones need arm64-v8a
node scripts/check-apk.mjs .bundle/moviemigo-release-x86_64.apk
node scripts/android.mjs dev --abi x86_64     # with the diagnostics page; check-apk.mjs … --dev
```
- Needs Java 17 and the Android SDK. `android/` is made new by every build and never edited; what must change goes into
  `app.config.ts` or `plugins/`. On Windows the build runs on a free drive letter and shortens C++ names (260 character limit).
- `npm ci` before building after `plugins/safe-webview.js` was changed.
- Trying a change with Metro: close the app and open it again after every edit. A reload of the code alone leaves the room's old session
  alive; the two throw each other out of the room several times a second and the phone gets slow (28 Dec 2026). A finished app
  never reloads its code.
- Packages: exact versions, at least a week old, no install scripts (`.npmrc`).
- Without a key the build is signed with the public test key: good for trying, **not for giving to anybody**. With `MOVIEMIGO_KEY_FILE`,
  `MOVIEMIGO_KEY_PASSWORD` (and `MOVIEMIGO_KEY_NAME`) in the environment it gets that key; a file inside the repository is refused, and so is a finished file that carries the test key all the same. The real key is not made yet.
- CI: job `mobile` (types, tests, name and address checks, both bundles, the room check; also when the server changes) and, when the app itself changed, `mobile-apk`
  (builds and looks into the finished file; a failed download is tried once more; only a run on `main` keeps what Gradle fetched). A change only in `apps/mobile` neither tests nor releases the site; a change in
  `packages/shared` runs the app's checks too. A failed app job stops its pull request; on `main` it only warns, so it never
  holds back a release of the site.
- The site's root `workspaces` list names its folders (`apps/web`, `apps/server`, `apps/extension`): a new site package is added there.

## Diagnostics instead of Test Lab
A development build (`APP_VARIANT=development`) has a "Diagnostics" line on the first screen: the player with its messages,
the hostile page, both languages, and "Facts over the room": this phone's clock against the server's, the video's second against the
room's, YouTube's last report (`src/dev/room-facts.tsx`). Every other build does not contain them (`metro.config.js`);
`check-apk.mjs` looks. It also names every part other apps may open: the app, "Share", Android's profile installer.

## Voice (card APP37)
The voices go from phone to phone with the site's own engine (`packages/shared/src/voice-p2p.ts`, unchanged), so app and browser hear each other. The server only says who is in voice.
- **`core/voice.ts`** (`createRoomVoice`, one per room, made by `room-session.ts`; no phone in it, so it is tested whole) decides: when the phone is asked for its microphone (only by the tap that needs it), who is heard and how loud, who talks (a look
  every 250 ms while the app is seen; whoever began first stands first and keeps the light, a second one gets a ring). Somebody I blocked is not in voice as far as the engine knows. With the same seat after a lost line the ways to my friends stand and only the room hears again that I talk; with another seat everything is made anew.
- **`voice/rtc.ts`** is the only file that knows the library (`react-native-webrtc`): it gives the engine what a browser would have. The library is loaded by the first who goes into voice. Its log is off: it writes addresses.
- **`Talk.kt`** (`modules/phone`): the loudspeaker, or whatever is plugged in, and a service with a note and "Leave voice", so voice goes on while the phone is locked or another app is open. A task of React Native runs beside it (`MoviemigoTalk` in `voice/phone-voice.ts`): Android stops our clocks
  without one. It begins only while the app is seen. Never audio focus: the video is not to stop for a word. The service gone = voice ends. `session.away` keeps the line open while I am in voice.
- **The library ends the whole app without `ACCESS_NETWORK_STATE`** and does not bring that permission along (found on the emulator); `apk-rules.mjs` refuses a file without it.
- **On the screen:** `room/mic.ts` (the button's look and words), `room/use-talk.ts` (what a tap does, what is said when something is wrong), `sheets/voice.tsx` (before the first time: everybody in voice can see my internet address, also if I only listen), `sheets/person.tsx` (how loud I have a friend). Under a Short the microphone
  shows once somebody is in voice.
- **Who only listened and turns the microphone on stays in voice** (card VOICE-LISTEN): the service begins anew with the microphone, then `engine.speak()` puts it on the sound line that was made both ways from the start. Does it not open, I go on listening.
- **Trying microphone and camera first (card APP52; `core/tryout.ts`, `room/mirror.ts`, `sheets/tryout.tsx`):** from the sheet before the first voice and from the list of people while I am not in voice. A dressing room mirror: my picture in it as friends would see me, and bulbs on its frame that light up from below with my voice (`bulbsOf`); four looks with a voice say "works", six silent seconds say what may be wrong. Each of the two is asked for and opened by its own tap and closes with a second one, with the sheet and out of sight; what opens after I have gone is closed at once. `tryMic` in `voice/rtc.ts`: only a line knows how loud a microphone is, so a line goes from the phone to itself, without any server and silent at its other end. Nobody in the room is told and nothing leaves the phone.
- **Tried on the emulator with the website in a browser:** sound arrives on both sides, also with the screen locked, and a friend who leaves and comes back is connected anew while it is. **Only a real phone can show:** how a voice sounds beside a film, headphones, mobile data, the battery (`../research/mobile-app/device-test.md` 1, 2, 5).
- **A quieter film while somebody talks (card APP41, Android, off at first; `quieter` in `phone.ts`):** `room-session.ts` tells the player page (`bridge.soft`, `window.app.soft`) to go to 35 % in six steps of 50 ms while OTHERS talk, never for my own words, and back to full a moment after they stop. It is YouTube's own `setVolume`, no sound of ours, and the
  page starts every video at full volume again, because YouTube remembers the last one. Measured in the emulator's web view: 1 → 0.35 → 1. How much quieter is right is judged on a real phone.
- **Push to talk (card APP41, off at first; `pushed`):** `room/hold.ts` (no phone in it) decides what a finger on the microphone means: held = open, let go = closed 150 ms later (the end of a word), a short tap only says "Hold the button while you talk", a finger that slides off keeps it open. `usePress` ties it to the button in the dock, under a Short and
  on the lying phone; while it is held the button is filled with gold. A lost line, another app or a locked screen closes the microphone. Both switches stand in "Settings", and at the end of the list of people while I am in voice. In voice the microphone also stands beside a lying phone's film (`sideWatch` in `room-layout.ts`: next to the chat button, or above it in a narrow column).
- **iPhone:** none of it yet (`canTalk` is false, the button is not shown).

## Cameras in voice (card APP38)
The pictures go the same way as the voices, in the same lines, so app and browser see each other. At most six cameras in a room (the server says `cam_full`; voice goes on), at most four pictures on the screen.
- **`core/voice.ts`** (`cam`, `turn`, `pictures`): a camera opens only in voice and only by the tap that wants it. Out of sight it closes (`away`), back in the app it opens again unless I turned it off or left voice; nothing films while nobody looks.
  A friend is seen only while the room says their camera is on and only if I have not blocked them. `pictures` = whom the screen can draw now, me too, by member; the map stays the same one while nothing changes.
- **`voice/rtc.ts`**: 640 x 480, 24 pictures a second at most (the engine makes it smaller for a weak line). Turning round keeps the line and the picture (`applyConstraints` on the same track). Whether it looks at me, and so whether I see a mirror, is
  read from what the phone really opened: a tablet may have only a back camera. **A stopped camera is only paused in this library** until `release()`; `PhoneVoice` does that after the engine has let go.
- **Who is seen** (`room/stage.ts`): one row of three; a second row only with a fourth camera, because it is the chat's place. My own camera always has a place, then cameras, then faces; whoever begins to talk takes the place of whoever has been silent longest, nobody after less than five
  seconds. The rest is a number on the last friend's picture (`countOn`: my own has the button in its corner).
- **Where** (`layout/cam-grid.ts` `gridOf`; `faces: 'cams'` in `room-layout.ts`): on an upright phone under the video, which never gets smaller for them; two lines of the chat always stay. Beside a lying phone's film and on a tablet they take the faces' place, as many as fit (`gridUpTo`: at least two; one alone of several would say less than the faces); on a long phone two stay there above "Play for everyone" too; under a lying tablet's film they have all the room there is. While somebody types, reads all
  messages or watches a Short, the drawn faces stay. **Never more pictures than places** (`cams.tsx`): one too many would stand on YouTube's player.
- **How** (`room/cams.tsx`): the phone draws a moving picture in a surface of its own under the window, with sharp corners; a frame 5 wide with round corners covers them and is gold for whoever talks. `voice/picture.tsx` is loaded late: it brings the library along.
- **One larger, one hidden (card APP41):** a tap on a picture makes it large and the others small beside or under it (`bigIn`, `spotsOf` in `cam-grid.ts`; the chat keeps its two lines), another tap makes them equal again; no row says "larger" where it would not be. The large one never loses its place to somebody who talks. Holding a picture opens the
  person's page ("Camera, only for you": larger, or hidden for me alone); a hidden one stands there with its face and a crossed eye, and a tap leads to where it is shown again. A small chip with the number of people on the first picture opens the list, which the faces did before.
- **One over the whole screen (card APP51; `room/cam-place.tsx`):** a button on a friend's large picture, or "Whole screen" on their page, gives it the window from edge to edge, uncut (turn the phone for a wide one). The video has left my screen meanwhile, so nothing stands on YouTube's player; the room and the voices go on. Name, microphone and "smaller" go after four seconds and come with a tap (`use-shown.ts`, the shared screen has the same). Back: the button, a pull up or down, Android's "back"; by itself when the camera closes, the person leaves or a sheet, a game or a question opens. Somebody at the door and a toast stand on the picture (`onPicture` in `room-screen.tsx`). The small pictures are not drawn meanwhile: all of them lie on one level under the window, and after the phone was turned a small one shone through the large one.
- **The button:** in voice "Camera" stands in the dock where "Invite" was (four buttons stay as large as they are); friends are still asked in from the list of people and the free seats. The list has the camera too. `cameras` in the app's switches from afar (`isOff`) turns only this off. Under a Short and while I type nothing shows me my picture, so the microphone carries a small camera (`mic.seen`).
- **Tried on the emulator with the website in a browser** (28 Dec 2026): both see each other; asked, refused, refused for good, allowed; round and back; four cameras; lying, tablet both ways, a Short; the phone itself says the camera is free (`dumpsys media.camera`) after camera off, leaving voice, leaving the room, another app and a locked screen; a new text size in the phone's settings meanwhile changes nothing.
  **Only a real phone can show:** heat, battery, mobile data (`../research/mobile-app/device-test.md` 4).

## A shared screen (card APP42)
One at a time, at most four watch, straight from phone to phone with the site's own engine (`packages/shared/src/live-p2p.ts`; `onSeen` says once per watcher that their line stands: a line of words over whatever is on my screen tells me who watches), so app and browser see each other's. The server only says who shows and who watches (`live`, `live-watch`, `live-signal`). Not tied to voice: anybody in the room may.
- **`core/live.ts`** (`createRoomLive`, one per room, made by `room-session.ts`; no phone in it) decides: whose I may watch, when it ends and with which word, what a new line or a new seat means. Out of sight **watching stops** (pictures nobody sees cost data) and begins again when I am back; **my own screen goes on**, and `holds()` keeps the line open for it, already while Android asks (its page puts ours into the background). 25 s without a picture = "did not get through".
- **`voice/rtc.ts` `createLive`, `voice/phone-live.ts`:** the picture is made smaller to 1280 on its longer side. As with cameras the library only pauses a stopped screen, so `PhoneLive` lets go of it, or Android would go on showing that it is shared.
- **`Screen.kt` opens the picture, not the library's `getDisplayMedia`:** Android gives a new picture only when something on the screen moves, so whoever began to watch while I looked at a photo saw black (found on Android 13 and 16). Ours is the library's own capturer with the last picture given again after each second without a new one, turned with the phone (the library asks our page, which stands still behind the shown app, so a film watched lying was a stamp in the middle), handed over through the library's open door `createVideoTrack`. `com/oney/WebRTCModule/LibraryThread.kt` stands in the library's package because its one thread is open only there. A no to Android's question comes back as `ERR_DECLINED` and is no fault.
- **`Show.kt`:** Android wants a service of the kind `mediaProjection` while a screen is shown. The library has one; its note is English and leads nowhere, so ours takes its place by the same id (in the app's language, a tap opens the app, "Stop sharing your screen"). The library looks for a drawing called `ic_notification` and ends the app without it. `Awake` keeps our clocks going (also for voice), `Loud` opens the loudspeaker for a friend's stream as for voices. Android 14 lets me pick one app instead of the whole screen; what hides itself from pictures (a bank's app) stays black.
- **On the screen:** `room/use-show.ts` (what a tap does, what is said), a notice above the chat (`shown`: "Watch" or "Not now", which counts for this one only; then the way is that person's page) and, while mine is seen, `showing` with "Stop". `room/live-place.tsx` stands **where the video was; YouTube's page is gone meanwhile**, so nothing of ours lies on it and the room does not wait for me; notices about the film are silent, a Short's page becomes the ordinary room. Buttons on the picture go after 4 s, not for a screen reader. "Share your screen" is the last line of the list of people; before the first time a page says what others see, and that they and I see each other's internet address. The host can stop anybody's on their page. Whoever shows something has a small screen on their face. The first-time pages (voice, camera, watching, sharing) are one (`sheets/voice.tsx` `First`): with large letters the buttons come after the words, never over them.
- **Store forms:** Google Play asks why the app uses `FOREGROUND_SERVICE_MEDIA_PROJECTION`: "the user shares their screen with friends in their room, starts it with a tap and ends it in the app or the notification".
- **iPhone:** watching works as voice does there; showing one's own needs an extension of the app and is not built (`canShow` is false, the line is not there).

## The sounds of the foyer (card APP21)
The twelve sounds the owner picked (`docs/internal/design/mobile-app/choices/sounds`, made in code). `core/chimes.ts` says what one step of the room sounds like (`chimeOf`), how loud beside a
film (`loudOf`) and how often (`createRing`: each its own gap, at most three in two seconds); `chime` in `phone.ts` plays it. My turn, a win and a wrong guess come with what the hand feels (`feel`), a ticket with its tearing.
- **The phone's own kind of sound** (`Chimes.kt`, a `SoundPool` as touch sounds): its silent switch and its volume count, and nobody asks the video to be quiet or to stop. Never while the app is out of sight. Four steps in the settings (card APP53: off, low, medium, full; `LOUDNESS` in `core/chimes.ts`, kept as `sounds` by `core/choice.ts`, which reads the old switch too); a tap on a step plays the bell that loud.
- The files: `modules/phone/android/src/main/res/raw/phone_*.ogg`, made from `node make.mjs` with `ffmpeg -c:a libvorbis -q:a 5`; 85 KB together.
- **iPhone:** silent so far (`canChime` is false, the switch is not shown).

## Hold a hand (card APP20)
In a room of exactly two (`handOf` in `packages/shared/src/hand.ts`, shared with the site: nobody away, blocked or a TV) a finger that rests on the other one's face holds their hand: `{t:'touch', on}` goes to them, again every 2 s while it rests; 5 s without a word and it is over
(`room/hands.tsx` `useHands`). Their phone hums; when both hold, both beat like one heart.
- **The same moment:** nobody tells the other when. Each phone waits for the next whole 1.05 s of the room's clock (`untilBeat`), so the beats are as far apart as the two clocks are wrong (a few hundredths of a second), whoever began first.
- **Felt:** `modules/phone` `Hand.kt` (`VIBRATE`, a permission Android gives without asking). It counts as touch feedback, so a phone that has that off stays still; every call ends by itself after about a second. On an iPhone strokes from the haptics library.
- **Seen, too** (`HandLight`): a light goes from the face of whoever holds towards the other, is whole when both do and beats with them. A phone without a motor shows everything there is to know.
- A switch in the settings (`hands` in `phone.ts`): off, nothing is sent and nothing felt. Somebody without a resting finger has it as the face's long press for screen readers (6 s).
- Somebody on the website sees a ring of light around the face and can hold back by pressing it (card APP31; `reference.md` "Hold a hand"); nothing is felt there.

## Outside the app (Android, card APP30)
`core/outside.ts` decides what is seen, `showOutside` in `phone.ts` tells `modules/phone` whenever the list of rooms or the language changes, the phone draws it (`Outside.kt`):
- **The app's icon, held:** "New room" and the three newest rooms. The same rooms stand in the phone's "share" (Direct Share; `plugins/with-share-targets.js` puts the list on the app's own page, the only place Android reads it from).
- **A reminder before a film** (`Reminders.kt`): asked for on the film's page, off by default, about a quarter of an hour before. The permission (`POST_NOTIFICATIONS`) is asked by that tap. Two inexact alarms, one for
  a phone that is awake and one that also wakes a phone lying still; exact ones need a permission meant for alarm clocks. It knows the time as it was when this phone was last in the room, moves with it, and after the phone was switched off it needs the
  app to be opened once. No word to somebody who sits in that room. On a locked phone that hides private things the room's name is left out.
- **The widget** (`FilmWidget.kt`, `res/layout/phone_film.xml`): a ticket with the next film, its room and a countdown the phone runs by itself; without a film a tap makes a new room.
- **No room's id leaves the app:** outside, a room is a key made from its id (`doorKey`), which only this phone's own list can turn back.
- **The way in** (`DoorActivity`, closed to other apps, then `throughDoor` in `go.ts`): straight into the room, because it was tapped on this phone; from "share", which any app can call, only to the room's ticket; out of another room only after a question.
- **Predictive back is not switched on:** the framework's page always holds the back button itself, so Android would never show its picture (read in react-native 0.88.2, `ReactActivity`).
- **iPhone:** none of it yet (platforms.md, part A and C); the film's page shows no reminder there and tickets are shared as words.

## Not decided or not done
- **Before the first iPhone build:** the iPhone parts of `safe-webview.js` and `modules/phone` (`clearTraces`) have never been compiled. Still without a wall there:
  the file picker (`runOpenPanelWith`, only from iOS 18.4) and the place (never give that build a location text). To try:
  the hostile page as a whole, a "click" made by a script (`a.click()`), whether YouTube accepts our address (error 153).
- **On the first iPhone build, look:** does the folder `Documents/SQLite` carry the mark "not in backups" (`modules/phone/ios`)?
- `com.moviemigo.devclient` is a stand-in; the owner picks the final app id before the first public file (spec §14). Then change it in
  `app.config.ts`, `scripts/check-apk.mjs` and `src/app/dev.tsx`. The last word must not be a real internet ending.
- A web link that opens the app at its ticket, "Share" on the iPhone, the room's other rules for the host (only on the site
  so far), own names for the two danger reasons on the server, the picture itself in a report, games of the site (the chat says where to see them), who talks as faces during a Short.
