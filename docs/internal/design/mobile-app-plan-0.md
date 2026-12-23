# Moviemigo app, step 0 "Ground": implementation plan

_23 Dec 2026, card APP2. For whoever builds it: task by task, test first, tick the boxes._

**Goal:** an app that starts on a phone, knows its colours, fonts, places and identity, and plays a YouTube video in a player that a hostile page cannot abuse. No room yet.

**Architecture:** `apps/mobile` is an Expo app beside the site, with its own lock file, reading `packages/shared` as source. Everything that decides something (layout, identity, switches, player messages) is plain TypeScript without React and is tested without a phone; native parts are thin.

**Tech stack:** Expo SDK 58 (`expo` 58.1.5, `react-native` 0.88.2, `react` 19.3.0), `react-native-webview` 14.0.1, `expo-router`, `expo-secure-store`, `expo-crypto`, `expo-sqlite` (its key-value store), TypeScript 6, vitest.

**Spec:** `mobile-app-spec.md` (approved by the owner on 23 Dec 2026), §5, §7-§12. Pictures: `mobile-app.md` §9-§10, `mobile-app/screens.html`.

**How it is built:** by Claude in one session, task after task (they share interfaces); at the end one fresh reviewer for the code and one for the safety of the player.

## Global constraints

- Text in the repo is English; the app's words are English and Turkish, English by default, with the same keys.
- Android 8 (API 26) or newer, iOS 16.4 or newer. App id until the owner decides: `com.moviemigo.devclient` (last word is not a real internet ending).
- Exact versions, none younger than 7 days, no install scripts, `npm ci` only. Not added: state library, YouTube wrapper, statistics, `expo-updates`.
- Nothing of ours in front of any part of the player; the player is never under 200 x 200.
- Buttons at least 48, a face in the strip at least 44.
- Never in a log or an error text: a room link, a name, a chat line, the phone's secret.
- The site's address comes only from `site.config.json`.
- Test tools are left out of builds for other people. Production code of the site and the room server does not change in this step.
- Untouched here: `site.config.json`, `apps/server/wrangler.jsonc`, `apps/extension`, `store/`, privacy and terms pages.

## Review focus

1. **The switches file answers with something else** (our site answers unknown addresses with its start page and status 200): the app must go on as before, never say "please update". → Task 5
2. **The key store cannot be read for a moment** (phone just restarted, restored backup): the app must not quietly make a new identity, or the person loses host rights for good. → Task 4
3. **Any window size**: split screen, a foldable opened in the middle of a video, 200 % text on a small phone. → Task 3
4. **YouTube does not load** (no network, blocked): the player says so within 15 s instead of staying black. → Task 6
5. **The phone restarts the web view's process** (low memory): the player reports "failed" and can be started again; the app does not close. → Task 6

---

### Task 1: The app does not touch the site's release

