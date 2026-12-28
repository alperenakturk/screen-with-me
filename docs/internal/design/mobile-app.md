# What makes a social video app feel real, and five directions (23 Dec 2026)

Marks: **[READ]** primary page opened · **[WEAK]** secondary, single source or search excerpt · **[GUESS]** my inference or arithmetic · **[REPO]** our own docs. `S..` = source list at the end. Nothing here is chosen for the owner.

## Verdict

1. **"Real app" is mostly behaviour:** system bars and sheets, back gesture, a keyboard that never hides the video, haptics, share sheet, a room you can leave and return to, every window size. Apple's advice this year: native controls, brand in the content [READ S1, S2].
2. **A full-screen YouTube Short is possible without covering it.** On a normal tall phone a full-width 9:16 player leaves about 60-130 pt free below. That is one row: faces, message field, one reaction button [GUESS, computed].
3. **"Phones are taller than 9:16" is not always true now.** The foldable iPhone's outer screen is wider, so its free space is at the sides [READ size S3, layout GUESS].
4. **Swiping on the YouTube player itself is a grey area** (a rule about touch events on the player). The free strip must be able to do the whole job alone [READ S4].
5. **Do not open the tablet app on a feed.** Instagram tried Reels-first on iPad in Sept 2025 and went back in May 2026 [WEAK S5, news site opened].
6. **iPhone has no free, exact way to carry a room link through an install.** Our strength: the link already works in the browser. Android can do it with the Play Install Referrer [READ S6].
7. Five directions: **Usher's Torch**, **The Couch**, **Good Guest**, **Swipe Together**, **Ticket Stub**. The deciding question: does the first screen show people, videos, or a room button?
8. In our repo: the current mascot is **Stub**, the ticket with a torch, not Glowbeam (the logo doc is outdated); the phone mockups still use the retired purple accent [REPO].

## 1. Platform state of the art, December 2026

