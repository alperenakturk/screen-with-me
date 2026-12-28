# The mobile app: decisions, evidence and plan (App Store + Google Play)

_23 Dec 2026, card APP1. The owner asked for "a real mobile app for the App Store and Google Play, phone and tablet", not
the website in a wrapper. This page holds the positions and the plan; the evidence, with sources and dates, is in the area
notes listed at the end. It replaces the study of 13 Nov 2026 (`../archive/mobile-app-2026-11.md`: installed site, then
packaged site, then wrapper) and the order in `../apps.md`. Not legal advice._

Marks used here and in the notes: **[READ]** primary page or source code opened · **[TEST]** measured or run by us ·
**[WEAK]** secondary source or search excerpt · **[GUESS]** our inference.
**Status: proposals; the design document the owner approved on 23 Dec 2026 is `../design/mobile-app-spec.md`** (where the two differ, that one counts). The owner's answers are recorded in "Open questions" below; product code starts only
after he has approved a design document.

## 1. The positions in one screen

| Question | Position | Would change it |
|---|---|---|
| Which technology? | **React Native with Expo** (SDK 58), in this repo as `apps/mobile`, using `packages/shared` directly | Voice in the background fails on real phones, also with the second voice library; then Flutter. (A quiet film or a failing swipe would fail in Flutter too: then the design changes, not the technology) |
| One app or two? | One code base for iPhone, iPad, Android phones, tablets and foldables; system bars, sheets and back gesture of each platform | – |
| How big? | **APK about 50 MB, download from Google Play about 25 MB** (§3: 48 and 22 measured without our own screens and pictures) | – |
| Shorts like Reels? | **Yes, full width and almost full height.** Everything of ours sits in the strip under the video, never on it. The swipe starts in the strip | YouTube's written yes to a swipe on the picture |
| Films from other sites? | **Not inside the app.** Possible, but against the stores' written rules, and the penalty is the whole developer account. The phone becomes the second screen; the countdown start gets better | A Safari extension later: that way is allowed |
| Login? | **None in version 1.** A secret on the phone keeps host rights and bans across restarts (not across a reinstall). Saved rooms are the friend groups | People ask for a friends list, and a lawyer has answered the Turkish question |
| What is in version 1? | One thing done well: your room, YouTube and Shorts in sync, voice, cameras, chat (owner, 23 Dec) | – |
| Which store first? | Android first (installable builds from week one), iPhone right behind it from the same code | The owner has an iPhone and an Apple account early |
| When? | Friends can install test builds early. The public day on Google Play is about five weeks after the first closed-test build; how long that build takes is estimated in the design document, not guessed here | – |

## 2. Technology

**Choice: Expo SDK 58 / React Native 0.88, TypeScript.** Details and scores: `mobile-app/stack.md`; reuse: `mobile-app/code-audit.md`.

- **It keeps our craft.** Of 16,311 shared lines that matter to a client, 8,304 run unchanged and 5,568 need small additions
  (a complete `URL`, `crypto.getRandomValues`): 85 %. The type check, the bundler and 985 of 1,014 shared tests agree [TEST]. Flutter,
  Kotlin or Swift reuse none of it.
- **It is a real app.** The screens are the phone's own views. Of the website, only texts, art and rules carry over: no page, no CSS.
- **It works from Windows.** Changes appear on a real iPhone without a Mac; iPhone builds run in the cloud. A Mac helps but is not needed; an iPhone is, and a paid Apple account for anyone else's iPhone.
- **The server needs no change for a prototype** that joins, syncs and chats [READ]. A store release needs some (§12).
- **Known weak points:** the voice library still uses React Native's old module system, which a later version will drop; timers stop in the
  background on Android; crashes in Swift / Kotlin parts are hard to read without a Mac. Jitsi Meet ships the same mix (React Native, the same
  voice library, shared YouTube) and is the reference to read; it also got a report of a very quiet film.
- **Where the sync engine runs:** in the app, not in the video's web page. The page stamps its own times, the app drops late reports (`mobile-app/code-audit.md` §3).
- **Own lock file for `apps/mobile`:** its packages must never be installed in the job that deploys the site.
- **Second choice: Flutter.** Good, but the room logic would be written twice and its web views are the weak spot on Android.
  **Not Capacitor:** that is the wrapper the owner does not want, with weak background voice on iPhone.

