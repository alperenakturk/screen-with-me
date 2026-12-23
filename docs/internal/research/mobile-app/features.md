# Feature inventory: what the product does today, and what a phone app should take

Repo state read: branch `claude/mobile-app-plan-0222f2` at `a1d85380` (22 Dec 2026). Code and docs only: nothing was
run, no phone was used, no web research. Paths are relative to the repo root; `web/` = `apps/web/src/`,
`shared/` = `packages/shared/src/`, `internal/` = `docs/internal/`.

Marks: **[READ]** seen in code or a repo doc. **[WEAK]** from an older internal note, not re-checked. **[GUESS]** my judgement.
The first four columns of the tables are [READ]; the last two are my proposal, so [GUESS] by nature.

## Verdict

- The table has 152 rows: 60 KEEP, 24 REDESIGN, 28 LATER, 37 DROP, 3 IMPOSSIBLE. Many KEEP rows are small or
  invisible (server rules, reconnection), so the visible app is much smaller than the count suggests (section 6).
- The desktop's strongest feature, **films on any site through the extension, is impossible in a phone app**. On a phone
  the product is: YouTube, Shorts, voice, faces and chat in one synced room. The app must not promise more.
- **Shorts together is the best reason for an app to exist** and also the feature with the hardest limit: the video is
  YouTube's own player, which takes the touches and may not be covered. This must be proven with a prototype before anything
  else is designed around it.
- The owner already cut the phone site down twice (13 and 24 Nov 2026). Those cuts are the best evidence of what he
  wants on a phone; the app should start from that reduced list, not from the desktop list.
- Games are about 30 % of the site + shared code (tests included) and the weakest reason to install. Leave them out of
  version 1, or take one.
- What an app really adds over the phone site: background voice, notifications, share-into-app, real full screen, native
  audio routing, haptics. What it does not fix: YouTube's rules and search quota, DRM, voice failing on some mobile networks.
- There is **no usage data at all**. Every "rarely used" below is the project's own guess or mine.

## 1. The table

"Phone today" = the website in a phone browser. KEEP = same idea, native controls. REDESIGN = same purpose, new form.
Markers in the last column: **[D]** exists mainly because of the desktop · **[R]** a project note calls it rarely used ·
**[2]** duplicates another feature.

### 1.1 Start and rooms

| Feature | What it does | Where | Phone today | Depends on | Proposal | Reason |
|---|---|---|---|---|---|---|
| Create room | One tap, no account | `web/home.ts` | Works | – | KEEP | The product's first promise |
| Join with a code | Type a code or paste a link | `web/home.ts`, `shared/room-id.ts` | Works | – | KEEP | Needed when a link does not open the app |
| One-time room | Deleted a day after it empties | `apps/server/src/room.ts` | Works | Server | KEEP | Default; also a privacy promise |
| Saved room | Own name, fixed link, kept 30 days after it empties | `web/saved-rooms.ts` | Works; list lives in that browser | Local storage | KEEP | The app's natural home list (max 20) [R] |
| "N inside / now playing" on saved rooms | Live state of each saved room | `web/home.ts`, `/api/rooms/:id/info` | Works | One request per room | KEEP | Good reason to open the app; watch request count |
| Continue where you left off | Card for the last room, 24 h | `web/home.ts` | Works | Local storage | REDESIGN | Merge into the list [2] |
| Resume position in a saved room | Video and pins come back | server `history` | Works | – | KEEP | Invisible, useful |
| Friendly generated room names | Default name | `shared/room-id.ts` | Works | – | KEEP | Free |
| Home art, three devices, "How it works" | Marketing scene and steps | `web/home.ts` | Smaller art on top | Big screen | DROP | A start screen is not a landing page [D] |
| "Scroll Shorts together" door | Creates a room straight in Shorts | `web/home.ts` | Works | – | KEEP | Should be one of two main buttons |
| Move to another device | QR or code carries name, rooms, stickers | `web/ui/move-device.ts` | Hidden in the Me tab | – | LATER | Useful once: web to app |
| Install as web app, iOS hint | Home-screen icon | `web/home.ts`, `sw.js` | Works | Browser | DROP | The app replaces it |
| Share target (Android) | Share a YouTube link into a room | manifest | Android only, installed site | PWA | KEEP | On iOS it becomes possible only with an app |
| Keep the screen on | Wake lock while watching | `web/ui/wake-lock.ts` | Works | Browser API | KEEP | One native call |
| TV mode, phone as TV remote | Room on a TV | `web/tv.ts`, `ui/tv-room.ts`, `ui/tv-remote.ts` | Hidden behind a test switch | TV browser | DROP | Owner found it slow; TV is frozen until after 1.0 |

