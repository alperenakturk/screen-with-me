# Apple: what is required and what can get us rejected (23 Dec 2026)

Marks: **[READ]** primary page opened · **[WEAK]** secondary source, one source, or a search excerpt · **[GUESS]** my inference. Guideline numbers refer to the App Review Guidelines, last updated 16 Oct 2026 [S1].

## Verdict

1. **Approvable.** Watch-together apps with YouTube, chat and voice are in the US store today, several of them new in Oct-Dec 2026 [READ, S20]. The category is allowed, but crowded.
2. **The four real rejection risks**, in order: moderation (1.2), third-party video rights (5.2.2 / 5.2.3), "a website in a shell" (4.2) plus "another one of these" (4.3), hidden or incomplete things (2.1, 2.3.1, 2.5.19).
3. **v1 should leave out:** the free in-app browser for any site, internet radio, any donation button or link, the Test Lab, any public room list or stranger matching. Each removes a known rejection reason.
4. **v1 must add things we do not have:** a block that also covers voice and camera and holds in every room, a filter for text and images, terms accepted before first use, delete-my-data. Today the repo has report, kick, ban, host message delete and a per-room "Block for me".
5. **Law is a bigger surprise than Apple.** A Turkish regulation in force since 1 Nov 2026 requires age checks for "social network providers" with no size threshold, and forbids swipe-fed visual content for ages 15-17. California requires an age signal from 1 Jan 2027. Neither is settled for a tool like ours.
6. **Time:** Apple says 90% of reviews finish in 48 hours; developers in 2026 report weeks. Enrolment from Turkey also fails often. Start enrolment now; a mid-January launch on iOS is unlikely, February is possible [GUESS].
7. **Money:** 99 USD a year, no waiver for an individual student. No Mac is needed, but an iPhone or iPad is.

## 1. Is it a real app? (4.2, 4.3, 4.7, 2.5.x)

| Rule | What it says | What it means for us |
|---|---|---|
| 4.2, 4.2.2 [READ] | Must be more than "a repackaged website"; not mainly web clippings, aggregators or link collections | Native navigation, room, chat, voice, share sheet, universal links, haptics, tablet layout. The YouTube player may be a WebView; the room may not be. Forum reports say adding push or sharing to a web shell did not save it [WEAK] |
| 4.2.3(i) [READ] | Must work without another app | No "install the desktop extension first" screens |
| 4.3(b) [READ, clarified 8 Jun 2026] | Do not submit what is indistinguishable from widely available apps | Lead with what others lack: Shorts swiped together, table games beside the film, no account, joins with web users. Say it in the first screenshot and in the review notes |
| 4.7 [READ] | Covers HTML5/JS mini apps and games "not embedded in the binary" | Our own games **bundled in the binary**: 4.7 does not apply [GUESS from the wording]. Loaded from our server into a WebView: it does, with filter/report/block, an index with links (4.7.4), age limits (4.7.5), no native APIs exposed (4.7.2). **Bundle them** |
| 2.5.2 + developer agreement [READ] | Self-contained; no downloaded code that changes features. Interpreted code may be downloaded if it does not change the app's primary purpose or bypass security | Over-the-air JS updates (EAS Update): bug fixes and text yes, new features no; those go through review. In March-April 2026 Apple blocked updates of several "vibe-coding" apps under 2.5.2 [WEAK, S30] |
| **2.5.19** [READ, new 16 Oct 2026] | No hidden, dormant or undocumented features; trying to hide them can mean removal and account termination | **The Test Lab and its code entry must not be compiled into the release build.** Server switches that turn on an undisclosed feature count too |
| 2.3.1(a) [READ] | New features described specifically in the review notes | Keep a notes template per release |
| 2.5.4 [READ] | Background modes only for their real purpose | `audio` mode for a live voice call is legitimate. `voip` push requires CallKit [READ, S15]; skip it in v1. **YouTube must pause in the background**: YouTube forbids a player the user cannot see [READ, S17] |
| 2.5.14 [READ] | Consent plus a clear visible/audible sign while recording camera, mic or screen | On-screen "mic on / camera on / sharing" state, for the others too |
| 2.5.5, 2.5.9 [READ] | Works on IPv6-only networks; does not break system behaviour or links | Test the room and WebRTC on IPv6-only |
| 2.5.6, 2.3.10, 4.5.6 [READ] | Browsing uses WebKit; no other platforms' names in app or metadata; Apple emoji not embedded | WKWebView is fine; no "also on Android" in iOS texts |

