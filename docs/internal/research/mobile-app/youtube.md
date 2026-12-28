# YouTube, Shorts, TikTok, Instagram inside a phone app

_23 Dec 2026. Not legal advice. **[READ]** = primary page opened today; **[TEST]** = I ran the real embed today in a private
headless Chromium with a phone viewport (not a real phone); **[WEAK]** = secondary / one source / search excerpt; **[GUESS]** = my
inference. Page dates = "last updated" on the page._

## Verdict
1. **A Reels-like Short is allowed, if nothing of ours is in front of it.** On today's tall phones a 9:16 player at full width
   fills 100 % of the width and 82 % of the height; the 104-151 pt left over is where our controls live. That is "full screen" to the eye.
2. **YouTube's embed already looks right.** It has its own Shorts-style phone UI and is completely clean about 3-4 s after start [TEST].
   No reason to hide or replace its controls.
3. **The hard part is the swipe, not the size.** Besides the known "no overlays" rule there is a second rule our earlier notes missed:
   touch events *on the player* must not trigger actions. A swipe that **begins outside** the player is safe; a swipe caught
   **on** the player is grey; a transparent layer over it, or script injected into YouTube's frame, is forbidden.
4. **Everything else is workable:** sound without a tap, inline play, preloading (cue only), one player at a time, identity by app id.
5. **Search is now the bottleneck:** since 1 Jun 2026 `search.list` has its own limit of **100 calls a day per project**. The feed must be
   built from channels / playlists, not from searches.
6. **The audit form asks for player screenshots** for "Websites & Mobile Apps", so the player layout will be looked at.
7. TikTok: possible and syncable (its docs were extended on 16 Dec 2026). Instagram Reels: no sync possible; drop it.

## 1. Full-screen vertical Short

