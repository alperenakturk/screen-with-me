# Security and privacy plan for the mobile app (read 23 Dec 2026)

Marks: **[READ]** I opened the primary page or source code on 23 Dec 2026 · **[WEAK]** secondary source, search excerpt or one source ·
**[GUESS]** my inference or advice. `(S1)` = source list at the end. Not legal advice.

## Verdict
1. **The server stays the security boundary, not the app.** The web protocol is public and must stay open to browsers, so nothing the app
   does (hiding, pinning, root checks) keeps a scripted client out. Limits, validation and a minimum app version on the server do.
2. **The most dangerous part of the app is the YouTube web view.** In the main React Native package every frame can talk to our native code, the URL
   allow-list only matches the *start* of an address, and on Android **a page in the web view gets the microphone and camera without a question once the
   user has allowed them for voice chat** (section 3). Treat the web view as a hostile box: a video id goes in, a few checked numbers come out.
3. **Write our own small player wrapper.** The popular ready-made ones load a stranger's web page by default, or give YouTube a false identity.
4. **Do not pin certificates.** Android's own docs advise against it and Cloudflare changes certificates regularly: a pin can brick every install.
5. **Version 1: no over-the-air code updates.** On Expo, signed updates start at the $199/month plan; without signing, a stolen token = our app
   running somebody else's code on every phone.
6. **The likeliest real disaster is a poisoned npm package on the owner's PC**, not a hacker in a room. Two free settings (wait a few days before
   taking a new release, no install scripts) would probably have stopped most 2026 cases [GUESS from how fast they were found].
7. **Stay account-free, no ads, no analytics SDK, no public room list.** It is the cheapest privacy protection and the best position under Turkey's new
   under-15 rules (section 10).
8. **An own domain is a security need**, not decoration: without it room links cannot be verified as ours.

---

## 1. OWASP mobile standard: what applies

Current: MASVS **v2.1.0** (Jan 2024, still newest), MASTG **v2.0.0** (30 Jun 2026), MASWE **v1.0.0** (17 Aug 2026) (S1) [READ]. Use MASVS as the checklist and
MASWE numbers as the names of the weaknesses. The mapping is mine [GUESS].

| Group | Applies? | What it means for us |
|---|---|---|
| STORAGE | Yes | Browser key and host key in Keychain / Keystore; nothing in logs (MASWE-0005) or backups (0006) |
| CRYPTO | Barely | We write no cryptography. TLS and WebRTC do it. Never invent any |
| AUTH | Partly | No login. The room link and the host key *are* the authorisation, checked by the server |
| NETWORK | Yes | HTTPS / WSS only, system certificate checks, no exceptions. No pinning |
| PLATFORM | **Most important** | Web view (0033, 0034, 0035), deep links (0029), clipboard (0030), app-switcher screenshots (0038) |
| CODE | Yes | Dependencies (0044), input validation, a way to force an update, current target API |
| RESILIENCE | No, on purpose | Root detection, anti-debug, obfuscation protect secrets inside the app. We have none, and the source is public. Only keep debug parts out of release builds (0061) |
| PRIVACY | Yes | Least data, correct store labels, clear consent, deletion |

## 2. Threat model

**What we protect:** (a) the room (who can enter and control it), (b) voice, camera, chat, pictures, (c) people's IP addresses, (d) the store accounts
and signing keys: *whoever has these owns every installed copy*, (e) free-plan quotas and the YouTube key, (f) the owner's PC and GitHub.

**Ways in:** room links · WebSocket and HTTP API · the web view · share-into-app · push · pictures and names from other people · WebRTC packets ·
npm packages · CI, Expo and store accounts.

| Attacker | Wants | Realistic? | Main answer |
|---|---|---|---|
| Troll with a room link | Shock pictures, noise, control | **Certain** | Kick, ban, report, block; mic and camera never start by link |
| Script pretending to be the app | Spam, quota burn | High | Server limits; the app gets no privileges |
| Poisoned package | Tokens, keys | **High** | Section 7 |
| Bad page or ad inside the web view | Reach native code, fake login | Medium | Section 3 |
| Thief of an Expo / Apple / Google token | Ship a bad app | Low, but fatal | Sections 5 and 8 |
| Another app on the phone | Catch room links | Low | Verified links, section 4 |
| Someone holding the phone | Open rooms as the host | Low | Phone lock; no remote logout exists without accounts, so say so honestly |
| Network attacker (dorm Wi-Fi) | Read traffic | Low | TLS; bigger danger is the *development* server (section 7) |
| Reverse engineer | Secrets, protocol | Certain, harmless | Nothing secret inside |

