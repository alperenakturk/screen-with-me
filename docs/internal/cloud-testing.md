# Testing (cloud sessions and CI)

How to run the tests in a Claude Code cloud session, and what CI runs. Checked against `.github/workflows/test.yml`
on 30 Nov 2026 (card GH1). The workflow file is the truth: when a step moves, update the job table here.

## Quick start in a cloud session

Order matters: the server serves `apps/web/dist`, so build first.
```bash
npm ci && npm run typecheck && npm test           # unit tests (Vitest, packages/shared; ≈ 840 in 67 files)
npm run build                                     # extension + site (apps/web/dist, apps/extension/dist)
# The local server as CI starts it (.github/actions/prepare): lab commands on, no per-IP connection limit
(cd apps/server && npx wrangler dev --port 8787 --var SWM_LOCAL_UNPACED:1 --var TV:on --var SWM_LAB_SERVER:1 \
  --var LAB_CODE:harness-lab-code > /tmp/wrangler.log 2>&1 &)
SWM_E2E_UNPACED=1 LAB_SERVER=1 LAB_CODE=harness-lab-code SWM_E2E_PARALLEL=3 npm run e2e   # ≈ 58 e2e files
```
- `npm run dev` (server 8787 + Vite site 5173) is for working on the site by hand; harnesses and shots run against
  the built site on 8787. `npm run dev -w @swm/web &` starts only the Vite site (5173) next to an already running
  server (`npm run dev` would start a second server and clash on 8787).
- `npm run e2e -- wss://screen-with-me.swm-server.workers.dev` runs the same suite against live (paced: one address may
  open 60 room connections a minute; CI splits it into three shards, `SWM_E2E_SHARD=<i>/<n>`).

### Browser harnesses (`scripts/harness/`)

About 150 Playwright harnesses (`scripts/harness/<name>/run.cjs`), each run as
`node scripts/harness/<name>/run.cjs http://localhost:8787 [video-url]`. Playwright and Chromium are preinstalled in
cloud sessions (`require('playwright')` works; never `playwright install`); in a script outside the repo use
`NODE_PATH=$(npm root -g)`. `a11y` also needs `npm i --no-save axe-core@4.10.2`.

Many play a video file from :5300. Make and serve one exactly like CI:
```bash
bash scripts/ci-test-video.sh            # 2-min testsrc2 webm with a keyframe every second, served on :5300
                                         # by scripts/harness/video-server.mjs (byte ranges, so seeks work)
bash scripts/ci-test-video.sh sound 5310 # a second file with an audio track (autoplay harness)
```
- Every harness CI runs is in the job table below; `bash scripts/harness/run-all.sh [site] [names…]` runs every
  `run.cjs` (also those not in CI) and prints a pass / fail table.
- Lab-locked harnesses (`lab-lock`, `lab-sweep`) take the lab code (`harness-lab-code`) instead of the site.
- **YouTube (card CI4):** every harness except `yt-focus` loads `scripts/harness/fake-youtube.cjs`: the page's
  `https://www.youtube.com/iframe_api` is answered with a small stand-in `YT.Player` (keeps time like the real one:
  buffering → playing, pause, seek, rate, volume, end) and the embed pages with a black page, so they pass with
  YouTube blocked or slow. The first-look shots (`scripts/shots.cjs`) use it too (card QA5). A new harness that only
  needs "a YouTube video in the room" uses `fakeYouTube(ctx)`; one that tests YouTube itself uses `viaYouTube`.
  `yt-focus` clicks inside YouTube's own player, so it needs real YouTube; in CI it is `continue-on-error`.
- **Date:** `SWM_TEST_DATE=2027-02-28 NODE_OPTIONS="--require $PWD/scripts/harness/forced-date.cjs" node
  scripts/harness/<x>/run.cjs …` runs a harness with the pages' clock on that day (the nightly date sweep does this).

### The extension in a real Chromium (`scripts/harness/embed/`)

