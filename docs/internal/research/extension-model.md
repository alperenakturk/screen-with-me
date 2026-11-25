# Research: which UI model should the extension use? (overlay, two tabs, side panel, Picture-in-Picture)

_Research session, 26 Nov 2026, question from the owner via the Planner. Read-only. Not legal advice. From this cloud
session `developer.chrome.com`, `developer.mozilla.org`, `wicg.github.io`, `community.w2g.tv`, `teleparty.com`,
`scener.com` and `addons.mozilla.org` could not be opened (blocked hosts). Chrome API facts come from the
`@types/chrome` 0.3.8 typings (generated from Chrome's API schema) and search excerpts of the official pages; competitor
facts from store listings, READMEs and search excerpts. **GUESS** = an inference; **VERIFY** = must be measured in the
spike before anything is built on it. Related: `competitors/*.md`, `competitors-how.md`, reference "Shell", "Resilience
to ads", "Voice chat", "Following a film that moved"._

> **Superseded in part (26 Nov 2026):** the owner removed the store deadline. §6 re-decides with no deadline and
> replaces the "submit the overlay first" plan in the short answer, §3 and §5. §1, §2 and the facts stay valid.

## Short answer
1. **Do not switch before the store submission.** Submit today's overlay unchanged (package ready, protocol frozen during
   review). Every alternative needs new behaviour, new layout work and at least one new permission or rule change.
2. **The owner's plain two-tab idea is not recommended as the main model.** It is the pattern users already complain
   about at Watch2Gether (open a window, then "Link Video" by hand), it hides chat and cameras whenever you look at the
   film, and Chrome's Memory Saver can discard a background room tab that has no call running.
3. **Its good core is right:** the room should not live inside the film page, because every ad redirect then reloads it
   (today: the room reconnects with a new id and voice leaves and rejoins, `offscreen.ts` `reset`).
4. **Best candidate for 1.1: Chrome's side panel** (the room beside the film, owned by the browser, not by the film
   page; our `shell.html` approach moved into `chrome.sidePanel`). Second candidate: **a film window placed beside the
   room window, opened and linked by the extension itself** (the owner's idea without W2G's manual step). A 3-day spike
   decides between them with measurable kill criteria (below). Fullscreen decides it: the overlay is actually good at
   fullscreen today (the whole film page goes fullscreen with the room on top), and the side panel probably is not.
5. **First update after approval, whatever wins: navigation resilience** for the overlay (a reload of the film page
   must not drop voice or the person). No protocol or permission change.

## 1. The five models compared

Steps are for a first-time guest with an invite link on a laptop (the site-only path without the extension is the
same in every model: invite → room on our site → chat, voice, YouTube / files).

