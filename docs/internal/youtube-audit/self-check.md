# Compliance self-check (YouTube Developer Policies, Branding Guidelines, Required Minimum Functionality)

Re-run on 6 Dec 2026 against `main` at `ed57ed6` (0.9.97.141 + MUS3 song lists), card STORE5; first run 15 Nov 2026
(YTQ1). ✅ passes · 🟡 passes, evidence still to capture on the final domain · ⚠️ a gap, a card is proposed.
"Shot" = a screenshot to take on `{SITE}` on the day, computer (1366 wide) and phone, saved with the form.
Policy text read on 6 Dec 2026 from developers.google.com/youtube/terms/developer-policies (III.E.4.d: non-authorized
data "not longer than 30 calendar days", then "either delete or refresh"; no exception for video or channel IDs).

## Every YouTube API use in today's code (`apps/server/src/youtube.ts`, routes in `apps/server/src/index.ts`)

| Use (usage kind) | Who starts it | Calls | Kept | Ours over YouTube's data |
|---|---|---|---|---|
| Search (`search`) | Enter in the link box, the Shorts view's ＋ search, a feed by words | search.list + videos.list | 24 h shared cache by the words | none: titles, channels, thumbnails, lengths as given |
| Discover lists (`pool`) | the ♾ window, a category | search.list + videos.list, one shared answer per kind, region, language and day | the day | none |
| Discover "most popular" (`chart`) | the ♾ window, long videos | videos.list `chart=mostPopular` (1 unit); for a kind YouTube has no chart for, a week's search instead (101) | the hour | none |
| More like this (`like`) | "✨ More like this" | videos.list + channels.list + playlistItems.list + videos.list (≈ 4), a search when that fails | 24 h | none |
| A channel's videos (`channel`) | following a channel by name or from a video | channels.list + playlistItems.list + videos.list (≈ 3) | 24 h | none |
| A playlist link (`playlist`) | pasting a YouTube playlist / album link | playlistItems.list + videos.list (2) | the day | none |
| **Song lists (`song`, MUS3, new)** | pasting ≥ 2 song lines ("Artist – Title"); the server looks up only the **next** song in the queue | search.list (Music category `10`, `safeSearch=moderate`, embeddable videos, 10 results) + videos.list (lengths) | ranked ids + titles: 30-day shared cache by the song's normalised text; the room's own copy (`songHits`) for "Wrong song?"; the matched video's title on its queue item (`titleAt`) | ranks YouTube's own results (art track / artist channel first, length check); the queue row shows the YouTube title with "♪ From your list: <pasted text>" under it; never a new number or metric |
| Queue titles (`oembed`) | adding a YouTube link | YouTube's public oEmbed, not the Data API (0 units) | refreshed or dropped after 30 days (`TITLE_MAX_AGE_MS`) | none |

Limits on all of them: one API key in the Worker only; at most 10 searches a minute per address (`SEARCH_LIMIT`);
`IP_DAILY_UNITS` 2,000 per address a day; `DAILY_UNIT_BUDGET` 9,000 a day overall; song lists also
`SONG_DAY_CAP` 40 new song searches per room a day (cache hits free); "quota used up" stops every call for 10 minutes.

## The rules

