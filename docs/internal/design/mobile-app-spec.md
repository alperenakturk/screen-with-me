# The Moviemigo app, version 1: design document

_23 Dec 2026, card APP1. **Status: approved by the owner on 23 Dec 2026** ("I approve, start"). Step 0 is planned in `mobile-app-plan-0.md`. Why each choice was made, with sources:
`../research/mobile-app.md` and its folder. How every screen looks: `mobile-app.md` §9-§10 and the pictures in `mobile-app/`. This page says what gets built, from
which parts, in which order. Lines marked **(my call)** are Claude's choices, not the owner's; he can change any of them while reading._

## 1. What and why

A real app for Android phones, iPhones and tablets: friends open their room with one tap, watch YouTube and Shorts in sync, talk, see each other and chat. The owner wants an app that feels
like one ("not the web in an app version"), Shorts "like Reels", and something his friends can really use during the mid-year break; the public release follows when the stores allow it.

**Goals**
1. A person who has a room is back in it within two taps, with the video at the right second.
2. An app and a browser can sit in the same room; nobody needs the app to accept an invitation.
3. Shorts fill the width of the phone, everybody swipes, and it stays within YouTube's rules.
4. Voice goes on when the phone is locked.
5. A real two-part layout on tablets and foldables, not an enlarged phone.
6. Accounts can be added later without throwing anything away.

**Not in version 1:** games (the owner talks about them later), films from other sites inside the app, notifications, chat pictures, pins, speed, screen sharing, own files, other players than
YouTube's, home-screen widgets, themes. Order after version 1: `../research/mobile-app.md` §6.

**Never:** the website in a frame; anything of ours over a YouTube player; a login wall; an in-app browser; public rooms or strangers; ads, tracking, rewards for watching; a text that promises "any film".

## 2. Ways to build it

| Way | For | Against |
|---|---|---|
| **A. React Native with Expo, in this repo** (chosen) | 85 % of the shared room code runs with no or small additions; the phone's own views; changes show on an iPhone from a Windows PC; voice with the website already worked on an emulator with our unchanged code | The voice library sits on an old module system React Native will drop one day; hard faults in its Swift or Kotlin parts are hard to find |
| B. Flutter | Smooth drawing, about 10 MB smaller | The room logic is written twice and kept equal for ever; web views are its weak spot on Android |
| C. A wrapper around the site (Capacitor) | Fastest, 1 MB | It is what the owner does not want; weak voice in the background on iPhone; Apple refuses repackaged sites |

A is chosen by Claude, because the owner leaves technical decisions to Claude. **It changes to B only** if voice in the background fails on real phones with both voice libraries.

## 3. What the owner decided

First screen: his last room. Look: night with one warm light, the ticket for invitations and memories; inner pages like settings look like the phone's own. Everyone may swipe. The room changes itself
between big faces and long chat. During a Short on a phone the faces stand in the strip below, at most three, whoever is talking; on a tablet they float beside the video. Cameras are in version 1. No account,
but ready for one. Films from other sites: the phone is the second screen. After the evening: a ticket kept on the phone. Store accounts: later, by himself. All answers: `../research/mobile-app.md` §13 and `mobile-app.md` §9.

## 4. What a person can do in version 1

