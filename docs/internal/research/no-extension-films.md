# Research: watching a film site without the extension (card NX1)

_Research session, 22 Nov 2026. Read-only. Trigger: the owner saw Watch2Gether open a pasted film-site link "in a new
browser window, with a plain Watch2Gether player below, nothing drawn over the site, nothing to install", and asked
why a window (not a tab, not our own page), why no overlay, and whether Sidelit could offer that to people who don't
want the extension. Method: web search excerpts; `w2g.tv` and `community.w2g.tv` did not resolve from this cloud
session (not in the allowed network domains), so W2G's own pages were read only through search excerpts.
**WEAK** = single / forum / SEO source, **GUESS** = inference. Related: `competitors/watch2gether.md`,
`competitors/no-extension-sources.md` ("Any HTML5 site" table), `competitors-how.md`._

## Short answer
- **What the owner saw is W2G's "W2gSync" app.** Pasting a link no built-in player can play auto-selects W2gSync;
  each person clicks **Open** and the film opens **in a separate window**. The official guide says W2gSync **needs the
  W2G extension to detect and control the video**; without it the window still opens, but nothing is synced (GUESS
  from the guide's wording plus the owner's report: the window opened with no install prompt). "Link Video" then
  mirrors that window into the room's player box, per person, through the browser's screen-share picker [W1][W2].
- **Without an extension, no page can read or control another site's video.** The browser's same-origin rule hides
  a cross-origin window's or frame's DOM (`<video>`, its time, its play state). So "sync" without the extension means
  **people press play themselves at the same moment**: a shared 3-2-1, a shared "pause", a shared start time.
- **Why a window:** so the film and the room are both visible at once (the room keeps chat, voice and cameras beside
  the film); a tab hides the room. Why not our own page: almost every film site forbids framing and blocks its login
  inside frames. Why no overlay: drawing on another site's page is exactly what only an extension can do.
- **Our version (proposed card NX2):** "🪟 Open the film in a window" for people without the extension (and on
  Firefox / Safari / phones), with a **hand remote**: ready check → shared 3-2-1 → "pause everyone", plus an
  always-on-top **film remote** window (the Document Picture-in-Picture window PTT1 already opens for push-to-talk).
  Extension users keep today's overlay unchanged.

## What the competitors do

| Product | Film site without an extension? | How | Sync quality |
|---|---|---|---|
| **Watch2Gether** | Opens it, yes; syncs it, no | W2gSync: "Open" → separate window per person; the extension finds and controls its `<video>`; "Link Video" mirrors the window into the room's player box with screen capture, only on that person's screen [W1][W2]. Staff to a user who saw the film only in the outer window: "completely normal… make the Watch2Gether window a bit smaller so that it does not overlap the video window" [W2] | With the extension: real sync. Without: none (each window plays on its own) |
| **SyncUp** | Partly | Its own player plays **files a server-side extractor (yt-dlp) pulls** out of 1000+ sites (50 a day free); Netflix / Disney+ "with the free browser extension" [S1][S2] | Real sync, but via extraction (our rules forbid it: `competitors/no-extension-sources.md` option C) |
| **Kosmi** | Yes | **Virtual browser**: a cloud browser opens the site and streams its picture to everyone; marketing claims Disney+ / HBO Max "without an extension", an independent guide warns DRM and regions often fail [K1][K2] | One picture for all, so "in sync" by definition; it is re-broadcasting (forbidden for us) and costs money per minute |
| **Teleparty** | No | Extension only (Chrome / Edge / Firefox), DRM services by each viewer's own account [T1] | Real sync |
| **Rave** | No (on computers) | Its own phone / TV apps with built-in services; no "paste a site link" web flow found [R1] | Real sync inside its apps |
| **Sidelit today** | No | A page link without the extension shows `extDialog` ("This link is a web page" → 🧩 Get the extension / Add anyway / Cancel); the room then shows the external-page card | — |

**So nobody gets real sync of an arbitrary film site without an extension, except by re-broadcasting (Kosmi) or
extraction (SyncUp).** W2G's no-extension path is a convenience: one click opens the right page in a window beside
the room. That is the honest feature to copy, and we can make it better than W2G's with a hand remote.

## What a web page can and cannot do with a film window (no extension)