### 1.1 The rules that bite (all re-read today)
| Rule | What it means for the app | Source |
|---|---|---|
| Overlays and frames | Nothing visual in front of any part of the player. Wording unchanged from the quote in `youtube-overlay-rail.md`; still current | [RMF](https://developers.google.com/youtube/terms/required-minimum-functionality), 3 Dec 2026 [READ] |
| **"Mouseovers" (missed before)** | We must not use "mouseovers or touch events on a YouTube player to initiate any action" on the user's behalf; its examples are opening a window and subscribing. In the text since at least Oct 2017 (Wayback) | RMF [READ] |
| Softer note in the policy guide (missed before) | Overlays **for playback controls** (play, pause, mute, full screen) or for consent are called acceptable if they do not conflict with YouTube's own UI. In the guide since at least Mar 2021 and still there. The guide says it does not replace the RMF, so: a safety margin, not a design basis. It does **not** cover chat, cameras, emojis | [Policy guide](https://developers.google.com/youtube/terms/developer-policies-guide), 14 Sep 2026 [READ] |
| Do not modify, build upon or block any part or function of the player (III.I.6); do not hide its links (III.I.4) | No `pointer-events:none`, no CSS / JS into the frame, no cropped player. Links must open the YouTube app if installed, else the system browser | [Developer Policies](https://developers.google.com/youtube/terms/developer-policies), 6 Nov 2026; guide [READ] |
| Size | Player ≥ 200 × 200 px and big enough to show its controls fully | RMF [READ] |
| Autoplay | Start only when more than half the player is visible; never two auto-playing players on one screen | RMF [READ] |
| No background player (III.I.9) | No playing (even muted) while not on the visible screen | Developer Policies [READ] |
| No copy of YouTube's core experience without significant independent value (III.I.1) | A bare Shorts feed is not OK; the shared room (sync, chat, voice) is our independent value and must be visible in the design | Developer Policies [READ] |
| Playing a video must be clearly started by the user (III.C.2); no triggered views without express consent (III.I.2) | A room member's phone plays because **someone else** swiped. So the join screen needs one sentence + button ("videos play on your phone together with the room") | Developer Policies [READ]; application to sync rooms [GUESS] |

### 1.2 What the embed really does at phone size [TEST]
- 390 × 693, real Short: title and channel on top, mute / CC / settings top right, share bottom left, a "Shorts" logo bottom right, thin
  progress bar. Visible at 3 s, gone at 4 s after each start; then the picture is bare. Same with an iPhone and an Android user agent.
- At the end: only a replay button, no wall of related videos.
- Player box 390 × 844: YouTube letterboxes the video (about 75 px top and bottom) and puts its own controls in the lower bar.
- Narrow boxes drop controls: 334 px wide shows all; 310 px loses settings and share; 232 px also loses full screen.
- A vertical swipe over the player does nothing inside YouTube, and **the page hosting the iframe receives no touch events at all**. So
  "injected JS in our own host page" cannot see a swipe on the player; only native code or script inside YouTube's frame could.
- Next video in the same player (`loadVideoById`): 0.9 s. A second player that was only **cued**: 0.45 s from play to picture (fast PC line).
- `loop=1&playlist=<same id>` loops cleanly (documented parameter), with a gap of about 0.3 s.

### 1.3 Layouts that comply
iPhone 390 × 844 pt: safe areas 47 top, 34 bottom → 763 usable. Android 360 × 800 dp: about 24 + 24 (gesture bar) → 752 usable, 728 with
three buttons. 9:16 at full width = 390 × 693 / 360 × 640.

| | iPhone | Android | What lives where | Swipe zone |
|---|---|---|---|---|
| **A. "Reels"** (default) | player 390 × 693 at y 47-740; strip 70 pt + 34 home area | 360 × 640 at y 24-664; strip 112 dp | Strip, one row: 2-3 faces (40 pt, speaking ring), mic, message field, 😀, ⋯. Last chat line as a ticker in the strip. Emojis rise **inside the strip** | The strip: a thumb swipe up **starts there and may travel over the video**. Plus small ↑ / ↓ buttons |
| **B. "Rail"** | player 334 × 594, right rail 56 × 594, panel 390 × 169 below | 304 × 540, rail 56, panel 212 | Rail: up to 5 face bubbles + 😀 + mic. Panel: 3 chat lines + input | Rail and panel: both directions. Best swipe ergonomics |
| **C. "Hang out"** | player 296 × 526, column 94 × 526, panel 237 | 264 × 469, column 96, panel 283 | Column: up to 4 camera tiles (86 × 115). Panel: 5-6 chat lines + input | Column and panel |
| **D. Keyboard open** | 844 − 47 − ~336 keyboard − 48 input = 413 → player 232 × 413 | similar | The player shrinks beside the last messages; never covered by the keyboard | none needed |
| **E. Tablet** 820 × 1180 | player about 639 × 1136, column 181; landscape 448 × 796 + 732 wide panel | | Everything fits beside it | column |

Small 16:9 phones (375 × 667): full width would leave nothing, so shrink to 328 × 583 and keep a 64 pt strip. In B and C on narrow phones YouTube itself
drops its settings button; ≥ 334 px keeps all, so A is the cleanest for an auditor. Our panels slide in by **resizing** the player, never by sliding over it.

### 1.4 Where may the swipe be caught?
| Way | Class | Why |
|---|---|---|
| Gesture that begins on our strip / rail / column, even if the finger then moves over the video | **Safe** | The touch belongs to our view where it began; nothing is in front of the player |
| ↑ / ↓ buttons, swipe on the chat panel, auto-advance at the end | **Safe** | Same |
| Native recogniser or pager **behind / around** the web view that also sees swipes starting **on** the player (Android `onInterceptTouchEvent`, iOS pan recogniser on the parent) and passes every tap through | **Grey** | No visual element, and vertical swipes are unused by the player, but it is literally a touch event on the player starting an action. "On the user's behalf" may mean only hidden actions; nobody official says so. Technically works: [Android guide](https://developer.android.com/develop/ui/views/touch-and-input/gestures/viewgroup) [READ]; WebKit bug [210080](https://bugs.webkit.org/show_bug.cgi?id=210080) is resolved [READ] |
| Transparent view on top of the web view | **Forbidden** | In front of the player, blocks its functions |
| `pointer-events:none`, script in YouTube's frame (iOS can do it with `injectedJavaScriptForMainFrameOnly=false`), hiding controls by CSS | **Forbidden** | Modifies / blocks the player |

**Strict advice:** design and test the app so it feels right with the safe zones only (A + B). Leave the grey pager **out of store builds**
(Apple 2.5.19 counts a dormant, undisclosed switch as a hidden feature) and ask YouTube in the audit text (the policy guide itself tells unsure developers to do that). Build it in only after a written yes.

### 1.5 The swipe animation and preloading
- **Two players sliding past each other is fine** if only one plays: pause the old one when the drag starts, start the new one when it is more than half visible
  (better: when it has settled).
- **Preload = one second player, `cueVideoById`, never `playVideo`, never muted pre-play.** Cueing does not request the video itself ([IFrame API](https://developers.google.com/youtube/iframe_api_reference), 3 Dec 2026 [READ]).
- Keep 2 players and recycle them; Google's iOS guide also says to reuse and cue rather than create ([guide](https://developers.google.com/youtube/data/guides/ios_youtube_helper), 12 Nov 2026 [READ]).
- A thumbnail on the incoming page is OK **instead of** the player, not on top of it; the thumbnail stays unmodified.
- `controls=0` is a documented parameter, so not a modification, but the guide dislikes hiding standard features. Not needed: keep `controls=1`.

## 2. App identity ("error 153")
**Rule [READ]:** every embed must identify the client by the HTTP `Referer`. In an app it is `https://<app id>`: the Android package name or the iOS bundle id, lower case.
Error 153 = missing identity (in the API since 9 Jul 2025, [history](https://developers.google.com/youtube/iframe_api_revision_history)).

| Platform | Send |
|---|---|
| Android WebView, our own HTML | `loadDataWithBaseURL("https://com.example.app/", html, …)` |
| iOS WKWebView, our own HTML | `loadHTMLString(html, baseURL: https://com.example.app/)` |
| Either, loading `/embed/ID` directly | add the `Referer` header to the request |
| Both | `playerVars.origin` = the same address without the slash; keep `strict-origin-when-cross-origin` |
| Android extra | WebView sends an attested app id to YouTube by itself (API history, 24 Jun 2024). Do not switch off the Media Integrity API |

**[TEST]** `/embed/ID` without Referer → error 153; with `Referer: https://com.example.testapp/` → plays; own HTML on that address with the IFrame API → plays.
**Do not use `youtube-nocookie.com` in the app** (our website does): it plays [TEST], but YouTube Help says privacy-enhanced mode exists only for websites and apps should use a WebView with
the normal player ([Help](https://support.google.com/youtube/answer/171780) [READ]). Do not fake a desktop user agent: the phone UI must appear (guide).

| Library (checked on GitHub / npm / pub.dev today) | Last release | Identity | State |
|---|---|---|---|
| react-native-youtube-bridge | 2.2.5, 16 Dec 2026 | You set `webViewUrl` = base URL; **default `https://localhost/` is wrong** | Active, small (49 stars), MIT; opens YouTube links outside; has autoplay-blocked and mute events |
| react-native-youtube-iframe | 2.4.1, 1 Jul 2025 | **Default loads the author's github.io page**, so the author's identity is sent; override needed | Slow (102 open issues and PRs); one option fakes an old desktop browser |
| youtube_player_iframe (Flutter) | 6.0.4, 21 Nov 2026 | - | **Marked no longer maintained**; replaced by `youtube_player` 4.0.3 (21 Nov 2026), which sends the app id, waits for half-visible, one autoplay at a time |
| android-youtube-player | 13.1.0, 1 Nov 2026 | Uses the app's package as `origin` since 13.0.0 | Active, 3.7 k stars; README warns background play and altered UI break the terms |
| youtube-ios-player-helper (Google's own) | 1.0.4, Dec 2021 | Not handled | **Archived on GitHub**, though Google's guide still points to it |
| YouTubePlayerKit (Swift) | 2.0.5, 30 Nov 2025 | Bundle id by default | Active; suggests adding the API terms link to Apple's review notes |

**Advice:** our own small HTML page in the OS web view (about what our site already has), with the shared sync engine running **inside that page**. The native side then sends only
room state, and no position polling crosses the bridge.

## 3. Behaviour in phone web views
- **Inline:** iOS needs `allowsInlineMediaPlayback = true` **and** `playsinline=1` ([parameters](https://developers.google.com/youtube/player_parameters), 3 Dec 2026 [READ]).
- **Sound without a tap:** an app may lift the gesture requirement, a website cannot: iOS `mediaTypesRequiringUserActionForPlayback = []`, Android `setMediaPlaybackRequiresUserGesture(false)` (Apple / Android docs [READ]). A real gain over the site. Still listen to `onAutoplayBlocked`: in Low Power Mode an iPhone wants a tap in the player all the same, by WebKit's source, not tried (corrected 28 Dec 2026, see platforms.md).
- **`seekTo`:** goes to the nearest keyframe unless that part is already loaded, up to about 2 s off [READ]. **Rates** 0.25-2 [TEST], change not guaranteed. On iOS volume belongs to the hardware buttons (mute works).
- **Ads:** they play per person and must not be blocked, so people drift; keep the current "someone has an ad" logic. No account in the web view: Google refuses sign-in there, so no Premium. Discord says the same of its own version [WEAK].
- **"Sign in to confirm you're not a bot":** reported in embeds and app web views in 2026 [WEAK, GitHub issues]. Keep the web view's cookies between starts, keep the default user agent, and always offer "Open in YouTube".
- **Not embeddable:** errors 101 / 150. Filter with `videoEmbeddable=true`, consider `videoSyndicated=true` (we do not use it), and skip for the whole room on an error. Age-restricted videos do not play in embeds [READ].
- **Background and lock screen:** YouTube must stop when the app is minimised or the screen locks; the guide names this example. **Trap:** our voice chat will keep the app alive in the background, so the video can keep sounding. Android's `WebView.onPause()` does not stop JavaScript [READ]. Call `pauseVideo()` on every background event and test it with voice on. Ignore lock-screen "play" for YouTube.
- **Picture-in-Picture:** iOS allows it by default in web views [READ]. Turn it off for YouTube: PiP of a minimised app is what the guide forbids [GUESS on the exact PiP reading]. PiP of **our cameras** is fine.

## 4. Where the Shorts come from
- **Still no official Shorts filter or endpoint** in the Data API as of the [21 Dec 2026 entry](https://developers.google.com/youtube/data/revision_history) [READ]. `videoDuration=short` is no Shorts filter either (under 4 minutes, from the older docs). New but not enough: `thumbnails.shortsAspectRatio` (3 Nov 2026) exists only for Shorts with a custom thumbnail.
- **Recognising one:** what we do (upright `player.embedWidth/Height` + ≤ 180 s) is documented and right. Free extra: oEmbed for a `/shorts/` link answers 113 × 200 for upright videos [TEST].
- **Quota [READ, [calculator](https://developers.google.com/youtube/data/determine_quota_cost), 3 Dec 2026]:** 100 `search.list` calls a day in their own bucket (1 each) **+** 10,000 units for everything else. Our code and notes still count a search as 100 of 10,000 units (`yt-usage.ts`, `youtube-audit.md`); it stays safe but underuses the other bucket.
- **Feed design:** curated channels per topic and language → uploads playlist via `playlistItems.list` (1 unit per 50) + `videos.list` for the shape. The undocumented `UUSH…` playlist (only a channel's Shorts) still answers today: 15 of 15 entries were Shorts [TEST]; use as an optimisation with the documented path as fallback. `chart=mostPopular` covers only music, films and gaming since Jul 2025.
- **Projects:** the guide allows one API project for the iOS app and a separate one for the Android app; splitting one product only to gain quota is forbidden. Each client gets its own form. Decide before applying.
- **Storage:** 30 days, then refresh or delete; unchanged for us (the May / June 2026 relaxations are for audited analytics tools).
- **Made for Kids:** the app looks up `status.madeForKids` for videos it embeds and switches off tracking for them (III.E.4.j): 0 extra units (same `videos.list` call).
- **Inside the app:** privacy policy accepted **before** first use and always reachable (naming YouTube API Services, linking Google's policy); YouTube Terms link; our terms bind users to YouTube's.
- **Branding ([guidelines](https://developers.google.com/youtube/terms/branding-guidelines), 15 Dec 2026 [READ]):** new small minimums for Data API use: logo 20 px, icon 12 px high, official small icons to download. Good for a phone row. The logo must be tappable and lead to YouTube.
- **Audit form (opened today; it was unreachable before):** requires privacy, home and terms screenshots; **player / embed screenshots** for mobile apps; a separate justification for `search.list`; the client must show "significant independent value". Developers report weeks of silence after answering; one 2026 report's two findings were project numbers and wrong YouTube branding ([forum](https://discuss.google.dev/t/youtube-api-compliance-review-silent-for-4-weeks-after-remediation-4-unanswered-follow-ups-pii-removed-by-staff/388185), Aug 2026, one case).

## 5. Money and stores
- **Never:** charge for watching, or put a video behind an action or reward; ads on or in the player; ads on a screen whose value is only YouTube data; downloads; sound only; background sound; re-streaming YouTube through our screen share or calls (all Developer Policies III.F-I / guide [READ]).
- **Allowed:** selling or giving away the app, donations, paid features that are clearly ours (not "watch"). An ad-free / paid room size is a grey topic; not needed now.
- **Name:** no "YouTube", "YT" or its logo in the app name, icon or store title; "works with YouTube" in the description is fine. Do not imitate the look of YouTube Shorts.
- Apple guideline 5.2.2 / 5.2.3 (already in `mobile-app.md`): the official embed plus these terms are our permission; put the terms link in the review notes.

## 6. Precedents
| Case | What it shows |
|---|---|
| **Musi** (free music app on top of YouTube): removed by Apple in Sept 2024 after complaints from YouTube and the music industry; its lawsuit was dismissed for good in March 2026, Apple may delist without cause ([TorrentFreak](https://torrentfreak.com/court-dismisses-musis-apple-lawsuit-sanctions-law-firm-for-baseless-claims/) [READ, secondary]) | One YouTube complaint can end an iOS app and there is no legal way back |
| **Rave** (watch together): off the App Store since Aug 2025, suing since May 2026 ([MacRumors](https://www.macrumors.com/2026/05/07/apple-rave-app-store-lawsuit/) [READ, secondary]) | Reported issue was moderation, not the embed |
| **SyncUp** (updated 16 Dec 2026, 5 K+) and **Sync Player** (updated 23 Dec 2026, 10 K+) on Google Play [READ] | Small sync apps with YouTube live there today. Sync Player sells PiP and ad removal: not a model |
| **"SyncTogether"**: a search excerpt describes shared Shorts in a portrait player; its Play page answers 404 today [WEAK] | The idea is not unique; why the page is gone is unknown |
| Swipeable Shorts feeds with the official embed | Found only as website plugins (Smash Balloon) [WEAK]; **no confirmed app** that does it, and no documented takedown for a swipe gesture or an overlay |
| **Discord Watch Together** | Alive on phones, uses YouTube's embedded player, no login ([support FAQ](https://support-apps.discord.com/hc/en-us/articles/26502500234519-Watch-Together-FAQ), excerpt only [WEAK]); own agreement with YouTube |
| **Google Meet co-watching** | Its YouTube help page is gone and the Meet ones redirect to "add-ons"; the Live Sharing SDK page redirects too [READ]. Looks retired [GUESS] |

## 7. TikTok and Instagram
**TikTok: yes, in the same layouts.** [Embed Player](https://developers.tiktok.com/doc/embed-player), 16 Dec 2026 [READ]:
- `seekTo`, play, pause, mute and time events are now all in the official table (earlier note: "only in the example"). Also new: playlists of up to 20 posts in one player, `controls=0` and single-control switches as documented options, better error codes, and a **per-domain usage limit** that can block the player for a while.
- No speed control. Still no search or trending source: people must paste or share links.
- [Developer Terms](https://www.tiktok.com/legal/page/global/tik-tok-developer-terms-of-service/en) (26 Dec 2025 [READ]): no commercial purpose without written consent, no competing with or replicating TikTok, no unlisted uses, attributions stay. No "nothing in front of the player" rule was found, but treat it like YouTube. **Keep TikTok a guest in the queue, not a TikTok feed.** Ads or paid features next to it would need consent.
- The older "Embed Videos" is to be deprecated; we already use the right player.

**Instagram Reels: no.** The [oEmbed page](https://developers.facebook.com/documentation/instagram-platform/oembed) (15 May 2026 [READ]) gives a display card only; it documents no play, pause, seek or time events, forbids other uses of the content, and excludes private accounts. Offer "open in Instagram" at most.

## 8. Decision table
| Idea | Status | Rule | What we do |
|---|---|---|---|
| 9:16 player at full width, our UI only outside it | **Allowed** | RMF size, overlays | Layout A default, B / C on demand |
| Player box over the entire screen (letterboxed) | Allowed, useless | RMF | No room for our UI or a swipe zone; skip |
| Zooming / cropping the player to fill 844 pt | **Forbidden** | III.I.6 | Never |
| Chat, faces, emojis, toasts, countdown over the video | **Forbidden** | RMF overlays | Strip, rail, column |
| Our own play / mute button over the player | Grey (guide accepts, RMF forbids) | Guide vs RMF | Do not; YouTube's own are enough |
| Swipe starting on our strip / rail | **Allowed** | - | Main gesture |
| Swipe starting on the player, native, no layer | **Grey** | RMF "Mouseovers" | Not in store builds; ask in the audit |
| Transparent layer, `pointer-events:none`, script in YouTube's frame | **Forbidden** | RMF, III.I.6 | Never |
| Two players visible during the animation, one playing | **Allowed** | RMF autoplay | Pause old, start new at > 50 % |
| Cueing the next video off screen | Allowed | III.I.9 (nothing plays) | One spare player |
| Muted pre-play off screen | **Forbidden** | RMF autoplay, III.I.9 | Never |
| Everybody lands on the same Short with sound | Allowed with consent | III.C.2, III.I.2 | One sentence + button when joining |
| Loop | Allowed | documented `loop` + `playlist` | Use it; sync by position within the video |
| `controls=0` | Grey | documented vs guide | Keep controls on |
| `youtube-nocookie.com` in the app | Grey | YouTube Help: websites only | Use `www.youtube.com` with the app id |
| YouTube sound with the app in the background / locked, PiP | **Forbidden** | III.I.9, guide | Pause; only our voice chat goes on |
| Bare Shorts feed without a room | **Risky** | III.I.1 | The room features stay visible; no solo "Shorts clone" as the selling point |
| youtube.com itself in a web view | **Forbidden** for sync | III.F.1, ToS | Never (`mobile-app.md` §3.1) |
| Feed from searches | Allowed, not workable | 100 calls a day | Channels and playlists |
| Ads on or around the player, paid watching | **Forbidden** | III.F.3, III.G.1 | Never |
| TikTok embed, synced | **Allowed**, non-commercial | TikTok Developer Terms | Guest in the queue, same layouts |
| Instagram Reels synced | **Not possible** | no player API | Link out |

## What could not be checked
- **No real phone.** All [TEST] lines are Chromium with a phone viewport. On an iPhone and an Android phone still to test: Referer via `baseUrl`, sound without a tap, gestures around the web view, background + voice chat, memory with two players, the bot check, ads.
- How YouTube reads its touch rule for a swipe; no official or public answer found.
- Discord's support pages (unreachable from this network), Apple's store pages, why the "SyncTogether" page is missing.
- Autoplayed embeds and views: YouTube Help says they do not count, the Aug 2026 API notes say views include autoplay. Unresolved; no effect on the design.

## Sources
Linked in place. Rule pages: RMF, Developer Policies, policy guide, branding guidelines and [terms revision history](https://developers.google.com/youtube/terms/revision-history) (15 Dec 2026), [YouTube Terms](https://www.youtube.com/t/terms) (5 Jan 2022, embeds explicitly allowed),
[quota and audits](https://developers.google.com/youtube/data/guides/quota_and_compliance_audits) (23 Nov 2026), [audit form](https://support.google.com/youtube/contact/yt_api_form). Libraries: their GitHub repositories, npm and pub.dev, 23 Dec 2026.