| | 1. Overlay (today) | 2. Two tabs + injected mini panel (owner's idea, W2G-style) | 3. Side panel (`chrome.sidePanel`) | 4. Document PiP | 5. Hybrids (see §4) |
|---|---|---|---|---|---|
| **What the person sees** | The film tab becomes the room: our site on top, the film's video fitted into a "hole" | Room in its own tab; film in another tab or window with a small bar / mini chat injected into the film page | Film page untouched in its tab; the room in the browser's panel at the right (or left, Chrome 140+) | A floating always-on-top window (cams, chat) over anything | e.g. side panel + "Open the full room" + PiP cams |
| **Steps from invite to watching (with extension installed)** | Room → "Go to the film" → same tab goes to the film, overlay appears (1 click) | Room → "Go to the film" → a second tab / window opens; switch to it; to talk or see cams, switch back (1 click + tab flipping) | Room → "Go to the film" → film opens, panel opens beside it (1 click; `sidePanel.open()` must run inside that click, VERIFY gesture survives our site → bridge → background chain) | Not a model on its own: an extra click to pop cams out | as 3, plus optional clicks |
| **Sync reliability** | Good (engine in the film frame, relay via shell). Fragile part is fitting, not sync | Same engine; relay goes film tab → background → room tab. Room tab in the background is throttled; if Memory Saver discards it, sync and presence stop (calls exempt, chat-only rooms not) | Same engine; relay film tab → background → panel (an extension page, not a background tab; VERIFY it is never throttled / discarded) | — | as chosen base |
| **Voice / camera continuity** | Voice in the offscreen document survives navigation, **but** the site reloads with a new id and offscreen `reset` leaves and rejoins (a gap, cameras restart) | Excellent in the room tab (never navigated); none on the film page unless the injected panel carries them | Excellent: panel survives the tab's navigation (VERIFY), voice can stay in offscreen as today. Mic prompts inside side panels are reported flaky → keep `mic.html` | PiP closes with its opener; fine if opened by the room page | as base |
| **Fullscreen** | **Good:** `fullscreen-guard.ts` turns the site's ⛶ into fullscreen of the whole film page, room rail and chat stay visible | Element fullscreen hides any injected panel; chat lost while in fullscreen (Teleparty users complain about exactly this) | **Probably bad:** element fullscreen almost certainly covers the panel (Firefox hides its sidebar in DOM fullscreen, Mozilla bug 1896914). Options: window fullscreen (`windows.update({state:'fullscreen'})`, VERIFY the panel stays) + enlarging the video (= fitting again), or a small in-page fullscreen bar (= new in-page UI, rule change) | Chrome calls it "always on top"; over another tab's fullscreen VERIFY | decided by the spike |
| **Ads / redirects** | Weakest point: a redirect reloads the overlay → room reconnects, voice rejoins; many special rules (a5 close, a6 "Back to the film", EXT9-1 follow, "Show page") | Room safe; film tab redirects only break sync until the content script re-attaches | Room safe; film tab redirects only break sync until re-attach; "Show page" not needed (the page is always visible) | — | — |
| **Layout fitting** | Brittle (`focus.ts`, clip-path hole, islands, subtitles, scrolling, sites changing their DOM) | None (film plays natively) | None (film plays natively; the page reflows to the narrower width, which sites handle themselves) | — | — |
| **Cameras and games** | Full room view: big mode, free windows, tables in the frame | Full room in the room tab, invisible while watching | **Worse:** 320–400 px column; 6 cams become a strip; tables (Sea Battle, Draw & Guess, Quiz) need a pop-out ("Open the full room") under the no-scroll rule | Good for cams later (nobody in this space ships it yet) | panel + full-room escape + PiP cams |
| **Phone** | No change (no extensions on phones; site only) | No change | No change | No mobile support anywhere | — |
| **Firefox / Safari** | Not possible today (offscreen + `chrome-extension://` parent) | Firefox possible (content script + tabs; no offscreen needed if voice stays in the room tab) | Firefox has `sidebar_action` (similar idea, different API; GUESS thin port); Safari none | Firefox 151+ desktop, Safari none | — |
| **Store review risk** | Known package, about to be submitted | Injected UI on every site breaks our "no UI of its own" rule; reviewers see more page modification; `tabs` style access | Adds `sidePanel` (no install warning; one re-review when added; an unused permission in the first package would itself be a rejection risk). Remote code: unchanged (an iframe of our site, as `shell.html` today) | No permission (a web API used by our site) | — |
| **Engineering size (rough)** | 0 (polish only); navigation-resilience fix 3–5 days | 8–12 days: room-tab ⇄ film-tab pairing, tab focus logic, injected panel, Memory Saver handling, new harness | 6–10 days after a 3-day spike: `panel.html` ≈ `shell.html`, narrow room layout (from phone CSS), "Open the full room", fullscreen answer, harness; later delete hole / `focus.ts` / guard / picker strip (~1,000–1,500 lines) | 3–5 days (cams only) | sum of parts |
| **What survives of today's code** | all | engine, video scoring, picker, ad resilience, relay idea | engine, scoring, picker, ad resilience, relay, offscreen voice, `shell.ts` almost as is; the site's `?shell=1` mode becomes a narrow mode | all | — |
| **Main risk** | Every film-site change; reconnect gaps after ads | Users lose the film tab or the room tab; manual feeling | Fullscreen; narrow room weakens games and cams; Chrome-only API | Chromium + Firefox 151 only | Two modes to maintain |

### Chrome facts used (from `@types/chrome` 0.3.8, i.e. Chrome's schema)
- `sidePanel.open({tabId | windowId})`: Chrome 116+, "may only be called in response to a user action". Developers
  report the gesture is lost after any `await` before the call and, since Chrome 127, in some content-script click paths
  (Chromium extensions group, threads "chrome.sidePanel.open user gesture error", "Sidepanel must be opened in response
  to a user gesture"). **VERIFY** from our site's click through the site bridge.
- `sidePanel.close()` Chrome 141+; `onOpened` 141+, `onClosed` 142+; `getLayout()` / left-right side 140+.
- `setOptions({tabId, path, enabled})`: a tab-specific panel is hidden on other tabs; a global panel stays while
  switching tabs. Whether a hidden tab-specific panel's document is kept alive is not documented (Edge and Firefox
  sidebars reload in similar cases) → use the **global** panel, enabled only while in a room.
- Our manifest already requires Chrome 116; the events need 141/142 (fine for current Chrome; older versions would
  just miss close detection).
- Document PiP: Chrome 116+ desktop, Firefox 151+ desktop (shipped 2026), no Safari, no mobile; needs a click; one
  window per tab; closes with its opener (MDN, caniuse, Mozilla intent-to-ship).
- Memory Saver: discards background tabs after a while; exempt are tabs playing audio / video or in a call or screen
  share (Chrome developer blog "Memory and Energy Saver modes"). A chat-only room tab is not exempt.

## 2. Competitors: which model and why

| Product | Model | Evidence | What users say / why it matters |
|---|---|---|---|
| **Watch2Gether (W2gSync)** | Room tab + **film in a separate window**; each person clicks Open, then "Link Video" and picks the window; control only from W2gSync's toolbar in that window | [Chrome Web Store](https://chrome.google.com/webstore/detail/watch2gether/cimpffimgeipdhnhjohpbehjkcdpjolg), community guide "How to use W2gSync" (search excerpt) | "only works with YouTube", "worked for a year, now broken", every person needs their own login; manual linking is part of the normal flow (`competitors/watch2gether.md`) |
| **Teleparty** | **Sidebar injected into the streaming page** (chat beside the player), toggled from the popup; 3.8.0 added a "side window chat layout" | Store listings, changelog excerpt ("Netflix video player experiments breaking chat sidebar") | A review complains the chat became a separate window, so fullscreen with chat is impossible (GUESS: about 3.8.0) |
| **Scener** | Sidebar with video chat on the film page (GUESS injected), Chrome only | [TechCrunch](https://techcrunch.com/?p=1988999), FAQ excerpt | Video / voice behind payment |
| **Metastream** | Film embedded inside the app (Electron, then web app); GUESS frame headers stripped | [GitHub README](https://github.com/samuelmaddock/metastream) | Stopped: no Widevine licence; header stripping is a clickjacking risk (Firefox refused such a permission, [bug 1320543](https://bugzilla.mozilla.org/show_bug.cgi?id=1320543)) |
| **Kast** | Screen share / webcam web app + phone apps, no extension | Kast help centre | DRM black screens |
| **SyncUp** | Site player for YouTube / Twitch / HTML5; extension only for Netflix / Disney+ (GUESS separate tab) | [Product Hunt](https://www.producthunt.com/posts/syncup-watch-together) | Launched Feb 2026 |
| **Rave** | Native app with an in-app browser | [Tom's Guide](https://www.tomsguide.com/news/rave-app-is-like-netflix-party-for-mobile-how-to-use-it) | "Netflix hasn't worked for months" |
| **Discord Watch Together** | Activity inside Discord with YouTube's embed | [Discord support](https://support-apps.discord.com/hc/en-us/articles/26502500234519-Watch-Together-FAQ) | No YouTube login → ads |
| **TwoSeven** | Room site + extension that finds the video (GUESS separate tab) | [Chrome Web Store](https://chromewebstore.google.com/detail/twoseven-extension/cjdnfmjmdligcpfcekfmenlhiopehjkd) | 3.3★ |
| **Synclify** | Overlay on the player; "chat and controls follow you into fullscreen" | [Firefox add-ons](https://addons.mozilla.org/firefox/addon/synclify/), [GitHub](https://github.com/synclify/Synclify) | Fullscreen is its selling point |
| **Sync Watch** | Chat overlay in a private extension frame; shortcut toggles it, also in fullscreen | [Chrome Web Store](https://chromewebstore.google.com/detail/aabfagljabbkgbgfonnfbbhclogjocoh) | 1.1.6 fixed "chat not showing in fullscreen" |
| **byob** | YouTube / Vimeo / files embedded in the room; other sites in an "Open Player Window" linked by the extension | [GitHub](https://github.com/joegoldin/byob.video) | Same split as W2G |
| **Hyperbeam / Kosmi** | Cloud browser streamed into the room | [Hyperbeam](https://watch.hyperbeam.com/) | DRM titles fail |
| **Side-panel extensions** | `chrome.sidePanel`: Watchbear ("a side panel, not an overlay across your film"), "Watch Party", CineSync and TogetherTube on GitHub | Store listings; manifests on GitHub | All small or new, no complaints found yet (and no evidence about fullscreen) |
| **Document PiP** | No watch-party product found; Whereby and Jitsi use it for call windows | [Whereby blog](https://whereby.com/blog/experimental-support-for-document-picture-in-picture-in-whereby/) | Open ground for "cams over the film" |

**Takeaways.** (1) The big services split into "sidebar in the film page" (Teleparty, Scener) and "separate film
window" (W2G, byob); nobody big uses the side panel yet. (2) Every in-page model fights fullscreen and site changes;
overlay extensions advertise "chat in fullscreen" as the feature. (3) Embedding the film in the room (Metastream) died
on DRM and security. (4) The side panel is new ground with no proof yet. (5) Nobody ships PiP cameras over a film.

## 3. Council verdict (`llm-council`: 5 advisors, 5 anonymous peer reviews, 1 chair)
The skill's method from the owner's catalogue (`my-awesome-list/skills/llm-council/REHBER.md`): Contrarian, First
principles, Expansionist, Outsider, Executor; each peer review judged all five anonymously; a chair summed up. Brief:
the comparison above.

**Advisor picks.** Contrarian: overlay for 1.0, side panel as opt-in later, never two tabs. First principles: side
panel (the room must live on a surface the film page cannot touch), after 1.0. Expansionist: overlay → side panel
default in 1.1 → PiP cams (Firefox `sidebar_action` as the reach play). Outsider: side panel ("an ad redirect and the
room doesn't blink"), but only with a usable fullscreen answer. Executor: overlay through review, 3-day spike, opt-in
"Room beside the film" setting, flag rollback.

**Where they agree.** Submit the overlay unchanged. The overlay's real problem is structural (the room lives inside a
hostile page). The side panel is the strongest replacement; the engine, relay and protocol stay. Plain two tabs as the
main model is rejected. Any new model comes after approval, behind a switch. Fullscreen is the deciding unknown.

**Where they clash and who is right (chair).**
1. *Is today's fullscreen a weakness?* No (peer review 3 is right): the guard fullscreens the whole film page with the
   room on top. The side panel probably loses this; a fullscreen bar would be new in-page UI. Fullscreen is a test the
   panel must pass.
2. *Is two tabs the worst?* The comparison to W2gSync was too quick: a film window the **extension opens and links by
   itself** is a different design (no injected UI, real fullscreen for free). But the plain two-tab idea fails on a
   laptop (tab flipping, no chat in fullscreen, Memory Saver can discard a quiet room tab). Verdict: two tabs out;
   "film window beside the room" joins the spike.
3. *Panel as default in 1.1 or opt-in?* Opt-in until measured (Executor), with numbers.
4. *Permission worry.* `sidePanel` has no install warning: adding it later costs one re-review, users are not
   disabled. Do not add it to the first package (unused permission = rejection risk).

**What everyone missed (peer reviews).** Two connections at once (site tab + panel → two presences and two voices; the
extension must keep one). People without the extension must keep today's site-only path. Games and 6 cameras at
~320 px make our differentiators worse → "Open the full room" escape, PiP cams later. The cheapest fix: keep the room
connection and voice alive across a film-page reload, no protocol or permission change. Two modes double harnesses
and support: the old mode needs a deletion date.

**Chair's recommendation.** Submit the overlay as is → during review, a 3-day throwaway spike comparing (a) side panel
and (b) film window beside the room → first update after approval: navigation resilience → next update: the spike's
winner as opt-in → default only after the kill criteria and real-user numbers pass → delete the overlay one release
later.

## 4. Kill criteria for the spike (measured in Chrome, Edge, Brave)
Drop **the side panel** if any fails:
- After the film goes fullscreen (element and window fullscreen), chat and play / pause are not reachable within 1 s
  (panel stays, or a guard-only answer without new injected UI).
- `sidePanel.open()` does not open from the "Go to the film" click on our site in 10 / 10 tries.
- Voice does not start on the first try in ≥ 9 of 10 fresh profiles.
- In 20 forced ad redirects (`film-server` `/redirect`, `/popup`), the room or voice drops even once.
- At 360 px the room shows a scrollbar outside chat / queue, or Classics is not playable without "Open the full room".
- Sync drift > 300 ms at the 95th percentile (same measure as today's harness).

Drop **the film window** if at 1366×768 film + room need more than one manual step to arrange, or a room tab with no
call is discarded within 30 min with Memory Saver on.

If both fail: keep the overlay and invest only in resilience.

## 5. Recommendation and migration plan

| Phase | When | What | Store |
|---|---|---|---|
| **0. Submit** | after Wed 26 Nov as planned | Today's package, unchanged | Review runs; no protocol bump, no permission change |
| **1. Spike** (Research → lane A/B card) | during review, 3 days | Throwaway branch, nothing merged into the store build: `panel.html` = `shell.html` in `chrome.sidePanel` (global panel), opened from "Go to the film"; film-window variant via `windows.create` beside the room window; measure §4 with `scripts/harness/embed` + `film-server` | none |
| **2. Navigation resilience** | first update after approval, 3–5 days | A film-page reload / ad redirect must not drop the person or voice: keep the room identity across the overlay's reload (e.g. the room connection held by the offscreen document or a fast resume with the same id) so offscreen voice does not `reset`; Test Lab hook + harness `/redirect` scenario | normal update, no new permission |
| **3. Opt-in mode** | next update, 6–10 days | The spike's winner as a setting "Room beside the film": narrow room layout, "Open the full room" escape for tables and big cams, one connection per person, fullscreen answer; overlay stays default | re-review once (adds `sidePanel` if the panel wins; no install warning) |
| **4. Default** | when §4 + real numbers pass (e.g. 2 weeks of hand tests by the owner and friends, 4–6 people with cams) | Make it the default; overlay as "Classic" for one release | normal update |
| **5. Clean-up** | one release later | Delete hole fitting, `focus.ts`, the fullscreen guard if unused, the picker strip parts that only served the overlay; reference + invariants rewritten | normal update |
| **Later** | after 1.0 | PiP cameras over the film (Chrome + Firefox 151); Firefox port via `sidebar_action` (or the film window) | separate listings |

**Rule changes this would need (owner / Planner):** §7 "Extension: … no UI of its own (only the overlay iframe and the
'Start watching' card)" would add "or the side panel page"; the "frame belongs to one thing per person" rule needs a
line for the narrow panel (games open in the full room). No change to "never redirects without asking", "no ad-block
list", "no re-broadcasting", "DRM never bypassed".

**Store timing.** Unchanged: submit now. Nothing in phases 1–2 touches permissions. Phase 3 is one ordinary update
review. Re-recording store screenshots happens only at phase 4.

## 6. Re-decision without a store deadline (26 Nov)

_Owner, 26 Nov 2026 (via the Planner): "There is no rush to submit to the Chrome Web Store, at all. Let's go straight
for the most sensible model; the council must take the no-deadline into account." Second `llm-council` run: 5 advisors,
5 anonymous peer reviews, 1 chair; same brief as §1–§5 plus the new premise. Code claims in the reviews were re-checked
against `apps/extension/src` (lines cited below)._

### 6.1 Verdict
**Build the Chrome side panel as the only extension mode, with an "Open the full room" escape, and submit once, after
the overlay code is gone from the package.** Do not submit the overlay first: with no deadline, a two-mode period, a
user migration and a second store review are pure cost. Two things come before any spike day: **(1) a ~1-hour
throwaway probe** extension the owner loads in his real Chrome, Edge and Brave, and **(2) the owner's explicit product
pick**, because the panel reverses recent owner rules (SLOT1 + CAM8 "the frame belongs to one thing per person", games
and cameras in the video's frame; §7 "no UI of its own"). If the probe or the owner says no, the fallback is the overlay
plus navigation resilience, then submit. Realistic submission: **4–6 weeks** from the start, not 3.

Advisor picks: Executor, First principles, Expansionist and Outsider: side panel only (Outsider: keep the overlay only
if the panel fails fullscreen). Contrarian: overlay + resilience by default, the panel only if it wins a 3–4 day
measured spike. The chair sided with the majority on the model and with the Contrarian on most of the risks.

### 6.2 Where the council agrees
- No deadline means: one model, one review, one screenshot set; no "Classic" mode, no migration.
- The overlay's flaw is structural: the room lives inside a hostile page. Navigation resilience can only **reconnect
  after** an ad redirect (the navigation destroys the overlay iframe); it cannot stop the blink.
- Plain two tabs stays out. The sync engine, protocol, video scoring, picker, ad resilience and offscreen voice idea
  stay.
- Fullscreen and the user-gesture chain are the deciding unknowns, and only a real browser can answer them.

### 6.3 Where they clash, and who is right (chair)
1. **"Time box runs out → overlay wins" (Contrarian) vs no default.** No default. Without a deadline that rule just
   keeps the status quo the owner chose to drop. The overlay wins only by measurement: it is scored on the same list
   (kill criterion 1). A breached effort cap goes back to the owner, not automatically to the overlay.
2. **Fullscreen answer.** "Fill the tab" (style the player to cover the viewport) is **rejected**: it is hidden fitting
   work. `fullscreen-guard.ts` swallows `requestFullscreen` and resolves without a `fullscreenchange`, so the player
   keeps its inline layout and its ⛶ state desyncs; cross-origin iframe players would need resizing in the parent
   (= `focus.ts` again); the video's native ⛶ escapes the guard (`content.ts` ~618, EXT1). Two acceptable answers, both
   tested in the probe:
   - **(a)** the guard turns the site's fullscreen into window fullscreen (`chrome.windows.update({state:'fullscreen'})`)
     **and the side panel stays visible** (VERIFY, owner);
   - **(b)** the site keeps its real element fullscreen and a small **Document PiP** window (chat + play / pause),
     opened from the panel, floats over it (VERIFY, owner: PiP from an extension page; on top of another tab's
     fullscreen).
   Any fitting-style code for fullscreen is capped at ~150 lines.
3. **Panel only vs keeping the overlay for fullscreen.** Panel only. A hybrid keeps all fitting code plus the panel and
   two to three modes to test and screenshot: the worst outcome (Contrarian, two reviews).
4. **Fallback when the site click loses the gesture.** Not the toolbar icon (most people never pin it), and not a
   content-script button either (it uses the same `runtime.sendMessage` chain as `site-bridge.ts`). The real fallback:
   the "Start watching" card served as an **extension-origin iframe** (a `chrome-extension://` page like `shell.html`)
   whose button calls `chrome.sidePanel.open()` itself. Still one click (VERIFY that the gesture counts there).
5. **Value of submitting the overlay first** (review 4: learn review time, permission acceptance, policy objections).
   Real but small; the main lesson (the `<all_urls>` warning, review depth) can be acted on now, before the single
   submission (§6.4 point 3), which is cheaper than a second review plus a migration.

### 6.4 What everyone missed (these change the plan)
1. **Tab binding is the core design problem.** The panel is per window (global panel) while today's state is per tab:
   `background.ts` keeps shells in `shells.get(tabId)` and its `onConnect` handlers expect a port from a tab;
   `offscreen.ts` keys voice by `owner = { tabId, roomId }` (line 26). The panel needs: a panel → film-tab mapping, tab
   switches, two film tabs, a film that moves to another tab, hiding or closing the panel on unrelated tabs ("the
   extension does nothing outside a room"), and voice owned by the room, not the tab.
2. **One browser id.** The site inside the shell keeps its own storage, so its `clientId()` differs from the site tab's;
   the server merges connections only by the same browser id. Today the panel plus an "Open the full room" tab would
   show as **two people** with two voices. Needs a shared id (via the extension's store sync) and a handover rule. New
   state logic close to the protocol; costed in phase 2.
3. **Host permissions.** Every model keeps `host_permissions: ['<all_urls>']`, the strongest install warning ("read and
   change all your data on all websites") and the in-depth review path. Decide before the single submission whether
   the film site can be asked for at the first click (`optional_host_permissions` + `permissions.request`, which also
   needs a gesture → in the probe). GUESS: iframe players on other origins may make this hard; the probe answers it.
4. **It is the owner's product decision**, not a technical one: 6 cams and the tables shrink to a ~360 px column, or
   one click to "Open the full room". If he picks the panel, the Planner rewrites SLOT1/CAM8 and §7's extension line.
5. **Probe before spike; other browsers.** Two deciding unknowns are cheap to answer in about an hour. Opera's support
   for `chrome.sidePanel` is unknown (GUESS: missing or different): record it as "not supported at first submission",
   not a kill. Edge and Brave must be checked, not assumed. The store reviewer needs a **one-person demo room** and
   written test steps, because the panel is enabled only inside a room.
6. **Advisor facts corrected by review:** the panel is **not** "`shell.ts` plus a mode flag" (the tab binding above);
   offscreen voice **is** per tab today; the phone layout is **not** free to reuse: `room.ts` loads `phone-room.ts`
   only when `!isShell` (line 180), so bringing it into the shell path is real work.

### 6.5 Build plan
Working days; each owner wait adds 2–5 calendar days (he is a student). Lane B owns the extension; card ids are
proposals for the Planner (`PNL` = panel).

| Card | Phase | Days | What | Done when (incl. Test Lab) |
|---|---|---|---|---|
| **PNL0** | Probe + owner question | 0.5 + wait | Throwaway unpacked extension (~60 lines, not merged; zip handed to the owner): a fake "Go to the film" page; opens `sidePanel` via (i) site click → content script → background, (ii) button in an extension-origin iframe; window-fullscreen button; Document PiP from the panel; mic in the panel; `permissions.request` for one origin; reports `chrome.sidePanel` presence | The owner's 6-line test (§6.7, step 1) filled in for Chrome, Edge, Brave (+ Opera presence); no Test Lab hook (not product code) |
| — | **Gate 1** | — | Go only if: one-click open 10/10 by path (i) or (ii); fullscreen answer (a) or (b) passes; the owner picks the panel | Planner records the result in this doc's §6 and `STATUS.md` |
| **PNL1** | Spike (headless-measurable) | 3 (cap 4) | Branch, mostly kept: `panel.html` entry + `side_panel` manifest key + `sidePanel` permission; background panel ↔ film-tab binding; offscreen voice keyed by room; shared browser id prototype; harness opens `panel.html` as a tab (same code path): 20 `/redirect` + `/popup`, drift p95, tab switch / second film tab / unrelated tab | `debugHooks.register('panel', …)`: open, close, bound tab id, redirect counter; harness scenarios green; kill criteria 4–7 measured |
| — | **Gate 2** | end of PNL1 | Kill criteria 3–7 (§6.6) | Planner decides the same day |
| **PNL2** | Build | 9–12 (cap 12) | Narrow room in `?shell=1` panel mode (bring the phone layout into the shell path, no scrollbars at 360 px); one presence + one voice per person with handover to "Open the full room"; the extension-origin start card; the chosen fullscreen answer; popup + start card texts (EN + TR) | Test Lab hooks: panel layout at 360 px, presence handover, fullscreen answer; e2e for one-presence; `check-texts` green; shots at 1366 / 1920 (QA1) |
| **PNL3** | Delete the overlay | 2–3 | Remove hole fitting, clip-path, `focus.ts`, the overlay branch of `shell.ts`, overlay-only picker strip parts, the guard if unused; rewrite reference "Shell", "Resilience to ads", "Voice chat" | Package builds without the removed files; embed harness green; reference updated; Planner rewrites §7 extension line |
| **PNL4** | Friends + store | 1 calendar week + 2 | 60-min session (kill criterion 8); demo room for the reviewer; new screenshots (`store/src/room.html`), `web-store.md` texts, `sidePanel` and host-permission justification; submit Chrome (Edge the same week) | Owner's final hand test (§6.7, step 4) ticked on the board; submitted |

**Total: ~18–24 working days** (Executor's 12–16 was judged optimistic by two reviews: narrow layout, presence
handover, harness and reference rewrite).

**Fallback order if the panel fails:**
1. Only the site-click gesture fails → keep the panel, open it from the extension-origin start card (one click).
2. Fullscreen, voice, redirects, tab binding or presence fail → **overlay + navigation resilience** (3–5 days: keep the
   room identity across the overlay's reload so offscreen voice does not `reset`; Test Lab hook + harness `/redirect`
   scenario), then submit; the panel returns as a post-1.0 decision.
3. The film window beside the room is **not** built: it has the same fullscreen problem (a fullscreen film window
   covers the room) and nothing of it exists.

### 6.6 Kill criteria (replace §4 for the build-first plan; drop the panel if any fails)
1. **Baseline:** the overlay is scored on this same list; the panel may be worse only on width.
2. **Fullscreen** on JW Player, Plyr, Video.js, hls.js and a YouTube iframe embed (legal demos), entered by the site's
   ⛶, the native ⛶, double-click and F11, left by Esc and ⛶: chat and play / pause reachable within 1 s, no player
   state desync, fullscreen fitting code ≤ 150 lines.
3. **One click** from the invite opens the panel 10 / 10 in Chrome, Edge and Brave (site click or the extension-origin
   card; never the toolbar icon).
4. **Ads:** 0 room or voice drops in 20 `/redirect` + `/popup` runs; mic works on the first try in ≥ 9 of 10 fresh
   profiles.
5. **Sync:** drift p95 ≤ 300 ms (today's harness measure).
6. **Tabs:** tab switch, a second film tab and an unrelated tab: correct binding every time, no panel outside a room.
7. **One person = one presence and one voice** across the panel and the full room.
8. **Real session:** 60 minutes, the owner + 3 friends, an ad-heavy legal demo player, voice and cams on, a fullscreen
   stretch: "Open the full room" needed at most once per person.
9. **Effort cap:** spike ≤ 4 days, build ≤ 12 days. A breach goes to the owner for a decision.

### 6.7 What the owner must hand-test in real Chrome, and when
The cloud cannot open developer.chrome.com, and headless Chromium is assumed not to draw side panels.
1. **After PNL0 (day 1), ~30 min, Chrome + Edge + Brave on his Windows laptop (+ Opera: does the panel exist?):**
   (a) "Go to the film" opens the panel, 10 tries, by path (i) and (ii); (b) the window-fullscreen button: does the
   panel stay visible? Also F11; (c) PiP window over a video in real fullscreen: stays on top?; (d) mic from the panel
   in a fresh profile: first try?; (e) click a link in the film tab: panel and mic stay?; (f) the one-site permission
   prompt: what does it say?
2. **After PNL1 (Gate 2):** a dev zip; the same (a)–(e) on the real panel + leave it 30 min with Memory Saver on.
3. **During PNL2:** the 60-min friends session (criterion 8) on the dev build.
4. **Before submitting (PNL4):** the store package in a fresh profile, Chrome + Edge + Brave (the existing D 36
   Edge / Brave test, now on the panel build).

### 6.8 When to submit
After PNL4: the panel build with the overlay deleted, kill criteria 1–9 passed, the friends session done. Chrome Web
Store first, Edge Add-ons the same week, one screenshot set. Until then the unpacked extension on
`extension.html` keeps working as today. If Gate 1 or 2 fails: overlay + resilience, then submit (about 1 week).
**The one thing to do first:** write the PNL0 probe and send it to the owner together with the product question.

## Sources
- `@types/chrome` 0.3.8 (`chrome.sidePanel` namespace, version tags) — npm, read 26 Nov 2026
- [Chrome sidePanel reference](https://developer.chrome.com/docs/extensions/reference/api/sidePanel) (search excerpts only: tab-specific panels hidden on other tabs)
- Chromium extensions group: [user gesture error](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/d5ky9SiZlqQ), [must be opened in response to a user gesture](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/WRGFOAHxoaY), [mic in offscreen / extension pages](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/V09VMCLzvWM)
- [Mozilla bug 1896914](https://bugzilla.mozilla.org/show_bug.cgi?id=1896914) (sidebar hidden in DOM fullscreen)
- [caniuse: Document PiP](https://caniuse.com/wf-document-picture-in-picture), [web.dev May 2026](https://web.dev/blog/web-platform-05-2026) (Firefox 151), [MDN requestWindow](https://developer.mozilla.org/en-US/docs/Web/API/DocumentPictureInPicture/requestWindow)
- [Chrome: Memory and Energy Saver modes](https://developer.chrome.com/blog/memory-and-energy-saver-mode) (excerpts), [Background tabs in Chrome 57](https://developer.chrome.com/blog/background_tabs)
- Competitor links in §2; earlier notes in `competitors/watch2gether.md`, `competitors/teleparty.md`, `competitors/others.md`
- Code read: `apps/extension/build.mjs` (manifest), `offscreen.ts` (`reset`), `content.ts` + `fullscreen-guard.ts` (fullscreen), reference "Shell", "Resilience to ads", "Voice chat"