A room id is about 50 random bits, so guessing is not a threat; **leaking** the link is [READ, repo code]. In voice and camera, friends' phones connect
directly and **see each other's IP address**, same as on the web. The app must say so before the first join.

WebRTC detail: the browser updates itself, an app does not. `react-native-webrtc` carries its own copy (now M155) (S2) [READ], and Chrome's 2026
releases fixed several memory bugs in WebRTC (S3) [WEAK]. So: update this package at least every few months, and connect only after a tap.

## 3. The web view that shows YouTube

### What I found in the code of `react-native-webview` (master; latest 17.2.0, 23 Dec 2026) (S4) [READ]

| Finding | Consequence |
|---|---|
| Android bridge is registered for origin `*`; whether a message came from the main frame is known but dropped. Very old web views fall back to a method with no origin at all | **Any frame, ads included, can send our app messages** |
| iOS and modern Android report the sender's address in `event.nativeEvent.url` | Check it on every message, by exact host |
| `originWhitelist` is matched only at the start. I ran it: `https://www.youtube.com` also accepts `https://www.youtube.com.evil.example` and `https://www.youtube.com@evil.example` | It is **not** a security control |
| An address that fails the list is handed to the operating system (`Linking.openURL`), any scheme, without a tap | Pages can launch other apps |
| Android waits 250 ms for our navigation answer, then **allows**; the first load is not asked | The lock is a help, not a wall |
| **Android `onPermissionRequest` grants mic / camera at once if the app already has that permission. No origin check, no prompt, no setting** (the `mediaCapturePermissionGrantType` setting is iOS only) | Our app *will* have both, for voice. A page that replaces the player could listen. **Needs a small native patch that always denies** |
| `injectedJavaScriptObject` is readable by all frames | Never put a room id or key there |

Google's guidance says the same: no `*` origins, allow-list scheme and host, open the rest in the browser (S5) [READ].

**How a bad page could reach native code:** (1) an ad or redirect inside the player loads the attacker's page, (2) it calls the bridge, (3) our handler trusts
the message, (4) it seeks everybody's video, opens a link or reads what we answer. We break the chain at 3 and make 4 worthless. YouTube's own embed frame is
not given mic or camera rights (seen in its script today) [READ], so the danger is a page that takes over the *whole* web view.

### Safe settings, React Native

| Setting | Value | Why |
|---|---|---|
| Content | Our own bundled HTML string + `baseUrl` | No remote page of ours to be hacked |
| `baseUrl` | `https://<app id>` | YouTube requires a Referer that is the app id as an HTTPS address (S6) [READ] |
| `originWhitelist` | `['*']`, **plus** our own `onShouldStartLoadWithRequest` | So that our code decides, not the OS hand-over. Parse with `URL`, compare the exact host, allow only the player frame |
| Links out of the player | Return `false`; open only `https:` after a real tap, in the system browser | No in-app browsing, ever |
| `onMessage` | Exact sender host, size cap, known event types, finite numbers in range, rate limit | Same rules as our server protocol |
| `allowFileAccess`, `…FromFileURLs`, `allowUniversalAccess…`, `allowContentAccess` | `false` (defaults) | Never loosen |
| `mixedContentMode` | `never` (default) | No plain HTTP inside |
| `setSupportMultipleWindows` | `true` (default) + handle `onOpenWindow` ourselves | `false` re-opens an old cross-site bug on old web views (CVE-2020-6506) |
| Mic, camera, place | iOS: `mediaCapturePermissionGrantType="deny"`. **Android: patch `onPermissionRequest` to deny.** `geolocationEnabled` `false` | The player needs none of them |
| `webviewDebuggingEnabled`, `paymentRequestEnabled` | `false` in release | |
| `sharedCookiesEnabled` (iOS) | `false`; Android: own cookie `profile` (from 17.1) | Keep YouTube's cookies apart from ours |
| Downloads | Refuse | The Android side has a download listener |
| Our room connection | **Native WebSocket, never inside the web view** | A hijacked page must not own the room |

