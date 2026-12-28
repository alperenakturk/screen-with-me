# Login, identity and backend (read 23 Dec 2026)

Marks: **[READ]** I opened the primary page · **[WEAK]** secondary, one source or a search excerpt · **[GUESS]** my inference. Sources are numbered at the end. "Repo" = our own code or docs. Not legal advice.

## Verdict
1. **The app needs no accounts for v1.** Everything it does in a room works with what we have: a random secret on the device and a room-scoped id. Only a *friends list*, *"who is online"* and *cross-room block* need an identity that lives on the server.
2. **v1: level 1 "silent device secret", used room by room.** One 32-byte secret in the phone's key store; each room gets a different id derived from it. No sign-up, no user table, almost no server change (§4a).
3. **The most-wanted "friends" feature can come without friends lists:** a saved room *is* the friend group. "🔔 Tell me when this room opens" stores a push token inside that one room and dies with it (§6).
4. **Later, only if users ask: friends by invite link / QR (level 2).** Then registered device keys + one small D1 database.
5. **Accounts now carry two new duties that did not exist when our last note was written:** Turkey's e-Devlet age token *at account creation* (since 1 Nov 2026), and Google Play's "zero-tap sign-in restoration" for *optional* sign-in too (from April 2027). Both leave apps without sign-in alone or much less exposed. This moves passkey accounts from "after 1.0 if asked" to "only with a strong reason".
6. **Never:** e-mail / phone login, contact upload, public profiles, a hosted login company.
7. **Free plan:** the identity part costs almost nothing. The *rooms* are the limit. `load-test.md` probably overstates the bill (Cloudflare does not charge the 10 s idle tail); check the dashboard before planning around it (§7).

## 1. What really needs identity in a phone app

