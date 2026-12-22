# Chrome Web Store: form guide (card STORE4, 1 Dec 2026; re-run by STORE5, 6 Dec 2026)

Everything the Chrome Web Store (and Edge Add-ons) form asks for, for **today's extension**: the tab model (the room
stays in its own tab, the film opens in a new tab with our room layer over it; ALT3), the call window (CAM12) and the
two-extensions guard (EXT-FIX), the plain "Chrome blocks us here" notice and the bug-report trail (EXT-FIX2), the
service-worker restart fixes (EXT-REVIEW) and the film site's own full screen (EXT-FS). The field-by-field check that
this is complete and true is `store-checklist.md`.

**Placeholders:** `{NAME}` (the product name, `store/listing.mjs` `PRODUCT`), `{SITE}` (the address,
`site.config.json`) and `{CONTACT}` (the privacy policy's e-mail) are filled by
`node scripts/day-of-name.mjs docs/internal/web-store.md`: paste from its output, never from this file. CI
(`day-of-name.mjs --check`) refuses a name or an address written here by hand.

Developer dashboard: chrome.google.com/webstore/devconsole → **New item** → upload the zip → fill in the tabs below.

**One place for the name and the texts:** `store/listing.mjs` (`PRODUCT` + the English and Turkish listing). A rename
(the NAME pick) is the one `PRODUCT` line: `npm run store` then rebuilds the zip (manifest name, `_locales`, popup),
the images and the paste-ready texts. `node scripts/store-listing.mjs --check` (CI) keeps the limits (title ≤ 75,
summary ≤ 132) and the public-text rules (CLAUDE.md §6).

## 0. The package

- **File to upload:** `store/screenwithme-<version>.zip` from `npm run store`, or the live site's
  `/screenwithme-extension.zip` (the same bytes for the same commit; it carries the live release number). The store
  takes the four-part CI number as it is (no `1.0.0` needed).
- **What is in it** (`apps/extension/build.mjs`): `manifest.json`, `_locales/en` + `_locales/tr` (title and summary),
  `background.js` (service worker, ES module), `content.js`, `site-bridge.js`, `fullscreen-guard.js`, `shell.html` +
  `shell.js` (the room layer page), `popup.html` + `popup.js` + `popup.css`, icons 16 / 32 / 48 / 128. No other files.
- **Title and summary come from the zip** (`_locales/<lang>/messages.json`), so the store shows them per language.

## 1. Store listing tab

Paste from `store/listing-en.txt` (English, the main language) and, after **Add a language → Turkish**, from
`store/listing-tr.txt`. Both files are generated from `store/listing.mjs`; never edit them by hand.

| Field | English | Turkish |
|---|---|---|
| Title | from the zip (`{NAME} – Watch Videos Together in Sync`) | from the zip (`{NAME} – Videoları Birlikte, Aynı Anda İzle`) |
| Summary | from the zip (≤ 132 characters) | from the zip (≤ 132 characters) |
| Description | `store/listing-en.txt` "Description" | `store/listing-tr.txt` "Description" |
| Category | **Entertainment** (the dashboard may group it under "Lifestyle"; if not offered: Social & Communication) | the same item-wide setting |
| Language | English (default), Turkish added | |

**Images** (made by `npm run store` into `store/`):

| Field | File | Size |
|---|---|---|
| Store icon | `store/icon128.png` | 128×128 |
| Screenshots (in this order) | `store/screenshot-1.png` … `-5.png` | 1280×800 |
| Small promo tile | `store/promo-small.png` | 440×280 |
| Marquee promo tile (optional, only used if the store features the item) | `store/promo-marquee.png` | 1400×560 |

Screenshots: 1) the film tab with the room around the video (chat, reactions), 2) the room tab's "Go to the film"
and the film opening in a new tab beside it, 3) the call window over the film tab (Alex in voice), 4) a game table in
the room, 5) privacy points + the invite window. Wording kept to what the code does (a fresh first-look review, 1 Dec
2026): "almost any site" (DRM services don't work), "does nothing until your room opens a film tab" (the content
script loads everywhere but stays idle; never "never reads"), "the video never passes through our server" (chat
pictures and custom emojis do). Every screen in them is a real capture of today's site and extension
(`store/src/captures/`, `scripts/store-capture.mjs`: a real Chromium with the extension, the local server, a generated
colour-gradient demo video on a local `films.example` page; Alex, Sam, Jo and Mia are made-up people);
`store/src/shots.html` only draws the browser window and headline around them. To renew them after a UI change:
`docs/internal/store-checklist.md` §2.

**To re-capture before submitting (STORE5, 6 Dec 2026):** all five, because the room changed after the 1 Dec captures
(CAM14 call window polish, CHAT1 mentions and message reactions in the chat, ROOM2 / QA7 rail and film-help changes,
EXT-FS full screen) and the invite box must show `{SITE}`, not the workers.dev address. Shot 1 should show a chat line
with a reaction under it (CHAT1); shot 3 the polished call window (CAM14); keep 2, 4 and 5 as they are. Run
`scripts/store-capture.mjs` after the own domain is in `site.config.json` (so the invite address is the final one), then
`npm run store`, then a fresh first look (QA1 style) of the images.