| Topic | iPhone / iPad | Android | For us |
|---|---|---|---|
| Material | Liquid Glass is for controls and navigation, not for the content layer; use sparingly [READ S7]. The opt-out key is ignored when building with the iOS 27 SDK [READ S8] | Material 3 Expressive: Google's 46 studies, 18,000+ people: key elements found up to 4x faster; but breaking familiar patterns or dropping labels hurt [READ S9] | Glass comes free on system bars. Do not draw our own glass cards |
| Tab bar | Navigation, not actions; few tabs, single-word labels; an accessory slot by the bar (Music's mini player) [READ S10] | Bottom bar on compact width, rail on wider [READ S11] | The accessory slot is a natural **"your room is running" bar** |
| Sheets | Detents (medium, large, custom); a non-modal sheet leaves the parent usable; grabber is tappable [READ S12] | Same idea in Material | Chat = non-modal sheet, but it must **push** the video, not cover it |
| Edges, back | Safe areas | Edge-to-edge forced from target 35, no opt-out at 36; predictive back on by default at 36 [READ S13], but off in an Expo build until switched on (corrected 28 Dec 2026, see `../research/mobile-app/platforms.md`) | Back in a room = shrink to the mini bar, never a silent exit |
| Live status | Live Activity: clear start and end, up to 8 h, no ads; push payload 4 KB [READ S14] | Live Updates: ongoing, user-started, time-bound. Chat messages and quick app access are named as wrong uses [READ S15] | iOS: running room or film-time countdown. Android: only a running voice call; otherwise a widget |
| Haptics | Documented meanings, consistent, optional [READ S16] | "Less is more" [READ S17] | Few, and switchable off |
| Windows | Every iPad app must handle free resizing [READ S18] | At target 37, orientation and size locks are ignored from 600 dp up; games exempt; Play needs 37 in Aug 2027 [READ S19] | Lay out by width class, never by device name |
| Foldables | iPhone Duo: compact layout outside, regular inside; system puts bars at the side; do not build one layout per pose [READ S20] | Tabletop posture: video on the upper half, controls below [READ S21] | Same two-part room works for both. Google Play makes foldable quality mandatory in April 2027 |

**One look or two?** Mixed is the common answer:
- Apple's WWDC26 brand talk: do not make the app identical across platforms; native navigation, custom parts only where they matter most. NYT Cooking uses each platform's own share icon [READ S2].
- Google's iOS apps mix Material content with Liquid Glass bars [WEAK S24].
- **Partiful** (React Native, Google Play best app 2024) keeps one brand look on both. Copying iOS blur to Android gave white flashes and slow screens, so they switched to **linear gradients**; Live Activities needed Swift code [READ S25].
- Personality wins prizes: iPhone App of the Year 2026 is the colourful (Not Boring) Camera; setlog, a closed friends-only video app, won a Cultural Impact award [READ S26].

## 2. Reference apps: what exactly to learn

| App | Learn this | Avoid / note |
|---|---|---|
| **TikTok Shared Feed** (Dec 2025) | Starts from a private chat by invitation; 15 videos a day; afterwards a shared history of what both liked [READ S27] | It is **not live**. Ours is; that is the difference to show |
| **Instagram Blend** (Apr 2025) | Lives inside the chat; shows whom a reel was picked for [WEAK S28] | Also not live |
| **Instagram on iPad** | Comments beside a full-size reel [WEAK] | Reels-first home was abandoned after 8 months [WEAK S5] |
| **YouTube Shorts** (June 2026) | Clear Screen mode hides all icons and text; tap to pause [READ S29] | So "only the video plus one row" looks current, not poor |
| **Twitch** | Portrait full-screen view, a switch to the classic split (video above chat), rotating gives full-screen landscape [READ S30]. Home feed starts muted, added during testing [READ S31] | Twitch may draw on its own player; we may not draw on YouTube's |
| **Discord** | Tap shows call controls at the bottom; swipe up opens the call's text chat; Activities behind one button [WEAK, site unreachable] | Many layers; our owner wants the phone "much more basic" [REPO] |
| **FaceTime SharePlay** | Join with no extra step, show **who** pressed pause, easy leave and rejoin [READ S32]. Volume and captions stay personal [WEAK S33] | Needs Apple devices |
| **Locket** | Home-screen widget with friends' content instead of nagging pushes; a yearly recap in a Live Activity brought over 1M shares in a week [WEAK S34, news site opened] | Built by 15 people |
| **Airbuds / setlog** | Friends' activity, sticker reactions, weekly recap; setlog: groups up to 12, no follower counts [WEAK S35] | Both live on daily content we lack |
| **Rave** | Demand for this category exists | "Clunky", public rooms by default, account needed [READ S36, undated review]; recent store reviews: videos fail, crowd vote-to-skip [READ S37] |
| **Teleparty** | Reviewers miss captions: **captions in one tap is a cheap advantage** [READ S38] | Freezing, disconnects |
| **Prime Video, Netflix on the foldable iPhone** | Film on the upper half, details below; clips continue from outer to inner screen [READ S40] | |

**One-handed reach:** thumbs do about 75% of phone interactions; bottom and top-right corners are the least accurate spots [WEAK S41]. So: message, react and next in the lower middle; leave and settings at the top. No study from 2024 on was found.

## 3. The constraint puzzle

**The rules.** YouTube's functionality page (3 Dec 2026) forbids any visual element in front of any part of the player and sets 200x200 px as the minimum [READ S4]. YouTube's policy **guide** (14 Sep 2026) accepts overlays for consent or playback controls such as mute or play, if they do not clash with YouTube's own controls [READ S42]. The two disagree; the safe design does not lean on the exception. Chat, faces and flying emojis over the player are out in both.

**Free space** (my arithmetic, typical safe areas, 52 pt row kept; all [GUESS]):

| Screen (pt / dp) | Full-width 9:16 player | Free below, above the home bar | Result |
|---|---|---|---|
| iPhone 402x874 | 402x715 | 63 | One row fits |
| iPhone Max 440x956 | 440x782 | 78 | One row fits |
| Android 360x780 | 360x640 | 88 | One comfortable row |
| Android 412x915 | 412x732 | 127 | Faces row plus message row |
| Old small iPhone 375x667 | shrinks to 335x595 | row only | 20 pt margins each side |
| Foldable iPhone, outer 466x678 | shrinks to 316x562 | row | 75 pt each side: put faces and arrows there |
| iPad upright 834x1210 | 622x1106 | row | 106 pt each side |
| iPad sideways 1210x834 | 411x730 | row | about 800 pt left for chat, faces, queue |

**Layout ideas that respect the rule**
1. **Start the player below the status bar**, full width, square corners, black behind. It reads as full screen; the clock and camera hole never sit on it.
2. **The lip.** Pull up the row under the video: the video shrinks but stays whole, chat grows beneath. With chat at 45% the Short is about 236x419; with keyboard and two chat lines about 205x364 [GUESS]. On smaller phones the **player box** can keep full width and drop to 200-240 tall: the Short is small inside it, but the size rule holds.
3. **Reactions beside, not over.** Emojis rise in the strip or side margins, or the sender's face hops with the emoji on it.
4. **Colour bleed.** No YouTube rule found against colouring our own background. Use a flat colour or soft gradient picked from the thumbnail, never the blurred thumbnail itself, because thumbnails must not be altered [READ S42, conclusion GUESS].
5. **Faces strip.** Small circles; a ring = speaking; "Sam skipped" tells who swiped.
6. **Landscape.** Phones held sideways have under 480 dp of height, so two full panes are impractical [READ S11]. 16:9 video at full height leaves a narrow side column: chat **or** faces.
7. **Touch and sound.** A light tick when a new Short lands, another when a friend reacts, nothing for chat. All switchable off.
8. **Direct files** are free of YouTube's rule: chat could float over them, but two behaviours may confuse.

**Who catches the swipe?** YouTube bans using "touch events on a YouTube player to initiate any action" for the user, with opening a window or subscribing as examples [READ S4].

| Option | Feel | Risk |
|---|---|---|
| A. Swipe on the strip and margins, plus up/down buttons | Slightly less like Reels; thumb already rests there | None seen |
| B. A, plus the parent page also follows a swipe that starts on the player, with touches still reaching it | Like Reels | Grey: it is the person's own action, but the wording is broad [GUESS] |
| C. Invisible layer over the player that eats touches | Like Reels | Worst: breaks taps on YouTube's controls and sits in front of the player |

Our web version already uses A on phones [REPO]. If A is complete, B can be added or removed without redesign.

## 4. Tablet and foldable

- **Room, sideways, 16:9:** video about 850x478, side panel 360 wide (chat / queue / people), faces and controls in the 300 pt below the video [GUESS].
- **Room, upright:** video on top (834x469), below it chat and a second column. Matches option B in our tablet note [REPO].
- **Shorts, sideways:** Short at 411x730, faces and chat columns beside it.
- **Home:** list-detail: rooms and people left, chosen room's preview, invite and queue right [READ pattern S11]. On iPad the tab bar sits at the top and can become a sidebar [READ S10].
- **Table mode:** tablet flat between two people; one button turns pieces and controls to face each player. Fits chess and backgammon, not games with hidden hands [GUESS].
- **Half-folded phone:** film on the upper half, chat and faces (or a game board) on the lower half.
- **Split view / free windows:** under 600 dp width the phone layout, above it the tablet layout. Playback position and typed text survive the change.

## 5. Core flows

| Flow | What good looks like | Facts |
|---|---|---|
| First launch | One screen: pick a face, type a name, agree to the terms, done. Teach inside the first room. Ask for microphone or notifications only when used | HIG: fast, optional, ask in context [READ S43]. Terms before use: `research/mobile-app/apple.md` |
| Create a room | One button in thumb reach; the share sheet opens over the new room | |
| Invite | System share sheet first; large QR code for people beside you; link copies in one tap | Android "Tap to Share" reached first non-Pixel phones in Dec 2026, Android to Android only [WEAK S44]. Two iPhones held together can start SharePlay [WEAK S33] |
| Open a link, app installed | Straight into the room | Universal Links / App Links |
| Open a link, **no app** | The website opens and they are **in the room**; a quiet "open in the app" line. Never a store wall | See below |
| Share from YouTube into the app | Choose "play now in [room]" or "new room" | Standard share extension / intent; docs not re-read |
| Back into a running room | Mini bar in the app, Live Activity on iPhone, call notification on Android while voice is on | YouTube must stop when not visible |
| Notifications | Only "a friend started a room" and "film time in 10 minutes"; both off until asked | |

**Link through an install**
- **Android:** Play Install Referrer keeps the referring link for 90 days, read once at first start; free [READ S6]. Play Instant is dead since Dec 2025 [READ S45]; Firebase Dynamic Links since Aug 2025 [WEAK].
- **iPhone:** App Clips are alive: 10, 15 or 25 MB by iOS version, 100 MB only if started from links and **not from QR codes** [READ S46]. But Apple says to avoid web views in them [READ S47], and the YouTube player is one. Reading a copied link triggers a permission prompt; the system paste button avoids it [WEAK S48]. Fingerprint matching is prohibited by Apple [WEAK S48].
- **Practical answer:** browser first, plus a short room code and a "Paste link" button on the app's first screen.

## 6. Five directions

Costs are relative [GUESS]. All share the room skeleton of section 3; the first screen, the character and the parts we draw ourselves differ.

**A. Usher's Torch** (calm dark cinema)
- *Idea:* the lights are off and one warm light shows where to look.
- *Home:* near-empty night screen; the last room or "Create room" stands in the light cone; recent rooms dim below.
- *Room:* interface dims itself seconds after play, returns on touch. The torch marks whoever speaks or skips.
- *Colour, type, motion:* night blue-violet, cream text, gold for one thing per screen; Bricolage titles, Figtree text; slow fades, light sweeps left to right.
- *Logo, mascot:* closest to the logo. Stub holds the torch in empty and waiting moments.
- *Strong:* film feel, good contrast, little new art. *Weak:* dark plus gold is the stock cinema palette (design-skill data), so only the **light behaviour** makes it ours; can feel lonely.
- *Resembles:* Apple TV, Letterboxd mood. *Cost:* low to medium.

**B. The Couch** (friends first)
- *Idea:* you open the app to see who is there, not what is on.
- *Home:* big faces of recent people on a couch or cinema row; a lit seat means they are in a room now; tap a face to knock or join.
- *Room:* faces are large: they bounce, wear reactions, lean in when speaking. A home-screen widget shows who is watching.
- *Colour, type, motion:* each room has its own two-colour paint; rounded, heavy Bricolage; springy, short motion.
- *Logo, mascot:* logo eyes appear on empty seats; Stub is a friend who keeps your seat.
- *Strong:* closest to why people come; best use of voice, cameras and games. *Weak:* "who is there now" needs a friends memory and we have **no accounts**; empty on day one; presence needs server and privacy work.
- *Resembles:* Locket, Airbuds, Partiful. *Cost:* high.

**C. Good Guest** (near-native)
- *Idea:* looks like Apple made it on iPhone and Google made it on Android.
- *Home:* system list of rooms, large title, system tabs, one gold button.
- *Room:* video, system sheet for chat, system buttons, system icons.
- *Colour, type, motion:* light and dark follow the phone; system fonts, Bricolage only in titles; system motion.
- *Logo, mascot:* icon, empty screens and stickers only.
- *Strong:* "real app" at once, best accessibility, survives OS updates best. *Weak:* least memorable; two looks to test; gold fails on white, so light mode needs dark ink on gold.
- *Resembles:* Slack, Gentler Streak (Apple's own examples). *Cost:* lowest to build and keep.

**D. Swipe Together** (feed first)
- *Idea:* the app opens playing; swipe alone, tap one button and friends swipe with you.
- *Home:* a full-screen Short with one row: faces, invite, message.
- *Room:* the same screen with more faces; films and games in a second tab.
- *Colour, type, motion:* black, colour bleeding from each video; almost no type; fast, physical paging.
- *Logo, mascot:* logo tiny; Stub only as the loading moment between videos.
- *Strong:* shows the unique feature in seconds; ideal store video. *Weak:* no source for an endless feed (TikTok has no trending API [REPO]); YouTube wants independent value, not a copy of itself [READ S42]; the Instagram iPad reversal; a Turkish rule on swipe-fed video for ages 15-17 is an open question (`research/mobile-app/google-play.md` §9).
- *Resembles:* Reels, TikTok, Twitch. *Cost:* medium screens, high risk.

**E. Ticket Stub** (an object you hold)
- *Idea:* every room is a ticket: you print it, send it, tear it to enter, keep the stub.
- *Home:* a small stack of tickets; the running one sticks out and glows; pull to print a new one.
- *Room:* opens by tearing (with a haptic); quiet and dark inside; the ticket edge is the chat lip. Afterwards: a stub with date, faces and what you watched.
- *Colour, type, motion:* coloured card stock (night, gold, one ink per room), not a cream page; bold condensed numerals; paper physics.
- *Logo, mascot:* Stub **is** a ticket, so the mascot explains the idea. Invitation image, QR and stub are shareable pictures.
- *Strong:* most our own; the invite advertises itself; stubs give a reason to return. *Weak:* a metaphor can slow daily use (one-tap entry must stay); much art and motion; stubs store history, so the privacy text changes.
- *Resembles:* Partiful invitations, (Not Boring) apps, Wallet passes. *Cost:* medium to high, but can be added step by step.

| | Real-app feel | Memorable | Works with no friends yet | Fits "much more basic" | Cost | Main risk |
|---|---|---|---|---|---|---|
| A Torch | good | medium | good | high | low-mid | looks like other cinema apps |
| B Couch | good | high | poor | medium | high | needs friends memory |
| C Guest | best | low | good | highest | lowest | forgettable |
| D Swipe | good | medium | best | high | mid | feed source, rules |
| E Ticket | good | highest | good | medium | mid-high | decoration over speed |

**Combinations that hold together** [GUESS]: C's bars with A's room; A with E only for invitations and stubs. B and D each want to own the first screen, so they do not mix.

**Generic look to avoid** (frontend-design skill): near-black with one bright accent, cream page with serif and terracotta, identical rounded cards. A and E come close to the first two unless the light and the object do real work. The owner already rejected a magenta-cyan grid [REPO].

## 7. Rules for every direction

- **Targets:** 44x44 pt on iPhone (28 absolute minimum) [READ S22]; 48 dp on Android; 8 px gaps (design-skill data).
- **Contrast:** 4.5:1 text, 3:1 large text and icons [READ S22, S23]. Computed: gold on night 10-13:1, cream on night 14.6:1, ink on gold 11.9:1 pass; **gold on white 1.6:1 and white on the old purple 3.4:1 fail**.
- **One hand:** message, react, next, mic in the lower half.
- **No gesture-only actions:** each swipe, pull or tear has a visible button and a screen-reader action.
- **System gestures win:** nothing on the screen edges or the home bar.
- **Large text:** to 200% without cut words; the faces strip gives way before the message field does.
- **Reduced motion:** fades instead of paging, tearing, bouncing; haptics have their own switch.
- **Screen readers:** announce "Sam skipped to the next video"; do not read every emoji. **Never colour alone:** speaking = ring plus icon.
- **Real icons, not emoji,** in the tab bar (current mockups use emoji there [REPO]).

## 8. Questions for the owner, most decisive first

1. When you open the app, what do you want to see first: **your friends, a playing video, or one big "Create room" button?** (B / D / A, C, E)
2. Should it look **like the phone's own apps**, or be recognisable as ours in a screenshot without the logo? (C against the rest)
3. **How loud is Stub?** Only in empty screens, a guide who talks, or the ticket idea everywhere? (A / B / E)
4. During a Short: only video plus **one row**, chat pulled up, video shrinking then?
5. Is **swiping below the video** good enough, or is swiping on the picture worth a grey risk with YouTube?
6. Who may swipe: anyone, taking turns, or only the host? (It decides what the faces row shows.)
7. Dark only, or light mode too? (Light costs a second palette in every direction.)
8. Gold replaces purple in the app: yes?
9. Tablet in the first release: a real two-column layout, or a tidy enlarged phone first? (Store rules push towards real layouts.)
10. Should the app remember evenings (stubs, recap), or forget everything when the room ends?

Show him the same three phone screens per direction (home, Short, Short with chat open) with the same content.

## 9. The owner's picks (23 Dec 2026)

| Question | Pick |
|---|---|
| First screen | **The last room**, one tap to go back; "New room" and "Join with a link" below |
| Look | **Ours on the first screen and in the room** (A with E's ticket): the home is the logo blown up, its light falls on the last room; in the room the light falls on whoever speaks. Inner pages such as settings stay in the phone's own style |
| Stub | All three: empty and waiting moments, invitations as tickets you tear, a guide on first use. Never while a video plays |
| Who swipes | Everyone; the strip says who did |
| Chat during a Short | In the strip; a tap opens it and the video shrinks and plays on. He asked to follow what other apps do |
| After the evening | A ticket stub: date, people, what was watched; on the phone only, deletable, shareable |
| The first designs as a whole | "The direction is right, go on" |
| The room: big faces or long chat? | **It changes by itself:** big faces and the light normally; small faces and a long chat while you type or when more than three people are in |
| Faces and cameras during a Short | On a phone the Short **stays full width** and never shrinks for faces. He would like round faces that float and can be moved; if that is a problem, at the bottom, only the people talking at that moment, at most three. More settings are fine, and a tablet may do it differently. **Shown the drawing of §10 (`phone-5`, `tablet-6`): "Let it be like this"** |

**Added on 25 Dec 2026** ("I approve your suggestions"):

| Question | Pick |
|---|---|
| The app's id in the stores | `com.moviemigo.client`, set after he has bought `moviemigo.com` (it can never change) |
| First screen, Turkish sentence | "Arkadaşının yanına otur." (**changed on 27 Dec:** "Ayrı ekranlar, aynı an.") |
| The three screens nobody drew (a video that does not open, taken out of the room, an empty room) | Stay as built |
| The button to the games | Inside "Add", as its second page; no new button on the room's screen |
| How the app should feel | Beautiful, with a style of its own, and as sweet as the site. No tiny menus, nothing squeezed together, nothing that bursts when a feature is added |

What the last line became (card APP8, `architecture/mobile.md` "The screens"): seats that stay, a dock with words, a tray of large reactions, questions on our own card, the ticket after an evening.

**Added on 27 Dec 2026: his answers to the page of choices** (all 29; every option with its demo: `mobile-app/choices/`; cards: `../cards-app.md`):

| Question | Pick | Card |
|---|---|---|
| The light on whoever talks | **A real torch:** soft light, the same in the small strip | APP11 |
| Does it fall on whoever writes too? | Yes, for three seconds | APP11 |
| Nobody talks | The light waits at the edge: a thin line under the film, comes down to whoever speaks | APP11 |
| Reactions | On the face of whoever sent them | built |
| Chat | **Like subtitles:** the last words large, older ones smaller; while writing it becomes a list | APP12 |
| Small helps (all six) | Undo a jump; "Alex picked this"; a colour for everybody; one minute; will it open for everybody?; something is wrong | APP12 (colour), APP16, APP18 |
| Icon on the phone | **Stub's face** (we had proposed the logo) | APP13 |
| First screen, Turkish sentence | **"Ayrı ekranlar, aynı an."** The English one stays "Pick a seat next to a friend." | APP13 |
| Invitation | Torn from the side | APP13 |
| Can the light on the first screen be turned? | Yes, with the finger and by a tap on a room | APP13 |
| Colours of the boards | Night colours | built |
| Video during a board game on a phone | Stays above the board. His note: "whoever wants should be able to make it full screen, if that does not hurt the UI" | APP14 |
| From one Short to the next | A roll of tickets, with who moved on between two | APP15 |
| The video while you wait for a friend | Waits; starts with 3-2-1 when the friend is in | APP16 |
| Choose what to watch with cards | Yes; the first card both say yes to starts at once with 3-2-1 | APP17 |
| A friend's phone falls behind | Their face steps back, the reason under it | APP18 |
| A phone the room does not know | Comes in, with "first time here" beside it | APP18 |
| House lights when the video is paused | Yes; the microphone only for those who switched that on in the settings | APP19, microphone: APP22 |
| Holding hands from afar | Yes, only in a room of two | APP20 |
| Sounds | **The foyer:** a ticket is punched, a bell rings, the curtain opens (we had proposed the dry wooden ticks) | APP21 |
| Whispering | Yes, and the room sees that you whisper | APP22 (voice) |
| When does the voice end after the last video? | After half an hour | APP22 (voice) |
| A friend's face grows during a Short I sent | Yes, only when I tap | APP22 (cameras) |
| The site's other games | Snack Bar and Window Garden later, made to fit here; poker (Last Heart) stays out "if it makes trouble", and it does: the stores' age limits | APP23 |
| Games in the room | Inside "Add", beside "Watch" | built |
| The three screens nobody drew | Stay as built | built |
| The app's id | `com.moviemigo.client`, once he has the domain | waits for him |
| You missed two minutes | **Not wanted** | none |
| The game "Who sent this?" | **Not wanted** | none |

**What other apps do with chat** (their App Store pictures, 23 Dec 2026, looked at one by one): Hearo, Wever, Teleparty, Turtle, Watch Together, Sync Player and Twitch all put the
video on top and the chat right under it; Hearo and Watch Together show it with the keyboard open too. Instagram's comments come up from below and cover the lower half of the reel. We take Instagram's movement and the
others' place: the panel comes up from below, the video moves up and shrinks, nothing covers it. Most rivals are black or purple with service logos on the first screen. Night blue with warm gold and tickets
exist elsewhere too (corrected 24 Dec after a wider study); what is ours is a light that behaves and a ticket that is really torn (`research/mobile-app/app-ideas.md`).

## 10. First designs (23 Dec 2026)

Pictures in `mobile-app/`; all drawn from one page, `mobile-app/screens.html` (`node docs/internal/design/mobile-app/render.mjs <Chromium>` makes them again). Drawn at 390 x 844,
1180 x 820 and 820 x 1180 points. The video pictures are our own stand-ins for the YouTube player.

| Picture | Shows |
|---|---|
| `phone-1-enter` | First use, the invitation ticket, name and face |
| `phone-2-home-room` | The last room, the room by voice, the room with cameras |
| `phone-3-shorts` | A Short with the strip, the same Short with the chat open |
| `phone-4-find-stub` | Finding something to watch, the ticket after the evening |
| `phone-5-shorts-faces` | Faces during a Short: nobody talks, two talk, eight people |
| `phone-6-room-states` | The room with small faces, while typing, with eight people and a long name |
| `phone-7-moments` | Empty room, someone paused, connection lost |
| `phone-8-safety` | The menu of a person, reporting in two steps, after the report |
| `phone-9-first-times` | Before the first talk, the hint for the first swipe, the queue |
| `phone-10-sideways` | A phone lying down: watching, with the chat, paused, connection lost |
| `phone-11-small`, `phone-15-small-sheets` | A 375 x 667 phone: room, Short, the menu of a person; before the first talk, reporting |
| `phone-12-settings` | Settings on an iPhone (dark and light) and on Android |
| `phone-13-people` | Four cameras, ten people with cameras, the list of everyone |
| `phone-14-large-text` | The room and a Short with the phone's text size turned up |
| `tablet-1-home` … `tablet-6-shorts-faces` | Home, room, Short, the room upright, cameras, faces you place beside a Short |

**Faces during a Short: why they do not float over the video on a phone.** YouTube forbids any element of ours in front of any part of its player and names no exception for faces, for
Shorts or for things the user moves (Required Minimum Functionality, "Overlays and frames", read again 23 Dec 2026); it can take the API key away, and then no video plays for anyone.
A full-width Short leaves about 100 points below it, so his second wish is the design:
- The people talking now come up in the strip as round faces or cameras, at most three, 44 to 50 points, beside a chat button, "Next" and the
  microphone, which keep their places. Nobody talks for three seconds: the strip goes back to
  the small faces with the last message (that is the chat button then). A drag moves the faces to the other end of the strip.
- Only on a short old phone (375 x 667) is the Short a little narrower (327 points): at full width it would fill the whole screen and leave no room for the strip.
- Setting "Faces during Shorts": who is talking (normal), everyone (small, then "+N"), nobody.
- **Tablet:** there is free room left and right of the Short, so the faces do float: drag them where you like, pinch for the size, whoever talks gets the ring. Dropped on the video, they
  slide back beside it. The places are remembered on the tablet.
- For a video that is not YouTube's (our own files, later) the rule does not exist; there faces may float over the picture on a phone too.

**Decided while drawing**
- Microphone and camera sit with the people, never beside the message field: there they read as "send a photo" and "record a voice message".
- "Leave" is a word, not a bare arrow, and it closes your microphone. Locking the phone or changing apps keeps you in the room.
- In a full-width Short the strip holds the faces with the last message (a tap opens the chat), "Next" and the microphone. "Previous", "Leave", "Queue" and "Invite" are one tap away, in the
  view with the chat. Swiping up or down on the strip does the same as the two buttons; nothing depends on a gesture alone.
- The light, or a gold ring where there is no room for it, always means **talking**. Who swiped is said in words.
- People keep their seats, the light moves. Nobody talks: no light. Two talk: the louder one gets the light, the other a ring. Someone who is away is dimmer and says "away".
- "Play now" replaces what everyone is watching, so a tap on a picture never does it alone: "Play now" and "Add to queue" appear below.
- "Sam and Alex are here" on the first screen comes from the server's room lookup (`/info`: up to three names; the faces need one more field there). A link does not say who sent it, so the ticket's title becomes "You have a ticket".
- More people than fit: the faces that fit and "+4". Long room names get smaller, then two lines, then "…".
- "Throw it away" asks once more.
- On the first screen the triangle and its light are one big target: "Back to the room".
- The menu of a person, reporting and the queue open below the video, never over it. Their words are the site's own.
- Reporting has two steps on every phone: a tap on the reason, then the note, "Block for me too" and "Send report". For the two about danger, "Call the emergency number" stands above the
  note, before anything is sent. While you write, the room's top row goes away, the video moves up and "Send" sits in the title line, so the keyboard covers nothing. There are two reasons the site does not
  have ("A child may be at risk", "Someone is in danger"). **The server refuses a reason it does not know, so `packages/shared/src/feedback.ts` must learn them first**; until then the app shows the site's four.
- "Remove from the room" is only in the host's menu and asks once more. Blocking happens at once and offers "Undo"; blocked people
  stay in the list of everyone, marked "blocked". "You no longer see or hear Alex" is said after a report only if its switch was on. Whoever has already left the room reports through
  "Help and report a problem" in the settings.
- The X in the queue takes a video out: your own, or any if you are the host. Nobody else sees it.
- A "+4" and the faces that overlap are one button: it opens the list of everyone, where each person can be muted, blocked or reported.
- Before the first talk the sheet says that listening shows your internet address too; "Not now, just chat" keeps you out of voice. "Voices go straight from phone to phone" is true only
  without a relay server; if one comes (`research/mobile-app.md` §13), the sentence changes with it.
- "Video volume" is only shown where the proof on real phones shows that the player obeys it.
- The swipe area of the strip stays clear of the phone's own gesture at the bottom edge.
- On a tablet a face never lands on the video, the chat or a button; it slides to the nearest free place.
- Settings open from the first screen and from your own face in a room.

- **Lying down:** watching shows only the video, the faces and two buttons; the way out, the queue and the invitation are in the view with the chat. "Leave" stands with the queue there, never in the corner of the
  chat, where it reads as "back". A tap on a face opens that person's menu in the same place as the chat. One reads and reacts there, writing needs
  the phone upright: with a keyboard the video would be about 180 points high and YouTube asks for at least 200.
- **Cameras:** three in a row, four as two rows of two, never more than four live. With more people the four are you and the last three who talked; the rest are "6 more".
  Whoever starts to talk takes the place of the one who has been silent longest; nobody loses a place within five seconds of getting it.
- **Large text:** words that no longer fit go to a second line; a sheet that no longer fits becomes two steps; a long room name gets "…". "Next" stays a word, a bare arrow
  reads as "close". Nothing else is cut and nothing covers the video.
- **Light mode** exists only on the settings page, which looks like the phone's own. The rest is a cinema and stays dark.

**Not drawn yet:** the games (the owner talks about them later) and the small screens listed in `mobile-app-spec.md` §4. What gets built, from which parts and in which order: `mobile-app-spec.md`.

A fresh reviewer went through the first round and named 14 things to fix; they are worked into the pictures or the list above. The others in the room stay dimmed, as the owner
picked, but less (68 % instead of 55 %), because 55 % read as "offline". A second fresh reviewer named 13 things in the new pictures; they are fixed there, or stand
in the lists above.


## What could not be checked

- Discord's and Instagram's own pages did not open here; those rows rest on search excerpts. No official layout documents found for Rave or Teleparty; I did not install the apps.
- BeReal, Bigo, Plex, Apple TV: no solid 2026 design source found, so no advice from them. Whether TikTok, Reels or Shorts shrink the video when comments open: searched, not found.
- m3.material.io needs JavaScript, so Material facts come from design.google and developer.android.com; the 48 dp target was not re-read.
- YouTube's view of swipe option B: only YouTube can answer.
- Overlay rules of TikTok, Twitch and Vimeo.
- All pixel layouts are arithmetic, not tested on devices; the foldable iPhone's point size assumes a 3x scale.
- Turkish law and store dates: `research/mobile-app/google-play.md` and `apple.md`.

## Sources (read 23 Dec 2026 unless noted; HIG = developer.apple.com/design/human-interface-guidelines, AD = developer.android.com)

- S1 HIG /branding (changed 9 Sep 2026) · S2 developer.apple.com/videos/play/wwdc2026/251 · S3 apple.com/iphone-duo/specs
- S4 developers.google.com/youtube/terms/required-minimum-functionality (3 Dec 2026)
- S5 9to5mac.com, 8 May 2026, Instagram iPad redesign (news site, page opened)
- S6 developer.android.com/google/play/installreferrer/library · S7 HIG /materials (9 Sep 2025)
- S8 developer.apple.com/documentation/bundleresources/information-property-list/uidesignrequirescompatibility
- S9 design.google/library/expressive-material-design-google-research · S10 HIG /tab-bars (8 Jun 2026)
- S11 AD window size classes and canonical layouts · S12 HIG /sheets (24 Mar 2026) · S13 AD edge-to-edge, predictive back, Android 16 behaviour changes
- S14 HIG /live-activities (13 Oct 2026) and ActivityKit docs · S15 AD Live Updates · S16 HIG /playing-haptics · S17 AD haptics design principles
- S18 HIG /multitasking, /windows, /designing-for-ipados · S19 developer.android.com/blog/posts/prepare-your-app-for-the-resizability-and-orientation-changes-in-android-17 (13 Feb 2026)
- S20 HIG /designing-for-iphone-duo (9 Sep 2026) · S21 AD foldables · S22 HIG /accessibility, /buttons, /typography · S23 AD accessibility design
- S24 9to5google.com/2026/09/26/material-3-liquid-glass · S25 swmansion.com/case-studies/partiful
- S26 apple.com/newsroom/2026/12/apple-reveals-the-winners-of-the-2026-app-store-awards (3 Dec 2026)
- S27 TikTok newsroom, 8 Dec 2025 and 15 Jan 2026 · S28 TechCrunch and others, Apr 2025 (excerpts)
- S29 blog.youtube/news-and-events/youtube-shorts-experience-updates-features (25 Jun 2026)
- S30 Twitch blog, 17 Jun 2026 · S31 Twitch blog, 29 Jul 2024 · S32 HIG /shareplay (9 Sep 2026) · S33 support.apple.com iPhone guide, SharePlay (excerpts)
- S34 TechCrunch, 3 Nov 2025, Locket (page opened) · S35 App Store texts, Vogue Singapore, koukoku.jp 10 Nov 2026 (excerpts)
- S36 commonsensemedia.org/app-reviews/rave-watch-together (page opened; no date seen) · S37, S38 Google Play listings of Rave and Teleparty (a few visible reviews, not a sample)
- S40 apple.com/newsroom/2026/10/developers-bring-incredible-new-app-experiences-to-iphone-duo
- S41 A List Apart / Hoober (excerpts) · S42 developers.google.com/youtube/terms/developer-policies-guide (14 Sep 2026) · S43 HIG /onboarding
- S44 androidauthority.com, digitaltrends.com, Dec 2026 (excerpts) · S45 developer.android.com/topic/google-play-instant
- S46 App Clip docs, "Choosing the right functionality for your App Clip" · S47 HIG /app-clips · S48 dev.to/grivn, deferred deep linking on iOS (vendor article, opened)
- **Design skills:** `ui-ux-pro-max` 2.15.0 (read from its CSV files, its search script was not used): cinema palette = dark plus spotlight gold, 8 px gaps, "no gesture-only actions", full-screen swipes must not break back. `frontend-design` 1.1.1: the list of generated-look traits. The skills give rules of thumb, not evidence.
- **[REPO]** docs/internal/design: logo-sidelit, mascot-3, phone-room, phone-simplify, tablet, home-neon-people, neon2, theme10, fonts; docs/internal/research: youtube-overlay-rail, mobile-app, tiktok-shorts; architecture/reference.md (Shorts).
