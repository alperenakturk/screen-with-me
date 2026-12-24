# Security review LEGAL2: KVKK / GDPR pass before the store (privacy, terms, data map)

> Date: 1 Dec 2026 · Code reviewed: `main` at `6747277` (after #867) · Role: 🛡️ Security · Method: the
> `kvkk-gdpr-denetim` skill (alperenakturk/my-awesome-list, `skills/kvkk-gdpr-denetim/SKILL.md`), checklist A–I, run
> against the code (server Durable Objects and their storage keys and alarms, client `localStorage` / `sessionStorage`,
> the extension's storage and manifest, WebRTC, third parties) and against `privacy.html` / `terms.html` as they stood.
> Nothing was run against live or a third party.
>
> **This is not legal advice.** The owner should show `privacy.html`, `terms.html` and this file to a lawyer before
> the store submission (see §6).

## Summary

The privacy policy was already close to the code: every number the help harness checks matched, and the big items
(film rating with names, saved rooms 30 days, one-time rooms 24 h, chat 1000 messages, images 1 / 7 days) were
described correctly. What was missing or out of date, now fixed in both languages with a dated "Changes" line
(1 Dec 2026):

| # | Code does | Pages said | Fixed in |
|---|---|---|---|
| L2-1 | **HOST1:** a saved room keeps its host (browser key) for as long as it is saved; the oldest person only stands in | browser ID keeps the host "after a reload" only; terms: "may hand that role" | privacy "What we use" (browser ID), terms "Rooms and hosts" |
| L2-2 | The others' clients tell people apart by a **per-room salted hash of the browser key + name** (`personKeyFor`, R11) | "never shown to other people" (true, but the derived code was not mentioned) | privacy browser ID bullet |
| L2-3 | **HTTP-fallback gate** (`FallbackGate`, QUOTA2): one object per daily IP hash, stores lease ids with an end time (≤ 30 min) | "the code is kept in memory with your connection; only image uploads keep byte counts" | privacy "Technical data" + retention row |
| L2-4 | **CAM12 call window** (Document Picture-in-Picture): other people's cameras / avatars shown in an always-on-top window outside the room tab; local, `opt:callPip` | not mentioned | privacy "Voice, camera and streams" |
| L2-5 | **VC6 / CAM7** camera repair: `getStats()` measured locally; a `heal` signal relayed through the room to the friend, not stored | not mentioned | privacy "Voice, camera and streams" |
| L2-6 | **Extension `chrome.storage.session`**: shelled tab ids, room code, film URL / site, until the browser closes | not mentioned | privacy "Browser extension" |
| L2-7 | **Test Lab**: last 20 page errors (`swm:debugErrors`, sessionStorage) and the **EXT-FIX "Go to the film" trail** (memory, 12 steps), both only in the open tab | "works only in your browser" | privacy test panel paragraph |
| L2-8 | **Film rating end offer** (40+ min film, not YouTube; host's screen only) and the "room guessed right" line (derived from the already-public stars) | not mentioned | privacy "Rate the film" |
| L2-9 | Players from SoundCloud, Twitch, Kick, radio stations | terms listed "TikTok, Vimeo, podcast feeds" | terms "Videos from other services" |
| L2-10 | — | terms had no rule against recording others' voice / camera / group photo | terms "Acceptable use" (new line) |
| L2-11 | Podcast search removed 23 Nov | `SECURITY.md` scope named "Apple Podcasts" | `SECURITY.md` |

Checked and **no page change needed**: CAM11 (mirror) is not built yet (card only); when built it is a local CSS
transform of one's own preview, no data. First-visit tips: `tipsSeen` in `localStorage` ("which tips you have seen" was
already listed). `third-party-notices.txt`: complete (8 self-hosted OFL fonts, word lists, quiz sources, hls.js 1.7.4
= `apps/web/package.json`; no other runtime dependency in any workspace).

## 1. Data map (what the code really keeps)

**This section is the record of processing activities (GDPR art. 30; the KVKK data inventory, "veri envanteri").**
Keep it true to the code: a change that collects or keeps new data updates this table together with `privacy.html`
(CLAUDE.md §7 Privacy). Controller: the owner (contact: the privacy page's e-mail address). Refreshed 18 Dec 2026
(LEGAL3, #1050; N7 of the pre-launch review).

Legend: **Basis** GDPR art. 6(1)(b) = service the person asks for / KVKK 5(2)(c); (f) = legitimate interest / KVKK
5(2)(f). Shown = where the privacy page says it.

### 1.1 Server: room object (`apps/server/src/room.ts`, one Durable Object per room)

| Storage key | Holds | Purpose | Basis | Retention | Recipients | Shown |
|---|---|---|---|---|---|---|
| `room` (state, queue, votes) | video address + title, position, queue items with who added (name) | sync | b | room lifetime: 24 h after empty, 30 d if saved (`EMPTY_ROOM_TTL_MS`, `SAVED_ROOM_TTL_MS`) | people in the room; join screen shows title | data / retention |
| `voters` | browser keys per queue item | take a vote back | b | with the item | nobody (counts only) | data |
| `host`, `hostGoneAt` | host's browser key; when the host left | host role; **HOST1** saved-room owner | b | room lifetime | own client gets `owner: true` only | **L2-1 fixed** |
| `memberIds` | member id → browser id | same place after a drop | b | 24 h (`MEMBER_ID_TTL_MS`) | nobody | data |
| `seats` | name/avatar held 10 s after a reload-like close | no flicker on reload | b | 10 s | nobody | (covered by "same place") |
| `personSalt` | random salt for per-room person keys | others tell people apart without the ID | b | room lifetime | derived hash to clients | **L2-2 fixed** |
| chat (`ChatStore`, `chatOwners`) | last 1000 messages (name, avatar, text, time) + HMAC tag of sender | history, delete-own | b | room lifetime | room | data |
| `chatimg:*`, `chatImages`, `chatImageDay` | ≤ 12 images | chat pictures | b | 1 d / 7 d saved | room | data |
| `sticker:*`, `stickers`, `stickerOwners` | ≤ 24 custom emojis + owner key | emojis | b | room lifetime | room | data |
| `pins` | second, note, name, owner key | pins | b | until the video changes | room (no owner) | data |
| `bans`, `admitted`, `waits` | ban key (browser + name), let-in record, who is not ready | moderation, door, "everyone ready" | b/f | room lifetime; let-in 24 h | host sees names | data |
| `settings` (saved name), `history` (30 videos), `played`, `feedMemory`, `feed`, `counted` | room name, videos + where stopped, YouTube ids (≤ 2000, 30 d) | saved room, feeds | b | as stated | room | data / retention |
| `stats`, `recaps`, `recapShow` | per-person counts (by browser key), names | session recap | b | 5 / 20 recaps, 90 d | room (names only) | data |
| `filmRate` | each answer with browser key, name, avatar; picks; word | film rating | b | until closed, ≤ 1 h (`RATE_MAX_AGE_MS`) | stars with names, other answers aggregated | data (+ L2-8) |
| `tables` | open game tables, opener key | games hall | b | until closed | room | games |
| `tvTokens` | token, name, avatar, browser key | TV re-link (test) | b | 12 h after last use | nobody | voice |
| `roomId` | the room's own id | TV pairing | b | room lifetime | — | — |
| WebSocket attachments | name, avatar, browser id, daily IP hash, voice flags | the live connection | b/f | while connected (hibernation keeps them with the socket) | — | technical data |

Alarm (`scheduleAlarm`): wipes the whole storage when the TTL passes, prunes recaps (90 d), chat images (1 / 7 d),
TV tokens, film rating (1 h), feed memory (30 d). Confirmed in code.

### 1.2 Server: other objects

| Object | Holds | Retention | Shown |
|---|---|---|---|
| Games (`game.ts`, `draw.ts`, `quiz.ts`, `sea.ts`, `duel.ts`, `poker.ts`) | board / round, names, avatars, browser ids | 24 h after the last player (`EMPTY_TTL_MS`, all equal: harness) | games |
| `IpKeys` | the day's random HMAC key | overwritten each UTC day | technical data |
| `UploadGate` | today's bytes per IP hash + daily totals | end of day (totals over the window, no hashes) | technical data |
| `FallbackGate` (one per IP hash) | lease ids with end time | ≤ 30 min (`LEASE_MS`) | **L2-3 fixed** |
| `FeedbackGate` | feedback counts per IP hash (1 h); uptime book (issue no., down since) | 1 h | feedback |
| `TvLink`, `MoveLink` | 6-digit pairing / move codes; move data passes through in memory | 10 min / one use | device, voice |
| YouTube usage book (`usage.ts`) | per-day request and unit counts | 90 d (`USAGE_DAYS`) | services |
| Caches (YouTube, Vimeo, radio, TikTok short links, oEmbed titles) | answers by words / link | 24 h / 24 h / 1 h / 7 d; titles 30 d in a saved room | services / retention |
| Cloudflare Workers Logs (`observability.logs`, `invocation_logs: false` since LEGAL3) | only our own console lines: time, path, errors; never an IP address, a name or typed text (search words in bodies, not paths) | ≤ 7 d (plan) | technical data |
| Feedback and reports (GitHub issues in a private repository; GitHub, Inc.) | message, type, optional e-mail address, technical details; a report: what was reported | until answered or handled, then the whole issue is deleted by hand (no automatic deletion) | feedback, report |
| E-mails to the contact address (Gmail; Google) | the message and the sender's address | until the matter is closed, then deleted by hand (unless needed for a legal claim) | contact, retention |

### 1.3 Client (`localStorage` unless noted)

Per-room name / avatar (`me:<room>`), browser id, language / theme / screen options (`opt:*`, incl. new
`opt:callPip`), saved rooms (`savedRooms` with a host flag for 👑), last room, emoji collection / recents, `tipsSeen`,
device choices **with device names** (`opt:micName`, `opt:camName`, `opt:speakerName`), per-person volume / hidden
cameras / tile places (by name + avatar), side-game progress incl. `sideFilms` (film titles that ended) and Window
Garden album (film title + names), blocks per room, photo design / pose, votes (`myVotes`), feedback draft and
`diagLast` (sessionStorage), Test Lab pass (`swm:labPass`, 30 d) and errors (`swm:debugErrors`, sessionStorage).
All listed on the page (a generic "screen settings" covers the `opt:*` UI switches). Settings → About → "Reset this
browser's Moviemigo data" clears them (and the extension's copy). Never sent unless the page says so.

### 1.4 Extension (`apps/extension/build.mjs`, `src/`)

Permissions `storage`, `scripting`; host `<all_urls>`; content script on all frames except our site; `tabs` API used
without the `tabs` permission (host access gives URLs). Data: `chrome.storage.local` mirrors site settings
(`siteStore`); `chrome.storage.session` keeps shelled tabs {tabId, roomId, site, target, landed, roomTab} until the
browser closes (**L2-6 fixed**). New tabs opened from the film tab are looked at locally and closed (pop-up guard,
can be turned off). No network calls of its own; the room connection is the website's.

### 1.5 WebRTC

`voiceMode` is `p2p` on live (no `REALTIME_APP_ID` / `REALTIME_APP_SECRET`); STUN = Cloudflare; **no TURN**, so peers
see each other's public IP (disclosed in `#voice`, linked from Settings → Sound & camera). Signalling messages (SDP,
ICE, `ask`, `heal`) are relayed, never stored. `getStats()` stays local.

## 2. Checklist (skill A–I)

| | Item | Status | Note |
|---|---|---|---|
| A | Information notice (aydınlatma) reachable where data is collected | ⚠️ | Join card links privacy + terms, but inside a collapsed ⓘ `<details>`; footer and Settings link it too. See P-LEGAL-A. |
| A | Notice names controller, data, purposes, bases, recipients, abroad, method, rights (KVKK 10, GDPR 13) | ✅ | All sections present in EN + TR. "Method of collection" (automatic, through the site / extension) is implied; a lawyer may want it said in one line. |
| A | Explicit consent separate from the notice | ✅ | No processing relies on consent; nothing is a "I read and accept" box. |
| A | Dated, TR + EN | ✅ | 1 Dec 2026. |
| B | Non-essential storage / trackers before consent | ✅ | No cookies of ours, no analytics, no pixels; local storage is for functions the user uses (ePrivacy "strictly necessary"). |
| B | Embeds | ⚠️ | YouTube uses youtube-nocookie for the frame, but the IFrame API script loads from youtube.com once a YouTube video is about to play (disclosed). TikTok / Twitch / Kick / SoundCloud embeds can set cookies when they play (disclosed). A click-to-load gate is the stricter option; see P-LEGAL-B (owner's call, it costs a click). |
| C | Fonts / CDN | ✅ | Self-hosted fonts, no CDN scripts except YouTube's. |
| C | Transfers abroad | ⚠️ | Cloudflare, GitHub, Google, Vimeo, Twitch, Apple (US), Kick (AU), TikTok. Page relies on SCCs / DPF and KVKK art. 9. **Lawyer:** since Law 7499 (2024) and the transfer regulation (Official Gazette 10 Jul 2024, no. 32598), a KVKK standard contract must be notified to the Authority within 5 business days of signing; whether a private individual using Cloudflare's / GitHub's self-serve terms needs this, or can rely on "incidental transfer", is a legal question. |
| C | WebRTC IP disclosure | ✅ | Disclosed; TURN / SFU would hide it (Phase 2, needs a card and a credit card). |
| D | Public database, leaked keys, admin endpoints | ✅ | Durable Objects only reachable through the Worker; secrets in Worker secrets; lab powers local only. |
| D | Logs | ✅ | ≤ 7 days, no search words in paths. |
| D | Delete / export on request | ⚠️ | No accounts, so requests are answered by e-mail. There is no owner tool to wipe one room on request; today the answer is "it deletes itself in 24 h / 30 d". See P-LEGAL-D. |
| E | Breach plan | ✅ | `docs/internal/breach-plan.md`, 72 h on the page. |
| F | Commercial e-mail (İYS) | ✅ n/a | No marketing messages. Feedback e-mail only for an answer. |
| G | Children | ✅ | 13+, parent under 16, no age check (owner's choice). **Lawyer:** whether KVKK needs more for minors (no fixed age in KVKK). |
| H | VERBİS | ❔ | A private individual running a free non-commercial service is most likely exempt (thresholds: under 50 employees and under the annual balance limit, main activity not special-category data), but the exemption rules were changed in 2025; **lawyer / owner checks kvkk.gov.tr**. |
| H | EU representative (GDPR art. 27) | ⚠️ | Owner's choice: none. Art. 27(2) exempts occasional, low-risk processing without large-scale special data; a lawyer should confirm it fits a service open to EU users. |
| I | Extension permissions minimal | ✅ | `storage`, `scripting`, `<all_urls>` (needed: any site, any frame). Justified on the page. |
| I | Chrome Web Store user-data disclosures + Limited Use | ✅ | See §5. |

## 3. Gaps that need code (proposed cards, "Proposed")

> **22 Dec 2026:** A, C, D and E are done (`room.ts` join card, `scripts/check-voice-privacy.mjs`, `wipe.ts`,
> `background.ts` `TRUSTED_CONTEXTS`); B is still the owner's pick. D had a gap (a running recap show and other
> in-memory records survived a wipe): fixed by SEC9-3, see §7.

- **P-LEGAL-A. Privacy link visible on the join card (lane A, small).** Move the "🔒 Privacy · Terms" line out of the
  collapsed ⓘ so the notice is one click away where the name is typed (KVKK art. 10 "at the time of collection").
  Done when: the line shows under the name field at every size, help harness checks it; Test Lab hook `join.links`.
- **P-LEGAL-B. Click-to-load third-party players (owner's pick, lane A).** Optional: a one-time "This plays from
  TikTok / Twitch / Kick / SoundCloud; they may set cookies" note before the first embed in a tab; YouTube already
  waits until a video plays. Recommended: no (the room joins a link on purpose and the page discloses it), ask the owner.
- **P-LEGAL-C. Guard the SFU switch (ops, small).** If `REALTIME_APP_ID` / `REALTIME_APP_SECRET` are ever set, voice
  goes through Cloudflare Realtime and the page's "never through our server" becomes false. Add a CI check (or a
  `check-domain`-style script) that fails when `realtime` is configured while `privacy.html` still says peer-to-peer.
- **P-LEGAL-D. Wipe a room on request (server, small).** A secret-guarded `POST /api/admin/wipe/<room>` (or a wrangler
  script) that calls `deleteAll` on one room object, so a deletion request (KVKK 11 / GDPR 17) can be done at once
  instead of waiting out 24 h / 30 d. Done when: a test wipes a saved room; `privacy.html#rights` says "on request we
  delete the room at once".
- **P-LEGAL-E. Extension session storage scope (lane B, nit).** `chrome.storage.session` is opened to content scripts
  (`TRUSTED_AND_UNTRUSTED_CONTEXTS`) so a film frame can ask "am I in a room"; it then also exposes room codes and film
  URLs of other tabs to every content script context. Answer through the background's message port instead and keep
  the access level default. Low.

## 4. KVKK specific points

- **Aydınlatma metni:** `privacy.html` (TR half) serves as the information notice; it is linked from the footer, the
  join card (collapsed, see P-LEGAL-A) and Settings. It covers KVKK art. 10 items; only "method of collection" is
  implicit.
- **Açık rıza:** not used and not needed for the current purposes (contract / legitimate interest). If an SFU, TURN,
  analytics or marketing ever comes, re-check.
- **Yurt dışına aktarım (md. 9, after Law 7499):** the old "explicit consent" route is gone; transfers need an
  adequacy decision, appropriate safeguards (standard contract notified within 5 business days, BCR, undertaking) or
  an incidental-transfer ground. **Needs a lawyer** for which one fits an individual on self-serve Cloudflare / GitHub
  terms.
- **VERBİS:** likely exempt; **owner / lawyer confirms** on kvkk.gov.tr (rules changed in 2025).
- **Veri ihlali:** 72-hour notice to the Board stated; plan in `breach-plan.md`.

## 5. Store data-use answers (for STORE4)

> **22 Dec 2026: superseded.** The current answers (more boxes ticked: PII, communications, location, activity,
> website content, web history) are in `docs/internal/web-store.md` "Data usage"; use that file, not this section.
> Product names below updated (Seatlit → Moviemigo, 18 Dec 2026).

What the Chrome Web Store "Privacy practices" form should say (it is about **what the extension itself** collects or
transmits; the website's room data is covered by the linked privacy policy):

- **Single purpose:** "Keeps an HTML5 video on any website in sync for everyone in a Moviemigo room, and shows the room
  over the video page."
- **Permission justifications:**
  - `storage`: "Keeps the user's Moviemigo settings (name, theme, language, sound and camera options) so the room over
    the film page uses the same ones, and remembers which tab is the film tab of which room while the browser is open."
  - `scripting`: "Right after install, tells an already open Moviemigo tab that the extension is there; in a room's
    film tab, injects a small packaged helper that keeps the room layer visible when the film goes fullscreen."
  - Host permission `<all_urls>`: "The video to sync can be on any website and inside frames on that site; the
    extension finds it and controls play, pause, position and speed only in a tab the user opened from a Moviemigo room.
    On other tabs it does nothing."
- **Remote code:** No, I am not using remote code. (All scripts are in the package; the overlay is our website in an
  iframe, which is a page, not injected code.)
- **Data collected — tick:**
  - **Website content**: yes — the address and title of the page / video the user opens in a room, and the video's
    play state, are shared with the people in that room.
  - **Personally identifiable information**: no (the extension sends no name; the name is typed on the website).
  - **User activity**: yes — on the film page, key presses, clicks and mouse moves over the film are passed to our
    own room layer on the same page (shortcuts, showing controls); handled on the device, never sent (corrected after
    STORE4's review of the code; the pop-up guard also looks at new tabs locally and sends nothing).
  - Health, financial, authentication, personal communications, location, web history: **no**. Web history: no —
    only the one page the user opens in a room, never a list of visited sites.
- **Certifications (all three):** I do not sell or transfer user data to third parties outside the approved use
  cases; I do not use or transfer user data for purposes unrelated to the item's single purpose; I do not use or
  transfer user data to determine creditworthiness or for lending.
- **Privacy policy URL:** `https://screen-with-me.swm-server.workers.dev/privacy.html` (from `site.config.json`; if
  the custom domain lands first, use that).

## 6. What the owner must read or decide

1. Read the two pages' "Changes" lines of 1 Dec 2026 (privacy and terms). The terms gained one rule (no recording or
   passing on others' voice / camera / group photo without permission); the terms say big changes are shown on the
   site first — this one is small, but the owner decides whether to announce it.
2. Pick P-LEGAL-B (click-to-load players: recommended no).
3. **Lawyer before the store** (one session is enough): (a) KVKK art. 9 transfer route for Cloudflare / GitHub / Google
   as an individual, and whether a standard contract notice is needed; (b) VERBİS exemption; (c) GDPR art. 27 EU
   representative not appointed; (d) minors 13–16 with no age check; (e) the terms' liability and governing-law
   clauses for EU consumers; (f) whether the privacy page as written is a valid aydınlatma metni.

## 7. Status on 22 Dec 2026 (SEC9, before the store submission)

A read-only pass checked this review, `privacy.html` and `terms.html` against the code on `main` (0ea850f8). The
retention numbers, services, CSP hosts, STUN-only voice, self-hosted fonts and the two languages (sections, list items,
table rows, change lines) all match the code.

**Fixed in this PR**
- Deleting a room on request also clears what the room held only in memory: a running recap show (names and
  per-person stats), its photo poses, the last ended video, tip jar, titles and the late-poll address list (SEC9-3,
  e2e `room-wipe.mjs`).
- `privacy.html` (EN + TR, change line of 22 Dec):
  - the cameras of the people in voice can show in the film tab's room layer (CAM-FILM, a local link inside the
    computer);
  - the scrambled `swm-live` mark of film sites is kept until the layer closes or the browser starts;
  - "no list of the sites you visit" replaces "no browsing history" (the store form ticks Web history);
  - game tables keep their players' names up to 24 h after the last one leaves and are not part of a room wipe.

**Still open: developer (cards)**: all four closed on 24 Dec (#1097; the optional table wipe left out)
- `breach-plan.md`: the list of secrets to rotate misses `VIMEO_TOKEN`, `WIPE_TOKEN`, `LAB_CODE` and
  `TAG_TOKEN`; it still sends sessions to "the Planner" (cloud era).
- `packages/shared/src/feedback.ts`: its issue template ("remove this address … after 90 days") and the policy (the
  whole issue is deleted by hand) should say the same thing.
- `terms.html` says room content is "never published outside the room": add "except what the join screen shows to
  people with the link".
- A wipe does not reach the room's game tables. They expire on their own and the policy now says so. Optional: pass
  the wipe on to the table objects.

**Still open: the owner**
- P-LEGAL-B: whether third-party players load only after a click.
- A maximum keeping time for feedback and e-mails.
- N9: a privacy link in the extension popup.
- L11: a "who sees what" note at Join voice.
- L10: a contact address on the product's own domain.
- CF-8: check Workers Logs in the Cloudflare dashboard.
- Send a test mail to the contact inbox, and turn on 2-step verification.

**Questions for a lawyer** (not decided here; L1–L12 from PR #1050 and §6.3)
1. KVKK art. 9 (after Law 7499): the owner is a private individual on Cloudflare's, GitHub's and Google's self-serve
   terms. Which transfer route applies? Must a standard contract be notified to the Authority, and by when?
2. Is a private individual running a free service exempt from VERBİS under the current Board criteria?
3. Does GDPR art. 27(2)(a) ("occasional", low risk) fit an always-on service open to EU users, or is an EU
   representative needed? Does DSA art. 13 apply?
4. There is no age check. Is "13+, under 16 with a parent's permission" enough under KVKK, Turkish rules on minors
   and GDPR art. 8 (member states set the age between 13 and 16)?
5. Is plain e-mail an acceptable channel for rights requests under the KVKK application communiqué, or is a postal,
   KEP or registered e-mail address required?
6. Does Law 5651 make the owner a hosting provider (yer sağlayıcı)? If so, which identity details must the site show,
   and how long must traffic data be kept? For comparison: logs are kept 7 days without IP, and IP codes change daily.
7. Third-party players (YouTube's IFrame API, TikTok, Twitch, Kick, SoundCloud) may set cookies. Is "the service you
   asked for" a sufficient legal basis for people who did not pick the video? Is there joint controllership?
8. Are the Turkish courts (Istanbul) and the liability clause valid against EU consumers?
9. Does `privacy.html` as written meet KVKK art. 10 and the aydınlatma communiqué, with one page for both languages?
10. How long may rights-request e-mails be kept as proof that a request was answered?
