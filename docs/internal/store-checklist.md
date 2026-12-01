# Store submission checklist (card STORE4, run 1 Dec 2026)

The check that the Chrome Web Store (and Edge Add-ons) package is complete and true for **today's extension**: the
tab model (ALT3), the call window (CAM12), the two-extensions guard (EXT-FIX). The texts to paste are in
`web-store.md`; this page says, per item, how it is checked and the result of the last run. Older runs (STORE1 7 Nov,
STORE2 21 Nov) described the in-place overlay and are replaced by this one.

Legend: ✅ checked and true · ⚠️ true, with a note · 👤 only the owner · ❓ open (sent to the Planner)

## 1. Package and manifest (`apps/extension/build.mjs`)

| Item | How it is checked | Result (1 Dec 2026) |
|---|---|---|
| Builds | `npm run store` | ✅ `store/screenwithme-<version>.zip`, 16 files, 85 kB |
| Version from the build | CI writes the release number into `apps/extension/package.json` and the zip; never edited by hand (CLAUDE.md §9) | ✅ the local zip carries the last committed number; the live site's `/screenwithme-extension.zip` carries the live one |
| Name in one place | `store/listing.mjs` `PRODUCT` → manifest `short_name`, `default_title`, `_locales` title, popup header, shell title, store images | ✅ `grep -rn Seatlit apps/extension` finds only fallbacks next to `getManifest().short_name` |
| Title / summary per language | `_locales/en`, `_locales/tr`; `node scripts/store-listing.mjs --check` (CI): title ≤ 75, summary ≤ 132 | ✅ EN 39 / 125, TR 44 / 124 characters |
| Least permissions | manifest: `storage`, `scripting`, host `<all_urls>`; nothing else (`offscreen` gone since ALT3; no `tabs`: tab URLs come with the host permission) | ✅ every one is used (`web-store.md` §2) and has a justification |
| `content_scripts` | `content.js` in every frame of every site except ours (dormant outside a room's film tab); `site-bridge.js` on our site only | ✅ |
| `fullscreen-guard.js` | not a manifest script: injected by the background only into a room's film tab (`scripting`, `world: MAIN`) | ✅ |
| `web_accessible_resources` | `shell.html` + `shell.js`, `use_dynamic_url: true` (pages can't probe the extension) | ✅ |
| No remote code | the built files scanned for `eval(`, `new Function`, `importScripts`, dynamic `import(` | ✅ none; the only outside address in the code is our own site (the shell's iframe and links); the extension makes no network requests of its own |
| Icons 16 / 32 / 48 / 128 | `apps/extension/static/` | ✅ |
| `minimum_chrome_version` 116 | manifest | ✅ |

## 2. Store images (`npm run store`)

| Item | How | Result |
|---|---|---|
| Screenshots 1280×800 × 5 | `store/screenshot-1..5.png` from `store/src/shots.html` | ✅ film tab with the room; room tab → film tab; the call window; a game table; privacy + invite |
| Real, current screens | `store/src/captures/` made by `scripts/store-capture.mjs` (real Chromium + this extension + the local server; the old hand-made `store/src/room.html` copy is gone) | ✅ captured 1 Dec 2026 |
| Legal demo content only | a generated colour-gradient video on a local page named `films.example`; made-up people Alex, Sam, Jo, Mia | ✅ no film, series or site names |
| No test leftovers | the Test Lab button hidden; the invite box shows the live address, not localhost | ✅ |
| Small promo 440×280, marquee 1400×560, Edge logo 300×300, icon 128 | `store/promo-small.png`, `promo-marquee.png`, `edge-logo-300.png`, `icon128.png` | ✅ |
| Fresh first look | a subagent saw only the images (QA1 style) | ✅ 7 findings fixed: "any video" → "almost any site"; "never read" → "does nothing until your room opens a film tab"; "server only passes chat" → "the video never passes through our server"; games subtitle limited to what is shown; call shot re-captured with Alex in voice; frame cut and empty space fixed. Kept: the workers.dev address (the real one until the own domain), cut chat bubble at the top (normal scrolling), "Stub" (the bot's real name) |

To renew after a UI change: build the site, start the local server with the lab flag and a demo video
(`docs/internal/cloud-testing.md`), `FILM_VIDEO=film.webm node scripts/harness/embed/film-server.mjs &`, then
`CHROME=/opt/pw-browsers/chromium node scripts/store-capture.mjs` and `npm run store`; look at every image.

## 3. Listing texts (`store/listing.mjs` → `store/listing-en.txt`, `listing-tr.txt`)

| Item | Result |
|---|---|
| English first, Turkish second (CLAUDE.md §3) | ✅ both complete; the store's main language is English |
| Neutral sync tool, no film / series / piracy names, never "open source" (§6) | ✅ `store-listing.mjs --check` also refuses "open source" and big DRM service names |
| Services named only if they work | ✅ only the website's own players (YouTube, Vimeo, TikTok, SoundCloud, Twitch, Kick, web radio, direct links) |
| Features true today | ✅ tab model, call window (can be turned off), picker, everyone ready, games, block / report; no in-place overlay, window mode or Alt build wording |
| Category, language | ✅ Entertainment; English + Turkish |

## 4. Privacy tab (`web-store.md` §2) against `apps/web/public/privacy.html`

| Item | Result |
|---|---|
| Single purpose | ✅ the film tab's video in sync + the room around it |
| `storage`, `scripting`, `<all_urls>` justifications | ✅ match the code (`store.ts`, `background.ts` `onInstalled` + `guardFrame`, `content.ts`) |
| Remote code: No | ✅ (§1) |
| Data boxes | ✅ each matches a `privacy.html` section on `main` (30 Nov 2026) and on the LEGAL2 branch (PR #868) |
| ❓ `privacy.html` "Permissions" says `scripting` only tells an open Seatlit tab that the extension is there | it is also used to inject the packaged fullscreen helper into a room's film tab. LEGAL2's file: sent to the Planner |
| ❓ `privacy.html` "Browser extension" doesn't say that key presses, clicks and mouse moves over the film go to our own room layer on the same page (never sent) | declared under "User activity" in the store form anyway; LEGAL2's file: sent to the Planner |

## 5. Tests run for this card

| Test | Result |
|---|---|
| `npm run typecheck`, `npm test` | ✅ 841 unit tests |
| `node scripts/check-name.mjs`, `check-domain.mjs`, `check-docs.mjs`, `check-texts.mjs`, `store-listing.mjs --check` | ✅ |
| `scripts/harness/embed/run.mjs` (real Chromium + the dev extension) | ✅ 124 ok, 0 fail |
| `scripts/harness/embed/film-tab.mjs` (the tab model, CI's "The film in its own tab") | ✅ 63 ok, 0 fail |
| `help`, `ext-update`, `noext` harnesses (the install page and the update notes) | ✅ |
| Two extensions on at once (`two-ext.mjs`), a11y | CI (needs the previous release's build and `axe-core`) |

## 6. Only the owner (submission day)

1. 👤 2-step verification on the publisher Google account; the contact e-mail verified in the dashboard.
2. 👤 The Brave / Edge hand test (`STATUS.md` "Owner's hand tests") right before submitting.
3. 👤 Open the three demo pages of the reviewer note once in Chrome with the extension: a video is found.
4. 👤 Upload the zip, paste the texts, upload the images, tick the boxes (`web-store.md`), **Submit for review**.
5. 👤 Edge Partner Center: the same package and texts (`web-store.md` §5).
6. Before 1.0 (optional): a lawyer reads `privacy.html` and `terms.html`.
7. While the review runs: no `PROTOCOL_VERSION` bump (the Planner tells the building sessions).
