# Chrome Web Store: form guide (for submission day)

Developer dashboard: chrome.google.com/webstore/devconsole → **New item** → upload the zip, then fill in the tabs as
below. The texts for the form fields are in English (the store's main language); the description ends with a short
Turkish paragraph.

**File to upload:** the extension zip of the live release. Either download it from the live site
(`https://screen-with-me.swm-server.workers.dev/screenwithme-extension.zip`, the same file as the extension page's
download button; it carries the live release number) or run `npm run store` (`store/screenwithme-<version>.zip`, the
same bytes for the same commit). Card STORE2 (21 Nov 2026): the live release number is submitted as it is (for
example `0.9.97.150`); no `1.0.0` is needed for the store.

**Title and summary come from the zip** (manifest, `apps/extension/build.mjs`):
- Title: `Seatlit – Watch Videos Together in Sync`
- Summary: `A watch party for any site: everyone's video stays in sync, with chat, emoji reactions and voice. Free, no account needed.`

> The repo is public since Nov 2026 but source-available, all rights reserved (card LIC): the texts never say "open
> source" or name a licence. Whether to open the licence is decided at 1.0.

---

## 1. Store listing

**Description:**

```
Watch videos together with friends, perfectly in sync.

Create a room on the Seatlit website and share the link. Paste the link of a page with a video into the room: everyone goes to that page, and the extension opens your room around the video (chat, reactions, voice chat, controls). When anyone plays, pauses, seeks or changes the speed, it happens for everyone, and anyone who falls behind quietly catches up.

HOW IT WORKS
1. Create a room on the website (no account needed) and share the invite link.
2. Paste the link of the page with the video; friends get a "Go to the film" button.
3. The page opens in a new tab with your room around the video; your room stays in its own tab. Press play and you're watching together.
There are no settings to learn: the extension icon only shows whether the tab is in a room, with one button back to the room.

WHY SEATLIT
• Tight sync: play, pause, seek and speed happen for everyone, measured 30–100 ms apart on popular open-source players
• Works with standard HTML5 video players, even inside iframes and in players that load late
• Wrong video picked up (a trailer or a preview)? Choose the right one with one click
• "Everyone ready": if someone's video is still loading, the room waits for them (up to 12 s)
• Shared speed: everyone watches at the same speed
• Emoji reactions and quick chat over the video, also in fullscreen
• Voice chat while you watch: the microphone is asked for once and only turns on when you join voice
• The room host can lock the controls and remove people; anyone can block a person for themselves or report them
• YouTube (with search), Vimeo, TikTok, SoundCloud, Twitch, Kick, web radio and direct video links play right on the website, no extension needed
• Your room on the Seatlit website also has cameras, chat with pictures and emojis, themes, and classic board and card games to play while you wait

PRIVATE BY DESIGN
• No account. We show no ads and use no third-party analytics or tracking
• Does nothing outside the film tab your room opened
• Videos play in each person's own browser; our server only relays small sync messages and the room's chat
• Voice chat is direct between the people in voice; the privacy policy explains that they can see each other's IP address
• English and Turkish; privacy policy: https://screen-with-me.swm-server.workers.dev/privacy.html

NOTES
• DRM-protected streaming services are not supported.
• Seatlit does not host or provide any video. Only watch content you have the right to access.
• Free.

—

Türkçe: Arkadaşlarınla videoyu aynı saniyede izle. Sitede oda kur, linki paylaş, videonun olduğu sayfanın linkini odaya yapıştır: herkes o sayfaya gider ve oda (sohbet, emojiler, sesli sohbet, kontroller) videonun etrafında açılır. Biri durdurduğunda, sardığında ya da hızı değiştirdiğinde herkeste olur. Hesap yok, reklam göstermiyoruz, takip yok; eklenti odaya katıldığın sekmenin dışında hiçbir şey yapmaz.
```

**Category:** Entertainment (under Lifestyle). If it isn't offered: Social Networking.
**Language:** English.

**Images** (in the `store/` folder, made by `npm run store`):
| Field | File | Size |
|---|---|---|
| Store icon | `store/icon128.png` | 128×128 |
| Screenshots | `store/screenshot-1.png` … `-5.png` | 1280×800 |
| Small promo tile | `store/promo-small.png` | 440×280 |

Screenshot order: 1) room view on the film page (sync + emojis + chat), 2) flow: page link into the room → "Go to the
film" → press play on the film page (thin strip on top), 3) everyone ready + shared speed (people tab),
4) customisation (theme dialog, avatars), 5) privacy + popup (info only and the "Back to the room" button).
Source: `store/src/shots.html` (window, popup, titles) + `store/src/room.html` (a copy of the room; it uses the
site's real `styles.css`, so keep its markup in step with `room.ts` when the site's UI changes).

