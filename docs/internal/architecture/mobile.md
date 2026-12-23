# The phone and tablet app (`apps/mobile`)

What is built, how it works, how to build and test it. Why it looks and behaves this way: `../design/mobile-app-spec.md`
(approved 23 Dec 2026), the pictures `../design/mobile-app/`, the research `../research/mobile-app.md`.
State: step 0 "Ground" (card APP2). It has no room yet; Android is built and tried on an emulator, the iPhone part is
written and bundled but **never compiled** (needs a Mac).

## Where things are
| Part | File | Notes |
|---|---|---|
| Screens | `src/app/` | `index.tsx` first screen; `dev.tsx` diagnostics; `+native-intent.ts`: an address that opens the app always leads to the first screen, never into a room |
| Look | `src/ui/theme.ts` | The only place for colours, fonts, sizes; `theme.test.ts` holds text to 4.5:1 |
| Texts | `src/texts/` | `en.ts` (keys), `tr.ts`; the test compares keys and `{placeholders}` |
| Places | `src/layout/room-layout.ts` | One function gives every rectangle of a room for any window; the test runs it over thousands of windows: nothing touches the video, the player is never under 200 × 200. Typing in a low window: first faces and buttons go, then `apart` says that the message field opens on a page of its own. Smallest window looked at: 260 × 320 |
| Identity | `src/core/identity.ts` | One secret in the phone's key store; per room `HMAC-SHA256(secret, "room:" + id)`, first 32 characters = the room's `cid` (`../research/mobile-app/login-backend.md` §4a). One answer for as long as the app runs. A key store that cannot be read gives an identity for now and writes nothing; after five such starts in a row a new lasting one |
| Off switches | `src/core/app-config.ts` | Reads `/app-config.json` of the site: `min` = oldest build that may be used, one for `android` and one for `ios` (CI refuses a number above `app.config.ts`), `off` = parts switched off. No answer or a strange one = the last good one |
| Player | `src/player/` | `page.ts` our page around YouTube's player; `messages.ts` what it may tell the app; `addresses.ts` where it may go; `youtube-view.tsx` the only file that opens web pages |
| Phone's own storage | `src/core/phone-stores.ts` | Behind the small interfaces of `stores.ts`, so the logic is tested without a phone |

## The player's walls
The web view is treated as a stranger, because adverts and redirects run in it.
1. The page is ours, inside the app, with a content policy: scripts only ours and YouTube's, frames only YouTube's player.
2. A message counts only from our page's address, with the random key of this page, with sensible values, at most 40 a second (strangers do not count into the 40). A state names its video, so the time of the video before is not taken for the new one's.
3. `plugins/safe-webview.js` changes the library's code before each build. Android: microphone, camera, place, file picker,
   downloads and dialogs always refused; the whole view cannot move; frames cannot reach the app; a new window needs a tap,
   hands over one address and is thrown away. iPhone: dialogs, and messages from frames. The library's version and each
   changed method's fingerprint are fixed: **a new version of `react-native-webview` stops the build** until somebody has
   read its code. Each wall leaves its own word in the finished file, and `check-apk.mjs` looks for every one.
4. A page that takes the view's place anyway (a form can) is closed and the player says "YouTube did not open".
5. Links open in the phone's browser, only after a tap, only ordinary `https` addresses, one every 1.5 seconds at most.

Proof: the hostile page (`src/dev/hostile-page.ts`) in a development build, results in the pull request of card APP2.

## Build and test
```bash
cd apps/mobile && npm ci                      # its own packages and lock file, not part of the site's workspaces
npm test && npm run typecheck && npm run bundle
node scripts/android.mjs release --abi x86_64 # .bundle/moviemigo-release-x86_64.apk; phones need arm64-v8a
node scripts/check-apk.mjs .bundle/moviemigo-release-x86_64.apk
node scripts/android.mjs dev --abi x86_64     # with the diagnostics page; check-apk.mjs … --dev
```
- Needs Java 17 and the Android SDK. `android/` is made new by every build and never edited; what must change goes into
  `app.config.ts` or `plugins/`. On Windows the build runs on a free drive letter and shortens C++ names (260 character limit).
- `npm ci` before building after `plugins/safe-webview.js` was changed.
- Packages: exact versions, at least a week old, no install scripts (`.npmrc`).
- The build is signed with the public debug key: good for trying, **not for giving to anybody**. The real key comes with
  step 2 (first file for friends) and never enters the repository.
- CI: job `mobile` (types, tests, name and address checks, both bundles) and, when the app itself changed, `mobile-apk`
  (builds and looks into the finished file). A change only in `apps/mobile` neither tests nor releases the site.

## Diagnostics instead of Test Lab
A development build (`APP_VARIANT=development`) has a "Diagnostics" line on the first screen: the player with its messages,
the hostile page, both languages. Every other build does not contain it (`metro.config.js`); `check-apk.mjs` looks.

## Not decided or not done
- **Before the first iPhone build:** the iPhone part of `safe-webview.js` has never been compiled. Still without a wall there:
  the file picker (`runOpenPanelWith`, only from iOS 18.4) and the place (never give that build a location text). To try:
  the hostile page as a whole, a "click" made by a script (`a.click()`), whether YouTube accepts our address (error 153).
- **Before rooms are saved (step 1):** the app's own store must be left out of iPhone backups (`Documents/SQLite`); Android does it.
- **Before voice keeps the app awake (step 3):** pause the player ourselves when the app goes to the background
  (spec §6.2). Today the system does it: 0 sounds six seconds after leaving, measured on the emulator.
- The first screen is only its light and words. Half a screen with text at 200 % is tight; step 1 builds the real one.
- `com.moviemigo.devclient` is a stand-in; the owner picks the final app id before the first public file (spec §14). Then change it in
  `app.config.ts`, `scripts/check-apk.mjs` and `src/app/dev.tsx`. The last word must not be a real internet ending.
- Links from the web into a room (step 1), the update screen that uses `mustUpdate` (step 1), rooms, voice, Shorts, cameras.
