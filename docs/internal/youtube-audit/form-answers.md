# The form's answers (English, ready to paste)

Field list from `research/youtube-audit.md` §1 (the live form could not be opened from a cloud session; on the day,
any field not here is mapped by B2 before the owner submits). Re-checked on 6 Dec 2026 (STORE5) against `main`.

- `{NAME}`, `{SITE}`, `{HOST}`, `{CONTACT}` are filled by `node scripts/day-of-name.mjs docs/internal/youtube-audit/form-answers.md`
  (from `store/listing.mjs` `PRODUCT`, `site.config.json` and the privacy policy's e-mail). Paste the filled output,
  never this file.
- `<…>` = the owner types it himself in the form; it never goes into this repository.

## 1. Request type
A compliance audit to request a quota extension.

## 2. Organisation and contact
- Individual or organisation: **Individual** (independent developer, no company).
- Full legal name: `<owner>` · Country and address: `<owner>`.
- Primary, technical and business contact: `<owner's name>`, {CONTACT}.
- Website: {SITE}
- Industry: Entertainment / media. Business type: independent developer.

## 3. Business model
**What does your organization do and how is it related to YouTube?**

> {NAME} is a free website (no account, no ads) where small groups of friends watch a video together in sync. A
> person creates a room, shares the link, and everyone's player follows the same play, pause and seek. YouTube videos
> play only in the official embedded YouTube player, with YouTube's own controls and nothing of ours in front of it.
> We use the YouTube Data API for: (1) search, when a person types words and presses Enter (search.list, then
> videos.list for lengths); (2) Discover, one shared list per category, region and day, and YouTube's "most popular"
> chart (videos.list), cached for the hour; (3) "More like this" and a channel's videos (channels.list,
> playlistItems.list, videos.list); (4) a YouTube playlist link a person pastes (playlistItems.list, videos.list);
> (5) song lists: when a person pastes a list of song names ("Artist – Title"), our server searches YouTube for the
> next song only, when its turn comes (search.list in the Music category with SafeSearch, then videos.list for the
> length), and plays the video it finds in the embedded player; "Wrong song?" plays the next result of the same search.
> We store no user YouTube data and use no OAuth. Search answers are cached for at most 24 hours; a song's matched
> video ids and titles are kept at most 30 days by the song's name, never by person; stored titles are refreshed or
> deleted within 30 days. Every result list shows the YouTube logo, "Results from YouTube" and a link to the YouTube
> Terms of Service.

- Primary audience: people watching videos together with friends.
- Revenue model: none. Free, no ads, no paid features.
- Ads over or around YouTube content: **none**.
- YouTube partner manager: no. How we learned about the API: the YouTube Data API documentation.

## 4. API client
- Name: **{NAME}** (does not contain "YouTube").
- Primary access URL: {SITE}/
- Privacy policy: {SITE}/privacy.html · Terms: {SITE}/terms.html
- Public: **yes, no login.**
- Access instructions for the reviewer:

> Open {SITE}, press "Create room", enter any name. In the box above the video, type a few words (for example
> "nature documentary") and press Enter: the YouTube results appear with the YouTube logo and the Terms link; press a
> result to play it in the embedded player. For Discover: open the ♾ button in the room, pick a category. For song
> lists: paste two or more lines such as "Artist – Title" into the same box; the songs go to the queue and the room
> finds each one on YouTube when its turn comes. No account or invitation is needed.

## 5. Google Cloud projects
- Number of projects: **1** · Project number: `<owner, the numeric project number from Cloud Console>`.
- Use cases: search and discovery of videos; finding the video for a song a person pasted; playback in the embedded
  YouTube player.
- OAuth: **no**; no user YouTube data.

## 6. API methods
`search.list`, `videos.list`, `channels.list`, `playlistItems.list`: every method our Worker calls
(`apps/server/src/youtube.ts`, checked 6 Dec 2026: `grep -n "callYouTube(" apps/server/src/youtube.ts`; recheck on the
day). YouTube's public oEmbed endpoint (titles of pasted links) is not part of the Data API.

## 7. Quota request
- Daily: **150,000 units**; `search.list`: about 1,400 calls a day; peak per minute: from the usage table.
- Justification: the arithmetic and our own limits in `quota.md`, with the 30-day usage table.

## 8. Evidence
The screenshots and the screencast link from `self-check.md` and `screencast.md`.

**Note on the logo size** (for any free-text field such as "Additional information"):

> Every YouTube result list shows YouTube's official full-colour logo (the unmodified PNG from the brand site, white or
> Almost Black wordmark to match the background), linked to youtube.com, at the start of the line "Results from YouTube
> · YouTube Terms of Service". The logo is drawn 20 px tall, below the brand site's 100 px digital minimum: our result
> lists open in windows 260 px wide and on phones, where a 100 px logo (about 590 px wide with its clear space) would
> not fit and would become the most prominent element. If you prefer a different size or placement, tell us and we
> will change it right away.

**Note on song lists** (same field, if there is room):

> Song lists never play audio on their own: each found song plays as a normal video in the embedded YouTube player,
> with YouTube's ads, controls and branding, one after another like any queue. We search only for the song that plays
> next, never the whole list at once, and each room may search at most 40 songs a day.
