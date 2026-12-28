# Security review 9: changes since review 8, before the store submission (card SEC9)

> Date: 22 Dec 2026. Code reviewed: `main` at `0ea850f8` (live 0.9.97.330), against review 8's `6747277`
> (1 Dec 2026). Review 8 counted 123 commits; this range is 54 squashed PR commits (about 190 branch commits).
> The tree diff is complete: 271 files changed, about 17.6k lines added and 5.2k removed.
> Role: 🛡️ Security.
> Method:
> - The code was read in four parallel passes by reviewers who had not written it: server and room protocol,
>   games, site, and extension.
> - The main session verified every High and Medium finding again in the code, and reproduced it before and after
>   the fix.
> - Proofs ran locally only: a `wrangler dev` lab server, raw-socket scripts, and a development build of the extension
>   in Playwright's Chromium against `scripts/harness/embed/film-server.mjs`. The proof scripts live in the session
>   scratchpad and are not committed.
> - Nothing was run against live or any third party.
> - This report was committed only after the two Medium fixes were live (the repo is public).

## Summary

No High findings. **Two Medium findings, both fixed with tests before this report went in** (#1064; the wipe gap S9-3 and the privacy texts in #1065). Low findings are cards in `docs/internal/cards-proposed.md` ("from review 9").

| # | Finding | Severity | Area | Fix |
|---|---------|----------|------|-----|
| S9-1 | Queue changes were paced only per connection. One person with several connections or browser ids could make the room send everyone the whole queue (up to ~239 KB) several times a second, with a storage write each time (the rest of R8-2) | Medium | `apps/server/src/room.ts` | SEC9-1: `queueEditLimit` (per browser key) and `queueEditIpLimit` (per IP hash) on add / remove / move / songs / song / vote. e2e `vote-flood.mjs` part 3 |
| E9-1 | A film page could navigate the overlay iframe itself (a parent may navigate its child frames, even cross-origin) and show its own page in our place. The SEC7-2 / SEC8-7 guards then kept the lookalike on top, and nothing reloaded the real layer | Medium | `apps/extension/src/content.ts` | SEC9-2: after every load of the overlay frame, our shell.html must join within 5 s (`shell-bound` from the background), or the overlay is loaded again. After 3 times in a minute the layer is closed in that tab. Harness `hostile.mjs` part `hijack` |
| S9-2 | `GET /api/rooms/<id>/info` writes an `origin` row into a fresh Room object and sets no alarm, so that object's storage is never deleted | Low | `room.ts` (info) | fixed (#1092) |
| S9-3 | A wipe (P-LEGAL-D) left a running recap show and a few other in-memory fields | Low | `room.ts` `forgetEverything` | fixed (#1065, e2e `room-wipe.mjs`) |
| S9-4 | Guest-allowed settings (ROOM2) write storage, set the alarm and broadcast even when nothing changes | Low | `room.ts`, `settings-access.ts` | fixed (#1092) |
| S9-5 | Chat reaction counts are not tied to the people in the room | Info | `chat-react.ts` | noted |
| S9-6 | The WebSocket and fallback paths strip only some client `X-SWM-*` headers (the `/info` path strips all) | Info | `index.ts` | fixed (#1092) |
| S9-7 | `SWM_LAB_OPEN` is not tied to localhost like the other lab switches; `keep_vars` keeps a dashboard value across deploys (it is set nowhere today) | Info | `lab-check.ts` | fixed (#1092) |
| S9-8 | `/r/*` now runs the Worker (OG1): a billed request per room page load. Headers and `?lang` are sound | Info | `wrangler.jsonc`, `index.ts` | noted |
| S9-9 | The `replaced` (4005) close runs `onLeave` a second time with the reused member id and resets that connection's own limiters | Info | `room.ts` | fixed (#1079) |
| G9-1 | Quiz `qid` is still in `state` during the question (card SEC8-11 listed it as done). The public bank also finds the entry by its text | Low | `quiz.ts` | card |
| G9-2 | The Duel's daily first word can be worked out ahead of time | Low | `duel.ts`, `five-frames.ts` | card |
| G9-3 | Draw's undo / redo limit is per connection, not per person | Low | `draw.ts` | card |
| G9-4 | Table ids are bearer tokens: someone kicked from the room keeps playing and keeps the watcher view | Info | `index.ts` | noted (as review 8) |
| G9-5 | Sea Battle and Duel have no turn timer for a connected player who stalls | Info | `sea.ts`, `duel.ts` | fixed 28 Dec 2026: one minute (owner's pick) |
| G9-6 | No e2e for SEC8-1's `isGone` drop in the game objects | Info | game objects | card |
| W9-1 | The hidden-click guard (`shell-visible.ts`) should fail closed | Low | `ui/shell-visible.ts` | fixed (#1092) |
| W9-2 | `isShell` still accepts any `chrome-extension://` parent (now needs a token) | Low | `storage.ts` | as R8-14 |
| W9-3 | The whole room page gets `'wasm-unsafe-eval'`, though the OCR worker has its own policy | Info | `_headers` | fixed (#1092) |
| W9-4 | No regression test for the R8-16 / R8-17 headers | Info | `_headers` | fixed (#1092) |
| W9-5 | A `/r/<id>#back` link skips the join card for a visitor with a saved name (the door still applies) | Info | `room.ts` | left on purpose (`archive/cards-done.md`) |
| E9-2 | The overlay's inner site frame needs the same "is it ours" check as the outer frame (SEC9-2) | Low | `shell.ts` | fixed (#1094) |
| E9-3 | A film page or an ad frame inside it can drive room playback (script `pause()` / seek / end) | Low | `content.ts` | noted (inherent) |
| E9-4 | The store's permission justifications and reviewer note did not match the code in places (§2) | Low | `docs/internal/web-store.md` | fixed with this report |
| E9-5 | While any room is live, every frame of every tab connects and scans briefly before hearing `idle` | Info | `content.ts` | fixed (#1094) |
| E9-6 | The film page can observe room view: ducking timing, DOM marks, hole geometry | Info | `content.ts`, `focus.ts` | noted |
| E9-7 | `shell.js` in `web_accessible_resources` is not needed | Info | `build.mjs` | fixed (#1094) |
| E9-9 | Any content script can read `chrome.storage.local`, including `site:cid` | Info | `store.ts` | fixed (card E9-9: the extension's own IndexedDB) |
| E9-10 | Fullscreen messages are not `isTrusted`-checked (harmless) | Info | `content.ts` | noted |
| D9-1 | GitHub security alert for the Vite development server (8.3.5) | Low (development only) | `apps/web/package.json` | fixed: Vite ~8.3.7 (#1066) |
| D9-2 | `npm audit`: `ws` through wrangler / miniflare (local test server only) | Low (development only) | `package-lock.json` | card |

## Review 8, checked again

| R8 | Status | Where it is checked |
|----|--------|--------|
| R8-1 closed socket acts | **Closed** | `room.ts` `shut()`, `readyState` / `closed` drop; e2e `closed-ghost.mjs` (run locally). Game objects: `isGone` (no e2e: G9-6) |
| R8-2 vote amplification | **Closed by SEC9-1** (it was only partly closed: a no-op vote was dropped, but moves / adds / removes and many browser ids still amplified) | e2e `vote-flood.mjs` parts 1 and 3 |
| R8-3 `__proto__` ids | **Closed** | `CLIENT_ID` deny-list, `person-key.ts`; `proto-ids.test.ts`, e2e `proto-cid.mjs` |
| R8-4 overlay sent to another room | **Closed** (the display part was E9-2, #1094) | `shell.ts` token + ping / pong; `hostile.mjs` part `shell` |
| R8-5 fake keys | **Closed** | `isTrusted` everywhere; `hostile.mjs` part `keys` |
| R8-6 alias open redirect | **Closed** | `alias-target.ts`, `domain-move.ts`; `alias-target.test.ts` |
| R8-7 overlay address leak | **Closed** | no `src`, one-time nonce; `hostile.mjs` part `shell` |
| R8-8 guard bypasses | **Closed**; the navigation bypass was E9-1, now SEC9-2 | `hostile.mjs` parts `guard` and `hijack` |
| R8-9 cover outside a room | **Closed** | `cover-key.ts`; `hostile.mjs` part `cover` |
| R8-10 IPv6 /64 | **Closed** | `ip-hash.ts`; `ip-hash.test.ts` |
| R8-11 film-rating stuffing | **Closed** | `room.ts` `lateRateIps`; `vote-flood.mjs` part 2 |
| R8-12 info behind the door | **Closed** | `room.ts` info; e2e `knock.mjs` |
| R8-13 heal debounce | not re-checked in this pass | |
| R8-14 any extension parent | **Partly**: a token is now needed; not pinned to our id until the store id exists | `storage.ts` |
| R8-15 move merge | **Closed** | `move-device.ts`, `move.ts`; `move.test.ts` |
| R8-16 YouTube script host | **Closed** (e2e `preview.mjs`, W9-4) | `_headers` |
| R8-17 static pages framed | **Closed** (e2e `preview.mjs`, W9-4) | `_headers` |
| R8-18 stuck Sea / Duel seats | **Closed** for players who leave, and since 28 Dec 2026 for one who stalls (G9-5) | e2e `game-seats.mjs`, `game-idle.mjs` |
| R8-19 Stub on a bare timer | **Closed** | `botAt` from the alarm |
| R8-20 Duel wins inherited | **Closed** | e2e `game-seats.mjs` |
| R8-21 watcher view, second identity | **Open by the owner's decision** (1 Dec 2026, option B) | |
| R8-22 info items | Quiz `qid` (G9-1), Duel daily word (G9-2), bearer table ids (G9-4), Draw undo (G9-3), **still open**; `storage.local` readable by content scripts (E9-9) and the session area: closed | |

## 1. Medium findings

### S9-1 · Queue changes amplified by more connections (Medium, fixed)

Any member could alternate `move` of one item between the first and last place, from several connections at once (each with its own browser id; up to 12 connections per address). Each move sent every member the whole queue and wrote `room` and `voters`. Measured locally: one connection sent 37 full-queue messages to the host in 10 s, four connections 156 (7.3 MB to the host for a 44 KB queue). With a 239 KB queue and 38 members, that is hundreds of MB/s out of the object and about 100 storage rows a second. That rate uses up the Free plan's daily writes in under 20 minutes, which stops every room.

Fix (SEC9-1): queue changes (`enqueue`, `dequeue`, `move`, `songs`, `song`, `vote`) now also pass two token buckets:
- one per person (`keyOf`: browser key; 8, then 1/s);
- one per address (IP hash; 10, then 1/s).

Extra connections or browser ids no longer buy extra changes. The per-connection `commandLimit` stays. A refused change gets `rate_limited` ("Slow down a little…").
Test: `scripts/e2e/vote-flood.mjs` part 3 (four connections, four browser ids, moves and votes for 10 s: at most 22 queue messages reach the host). It failed before the fix with 69 messages, and passes after it with 5.

### E9-1 · The film page navigates the overlay frame (Medium, fixed)

`iframe[data-swm-shell].contentWindow.location.href = …` from the film page replaced the room layer with any page, cross-origin or same-origin. On a same-origin page it could write into the frame. The overlay's guards (top z-index, opacity, placement) then kept that page on top, with our hole showing the film. Nothing noticed: the background re-issued a nonce that no one could take.

Fix (SEC9-2):
- The background tells the top frame `shell-bound` when our shell.html joins with its nonce.
- `content.ts` expects that within `BIND_MS` (5 s) after every load of the overlay frame and after every re-issued nonce. If it does not come, the frame is not ours: it loads shell.html again with a fresh nonce.
- After `HIJACK_LIMIT` (3) such loads in a minute, the layer is removed for that room in that tab, so no lookalike ever stays in our place.

Test: `scripts/harness/embed/hostile.mjs` part `hijack` (film-server page `/hostile/hijack`) checks a cross-site page, then a same-origin page written into, then a third time. Before the fix 4 checks failed; after it all pass. The rest of `hostile.mjs`, `film-tab.mjs` and the CI local film pages still pass.

## 2. Notes for the store (E9-4)

The reviewer compared `docs/internal/web-store.md` with the code:
- `scripting` has four uses, not two. Two of them are inline functions: reading the film page's HTTP status, and a probe of whether Chrome blocks the page.
- The session store holds room ids, full film URLs and room tab ids. The extension hands its stored settings, browser id included, to our site's frames, and the site sends name, avatar and browser id to our server.
- "Stays dormant" and "reads only the playback state" are too strong: see E9-5, and note that the extension also mutes other videos, hides the page around the player, ducks the volume and closes ad tabs.
- The reviewer note's message list leaves out `store-hello` / `store-push`, `embed`, `navigate`, `open-ok`, `room-show` and `cam-film`.

Corrected in the same PR as this report (`docs/internal/web-store.md`: storage, scripting with its four uses, host permission, reviewer note).
