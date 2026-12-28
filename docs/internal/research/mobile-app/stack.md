# Framework choice (all sources read 23 Dec 2026)

Marks: **[READ]** I opened the primary page / file / registry entry. **[WEAK]** search excerpt or secondary source. **[GUESS]** my inference.

## Verdict
1. **React Native + Expo (SDK 58, RN 0.88) is the best fit**, mainly for two project-specific reasons: it runs `packages/shared` almost
   unchanged, and it has an officially supported way to live-reload on a real iPhone **from Windows**, custom native modules included (Flutter,
   KMP and native do not; NativeScript and Lynx preview apps were not examined).
2. It is not a safe pick on everything. Its weak spots are exactly our hard parts: the **WebRTC binding still runs on React Native's legacy
   interop layer**, **JS timers stop in the background on Android**, and the popular YouTube and bottom-sheet packages are stale.
3. An open-source app already ships our hardest combination on this stack: **Jitsi Meet** (RN 0.85.2, `react-native-webrtc` 155.0.2, shared
   YouTube video, background calls, Apache-2.0). It is the best reference to read before building.
4. **Second choice: Flutter.** Web views on Android are its weak point, and the shared logic would have to be rewritten and kept in step by hand.
5. Capacitor scores well on paper but breaks the owner's rule ("not the website in a wrapper") and is weak at background voice on iOS.
6. **Do not commit before a one-week spike** (list at the end). Two of its tests can overturn this verdict.

## 1. Reuse of `packages/shared` (measured in the repo)
The package is larger than the brief says: 39,721 lines = **17,930 logic + 10,384 game content (quiz, words) + 11,407 tests**.
I type-checked the non-test files with **no browser types** (`lib: ES2023`) to see what really depends on a browser. **[READ, own test]**

| Group | Files | In React Native |
|---|---|---|
| Needs only timers, or nothing | `clock.ts`, `player.ts`, `sync-engine.ts` (+ `performance.now`), `room-logic.ts`, `keepalive.ts`, nearly all games | as is |
| Needs `WebSocket`, `fetch`, `AbortController`, `URL` | `socket.ts`, `connection.ts`, `media.ts`, searches | as is on Expo, which ships its own `URL` / `URLSearchParams` (rewritten in SDK 58). `sessionStorage` and `sendBeacon` are already guarded, so they switch off |
| Needs `crypto` | `room-id.ts` (`getRandomValues`), `protocol.ts` `stickerId()` (`crypto.subtle.digest`) | small shim over `expo-crypto`; `atob` / `btoa` / `TextEncoder` to be confirmed in the spike |
| Needs WebRTC (1,666 lines) | `voice-p2p.ts`, `voice.ts`, `live-p2p.ts`, `cam-links.ts`, `ice-watch.ts` | runs after `registerGlobals()`. I checked the binding: `replaceTrack`, `setParameters` (bitrate, fps, `scaleResolutionDownBy`), `getStats`, `restartIce`, `addTransceiver`, `new MediaStream([track])` all exist |
| Browser-only (1,266 lines, 7% of logic) | `video-element.ts`, `level-meter.ts`, `sounds.ts`, `intro*.ts`, `sticker-file.ts`, DOM parts of `logo.ts` / `mascot.ts` | replace |

Details that matter:
- `RTCRtpSender.transport` does **not** exist in the binding. `voice-p2p.ts` reads it with `?.`, so nothing crashes, but the fast "the other side
  left" detection (CAM2) is lost; that case falls back to the slower path (its comment says about 11 s). **[READ]**
- `PlayerAdapter.getTime()` is **synchronous**; a web view answers asynchronously. The app needs an adapter that caches position + timestamp and
  extrapolates. True for every framework. **[GUESS, design]**
- The UI is not reusable: `apps/web` is about 55,700 lines of DOM code.

| Option | Shared code | Price |
|---|---|---|
| Expo / RN | ~93% of logic lines + all content + all tests | shims above |
| Capacitor | ~100% | none |
| NativeScript, Lynx, Valdi | TypeScript logic yes, WebRTC part doubtful | see §2 |
| Flutter, KMP, native | none directly | **(i) Rewrite** ~18k lines (twice for two native apps), then mirror every protocol / sync / game change; the 11k test lines are a good acceptance suite. **(ii) Embed a JS engine** (Flutter `fjs` 3.3.2, 30 Sep 2026; Kotlin `zipline` 1.28.0, 29 Sep 2026, `quickjs-kt` 1.1.4, 18 Dec 2026 **[READ]**): good for pure rules and the sync engine, but sockets, timers and all of WebRTC must be bridged by hand **[GUESS]** |