| Wanted | Possible? | Notes |
|---|---|---|
| Open the film page | **Yes**, only from a click (popup blocker) | `window.open(url, 'sidelit-film', 'popup,width=…,height=…,left=…,top=…')` gives a real separate window on computers; on phones it opens a tab |
| Place / size it | **Yes**, at open time; later only if we keep a handle | `resizeTo` / `moveTo` work only on a popup this page opened, and only while we hold its `WindowProxy` |
| Know it was closed, focus it, close it | **Yes** with a handle | `w.closed`, `w.focus()`, `w.close()`; a film site with `Cross-Origin-Opener-Policy` cuts the handle (GUESS: few film sites set it) |
| Read its `<video>` time, play state, title | **No** | Same-origin policy; `postMessage` only reaches code that listens, and the film site doesn't |
| Play / pause / seek it | **No** | Same reason. Changing `w.location` reloads the page, that's all |
| Draw on top of the site | **No** | Only an extension (content script) can |
| Float our own small window over it | **Yes** (Chromium on computers; Firefox 151+ by Mozilla's intent to ship) | **Document Picture-in-Picture**: an always-on-top window holding our own HTML; already used by PTT1's talk window (`apps/web/src/ui/talk-window.ts`); Chrome / Edge 116+, not Safari, not phones [P1][P2] |
| See the film in our room view | Technically, by screen capture | `getDisplayMedia` → pick the film window → show it in a `<video>` on that person's own screen (W2G's "Link Video"). Local only, so not re-broadcasting, but a permission prompt every time, DRM shows black, no sync gain. **Not recommended** |

**Security note for the handle:** a popup opened without `noopener` gets `window.opener` = our room page and could
navigate it (reverse tab-nabbing). Safe pattern to review with Security: open a blank named popup, set
`w.opener = null`, then set `w.location = url` (we keep the handle; the film site loses the way back). Or plain
`noopener` (no handle: no "closed" detection, no resize).

## Why a window, not a tab, not our own page, not an overlay
1. **Window, not tab:** a tab hides the room; a window lets the film sit on the left and the room (chat, cams,
   voice, the countdown) stay visible on the right. W2G's staff answer above is exactly this. The opener can also size
   and place the window, and the screen-share picker (Link Video) lists windows on every browser.
2. **Not our own page (an iframe):** most film sites send `X-Frame-Options` / `frame-ancestors` and refuse to load
   in a frame; where they load, logins break (third-party cookies are blocked or partitioned in frames), the site's
   pop-ups and ads misbehave, and the video is still unreadable (cross-origin).
3. **Not our overlay design:** our overlay is the extension's shell iframe injected into the film page. A web page has
   no right to touch another site's page; only the browser's own windows (a popup, a Picture-in-Picture window) can
   sit on top. So the nearest thing to the overlay without an extension is the **floating film remote** below.

## Proposal: "🪟 Open the film in a window" + a hand remote (card NX2, lane A)
**Who:** anyone in a room whose item is a film page (`media.kind === 'page'`) and who has no extension, or is on
Firefox / Safari / a phone. Extension users see no change (their overlay and real sync stay).

