# Security review 7: night pass over the tab-model extensions (ALT1 / ALT2 / ALT3) and everything since review 6

> Date: 27 Nov 2026 (night pass) · Code reviewed: `main` at `1183525` (after #757 ALT1 and #758 ALT2), diffed against
> review 6's base `3b4ecd7` (25 Nov 2026): 74 commits. Plus open PR #759 (ALT3, `claude/alt3-film-tab-polish`) as it
> stood at 00:30 UTC. Role: 🛡️ Security (read-only). Method: a read of the diff with the §7 invariants of `CLAUDE.md` as
> the checklist (message origins and validation, server copying of client messages, rate limits, `readCapped`, alarms,
> `cleanText`, no `innerHTML` for outside data, nothing identifying sent to clients, extension permissions and
> web-accessible resources), and a **local** Chromium run of the built extension (`apps/extension/dist`, `--dev`
> build, a plain local HTTP page on port 8099) to check the R6-3 fix. Nothing was run against live or any third party;
> no piracy sites were opened. Findings are not fixed here; the Planner turns the ones it wants into cards (§5).

## Summary

**No high or medium finding.** The new tab-model code is careful about where messages come from: every hop of the
Alt voice mirror (overlay site → `shell.html` → background → room tab's bridge → room page) checks its sender, and
the store build (`__ALT__ = ''`) carries none of the Alt paths.

| # | Finding | Severity | Area | Lane |
|---|---------|----------|------|------|
| R7-1 | R6-1's fix leaves a gap: a **scripted** redirect that fires before the film page reaches `status: complete` is still "arriving" and is followed silently (a page can hold `complete` back with one slow resource) | Low | `apps/extension/src/background.ts` | B |
| R7-2 | A film page can hide the overlay iframe (it lives in the page's own DOM) and lure clicks onto the overlay's buttons (Join voice, camera, ✅ / ▶). With ALT2 a hidden click can also turn on voice in the *other*, background room tab | Low (pre-existing; ALT2 widens it) | `content.ts` shell iframe, site voice / camera buttons | B |
| R7-3 | Alt 1 / Alt 2 builds are offered on the live `extension.html` as unpacked downloads while marked "experimental, not for the store"; two of them installed at once (or with the normal one) both answer `go` | Info | `apps/web/public/extension.html`, `apps/extension/package.json` | B |
| R7-4 | Small Alt leftovers: the room tab's `autoDiscardable: false` is never set back; the room name (`name` / `shell.room`) is sent and kept in `chrome.storage.session` but nothing reads it since ALT2 | Nit | `background.ts`, `site-bridge.ts` | B |
| R6-2 | (still open) `reference.md` → Security does not yet say that `connect-src https:` on `/r/*` is no exfiltration barrier | Low (docs) | `docs/internal/architecture/reference.md` | A |
| R6-4 | (still open) privacy retention table still misses the Vimeo search cache (24 h) and the radio search cache (1 h), EN + TR | Nit (KVKK / GDPR accuracy) | `privacy.html` | A |

**Review 6's findings on `main`:** R6-1 fixed in part (R7-1 is what is left), **R6-3 fixed and checked in a real
Chromium** (§2), R6-2 and R6-4 still open (above), R6-5 and R6-6 were info only. NX5's removal of "Watch in a window"
also removed the server's `hand` state (browser keys); old rooms delete the stored key when they next wake, and every
room's storage is wiped by its alarm within 24 h (30 days saved), so the new privacy line "ticks kept before are
deleted" holds.

## 1. What was checked and found sound

**The Alt bridge (ALT1, `site-bridge.ts` ⇄ `background.ts`, port `swm-bridge`).**
- The background accepts the port only in an Alt build, only from our site's origin (`isSiteOrigin(sender.origin)`)
  and only from the top frame (`frameId === 0`). Our site inside the overlay (a sub-frame) and our site framed by
  anyone else are refused. The normal build disconnects it at once (`!ALT`).
- The bridge forwards only typed messages: `film-show` / `film-close` / `room-show` act on that room tab's own film
  tab (`shellOfRoom(roomTab)`), never on a tab id the page names. `embed` requests are filtered by type in the
  bridge and ignored by the background (the film window's overlay plays the film).
- `site-go` in Alt builds keeps the old checks (site origin, top frame, `ROOM_ID_PATTERN`, `http(s)` only, never our
  own origin); the room name is cut to 60 characters. `chrome.tabs.create({ openerTabId })` does not give the film
  page a `window.opener` to the room.
- No new permission: Alt manifests ask for the same `storage`, `offscreen`, `scripting` and `<all_urls>` as the store
  build (`chrome.windows` / `chrome.tabs.create` need none).

**The voice mirror (ALT2).**
- Overlay site → `shell.html`: `shell.ts` takes only messages whose `source` is its own iframe and whose origin is
  `SITE_ORIGIN`; `room-show` / `voice-cmd` pass only in an Alt build and `voice-cmd` only for the six known commands
  (`ALT_VOICE_COMMANDS`).
- `shell.html` → background: the shell port is checked by `isShellPage` (our own `shell.html`; with
  `use_dynamic_url` the path is compared, which is safe because `onConnect` only ever sees this extension's own
  contexts and content scripts never run in `chrome-extension://` pages), and `handleShell` drops a message from any
  port that is not the shell's current one.
- Background → room tab → room page: the bridge posts with `location.origin`; the room page's `onExtensionMessage`
  takes bridge messages only when `event.source === window` and the origin is ours, so a YouTube / Twitch / any other
  iframe in the room page cannot post a fake `voice-cmd`. The room page re-checks the command list.
- The voice state that goes the other way is six booleans, rebuilt by `cleanAltVoice` at every hop; nothing about
  other people (no member ids, no `cid`) goes to the film window.
- A remote `join` never asks for the microphone itself: it joins only when `navigator.permissions` already says
  `granted`, and otherwise brings the room tab up and shows its own join (with the usual check). The overlay in the
  film window opens no microphone or voice link of its own (`mirrored` client).

**Shared browser id between the room tab and the film window.** Unchanged mechanism: the overlay's site gets its
settings (the browser id among them) from the extension's own `chrome.storage.local` through `store-hello`, which
`shell.ts` answers only to its own iframe. A film page can't reach `chrome.storage` or the shell's listener. On the
server the two sockets are one person (`personSockets`), as with two tabs before; nothing new is sent.

**ALT3 (PR #759, read at 00:30 UTC).** The room now asks before the extension opens the film's window / tab (the
§7 "never redirects anyone without asking" rule); "Don't ask again" is a local per-room key `altNoAsk:<room>`
(device only, like the other per-room settings). `first-steps.ts` builds its dialog with `el()` and translated texts,
no outside data. The Alt film layer drops games. Nothing to report; the session was still changing the voice bridge
then, so the final diff should get a short look when it merges.

**Server.** The only server change since review 6 is NX5's removal of the `hand` state (`apps/server/src/room.ts`,
−36 lines): a `hand` message from an old tab is still parsed by `parseClientMessage` and now dropped without storing
anything. No new client message, no new fetch / body read (no `readCapped` question), no new timer or alarm, no change
to voice / TURN signalling (`packages/shared/src/protocol.ts` and `voice.ts` unchanged).

**Web.** No new `innerHTML` with outside data in the 29 changed web files (the only `innerHTML` near the diff are the
Window Garden's fixed SVG art). The new "Open the site" link (`#external-open`) takes only `http(s)` addresses
(`/^https?:/`, else `#`) and has `target="_blank" rel="noopener noreferrer"`. `source-pick.ts` (search box source
picker), `stage.ts`, `cam-float.ts` and `recap-photo-draw.ts` write text with `textContent` / canvas only.

## 2. R6-3 checked in a real Chromium (local)

`node build.mjs --dev`, loaded unpacked in the pre-installed Chromium 158 (new headless), a plain page on
`http://localhost:8099/` (scratch script, not committed):

| Probe from the page | Result |
|---|---|
| `<script src="chrome-extension://<static id>/shell.js">` | `error` (blocked) |
| `<script src="chrome-extension://<dynamic id>/shell.js">` (id from `chrome.runtime.getURL`, unknown to a page) | `loaded` (control: the probe method works) |
| `fetch('chrome-extension://<static id>/shell.html')` | blocked |
| `Element.prototype.requestFullscreen.toString()` on a page with no room | `[native code]` (the guard is no longer injected) |
| `data-swm-*` attributes on a third-party page | none |

So a site outside a room can no longer tell that Seatlit is installed by probing the web-accessible files, and the
fullscreen guard is gone from pages without a room. (An `<iframe>` `load` event fires even for blocked extension
pages, so it is not a usable probe either.)

## 3. Findings in detail

### R7-1 · A scripted redirect before `complete` is still followed (Low)
`background.ts` `tabs.onUpdated`, card STORE3 / SEC6-1: while `arriving && !shell.loadedAt` and no click since
`sendTo()`, every `http(s)` URL change is taken as "the film site moved": `shell.site` switches and the overlay
follows. `loadedAt` is set only at the tab's first `status: 'complete'` on the landed page. A film page that redirects
from a script in its `<head>`, or after a timer while one slow image / iframe still holds the tab in `loading`, is
therefore still followed silently, and the "This page took you to another site · Back to the film" note never shows.
- Repro (from the code; not run tonight): a film-server page with `<img src="/slow?ms=8000">` and
  `setTimeout(() => location = 'http://127.0.0.1:8100/ad', 2000)`; go to it from a room → the overlay re-attaches on
  `127.0.0.1:8100` and the room shows it as the film page (no strayed note).
- Impact: low, the same as R6-1 (no data leaves; the person sees an ad site inside the room instead of a warning).
- **Fix:** follow a cross-site hop only while nothing has **committed** yet since `sendTo()` (`shell.landed ===
  null`). An HTTP 30x (a film site that really moved) never commits the old page, so its first `info.url` is already
  the new site; a script or meta-refresh redirect always comes after a commit. After the first commit, a cross-site
  hop without a click is `strayed` (its note still has "Back to the film"). Keep `loadedAt` as the end of the window.
  Harness case: the slow-resource page above → strayed note; a 301 to another port → followed.

### R7-2 · The film page can hide the overlay and take its clicks (Low, pre-existing, wider with ALT2)
`content.ts` puts the `shell.html` iframe into the film page's own DOM with inline `!important` styles. The film page's
scripts can still change that element (`style.setProperty('opacity', '0', 'important')`, a `clip-path`, or move it)
and draw their own decoy under it, so a person's click lands on a button of the invisible overlay: Join voice, the
camera, the rail's ▶ / ⏸ for the room. The site inside the iframe can't see this today. The film site's operator only
hears the voice if they are in the room, so the harm is limited to sending the person's microphone / camera to the
room without them knowing, or playback commands to the room. ALT2 adds one case: in the Alt builds a hidden click on
the overlay's Join voice joins voice in the **room tab** (when the microphone is already allowed), a background tab
the person isn't looking at (Chrome's recording dot shows on that tab's strip, not in the film window).
- **Fix (pick one or both):**
  1. `content.ts`: a `MutationObserver` on the shell iframe's `style` / `class` / position that puts the styles back
     and re-appends the iframe as the last child of `<html>` if moved (cheap, closes the opacity / clip trick).
  2. In the site, for the shell only: wrap Join voice, camera on and the Alt `voice-cmd` join in an
     IntersectionObserver v2 check (`trackVisibility: true, delay: 100`): a click while the button is not
     `isVisible` is ignored with a hint. Chromium-only API, which is where the extension runs.
- Test Lab hook: `ext.shellGuard` (lab command that sets the shell iframe's opacity to 0 from the film page side and
  reports whether it came back / whether a Join voice click was refused).

### R7-3 · Experimental Alt builds on the live download page (Info)
`npm run build` (`apps/extension/package.json`) builds both Alt extensions on every deploy and `extension.html`
(EN l. 255 / 265, TR l. 400 / 410) links their zips (`/seatlit-alt-window.zip`, `/seatlit-alt-tab.zip`). They are
unreviewed by the Web Store, ask for `<all_urls>` like the normal one, and the store listing / privacy policy don't
mention them. If a person installs one beside the normal (or the store) extension, both site bridges answer the
room's `go` (two film tabs / an overlay and a window) and the last one wins `data-swm-kind`. No data issue (same code
paths and storage as the normal build), but keep them clearly off the store path: either take the links off the
public page once the owner's tests are done (testers can get the zip from the Planner), or show them only to people
who opened the page with a test flag; and have the Alt background refuse to run its bridge when another Seatlit
extension is detected (`data-swm-extension` already present on the page before its own bridge writes it).

### R7-4 · Alt leftovers (Nit)
- `altGo` sets the room tab's `autoDiscardable: false` so Memory Saver keeps it alive; nothing sets it back when the
  film window / tab closes or the room tab leaves the room. Set it back in `endShell` when `roomTab` has no other
  film tab.
- `SiteGoMessage.name` → `shell.room` is persisted to `chrome.storage.session` and restored, but nothing reads it since
  ALT2 replaced the film tab's bar with the overlay. Drop it (less data kept, even if only in session storage).

## 4. Privacy (KVKK / GDPR)

- NX5's privacy change (EN + TR, dated 26 Nov, both the "What we use" item and the retention row removed) matches the
  server: no `hand` is stored any more and old ones are deleted on wake / by the room's wipe alarm.
- ALT1–ALT3 store nothing new on our server. On the device: `altNoAsk:<room>` (PR #759) is a per-room local setting
  like the others in "What stays on your device"; no policy change needed. The Alt extensions keep the room name and
  tab ids in `chrome.storage.session` (cleared when the browser closes); see R7-4.
- R6-4 is still open (Vimeo 24 h / radio 1 h caches missing from the retention table).
- If the Alt builds go further than owner tests (a public option), the store listing and the privacy policy need a
  line that the extension may open a window / tab beside the room (R7-3).

## 5. Proposed cards

- **SEC7-1 (lane B, extension):** follow a cross-site hop while arriving only before the first commit
  (`shell.landed === null`); after that a no-click cross-site hop is `strayed`. Done when: the embed harness has a
  "script redirect while a slow resource keeps the page loading" case that shows the strayed note, and the "film site
  moved (301)" case still follows; Test Lab hook: the existing film-tab address readout shows `via` only in the 301
  case; `reference.md` Extension section updated.
- **SEC7-2 (lane B, extension + site):** guard the overlay against being hidden by the film page (MutationObserver in
  `content.ts` restoring the shell iframe's styles and place; optional IntersectionObserver v2 check on Join voice /
  camera / Alt voice join in the shell). Done when: the embed harness's film page sets the shell iframe to
  `opacity: 0` and the overlay is visible again within one frame, and a Join voice click while hidden does nothing;
  Test Lab hook `ext.shellGuard`; `reference.md` → Extension rules.
- **SEC7-3 (Planner + lane B, decision first):** where the Alt builds are offered: owner's testers only vs. the public
  `extension.html`; and the Alt bridge stands down when another Seatlit extension is on the page. Done when: the
  decision is in `STATUS.md`; if public, the store listing / privacy line exist (EN + TR); Test Lab `ext.kind` reports
  "two extensions" when both bridges are present.
- **SEC7-4 (lane B, nit, with the next Alt PR):** restore `autoDiscardable` when the film window closes; remove the
  unused room `name` / `shell.room`. Done when: `ext.kind` shows the room tab's `autoDiscardable` back to `true` after
  the film window is closed in `scripts/harness/embed/alt.mjs`.
- **SEC6-2, SEC6-4 (still open from review 6):** unchanged; see review 6 §5.

## 6. Addendum, 01:45 UTC: ALT3 (#759) and the tab model as the one build (#763)

Read at `main` `b67b09c`. #763 makes the tab model the only extension build (`__ALT__ = 'tab'`, Alt 1 "film window"
and the Alt zips removed). So the bridge and voice-mirror paths of §1 are now in the **store build**; their checks
(site origin + top frame for the bridge, own iframe + `SITE_ORIGIN` for the shell, `event.source === window` on the
room page, command allow-lists, `cleanAltVoice`) are unchanged and still hold. Permissions unchanged (`storage`,
`offscreen`, `scripting`, `<all_urls>`); `extension.html`'s new "What data does it use?" text matches the code.
- **R7-3 closed** (no Alt zips, one build; an old Alt 1 install is treated as the tab model).
- **R7-2 and R7-4 now apply to the store build** (a hidden overlay click can join voice in the room tab; the room
  tab's `autoDiscardable: false` and the unused room name). Severity unchanged (Low / Nit).
- ALT3's question before the film tab opens keeps §7's "never redirects anyone without asking"; with "Don't ask again"
  (`altNoAsk:<room>`) an item I add myself opens the film tab at once, which the person chose.
- Info for the Planner: the package submitted to the store (~25 Nov, STORE2) is the overlay model; the next upload
  changes what the extension does (it opens a tab), so `docs/internal/web-store.md`'s listing and permission
  justification texts need a re-read before that upload.