```bash
ffmpeg -loglevel error -f lavfi -i testsrc2=size=320x180:rate=10 -t 660 -c:v libvpx -b:v 100k -g 10 \
  -deadline realtime -cpu-used 8 /tmp/film.webm                                  # 11-min film, ≈ 25 s
FILM_VIDEO=/tmp/film.webm node scripts/harness/embed/film-server.mjs &           # film pages :5299, player frames :5300
CHROME=/opt/pw-browsers/chromium node scripts/harness/embed/film-tab.mjs http://localhost:8787 ws://localhost:8787
# The site against the previous release's extension (builds the highest v* tag's extension into /tmp/ext/prev):
node scripts/harness/embed/prev-extension.mjs /tmp/ext http://localhost:8787
CHROME=/opt/pw-browsers/chromium node scripts/harness/embed/mixed.mjs /tmp/ext/prev /tmp/ext/now http://localhost:8787 ws://localhost:8787
# Two extensions on at once (the v0.9.97.245 in-place build beside this one):
node scripts/harness/embed/prev-extension.mjs /tmp/ext-inplace http://localhost:8787 v0.9.97.245
CHROME=/opt/pw-browsers/chromium node scripts/harness/embed/two-ext.mjs /tmp/ext-inplace/prev /tmp/ext-inplace/now http://localhost:8787 ws://localhost:8787
# Card EXT-FIX2: overlay frame errors + a managed policy that blocks the film site (as root or with passwordless sudo)
CHROME=/opt/pw-browsers/chromium node scripts/harness/embed/ext-fix2.mjs http://localhost:8787 ws://localhost:8787
```
- Chromium: `/opt/pw-browsers/chromium` (as root `cdp.mjs` adds `--no-sandbox`; CI sets `CHROME_NO_SANDBOX=1`).
- Also in CI (`e2e` job): `ext-review.mjs` (background restarts), `hostile.mjs` (hostile film pages, SEC8), `ext-fs.mjs`
  (the film site's own full screen; needs `FILM_VIDEO`). Locally on Windows: `CHROME=<path to chrome.exe>` (Playwright's
  Chromium, Edge or Brave work), paths given in Windows form.
- Not in CI, run by hand when their area changes: `embed/film-help.mjs`, `recap/shell.mjs` (the recap on the film page,
  card RC4), `embed/run.mjs` (the older shell test; its header lists its arguments), and `embed/real-sites.mjs` (the
  extension on real legal demo player pages; needs the internet; its local pages also run in CI). The extension for them:
  `npm run build:extension:dev` (talks to the local server).
- Pre-roll ad test: a 12 s short video, `FILM_AD=/tmp/ad.webm` for film-server, `FILM_AD=1` for `run.mjs`.

### Voice and cameras

Harnesses in the `e2e`, `site` and `contrast` jobs use Chromium's fake devices (`voice-rejoin`, `cam-*`, `deafen`,
`speak-ring`, `voice-blocked`). The two-Chrome audio test needs two different fake microphones (the same beep is
removed by echo cancellation):
```bash
ffmpeg -loglevel error -f lavfi -i "sine=frequency=330:duration=20,tremolo=f=3:d=0.7,volume=4" -ac 1 -ar 48000 /tmp/a.wav
ffmpeg -loglevel error -f lavfi -i "anoisesrc=color=pink:amplitude=0.4:duration=20,tremolo=f=2:d=0.8" -ac 1 -ar 48000 /tmp/b.wav
VOICE_A=/tmp/a.wav VOICE_B=/tmp/b.wav CHROME=/opt/pw-browsers/chromium node scripts/harness/voice/run.mjs http://localhost:8787
```
Voice tests pass without STUN (two Chromes on one machine connect with local candidates). `volume=4` makes the beep
loud enough for the speech detector.

### First look (`scripts/shots.cjs`)

```bash
node scripts/shots.cjs http://localhost:8787 [--screens room,games-hall] [--sizes laptop,desktop,tablet,phone] [--langs en,tr]
```
Screens of what a change touched (or `--screens list`) into `.shots/<branch>/` (git-ignored) with `REVIEW.md`, the
brief for a fresh reviewer subagent (CLAUDE.md §9 step 2b). Needs the lab server flags above and the :5300 video.

## What CI runs (`.github/workflows/test.yml`, workflow "Tests")

Triggers: every pull request, every push to `main`, a manual run, and a nightly schedule (02:17 UTC, the date sweep).
The prepare action (`.github/actions/prepare`) gives each job Node 24, `npm ci`, the build, optionally the local
server (the `wrangler dev` line above, `server: 'true'`) and Playwright 1.63.0 + Chromium + axe-core
(`playwright: 'true'`).

