# Voice and camera while a video plays (all sources read 23 Dec 2026)

Marks: **[READ]** I opened the primary page, source file or registry entry · **[WEAK]** secondary source, search excerpt or a single report ·
**[GUESS]** my inference · **[CALC]** my arithmetic. `(S1)` = source list at the end. Nothing here was tried on a real phone.

## Verdict
1. **Our voice code can be reused almost as it is.** Of the browser features `voice-p2p.ts` uses, only two are missing in React Native
   (speaking level, fast "goodbye") and three behave differently. About a day or two of adapter work [GUESS].
2. **The real risk is film volume on iPhone, not WebRTC.** While a call runs, iOS lowers every sound that is not the call. Two reports describe
   exactly our case (YouTube in a web view + WebRTC) as "very low"; the standard library has no setting for it.
3. **Android has its own trap:** a voice module that asks for *audio focus* pauses the YouTube web view, and call mode pushes the film onto the
   low-quality call path on classic Bluetooth.
4. **Ship voice in v1. Keep the camera behind a switch** (off by default, at most 4 cameras) until the heat test passes.
5. **Mesh (phone to phone) stays, but mobile needs a relay (TURN).** Today we have none. Voice-only relay fits Cloudflare's free 1,000 GB many
   times over; camera does not at scale.
6. **Sync is already good enough.** Friends on voice notice about 1 s; our engine holds 0.15 s.
7. **Do spike 1 (iPhone, loudspeaker) before any other voice work.** It can change the library, or move voice into the player's web page.

## 1. Libraries