## 2. State of each framework
| | Latest stable | Health and known problems |
|---|---|---|
| **(a) RN / Expo** | RN **0.89.1** (15 Dec 2026); Expo **SDK 58**, `expo` 58.1.5 (22 Dec) on **RN 0.88.2, React 19.3.0**, Hermes V1 line 260318099.x **[READ]** | New Architecture only since RN 0.82 / SDK 55. SDK 58 is built for iOS 27 and the foldable iPhone Duo. RN 0.89 arrives with SDK 59, now in pre-release: **start on 58, not 59**. 2026 problems: Hermes V1 memory regression with Reanimated in SDK 56, fixed in `expo@57.0.9`; iOS 27 forces the scene life cycle; SDK 58 turns on R8 (Android code shrinking), so use `react-native-webrtc` ≥ 155.0.2, which carries the R8 rules **[READ]** |
| **(b) Flutter** | **3.50.4** (21 Dec 2026), Dart 3.14.4 **[READ]** | Healthy. Impeller is the only renderer on iOS and default on Android API 29+ (OpenGL fallback). Material / Cupertino moved to separate packages in 3.50 (migration). Android web views: §3 **[READ]** |
| **(c) Capacitor** | **9.2.1** (22 Dec 2026); v9 on 30 Nov **[READ]** | Healthy, one major a year. iOS entry point became SwiftUI in v9 |
| **(d) KMP + Compose** | Compose Multiplatform **1.13.0** (1 Dec), Kotlin **2.5.0** (2 Dec) **[READ]** | iOS stable since 1.8 (May 2025) **[WEAK]**. Thin where we need it: `webrtc-kmp` has no stable release and its last push was Sep 2025; the common web view library's last release was Aug 2025 **[READ]** |
| **(e) Two native apps** | Xcode 27.x, Kotlin 2.5.0 | Best platform access, everything written twice. YouTube's own iOS helper is **archived**; `android-youtube-player` 13.1.0 (1 Nov 2026) is alive **[READ]** |
| **(f) Lynx** | **4.3.0** (14 Dec 2026) **[READ]** | Serious: monthly releases, `<webview>` open-sourced in 4.0 (30 Sep). I found no WebRTC package for it |
| **(f) Valdi (Snap)** | **1.0.0** (30 Nov 2026) **[READ]** | TypeScript to native views, eight years inside Snap. **Development needs an Apple Silicon Mac or Linux; no Windows** |
| **(f) NativeScript** | **9.2.1** (22 Dec 2026) **[READ]** | Alive, small. WebRTC only via a community package (`@triniwiz/nativescript-webrtc` 1.2.1, 12 Dec 2026) |
| **(f) Tauri mobile** | 2.13.x (Nov / Dec 2026), 3.0 alpha **[READ]** | A web view shell like Capacitor with a smaller mobile ecosystem **[GUESS]**; iOS needs macOS + Xcode |
| **(f) Expo DOM components** | part of SDK 58 **[READ]** | Not a rival: web code in a web view **inside** (a), with asynchronous props. Useful bridge for a few table games; not for the room, chat or Shorts |

## 3. The hard parts
### 3.1 YouTube in a web view, inside a full-screen vertical pager
All native frameworks embed the same system web views, so the player itself is equal; the difference is how the framework composites and
scrolls them.
- YouTube's rules **[READ]**: use the OS web view; send a `Referer` (empty by default in app web views; a missing one gives error 153
  **[WEAK]**); at least 200×200; start automatically only when more than half visible; never two auto-playing players on a screen; **nothing drawn
  in front of any part of the player**. The last rule limits a "Reels" look (chat, reactions, buttons over the video). That is a
  policy question for every framework.
- **RN:** `react-native-webview` 17.2.0 (23 Dec 2026; Expo 58 pins 14.0.1) and `react-native-pager-view` 10.0.4 (21 Dec; Expo pins 9.0.7), both
  very active **[READ]**. **Avoid `react-native-youtube-iframe`**: last npm release 1 Jul 2025, open "play / pause does not respond" reports.
  Better: our own small player page **bundled in the app** (`security.md` §3), written after the site's `players/youtube.ts`, talking to the app by `postMessage`.