| Job | When | What |
|---|---|---|
| `settle` | always (acts on a push to main) | Waits until main has been quiet for 2 min, so merges close together deploy once (`scripts/ci-settle.mjs`); a newer merge cancels this run and takes its code along. |
| `changes` | always | Tests the CI scripts themselves (`node --test` on `ci-changes`, `ci-settle`, `forced-date`, `release`, `keep-assets`, `ci-workflow`, `tag-live`, `e2e/shard`, `ci-flakes`, `check-voice-privacy`); `scripts/ci-changes.mjs` sets `code` (anything besides docs), `web` (site, shared code, harnesses, workflows), `tree` and `proven` (main's code is exactly what a green PR tested). On a PR: `check-version-edits.mjs` (no version by hand). Always: `check-docs.mjs [--against <base>]` (sizes, nothing lost). |
| `checks` | `code` | Typecheck; `check-name`, `check-manifest`, `check-domain`, `check-texts`, `check-game-text`, `check-games-fullscreen`, `check-voice-privacy` (privacy.html's voice mode); Snack Bar balance (`snack-sim.mjs --check`); `check-waits.mjs` (no new fixed waits); unit tests; build; `size-budget.mjs`. |
| `e2e` | `code`, not `proven` | Local e2e (`SWM_E2E_PARALLEL=3`); uptime cron check; harnesses `help`, `safety`, `presence`; the extension in Chromium: previous release's extension (`mixed.mjs`), the film in its own tab (`film-tab.mjs`), two extensions (`two-ext.mjs`), a blocked film tab and overlay frame errors (`ext-fix2.mjs`, card EXT-FIX2); a film site's own full screen (`ext-fs.mjs`, card EXT-FS); films in frames the page builds and in web components (`real-sites.mjs` local pages, card NIGHT1); `knock`, `players`, `video-start`, `autoplay`, `voice-rejoin`. |
| `site` | `code` + `web`, not `proven` | The site's harnesses, first half (card CI12: about 10 min each): `a11y`, `fonts`, Test Lab (`test-lab`, `lab-friends`, `lab-video`, `lab-scenarios`, `lab-lock`, each also in Turkish; `lab-games`), `lazy-gates`, `settings`, `confirm-back`, `danger-confirms`, `lang-chunk`, `room-css`, `offline-reload`, `vimeo-autoplay`, `ext-update`, `domain-move`, cameras (`cam-phone`, `cam-laptop`, `cam-grid`, `cam-call`), `phone-games-tab`, `player-letterbox`, `video-aspect`; `voice` (two real Chromiums hear each other) and `shorts-rail` (card CI13). |
| `site-more` | `code` + `web`, not `proven` | The site's harnesses, second half: `together-compact`, `phone-sideways`, `avatar-picker`, `home`, room leftovers (`fs-messages`, `reaction-table`, `saved-title`, `qa4`, `qa5`, `qa6`, `sound` (card CI13); the test video on :5300), sources (`sources`, `srcpick`, `feed`), Shorts (`shorts-tidy`, `shorts-back`, `shorts-slide`, `shorts-mixed`, `shorts-chat`, `room2`, `speak-ring`), `tab-early`, `recap` (+ `photo.cjs`), `film-rate`, `noext`, chat (`chat-history`, `chat-delete`, `hands`), `playlist`, `voice-blocked`, `deafen`, `yt-focus` (real YouTube, not required). |
| `games` | `code` + `web`, not `proven` | `games-sweep` (laptop + iPhone, TR window passes); `games-resume`, `games-drop`, `sea`, `table-how`, `game-more`, `game-result`, `games-pair`; `game-switch`, `quiz-keys`, `games-esc`, `last-heart`, `start-speed`. |
| `games-more` | `code` + `web`, not `proven` | `games-youtube`, `games-shorts`, `video-seek` + `tablet`, `snack-special`, `game-open`, `game-chat`, `draw-layout`, `game-window-head`, `frame-owner`, `frame-empty`, small-phone `games-sweep` (shots kept as an artifact), `games-scale` + tablet sweeps, Snack Bar / Five Frames sweep, `pwa`, `toast-game`, `end-card`, `rail-speed`, Snack Bar and motion (`snack-bar-3`, `snack-bar-ng2`, `motion`, `word-focus`, `keys`, `garden-steady`), Test Lab games (`lab-games-all`, `lab-table-friend`, `quiz-click`, `quiz-guess`). |
| `game-windows` | `code` + `web`, not `proven` | Quiz's longest questions (`games-sweep` `quizLong`), `quiz-end`, `game-proportions`, `game-steady`, `side-games-polish` (card CI13), the state matrix (`state-matrix`, headful under `xvfb-run`). |
| `contrast` | `code` + `web`, not `proven` | Theme contrast (`contrast`, WCAG AA on real pixels), the Test Lab sweep (`lab-sweep`), `cam-quality`, `cam-heal`. |
| `test` | always | The ruleset's required check: red when the change detection failed, when code changed but `checks` did not succeed, or when any test job failed or was cancelled; skipped jobs count as passed. A green PR saves the cache `tested-code-<tree>` (what makes main `proven`). |
| `deploy` | push to main / manual, after `test` | `release-version.mjs --apply` numbers the release (CLAUDE.md §9), build, `keep-assets.mjs` (earlier builds' files for open tabs), `wrangler deploy`, `wait-live.mjs` (the new version answers from the Worker and the objects, canaries quiet), `check-domain.mjs --live`, `check-voice-privacy.mjs --live` (live voice mode = privacy.html's). Secrets of the `production` environment; skipped with a warning without them. |
| `live-e2e` | after a deploy | The e2e suite against live in three shards (`SWM_E2E_SHARD`, `scripts/e2e/shard.mjs`), `fail-fast: false`, with canary rooms (`scripts/e2e/canary.mjs`). |
| `tag` | after `deploy` + every shard | `tag-live.mjs` tags `v<version>` (and catches up untagged live versions; `TAG_TOKEN`), records the number, publishes the GitHub release with the `changelog/next/` notes (`changelog.mjs notes`). |
| `date-sweep` | nightly schedule only | The test jobs above ran on main with the browser pages 1–60 days ahead (`SWM_TEST_DAYS=sweep` → `forced-date.cjs`); this job opens, updates or closes the issue labelled `date-sweep`. Never deploys. |

Docs-only changes skip every test job and the deploy (a skipped job reports success; never `paths-ignore`). A new
push to a PR cancels its older run. A new harness goes into the job of its kind (`e2e` when it needs no `web` change,
else `site` / `site-more` / `games` / `games-more` / `game-windows` / `contrast`), keeping jobs about equal (CLAUDE.md §7 "CI").
More detail (timings, the release train, flakes, canaries): `docs/internal/architecture/reference.md`, bullet "CI".

Other workflows: **Uptime** (`monitor.yml`, at :07 and :37 every hour: `scripts/monitor.mjs` checks the home page,
the server version and a room join; opens / closes an `outage` issue; then `check-voice-privacy.mjs --live`, red on a mismatch) and **CI flakes** (`ci-flakes.yml`, daily:
`scripts/ci-flakes.mjs` summarises the last days' failed jobs into `docs/internal/ci-flakes.md` as an artifact).
`node scripts/ci-timings.mjs [--steps] [--runs 10]` prints each job's median and slowest time (needs `gh`).

## Cloud container notes

- **Network:** the default environment may block `www.youtube.com` and `upload.wikimedia.org` (proxy 403); e2e
  `room.mjs` then waits for "title" forever (not a code bug) and the film video is generated with ffmpeg. To allow
  them: environment settings → Network access → Allowed domains. `*.googlevideo.com` stays blocked, so real YouTube
  playback is the owner's check.
- **Security headers** (CSP …) come from `apps/web/public/_headers` and are sent only by the Worker (`wrangler dev` on
  8787 / live), **not by Vite on 5173**. Test the CSP on 8787.
- The server allows WebSockets only from its own origin and `localhost` (`index.ts` `guardSocket`) and at most 60 new
  connections per IP and minute (`CONNECT_LIMIT`, also simulated by `wrangler dev` unless `SWM_LOCAL_UNPACED:1`): a
  test that opens many connections in a burst without the flag gets `429`.
- **`cam-phone` part 5 (card CI4)** ("a stopped picture says waiting for the picture…" and "📊 Status lists the camera
  pictures and their state") fails in cloud containers every time and passes on GitHub's runners: after
  `voice.camPause`, the receiving Chrome here keeps reporting the picture as playing for longer than the check's 5 s
  (fake camera + software video on a throttled CPU). Not a product bug; trust the `site` job for it.
- Screenshots go to `/tmp/…` or the scratchpad; never commit them (README screenshots in `docs/readme/` excepted).
- `pkill -f vite`-style commands kill your own shell too (the command line matches); find processes with `ps` + `awk`.
- When a new file is added to a package's `exports` (`@swm/shared/...`), restart Vite.
- **GitHub:** `gh api` (REST) works; GraphQL and `gh pr` / `gh issue` do not. `git push` works.
- **Deploys** go through GitHub Actions (no `wrangler login` in the cloud); deploy keys are `production` environment
  secrets (`TAG_TOKEN` is the only repository secret).

## Windows (owner's computer)

Commit with `git commit -F <file>`; files in UTF-8 without BOM; `gh` is at `C:\Program Files\GitHub CLI\gh.exe`.