**Extra fields:**
- Official URL: leave empty (it needs a verified own domain).
- Homepage URL: `{SITE}/`
- Support URL: `{SITE}/help.html` (FAQ, feedback form, abuse e-mail; terms
  linked in its footer)
- Mature content: No.

## 2. Privacy tab

**Single purpose description:**

```
{NAME} has a single purpose: watch parties. When the user's room (on the {NAME} website) opens a film page in a new tab, the extension keeps that tab's HTML5 video in sync (play, pause, position, speed) for everyone in the room and shows the room (chat, reactions, voice controls) around the video. It does nothing in any other tab.
```

**Permission justifications** (the manifest asks for exactly these: `storage`, `scripting`, host `<all_urls>`):

`storage`:
```
Keeps the website's own settings on the user's computer (chrome.storage.local) so the room shown in the film tab uses the same settings as the website: nickname and avatar, a random browser ID, language, theme and screen settings, saved rooms and the last room, custom emojis, the chosen microphone, camera and speaker and similar room preferences. These settings are handed only to the website's own room page inside the film tab (the same settings the website already keeps for itself), which uses them as the website does. chrome.storage.session (cleared when the browser closes, not readable by web pages or content scripts) remembers which tab is a room's film tab and for which room (room code, the film page's address and the room's tab), so this survives the service worker restarting, and keeps the extension's last 24 steps with those tabs (time, tab number, the site's host name) that the toolbar window shows under "Details for a bug report" for the user to screenshot. chrome.storage.local also holds one flag, cleared when the browser starts, saying whether a room layer is open and on which film sites (as scrambled codes, never the room or an address). The extension itself sends none of this anywhere.
```

`scripting`:
```
Four uses, all with code inside the package (never remote code): (1) right after installation, the packaged site-bridge.js is injected into {NAME} website tabs that were already open, so a room page that asked the user to install the extension notices it without a reload; (2) only in a film tab that the user's room opened, the packaged fullscreen-guard.js is injected into that tab's frames, so the film site's own fullscreen button shows the room's fullscreen (video plus chat and controls) instead of the bare video; (3) in that film tab, a one-line packaged function reads the page's own HTTP status (from the Navigation Timing entry), so the room can say "this page is an error page" instead of waiting for a video; (4) if the film tab's content script never connects, a no-op packaged function is tried once, only to read Chrome's error and tell the user why (an organization policy or Chrome's site access blocks the extension there). No other tab or site gets any of them.
```

Host permission (`<all_urls>`):
```
A film can be on any website, and video players usually sit in cross-origin iframes, so the content script must be able to run in every frame of the film tab. activeTab is not enough: the film tab is opened by the room (not by a click on the extension icon), and players that load later inside iframes must be found automatically. While no room is open the content script does nothing at all. While a room is open, in every tab that is not that room's film tab it only asks the extension whether this tab belongs to a room (with the number and size of the videos it sees) and then stops. In a film tab the extension reads the tab's address and the <video> element's playback state (time, paused, speed, position on the page) and shows our website's room page as a layer over the page (the packaged shell.html in an iframe), with a hole where the video sits. To keep the film in that hole it hides the rest of the page and the player's own controls, mutes other videos on the page and lowers the film's volume while someone in the room talks. It never reads page text, forms or cookies. A tab that the film tab opens to another website right after the user clicks on the video (an ad pop-up) is closed on the user's computer and can be reopened with one click; this can be turned off in the room's settings.
```

Short version for a reviewer who asks why Chrome says "read and change all your data on all websites" (also on the
extension page, the "Go to the film" card and the Help page):
```
A film can be on any site, so the extension has to be able to find the video there. It does nothing in other tabs; in the film tab your room opened it only follows the video's play, pause, position and speed.
```

**Are you using remote code?** → **No, I am not using remote code.**
Why (said up front in the reviewer note, §4): every script is in the package; the extension makes no network requests
of its own. The room layer is the packaged `shell.html`, which shows our website in a cross-origin iframe: the website
runs as an ordinary web page in its own origin, never in the extension's context, and can only send a fixed set of
typed messages that the packaged code checks by origin and type.

**Data usage** (tick these; declaring more never gets an item rejected, declaring less does). Each box matches a
section of `apps/web/public/privacy.html`:

| Box | Why | privacy.html section |
|---|---|---|
| ☑ Personally identifiable information | the nickname shown to the room; device names of the chosen microphone / camera can contain a name (kept on the device) | "What we use and why", "What stays on your device" |
| ☑ Personal communications | chat messages and pictures (the room keeps the last 1000 until it is deleted), custom emojis, private messages (passed on, never stored), voice / camera / screen streams (peer-to-peer, never stored), reports about a person | "What we use and why", "Voice, camera and streams", reports |
| ☑ Location | IP address: people in voice can see each other's public IP address (peer-to-peer); our server keeps only a daily-changing code of it | "Technical data", "Voice, camera and streams" |
| ☑ User activity | in the film tab, key presses, clicks and mouse moves over the film are passed to our own room layer on the same page (so the room's shortcuts and controls work; not sent to our server); the session recap counts per person messages, reactions, pins, pauses and skips (≤ 90 days) | "Browser extension", "Session recap" |
| ☑ Website content | the film page's title when it is opened in the room | "Room state", "Browser extension" |
| ☑ Web history | the film page's address goes to the people in the room; the room keeps recently played videos and the recap's watched videos (≤ 90 days) | "Room state", "Session recap", "Saved room" |
| ☐ Health, financial, authentication | none | |

Checked again on 6 Dec 2026 (STORE5): nothing new is collected. The bug-report trail (EXT-FIX2: tab numbers and the
host names of the room's film tabs, 24 lines) stays in `chrome.storage.session` on the computer and is only shown in
the toolbar window; the store counts data as collected only when it leaves the device, so no box changes. Song lists
(MUS3) and the screenshot reader (MUS5) are website features: the song names are room data like any queue item
("Room state"), and a screenshot is read on the device and never uploaded.

The three statements: tick all (nothing is sold or transferred to third parties outside the approved uses; nothing is
used outside the single purpose; nothing is used for creditworthiness or lending).

**Privacy policy URL:** `{SITE}/privacy.html`

## 3. Distribution tab

Payment: **Free**. Visibility: **Public** (the owner may pick **Unlisted** for a quiet first week). Regions: **All
regions**.

## 4. Test instructions (note to the reviewer)

```
No login is needed. The room you will see over the video page is our public website ({SITE}) in a cross-origin iframe inside the extension's own packaged page (shell.html). The website never runs in the extension's context; it can only send a fixed set of typed messages, which the packaged code checks by origin and type: read and save its own settings (the same ones the website keeps), the video's play state and controls, layout, pick a video, fullscreen, send the film tab to another http(s) address the room opened, confirm opening the film tab, show the room tab, voice controls, the setup of a local link that passes friends' camera pictures from the room tab, and reopen a closed pop-up. The extension itself makes no network requests and runs no remote code.

1. Open {SITE}, press "Create room", enter a nickname and pick an avatar.
2. Paste https://plyr.io/ (an open video player demo page), https://videojs.com/ or https://www.jwplayer.com/developers/web-player-demos into the link box and press "Play now".
3. Press "Go to the film and watch together", then "Open the film" in the short question. The page opens in a new tab with the room around the video; the room itself stays in its first tab.
4. Open the invite link (🔗 Invite → Copy) in a second window and do the same there.
5. Play, pause or seek in one window: the other follows within about a second. Tabs that the room did not open are not affected.
Optional: "Join voice" in the room tab, then switch to the film tab: a small call window with everyone in voice floats on top (Chrome's Document Picture-in-Picture; it can be turned off in Settings → Sound & camera).
If the browser blocks autoplay, click "Start watching" on the video.
```

On submission day the owner opens the three demo pages once in Chrome with the extension and checks that a video is
found (the cloud container can't reach them).

## 5. Edge Add-ons (same package)

Edge installs from the Chrome Web Store only after an "Allow extensions from other stores" prompt; a listing on Edge's
own store avoids it (`browser-support.md`).
1. 👤 Microsoft Partner Center developer account (free, individual, the same publisher e-mail):
   https://partner.microsoft.com/dashboard/microsoftedge/ → Register.
2. Create new extension → upload the **same zip**.
3. Availability: public, all markets. Properties: category Entertainment (or Social), privacy policy URL as above,
   website = the home page, support = the help page.
4. Store listing: English and Turkish from `store/listing-en.txt` / `listing-tr.txt`; the same screenshots; small
   promo tile `store/promo-small.png`; store logo `store/edge-logo-300.png` (300×300). Search terms: `watch party`,
   `watch together`, `sync video`, `group watch`, `video chat`, `movie night`, `{NAME}`.
5. Notes for certification: the same reviewer note as §4.
6. Review takes a few business days; later updates upload the new zip in both dashboards.

Opera's own store is not used (Opera installs from the Chrome Web Store). Firefox / Safari: `browser-support.md`.

## Afterwards

- Review usually takes a few days; with the "all sites" permission it can take 1–3 weeks.
- **No `PROTOCOL_VERSION` bump while the review runs** (CLAUDE.md §7): the reviewed version must still connect.
- Rejected: paste the e-mail's reason to the Planner.
- Approved: the store link goes to the Planner; `extension.html`'s download steps become an "Add to Chrome" button and
  the site's install links point to the store.
- A new version: CI numbers it; `npm run store` → dashboard **Package** → upload the new zip → submit for review.