| Library | Latest | State |
|---|---|---|
| **react-native-webrtc** | **155.0.2**, 3 Dec 2026, WebRTC M155 [READ, S1] | Active (last push 5 Dec), MIT. iOS 14+, Android 7+. Used by Jitsi Meet together with a shared YouTube video |
| Expo plugin `@config-plugins/react-native-webrtc` | 15.0.2, 15 Aug 2026 [READ, S2] | Needs a development build, not Expo Go |
| **LiveKit's fork** `@livekit/react-native-webrtc` | 150.2.0, 17 Nov 2026, MIT [READ, S3] | Same JS API. **The only one with ducking and audio-session settings in JS.** Its README says not to use it without LiveKit |
| flutter_webrtc | 1.8.0, 14 Dec 2026 [READ] | Same iOS problem (open PR #2302, 1 Dec) |
| Cloudflare RealtimeKit (RN) | 2.1.0, 2 Dec 2026 [READ] | Own WebRTC fork (M137), tied to its service |
| Google's own build | none found [WEAK] | Its Android guide only describes building from source [READ, S4] |

**Risks of react-native-webrtc**
- *New Architecture:* it still uses old-style native modules through React Native's interop layer. That layer is present in RN 0.89 [READ source],
  but the 0.88 notes say removing it "will become the default in a future release" [READ, S5]. Pin versions; check before each RN upgrade.
- *16 KB pages:* fine since M121 according to the maintainer [READ, issues 1741, 1804, 1832].
- *Open bugs that touch us [READ]:* #1861 Android crash "MediaStreamTrack has been disposed" (Nov 2026); #1848 microphone keeps recording after a JS
  reload; #1611 video view finds no track right after `new MediaStream()` + `addTrack`; PR #1845, **closed unmerged**: if *any* other code calls
  `setActive(false)` on the iOS audio session (typical for sound libraries), call audio goes silent and stays silent.
- *Risks of the LiveKit fork [READ]:* #100 start-up blocks up to 6 s unless `registerGlobals()` is called; #89 possible deadlock; #99 and SDK #450
  playback silently stops for listen-only people on iOS.
- *iOS packages:* LiveKit says CocoaPods' public list stopped taking new pods on 2 Dec 2026 [READ, S3]; how the main library ships later iOS builds is unknown.

**Size [READ, archive directories]:** Android arm64 12.6 MB installed / 6.0 MB download, armv7 7.1 / 4.2, iOS 11.8 / 5.5. LiveKit's is about the same.

### Browser features used by our code

| Used in `voice-p2p.ts` (and helpers) | In React Native | What to do |
|---|---|---|
| `RTCPeerConnection`, `iceServers`, `iceTransportPolicy` | supported | pass a fresh, unfrozen object (the library edits it) |
| `getUserMedia`, `MediaStream` globals | after `registerGlobals()` | video limits reduced to device, facing, width, height, fps |
| `addTransceiver`, `getTransceivers / Senders / Receivers`, `direction`, `mid` | supported | |
| `replaceTrack` | supported, **hides errors** | check `sender.track` after the call |
| `getParameters / setParameters` (active, maxBitrate, maxFramerate, scaleResolutionDownBy) | supported | |
| offers, answers, `restartIce`, `addIceCandidate`, state events | supported | |
| `getStats()` (loss, bandwidth, "cpu" limit, frames) | supported, a Map | |
| `receiver.getSynchronizationSources()` (speaking ring) | **missing** | read `audioLevel` from `getStats()` |
| `sender.transport` (fast goodbye) | **missing**, no crash | send "bye" through the room server |
| `error instanceof DOMException` | **different** (`MediaStreamError`; `DOMException` may not exist) | small guard |
| `track.muted` for our own camera (reopen rule) | **always false** | use app-state events instead |
| `getSettings`, `enabled`, `stop`, `ended` | supported | |
| `document.hidden` | missing (guarded) | `AppState` |
| `track.contentHint` (`live-p2p.ts`) | no effect | ignore |

Useful extras: `track._setVolume(0-10)` per friend (iOS browsers cannot do this), picture-in-picture view for iOS, `setCodecPreferences`.
All [READ] from the library source, S1.

## 2. Two sounds on one phone (the main risk)

### iPhone: what happens
| Fact | Mark |
|---|---|
| A web view plays its media from WebKit's **own process with its own audio session**: category `playback`, **not mixable**. One session is shared by all web views | [READ, S6] |
| An app cannot change that session. Requests 167788 (2017) and 205192 (2019) are still open. A page can set `navigator.audioSession.type` | [READ, S7] |
| Apple calls all sound that is not the call "other audio" and **lowers it by a fixed amount**. Since iOS 17 an app can choose level *min* and turn "advanced" (lower only while someone talks, like SharePlay) on or off | [READ, S8] |
| WebKit sets *min* for its own microphone. **react-native-webrtc sets nothing** (its WebRTC source has no ducking setting), so we get Apple's default lowering | [READ, S6, S9] |
| It also sends playback through the call unit for people who **only listen** | [WEAK, S10; consistent with S9] |
| Its default session: `playAndRecord` + `voiceChat` + Bluetooth HFP. No speaker default, no mixing | [READ, S9] |
| Chat modes limit routes and switch on HFP; `videoChat` adds the loudspeaker | [READ, S11] |

**Matching reports**
| Report | Result |
|---|---|
| Apple forum 85256 (2017-21) [READ]: YouTube helper in a web view + WebRTC | "Extremely low" even with mixing and loudspeaker. A 2021 reply fixed it with mode `videoRecording`. No Apple answer |
| Jitsi Meet #13297 (Apr 2023) [READ] | "Youtube volume is very low in IOS & Android app". Maintainer could not reproduce; closed as stale. Jitsi uses `playAndRecord` + `videoChat` without mixing |
| Twilio #522 (Jul 2020) [READ] | Mode `default` gives full volume but no Apple echo cancelling; the only answer offered was software echo cancelling |
| react-native-webview #2741 (Nov 2022) [READ] | Starting the microphone **pauses** web view media; if the call starts first and the page loads after, it plays |
| HaishinKit 1036 (2021-22) [READ] | A web view starting sound **interrupts** the app's session; fixed with `mixWithOthers` |
| Camera plugin #442 (Oct 2026, iOS 26.6) [READ] | Session left in `playAndRecord` / `videoRecording`: web video stays quieter. **This weakens the 2021 fix** |
| WebKit 236219, 311451 (both open) [READ] | Even inside one web page: with the microphone on, video plays at about half volume, and output can turn mono |
| WebKit 326286 (23 Nov 2026) [READ] | iOS 27.0: any sound crackles on the loudspeaker while an echo-cancelled microphone is open; reporter says 27.2 is clean |

**Is the film removed from what friends hear?** Apple said in 2019 that voice processing takes out any audio coming from the device
[READ, S12]. A Dec 2026 test in iPhone Safari shows a song played by the same browser almost gone from the recording [READ, S13]. One 2026 developer
claims it cancels only what the same unit plays [WEAK]. WebRTC's software canceller only knows WebRTC's own sound
[READ, S14], so with Apple's processing off, **the film leaks to every friend** [GUESS, strong].

**So on the loudspeaker we trade:** Apple processing on = no echo, quieter film; off = loud film, echo. Headphones remove the trade.

### iPhone: configurations to try, in this order
- **A. LiveKit fork, no LiveKit server.** `playAndRecord`, mode `videoChat`, options `mixWithOthers`, `defaultToSpeaker`, `allowBluetoothA2DP`;
  `setDuckingLevel(10)` (Apple's *min*; the number is [GUESS]), `setAdvancedDuckingEnabled(false)`. It comes first because it is the only one whose
  settings address the known fault.
- **B. react-native-webrtc**, same session, set by a small native module of ours. Then again with mode `videoRecording`.
- **C. Voice inside the page that holds the YouTube player.** WebKit then runs one session for both, with *min* lowering, as our site does today.
  Costs: probably dies in the background, half-volume bug 236219, and `security.md` wants that page treated as hostile.

Rules for all [READ, S15 unless marked]: keep `playAndRecord` for the whole call (changing the category switches echo cancelling off); set the
loudspeaker again after the audio engine starts (S16); start voice **before** the video loads or press play again after joining; never let another
sound library deactivate the session. LiveKit itself dropped `mixWithOthers` in calls (echo, an engine race): expect trouble there.
**Push-to-talk does not bring the volume back** if muting leaves the audio unit running [GUESS].

### Android
| Fact | Mark |
|---|---|
| WebRTC plays as *voice communication* and records from the *voice communication* source; it does not set the phone's audio mode | [READ, S9, S1] |
| In `MODE_IN_COMMUNICATION` the system routes **media like the call**, and classic high-quality Bluetooth (A2DP) is removed | [READ, S17] |
| Outside call mode, voice without headphones goes to the **earpiece** | [READ, S17] |
| Result on a Bluetooth headset with its microphone: low quality and mono; depending on the phone the other sound becomes mono too or comes from the phone | [READ, S18] |
| Bluetooth LE Audio keeps high quality with the microphone on (up to 32 kHz) | [READ, S19] |
| **Audio focus:** the web view asks for focus when it plays and **pauses the video on any focus loss**, also when the same app takes focus | [READ source, S20]; behaviour not tested |
| `react-native-incall-manager` asks for exactly such a focus. Jitsi takes focus at call start, before any video, and only notes a later loss | [READ, S20, S21] |
| Volume keys then control *call* volume, not the film | [WEAK, S22] |
| Android's rules only say a phone **should** have echo cancelling; it is not mandatory | [READ, S23] |

**Try first:**
- *Loudspeaker:* `MODE_IN_COMMUNICATION` + `setCommunicationDevice(speaker)` (the current API; the old speaker / SCO calls are deprecated, S19).
- *Any headphones:* `MODE_NORMAL` with the **phone's** microphone, so the film stays stereo [GUESS from S17].
- **Never request audio focus** ourselves. Re-apply the mode when the system resets it (Jitsi does, S21). Draw our own film-volume slider.
- Skip `react-native-incall-manager`; write a small module.

### How others sound
| App | Complaints |
|---|---|
| Rave | Call louder than the film, volume resets after every pause, film dips when someone speaks [WEAK] |
| Hearo | "Barely hear friends", requests for a separate voice slider (Mar, Oct 2026), echo (2021) [READ, store reviews] |
| Discord iOS | Other sound about 50 % lower in a call (Sep 2026); video switches the speaker to the earpiece (Jul 2026) [READ, store reviews] |
| SharePlay | Lowers film volume when anyone speaks, by design [READ, S8]; users complain both ways [WEAK] |

Nobody has solved this fully. **Two sliders (film, friends) and a headphone hint already put us level with the best.**

## 3. Background and locked screen

| Topic | iPhone | Android |
|---|---|---|
| Voice goes on | Background mode `audio` [READ, S24]. The reviewer must be able to find a real use (2.5.4) | Foreground service `microphone`, started **while the app is visible** [READ, S25]; add `mediaPlayback` for listeners (`google-play.md`) |
| Call screen | **CallKit not needed** without VoIP pushes; compulsory with them [READ, S26]. Skip both: we have no incoming calls | Telecom library optional; skip |
| YouTube | Must stop (`youtube.md`). Our voice keeps the app awake, so call `pauseVideo()` ourselves | Same |
| Camera | Off in the background [READ, S27]. Allowed in picture-in-picture / split view only with multitasking access: iPads with Stage Manager, or iOS 18+ apps with the `voip` mode [READ, S28] | Service type `camera` exists; v1: stop the camera |
| Picture-in-picture call | Apple's video-call window (iOS 15+): remote video only, no buttons, no touch [READ, S28]. The library has a view for it | Later |

v1: voice continues, camera and YouTube stop, both return with the app. Do not use `voip` mode just for the camera: it invites review questions [GUESS].

## 4. Mesh limits and server cost

**Load per phone [CALC from our own `cam-quality.ts` levels, voice ≈ 40 kbit/s]**
| Room | Up + down | Per hour |
|---|---|---|
| Voice, 4 people | 0.24 Mbit/s | 0.11 GB |
| Voice, 8 people | 0.56 Mbit/s | 0.25 GB |
| 2 cameras | 1.9 Mbit/s | 0.85 GB |
| 4 cameras (480×360, 15 fps) | 2.6 Mbit/s | 1.2 GB |
| 6 cameras | 3.2 Mbit/s | 1.4 GB |

The film's own data comes on top.
- **Encoding is less heavy than it looks:** three copies at 480×360×15 are 7.8 million pixels/s, less than one 640×480×30 stream [CALC].
- **Codec trap:** on both systems the library encodes **H.264 in hardware, VP8 / VP9 / AV1 in software** [READ, S1, S9]. Browsers usually offer VP8
  first, so phones would encode in software [GUESS]. Put H.264 first with `setCodecPreferences`.
- **Encoder limit:** only "performance class" phones must run 6 hardware sessions at once; ordinary ones have no promised number [READ, S23].
- **Measured battery:** one hour of Zoom / Webex / Meet drained up to 40 % of a low-end phone (Samsung J3, 2,600 mAh); sound only roughly halved it. The
  camera added 50-100 % of one processor core [READ, S29, 2021]. No measurement of a mesh plus a playing film exists that I could find.
- General advice: video mesh for 4-6 people on good hardware [WEAK].

**Limits for phones:** 8 voices (as today), **4 cameras sent and shown**, 2 on a low-end phone or when the system reports heat. An SFU (one server
copies the stream) makes sense above 4 cameras, or when a phone reports `qualityLimitationReason: cpu`. Our code already has that path (`voiceMode: 'sfu'`).

**How often is a relay needed?**
| Evidence | Mark |
|---|---|
| 94 % of measured mobile networks use carrier NAT; in 40 % of them even the most open mapping was the hard "symmetric" kind, 20 % fully open (2016) | [READ, S30; the 94 % from slides, WEAK] |
| IPv6 capable, 22 Dec 2026: Vodafone TR 58 %, Türk Telekom 30 %, Turkcell 16 %, Superonline 14 %, TT Mobil 1.4 % | [READ, S31] |
| Vendor blogs: 10-35 % of mobile connections need a relay | [WEAK] |

No public number exists for Turkish carriers' NAT type; IPv6 helps only when both sides have it. **Plan for 20-40 % between two phones on mobile
data [GUESS]; without TURN those pairs hear nothing.** The 20 % in `costs.md` may be low for an app.

**Prices, Dec 2026 [READ, S32]**
| Service | Free per month | After that | About how many 2-hour evenings with 4 people are free [CALC] |
|---|---|---|---|
| Cloudflare TURN + SFU (shared) | 1,000 GB out | $0.05/GB | voice ≈ 2,300; 4 cameras ≈ 210 |
| Cloudflare RealtimeKit | 10,000 minutes | $0.0005/min voice, $0.002 video | ≈ 20 |
| LiveKit Cloud | 5,000 minutes, 50 GB | $50/month plan | ≈ 10 |

**Cheapest path:** mesh + Cloudflare STUN (free) + Cloudflare TURN only for pairs that fail. Our own notes say this needs a card and has no spending
cap, so the server must cap it: short-lived relay passwords, handed out only after a failed direct try, a monthly counter, voice before camera.

**Local network permission** (corrected 28 Dec 2026, see platforms.md): two phones on one Wi-Fi connect over local addresses, so an iPhone
probably asks for local network access and needs a purpose text (`NSLocalNetworkUsageDescription`), and Android does once we target 37
(`ACCESS_LOCAL_NETWORK`). Refused, the call probably needs the relay. Neither page names WebRTC [GUESS].

## 5. Privacy
- Direct voice shows each friend's IP address to the others. Say it in one plain line at the first "Join voice".
- **"Hide my address" switch:** `iceTransportPolicy: 'relay'` works in the library [READ, S1]. One person choosing it is enough to hide *his* address.
- Cloudflare bills only what it sends to the person using the relay [READ, S32]. Cost for one person in a 4-person room: voice ≈ 54 MB/h, with cameras ≈ 0.6 GB/h
  [CALC]. After the free part that is $0.003 or $0.03 per hour. Offer it for **voice only** in v1.
- Media stays encrypted end to end through a relay (it forwards packets); through an SFU the server could read it. Store forms change if we add an SFU (`google-play.md`).

## 6. Sync on phones
- **What people notice:** 36 people watching together: voice chatters notice from **1 s**, are annoyed at 4 s; the author recommends at most 1 s
  [READ, S33]. Our engine starts correcting at 0.15 s and jumps at 1 s. **No change needed.**
- **But echo is stricter:** if the film leaks through a friend's microphone, even 100 ms is heard as an echo [GUESS]. Echo cancelling matters more than tighter sync.
- **Bluetooth:** AirPods 274 / 178 / 144 ms by generation (2019) [WEAK]; Android reported 200-300 ms for a headset [WEAK, one developer]. Media players shift the picture
  to match (ExoPlayer reads the output delay [READ source, S34]; AVPlayer and YouTube's page [GUESS]), so each person's film stays lip-synced. The remaining offset between
  friends is far below 1 s. **No compensation in v1.** iOS reports `outputLatency` if we ever need it [READ, S34].
- **YouTube start delay in a web view:** no published figure found; measure it (spike 7). Our engine allows 4 s.

## 7. Recommendation for v1
**In:** voice for up to 8; mute; friend and film sliders; "lower the film while someone talks" (off by default, as on the site); headphone hint at first
join on the loudspeaker; voice in the background; relay for failed pairs; hide-my-address.
**Behind a switch:** camera, 4 at most, off by default. **Out:** screen sharing, CallKit, VoIP pushes, picture-in-picture, SFU.
**Push-to-talk:** only if echo cannot be fixed on the loudspeaker. It hides echo, not the quiet film.

**Build:** a thin `rtc` adapter so the library is one import. Expo development build. One small native module of ours: session (iOS); mode, route and service (Android).
Start with configuration A on iPhone. If B comes within 3 dB of A, ship B: it is made to be used without LiveKit.

### Spikes on real devices, most dangerous first
| # | Test | Pass | If it fails |
|---|---|---|---|
| 1 | **iPhone, loudspeaker.** YouTube web view + voice with 2 friends. Configurations A, B, then C. Join before, during and after play | Film at most **6 dB** quieter than without a call (second phone as sound meter, same spot); no pause at join; friend hears no film; no crackle; still true after 5 pause / play and 3 mutes | Next configuration. All fail: headphones or push-to-talk on iPhone |
| 2 | **Android mid-range, loudspeaker**, two brands (one Samsung, one Xiaomi) | Same limits; YouTube never pauses at join or leave; our film slider works | Try `MODE_NORMAL` + media usage; else push-to-talk on that phone |
| 3 | **Two phones on mobile data**, different Turkish carriers, 20 tries, then with TURN | With TURN 20 / 20 connect within 5 s. Write down the direct share | No TURN = no voice on mobile data |
| 4 | **Bluetooth headphones**, both systems, 10 minutes, connect and disconnect mid-call | Film stays stereo and full quality with the phone's microphone; sound returns within 3 s of a change | Say "voice lowers headphone quality" in the app |
| 5 | **Background and lock**, 30 minutes, then an incoming phone call | Voice never drops; YouTube silent within 1 s; voice returns after the phone call | iOS: add CallKit |
| 6 | **4 cameras + film**, 30 minutes, 3-4-year-old mid-range phone and an iPhone | At most 20 % battery; no heat warning; film drops under 1 % of frames; H.264 shown in `getStats()` | 2 cameras, or SFU |
| 7 | **Start delay and sync**: 20 starts and seeks in the web view, measured with a camera filming two phones | 95 % start under 2 s; settled difference under 0.5 s | Schedule starts ahead of time |

Needed: an iPhone on **iOS 27.2 or later**, ideally one more on iOS 26, and a second person.

## What could not be checked
- **No device test.** Every volume, echo and heat statement comes from source code and other people's reports.
- Apple forum threads 24464, 756323, 764453, 774784 and 679274: rate limit or a "security verification" page; not opened.
- Whether system focus rules pause a *web view* in practice (code read, not run), and what Android echo cancellers use as reference.
- Rave's reviews first-hand (not in Apple's US or Turkish listing data); RTINGS latency tables (login).
- The 2011 paper itself (I read the thesis slides on the same test), and whether Cloudflare still needs a card for the free part.

## Sources (all opened 23 Dec 2026 unless marked)
- **S1** github.com/react-native-webrtc/react-native-webrtc: source, releases, issues 1270, 1611, 1736, 1741, 1804, 1832, 1845, 1848, 1861; npm registry
- **S2** npmjs.com/package/@config-plugins/react-native-webrtc
- **S3** github.com/livekit/react-native-webrtc (`src/AudioDeviceModule.ts`, issues 89, 99, 100); github.com/livekit/client-sdk-react-native (README, issue 450)
- **S4** webrtc.googlesource.com `docs/native-code/android`
- **S5** React Native v0.88.0 release notes, 15 Oct 2026; `RCTTurboModuleManager.mm` on 0.89-stable
- **S6** WebKit main: `AudioSessionIOS.mm`, `MediaSessionManagerCocoa.mm`, `RemoteAudioSessionProxyManager.cpp`, `CoreAudioCaptureUnit.cpp`
- **S7** bugs.webkit.org 167788, 205192, 218012, 236219, 311451, 326286
- **S8** developer.apple.com/videos/play/wwdc2023/10235; doc page `voiceProcessingOtherAudioDuckingConfiguration`
- **S9** github.com/jitsi/webrtc M155: `RTCAudioSessionConfiguration.m`, `voice_processing_audio_unit.mm`, `WebRtcAudioTrack.java`, `WebRtcAudioRecord.java`, encoder factories
- **S10** github.com/Fluxlabs-tech/react-native-webrtc-playback README
- **S11** Apple docs: `voiceChat`, `videoChat`, `mixWithOthers`, `playAndRecord`; developer.apple.com/forums/thread/85256
- **S12** developer.apple.com/videos/play/wwdc2019/510
- **S13** github.com/musetric/musetric/issues/1873, 18 Dec 2026
- **S14** jitsi/webrtc M155 `api/audio/audio_processing.h`
- **S15** github.com/livekit/client-sdk-swift `Docs/audio.md`, PRs 889, 1019, 1072; react-native-webview 2741; HaishinKit discussion 1036
- **S16** developer.apple.com/forums/thread/721535
- **S17** android.googlesource.com `services/audiopolicy/enginedefault/src/Engine.cpp` (main), `policy.h`
- **S18** docs.unity.com Vivox "Bluetooth profile comparison"
- **S19** developer.android.com Bluetooth LE Audio: overview, audio-manager
- **S20** chromium `AudioFocusDelegate.java`, `audio_focus_delegate_android.cc`, `media_switches.cc`; AOSP `FocusRequester.java`, `MediaFocusControl.java`; `InCallManagerModule.java`
- **S21** github.com/jitsi/jitsi-meet: `AudioMode.m`, `AudioDeviceHandlerGeneric.java`, issue 13297
- **S22** issues.chromium.org/issues/443255997 (search excerpt)
- **S23** source.android.com Android 16 CDD, 5.4.4 and 5.1/H-1-x
- **S24** Apple "Configuring background execution modes"; App Review Guidelines 2.5.4
- **S25** developer.android.com foreground service types
- **S26** Apple "Responding to VoIP Notifications from PushKit"
- **S27** Apple `videoDeviceNotAvailableInBackground`
- **S28** Apple "Accessing the camera while multitasking on iPad", `isMultitaskingCameraAccessSupported`, "Adopting Picture in Picture for video calls"
- **S29** arxiv.org/abs/2109.13113 (IMC 2021)
- **S30** arxiv.org/abs/1605.05606 (IMC 2016)
- **S31** stats.labs.apnic.net/ipv6/TR
- **S32** developers.cloudflare.com/realtime: sfu/pricing, turn, turn/faq, realtimekit/pricing; livekit.com/pricing.md
- **S33** publications.tno.nl/publication/100916 (Mekuria, thesis slides); abstract of Geerts et al., CHI 2011
- **S34** androidx/media `AudioTrackPositionTracker.java`; Apple `outputLatency`; code.videolan.org vlc-android issue 1487; AirPods figures from search excerpts
- Store reviews: Apple's public review feed for Hearo and Discord; Rave via appsupports.co
