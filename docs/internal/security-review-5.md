# Security review 5: watch in a window, film details, new sources, the key router

> Date: 22 Nov 2026 · Code reviewed: open PRs #627 (NX2, `claude/nx2-watch-in-window` at `8c2271d`), #623 (FILM1,
> `claude/film-details-tmdb` at `7406344`), #624 (SRC3 Twitch / Kick + HLS, `claude/src3-hls` at `18f4a90`), #628
> (SRC3 radio, `claude/src3-radio`), #620 (KB1, `claude/kb1-key-router` at `b6f4633`), and the merged SRC3 steps #617
> (audio files) and #618 (SoundCloud) on `main` at `8a01862`. Role: 🛡️ Security (read-only), asked by the Planner.
> Method: a read of each branch's diff against `main` with the §7 invariants of `CLAUDE.md` as the checklist
> (validation and copying of client messages, `cleanText`, no `innerHTML` for outside data, `readCapped`, nothing
> identifying sent to clients, CSP hosts, rate limits). Nothing was run against live. Findings are not fixed here; the
> Planner turns the ones it wants into cards.

## Summary

| # | Finding | Severity | PR | Lane |
|---|---------|----------|----|------|
| R5-1 | CSP `connect-src` goes from `'self'` to `'self' https:` on every page of the site, for hls.js | Low (accepted risk or narrow it) | #624, #628 | A |
| R5-2 | Any host can switch an item's TMDB id 4 times a second, and every viewer's browser then fetches the new film: TMDB calls multiply by the room's size and use up the viewers' shared search budget | Low | #623 | A |
| R5-3 | The server's `hand.ready` list (browser keys) grows without a cap while one film page stays on | Low | #627 | A |
| R5-4 | A radio station's name is the sender's own text, without the site's host after it (review 3's L4 covers film pages only) | Low | #628 | A |
| R5-5 | Twitch's reported `volume` is stored without a finite / range check | Nit | #624 | A |
| R5-6 | Draw & Guess: the drawer's Ctrl+Z / Ctrl+Y in the chat box undo the drawing and block the text box's own undo (already on `main`, not KB1's change) | Nit (pre-existing) | — | Game Studio |
| R5-7 | Not security: "Open the film" only focuses the old film window when the room has moved on to another film page | Bug | #627 | A |

Nothing found in KB1's typing guard, FILM1's token handling, the SoundCloud / Twitch `postMessage` handlers, or the new
`cleanMedia` kinds (§2).

## 1. Findings

### R5-1 · `connect-src https:` on the whole site (Low)
`apps/web/public/_headers` (#624, and stacked in #628): `connect-src 'self'` becomes `connect-src 'self' https:` so
hls.js can fetch a pasted `.m3u8` playlist and its segments from any host. The `_headers` comment says this "adds
little" because `media-src *` already reaches any address by GET. That is true for one-way leaks (a query string in a
media URL), but `connect-src` was the only rule stopping an injected script from **reading answers** and **POSTing
bodies** to an outside host, and under CSP 3 `https:` also matches `wss:`. So an XSS on any page, including the help
and privacy pages, which need no HLS, would now get a full two-way channel (the room's host key, chat, the `cid`).
The site has no known XSS, and the `innerHTML` rule (§7) now carries this weight alone.
**Fix (pick one):**
- (a) Accept it and say so in reference.md's Security section ("connect-src is not an exfiltration barrier since
  SRC3"), so later reviews don't count on it.
- (b) Narrow it to the room page. `_headers` adds up every rule that matches a path. Two `Content-Security-Policy`
  headers become two policies, and the browser enforces both, so a looser rule for the room can't sit on top of the
  `/*` one. To do it, take the CSP off `/*`, give the room's path the `https:` version, and give every other path
  (`/*.html`, `/`) the strict one. Then check the live headers with `curl -I` on `/`, a room address, `/help.html` and
  `/privacy.html`.
I recommend (b) if the room has its own path pattern; otherwise (a).

### R5-2 · TMDB id switching multiplies outside calls (Low)
`apps/server/src/room.ts` `case 'film'` (#623) lets the host set any id from 1 to 10⁹ on the current item, limited
only by `commandLimit` (20 at once, then 4 per second). Each change is broadcast, and each viewer's
`film-details.ts` `filmDetails(id)` fetches `/api/film/movie?id=…`, which on a cache miss makes **two** TMDB calls
(`movie` and `recommendations`). A host who cycles ids in a busy room makes viewers × 8 TMDB calls a second. Each
viewer's `SEARCH_LIMIT` bucket caps this, but it is the same bucket as their YouTube / Vimeo / podcast searches, so
their own searches then answer "busy". Review 4's R4-9 (`caches.default` may do nothing on `*.workers.dev`) would
also remove the 30-day cache this relies on. The token itself is safe (only in the outgoing header; logs carry only
status).
**Fix:** a per-room cooldown on `film` changes in the DO (for example at most one change per 10 s; a removal (`null`)
always allowed), and fetch details on the client only when the strip or the recap actually shows them. Optional: a
separate `FILM_LIMIT` binding so TMDB lookups don't use up the search budget.

### R5-3 · `hand.ready` has no cap (Low)
`packages/shared/src/hand-sync.ts` `applyHand` (#627) adds the presser's browser key to `ready` and the DO stores
the whole state on each press. `publicHand` filters by who is here now, but the stored list keeps every key that ever
pressed ✅ Ready while the same film page stays on. Someone who reconnects with fresh `cid`s grows it, limited only by
the connection limits, and it is written to storage on every press. The keys never reach clients (`publicHand` maps
them to member ids), so this is about storage size only.
**Fix:** in `applyHand` (`ready` op), drop the keys of people no longer joined (pass the present keys in, as
`publicHand` already gets them), and cap the list (for example 100, like `RATE_PEOPLE_MAX`). Add a unit test with 101
presses.

Checked and fine in NX2: `parseClientMessage` accepts only the 4 ops and a strict `cleanHandAt` time, building a new
object. Start / pause respect `hostOnly`. `me.name` is the server's already-cleaned name. Ready ticks are kept by
browser key and sent as member ids. The state is deleted when another item plays, as `privacy.html` says in both
languages, with a retention row and a dated "Changes" line in each. `openFilmWindow` only opens `http(s)` URLs,
which are already the server's `page` media. The window starts same-origin and blank, `opener` is set to `null`
before it navigates (no reverse tab-nabbing), and the room never reads anything from it. The navigation's Referer is
only our origin (`strict-origin-when-cross-origin`), never the room id. A "Pause everyone" press shows the presser's
name to all; in an unlocked room anyone can already pause, so this adds nothing new.

### R5-4 · Radio station names without their host (Low)
`packages/shared/src/protocol.ts` `parseClientMessage` (#628) now accepts a `title` for `{kind:'radio'}` items.
`withHost` in `apps/server/src/room.ts` appends the site's name only for `page` items (review 3, L4: "nobody can make
a page look like it is somewhere else"), so a radio item's title is whatever the sender typed (cleaned, but
unlabelled).
**Fix:** let `withHost` cover `radio` too ("Station · stream.example"), or keep the Radio Browser name only when it
came from our own search.

### R5-5 · Twitch `volume` unchecked (Nit)
`apps/web/src/players/twitch.ts` `UPDATE_STATE` (#624): `volume` is taken when `typeof === 'number'`, so `NaN` or 7
pass through to `getVolume()`. Only the origin-checked Twitch frame can send it, so this is not exploitable.
**Fix:** `Number.isFinite(state.volume)` and a clamp to 0–1, as `setVolume` does.

### R5-6 · Draw & Guess eats Ctrl+Z in the chat (Nit, pre-existing)
`apps/web/src/games/draw.ts` `onKey` (window `keydown`) handles Ctrl/⌘+Z / Y whenever the person is the drawer,
including while they type in the chat box. It calls `preventDefault`, so the box's own undo doesn't happen and the
drawing is undone instead. This was not changed by KB1.
**Fix:** `if (isTextBox(event.target)) return;` (from `ui/keys.ts`) at its top.

### R5-7 · The old film window is reused for a new film (Bug, not security)
`apps/web/src/ui/hand-sync.ts` `openFilmWindow` (#627): when `filmWin` is still open, it only calls `focus()` and
returns. When the room has moved to another film page, "Open the film" shows the previous site. The bug is in this
PR, so it is reported here as well.
**Fix:** remember the URL that was opened. When it differs, set `filmWin.location.href = url` (a window we opened can
still be navigated after `opener = null`), or open a new window named per item.

## 2. Checked, nothing found

- **KB1 (#620), typing guard.** `routeKey` runs first (window, capture phase) and returns before anything else when
  the target is a text box: `<textarea>`, `<select>`, contenteditable, and every `<input>` except the button-like
  types. Game keys (`word-keys.ts` `routeKeys`, Sea Battle's R, How-to-play) are only reachable after that check.
  The app has no shadow DOM (`attachShadow` is not used), so `event.target` is never retargeted past an input. The
  keydown listeners outside the router either check `isTyping` (Enter, `?`, cinema Esc, fullscreen Enter) or handle
  only Esc. Keys typed inside the Document Picture-in-Picture window or a game iframe never reach the room's window.
- **FILM1 (#623), server.** `TMDB_TOKEN` appears only in the `Authorization` header of the call to
  `api.themoviedb.org`. It is never in an answer, a cache key or a log (`failed()` logs the call's name and status).
  `/api/film/search` is POST with the title in a body read by `readCapped`, and so are the other searches (M6).
  Search and movie check `allowedOrigin`, and the movie id must match `^\d{1,9}$` and `isFilmId`. Cache keys hold only
  the cleaned title, year, language or id. Only real calls count against `SEARCH_LIMIT`. Made-up answers come only
  from the local lab server. The `film` message is host-only, limited to `page` / `html5` items, and validated in
  `parseClientMessage`.
- **FILM1, client.** Every TMDB text goes through `cleanText` twice (the server's `parseHit` / `parseFilmDetails`
  and the client's `readFilmSearch` / `readFilmDetails`), and `el()` uses `append`, never `innerHTML`. Posters are
  built from a strict path pattern (`/[A-Za-z0-9_-]{4,64}.(jpg|png)`) on the fixed host `image.tmdb.org`, never a URL
  from an answer, and load with `referrerpolicy=no-referrer`. `_headers` adds only `img-src https://image.tmdb.org`.
  TMDB links use `rel="noopener noreferrer"`. The attribution line and `third-party-notices.txt` are there, and
  `privacy.html` covers both the server's call and the image server seeing the viewer's IP, in both languages.
- **SRC3 players.** SoundCloud (#618, merged) and Twitch (#624) accept a message only when both `event.origin` is the
  exact player origin and `event.source` is their own frame's window. Both parse its data defensively and send
  commands with an explicit target origin. Clips and Kick are plain frames: no messages read, `src` built with
  `URLSearchParams` / `encodeURIComponent` from validated ids. HLS (`hls.ts`): a lazy chunk loaded with `loadChunk`
  and checked for null, no worker (`worker-src` unchanged).
- **SRC3 `cleanMedia`.** New kinds are copied field by field against strict patterns: `TWITCH_VIDEO`, `TWITCH_CLIP`,
  `LIVE_CHANNEL`, `site ∈ {twitch, kick}`, SoundCloud slugs and secret. Radio requires `https:`, ≤ 2048 characters,
  and `isPublicMedia` (no local or internal hosts). The radio search is POST, origin-checked, rate-limited and cached.
  Our Worker never opens a stream (no SSRF). `frame-src` gains only `player.twitch.tv`, `clips.twitch.tv` and
  `player.kick.com`. `privacy.html` names Twitch and Kick in both languages.