## 2. User content (1.2)

**Required** [READ, S1]:
1. A method for filtering objectionable material **before it is posted**.
2. A way to report content, with timely answers.
3. A way to block abusive users.
4. Published contact information, easy to reach.

New in 2026 [READ, S2-S4]:
- 6 Feb: "random or anonymous chat" named in 1.2.
- 8 Jun: the developer must remove violating content and give a plan on request; repeated failure means removal.
- 16 Oct: nonconsensual intimate imagery, AI-made included, must be proactively prevented.

Reported wording of real 1.2 rejections [WEAK, forum excerpts, S31]: users must **agree to terms stating no tolerance** for objectionable content or abusive users; act on reports **within 24 hours** by removing content and ejecting the user. This is not in the guideline text itself.

**Does "anonymous chat" hit us?** The rule targets apps that end up "used primarily for" pornography, roulette-style or random/anonymous chat; these can be removed without notice.
- For us: rooms open only by link, no public list, no search, no matching; the centre is a video [GUESS: lower risk].
- Against us: no account, any display name, images, camera.
- Real cases [WEAK]: a video chat app got a 1.2 notice in March 2026 with a 14-day deadline and dropped random matching; another was refused under 4.3, then 1.2, because it "connects users randomly". A question whether persistent pseudonyms are fine had no Apple answer that I could see.

**Minimum set for v1:**

| Need | Today | Build |
|---|---|---|
| Filter text | none for chat | Word filter on the server for chat, names, room titles |
| Filter images | none | On-device check with SensitiveContentAnalysis before sending and before showing; needs an entitlement and **works only when the person has Communication Safety or the sensitive-content warning on** [READ, S14]. So also: images off by default in a room until the host allows them, and tap-to-reveal from people you just met [GUESS] |
| Report | exists (person, last lines, reason) | One tap on a message, image, person or camera tile; include the content |
| Block a person | per room, on this device only ("Block for me": hides chat, private messages and reactions) | Block hides chat, images, reactions, voice and camera of that person; remembered across rooms by a server-side device identity |
| Host kick / ban | exists | Keep; ban by device identity, stronger than a browser id |
| Terms | page only | "I agree" on first launch with zero-tolerance sentence |
| 24 h response | e-mail, 72 h promised in terms | Promise 24 h; the owner must really read reports daily |
| Contact | e-mail | In Settings and as Support URL (1.5) |

1.2.1 (creator content, age gate) is for creator platforms; it does not apply [GUESS]. Live camera checking (`SCVideoStreamAnalyzer`, iOS 26+) can come later.

## 3. Other people's video (5.2)

- **5.2.2** [READ]: you must be specifically permitted by the service's terms; proof on request. **5.2.3** [READ]: no saving or converting media from YouTube, SoundCloud, Vimeo etc.; streaming may also breach terms.
- **What counts as proof** [READ, S5]: contracts, e-mails, message screenshots, licence documents. For embeds we have only the public terms, so prepare one page per service: link to its embed/API terms, the sentence that allows embedding, our API project number for YouTube, and "official player, unmodified, ads intact, no download". An app with the official YouTube embed was once refused under 5.2.1/5.2.2 with no visible outcome [WEAK, thread 111383].
- **YouTube's own rules** [READ, S17, S18]: users agree to YouTube's terms and our privacy policy; link Google's privacy policy; player at least 200x200 and visible; no overlay blocking it; no audio-only; use WKWebView and send a Referer of `https://<bundle id>`. SFSafariViewController cannot set it.
- **Internet radio: high risk.** Several 2025-2026 threads report 5.2.3 refusals for apps on the same free station directory we use; one was upheld on appeal, one was approved on iOS and refused on macOS; a reviewer suggested limiting to open stations [WEAK, S32]. **Leave radio out of v1.**
- **In-app browser that syncs any site: high risk.** Similar apps with one are live at 16+ [READ, S20], but it gives "unrestricted web access", invites 5.2.2/5.2.3, and piracy was one of the stated reasons in the Rave removal. **Not in v1.** Direct file links: allow, with copyright report and takedown.