- **Flutter:** `webview_flutter` 4.14.1, `youtube_player_iframe` 6.0.4 (21 Nov 2026), better kept than RN's **[READ]**. But the Android mode that
  fixes web view scrolling (**Hybrid Composition++**) is **experimental, opt-in, and needs Android 14+ and Vulkan** **[READ]**; about 56% of
  devices are on Android 14+. Older modes have long-standing jank reports **[WEAK]**.
- Proposed pattern **[GUESS]**: 2–3 pooled web views (playing, next, maybe previous), only one playing; the site already does this with a hidden
  cued "spare" player (`shorts-spare.ts`). I found **no public benchmark or write-up** of YouTube iframes in such a pager. **Must be prototyped.**

### 3.2 Everything else
| Part | React Native / Expo | Flutter |
|---|---|---|
| Files / HLS | `expo-video` 58.0.14 (11 Nov): preloading, PiP, cache (no HLS cache on iOS). Alternative `react-native-video` 6.20.0 **[READ]** | `video_player` 2.14.1 (2 Oct) |
| Voice + camera mesh | `react-native-webrtc` **155.0.2** (3 Dec, WebRTC M155), 34 open issues + PRs, maintained by people around Jitsi. Fork `@stream-io/react-native-webrtc` 156.0.2 (18 Dec) = plan B **[READ]** | `flutter_webrtc` 1.8.0 (14 Dec), 784 open issues + PRs **[READ]** |
| Background voice, Android | needs a microphone foreground service. **RN stops JS timers when the app is paused** unless a headless task runs (source of 0.88.2). Jitsi replaces the global timers with a native background timer for this reason. Without it our keepalive stops and the server drops the person (150 s) **[READ]** | `flutter_foreground_task` 11.0.3 (7 Sep) |
| Background voice, iOS | background audio mode, possibly CallKit: `react-native-callkeep` 4.6.1 (18 Oct) | `flutter_callkit_incoming` 3.1.6 |
| Sheets | `@expo/ui` BottomSheet (native) or `react-native-true-sheet` 4.2.3 (17 Dec, no open issues). `@gorhom/bottom-sheet` 5.2.14 is from May 2026 with open bugs on current Reanimated **[READ]** | `smooth_sheets` 1.4.0 |
| Gestures / animation / haptics | Gesture Handler 3.5.2, Reanimated 4.9.0 (both 23 Dec), `expo-haptics` **[READ]** | built in, very strong |
| Foldables / tablets | iPhone Duo APIs in SDK 58; `SplitView` is iOS-only and marked unstable **[READ / WEAK]** | flexible, hand-made |
| Push | `expo-notifications` 58.1.12; Expo's push service is free (600 per second) **[READ]** | `firebase_messaging` 17.2.0 |
| Live Activities | `expo-widgets` 58.0.35, in TypeScript, updatable by push **[READ]**; also home screen widgets on Android (corrected 28 Dec 2026, see platforms.md) | `live_activities` 2.6.1; the widget itself is Swift **[GUESS]** |
| Deep links | Expo Router 58.1.2 | `app_links` 7.2.2 |

**The WebRTC risk in detail [READ]:** the binding has no New Architecture version; its view still uses `requireNativeComponent`. It works through
the interop layer. RN 0.88's changelog added switches that remove that layer, **off by default, "will become the default in a future release"**.
Maintainers have an unmerged `new-arch` branch (last commit Mar 2026). Also, the Expo config plugin's table stops at SDK 56 with WebRTC 124, so
**SDK 58 + 155 is not officially listed as tested**.

**Mesh of 6:** each phone encodes and uploads 5 copies. `cam-quality.ts` already caps this at 280 kbit/s per friend (≈1.4 Mbit/s up). Heat and
battery are the same in every framework; voice-only for larger groups on phones may be sensible **[GUESS]**.

**Capacitor:** WebRTC runs inside WKWebView, where the microphone being muted in the background is a long-reported problem with
mixed results from the audio background mode **[WEAK: WebKit bugs, Apple forums]**.

## 4. iOS from Windows without a Mac
| Way | Free amount | Notes |
|---|---|---|
| **Expo Build** | **15 iOS + 15 Android builds a month**, low-priority queue (90+ min waits possible), 45-min limit; Starter $19/month incl. $45 credit; iOS build $2 **[READ]** | Creates and stores the signing files; runs from Windows |
| **GitHub Actions** | **Standard macOS runners are free for public repos**; `xcode-27` image available **[READ]** | Ours is public. Works for every framework; signing set up by hand |
| **Codemagic** | 500 macOS M2 min/month on a personal account, then $0.095/min **[WEAK: excerpt of official docs]** | The usual Flutter way |