| Part | What it does | Pictures | Built in step |
|---|---|---|---|
| First use | Name, face, the terms, done; opened by a link: first the ticket | `phone-1` | 1 |
| Home | Last room with who is inside, other saved rooms, new room, join with a link | `phone-2`, `tablet-1` | 1 |
| Room | YouTube in sync, faces, chat, reactions, queue, invite (share sheet, QR, copy) | `phone-2`, `-6`, `-7`, `-9`, `tablet-2`, `-4` | 1 |
| Find | One box: words search YouTube, a link opens; "Share to Moviemigo" from other apps on Android. With the box empty and "Shorts" chosen: the site's topics (Popular, Music, Gaming, Comedy, Animals, Sport); a tap starts an endless row of Shorts for the room | `phone-4` | 1, topics 4 (until then a Short plays upright inside the room view) |
| People | Everyone in the room; message privately, block, report; for the host: remove (they cannot come back until the host allows it), let in. Mute and volume come with voice | `phone-8`, `-13` | 2, 3 |
| Room settings (host) | Name and "Keep this room" (step 1); "Only the host controls", "Ask before letting people in", "Lock the queue" and the list of removed people (step 2). The site's other room rules too, in three groups (owner, 28 Dec 2026: as many features as possible; card APP27) | not drawn | 1, 2 |
| Voice | Up to 8 people, goes on when locked, a volume for each friend | `phone-2`, `-9` | 3 |
| Shorts | Full width, strip with faces, "Next" and microphone; swipe on the strip or press | `phone-3`, `-5`, `tablet-3`, `-6` | 4 |
| Cameras | At most four live, the rest as faces | `phone-2`, `-13`, `tablet-5` | 5 |
| Settings | A plain page first: name, language, help and report, privacy and terms, "Delete my Moviemigo data"; the rest as drawn | `phone-12` | 2, 6 |
| Lying phone, large text, small phone | | `phone-10`, `-11`, `-14`, `-15` | 6 (a phone lying down shows only the video until then) |
| The evening's ticket | Date, people, what was watched; stays on the phone; throw away or share as a picture | `phone-4` | 6 |

**A room made on the website can hold things the app does not play** (a film page, Twitch, Vimeo, a file, radio, a table game). The app then shows a card in the video's place: the title, "This plays on a
computer", the room's time, play / pause and next. Chat, voice and faces go on. That card is also the "second screen" for films. Play and pause use the same messages as today. Tables show as one line ("Sam and Kim are playing chess on the
website").

**Where the pictures and `../research/mobile-app/features.md` disagree, the pictures win** (they are newer and approved): private messages, votes in the queue and push to talk are in. **What the app cannot show yet** from friends on the
website is never lost without a word: "Sam sent a picture. You can see it on the website."; a custom emoji becomes its plain stand-in.

**Screens not drawn yet**, built in the same style and shown to the owner in the step's report **(my call)**: the host's room settings, the topics in Find, waiting at the door, removed from the room, "please update", microphone refused, a video that may not
be embedded, a part that is switched off.

## 5. The parts

New folder `apps/mobile` (Expo SDK 58, TypeScript strict, its own lock file). Each part has one job and is tested alone.

| Part | Job | Uses |
|---|---|---|
| `core/room-session` | One room at a time: open, send, close; hands every message to the store | `RoomConnection`, `ServerClock`, `openSocket` from `packages/shared` |
| `core/room-store` | Turns server messages into one readable state (people, queue, chat, playback, settings). No React and no phone code inside, so the site can share it later. Messages it does not know are ignored | types of `protocol.ts`; rewritten after `handleMessage` in `apps/web/src/room.ts` |
| `core/identity` | The phone's secret; a different id for every room; deleting both | phone key store |
| `core/lifecycle` | What happens when the app goes away and comes back (§6.3) | store, player, voice |
| `core/app-config` | Oldest version allowed and switched-off parts (§7) | one small file from our server |
| `core/links` | Finds the room id in a link and nothing else | `extractRoomId()`, `media.ts` |
| `player/youtube-view` | The only file allowed to use a web view: our own bundled page with YouTube's player, and strict checks on every message from it | `react-native-webview` |
| `player/bridge` | Looks like a normal player to the sync engine; times are stamped inside the page, reports older than 1 s are dropped | `PlayerAdapter`, `SyncEngine` |
| `player/shorts-pager` | Two players that take turns: one plays, one is only prepared | `youtube-view` |
| `voice/rtc` | The only file that imports the voice library, so it can be exchanged | `react-native-webrtc` or LiveKit's version |
| `voice/voice-session` | Join, mute, who is talking, volumes, cameras, repair | `voice-p2p.ts` (one addition in step 5, §7), `cam-quality.ts`, `speech-detector.ts` |
| `voice/native` | A small module of ours: sound mode and service on Android, sound session on iPhone | Kotlin, Swift |
| `layout/room-layout` | **A pure function:** window size, safe edges, keyboard, text size, people, mode → the rectangles of video, faces, chat, strip | nothing |
| `ui/…` | Screens and pieces (face, light, strip, ticket, sheet) | all above |
| `texts/en`, `texts/tr` | All words; a check makes sure both have the same keys | – |

