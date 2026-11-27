# Load test: what happens when very many people use Seatlit (card LOAD1, 27 Nov 2026)

**Question (owner):** what happens if very many people use it? How many rooms can we hold on Cloudflare's Free plan
before a daily limit runs out, which limit runs out first, and what does it cost beyond?

**Short answer:** the server itself copes easily (hundreds of rooms on one local process at a few % of one CPU core,
p50 latency 10–40 ms). What runs out is Cloudflare's **free daily allowance**, and the first one is **Durable Object
duration (13 000 GB-s a day)**, not "rows written" as `costs.md` assumed: a room is billed for every second its object
is awake, and a room where people chat or react is awake all the time. The Free plan holds roughly **15–50 two-hour
room evenings a day (≈ 60–200 people)** when people talk, up to ≈ 170 when they mostly watch. Workers Paid (5 $ a month) holds ~900 busy to ~10 000 quiet room-hours a month included and
costs about **1–1.5 cents per busy room evening** beyond that.

All numbers below come from a **local** `wrangler dev` (never live: the Free plan's daily limits are shared with the real
site). Cloudflare's own numbers are from its pricing page as of Nov 2026
(https://developers.cloudflare.com/durable-objects/platform/pricing/).

## How it was measured

- `scripts/load/run.mjs` (new): every person is the page's own `RoomConnection` (hello, the free keepalive, clock
  pings, reconnects), many rooms at once from one Node process. It refuses any address that isn't localhost.
  - `costs`: each action alone in a 4-person room, the lab meter read around it → the cost of one action.
  - `scale NxM [s]`: N rooms × M people for s seconds of "evening" traffic, optionally `--quiet` (only watching),
    `--fallback <share>` (that share on the HTTP fallback), `--voice <share>` (rooms that join voice),
    `--storm` (every connection drops half way and reconnects).
  - "Busy" traffic per person: a chat line every 90 s, a reaction every 20 s; per room a play / pause / seek every
    2 min and a queue add every 5 min; half the rooms join voice (offer + 4 candidates to each other person).
- The lab meter (`apps/server/src/meter.ts`, only with `SWM_LAB_SERVER`) now also counts **Worker requests** (by
  route), **rows read** (each key `get` asks for, each row `list` returns) and **alarms set**, beside DO requests,
  WebSocket messages, rows written and awake time.
- **Awake time is a model:** an object is counted awake from each request until 10 s after it (Cloudflare lets a
  hibernatable object sleep after ~10 s without events). GB-s = awake seconds × 0.125 GB (Cloudflare bills every
  object at 128 MB). Compare with the dashboard's real "Duration" once real traffic exists.