## 4. Accounts and privacy

| Rule | For us |
|---|---|
| 4.8 login services [READ] | Applies only if we offer third-party login. We do not: nothing to build |
| 5.1.1(v) [READ] | No login needed is what Apple wants. But Apple's deletion help says automatically created / guest accounts also need deletion [READ, S6]. **Build "Delete my data"**: device identity, saved rooms, uploaded images |
| 5.1.1(i)-(iv) [READ] | Privacy policy link in the app and in App Store Connect; clear purpose texts for camera, mic, photos, local notifications, and the local network once voice connects two phones directly (corrected 28 Dec 2026, see platforms.md); system photo picker instead of full library access; never block the app when a permission is refused |
| 5.1.2 [READ] | Tell and ask before sharing personal data with third parties, third-party AI included |
| App Privacy labels [READ, S7] | "Collected" = sent off the device and kept longer than needed to answer in real time. Likely: user ID / name, photos (chat images), other user content (chat), gameplay content, device ID, diagnostics if we add crash reports. All "App Functionality", not tracking. Peer-to-peer voice/camera is not collected [GUESS] |
| Privacy manifest [READ, S8] | `PrivacyInfo.xcprivacy` with required-reason APIs, or the upload is refused. Hermes, Flutter, Capacitor, Cordova and many plugins are on the list that needs manifest and signature; use current versions |
| Tracking prompt | No tracking, so none needed; do not add ad or analytics SDKs. Cookies inside embedded players are a grey area [GUESS] |

## 5. Money (3.1.x)

- Tips to the developer for digital things go through In-App Purchase (3.1.1) [READ]. The gift exception 3.2.1(vii) needs person-to-person, optional, 100% to the receiver, unconnected to digital content; it does not fit donations to us [GUESS]. Charity collection is for approved nonprofits (3.2.2(iv)).
- Links to other payment methods are forbidden **except on the US storefront**, where no entitlement is needed, and in entitlement regions (3.1.1(a)) [READ]. The US Supreme Court took the Epic case on 30 Jun 2026; I found no decision [WEAK].
- EU since 1 Oct 2026 [READ, S9]: In-App Purchase 26% / 15% small business; other payment in the app 20% / 10%; link out 15% / 10%. A free app without payments pays nothing.
- **v1: no donation button and no link to a donation page**, including on web pages opened from the app. Later: a consumable "tip" In-App Purchase, which needs the paid-apps agreement, bank and tax forms, and pushes us toward EU "trader" status (section 7).

## 6. The Rave case

- Removed Aug 2025; Rave sued on 7 May 2026 in the US and four other countries [WEAK, S33].
- Rave says Apple first cited "dishonest or fraudulent activity". Apple's statement to Reuters: "We reject these baseless allegations"; it cited repeated violations told to the developer several times: hosting/sharing pornographic and pirated content, and complaints about child abuse material [WEAK, Reuters via S33].
- 4 Nov 2026: the New Jersey judge moved the case to Northern California under the developer agreement's forum clause [WEAK, S34]. No ruling on the merits and no later news found.
- **Lessons:** no public rooms with strangers; moderation from day one; never market or enable pirated sources; answer every Apple message the same day; honest metadata. Any dispute with Apple is in California.

## 7. Age rating and laws

**Apple's rating** [READ, S10]: 4+, 9+, 13+, 16+, 18+.

| Our feature | Effect |
|---|---|
| Chat, user content | allowed from 4+ globally; Brazil 12 |
| "Social media" descriptor | 13+. Defined by a feed that spreads content to many users; private rooms do not match [GUESS] |
| Infrequent simulated gambling (poker-like, no money) | 13+, but **Australia R18+** |
| Unrestricted web access | **16+** |

Likely result without a browser: 13+. Our own terms already say 13+ and parental permission under 16; Apple says the rating **must be raised** if your terms demand a higher age [READ, S11]. Comparable apps with a browser all sit at 16+. **Suggestion: 13+ without browser, poker-like game left out of v1.** Social-media questions are compulsory since Sept 2026; shared-location and dating questions must be answered by 12 Jan 2027 [READ].

**Age-signal laws**

