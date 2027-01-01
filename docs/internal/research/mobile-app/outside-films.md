# Films from outside sites on a phone: impossible, forbidden, or allowed?

_Research note, 23 Dec 2026. Store listings were read live today (Apple's public catalogue API, Google Play pages, US
storefront). Not legal advice. Tags: **[READ]** opened the page, **[WEAK]** secondary / excerpt / one source,
**[GUESS]** inference, needs a device test. Source codes such as [A1] are listed at the end._

## Verdict
1. **It is not impossible.** An app can open a site in its own web view and drive that page's `<video>`, also inside
   cross-origin iframes, on both platforms [READ]. That is easier than on desktop.
2. **It is not an automatic ban either.** At least seven apps whose listings describe it are in the US App Store today, one
   advertising "any website without restriction"; Google Play has the same picture [READ listings; the web-view method is inferred]. The owner's suspicion is half right.
3. **It is against the written rules** wherever the site's terms don't permit it (Apple 5.2.2; Google "Device and Network
   Abuse"). It is tolerated until someone complains. Then Apple can remove the app "with or without cause" [WEAK, press on
   the Musi ruling], and Rave lost its **whole developer account**, not only the app [READ, Rave's own complaint].
4. **For us: do not build it (method a).** One app, one account and one student carry the whole product. A strike there would
   also take down Shorts, games and voice.
5. **There is a clean way to real sync of outside films on phones: a browser extension** (Safari extension on iPhone / iPad,
   Firefox and Edge on Android). Extensions that control any web video are live in the App Store [READ].
6. **For everyone else on film night:** film on the computer or TV, phone as second screen (d), plus our existing hand sync (e).
7. Correction to our older notes: they say Netflix in a phone web view "simply doesn't play". That is too strong now (section a).

## What actually happened to others

| App | What it did | What happened | Lesson |
|---|---|---|---|
| **Rave** | Netflix, Disney+, YouTube, Drive inside the app; **public rooms with strangers** | iOS app removed **13 Aug 2025** for "dishonest or fraudulent activity"; developer account terminated **19 Dec 2025**; push died in minutes; 91.2% of iOS users lost by Apr 2026 (Rave's claims) [READ, P1]. Apple to Reuters: "hosting and sharing pornographic and pirated content", plus CSAM complaints, after repeated notices [READ, P2]. Rave denies it and sued 7 May 2026; US case moved to N.D. California in Nov 2026; no merits ruling found [WEAK, P3]. **Google Play: still live**, 50M+ installs, 4.4★, updated 21 Dec 2026 [READ, S1] | The stated cause was **content and strangers**, not the web view. Google did not follow Apple |
| **Musi** | Free music app playing YouTube | Removed Sep 2024 after a YouTube terms complaint; suit dismissed **with prejudice**, Mar 2026: Apple may delist with or without cause [WEAK, P4] | No legal recourse against a removal |
| **Juno** | A web view of youtube.com with changed CSS, no ad blocking, no API | YouTube told Apple it "modifies the website in a way they don't approve of"; removed 1 Oct 2024 [READ, developer's post, P5] | **The closest precedent to method a:** one web view, one injected change, one complaint |
| **Downloader** (Android) | A plain browser + file downloader | Google removed it in May 2023 because its browser could open a piracy site; back after about 3 weeks, 47% of active users lost; removed again Nov 2023 [READ, P6, P7]. Live today, 50M+ installs [READ, S2] | A neutral tool does get hit, and on Google it can come back by counter-notice |
| **Teleparty** | In-app login to services | Live on both: iOS 2.7★ / 960 ratings, Play 3.7★ / 5M+ installs; both updated Dec 2026 [READ, S3] | Tolerated. Complaints are about quality: videos won't play |
| **Hearo** | Same | Live: iOS 4.3★ / 8.6K, updated 15 Dec 2026; Android updated Feb 2026 [READ, S4] | Same; reviews describe freezes and stutter |
| **Watch Together** (Insta Connect) | Advertises "any website without restriction" | Live on iOS since **2017** (updated Nov 2026, 2.7★, 113 ratings) and Play (500K+) [READ, S5] | Enforcement is uneven, not absent |
| **Sync Player, Turtle, Watchly, BeatON, SyncUp** | New in Oct 2025 – Oct 2026; services and / or web links | All live, updated Dec 2026 [READ, S6] | 2026 is a wave of small watch-party apps (Apple 4.3(b) "indistinguishable" risk for ours) |
| **Web Video Caster** | Browser that finds videos on any page and casts them | Live: Play 50M+ / 2.4M reviews, iOS 4.8★ / 72K [READ, S7] | A generic "any site" browser can survive for years |
| **Kimi, similar 2024 apps** | Pirate catalogues disguised as games | Removed; Kimi's developer expelled [WEAK, P8] | Piracy app: different category |
| **Showbox** | Pirate film app | Site operators and an APK host paid $150,000 each (2019–20); none of these was a tested merits ruling [WEAK, P9] | Money risk falls on promoters |
| **Cinemana / Shabakaty** (Iraq) | Unlicensed streaming by an ISP | Named in rights-holder and US government piracy lists [WEAK, P10]; no app-store takedown found | Piracy app |
| **Telegram** | User content | Removed for about 40 min on 3 Aug 2026 over one user's CSAM [WEAK, P11] | User content is Apple's fastest trigger, whatever the size |

## The rules that decide
- **Apple** guidelines, last updated 16 Oct 2026 [READ, A1]:
  - **5.2.2:** you must be permitted by the third-party service's own terms; authorization is to be provided on request.
  - **5.2.3:** no illegal file sharing, no saving media; streaming "may also violate Terms of Use".
  - **2.5.6:** web browsing uses WebKit (fine). **4.2:** more than a repackaged website. **4.3(b):** stricter since June 2026.
  - **1.2:** filter, report, block and contact for user content; "random or anonymous chat" may be removed without notice.
  - **5.6:** account termination for misleading or repeated bad conduct.
  - **4.4.2:** Safari extensions are allowed; don't claim more sites than "strictly necessary".
- **Google Play** [READ, G1–G4]:
  - IP policy: no app that induces infringement; its "don't" example is "unauthorized streaming".
  - Device and Network Abuse: a violation is using a service "in a manner that violates its terms of service"; also a WebView
    with an added JavaScript interface that loads untrusted web content.
  - Spam: no app whose primary purpose is a web view of someone else's site without permission.
  - User content: terms, reporting, blocking, moderation.
- **The services' terms:** Netflix (10 Apr 2026) forbids automated access and to "insert any code or product" [READ, T1]. YouTube
  allows showing videos through its embeddable player and forbids interfering with the service [READ, T2]. So for these two, 5.2.2
  is failed on paper.

**Copyright, what is known.**
- US: the Supreme Court (*Cox v. Sony*, 25 Mar 2026) narrowed contributory liability to **inducing** infringement or a service
  **tailored** to it [READ, L1]. Good for neutral tools, bad for anyone who advertises pirate films.
- EU: *Filmspeler* (2017) found the seller of a player with add-ons linking to illegal streams liable, given his full knowledge and
  advertising [WEAK, L2].
- Turkey: I could not establish a clear rule for a neutral sync tool. Statutes to ask a lawyer about: law 5846 and law 5651 [WEAK].
- In practice stores act on complaints, not verdicts. The legal win does not bring the app back.

## Methods one by one

### a. In-app browser + injected script, any site
- **Possible on both** [READ, D1, D2]. iOS: `WKUserScript` can inject into all frames. Android: `addDocumentStartJavaScript`
  runs in any frame matching its origin rules, and `*` matches every origin.
- **DRM:**
  - Android: a site may use encrypted media after the app grants `RESOURCE_PROTECTED_MEDIA_ID` [READ, D3].
  - iOS: a WebKit bug report says FairPlay works in WKWebView on iOS [WEAK, D4].
  - Netflix officially supports browsers on computers, iPad and Quest, not phones [READ, T3], yet Rave, Teleparty, Turtle and Hearo
    list Netflix on phones. Probably by presenting themselves as a computer or iPad [GUESS]. It breaks often: reviews describe
    broken Disney+ and freezes [READ]. Sync Player lists Netflix on iOS but **not** on Android [READ].
- **What breaks:** Google refuses its sign-in in embedded web views [READ, D5]; pop-ups and ads become ours to handle (blocking them
  adds a second conflict); sites can refuse web views; every site change is our bug.
- **Policy:** iOS fails 5.2.2 for any service whose terms forbid it; Google fails the terms clause, and pirate sites the IP policy.
- **Verdict: possible, against the rules, sometimes tolerated. No.** Our extra reasons: we are a YouTube API client with an audit
  ahead, and a public repo shows exactly what the app does.

### b. The same, limited to permitted sources
Split it, because the sources differ:

| Source | How | Verdict |
|---|---|---|
| Vimeo, Dailymotion, Twitch, PeerTube | their **official embed players**, never their website in a web view | allowed under each player's terms; these are website features, the app inherits them |
| Internet Archive, Wikimedia Commons | direct files, our own player | allowed; check each item's licence |
| Link the user pastes (`.mp4`, `.m3u8`) | our own player (native AVPlayer / ExoPlayer is best) | allowed in practice: SyncUp, WatchBuddy, VLC are live [READ, S6, S8]. Neutral wording |
| Own **Jellyfin** server | its API and stream, user's address and login | allowed in practice (Jellyfin has official apps in both stores [READ, S8]); small audience |
| **Plex** | — | weak: Plex dropped Watch Together from its new apps in 2025 [READ, P12]. A gap, but its API terms were not checked |

**An allow-list makes our app easy to explain to a reviewer; that is its main value.** No general address bar.

### c. Phone browser extensions: the real answer to "what the desktop extension does"
| Browser | State, Dec 2026 | For us |
|---|---|---|
| **Safari, iPhone / iPad** | Web extensions ship inside an App Store app. "Playbar" (Nov 2026) and "Vidimote" (since 2021) control any web video; Tampermonkey is live too [READ, S9]. On iOS the background page must be nonpersistent [READ, A2] | **Possible and allowed.** Same code family as ours, packaged with the app |
| **Firefox for Android** | Open to any compatible add-on since 14 Dec 2023 [READ, E1] | Possible and allowed, no Google Play review; few users [GUESS] |
| **Edge for Android** | Built-in list of about 20; search across thousands appeared behind a flag in beta 143, Nov 2025 [READ, E2]. State today not confirmed | Test our extension; ask Microsoft for listing later |
| **Chrome on Android phones** | **No extensions**; Google's work targets Android PCs only (6 Aug 2026) [READ, E3] | Most Android users can't be reached this way |
| **Googlebook OS laptops** (was "Aluminium") | Same extension platform as desktop Chrome, few differences [READ, E4] | Our desktop extension should run there; one test |
| Samsung Internet | Own add-on store [WEAK] | Skip |
| Orion (iOS) | Beta support for Chrome and Firefox extensions, few work fully [READ, E5] | Skip, or a free test |
| Kiwi | Discontinued in 2025 [WEAK]; gone from Play [READ, S8] | Dead |

- **Why it is safer than (a):** the film stays in the user's own browser with their own login, and we ship a tool, not a viewer. The
  services' own terms stay between the user and the service.
- **Limits on iPhone:** the user must enable the extension in Settings and grant each site; a video in the native fullscreen player
  hides our room layer; Netflix does not support phone browsers [READ, T3]. The first two [GUESS] need a device test.
- **Our manifest asks for `<all_urls>`** [READ, repo]. For Safari, ask per site or on tap (4.4.2).

### d. Phone as second screen
Film on the computer (our extension) or TV; phone gives chat, voice, faces, reactions, queue and remote control. The server already
holds the room state, so this is a view, not new technology. No third-party content on the phone, so no 5.2.2 question; only the
user-content duties (1.2). **Possible and allowed on both; the best value for film night.**

### e. Hand sync
We already have the rules (`packages/shared/src/hand-sync.ts`): ready ticks, server-timed "Go" 3.5 s after the press, "pause everyone"
with a typed time. Accuracy is about a second because people press play themselves.

| Add-on | Android | iOS |
|---|---|---|
| Countdown, sound, vibration, notification | allowed | allowed (background work only for its real purpose, 2.5.4) |
| Friends' faces floating over the Netflix app | our own picture-in-picture, no special permission [GUESS] | Apple has a PiP API for **video calls** [READ, A3]; faces only, not a countdown trick (2.5.1) |
| Bubble over other apps (`SYSTEM_ALERT_WINDOW`) | possible, user approves in Settings [READ, G4]; heavy permission, avoid | impossible |
| Read / control another app's playback | **possible**: an enabled notification listener may get other apps' media sessions [READ, D6]; whether Netflix exposes position and seek is unknown. No Play rule naming this was found, but it means reading **all notifications** | impossible |
| Accessibility service pressing play | possible; Play wants a declaration, disclosure and the narrowest API [READ, G4] | impossible |

- **Verdict: allowed; keep it simple.** Don't use notification access or accessibility: the trust cost is bigger than one second of sync.
- **Open risk:** our voice while the Netflix app plays. Reports say iOS lowers or even silences other audio during a Discord call
  [WEAK, D7]. This decides whether "call over Netflix" is possible, so **test it first**.

### f. Screen share of the film
- iOS: FairPlay video is automatically blacked out in recordings [READ, A4]. Android: windows with `FLAG_SECURE` stay out of captures
  [READ, D8], and Play tells apps to respect that flag [READ, G2]. So paid services give a black picture.
- Unprotected films would be **re-broadcast** to others: the worst copyright position of all methods, plus upload × viewers in our mesh.
- **Verdict:** a normal "share my screen" is allowed; never present it as a way to watch films. A phone can *receive* a share.

### g. Files on the phone
- **Everyone has their own copy** (like Syncplay): possible and allowed. An unofficial Syncplay client is on Play, updated 17 Dec 2026
  [READ, S8]. Matches our proposed card **CR7** ("Local file together, nothing uploaded").
- **One person streams their own file, peer-to-peer:** SyncUp does it on phones (iOS since 8 Oct 2026). A newcomer, "Watch Party –
  Watch Together" (iOS, 17 Dec 2026), sends the file straight to the friend, no account, no ads, English and **Turkish** [READ, S6].
- Exposure: sending a copyrighted film is the user's act, but 5.2.3 forbids facilitating illegal file sharing. Word it as "your own
  videos", small rooms, nothing stored. **Own-copy sync first; P2P later.**

### h. SharePlay and Google's equivalents
- **SharePlay** syncs *our app's own* activity; each participant needs our app (and their own subscription for paid content) [READ,
  A5]. It does **not** open Netflix or a website for us. Apple-only, on FaceTime / Messages. A nice iOS extra later.
- **Google Meet:** co-watching lives in the Meet Add-ons SDK (supported); the separate Meet Media API closes on 15 Jan 2027 [READ,
  M1]. The add-on needs Meet and plays the add-on's own content. Not useful. No Android system equivalent of SharePlay found.

### i. Casting to the TV
Chromecast's Default Media Receiver plays our direct files without registration [READ, C1]; AirPlay is a switch in WKWebView [READ,
A6] and built into AVPlayer. Only for sources we may play (b, g). YouTube casts from its own app. **Allowed; good extra, not the core.**

## Summary table

| Method | Android technical | Android policy | iOS technical | iOS policy | Verdict |
|---|---|---|---|---|---|
| a. Any site in our app | yes; DRM shaky | against terms / IP rules, loosely enforced | yes; DRM shaky | 5.2.2 fails, loosely enforced, account risk | **No** |
| b. Permitted sources, pasted links | yes | ok | yes | ok if permission can be shown | **Yes** |
| c. Browser extension | Firefox yes, Edge partly, Chrome no | ok (add-on stores) | Safari yes | ok (4.4.2) | **Yes, second step** |
| d. Second screen | yes | ok | yes | ok | **Yes, first** |
| e. Hand sync | yes | ok; avoid listener / accessibility | yes, app must be opened to press | ok | **Yes, first** |
| f. Screen share | yes, DRM black | ok as a generic tool | yes, DRM black | ok as a generic tool | Not for films |
| g. Local files | yes | ok | yes | ok; 5.2.3 wording | **Yes** (CR7), P2P later |
| h. SharePlay / Meet | Meet only | n/a | own app only | ok | Later extra |
| i. Cast / AirPlay | yes | ok | yes | ok | Later extra |

## One paragraph for the owner (to translate)
> Watching a film from any website inside our phone app is technically possible, and some small apps do it today. But the stores' rules
> say an app may only show another site's videos if that site allows it, and sites like Netflix don't. The stores often look away until
> somebody complains; then they can delete the app, and with Apple the whole developer account, and a US court has said Apple doesn't
> even need a reason. So it is not "impossible"; it is "possible but forbidden", and we would be risking the entire app for one feature.
> What is possible **and** allowed: the film plays on the computer or TV and the phone becomes the chat, camera, voice and remote; or
> everybody opens the film in their own app and our app counts down "3-2-1, play"; or you watch your own video files and free, legal
> films together. For real automatic sync on phones there is a clean way too: a small extension for Safari on iPhone and for Firefox on
> Android, like the one we have for Chrome.

## The replacement: "film night" for phone users
1. **One question when a film link is opened on a phone: "Where is the film playing?"** → On a computer / TV · On this phone in its own
   app · A file I have.
2. **On a computer / TV → second screen.** Phone joins by QR code; full-screen chat, friends' faces, big reaction buttons, play / pause /
   −10 s, a dimmed "cinema" look, screen kept awake. The film's position is shown live from the room.
3. **On this phone → hand sync, upgraded.** Open the service's app → "✅ Ready" → countdown with sound and vibration that also reaches
   people who have already switched apps → friends' voices or faces in the small video-call window **if** the audio test passes.
   "Pause everyone" arrives as a notification.
4. **A film we may play → full sync in the app:** pasted links, own files (CR7), Internet Archive, Vimeo / Dailymotion / Twitch players,
   with Cast / AirPlay later.
5. **Step two after launch: the Safari extension** inside the same iOS app, then Firefox for Android.
6. **Rules to write down:** no address bar and no web view of other people's sites; no public rooms; no film or service names in the
   store text beyond what really works; report / block / filter before the first submission.

**Tests before promising anything:** our call while the Netflix app plays (iPhone and Android); our faces in PiP over a full-screen film;
our desktop extension in Edge / Firefox for Android; a Safari extension build on a real iPhone, with fullscreen.

## What could not be checked
- No app was installed: how Netflix is made to work on phones, and whether each "any website" app injects scripts, is inferred from
  their descriptions.
- iOS audio behaviour, native fullscreen hiding our layer, PiP over Netflix, Netflix's Android media session: need devices.
- How many method-a apps were *rejected* (only survivors are visible). Apple's forum threads on 5.2.2 / 5.2.3 did not load; excerpts
  show rejections asking for proof of rights [WEAK].
- Downloader's return after the second removal: seen only as live today. AppleInsider's Rave piece and the Musi ruling PDF refused access.
- Dailymotion, Twitch and Plex app terms; the Turkish legal position (ask a lawyer before launch).

## Vimeo's search and internet radio in our app (card APP57, rules read 1 Jan 2027)

| Service | What its pages say | What we do |
|---|---|---|
| **Vimeo, the API** (Developer Addendum, 9 Mar 2026 [READ]; Terms, 1 Jan 2027 [READ, two thirds]) | Data of the API may be used only to power the app's own features (4.1) and kept only as long as that needs (4.1); no fee from people (3.5); a public privacy policy (4.6); no training of AI with it (4.2) | The same search the website has, over our server: public videos that may be embedded, kept a day by the words; title, maker and picture stand in the list of results and nowhere else |
| **Vimeo, the player** (3.4) | Nothing of it may be changed, covered or taken away: logo, controls, sharing; no ads before, during or after | Its own player whole, as since APP44; nothing of ours over it |
| **Vimeo, the name** (6, 3.3) | Not in the app's name, branding or promotion; "Vimeo" as plain words is allowed; never as if they stood behind us | The word stands on the switch of the search and under the results, no logo; not in the store's texts |
| **Radio Browser** (api.radio-browser.info [READ]) | Its list is in the public domain and may be used "in free and non free software"; it asks for a speaking User-Agent and likes to be told of clicks | Our server asks it, with our name; a person's phone never does. Clicks are not told: that would need the station's number, which the room does not keep |
| **The stations** | Nothing read: each stream belongs to its station | The phone plays the station's own public address, as a browser does; nothing is recorded, changed or passed on. A station that asks goes out (`terms.html#abuse`) |
| **Google Play, intellectual property** [READ] | The app needs the rights to the content **in** it; streaming is named only for copies people may not make | No station is built in or recommended, no station logos, no recording |

Not found on any page read: a rule on how long thumbnails may be kept, on sound without picture, on apps like ours. The pages
`vimeo.com/api_license_addendum` and `developer.vimeo.com/guidelines` no longer have any text; the Brand Guidelines were not read.
Sources: vimeo.com/legal/service-terms/api.md, vimeo.com/terms, api.radio-browser.info (and `/howto`),
support.google.com/googleplay/android-developer/answer/9888072.

## Sources (all read 23 Dec 2026 unless dated)
**Rules and docs.** [A1] developer.apple.com/app-store/review/guidelines (16 Oct 2026); June change: macrumors.com/2026/06/09/app-store-guidelines-low-quality-apps ·
[A2] developer.apple.com/documentation/safariservices/optimizing-your-web-extension-for-safari · [A3] …/avkit/adopting-picture-in-picture-for-video-calls ·
[A4] developer.apple.com/library/archive/qa/qa1970 · [A5] …/documentation/groupactivities and …/design/human-interface-guidelines/shareplay ·
[A6] …/webkit/wkwebviewconfiguration/allowsairplayformediaplayback · [G1] support.google.com/googleplay/android-developer/answer/9888072 (IP) ·
[G2] …/16559646 (device and network abuse) · [G3] …/9899034 (spam), …/9876937 (user content) · [G4] …/16558241 (permissions), …/10964491 (accessibility) ·
[D1] developer.apple.com/documentation/webkit/wkuserscript · [D2] developer.android.com/reference/androidx/webkit/WebViewCompat ·
[D3] developer.android.com/reference/android/webkit/PermissionRequest · [D4] bugs.webkit.org/show_bug.cgi?id=284841 (17 Dec 2024) ·
[D5] developers.google.com/identity/protocols/oauth2/policies · [D6] developer.android.com/reference/android/media/session/MediaSessionManager ·
[D7] discussions.apple.com/thread/256192037, support.discord.com/hc/nl/articles/360002478332 (excerpts) ·
[D8] developer.android.com/reference/android/view/WindowManager.LayoutParams · [C1] developers.google.com/cast/docs/registration ·
[M1] developers.google.com/workspace/meet/release-notes · [T1] help.netflix.com/legal/termsofuse (10 Apr 2026) · [T2] youtube.com/t/terms (15 Dec 2023) · [T3] help.netflix.com/en/node/30081
**Precedents.** [P1] Rave v. Apple complaint, 7 May 2026: cdn.saverave.com/legal (one party's claims) · [P2] Reuters via thestar.com.my, 8 May 2026 ·
[P3] pymnts.com "apple-wins-bid-to-move-rave…", macobserver.com, Nov 2026 (excerpts) · [P4] 9to5mac.com/2026/03/17 (Musi), macrumors.com/2026/03/18 ·
[P5] christianselig.com/2024/10/juno-removed · [P6] aftvnews.com (May and Nov 2023) · [P7] torrentfreak.com/google-bans-downloader-again… (28 Nov 2023) ·
[P8] engadget.com, macrumors.com 2024/11/04 (excerpts) · [P9] torrentfreak.com Showbox reports 2018–2020 (excerpts) · [P10] torrentfreak.com notorious-markets reports, MPA 2025 submission (excerpts) ·
[P11] macrumors.com, aljazeera.com, 4 Aug 2026 (excerpts) · [P12] androidauthority.com/plex-watch-together-removed-3529939 ·
[L1] supremecourt.gov/opinions/25pdf/24-171_new_3dq3.pdf · [L2] C-527/15, 26 Apr 2017: ipkitten.blogspot.com, merlin.obs.coe.int
**Browsers.** [E1] blog.mozilla.org/addons/2023/11/28 · [E2] androidauthority.com/microsoft-edge-chrome-extensions-upgrade-3614551 (Nov 2025) ·
[E3] androidauthority.com/google-chrome-missing-features-android-3690595 (6 Aug 2026) · [E4] developer.chrome.com/docs/extensions/how-to/googlebook · [E5] help.kagi.com/orion/browser-extensions/ios-ipados-extensions.html
**Store listings.** [S1] Play com.wemesh.android; App Store id929775122 = 404 / absent · [S2] Play com.esaba.downloader · [S3] id1620026075, com.teleparty.android ·
[S4] id1385627895, live.hearo · [S5] id1230854709, com.instaconnect.android · [S6] Sync Player id6754025100, Turtle id6756984703, Watchly id6774012972, BeatON id6809035623, SyncUp id6800900406,
WatchBuddy id6758553756, Watch Party – Watch Together id6823207537 · [S7] com.instantbits.cast.webvideo, id1400866497 · [S8] com.yuroyami.syncplay, org.jellyfin.mobile, id1480192618 (Jellyfin), id650377962 and org.videolan.vlc (VLC), com.kiwibrowser.browser = 404 ·
[S9] Playbar id6827069413, Vidimote id1585702412, Tampermonkey id6738342400
**Our repo.** `docs/internal/research/{mobile-app,competitors-how,no-extension-films,no-extension-sync,more-players}.md`, `competitors/rave.md`, `packages/shared/src/hand-sync.ts`, `apps/extension/build.mjs`, `docs/internal/cards-proposed.md` (CR7).
Corrections to them: Rave's *account* ended 19 Dec 2025 (not Aug); Netflix in phone web views is offered by several live apps, unreliably.
