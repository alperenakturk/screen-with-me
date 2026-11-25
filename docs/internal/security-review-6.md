# Security review 6: pre-store audit of everything since review 5

> Date: 25 Nov 2026 · Code reviewed: `main` at `3b4ecd7` (0.9.97.141), diffed against review 5's base `8a01862`
> (22 Nov 2026): 339 commits, 30 files under `apps/server`, `apps/extension`, `_headers`, `privacy.html`,
> `terms.html`, plus the web and shared code they call. Role: 🔎 Research + 🛡️ Security (read-only), asked by the
> Planner before the Chrome Web Store submission. Method: a read of the diff with the §7 invariants of `CLAUDE.md` as
> the checklist (server validation and copying of client messages, rate limits, `cleanText`, no `innerHTML` for outside
> data, `readCapped`, nothing identifying sent to clients, CSP hosts, extension permissions), the response headers of a
> local `wrangler dev` build, and a line-by-line comparison of `privacy.html` (EN + TR) with what the code stores and
> sends. Nothing was run against live; no production data was touched. Findings are not fixed here; the Planner turns
> the ones it wants into cards (proposed card lines at the end).

## Summary

| # | Finding | Severity | Area | Lane |
|---|---------|----------|------|------|
| R6-1 | Extension (EXT9-1): for 15 s after the room sends a tab to a film page, **any** cross-site navigation without a click is taken as "the film moved": a film site's own scripted redirect to an ad / scam site within 15 s makes the overlay follow it and hides the "this page took you to another site" warning | Low | `apps/extension/src/background.ts` | A |
| R6-2 | The room page (`/r/*`), the one page that holds the host key and the browser id, still has `connect-src 'self' https:` (R5-1 narrowed it to the room, which is where it matters most) | Low (accepted risk, write it down) | `_headers` | A |
| R6-3 | Extension fingerprinting on every site: `shell.html` is web-accessible to `<all_urls>` without `use_dynamic_url`, and the MAIN-world `fullscreen-guard.js` replaces `Element.prototype.requestFullscreen` on every page, room or not | Low (privacy) | manifest, `fullscreen-guard.ts` | A |
| R6-4 | Privacy policy's retention table misses two caches the text describes elsewhere: Vimeo search answers (24 h) and web radio search answers (1 h); both languages | Nit (KVKK / GDPR accuracy) | `privacy.html` | A |
| R6-5 | Group photo: a person whose camera is on appears with their camera picture by default (`camera-if-on`), and any viewer can save / share the still | Info (disclosed; household use) | `recap-photo.ts` | — |
| R6-6 | A radio item is any `https:` stream URL chosen by whoever adds it; every viewer's browser connects to that host | Info (same as video files / film pages, disclosed; R5-4 shows the host) | `protocol.ts` | — |

**Review 5's findings are all closed on `main`:** R5-1 narrowed to `/r/*` (checked in the served headers, see §2),
R5-2 moot (TMDB / FILM1 never merged: no `tmdb` in the code), R5-3 fixed (`HAND_READY_MAX = 100` and ticks of people
who left are dropped), R5-4 fixed (`withHost` covers `radio`), R5-5 fixed (`twitch-player.ts` l. 100 finite + clamp),
R5-6 fixed (`draw.ts` `isTextBox` guard), R5-7 fixed (`hand-sync.ts` focuses only the window of the same film page).

**Nothing found** in: the new client messages (`recap-pose`, `recap-photo-again`, `hand`, the `c` connection id on
voice signals, Draw `target`, the `twitch` / `live` / `radio` media kinds), the RC4 "host shows the recap" change, the
Draw & Guess cross-language pairs, the game switch (GN2), the camera menu (CAM9c), autoplay (AP1), the Twitch / Kick /
SoundCloud players' `postMessage` handling, the browser reset (SET1), and the rename (NAME4). Details in §1.

## 1. What was checked and found sound

**Server message validation and copying (§7 Protocol).** Every new client message is parsed into a fresh object in
`parseClientMessage` (`packages/shared/src/protocol.ts`):
- `recap-pose` accepts only `'cam' | 'avatar' | 'out'` (`isPhotoPose`); the server relays it under the public member
  id, never a browser key, keeps it in memory only and clears it with the show.