### 1.2 Joining and hosting

| Feature | What it does | Where | Phone today | Depends on | Proposal | Reason |
|---|---|---|---|---|---|---|
| Join card: name and avatar | Asked per room, no account | `web/room.ts` | Works | – | KEEP | Remember last name; still per room (invariant) |
| Entry animation and sound | 2.7 s intro | `shared/intro.ts`, `intro-sound.ts` | Works; owner heard sound late | Web Audio | DROP | Native splash is enough |
| First-time tips | Pointers on first visit | `web/ui/first-tips.ts` | Removed | – | DROP | A screen that needs tips needs a redesign |
| Invite: copy and share sheet | Send the link | `web/ui/invite.ts` | Works | Share API | REDESIGN | Native sheet first, one tap |
| Invite: WhatsApp button | Direct WhatsApp | same | Works | – | DROP | In the share sheet already [2] |
| Invite: QR | Scan from another phone | same | Works | – | KEEP | Good face to face |
| Invite opens the app or the site | Link always works | – | Site only | Universal / app links, own domain | REDESIGN | Friends without the app must still get in by browser |
| Invite preview in the room's language | Link card in English or Turkish | server, `?lang=tr` | Works | Server | KEEP | Nothing to build |
| Ask before letting in (knock) | Host approves each arrival | `settings.knock` | Works, not editable | Server | KEEP | Safety |
| Host role, hand over, return | Host stays host; stand-in while away | server | Works | Server | KEEP | Mostly invisible |
| Remove, ban, undo | Person menu | server, `ui/people.ts` | Works | Server | KEEP | Stores expect it; bans are weak without accounts |
| Block for me | Hide one person's chat, voice, camera | `ui/blocks.ts` | Works | Local | KEEP | Stores expect it for user content [WEAK] |
| Report | Sends a report to the owner | `ui/report.ts` | Works | GitHub issue | KEEP | Same; the owner must be able to answer in time |
| Room rules, about 9 switches | Who may control, queue, loop, feed, stream, reactions … | `shared/settings-access.ts` | Apply, not editable | – | REDESIGN | Three only: only host controls, ask before letting in, lock the queue |
| People list | Faces, voice state, menu | `ui/people.ts`, `ui/phone-room.ts` | Sheet from the faces | – | KEEP | |
| Leave / clean end | Back to home | `web/room.ts` | Works | – | KEEP | Needs a clear native leave (voice too) |
| Reconnect, held seat, network fallback | Survives bad networks | `shared/connection.ts`, server | Works | WebSocket, HTTP | KEEP | Invisible; the shared module is reusable |
| "Still there?" idle card | Idle room pauses | `ui/idle-card.ts` | Works | Server | KEEP | Protects free limits |

### 1.3 Watching