**How stores with both platforms do it** (`mobile-app/stack.md` §6, `../design/mobile-app.md` §1): one code base, native navigation and sheets per platform,
the brand in the content. Bluesky, Discord and Jitsi use React Native; Partiful (React Native) was Google Play's best app of 2024. Zulip left React Native
for Flutter and is happier: a fair warning.

## 3. Size

Built and measured on 23 Dec 2026 as release versions for today's Android phones (64-bit ARM), code shrinking on [TEST]:

| Android | APK (the installable file) | Download from Google Play, about |
|---|---|---|
| Empty Expo app | 20.7 MB | 9 MB |
| **Expo app with every library we are likely to need** (voice and video calls, web view, lists, animation, images, push, video files, key store) plus our shared code | **48.4 MB** | **22 MB** |
| Flutter app with a similar set of libraries, most of them not called by any code yet, so a lower limit | 28 MB | 14 MB |
| Empty Capacitor app (the wrapper; it uses the phone's own web view) | 1.1 MB | 1 MB |

Flutter is smaller, by perhaps 10 MB in the end [GUESS]. That is no reason to write the room logic twice (§2).

"Download" is the sum of the compressed parts in the store package; Google shows the exact number only after an upload. The voice library alone is 12.6 MB
of the APK and 6 MB of the download. Our own screens, pictures and sounds are not in it yet.

- **Expect an APK of about 50-55 MB and a download of about 25-30 MB** [GUESS from the table]. Goal: the Play download stays under 40 MB.
- **Never hand out one APK for all processor types:** Bluesky's and Mattermost's all-in-one files weigh about 250 MB. Friends get the 64-bit ARM file or the store's test link.
- **iPhone: not measured**, that needs a cloud build with an Apple account. The iPhone files of two React Native chat apps weigh 47 MB (Mattermost 2.47.1) and 67 MB
  (Rocket.Chat 4.78.1).
- For comparison, 64-bit ARM APKs (GitHub releases, Dec 2026): Notesnook 41 MB (React Native), LocalSend 45 and Immich 71 (Flutter), Element X 117 (native).

## 4. YouTube and Shorts (`mobile-app/youtube.md`)

- **Allowed:** the official player at full width (390 × 693 on a 390 × 844 iPhone: all of the width, 82 % of the height); two players sliding past each
  other while only one plays; loading the next one without playing it; sound without a tap.
- **Not allowed:** anything in front of any part of the player (faces, chat, emojis, an invisible touch layer), zooming or cropping it, playing it in the
  background or in a small floating window, our own ads next to it, rewards for watching.
- **The swipe:** YouTube forbids using touches *on the player* to start actions for the user. A swipe that starts in our strip is safe, even if the finger then
  travels over the video. A swipe that starts on the picture is grey. Build it so that it feels right with the strip and two small buttons, ask YouTube about the
  other way in the audit form, and leave that code out of store builds until YouTube says yes (Apple treats a dormant switch as a hidden feature).
- **Tried on an Android 16 emulator** (throwaway app, 23 Dec 2026, not a phone) [TEST]: the official player filled the full width (411 × 742) above a strip
  of 96, with nothing over it; a Short started by itself **with sound**, no tap; the next one started 1–6 s after the swipe on this slow emulator. Swipes from
  the strip worked in 12 of 14 tries upwards (one miss while the app was still loading, one unexplained) and in 4 of 4 quick flicks downwards. Slow short pulls
  downwards were lost, because the strip is low: the design needs a "previous" button and a lighter trigger. Swipes on the picture (the grey way) worked 3 of 3.
  Taps still reached YouTube's own controls. Going to the home screen stopped the video. Smoothness was not judged: an emulator cannot show it.
- **Where Shorts come from:** YouTube has no Shorts feed for developers, and searches are limited to 100 a day for the whole product. So: chosen
  channels, playlists, pasted links and "share to Moviemigo" from the YouTube app.
- **The app must identify itself** to the player with its app id, and must stop YouTube by itself when it goes to the background, because our voice call
  keeps the app awake.
- **TikTok** can be synced as a guest in the queue (non-commercial). **Instagram Reels cannot** (no player to command).
- **Honest warning:** of 1,445 recent reviews of rival apps, one mentions Shorts. Synced swiping makes us different; that people want it is unproven. The
  site already has it: ten pairs of friends can try it for a week now, before any app work (`mobile-app/users-and-ideas.md`).

## 5. Films from other sites (`mobile-app/outside-films.md`)

Possible, not automatically punished, but against the rules (Apple 5.2.2, Google "Device and Network Abuse"). Apple removed Rave in Aug 2025 and closed its
developer account in Dec 2025; Juno and Musi fell after YouTube's complaints. One account carries our whole product, so: no in-app browser for other sites.
What we do instead: **(1)** version 1: the film plays on the computer or TV and the phone is chat, voice and play / pause for the same room; **(2)** next: a countdown start
for people who watch in their own film app; **(3)** next: own files, pasted video links and free legal sources; **(4)** later a Safari extension on iPhone and a Firefox
one on Android.

## 6. What goes in, what stays out (`mobile-app/features.md`, 152 rows)

60 keep · 24 redesign · 28 later · 37 drop · 3 impossible (film pages of any site, protected services, YouTube in a floating window).

| Version 1 | Next | Not in the app |
|---|---|---|
| Create, join, saved rooms ("our room" first) | One person on a computer and a phone counts as one | Any-site films, protected services |
| Invite by share sheet, QR and links that open the app **or** the browser; "tonight's ticket", a keepsake of the evening on the phone only (his pick, last step) | "Sam opened your room" notification, only when asked for | Public rooms, meeting strangers |
| One box: search or paste; "share to Moviemigo" from other apps | "I left you 5 Shorts" with reactions at the right second | Radio, SoundCloud, themes with scenes, floating windows, tips, TV mode |
| YouTube in sync, waiting for each other, queue | Chat pictures, pins, speed | The poker-style game (a gambling rating) |
| Shorts with a shared swipe | Games: the owner decides later (our proposal: Draw & Guess and Quiz first) | Streaks, points, rewards for watching |
| Voice that survives a locked screen; cameras, at most 4, on weak phones 2; separate volumes for film and friends | Countdown start, own files | Login, ads, tracking, a payment wall on voice |
| Chat, message reactions, one row of emojis | "Bed mode": sleep timer, dim controls | |
| Remove, ban, knock, report; a block that covers chat, voice and camera | | |
| Terms before the first join, word filter, delete my data | | |
| Phone as second screen of a film on the computer | Safari extension, home-screen widget | |
| Screens that adapt to phone, tablet and foldable; dark and light; English and Turkish | Polished two-column tablet extras | |

**Order inside version 1**, so that every step is usable by itself: room + YouTube + chat → safety tools → voice → Shorts → cameras → polish. If time runs short, the public release
waits; nothing unsafe goes out early.

What people complain about in rival apps, in order: it does not play or sync (at least 45 % of low reviews), money (17 %), login mazes, voice, ads. Working every
time beats every idea on this list.

## 7. Login and backend (`mobile-app/login-backend.md`)

- **Version 1: no accounts, but room for them** (owner, 23 Dec): every person is an id made from the phone's secret, never the name, so that an account can later adopt it.
  The phone keeps one secret in its key store (Keychain / Keystore). Every room sees a different badge made from it, so host rights
  and bans survive a restart while nobody can follow a person from room to room. Deleting the app deletes the secret, on purpose: a new install is a new person.
  Moving to a new phone: scan a QR code first.
- **Friends:** a saved room *is* the group. Later, "tell me when this room opens" stores a notification address inside that one room.
- **Libraries:** own code on Web Crypto and `expo-secure-store`; `expo-notifications` for push. If a profile is ever needed: passkeys with Better Auth on
  Cloudflare D1. Never e-mail or phone login, contact upload or public profiles.
- **Why not "just add Google login":** it brings Apple's second-login rule, deletion duties, Google's automatic sign-in restore from April 2027 and, in Turkey,
  the open question of the age check at account creation.
- **Server cost:** the Cloudflare free plan stops every room when its day is used up. Move to the $5 plan **with a spending limit** before the public
  release (owner's decision). `load-test.md` and `costs.md` have two outdated numbers; the note lists them.

## 8. Voice and camera (`mobile-app/voice-camera.md`)

- Our own voice code can be reused almost as it is. Two libraries are tried in the proof: `react-native-webrtc` and LiveKit's version of it (without LiveKit's service),
  the only one that can ask the iPhone to lower the film less.
- **The biggest technical risk of the whole app:** on an iPhone the system lowers every other sound during a call, so the film may become too quiet on the
  loudspeaker. Several developers report exactly this. It is the first test on a real iPhone, before any design depends on it.
- On mobile data some pairs of phones cannot reach each other directly; without a relay server they hear nothing. Plan Cloudflare's relay (1,000 GB a month free)
  with our own monthly cap, for voice only (owner's decision: it needs a card on the account).
- Cameras: at most 4, always started by the person; not in a store build until the heat and battery test passes.

## 9. Security (`mobile-app/security.md`: threat model, MUST / NEVER lists, ranked risks)

**Must:** limits and checks stay on the server; the video page is treated as hostile (it gets a video id, returns a few checked numbers, and never the microphone);
our own small player page bundled in the app; keys in the key store and out of backups; a "join this room?" screen before anyone sees your address; a minimum version and an off
switch from the first build; new packages wait seven days and run no install scripts; an own domain before public links; an **app id chosen once and for ever**
(its last word must not be a real internet ending such as `.app`).
**Never:** a secret in the app or repo; a browser for any site with a bridge to our code; certificate pinning; self-made cryptography; unsigned updates over the
air; ads, trackers, session replay; a public room list; the Test Lab in a store build.

## 10. The stores (`mobile-app/apple.md`, `mobile-app/google-play.md`)

| | Google Play | App Store |
|---|---|---|
| Fee | $25 once, no prepaid cards | $99 a year, no student waiver |
| Shown publicly | Legal name and country; the full address too once the app earns money there | Legal name |
| Needs | An Android 10+ phone for the identity check | An iPhone or iPad; a Mac is not needed |
| Testers | Internal test at once (100 people); then **12 people opted in for 14 days in a row** before the public release may be asked for | TestFlight: 100 internal, 10,000 external |
| Realistic public day | about 5 weeks after **both** the account and an installable build exist (for example both on 14 Jan → about 16 Feb; best 3, bad 8 weeks) | February at the earliest; enrolment from Turkey often gets stuck, so it starts first [WEAK] |
| Must have | Terms before writing, report, block, a filter; honest forms; no hidden features; no donation link; neutral texts without film names | the same, plus proof that we may show each service; reports answered in 24 hours (we promise 72, aim for 24) |
| Coming gates | Feb 2027 memory rules, April 2027 foldable layouts (otherwise no updates), Aug 2027 Android 17 | April 2027 iOS 27 SDK and free window sizes on iPad |

**Law, for a lawyer:** Turkey's rules for under-15s on "social networks" (in force since 1 Nov 2026) have no size limit in the clause we read. Whether an account-free,
invite-only tool is covered is open. The same rules limit swipe-fed video for accounts of 15-17-year-olds, so the question matters for Shorts. Until there is an answer: no
accounts, no public profiles, and Google Play's audience set to 18+ (proposal; the site's terms say 13+, and Apple's likely rating is 13+, so all three need one line
that fits).
**Countries at first:** Google Play without the US and Brazil, whose age-check laws ask for extra work; the same question for Apple, where the US is the biggest
English-speaking market (owner's decision).

## 11. What it costs

| Item | Money |
|---|---|
| Google Play account | $25 once |
| Apple Developer Program | $99 a year |
| Domain `moviemigo.com` (needed for links that open the app) | about $10–15 a year |
| Cloudflare paid plan with a spending limit | $5 a month, from the public release |
| Expo cloud builds | free: 15 iPhone + 15 Android builds a month; Android also builds on the owner's PC |
| Relay for voice, push, crash reports from the store consoles | free at our size |

The owner opens every account himself; Claude signs up for nothing.

## 12. Plan

0. **They take time:** store accounts (the owner opens both during the break; an Apple enrolment that gets stuck delays every iPhone friend); a lawyer gets the open legal
   questions before the public release; ten pairs of friends try the site's shared Shorts for a week.
1. **Answers** (the questions below), then the design direction, then the first designs for phone and tablet.
2. **One-week proof on real phones** (throwaway code; pass / fail limits in `mobile-app/voice-camera.md` §7 and `mobile-app/stack.md`). **Results so far:
   `mobile-app/device-test.md`** (23 Dec 2026: the test app is built and voice with the website works on an emulator; no real phone tested yet).
   - Android, at once: film volume and echo on the loudspeaker during a call · voice with the website, screen locked for 15 minutes · Shorts on a cheap phone · two
     phones on mobile data.
   - iPhone, from the owner's Mac with a free Apple account (allowed for "on-device testing using Xcode", the build stops after 7 days; developer.apple.com/support/compare-memberships,
     23 Dec 2026): film volume on the loudspeaker first, then the same list. If the film stays too quiet, version 1 recommends headphones or
     push-to-talk on iPhone.
3. **Design document** with an estimate per step, approved by the owner; then `apps/mobile` grows in small PRs in the order of §6.
4. **Builds for friends** (Google's internal test, no waiting) from the day the first-tester list in `mobile-app/security.md` is done: report, block, remove, join
   screen, minimum version, off switch.
5. **Closed test** with 18–25 invited people; public release on Google Play about five weeks later; TestFlight in parallel once the Apple account exists.

**Tests:** `packages/shared` keeps its unit tests; the server's fake-user tests cover the protocol; the app adds screen tests on an Android emulator in its own CI job
(tool picked with the first product card).

**Touches outside `apps/mobile`, to be told to the owner before each:** on the server a word filter, a service ban list, a small report store, a minimum app version with an
off switch, relay passwords with a monthly cap, the `Origin` rule for feedback and unsave, and accepting two protocol versions at once (an installed app cannot reload like a
page); on the site two static files for app links; in shared code the message handling that sits in `apps/web/src/room.ts` today.

**This reorders the owner's earlier plan:** `ROADMAP.md` "Focus" (computer first, features frozen) and his note of 20 Dec 2026 ("an app after 1.0"). The site's 1.0
and the Chrome store release continue in their own session.

## 13. Open questions (owner; an unanswered one stays open)

Asked in the chat. An open question stays open.

| # | Question | His answer (23 Dec 2026) |
|---|---|---|
| 1 | Which devices can he test on? | Android phone, iPhone, a tablet, and his own Mac, always at hand |
| 2 | What should exist at the end of the mid-year break? | The app working on his friends' phones, possibly as an APK he hands out during the break; the public release follows when the stores allow it |
| 3 | What is in version 1? | Rooms, invites, YouTube, Shorts, voice, chat **and cameras**. Games: to be talked about later |
| 4 | Login in version 1? | No account, but **build it so that accounts can be added**; whether they come is decided later |
| 5 | Films from other sites? | The phone is the second screen. He asked whether that is safe and explainable to users and stores: yes, with neutral store texts (no film or service names, no "any film" promise); no reviewer decision can be guaranteed |
| 6 | The one-week proof on real phones (throwaway code)? | Yes, at the same time as the designs |
| 7 | Store accounts and fees? | Both later, most likely during the break. Until then: Android friends get the APK file, the iPhone test runs from his Mac with a free Apple account (the build stops after 7 days). iPhone friends need the paid account. ("Together with the API" meant the APK; he confirmed it on 23 Dec 2026) |
| 8 | The design direction | See `../design/mobile-app.md` §9 |

Still open, to be asked when they matter: who may install it in public (18+ or 13+) and in which countries; the lawyer; the relay server for voice on mobile data (after the
proof shows how often it is needed); the domain; the $5 server plan with a spending limit (before the public release).

## 14. What nobody has checked yet

- No code of ours has run on a real phone, and nothing on an iPhone (only on an Android emulator, §4 and `mobile-app/device-test.md`).
- The film's volume during a call, echo on loudspeaker, heat with cameras, voice between two phones on mobile data.
- How YouTube reads its touch rule for swipes; only YouTube can say.
- Whether the Turkish rules cover an account-free tool; whether the game rules cover our table games.

## 15. Evidence

| Note | Holds |
|---|---|
| `mobile-app/stack.md` | Frameworks compared, scores, iPhone work from Windows, what others use |
| `mobile-app/code-audit.md` | What of our code runs in an app, joining from a native client, game by game |
| `mobile-app/features.md` | All 152 features: keep, redesign, later, drop, impossible; the owner's earlier phone wishes |
| `mobile-app/youtube.md` | Player rules, Shorts layouts in points, identity, quota, TikTok, Instagram |
| `mobile-app/outside-films.md` | Nine ways to watch other sites' films, precedents, verdicts |
| `mobile-app/voice-camera.md` | Libraries, two sounds on one phone, relay, limits, device tests |
| `mobile-app/device-test.md` | Pass / fail list of the test app, emulator findings, what the real app needs |
| `mobile-app/login-backend.md` | Identity levels, libraries, push, server cost, reports |
| `mobile-app/security.md` | Threat model, web view, dependencies, privacy, MUST / NEVER |
| `mobile-app/apple.md`, `mobile-app/google-play.md` | Store rules, calendars, checklists |
| `mobile-app/platforms.md` | What differs between Android and iPhone / iPad, what can be built now, what waits, review risks (28 Dec 2026) |
| `mobile-app/users-and-ideas.md` | 1,445 reviews counted, rivals, 22 ideas, what not to build |
| `../design/mobile-app.md` | Platform patterns, layout arithmetic, five design directions, questions |