- `recap-photo-again` has no payload; `nextTake` allows at most `PHOTO_TAKES` takes, one per 20 s room-wide.
- `hand`: `op` from `HAND_OPS`, `at` only for `pause` through `cleanHandAt` (≤ 8 chars, `mm:ss` / `h:mm:ss`, parts
  < 60). Ready ticks are kept by browser key on the server and mapped to member ids for clients (`publicHand`); the
  list is capped (`HAND_READY_MAX`) and pruned to people present. `start` / `pause` respect the room's host lock.
- Voice signals' new `c` id: `/^[A-Za-z0-9]{1,16}$/`, copied, optional (no protocol bump needed).
- Media: `twitch` video `^\d{1,12}$`, clip `^[A-Za-z0-9_-]{3,100}$`; `live` site `twitch | kick` + channel
  `^[A-Za-z0-9_-]{1,25}$`; `radio` an `https:` URL ≤ 2048 chars, re-serialised with `new URL()`, and `isPublicMedia`
  refuses credentials, IP literals, single-label and `localhost` / `.local` / `.internal` hosts. A radio title goes
  through `cleanTitle` and gets the stream's host after it (`withHost`).
- Draw & Guess `settings.target` only from `DRAW_TARGETS`. The lab-only `guessOther` op sits behind
  `labRemembered` like every other lab op. Insiders' chat now hides a correct guess **in either language**
  (`isCorrectEither`), so the drawer cannot leak the word through its translation.

**Rate limits (§7).** All new room messages pass the general `commandLimit` (20 burst, 4/s per member) before their
handlers (`room.ts` l. 604); `recap-pose` adds `PHOTO_POSE_GAP_MS` per person; `/api/radio/search` is POST-only (the
words in the body, security M6), origin-checked, cached an hour per words, and counts real calls against
`SEARCH_LIMIT` per IP code. The lab ops (`recap-photo`, `chat-fill`, …) return `bad_message` unless the object is a
lab server (`room.ts` l. 727).

**Host-only actions (RC4).** `recap-show` and `recap` (this session's recap) now refuse non-hosts with `not_host`; a
show that runs out ends from the object's alarm (`scheduleAlarm` adds `recapShowEnd + 50`), not from a timer (§7
durable work).

**No `innerHTML` for outside data (§7 Security).** The diff adds no `innerHTML`, `outerHTML`, `insertAdjacentHTML`,
`srcdoc`, `eval` or `new Function`. The existing `innerHTML` uses are our own SVG / template constants. The group
photo draws names on a canvas (no markup). `check-texts` and `check-game-text` are green (3618 strings + 12 game
tables, EN and TR).

**Body caps (§7).** No new Durable Object reads a request body; the only new HTTP route (`/api/radio/search`) reads the
words with the existing capped `readWords` in the Worker, not in a Durable Object.

**Third-party frames and messages.** Twitch: `event.origin === TWITCH_ORIGIN && event.source === frame.contentWindow`
before anything is read, commands posted with the exact target origin; SoundCloud the same. Volume reports are
finite-checked and clamped (R5-5). The film window of "Watch in a window" opens blank, cuts `opener` before it
navigates (no reverse tab-nabbing) and only to `http(s):` (no `javascript:` / `data:`); the referrer it sends is the
origin only (`strict-origin-when-cross-origin`), so the room id is not leaked.

**Recap group photo (RC3).** Made in each browser from the camera pictures and avatars it already shows; saved with
`canvas.toBlob` → download or `navigator.share`; never uploaded (no `fetch` / socket send of image data in
`recap-photo*.ts`). A camera is never turned on for it.

**Browser reset (SET1).** Clears local and session storage and empties the extension's mirrored copy through the
existing `store-push` message; the privacy policy names the button (EN l. 124, TR l. 507 of the text dump).

**Rename (NAME4).** `check-name` green on 779 files; "Sidelit" is left only in the dated "Changes" lines of privacy /
terms, the README's "formerly" line, the font id and the design-doc file name (all intended, CLAUDE.md §1). The
server's system member, feedback User-Agent, extension overlay `aria-label` / `title` and the mic permission page say
Seatlit.