**Extra fields:**
- Official URL: leave empty (it asks for domain verification).
- Homepage URL: `https://screen-with-me.swm-server.workers.dev/`
- Support URL: `https://screen-with-me.swm-server.workers.dev/help.html` (Help / FAQ, with the feedback form and the
  abuse-report e-mail; the terms of use are linked from its footer)

---

## 2. Privacy

**Single purpose description:**

```
Seatlit has a single purpose: watch parties. It keeps one HTML5 video, in the film tab the user's room opened, playing in sync (play, pause, seek position, playback speed) for everyone in that room. Reactions, short chat messages and voice chat with the people in the room are part of that shared-watching experience.
```

**Permission justifications:**

`storage`:
```
Stores the website's settings locally in chrome.storage.local, so the room layer on the film page uses the same settings as the website: the nickname and avatar (per room and the default), a random browser ID, language, theme and screen settings, saved rooms and the last room, the user's own custom emoji collection, recent emojis and seen tips, the chosen microphone, camera and speaker (including the device names the browser reports), per-person volume, hidden cameras and camera tile places (stored by the other people's nicknames and avatars), and the side games' progress. chrome.storage.session holds which tab shows a room layer, so it survives the service worker restarting. Nothing in it leaves the device by itself; a custom emoji is sent to a room only when the user adds it there.
```

`offscreen` (since 0.9.60):
```
Voice and video chat while watching: on the film page the microphone and camera are used in the extension's own offscreen document (reason USER_MEDIA), so the permission is asked once for the extension instead of for every film site, the film site can never reach the microphone or camera through us, and voice keeps going when the film page reloads. The microphone is only on after the user presses "Join voice", the camera only after they press the camera button; "Leave" turns both off. Nothing is recorded; audio and video go peer-to-peer (encrypted) to the others in voice.
```

`scripting` (since 0.9.91.20):
```
Two uses, both with files already in the package, never remote code: (1) right after the extension is installed, the extension's own small bridge script (site-bridge.js) is injected into Seatlit website tabs that were open before the install, so a room page that was waiting for the extension notices it at once instead of asking the user to reload; (2) only in the film tab the user's room opened, the packaged fullscreen helper (fullscreen-guard.js) is injected into that tab's frames so the film site's own fullscreen button opens the room's fullscreen (video plus the room's chat and controls) instead of the bare video. No other tab or site ever gets it.
```