| Where | Status | For us |
|---|---|---|
| **California** AB 1043 as amended [READ, S12] | From **1 Jan 2027** a developer must request an age signal when the app is downloaded and launched; up to 2,500 USD per child (negligent), 7,500 (intentional); good-faith protection | Call Apple's Declared Age Range at first launch; it needs iOS 27.3+, and a rating of 18+ is no exemption (corrected 28 Dec 2026, see platforms.md). Expo ships `expo-age-range` (58.0.3, 11 Nov 2026) [READ, npm] |
| Texas SB 2420 | In force for new Apple accounts since 4 Jun 2026 [READ, Apple]; court fight continues [WEAK] | Same API (iOS 27.4+ here) plus consent for significant changes (iOS 26.2+) (corrected 28 Dec 2026, see platforms.md) |
| Utah, Louisiana | Moved to 6 May 2027 and 1 Jul 2027 [WEAK] | Same |

Simplest alternative: leave the US storefront off at first. That loses the biggest English-speaking market; the owner decides.

**EU DSA** [READ, S13]: everyone must declare trader or non-trader. A hobby app without income can be non-trader; a trader's address, phone and e-mail are shown publicly. Donations or In-App Purchase point toward trader.

**Turkey: an open question for a lawyer (one answer for the site and the app).**
- Law 7578 (Official Gazette 1 May 2026) amends Law 5651; the regulation of 10 Oct 2026 is in force since **1 Nov 2026** [law READ; regulation text READ on a law-text site, the official PDF is a scan] [S21-S22].
- Definition: anyone enabling users to create, view or share text, image, sound or location for social interaction. **No user threshold.**
- Under 15: no service. Age proof by an e-Devlet token at account creation; existing accounts by 31 Mar 2027.
- Ages 15-17: private by default, no live streaming, **no interface that serves visual content one after another by swipe or automatically**. If we were covered, a swiped Shorts view would need an answer here.
- Sanctions: notice and reasonable time first; then up to 3% of worldwide turnover, advertising ban, bandwidth cut 50-90%.
- Open: whether an account-free tool with private rooms is a "social network provider". Press expects chat apps to be covered for their channel/community parts [WEAK]; a constitutional challenge is pending [WEAK].
- The same law obliges game platforms to rate games; its regulation was not found published [WEAK].

## 8. Accounts and process

| Topic | Fact |
|---|---|
| Price | 99 USD/year or local price [READ, S16]. One Turkish developer reports 1,029 TL [WEAK] |
| Who | Legal adult, two-factor Apple Account, real address. **The legal name is shown publicly as seller** [READ] |
| Identity | Photo ID through the Apple Developer app on **iPhone, iPad or Mac**; same device throughout [READ] |
| Waiver | Only nonprofits, accredited schools, governments. **Not individuals or students** [READ] |
| Turkey | Many reports Jul-Nov 2026: cards declined, "not available in your region", paid but no membership; one stuck 50 days [WEAK, S35]. **Enrol first, before the app is ready** |
| TestFlight | 100 internal, 10,000 external testers; first external build is reviewed; builds last 90 days [READ] |
| Review time | Apple: 50% in 24 h, 90% in 48 h [READ, S19]. Developers: 7-30+ days in March, about a month in October, 17+ days in November [WEAK]. Plan 4 weeks including one refusal |
| Before submitting | Apple offers 30-minute App Review appointments [READ, S5]. Use one for 1.2 and 5.2 |
| Without a Mac | EAS builds iOS in the cloud and submits from Windows [READ, S23]; free plan up to 15 iOS builds in a low-priority queue; the page excerpt did not show the period. A real iPhone and iPad are needed for testing |
| SDK | Now Xcode 26 / iOS 26 SDK. **From April 2027: iOS 27 SDK, minimum target iOS 15**, launch screen and UIScene lifecycle required [READ, S24] |
| iPad | iPhone apps should run on iPad (2.4.1). Fullscreen-only opt-out is gone with the iOS 27 SDK: **every window size and orientation must work** [READ, S25]. Same for the foldable iPhone |
| Screenshots | At least one iPhone set (Dynamic Island size, 1206x2622 or 1179x2556) and one iPad 13" set (2064x2752) if iPad is supported; real app in use; foldable set from April 2027 for apps built with the iOS 27.1 SDK [READ, S26]; Apple's news of 5 Oct 2026 (developer.apple.com/news/?id=kkphp5qo) says any submitted app (corrected 28 Dec 2026, see platforms.md) |