## 2. Headers on a local build (`wrangler dev`, 8787)

| Path | `connect-src` | Other headers |
|---|---|---|
| `/`, `/help.html`, `/?room=` | `'self'` | `nosniff`, `strict-origin-when-cross-origin`, Permissions-Policy without `bluetooth` (QA-14 of 22 Nov fixed) |
| `/r/<id>` (also the overlay: `shell.ts` loads `/r/<id>?shell=1`) | `'self' https:` | the same; exactly **one** CSP header (the `! Content-Security-Policy` detach works) |

`frame-src` adds `player.twitch.tv`, `clips.twitch.tv`, `player.kick.com`; no new `script-src` host.

## 3. Findings in detail

### R6-1 · The overlay follows any no-click redirect for 15 s (Low)
`background.ts` (card EXT9-1): after `site-go` / `navigate`, `sendTo()` sets `arrivingUntil = now + 15 s`. In
`tabs.onUpdated`, while `Date.now() < arrivingUntil` and no click happened since, **every** `http(s)` URL change is
taken as "still arriving": the shell's `site` is switched to the new site, `strayed` is cleared and the page is pushed
to the room as the room's film page (`via`). The intent is a film site that moved to a new domain (HTTP 30x or an
early JS redirect). But many film sites run a script that sends the tab to an ad or "you won" page a few seconds
after load, without a click. Today that case is exactly what the "This page took you to another site · Back to the
film" note (`strayed`) exists for; within the 15 s window it is now silently followed, the overlay re-attaches on the
ad site and the room treats it as the film page.
- Impact: low (no data leaves; the person sees the ad site with the room around it instead of a warning), but it
  weakens a user-safety feature named in the store listing's permission text ("Resilience to ads").
- **Fix:** end "arriving" at the first `status: 'complete'` of a page on the target's path (`landed` set and
  complete), so only redirects that happen before the film page has finished loading count; or accept a cross-site
  hop only when the new URL's path ends like the target's. Add an embed-harness case: the film server's page
  redirects by script 3 s after load → the overlay shows the strayed note.

### R6-2 · `connect-src https:` stays on the room page (Low, accepted risk)
R5-1's option (b) was taken: only `/r/*` gets `https:`. That is right for help / privacy / home, but the room page is
the page with the room's host key (`hostKey` in storage), the `cid` and the live chat; an XSS there now has a
two-way channel to any host (and `wss:`). The site has no known XSS, and §7's `innerHTML` rule carries this alone.
- **Fix:** write it down in `reference.md` → Security ("connect-src on /r/* is not an exfiltration barrier since
  SRC3"), so later reviews don't count on it. If HLS is ever moved to a lazy page of its own (an iframe on a separate
  path), the room can go back to `'self'`.

### R6-3 · The extension can be detected by any site (Low, privacy)
- `web_accessible_resources: shell.html, shell.js` for `<all_urls>` without `"use_dynamic_url": true`: any page can
  `fetch('chrome-extension://<id>/shell.html')` and learn that Seatlit is installed (a fingerprinting bit, and a hint
  of what the person watches together). `content.ts` already builds the URL with `chrome.runtime.getURL`, which
  returns the dynamic URL when the flag is on (Chrome ≥ 101; the manifest asks for 116).
- `fullscreen-guard.js` runs in the page's MAIN world on every frame of every site at `document_start` and replaces
  `Element.prototype.requestFullscreen` / `webkitEnterFullscreen` even when no room is open. It changes nothing
  outside a room (it checks `data-swm-room`), but `Element.prototype.requestFullscreen.toString()` no longer says
  `[native code]`, so every site can detect the extension too. It also sits uneasily with the listing's "dormant
  everywhere else" (see store-readiness).
- **Fix:** add `use_dynamic_url: true`; register the MAIN-world guard only for shelled tabs
  (`chrome.scripting.registerContentScripts` / `executeScript({world:'MAIN'})` when the shell opens, the `scripting`
  permission is already there), or wrap with a native-looking `toString`. The extension harness checks that a page
  outside a room sees a native `requestFullscreen`.