**How it flows:** server → `room-session` → `room-store` → screens and `SyncEngine` → `bridge` → player. A tap goes the other way: screen → `room-session` → server, and the screen changes when the server answers.
The one exception is a swipe: the page moves at once and goes back if the server says no.

**The rule "nothing over the video" lives in one place.** `room-layout` is tested over a table of window sizes, text sizes and people counts: no rectangle touches the video, the video is never under 200 x 200, every button is
at least 48 (a face in the strip 44). No screen may place anything by its own arithmetic.

**Window width decides the layout, never the device's name:** under 600 the phone layout, from 600 the tablet layout; height under 480 the lying phone.

**Libraries** (each checked for age, owner and install scripts before it goes in): `react-native-webview`, the voice library, `react-native-gesture-handler`, `react-native-reanimated`, `react-native-svg`, `expo-router`,
`expo-secure-store`, `expo-haptics`, a native bottom sheet, a synchronous key-value store, a complete `URL`. No state library, no ready YouTube wrapper, no statistics kit.

## 6. How it behaves

### 6.1 Joining
1. A link opens the ticket with the room's name and who is inside. The server's `/info` already gives up to three names (behind a door only the count); the drawn faces need one optional field there. A link does not say who sent it, so the title is "You have a ticket", not
   "Alex sent you a ticket" as drawn **(my call)**. Nothing connects before the tap.
2. First time: name, face, "By joining, you agree to the terms" as drawn, with privacy beside it, and one line that videos play together with the room.
3. `hello` with the per-room id. A room with a door shows "Waiting for the host".
4. The phone remembers the last 20 rooms **(my call)**. **A room made in the app is a saved room from the start** ("The room stays here, even when everyone leaves", as drawn): the server keeps it for 30 days after the last visit instead of one day, and its host stays host.
   The host can switch that off. A room that has run out still opens under the same link, only empty; there is no error to show.
5. **The same person on a computer and on the phone counts as two people in version 1 (my call).** The host on the computer is a guest on the phone; "Make host" hands the role over. Joining both into one person comes with accounts or pairing, later.

Without the app the same link opens the website in the browser, as today. **Verified links that open the app need our own domain;** until then a link opens the browser, and the app has "Join with a link" and, on Android, "Share to Moviemigo".

### 6.2 Watching
- The sync engine runs in the app, not in the player's page. Everything it does today stays: waiting for slow friends (at most 12 s), nobody waits for someone with an advert.
- Shorts: a swipe up on the strip or "Next" sends `next` with the current id, so two swipes at the same moment count once. Down sends `prev`. The pager stays locked until the new video is known. Short, light swipes must work: 16 points
  or a quick flick (measured on the emulator; checked again by hand).
- Shorts come from pasted and shared links and from the room's feed. The site's feed runner (`ui/shorts-feed.ts`; only its texts and addresses tie it to the site) is copied into the app, so a room with only phones has a feed too. Topics come from the site's daily pool and cost no search.
- The app itself pauses YouTube and stops the camera when it is not visible (voice keeps the app awake, so nothing stops by itself). The sync engine is detached first; otherwise the pause could reach the whole room. Links inside the player open YouTube's app or the browser, never a page inside ours.

### 6.3 Going away and coming back
_Server and site: built on 24 Dec 2026 (`architecture/reference.md` "Away (card APP3)"); the app's side comes with its room._ Before that the server did not know "away". It holds the seat of a dropped connection for 10 seconds, and in a one-time room a host who is gone for more than 20 seconds loses the role for good at the next join (`HOST_GRACE_MS`). A phone is locked all the
time, so version 1 adds "away":

| Situation | What happens |
|---|---|
| App hidden, **in voice** | Connection and voice go on; video and camera stop; the others see "away" |
| App hidden, **not in voice** | The app says "away" and closes the connection itself with its own code; the seat stays for 10 minutes **(my call)**, then the person has left |
| Back within 10 minutes | Same seat, same role, the video jumps to the room's place |
| Back later | Joins again by itself if the room was still open in the app |
| "Leave" | Leaves at once, voice ends |
| The app is swiped away or the phone dies | Nobody is told: a seat already "away" runs out after its 10 minutes, any other connection by today's rules |

