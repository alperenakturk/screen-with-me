# The phone and tablet app (`apps/mobile`)

What is built, how it works, how to build and test it. Why it looks and behaves this way: `../design/mobile-app-spec.md`
(approved 23 Dec 2026), the pictures `../design/mobile-app/`, the research `../research/mobile-app.md`.
State: step 1 "Room" (card APP3): the way in, the room and its sheets stand and were tried on an Android emulator (phone,
smallest phone, tablet both ways, letters at 200 %, both languages) against a local server with real YouTube. **Never tried:**
a real phone, an iPhone (written and bundled, never compiled; needs a Mac), 30 minutes together, YouTube's own Share button
(only what an app sends when it shares).

## Where things are
| Part | File | Notes |
|---|---|---|
| Pages | `src/app/` | `index.tsx` first screen, `join.tsx`, `ticket.tsx`, `me.tsx` (name, face, language), `room.tsx`; `dev.tsx` diagnostics; `+native-intent.ts`: an address that opens the app always leads to the first screen, never into a room |
| Ways | `src/go.ts`, `src/phone.ts`, `src/core/visits.ts` | See "The screens" |
| Room's screen | `src/room/`, `src/room/sheets/` | See "The screens" |
| Our part inside the phone | `modules/phone/`, `src/native.ts` | Android: takes what another app shares. iPhone: keeps the store out of backups (**never compiled**) |
| Pieces | `src/ui/` | Buttons, faces, fields, sheets, the ticket, the light, the mascot. `fit.ts` knows the real widths of the title font: a name breaks between words only |
| Look | `src/ui/theme.ts` | The only place for colours, fonts, sizes; `theme.test.ts` holds text to 4.5:1 |
| Texts | `src/texts/` | `en.ts` (keys), `tr.ts`; the test compares keys and `{placeholders}` |
| Places | `src/layout/room-layout.ts` | One function gives every rectangle of a room for any window; the test runs it over thousands of windows: nothing touches the video, the player is never under 200 × 200. Typing in a low window: first faces and buttons go, then `apart` says that the message field opens on a page of its own. Smallest window looked at: 260 × 320 |
| Identity | `src/core/identity.ts` | One secret in the phone's key store; per room `HMAC-SHA256(secret, "room:" + id)`, first 32 characters = the room's `cid` (`../research/mobile-app/login-backend.md` §4a). One answer for as long as the app runs. A key store that cannot be read gives an identity for now and writes nothing; after five such starts in a row a new lasting one |
| Off switches | `src/core/app-config.ts` | Reads `/app-config.json` of the site: `min` = oldest build that may be used, one for `android` and one for `ios` (CI refuses a number above `app.config.ts`), `off` = parts switched off. No answer or a strange one = the last good one |
| Links | `src/core/links.ts` | What somebody typed or pasted: our room (only our own address, other sites have `/r/…` too), a YouTube video, another page, or words to search for |
| Remembered | `src/core/saved-rooms.ts`, `profile.ts` | At most 20 rooms with who I was there; name and face. Never sent anywhere |
| Questions to our server | `src/core/site-api.ts` | Who is in a room (`/info`), YouTube search. Answers are checked and copied, 8 seconds at most |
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
- **Checked against a real server:** `npm run room` (`test/room.check.ts`; address in `ROOM_SERVER`): phones with a stand-in
  for YouTube's page and a friend on the website, in eight real rooms at once, about 25 seconds.

## The screens
- **The visit lives outside the screens** (`visits.ts`, made in `phone.ts`): turning the phone, another text size or another page
  changes nothing about the connection. `goHome()` is the only way out; the phone's Back button in a room asks first.
- **A room's id is never in a page's address** (`go.ts` keeps where the next tap leads). Nothing connects before the ticket is
  torn or "Just come in" / "Back to the room" is pressed.
- **`room-screen.tsx` places, the parts draw.** It asks `roomLayout` for every rectangle and puts each part into its own. **The
  player keeps one place in the tree**, so a new layout, the keyboard, a sheet or a turned tablet never loads YouTube's page
  again. It is not drawn at all while a sheet takes the whole page or a low window gives typing a page of its own.
- **A new YouTube page only when the old one is gone:** `player.page` is the page's key. The session raises it when the phone
  ended the page in the background, or when it fails within three seconds of coming back; nobody sees an error for that.
- **A link that opens the app while it is open changes nothing** (`+native-intent.ts` answers `null`), so there is never a second
  room page with a second player. Two quick taps open or make a room once (`go.ts`, 700 ms).
- **One thing is said at a time** (`notice.ts`, the bar under the video): line lost, somebody at the door, "tap the video for
  sound", paused, over. A lost line is said after two seconds.
- **The light** goes to whoever acted last (`people.ts` `whoActed`) for six seconds; a reaction jumps out of their face, once,
  and never over the video. Where the faces under the light would not fit they stand in rows without it.
- **Sheets** (`ui/sheet.tsx`) stand below the video, beside it on a tablet. Only Find with nothing on takes the whole page.
  The words in the message field and the place in the chat stay while a sheet is open.
