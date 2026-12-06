# Research: a whole music playlist into the room in one paste (card MUS1)

_Research session, 6 Dec 2026, card MUS1 from the Planner. Read-only except this note._

**The owner's idea (6 Dec 2026):** someone pastes a Spotify (or other) playlist link into the chat or the add box;
Seatlit recognises it, gets the songs and plays them one after another in the room (in Spotify if possible, otherwise
on YouTube), as a flow with a friend. Second idea: an AI (an open model, maybe on the user's own GPU) reads the song
names from a screenshot of a playlist and does the same.

**Limits of this note.** Facts come from web search excerpts of the official pages (developer.spotify.com,
developers.google.com, developers.cloudflare.com, developer.apple.com), GitHub issues of libraries that had to follow
the API changes, forums and the press. Each fact is marked **(firm)** = an official page or several agreeing sources,
or **(weak)** = one secondary source, a forum post or my own reading. No live API call was made (no keys in the cloud
session). Package sizes were measured with `npm pack` on 6 Dec 2026 (firm). Before building, the Developer reads the
official reference of the API once and makes one real call.

## Short answer

- **Spotify links: we cannot read the songs of someone else's Spotify playlist any more, in a way Spotify allows.**
  Since the February 2026 Web API change, a playlist's items come back only for playlists the logged-in user owns or
  collaborates on, and a new app in "development mode" may have 5 users, owned by a Premium account. The way out
  ("extended quota") is only for registered companies with 250,000 monthly users. Scraping open.spotify.com is
  forbidden by Spotify's user guidelines. So: **no Spotify reading** before or after 1.0, unless Spotify changes.
- **Playing in Spotify itself: no.** Spotify's Developer Policy forbids mixing its streams with another service's
  content in one product and "one source to many listeners"; the embed plays 30 s previews unless each listener is
  logged in (and often even then when started by script); the Web Playback SDK needs Premium + login per listener and
  hits the same 5-user cap. Spotify has its own "Jam" for listening together.
- **What works today with no new code:** a **YouTube Music** playlist or album link (card CR2: 2 quota units per 50
  songs). YouTube Music Premium and TuneMyMusic-style tools move a Spotify playlist into YouTube Music; then the
  YouTube Music link plays in the room.
- **What could be built:** a **song list** paste (plain text "Artist – Title" lines, no AI) that the room matches to
  YouTube videos **one song ahead**, with a shared match cache. Its cost is the YouTube quota: about 101 units per
  new song, so ~99 new songs a day for the whole site on today's 10,000 units. It needs YTQ1 (more quota) first to be
  safe at scale.
- **Screenshot → songs:** possible later with in-browser OCR (Tesseract.js, Apache-2.0, ~6 MB downloaded once, the
  image never leaves the device) feeding the same song list. A small vision model on the user's GPU is too big for a
  phone (≈ 300 MB – 1.2 GB) and WebGPU is not everywhere; Cloudflare Workers AI sends the image to a server and has a
  small free quota. **No AI is needed for links.**
- **Other services:** **Deezer** has a public, keyless playlist API (best of the "other" services, weak on terms);
  **Apple Music** needs the paid Apple developer program and still can't reliably read other people's playlists;
  **Tidal** has a new catalog API with client credentials (weak); **SoundCloud** sets stay "links only" (API needs
  Artist Pro, `more-players.md`).

## 1. Reading a playlist's tracks

### Spotify Web API

| Rule | Detail | Source |
|---|---|---|
| **27 Nov 2024** | New apps (and dev-mode apps without a pending extension) lost Spotify-owned **editorial and algorithmic playlists**, recommendations, related artists, audio features, featured / category playlists and 30 s preview URLs | (firm) [Spotify blog](https://developer.spotify.com/blog/2024-11-27-changes-to-the-web-api), [TechCrunch](https://techcrunch.com/2024/11/27/spotify-cuts-developer-access-to-several-of-its-recommendation-features) |
| **Extended quota, since Mar / 15 May 2025** | Only organisations (not individuals); a registered business, an active launched service, **250,000 monthly active users**, key Spotify markets | (firm) [Quota modes](https://developer.spotify.com/documentation/web-api/concepts/quota-modes); 250k figure (weak) [community](https://community.spotify.com/t5/Spotify-for-Developers/Clarification-on-Extended-Quota-Mode-Eligibility/td-p/7503072) |
| **Feb 2026 dev mode** | Dev-mode app: **5 users** (was 25), the app owner needs **Premium**; new apps from 11 Feb, existing dev-mode apps from 9 Mar 2026 | (firm) [TechCrunch 6 Feb 2026](https://techcrunch.com/2026/02/06/spotify-changes-developer-mode-api-to-require-premium-accounts-limits-test-users/), [migration guide](https://developer.spotify.com/documentation/web-api/tutorials/february-2026-migration-guide) |
| **Feb 2026 playlists** | `GET /playlists/{id}/tracks` removed, `/items` added; **"Playlist contents (items) are only returned for playlists the user owns or collaborates on"**; some report a 403 for followed playlists; other users' playlists endpoints removed | (firm) [changelog](https://developer.spotify.com/documentation/web-api/references/changes/february-2026), [migration guide](https://developer.spotify.com/documentation/web-api/tutorials/february-2026-migration-guide); 403 (weak) [music-rotater PR](https://github.com/bitspace/music-rotater/pull/3) |
| **Client credentials** (no user login) | No user means no "owner", so by the rule above no items; I found no source that says otherwise | (weak, my reading) |
| **Page size** | Items come 50 / 100 a page (old `/tracks`: 100) | (weak) |
| **Moving playlists to another service** | Historically forbidden ("do not transfer Spotify Content to a competing service", SongShift 2020), later allowed only for the user's **own** playlists' metadata | (weak) [AppleInsider 2020](https://appleinsider.com/articles/20/10/12/spotify-reportedly-threatens-developers-over-transferring-playlists-to-other-services) |

**Conclusion:** a friend's or a public Spotify playlist cannot be read by us. Even "log in with Spotify, read your own
playlist" works for 5 people only. Spotify itself added playlist import *into* Spotify (TuneMyMusic, Nov 2025, firm,
[TechCrunch](https://techcrunch.com/2025/11/20/spotifys-latest-feature-lets-you-transfer-playlists-from-other-services/)),
not out of it.

### oEmbed, embed pages, scraping
- **oEmbed** (`open.spotify.com/oembed`) returns a title, a thumbnail and the embed HTML, **no track list**; the
  documented inputs are track, album, artist, show, episode (playlists are not listed and have been unreliable)
  (firm, [oEmbed reference](https://developer.spotify.com/documentation/embeds/reference/oembed)). Useful at most for a
  nice "Spotify playlist: <name>" card with its picture, nothing more.
- **The embed page / open.spotify.com HTML** shows the songs, but reading it with code is scraping. Spotify's User
  Guidelines forbid "crawling" or "scraping", manual or automated, with bots, scrapers or spiders (firm,
  [User Guidelines](https://www.spotify.com/legal/user-guidelines)). It would also break whenever Spotify changes its
  page. **Not allowed, not recommended.**

### Other services

| Service | Read a public playlist? | Key / cost | Terms | Verdict |
|---|---|---|---|---|
| **YouTube Music** | **Yes, built** (CR2, `GET /api/youtube/playlist`, `parsePlaylist` in `media.ts`) | our YouTube key; 2 units per 50 songs | YouTube API Services terms (already followed) | the route to point people to |
| **Deezer** | Yes: `api.deezer.com/playlist/{id}` and `/tracks`, JSON, **no key**; writes need OAuth (weak, [apis.io](https://apis.io/apis/deezer/deezer-playlist-api/), [deezer-python](https://github.com/browniebroke/deezer-python/blob/v5.10.0/docs/usage.md)); ISRC on tracks reported by scrapers, not checked (weak); ~50 requests / 5 s (weak) | free | "Commercial use is not possible unless there is a commercial agreement" (firm, [Deezer FAQ](https://support.deezer.com/hc/en-gb/articles/360011538897-Deezer-FAQs-For-Developers)); we are free and ad-free, so likely fine, but check the guidelines before building | possible after 1.0 |
| **Apple Music** | Catalog (Apple-curated) playlists yes; a user's shared `pl.u-…` playlist unreliable ("resource not found" reports) (weak, [forum](https://developer.apple.com/forums/thread/123894)) | developer token from the **paid** Apple Developer Program (firm, [docs](https://developer.apple.com/documentation/applemusicapi/generating-developer-tokens.md)) | Apple's agreement | not worth it now |
| **Tidal** | New JSON:API (`openapi.tidal.com/v2`) with client credentials, "playlist items" endpoint (weak, [minim docs](https://minim.readthedocs.io/en/latest/api/minim.tidal.API.html)) | free developer app | not read | small user base; later, if asked |
| **SoundCloud sets** | API needs Artist Pro; links only (firm, `more-players.md` update 15 Nov 2026) | — | — | no |

## 2. Matching each song to a YouTube video

**Cost (firm, our own code):** `search.list` = 100 units, plus `videos.list` = 1 unit for length and shape, so **101
units per searched song** (`apps/server/src/youtube.ts` `youtubeSearch`). The free quota is 10,000 units a day for the
whole site (card YTQ1), shared with search, the Shorts / video feeds and "more like this". Matching a 30-song playlist
up front = 3,030 units (30 % of the day). That is the whole problem; the matching itself is easy.

**Cheaper paths:**
1. **Match lazily, one song ahead.** The queue holds the song as text ("Artist – Title"); the server searches when
   the song becomes "next", not when the list is pasted. A list nobody listens to costs nothing; a 2-hour session is
   ~30 songs at most.
2. **A shared match cache in the Worker.** Key = the normalised text (lower case, accents and "(Official Video)" /
   "feat." removed); value = the video id. Popular songs are matched once for everyone. YouTube lets us keep API data
   up to 30 days (our code already caches searches for a day on that basis, `RESULT_TTL_S`); a 30-day TTL fits
   (weak on the exact clause, firm that we already rely on it). The Cache API is per Cloudflare location; a global
   cache needs KV (free: 1,000 writes / 100,000 reads a day, weak) or a Durable Object. A per-location cache is
   enough to start.
3. **Hints instead of a second search:** ask for `videoCategoryId=10` (Music) and prefer a channel whose name ends in
   " - Topic" (YouTube's automatic "art track" channels, the plain studio recording), then the artist's official
   channel. If the source gave a length (Deezer does), drop a result more than ~10 s off. One search, picked well.
4. **ISRC does not help:** the YouTube Data API has no ISRC search (weak: none found). Deezer's ISRC is only useful as
   a cache key.
5. **A per-room daily cap** (e.g. 40 matched songs per room a day) and the existing per-address limit, so one room
   can't empty the day.

**Accuracy (weak, from how YouTube search behaves):** "Artist – Title" + Music category gets the right song for most
popular tracks; the misses are live versions, covers, lyric videos, and songs with very common titles. The room can
show "matched: <video title>" with a ↻ "wrong song?" button that tries the next result (costs nothing extra: the same
search page is cached).

**YouTube API Services policies:** searching YouTube by words and playing the result in the embedded player is the
normal, intended use (firm, it is what our search box already does under the same policies). No rule found against
choosing which video to search for from another service's song names (weak). The rules that matter are the ones we
already follow: no overlays on the player, YouTube branding next to results (YTQ1), data kept ≤ 30 days, no
downloading (firm, [Developer Policies](https://developers.google.com/youtube/terms/developer-policies)). The YTQ1
audit form should mention "song lists matched to YouTube videos" as a use, so the quota request covers it.

## 3. Playing in Spotify itself

| Way | What it needs | Verdict |
|---|---|---|
| **Web Playback SDK** | Premium for **every** listener (firm, [docs](https://developer.spotify.com/documentation/web-playback-sdk)), each logs in with Spotify, our app in dev mode = **5 users total** (firm), extended quota out of reach (firm) | no |
| **iFrame embed** (+ iFrame API) | Full tracks only when the listener is logged in to spotify.com in that browser and the frame has `allow="encrypted-media"`, else **30 s previews** (firm, [troubleshooting](https://developer.spotify.com/documentation/embeds/tutorials/troubleshooting)); play / resume started by the API falls back to previews even for Premium (weak, [community](https://community.spotify.com/t5/Spotify-for-Developers/Spotify-iframe-API-play-resume-starts-preview-playback-while/td-p/7430703)); full playback only on desktop web (weak, staff reply) | no (previews in a synced room are useless) |
| **Our extension commanding open.spotify.com's own player** | Each person logged in with their own account (Premium for free seeking / no ads); no DRM bypass (we would only press play / pause / seek). Technically like any film site. But Spotify's terms forbid scripts that manipulate the service (weak reading), a Spotify staff member said syncing accounts, especially Premium with Free, may breach policy (weak, [community](https://community.spotify.com/t5/Spotify-for-Developers/Synchronization-restriction-request-for-clarification/m-p/5139804/highlight/true)), and the extension's store review would see a "music service controller" | not before 1.0; a "Big services" research card after 1.0 at most |
| **Spotify's Developer Policy in general** | "Do not create any product or service which is integrated with streams or content from another service" and no "non-interactive webcasting" (one source to many simultaneous listeners) (firm text, [Developer Policy](https://developer.spotify.com/policy/), effective 15 May 2025; how it applies to us: weak) | a room that mixes Spotify and YouTube is exactly what the first rule forbids |

**Spotify Jam** already does "listen together": remote Jam needs Premium, runs in the desktop and mobile apps, not
clearly in the web player (firm for Premium, weak for web, [Spotify support](https://support.spotify.com/ke-en/article/jam/)).
For a pure "Spotify with a friend" evening, Jam is the honest answer; Seatlit's value is watching + listening + chat +
games across sources.

## 4. Screenshot or plain-text list → song names

| Way | Size / speed | Licence | Privacy | Cost | Verdict |
|---|---|---|---|---|---|
| **Plain text parsing** (no AI) | a few hundred bytes in `packages/shared` | ours | text goes to our Worker only when matched (like a search today) | 0 | **yes, first**: lines like "Artist – Title", "Title by Artist", numbered lists, "1. …", tabs from a copied table; a line we can't split stays a search text |
| **In-browser OCR: Tesseract.js** | `tesseract.js` 7.0.0, 1.4 MB unpacked (the npm package; the browser loads one worker + one core); `tesseract.js-core` wasm ≈ **3.5 MB** per build; English `4.0.0_best_int/eng.traineddata.gz` ≈ **2.9 MB** (measured, firm); Turkish data similar (weak). A screenshot takes ~1–3 s on a laptop, longer on a phone (weak) | **Apache-2.0** (core and js), language data MIT package (firm) | **the image never leaves the device** | 0 | **yes, later**: a lazy chunk; all files self-hosted under our origin (no new CDN host). CSP: the room's `script-src` needs `'wasm-unsafe-eval'` for WebAssembly, and the worker is `worker-src 'self'` (already) — a security-review line |
| **Small vision model on the user's GPU** (Transformers.js / WebLLM, WebGPU) | Smallest usable OCR-capable models are hundreds of MB (GLM-OCR q4f16 635 MB, a 1B model ~1.2 GB) (firm for those two, [HF](https://huggingface.co/wolfofbackstreet/GLM-OCR-ONNX-q4f16)); WebGPU missing or slow on many phones; no phone benchmarks found (weak) | Transformers.js / WebLLM Apache-2.0, but each **model** has its own licence (some non-commercial) | on device | 0, but a huge download | **no**: 100× the OCR size for little gain on clean screenshots |
| **Cloudflare Workers AI** (e.g. Llama 3.2 11B Vision) | server side, fast | Meta's model licence (not MIT / Apache / BSD) | **the image is uploaded** to Cloudflare | free 10,000 neurons / day, then $0.011 per 1,000 (firm, [pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/)); an image is many input tokens (weak) | **no**: privacy change, licence rule, and a second quota to run out |
| **None** (links only) | — | — | — | — | the default until a card is picked |

**Do we need "AI" for links? No.** Links are recognised by rules (`media.ts`). OCR is the only step that needs a
model, and Tesseract is a classic OCR engine, not a chatbot. The screenshot path also has a human step: the room shows
the read song names in an editable box before anything is matched, so OCR mistakes cost nothing.

**Room size budget:** the room's JS budget is tight (`scripts/size-budget.mjs`); the text parser (< 1 kB) can live in
the shared code; OCR must be a lazy chunk loaded only after the person picks a picture (`loadChunk`, fails closed).

## 5. Recommendation

Ranked by value × effort × risk:

| # | What | Value | Effort | Risk | When |
|---|---|---|---|---|---|
| 1 | **MUS2: "This is a Spotify / Apple Music / Deezer / Tidal link" help** in the add box and chat: name the list if oEmbed gives it, then say plainly we can't open it and show the two ways that work: move it to YouTube Music and paste that link, or paste the song names | medium (stops a dead end) | small (copy + link detection, no API key) | none | could go before 1.0 as a fix of a dead end (Planner / owner decides; new sources are frozen, this adds none) |
| 2 | **MUS3: song list paste** (plain text → queue of "songs to find", matched one ahead on the server, shared cache, Music category + " - Topic" preference, per-room cap, "wrong song?") | high (the owner's real wish, works for any service's list) | medium | quota: needs YTQ1 granted or a strict cap | after 1.0, or before 1.0 only with a low cap |
| 3 | **MUS4: Deezer playlist link → song list** (keyless API, feeds MUS3) | medium (Deezer is big in Türkiye and France, weak) | small once MUS3 exists | Deezer terms (check) | after 1.0, after MUS3 |
| 4 | **MUS5: screenshot → song list** (Tesseract.js lazy chunk, self-hosted, editable result, feeds MUS3) | medium (fun, covers Spotify without touching Spotify) | medium | CSP `'wasm-unsafe-eval'`, ~6 MB first use | after 1.0, after MUS3 |
| — | Spotify Web API, scraping Spotify, Spotify playback (SDK / embed / extension), Workers AI vision, a GPU vision model | — | — | terms / caps / privacy / size | **not recommended** |

**Why this order:** the Spotify route is closed by Spotify's own rules, not by our effort. Everything valuable goes
through "song names → YouTube", so the song list (MUS3) is the core; links from open services (Deezer) and screenshots
are two ways to fill it. The quota is the real limit, so MUS3 waits for YTQ1 unless it starts with a small cap.

## Proposed cards (for the Planner to copy into `CARDS.md`)

### MUS2. A music-service playlist link explains what to do (Research MUS1; lane A)
- Why: today a pasted Spotify / Apple Music / Deezer / Tidal playlist link is a dead end. We can't read those lists
  (MUS1: Spotify's 2026 API rules; scraping is forbidden), but YouTube Music playlists already play (CR2).
- What: `media.ts` recognises `open.spotify.com/playlist|album/…`, `music.apple.com/…/playlist|album/…`,
  `deezer.com/…/playlist|album/…`, `link.deezer.com/…`, `tidal.com/…/playlist|album/…` as `musicList` (no new
  player kind). The add box and a chat link show one short card: "Seatlit can't open <service> lists. Move it to
  YouTube Music and paste that link, or paste the song names." (EN + TR texts). No API call, no key. Optional: the
  list's name and picture via Spotify oEmbed through the Worker (cached) — only if `connect-src` / `img-src` changes
  are accepted (`i.scdn.co`); default off.
- Done when: each service's link shows the card in the add box and in chat (computer + phone); YouTube Music links
  still queue as before; Test Lab hook `music-list-link` pastes each service's sample link and checks the card;
  `media.test.ts` cases for every link form.
- Tests: unit (link forms), the add-box harness, `check-texts.mjs`.
- Owner's pick: none (copy follows the glossary).

### MUS3. Paste a song list, the room finds each song on YouTube (Research MUS1; lane A + server)
- Why: the owner's wish ("a flow with a friend instead of adding songs one by one") for any service, without
  touching Spotify's API.
- What: a pasted text of ≥ 2 lines that look like songs ("Artist – Title", "Title by Artist", numbered) becomes a
  queue of "songs to find" (text items, ≤ 50, `cleanText`). The server matches the **next** song only (search.list
  with the Music category, prefer " - Topic" / the artist's channel, length check when known), caches the match by
  normalised text for 30 days (Cache API first), and counts it in the quota counters (Y3). Per-room cap (e.g. 40
  matches a day) and the per-address limit; when the quota or cap is used up, the song stays as text with "find
  later". The playing song shows "matched: <video title>" and a "wrong song?" button (next result from the cached
  page). Protocol: an optional new queue item field, no version bump. Privacy: the song names are sent to YouTube's
  search like a typed search (check `privacy.html` covers it).
- Done when: a 10-song list plays through with one search per song at most and zero for cached songs; the cap and
  quota states show plainly; Test Lab hook `music-list-paste` (fake search answers on `SWM_LAB_SERVER`) and scenario
  "list of 10, two wrong matches fixed"; works on computer and phone.
- Tests: unit (parser, normaliser), `sync-engine.test.ts` unchanged, a server e2e with a fake YouTube, the quota
  counter test.
- Owner's pick: before 1.0 with a low cap, or after YTQ1's extra quota (recommended: after YTQ1).

### MUS4. A Deezer playlist link fills the song list (Research MUS1; server)
- Why: Deezer is the one big service whose playlists can be read without a key.
- What: `api.deezer.com/playlist/{id}/tracks` via the Worker (cached a day, per-address limit, ≤ 100 songs), artist
  + title + length → MUS3's song list. Re-read Deezer's API terms and guidelines first; attribution "from Deezer".
- Done when: a public Deezer playlist link queues its songs as MUS3 items; private / unknown lists say so; Test Lab
  hook `deezer-list` with a fake Deezer answer.
- Tests: unit (answer parsing), server e2e with a fake Deezer.
- Owner's pick: build it or not (after MUS3).

### MUS5. A screenshot of a playlist becomes a song list (Research MUS1; lane A)
- Why: covers Spotify, Apple Music and any app without touching their APIs; the owner's "AI" idea, done with OCR on
  the device.
- What: "📷 From a screenshot" in the add box opens a picture; Tesseract.js (Apache-2.0, self-hosted, a lazy chunk,
  EN + TR data) reads it in the browser; the lines go into an editable box; "Add" sends them to MUS3. The image never
  leaves the device. CSP: `'wasm-unsafe-eval'` for the room only (security review line), no new hosts;
  `third-party-notices.txt` line; size budget unchanged (lazy).
- Done when: a sample Spotify / Apple Music / YouTube Music screenshot (EN and TR UI) gives ≥ 90 % correct lines on
  a laptop; phone works or says "use a computer"; Test Lab hook `ocr-list` runs a bundled sample image.
- Tests: a harness with sample images, the size budget, the CSP check.
- Owner's pick: build it or not (after MUS3).

### Not proposed
Spotify Web API reading, Spotify playback in the room (SDK, embed, extension on the Spotify web player), scraping
open.spotify.com, Cloudflare Workers AI vision, a GPU vision model. Reasons in §1, §3 and §4. Revisit only if Spotify
changes its developer rules (a "Big services" research note after 1.0).

## Addendum: Deezer's developer terms (lane A, 6 Dec 2026; MUS4 dropped)
Read at developers.deezer.com/termsofuse ("Last updated: 27 October 2026"), verbatim:
- "Access to the DEEZER API and to the DEEZER Plugins (altogether hereinafter the "Services") is reserved to Developers
  who have been expressly selected and approved by DEEZER in accordance with Section II below"
- III.1: "… neither the Services nor the Content may be directly or indirectly associated with any third-party
  trademark, brand name or logo without DEEZER's prior written consent."
- III.2: "No combination with visual or audiovisual content: The Developer shall not combine any Content with visual or
  audiovisual images."
- III.4: "No creation of Content database, no local copy. The Developer is not authorised to extract Content in order to
  make a separate database or to enable its users to do so. The Developer is not authorised either to make any local
  copy of any Content available through the Services …"
- XI: "Any use of the Services for purposes other than those approved by DEEZER under Section II must be submitted for
  DEEZER's prior review and written approval, granted or withheld at DEEZER's sole discretion."

The keyless call still answers (`api.deezer.com/playlist/{id}/tracks` → `data[].title`, `title_short`, `duration`,
`artist.name`, `isrc`; an unknown list → `{"error":{"type":"DataException","message":"no data","code":800}}`), but using
it breaks the terms above. Deezer links get MUS2's help card instead.
