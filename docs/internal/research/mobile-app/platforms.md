# Android and iPhone / iPad: what differs, what to build where (28 Dec 2026)

All pages were read on 28 Dec 2026. This note is for choosing features per platform: what suits Android, what suits iPhone and iPad, what
breaks differently, and what each store can refuse. It adds to `apple.md`, `google-play.md`, `youtube.md`, `voice-camera.md` and `stack.md`
and corrects them where marked there; it does not repeat them. Not legal advice.

Marks: "upd." = the date on the page itself · **inference** = our conclusion, not a sentence in the source · **not confirmed** = no
first-hand source found · **general knowledge** = not re-read for this note. Nothing here was built or run on a device.

## Verdict
1. **Stay on target SDK 36 for now.** Target 37 blocks local network traffic by default, and voice between two phones on one Wi-Fi probably
   needs it (inference). Google Play asks for 37 in August 2027 (`google-play.md`).
2. **Predictive back is off in our Android build**, although it is Android's default at target 36: Expo switches it off unless we ask for it.
3. **On an iPhone in Low Power Mode a video cannot start until the person taps inside the player.** The app must expect this.

## A. Differences

| Topic | Android | iPhone / iPad | For this app | Source |
|---|---|---|---|---|
| SDK deadline | Target 36 since 31 Aug 2026; React Native 0.88.2 builds with 36 | Xcode 26 now; from April 2027 the iOS 27 SDK and target iOS 15 or later | Our iOS 16.4 target is fine | [Play](https://support.google.com/googleplay/android-developer/answer/11926878), [Apple](https://developer.apple.com/app-store/submissions/), [news, 9 Sep 2026](https://developer.apple.com/news/?id=k1mtkt1k) |
| Local network | Target 37: blocked without `ACCESS_LOCAL_NETWORK`; target 36 unaffected; Play declaration from 25 Aug 2027 | The first local UDP / TCP use shows an alert and needs `NSLocalNetworkUsageDescription`; denied silently in the background; WKWebView exempt | Direct WebRTC on one Wi-Fi may fail or fall back to the relay (inference; neither page names WebRTC). No purpose text is set in `apps/mobile/app.config.ts` | [Android, upd. 4 Dec 2026](https://developer.android.com/privacy-and-security/local-network-permission), [TN3179, rev. 6 Oct 2026](https://developer.apple.com/documentation/technotes/tn3179-understanding-local-network-privacy), [Play dates](https://support.google.com/googleplay/android-developer/table/12921780) |
| Cleartext (http) | `usesCleartextTraffic` is to be deprecated; use a network security config | `NSAllowsLocalNetworking` no longer covers bare IP addresses since iOS 17 | The release is HTTPS only; this matters for a development server | [Android 17](https://developer.android.com/about/versions/17/behavior-changes-all), [Apple](https://developer.apple.com/documentation/bundleresources/information-property-list/nsapptransportsecurity/nsallowslocalnetworking) |
| Autoplay | Works today with `mediaPlaybackRequiresUserAction={false}` | WebKit adds "user gesture required" to every video in Low Power Mode or strong heat, until the first tap in the page | Our native buttons do not count as that tap (inference). The "tap the video" notice must also cover a silent warm-up that fails | [WebKit source, main branch](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/html/HTMLMediaElement.cpp) |
| Background sound | Android 17, all apps: sound without a visible activity or a foreground service fails silently | Needs a background mode | Voice needs a foreground service that starts while the app is visible | [upd. 24 Dec 2026](https://developer.android.com/about/versions/17/changes/bg-audio) |
| Silent switch | `playsInSilentMode: false` mutes on silent and vibrate | Same option; without it app sounds ignore the switch | `false` plus `mixWithOthers` for our small sounds; the film keeps sounding | [expo-audio](https://docs.expo.dev/versions/v58.0.0/sdk/audio/) |
| Haptics | `performAndroidHapticsAsync` needs no permission. Confirm and Reject need Android 11, so they are silent on 8 to 10 | None in Low Power Mode, with the camera on or during dictation. Off while recording by default; `setAllowHapticsAndSystemSoundsDuringRecording` allows them | A long hum on Android needs `VIBRATE`, which `apps/mobile/app.config.ts` blocks. Android vibration with the microphone on: not confirmed | [Expo](https://docs.expo.dev/versions/v58.0.0/sdk/haptics/), [Apple](https://developer.apple.com/documentation/avfaudio/avaudiosession/allowhapticsandsystemsoundsduringrecording) |
| Back | Predictive back is the default at target 36, but Expo writes `false` unless `android.predictiveBackGestureEnabled` is `true` | Edge swipe, no system back button (general knowledge) | Turn it on and test; a back handler that is always on suppresses the system animation | [upd. 24 Dec 2026](https://developer.android.com/guide/navigation/custom-back/predictive-back-gesture) |
| Windows | From target 36, screens of 600 dp and more ignore orientation and resize limits (opt-out possible); target 37 has no opt-out | With the iOS 27 SDK `UIRequiresFullScreen` no longer opts out; iPhone apps resize too | The layout follows the window, never the device | [Android 17](https://developer.android.com/about/versions/17/behavior-changes-17), [TN3192](https://developer.apple.com/documentation/technotes/tn3192-migrating-your-app-from-the-deprecated-uirequiresfullscreen-key) |
| Keyboard | Its height is enough | In Split View or Stage Manager it may cover only part of the window | `apps/mobile/src/ui/keyboard.ts` uses `height`; on iOS it should be the window's height minus `screenY` (untested) | [Apple](https://developer.apple.com/documentation/uikit/uiresponder/keyboardframeenduserinfokey) |
| Picture in picture | Yes | Yes, also for video calls | YouTube forbids "a background player, meaning a player that is not displayed" on the viewed screen. Picture in picture is not named (not confirmed); treat it as forbidden for YouTube, fine for our own cameras later | [III.I.9, upd. 6 Nov 2026](https://developers.google.com/youtube/terms/developer-policies) |
| Live status | Live Updates (Android 16+): ongoing, started by the user, time-sensitive. Not for chat or upcoming calendar events; events about to start are allowed | Live Activity / Dynamic Island, up to 8 hours | Android needs our own Kotlin; library support not confirmed | [upd. 24 Dec 2026](https://developer.android.com/develop/ui/views/notifications/live-update), [HIG](https://developer.apple.com/design/human-interface-guidelines/live-activities) |
| Widgets | `expo-widgets`, opt-in with `enableAndroid` | `expo-widgets` | One library for both | [Expo](https://docs.expo.dev/versions/v58.0.0/sdk/widgets/) |
| Quick access | Tile, shortcuts, Direct Share | Quick actions (at most 4), Control Center control (iOS 18+) | Same ideas, different places | [tiles](https://developer.android.com/develop/ui/views/quicksettings-tiles), [HIG](https://developer.apple.com/design/human-interface-guidelines/home-screen-quick-actions) |
| Share a link into the app | Built (`docs/internal/architecture/mobile.md`) | Needs an extension; opening the main app from it is not officially supported by Apple | iPhone: save the link, show it at the next opening | [Expo](https://docs.expo.dev/versions/v58.0.0/sdk/sharing/) |
| Try without installing | Play Instant has ended (`google-play.md`) | App Clip: 15 MB on iOS 16, 25 MB on 27.3+; Apple says to avoid web views in them | Skip: our player is a web view | [sizes](https://developer.apple.com/documentation/appclip/choosing-the-right-functionality-for-your-app-clip), [HIG](https://developer.apple.com/design/human-interface-guidelines/app-clips) |
| Look | Material 3 Expressive: no rule found that forces it on a custom look (not confirmed). From Android 16 QPR2 the system themes icons itself | Liquid Glass is for controls only, used sparingly, not in the content layer. Icons have default, dark, clear and tinted versions | Keep our look; draw the iPhone icon versions | [Android](https://developer.android.com/develop/ui/views/launch/icon_design_adaptive), [HIG](https://developer.apple.com/design/human-interface-guidelines/materials) |

Covered elsewhere: 16 KB pages, edge to edge, developer verification, 12 testers, data safety form (`google-play.md`); privacy labels
(`apple.md`); player rules (`youtube.md`).

### What the app has where (28 Dec 2026, read in the code; the iPhone column has never run anywhere)

| Part | Android | iPhone today | What the iPhone needs |
|---|---|---|---|
| Rooms, YouTube, Shorts, chat, queue, picking together, house lights, games | Yes, tried on an emulator | The same code | A Mac or a cloud build; Low Power Mode wants a tap on the video first |
| Icon held | Newest rooms, "New room" | Nothing | Home screen quick actions, at most 4 |
| Share a link to the app | Yes, also straight to a room | Nothing | A share extension that keeps the link for the next opening |
| Reminder before a film | Yes, inexact alarms | The switch is hidden | A local notification |
| Widget "next film" | Yes | Nothing | A widget extension and an App Group; later maybe a Live Activity |
| Ticket as a picture | Yes | Shared as words | A picture for the phone's own share sheet |
| Holding hands | A hum of about a second | Single soft strokes, tied to the finger | Core Haptics for a true hum |
| Sounds of the foyer | Yes | The switch is hidden | A player that mixes with the film and obeys the silent switch |
| "Not in backups", leaving no traces | Yes | Written in Swift, never compiled | A first build and a look |

Each missing part is hidden or falls back in `apps/mobile/src/native.ts` and `hand.ts`, so an iPhone build shows no dead button.

## B. Can be built and tried now on Android

**Built by 28 Dec 2026:** 1, 2, 3, 5, 8 and 9 (cards APP20, APP21, APP30) as our own Kotlin in `apps/mobile/modules/phone`, and 6 in the invite sheet; none
of the libraries named here was needed. 4 was looked at and left off (`architecture/mobile.md`, "Outside the app"). 7, 10, 11 and 12 are open and have no card.

No account, store or paid service is needed. All need a new native build except the QR invite (6). Versions, dates and licences are from the
npm registry; "Expo pin" is the version SDK 58 expects. In the order we would build them:

1. **Shortcuts and Direct Share to saved rooms.** Long-press the icon, or pick a room directly when sharing a link. Our own Kotlin in
   `apps/mobile/modules/phone` with androidx `ShortcutManagerCompat` (Apache-2.0); one list serves both
   ([docs, upd. 24 Dec 2026](https://developer.android.com/training/sharing/direct-share-targets)). Alternative: `expo-quick-actions` 6.0.2 (27 May 2026, MIT),
   with no row for Expo 58 in its table. Room names become visible outside the app, so store no invite key there and clear the shortcuts with
   `clearTraces`.
2. **Film-time reminder by the phone itself.** `expo-notifications` 58.1.12 (16 Dec 2026, MIT). Asks for the notification permission on Android 13+.
   Check the merged manifest afterwards; exact timing is not confirmed.
3. **The ticket shared as a picture.** `react-native-view-shot` 6.4.1 (16 Dec 2026, MIT; Expo pin 6.1.1) and `expo-sharing` 58.0.25
   (22 Dec 2026, MIT), for sending only.
4. **Predictive back.** A switch in the config, no library. Test leaving a room, a sheet and a game.
5. **Home screen widget: the next film time and its room.** `expo-widgets` 58.0.35 (22 Dec 2026, MIT). Android support is new and covers a part of
   the components.
6. **QR invite.** `react-native-qrcode-svg` 6.3.60 (23 Dec 2026, MIT); draws with the SVG library we already have. Scanning inside the app needs
   `expo-camera` and a camera permission; the phone's own camera app is enough.
7. **Direct video files.** `expo-video` 58.0.14 (11 Nov 2026, MIT).
8. **Sounds of the foyer.** `expo-audio` 58.0.12 (11 Nov 2026, MIT). Its plugin adds `RECORD_AUDIO` by default; set `recordAudioAndroid: false`.
9. **Hold a hand (the hum).** Unblock `VIBRATE`; our own Kotlin or `react-native-pulsar` 1.7.0 (11 Aug 2026, MIT).
10. **Live Update for a film about to start.** Our own Kotlin, Android 16+ only, a normal notification below that. Start it only from the person's own
    action and shortly before the time. Phone makers may add conditions.
11. **Quick settings tile.** Our own `TileService`, or `react-native-quick-settings-tile` 0.1.0 (7 Aug 2026, MIT; very young, developed against SDK 57).
12. **Fold effects.** `expo-hinge` 58.0.2 (21 Oct 2026, MIT); needs a foldable or an emulator. Low value.

## C. Must wait

- **An iPhone build of any kind:** a Mac, or the paid Apple account with builds in the cloud (`stack.md` §4). Then: compile the Swift in
  `apps/mobile/modules/phone` (never compiled so far); Low Power Mode, silent switch, haptics and film volume during a call; the keyboard in resized
  windows; the local network alert (a real iPhone, the simulator does not show it); the layered icon.
- **A Mac with a free Apple account may be enough to try** (inference): widgets, a Live Activity updated by the app itself, a share extension. App
  Groups and background modes are open to free accounts.
- **The paid programme:** push, associated domains (web links that open the app), SharePlay (Group Activities), App Clips, Siri
  ([capability table](https://developer.apple.com/help/account/reference/supported-capabilities-ios/)); TestFlight and the store (general knowledge).
- **SharePlay has no mature library:** `react-native-shareplay` 0.9.0 is from 10 Nov 2021, `expo-group-activities` 0.1.0 from 22 Dec 2026.

## D. Risks in review

### App Store ([guidelines, upd. 16 Oct 2026](https://developer.apple.com/app-store/review/guidelines/))
- **1.2:** a filter, reports with a timely response, blocking and a published contact. "Random or anonymous chat" may be removed without notice. Say in
  the review notes: rooms by invitation among friends, no matching, no public list. Do not write "anonymous" in the listing.
- **2.1(a):** the reviewer needs something that works alone: a demo room with a second participant and a running server.
- **4.2:** more than a web view. Native chat, games, tickets and haptics are the answer; name them in the notes.
- **2.5.4, 2.5.16, 4.5.4:** background modes only for real voice; widgets show the app's own content; notifications stay optional and carry nothing
  sensitive.
- **5.2.2, 5.2.3:** only the official player; no download, no separate sound.
- **5.3.4** is about gambling for real money. Simulated gambling touches the age rating only.
- **Age laws:** California from 1 Jan 2027; Apple's interface for it needs iOS 27.3+, the one for Texas iOS 27.4+. A rating of 18+ does not free an app from it
  ([Apple](https://developer.apple.com/support/age-assurance/)). `expo-age-range` 58.0.3 (11 Nov 2026, MIT). Whether the law covers this app: not confirmed.
- **Config:** the encryption answer and a privacy manifest are not set in `apps/mobile/app.config.ts`.

### Google Play
- **[User content](https://support.google.com/googleplay/android-developer/answer/9876937):** people accept the terms *before* they can write; reporting
  inside the app, and blocking for contact between two people.
- **[Age-restricted functions](https://support.google.com/googleplay/android-developer/answer/16302250)**
  ([announced 15 Jul 2026](https://support.google.com/googleplay/android-developer/answer/17134731)): an app whose *core* is chat with random people or deliberately
  hidden identities must block minors. Ours is friends watching together: keep names visible, add no matching with strangers.
- **[Account deletion](https://support.google.com/googleplay/android-developer/answer/13327111):** an account there means a way to authenticate. A name in a room is not
  that (inference), so the answer is "no account creation". Adding a login changes it.
- **[US age laws](https://support.google.com/googleplay/android-developer/answer/16569691):** Google does not require its Age Signals interface; the duty comes from the laws.
- **Foreground service:** declare the microphone type only when voice ships.
- **Simulated gambling** in Play's rating form: not confirmed. Leaving Last Heart out of the app avoids the question.

## Not confirmed
- Whether `react-native-webrtc` handles Android 17's local network permission itself (no report found).
- When developer verification for apps from outside the store reaches Turkey: Google says only "global rollout in 2027".
- Whether Low Power Mode behaves in the app as in WebKit's source: read in code, never tried.