1. **Adding the link.** `extDialog` gets a second main choice: **🧩 Get the extension** (recommended: "real sync,
   right on the film") and **🪟 Watch in a window** ("no install; everyone starts together by hand"). "Add anyway"
   becomes the window choice.
2. **The room view for that item** (instead of the player): the site's name and the link, a big **🪟 Open the film**
   button (each person clicks it: popup rules need a click), and the **hand remote**:
   - **Ready check:** "Find the spot, pause there, then press ✅ Ready." Shows who is ready (people list ticks).
   - **▶ Start together:** when all present people are ready (or the host / anyone presses it anyway), the server
     schedules a start a few seconds ahead; every client shows the existing 3-2-1 countdown (`countdown.*` texts,
     `ServerClock` time) with a sound, a tab-title flash and, on phones, a vibration. Everyone presses play on "Go".
   - **⏸ Pause everyone:** a room-wide banner + sound "Alex paused: pause yours" and a 🕐 field "we're at 1:02:15"
     (the presser types the time their player shows) so everyone can meet there; then Ready → Start again.
   - **Accuracy, said plainly in the help:** within about a second (reaction time and buffering); site ads or a
     slow buffer push one person behind; "Pause everyone → Ready → Start" fixes it.
3. **The film window:** opened beside the room, about two thirds of the screen wide (`screen.availWidth`), named
   `sidelit-film` so a second click reuses it; handle kept with the opener cut (security note above). A "closed"
   check flips the button back to "Open the film".
4. **The floating film remote (computers, Chromium; Firefox when it ships Document PiP):** the PTT1 talk window grows
   a film mode: countdown, ✅ Ready, ▶ Start together, ⏸ Pause everyone, mic / push-to-talk, the last chat line. It
   floats over the film window, so the room stays at hand while the film fills the screen. Nothing is drawn on the
   film site itself. Fallback: the room tab beside the window.
5. **Phones:** "Open the film" opens a tab; the countdown also comes as a sound + vibration when the room tab is in
   front; voice may stop while the room tab is in the background (iOS). Good enough for "the phone site must work";
   the extension is not an option on phones anyway.
6. **Server:** a small optional message set on the existing room (no protocol bump: optional new fields): `ready`
   per person for the current item, `handStart` (start at server time T, rate-limited), `handPause` (+ optional
   time text, through `cleanText`). The server owns the state like everything else (CLAUDE.md §7).
7. **Not in this card:** screen-capture mirroring, any proxy / virtual browser / extraction (forbidden), auto-detecting
   play state.

**Done when:** a page link without the extension can be added as "Watch in a window"; Open / Ready / Start together
/ Pause everyone work for 3 people locally (e2e with `GameSocket`-style fake clients for the server part); the film
remote opens in Chromium; the window is opened with the opener cut (Security look); help + extension page say what
works with and without the extension (neutral wording, §6); EN + TR texts; **Test Lab hook** "hand-sync room" (a page
item, three fake people, buttons to fire ready / start / pause); first look at 1366, 1920, tablet and phone.
**Size:** M. Lane A (room UI, server messages), the film-remote part touches `talk-window.ts`.

## Open question for the owner (via the Planner)
**For people without the extension, what should a film-site link do?**
- **A (recommended) Window + hand remote + floating remote:** opens the film in a window beside the room; ready check,
  shared 3-2-1, "pause everyone"; a small always-on-top remote on Chrome / Edge. Preview: "🪟 Open the film ·
  ✅ Ready (2/3) · ▶ Start together · ⏸ Pause everyone".
- **B Window + hand remote only:** the same without the floating remote (the room tab stays the remote). Smaller.
- **C Keep it as today:** the dialog only points to the extension; no work.

## Sources
- [W1] [How to use W2gSync (Watch2Gether community guide)](https://community.w2g.tv/t/how-to-use-w2gsync/8975) and [So benutzt du W2gSync](https://community.w2g.tv/t/so-benutzt-du-w2gsync/191209): "W2gSync requires our browser extension to be installed to detect and control the video on external sites"; "Each user must click on Open. The video will then open in a separate window"; "Click on Link Video in the player. Select the W2gSync window from the selection dialog" — search excerpts, seen 22 Nov 2026 (page not reachable from the session)
- [W2] [Watching Amazon prime Movies (W2G community)](https://community.w2g.tv/t/watching-amazon-prime-movies/58160), [The "Open" button doesn't work](https://community.w2g.tv/t/the-open-button-doesn-t-work/206771), [YouTube link opening in W2GSync?](https://community.w2g.tv/t/youtube-link-opening-in-w2gsync/178280) — search excerpts (**WEAK**, forum); staff quote on resizing the window
- [S1] [SyncUp on AlternativeTo](https://alternativeto.net/software/syncup/about) and `competitors/syncup.md` sources 5, 7, 9 (yt-dlp, 50 a day)
- [S2] [SyncUp on Product Hunt](https://www.producthunt.com/products/syncup-watch-together/reviews) — "add Netflix and Disney+ with the free browser extension" (**WEAK**)
- [K1] [Kosmi: Disney+ Watch Party](https://kosmi.io/disney-plus-watch-party), [HBO Max Watch Party](https://kosmi.io/hbo-max-watch-party) — vendor (**WEAK**)
- [K2] [Apps to watch movies together remotely (DocumentaryTube)](https://www.documentarytube.com/blog/apps-to-watch-movies-together-remotely-best-options-for-netflix-youtube-phones-and-more/) — (**WEAK**)
- [T1] [Teleparty on Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/netflix-party-is-now-teleparty/), [TechRadar: how to use Teleparty](https://www.techradar.com/how-to/how-to-use-netflix-party-to-watch-tv-and-movies-together-online)
- [R1] [Rave on AlternativeTo](https://www.alternativeto.net/software/rave/about/) — (**WEAK**)
- [P1] [Chrome: Picture-in-Picture for any Element](https://developer.chrome.com/docs/web-platform/document-picture-in-picture), [MDN: Document Picture-in-Picture API](https://developer.mozilla.org/docs/Web/API/Document_Picture-in-Picture_API), [caniuse](https://caniuse.com/mdn-api_documentpictureinpicture)
- [P2] [Mozilla dev-platform: Intent to ship Document Picture-in-Picture (Firefox 151)](https://groups.google.com/a/mozilla.org/g/dev-platform/c/ZYhF7VNXwQU) — Apr 2026; [web-platform-dx developer-signals #260](https://github.com/web-platform-dx/developer-signals/issues/260)