Short version (card 8, 0.9.93.16; the same two lines are on the extension page, the "Go to the film" card and in the
Help page's "What the extension can and cannot see"): use it in the listing's description or a reviewer note.
```
Why does Chrome say it can "read and change all your data on all websites"? A film can be on any site, so the extension has to be able to find the video there.
It does nothing while you are not in a room; in a room it only follows the film's play, pause, position and speed in the tab you opened from the room.
```

Host permission (`<all_urls>`):
```
Users watch videos on sites we cannot list in advance, and players are usually inside cross-origin iframes, so the content script must be able to run in every frame. activeTab is not enough: invited friends open the page through a link without clicking the extension icon, and players that load later in iframes must be detected automatically. Outside a tab that has joined a room the script stays dormant. Within that tab it only reads the <video> element's playback state (time, paused, rate) and shows our own website's room page as a layer over the page (a web-accessible extension page, shell.html, in an iframe), with a hole where the video sits. It never reads page text, forms or cookies. The page URL and title leave the device only when the user explicitly creates a room or shares that page with their room. To keep the watch party usable, a tab that the room's film tab opens to another site right after the user clicks the video (an ad pop-up) is closed locally and can be reopened with one click (tabs.onCreated openerTabId; can be turned off).
```

**Are you using remote code?** **No, I am not using remote code.**
(All code is in the package; only JSON messages go to and from the server over a WebSocket. The room layer on a film
page is the extension's own `shell.html`, which shows our website in an iframe: the website runs as a web page in its
own origin, never inside the extension's context, so it is not remote code in the MV3 sense. Card STORE3 (store
readiness S-3): this is said up front in the reviewer note, §4, not "if asked".)

**Data usage**: tick these boxes (declaring too much doesn't get an item rejected, declaring too little does; privacy
card H3 + M7, 0.9.97.60):
- ☑ **Personally identifiable information**: the nickname the user picks (shown to the people in the room) and the
  device names of the chosen microphone / camera, which can contain a person's name (kept on the device only).
- ☑ **Personal communications**: chat messages (the room keeps the last 1000 until the room is deleted), images in
  chat, custom emojis, private messages (passed on, never stored), and on film pages voice, camera and screen streams
  (peer-to-peer, never stored). A report about a person (🚩 Report) sends us the room ID, their shown name, their last
  chat lines, the reason and the reporter's optional note.
- ☑ **Location**: IP address. In peer-to-peer voice, camera and streams (also on film pages, through the offscreen
  document) the people in voice or watching can see each other's public IP address; the privacy policy says so (Settings → Sound &
  camera links to it; the separate notice before joining was removed in 0.9.97, the policy section stayed).
- ☑ **User activity**: on the film tab of a room the content script passes key presses, clicks and mouse moves over the
  film to our own room layer on the same page (so room shortcuts and the controls work there); this stays on the device
  and is not sent to our server. The room's session recap counts per person (by browser ID) messages, reactions, pins,
  pauses and skips (kept at most 90 days).
- ☑ **Website content**: the page title, when a room is created or a page is opened in the room.
- ☑ **Web history**: in the same case the page address goes to the people in the room; the room keeps the recently
  played videos and, in the session recap, which videos were watched for how long (at most 90 days).
- The rest empty (health, financial, authentication).

Tick all three statements below them:
- ☑ I do not sell or transfer user data to third parties, outside of the approved use cases
- ☑ I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- ☑ I do not use or transfer user data to determine creditworthiness or for lending purposes

**Privacy policy URL:** `https://screen-with-me.swm-server.workers.dev/privacy.html`

---

## 3. Distribution

- Payment: **Free**. Visibility: **Public**. Regions: **All regions**.

---

## 4. Test instructions (a note to the reviewer)

```
How the extension is built: the room layer you will see over the video page is our public website (https://screen-with-me.swm-server.workers.dev) in a cross-origin iframe inside the extension's own packaged page (shell.html). The website never runs in the extension's context; it can only send a fixed set of typed messages (layout, go to the room's film page, fullscreen, pick a video, voice, reopen a closed pop-up), which the packaged extension checks by origin and type. No code is executed from it. Games, themes and chat are features of that website shown in the layer; the extension itself only syncs the video and shows the layer.

No login needed. Allow autoplay or click "Start watching" if the page asks.
1. Open https://screen-with-me.swm-server.workers.dev, press "Create room", enter a nickname and pick an avatar.
2. Paste https://plyr.io/ (an open-source video player demo), https://videojs.com/ or https://www.jwplayer.com/developers/web-player-demos into the link box and press "Play now", then "Open the film". The page opens in a new tab; the room stays in its own tab.
3. The website's room opens over the page right away (chat, reactions, pins, speed, fullscreen); once the video is found, it sits in the room's player area.
4. Open the invite link in a second window (the same profile works) and press "Go to the film and watch together", then "Open the film".
5. Play, pause or seek in one window: the other follows within about 1 second.
Tabs that have not joined a room are not affected.
```
Card ALT3 (27 Nov 2026): the extension is now the tab model (the film opens in its own tab); the texts above were
updated where they described the room taking over the same tab. The screenshots (`store/src/`) still show the older
in-place layout: renew them before the next submission.
Card STORE3 / STORE4 (S-8): on submission day the owner opens the three demo pages once in Chrome with the extension and
checks that a video is found (the container can't reach them).

---

## Afterwards

- Review usually takes a few days; because of the "all sites" permission it can take 1–3 weeks.
- **Don't bump `PROTOCOL_VERSION` while the review is running** (the store version would no longer be able to connect
  to the server).