**What the server must do for an away person,** in voice or not. Each line is a place that counts open connections or held seats today, and each gets a test with fake users:
- they never act as host; the person who has been there longest does, and gives the role back on return. The 20 seconds after which the role is lost start when the away seat ends, not when the phone is locked;
- a room with only away people pauses like an empty one, even if one of them still has an open connection for voice;
- nobody waits for them: not when a video stalls, not at the start of a Short;
- they do not run the Shorts feed: the server hands it to someone who is present;
- the host can remove them although their connection is closed.

**Added while building it (24 Dec 2026):**
- a phone in voice that changes networks while locked says "still away" when it connects again, so it never takes the host role back for a moment;
- someone who is away without voice and loses the connection keeps the ten minutes too: the closing word may never arrive from a lift. In voice a lost connection stays what it is today (10 seconds);
- whoever stands in for an away host cannot remove them;
- the invite ticket counts away people: sending the link from the phone's share window puts the app in the background, and the friend who opens it must still see who invites;
- away seats have limits (never more people than a full room; per address no more than it may have connections; once the room object has slept, seats from before count for every address, so from about 12 locked phones on a later one may get the short seat, never the host), so a stranger with the link cannot fill the list with ghosts;
- **for the app:** it keeps its member id and sends it (`prev`) with every new connection, also after it was closed and opened again; a private message to someone whose phone is locked without voice is refused, not kept, and the app says so.

### 6.4 When something goes wrong

| Case | What the person sees |
|---|---|
| Connection lost | As drawn (`phone-7`): the video plays on, the card "Connection lost. Trying again" with "Try now"; writing waits |
| Video cannot be embedded, is private or has an age limit | "YouTube does not let this one play here": "Open in YouTube" and "Next". Never skipped without a word |
| YouTube asks "are you a robot" | The same card |
| Sound may not start | "Tap for sound" below the video |
| Microphone refused | What to do, with a button to the phone's settings; chat goes on |
| Voice does not reach one friend | "You and Sam can't hear each other on this network", never a silent failure |
| Search limit of the day reached | "Search is full for today. Paste a link instead" |
| A part is switched off by us | "Voice is off for the moment", the rest works |
| App too old | "Please update" with a button to one fixed page of our site; never a blank screen |

## 7. What changes outside the app

Joining, chatting, searching, reporting and "forget this room" need nothing new: the last two ask for an `Origin`, and the app sends the server's own, as React Native already does by itself for the room connection.

**Each of these is told to the owner before it is touched, and no two sessions change the same file at once.** Every change of the protocol is an addition: a new message only the app sends, or an optional field that old pages
skip. So `PROTOCOL_VERSION` stays and open web pages go on working. The server goes live first, then the app that uses it.

| Change | Where | Needed for |
|---|---|---|
| List the site's folders by name instead of `apps/*`, so the app's packages are never installed in the job that deploys the site; changes only in `apps/mobile` do not count as site code (no release) | root `package.json`, `scripts/ci-changes.mjs` | step 0 |
| A job `mobile` for the app's own checks, also when `packages/shared` changes | `test.yml` | step 0 |
| A small public file: oldest app version allowed, parts switched off. It can only switch off, never on. If it does not load, the last known one counts | server, one new address | step 0 |
| "Away": one new message, one close code, one optional field on the member, the five rules of §6.3 | `protocol.ts`, `room.ts` (server) | step 1 |
| The website shows "away" in its list of people | `ui/people.ts` (site) | step 1 |
| Faces beside the names in `/info`, with the same rule behind a door | `room.ts` (server) | step 1 |
| Two more report reasons ("A child may be at risk", "Someone is in danger") | `feedback.ts` and the site's report window | step 2 |
| The app's diagnostics page takes the place of the Test Lab hook (§11) | a line in `CLAUDE.md` §7, by the Planner | step 0 |
| **Rule from the first build given to friends:** if a message ever changes in a way old apps cannot read, the server speaks both versions until the oldest allowed version has moved | server, a line in `CLAUDE.md` §7 | step 2 |
| Relay passwords with a monthly limit, only if the owner wants a relay | server | step 3 or 7 |
| "I don't need your camera now": one optional voice signal, so a phone receives the three cameras it shows and not all (a room allows six) | `protocol.ts`, `voice-p2p.ts`, server check | step 5 |
| Word filter, report store with expiry, ban list for the whole service, two files for verified links, privacy and terms pages | server, site | step 7 |