### R6-4 · Two caches missing from the retention table (Nit)
`privacy.html`'s "How long we keep it" row "Cached YouTube answers / TikTok short links" does not list Vimeo search
answers (24 h, described in "Other services") or web radio search answers (1 h, same). Same in Turkish. KVKK art. 10 /
GDPR art. 13(2)(a) ask for the periods; the text has them, the table is the summary people read.
- **Fix:** "Cached answers of YouTube, Vimeo and radio searches / TikTok short links: 24 h / 24 h / 1 h / a week (by
  words or link, never by person)", both languages, plus a dated "Changes" line.

### R6-5 · Group photo default (Info)
The default pose is `camera-if-on` (owner's pick, 23 Nov): someone whose camera is on appears with it, with 10 s to
change to 🙂 or "not me". Every viewer's browser can save or share the still. The policy says so (EN "Voice, camera and
streams" → "Group photo"); the processing is by the other participants for their own use. No change proposed; keep
the 10 s choice clearly visible (QA checks the photo screens).

### R6-6 · Radio streams from any host (Info)
Same model as video files and film pages: whoever adds the item picks the host, every viewer's browser connects to
it, and the policy says the station's server receives the IP address. R5-4's host suffix makes the source visible.

## 4. Privacy policy vs. the code (KVKK / GDPR)

Checked every data flow added since 22 Nov against `privacy.html` (EN and TR say the same; the help harness checks
they match):

| Flow (card) | Stored / sent | In the policy (EN · TR) |
|---|---|---|
| Watch in a window ready ticks (NX2) | server, by browser key, until another item; names to the room | ✓ "Watch in a window" + retention row · ✓ "Pencerede izle" |
| Group photo + poses (RC3, RC4) | in each browser; pose relayed, not stored; design (+ pose if remembered) on device | ✓ both |
| Twitch / Kick players (SRC3, SRC4) | their frames get the IP, may set cookies and show ads | ✓ both, with links and US / Australia transfers |
| Web radio search (SRC3) | words → Radio Browser via our server, cached 1 h; stream from the station | ✓ text · ✗ retention table (R6-4) |
| Podcast search removed (UI6d) | nothing new; old items still play | ✓ dated line |
| Browser reset (SET1) | clears device data | ✓ |
| Rename (NAME4) | none | ✓ dated line in privacy and terms |
| Camera quality / weak network (CAM7) | nothing stored | — (nothing to say) |
| Autoplay muted start (AP1) | nothing stored | — |

The store's "Data usage" ticks in `web-store.md` §2 still cover all of this (personal communications include the group
photo's pose relay; nothing new is sold, transferred or used for unrelated purposes).

## 5. Proposed cards

- **SEC6-1 (lane A, extension; before or with the first store update):** end EXT9-1's "arriving" window at the first
  complete load of the target page, so a scripted redirect after load is treated as `strayed`. Done when: the embed
  harness has a "film page redirects by script 3 s after load" case that shows the strayed note, the "film site moved
  (30x)" case still follows; Test Lab hook: the existing film-tab address readout (`lab-texts.ts` "film tab address")
  shows `via` only in the 30x case; `reference.md` Extension section updated.
- **SEC6-2 (lane A, docs; 10 min):** reference.md Security notes that `connect-src` on `/r/*` allows `https:` since
  SRC3 and is not an exfiltration barrier. Done when: the line is there and review 7 can cite it. No hook (docs).
- **SEC6-3 (lane A, extension):** `use_dynamic_url: true` for the web-accessible shell; the MAIN-world fullscreen guard
  only in shelled tabs. Done when: a page outside a room sees `requestFullscreen.toString()` with `[native code]` and
  cannot fetch `chrome-extension://<id>/shell.html`; the overlay and fullscreen-in-room still work in the embed
  harness; Test Lab hook: the extension readout that already shows the film tab's address and the extension version
  (`lab-texts.ts`) also says whether the shell URL is dynamic; store permission text unchanged.
- **SEC6-4 (lane A, docs + copy):** add Vimeo search (24 h) and radio search (1 h) to the retention table, EN + TR, with
  a dated "Changes" line. Done when: the help / privacy harness's EN = TR check is green and `check-docs` passes;
  no hook (static page).