## 9. Encryption questions

- Only HTTPS through the system: exempt; set `ITSAppUsesNonExemptEncryption` to NO [READ, S27].
- **A native WebRTC library ships its own crypto.** Apple's table: standard algorithms not provided by the OS need a **French declaration if we distribute in France** [READ for the table, GUESS that WebRTC falls there]. Choices: leave France out at first, or file the declaration. WebRTC inside WKWebView uses the system's crypto [GUESS].
- US annual self-classification report may apply to exempt apps [READ].

## 10. SharePlay

- GroupActivities (iOS 15+): start an activity from FaceTime or Messages, sync an AVPlayer or a custom player, end-to-end encrypted [READ, S28]. Apple devices only, so it cannot replace our sync.
- Sensible use: carry **our room link**, so everyone in a FaceTime call lands in the same room. It is also a visible native feature against 4.2.
- Swift: direct. React Native: `react-native-shareplay` is from 2021, `expo-group-activities` 0.1.0 is one day old [READ, npm]; expect a small own native module, on Flutter too [GUESS]. **After v1.**

## (a) Must exist before the first submission, by rejection risk

1. Block a person; report on message, image, person, camera; text and image filter; terms accepted at first launch; 24 h handling; contact in the app. (1.2)
2. No public rooms, no matching, stated in the review notes. (1.2)
3. No free browser, no radio, no download, no piracy wording. (5.2.2, 5.2.3)
4. Rights page per video service, attached to the submission. (5.2)
5. Native interface with games bundled; differentiators in the first screenshots. (4.2, 4.3)
6. Test Lab and every hidden switch absent from the release binary. (2.5.19)
7. A **permanent demo room link** with a video playing and a second participant, server up for weeks, a screen recording, notes on what is new. (2.1, 2.3.1)
8. No donation text, button or link. (3.1.1)
9. Privacy policy, labels, manifest, purpose texts, delete-my-data. (5.1.1)
10. Age questionnaire answered honestly; Declared Age Range at launch; decision on the US and Turkish storefronts. (2.3.6, law)
11. All iPad window sizes; screenshots for iPhone and iPad. (2.4.1, 2.3.3)
12. YouTube pauses in the background; visible recording state. (2.5.4, 2.5.14)
13. Trader status, export answers, support URL, name without others' trademarks (30 characters). (DSA, 2.3.7)

## (b) Feature table

| Feature | Guideline | Risk | What to do |
|---|---|---|---|
| Rooms by link, no account | 1.2, 5.1.1(v) | medium | Invite-only, device identity, block and ban that last |
| Text chat | 1.2 | medium | Filter, report, block |
| Images in chat | 1.2 | high | On-device check, host switch, report, fast removal |
| Voice / camera | 1.2, 2.5.14, 2.5.4 | medium | Per-person mute/hide/block, visible state, `audio` mode only in a call |
| Screen share | 2.5.14, 5.2 | medium | After v1; needs a broadcast extension [GUESS] |
| YouTube | 5.2.2, 4.2 | medium | Official player, terms attached, Referer, no background play |
| Shorts together | 5.2.2; Turkish 15-17 rule | medium (Apple), open question in Turkey | Official player per video; legal answer before the Turkish storefront |
| Vimeo, Twitch, SoundCloud, TikTok | 5.2.2 | medium | Only official embeds; start with few |
| Direct file / HLS link | 5.2.3 | medium | Copyright report, no catalogue, no examples |
| Internet radio | 5.2.3 | **high** | Not in v1 |
| Free browser with sync | 5.2.3, 16+ | **high** | Not in v1 |
| Table and solo games | 4.7 | low if bundled | Bundle in the binary |
| Poker-like game | rating | medium | Leave out (Australia R18+) |
| Donations | 3.1.1 | **high** | None in v1, In-App Purchase tip later |
| Test Lab | 2.5.19 | **high** | Not in the release build |
| Over-the-air updates | 2.5.2 | low | Fixes only |
| Push notifications | 4.5.4 | low | Optional, no promotion without opt-in |
| SharePlay | none | low | Later |

## What could not be checked