## 8. Who you are, and what stays on the phone

- First start: 32 random bytes in the phone's key store. Each room gets its own id made from it (`login-backend.md` §4a), which fits today's `cid`. Host rights (in saved rooms, which rooms made in the app are) and bans survive a restart; two rooms cannot be compared.
- An account could later adopt that secret; that is all "ready for accounts" needs now.
- Deleting the app forgets everything on the phone, on iPhone too (the key store is cleared on the first start). "Delete my Moviemigo data" does the same and also stops keeping the rooms this phone hosts, so the server deletes them a day after
  they empty **(my call)**. What a person wrote in other people's rooms stays there until the room is deleted, as on the site; the button says so before it acts.
- On the phone: name, face, saved rooms, settings, tickets. Not in backups, because room links are keys. Chat stays in memory only.
- **Never in a log, a crash report or an error text:** a room link, a name, a chat line.

## 9. Safety and security

- **From the first build a friend gets:** terms before joining, report, block (chat, voice and camera at once), remove, door, the ticket before anything connects, microphone and camera off until
  tapped, one line that friends in voice can see your internet address, the oldest-version and off switches.
- **The player's page is a stranger:** it gets a video id and gives back a few numbers, each checked for sender, kind, range and rate. It can never use the microphone or camera; on Android this needs a small patch of the web view, with a test that a hostile page is refused.
- Packages: exact versions, none younger than 7 days, no install scripts, nothing added by an agent without a look at its owner and age. No updates over the air in version 1.
- Test tools are left out of builds for other people, not hidden behind a code.
- The complete lists: `../research/mobile-app/security.md` ("MUST before the first external tester", "MUST before public release", "NEVER"). The finished file is
  opened with a scanner on our own computer before the first friend gets it (MobSF, `security.md` §11). A step is not finished while its list is open.

## 10. Look, feel and limits