| Feature | What it does | Where | Phone today | Depends on | Proposal | Reason |
|---|---|---|---|---|---|---|
| Synced play, pause, seek | One clock for everyone | `shared/sync-engine.ts`, `clock.ts` | Works | – | KEEP | The product |
| Wait for everyone, 3-2-1 | Starts together | `shared/waiting.ts` | Works | – | KEEP | Visible proof of sync |
| "Alex paused" notice | Says who did it | `web/room.ts` | Works | – | KEEP | Beside the player, never on YouTube |
| Sync everyone 🔄 | Manual re-sync | `web/room.ts` | Bare icon | – | DROP | Sync is automatic; put a "fix" in a menu [2] |
| Sync test | Test picture and beeps | `web/players/test.ts` | Removed | – | DROP | Trust demo for desktop |
| Playback speed | 0.25 to 3× (YouTube to 2×) | `web/room.ts` | Only sideways | – | LATER | Small, in the player menu |
| "Tap for sound" | Browser blocks sound at first | `web/room.ts` | Needed | Autoplay rule | REDESIGN | Should mostly vanish in an app; test on both systems |
| YouTube | Official player, 200×200 minimum | `players/youtube.ts` | Works | YouTube player in a web view | KEEP | Main source; no native YouTube player exists for this [WEAK] |
| YouTube search | In-app search | `ui/search.ts`, Worker | Search tab | About 100 new searches a day in total | KEEP | Quota is the hard limit; paste and share must be equal paths |
| YouTube playlists, Music lists | Up to 50 songs to the queue | `web/room.ts` | Works | Quota | LATER | By paste only |
| Paste a link | Any supported link | `shared/media.ts` | Works | Clipboard | KEEP | The one add box |
| Paste many links | Several at once | same | Works | – | KEEP | Free if paste exists |
| Direct video and audio files | mp4, webm, m3u8, mp3 … | `players/html5.ts`, `hls.ts` | Works, but no play, pause or progress controls over the file | Browser CORS | LATER | A native player would do it better; few people have such links |
| Vimeo | Link, search partly | `players/vimeo.ts` | Works | Web view | LATER | Little demand on a phone |
| Twitch | Live and recordings | `players/twitch.ts` | Often "too small": needs 400×300 | Big screen | LATER | Impossible upright on most phones |
| Kick live, Twitch clips | Shown, not really synced | `players/twitch.ts` | Works | – | DROP | Breaks the promise "in sync" |
| SoundCloud | Track link | `players/soundcloud.ts` | Works | Web view | DROP | Side road |
| Web radio | Live stations | `players/radio.ts`, `ui/radio.ts` | Works | – | DROP | Not watching together |
| Spotify / Apple Music link card | Finds the song on YouTube | `ui/music-link.ts` | Works | Quota | DROP | Spends search quota |
| Pasted song list, songs from a screenshot | Text recognition to queue | `ui/song-list.ts`, `ui/shot-read.ts` | Works | Heavy download, quota | DROP | Clever, rare |
| Source picker ⠿ and source menu | 11 tiles of sources | `ui/sources-pop.ts`, `ui/source-pick.ts` | Reduced | – | DROP | Five ways to add a video already [2] |
| Film page on any site | Extension puts the room on the film's site | `apps/extension` | Not possible; shows a notice | Extension | IMPOSSIBLE | Phones have no such extension; a browser inside the app is a store risk [WEAK] |
| Companion while others watch a film page | Chat, voice, faces without video | `ui/phone-room.ts` | Partly: notice plus room | – | REDESIGN | The honest answer for mixed rooms |
| Netflix and other protected services | – | – | No | DRM | IMPOSSIBLE | Never bypassed (invariant) |
| Watching a file from the phone | – | – | Not offered anywhere | – | DROP | Friends would not have the file |
| Queue: add, order, next | Shared list, plays on | `ui/queue.ts` | Works | – | KEEP | Reorder by drag handle |
| Voting on the queue | Votes move items | `ui/queue.ts` | Works | – | DROP | [R] |
| End card "Up next" | Choice at the end | `ui/end-card.ts` | Small | – | KEEP | Small; outside the player |
| ▶ feed for long videos | Chart or topic plays on | `ui/feed-window.ts` | Reduced | Quota | LATER | Shorts feed covers the need [2] |
| Pins 📌 | Marked moment with a note, 50 | `ui/pins.ts` | Kept on purpose (PH1) | – | LATER | Owner kept it once; ask him |
| Film time (planned start) | Countdown and invite text | `settings.startsAt` | Banner only | – | LATER | Only makes sense with notifications [R] |
| Full screen and sideways | Rail and chat beside the video | `ui/fullscreen.ts`, `ui/turn-note.ts` | iPhone: imitation only | Browser API | REDESIGN | Clear gain of an app; "only the video turns" stays |
| Chat over a sideways video | Side column | `ui/fs-layer.ts` | Yes | Width | REDESIGN | Beside the player, never over YouTube |
| Room rail, cinema mode, docks, free windows, hide panel | Desktop layout tools | `web/room.ts`, `ui/video-dock.ts` | Absent | Big screen, mouse | DROP | [D] |
| Keyboard shortcuts, drag a link in | – | `ui/shortcuts.ts`, `ui/keys.ts` | Absent | Keyboard, mouse | DROP | [D] |
| "Join in?" after a game or stream | One thing in the frame per person | `ui/frame-owner.ts` | Works | – | KEEP | Only if games or streams ship |
| Picture in picture of the video | – | – | Browser's own only | YouTube rules | IMPOSSIBLE | No background YouTube (rule in force) |

### 1.4 Shorts

