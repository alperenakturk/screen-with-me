# Extension architecture review (card EXT-REVIEW, 2 Dec 2026)

The owner asked: "review the extension once more … look at how other extensions that do this kind of thing work … how
they open a new tab and lay their own design over it … make ours solid". This note has three parts: what other
video-sync extensions do (web research, public source code and docs), what independent code reviews of
`apps/extension` found (and what was fixed), and what could be better later (proposals for the Planner, not built).

Method: two research subagents (web search, public GitHub source, Chrome docs via search summaries:
developer.chrome.com itself was blocked by the session's network) and two fresh reviewer subagents that got only the
code (`apps/extension/src`, the site bridge and the room page), not our theory. No film or piracy site was opened;
everything was checked against `scripts/harness/embed/film-server.mjs`.

## 1. How other video-sync extensions are built

| Product | Where the room connection lives | How the UI reaches the film page | How the film opens / which tab is "theirs" |
|---|---|---|---|
| Sinkro (open source, MV3, Cloudflare Durable Objects) | Content script in the frame with the best video; the background only picks the frame (scores, 12 s staleness) | Closed shadow-root badge + picker | Invite page on their site, room + film URL in the `#` fragment; the background stores the session **per tab id** in `storage.session` and `tabs.update`s **the same tab** |
| Synclify (open source) | Content script (socket.io) | Shadow DOM; patches `requestFullscreen` so a `<video>` goes fullscreen inside a wrapper and the overlay stays visible | On demand: `activeTab` + optional host permission, `executeScript` |
| "Together" (open source, MV3) | **Offscreen document** (`engine.html`): transport, mic, cameras, chat, sync | Shadow-root sidebar holding an iframe of an extension page (a disposable view fed over ports); shifts the page with `margin-right` | `storage.session` holds the attached tab; navigation re-binds the player, the call survives |
| SyncParty (open source) | Service worker WebSocket (Chrome 116+ keeps it alive while messages flow) | Custom tag with **no inline style on the host**, all positioning in the shadow `:host` sheet: uBlock's cosmetic filters hid a `position:fixed; z-index:2147483647` div appended to `<html>` | Same tab, "so you keep your room session" |
| Metastream (open source, MV2, archived) | The web app | The film page is iframed **inside their site**; the extension strips `X-Frame-Options` / `frame-ancestors` with blocking `webRequest` (not possible in MV3 Chrome for normal extensions) | Their site's tab |
| Watch2Gether "W2gSync", TwoSeven | The site's own room tab | The film opens in a separate window / tab; the extension only finds and syncs the video | A link pasted in the room, each person clicks Open |
| Teleparty | Closed source | Chat sidebar on the streaming page (its release notes show it breaks when the host page's layout changes) | Party URL → the streaming site → toolbar button |
| Hyperbeam, Kosmi | A browser on their servers, streamed as video | No extension | Not comparable (re-broadcasting; DRM fails) |

What this says about Seatlit's tab model (room in its own tab, film in a new tab with our room page as an overlay):

- **Closest to W2G / TwoSeven** (room tab + separate film tab) with Together's "UI is an iframe of an extension page"
  and Sinkro's "background picks the best frame by score". Nobody we found does something clearly better for our rules.
- **Same-tab models (Sinkro, SyncParty) are simpler** (the tab id is the marker; redirects keep the session) but take
  the room's tab to the film, which the owner ruled out (CLAUDE.md §7, 27 Nov: the room never leaves its tab).
- **Offscreen-document engine (Together)** would let voice and the room survive anything that happens to tabs, but our
  room tab already holds voice and cameras; it would be a rebuild for little gain.
- **Side panel (`chrome.sidePanel`, Chrome 114+)**: none of the watch-party extensions use it; it can't draw over the
  video (rail, hole, reactions) and needs a user gesture to open.

Video finding, for comparison: everyone uses `all_frames`; Sinkro and SyncParty add `match_about_blank` and
**`match_origin_as_fallback`** (reaches `blob:` / `about:` / `data:` frames that players and ad sandboxes use); Video
Speed Controller documents a shadow-DOM-aware scan (one observer per shadow root, `customElements.whenDefined`, idle
insertion); Sinkro reaches **closed** shadow roots with `chrome.dom.openOrClosedShadowRoot`. Ads: Sinkro holds the
room only on evidence (player ad classes, a skip button nearby, ad hosts), not on duration alone.

## 2. Chrome facts that matter here (MV3, macOS, managed browsers)

- **Service worker lifetime:** stopped after ~30 s without events or API calls (5 min per event); an open port alone
  doesn't keep it up since Chrome 116, only messages. Every global (maps, ports, timers) is lost; the next event
  starts the script from the top and **reaches the listeners before an async restore from `storage.session` is
  done**. Listeners must be registered synchronously and wait for a "ready" promise before reading state.
- **`storage.session`:** memory only, cleared on browser restart and on extension reload / update; 10 MB.
- **Unpacked updates by replacing files:** Chrome doesn't watch the folder; without Reload the old worker stays while
  lazily loaded pages (popup, shell.html) come from the new files. Content scripts in open tabs are orphaned
  (`chrome.runtime.id` undefined, "Extension context invalidated") and keep whatever they put on the page.
- **Managed Chrome ("managed by your organization")** appears on a personal Mac whenever any policy is set (a macOS
  configuration profile, software that writes Chrome policies). `ExtensionSettings` → `runtime_blocked_hosts` keeps
  content scripts off those hosts; `tabs.create` still works. `chrome://policy` shows the source.
- **Opening tabs:** `tabs.create` from the background needs no user gesture and never turns into a same-tab
  navigation; it fails in an app (installed site) or popup window. Ad blockers can close a new tab (`$popup` filters),
  not navigate the opener. On a Mac in fullscreen, a new tab in the same window replaces what you see: it looks as if
  the room tab itself went to the film.
- **Ad blockers' cosmetic filters** are injected as user-origin `!important` CSS and beat our inline `!important`
  styles; EasyList / uBlock lists have site-specific rules hiding `position:fixed; z-index:2147483647` overlays. We
  found no generic rule matching our overlay iframe today (checked EasyList and uBlock filters, 2 Dec 2026).

## 3. The owner's case ("the room tab goes to the film address, the popup calls it a film tab, no overlay")

Both reviewers, independently: **with one current Seatlit installed no code path sends a room tab to a film address**
(the site never navigates its own tab to a film; the background only navigates tab ids it got from `tabs.create`,
guarded by `isRoomTab` since EXT-FIX / EXT-FIX2). The ranked explanations:

1. **The new film tab was taken for the room tab** (it opens right beside it and comes to the front; on a Mac in
   fullscreen or a narrow window the tab strip barely shows it) **and the overlay didn't come up on it** (a policy or
   site access, which EXT-FIX2 now detects and says; or one of the stale-state bugs below). The popup's bug-report
   details settle it: "this tab N" equal to "new film tab N" proves this path.
2. **A second, older Seatlit loaded** (the in-place build navigated `sender.tab`): EXT-FIX's guard; the update steps say
   "new folder + Remove the old one", and a skipped Remove leaves it.
3. **A stale film-tab entry on a tab that shows the room** (found here, fixed below): a tab event that woke the
   worker was lost; on 0.9.97.275 the `isRoomTab` guard could then miss it right after a restart.

## 4. Review findings and fixes (this card)

Harness: `scripts/harness/embed/ext-review.mjs` (CI job `checks`, step "Extension background restarts") stops the
worker on purpose (CDP closes its target). Against `main` before this card it failed 5 checks (A twice, B, C, D);
with the fixes all pass.

| # | Found | Fix | Harness |
|---|---|---|---|
| B1 / C1 | `tabs.onUpdated` / `onRemoved` ran before `restore()`: the waking event was lost. A film tab that went to our site stayed a "film tab" (popup, **"Close the film" closed that room page**); a room tab closed meanwhile left its film tab's layer up | Every tab listener waits for `ready` (in order) | A, B |
| B2 | `restore()` brought back entries whose tab shows our site, or whose room tab is gone | Dropped on restore (trail line) | A, B |
| B3 | `film-show` / `film-close` had no room-page guard | `isRoomTab` → the stale entry ends instead | A |
| C2 | After the room left the film (`detach`), a restart replayed the overlay's old state: **the paused film started again** in the film tab | shell.html forgets its last state and clock on `detach` | C |
| B5 | Two `go` at once (two clicks, two bridges) opened **two film tabs** | `go` is queued per room tab | D |
| C3 | The overlay's port retried every 500 ms with a used nonce forever (waking the worker); a top frame that missed `idle` kept the layer | A dropped overlay port gets a new nonce from the top frame; a used nonce is never retried; no live room → `sleep()` | E |
| C4 / S5 | After a restart the layout went back to its start value until the overlay spoke again (the video jumped out of the hole and back); a late disconnect of the old page reset the new page's layout | Restored film tabs push no layout until the overlay sends one; reset only if the new top frame isn't there | E |
| C5 | The "Chrome keeps Seatlit off this page" note wasn't cleared when the top frame's connect woke the worker | Cleared after `ready` | (ext-fix2 B) |
| C6 | After an update / reload the orphaned content script kept the overlay, cover and focus over the film | `chrome.runtime.id` gone → `sleep()` | — (needs a reload in a harness; by reading) |
| C8 | The same film page asked for by a room tab that moved to another room kept the old room's overlay | A new nonce rebuilds the overlay in the new room | — |
| B4 | A film tab marked "strayed" (ad redirect) kept the layer on every later site | Only a hop within 4 s of the last one is still the ad's chain | — (by reading) |
| B7 | `navigate` to our own site sent the film tab there (a second room page) | Ends the layer and brings the room tab up | — (the site never sends it in the tab model) |
| B8 | `tabs.onReplaced` (prerender, bfcache swaps) lost the film tab | The entry moves to the new id | — |
| B9 | The popup's "Back to the room" looked only on the main address | Every site address | — |
| S1 | A failed `restore()` would stop every listener for the worker's life | `ready` never rejects | — |
| — | The room in an app window (the site installed as an app): `tabs.create` fails there | The film opens in the last normal window (or a new one) | — |
| — | A film page that never finished loading never got the reach check | Also checked 8 s after the tab opened | — |

## 5. Proposals (not built; the Planner asks the owner where needed)

- **P1 · Overlay host in a closed shadow root** (a custom element with no inline style; positioning in `:host` with
  `!important`, which also beats the page's own `!important`). Protects against ad-blocker cosmetic filters (SyncParty
  hit this with uBlock) and page CSS. Invisible to users; a technical card, lane B.
- **P2 · Fullscreen wrapper** (Synclify): when a film page asks for a bare `<video>` to go fullscreen, a wrapper element
  goes fullscreen instead, so the room's layer stays visible. Would remove the known limit "a fullscreen `<video>`
  hides the overlay" (CLAUDE.md §10). Visible change → owner's pick.
- **P3 · Video finding:** `match_origin_as_fallback` (blob / about frames) and `chrome.dom.openOrClosedShadowRoot`
  (closed shadow roots). Technical card.
- **Architecture:** keep the tab model. No researched design is clearly better under our rules; the same-tab models
  break "the room never leaves its tab", the offscreen engine and side panel would be rebuilds for little gain.

## Sources

Sinkro https://github.com/gunesbro/sinkro · Synclify https://github.com/Synclify/Synclify (`fullscreenPatch.ts`) ·
Together https://github.com/vinay1668/together-watch-party (`docs/ARCHITECTURE.md`) · SyncParty
https://github.com/MyCompilerHatesMe/SyncParty · Metastream (archive branch)
https://github.com/samuelmaddock/metastream/tree/archive · Video Speed Controller https://github.com/igrigorik/videospeed
(`docs/media-discovery.md`) · Google PiP extension https://github.com/GoogleChromeLabs/picture-in-picture-chrome-extension ·
W2gSync https://community.w2g.tv/t/how-to-use-w2gsync/8975 · Chrome service worker lifecycle
https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle · WebSockets in extension
service workers https://developer.chrome.com/docs/extensions/how-to/web-platform/websockets · chrome.storage
https://developer.chrome.com/docs/extensions/reference/api/storage · chrome.sidePanel
https://developer.chrome.com/docs/extensions/reference/api/sidePanel · ExtensionSettings policy
https://www.chromium.org/administrators/policy-list-3/extension-settings-full · orphaned content scripts
https://wxt.dev/guide/go-further/handling-updates , https://github.com/w3c/webextensions/issues/138 · ad blocker popup
filters https://github.com/AdguardTeam/AdguardBrowserExtension/issues/2489 · EasyList
https://github.com/easylist/easylist · uBlock filters https://github.com/uBlockOrigin/uAssets
