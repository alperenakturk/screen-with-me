# Device test of card APP1: results (started 23 Dec 2026)

The throwaway test app of `../mobile-app.md` §12, step 2. Pass limits: `voice-camera.md` §7. The app's code is not in this repo and none of it may be kept.

**State: no real phone has been tested yet.** The owner connects the phones later (asked on 23 Dec 2026). What is below ran on an Android 16 emulator on a
computer; an emulator can show that code works, never how loud, hot or smooth a phone is.

## Pass / fail list

| # | Question | Result | Phone, system, date | Measured |
|---|---|---|---|---|
| 1 | Android, loudspeaker: does YouTube keep its volume and quality during a call? | **Not tested yet** | - | - |
| 2 | Android: voice with a person on the website, screen locked for 15 minutes | **Not tested on a phone yet**; emulator: **pass**, 16 minutes | - | see below |
| 3 | Shorts at full width, strip of 96 under it, swipes from the strip, "previous" button, smooth on a cheap phone? | **Not tested on a phone yet**; emulator: works, smoothness unknown | - | see below |
| 4 | Up to 4 cameras for 20 minutes with a film: heat, battery, dropped frames | **Not tested yet**; the emulator is too slow to say anything | - | - |
| 5 | Two phones on mobile data: how often does the direct connection fail? | **Not tested yet** | - | - |
| 6 | iPhone, built on the owner's Mac with a free Apple account: item 1 first, then 2-4 | **Not tested yet**; the iPhone part has never been compiled | - | - |

**Stack position: unchanged and not yet confirmed.** React Native + Expo SDK 58 stays the choice; Flutter only if background voice fails on a real phone with
both voice libraries. Nothing seen so far speaks against it.

## What the emulator showed (Android 16, API 36, 23 Dec 2026) [TEST]

App: Expo 58.1.5, React Native 0.88.2, release build, joined to a room on the live site; the friends were real Chrome windows on the website with a test sound as
microphone and a test picture as camera.

- **Voice between the app and the website works with our unchanged code.** `voice-p2p.ts`, `connection.ts`, `clock.ts` and `protocol.ts` ran as they are. About 50
  packets a second each way, none lost, with **both** libraries: `react-native-webrtc` 155.0.2 and `@livekit/react-native-webrtc` 150.2.0. The two can sit in
  one app, so a phone can compare them without a new install. The build shrunk with R8 connected too.
- **One camera each way works.** The app sent and received; the picture was VP8 in both directions and the app encoded it in software, as `voice-camera.md` feared.
  H.264 has to be asked for; that was not tried.
- **Four cameras and a film:** the emulator fell far behind. This says nothing about phones.
- **Locked screen, 16 minutes: pass on the emulator.** Battery faked as unplugged, screen off all the time, Android's deep sleep forced after about 6 minutes and kept to the
  end. All 96 readings on each side said "connected"; about 50 packets a second both ways, 0 lost; JavaScript timers kept their pace; the friend's side filled at most 4 %
  of the sound in any 10 s, usually none. Real phones add what an emulator does not have: the maker's own battery saver and a real radio.
- **What kept it alive:** a foreground service of the types microphone + media playback that also runs a React Native background task which never ends. Without such a
  task React Native stops JavaScript timers in the background (read in the code, not tried here).
- **YouTube** played at 1280 × 720 in the web view. The app pauses it itself when the screen goes off; the camera is turned off there too.
- **Shorts:** player 411 × 742 above the strip, nothing over it, started with sound without a tap. Thumb-sized swipes from the strip: up 3 of 4, down 2 of 2; the
  "previous" button worked. The next Short started 2.6-4.9 s after the swipe while the computer was also building. Short swipes of 30 did nothing at first, so the trigger was
  made lighter (16 instead of 24): then 8 of 9 swipes from the strip turned the page, seven of the nine only 30 long; the miss was a slow one of 0.4 s.

## What the real app will need (found while building; nothing in the shared code or the server was changed)

| Finding | What to do |
|---|---|
| `DOMException` does not exist in React Native; our voice code expects it | A two-line stand-in in the app |
| On the first call right after the app starts, address gathering "completes" with **zero** addresses, then the addresses arrive and the call connects. `ice-watch.ts` reads the zero as "this network blocks calls" and would show a wrong warning. Probably the library's network list is still empty at that moment [GUESS] | In the app's adapter: wait for the network list, or ignore an empty first round. Touching `packages/shared` only if that fails, after asking the owner |
| Android's echo and loudspeaker settings must be chosen before the voice library is first used; changing them needs an app restart | Choose once at start-up |
| `RTCView` (camera picture) gets height 0 when sized by percent or `aspectRatio` on the new architecture | Give it a fixed width and height |
| First release build 12 minutes, later ones 1-3 minutes on the owner's computer | Fine for daily work |

## How each remaining test will run

1. **Volume:** the same 10 s of a film before the call, during it (friend silent, friend talking) and after it, recorded with the computer's microphone at one spot
   (the owner is asked before anything is recorded) and on the friend's side, which shows whether the film leaks back. If it fails: other echo settings, then the
   other library, before calling it failed.
2. **Lock:** 15 minutes, screen off, on battery; packets both ways and JavaScript timers every 10 s; deep sleep forced after 6 minutes.
3. **Shorts:** swipes by the owner's hand on the cheapest phone at hand; dropped frames read from the player.
4. **Cameras:** 20 minutes, wireless debugging, not on the charger; battery, temperature, system heat level, film's dropped frames.
5. **Mobile data:** what kind of address each network gives, then repeated calls between two phones; direct share written down.
6. **iPhone:** the owner signs in to Xcode himself; the build stops after 7 days. If the free account does not allow background sound, that is the result.