- Colours, type, light, tickets, spacing: `mobile-app.md` §9-§10 and `mobile-app/screens.html`. Bricolage Grotesque for titles, Figtree for text; system fonts on the settings page.
- Motion answers a touch: the light glides to whoever talks, the ticket tears once, a Short follows the finger. With "reduce motion" on: fades only. Light ticks for a new Short and for a reaction, with a switch.
- Screen readers get names for every button and hear "Sam went to the next video"; every swipe has a button.
- English on every phone, Turkish in the settings, as on the site **(my call:** the app could follow the phone's language instead**)**.
- Android 8 or newer, iPhone and iPad with iOS 16.4 or newer **(my call)**: about 99 % and 98 % of devices.
- Goals: download from Google Play under 40 MB; from tap to a visible room under 2 s on a normal phone; a new Short starts within 1.5 s on Wi-Fi; no stutter while swiping on the cheapest test phone. The proof's numbers replace these goals where they show better ones.

## 11. Tests

- `core`, `player/bridge` and `layout` have unit tests without a phone; `packages/shared` keeps its own.
- The store is fed with recorded messages of a real room and must give the same people, queue and playback as the site.
- The app in an emulator joins a local server with the existing fake users: join, chat, play, seek, next, away and back, remove, report.
- Every step ends with the owner's hands on real phones (the list is in the step) and a fresh reviewer who sees only screenshots.
- Own diagnostics page (sync difference, voice state, player events) in development builds only; it takes the place of the Test Lab hook.

## 12. The steps

Each step is small pull requests, ends in something usable, and gets its own card once this document is approved. **Hours are Claude's own working time, builds and checks included** [GUESS]. Base: the throwaway app with voice,
camera and Shorts took about one hour on 23 Dec 2026; real code adds tests, errors, two languages, tablets and reviews; checks of a normal code change take 20-40 minutes. Not included: waiting for the owner, usage limits, stores.

| Step | Result | Finished when | Hours |
|---|---|---|---|
| 0. Ground | Empty app with colours, fonts, layout function, safe player, identity, switches | Builds on the PC and in CI; a hostile page gets nothing; the site's release is untouched | 3-5 |
| 1. Room | First use with the terms, home, room, YouTube, chat, queue, find, invite, away, second-screen card; phone and tablet | Two phones and a browser watch together for 30 minutes; locked and back works, a host who locks the phone is still host | 7-11 |
| 2. Safety | People, block, report, host tools, door, plain settings page | The "first external tester" list is done. **First APK for friends** | 3-5 |
| 3. Voice | Up to 8, locked phone, volumes | Proof points 1, 2 and 5 hold in the real app, on iPhone point 6 | 4-7 |
| 4. Shorts | Full width, strip, swipe, feed, faces that talk | Twenty Shorts in a row with three people without losing each other | 3-5 |
| 5. Cameras | Four live, repair, heat rule | Proof point 4 holds, or two cameras on weak phones | 2-4 |
| 6. Finish | The rest of the settings, lying phone, large and small sizes, ticket, first-use guide, Turkish read again | The owner's evening with friends, a fresh reviewer, no open fault | 4-6 |
| 7. Public release | Report store, filter, ban list, verified links, forms, store pictures | The "public release" list is done; then the stores' own waiting time, about five weeks at Google | 5-8 |

Together about 31-51 hours, and **13-21 hours to the first APK for friends** (steps 0-2). That first APK has rooms, YouTube and chat but no voice yet; friends get a new one after every step. The file is for 64-bit ARM phones, about 50 MB; the owner hands it out himself (for example from his own cloud drive), it is not
put on the public repo or the site. iPhone friends need the paid Apple account; the owner's own iPhone is built from his Mac at steps 1, 3, 4 and 6.

**If the phones are tested late,** Shorts (step 4) comes before voice (step 3). **If time runs short:** cut the ticket, then cameras, then the lying phone. Never cut: joining a room made on the website, the browser way in, step 2.

## 13. What the test on real phones can still change

Steps 0-2 do not depend on it, so they can start as soon as this document is approved. **Voice on Android waits for points 1 and 2 (both can change the library), voice on iPhone for point 6.**

| Test (`../research/mobile-app/device-test.md`) | If it fails |
|---|---|
| 1. Film stays loud during a call, Android | Other sound settings, then the other voice library, then "hold to talk" on that kind of phone |
| 2. Voice on a locked phone | The other library; if that fails too: stop, tell the owner, Flutter is weighed again |
| 3. Shorts smooth on a cheap phone | One player instead of two; the next Short loads after the swipe, with its picture until then |
| 4. Four cameras for 20 minutes | Two cameras on that kind of phone |
| 5. Two phones on mobile data | The relay question goes to the owner before friends get voice |
| 6. iPhone: the same list, volume first | Second sound setting, then headphones or "hold to talk" on iPhone |

## 14. Only the owner can answer, and when it is needed

| Question | Before |
|---|---|
| **The app's technical name, for ever:** proposal `com.moviemigo.client` (people see it only in the store's address; it can never change, also not if the product is renamed; better to own the domain first). Until then the builds carry a development name | first APK for friends |
| Relay server for voice on mobile data: free up to 1,000 GB a month, but needs a card on the account | friends get voice, if proof point 5 is bad |
| Domain `moviemigo.com` | links that open the app; public release |
| Google ($25 once) and Apple ($99 a year) accounts | iPhone friends; public release |
| Who may install it (18+ or 13+), which countries, the lawyer's answer, the $5 server plan with a limit | public release |
| Games | after version 1 |

**The signing key** of the first APK for friends is made once and goes into the owner's KeePass. Google Play takes a developer's own key for a new app if it is handed over before the first open test or public release
(support.google.com/googleplay/android-developer/answer/9842756, read 23 Dec 2026). With the same key a phone should accept the Play version as an update of the APK, so friends lose nothing [GUESS: Google's pages do not promise it; the first internal test shows it].
**Handing out an APK works in Turkey today.** Google starts to ask for registered developers worldwide from January 2027, no date for Turkey; from then on the way is Google's internal test (100 people), which needs the account.

## 15. Left to the builder

Names of files and components, the sheet and storage libraries, animation curves, how the two players are recycled, the exact words of small texts (in the site's glossary, `CLAUDE.md` §6), the emulator test tool, the split into pull requests.