- **Paid Apple Developer account needed for any build on an iPhone made this way.** Only a Mac can install a development build without it **[READ]**.
- **The deciding difference:** with Expo you install one development build, then Metro on the Windows PC sends JS changes to the iPhone; a new
  build is needed only when native code changes. Flutter's official setup needs Xcode to run on a device **[READ]**, and Codemagic's guide says
  debugging needs a Mac **[WEAK]**. A young third-party tool (`xcross`, July 2026) claims Flutter hot reload from Windows; unverified.
- No iOS simulator on Windows. Expo's cloud Simulators start at the Starter plan (60 min/month until 2027); free plan "coming soon" **[READ]**.
- Expo Go is no plan: our native modules do not run in it, and its App Store version lagged during 2026 **[READ]**.
- Painful in all: native crashes in Swift code without Xcode. Expect to read crash logs and rebuild in the cloud.
- App Store uploads need Xcode 26+ since 28 Apr 2026 **[READ]**; covered.

## 5. Upkeep by one person with AI agents
- **Cadence:** RN has six releases a year and Expo now tries to follow; each SDK lives about **one year**. RN 0.89 again removed old APIs. Realistic
  plan: upgrade twice a year, skip the rest **[READ / GUESS]**. Flutter: four stable releases in 2026 (3.41, 3.44, 3.47, 3.50).
- **Agents:** Expo ships agent tools (skills, `@expo/agent-cli`, Markdown docs, MCP) **[READ]**. TypeScript + React is the owner's nearest skill.
  I found **no fair benchmark** of agents across frameworks: MobileDev-Bench (Mar 2026) has only 14 RN and 63 Flutter tasks out of 384 **[READ]**.
- **Updates without store review:** Expo Update free for **1,000 monthly active users**, 100 GiB; $19 plan 3,000, then $0.005 per user. The library can
  also use another update server **[READ]**. Flutter: Shorebird, free 5,000 patch installs/month, then $20 **[READ]**. KMP / native: none.
- **Rules [READ]:** Apple's licence allows downloaded interpreted code if it does not change the app's main purpose or bypass security; review
  guideline 2.5.2 still bans code that adds or changes features. Google Play exempts interpreters with indirect Android API access. So: fixes and
  small changes over the air, new features through the store.