**Files:** modify `package.json`, `package-lock.json` (only the root's `workspaces`), `scripts/ci-changes.mjs`, `scripts/ci-changes.test.mjs`, `scripts/ci-workflow.test.mjs`, `.github/workflows/test.yml`.

**Produces:** outputs `mobile` (checks of the app) and `apk` (native build) of the `changes` job.

- [x] Failing tests in `ci-changes.test.mjs`:
  ```js
  assert.deepEqual(decide(['apps/mobile/src/ui/theme.ts']), { code: false, web: false, mobile: true, apk: true });
  assert.deepEqual(decide(['apps/mobile/README.md']), { code: false, web: false, mobile: false, apk: false });
  assert.deepEqual(decide(['packages/shared/src/x.ts']), { code: true, web: true, mobile: true, apk: false });
  assert.deepEqual(decide(['site.config.json']), { code: true, web: true, mobile: true, apk: false });
  assert.deepEqual(decide(['.github/workflows/test.yml']), { code: true, web: true, mobile: true, apk: true });
  assert.equal(codeTreeKey(tree), codeTreeKey(treeWithAChangedFileInAppsMobile)); // the site's fingerprint ignores the app
  ```
- [x] `isCode` is false for `apps/mobile/`; new `isMobile(file)`, `isApk(file)`; `decide` returns the four values; both new ones are printed and written to `GITHUB_OUTPUT`; no usable base = all true.
- [x] `workspaces`: `packages/*`, `apps/web`, `apps/server`, `apps/extension`. `npm ci && npm run typecheck && npm test` still pass at the root.
- [x] `test.yml`: job `mobile` (`if: mobile == 'true'`): `npm ci`, typecheck, tests, text check, name and address checks, JavaScript bundle; job `mobile-apk` (`if: apk == 'true'`): prebuild and `assembleRelease` for `x86_64`, Gradle cached, the finished file checked (Task 7). Both in the `needs` of `test`; if `mobile` is true, a skipped `mobile` job fails `test`. `ci-workflow.test.mjs` pins all of this, and that neither job sees a secret.

### Task 2: An app that starts

**Files:** create in `apps/mobile`: `package.json`, `package-lock.json`, `.npmrc`, `tsconfig.json`, `metro.config.js`, `app.config.ts`, `scripts/android.mjs`, `scripts/icons.mjs`, `plugins/with-no-backup.js`, `src/app/_layout.tsx`, `src/app/index.tsx`, `src/app/+native-intent.ts`, `src/ui/theme.ts`, `src/texts/en.ts`, `src/texts/tr.ts`, `src/texts/index.ts`, `assets/fonts/*` (Bricolage Grotesque 800; Figtree 400, 600, 700; their licence), `assets/icon*.png`, `README.md`. Tests beside the files as `*.test.ts`.

**Produces:** `theme` (`color`, `font`, `space`), `t(key, values?)`, `setLanguage('en' | 'tr')`, `type TextKey`.

- [x] `.npmrc`: `min-release-age=7`, `ignore-scripts=true`, `save-exact=true`. `@swm/shared` is a `file:` link; Metro watches `packages/shared`.
- [x] Failing tests: both languages have the same keys and the same `{placeholders}`; every text colour on its ground reaches 4.5:1; every font file holds `ĞğŞşİı`; `redirectSystemPath` answers `/` for every address, also for one with a room in it (a scheme may open the first screen, never a room).
- [x] Colours as in `screens.html` (`top` #22174f, `night` #08061a, `raise` #2a1f59, `line` #7467a8, `cream` #fff3d6, `gold` #ffc65a, `amber` #ff9b45, `ink` #140d33, `soft` #c3b9e4).
- [x] First screen: ground, the light with the triangle, the name, one sentence. In a development build a line "Diagnostics".
- [x] Backups off for cloud, phone-to-phone and cross-platform transfer. Checked in the finished manifest, not in the source.
- [x] `scripts/android.mjs <gradle task>` builds on Windows through a short drive letter (path limit) and plainly on Linux; it only removes the drive letter it made.
- [x] Runs on the emulator `seatlit_a16`; screenshot in `.shots/`.

### Task 3: One function decides every place

**Files:** create `src/layout/room-layout.ts`, `src/layout/room-layout.test.ts`.

**Produces:**
```ts
type View = 'room' | 'short' | 'short-chat';
interface LayoutInput { width: number; height: number; insets: { top: number; right: number; bottom: number; left: number };
  keyboard: number; textScale: number; people: number; view: View }
interface Rect { x: number; y: number; w: number; h: number }
interface RoomLayout { kind: 'phone' | 'phone-side' | 'tablet-wide' | 'tablet-tall'; faces: 'big' | 'small' | 'strip' | 'column' | 'none';
  faceSize: number; button: number; video: Rect; top: Rect | null; faceArea: Rect | null; tools: Rect | null;
  strip: Rect | null; chat: Rect | null; composer: Rect | null }
function roomLayout(input: LayoutInput): RoomLayout
```
- [x] Failing tests, drawn sizes: 390 x 844 room → video `{0, 102, 390, 219}` (status bar 54), big faces up to 3 people, small from 4, small while typing, top bar gone while typing; 390 x 844 Short → video 390 wide, strip 52 high below it; 375 x 667 Short → video 327 wide; 1180 x 820 → video `{20, 68, 800, 450}`, chat 320 wide; 820 x 1180 → video 820 wide, chat below on the right; height under 480 → only the video.
- [x] Failing test over a table (widths 320-1400, heights 480-1400 in steps of 20, each view, keyboard closed / open, text 1 / 1.3 / 2, people 1 / 3 / 8, insets none / phone): every rectangle inside the window, none touches the video, no two touch each other, video ≥ 200 x 200, `button` ≥ 48, `faceSize` ≥ 44, message field above the keyboard.
- [x] Write the function. Under 600 wide = phone, from 600 = tablet, under 480 high = lying phone. No device names.

### Task 4: The phone's own identity

**Files:** create `src/core/identity.ts`, `src/core/identity.test.ts`, `src/core/stores.ts` (the two real stores).

**Produces:**
```ts
interface SecretStore { get(): Promise<string | null>; set(value: string): Promise<void>; remove(): Promise<void> }
interface PlainStore { get(key: string): string | null; set(key: string, value: string): void; clear(): void }
interface Identity { roomClientId(roomId: string): string; lasting: boolean }
function loadIdentity(secret: SecretStore, plain: PlainStore, random: (n: number) => Uint8Array): Promise<Identity>
function forgetPhone(secret: SecretStore, plain: PlainStore): Promise<void>
```
- [x] Failing tests: the id is `base64url(HMAC-SHA256(secret, 'room:' + roomId))` cut to 32 (expected value computed with Node's own `crypto`), matches `CLIENT_ID` of `packages/shared`, differs between rooms, is the same after a restart; first start after an install throws away an old iPhone key; a key store that throws → works for this run with `lasting: false` and **writes nothing**; a key that is not 32 bytes counts as none; two calls at the same moment make one secret; `forgetPhone` empties both.
- [x] Write it with `sha256` and `base64url` of `packages/shared/src/sha256.ts`.

### Task 5: Oldest version and off switches

**Files:** create `apps/web/public/app-config.json`, `src/core/app-config.ts`, `src/core/app-config.test.ts`.

A plain file on the site, not code on the server: it costs nothing and cannot fail with the room server. `{ "min": { "android": 0, "ios": 0 }, "off": [] }` (one `min` per system since the review).

**Produces:**
```ts
type Part = 'voice' | 'cameras' | 'shorts' | 'search';
interface AppConfig { min: number; off: readonly Part[] }
function parseAppConfig(text: string): AppConfig | null
function loadAppConfig(fetchText: () => Promise<string>, plain: PlainStore): Promise<AppConfig>
function mustUpdate(config: AppConfig, build: number): boolean
```
- [x] Failing tests: the file in the repo parses; the site's start page, an empty text, 5 KB of text, a negative, broken or missing `min` → `null`; unknown parts are left out; no answer → the last good one, else "nothing off"; answers after 5 s are too late for this start but are kept for the next; `mustUpdate` is `build < min`.

### Task 6: The player's page and its messages

**Files:** create `src/player/page.ts`, `src/player/messages.ts`, `src/player/addresses.ts`, `src/player/youtube-view.tsx`, tests for the first three.

**Produces:**
```ts
function playerPage(options: { videoId: string; start: number; key: string; appId: string }): string
type PlayerMessage = { t: 'ready' } | { t: 'state'; state: -1 | 0 | 1 | 2 | 3 | 5; time: number; duration: number; rate: number; at: number }
  | { t: 'error'; code: number } | { t: 'blocked' };
function createMessageGate(options: { key: string; origin: string; now: () => number }): { read(data: unknown, from: unknown): PlayerMessage | null; refused: number }
function addressAnswer(url: string, topFrame: boolean, appId: string): 'load' | 'refuse'
function outsideAddress(url: string): string | null  // what may open in the browser or YouTube's app
interface YouTubeViewHandle { play(): void; pause(): void; seek(seconds: number): void; load(videoId: string, start: number): void }
```
- [x] Failing tests, messages: wrong key, other sender (`https://www.youtube.com`, `https://com.moviemigo.devclient.evil.example`), not text, over 1,000 characters, broken JSON, unknown kind, extra fields, `NaN` / negative / over 24 h times, unknown state, more than 40 in a second → `null` and counted.
- [x] Failing tests, addresses: only our own start page on top; in frames only `https://www.youtube-nocookie.com/embed/…` and `https://www.youtube.com/embed/…`; `www.youtube.com.evil.example`, `www.youtube.com@evil.example`, `http:`, `intent:`, `file:`, `javascript:` → `refuse`. Outside: only `https:` on YouTube's own hosts.
- [x] Failing tests, page: a video id that is not 11 allowed characters throws; the page has a content policy that allows scripts only from `https://www.youtube.com` and our own block, and frames only from YouTube; the key is nowhere but in our own script.
- [x] The view: settings of `../research/mobile-app/security.md` §3; no answer within 15 s, a load error or a dead web process → `onFailed`; a new key for every load; commands only with checked numbers and ids. It is the only file that imports `react-native-webview` (a test looks).

### Task 7: A hostile page gets nothing

**Files:** create `plugins/with-safe-webview.js`, `src/dev/hostile-page.ts`, `src/app/dev.tsx`, `scripts/check-apk.mjs`.

- [x] A development build with microphone and camera already allowed opens a page that tries: microphone, camera, place, messages with a wrong key, a flood, moving the whole view to another address, a new window, `intent:` and `tel:` links, reading a file. **First without the patch: the microphone must be reachable** (proves that the test sees it).
- [x] The patch: `onPermissionRequest` of the web view always denies. The plugin stops the build if the library's text is not the one it knows.
- [x] Same page again: everything refused, no other app opened, no message accepted. Result written into the pull request.
- [x] A real video plays, pauses, seeks in the same view.
- [x] `check-apk.mjs` reads the finished release file: no microphone, camera or other permission than `INTERNET`, `ACCESS_NETWORK_STATE` and those Expo needs (listed by name); no backup; no plain HTTP; not debuggable; no word of `src/dev`; nothing that looks like a key; size written down.

### Task 8: Notes and hand-over

**Files:** create `docs/internal/architecture/mobile.md`; modify `CARDS.md`, `STATUS.md`; create `docs/internal/inbox/2026-12-23-mobile-ground.md`.

- [x] How the parts work, how to build and test, what the next step starts from.
- [x] The two lines for `CLAUDE.md` that only the Planner may write (diagnostics page instead of a Test Lab hook; `apps/mobile` in the map).
- [x] Two fresh reviewers (code; safety of the player), findings fixed or answered in the pull request.

## Order and pull requests

One pull request with a commit per group of tasks (planned were three; the parts were ready at the same time, and every merge that touches the site's files releases the site once). The iPhone part is written and bundled but not compiled: that needs the owner's Mac, first at step 1.