| Need | Lightest thing that is enough | Server stores |
|---|---|---|
| Join by link, name + avatar, chat, voice, games | per-room name + room id (today) | room data only |
| Stay host, keep seat, take back a vote after the app restarts | room-scoped id (today's `cid`) | same |
| "My rooms", history, solo game progress | on the phone only | nothing |
| Invite someone | system share sheet + a link that opens the app | nothing |
| "Film starts at 21:00" reminder | a **local** notification planned on the phone | nothing |
| "This saved room just opened" push | push token kept *in that room* | token, until unsaved / room deleted |
| Block that sticks in one room | room-scoped id of the browser / phone | nothing |
| Block that sticks in **every** room | stable id known to the server, never shown | one row per block |
| Throw an abuser out of the **service** | install tag checked against a short ban list | only the banned tags |
| Report someone | room-scoped id of the reported person, attached by the server | the report, 90 days at most |
| Friends list, invite push to one friend, "online now" | registered device + friendships (level 2) | device, push token, friendships |
| Same things after reinstall / on a tablet | "Move to another device" (exists) or platform backup | nothing |
| Purchases later | the store's own purchase restore, no account of ours [GUESS, not checked] | receipt at most |

One gap found in our code (Repo, read, not tried live):
- `MOVE_KEYS` does **not** carry the browser id, so a host who changes phone loses the host role of saved rooms. The app should move the secret too.

## 2. Identity levels compared
Effort: S / M / L = size of the work, not days.

| Level | Store duties | KVKK / GDPR | Effort · money | Against abuse | Recovery | Main risk |
|---|---|---|---|---|---|---|
| **0** name per room | none | today's privacy page | – · 0 | weak: reinstall = new person | none | bans do not stick |
| **1** silent device secret | Apple counts *automatically generated "guest" accounts* as accounts that need in-app deletion [READ 1] → ship a "Reset my identity / delete my data" button. Play's definition (a user-facing identity with a way to authenticate) does not seem to cover it [READ 2; reading = GUESS] | pseudonymous id = personal data; one paragraph in the notice | S · 0 | better: on iOS the key store normally survives a reinstall (not guaranteed); on Android it is wiped [READ 3] | move by QR; optional backup | a silent id that outlives uninstall must be explained |
| **2** level 1 + friends by link / QR + push | as 1, plus block + report between friends, push opt-out | new data: who knows whom, push token; retention + export + deletion | M · 0 | friend requests are a new spam door: links only, no search | as 1 | Turkish law: starts to look like an account |
| **3** optional passkey profile | Apple 5.1.1(v): in-app deletion [READ 4]. 4.8 not triggered (own login system) [READ 4]. Play: in-app deletion **and** a web link [READ 2]; **zero-tap restoration from April 2027** [READ 5] | an account: full access / deletion / breach process | L · needs our own domain first | same as 1 | good (passkeys sync) | e-Devlet age token at sign-up [READ 6]; passkeys are tied to a domain, so a later domain change breaks them [GUESS, known WebAuthn behaviour] |
| **4** optional Apple / Google sign-in | all of 3, plus 4.8: Google login alone is not enough, a privacy-friendly equivalent is required [READ 4]; Apple token revocation on deletion [READ 1] | name / e-mail arrive from a third party; one more recipient | L · Apple 99 $ a year is needed anyway | a little better | best | breaks the "no account" feeling |
| **5** e-mail / phone | all of 3 | most data; mail / SMS sender as processor | L · SMS costs per message | medium | support load ("I lost access") | highest; no gain for us |

### The two new facts
- **Turkey, Law 5651 add. art. 4(7)** (changed 22 Apr 2026) [READ 7, official consolidated text]: a social network provider may not serve under-15s and must take measures *including age verification*. Unlike other paragraphs, this one has **no daily-user threshold**. The regulation says age must be checked with an **e-Devlet token at the moment an account is created** (art. 6/2) [READ 6, copy on a legal portal; the Official Gazette page did not open]. Fine: up to 3 % of last year's global turnover (add. art. 4/24), then ad ban, then bandwidth cuts; a warning and time to fix come first.
  - Counter-argument: the 2023 implementing rules exclude services where social content is only a part or a side service (art. 1/3-4) [READ 8]. Whether that survives and covers a watch-together tool: **a lawyer's question**.
  - Consequence for us: with no accounts there is no "account creation" step for the token to attach to. **An account system would need that check built in from its first day** [GUESS], a large job for a feature nobody needs yet. See also `google-play.md` §9 (18+, and the rule on swipe feeds for 15-17 accounts).
- **Google Play, from April 2027:** apps with *optional or mandatory* sign-in must restore it silently on a new phone through the Restore Credentials API. Apps without sign-in and games are outside. A Block Store integration counts only if it was live by 30 Sep 2026 [READ 5]. The API is WebAuthn underneath, so the server needs passkey-type checks [READ 9]. I found no React Native wrapper [WEAK].

## 3. Libraries and services (npm registry read 23 Dec 2026)

| Thing | State | Free tier / price | Fits us? |
|---|---|---|---|
| **Own code** (Web Crypto in the Worker: Ed25519, ECDSA P-256, HMAC, HKDF [READ 10]) + `jose` 6.3.1, `@noble/curves` 2.5.2 | current | 0 | **Yes, levels 1-2.** A few hundred lines, no user table |
| **Better Auth** 1.7.31 (18 Dec 2026, MIT) | very active; native D1 since 1.5; passkey, expo and anonymous plugins [READ 11] | 0, self-hosted | **Best choice if we ever do level 3-4.** But: the 3 Nov 2026 security release fixed 12 holes, a *critical* one in the Expo plugin [READ 12]. It makes a placeholder e-mail per anonymous user: too heavy for level 1 |
| Lucia 3.2.2 | **deprecated**, now a learning text | – | No |
| Auth.js (`next-auth` 4.24.15) | security fixes only, run by the Better Auth team [WEAK] | 0 | No |
| `@simplewebauthn/server` 14.2.1 | current, MIT | 0 | Yes, if passkeys without Better Auth |
| Clerk (`@clerk/expo` 4.18) | current | 50,000 *retained* users free; **passkeys only from Pro 25 $** [READ 13] | No |
| Supabase Auth | current | 50,000 MAU; **free project pauses after 1 week idle** [READ 14] | No: a second backend that sleeps |
| Firebase Auth | current | 50,000 MAU [READ 15]; US data centres only, IP logs for a few weeks [READ 16] | No |
| WorkOS AuthKit | current | 1 million MAU; own domain 99 $ a month [READ 17] | Business logins; no |
| Cloudflare Access | staff login for internal tools | – | Not for app users; fine for our own moderation page |
| `react-native-passkeys` 0.4.2 (Aug 2026) | small, pre-1.0; needs our domain's association files [READ 18] | 0 | Level 3 |
| `expo-apple-authentication` 58.0.3, `react-native-credentials-manager` 0.9.1 (Google Credential Manager) | current | 0 | Level 4 only |
| Flutter equivalents | **not checked** | | |

**Answer:** for a Worker + Durable Objects backend with little data, write level 1-2 ourselves; take Better Auth + D1 only if passkey accounts are ever approved.

## 4. Token and session design

### 4a. Level 1 for v1: a derived id per room (no registration)
- First start: `secret` = 32 random bytes in iOS Keychain / Android key store (`expo-secure-store`).
- Room id for a person: `cid = base64url(HMAC-SHA256(secret, "room:" + roomId))`, cut to 32 characters. It matches today's `CLIENT_ID` pattern (8-40 characters), so **the room, bans, host key and member ids work unchanged** (Repo). Use the same value at the room's game tables.
- **Better privacy than the website today:** the site gives *one* id to every room; with this, two rooms can never be matched.
- Other people still only ever see the per-room person key `pk` (salted hash).
- `cid` is still a *bearer* value (whoever has it is that person). TLS, no logging, never in an address: as today.
- **Service ban without a user list:** `tag = HMAC(secret, "service")` goes to the Worker in the connection's *first message or a header, not the URL*. The Worker compares it with a small ban list and hands it to the room in a header only the Worker can set (the `X-SWM-Ip` pattern). The room keeps it with the connection only. When a report comes in **through the room**, the server attaches the reported person's tag. People who are never banned or reported leave nothing behind.
- Limit, said plainly: a modified app can send a random tag. This stops ordinary abusers, not a determined one.

### 4b. Level 2-3: registered device key (only when friends come)

| Step | Design |
|---|---|
| Register | App makes a key pair, asks for a challenge (server-signed, valid 2 min), signs `version, purpose, our host, challenge, public key`. Server checks, creates a random `deviceId`, stores the **public** key only |
| Access token | HMAC-signed, 1 h, contains `deviceId`, `tokenVersion`, expiry. Checked in the Worker without a database read |
| Refresh | None. When it expires, sign a new challenge: the key *is* the refresh token, nothing long-lived travels |
| Replay | short challenge, bound to purpose and host. Sensitive actions (delete, move, add friend): challenge used once, marked in a Durable Object |
| Revoke / ban | raise `tokenVersion` or set `bannedUntil`; takes effect within 1 h, at once for new room joins if checked there |
| Rooms | the **Worker** turns `deviceId` into `HMAC(serverKey, deviceId + roomId)` and sends it to the room in a Worker-only header. The room never learns the global id; clients see only `pk` |
| Friends | a client sees a random **friendship id**, never the other's `deviceId`. Invite link = 128-bit random, one use, 24 h; QR when side by side; the other side must accept. No search, no contact upload |
| Cross-room block | client sends "block `pk` in this room"; the server resolves it and stores (blocker, blocked); later rooms tell *my* app "this member is blocked". Nobody learns an id |
| Second device / passkey | several keys under one profile; the old device approves the new one by QR (the TV pairing and move patterns exist) |
| Stored | public key, creation day, last-seen *day*, push token + platform, friendships, blocks, ban end. **No IP, no real name** |
| Kept | deleted after 12 months unseen; push token at once when Apple / Google say it is dead |
| Deleted | in-app button, immediate. D1's free plan can roll back **7 days** [READ 19]: say so in the privacy page |

**Restore after reinstall.** iOS: usually still there, not to be relied on [READ 3]. Android: SecureStore is excluded from backup because its keys die with the app [READ 3]. Block Store survives a reinstall if Google backup is on (16 entries of 4 KB, end-to-end encrypted with a screen lock) [READ 20]; the only wrapper I found dates from 2023, so it means a small native module. **v1: only the QR move.** iCloud Keychain sync is possible (`kSecAttrSynchronizable`) [READ 21]; leave it off, because a silent id that follows a person to every device is no longer "no account".

## 5. Attestation (is this really our app on a real phone?)

| | Apple App Attest / DeviceCheck | Google Play Integrity |
|---|---|---|
| Price | free | free; 10,000 checks a day by default, raise on request [READ 22] |
| Limits | advice: under 100 key attestations a second, 10 million new users a day [READ 23] | same quota for decoding |
| From a Worker | checks are certificate + signature maths; `node-app-attest` 2.2.0 exists, not tried on Workers | decode with a Google API call; plain `fetch` [GUESS: should work] |
| Real users who fail | simulator; keys do not survive reinstall or a new phone [READ 24] | rooted phones, custom systems, side-loaded app, no Google services [READ 22] |
| "Ban memory" without identity | DeviceCheck: **2 bits per device** kept by Apple [READ 25] | device recall: **3 bits**, survives reinstall and reset, beta, may cost money later [READ 22] |

**Not worth it for v1.** Every room is also open to the website, which cannot attest, so a script simply uses that door. The limits per address and per connection do more. Keep the 2-3 "ban memory" bits as a later tool if repeat abusers appear: they are the most private strong ban there is.

## 6. Push notifications

| Way | Cost / limits | Data that leaves | For us |
|---|---|---|---|
| **Local notification** | free, no server | nothing | "Film time" reminder: v1 |
| **Expo push service** | free, 600 a second per project, **100 messages per request**, 4 KB each; content held in memory and queues only [READ 26] | token, title, text → Expo (US) → Apple / Google | **Start here** if the app is Expo / React Native |
| **FCM + APNs directly** | free; FCM 600,000 a minute, 240 a minute per device [READ 27] | Apple / Google only; FCM keeps installation ids until deleted + 180 days [READ 16] | The cleaner end state |
| OneSignal | free for up to 1,000 monthly users in the organisation [READ 28]; the SDK collects language, country, model, and IP outside the EU / UK [WEAK] | most | No |

- **APNs from a Worker works in production but is undocumented.** A Cloudflare engineer: the runtime has no HTTP/2, the outer proxy "apparently" upgrades it; local `wrangler dev` fails [READ 29, Aug 2025]. On 1 Dec 2026 someone reported a failure from a deployed *cron* Worker in the same issue; another project confirmed success with a deployed test on 12 Dec [READ 29, 30]. Test with our own Worker before choosing it.
- **Free-plan trap:** a Worker may make only **50 outside calls per request** [READ 31]. Direct push = one call per phone, so about 45 phones. Expo's 100-per-call removes this.
- **Turn on Expo's access token**, otherwise anyone holding a push token can send to that phone [READ 32].
- **Text:** no film title, no chat text, no room link in clear. "Alex opened Movie night" at most; the room comes by an opaque id. Apple forbids sensitive data in push, and *requiring* push [READ 4].
- **Permission:** never at first start. Ask when the person taps "🔔 Tell me when this room opens" or "Remind me" (Apple's own advice: ask in context [READ 33]). Android 13+ asks at run time; after a refusal show a Settings hint, do not nag.
- **Which push, in order:** (1) film time, local; (2) saved room opened: at most one per room per 6 h, quiet hours by the phone's clock; (3) later: a friend invites you. **Not** "a friend is online": it tells others when somebody is home.
- **Live Activity (iPhone lock screen):** active up to 8 h, then up to 4 h more on the lock screen [READ 34]; `expo-widgets` 58 supports it, and makes home screen widgets on Android too (corrected 28 Dec 2026, see platforms.md). Android's "Live Update" is not meant for chat or alerts [READ 35]; a normal ongoing notification while voice runs is enough. After v1.

## 7. Database and the free plan (Cloudflare docs, Nov-Dec 2026)

| | Free | Paid, 5 $ a month |
|---|---|---|
| Worker requests | 100,000 a day, 10 ms CPU each | 10 million a month |
| Durable Objects | 100,000 requests a day (20 incoming socket messages = 1), 13,000 GB-s a day, 5 million rows read, **100,000 written** a day, 5 GB | 1 million, 400,000 GB-s, 25 billion, 50 million, 5 GB |
| D1 | 5 million rows read, 100,000 written a day, 5 GB in all, **500 MB per database**, 50 queries per request | 25 billion, 50 million a month |
| KV | 100,000 reads but only **1,000 writes** a day | 10 million / 1 million |

[READ 31, 36, 37, 19, 38]

- **v1 needs no new database.** Push tokens for saved rooms live in the room. The ban list is one small Durable Object, like `UploadGate`.
- **Level 2: D1, not KV** (KV's write limit is too small) **and not one object per user** (friend codes need lookups; SQL makes export and deletion easy). 500 MB is far more than 10,000 users need [GUESS].
- **"Online now" is the expensive feature:** every open / close must tell every online friend. 3,000 daily users × 5 opens × 10 friends ≈ 150,000 object calls a day, more than the whole free day [GUESS]. Another reason to leave it out.

**Correction to our own notes.**
1. `load-test.md` counts a room as billed until 10 s after each message. Cloudflare states that an idle object which *can* hibernate is **not billed, even before it hibernates** [READ 36, wording clarified 6 Feb 2026]. If so, a busy room costs far less than 465 GB-s an hour and **rows written** (600 per busy room-hour) becomes the first limit: about **166** busy room-hours a day instead of 28. The room has one `setTimeout` (the wait timer) that blocks hibernation while it runs. *Check the dashboard's real "Duration" before believing either number.*
2. `costs.md` says "no spending cap". Since 13 Nov 2026 Cloudflare has **spending limits** for Workers and Durable Objects (not a guaranteed maximum bill) [READ 39].

**Does Free carry it?** Model: 4 evenings a month per user, 4 people, 2 h, everyone chatty, weekend peak 2.5 × average [GUESS].

| Monthly users | Busy room-hours a day (average / peak) | Free, old model (28) | Free, Cloudflare's wording (166) | Paid, a month |
|---|---|---|---|---|
| 1,000 | 67 / 167 | no | average yes, weekend on the edge | 5-12 $ |
| 10,000 | 667 / 1,667 | no | no | 5.5-117 $ |

**Switch to the 5 $ plan before the public store release, with a spending limit.** A used-up free day stops every room until 00:00 UTC (03:00 in Turkey), exactly on a good Saturday. Money decision: the owner's.

## 8. Safety that the stores ask for, without accounts
Store rules in detail: `google-play.md` §5. Here is the design.

**Exists already (Repo):** report (reason, last 5 lines, note), block for me, kick, per-room ban, knock, 72 h promise, no public room list, photo location data removed.

**Missing for an app:**

| Rule | What to build |
|---|---|
| Play: accept terms *before* creating content [READ 40] | one line + button before the first join |
| Apple 1.2: filter, report, block **from the service**, contact [READ 4] | word filter on names and chat (on by default); service ban by tag (§4a) |
| Developers quote Apple rejections asking for action within **24 h**: remove content *and* eject the user [WEAK] | aim for 24 h; the owner needs a phone alert for reports |
| Blocking must hold | cover voice and camera too, and stay in force for the whole room |
| Reviewer must see it work | a demo room that works for one person alone |

**Report queue.** Today a report becomes a GitHub issue deleted by hand. For an app: a small own store with automatic expiry; GitHub or push carries only "report #123, reason: sexual". Fields: random id, day, room id, reason, shown name, up to 5 lines or one message id, service tag, status. Actions: dismiss · delete content · close room · ban tag 7 / 30 / 365 days. **Keep 90 days**; a ban tag until the ban ends.

**Pictures.** When a chat picture is reported: hide it for everyone at once, move it to a locked place only the owner can open, delete after 30 days unless authorities need it. **Never put it in GitHub, e-mail or this chat.** On iPhone, Apple's SensitiveContentAnalysis can blur nudity on the device, also in live video, if the user turned that on [READ 41]: good later step, nothing leaves the phone.

**Camera and voice** go directly between people; we cannot see or store them. So a report carries only who / when / which room, and the tools are leave, block, kick. Do not record "for safety".

**Child abuse material**
- Play's Child Safety Standards apply to apps declared *Social* / *Dating* and to anonymous or random chat apps: public standards page, in-app contact, removal, named contact, and **a process to report confirmed material to NCMEC or a regional authority** [READ 42]. Not required if we list under *Entertainment*, but do it anyway.
- US law: *providers* report known material, need not search, and keep a report's content **1 year** [READ 43]. Whether it binds a private person in Turkey: lawyer.
- Practical rule for the owner, one page: do not download, do not forward, do not ask others to look. Hide it, keep it locked, report to NCMEC's public form (report.cybertip.org, opened) and in Turkey to ihbarweb.org.tr / police [WEAK: the site did not open for me; who runs it in 2026 not confirmed].
- Cloudflare's free CSAM scanner checks only what passes its **cache** [READ 44]. Our pictures travel over the room socket, so it does not see them.

**Wording.** Apple bans apps used mainly for "random or anonymous chat" [READ 4]; Play makes apps built on *deliberately hidden* identity block minors [READ 45]. Say **"no account needed"**, never "anonymous"; rooms by invitation only.

## 9. Recommendation

| Identity level | What it enables | Cost | Store duties | Verdict |
|---|---|---|---|---|
| 0 name per room | everything inside a room | 0 | report, block, terms | **base, stays** |
| 1 silent device secret, per-room ids + ban tag | host role and bans survive restarts, saved-room push, service ban | 0, small work | reset / delete button, privacy lines | **v1** |
| 2 friends by link / QR | invite one friend by push, block everywhere | 0 (D1 free), medium work | deletion, export, block + report between friends; lawyer first | **later, if users ask** |
| 3 optional passkey | same person on every device | large work, own domain | Apple + Play deletion, zero-tap restore, e-Devlet question | **only with a strong reason** |
| 4 Apple / Google sign-in | familiar login | large work | all of 3 + rule 4.8 + revocation | **no** |
| 5 e-mail / phone | nothing extra | most work, SMS money | all of 3 | **never** |

**v1 list:** device secret with per-room ids · move by QR including the secret · reset / delete button · terms line · service ban tag · report through the room with own expiring store · local film-time reminder.
**v1.1:** saved-room push (Expo), asked in context. **Never:** contact upload, public profiles or search, "last seen", recording.

**Questions for the owner:** (1) Is "saved room = friend group" enough for the first version, or does he want a friends list? (2) 5 $ plan with a spending limit before the store release? (3) Ask a Turkish IT lawyer about Law 5651 before any kind of account.

### The trade-off in plain words
An account is a drawer with your name on it, kept at our place. With a drawer we can remember your friends and give your things back on a new phone. But we must also guard it, empty it when you ask, prove your age in Turkey, and help you when you lose the key.
Without a drawer you simply walk in with a nickname, and we have nothing to lose or leak. The price: a new phone does not know you until you scan a code from the old one, and a thrown-out person can come back more easily.
Our middle way: your **phone** keeps a secret key in its safe. In each room it shows a different badge, so the room knows "same person as yesterday", but nobody, not even we, can follow you from room to room.

## What could not be checked
- The Official Gazette page of the age regulation (empty answer); I read a legal portal's copy and the official consolidated law.
- Whether our tool is a "social network provider" or "game platform" in Turkey. No official answer found.
- Real Durable Object duration on our account (dashboard, owner only). APNs from *our* Worker. Any library on a real phone.
- Apple's 24-hour demand is from developers' quotes; Apple's text says "timely".
- Flutter libraries; store purchase restore; Auth.js status from its own page; App Attest and Play Integrity checks inside a Worker.

## Sources (all opened 23 Dec 2026 unless marked)
1 developer.apple.com/support/offering-account-deletion-in-your-app · 2 support.google.com/googleplay/android-developer/answer/13327111 · 3 docs.expo.dev/versions/latest/sdk/securestore · 4 developer.apple.com/app-store/review/guidelines (last updated 16 Oct 2026) · 5 support.google.com/googleplay/android-developer/answer/17492799 (announced 26 Aug 2026) · 6 alomaliye.com/2026/10/10/sosyal-medyaya-15-yas-siniri (text of the regulation, Gazette 10 Oct 2026 no. 33396) · 7 mevzuat.gov.tr/mevzuatmetin/1.5.5651.pdf · 8 alomaliye.com/2023/04/01/bilgi-teknolojileri-ve-iletisim-kurulu-karari-2023-dk-id-119 · 9 developer.android.com/identity/sign-in/restore-credentials · 10 developers.cloudflare.com/workers/runtime-apis/web-crypto · 11 better-auth.com/blog/1-5, /docs/plugins/anonymous, /docs/plugins/passkey · 12 better-auth.com/blog/security-release-2026-11-03 · 13 clerk.com/pricing · 14 supabase.com/pricing · 15 firebase.google.com/pricing · 16 firebase.google.com/support/privacy (16 Nov 2026) · 17 workos.com/pricing · 18 github.com/peterferguson/react-native-passkeys · 19 developers.cloudflare.com/d1/platform/limits · 20 developer.android.com/identity/block-store · 21 developer.apple.com/documentation/security/ksecattrsynchronizable · 22 developer.android.com/google/play/integrity/setup and /overview · 23 developer.apple.com/documentation/devicecheck/preparing-to-use-the-app-attest-service · 24 docs.expo.dev/versions/latest/sdk/app-integrity · 25 developer.apple.com/documentation/devicecheck/accessing-and-modifying-per-device-data · 26 docs.expo.dev/push-notifications/faq (2 Nov 2026) · 27 firebase.google.com/docs/cloud-messaging/throttling-and-quotas · 28 onesignal.com/pricing · 29 github.com/cloudflare/workerd/issues/4841 · 30 github.com/yoke-is/yoke/pull/140 · 31 developers.cloudflare.com/workers/platform/limits (22 Dec 2026) and /pricing (21 Dec 2026) · 32 docs.expo.dev/push-notifications/sending-notifications (21 Dec 2026) · 33 developer.apple.com/documentation/usernotifications/asking-permission-to-use-notifications · 34 developer.apple.com/documentation/activitykit/displaying-live-data-with-live-activities · 35 developer.android.com/develop/ui/compose/notifications/live-update · 36 developers.cloudflare.com/durable-objects/platform/pricing (11 Dec 2026; wording change: cloudflare-docs commit 44d4bf1f) · 37 developers.cloudflare.com/d1/platform/pricing (30 Oct 2026) · 38 developers.cloudflare.com/kv/platform/pricing (24 Nov 2026) · 39 developers.cloudflare.com/billing/manage/spend-management and /durable-objects/platform/spend-management (13 Nov 2026) · 40 support.google.com/googleplay/android-developer/answer/9876937 · 41 developer.apple.com/documentation/sensitivecontentanalysis · 42 support.google.com/googleplay/android-developer/answer/9878809 and /14747720 · 43 law.cornell.edu/uscode/text/18/2258A · 44 developers.cloudflare.com/cache/reference/csam-scanning · 45 support.google.com/googleplay/android-developer/answer/17036597
Library versions: registry.npmjs.org. Search excerpts only [WEAK]: Auth.js status, OneSignal SDK data, 24-hour rejections, ihbarweb.org.tr. Repo files read: `solo-games-accounts.md`, `costs.md`, `load-test.md`, `reference.md` (four named sections + SAFE1), `room.ts`, `move-link.ts`, `ip-key.ts`, `protocol.ts` (`CLIENT_ID`), `storage.ts`, `blocks.ts`, `privacy.html`; `index.ts` and `fallback-gate.ts` only skimmed.
