# Research: real sync of a film-page link without the extension (card NX3)

_SRC4 / NX3 session, 23 Nov 2026. Read-only research, web search and fetch only (`community.w2g.tv` and the
competitors' own sites did not resolve from the cloud session, so their pages were read through search excerpts).
**WEAK** = single or forum source, **GUESS** = inference. Builds on `no-extension-films.md` (NX1, which led to NX2's
"🪟 Watch in a window" + hand remote); this file answers the follow-up "make it truly synced, like Watch2Gether"._

## Short answer
- **Watch2Gether does not sync an arbitrary page without its extension either.** A pasted link plays in W2G's own
  player only when it **ends in a media file type** (.mp4, .mp3, .aac, .wav, .webm, .ogv, .mpd, .m3u8) [W1]. Any
  other page goes to **W2gSync**: each person clicks Open, the page opens **in a separate window**, and the **W2G
  browser extension** (Chrome / Firefox) finds and controls the `<video>` [W2][W3]. So "like Watch2Gether" = **our
  extension**, which we already have, and our no-extension window (NX2) is W2G's flow with a hand remote on top.
- **Nobody on the market syncs an arbitrary cross-origin page without an extension or a streamed cloud browser**
  (Kosmi / Hyperbeam rooms: re-broadcasting, forbidden for us). CyTube says so outright: custom iframe embeds
  "cannot be synchronized" because most providers lack a sync API [C1].
- **Why, technically:** the same-origin rule hides another site's window or frame (its `<video>`, time, play state)
  from our page. A frame can be driven only when its player **chooses** to listen to `postMessage` (YouTube, Vimeo,
  Twitch, SoundCloud: which is why those already sync in the room). A self-hosted JW Player / Video.js / Plyr page
  does not listen.

## What each competitor does with an arbitrary page link

| Product | Without an extension | How |
|---|---|---|
| Watch2Gether | Direct media files only | File type in the link → own player; any other page → W2gSync window, **synced only with the extension** [W1][W2] |
| CyTube | Raw files only | MP4 / H.264 over HTTPS plays synced; custom iframe embeds load but are never synced [C1] |
| Metastream | No | Its extension embeds the site in its app and drives the video (GUESS: every viewer needs it) [M1] |
| Kosmi | Direct files, or a virtual browser | "URL" plays a direct file; any site via a cloud browser that streams the picture (re-broadcasting); a third-party helper extension finds file links [K1] |
| SyncUp | Its own extractor + extension | "Any HTML5 site" through its extension; "1000+ sites" through server-side extraction (forbidden for us) [S1] (**WEAK**) |
| Teleparty, Scener, Rave, Hyperbeam rooms | No | Extension only, or a streamed browser / screen (GUESS from general knowledge) |
| **Seatlit today** | Direct files + 8 official players | `.mp4 / .webm / .m3u8 / audio` and YouTube, Vimeo, TikTok, SoundCloud, Twitch, Kick live play synced in the room; any other page: extension (real sync on the film page) or NX2's window + hand remote |

## What is technically possible for us without the extension

| Path | Real sync? | Allowed? | Notes |
|---|---|---|---|
| Direct media link (file type) | Yes | Yes (the user pastes a link they have) | Already built (`html5`, HLS). `.mpd` (DASH) is the one W2G type we lack: needs a licence-checked lazy chunk (dash.js, BSD) |
| A hosted player with an official iframe API | Yes | Yes (official embed, its terms) | One adapter per API. **Embedly player.js spec** (`play`, `pause`, `setCurrentTime`, `getCurrentTime`, events) covers Bunny Stream, Gumlet, Omny and others with one adapter [P1][P2][P3]; Cloudflare Stream [P4], Wistia [P5], Dailymotion (needs a Player ID from the owner's free account) [P6] each have their own. Each host needs a CSP `frame-src` line and a privacy-policy line |
| A page that names one of those players (oEmbed `<link>` or an iframe of a known host) | Yes, through the row above | Yes: one capped fetch of public metadata, not media extraction | Server fetch with `readCapped`, timeout, no redirects to private addresses (SSRF). Hit rate on general sites is small (GUESS) |
| Reading a film page's `<video>` from our page | No | — | Same-origin rule. Only the extension can |
| Pulling the media file out of a page on our server | Technically | **No** (scraping, against most terms; SyncUp's road) | §6 / NX1: forbidden |
| Cloud / virtual browser streaming the page | Yes (one picture) | **No** (re-broadcasting a film, costs per minute) | §7 |
| Screen-capturing the film window into the room view | Local only, no sync gain | Allowed but pointless | NX1: permission prompt each time, DRM shows black |

## Compliant improvements, ranked (value / effort)
1. **Lead with the extension on page links** (S). W2G's own answer. The dialog already offers 🧩 Get the extension
   first; the small gain left is wording ("real sync, like on YouTube, right on the film's page") and remembering the
   choice. Low value now: NX2 shipped this road.
2. **A player.js-spec adapter + its hosts** (M, lane B). Real sync for creator / course / company video on Bunny,
   Gumlet, Omny… with no extension. Not where films live, so it does not answer the owner's "film sites" wish.
3. **Cloudflare Stream / Wistia / Dailymotion adapters** (M each). Same kind of audience; Dailymotion is the only one
   with a broad public catalogue (its Player ID is the owner's account task).
4. **oEmbed / known-iframe discovery for a pasted page** (M, server + Security look). Turns some page links into rows
   2–3 automatically.
5. **DASH (`.mpd`) direct links** (S–M, licence check). Closes the last gap with W2G's direct-file list.

**Not possible or not allowed:** real sync of a film site's own player without the extension (same-origin rule);
extraction, proxies, cloud browsers, ad skipping, DRM or signed-URL bypass.

## Recommendation
No build in this card: none of the allowed paths reaches film sites, which is the owner's wish, and the honest
answer is the one W2G gives: the extension. Keep NX2's window + hand remote as the no-extension fallback. If the
owner wants more no-extension sources, rows 2–5 become cards (lane B), largest reach first: Dailymotion, then the
player.js adapter.

## Sources
- [W1] [Direct link: supported servers (W2G community)](https://community.w2g.tv/t/direct-link-supported-servers/168155) — search excerpt
- [W2] [How to use W2gSync (W2G community)](https://community.w2g.tv/t/how-to-use-w2gsync/8975) — search excerpt; also `no-extension-films.md` [W1]
- [W3] [Watch2Gether on the Chrome Web Store](https://chromewebstore.google.com/detail/watch2gether/cimpffimgeipdhnhjohpbehjkcdpjolg), [on Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/w2g); [Video found but not synced](https://community.w2g.tv/t/video-found-but-not-synced/33158) (**WEAK**)
- [C1] [CyTube custom embeds and raw files (calzoneman gist)](https://gist.github.com/calzoneman/7d6289d211260339ec4f)
- [M1] [Mozilla Add-ons blog: watch videos with friends anywhere](https://addons.mozilla.org/blog/watch-videos-with-friends-anywhere-how-to-social-stream-with-browser-extensions)
- [K1] [Kosmi: Hyperbeam alternative](https://kosmi.io/hyperbeam-alternative/), [Kosmi Helper extension](https://chrome.google.com/webstore/detail/kosmi-helper/pkomofdgjghnedcjkppnmccboacbodbp) (**WEAK**)
- [S1] [SyncUp on AlternativeTo](https://alternativeto.net/software/syncup/about) (**WEAK**); `competitors/syncup.md`
- [P1] [Embedly player.js spec](https://github.com/embedly/player.js/blob/master/SPEC.rst)
- [P2] [Bunny Stream playback control API](https://docs.bunny.net/docs/playback-control-api)
- [P3] [Gumlet player.js](https://docs.gumlet.com/developers/video-player/playerjs)
- [P4] [Cloudflare Stream player API](https://developers.cloudflare.com/stream/viewing-videos/using-the-stream-player/using-the-player-api/)
- [P5] [Wistia JavaScript player API](https://docs.wistia.com/docs/javascript-player-api)
- [P6] [Dailymotion Web SDK player methods](https://developers.dailymotion.com/reference/web-sdk-player-methods)