- Apple's forum threads directly (bot wall and HTTP 429, not bypassed): all forum evidence is search excerpts.
- Apple's own Rave statement outside the press; the case after 4 Nov 2026.
- A merits ruling on Texas; a Supreme Court decision in Epic v. Apple.
- The official scan of the Turkish regulation (no text layer; read on a republishing site); whether it covers us; the game-platform regulation.
- KVKK specifics for a store app; the exact lira price of the membership.
- Whether Apple reads bundled WebRTC as I do in section 9. Ask in the App Review appointment.

## Sources (opened 23 Dec 2026 unless noted)

- S1 developer.apple.com/app-store/review/guidelines (updated 16 Oct 2026)
- S2-S4 developer.apple.com/news/?id=d75yllv4 (6 Feb 2026), ?id=a233fmpw (8 Jun 2026), ?id=92th7e5i and ?id=vvzx6cul (16 Oct 2026); earlier ?id=ey6d8onl (13 Nov 2025)
- S5 developer.apple.com/help/app-review/before-submitting-for-review/complete-review
- S6 developer.apple.com/help/app-review/guideline-reference/5-1-1-account-deletion
- S7 developer.apple.com/app-store/app-privacy-details
- S8 developer.apple.com/support/third-party-SDK-requirements
- S9 developer.apple.com/support/apps-in-the-eu; news ?id=gmws0jgp
- S10 developer.apple.com/help/app-store-connect/reference/app-information/age-ratings-values-and-definitions; news ?id=tlur8uvi, ?id=yxkh08us
- S11 developer.apple.com/help/app-store-connect/manage-app-information/set-an-app-age-rating
- S12 California AB 1856, chaptered 10 Sep 2026, leginfo.legislature.ca.gov; Apple: developer.apple.com/support/age-assurance, news ?id=sg176nne
- S13 App Store Connect help, EU Digital Services Act trader requirements
- S14 developer.apple.com/documentation/sensitivecontentanalysis; developer.apple.com/kids
- S15 developer.apple.com/documentation/pushkit/responding-to-voip-notifications-from-pushkit; .../xcode/configuring-background-execution-modes
- S16 developer.apple.com/programs/enroll and its help pages (identity verification, fee waivers)
- S17 developers.google.com/youtube/terms/developer-policies (6 Nov 2026)
- S18 developers.google.com/youtube/terms/required-minimum-functionality (3 Dec 2026)
- S19 developer.apple.com/distribute/app-review
- S20 US App Store pages and iTunes lookup: ids 1620026075, 6756984703, 6754025100, 6774012972, 1547460222, 6742074994, 6761379322, 6817367081, 6809035623, 6830147837, 1385627895
- S21 resmigazete.gov.tr/eskiler/2026/05/20260501-1.htm (Law 7578)
- S22 resmigazete.gov.tr/eskiler/2026/10/20261010-15.pdf (scan, not readable as text); text at alomaliye.com/2026/10/10/sosyal-medyaya-15-yas-siniri
- S23 docs.expo.dev/submit/introduction; expo.dev/pricing
- S24 developer.apple.com/app-store/submissions and developer.apple.com/news/?id=k1mtkt1k (9 Sep 2026); the upcoming-requirements page lists nothing for 2027 (corrected 28 Dec 2026, see platforms.md); TN3187, TN3208
- S25 TN3192 (UIRequiresFullScreen)
- S26 App Store Connect help, screenshot specifications; news ?id=kkphp5qo
- S27 developer.apple.com/help/app-store-connect/reference/app-information/export-compliance-documentation-for-encryption; documentation/security/complying-with-encryption-export-regulations
- S28 developer.apple.com/documentation/groupactivities
- S30 thenextweb.com, 5 Apr 2026
- S31 developer.apple.com/forums threads 807358, 116703, 133386, 815409, 818625 (excerpts)
- S32 same forums, threads 837349, 807128, 763085, 840914, 847520, 845230 (excerpts)
- S33 manilatimes.net, Reuters, 11 May 2026; tekedia.com, 10 May 2026; macrumors.com, 7 May 2026
- S34 pymnts.com (CPI, citing Bloomberg Law), Nov 2026
- S35 same forums, threads 835564, 842153, 842043, 827387, 843786 (excerpts)