**Flutter** (`webview_flutter`): weaker bridge (a message carries only text, no sender; Android uses the old all-frames interface), but **stronger permissions: mic and camera are
denied unless we write code to allow them** (S7) [READ]. Not a reason to choose either stack; same rules apply.

### Ready-made YouTube wrappers: do not use as they are (S8) [READ, package source]
- `react-native-youtube-iframe` 2.4.1 (Jul 2025): by default loads the player page from the **author's own github.io site**; host check by "starts with"; on an error it allows the page.
- `react-native-youtube-bridge` 2.2.5 (Dec 2026): bundled page by default, good, but identity `https://localhost/`, mixed content loosened, sender never checked, and every page not on
  YouTube is allowed.
- Flutter `youtube_player_iframe` 6.0.4: default identity is `youtube.com` itself, which is not our app id.
- Our own wrapper is small, and we already know the IFrame API from the website [GUESS].

### A trap in the identity rule
`https://com.example.app` looks imaginary, but **`.app`, `.mobile`, `.watch`, `.room`, `.android` and `.phone` are real internet endings** (IANA list, 23 Dec 2026) (S9) [READ].
A stranger could buy the domain that equals our app id, and a reload in the web view would then load *their* page next to our bridge [GUESS on the consequence].
**Choose an app id whose last word is not a real ending** (`client`, `rooms`, `ios`, `native`, `player` were free), and block real navigation to it. The app id can never be changed
after release, so decide before the first store upload.

## 4. Links

- **Verified links only** (Universal Links / App Links). Any app may claim a custom scheme such as `ourapp://`; both Apple and Android warn about it (S10) [READ]. If the framework
  needs a scheme, it may open the home screen, never a room.
- Needs two files on **our own domain** under `/.well-known/`: over HTTPS, no redirects. Android's must contain the fingerprint of the **Play App Signing** key, not only our upload key
  (S11) [READ]. A shared `workers.dev` address is not ours to rely on.
- **Validate:** exact host, exact path shape, id through the existing `extractRoomId()`; ignore every other parameter. No link may kick, open a web page, change settings or switch on a mic.
- **Opening a link shows a "Join this room?" screen first.** Otherwise one tap on a stranger's link shows him your IP address.
- **A room link is a key.** Never in logs, crash reports, push text or analytics. Link previews show the product, never the room's name, people or video. Warn when a link is about to be
  shared publicly; let the host make a new link.
- Clipboard: write only when the user presses Copy; never read it on launch (use the system Paste button).
- Share-into-app: take only text / URL, through the normal link detector. (`expo-share-intent` ≤ 8.0.0 had a path-traversal hole, Aug 2026 (S12) [READ].)

## 5. Secrets and signing keys

**Rule: whatever is in the app is public.** Expo says `EXPO_PUBLIC_` values are readable in the finished app (S13) [READ]; Hermes bytecode is no protection, MobSF analyses it (S14) [READ].
- The YouTube Data key stays on our server (already so). Vimeo, feedback, wipe and Test Lab codes too. If a Google key must ever be in the app (Firebase), restrict it to package name + certificate
  or bundle id, and to that one API.
- The debug panel is **compiled out** of store builds, not hidden behind a code.

| Key | If stolen | Where it lives |
|---|---|---|
| Android app signing key | Fatal, so Google keeps it (Play App Signing) | Google |
| Android upload key | Resettable (S15) [READ] | EAS or KeePass, one offline copy |
| App Store Connect key | Can submit a new version. *Team* keys reach **all** apps; downloadable once (S16) [READ]. Expo had to ask people to rotate these after a 2024 hole (S17) [READ] | KeePass; role **Developer** is enough to upload (S16) [READ] |
| Expo token | Builds, credentials, updates. Personal tokens act on everything unless limited (S18) [READ] | Robot user with the lowest role, only when CI needs it |
| Google Play upload | Keyless sign-in from GitHub is possible (S19) [WEAK] | Prefer it over a JSON key |

