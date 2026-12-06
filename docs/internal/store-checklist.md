# Store submission checklist (card STORE4, run 1 Dec 2026; re-run by STORE5, 6 Dec 2026)

The check that the Chrome Web Store (and Edge Add-ons) package is complete and true for **today's extension**: the
tab model (ALT3), the call window (CAM12), the two-extensions guard (EXT-FIX), and since 1 Dec the plain "Chrome blocks
us here" notice and the bug-report trail (EXT-FIX2), the service-worker restart fixes (EXT-REVIEW) and the film site's
own full screen (EXT-FS). The texts to paste are in `web-store.md` (with `{NAME}` / `{SITE}` placeholders, filled by
`node scripts/day-of-name.mjs`); this page says, per item, how it is checked and the result of the last run.

Legend: ✅ checked and true · ⚠️ true, with a note · 👤 only the owner · ❓ open (sent to the Planner)

## 0. What changed since the 1 Dec run (STORE5)

| Change | Effect on the store package | Result |
|---|---|---|
| EXT-FIX2: a plain notice when Chrome blocks the extension on a site; the toolbar window's "Details for a bug report" | the trail (24 lines: time, tab number, host) lives in `chrome.storage.session`, shown only in the popup | ⚠️ the `storage` justification now names it (`web-store.md` §2); not "collected" (never leaves the device), no data box changes; the listing says the button "shows details for a bug report" |
| EXT-REVIEW: the background's state survives the service worker stopping; one film tab per press; an installed-app room opens the film in a normal window | `chrome.storage.session` + `chrome.windows.update` (no permission needed) | ✅ no new permission |
| EXT-FS: a film site's own full screen makes the whole film page with the room full screen | the packaged `fullscreen-guard.js` (already declared under `scripting`) | ✅ the `scripting` justification already covers it |
| MUS3 song lists (website) | none in the extension; listing gets one bullet | ✅ |
| MUS5 screenshot reader, MUS2 music-link card (website; #946 and #949 merged 6 Dec) | none in the extension: the site's own CSP gets `'wasm-unsafe-eval'` (the room `/r/*` and the reader's `/ocr/*` only) and a self-hosted Tesseract.js under `/ocr/`; the room runs in the shell as a cross-origin page, never in the extension's context, so it isn't extension remote code | ✅ for the extension; §4 re-checked after they landed: `third-party-notices.txt` names Tesseract.js / core / Tesseract / Leptonica / tessdata (#946), `privacy.html` says the picture is read in the browser, never sent or kept (EN + TR, "What we use and why" + a 6 Dec change line) |
| CAM14, CHAT1, LAB2, GL11 (website) | the screenshots are older than CAM14 / CHAT1 | ⚠️ re-capture (§2) |

## 1. Package and manifest (`apps/extension/build.mjs`)

| Item | How it is checked | Result (6 Dec 2026) |
|---|---|---|
| Builds | `npm run store` | ✅ `store/screenwithme-<version>.zip`, 16 files, 103 kB unpacked / 53 kB zipped (0.9.97.141 + MUS3) |
| Version from the build | CI writes the release number into `apps/extension/package.json` and the zip; never edited by hand (CLAUDE.md §9) | ✅ the local zip carries the last committed number; the live site's `/screenwithme-extension.zip` carries the live one |
| Name in one place | `store/listing.mjs` `PRODUCT` → manifest `short_name`, `default_title`, `_locales` title, popup header, shell title, store images | ✅ the built manifest: `short_name` and `default_title` from `PRODUCT`, `_locales` titles from `listing.mjs` |
| Title / summary per language | `_locales/en`, `_locales/tr`; `node scripts/store-listing.mjs --check` (CI): title ≤ 75, summary ≤ 132 | ✅ EN 39 / 125, TR 44 / 124 characters |
| Least permissions | manifest: `storage`, `scripting`, host `<all_urls>`; nothing else (`offscreen` gone since ALT3; no `tabs`: tab URLs come with the host permission) | ✅ every one is used (`web-store.md` §2) and has a justification |
| `content_scripts` | `content.js` in every frame of every site except ours (dormant outside a room's film tab); `site-bridge.js` on our site only | ✅ |
| `fullscreen-guard.js` | not a manifest script: injected by the background only into a room's film tab (`scripting`, `world: MAIN`) | ✅ |
| `web_accessible_resources` | `shell.html` + `shell.js`, `use_dynamic_url: true` (pages can't probe the extension) | ✅ |
| No remote code | the built files scanned for `eval(`, `new Function`, `importScripts`, dynamic `import(` | ✅ none (6 Dec); the only outside address in the code is our own site (`site.config.json`: shell iframe, links, the site-bridge match); the extension makes no network requests of its own |
| Extension CSP | manifest has no `content_security_policy`: MV3's default (`script-src 'self'`) | ✅ the site's `'wasm-unsafe-eval'` (MUS5) is the website's header, not the extension's |
| Icons 16 / 32 / 48 / 128 | `apps/extension/static/` | ✅ |
| `minimum_chrome_version` 116 | manifest | ✅ |

## 2. Store images (`npm run store`)

| Item | How | Result |
|---|---|---|
| Screenshots 1280×800 × 5 | `store/screenshot-1..5.png` from `store/src/shots.html` | ✅ film tab with the room; room tab → film tab; the call window; a game table; privacy + invite |
| Real, current screens | `store/src/captures/` made by `scripts/store-capture.mjs` (real Chromium + this extension + the local server; the old hand-made `store/src/room.html` copy is gone) | ⚠️ captured 1 Dec 2026, older than CAM14 (call window polish) and CHAT1 (mentions, message reactions): **re-capture all five on the day, after `site.config.json` has the own domain** (the invite box must show the final address); shot 1 with a chat reaction, shot 3 the new call window (`web-store.md` §1) |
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
| Data boxes | ✅ each matches a `privacy.html` section on `main` (6 Dec 2026); nothing new collected by the extension since 1 Dec (§0) |
| ✅ (was ❓ on 1 Dec) `privacy.html` "Permissions" names both `scripting` uses | the site bridge after install and the fullscreen helper in a room's film tab (EN + TR, LEGAL2) |
| ✅ (was ❓ on 1 Dec) `privacy.html` "Browser extension" says key presses, clicks and mouse moves over the film go to our own room layer on the same page | matches "User activity" in the store form |
| ⚠️ the bug-report trail (EXT-FIX2) is not in `privacy.html` | it never leaves the computer (session storage, cleared when the browser closes) and is only shown to the user; one line under "What stays on your device" would make the policy complete: proposed to the Planner (LEGAL card), not a store blocker |

## 5. Tests run for this card (STORE5, 6 Dec 2026, `main` at `ed57ed6`)

| Test | Result |
|---|---|
| `npm run store` | ✅ zip, images, listing texts |
| `npm run typecheck`, `npm test` | ✅ (see the PR) |
| `node scripts/store-listing.mjs --check`, `check-name.mjs`, `day-of-name.mjs --check` | ✅ |
| `node scripts/check-yt-audit.mjs` | ✅ against the built site of the same `main` (`apps/web/dist`, served locally): this cloud session's network does not reach the workers.dev address; `main`'s deploy and live e2e for this commit are green in Actions. Run it once more on `{SITE}` on the day |
| `scripts/harness/embed/run.mjs`, `film-tab.mjs`, `two-ext.mjs`, a11y | CI on every extension PR since 1 Dec (EXT-FIX2, EXT-REVIEW, EXT-FS), green on `main`; not re-run here (no extension code changed) |

## 6. Only the owner (submission day)

0. The "Day of the name" order at the top of `docs/internal/youtube-audit/README.md` comes first (domain, address,
   screenshots).
1. 👤 2-step verification on the publisher Google account; the contact e-mail verified in the dashboard.
2. 👤 The Brave / Edge hand test (`STATUS.md` "Owner's hand tests") right before submitting.
3. 👤 Open the three demo pages of the reviewer note once in Chrome with the extension: a video is found.
4. 👤 Upload the zip, paste the texts, upload the images, tick the boxes (`web-store.md`), **Submit for review**.
5. 👤 Edge Partner Center: the same package and texts (`web-store.md` §5).
6. Before 1.0 (optional): a lawyer reads `privacy.html` and `terms.html`.
7. While the review runs: no `PROTOCOL_VERSION` bump (the Planner tells the building sessions).
