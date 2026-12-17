# Night QA, 15 Dec 2026 (card NIGHT1): board tests, the extension's failure cases, fixes

The owner's brief for the night: test the board and every feature, fix what breaks, test again, "the extension is the
most important part, check every possible failure case". Windows 11 PC, local site + server, the owner's Chrome
(Claude in Chrome), Playwright Chromium, Edge and Brave (Opera is not installed).
Earlier notes pointed to `docs/internal/inbox/2026-12-15-night-qa.md`, a file that never existed; this is the report.

## Done (PRs)
- #1008 Windows: `npm run dev` and the lab coverage check (merged).
- #1010 structure review (STRUCT1–10 proposals), #1011 design review of the live site (merged).
- #1009 the Spotify / music-list card pushed the room past the window at 1920 × 907 (fixed; the card's height joins
  `--stage-over`); plus a ResizeObserver loop warning it caused.
- #1012 design review fixes: first tips keep clear of the link row, rail and "Join voice" (compact bubble, fade-in),
  tips skip done steps, emoji page arrows ≥ 24 px hit strip with names, sticker ✕ on touch, avatar badge contrast.
- #1013 the extension (details below) and its harnesses on Windows.
- #1014 games jumped a few px just after opening (CI `game-windows`, laptop/tr/snack, failing on every PR after 00:00
  UTC): a Turkish letter's late font file, and under Linux a Snack Bar refit one frame after showing. Reproduced under
  Linux Chromium in WSL; the game window now loads the faces its text needs and stays hidden until its size settles.
  Also a chat-react harness race (Alex's own line read before the server echoed it).

## The extension: failure cases checked
Every harness passes on Windows with the new build: film-tab 75/75 (Chromium, Edge, Brave), hostile 37/37, ext-review
45/45, ext-fs 56/56, mixed 11/11, two-ext 18/18, ext-fix2 (all but the Linux-only policy part).
New `scripts/harness/embed/real-sites.mjs`: the real extension on legal demo pages. On every page the film tab opened,
the room layer came and joined in about 2.8 s; "the page does not open" never happened.

| Page / case | Result |
|---|---|
| plyr.io, hls.js demo, mediaelement, Wikimedia file page, a bare .webm, TED | ✅ found, hole shows the player, play + pause reach it |
| archive.org (player in a web component) | 🐞 → fixed: the room view showed page text instead of the player |
| a film in a `blob:` frame the page builds | 🐞 → fixed: found but never synced (`match_origin_as_fallback`) |
| a film in a closed shadow root (card EXT-FIND) | 🐞 → fixed (`chrome.dom.openOrClosedShadowRoot`) |
| a film site that is down / a wrong link | 🐞 → fixed: the room said "remove Moviemigo and add it again"; now "the film page didn't open" |
| a film link to a page that answers 404 / 500 | 🐞 → fixed: the film tab said "press play"; now "this page answered with error 404: the link may be wrong" |
| a new film sent while that down page's tab is open | ✅ the same tab goes to the new film (a local test server refused it as `bad_link` after the room object slept: test-only, fixed) |
| about:blank + document.write, srcdoc, sandboxed frame, strict CSP + Trusted Types, right-to-left page | ✅ |
| Brave: the camera window on the film tab | 🐞 → fixed: half a pixel into the film's control band |
| video.js demos (47 s, 36 s clips), w3schools, MDN | by design: clips under 60 s count as ads; 🎯 Pick video |
| Extension page | added FAQ "I added it, but the room still says to get the extension" |

The local pages run in CI (`e2e`, "Films in built frames and web components"); the real sites stay a hand run.
The new cases (blob frame, closed shadow root, 404 page, site down) also pass in Edge and Brave.

## Hand tests (board, live 0.9.97.308; owner's Chrome = Alex, built-in browser = Sam)
- set1b PASS, video-leave PASS, rail-always PASS (mic / camera not pressed: real device prompts), gw-big PASS,
  room-polish PASS, dock2 PASS, src-dock PASS, mus3 PASS, mus2 chat card + YouTube Music list PASS, 50 SRCPICK PASS.
- mus2 / mus-ui FAIL → fixed in #1009 (the card pushed the room off screen at 1920 × 907).
- 34 NAME4 partly: tab and header say Seatlit; the font list starts with "Cihazımın yazı tipi", Seatlit second (but
  the default). Not changed: owner's pick.
- src-dock in cinema mode: the ⠿ window works by script, but a person can't reach ⠿ in cinema mode. Owner's pick.
- 40, 41, 43–46, 16, EXT-FIX, EXT-REVIEW, SEC8, 36 (Edge / Brave): covered by the harnesses above on this PC.

## Owner must
- Pick: cinema mode ⠿ (the top-edge peek also brings the link row, or drop the step); NAME4 font order (Seatlit first?);
  a YouTube Music list adds 16 chat lines, one line "added 16 songs" instead?
- Still open from before: the 10th voter's numbers "3, 14, maybe 11"; stop the cloud daily check
  (`trig_01YZe3WWdVSZWtzGr8GNwPNM`) and archive the cloud Planner session?
- Test in his own Chrome after the deploy: archive.org's Big Buck Bunny page with the extension.

## Open
- Tablet (820 × 1180): the first Invite tip covers the search box (no clear spot; low, tablet = phone).
- `match_origin_as_fallback` needs no new permission; re-read `web-store.md` before the store anyway.
- Windows notes for a fresh clone: npm 11 blocks install scripts (esbuild / workerd need `node node_modules/<pkg>/install.js`
  once), Node 26 works (CI uses 24), ffmpeg for the film harnesses (`winget install ffmpeg`).