| # | Rule | What it asks | Status | Evidence in the product | Shot |
|---|---|---|---|---|---|
| 1 | III.A.1 Terms link | a link to the YouTube Terms of Service where the API is used; our terms bind users to them | ✅ | "Results from YouTube · YouTube Terms of Service" under every YouTube result list (`.yt-attrib`, `ui/search.ts`, `room.ts`); `terms.html` "By playing or searching YouTube videos in {NAME} you agree to…" (EN + TR). Song lists show no result list: the found video plays in the YouTube player and the queue row shows the YouTube title with "♪ From your list: …"; the Terms link is on the search results and in the terms | search results; the YouTube line in `terms.html` |
| 2 | III.A.2 Privacy policy | always reachable; says we use YouTube API Services; links the Google Privacy Policy; contact | ✅ | `privacy.html` "YouTube search" (EN + TR), `policies.google.com/privacy`, {CONTACT}; the song-list paragraph under "Other services" and its retention row (30 days, by the song's name), dated 6 Dec 2026 in "Changes"; linked from the join card, the profile menu and ⋯ More; `check-yt-audit.mjs` checks the page | the privacy policy's YouTube section and the song-list paragraph |
| 3 | III.A.2.h / III.D.2 revoke | only for OAuth (Authorized) data | ✅ n/a | no OAuth, no sign-in to YouTube | – |
| 4 | III.D.1.c / d one project, no key sharing | one API project per client | ✅ | one Cloud project, the key only in the Worker (`YOUTUBE_API_KEY`, never in the page) | – |
| 5 | III.E.4.d storage | non-authorized data not longer than 30 calendar days, then delete or refresh | ✅ (the two song-list memory gaps below were fixed by card YT-SONG30) | search answers 24 h, Discover the day or the hour, playlists the day; queue titles refreshed or dropped after 30 days (`freshenTitles`, also the played list and recaps); the shared song cache `max-age` 30 days; usage counters are plain numbers, 90 days | – |
| 6 | III.E.4.e / f current data | reasonable efforts to keep stored data current; show the newest | ✅ | titles refreshed after 30 days; caches ≤ 24 h except the song match (30 days, ids + titles only) | – |
| 7 | III.E.4.g deletion | delete on request within 7 days | ✅ | we hold no user YouTube data; the privacy policy's contact handles requests, and a room is deleted at once on request (1 Dec 2026) | – |
| 8 | III.E.4.h no derived metrics | no new metrics from API data | ✅ | the song ranking only orders YouTube's results for one search; nothing is counted, scored or shown as a number; the quota counters count our own calls, not YouTube data | – |
| 9 | III.F.2 attribution | make clear YouTube is the source, with YouTube brand features | ✅ | YouTube's own logo + "Results from YouTube" + Terms link on every list; a matched song plays in YouTube's own player with its branding | search, Shorts search, Discover |
| 10 | Branding Guidelines | the **full YouTube logo** next to API results, clickable to YouTube; YouTube's own file, unmodified; light / dark version; clear space; the brand page's minimum digital height of **100 px**; never the most prominent element; no "YouTube" in our name | 🟡 one known gap: the size | YouTube's official PNGs byte for byte (`docs/internal/youtube-audit/brand/`, sha256 in its README), linked to youtube.com, at the start of every list's "Results from YouTube · Terms" line (one per list); Almost Black wordmark on Matinee, White on the dark themes. **Below the minimum, on purpose:** drawn 20 px tall (the file 40 px with its clear space). 100 px would be ≈ 590 × 198 px with clear space: wider than our 260 px Shorts search and Discover windows and a phone, and the biggest thing there, against "never the most prominent element". Said in the form (`form-answers.md` §8). Our name ({NAME}) has no "YouTube" in it | each list's line, close up, on a dark theme and on Matinee |
| 11 | Required Minimum Functionality | player ≥ 200 × 200; nothing in front of the player or its controls; one autoplaying player; metadata unmodified | ✅ | the overlap harness (`yt-room`); game, stream and call windows keep clear of the player; song lists play one after another in the same player (the next song only starts when the previous ends, like any queue) | the room playing a YouTube video, the rail beside it; a song list playing |
| 12 | Policy guide: no copy of YouTube; no YouTube-like music service | | ✅ | our own room screen around YouTube's own player; song lists only find a video for a line a person pasted, one at a time, in the embedded player with ads and controls untouched; no audio-only or background play, no download | – |
| 13 | III.F.3.1 no charge to watch | | ✅ | free, no ads, no paid features | – |
| 14 | III.H don't conceal use | | ✅ | the key is called only from our Worker, with our domain as origin | – |
| 15 | Reviewer access | the reviewer can reach and test the app | ✅ | public, no login; access steps in `form-answers.md` §4 | – |

### The two storage gaps (rule 5): fixed by card YT-SONG30

Both were in `apps/server/src/room.ts` (`songHitsFor`, `findSong`, `songOp`); STORE5 changed no code. **Fixed
(YT-SONG30, 6 Dec 2026):** the shared cache body is `{at, hits}` and a copy keeps YouTube's time in `songHits[key].at`
and `titleAt` (`songCacheAt`); old entries are dropped from the room's alarm (woken when the oldest turns 30 days) and
in `freshenTitles` (`freshSongMemory`). Unit tests in `packages/shared/src/song-list.test.ts`; Test Lab
`limits.ageSongs`. The original findings, kept for the record:
1. **The clock restarts on a copy.** A hit list read from the 30-day shared cache can already be up to 30 days old, but
   the room stores it with `at: Date.now()` and the matched queue item gets `titleAt: Date.now()`. The same YouTube
   title can then be kept up to about 60 days in a room before `freshenTitles` drops it. Fix: keep the time YouTube
   answered (`at`) inside the cached body and carry it into `songHits[key].at` and `titleAt`.
2. **Old entries stay until the next song.** `songHits` drops entries older than 30 days only when the room stores a
   new hit list; a saved room that is used but never looks up another song keeps the old ids and titles in storage
   (never shown: they are ignored when read). Fix: drop old `songHits` entries in `freshenTitles` (it already does this
   for titles, the played list and recaps).
Neither showed old data to anyone, and a reviewer couldn't see them from outside, but III.E.4.d is about storing, so
they were fixed before the form goes in.

**Not shown in the screencast:** a person dragging their own camera window over the player (the owner's accepted grey
area, design D in the research); every other window keeps clear by itself.

## Day-of checklist
- [ ] Card YT-SONG30 merged (the two storage gaps above).
- [ ] `node scripts/check-yt-audit.mjs {SITE}` green.
- [x] The logo is YouTube's own full logo (the owner's download, 15 Nov 2026), light / dark by theme, with its clear space; the 20 px size is stated in the form.
- [ ] Shots (computer + phone): search results with the logo line; the Shorts view's ＋ search; the ♾ Discover window;
      a queue with YouTube titles; a pasted song list in the queue with one song found (its YouTube title and "♪ From your list: …"); the room playing
      YouTube (nothing over the player); `privacy.html` YouTube section and song-list paragraph; `terms.html` YouTube line.
- [ ] Screencast recorded (`screencast.md`), uploaded unlisted, link in the form.