| Feature | What it does | Where | Phone today | Depends on | Proposal | Reason |
|---|---|---|---|---|---|---|
| Same Short for everyone, swipe together | Anyone swipes, all move | `web/room.ts`, `ui/shorts-motion.ts` | Works, but swipes on the video do not reach us; bar, margins and ▲▼ do | YouTube player takes touches | REDESIGN | Owner's flagship wish; prototype first |
| Full-height look | 9:16 above a slim bar | `web/room.css` | Fits width, bar below | Browser bars | REDESIGN | Real edge-to-edge only with an app |
| Smooth change of video | Ready-made next player | `ui/shorts-spare.ts` | Switched off on phones | Memory, autoplay | REDESIGN | Decides whether it feels like Reels |
| Endless feed ♾ | Topics and pools | `ui/shorts-feed.ts` | Works | Quota, daily shared pool | KEEP | Needed for swiping |
| Discover chips | Popular, Music, Gaming, Comedy, Animals, Sport | `ui/feed-window.ts` | Works | Daily cached pool (cheap) | KEEP | Cheapest source; default |
| Steering: country, channel, "more like this" | Fine tuning | same | Works | Quota | LATER | |
| Add a Short by link or search ＋ | Into the line | `ui/shorts-add.ts` | Works | Quota | KEEP | Share-into-app is the main path |
| TikTok videos | Official player, link only, no feed | `players/tiktok.ts` | Works | TikTok player | LATER | No search or feed possible; a second player to keep alive |
| Loop, loop rule | Repeat a Short | `web/room.ts` | Dropped | – | DROP | |
| Faces beside a Short, speaking ring | Who is here, who talks | `ui/seats.ts` | Works, small | Width | REDESIGN | The part Reels does not have; may not cover the player |
| Face size setting | S, M, L | `ui/settings.ts` | – | Big screen | DROP | [D] |
| Shorts chat sheet, reactions | Talk while swiping | `web/room.ts` | Works | – | KEEP | |
| Way back to the room | ↩ Room | same | Works (added after owner's complaint) | – | KEEP | Owner's explicit condition |

### 1.5 Chat and reactions

| Feature | What it does | Where | Phone today | Depends on | Proposal | Reason |
|---|---|---|---|---|---|---|
| Text chat | Bubbles, last 1000 messages | `ui/chat.ts`, `shared/chat-store.ts` | Works | – | KEEP | |
| Links with a warning | Asks before leaving | `ui/links.ts` | Works | – | KEEP | |
| Images and GIFs | Shrunk, last 12 kept | `ui/chat-extras.ts` | Works | 10 MB a day per address | LATER | Moderation duty; not needed on day one |
| React to a message | Long press | `ui/chat.ts` | Works | – | KEEP | |
| @mention | Highlights a person | same | Works | – | LATER | Useful once there are notifications |
| Delete my message | For everyone | same | Long press | – | KEEP | Expected |
| Private message | One person only | same | Works | – | DROP | Everyone has a messenger; more abuse risk |
| Room activity lines | Joined, paused, skipped … | same | On; can fill the chat on bad networks | – | REDESIGN | Joins and leaves only, grouped |
| Unread count | Badge | same | Works | – | KEEP | |
| Flying emoji reactions | Seen by all | `ui/reactions.ts` | Works | Hover for some parts | REDESIGN | One row of 6 to 8; never over YouTube |
| Hand signs with skin tones | Two more pages | same | Works | – | DROP | System emoji keyboard has them [2] |
| Custom emojis | 24 per room, 12 own | same | Works | Upload | LATER | User images again need moderation |

### 1.6 Voice

| Feature | What it does | Where | Phone today | Depends on | Proposal | Reason |
|---|---|---|---|---|---|---|
| Join, mute, leave voice | Up to 8, direct between people | `ui/voice.ts`, `shared/voice-p2p.ts` | Works in front only | WebRTC | KEEP | Second core feature after sync |
| Voice with the screen off or another app open | – | – | iPhone stops it | Background audio | REDESIGN | Main technical gain; voice only, not YouTube's sound |
| Speaking rings | Who talks | `ui/speak-ring.ts` | Works | – | KEEP | |
| One person's volume, mute for me | As Discord does (VOL1) | `ui/voice-gain.ts` | Works, with an iPhone workaround | Web Audio | KEEP | Owner asked for it |
| All voices volume | One slider | `ui/voice.ts` | Not on phone (open question) | – | LATER | Phone volume keys; film-versus-voice balance is the real need |
| Deafen | Hear nobody | `ui/voice.ts`, `ui/deafen.ts` | Not verified | – | DROP | Leave voice does it |
| Push to talk, talk window | Hold a key | `ui/ptt-key.ts`, `ui/talk-window.ts` | Hidden | Keyboard | DROP | [D] |
| Lower the film while someone talks | Ducking | `web/room.ts` `#opt-duck` | Absent: setting exists on film pages only | Extension | LATER | Useful idea on a phone speaker, but new work; test with the system's own ducking |
| Check before joining | Mic test, level | `ui/voice-check.ts` | Works | – | REDESIGN | Permission text and output choice (speaker, earpiece, headset) |
| Notice: others in voice see your address | Shown before first join | `ui/voice-check.ts` | Works | – | KEEP | Privacy promise; must fail closed |
| "Could not connect" note | When a direct line fails | `ui/voice.ts` | Works | No relay server | KEEP | More frequent on mobile networks; relay costs money |
| Echo control | Film sound into the mic | `ui/voice.ts` | Browser does it | – | REDESIGN | Phone speaker plus film is the hardest case; test early |

### 1.7 Camera and screen sharing

| Feature | What it does | Where | Phone today | Depends on | Proposal | Reason |
|---|---|---|---|---|---|---|
| Camera on, off, flip, mirror | 320×240, 15 fps | `ui/voice.ts`, `ui/cam-mirror.ts` | Works | WebRTC | KEEP | In 1.1 if time is short |
| Fixed camera row | Up to 3 whole tiles, "+k" | `ui/phone-room.ts` | Works | – | KEEP | Owner's choice after "half a camera shows" |
| Big cameras when nothing plays | Fills the empty video place | same | Works | – | KEEP | Makes the room a call |
| Camera windows, sizes, pinning, strip, floating window | Desktop placement | `ui/cam-float.ts`, `cam-frame.ts`, `cam-pip.ts` | Removed | Big screen, Chrome API | DROP | [D] |
| Camera returns after app switch | Recovers the picture | `ui/voice.ts` | Works partly | – | KEEP | System pauses cameras in the background anyway |
| Watch someone's stream | Up to 4 viewers | `ui/live.ts`, `shared/live-p2p.ts` | Works | WebRTC | LATER | Receiving is modest work; say "on a computer" until then |
| Share my screen | – | `ui/live.ts` | Never on phones | Browser API | DROP | Heavy on both systems; protected apps show black; copyright risk |
| Quality modes, camera in the corner of a stream | – | `ui/live-compose.ts` | – | Big screen | DROP | [D] |

### 1.8 Table games (played together)

All: `web/games/stage.ts` (2,233 lines), hall `games/gallery.ts`, rules in `shared/games/`, one server object per table.
Phone today: a Games tab; the game takes the whole screen and the video stops. An app needs new screens for each.

| Feature | What it does | Where | Phone today | Depends on | Proposal | Reason |
|---|---|---|---|---|---|---|
| Games hall | Choose, join, watch a table | `games/gallery.ts` | Own tab | – | LATER | An empty tab in v1 is worse than none |
| Draw & Guess | 2 to 8 | `games/draw.ts` | Works | Finger drawing | LATER | Best phone fit; first candidate |
| Quiz | 2 to 8, English and Turkish bank | `games/quiz.ts` | Works | – | LATER | Second candidate; simple screens |
| Classics | Tic-tac-toe, Four in a Row, draughts, chess, backgammon, reversi | `games/match.ts` | Works | Small boards | LATER | One frame, six games; tic-tac-toe and Four exist twice [2] |
| Sea Battle | 2 to 6 | `games/sea.ts` | Cells about 37 px, zoom | Big screen | LATER | Under the 44 px target |
| Last Heart | Betting-style card game, no money | `games/poker.ts` | Works | – | DROP | May raise the age rating as simulated gambling [GUESS] |
| Five Frames Duel | Word race, 2 to 6 | `games/duel.ts` | Works | Keyboard | LATER | Same game as the solo one [2] |
| Play against Stub | Computer opponent | `games/stub.ts` | Works | – | LATER | With Classics |
| Watch a table, rematch, results, rules cards, referee | Around every game | `games/result.ts`, `referee.ts`, `how-to-play.ts` | Works | – | LATER | Come with the first game |

### 1.9 Side games (alone, beside the video)

| Feature | What it does | Where | Phone today | Depends on | Proposal | Reason |
|---|---|---|---|---|---|---|
| Snack Bar | Idle shop game | `games/snack-bar.ts` (1,617 lines) | Whole screen | Space beside the video | DROP | "Beside the video" does not exist on a phone [D] |
| Window Garden | Idle plants | `games/garden.ts` (1,103 lines) | Whole screen | Same | DROP | [D] |
| Five Frames | Daily word | `games/five-frames.ts` | Whole screen, system keyboard | – | DROP | Pulls people out of the room; revisit as a daily reason to return |
| Tips and cuttings between friends | Small gifts | same files | Works | – | DROP | Goes with the games |

### 1.10 Looks and sounds

| Feature | What it does | Where | Phone today | Depends on | Proposal | Reason |
|---|---|---|---|---|---|---|
| 10 themes | 5 plain, 5 scenes | `web/themes.ts`, `shared/themes.ts` | 5 plain only | Big screen for scenes | REDESIGN | One dark, one light, follow the system |
| Fonts | Several choices | `web/themes.ts` | Removed | – | DROP | System font size matters more |
| Drawn avatars | Grid of characters | `ui/avatar.ts` | Works | – | KEEP | Identity without uploads: nothing to moderate |
| Sound effects | Join, message, countdown | `web/sound.ts` | Works | Web Audio | REDESIGN | Three or four, plus haptics |
| Mascot Stub | Empty states, costumes | `shared/mascot.ts` | Works | – | KEEP | Brand; no costumes |

### 1.11 Recap and extras

| Feature | What it does | Where | Phone today | Depends on | Proposal | Reason |
|---|---|---|---|---|---|---|
| Session recap | Show after 2 h together | `ui/recap.ts` | Removed | Time together | DROP | [R] |
| Group photo | Shareable picture | `ui/recap-photo.ts` | Removed with it | – | LATER | Could become the app's shareable card |
| Rate the film | 6 questions | `ui/film-rate.ts` | Only when offered | Film pages, files | DROP | Never shown for YouTube, so almost never in an app |

### 1.12 Settings and accessibility

| Feature | What it does | Where | Phone today | Depends on | Proposal | Reason |
|---|---|---|---|---|---|---|
| Me tab | Name, colour, language, sounds, links | `ui/phone-room.ts` | Works | – | REDESIGN | Profile, Settings and Me are one place [2] |
| English and Turkish | Full in both | `web/i18n.ts`, `i18n-tr.ts` | Works | – | KEEP | English default; reuse the texts |
| Reduced motion, contrast, names, 44 px targets | Accessibility rules | across `web/` | Works | – | KEEP | Native screen readers need their own pass |
| Less noise: emojis off, notices off | Toggles | `ui/settings.ts` | Partly | – | LATER | Better defaults first |
| Reset this browser | Clears local data | `ui/browser-reset.ts` | Works | Browser | REDESIGN | "Delete my data on this phone" |
| Tablet layout | Chat always visible | `web/tablet.css` | Own layout | Width | REDESIGN | Two-pane room; the owner wants tablets separate |
| Notifications | – | – | None | Push service, new data | LATER | "Your room is open" and film time; needs a privacy change |

### 1.13 Help, legal, feedback

| Feature | What it does | Where | Phone today | Depends on | Proposal | Reason |
|---|---|---|---|---|---|---|
| Help page | Questions and answers | `apps/web/public/help.html` | Works | – | REDESIGN | Short in-app list, link to the page |
| Privacy, terms, licences | Legal pages | `privacy.html`, `terms.html` | Works | – | KEEP | Need app-specific additions |
| Feedback form | Note to the owner | `ui/feedback.ts` | Works | GitHub issue | KEEP | Only source of real reactions |
| Connection check | Tests the network | `web/diag.ts`, `/connection` | Works | – | KEEP | Hidden under Help; voice problems will come |
| Thank-you page | Names of early testers | `thanks.html` | Works | – | DROP | Link is enough |
| Extension page and update notices | Install help | `extension.html` | Hidden | Desktop | DROP | [D] |

### 1.14 Test and operations (not user features)

| Feature | What it does | Where | Phone today | Depends on | Proposal | Reason |
|---|---|---|---|---|---|---|
| Test Lab | Scenarios, fake friends | `ui/test-lab.ts` | Behind a code | Browser | REDESIGN | Small hidden diagnostics screen; the rule "every card has a lab hook" needs an app version |
| Measurements, video start timing | Numbers for tuning | `ui/start-timing.ts` | Behind a switch | – | KEEP | Shorts change time is the number to watch |
| End-to-end tests with fake users | Protocol checks | `scripts/e2e` | – | Server | KEEP | They protect the app too |

## 2. Duplicates to merge before designing screens

- Adding a video: source picker, source menu, search box, link box, Shorts ＋. The November council counted five
  (`internal/research/council-review-2026-11.md`). In the app: **one box** that searches or takes a link, plus share-into-app.
- Reacting: flying emojis, message reactions, custom emojis, hand signs. Keep the first two.
- Me, Profile, Settings: one screen. Continue card and saved rooms: one list.
- Tic-tac-toe and Four in a Row exist alone and inside Classics; Five Frames and Duel are one idea.
- Sync button and automatic sync. WhatsApp button and share sheet.

**"Rarely used" notes found:** `internal/VIZYON.md` and `ROADMAP.md` name planned start, voting, saved room and recap. I disagree
on saved rooms: rare on a website, but the natural first screen of an app [GUESS].

## 3. Texts and promises that must stay true

| Promise | Consequence in an app |
|---|---|
| Free, no account, no ads (`web/home.ts`, `help.html`) | No sign-in wall; store "sign-in required" answers stay "no" |
| "**No app** · a link, on a computer or a phone" and "nothing to install" (`web/home.ts`) | Stays true only if friends can still join in a phone browser. Never force the app; the home text needs new words |
| "An app for them is on the way" (`touchNote`, `web/i18n.ts:283`) | Already promised publicly, no date. Do not add one |
| Voice and camera go directly, never through our server, never recorded (`privacy.html`) | Choosing a relay or media server later changes this text first |
| No tracking tools (`help.html`, `privacy.html`) | No analytics or ad kits; crash reporting must be weighed and declared |
| Room deleted a day after it empties, saved room 30 days | Push must not need longer storage |
| At least 13; under 16 with a parent's permission (`terms.html`) | Store age answers must match |
| Reports answered within 72 hours (`terms.html`, `help.html`) | One student must really be able to do it |
| Neutral tool; no film, series or piracy names; a service named only if it works (CLAUDE.md §6) | Store texts must not say "any site": true for the extension only |
| Never "open source"; no donation prompt in a room | Same in store texts |
| Nothing of ours over a playing YouTube player; no background YouTube; DRM never bypassed (CLAUDE.md §7, `VIZYON.md`) | Limits the Shorts design directly |
| Slogans are the owner's (home: "Different screens, same moment."; invite: "I saved you a seat 🍿") | Reuse as they are |
| No technical words; English first, Turkish second | Same glossary |

## 4. The owner's own wishes and complaints about phones

| Date (2026) | What he said or decided | Where |
|---|---|---|
| 29 Oct | The phone should be great, everything in its place, and able to grow into a store app | `internal/archive/status-history.md` ~l.124, `internal/apps.md` |
| 31 Oct | Room did not connect on a phone hotspot: "important" | `status-history.md` ~l.321, `hotspot-connection.md` |
| 1 Nov | Does not like the phone version: "the PC page squeezed onto a phone"; make it feel like an app, fitted and fast | `status-history.md` ~l.305, `ROADMAP.md` ~l.133 |
| Nov | Tablets separate from phones; scene themes do not fit a phone | `ROADMAP.md` ~l.139, `shared/themes.ts` |
| 4 Nov | Friend's camera black; camera controls "very troublesome"; slow lens change; rear camera mirrored (CAM1) | `internal/archive/cards-done.md` ~l.211 |
| 13 Nov | After seeing a competitor's app: "bottom tabs, one input row; do it our own way"; later that day "more optimized and basic, many features can go; later we point to the app" (PH1) | `cards-done.md` l.2125, l.2155 |
| 13 Nov | Games in a bottom tab, upright only (PH2); block and report before 1.0 (SAFE1) | `cards-done.md` ~l.2204 |
| 29 Oct | Shorts scrolling: "working is not enough, make it great" | `cards-done.md` ~l.1224 |
| 15 and 22 Nov | Shorts: a way back on a phone, better first seconds, see who talks (SH1); move like Reels (SHW1) | `cards-done.md` l.2607, l.3292 |
| 19 Nov | "Everything upright, except watching the video" (PH4); games on a phone "very bad": proportions, taps, overlaps (GPH1) | `cards-done.md` ~l.3037, ~l.3081 |
| 22 Nov | Computer first; the phone site only has to work; an app comes later | CLAUDE.md §6 |
| 24 Nov | "Much more basic; remove broken or pointless features"; a game takes the whole screen; cameras fixed; "half of a camera shows" (PH5) | `internal/design/phone-simplify.md` |
| 17 Dec | A friend's volume "as Discord does" (VOL1) | `cards-done.md` l.4507 |
| 20 Dec | The site stays plain TypeScript; an app reuses `packages/shared`; React Native is a candidate after 1.0 | `internal/STATUS.md` "Owner's decisions" |

Pattern: every complaint is about **fit, touch and calm**, never about a missing feature.

## 5. Phone problems: does a native app fix them?

| Problem today | App fixes it? | Note |
|---|---|---|
| No real full screen or turn lock on iPhone | Yes | |
| Browser bars, keyboard jumps, back-button tricks | Yes | |
| Voice and camera stop when the screen locks or the app changes | Voice yes, camera no | Needs background audio; a store reviewer will ask why |
| iPhone ignores per-person volume | Yes | The workaround can go |
| "Tap for sound" after joining | Mostly | Must be tested in the web view |
| Share into the room missing on iPhone | Yes | |
| No notifications | Yes | New data, new privacy text |
| No controls over a direct file video | Yes | Own player |
| Slower first load (room 473 to 877 ms in the 25 Nov sweep, `internal/qa-sweep-25nov.md`) | Yes | Not for the YouTube player itself |
| Cut-off texts, desktop wording in permission help | Yes | New screens |
| Swipes on a Short do not reach us | **Partly, unproven** | A native gesture layer sees touches, but blocks YouTube's own buttons and may break its overlay rule |
| YouTube ads, logo bar, videos that forbid embedding | No | |
| About 100 new YouTube searches a day for everyone together | No | An app audience makes it worse |
| Film pages, protected services | No | |
| Voice failing on some mobile networks (no relay) | No | Phones on mobile data are the worst case |
| Address visible to people in voice; battery and data of direct video | No | |
| Twitch minimum size; small Sea Battle cells | No | |
| Bans easy to get around | No | |
| Free server limits | No | |

## 6. The ten features that define the product

1. **A room by link, no account.** The lowest hurdle of any such tool; everything else depends on it.
2. **Close shared play, pause and seek.** The engine and the server clock are the real craft, and reusable.
3. **YouTube with search and paste.** The only large legal source that works on a phone.
4. **Shorts together.** What the project's research calls unmarketed by others; made for a hand.
5. **Voice while watching.** Turns "same video" into "together".
6. **Faces and cameras beside the video.** Same reason; also what a Shorts app alone lacks.
7. **Chat with quick reactions.** For those who cannot talk.
8. **A shared queue that plays on.** Keeps the evening going.
9. **Invite: share, QR, a link that always opens; saved rooms.** The growth path and the return path.
10. **Host tools with block and report.** Not exciting, but without them no store entry and no trust.

Not in the ten: films on any site (defines the desktop product, impossible here), games, themes, recap.

### Smallest first version (proposal)

**In:** create, join, saved list · invite by share sheet, QR and links that open app or browser · one box to search or paste, share-into-app
(Android first if iOS is late) · YouTube with sync, wait, queue · Shorts full height with shared swipe, Discover chips, faces ·
voice that survives a locked screen, per-person volume · text chat, message reactions, one emoji row · name and drawn avatar · remove, ban, ask before
letting in, block, report · honest "this film needs a computer" screen with chat and voice still working · dark and light ·
English and Turkish · help, privacy, terms, feedback · two-pane tablet room.

**1.1:** cameras (if not ready), chat images, notifications, pins, speed. **1.2:** one or two games (Draw & Guess, Quiz), watching streams.

**Rules for cutting if time runs short:** cut cameras before voice; search before paste; light theme before sideways viewing.
Never cut: joining a room made on the web, block and report, the browser path for friends without the app.

**Prototype before design (one or two days):** a YouTube Short in a web view, edge to edge, with a native swipe, on one real iPhone
and one Android phone; measure change time and check what happens to YouTube's own buttons. If this fails, the flagship
idea changes and so does the plan.

### Conflicts to settle

- `internal/research/mobile-app.md` (13 Nov) advised installed site → packaged site → wrapper, and **no true native app before
  1.0**. The new brief asks for a real app in mid-January to early February. The site itself is not at 1.0 and the extension is not in
  its store yet (`STATUS.md`, `ROADMAP.md` "Focus"). The owner should know he is reordering his own plan.
- `ROADMAP.md` still lists new features as frozen, and CLAUDE.md §6 says computer first. Both need a line once the app is decided.
- The product was renamed on 18 Dec and its own domain is not bought yet; links that open the app are tied to a domain.

## What could not be checked

- **Real use:** no analytics exist, so no feature's use is known.
- **Real devices:** nothing was run. "Phone today" comes from code and project docs; games and side games mostly from docs only.
- Screenshots in `docs/internal/design/` were not opened.
- Store rules, YouTube terms and player behaviour in a web view were **not** re-read here; [WEAK] marks rest on the November note. Other
  notes in this folder should decide these.
- The source picker's "reduced" and similar short phone notes were read from docs and styles, not tried. Line numbers marked ~ are approximate.
- Owner quotes are the repo's own English translations or summaries of what he said in Turkish.

## Sources

Repo docs: `README.md`, `CLAUDE.md`, `docs/internal/`: `VIZYON.md`, `ROADMAP.md`, `STATUS.md`, `apps.md`, `order-of-things.md`, `gelecek-fikirler.md`,
`architecture/reference.md` (in part), `design/phone-room.md`, `design/phone-simplify.md`, `research/mobile-app.md`, `research/council-review-2026-11.md`,
`research/newcomers-help-shorts.md`, `qa-sweep-*.md`, `archive/cards-done.md`, `archive/status-history.md` (in part).
Code: `apps/web/src/home.ts`, `room.ts`, `i18n.ts`, `ui/*`, `games/*`, `players/*` (names, sizes, selected parts), `packages/shared/src/protocol.ts`,
`themes.ts`, `games/catalog.ts`, `apps/server/src/room.ts` (limits). Public pages: `help.html`, `privacy.html`, `terms.html`, `extension.html`, `thanks.html`.