- **A message is never lost quietly:** what the server turned away (too fast) or what a dropped line swallowed comes back into the
  empty message field (`unsent` in the store). After a reconnect the session looks for its texts in the history.
- **Notices of the room** ("Alex came in") stand where `toastPlace` says: never on the video, never on the message field.
- **What a person may not do is not offered** (`words.ts` `mayOf`); the server decides anyway.
- **Votes:** the server tells how many, never whose. Mine are remembered for the visit (`session.vote`).
- An old build (`app-config.ts` `mustUpdate`) sees only "please update".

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
  the line and the seat, `front` says whether the table or the room is on the screen, `news` why a table went away. `sit.ts` makes the session of a kind of table.
  `silent` (`silent.ts`) has the names under which a table may know the people this phone has blocked (the room's `blocked`): a table has ids of its own and keeps the name
  somebody sat down with. Draw & Guess leaves out what they write (`heard`), on the screen and for a screen reader; that they knew the word stays, the points come from it.
- **`line.ts`** is the connection (`openSocket`, hello, keepalive, comes back by itself). Each game has a `*-store.ts` (messages in, one state out, no React), a
  `*-session.ts` (what the screen may do) and a `*-layout.ts` or shape (rectangles, whole numbers).
- **`table-screen.tsx`** is the frame of every table: way back, name, menu, rules, leaving, "Connection lost" (over the chat's row on a phone, never over a name).
  `table-layout.ts` says where the game, the video, the chat's row or panel stand; the video is whole and at least 200 x 200, or `null` and then YouTube's page is taken away.
- **Boards:** `match/boards.tsx` is the list (shape, rules, pieces); `single-board.tsx` (tap), `pair-board.tsx` (from–to, tap or drag), `backgammon-board.tsx` (upright on a
  phone, lying where that gives larger squares). `touch/aim.ts` finds what a finger means: the nearest place that can be played.
- **A move shows at once** (`ahead`) and is taken back if the server refuses it.
- **Five Frames Duel** (`duel/`): `duel-store.ts` keeps the letters of the row being written; a guess on its way (`sent`) holds the keys until the table has judged or refused it, and the state
  says after a broken line whether it had arrived. `duel-layout.ts` has the places, the key rows of both languages and `boardsGrid` (every board beside each other).
- **Sea Battle** (`sea/`): `sea-store.ts` keeps my fleet as I put it (`moved`) until the table says the same, and decides which sea is shown (`seaShown`), whose I shoot at (`targetOf`) and how long the last one stays (`holdFor`).
  `touch.ts` has the finger's rules without a screen: which ship, where it lands, how it turns, which square, where the glass stands. `sea-layout.ts`: one sea or two. The aim goes to the others only with three or more
  people, at most every 160 ms (the table takes eight messages a second from one person). The view that takes the finger is the sea itself; its drawing is `pointerEvents="none"`, because a drawing that goes away under a finger takes the touch along.
- **`feel.ts`**: `setHand()` gives it the phone's haptics; without it nothing is felt. "Reduce motion" through `still.ts`.
- Checks: `npm test`; `npm run room` plays every game with two phones on a real server (`test/games.check.ts`).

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
- Packages: exact versions, at least a week old, no install scripts (`.npmrc`).
- The build is signed with the public debug key: good for trying, **not for giving to anybody**. The real key comes with
  step 2 (first file for friends) and never enters the repository.
- CI: job `mobile` (types, tests, name and address checks, both bundles, the room check; also when the server changes) and, when the app itself changed, `mobile-apk`
  (builds and looks into the finished file). A change only in `apps/mobile` neither tests nor releases the site; a change in
  `packages/shared` runs the app's checks too. A failed app job stops its pull request; on `main` it only warns, so it never
  holds back a release of the site.
- The site's root `workspaces` list names its folders (`apps/web`, `apps/server`, `apps/extension`): a new site package is added there.

## Diagnostics instead of Test Lab
A development build (`APP_VARIANT=development`) has a "Diagnostics" line on the first screen: the player with its messages,
the hostile page, both languages, and "Facts over the room": this phone's clock against the server's, the video's second against the
room's, YouTube's last report (`src/dev/room-facts.tsx`). Every other build does not contain them (`metro.config.js`);
`check-apk.mjs` looks. It also names every part other apps may open: the app, "Share", Android's profile installer.

## Not decided or not done
- **Before the first iPhone build:** the iPhone part of `safe-webview.js` has never been compiled. Still without a wall there:
  the file picker (`runOpenPanelWith`, only from iOS 18.4) and the place (never give that build a location text). To try:
  the hostile page as a whole, a "click" made by a script (`a.click()`), whether YouTube accepts our address (error 153).
- **On the first iPhone build, look:** does the folder `Documents/SQLite` carry the mark "not in backups" (`modules/phone/ios`)?
- `com.moviemigo.devclient` is a stand-in; the owner picks the final app id before the first public file (spec §14). Then change it in
  `app.config.ts`, `scripts/check-apk.mjs` and `src/app/dev.tsx`. The last word must not be a real internet ending.
- A web link that opens the app at its ticket, "Share" on the iPhone, the room's other rules for the host (only on the site
  so far), pictures and games of the site (the chat says where to see them), voice, Shorts full screen, cameras.
