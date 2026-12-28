# Google Play and Android: what this app must meet (read 23 Dec 2026)

Marks: **[READ]** primary page opened by me on 23 Dec 2026 · **[WEAK]** secondary source or search excerpt · **[GUESS]** my inference.
Source numbers `(S1)` are listed at the end. "PH" = Play Console Help, "AD" = developer.android.com.

## Verdict
1. **Play is reachable, but the first public day is about 5 weeks after the first closed-test build**, not after the account opens. Best case 3 weeks,
   bad case 8. The gate is still **12 testers, opted in for 14 days in a row** (S1).
2. **The build is the bottleneck, not the account.** Open the account early (it costs $25 and shows the owner's legal name), then use *internal testing*
   (100 people, minutes, normally no review) from day one.
3. **Three new quality gates land right after our launch window:** 15 Feb 2027 (memory + R8 code shrinking), April 2027 (foldable layout "Tier 3" + 3 foldable
   screenshots, **otherwise no publishing or updating**), Aug 2027 (target Android 17). Build phone + tablet + foldable layouts from the first screen.
4. **Biggest policy risk is people, not video:** chat, camera and voice need terms acceptance, in-app report and block. The web app already has "Block for me"
   and "Report"; the app must have both on day one.
5. **Leave the Texas Hold'em style game (Last Heart) out of the Android app.** Simulated casino games are PEGI 18 (used for Turkey and Europe) and R18+ in Australia.
6. **A Turkish law in force since 1 Nov 2026 bans "social network" service to under-15s and demands e-Devlet age proof at account creation, with no size
   threshold.** For accounts of 15-17-year-olds it also bans interfaces that serve visual content by swiping. Whether an account-free, invite-only tool is covered is **open**:
   a lawyer's answer comes before a public launch in Turkey, one answer for the site and the app.
7. **Never put a "sync any website" browser with a JavaScript bridge into the app.** Play names that pattern as a violation.

---

## 1. New personal developer account

| Item | Rule today | For us |
|---|---|---|
| Price | US$25 once; Visa, Mastercard, Amex, Visa Electron; **no prepaid cards**; not refunded if identity data is invalid; 18+ (S2) [READ] | Turkey supports developer **and** merchant registration, currency TRY (S3) [READ]. Use a real bank card in the owner's legal name. Refillable / virtual cards may count as prepaid [GUESS] |
| Identity | Legal name + address from a Google payments profile; government ID may be asked; contact e-mail, phone and developer e-mail verified by code (S2, S4) [READ] | Name on card, ID and payments profile must match letter for letter. "May take a few days" (S5) [READ] |
| **Shown publicly** | Legal name, **country**, developer e-mail. **If you monetize on Play, the full address** (S4) [READ] | Keep the app free with no in-app payment: the home address stays hidden. Use a project mailbox. The "developer name" can be the product name, but the legal name is still shown |
| Trader status | Shown in EEA / UK (S4) [READ] | Non-trader while there is no income. Re-check when donations start |
| Device check | Play Console mobile app on a physical, non-rooted phone with Android 10+; about a minute; emulator not accepted (S6) [READ] | The owner needs an Android phone in hand (can be borrowed: the same phone may verify several accounts) |
| Closed test | Accounts created after 13 Nov 2023: **at least 12 testers opted in for the preceding 14 days, continuously, at the moment of applying** (S1) [READ] | A tester who leaves and returns starts from zero. Invite 18-25 people |
| Until then locked | Production, pre-registration **and open testing** (S1) [READ] | No public beta link before production access |
| Application | Three forms: about the test (recruiting, features used, feedback), about the app (audience, value, expected installs), readiness (what you changed) (S1) [READ] | Keep a feedback log and ship 2-3 updates during the 14 days |
| Answer time | "Usually seven days or less", sometimes longer. Refusal reasons named: fewer than 12, or **too little tester engagement** (S1) [READ] | Testers must really open rooms together, not only opt in |
| App review | New / certain accounts: up to 7 days or longer (S7) [READ] | Applies to the first closed release and again to production |

An **organization** account skips the 12-tester rule but needs a D-U-N-S number and shows full address and phone (S4) [READ]. Not worth it now.

**2026 changes that matter:** 12 testers / 14 days unchanged; package names must be registered under Android developer verification (automatic for Play App
Signing apps) (S8, S9) [READ]; account-termination appeals only within 180 days (S10) [READ]; buying or selling accounts explicitly banned (S8) [READ].

### Calendar (steps: identity → closed build approved → 14 days + buffer → access answer → production review)
Durations are my estimate from Google's "up to 7 days" plus third-party reports of 1-3 days [GUESS, WEAK]. **They assume an installable build is ready on the
day the identity is approved.**

| Account opened | Best (22 days) | Realistic (33 days) | Bad: ID retry, long reviews, a tester gap (58 days) |
|---|---|---|---|
| 26 Dec 2026 | 17 Jan | **28 Jan** (test runs 3-19 Jan, access 24 Jan) | 22 Feb |
| 2 Jan 2027 | 24 Jan | **4 Feb** (test 10-26 Jan, access 31 Jan) | 1 Mar |
| 14 Jan 2027 | 5 Feb | **16 Feb** (test 22 Jan-7 Feb, access 12 Feb) | 13 Mar |

Rule of thumb: **public date ≈ first closed-test build submitted + 30 days.** If the build is only ready on 25 Jan, the realistic public date is about 24 Feb,
whatever the account date. Opening on 26 Dec is still right: it moves ID and device trouble off the critical path. Holiday slowness is possible [GUESS].

---

## 2. Android developer verification (apps installed outside Play)

- Live since 30 Sep 2026 in **Brazil, Indonesia, Singapore, Thailand**, only for installs from seven stores; direct APK installs not covered yet (S9, S11) [READ].
- **Global rollout starts January 2027**, first through the same seven distributors, then "over several months" to all countries and **all install sources** (S12, Nov 2026)
  [READ]. **Turkey is therefore included; no Turkey date is published.** Applies to certified devices with Android 8+ (S11, updated 10 Nov 2026) [READ].

| Way to hand friends the app | Works how | Limit |
|---|---|---|
| **Play internal testing** | Add e-mails, share link; builds in minutes, usually no policy review (S13) [READ] | 100 people; these people don't count as closed testers until they opt out and join the closed test |
| **Internal app sharing** | Upload bundle, get a link, "anyone with the link" possible (S14) [READ] | 100 downloads per link, 60 days, new link any time |
| Raw APK, app registered in our Play Console | Installs normally: a Play account also covers copies distributed elsewhere (S9, S11) [READ] | The APK must be signed with a registered key |
| Raw APK, free **limited distribution** account | No ID, no fee; needs 2-step login and a payments profile; for students / hobbyists **without commercial intent** (S15, 1 Dec 2026) [READ] | **50 devices** (was 20 until Aug 2026), each approves by QR / link. Can be upgraded to full, not back |
| Raw APK, unregistered | After rollout: "advanced flow" = developer mode, restart, **one-day wait**, then install (S11) [READ] | Friends will give up |
| USB / ADB | Unchanged (S11) [READ] | Developer only |

**For us:** today a direct APK in Turkey still works as before. Do not build a plan on it. Open the full Play account and use internal testing; the 50-device tier is only
worth it if the $25 account is delayed.

---

## 3. Target API, platform and large-screen rules

| Rule | Date | Status | What we build |
|---|---|---|---|
| New apps and updates target **Android 16 (API 36)** | since 31 Aug 2026 | [READ] S16 | `targetSdk 36` minimum; **stay on 36 until voice is tested**: 37 blocks the local network by default and tightens background sound (corrected 28 Dec 2026, see platforms.md) |
| Target **Android 17 (API 37)** | "August 2027" | [READ] in Google's Nov 2026 blog (S17). The Help page has no day yet | Plan for 31 Aug 2027 [GUESS] |
| **16 KB memory pages** for native code | Required for API 35+; **from 1 Feb 2027 updates without it cannot be released** (S18, 9 Dec 2026) [READ] | WebRTC, Hermes, image and database libraries must be current builds; check in the App bundle explorer |
| **Edge-to-edge**, no opt-out at API 36 | now | [READ] S19 | Every screen handles status bar, gesture bar, cut-out, keyboard insets. Shorts view needs this anyway |
| **Predictive back** on by default at API 36; `onBackPressed` is not called | now | [READ] S19 | Use the new back API: leaving a room, closing a sheet, leaving a game each need a defined back step. Expo switches it off unless `android.predictiveBackGestureEnabled` is set (corrected 28 Dec 2026, see platforms.md) |
| Screens **≥ 600 dp ignore portrait lock and "not resizable"** | API 36 (opt-out possible), API 37 (no opt-out) | [READ] S19, S20. Exception: games by category | No "portrait only" tablet app. Shorts on a tablet = tall video centred + chat beside it |
| **Memory limits** | 15 Feb 2027 | [READ] S21. P90 e.g. 4 GB phones: 2 GB in front, 1 GB in a foreground service; background bitmaps 200 MB | Easy if we release video views; check 6 cameras + WebView. WebView processes are counted |
| **R8 shrinking**: apps with > 10 MB DEX need 25 % shrink / optimize / obfuscate | 15 Feb 2027 | [READ] S21 | Switch R8 on in the first release build, not later |
| **Foldables: adaptive Tier 3 mandatory** | **April 2027**: failing apps can no longer publish or update | [READ] S17 | See below |
| **3 foldable screenshots** besides 2 phone ones (1:1 inner, 4:3 inner, 10:16 outer) | April 2027 | [READ] S17 | Take them on Google's emulators, explicitly accepted |
| Zero-tap sign-in after changing phone (Restore Credentials) | April 2027 | [READ] S22 | **Not for account-free apps.** The day we add login, it is part of the job |
| Local-network permission needs a Play declaration at API 37 | 25 Aug 2027 | [READ] S23 | If we cast to a TV or find devices ourselves (use system pickers), and probably for direct voice between two phones on one Wi-Fi [GUESS] (corrected 28 Dec 2026, see platforms.md) |

**Tiers (S24, S25) [READ].** *Tier 3 (must):* fills the window, no letterbox; survives rotate / fold / split-screen with scroll, typed text and **playback position kept**; works in
multi-window and when not focused; camera preview upright in every posture; keyboard, mouse and stylus basics. *Tier 2 (badge, better placement):* two-pane layouts, no
full-width buttons / sheets, 48 dp targets, Tab / arrows, Space = play / pause, Enter = send, Esc = close, hover states. *Tier 1:* table-top posture, picture-in-picture.
Google says enforcement will later extend to Tier 2 / 1 and to tablets. **Our web room layout already thinks this way; the hard item is keeping a playing WebView and live
WebRTC alive through a fold or resize** (handle configuration changes in place, never recreate the room screen) [GUESS].

---

## 4. Policies

**User-generated content (S26) [READ].** Required: accept terms **before** creating content; define and forbid objectionable content; moderation "reasonable and consistent" with the type;
in-app **report** for content and users, in-app **block** (one-to-one interaction needs block; public content needs both); act on reports. Voice and camera are user content that we
cannot see or record (peer to peer), so in-room tools carry the load.
→ *Build:* first-run screen "I accept the terms and room rules" before name / chat; long-press on message, image, person, camera tile → Report / Block / Mute; host removes and bans;
blocked person's voice, camera and messages gone for me; report stores room code + last messages + time; owner's reply path within 72 h (already promised in our terms).

**Child Safety Standards (S27, S28) [READ].** Applies to apps *declared* "Social" or "Dating" and to anonymous-chat / random-chat apps. Needs a public page naming the app that forbids child sexual abuse,
an in-app contact, removal of such material when known, a named contact person, certified in Play Console.
→ *Do:* choose category **Entertainment** ("streaming video … interactive entertainment", S29), which is accurate and outside this scope. **Publish the page anyway** (one section
in our terms): it costs an hour and removes a rejection reason.

**New trap, July 2026: "anonymous chat" apps** (core function = talking while identity is *deliberately hidden*) must **block minors with Play's tool**, since 26 Aug 2026, and may not target children
(S30, S31 [READ]; the date [WEAK]). We are account-free with nicknames. Our core is watching together with people you invited, so we should not fall in, but a reviewer could read it that way.
→ *Do:* never write "anonymous", "meet people", "strangers" in the listing or UI; no public room list; rooms only by invite; explain this in the review notes.

**AI-generated content:** covers apps that generate content from prompts (S32) [READ]. Not relevant.

**Intellectual property (S33) [READ].** Play forbids inducing infringement and names **"unauthorized streaming"** as an example of what not to facilitate; film posters and star photos in screenshots are violations.
→ *Do:* listing shows own / public-domain clips; no film titles; no YouTube or TikTok logo in icon or title; the pasted-link player is described neutrally; no download button.
Direct file / HLS links are the feature a reviewer may question most: describe it plainly in the review notes, with a legal demo file, and never show or name third-party films [GUESS].

**Webview and minimum functionality (S34, S35) [READ].** Forbidden: an app whose main purpose is a webview of a site *without the owner's permission*, and thin or crashing apps. A webview of our own site is not
banned by those words, but the owner wants a native app, and that is also the safer review story.

**Device and Network Abuse (S36) [READ].** Named violations that touch us:
- using a service **against its terms** → YouTube's rules apply through Play. YouTube bans: blocking or changing ads, separating audio from video, and **playing from a player that is not on the
  visible screen** (S37) [READ]. So: no background or screen-off YouTube, no invisible 1-pixel player, our controls never cover the player's ads. Room voice may continue in the background; the video pauses;
- a webview with an added **JavaScript bridge that loads untrusted web pages** → no "open any film site and we sync it" browser;
- downloading native code from outside Play → over-the-air JavaScript updates are allowed for interpreted code only, and must not change what was reviewed;
- working around battery management.

**Families / audience (S38, S39) [READ].** Only tick age groups the app is designed for. Any group under the local "child" age brings the Families rules: safety reminder before chat, adult controls, **no** targeting
children with chat between strangers or anonymous people. Cute mascots in the listing can trigger "appeals to children".
→ *Recommendation:* target audience **18+ only, with Restrict Minor Access on**, for the closed test and first release. It answers the anonymous-chat rule, Families, and most of the Turkish problem
(§9). Cost: no 13-17 users. Our web terms say 13+, so they need one aligned sentence. Owner's decision.

**Payments, donations (S40, S41) [READ].**
- Digital features, badges or themes for money = Google Play Billing only.
- Tips avoid Billing only when 100 % goes to a creator **and** nothing is unlocked; "tax-exempt donations" mean registered charities. Neither describes a developer asking for support.
- An app may not **lead users to** another payment method, including a button, webview or listing text; outside links are described for the EEA and US, alternative billing for India, South Korea and the EEA; Turkey is not named.
- New lower fees (about 20 % and below) and outside-payment options after the Epic settlement reach "the global market by September 30, 2027" (S42, March 2026) [WEAK].
→ *Do:* **no donate button and no Ko-fi / Patreon link in the Android app**; also remove it from any help page opened inside the app. Donations live on the website only. Later: a "tip" product through Play Billing (which then
shows the full address).

**Data safety form (S43) [READ rules, GUESS mapping].** Needed for closed testing and up, not for internal-only.

| Data | Declare |
|---|---|
| Nickname, room id, browser / install id | Name or User IDs; Device or other IDs: collected, app functionality |
| Chat text, images, drawings on our server | Other in-app messages; Photos: collected, encrypted in transit, deleted after a day / 30 days |
| Voice, camera, screen share | WebRTC goes person to person, encrypted, unreadable by us → end-to-end rule: **no disclosure needed**. Say it in the privacy policy. If a relay (TURN) or media server is added, re-check |
| Country from the IP address for feeds | **Approximate location, "inferred via IP" must be declared** |
| Crash reports, any SDK | Every SDK counts as us. Fewest SDKs = simplest form |

Also required: privacy policy link in the listing **and inside the app**. Deletion questions are mandatory for everyone; the delete-account path **plus a web link** only when accounts exist (S44) [READ].
Nicknames without a login are not "accounts" by Google's definition.

---

## 5. Permissions and services

| Need | Rule | Build |
|---|---|---|
| Voice with the screen off / app in background | Foreground service type **`microphone`**, permission `FOREGROUND_SERVICE_MICROPHONE` + granted mic permission; **must start while the app is visible** (S45, S46) [READ] | Start the service on "Join voice", with a notification that has Mute and Leave |
| Hearing others while the mic is off | Type **`mediaPlayback`**. Android 17: background audio **fails silently** without a running, user-started service (S47) [READ] | Keep one service with both types for the whole voice session; test with Google's `adb` hardening switch |
| Camera in background | Type `camera`; same start rule (S45) [READ] | Simplest: camera stops when the app leaves the screen; skip this type in v1 |
| Screen share from the phone | Type `mediaProjection` + system consent; Play declaration (S48) [READ] | Not in v1 [GUESS on order] |
| **Play declaration** | For each type: what it does, what breaks if interrupted, **link to a video** showing the user starting it (S48) [READ] | Record two 30-second clips. A missing or vague clip is a classic rejection [GUESS] |
| Phone-call integration (Core-Telecom) | Recommended for VoIP; permission `MANAGE_OWN_CALLS` (S49) [READ] | Skip in v1: a room is not a ringing call. Revisit for Bluetooth routing |
| Notifications | Runtime permission on Android 13+; if refused, services still run but are hidden from the drawer (S50) [READ] | Ask at the first "Join voice" or invite, never at start-up |
| Bluetooth headsets | `BLUETOOTH_CONNECT` only when talking to paired devices ourselves (S51) [READ] | Use the system's audio-device selection first; add the permission only if the voice library demands it |
| Pictures | `READ_MEDIA_IMAGES/VIDEO` only if the **photo picker** is not enough, with a declaration (S52) [READ] | Photo picker, no permission |
| Full-screen intent, exact alarms | Reserved for calls and alarm / calendar apps (S52) [READ] | Do not request either |
| Battery | Bypassing power management is a violation (S36) [READ]. Over 2 h of background wake locks in > 5 % of sessions hurts visibility; **audio is exempt** (S53) [READ] | No "ignore battery optimisation" prompt. Xiaomi / Samsung / Oppo may still kill the app: test on one of each |

---

## 6. Age signals and ratings
- **Play Age Signals API** (beta) returns 0-12 / 13-15 / 16-17 / 18+; optional sharing worldwide; Google does not force developers to use it, the laws do (S54, S55) [READ].
- **US:** Texas active; California mandatory signals from Jan 2027; Alabama: expected mid-2027 (S56) [READ], but Apple's page gives 1 Jan 2027 with its own rollout paused (corrected 28 Dec 2026, see platforms.md). Utah and Louisiana moved to 2027 [WEAK]. **Brazil** mandatory from Jan 2027 (S56) [READ].
  **Turkey is not in Google's table**: Play gives us no tool for the Turkish law.
- → *Do:* release in Turkey (once cleared) + a small set of countries first; **leave out the US and Brazil** at launch. Google offers no per-state block (S55) [READ].
- **Rating (IARC questionnaire, unrated apps are not allowed):** Turkey uses **PEGI** (S57) [READ].

| Answer | Effect |
|---|---|
| Users interact, share content, watch open-ended video | PEGI "Parental Guidance Recommended" is the usual result for portals of user or streamed content (S58) [READ rule, GUESS for us]; US probably Teen + "Users Interact" [GUESS] |
| Chat **without** block or mute | Since June 2026 PEGI 18 for games (S58) [READ]. Whether the app questionnaire copies this is not confirmed. We have both, so answer precisely |
| **Texas Hold'em with betting** (even with "life" instead of money) | "Simulation of gambling" = **PEGI 18** (S58) [READ]; Australia **R18+** for games (S59) [READ]. Play then hides the app from minors in the EEA, UK, Australia, Singapore, Indonesia (S56) [READ] |

---

## 7. Size
- Limits are on **compressed download size per device**: base module 500 MB, all install-time parts 4 GB; **above 200 MB on mobile data users see a warning**; old-style APK publishing 100 MB (S60) [READ].
- Play builds a slice for the phone (one processor type, one screen density, its languages) and compresses it more than Console's estimate; the Console number is for an arm64 / xxxhdpi reference phone (S60, S61) [READ].
  A **universal APK** carries every processor type, so expect 2-3 times the Play download [GUESS]. Never judge size by the APK file on disk.
- Google's only public size data is from 2017: about **-1 % install conversion per 6 MB** below 100 MB, stronger in emerging markets (S62) [WEAK, old, correlation only].
- *Target:* ≤ 40 MB Play download, two processor types (arm64, armv7), quiz banks / themes / sounds fetched on demand [GUESS].

## 8. Tracks, speed, staying alive
| Track | Who | Speed |
|---|---|---|
| Internal | 100 e-mails | Minutes; may skip policy review (S13) [READ] |
| Closed | Lists or a Google Group, no size limit | First release reviewed, up to 7 days; **not findable by search, share the link** (S7, S13) [READ] |
| Open | Anyone | Only after production access (S1) [READ] |
| Production | Everyone | First release goes to 100 %; **staged rollout only for updates** (S63) [READ] |

- **Pre-launch report:** robot crawls the app for several minutes on real devices after upload (S64) [READ]. It cannot join a friend's room: add a **demo room** button and give reviewers a permanent room link and steps.
- **Why new accounts die (rules S10, S65, S66 [READ]; ranking [GUESS]):** any link to a terminated account (same card, phone, computer, tester farm); mismatched or edited ID; suspensions = strikes; copyright
  in listing; data form not matching behaviour; paid tester services. After a termination every new account of the same person is closed too, so **there is no second try**.
- Unused accounts close after a year without an app submitted (S67) [READ].

## 9. Turkey
- **Merchant / tax:** merchant accounts supported, TRY (S3) [READ]; Google collects and pays the VAT for Turkish buyers (S68) [READ]. App-store income of a private person: income-tax exemption (GVK mük. 20/B) with a dedicated bank account and
  **15 % withheld by the bank**, needs an exemption certificate (S69) [READ]; ceiling about 5.3 M TL for 2026 [WEAK]. It speaks of income *through app stores*; donations from a website are a different question for an accountant.
- **Law 7578 → Law 5651, additional article 4/7** (Official Gazette 1 May 2026) + **age-verification regulation** (Gazette 10 Oct 2026), in force **1 Nov 2026** (S70 [READ], S71 [READ, full text on a legal portal]):
  - "Social network provider" = any person or company that lets users create, view or share text, image, sound or location **for social interaction**. No minimum user count for this duty; lawyers say small apps may be covered (S72) [READ].
  - No service to under-15s; accounts opened only with an **e-Devlet age token**; older accounts verified by 31 Mar 2027.
  - Accounts aged 15-17: private by default, no live broadcast, no "seen", screenshot protection, and **no interface that serves visual content one after another by swiping or automatically**. Parental tools required.
  - Sanction path: warning and time first, then fine, advertising ban, bandwidth cut up to 90 %.
  - **Open:** is an account-free, invite-only room a "provider"? The duties hang on *accounts*; messaging services are not listed either way. The technical guide for the token was not found published.
- **"Game platform" (additional article 5):** may not offer unrated games; parental tools; representative only above 100,000 daily visits from Turkey (S70) [READ]. Whether our table games count is unclear.
- → *Do:* before public release ask a Turkish IT lawyer three questions: (1) are we a provider without accounts, (2) is 18+ only with an age screen enough, (3) do the table games make us a game platform.
  Until then: **no accounts in the app, 18+, no public profiles**. The same questions belong on the site's lawyer list.
- **KVKK:** a private person without balance-sheet bookkeeping and under 50 staff is outside VERBİS registration [WEAK]. Privacy notice in Turkish + the server-abroad transfer basis must match the app's new data (push token, crash reports).

---

## (a) Checklists, highest risk first

**Before the first closed test**
1. Terms acceptance before the first name / message; Report and Block on every message, image, person, camera and voice.
2. No poker game; no film art; no foreign logos; no "anonymous / strangers" wording; no donation link anywhere the app opens.
3. YouTube only in the visible official player; pauses in background; no ad covering.
4. No free-browsing webview with a bridge; links accepted only for supported players.
5. Privacy policy (TR + EN) updated for the app and reachable inside it; Data safety form filled from a real list of what leaves the phone.
6. Foreground services declared, two videos recorded; no media, full-screen, exact-alarm or battery-exemption permission in the manifest (check the **merged** manifest: libraries add some).
7. Target API 36+, 16 KB check green, R8 on, release build tested (R8 breaks things late).
8. Review notes: demo room link, how to see chat, report and block with one phone.
9. Audience, IARC rating, category, child-safety page; Restrict Minor Access decided.
10. 18+ people with Android phones and Google accounts promised in writing for 16 days; feedback form ready.

**Before applying for production**
1. Tester count ≥ 12 on every one of the last 14 days, with real use (rooms of 2-5 people, voice, Shorts, a game).
2. Legal answer for Turkey; country list without the US and Brazil.
3. Two or three updates shipped from feedback, noted with dates (the form asks).
4. Fold / rotate / split-screen pass on Google's two foldable emulators and one real tablet; foldable screenshots uploaded now.
5. 30-minute voice test with the screen off on Samsung, Xiaomi and a Pixel; Android 17 audio-hardening test.
6. Crash and freeze rate clean in Android vitals; memory below the 4 GB-phone limits.
7. Takedown and report mailbox watched daily; ban tool works against an app install, not only a browser.
8. Rollback plan: kill switch on the server per feature, staged rollout for every update.

## (b) Feature table

| Feature | Policy | Risk | What to do |
|---|---|---|---|
| Voice and camera rooms | UGC; foreground services; Turkish law | **High** | Report / block / mute, service videos, invite-only |
| Poker-like game | IARC gambling → PEGI 18 / R18+ | **High** | Leave out of the app |
| Shorts swipe view | YouTube terms; Turkish 15-17 rule | Open question in Turkey | Official player only; 18+ audience; lawyer |
| Pasted film / HLS links | IP: inducing infringement | **High** if advertised | Neutral wording, no examples, takedown path |
| "Any site" sync browser | Device & Network Abuse, IP | **Very high** | Do not build |
| YouTube in background | YouTube terms via Play | **High** | Pause on background |
| Chat with images | UGC, photo picker, Data safety | Medium | Picker, report, retention declared |
| Account-free nicknames | Anonymous-chat rule | Medium | Wording, invite-only, 18+ |
| Donations | Payments | Medium | Website only |
| Tablet / foldable layout | Adaptive Tier 3, April 2027 | Medium, blocks updates | Adaptive from the first screen |
| Screen share | MediaProjection declaration | Low-medium | Later version |
| Table games (chess, quiz …) | Rating, Turkish game-platform rule | Low-medium | Rate honestly; ask the lawyer |
| TikTok / Twitch / Vimeo embeds | Each service's terms | Medium | Official embeds in view only (terms not checked here) |
| Over-the-air JS updates | Interpreted-code clause | Low | Fixes only, no new reviewed behaviour |
| Push notifications | Runtime permission | Low | Ask in context |

## What could not be checked
- Real 2026 waiting times for new accounts: Google gives only "7 days or less"; blogs disagree (hours to a week) and many sell tester services.
- A Turkey date for developer verification: not published. Whether refillable or virtual Turkish cards pass the $25 payment.
- How the IARC questionnaire treats non-game apps with chat since June 2026; our exact rating is only known after filling it in. How strictly April 2027 Tier 3 will be enforced.
- The exact start date of the anonymous-chat minor block (26 Aug 2026 is from an excerpt). The day in August 2027 for API 37.
- Turkish law: read as text, not as legal advice. The regulation was read on a legal portal (the Gazette page returned 404); no ruling or official guide on small, account-free or messaging services found.
- TikTok, Twitch, Vimeo, SoundCloud terms; KVKK transfer paperwork details; full US / Brazil duties. The 2017 size study (page refused, excerpt only).
- Whether internal app sharing works before identity verification is complete.

## Sources (all opened 23 Dec 2026 unless marked; page dates where shown)
PH = `https://support.google.com/googleplay/android-developer/answer/<id>` · AD = `https://developer.android.com/<path>`
S1 PH 14151465 · S2 PH 6112435 · S3 PH 9306917 · S4 PH 13628312 · S5 PH 14177239 · S6 PH 14316361 · S7 PH 9859751 · S8 PH 10788890 ·
S9 android-developers.googleblog.com/2026/06/android-developer-verification.html (June, updated 15 Jul 2026) and AD developer-verification/guides (30 Nov 2026) · S10 PH 16659089 · S11 AD developer-verification/guides/faq ·
S12 AD blog/posts/android-developer-verification-2027 (Nov 2026) · S13 PH 9845334 · S14 PH 9844679 · S15 AD developer-verification/guides/limited-distribution (1 Dec 2026) · S16 PH 11926878 ·
S17 AD blog/posts/google-play-adaptive-quality-standards (18 Nov 2026) · S18 AD guide/practices/page-sizes (9 Dec 2026) · S19 AD about/versions/16/behavior-changes-16 · S20 AD about/versions/17/behavior-changes-17 (23 Dec 2026) ·
S21 PH 18852573 (preview, announced 9 Dec 2026) · S22 PH 17492799 · S23 PH table/12921780 (Developer Program Deadlines) · S24 AD docs/quality-guidelines/adaptive-app-quality/tier-3 · S25 same, /tier-2 · S26 PH 9876937 · S27 PH 14747720 ·
S28 PH 9878809 · S29 PH 9859673 · S30 PH 16302250 · S31 PH 17134731 (15 Jul 2026) · S32 PH 14094294 · S33 PH 9888072 · S34 PH 9899034 · S35 PH 9898783 · S36 PH 16559646 ·
S37 developers.google.com/youtube/terms/developer-policies · S38 PH 9893335 · S39 PH 9867159 · S40 PH 9858738 · S41 PH 10281818 · S42 techcrunch.com/2026/03/04/google-settles-with-epic-games… · S43 PH 10787469 · S44 PH 13327111 ·
S45 AD develop/background-work/services/fgs/service-types · S46 same, /restrictions-bg-start · S47 AD about/versions/17/changes/bg-audio · S48 PH 13392821 · S49 AD develop/connectivity/telecom/voip-app/telecom ·
S50 AD develop/ui/compose/notifications/notification-permission · S51 AD develop/connectivity/bluetooth/bt-permissions · S52 PH 16558241 · S53 AD google/play/vitals/excessive-wakelock · S54 AD google/play/age-signals/use-age-signals-api ·
S55 PH 16569691 · S56 AD distribute/age-appropriate-experiences/regional-protections · S57 PH 9859655 · S58 pegi.info/what-do-the-labels-mean and support.google.com/googleplay/answer/6209544 · S59 classification.gov.au (22 Sep 2024 rule) ·
S60 PH 9859372 · S61 PH 9859152 · S62 medium.com/googleplaydev/shrinking-apks-growing-installs (2017, excerpt only) · S63 PH 6346149 · S64 PH 9842757 · S65 PH 2491922 · S66 PH 9899234 · S67 PH 11605267 · S68 PH 138000 ·
S69 lexpera.com.tr ruling E-62030549-120-17478 (quotes GVK mük. 20/B) · S70 resmigazete.gov.tr/eskiler/2026/05/20260501-1.htm (Law 7578, art. 21-23) · S71 alomaliye.com/2026/10/10/sosyal-medyaya-15-yas-siniri (regulation text) · S72 oner.av.tr/yeni-sosyal-medya-uygulamalari
Repo files read for facts about us: `packages/shared/src/games/poker.ts`, `apps/web/src/i18n.ts` (`safety.*`), `apps/web/public/terms.html`.