- If it is rejected, paste the reason from the e-mail into the session.
- Once approved: share the store link; the manual install steps in `extension.html` become an "Add to Chrome" button,
  and the site's "install the extension" links go to the store.
- New version: bump `apps/extension/package.json` → `npm run store` → **Package** in the dashboard → upload the new
  zip → submit for review.

## Edge Add-ons (second store, same package)

Recommended in `browser-support.md` (owner said "do the recommendations", 31 Oct 2026). Edge can install from the
Chrome Web Store too, but only after a one-time "Allow extensions from other stores" prompt; a listing on Edge's own
store avoids it.
1. 👤 The owner opens a free Microsoft Partner Center developer account (https://partner.microsoft.com/dashboard/microsoftedge/
   → "Register"), individual, same publisher e-mail (screenwithme.app@gmail.com).
2. "Create new extension" → upload the **same zip** as for the Chrome Web Store (`npm run store` → `store/`).
3. Availability: public, all markets. Properties: category "Social", privacy policy URL
   `https://screen-with-me.swm-server.workers.dev/privacy.html`, website = the site.
4. Store listing (English + Turkish): copy the texts and screenshots from §1 (`store/screenshot-*.png` are 1280×800,
   which Edge accepts). Edge's square store logo is `store/edge-logo-300.png` (300×300, made by `npm run store` from
   the full-bleed app icon since STORE1).
5. Notes for certification: the same reviewer note as §4.
6. Review takes a few business days. Submit together with the Chrome Web Store (card STORE2, Nov 2026); later updates: upload the new
   zip in both dashboards.

Opera's own store (addons.opera.com) is **not** used: reviews take weeks to months; Opera installs from the Chrome
Web Store ("Add to Opera"). Firefox / Safari: see `browser-support.md` (after 1.0).

## 1.0 readiness checklist

Before submitting (Claude checks; ✅ items were done in 0.9.0):
- ✅ Minimal permissions: `storage` + `<all_urls>` (to find the video on any site) + `offscreen` (voice chat on film
  pages, 0.9.60; shows no warning) + `scripting` (0.9.91.20, bridge into our own open tabs on install; no extra
  warning next to `<all_urls>`); justifications above.
- ✅ The privacy policy describes every piece of data stored (name/avatar, room state, chat, browser ID, pins, custom
  emojis, IP addresses in voice).
- ✅ No film/series/site names in the description; "a neutral sync tool for any HTML5 video".
- ✅ Automated tests (GitHub Actions: typecheck, unit, build, end-to-end).
- ✅ Screenshots up to date (`npm run store`).
- ⬜ A real test with a friend on Brave/Edge/Opera (checklist: `STATUS.md` "Owner's hand tests").
- ⬜ Edge Add-ons listing submitted together with the Chrome Web Store (section above).
- ⬜ The live release's zip (see "File to upload") → upload it in the dashboard → fill in the form with this guide →
  submit (with the owner's account; Claude can't submit). The owner's step list: the Planner's chat (card STORE2).
- ⬜ Once approved: change the install links in `extension.html` and on the site to the store link.