**Public repo + GitHub Actions (S20) [READ rules, GUESS plan]:**
1. **Start with releases by hand from the owner's PC.** No store key in GitHub at all is the safest set-up, and a solo developer releases rarely.
2. Later: a separate `mobile-release` environment, only from `main` or tags, owner's approval required. Never `pull_request_target`, no self-hosted runner, actions pinned by commit.
3. Secrets only on the submit step, never on install or build (the web deploy already works like this).
4. Two-factor (passkey) on Apple, Google, Expo, GitHub, npm, Cloudflare, the domain registrar and the project mailbox. The mailbox can reset all the others.

## 6. Server and transport

**Origin.** A browser cannot lie about `Origin`; an app can. React Native adds one by itself (the server's own address), Dart sends none (S21) [READ, source]. Our server already accepts a missing
Origin on the live connection by design, and a few POST routes demand one. So the app will need a small, deliberate server change there. **Origin stays a rule for browsers and must never count as proof of "our app".** What replaces it:

| Tool | Use it? |
|---|---|
| Per-IP, per-person, per-room limits | **Yes**, exists. Phones on one mobile operator may share an address, so keep join limits generous and per-person limits strict [GUESS] |
| Platform + version in the first message | **Yes**: for statistics and switches, never for trust |
| **Minimum version** | **Yes, from version 1.** Without it an old broken app lives for years |
| **Kill switch per feature** (voice, pictures, Shorts, games) | **Yes**: a small settings file from our server. If it cannot be loaded, use the last one; it may only switch things *off* |
| App Attest / Play Integrity | **Not in v1.** Google: 10,000 checks a day by default; Apple: not on every device, so failure must still work (S22) [READ]. An attacker would use the web protocol instead. Later, perhaps a hint for costly actions (YouTube search) |
| **Certificate pinning** | **No.** Android: "not recommended" (S23); Cloudflare rotates edge certificates and suggests certificate-transparency alerts instead (S24) [READ]. General checklists still list pinning; for this app it adds a way to brick itself |

- Android: plain HTTP off (default since 9); leave it, debug build only for localhost. Android 17 checks Certificate Transparency by default (S25) [READ]. iOS: no App Transport Security exceptions.

## 7. Supply chain: the biggest realistic risk

| When | What happened |
|---|---|
| Mar 2026 | Two React Native UI packages (phone-number input, country picker; ~130,000 downloads a month) infected; first wave live 2 h 21 min (S26) [READ] |
| Aug 2026 | "ChainDrop", a successor of the Shai-Hulud worms: 400+ packages, runs at install, steals npm, GitHub and cloud tokens, and **writes itself into `.claude/settings.json` and `.vscode/tasks.json`** so an AI coding tool starts it again (S27) [READ] |
| Nov 2026 | Critical React Server Components hole, CVE-2026-126187 (S28) [READ]. Not our case: never switch on Expo's experimental server components |
| Nov 2025 → | CVE-2025-11953: React Native community CLI < 20 let anyone on the network run commands on the developer's **Windows** PC (S29) [READ]; exploited since Dec 2025 [WEAK]. Expo's own CLI is not affected (S29) [READ] |

**Settings for the app's workspace (all free):**
- `.npmrc`: `min-release-age=7` (exists since npm 11.10; Node 24 now ships 11.21) and install scripts off with a short allow-list. npm 12 blocks scripts by default (S30) [READ]. Security fixes: take them by hand at once.
- `npm ci` only; the lock file is reviewed like code. Dependabot now waits 3 days by itself; set 7 (S31) [READ].
- **Any change to `.claude/`, `.vscode/`, `.github/`, `.npmrc` or lock files that nobody asked for = stop and look.**
- Few dependencies: prefer Expo's own modules; before adding one check age, owner, install script and last release. An AI agent never adds a package on its own.
- Development server only on USB / localhost, never open on dorm or café Wi-Fi.
- If infected: disconnect, rotate tokens **from another clean computer** (revoking can trigger the malware, SANS [WEAK]).

**SDKs we refuse:** ad networks; attribution (AppsFlyer, Adjust); Facebook SDK; session replay; "free" analytics; AI-chat or remote-config SDKs that ship code; unmaintained wrappers.

## 8. Over-the-air updates

EAS Update can replace the JavaScript of every install within minutes.
- **Code signing: only Production ($199/month) and Enterprise** (S32, S33) [READ]. The private key then stays with us, so a stolen Expo account alone cannot ship code.
- Without it, protected channels still limit *who* may publish (S34; plan not stated) [READ], but a stolen owner session has that power.
- **Advice:** v1 without OTA: leave `expo-updates` out or disabled. Emergencies: the kill switch (section 6) + a store update. Reconsider with real users.

## 9. Data on the phone

| Data | Where | Backup |
|---|---|---|
| Browser key, host keys | `expo-secure-store`, "when unlocked, this device only" (S35) [READ] | None. Price: a new phone loses host rights. "Move to another phone" (APP55) takes name, rooms, emojis and game saves along, never a key; the room itself hands the host over |
| Name, avatar, saved rooms, settings | Ordinary app storage | Excluded, because saved rooms contain links |
| Chat, pictures | Memory only | None |
| Push token | Server, tied to the room it is for | Deleted with the room or when Apple / Google say it is dead |

- Android: Auto Backup is on by default, and `allowBackup=false` may not stop phone-to-phone copying. Write `dataExtractionRules` that exclude **cloud, device transfer and the newer cross-platform transfer** (S36) [READ].
- iOS: Keychain entries can **survive deleting the app** (S35) [READ]. On first start after install, clear them: a user who deletes the app expects to be forgotten.
- Logs: none in release; test by searching the log for a room id.
- App switcher: blur the picture while camera or chat is open. Do not forbid screenshots.

## 10. Privacy and law

**What leaves the phone:** name and avatar, chat, pictures, reactions, room id, IP address; voice and camera directly between friends; YouTube's own player traffic; push token (if on).

| Duty | What to do |
|---|---|
| Apple privacy label | Apple counts data as "collected" when kept longer than needed to answer. Chat = user content; what our own web view sends counts too (S37) [READ] |
| Google Data safety | Everything leaving the phone, SDKs included; short-lived processing still goes in the form. Policy needed even with nothing collected (S38) [READ] |
| KVKK / GDPR | Extend the privacy page (TR + EN), the data map and the breach plan: app, push, IP between friends, Apple / Google / Expo as receivers |
| Transfer abroad | Turkish standard contract, reported to KVKK within 5 working days of signing; a new provider = a new check [WEAK] |
| Push | Treat a push token as personal data [GUESS]. KVKK, 14 Jan 2026: one consent for service *and* marketing messages is not valid (S39) [READ]. So: only room messages, each kind switchable, asked when first useful |
| Push content | "A friend started the room", never chat text, video title or room link. Expo stores tokens, says it does not store content (S40) [READ]; switch on Expo's access-token protection, otherwise a leaked token lets anyone notify that user (S41) [READ] |
| Crash reports | v1: Apple's and Google's own console reports + our report button. If not enough: Sentry EU (Frankfurt), chosen at sign-up and unchangeable. **By default it sends console logs, the IP and full request addresses, which in our case contain room ids** (S42) [READ]: turn logs off, strip URLs, no replay, no screenshots |

**Under-15 rules in Turkey (new).** Law 7578 (1 May 2026) and its regulation (10 Oct 2026, in force 1 Nov 2026): services where users share text, picture, sound for social interaction may not serve under-15s, must check
age at **account creation**, and 15-17-year-olds get no swipe-through visual feed. The clause I read has **no minimum size** (S43) [READ]. An account-free link tool is a grey area: **one question for a lawyer before public
release in Turkey.** It speaks against accounts, a public room list, stranger matching and behaviour-based recommendations in v1. Details: `google-play.md` §9.

**Elsewhere:** Texas has an age-signal law since mid-2026, more US states follow in 2027 [WEAK]. The EU Cyber Resilience Act makes *commercial* makers report actively exploited holes within 24 h since 11 Sep 2026 (S44) [READ];
donations that only cover costs do not count as commercial [READ, recital 15]. Add it to the breach plan when income starts.

**Breach plan needs four new pages:** stolen signing or store key · stolen Expo account · leaked push tokens · infected dependency.

## 11. Tools a solo developer can run (nothing was installed)

| Tool | Version | For | When |
|---|---|---|---|
| `npx expo-doctor` | 1.21.9 | Wrong or mismatched packages | Every build |
| `npm audit signatures` + Dependabot | – | Known holes, tampered packages | Every PR / weekly |
| gitleaks | 8.30.1 (Mar 2026) | Secrets before they reach the public repo; `betterleaks` 2.0.3 (Dec 2026) is a newer option | Before each commit + CI |
| CodeQL + Semgrep | – / 1.190.0 (17 Dec 2026) | Code holes; our own rules ("WebView only through our wrapper", "no `console.log` in release") | CI |
| **MobSF** (Docker, local) | 4.7.1 (7 Dec 2026) | Opens the finished APK / IPA as an attacker would. Never upload our build to a public scanner | Before first tester, each release |
| zizmor | 1.33.1 (Nov 2026) | GitHub Actions mistakes | When a workflow changes |
| Trail of Bits skills | active, no releases | `differential-review`, `supply-chain-risk-auditor`, `insecure-defaults`, `sharp-edges`. `firebase-apk-scanner` only with Firebase | Before release; scan the skill first |
| VibeSec skill | active, no releases | Web topics (access, SSRF, XSS); **nothing mobile** | For server changes |

Skip apkleaks (2.6.3, Oct 2024: stale, MobSF covers it). (Versions S45 [READ].) **By hand, one evening:** proxy test with a fake certificate (must refuse), search the unpacked app for keys, open 10 broken room links, a hostile page in the web view on a debug build (does it get the mic?), backup and restore on a second phone.

---

## 12. The finished app under MobSF (28 Dec 2026, owner's yes)
MobSF 4.7.1 in Docker on our own computer, container without a network, the same file the owner has on the phone (arm64, 28 Dec). **43 of 100, 3 high, 17 warnings, no trackers, nothing to repair in our own code.** Each finding was
followed to the code it points at:
- **High, twice the key:** signed with the public test key, SHA-1 with it. Known and meant for the owner's own file only; both go with the owner's keys (list below, 1), before anybody else gets a file.
- **High, an old way to encrypt (AES-CBC):** in a library a dependency brings along (by its shape androidx.biometric, which we never call); our own keys use the phone's Keystore.
- **Looked at and right:** messages from web views (random key and origin checked), the open share door (text only, 2,000 characters, decides nothing), opening links (our own addresses, or asked first), two places that run text as code (Expo's
  loader for parts of the app, Reanimated's own functions; no text of a person reaches them), `http://` addresses (only the development server and remarks), the permissions (each belongs to a feature).
- **Kept:** Android 8 as the oldest version (the scanner wants 10); one library built without a stack check (`libc++_shared.so`, from the NDK).
- Again after: the first file with the owner's own keys, and every new native part.

## Lists for the owner

### MUST before the first external tester
State on 24 Dec 2026 (card APP6), evidence in `../../architecture/mobile.md`: ✔ 2, 4, 5, 6, 8, 9. **Open: 1** (owner). The MobSF look in
**3** and the IP note in **7** (with voice) came on 28 Dec 2026.
1. App id chosen (last word not a real internet ending); two-factor on every account; keys in KeePass.
2. ✔ Own YouTube wrapper with the section 3 settings, **mic and camera refused inside it on Android**, and tests for hostile messages and look-alike addresses.
3. ✔ Room connection outside the web view; ✔ no secret in the bundle (`check-apk.mjs` on every build); ✔ the same look with MobSF (§12).
4. ✔ Keys in Keychain / Keystore; backups off for keys and rooms; no room links in logs (release build, whole system log of a visit searched for name, room, chat line and address).
5. ✔ `.npmrc` waiting time + no install scripts; lock file; dev server not open to Wi-Fi.
6. ✔ Minimum version + kill switch working on the server.
7. ✔ "Join this room?" screen, no mic or camera in the app yet; open: note that friends see your IP address.
8. ✔ Report, block, kick.
9. ✔ Test Lab compiled out of tester builds that go outside.

### MUST before public release
1. Own domain and verified links on both systems, tested with the Play signing fingerprint.
2. Privacy page TR + EN, store forms, data map and breach plan updated from one real list of what leaves the phone.
3. Lawyer's answer on the under-15 rules and transfers abroad.
4. Push: separate switches, no private text, tokens deleted, Expo protection on.
5. MobSF, one independent review (a fresh agent with the Trail of Bits skills), the hand tests, server limits tested with a scripted "app".
6. If GitHub does releases: protected environment with the owner's approval.
7. A written, once-tried "stolen key" exercise.

### NEVER
1. A secret in the app, the repo, a chat or a screenshot.
2. An in-app browser for arbitrary sites with a bridge to our code.
3. Certificate pinning; self-written cryptography.
4. Trusting "I am the app", an Origin or a version number.
5. Mic, camera or joining a room by link alone.
6. Room links in logs, push, crash reports or analytics.
7. Ads, trackers, session replay, selling data.
8. Unsigned over-the-air updates to the public.
9. A package added by an agent without a look, or on the day it was published.
10. A public room list or stranger matching without a new legal and safety plan.

## Risk table (ranked)

| # | Risk | Likelihood | Impact | Mitigation | When |
|---|---|---|---|---|---|
| 1 | Poisoned npm package on PC or in CI | High | Very high | 7-day wait, no scripts, few packages, no store keys in CI | First day |
| 2 | Troll in a room (pictures, noise, minors) | High | High | Kick, ban, block, report, mic off, new link | First tester |
| 3 | Stolen Expo / Apple / Google / mailbox access | Low | Very high | Passkeys, low roles, releases by hand, no OTA | First day |
| 4 | Web view page reaches native code, or the mic / camera on Android | Medium | High | Own wrapper, checked messages, permission patch, nothing valuable inside | First tester |
| 5 | Room link leaks | High | Medium | Not in logs or previews; new link; join screen | First tester |
| 6 | Broken or unsafe old versions stay alive | High | Medium | Minimum version, kill switch | First tester |
| 7 | Under-15 / privacy rules missed | Medium | High | Account-free, no feed of people, lawyer, true forms | Public release |
| 8 | Scripted clients burn the free quota | Medium | Medium | Server limits, daily caps, search switch | Public release |
| 9 | IP address shown to a stranger | Medium | Medium | Notice, join screen; relay server later | First tester |
| 10 | Hole in bundled WebRTC | Low | High | Update every few months; voice kill switch | Ongoing |
| 11 | Another app catches our links | Low | Medium | Verified links, own domain | Public release |
| 12 | Dev server open on shared Wi-Fi | Medium | High | USB / localhost, firewall, current tools | First day |
| 13 | Keys or rooms copied by backup | Low | Medium | Exclusion rules, device-only keys | First tester |
| 14 | App bricks itself (pinning, bad switch) | Low if avoided | Very high | No pinning; switch only turns off | Design |


## What could not be checked
- No app exists, so nothing was tested on a phone; the web-view findings come from source code plus a Node run of the allow-list function.
- That a real page at our app id would load after a reload: inference, needs a device test.
- Whether EAS protected channels work on the free plan; the page does not say.
- KVKK's December 2026 guide on mobile communication services and the transfer page: title / excerpts only. US state laws: search excerpts only.
- Whether the under-15 law covers account-free tools: no official answer found.
- That the Android mic grant really works for a hostile page: read in the code, **test it on a device first**.

## Sources (all read 23 Dec 2026; a date in brackets = the page's own date)
S1 mas.owasp.org/MASVS · github.com/OWASP/mastg/releases/tag/v2.0.0 (30 Jun 2026) · github.com/OWASP/maswe (17 Aug 2026)
S2 github.com/react-native-webrtc/react-native-webrtc README · S3 bugzilla.redhat.com 2489714, sentinelone.com CVE-2026-79187 (excerpts)
S4 github.com/react-native-webview/react-native-webview: `RNCWebView.java`, `RNCWebViewClient.java`, `RNCWebChromeClient.java` lines 143-183, `WebViewShared.tsx`, `docs/Reference.md`; GHSA-36j3-xxf7-4pqg
S5 developer.android.com/privacy-and-security/risks/insecure-webview-native-bridges
S6 developers.google.com/youtube/terms/required-minimum-functionality (3 Dec 2026)
S7 github.com/flutter/packages: `webview_flutter_android` (`JavaScriptChannel.java`, `android_webview_controller.dart`), `javascript_message.dart`
S8 youtube.com/iframe_api and its widget script · npm packages react-native-youtube-iframe 2.4.1, react-native-youtube-bridge 2.2.5; pub.dev youtube_player_iframe 6.0.4 (21 Nov 2026)
S9 data.iana.org/TLD/tlds-alpha-by-domain.txt (version 2026122300)
S10 developer.android.com/privacy-and-security/risks/unsafe-use-of-deeplinks · developer.apple.com, "Defining a custom URL scheme for your app"
S11 developer.android.com/training/app-links/configure-assetlinks · developer.apple.com, "Supporting associated domains"
S12 OSV, CVE-2026-78196 · S13 docs.expo.dev/guides/environment-variables (24 Nov 2026) · S14 github.com/MobSF/Mobile-Security-Framework-MobSF README
S15 support.google.com/googleplay/android-developer/answer/9842756 · S16 developer.apple.com, App Store Connect API keys; developer.apple.com/help/app-store-connect/manage-builds/upload-builds
S17 expo.dev/blog/security-notice-for-eas-submit · docs.expo.dev/app-signing/security (30 Nov 2026) · S18 docs.expo.dev/accounts/programmatic-access (17 Nov 2026) · S19 search excerpts, Workload Identity Federation for Play
S20 docs.github.com/en/actions/reference/security/secure-use · S21 react-native `WebSocketModule.kt`, SocketRocket `SRURLOrigin`, Dart SDK WebSocket
S22 developer.android.com/google/play/integrity/setup · docs.expo.dev/versions/latest/sdk/app-integrity · Apple DeviceCheck docs
S23 developer.android.com/privacy-and-security/security-ssl · S24 developers.cloudflare.com/ssl/reference/certificate-pinning (30 Apr 2026) · S25 developer.android.com/privacy-and-security/security-config
S26 stepsecurity.io, React Native packages (Mar 2026) · S27 microsoft.com/en-us/security/blog/2026/08/04 (ChainDrop); isc.sans.edu/diary/33218 [WEAK]
S28 GHSA-xqc2-xf4c-x3h3 (10 Nov 2026) · S29 GHSA-399j-vxmf-hjvr; jfrog.com/blog/cve-2025-11953-critical-react-native-community-cli-vulnerability
S30 blog.github.com/changelog/2026-07-08 (npm 12); docs.npmjs.com/cli/v11/using-npm/config; nodejs.org/dist/index.json · S31 docs.github.com, Dependabot options reference
S32 docs.expo.dev/eas-update/code-signing (2 Nov 2026) · S33 expo.dev/pricing · S34 docs.expo.dev/eas/protected-resources (17 Nov 2026)
S35 docs.expo.dev/versions/latest/sdk/securestore · S36 developer.android.com/identity/data/autobackup
S37 developer.apple.com/app-store/app-privacy-details · S38 support.google.com/googleplay/android-developer/answer/10787469
S39 kvkk.gov.tr/Icerik/8578 (14 Jan 2026) · S40 expo.dev/privacy-explained · S41 docs.expo.dev/push-notifications/sending-notifications (21 Dec 2026)
S42 docs.sentry.io, React Native "Data Collected" (2 Dec 2026) and "Data Storage Location" (22 Oct 2026)
S43 resmigazete.gov.tr/eskiler/2026/05/20260501-1.htm · resmigazete.gov.tr/eskiler/2026/10/20261010-15.pdf
S44 digital-strategy.ec.europa.eu/en/policies/cra-reporting (23 Nov 2026) · Regulation (EU) 2024/2847
S45 GitHub releases / npm registry of each tool