## 6. What comparable products use
| Product | Stack | Source |
|---|---|---|
| **Jitsi Meet** | RN 0.85.2, `react-native-webrtc` 155.0.2, YouTube iframe, pager view, background timer | its `package.json` and mobile polyfills **[READ]**. It still uses `react-native-youtube-iframe` 2.3.0, which I advise against for new work |
| Discord | RN; iOS moved to the New Architecture; long tail: 47% of tickets were rendering / layout | Software Mansion, 9 Sep 2026 **[READ]** |
| Bluesky | Expo 58.0.23, RN 0.88.1, `expo-video` | `package.json` **[READ]** (shows SDK 58 in a large app's main branch) |
| **Zulip (counter-example)** | left RN for **Flutter**, calls it far better for them | blog, 17 Jun 2025 **[READ]** |
| Plex | one shared codebase, rewritten **[READ]**; "React Native" only from its forum **[WEAK]** | plex.tv blog |
| TikTok | Lynx for many surfaces, not the whole app | lynxjs.org **[READ]** |
| Instagram | RN showcase lists only its Meta Quest app **[READ]**; Android described as Views, moving to Compose (2023) **[WEAK]** | reactnative.dev, Android Developers Blog |
| Rave, Teleparty, Kosmi, Hearo | **not found** | no public statement surfaced |

## 7. Minimum OS and reach
| | Android | iOS |
|---|---|---|
| **Expo 58** | 7 (API 24): **99.4%** worldwide (Google data, 1 Oct 2026) | 16.4 |
| Flutter 3.50 | API 24 | 15 |
| Capacitor 9 | 8 (API 26): 99.0% | 16.0 |
| Compose MP 1.13 | conflicting pages: API 24 (what's new) vs 21 (compatibility) | 14 |

All **[READ]**. StatCounter, Nov 2026, phones + tablets: iOS 16 or later = **98.4% in Turkey**, 97.9% worldwide (16.0–16.3 cannot be separated from
16.4+). Turkey: Android 78.4%, iOS 21.6%. OS support does **not** decide the framework.

## Scores (0–5; weights and scores are my judgement [GUESS], built on the facts above)
| Criterion (weight) | Expo / RN | Flutter | Capacitor | KMP | 2× native | Lynx / Valdi / NS |
|---|---|---|---|---|---|---|
| Shared code (20) | 4.5 | 1.5 | 5 | 1 | 1 | 3.75 |
| YouTube + pager (15) | 4 | 3 | 3 | 3.5 | 5 | 2.5 |
| Voice, camera, background (15) | 4 | 4 | 2 | 2 | 4.5 | 1 |
| Native feel (10) | 4 | 4.5 | 2 | 4 | 5 | 4 |
| iOS from Windows (15) | 5 | 2.5 | 4 | 2 | 1 | 2 |
| Upkeep, one person + AI (15) | 4 | 3.5 | 4.5 | 2.5 | 1 | 1.5 |
| Push, links, activities, foldables (5) | 4 | 4 | 3.5 | 2.5 | 5 | 1.5 |
| Over-the-air fixes (5) | 5 | 3 | 4 | 0 | 0 | 3 |
| **Total / 100** | **86** | **61** | **72** (fails "not a wrapper") | **45** | **54** | **49** |

Sensitivity: drop both project-specific criteria (shared code, Windows) and rescale: RN 82, Flutter 73, native 72. RN still leads, but **the
margin comes mostly from our TypeScript package and the missing Mac**, not from RN being a better framework.

## Recommendation
**Expo SDK 58 with development builds, in the same monorepo (`apps/mobile`).** Native UI for the room, chat, Shorts and voice; `packages/shared`
imported directly; the YouTube player as our own bundled page in `react-native-webview`; a few table games may start as DOM components and be
rebuilt natively later.

**Strongest argument against it:** our app is "web views + WebRTC + background audio", so its hardest parts live in third-party native modules the
owner cannot debug (Swift / Kotlin, no Mac). The WebRTC one stands on a compatibility layer that React Native has announced it will switch off.
If that happens before the binding is migrated, we are stuck on an old SDK, and an SDK lives about a year. Zulip shows a team leaving RN and being happier.

**Flutter wins if:** the WebRTC / background spike fails on RN; or the interop layer goes and neither the main binding nor Stream's fork has moved; or a
Mac becomes available **and** the app becomes mostly custom-drawn games rather than web video.
**Capacitor wins if:** the owner drops the "not a wrapper" rule and accepts voice only while the app is open. Apple's guideline 4.2 (no
"repackaged website") then becomes the main risk.
**Two native apps win if:** there is a Mac, money or a second developer, and only one platform is needed at first.

### One-week spike before committing (pass / fail)
1. SDK 58 + `react-native-webrtc` 155.0.2 **release** builds on both systems: `P2pVoice` unchanged talks to the website, with a camera.
2. Voice survives 15 minutes with the screen locked on Android and iPhone; the room connection stays alive (background timer / foreground service).
3. Vertical pager with 2–3 YouTube web views: swipes pass through the player, sound starts without a tap, no black frames, on a cheap Android phone.
4. YouTube sound (web view) and WebRTC voice together on an iPhone: no ducking, no wrong speaker.
5. `packages/shared` bundles in Metro with its `.ts` import endings and `exports` map; `toLocaleLowerCase('tr')`, `\p{…}` and lookbehind work.

If 1 or 2 fails, try Stream's fork; if that fails too, repeat the same spike in Flutter. If 3 fails, it probably fails everywhere: change the
Shorts design, not the framework.

### Building on a Windows computer: what went wrong on 23 Dec 2026 [TEST]

Expo SDK 58 release builds for the size measurement. Each of these cost a failed or crawling build:

- **Paths too long:** the native part of `react-native-gesture-handler` fails with "mkdir … No such file or directory" even with Windows long paths on. What helped: a
  very short project path and `externalNativeBuild { cmake { arguments "-DCMAKE_OBJECT_PATH_MAX=240" } }` in the app's `defaultConfig`. In the real app this belongs in a
  config plugin, or Android builds run on Linux in CI.
- **A drive letter made with `subst`** breaks the build ("different roots"), because Node returns the real path. Use a real short folder instead.
- **The shrinking step (R8) crawls** when Gradle's code cache is full: set `-XX:ReservedCodeCacheSize=512m` next to at least 4 GB of heap. Without it the full build took 11 minutes.

## What could not be checked
- When this note was written nothing had been built or run. **Later the same day** the release build with react-native-webrtc 155.0.2 on Expo 58 succeeded, point 5 passed in
  Hermes on an Android 16 emulator (link parsing, clock, chess, Turkish lower case, lookbehind, `\p{…}`), and point 3 worked there in both ways (`../mobile-app.md` §4). Points 1, 2 and 4
  still need real phones; on the emulator point 1 passed for voice and one camera (`device-test.md`).
- YouTube iframes in a pager: no benchmark found. Stacks of Rave, Teleparty, Kosmi, Hearo: not found. AppBrain refused the request.
- Codemagic, error 153, Capacitor background microphone and Flutter jank reports: from search excerpts, not opened.
- `react-native-webrtc` 155 on Expo 58: no confirmed success or failure report found.
- Whether the owner has an iPhone or a paid Apple account. Without both, iOS testing is blocked in **every** option.

## Sources (read 23 Dec 2026 unless marked)
- RN: https://reactnative.dev/blog/2026/12/09/react-native-0.89 · https://reactnative.dev/blog/2026/10/19/react-native-0.88 · `CHANGELOG.md` and
  `JavaTimerManager.kt` (v0.88.2) in https://github.com/react/react-native · https://reactnative.dev/showcase
- Expo: https://expo.dev/changelog/sdk-58 (15 Oct 2026) · `/sdk-57`, `/sdk-56`, `/sdk-55` · https://docs.expo.dev/versions/v58.0.0/ ·
  https://expo.dev/pricing · https://docs.expo.dev/billing/usage-based-pricing/ (3 Nov 2026) · https://docs.expo.dev/guides/dom-components/ ·
  https://docs.expo.dev/guides/new-architecture/ · https://docs.expo.dev/versions/v58.0.0/sdk/widgets/ · https://docs.expo.dev/versions/v58.0.0/sdk/video/ ·
  https://docs.expo.dev/develop/development-builds/create-a-build/ · https://docs.expo.dev/push-notifications/faq/ ·
  https://expo.dev/changelog/expo-go-and-app-store-may-2026 · https://expo.dev/blog/supporting-iphone-duo (23 Oct 2026)
- Versions and dates: registry.npmjs.org, pub.dev API, GitHub releases API
- WebRTC: https://github.com/react-native-webrtc/react-native-webrtc (releases, issue 1557, package source) · https://www.npmjs.com/package/@config-plugins/react-native-webrtc
- Flutter: https://flutter.dev/blog/whats-new-in-flutter-3-50 (11 Nov 2026) · https://docs.flutter.dev/perf/impeller ·
  https://docs.flutter.dev/platform-integration/android/platform-views · https://docs.flutter.dev/reference/supported-platforms ·
  https://docs.flutter.dev/platform-integration/ios/setup · https://shorebird.dev/pricing/
- Others: https://capacitorjs.com/docs/main/reference/support-policy · https://kotlinlang.org/docs/multiplatform/whats-new-compose-113.html ·
  https://kotlinlang.org/docs/multiplatform/compose-compatibility-and-versioning.html · https://lynxjs.org/blog/ · https://github.com/Snapchat/Valdi ·
  https://v2.tauri.app/start/prerequisites/
- Build: GitHub docs "GitHub Actions billing" and "GitHub-hosted runners"; https://github.com/actions/runner-images · https://docs.codemagic.io/billing/pricing/ (excerpt)
- Rules: https://developer.apple.com/support/terms/apple-developer-program-license-agreement/ · https://developer.apple.com/app-store/review/guidelines/
  (updated 16 Oct 2026) · https://developer.apple.com/news/upcoming-requirements/ · https://support.google.com/googleplay/android-developer/answer/16559646 ·
  https://developers.google.com/youtube/terms/required-minimum-functionality
- Products: https://github.com/jitsi/jitsi-meet · https://github.com/bluesky-social/social-app · https://swmansion.com/blog/what-it-actually-takes-to-migrate-discord-to-react-native-s-new-architecture ·
  https://blog.zulip.com/flutter-mobile-app-launch · https://www.plex.tv/blog/the-new-plex-experience/
- Reach: https://composables.com/android-distribution-chart (Google data, 1 Oct 2026) · https://gs.statcounter.com (CSV, Nov 2026) · Agents: https://arxiv.org/html/2603.24946v1
