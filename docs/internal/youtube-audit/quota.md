# How much quota to ask for

Redone on 6 Dec 2026 (STORE5) with song lists (MUS3). First version 15 Nov 2026 (YTQ1).

## What one action costs (our code, `packages/shared/src/yt-usage.ts`)
`search.list` = 100 units; `videos.list`, `channels.list`, `playlistItems.list` = 1 unit each (`UNIT_COST`).

| Action (usage kind) | API calls | Units |
|---|---|---|
| A new search (`search`: Enter in the link box, Shorts ＋ search, a feed by words) | search.list + videos.list | 101 |
| The same words again within 24 h | answered from our cache | 0 |
| A Discover list (`pool`) | one shared answer per kind, region, language and day | 101 the first time that day, then 0 |
| Discover "most popular" (`chart`) | videos.list `chart=mostPopular`, one shared answer per kind, region, language and hour | 1 (101 for a kind with no chart in that country) |
| "More like this" (`like`) | videos.list + channels.list + playlistItems.list + videos.list | ≈ 4 (101 when it falls back to a search) |
| A channel's videos (`channel`) | channels.list + playlistItems.list + videos.list | ≈ 3 |
| A playlist link (`playlist`) | playlistItems.list + videos.list, cached for the day | 2 |
| **A song of a pasted list (`song`)** | search.list (Music category) + videos.list, for the next song only | **101**; 0 when any room found the same song in the last 30 days |
| "Wrong song?" | the same search's next result, from the room's memory | 0 |
| A queue title (`oembed`) | YouTube's public oEmbed (not the Data API) | 0 |

## Our own limits (they stay after a grant, as a safety net)
- search only when the person presses Enter, never as they type; song lists look up only the next song, never the
  whole list;
- the same words answered from a 24 h cache; the same song from a 30-day cache shared by every room;
- at most 10 searches a minute per address (`SEARCH_LIMIT`, songs included);
- a daily budget of `DAILY_UNIT_BUDGET` = 9,000 units today (90 % of the free 10,000; raised to 90 % of the grant);
- at most `IP_DAILY_UNITS` = 2,000 units per address per day (≈ 19 new searches or songs);
- at most `SONG_DAY_CAP` = 40 new song searches per room per day (`packages/shared/src/song-list.ts`).

Raise `DAILY_UNIT_BUDGET` after a grant; leave `IP_DAILY_UNITS` and `SONG_DAY_CAP` until the usage table shows rooms
hitting them.

## The request
- **Daily quota: 150,000 units.** Arithmetic for the form, a launch day with 500 active rooms:
  - searches: 500 rooms × 2 new searches × 101 units ≈ **101,000**, before the 24 h cache;
  - song lists: 1 room in 10 pastes a list (50 rooms × 15 songs = 750 songs); about half are new to the 30-day cache
    on a launch day (popular songs repeat across rooms and days): 375 × 101 ≈ **37,900**;
  - Discover, charts, More like this, channels, playlists (the 1–4 unit calls and the shared daily answers):
    ≈ **5,000**;
  - total ≈ **144,000** → ask **150,000**. Today's 10,000 units are about 99 new searches or songs a day for everyone
    together; one room playing a 40-song list uses 40 % of it.
- **`search.list` per day:** about 1,400 calls (1,000 searches + 375 songs + the Discover fallbacks ≈ 140,000 units);
  the rest for `videos.list`, `channels.list`, `playlistItems.list`.
- **Peak per minute:** fill from the counters (bounded by our 10 searches a minute per address; give the measured
  figure, not a guess).
- **If the usage table is small** (30-day peak under 5,000 units a day): ask **100,000** and say we will come back with
  the numbers; the research says requests not backed by real use are a common reason for refusal. Grow through
  "another extension within 12 months".

## The usage table (on the day)
The counters live in our Worker (`GET /api/youtube/usage`, plain numbers per day: requests by kind, calls by method,
units; no words, no songs, no addresses, no rooms; 90 days). The owner reads them; the token never goes into the chat
or the repo:

```bash
curl -s -H "X-Usage-Token: <USAGE_TOKEN, from KeePass, the product's folder>" {SITE}/api/youtube/usage
```

He sends B2 the JSON (it holds only counts). B2 fills this table with the last 30 days and the peak day:

| Day | search | pool | chart | like | channel | playlist | song | units |
|---|---|---|---|---|---|---|---|---|
| … | | | | | | | | |
| **Peak day** | | | | | | | | |
| **30-day average** | | | | | | | | |