- CPU = the local `workerd` processes' CPU from `/proc`, all included (runtime overhead too): an upper bound.
- Not metered: `FallbackGate` / `IpKeys` / `TvLink` (RPC objects; CI's unpaced server skips the gate). Each fallback
  `open` also costs one `FallbackGate` request on live.

## What one action costs (4 people in the room)

Billed DO requests = HTTP + alarms 1 : 1, incoming WebSocket messages 20 : 1. Everything a page sends to others
(chat, reaction, play…) is one WebSocket message = **0.05 billed requests** and wakes the room.

| Action | Worker req | DO billed | rows written | rows read | notes |
|---|---|---|---|---|---|
| open a new room (1st person) | 1 | 1.2 | 7 | 34 | the object loads ~33 keys when it starts or wakes from hibernation |
| another person joins | 1 | 1.2 | 2 | 0 | |
| load a video | 0 | 0.05 | 2.7 | 0 | |
| play / pause / seek | 0 | 0.05 | 1 | 0 | |
| "ready" that changes nothing | 0 | 0.05 | **1 → 0** | 0 | fixed, see below |
| "ready" false then true (buffering) | 0 | 0.1 | 2 | 0 | a real change: written |
| chat line | 0 | 0.05 | 1.9 | 0 | the chat page + its owner tag |
| reaction, ping, voice signal, rename | 0 | 0.05 | 0 | 0 | |
| queue add | 0 | 0.05 | 2 | 0 | |
| pin | 0 | 0.05 | 1 | 0 | |
| person leaves (nobody waited for) | 0 | 0 | **1 → 0** | 0 | fixed, see below |
| open a Classics table | 0 | 0.05 | 1 (+1 table) | 33 | |
| a player opens the table socket | 1 | 1.1 | 1.5 | 0.5 | + 1 alarm |
| game move | 0 | 0.05 | 1 | 0 | |
| **one HTTP-fallback person, idle, per minute** | **~4** | **~3–6** | 0 | — | a held poll every 20 s + the clock ping's send; every poll is a Worker + DO request. In a busy room each message ends a held poll, so it is ~1 per message the room sends |
| one WebSocket person, idle, per minute | 0 | 0.05 (the clock ping) | 0 | — | the keepalive is answered without waking the room |

Server CPU per DO request: 0.4–0.7 ms (3 ms with fallback polls), far under Workers' 10 ms CPU limit per request.

## Scale runs

| Run | Joined | DO billed / room-hour | rows written / room-hour | Worker req / room-hour | GB-s / room-hour | server CPU | latency p50 / p95 (chat) | errors |
|---|---|---|---|---|---|---|---|---|
| 50 × 4, busy, 120 s | 200 / 200 in 0.9 s | 226 | 559 | 0 | 466 | 2 % of a core | 11 / 18 ms | none |
| 200 × 4, busy, 120 s | 800 / 800 in 3.6 s | 212 | 600 | 0 | 465 | 8 % | 32 / 49 ms | none |
| 20 × 20, busy, 120 s | 400 / 400 in 1.6 s | 2 313 | 1 775 | 0 | 484 | 10 % | 38 / 101 ms | `voice_full` (only 8 in voice) |
| 20 × 4, calm (¼ the chat / reactions: a line every 6 min, a reaction every 80 s per person), 300 s, new clock | 80 / 80 | 75 | 274 | 0 | **282** | ~0 % | — | none |
| 20 × 4, very calm (1/10: a line every 15 min, a reaction every 3 min), 300 s, new clock | 80 / 80 | 54 | 207 | 0 | **193** | ~0 % | — | none |
| 20 × 4, quiet (only watching) | 80 / 80 | 56 | 40 | 0 | 125 | ~0 % | — | none |
| 20 × 6, quiet, before → after the clock fix (3 min → 8 min run) | 120 / 120 | 56 → 31–68 | 28–105 (the joins' own writes: member ids, admitted) | 0 | **125 → 38** | ~0 % | — | none |
| 20 × 4, busy, 25 % on the HTTP fallback | 80 / 80 | **1 903** | 601 | **1 670** | 474 | 5 % | 8 / 24 ms | none |
| 50 × 4, busy, reconnect storm | 200 / 200, all back | 365 | 1 106 | 120 | 472 | 3 % | 11 / 19 ms | none |
| 1 × 100 (cap is 50) | **31–33** | — | — | — | — | 9 % | 4 / 5 ms | `room_full` for 67–69 |
| 1 × 50 burst, after the join-burst fix (#785) | **50 / 50 in 3.2 s** | — | — | — | — | — | 4 / 6 ms | `join_busy` 17 (all got in on a retry) |

Join cost per person: 1 Worker request, ~5 DO requests (≈ 1.2 billed), ~3 rows written, ~8 rows read.

Latency spikes (p99 up to 2.6 s in 20 × 20) come from the test machine: one Node process receives every broadcast of
400 sockets (~290 000 messages a minute) while the server used 10 % of a core. Live, each person has their own browser.

## Capacity against the Free plan (per day, whole account, resets 00:00 UTC)

| Free limit | a day | busy room of 4 (per room-hour) | room-hours / day | quiet room of 4–6 | room-hours / day |
|---|---|---|---|---|---|
| **DO duration** | 13 000 GB-s | 465 GB-s | **28** | 38 GB-s (after fix; 125 before) | **340** (104 before) |
| DO requests | 100 000 | 212 (2 313 for a room of 20) | 470 (43) | 43 | 2 300 |
| Rows written | 100 000 | 600 (1 775 for 20) | 166 (56) | 40 | 2 500 |
| Rows read | 5 000 000 | ~2 000 (wakes) | 2 500 | ~2 000 | 2 500 |
| Worker requests | 100 000 | ~1 per connection; ~1 700 per room-hour with one fallback person in a busy room (≈ 240 idle) | thousands; **60** if every busy room has one fallback person | same | |

**Which limit runs out first: Durable Object duration**, in every mix we ran. A busy room keeps its object awake
all evening (each reaction or chat line wakes it for ~10 s, and four people send one every few seconds). A big busy room
(20 people) is the same ~480 GB-s per hour but also uses DO requests fast (43 room-hours). Rooms with many HTTP-fallback
users (phone hotspots, strict networks) are the one case where Worker requests would come next. Game tables are their
own objects and add their own awake time while being played (another ~450 GB-s per busy table-hour).

**Rooms per evening (2 h) on the Free plan:**
- all busy (chat + reactions all evening): **≈ 14 room evenings ≈ 55 people**;
- calm (¼ the busy chat and reactions, measured 282 GB-s per room-hour): **≈ 23 room evenings ≈ 90 people**;
- very calm (1/10, measured 193 GB-s): **≈ 33 room evenings ≈ 130 people**;
- all quiet (people mostly just watch): **≈ 170 room evenings ≈ 700 people** (after the clock fix; ≈ 50 before).

When the daily duration runs out, Cloudflare refuses Durable Object work until 00:00 UTC: **every room and game stops**
(open sockets fail, new joins fail). The site's static pages keep loading.

## Beyond the Free plan: Workers Paid

Workers Paid: 5 $ a month, includes per month 400 000 GB-s, 1 M DO requests, 50 M rows written, 25 B rows read,
10 M Worker requests; beyond: 12.50 $ per million GB-s, 0.15 $ per million DO requests, 1 $ per million rows written,
0.30 $ per million Worker requests. **No spending cap** (set usage notifications first, `costs.md`).

| Per room-hour | duration | requests | rows | total |
|---|---|---|---|---|
| busy room of 4 | 0.0058 $ | 0.00003 $ | 0.0006 $ | **≈ 0.65 cent** |
| quiet room of 4–6 | 0.0005 $ | ~0 | 0.0001 $ | **≈ 0.06 cent** |
| busy room of 20 | 0.0061 $ | 0.0003 $ | 0.0018 $ | ≈ 0.8 cent |

The 5 $ includes ≈ 860 busy or ≈ 10 000 quiet room-hours a month. Example: **100 rooms every evening, 2 h, mixed** ≈
6 000 room-hours a month ≈ 1.7 M GB-s → ≈ 16 $ duration + well under 1 $ for requests and rows ≈ **21 $ a month in total**.
1 000 rooms every evening ≈ **200 $ a month**. Duration stays ~90 % of the bill.

## Hot spots found and what was done

1. **Fixed (PR `claude/load-room-writes`): rows written for nothing.** Every leave and every `ready` wrote the waits
   snapshot again, even unchanged; a connection refused at a full room (never joined) also sent everyone a new member
   list and the bans. Now `saveWaits` writes only a change, and a connection that never joined tells nobody on leaving.
   Leave 1 → 0 rows, a no-change `ready` 1 → 0. A client that kept knocking on a full room made the room write
   ~3 500 rows a minute (the whole Free day in under 30 minutes); now ~60 (only the people inside). The page itself
   stops on `room_full`, so this was reachable by old or hostile clients, not by normal use.
2. **Fixed (PR `claude/load-clock-ping`): the clock ping kept quiet rooms awake.** Each page sent a real ping (a
   `ServerClock` sample) every minute, and each one wakes the room for ~10 s: a quiet room of 6 was awake about half
   the time. Now every 5 minutes (`ROOM_CLOCK_EVERY` 6 → 30), and the clock drops samples older than 12 minutes so a
   computer clock that jumps (sleep, an NTP step) is not judged by an old sample. Quiet room of 6: 125 → 38 GB-s per
   room-hour (8-minute run; a 3-minute run, which still holds the pings sent right after joining, gave 74).
3. **Fixed (PR #785, Planner's choice): a join burst heard "The room is full".** More than 30 people opening one
   room's link in the same second were refused although it holds 50: only `MAX_UNJOINED` (30) connections may wait for
   their hello at once (security L5, kept). Now they get `join_busy` ("one moment…") and the page connects again after
   2–3 s; refused sockets no longer hold a place in that line. 50 at once: all in within 3.2 s.
4. **Noted, not changed:** a room wakes from hibernation by reading ~33 keys (rows read; 5 M a day is far away). A chat
   line writes 2 rows (page + owner tag). The stats save is already debounced (≤ 1 row / 30 s). One HTTP-fallback person
   in a busy room of 4 makes the room cost ~9× the DO requests (1 903 vs 212 billed per room-hour) and is the main user
   of Worker requests (idle polls are off by default,
   `reference.md` "The HTTP fallback"); a busy room's awake time is inherent to people talking.
5. **Game tables (measured, not changed: Game Studio's code).** An idle Classics table with 2 players costs per minute
   2 WebSocket messages (each page's real ping, `GAME_CLOCK_EVERY` 4 × 15 s = once a minute) and ~1 alarm (the ghost
   check: due 90 s after the last time each socket was heard, and the free keepalive keeps moving that, so it fires and
   finds nothing), ≈ 20 s awake a minute ≈ 150 GB-s per idle table-hour. A table being played is awake anyway. Possible
   saving (proposal for Game Studio): the room's 5-minute clock ping for game pages too where the ping only samples the
   clock (Classics, Sea Battle), and a ghost check that looks every ~3 min instead of re-arming at 90 s.
6. **HTTP fallback polling (measured, not changed).** Idle: a held poll every 20 s (`HOLD_MS`) + the clock ping = ~4
   Worker and ~3–6 billed DO requests a minute. Idle polls (`FALLBACK_IDLE_*`) stay off: an object is billed ~10 s after
   each request, so only a wait over ~10 s saves anything, at the cost of late news for the hotspot user.
7. **Alarm cadence (measured).** A quiet room sets no alarm. A busy room's stats save re-arms one every 30 s while
   dirty (≤ 120 a room-hour, while the room is awake anyway). A table's ghost check: see 5.

## What would raise the Free capacity further (not done; bigger changes)

- Fewer wakes in busy rooms: batching reactions on the client (one message per 2–3 s with a count) would not keep the
  room asleep (any message wakes it), so it saves requests, not duration. Duration only drops if rooms get messages
  less often than every ~10 s, which a chatting room never does.
- Moving reactions / voice signalling peer-to-peer (WebRTC data channel when voice is on) would keep the room object
  out of it entirely; large change, only for rooms in voice.
- The real answer for growth is Workers Paid: the per-room cost is about a cent an evening.

## Re-running

```bash
(cd apps/server && npx wrangler dev --port 8787 --var SWM_LOCAL_UNPACED:1 --var SWM_LAB_SERVER:1)
node --experimental-transform-types scripts/load/run.mjs costs
node --experimental-transform-types scripts/load/run.mjs scale 200x4 120
node --experimental-transform-types scripts/load/run.mjs scale 20x6 300 --quiet --voice 0
node --experimental-transform-types scripts/load/run.mjs scale 20x4 120 --fallback 0.25 --voice 0
node --experimental-transform-types scripts/load/run.mjs scale 50x4 120 --storm
```
