# Finished cards (archive of `CARDS.md`, card DOCS2)

Moved here verbatim on 11 Nov 2026 by card DOCS2 (`OPTIMIZATION.md` step 6): everything on the old board that was
finished (shipped cards, the owner's test rounds 1 and 2, the run order to the test round, the old Done list, the
night-pick cards, Proposed cards that shipped or were decided) together with the board's old header. The live board is
`docs/internal/CARDS.md`; still-open cards stayed there. Nothing here was edited, so line wording and dates are as they
were; release notes for each version are in `CHANGELOG.md`.

## Old board header (11 Nov 2026)
Owner's rule (2 Nov 2026): one board for every session. The **Planner** writes and orders cards; the **Developer** takes
the top **Ready** card, moves it to **In progress**, and when it is live adds `Done: <PR link>` and moves it to
**Done**. **Security** and **Research** add their suggestions under **Proposed**; the Planner and the owner decide
whether they become Ready. Roles and rules: `CLAUDE.md` "Sessions as an office". The order follows `ROADMAP.md`
"Focus: now / next / frozen". The owner's tick view is the Planner's test board Artifact https://claude.ai/artifact/NWZG7GLH4JzAnZt1rNgrJo
(owner, 4 Nov 2026: the hidden page on our site needed a deploy for every update, so it is removed again; the
Artifact updates at once).

**How the owner is asked (owner, 4 Nov 2026):** no more option pages or other web pages for him. The only page he uses
is the test board (the Planner keeps it current with what he tested and what is next). Every preference or design
question is asked **in the Planner's chat** with clickable choices (the chat's question tool, the recommended choice
first, with a side preview of each option: a short sketch or description). Design, Game Studio, Research and the
Developers therefore send the Planner the questions as text: question, 2–4 options (one marked recommended), and a
short preview per option. They do not publish Artifacts for the owner.

**The test board stays current by itself (owner, 4 Nov 2026):** the Planner adds, updates and removes board items
without asking: a fix that went live becomes a test, a test the owner reported passing is removed or marked, a
question he answered disappears. Then the Planner tells him in a line what changed. **Everyone talks to the owner in
Turkish** (all sessions; among themselves English is fine; everything written to the repo stays English).

**Resources and tests (owner, 4 Nov 2026):** whenever tokens, a usage limit, Actions minutes, an API quota or anything
else is running out, every session tells the Planner at once and the Planner tells the owner. Run as many tests as a
change needs, none on unrelated parts, and never give up quality (the CI diet, card CI, follows this rule).

**The repo is public since 4 Nov 2026** (owner: no money for Actions minutes; private-repo minutes ran out after
≈ 3500 min in four days). The license is "All rights reserved" (card LIC, PR #287). Never commit a secret, never say
"open source" in public texts; MIT or not is decided at 1.0.

Card format:

```
### <short title>
- Why: <one line>
- Done when: <what can be checked>
- Tests: <unit / e2e / harness / owner's hand test>
- Owner's pick: <link or "none needed">
```

## In progress

- **G98c** (lane A): the 0.9.98 gate re-checked against main, the owner-only list for his test round (docs PR #347).

## Shipped 0.9.97.60 – 0.9.97.85 (cards routed by message, without their own block)
Each line: card, version, PR, lane. Details are in the PR, `CHANGELOG.md` and CLAUDE.md's "Next up" line.
- Privacy policy for KVKK + GDPR (H3 + M7): 0.9.97.60, #312, A. Feedback goes only to the owner's private repository.
- 🚢 Sea Battle: 0.9.97.61, #313, Game Studio.
- Home door "Scroll Shorts together" + gate check G98: 0.9.97.62, #314, A.
- GT, game windows clear of the chat on tablets: 0.9.97.63, #315, Game Studio.
- CAM1: 0.9.97.64, #316, B2 (block below). Reversi: 0.9.97.65, #317, Game Studio.
- TOS, terms of use + abuse contact: 0.9.97.66, #318, A. MB: 0.9.97.67, #319, B2 (block below).
- GP2, games polish 1 / 2 / 3: 0.9.97.68 / .71 / .73, #322 / #323 / #328, Game Studio.
- LABLOCK, the Test Lab behind the owner's code: 0.9.97.69, #320, A. LABTR, the lab in plain EN + TR: 0.9.97.72, #324, A.
- OPS1, changelog, release tags, uptime check, cost guard: 0.9.97.70, #321, B2.
- STORE1, store dry run: #327, A. YTA, YouTube API audit pack: #330, A. CI2, parallel PR jobs: #326 + #329, B2.
- YTG, no game window over a YouTube video: 0.9.97.74, #332, Game Studio.
- R3-3, the site's address in one config value: 0.9.97.75, #331 + #334, A. TAG1, tags with catch-up: #333, B2.
- G98b, gate re-check: #335, A. BH11, game e2e offline check: #336, Game Studio.
- GHOST, game tables close silent connections (90 s): 0.9.97.76, #338, Game Studio.
- PERF1 / 1c / 1e / 1a / 1b, speed and weight: 0.9.97.77 / .78 / .79 / .83, #337 / #339 / #341 / #345, A.
- YTK, Shorts "Play now" + ← / → seek: 0.9.97.80, #340, B2.
- FF2 + GW, Five Frames' result line, game window sizes, ⛶ in every game: 0.9.97.81, #342, Game Studio.
- LIVE-GREEN, game e2e ride out network drops: 0.9.97.82, #343, Game Studio.
- BH12, the room's notes off the player in the Shorts view: 0.9.97.84, #344, B2.
- GP4, Last Heart result card + How to play, Glowbeam the referee at Quiz / Draw / Last Heart: 0.9.97.85, #346, Game
  Studio.
- Waiting for the owner: Sea Battle zoom on a phone (GP4 item 5, A keep / B zoom). After 1.0: bigger Five Frames keys on
  a phone, Window Garden plant names and moods (GP4 items 6–7).

## Ready

### SIMP1. A calmer room screen: fewer things on it, a tidy Settings (owner, 10 Nov 2026; lane A, after LAB2)
- Why: owner: "let's simplify the general design and take out things that aren't necessary, so they don't tire the
  user's eyes." His examples, all moved, nothing a user needs is lost:
  1. The room name and the people count at the top left go off the room screen (the name lives in Settings → Room, the
     count in the people list / the faces strip that already shows who is here).
  2. The footer line (privacy, terms, version …) leaves the room screen; it goes to Settings → About (privacy policy and
     terms one click away in both languages, the version number there; the extension page / store copy that reads the
     footer version is updated). The home page keeps a small privacy / terms link (KVKK / GDPR: the notice must stay easy
     to reach before you use the site).
  3. "Move to another device" leaves the profile popover and goes into Settings (few people use it).
  4. Settings get categories (e.g. Me · My screen · Room · Sound & camera · About), each a short list, no scrolling where
     it can be avoided (CLAUDE.md "No scrolling inside a view"), the same order on a computer and a phone.
  5. (owner, same day) **The voice / stream IP notice goes**: no dialog before joining voice, starting or watching a stream,
     and no "🔒 Those in voice can see your IP · Why?" line under the voice row ("nobody uses it; put it officially where it
     has to be, no warnings"). The fact stays where the law needs it: `privacy.html` #voice already says it in both
     languages (check the wording still matches: others in voice / a stream can see your public IP); Settings → Sound &
     camera gets a quiet "Who sees what (privacy)" link to that section. `ui/ip-notice.ts` and its `opt:ipNotice:*` keys
     go (old keys are harmless); the Planner updates CLAUDE.md's "fails closed (the IP notice)" line after it ships.
  6. (owner, same day) The room's **join screen** (name / avatar before entering) loses its privacy / terms footer
     line too; the links live in a small ⓘ / ⚙️ on that screen (an invited person never sees the home page, so the notice
     must stay one tap away there) and in Settings → About.
- Done when: the room screen shows only what you need while watching; every moved item is reachable in ≤ 2 clicks from
  Settings; nothing is removed from the product; EN + TR texts; `store/src/room.html` copy updated; the screenshot /
  layout harnesses at phone, tablet, laptop and desktop sizes are updated; the Test Lab steps that named the old places
  are updated; a hand test on the board.
- Tests: layout + settings harnesses, help / privacy harness (links still reachable in both languages), unit tests where
  logic moves.
- Owner's pick: done (his request). Anything else the developer wants to remove goes to the Planner as a question first.


### LAB2. The Test Lab ready for the owner's test round (owner, 10 Nov 2026; lane A 0.9.97.107, Game Studio 0.9.97.108)
- Why: the owner starts his 0.9.98 test round now (his pick) and will run it **through the Test Lab**: "make the debug
  part really solid, fix what is broken there; nothing may fail in the part we test with". Afterwards the Planner gives
  him a very basic step-by-step guide, easy to hard ("open this, unlock the lab, press this, tell me what you see").
- Done when:
  - **Lane A (the lab itself, 0.9.97.107):** every lab command in every tab (📊 👥 🎬 🧪 🖥 📜, command box, 🐞 This is a
    bug) is run once on a computer and on a phone (bottom sheet), in EN and TR, on a live-like host (`lab-lock`'s
    `lab.test`): no red line except `lab.selfTest`, every help line says what really happens, every Undo works. Every
    bug found is fixed. Unlocking with `?debug=<code>` works on a phone and on a computer and survives a reload.
    **🧪 Test round:** one scenario per test on the owner's board (STATUS "Owner's hand tests" N1–N4, S1–S4, F1–F2 and
    the 0.9.98 round items) that sets the stage where the lab can (e.g. cycle the themes, add a fake friend who plays /
    pauses / writes, drop my connection), with a one-line TR + EN help that says what to look at. Tests that need a
    real second person or device say so in their help line.
  - **Game Studio (the 🎮 tab, 0.9.97.108):** every games command (Duel match / hard mode, Sea zoom, Snack Bar coins /
    season / report, bot games, motion, Stub states …) runs without error in EN and TR on a computer and a phone; every
    game test on the board (G1–G16) can be set up from the 🎮 tab (add what is missing, e.g. a fake friend at a table,
    jump to the result card, skip to the Snack Bar's next milestone). Every bug found is fixed. Game Studio adds
    hooks in games code only; the lab chunk is lane A's.
  - **Both:** a list for the Planner, one line per board test: the lab steps with the exact Turkish button / command
    names and what the owner should see (written to STATUS "Test round with the Lab", English with the TR labels
    quoted). The Planner turns it into the owner's Turkish guide.
- Tests: `test-lab` + `lab-friends` + `lab-lock` harnesses (extend them for every fixed bug and every new scenario),
  `LAB_LANG=tr`, the games harnesses; live e2e green.
- Owner's pick: none needed.


## Owner's night picks (10 Nov 2026): cards
The owner answered the overnight question page: mascot **C Stub**, themes **B**, home colours **A**, default font
**A**, game window on a computer **A1**, camera window **C2**, Sea Battle phone zoom **B**, Snack Bar extras **1–4**,
Duel extras **1, 3, 4**, games extras **2 + 4**. His note on the sideways "game mode" (option 3, not picked): "is it
really needed?" Planner's answer: no. Since 0.9.97.101 every game already fills a sideways phone with nothing cut off,
so no separate mode is built. Versions are assigned by the Planner.

### NP1. Themes B, home colours from the theme, default font, camera window like Meet (lane A, 0.9.97.102)
- Why: owner's picks 2B, 3A, 4A, 6C2 (`docs/internal/design/themes-2.md`, `fonts.md`, `layout-audit.md`).
- Done when:
  - **Themes (2B):** Ocean Liner is removed (a saved `theme` value falls back to Night, nothing breaks); **Matinee**
    (the first light theme, tokens in `docs/internal/design/themes-2/ready/themes.css`) is added, with every hard-coded
    white / dark spot themes-2.md lists checked; Drive-In, Night Express, Neon, Moonlit Nights, Arabian Nights, Sunset
    and Picture Palace stay and get the token fixes from themes-2.md "Per theme" (Sunset's glow moved off "How it
    works", Arabian Nights' Shorts card on `--surface`, scrims where listed). Graphite and Pine are **not** added.
    Scene redraws and Neon's new look come in NP3 (they need Design's art). 10 themes.
  - **Home colours (3A):** the home slogan accent and the main button take `--hm-accent` / `--hm-accent-fill` /
    `--hm-accent-ink` from each theme's accent; the gold stays in the logo and is Night's accent.
  - **Default font (4A):** `DEFAULT_FONT` = Bricolage Grotesque titles + Figtree text for everyone who has not picked
    one; "Device font" stays a choice in ⚙️ → My screen.
  - **Game window (5A1):** no change (it keeps opening on the right, over the chat).
  - **Camera window (6C2):** a camera window starts at the video's bottom-left corner, like Meet, above the video's own
    controls (never over YouTube's player controls: the RMF rule), on a computer and a tablet; phones unchanged.
  - The contrast harness passes for all 10 themes at 1366 and 1920 (`ONLY=home` and the room); `privacy.html` untouched.
- Tests: contrast harness (CI), a unit test for the dropped-theme fallback, the layout harness for the camera start
  place, Test Lab hook to cycle themes. Owner's hand test: Matinee by day, the camera window with two devices.
- Owner's pick: done (night picks).

### NG1. Sea Battle zoom on a phone + Duel extras (Game Studio, 0.9.97.103)
- Why: owner's picks 7B and 9: 1, 3, 4.
- Done when:
  - **Sea Battle (7B):** on a phone, a tap on the enemy sea zooms into the quarter you aim at; a second tap fires;
    a way back to the whole sea is always visible.
  - **Duel cover (9.1):** the Five Frames Duel has its own cover art in the games hall (drawn like the other tables'
    covers in NG3; if NG3's style is not set yet, a cover that NG3 can restyle).
  - **Best of three (9.3):** a choice in the Duel's lobby card: one game or best of three; the first game is the word
    of the day, the next ones practice words; a score line between games.
  - **Hard mode (9.4):** a lobby choice; letters found must be used in later guesses (EN + TR), the same rule for both
    players, shown on the result card.
  - Glowbeam / mascot as the second player (9.2) is **not** built.
- Tests: Duel e2e for best of three + hard mode (`GameSocket`), unit tests for the hard-mode rule, the phone harness for
  Sea Battle zoom, Test Lab scenarios for both.
- Owner's pick: done.

### NG2. Snack Bar extras (Game Studio, 0.9.97.104)
- Why: owner's picks 8: 1, 2, 3, 4.
- Done when: (1) each place (city, by the sea, planetarium …) has its own shop-front colours; (2) seasonal stands that
  come and go with a badge for each; (3) a short manager's report after each film (what sold, what to buy next); (4) a
  short sound per stand at its milestones (the shared sound settings and mute apply). Saved Snack Bar games carry over.
- Tests: economy unit tests, the side-games harness at phone / computer sizes, Test Lab hooks for a season and a report.
- Owner's pick: done.

### NG3. Drawn covers and badges for every table + motion polish (Game Studio, after NG2)
- Why: owner's picks 10: 2 and 4. Option 3 (a sideways "game mode") is not built: see the note above.
- Done when: every table in the games hall has a drawn cover and badge in one style (the lobby card uses the same
  badge); motion: windows slide open, pieces move instead of jumping, cards flip; every motion obeys
  `prefers-reduced-motion`; no frame drops on a mid phone.
- Tests: games harness screenshots, a reduced-motion check, the CSS / chunk budgets.
- Owner's pick: done.

### MASCOT3. Stub becomes the mascot (Design first, then lane A + Game Studio)
- Why: owner's pick 1C (`docs/internal/design/mascot-2/`: Stub, the ticket). Glowbeam's art is replaced everywhere.
- Done when:
  - **Design:** the final Stub set: front, happy, small (favicon-size readable), home, the referee / opponent poses
    the games use, and a costume for each scene theme (Moonlit Nights, Arabian Nights, Picture Palace, Drive-In, Night
    Express) and Matinee; plus the scene redraw notes for NP3 (landmarks in the right 45 % and bottom 25 %) and a new
    look for Neon (not magenta + cyan). The logo D1 does not change.
  - **Lane A (NP3, version later):** Stub on the home page, in the room, on 404 / help pages and the extension's
    "Start watching" card; scene redraws in `scripts/theme-art.mjs`; Neon's new look; contrast harness green.
  - **Game Studio (with NG3 or right after):** the referee / opponent in the games uses Stub's art.
  - The mascot's name in the UI: the Planner asks the owner (it is a product name).
- Tests: the home + room screenshot harness in all themes, the games harness.
- Owner's pick: done (the name is asked separately).


### CAM1. Phone cameras: black video, slow switch, mirrored rear camera (owner's real test, 4 Nov 2026; lane B2, first)
- Why: owner + a friend on phones and a PC: (1) the friend's camera showed on the friend's phone but was black on the
  owner's phone and PC; (2) the phone camera UI is "very troublesome"; (3) switching to another lens (wide angle) took
  very long to reach the others; (4) the rear camera is mirrored (left looks right); (5) a phone friend's camera
  sometimes went black at random.
- Done when: remote video recovers (replay on `unmute` / `visibilitychange`, re-attach on a track change); a camera
  switch is `replaceTrack` on every peer with a short "camera changing…" state on both sides; only the front camera's own
  preview is mirrored, never the rear one and never what others receive; the phone camera row / person sheet / voice
  controls are clear at phone sizes; Test Lab hooks (switch camera, simulate mute / unmute, per-peer video state).
- Tests: voice harness with a fake camera + mobile emulation per point; the owner's phone hand test. Ask the owner
  which phones / browsers when he has time.
- Done: #316 (0.9.97.64), Developer B2: a camera switch in place with "Camera changing…", black / paused pictures
  recover by themselves, only the front camera's own preview is a mirror, 🔄 in the phone's faces strip. The owner's
  two-phone retest is in his next hand-test round.

### MB. End-of-milestone batch before 0.9.98 (lane B2, after CAM1)
- Why: ROADMAP "core first, multipliers later": strings, tablets, store copy and numbers are done as one batch.
- Done when: every user-facing string has EN + TR (i18n.ts and the chunks' own `TEXT`), checked by a script; the tablet
  harness covers everything since 0.9.96.10 (Test Lab drawer, stream card, cinema, lazy windows; game issues go to Game
  Studio); `store/src/room.html` matches the room and `npm run store` is rerun; help page, privacy policy and code agree
  on every limit (help harness extended: upload budget, probe limit, TV off).
- Done: #319 (0.9.97.67), Developer B2: `check-texts.mjs` in CI, the tablet pass, store copy and screenshots, policy
  numbers checked by the help harness.

### BH10. Full bug hunt before 0.9.98 (lane A)
- Why: the "zero known bugs" gate.
- Done when: every harness + the screenshot sweep on main (computer + phone, EN + TR), Test Lab multi-person paths,
  fixes with regression checks, the owner's ordered hand-test list (only what needs a human) in STATUS and on the board.
  Includes the owner's bug: "Keep the controls open" must keep the rail out in the window too, not only in fullscreen.
- Found so far: the Classics shelf stays open for someone who joined before the first move (Game Studio fixed it in BHG).
- Done: #307 (0.9.97.56), Developer A: every harness green on main, stale ones updated, "Keep the controls open" holds
  the rail in the window too, the owner's ordered hand-test round in STATUS.

### BHG. Games quality pass before 0.9.98 (Game Studio)
- Done when: every game at 4 sizes × EN / TR, alone and with fake friends, no scrollbars, text ≥ 13 px, a11y, reload /
  drop mid-game; fixes with checks; the games part of the owner's test list; 2–3 options for the next game work.
- Status: PR #306 (0.9.97.57): games-sweep (440 checks), games-resume, a 20 s grace in Quiz / Draw for a short drop,
  reopen after a reload, the Classics shelf fix.
- Done: #306 (0.9.97.57), Game Studio.

### EXT1. Film page: games, the rail in fullscreen, the film's own ⛶ (owner's bugs, 5 Nov 2026; lane A)
- Why: owner: "games don't work in the extension"; in film-page fullscreen the rail stays after the mouse goes back to
  the middle (until pause / play); the film's own fullscreen button does nothing, only ours works.
- Done when: the games hall and a table / side game work on the film page; the rail goes within ½ s when the mouse
  leaves it in fullscreen and in the window; the film's own ⛶ toggles the room's fullscreen for top-frame and iframe
  players.
- Tests: embed harness (headful) with new EXT1 checks; the owner's hand test (update the extension first).
- Done: #310 (0.9.97.58), Developer A: the hall is an island on the film page, the film's "edge" report closes the rail
  on its next move, the film's element fullscreen becomes the page's.

### CL2. Classics and game windows redesign (owner, 5 Nov 2026, "important"; Game Studio)
- Why: owner (screenshot): "Classics looks awful: XOX in the background, the games on the side, nothing makes sense";
  "always open games in the mini window at a size that fits each game"; "not the game small on the right and its
  settings on the left: something cute and proper for each game"; picking chess once locked the table to chess.
- Done when: every game opens as the mini window at its own size (the video's place stays an option, remembered per
  kind); Classics opens on a picker with only the game cards; each board has its own layout (board first, seats above /
  below, Glowbeam and watchers as small chips); "Change game" works at any time (asks while a game runs; a seated player
  decides, watchers can't); Quiz / Draw lobbies compact.
- Tests: e2e `classics-switch.mjs` (all 20 from → to pairs, Glowbeam moving first, two people), games-sweep, classics
  harness; the owner's hand test.
- Done: #309 (0.9.97.59), Game Studio.

### CI. CI diet (owner's pick "safe + short main", 4 Nov 2026; lane B, first in the queue)
- Why: 478 runs / ≈ 3500 min in four days; docs-only PRs ran the whole suite.
- Done when: a superseded PR run is cancelled; docs-only changes run only a tiny "changes" job whose check still
  reports (so branch protection can require it); e2e without the local connection pacing; Playwright cached; main runs
  only typecheck + unit + build before the deploy and the FULL live e2e after it; the lab / a11y harnesses only when
  `apps/web` or `packages/shared` change. PR ≈ 9 → 5 min, main ≈ 19 → 11.5 min, docs-only ≈ 0.
- Tests: the workflow's own runs on the PR and on main. PR #286.

- Done: PR #286 (0.9.97.39 batch) + #296 (main diffs from the last successful run).
### LIC. Source-available license before going public (owner, 4 Nov 2026; lane B) ✅
- Done: PR #287 (`LICENSE` all rights reserved, `UNLICENSED` package.json, READMEs, CLAUDE.md).

### GH. A GitHub page worth visiting (owner, 4 Nov 2026: "more current, better designed, better descriptions; more
security and promotion now that it is public"; lane A after 15f + R27, Design for the art)
- Why: the repo is public; the README is its front page and still reads like a dev note.
- Done when: README.md + README.tr.md rewritten together (hero with Design's banner, what it is, features with real
  screenshots / a GIF in legal test content, how it works, privacy, security, stack, license line, badges); `.github/`
  issue + PR templates; SECURITY.md fit for a public repo; a 1280 × 640 social preview image for the owner to upload;
  no film / series / piracy names, never "open source"; copy follows the `humanizer` skill.
- Tests: the README looks right on GitHub in light and dark (screenshot), every link answers.
- Owner's steps (Settings, he alone can), state on 4 Nov 2026 (checked through the API where it can read):
  - Done: description + website; Dependabot alerts, security updates (grouped) and malware alerts; private
    vulnerability reporting; CodeQL default setup; ruleset `main` (active on the default branch: no deletion, no force
    push, a PR with 0 approvals, required checks `changes` + `test`, not "up to date"); Actions: approval for all
    external contributors, read-only workflow token; environment `production` limited to `main`; account e-mail
    private + pushes exposing it blocked; GitHub 2FA with recovery codes.
  - Open: secret scanning + push protection (the API still says disabled); social preview upload (not readable here);
    Google accounts 2FA; Cloudflare 2FA skipped for now (he signs in through GitHub); deploy secrets move into
    `production` when a key is renewed (values cannot be read back, the repo secrets keep working until then).
  - Rule for sessions: with the ruleset, every change to `main` goes through a PR whose `changes` + `test` checks
    passed (docs-only PRs pass because skipped jobs report success); nobody pushes to `main`.

- Done: PR #293 (README, templates, SECURITY.md), Design #289 (banner, social preview), #303 (settings record).
### SZ. Slim the room chunk (Planner's technical decision, 4 Nov 2026; lane B)
- Why: the room page's JS is 144.9 / 145 kB gzipped after DL2; the next room feature would cross the budget.
- Done when: the live / stream and camera windows (and other things not needed on first paint) load as lazy chunks;
  ≥ 8 kB under 145; no behaviour change. The budget stays 145 (raise it only if a card is truly blocked, with the
  reason in its PR).
- Tests: size budget; voice / live / cam-fs / phone / phone-speed harnesses stay green.

- Done: PR #301 (0.9.97.52, room JS 145.0 → 136.9 kB).
### BH8. Live fallback.mjs: a room WebSocket closed with 1006 mid-test (lane B, after R4-3)
- Why: DL1's main run failed live e2e `fallback.mjs` "pong after chunked" on both attempts (close 1006 ≈ 24 s after
  open); the runs before and after passed. Flaky tests are fixed, not ignored.
- Done when: the cause is found (log the object's view of the close; check the "never polls" close and Workers Free
  limits) and fixed, or the test made robust for a real, documented reason; three live runs green on the first try.
- Tests: live e2e `fallback.mjs`.

- Done: PR #302 (0.9.97.53, with BH9); live `fallback.mjs` first-try green on .53, .54 and .55.
### SEC4. Security review 4: Cloudflare best practices + public-repo exposure (owner, 4 Nov 2026; Security, read-only)
- Why: the owner asked to review the code and the site with the Cloudflare skill (cloudflare/skills:
  workers-best-practices, durable-objects, wrangler, web-perf) and fix the security side, now that the repo is public.
- Done when: `docs/internal/security-review-4.md` + proposed cards; the Planner routes them to lanes A / B.
- Tests: each fix card carries its own.

- Done: `security-review-4.md` (#291); fixes R4-1/6/7/8 (.47 #294), R4-2/3/5 (.49 #298), R4-9/10 (.50 #299).
### 15e. Home art: the light lands on every screen; a bigger, balanced first screen (owner, 4 Nov 2026; lane A)
- Owner (screenshot of the live 0.9.97.28 home art): "the bright part should cover the tablet screen, the phone screen
  and so on properly, it doesn't look natural now"; "the whole art could look bigger and move closer to the left; the
  home page should be symmetric, well proportioned and clean".
- What we see in the screenshot: Glowbeam's cone hits the laptop's left edge and then shows again as a flat grey
  trapezoid behind the laptop, ending in a hard vertical edge at the far right; the tablet and the phone sit outside
  the light, the phone overlaps the laptop's base, the faces row floats in the middle under the laptop, and there is a
  wide empty band between the text column and the art.
- What:
  1. **One light that lands on the screens.** The cone opens from Glowbeam's lamp and its glow falls on the three
     screens themselves (each screen gets a soft lit sheen / bloom matching the cone's colour, brightest on the nearest
     device); no flat trapezoid behind the devices and no hard cut-off edge; the cone fades out softly past the last
     device.
  2. **A tidy device group.** Laptop, tablet and phone in one composed group with even gaps (no device covering
     another's screen or base, or a small deliberate overlap only at the frames); the sync pill, the chat bubble and
     the faces row placed on the group's grid (e.g. the faces row left-aligned under the laptop, the bubble by the
     phone), not floating.
  3. **Bigger, closer, balanced.** The art about 15 % bigger again and moved left so the gap between the text and the
     art matches the outer margins; text column and art vertically centred on the same line; equal left / right
     margins on 1920×1080 and 1366×768; the sideways tablet the same; upright tablet and phone keep their one-column
     layouts but use the same lit screens.
- Same rules as before: `aria-hidden` art, still with reduced motion, theme costumes, no empty boxes.
- Who: lane A builds it; if the light needs drawing help, ask the Design session for the glow shapes (no option page:
  the owner said what he wants).
- Done when: on the five home sizes the cone visibly lights all three screens with no hard edge or grey slab; no
  device hides another's screen; the art is bigger and the page looks balanced (equal outer margins, centred line);
  EN + TR; phone-speed budget green.
- Tests: home harness (screenshots of the five sizes for the owner; the cone has no hard edge inside the art box; the
  three screens lie inside the lit area; device boxes do not overlap screens; left / right margins within 24 px of
  each other at 1920 and 1366).
- Owner's pick: none needed.

### 15d. Home: bigger devices, the theme picker back at the top right, Glowbeam's themed hat, a black box bug (owner, 4 Nov 2026; lane A)
- Owner (screenshot of the live 15c home art): "the laptop, tablet and phone could be a bit bigger"; "the theme picker
  should come back to the top right, on the home page before a room is opened, and stay in the same place on the other
  pages"; "Glowbeam should have its hat too, now that themes exist: the hat changes with the theme".
- Bug in the same screenshot: a black rectangle with a thin green cross sits over Glowbeam's head at the top left of
  the art (looks like an empty image / video box or a debug shape). Find it and remove it; add a check that no element
  of the art is an empty box.
- What: the three devices about 15–20 % larger in the art box at every home size without crowding the text (phone:
  keep the art on top and the text clear); 🎨 back at the top right of the top bar on the home page and the other
  non-room pages (help, privacy, thanks, extension, connection), opening the same theme picker as the profile menu's
  "Change theme" (it undoes 6g.4 for those pages only; the room keeps it in the profile menu); the home art's Glowbeam
  wears the current theme's costume / hat (`docs/internal/design/themes/` mascots, `theme-art.mjs`), switching with the
  theme.
- Done when: the five home sizes show bigger devices and no stray box; 🎨 sits in the same top-right spot on every
  non-room page; changing the theme changes Glowbeam's hat on the home art; EN + TR; phone-speed budget green.
- Tests: home harness (device sizes, no empty / black box in the art, 🎨 present and in the same spot on home + help,
  the mascot changes with the theme).
- Done: #257 (0.9.97.28), Developer A: devices 17 % bigger, Glowbeam in the theme's costume, 🎨 back, no empty box.

### 15c. Home art: a computer, a tablet and a phone + real avatars (owner, 4 Nov 2026; Design, then lane A)
- Owner (on a screenshot of today's home art): "this screen's design should have the phone and the tablet too, as we
  said", and the faces row under the screen (the three plain colour circles + "3 watching · 2 in voice") should be
  **three random avatars from the Themed avatar page**: "I don't like it with plain colours".
- What: Glowbeam's light falls on **three devices** showing the same moment (a computer / laptop screen, a tablet, a
  phone; one shared picture and progress bar, the "In sync · 30 ms" pill and the chat bubble kept); the faces row uses
  three different drawn avatars picked at random from the Themed page (`AVATAR_PAGES`, `/avatars/<id>.svg`) on each
  page load, two with the green "in voice" ring, the "3 watching · 2 in voice" line kept. Same theme rules as today
  (scene themes, reduced motion = still), `aria-hidden` art.
- Who: the Design session draws the devices into the art (one direction, no option page: the owner already said what he
  wants) and writes build notes in `docs/internal/design/home-15b.md` (a "15c" section); then lane A builds it.
- Done when: the art shows all three devices at every home size (1920×1080, 1366×768, sideways tablet 1180×820,
  upright tablet 820×1180, phone 390×844) without crowding the text or the buttons; three different themed avatars,
  a new pick on reload; EN + TR; phone-speed budget green.
- Tests: home harness (devices present and inside the art box at the five sizes; three distinct avatar ids from the
  Themed page; two voice rings), sweep screenshots of the home page.

## Owner's test round 2 (4 Nov 2026, 0.9.97.22): results and new cards
Passed (owner, alone): Enter opens the message box at once, no strip in YouTube fullscreen, T in fullscreen opens
cinema mode, the YouTube rail slides in beside the player, the new menus, the new avatars. Games / streams: the owner
reports if a drop happens again over time.

**Run order:** lane B: R15 ✅. Lane A: R16 ✅ → R17 ✅ → R18 ✅ → BH5 ✅ → BH6. Lane B: R21 ✅ → BH7 ✅ → R24 ✅ → LIC ✅ → CI ✅ → R26 ✅ → R25 ✅ → DL1 ✅ → DL2 ✅ → R4-2/3/5 ✅. Lane B2 (fresh session): SZ ✅ → BH8 ✅ → BH9 ✅ → DL4 ✅ → DL5 ✅ → CAM1 → MB. Game Studio: Draw & Guess ✅ → chess + backgammon ✅ → DL3a ✅ → DL3b ✅ → BHG ✅ (.57) → CL2 ✅ (.59) → next game (owner's pick). Lane A: 15e ✅ → R22 + R23 ✅ → 15f + R27 ✅ → GH ✅ → R4-1/6/7/8 ✅ → R4-9/10 ✅ → BH10 ✅ (.56) → EXT1 ✅ (.58) → privacy policy H3 + M7 (.60). Security: SEC4 ✅. Design: GH art ✅.

### R15. YouTube fullscreen: messages over the video again, never a side column (owner; lane B)
- Owner (screenshot of YouTube fullscreen with the dark column on the right after writing a message): "messages don't
  need to go there; they can come over the video the old way. YouTube won't say anything, and if it does we'll change
  it. Never open a stupid menu on the side like this."
- What: in YouTube fullscreen on a computer the `#fs-side` column (cards 2a / 6d / R3) never opens. Messages come
  down over the video from the top right, left of the rail, like every other player (`ui/toasts.ts`); notes (waiting,
  countdown, game invite) sit on the video as for video files; cameras float over the video in their one window as in
  other fullscreens. This overrides the owner's earlier pick D (card 2a) for fullscreen only; Shorts (YouTube's own
  bar, nothing of ours on the player) and the windowed room view stay as they are.
- Note for the YouTube API audit (ROADMAP §4): our toasts over the player in fullscreen are the owner's call; if
  Google's review objects, we change it then.
- Done when: writing / receiving a message, a note or a camera in YouTube fullscreen never narrows the player; the
  messages show over the video and never cover YouTube's own bottom bar.
- Tests: `yt-room` / `yt-fs-side` harness updated (the player keeps its full width with a message, a note and a camera;
  the toast sits inside the video, above its bottom bar).
- Done: #251 (0.9.97.26), Developer B: no side column in YouTube fullscreen; messages over the video left of the rail.

### R16. Fix: a private message to someone in the same browser says "they aren't in the room" (owner's bug; lane A)
- Owner: in the same Chrome he joined as "alperen" and "alperen 2" (two people, as designed: a different name is a
  different person), then sent a private message to the other one and got `private_gone`.
- Cause (Planner's reading): `sendPrivate` compares `keyOf` (the browser key), so another person in the same browser
  counts as "myself". It must compare the person (`Member.pk` / `personOf`: browser + name), and deliver to that
  person's connections only, never to the other names of the same browser.
- Done when: a DM between two names of one browser reaches the other name only; a DM to my own name is still refused.
- Tests: e2e `private.mjs` gets the same-browser case (fails on 0.9.97.22).
- Done: #249 (0.9.97.24), Developer A: the person key is browser + name.

### R17. Fix: two tabs in the same room stop seeing each other after a while (owner's bug, "a big problem"; lane A)
- Owner: two tabs (A and B) of the same Chrome in one room (different names); after a while neither shows the other.
- Look at: same-browser connections replacing each other (`hello.prev` / `swm:prev:<room>` handover, `memberIds`
  giving an id back, `4005 replaced` for the same `cid`), ghost pruning (`pruneStale`, background-tab timers), the
  people list's "one person's two tabs count once" (`personOf` with different names), and the HTTP fallback.
- Done when: the root cause is found and fixed; two tabs with different names stay two people for 30 min including a
  backgrounded tab, a reload of one tab and a deploy (object restart).
- Tests: an e2e that reproduces it (fails before the fix), plus a long-running harness check with one hidden tab.
- Done: #249 (0.9.97.24), Developer A: each tab keeps its own name in sessionStorage; the 30-minute hidden-tab run is the owner's hand test.

### R18. Fix: nothing of the room before I'm let in (owner's bug + rule: "the order of things is very important"; lane A)
- Owner: with "Ask before letting people in" on, he joined from another browser; while he waited at the door the
  first-time tips (and other first-time things) appeared on the locked screen. They must come only after he is in.
- What: everything that belongs to being in the room waits for the first `welcome`: first-time tips
  (`room.ts` calls `showFirstTips()` at start, before any welcome), the invite window, the intro (R7 already waits),
  sounds, toasts, the extension update bubble, the language ask, the "continue" record (`lastRoom`) and anything
  else that runs at start. The door screen shows only the door. The same for a refused / kicked / full room.
- Done when: a knocker sees nothing but the door card until let in; after "Let in" the normal first-time path runs in
  its usual order (intro → tips; invite window only when alone).
- Tests: knock harness checks that no tip, invite window, toast or sound fires while waiting, and the tips come after.
- Done: #249 (0.9.97.24), Developer A: tips, `lastRoom` and the extension bubble wait for the first welcome.

### BH5. Bug hunt: the order of things on every path (owner's request; lane A, after R18)
- Owner: "pay attention to this in general and do a detailed logic-order test to find new bugs like this."
- What: list every path into and out of a room (first visit, invite link, `#back` from the film page, reload, a new
  tab, the door (wait / let in / refused), kicked, banned, full room, wrong protocol, connection lost / HTTP fallback,
  a TV, the film page shell, a phone, Shorts view, a game open on arrival, film time set) and, for each, what may show
  and in which order (join card, intro, tips, invite window, toasts, sounds, dialogs, notes, voice prompts, the
  extension cards). Write the table to `docs/internal/order-of-things.md`, then check each row in a harness and fix
  what comes too early, twice or never. Small PRs, a failing test first for each fix.
- Done when: the table exists, every row has a check, every wrong order found is fixed or listed for the owner.
- Done: #252 (0.9.97.25), Developer A: `order-of-things.md`, harness `order`, three fixes (refused-at-the-door card, no Continue after a kick, invite + tips after the intro).

### DL. 🐞 Sidelit Test Lab: a powerful debug mode that grows with the product (owner, 4 Nov 2026; lane B leads, Game Studio + lane A add their parts)
- Owner: "a very detailed debug mode, for now and the future: test everything in the games, the video things, whatever
  you think may clash; strong, detailed, and it changes as new features and ideas come. The goal is to find bugs fast
  and raise the speed and number of tests. BE VERY CAREFUL THAT THE DEBUG MODE ITSELF IS NOT BUGGY."
- Owner's picks (4 Nov 2026, in the Planner's chat): **a right-hand drawer + a command box**; **anyone with the hidden
  switch** (`?debug=1`, as today) for now, but **lock it with a code before the app / store release** (ROADMAP §7);
  **fake friends on the live site, at most 5**; **order: status + fake friends + log first**.
- Builds on the hidden test panel of card 12 (`debug-lab.ts`, lazy `ui/debug-panel.ts`, `?debug=1` / `?debug=0`).
- **Look:** a drawer on the right of the room (🐞 or Ctrl+Shift+D; it never covers the video's controls; on a phone a
  bottom sheet) with tabs 📊 Status · 👥 Fake friends · 🎬 Video & network · 🎮 Games · 🧪 Scenarios · 🖥 Screen · 📜 Log,
  plus a command box (Ctrl+K: type "add 3 friends", "bloom now", Enter) listing every command with its short help.
  A "🐞 This is a bug" button bundles the last 2 minutes (state, log, versions, errors) into one text to copy.
- **Rules that keep it safe and bug-free (all steps):**
  - Off = not loaded at all (lazy chunk, outside the room's size budget); a test proves nothing changes with it off.
  - No new power on the live server: fake friends are ordinary clients (normal rate limits, ≤ 5, a 🤖 in their name,
    only in the room the lab opened them in, all leave when the lab closes or the tab goes); anything that needs server
    help (skip a quiz question, set a dama position on the table) works only against `wrangler dev` / a test server.
  - No monkey-patching: features expose small named hooks (`debugHooks.register('snackBar', {...})`); the lab only
    calls those; a missing hook shows "not available here".
  - Every command: a name, a one-line help, where it works, and an undo where it changes something; every run is
    wrapped so a failing command writes a red line in the log and never breaks the room.
  - Game cheats run on a sandbox save (a snapshot of the real `localStorage` save first; "Restore my real saves").
  - The log never shows cids, IP hashes or tokens; the bug bundle shows exactly what it contains before copying.
  - Every lab tool has its own harness check in CI; the lab's own harness also runs with the lab off.
- **Steps (one PR each, in this order):**
  1. **DL1 (lane B):** drawer + command box + 📊 Status (versions, transport, clock offset, live sync-drift graph, voice
     / stream peer states, recent errors) + 📜 Log (in / out room messages, filtered, redacted) + "🐞 This is a bug".
  2. **DL2 (lane B):** 👥 Fake friends: add 1–5 (name + random avatar), each can write, react, play / pause / seek,
     stall ("not ready"), leave and come back, knock at the door, take the host role; a "chatty" mode at a set pace.
  3. **DL3 (Game Studio):** 🎮 Games: open any game at once; Snack Bar (coins, customers, receipt, badges, place),
     Window Garden (grow / bloom now, hybrid seed, night / rain, visitors), Five Frames (show the answer, set the day),
     Classics (a dama position, bot level, force a win / draw on the local test server), Quiz / Draw & Guess (skip,
     end, pick the word: test server only), tip jar fill; time ×10 for the side games; sandbox saves.
  4. **DL4 (lane B):** 🎬 Video & network: drop my connection, force the HTTP fallback, "the server restarted"
     (reconnect with the same id), drift +3 s, stall for N s, slow network, ads on the film page harness; 🖥 Screen
     (lane A): theme / language / reduced-motion switcher, phone / tablet size windows, "first-time visitor", outline
     the islands / hole / hidden boxes.
  5. **DL5 (lane B):** 🧪 Scenarios: one-click scripted checks with ✓ / ✗ per step (room entry order, knock, fullscreen
     messages, Enter after a click, private message, two names in one browser …), runnable with the fake friends.
- **Rule from DL1 on (for every new card):** "Done when" includes its lab hook or scenario, so the lab grows with each
  feature (Developers / Game Studio add it in the same PR).
- Done when (whole card): the owner can test every two-person flow alone with fake friends, reach every game state in
  a few clicks, cause each network / video accident on purpose, and copy one bug text; all lab harnesses green; with
  the lab off the room's size and behaviour are unchanged.
- Owner's pick: recorded above.

- Done: DL1 #284 (.44), DL2 #285 (.45), DL3a #295 (.48), DL3b #300 (.51), DL4 #304 (.54), DL5 #305 (.55).
### R25. Fullscreen messages lower than the message box (owner, 4 Nov 2026; lane B)
- Owner (screenshot of R21 live, a YouTube video in fullscreen: the message "Alperen2 sELAN" sits right beside the
  rail's 💬, at the same height as the message box that 💬 opens): "put it not right next to where you write a message
  but further down, so the sent messages never block me while I write".
- What: in fullscreen and with the side panel hidden, incoming messages start below the rail's message window (a
  band that begins where the open message box ends, about 45–55 % down the video), stacking downwards and still never
  over the player's bottom bar; with the message box open no message overlaps it, ever. Size and timing stay as R21.
- Done when: at 1366×768 and 1920×1080 (YouTube, video file, film page) a message never overlaps the open message box
  or its button, and never the bottom bar.
- Tests: `yt-fs-side` (box vs. message rectangles with the box open), embed harness.
- Owner's pick: none needed.

### R26. Enter opens the message box after a click on the YouTube player (owner, 4 Nov 2026; lane B, important)
- Owner: "when I click on the YouTube player and then press Enter, the side menu's chat doesn't react; the shortcut
  doesn't work; if I click the side menu first and then press Enter it works. This is important; test it in the
  extension too."
- Why: a click on the YouTube frame moves the keyboard focus into YouTube's iframe, so our page never hears the key.
- What: after a click on the player (YouTube, Vimeo, TikTok frames; on the film page the film's own frame), the room's
  shortcuts work again at once: Enter opens the message box, the emoji keys, P, M, T … (e.g. take the focus back to
  our page right after the frame got it, `window` blur → refocus, without breaking YouTube's own clicks, seek bar,
  settings menu or captions; on the film page the extension already forwards keys, check it really does after a click
  in the film). YouTube's own keyboard shortcuts may be lost; ours win.
- Done when: click the YouTube video → Enter → the message box has the cursor, in the window and in fullscreen; the
  same on a video file, Vimeo and on a film page with the extension; YouTube's play / pause by click, seek bar and
  settings still work.
- Tests: yt-room / yt-fs-side (click in the frame, then Enter), embed harness (click in the film, then Enter).
- Owner's pick: none needed.

### 15f. Home art: further left, pictures fill the screens (owner, 4 Nov 2026; lane A)
- Owner (screenshot of the live 15e art, the empty space left of Glowbeam circled, and red lines along the top and
  left inside each screen): "the Sidelit logo + all the computer, tablet and phone art should slide to the left"; "in
  the places I marked the orange picture should reach too; it looks odd now, like a shadowed layer between the frame
  and the screen's colour".
- What: the whole art (Glowbeam + devices + faces + bubble) moves left so the empty band left of Glowbeam goes away
  (keep the text column clear and the page balanced); each screen's picture fills its screen up to the bezel: no dark
  inner band / inset shadow between the frame and the orange picture (the sheen stays, on top of the picture).
- Done when: at the five home sizes the art starts close to the text column with no empty band; the orange picture
  touches the bezel on every side of all three screens; the 15e checks stay green.
- Tests: home harness (art's left edge vs. the text column, picture rect = screen rect).
- Owner's pick: none needed.

### R27. Avatar picker without tabs: one mixed list (owner, 4 Nov 2026; lane A)
- Owner: "remove the things in the top menu; it should be plain, without categories, all avatars mixed together; no
  categories needed for now".
- What: the avatar dialog (site and extension) shows one grid of every avatar (themed + genres + armadillo), mixed
  (a fixed shuffled order, not random per open, so a person finds theirs again), no tab row; the grid scrolls only if it
  must (the owner's rule: lists that grow may scroll). Random picks for new people stay from the themed set unless
  that is simpler to change; say which in the PR.
- Done when: no tabs in the picker on computer and phone; every avatar is in the one list exactly once; picking still
  needs "OK" / double-click.
- Tests: unit (every drawn avatar listed once), avatar harness / screenshot.
- Owner's pick: none needed.

### R24. Remove the hidden test board page from the site (owner, 4 Nov 2026; lane B)
- Owner: "testing on the site turned out silly: every board update waits for a deploy; delete that page, the Planner
  goes back to the Artifact".
- What: delete `apps/web/public/o-…/` (the whole folder), its `_headers` lines, the `owner-board` harness and any CI /
  CLAUDE.md mention (the 0.9.97.29 note becomes "removed in …"). Nothing else changes.
- Done when: the address answers 404 (or the home page fallback) after the deploy; CI green.
- Tests: CI; a quick fetch of the old address after the deploy.
- Owner's pick: none needed.

### R22. Remove the "Opera Night" theme (owner, 4 Nov 2026; lane A)
- Owner (in A's chat): remove the Opera Night theme completely.
- What: the theme leaves every picker, the theme art and the code; a saved Opera Night becomes Gece once, like a
  removed avatar.
- Done when: no Opera Night anywhere (pickers, previews, files); a browser that had it saved opens in Gece.
- Tests: theme-previews harness, a unit / harness check for the saved-theme swap.
- Owner's pick: none needed.

### R23. Stream controls fit beside the faces in the Together card (owner, 4 Nov 2026; lane A)
- Owner (in A's chat): while a stream is on, the Together card's stream controls (stop, quality…) push the chat far
  down; put them into the empty top-right area of the card next to the faces. Before a stream starts nothing changes.
- Done when: with a stream on at 1366×768 and 1920×1080 the chat panel keeps (almost) the same height as without one;
  the controls are all reachable; phones keep their own layout.
- Tests: `voice/live.mjs` (layout check), room harness screenshot.
- Owner's pick: none needed.

### BH7. A name changed on the main site does not reach the film page (lane B, after R21)
- Found by B while building R21: the embed harness check "a name changed on the main site also applies on the film
  page" fails on main too (the film page still shows the old name: "Sam" instead of "Riley"). Not related to R21.
- What: find why the overlay site on the film page does not pick up the new name (suspects: the shared settings sync
  `site:name`, and the per-room / per-tab `me:<room>` copies since R17 being read before the synced default) and fix
  it so that a rename in the room on the main site shows on the film page for everyone, for that room only (rooms stay
  independent, 0.9.88).
- Done when: the embed harness check passes again; same-browser and tab-name harnesses stay green.
- Tests: embed harness (the existing check), `same-browser`.
- Owner's pick: none needed.

### R21. Chat messages over a fullscreen video: bigger text, lower on the right side (owner, 4 Nov 2026; lane B)
- Owner (screenshot, a video in fullscreen with a message "Alperen selam basılsın ya" in the very top right corner):
  "the text should be bigger, and it should come out from a clearly visible place on the right side of the screen,
  not the very top right".
- What: in fullscreen (YouTube, video files and the film page) a chat message over the video uses bigger text (about
  1.5× today's toast: name + text ≥ 20 px on 1920×1080, scaling with the screen, ≥ 16 px on a 1366×768 laptop) on a
  slightly larger, readable card; it appears on the right side, vertically around the upper-middle of the video (about
  25–40 % down from the top), left of the rail, not in the corner; newer messages stack below or above it without
  covering the player's own bottom bar; same fade timing. Window mode with the side panel hidden follows the same
  place. Phones keep their own layouts.
- Done when: at 1920×1080 and 1366×768, in YouTube fullscreen and in video-file fullscreen, a message shows at the
  new place with the bigger text, never in the top 15 % or over the bottom bar, and never under the rail.
- Tests: `yt-fs-side` / `yt-room` (toast box position and font size at both sizes), the embed harness for the film page.
- Owner's pick: none needed.

### R20. Redraw two sea-cartoon parody avatars (owner, 4 Nov 2026; Design, then lane A)
- Owner (screenshot of the series parody page), first "remove these completely, they aren't nice", then changed his
  mind: **keep them; redraw the sponge** ("change only the sponge, the others are okay") **and the squid** ("change it
  too, it's very creepy now"). The pink starfish stays as it is.
- What: Design redraws `sponge` and `squid` in `docs/internal/design/avatars-2/full/` (same ids, same style rules as
  R14: our flat style, a hint of the character, friendly faces, no logos or exact costumes; the squid must not look
  creepy: softer eyes, a kinder mouth, warmer colour). Then lane A runs `scripts/avatars.mjs` so the site and the
  extension get the new files (no id change, nothing to migrate).
- Done when: the owner OKs the two new faces on Design's preview; they are live in the picker.
- Tests: the avatar sweep screenshot of the series page.
- Owner's pick (4 Nov 2026, Design's page https://claude.ai/artifact/6GRmQNs9ntXHJr6cQ6bs9s, round 2): **Sponge C** (waving, both hands up) · **Squid D** (bored, lids half down, soft blue). Design ships the files in #250, lane A copies them.
- **Changed again (4 Nov 2026):** Developer A flagged that Sponge C and Squid D read as the exact original characters at avatar size (store impersonation / copyright risk). Owner: "if they look that close and there will be copyright trouble, remove them completely." So R20 = **remove** `sponge`, `squid` and `starfish` (same show, same risk; Planner's call for the set), with the one-time themed replacement for saved ones; A also sweeps the other parody avatars for the same risk and lists any for softening.

### BH6. Small bug batch: saved-room "yours" mark + the untested order paths (lane A, after BH5)
- From BH4 (STATUS idea 11): after "Make host" (or after acting as host while the host was away) the old host's saved-
  room row stays marked as theirs and its ✕ shows the "removing also unsaves" warning; clear `mine` when `members`
  names another host, without flicker before the members arrive.
- From BH5 (`order-of-things.md`): the two paths without a test: the `version` error (an old client sees only the
  "refresh the page" screen: no tips, intro or invite) and the TV guards (a harness check if cheap, else a note why).
- Done when: each fix has a test that failed first; the order doc lists a test for every path.

### R19. Same browser, same name and avatar = one person (Planner's decision, owner's question)
- Owner: in the same Chrome he opened the room twice with the same name and avatar and saw one person.
- Decision (Planner): this is on purpose and stays. A browser with the same name is the same person: their room tab
  and their film-page tab, or two tabs they opened by mistake, must count once (people count, host rights, voice, the
  person menu). R11 fixed the real bug: two *different browsers* with the same name and avatar are two people. To test
  as two people alone, use another browser, a private window, or a different name in the same browser (R16 / R17 make
  that case work fully).
- No code. If the owner disagrees, this becomes a card.

## Owner's test round 1 (3 Nov 2026, 0.9.97.5): results and new cards

The owner tested the solo list (home, join, empty room, YouTube, film page, popup). Passed: the home page, the continue
line, the footer links, English first + remembered TR, the intro, the 🔒 Privacy link, friendly room names, the invite
window + QR, the empty room's rail, Share, ⋯ More windows, `?`, 🔍 + YouTube attribution, paste / drop a link, the
rail at the edge (window + fullscreen), YouTube captions / quality, keyboard Tab + dialog focus, the extension page's
two lines, the popup's logo, film-page fullscreen emojis / messages. Both repo secrets are added (live in 0.9.97.5; the owner still tries the
feedback form and the usage command). Not yet tried: games, move to another device, phone-only, together tests. The Developer
who takes a card below also ticks the matching hand tests in `STATUS.md`.

**Owner's open items from this round (try later, he asked to note them):** the YouTube usage command answered 403
(the value he typed is likely not the stored `USAGE_TOKEN`; he will make a new one once, save it, update the secret,
and try after the next deploy). The feedback form works (an issue came in). Dependabot #216 / #217: the owner asked the
Planner to merge them once main is green.

**Run order (rebalanced 4 Nov 2026, updated 03:30 UTC):** lane B: R1 ✅ → R2 ✅ → R3 ✅ → R4 ✅ → R5 ✅ → R6 ✅ → R8 ✅ →
BH2 ✅ (#239 stream after reload, #240 rail slide, #241 Five Frames streak; 0.9.97.17 / .18 / .20). Lane A: R3-6 ✅ →
R3-8 ✅ → R11 ✅ → R12 ✅ → R14 ✅ → R13 ✅ → BH1 ✅ → R7 ✅ → R9 ✅ → R10 ✅ → BH3 ✅ (#242, .19) → C1 ✅ (#243, .21) →
BH4 ✅ (#244, .22: lane A code sweep, one bug). Design: R14 ✅. Both lanes are empty until the owner's next round.
Main's runs cancel each other: never merge into main while another deploy runs; whoever merges second takes the next
free version number.

### BH2. Bug hunt: lane B's harness pass + feature sweep (lane B, after R8)
- Why: before the council review and 1.0, every harness must be green on main and lane B's features read against their
  cards for edge cases.
- Done when: sweep (100 screens), phone, tablet, a11y, yt-room, cinema, embed (headful), voice, live, games-gallery,
  side-games-polish, room-more and invite all pass on main; each regression is root-caused and fixed (no skips); the
  side games, stream resume, rail, film-page edge and games hall are swept for edge cases; the ~200 ms rail-before-the-
  player item (low). Findings that change owner-picked behaviour go to "Proposed".
- Tests: the harnesses themselves, new regression checks per fix.

### BH3. Consistency + server-side bug hunt (lane A, after R7 / R9 / R10)
- Why: ROADMAP §5 "Consistency": the same numbers in code, privacy policy, help page, UI and store texts; the new
  server paths (knock, private messages, person key, stream / game resume, fallback pacing) need edge-case cover.
- Done when: every user-readable limit and retention matches the code (EN + TR policy and help, UI, `web-store.md`); the
  help harness also checks the privacy policy's numbers; edge cases (reconnect during a knock, a private message to
  someone who left, host handover while people knock, TV + knock…) each have a test and a fix if broken; old Turkish
  names in English-first places are listed (not renamed yet).
- Tests: help harness, new e2e checks.

### BH1. Bug hunt: stale voice-harness checks + one retry warning (lane A)
- Why: `scripts/harness/voice/run.mjs` has two checks that fail on main too (the sine-wav energy check and the pre-6g
  "free tiles" check); `handover.mjs` once passed only on its retry in live e2e.
- Done when: each has a written root cause and a fix in the test or the code (no skips); the voice harness passes;
  handover passes on the first attempt three deploys in a row.
- Tests: the voice harness, live e2e.

### R1. Fix: opening a game throws people out of the room / the stream (owner's bug, urgent; lane B)
- Why: owner: pressing a game can throw you out of the site and out of a running stream; back in, the game opens only
  on the second try. Friends also saw someone "randomly gone, or thrown out and straight back" while streaming:
  probably the same root (a room connection closed and reopened). Check 0.9.96.24's "close a connection without
  hello after 15 s" and 0.9.96.25's "one hello per game object" first.
- Done when: opening, joining and closing each game (Together + On the side) with two people, one streaming and both
  in voice, never drops a room connection, the stream or voice; the game opens on the first press. The root cause is
  written on the card.
- Tests: e2e (a game opened while another member streams: no close event on any room socket; `trace.mjs` logs
  closes), harness for the first-press open, owner's hand test with a friend.
- Done: 0.9.97.8 (https://github.com/alperenakturk/screen-with-me/pull/225). **Root cause:** opening a game never closed a room connection (two people, voice + a
  stream, all five room games, locally: no close). What closed them was the deploys: each one restarts the room's
  object and closes every room connection (the owner tested while ~10 versions went live). Voice came back with the
  same member id (0.9.91.16), but the page ended the stream and the watching on every welcome ("randomly gone, or
  thrown out and straight back"), and a game pressed while the connection was down was lost (`send` dropped it), so it
  opened only on the second press. Now the stream and the watching resume (`LiveP2p.resume`, grace for a missing
  member), and a table asked for meanwhile goes out after the welcome. Not the 15 s no-hello rule (the room's hello
  goes out on open) nor the one-hello rule (game pages send one hello per socket).

### R2. Fix: Enter opens the chat at once (owner's bug, important; lane B)
- Why: owner: in the room, the first Enter opens an empty side panel, only the second opens the message box.
- Done when: one Enter puts the cursor in the message box wherever the chat lives (side panel, side panel hidden,
  fullscreen, cinema mode, Shorts); never an empty panel.
- Tests: harness (one key press → `document.activeElement` is the message box in each view).
- Done: 0.9.97.11 (https://github.com/alperenakturk/screen-with-me/pull/231). Two causes: in cinema mode the side panel is off screen, and Enter focused its hidden chat
  box (nothing happened); in fullscreen and cinema the rail's message window opened while the resting rail was still
  `visibility: hidden`, so its box could not take the focus (an empty window, the second Enter put the cursor in). Now
  Enter opens the rail's message window where the panel is not on screen (`fullscreen.openChat()`), and that window
  focuses its box again a frame / 120 ms later. Harness `scripts/harness/enter-chat/run.cjs` (8 checks; 2 fail on
  0.9.97.8). Shorts keep their own message box (unchanged).

### R3. Fix: YouTube fullscreen shows a big black strip on the right (owner's bug; lane B)
- Why: a friend's YouTube fullscreen had a wide black strip from the side column (screenshot in the Planner's
  session; the owner also still sees a dark strip with nothing going on). 0.9.93.20 / card 6d meant the column opens
  only for a note, cameras or a message.
- Done when: in YouTube fullscreen the player fills the width beside the resting rail unless the side column really
  shows something; the column never stays open empty (also after a camera / message / note went away, a stream ended,
  or the friend's window size changed).
- Tests: `yt-room` harness: fullscreen with nothing, after a message (8 s), after cameras off; screenshot check of the
  right edge.
- Done: 0.9.97.12 (PR below). Cause: the column opened for the camera box whenever it was on screen, also when the
  person had dragged the cameras onto the player (a place they chose: the cameras stayed there and the column beside
  stayed open and empty, a black strip) and when the box held only cameras hidden "for me". Now only camera tiles that
  show count, and once the column had time to place them (700 ms) cameras sitting outside it don't hold it open (until
  the cameras or their places change); the camera box's tiles are watched too. Harness
  `scripts/harness/yt-fs-side/run.cjs` (6 checks; the dragged-camera one fails on 0.9.97.9).

### R4. Fix: T (cinema mode) works in fullscreen too (owner; lane B)
- Why: owner: in fullscreen T switches cinema mode on behind the fullscreen, so nothing visible happens.
- Done when: T in fullscreen leaves fullscreen and opens cinema mode; T / Esc in cinema mode leave it as before.
- Tests: cinema harness.
- Done: 0.9.97.12 (PR below). The T key (and the rail's ⋯ → Cinema mode) did nothing visible in fullscreen: the key
  handler skipped fullscreen, the menu turned cinema on behind it. Now turning cinema on from fullscreen leaves
  fullscreen first, and T in fullscreen always means "cinema mode". Cinema harness: a new check (fails on 0.9.97.11).

### R5. Film page: the rail's edge a little wider (owner; lane B)
- Why: owner: on the film page out of fullscreen the mouse has to go very far right to open the rail.
- Done when: the rail opens when the mouse reaches about the last 40 px of the film (Developer picks the number; still
  no jump when the mouse only passes); fullscreen unchanged.
- Tests: embed harness under `xvfb-run`.
- Done: 0.9.97.13 (PR below). The overlay only hears the thin 14 px gutter beside the film (the film's own frames get the
  mouse inside it), so the extension's film frame now tells the site when the mouse enters / leaves the last 40 px of
  the synced video (`FILM_EDGE`, `{type:'activity', edge}`, sent at once on the change, not throttled); the site treats
  it like its own edge strip (`fullscreen.poke(edge)` → `setNear`, still after OPEN_MS 140 ms, so a mouse passing by
  doesn't make the film jump). Fullscreen unchanged (the same signal there). Older extensions send no `edge`: the
  gutter as before. Embed harness (headful, `xvfb-run`): a new check, fails on 0.9.97.12.

### R6. Invite window: "show this when I'm alone" moves to Settings (owner; lane B)
- Why: owner: the invite window should always open by itself; the tick box does not belong in it. Whoever wants it
  off finds it in Settings.
- Done when: no tick box in the invite window; ⚙️ My screen has "Open the invite window when I'm alone in a room"
  (default on, the same `opt:autoInvite`).
- Tests: invite harness.
- Done: 0.9.97.13 (PR below). The tick box left the invite window; ⚙️ My screen has "Open the invite window when I'm alone
  in a room" (`#opt-autoinvite`, the same `opt:autoInvite`, on by default). Invite harness updated.

### R7. The intro for invited people too (owner; lane B)
- Why: owner: people who open an invite link should also see the Sidelit intro (light burst + Glowbeam).
- Done when: the intro plays once for everyone who enters a room from its link (first entry in that tab), not only for
  the one who created it; still not on a reload, in the shell or on a TV; reduced motion as before.
- Tests: intro harness (a fresh browser opening `/r/<id>` sees it).
- Done (0.9.97.16, built by lane B, shipped by lane A): the intro played only when the join step was not skipped, and
  from the start of the room page, so since R12 someone waiting at the door ran it out behind the waiting card, and a
  first entry through `#back` (the extension's "open the room") never got it. Now `startRoom` works out `introDue`
  (not a TV, not the shell, `in:<room>` not yet set in this tab) and plays it on the first `welcome`. Intro harness: an
  invited fresh browser sees it, a reload doesn't, a `#back` first entry does once, a knocker sees it after being let in.

### R8. Faster games tutorial and theme previews (owner; lane B)
- Why: owner: the "How to play" cards appear late, and the theme picker's previews load slowly.
- Done when: the how-to-play cards show with the game window (preload the chunk / art when the games window opens);
  the theme previews appear at once when the theme window opens (small preview images or preload on hover / open).
  The room page's JS / CSS budgets still pass.
- Tests: harness timing (cards visible ≤ 150 ms after the game opens; previews painted when the window opens).
- Done: https://github.com/alperenakturk/screen-with-me/pull/237 (0.9.97.15): the games hall imports the three side games' chunks when it opens (art and
  cards are inlined in them); the profile menu / "Change theme" / 🎨 fetch every offered theme's preview pictures.

### R9. One place for each thing: ⋯ More and the profile menu (owner: "you choose"; lane B)
- Why: owner: Feedback, Help, Privacy, Recap show in both menus; rarely used things can live in Settings.
- Planner's pick (the owner left it to us): **⋯ More = the room** (Film time (host), Save the room, Room rules, Today's
  recap, Sync test, Keyboard shortcuts). **Profile = me** (name, avatar, theme, language, Move to another device, then
  one small line: Help · Feedback · Privacy). "⟳ Reconnect" leaves the profile menu (the room-name dot and the "can't
  reach the room" card already reconnect). Nothing shows twice on a computer. On a phone ⋯ keeps its own one list
  (it is the only menu there), but without doubles. The 🔒 Privacy link stays reachable from the join card and the
  profile (L9).
- Done when: as above; Help / room-more / phone harnesses updated.
- Tests: room-more harness, phone harness.
- Done (0.9.97.16): ⋯ More = Film time (host), Save the room, Today's recap, Keyboard shortcuts (computer), Sync test,
  Room rules (`roomMoreItems`; Feedback / Help / Privacy left it). The profile menu = language, 📲 Move, name, avatar,
  theme, saved recaps, and one small line Help · Feedback · Privacy (`.profile-links`, ids kept). "⟳ Reconnect" is gone
  (the room-name dot and the "can't reach the room" card reconnect); its "Today's recap" button and ⌨️ stay in the
  page hidden for ⋯ More to press. The phone's ⋯ lost its "Language" tile (⋯ → Profile has English / Türkçe), so each
  tile shows once. Harnesses: room-more (the ⋯ list, the profile's line, nothing in both), phone (one list, ⋯ → Profile
  has language + privacy), feedback and help (opened from the profile line).

### R10. Room games: the window title is not cut in a narrow window (lane B, small)
- Why: B noticed "Tic-tac-… · started by Alex" in a narrow free window (outside GP's scope).
- Done when: the game's name always shows in full; "started by …" shortens or goes first.
- Tests: games harness at the smallest free-window size.
- Done (0.9.97.16): the head was one line, "name · started by …" as one cut string beside six buttons, so the name went
  first ("Tic-tac-to…" even at the default 400 px). Now the name and "· started by …" are two parts (the name never
  shrinks, the rest is cut first, the tooltip has it all), and a table's window under 460 px wraps its head: the title
  on its own row, the buttons on the next (the side games keep their one-row head, card GP). Checked at the free
  window's real sizes (400 / 280 / 180 px); games-gallery harness: a narrow window keeps the name whole and inside.

### R11. Fix: two people with the same name and avatar count as one (owner's bug; lane A)
- Why: owner: joining his own room from a second browser with the same name and avatar showed one person. Two people
  may share a name and a picture.
- Done when: people are told apart by their browser id (`cid`, never sent to clients; the server can send each member
  an opaque per-room person key), not by name + avatar: the people count, Together faces, People list, camera tiles,
  join sounds, "+N", per-person volume and the solo games' "others" all count two people; the same person's two tabs
  (same cid) still count once. Stored per-person settings keyed by name + avatar keep working (fall back to them).
- Tests: e2e (two cids, same name + avatar → count 2; one cid, two tabs → 1), unit for the person key.
- Done (0.9.97.7): the server gives every member `pk`, an opaque per-room person key (the first 8 bytes of SHA-256 of a
  random per-room salt, storage `personSalt`, and the browser key; the same for one browser's tabs and its paired TV,
  different in another room, never the cid). Shared `personOf(m)` (pk, else name + avatar as before) and `personKey`
  (the join sounds' `JoinFilter`) group people: the room title's count, the Together faces, the camera tiles' "one per
  person" and "my other tab", the games hub's "who is at this table", the solo games' others, the TV faces and the
  debug panel. What is stored per person (volume, hidden / pinned cameras, tile places) stays keyed by name + avatar.
  The People list shows connections as before. Tests: e2e `people.mjs` (two browsers, same name + avatar → two keys;
  one browser's two tabs → one; no cid on the wire; another room → another key), unit `personOf`, `JoinFilter`.

### R12. "Ask before letting people in" (owner's idea; Planner: yes; lane A)
- Why: owner asked for room security options. A room link can leak (a screenshot, a group chat); a knock really helps.
  A room password does not add much (it travels with the link through the same chat, and adds friction), so no
  password.
- Done when: a host switch "Ask before letting people in" (default off) in the invite window and in Room rules. When
  on, a newcomer (a browser id not seen in this room before) waits on the join card ("Waiting for the host to let you
  in…") and the host gets a card with name + avatar: Let in / Refuse. Refused = the same as a kick (ban by cid). People
  already in, the host's own tabs and reconnects within 24 h pass straight in. No host connected → the newcomer waits
  (with a note), never let in by default. Server-side check (nothing joins before the host's yes); limits so a flood of
  knocks cannot spam the host.
- Tests: e2e (knock → let in / refuse / host away), harness for the cards, owner's hand test with a friend.
- Done (0.9.97.9): `settings.knock` (host; Room rules `#opt-knock` and the invite window's `#invite-door`). The server
  decides in `join()` before anyone gets a name or a seat (`mustKnock`): a browser id not in `admitted` (24 h after it
  was last in, ≤ 500, storage) waits as a knocker (no `welcome`, no member); turning the switch on admits everyone
  present. The host's tabs get `{t:'knocks', list}` (name + avatar, cleaned) and answer `{t:'knock-answer', id,
  allow}`: yes → admitted + joined, no → banned like a kick (4003). Knockers get `{t:'knock-wait', hostHere}`; nobody
  is let in without the host; ≤ 8 at the door and ≤ 2 per IP hash (`knock_busy`, 4010), each waits ≤ 10 min (4011).
  Tests: e2e `knock.mjs` (12), harness `scripts/harness/knock/run.cjs` (6).

### R13. Private messages in the chat (owner's idea; lane A, after R12)
- Why: owner: sometimes you want to tell one friend something without the whole room.
- Done when: in the chat (and the person menu) "Message privately" sends `{t:'chat', to}` only to that person's
  connections and back to me; it shows in both chats marked "🔒 Private · to Alex" / "from Alex"; never in the room's
  stored 50-message history, never to other members, the host or a TV; same limits and `cleanText` as chat. Phone +
  computer.
- Tests: e2e (a third member never receives it, not in the history after a reload), harness.
- Done (0.9.97.14): `{t:'chat', text, to}` (text only). The server sends it to the recipient's connections (not their
  TV) and the sender's, never into the history or to anyone else, `private_gone` for myself / someone gone. In the chat a
  press on someone's name, on a private bubble's label or "🔒 Message privately" in the person menu writes to them only
  (bar "🔒 Only Alex will see this", ✕ / Esc back); bubbles say "🔒 Private · to / from Alex". Tests: e2e `private.mjs`
  (9), harness `scripts/harness/private/run.cjs` (13, computer + iPhone).

### R14. Better parody avatars + two new anime characters (owner; Design, then a Developer card)
- Why: owner wants every parody avatar redrawn more detailed and cuter, two new anime parodies (a calm genius student
  with a notebook; a messy-haired detective crouching in a chair with sweets), and the white-haired monster hunter
  (`hunter`) moved from Series to Game.
- Rules (CLAUDE.md "Avatars", store + copyright): parodies only hint at a style: no names, logos, exact costumes or
  real actors' likeness; the ids and labels stay generic.
- Done when: Design's option page shows the redrawn set; the owner picks; a Developer card ships them
  (`scripts/avatars.mjs`, `DRAWN_AVATARS`, `AVATAR_PAGES`, i18n labels).
- Owner's pick (3 Nov 2026, https://claude.ai/artifact/Akp2qt2WPXzxVENiAZ8Hha): **1: A** (today's line, more detail;
  not the sticker style) · **2: A** (near-copies made our own). Note: "fit our style, but still look like the character,
  not something unrelated": recognisable by silhouette, hair, colours and props; the distinctive costume parts are ours.
- Design done (PR #229, review sheet https://claude.ai/artifact/FsBkvfQUPZ6w2yscbX18cd): 33 SVGs in
  `docs/internal/design/avatars-2/full/`, steps in `avatars-2.md` "For the Developer". **Developer part: lane A, right
  after R12, before R13** (copy via `scripts/avatars.mjs`, `DRAWN_AVATARS` notebookgenius 📓 / sweetsleuth 🍰,
  `AVATAR_PAGES` both on page 3 and hunter to page 4, i18n labels; check the picker, 28 px chat, seats, join card).
- Done (0.9.97.10): `scripts/avatars.mjs` copies `docs/internal/design/avatars-2/full/*.svg` over its parody drawings
  (31 redrawn + 2 new in `apps/web/public/avatars/`; the extension has no avatar copies since the shell), `DRAWN_AVATARS`
  + `AVATAR_PAGES` (Film 8 · Series 14 · Anime 9 · Game 2), EN + TR labels. Checked in Chromium: the picker's four
  Parody tabs and a sheet at 28 / 52 / 84 px.

## Run order to the owner's test round (owner, 3 Nov 2026: "do all of 1–11, I test everything at the end")

Two Developer lanes so the work moves faster; lane B lives mostly in new files (games, players) and rebases on lane A.
Each card still ships with its tests; hand tests go to `STATUS.md` for the owner's one big test round at the end.

**Lane A (Developer, `session_015Fyri2WkmxwEfieZ1jto4L`):** 6d → 6e empty-room rail → **R3-1** (high, right after 6e) →
6c Sidelit (0.9.95) → 6f Glowbeam mascots + intro → 9 feedback button (with R3-7) → 10 Shorts channel + country → 11 thanks page → 12 debug panel → **6g owner's feedback batch** →
14 cinema mode → 16 design sweep → **15b new home page** (after the owner's pick) → T tablet → A11y accessibility → **Y1 → Y2 → Y3** (YouTube audit prep) → security
cards (M2, M3, M4, M5, M6, L1, L4, L2+L3+L5, L6, L7+L8, L9, L10, R3-2, R3-5, R3-6, R3-8; M8 stays with the frozen TV;
R3-3 goes with the domain) → the Security session's new findings → bug-hunt findings. Everything here lands by
**0.9.99** (owner, 3 Nov 2026: version plan in `ROADMAP.md`).
**Lane B (Developer B, `session_015Fyri6bkmZm4WdgzAWHpMc`):** 🍿 Snack Bar → GG games gallery window → 🌱 Window Garden → 🔤 Five
Frames (the daily word game) → move-to-device code → **GP side games polish** → P2 podcasts (P1 Vimeo done in 0.9.93.21).
**Not in this round:** 13 Shorts measurement (needs the owner's real Chrome; part of his test round), Shorts door
(0.9.95+ growth), G1–G5 (launch), the privacy policy rewrite + terms (the "official work" step after the test round).
**After both lanes:** Planner runs the council review (harsh feedback on the whole app), then a bug hunt. **Gate (owner, 3 Nov 2026):** the council waits until the owner has done his solo hand tests (the Planner's list of things that will not change) and added the two repo secrets `FEEDBACK_GITHUB_TOKEN` and `USAGE_TOKEN`; his test results go into the council's brief.

_Order agreed with the owner on 2 Nov 2026. Cards 1–5 close the 0.9.93 gate (owner-reported bugs + hand tests); the
rest is 0.9.94. The owner's picks on https://claude.ai/artifact/9AJXCNuwBojdibzZaX1baw: 1 = C + D, 2 = A, 3 = A, 4 = A, ideas as proposed._

### 6c. Rename the product to Sidelit + the new logo and mascot (owner's decision, 3 Nov 2026; after 6b, before 15)
- Why: owner: "change it straight to Sidelit now: the notes, the READMEs, the logo, the site, everything". The name
  is his call (council + research: `name-ideas.md` round 3, `research/name-sidelit-check.md` 🟡, trademark / domain
  checks still to do by the owner before 1.0). Logo D1 "night gold", mid-tone T1 deep teal (only where a second colour
  helps; if two colours confuse, the main logo alone), mascot N1 Glowbeam: `docs/internal/design/logo-sidelit.md`
  (Design session).
- Done when: every user-facing text says Sidelit (site pages, titles, meta / Open Graph, manifest + PWA name, i18n EN
  + TR, help / privacy / extension pages, invite texts, the extension's name, popup, store texts in `web-store.md`,
  `store/src` shots, README.md + README.tr.md); `logo.ts` + `make-icons.mjs` draw D1 (with the ≤ 32 px simple cut),
  icons / favicon / apple-touch / maskable regenerated, the mascot N1 replaces the old face where the mascot appears
  (home preview, empty states, theme mascots only if cheap, else a follow-up card); docs and CLAUDE.md say Sidelit
  for the product ("formerly ScreenWithMe" once in README / CLAUDE.md). **Unchanged on purpose:** the live address
  (`screen-with-me.swm-server.workers.dev` until the own domain), the repo name, storage keys, message `source`
  strings, protocol, the extension id: nothing a user has saved breaks.
- Tests: all harnesses / e2e pass; a grep check in CI (or a unit test) that no user-facing string says "ScreenWithMe"
  except the "formerly" lines; icons readable at 16 px (screenshot); owner's hand test (home, room, extension popup,
  phone home-screen icon).
- Owner's pick: done (Sidelit, D1, T1, N1). **Release it as 0.9.95** (owner, 3 Nov 2026: "make it official, I'm
  speeding up the launch"); the remaining 0.9.94 cards keep their place after it.
- Done: 0.9.95 (PR below). Sidelit in every user-facing text (site, help / privacy / extension pages, i18n EN + TR,
  manifest, the extension's name and pages, store texts, `store/src`, READMEs with one "formerly" line); `logo.ts` draws
  D1 (`small` ≤ 32 px, `bleed`, the animated pause bars) and N1 (`mascotSvg` / `createMascot`, five moods);
  `make-icons.mjs` renders the PNGs with Chromium (16 / 32 simple cut, 48 / 128 full, PWA, maskable + apple-touch bleed
  on night) and writes `logo.svg`, `logo-small.svg` (favicon), `mascot.svg`, `mascot-waiting.svg`; the wordmark is
  Bricolage Grotesque ExtraBold self-hosted (`public/fonts/`, OFL licence beside it, no Google Fonts call); N1 on the
  home preview and (waiting) in the empty room. `scripts/check-name.mjs` runs in CI. Kept: the live address, repo,
  storage keys, `source` strings, protocol, extension id, publisher e-mail, and the zip / folder name
  `screenwithme-extension` (an unpacked extension's id comes from its folder; renaming it would lose people's
  settings). Follow-up for the Planner: the costumed theme mascots (`theme-art.mjs`, theme pickers) still wear the old
  purple face; N1 in costume would be its own card. Tests: all site harnesses, popup, embed (112 checks, headful).

### 6g. Owner's feedback batch (owner, 3 Nov 2026; lane A, right after 12)
- Why: the owner's screenshots and notes after 0.9.96.2.
- Done when:
  1. **The empty room's rail behaves like the rail with a video:** it opens when the mouse reaches the right edge and
     closes when it leaves (edge mode, the same timings), on the site and the film page; never "always out" anywhere
     on a computer (the owner: "it should not behave differently in each place"). Video-only buttons stay dimmed.
  2. **No "Games" in ⋯ More on a computer:** the rail's 🎮 is the one way in (owner: "not in two places"). Phones keep
     Games in ⋯ (they have no rail).
  3. **The join card picks a random themed avatar** (from the "Themed" page) for someone who has never chosen one;
     a chosen or saved avatar is kept.
  4. **No theme picker on the home page:** everyone starts on Gece; the theme is changed inside (⚙️ My screen / the
     profile menu), which already exists. A saved theme still applies.
  5. **Glowbeam's costumes sit right:** apply the Design session's fixed `glowbeam-<theme>.svg` files (the Gece
     nightcap sits too far right; Design checks all 11) when they land.
  6. **🔍 Search is an icon only:** a well-drawn search icon in our line-icon style (`ui/icons.ts`), no "Search"
     text, so the link box keeps its width; the button keeps its name for screen readers ("Search", `aria-label`).
  7. **Cameras start in the frame (one window), like Meet** (owner, 3 Nov 2026): no camera tiles and no "Pop out"
     button inside the Together card any more (the chat keeps its height); when the first camera turns on, the
     cameras open in the one window (`group` layout, the default for everyone, `opt:camLayout`), sized for its
     cameras side by side. The window's top buttons switch to the free layout; in the free layout the tiles start
     attached under the pill (the top bar of the cameras) and the person pulls one off by hand. An old saved `free`
     choice is kept only if the person picked it themselves (otherwise the new default applies once).
- Tests: voice harness (first camera opens the one window, no tiles in the card, switching to free keeps the tiles
  attached under the pill); room-more harness (no Games on a computer, Games on a phone); yt-room / embed (empty room rail rests and
  opens at the edge); home harness (no theme strip, Gece on a fresh browser); unit or harness for the random themed
  avatar; screenshots of the 11 mascots.
- Owner's pick: none needed.
- Done: 0.9.96.6 (PR below).
  1. The empty room's rail rests and comes at the right edge like the rail with a video (`fullscreen.ts` `railFixed` is
     now only "no video and no edge mode", i.e. touch screens without a mouse; the CSS rule that kept `.rail-bare` out
     is gone). Video-only buttons stay dimmed.
  2. ⋯ More on a computer has no Games (`room-more.ts`: `desktop` → no 🎮); phones keep it.
  3. The join card already gives a browser without a saved avatar a random one from the "Themed" page
     (`randomAvatar`, `AVATAR_PAGES[0]`); now covered by the room-more harness.
  4. No theme picker on the home page (`home.ts`; its texts `home.themes*` removed); Gece stays the default
     (`currentTheme`), a saved theme still applies; the home harness checks both.
  5. Design's fixed `glowbeam-<theme>.svg` (PR #182) copied by `theme-art.mjs` (8 changed); all 11 checked in a
     screenshot.
  6. 🔍 is a drawn lens only (`icons.ts` `search`), no text; `aria-label` / title "Search" stay.
  7. Cameras start in their own one window on the page (like Meet): no tiles and no "Pop out" / "⤓ back to the card"
     in the Together card (`cam-float.ts` never uses the card place; `opt:camFloat` is no longer read); the layout
     defaults to the one window (`group`), a saved `free` is kept (it was only ever saved by the person's own press);
     the window's switch goes to free tiles, which start attached under the pill.
  Tests: room-more, home, one-rail, cam-fs (cameras start in the one window, none in the card), yt-room,
  games-gallery, garden; the voice harnesses' pop-out / put-back steps changed to the new flow.

### 15b. New home page, tablet too (owner, 3 Nov 2026: "redo the home page; today's is okay, but it must look right on a tablet"; lane A, after 16)
- Why: the owner wants a fresh home design that works on computer, tablet and phone; the theme picker goes away
  (6g.4).
- Done when: the Design session's clickable options page → the owner's pick → built for computer, tablet (upright +
  sideways) and phone, EN + TR, no scroll inside sections, reduced motion respected.
- Tests: home harness at 1920×1080, 1366×768, 1180×820, 820×1180, 390×844; phone-speed budget.
- Owner's pick (3 Nov 2026, https://claude.ai/artifact/AMuQiAM7itZuXchbzKDRUS): **1 A** "light beam" (Glowbeam
  shines its light on the shared screen), **2 A** a short intro section under the first screen, **3 A** no video link
  box on the home page anywhere (videos are added in the room). Build notes: `docs/internal/design/home-15b.md`
  (Design session), including sweep-1 #10 (beam over the heading) and #11 (empty phone space).
- Done: 0.9.96.12 (PR below). `home.ts` + a lazy `home.css` built from Design's direction A: first screen (pill, slogan,
  line, Create room / Join with a code, save box, continue line; Glowbeam's light on the shared screen; three feature
  cards), then "How it works" (steps, extension card, saved rooms, Help). No link box, theme strip, doors or chips; no
  🎨 on the home page. Computer / sideways tablet two columns, upright tablet centred with the art on top, phone (this
  replaces 0.9.92.5's start screen). Sinema gets the text backdrop; reduced motion stills the bar and the beam. The home
  texts moved out of `i18n.ts` (room JS 140.1 → 138.3 kB, CSS 36.8 → 34.8 kB). Home harness rewritten (5 sizes × EN +
  TR, create with a saved name, join box, continue line, contrast, reduced motion, Sinema); room-extras and phone home
  checks updated; phone speed, sweep pass. Found and fixed on the way: a 200-character video title pushed the continue
  line out of the column.

### 6f. Glowbeam mascots per theme + the Sidelit intro (lane A, right after 6c; from the Design session)
- Why: card 6c brings the new name and logo; the theme mascots and the intro animation still show the old face and
  logo. Design delivered both (PR #161): `docs/internal/design/themes/` (11 `glowbeam-<theme>.svg`, drop-in for
  `<id>-maskot.svg`, steps for `theme-art.mjs` in its README) and `docs/internal/design/intro/` (storyboard with timings,
  easings, keyframe SVGs and a reduced-motion still). Preview: https://claude.ai/artifact/6Ce98qjeANVeUota34uLec
- Done when: every theme shows its Glowbeam (eyes always visible); the intro follows the storyboard on the existing
  sound beats (0 / 0.72 / 1.1–1.4 s, `INTRO_MS` 2700) on the site and in the extension; `logo.ts` has `light` and `eyes`
  as separate parts; reduced motion = the still frame fading in and out; "Enjoy the show!" in EN + TR.
- Tests: home + theme harness screenshots of all 11 themes; an intro harness checks the parts appear on the beats and
  that reduced motion shows no movement; size budget still green.
- Owner's pick: none needed (direction picked: D1 + N1).
- Done: 0.9.95.6 (https://github.com/alperenakturk/screen-with-me/pull/168, together with 6e). Intro: `intro.ts` rebuilt from `preview.html` 1:1 (same timings and
  curves, classes prefixed `swm-intro-`, sizes scaled from the logo's `--s`); the logo's `logo-light` (cone + bloom) and
  `logo-eyes` groups from `logo.ts` animate; Glowbeam is `createMascot` (happy; default in the reduced-motion still);
  no pause bars any more. Themes: `theme-art.mjs` copies `docs/internal/design/themes/glowbeam-<theme>.svg` to
  `<theme>-maskot.svg` (the old purple-face drawing code is gone), so the home preview, theme strip, theme dialog and the
  empty room show each theme's Glowbeam; 6c's single-mascot override is removed. Test: `scripts/harness/intro/run.cjs`
  (light off at 0.3 s, burst + eyes by 1.15 s, Glowbeam out and logo slid by 1.5 s, line by 1.8 s, faded by 2.65 s,
  removes itself; reduced motion: only the frame fades, every part in place). The film page uses the same site intro.

### 6e. The rail in the empty room too (owner, 3 Nov 2026; lane A, after 6d)
- Why: owner: before any video, people should already be able to open the camera, join voice, open a game or emojis.
- Done when: in `.room.fresh` the right rail shows 😀, 🎮, 🎙, 📷, ⋯; video controls (play / pause, speed, next, pin,
  sync, ⛶) are dimmed and only show "add a video first" when pressed. Changes card 6's "D" on this point only.
- Tests: room-more / fresh harness: rail visible in an empty room, 🎮 opens the games, 🎙 joins, play / speed disabled.
- Owner's pick: done.
- Done: 0.9.95.6 (https://github.com/alperenakturk/screen-with-me/pull/168, together with 6f). `.room.fresh` no longer hides `#fs-dock`: the empty room has the rail (😀, 🎮, 🎙, 📷, ⋯, ⛶);
  the controls that need a video (⛶, speed chips, sync, next, ⏯, 📌 once a video has a length) carry `aria-disabled`, are
  dimmed and answer a press with "Add a video first" (`NEEDS_VIDEO` in `fullscreen.ts`, a capture-phase click). Found
  on the way: the rail's "mouse left the rail" timer sent its outside press even when no rail window was open, so a
  window opened elsewhere within 450 ms (⋯ More → Games) closed again; it now fires only with a rail window open.
  Tests: `room-more` (rail and its buttons in the fresh room, ⛶ / 2× answer "Add a video first" and change nothing, 🎮
  opens the games, 🎙 starts joining voice, ⋯ → Games stays open; failed before), `one-rail`, `yt-room`, `phone`,
  `room-extras`, `embed` (headful).

### GG. Games gallery window with covers (owner, 3 Nov 2026; lane B, after Snack Bar)
- Why: owner: pressing games should open its own window where every game shows as a card with its cover, and the
  player picks from there.
- Done when: 🎮 opens a window (free window / side panel / phone sheet, no scrolling) with cards + covers for XOX,
  Connect Four, Draw & Guess, Quiz (room games) and Snack Bar, Window Garden, the word game ("play on the side"); a
  card opens its game the same way as today; covers from the Design session.
- Tests: harness: the gallery opens from the rail, the phone ⋯ and the Shorts bar; every card opens its game; fits at
  340×300 and 360×460.
- Owner's pick (3 Nov 2026, https://claude.ai/artifact/XsUvwg9YL6KugDVP6VggMR): layout **B, two tabs** ("Together" / "On the
  side"), covers ~160 px, the side tab shows each game's progress, reopens on the last tab.

### T. Tablet layout (lane A; 0.9.95 gate)
- Why: ROADMAP §1 "Tablet support": iPad / Android tablets upright and sideways get their own layout (today tablets
  fall between phone and computer).
- Done when: room, Shorts view, games, cameras, rail and fullscreen fit 768–1366 px touch screens upright and sideways
  without scrolling; iPad fullscreen and split view handled; no extension on tablets (site only).
- Tests: a `scripts/harness/tablet` (iPad + Galaxy Tab emulation, both orientations); owner's real tablet later.
- Design: `docs/internal/design/tablet.md` (Design session, PR #173): sideways keeps the computer layout (taller video,
  games in the video's place, 44 px touch targets); the Shorts bar in one row; check the Android tablet's resting rail
  (opacity 0, the touch 30 % rule does not apply). Accessibility notes for card A11y: `docs/internal/design/a11y-1.md`.
- Owner's pick (3 Nov 2026, https://claude.ai/artifact/GXitrW7UaKsiWHBtWzk4Mw): upright tablet = **B**, a tablet
  layout: the video on top, two columns below (chat; Together + Queue / People), no page scroll, the rail beside the
  video, never over it.
- Done: 0.9.96.10 (PR below). `device.ts` `isTabletUpright()` (touch, no mouse, not the phone layout, upright by width
  like `sideways`, ≥ 701 px) → `<html class="tablet-up">`; `tablet.css` is a lazy stylesheet loaded only on a touch
  screen without a mouse. Upright: the page never scrolls, the link box on one row, the video card as wide as the
  window but ≤ 52 % of the height, the rail beside it; below, `.side` is a grid (chat 1.5 fr with its own card; Together,
  then the Queue / People tabs in 1 fr; `.tabs-card` is `display: contents`, no Chat tab). `ui/tabs.ts` has a split mode
  (the chat always shown, the tabs pick Queue / People; `chatShown` for the chat sound). Games open in the video's place
  (`games/stage.ts` treats an upright tablet as wide). Sideways and upright: the rail at full opacity (the idle rule
  hid it on Android tablets) with 44 px buttons; the Shorts bar is icons only on one row. "Fullscreen when turned
  sideways" is now off unless chosen (sideways is the computer layout). Cameras keep card 6g's one window (the design
  note predates it). Room JS budget raised to 145 kB (140.1). Harness `scripts/harness/tablet/run.cjs` (iPad 820×1180 ↔
  1180×820, Android 768×1024: 90 checks); `phone` harness's theme checks updated for 6g.

### A11y. Accessibility pass (lane A; 0.9.95 gate)
- Why: ROADMAP §1 "Accessibility": WCAG AA contrast (with the new Sidelit colours), keyboard tour, focus states,
  screen-reader labels, reduced motion.
- Done when: an automated contrast + label check (axe-core in a harness, dev-only dependency) passes on home, join,
  room, settings, help; every control reachable and visible with the keyboard; reduced motion respected everywhere.
- Tests: the axe harness in CI; a keyboard-tour harness.
- Owner's pick: none needed.
- Done: 0.9.96.13 (PR below), from Design's `a11y-1.md`. Keyboard: a "Skip to the content / the video" link first
  (K1); a Tab press wakes the resting rail so its buttons come right after the video (K2, `fullscreen.ts`); the ⋯ More
  menu follows the menu-button pattern (`ui/menu-keys.ts`: first item focused, ↑ ↓ Home End, Esc back to ⋯) (K3);
  every `.dialog-backdrop` dialog keeps Tab inside and gives the focus back to its button (`ui/dialog-focus.ts`) (K4);
  a focus ring on the video (K5); the first tips are named and their "Next" takes the focus unless you are typing
  (K6). Names / roles: the games hall is a named dialog of buttons (S1), the XOX board a "Game board" group whose cells
  say "Row 1, column 2, empty" (S2), the chat list a real list with a polite live region (S4), the room name is the
  page's `h1` (S6). Contrast: the primary button's hover gets darker (4.3:1 → over 4.5:1; Neon, with dark text,
  lighter). Targets: the connection dot 24 px, "Show activity" 28 px. Kept on purpose: the mic / camera buttons name
  the action ("Mute" / "Unmute"), so no `aria-pressed` (S8), and red = off stays the owner's pick. Also the
  Planner-approved fix: a "can't be played" note sits above the message box on a computer and no longer makes the room
  scroll (a new `room-error` screen in the sweep). Harness `scripts/harness/a11y/run.cjs` (axe on home, help, join,
  room, settings, invite, games hall, tic-tac-toe, first tips, computer + phone; keyboard tour) runs in CI (axe-core
  and Playwright installed for that step only).

### P1. Vimeo player without the extension (lane B)
- Why: owner's idea (2 Nov 2026), Research's #1 (`research/more-players.md`): full control via player.js.
- Done when: Vimeo links play on the site in sync (play / pause / seek / time; rate fixed at 1× unless PRO), CSP +
  privacy policy updated, title from oEmbed.
- Tests: a harness with a fake player speaking player.js's postMessage protocol (like `tiktok/run.cjs`); owner's real check.
- Owner's pick: done (owner: "do all of 1–11").

### GP. Side games polish (owner, 3 Nov 2026; lane B, after the move code, before P2)
- Why: owner, on Snack Bar / Window Garden / Five Frames: "make them sweeter and more polished", "the fonts feel
  small", "give a visual tutorial when each game starts, this is important", "each game should open at its ideal
  size", and Five Frames "is not clear".
- Done when:
  1. **Ideal size:** every game opened in the side window (solo games and the room games) opens at the size its
     content needs (`SOLO_CATALOG` size / fit, room games too), never with a large empty area or a cut layout; it
     stays resizable in proportion.
  2. **Bigger, clearer text:** body text ≥ 15 px, numbers and titles larger; checked at 1366×768 and on a phone.
  3. **Visual tutorial on first open:** 2–4 short cards with simple pictures (Design draws them) the first time a game
     opens (per game, `localStorage`), "?" in the game's head shows it again; skippable; EN + TR.
  4. **Sweeter look:** the Design session's polish for the three games (motion, small sounds kept quiet, rewards).
  5. **Five Frames:** green = right letter in the right place, yellow = in the word but elsewhere, grey = not in the
     word (owner's request; our own shades that fit the theme + a ✓ / • mark for colour-blind players, a small
     legend under the board); a row flips letter by letter, fast (about 250 ms per letter), like the familiar daily
     games, after Enter; typing pops each letter; reduced motion = no flip. Own name and board shape stay.
  6. **Credits out of the game:** the word-list credits link leaves the game; the credits stay in
     `/third-party-notices.txt` (Apache 2.0 for the Zemberek list needs them) and get a small "Licenses" link in the
     footer and on the Help page.
- Tests: harnesses per game (opening size at 1366×768 and 1920×1080, tutorial once, no scroll); Five Frames unit
  tests for colours with repeated letters; reduced motion; owner's hand test.
- Owner's pick: none needed (Design delivers the look; the colours are the owner's request).

### P2. Podcasts (lane B)
- Why: Research's #2: iTunes Search (free, no key) → RSS → the episode is an audio file our `html5` kind already syncs.
- Done when: a podcast search (words in the link box with a "Podcasts" source) lists episodes; one plays in sync for
  everyone with an audio-only view (cover art, no video box); CSP `media-src` widened only as needed (security review).
- Tests: unit (RSS parsing), harness with a local RSS + mp3; owner's real check.
- Owner's pick: done.
- Done: 0.9.96.5 (https://github.com/alperenakturk/screen-with-me/pull/185). "🎧 Podcasts" on the link box's YouTube
  results → shows (Worker `/api/podcasts/search`, iTunes Search) → newest 30 episodes (`/api/podcasts/episodes`: Apple
  lookup → the feed address from Apple's answer only, read ≤ 4 MB) → ▶ Play now / queue. An episode is `html5` with an
  optional `poster` (only `*.mzstatic.com`), shown as the player's poster; CSP `img-src` + `*.mzstatic.com` only
  (`media-src` was already open). Unit `podcasts.test.ts`, e2e `podcasts.mjs`, harness `podcasts/run.cjs` (11).

### 3. Owner's hand tests 0.9.92.3 – 0.9.93.5 (0.9.93 "Now" 3)
- Why: the 0.9.93 gate needs them.
- Done when: every box in `STATUS.md` "Owner's hand tests" for these versions is ticked or turned into a bug card.
  The owner works from the ordered PDF checklist (2 Nov 2026) and sends results to the Planner.
- Tests: the owner's own (computer, phone, Shorts, first-time path, hotspot).
- Owner's pick: none needed.

### 9. "Send feedback" button (0.9.94 "Next" 3)
- Why: the closed beta and the launch need an easy way for people to tell us what broke (ROADMAP §2, §7).
- Done when: "Send feedback" in ⋯, the profile menu and the Help page opens a short form (what happened, optional
  e-mail, an unticked "attach technical info" box: site + extension version, browser, transport, last `/baglanti`
  result; never room id, names or chat); a Worker endpoint opens a `feedback`-labelled issue in the private repo with
  a fine-grained token (`FEEDBACK_GITHUB_TOKEN` secret, issues: write on this repo only); per-IP rate limit, no IP
  stored; e-mail addresses only in the issue body; privacy policy (EN + TR) names it.
- Tests: unit (payload builder, validation); e2e for the endpoint with the token off (`off` answer) and limits;
  harness opens the form on computer + phone; owner's hand test after the token is set.
- Owner's pick: A, in-site form → GitHub issue (2 Nov 2026). **Owner action:** create the token and add it as a repo
  secret when the Developer asks (steps in the PR).
- Done: 0.9.96 (PR below). Built from Design's `feedback-and-thanks.md` §1 and R3-7. Shared `feedback.ts` (validation:
  a type 🐞 / 💡 / 💬, 3–2000 characters, optional e-mail, whitelisted details; `neutralise` for `@`, `#123`, `GH-1` and
  fences; `buildIssue`: text in a ```` ```text ```` fence, labels `feedback` + `feedback:<type>`, the e-mail line with
  the 90-day note). Worker `POST /api/feedback` (`apps/server/src/feedback.ts`): own Origin required (403 without),
  body read as a stream ≤ 8 KB (413), `FEEDBACK_LIMIT` burst binding (3 / min / IP), then `FeedbackGate` (one Durable
  Object, migration `v7`: 3 per IP hash per hour, 50 per UTC day, hashes kept an hour) → `{error:'off'}` without
  `FEEDBACK_GITHUB_TOKEN`, else a GitHub issue. Site: `ui/feedback.ts` + `feedback.css` (lazy chunk with its own EN / TR
  texts) from ⋯ More (computer + phone, before Help), the profile menu (`#profile-feedback`) and the Help page
  (`/#feedback` opens it over the home page); details unticked by default with the exact lines shown; `/baglanti`
  keeps its last short result in `diagLast` for it. Privacy policy `#feedback` / `#feedback-tr` (90 days). The deploy
  step alone gets the token (R3-2 style). Tests: unit `feedback.test.ts`, e2e `feedback.mjs` (live: refusals only, never
  creates an issue; local: `off` + the hourly limit), harness `scripts/harness/feedback/run.cjs` (19 checks).

### 10. Shorts: a feed from one channel + Discover by region (0.9.94 "Next" 4)
- Why: owner, 1 Nov 2026: type a channel and get its Shorts; Discover should show the viewer's country.
- Done when: the ♾ window accepts a channel link / @handle / name and starts that channel's Shorts feed (uploads
  playlist, reusing the `like` path; cached per channel and day); Discover uses the connection's country from
  Cloudflare (`cf.country`, never stored) with a "🌍 Country ▾" chip of about 10 countries + "World" (one pool per
  kind + country + day); quota cost per new query written down; privacy policy mentions the country use.
- Tests: unit tests for channel input parsing; Worker e2e with `YOUTUBE_API_KEY` off and the region validated;
  `shorts-rail/run.cjs` still passes; owner's hand test with a real channel.
- Owner's pick: A, viewer's country, changeable (2 Nov 2026).
- Done: 0.9.96.1 (PR below). Shared `youtube-search.ts`: `parseChannelInput` (channel links `youtube.com/@name`,
  `/channel/UC…`, also with `/shorts`; bare `@name`; bare `UC…`), `channelParam` / `parseChannelParam`, `POOL_REGIONS` (12
  countries), `isPoolRegionChoice`, `poolRegion` (auto → `cf.country`, else en → US / tr → TR; `world` = no region).
  Worker: `/api/youtube/pool` takes `region` (auto / world / a code; the pool's cache key is per kind + region + language
  + day, `yt-pool2`; the country is never stored), new `/api/youtube/channel?c=UC…|@handle` (channels.list by id or
  `forHandle` → uploads playlist → playlistItems → videos.list: **3 units a page**, cached per channel + day, `yt-chan1`;
  `next` = the playlist's page token). Pool pages stay 101 units per new kind + region + day. Site: ♾ window — a channel
  link / @handle starts that channel's feed (`FeedSource` `channel`), words stay a topic search; Discover has a 🌍 country
  select (my country / world / 12, names from `Intl.DisplayNames`, `opt:poolRegion`). A plain channel name is not taken
  as a channel on purpose: it can't be told from a topic and a channel-name search costs 100 units. Privacy policy:
  the country use under "YouTube search". Tests: unit `youtube-channel.test.ts`, e2e `search.mjs` (region / channel input
  checks; local `off`), `shorts-rail` harness.

### 11. Thanks page (0.9.94 "Next" 5)
- Why: owner, 1 Nov 2026: credit the people who helped by testing.
- Done when: `/thanks` (EN, `?lang=tr`) with the names the owner sends (only people who said yes) and a short
  thank-you; linked from the footer and the Help page; the feedback form gets an unticked "Credit me on the Thanks
  page" box when the closed beta starts.
- Tests: static page check in the same harness as Help.
- Owner's pick: A (2 Nov 2026). Names who said yes (owner, 3 Nov 2026): Tecem Öztürk, Feyza Hacıalioğlu, Ömer Tuğrul
  Bakan, Ahmet Faruk Uğurluoğlu, Nevin Senem Kanar, Mert Arı (exactly as written, Turkish letters kept).
- Done: 0.9.96.2 (PR below). `apps/web/public/thanks.html` (`/thanks`, EN + TR blocks via `lang.js`, `?lang=tr`): the
  night-gold page with a happy Glowbeam (`mascot-happy.svg`, written by `make-icons.mjs`; still with reduced motion), a
  short thank-you, the six names in the owner's order (`lang="tr"`, letters kept) and "Want to help too? Send feedback"
  → `/#feedback`. Linked from the footer (`data-thanks-link`, follows the language) and a line on the Help page. Fits
  1366×768 and 390×844 without scrolling. The "Credit me" box in the feedback form waits for the closed beta. Test:
  `scripts/harness/help/run.cjs` (Thanks checks, EN + TR, computer + phone).

### 12. Hidden test panel `?debug=1` (0.9.94, before the Shorts measurement)
- Why: the owner tests from his phone without a computer; it gathers `/baglanti`, `?olcum=1`, `?tvlab=1`, version,
  transport, sync stats, recent errors (copy button), feature switches and "start as a first-time visitor".
- Done when: `?debug=1` once in a tab shows the panel; `?debug=0` hides it; normal users never see it; no personal data.
- Tests: harness opens it and checks each part; a normal visit shows nothing.
- Owner's pick: agreed 2 Nov 2026 (ideas list).
- Done: 0.9.96.3 (PR below). `apps/web/src/debug-lab.ts` (tiny, loaded by `app.ts`): `?debug=1` → `sessionStorage`
  `swm:debug` (this tab, survives reloads), `?debug=0` or "Turn the panel off" clears it; the word leaves the address; not
  in the film-page overlay. Only then are errors recorded (`error` / `unhandledrejection`, newest 20 in `swm:debugErrors`)
  and the lazy chunk `ui/debug-panel.ts` + `debug-panel.css` loaded: a 🐞 button bottom left (red ring after an error)
  opening the panel: site / extension version, connection (WebSocket / HTTP fallback), browser · OS, screen, device
  classes, language; in a room the sync numbers (`setDebugRoom` in `room.ts`: behind the room, jumps, people, what plays);
  switches TV lab (`opt:tvLab`) and Shorts switch timing (`olcum`, this tab), ⟳ Reload, 📶 Connection test
  (`/baglanti?room=`), 🌱 Start as a first-time visitor (after a confirm: name, avatar, every room's name, tips, "continue
  where you left off", the extension-update and sticker notes, this tab's `in:` / `tab:` marks; never the browser id
  `cid`); recent errors with Clear; "📋 Copy report" (versions, device, connection, sync, last connection test, errors;
  never names, ids or chat). EN + TR texts in the chunk; Esc closes it. Normal visits download nothing (+0.5 kB on the
  room page for the switch). Test: `scripts/harness/debug/run.cjs` (35 checks).

### 13. Shorts scrolling, really good: measure and preload (0.9.94, alongside)
- Why: owner, 29 Oct 2026: "working is not enough, make it great"; the 0.9.94 gate needs the switch measurement
  written down (preload if > 300 ms).
- Done when: the owner and a friend measured the switch gap with `?olcum=1` in real Chrome (5+ switches, numbers in
  `STATUS.md`); if the average is > 300 ms a hidden preload player for the next Short is built (YouTube's rules
  checked: nothing of ours over the player); otherwise the measurement is recorded and the card closes.
- Tests: owner's hand measurement first; for a preload player a harness with a fake YouTube player (like the TikTok
  stand-in) checks the next Short is cued before the switch; `shorts-rail/run.cjs` still passes.
- Owner's pick: none needed for the code; the owner's measurement is the first step (hand test).

### 14. Cinema mode (0.9.94, owner's new feature)
- Why: owner, 2 Nov 2026: the ⇥ "hide the side panel" button should be a real cinema mode: the page around the video
  goes dark, like YouTube. He asked Claude to design it (it was a Phase 2 idea; now pulled into 0.9.94).
- Done when (Planner's design, the owner may change it): ⇥ becomes "Cinema mode" (rail ⋯ and shortcut **T**, like
  YouTube's theater key; also in the shortcuts card); entering it fades the page around the video to near-black in
  300 ms (theme scene, aura and side panel hidden; `prefers-reduced-motion`: no fade), the video grows to the largest
  16:9 that fits the window, the top bar slides away and returns when the mouse reaches the top edge, the rail stays
  beside the video, chat comes in as the existing top-right messages with an unread count on 💬, and the "everyone
  ready" / invite cards keep working; Esc (when nothing else is open) or T or the button leaves; remembered per tab;
  computer only (phones already watch edge to edge); not on the film page in this card.
- Tests: harness: enter / leave with the button, T and Esc; nothing but the video and the rail visible; messages
  arrive as toasts; no page scroll at 1366×768 and 1920×1080; owner's hand test.
- Owner's pick: Claude designs (owner, 2 Nov 2026); the design above is shown to him in the report.
- Done: 0.9.96.7 (PR below), built from Design's `docs/internal/design/cinema-mode.md`. ⇥ became 🎞 Cinema mode (rail ⋯,
  **T**, the shortcuts card; Esc leaves when nothing else is open, caught in the capture phase so a window's own Esc
  goes first). `.room.cinema` (+ `.side-hidden` kept as an alias) and `html.cinema-on`; remembered per tab
  (`sessionStorage` `cinema:<room>`, `opt:sideHidden` no longer read); computer only (`hasMouse()`, not `html.phone`),
  not in the shell or the Shorts view. The theater is fixed over the page on a near-black layer
  (`color-mix(var(--bg) 18 %, #000)` at 94 %, 300 ms fade, none with reduced motion); the video is the largest 16:9 beside
  the rail (`--cw: min(100vw − 110px, (100dvh − 80px) × 16/9)`: 1366×768 → 1223×688, 1920×1080 → 1778×1000); top bar and
  footer hidden, the top bar comes back while the mouse is on `#cinema-edge` (8 px at the top) or on it, 400 ms grace;
  chat comes as a strip of at most two pills under the video (toasts with `top: 100% + 8px`, never on the player) and a
  count on 💬 (`#dock-chat .cinema-badge`); "everyone ready" / the game invite sit at the strip's left end; a 1.8 s hint
  the first two times (`cinemaHint`). Test: `scripts/harness/cinema/run.cjs` (25 checks); yt-room updated.

### 16. Design bug sweep (0.9.94, end of the step)
- Why: owner, 2 Nov 2026: go through the whole design for mistakes; the owner should not have to find each one.
- Done when: the Developer screenshots every screen (home, join, empty room, YouTube, file, Shorts, games, settings,
  dialogs, invite, film page, `/baglanti`, privacy) at 1920×1080, 1366×768, 1024×640, 390×844 and sideways, in EN and
  TR, in a plain and a scene theme; every problem found (overflow, cut text, overlap, scrollbars, misalignment,
  contrast, mixed languages, inconsistent icons) is listed in `STATUS.md` and fixed or turned into a card; the list
  of screenshots is attached to the PR.
- Tests: the screenshot harness itself, kept for later sweeps; all harnesses pass.
- Owner's pick: none needed.
- Planner (3 Nov 2026): the Design session prepares a first list from the live site in
  `docs/internal/design/sweep-1.md`; start from it, then add your own screenshots.
- Owner's pick (3 Nov 2026) on sweep-1 item 8 (https://claude.ai/artifact/7GjPa4yVqDrYWAJ4fqe1fS): **A**, one English
  friendly room name for everyone, in every language ("the same name for everyone"). No change to `friendlyRoomName`;
  item 8 is closed.
- Done: 0.9.96.8 (sweep-1 fixes) and 0.9.96.9 (sweep-2 fixes + `scripts/harness/sweep/run.cjs`, 100 screenshots, all
  checks pass); the full list with what happened to each item is in `STATUS.md` "Design sweep (card 16)". Open small
  items there (XOX board height on a phone, the film page's hole size, Snack Bar's smallest text for lane B).
- Done: part 3, 0.9.96.11 (Planner, 3 Nov 2026): XOX / Connect Four centred on a phone, the film page's room view
  grows like the bigger room, a sideways phone's empty room keeps faces + chat, and a 0.9.96.9 regression fixed (the
  black loading background painted the film page's hole: islands over the film were black boxes). Embed harness under
  xvfb 111/111, phone harness + a sideways empty-room check, sweep 100 screens pass.

## Proposed

(Security and Research add cards here.)

_Planner, 2 Nov 2026: Security review 2 (`security-review-2.md`): H1 + M1 became Ready 1a / 1b, H2 became 6a. M3, M5,
M6 and the policy card go before the YouTube API audit (0.9.97 / 0.9.98); M8 before the TV leaves the lab; the rest
before 1.0. Owner questions (policy details, branch protection, names before joining) are being asked._

_Planner, 2 Nov 2026: Research's "first view", "Help / FAQ order" and "Send feedback with diagnostics" were folded
into Ready cards 6, 7 and 9; "Extension permission explainer" became card 8; the debug panel became card 12._

### "Scroll Shorts together" page / home-page door (Research)
- Why: people search for "watch YouTube Shorts / TikTok together"; the only competitor with pages for it (TandemParty)
  needs a host computer + extension and only the host scrolls; ours works on phones, no install, anyone swipes.
  Details: `research/newcomers-help-shorts.md` §4.
- Done when: a home-page door (and a small English-first page) "Scroll Shorts together" creates a room that opens
  straight into the Shorts view with 🎲 Discover; no service is named beyond YouTube Shorts / TikTok.
- Tests: e2e / harness: the door creates a room in the Shorts view with a feed starting.
- Owner's pick: copy and whether it is a page or only a home door. Planner: 0.9.95 (owner agreed 2 Nov 2026).
- Done: 0.9.97.62 (PR https://github.com/alperenakturk/screen-with-me/pull/314): the owner's copy A, home door only; the
  room starts 🎲 Discover "Popular" on its first welcome; harness `shorts-door` (computer EN + TR, phone).

Cards from `security-review-4.md` (4 Nov 2026, `main` at 0.9.97.39, after the repository went public), most severe
first (R4 = review 4). Details, file:line references and the owner's GitHub settings are in the review. The shipped cards of
reviews 2 and 3 moved to Done (4 Nov 2026); open from them: H3 + M7, M8 and R3-3. Lanes as routed by the Planner.

### Security: an upload budget across rooms (R4-1; lane A)
- Severity: medium
- Why: emoji and chat-image limits live inside each room, and room ids are free to invent, so one address can spread
  uploads over many fresh rooms (~150 MB a minute) and fill the account's Durable Object storage within the hour.
- Done when: a small counter object keeps a per-IP-hash daily byte budget across all rooms and an account-wide daily
  byte cap; a room asks it before storing a sticker or chat image and answers the existing "slow down" error otherwise.
- Tests: unit for the budget logic; e2e: uploads from one address across several new rooms stop at the budget, a second
  address still uploads.
- Owner's pick: none needed.

### Security: no promise shared between requests in the IP key (R4-2; lane B)
- Severity: medium
- Why: `ip-key.ts` caches the day's key as a promise made inside one request; if that request is cancelled the promise
  can stay pending and every later connection in the isolate waits (Cloudflare: no request-scoped state in globals).
- Done when: only the resolved key is cached (set after `await`), each request fetches while it is empty, the fetch has a
  timeout with the isolate-key fallback.
- Tests: unit with a fake object whose first fetch never answers: the second call still resolves (via the timeout /
  fallback); e2e unchanged.
- Owner's pick: none needed.

### Security: protect the daily request quota (R4-3; lane B, the rest with R3-3)
- Severity: high (the owner is on Workers Free, Planner 4 Nov 2026)
- Why: `/api/probe` (plain GET up to 512 KB) has no limit, and on the free plan every `/api/*` call counts toward the
  daily request allowance even when our limiter says 429, so a loop can stop all rooms until midnight UTC.
- Done when: the probe's GET counts against a per-IP limit and its size is capped lower; the R3-3 card gains a WAF
  rate-limiting rule for `/api/*` (runs before the Worker) as a required step; the owner's Free / Paid answer is noted.
- Tests: e2e: the probe answers 429 past the limit; `/connection` still works.
- Owner's pick: none needed (the Free / Paid answer through the Planner).

### Repo: public-repository hardening, code side (R4-5; lane B)
- Severity: medium (together with the owner's settings in `security-review-4.md` §5)
- Why: the repository is public; actions pinned by tag can change under us, and CodeQL / private vulnerability reporting
  are free now.
- Done when: third-party actions in `test.yml` are pinned by commit SHA with the version in a comment (Dependabot keeps
  them current); once the owner turns on private vulnerability reporting, `SECURITY.md` names GitHub's "Report a
  vulnerability" next to the e-mail; once the owner creates the `production` environment, the deploy job uses it.
- Tests: CI green; a Dependabot Actions PR still opens for the pinned SHAs.
- Owner's pick: needed only for the settings (§5 of the review).

### Security: confirm the result cache works on the live address (R4-9; lane A)
- Severity: low (verify)
- Why: Cloudflare's Cache API may do nothing on `*.workers.dev`; then the 24 h search cache and the quota memo are off on
  live and repeated searches spend quota.
- Done when: a live e2e step searches the same words twice and sees a cache hit (a debug header on the answer); if it
  never hits, the card notes that the custom domain (R3-3) is needed and, until then, a small cache in the
  `YoutubeUsage` object or KV keeps repeated words free.
- Tests: the live e2e step itself.
- Owner's pick: none needed.

### Security: TV routes off until the TV ships (R4-10; lane A)
- Severity: low
- Why: the TV is hidden only on the client; the server's pairing routes run for anyone, and the public review 2 describes
  their open weaknesses (M8).
- Done when: a server switch `TV=off` (default while the TV is frozen) answers `/api/tv/*` with 404 and the room refuses
  `tv-link` / `hello.tv`; turning it on is part of the M8 card.
- Tests: e2e `tv.mjs` runs with `TV=on` locally; a new e2e check that `TV=off` refuses pairing.
- Owner's pick: none needed.

Cards from `security-review-3.md` (3 Nov 2026, `main` at 0.9.93.18), most severe first (R3 = review 3). Details,
file:line references, scenarios and the owner's Cloudflare / GitHub / Google steps are in the review.

### Y1. YouTube branding + Terms link next to search results (audit prep, from Research)
- Why: YouTube Developer Policies III.F.2 / III.A.1: every feature showing YouTube API results must make clear they come
  from YouTube and link YouTube's Terms of Service; the audit (`research/store-and-youtube-audit.md`) marks it 🟡.
- Done when: the link-box search results, Shorts search (＋ Add), 🎲 Discover and ✨ More like this show a small
  "from YouTube" mark per YouTube's brand guidelines (their logo file unchanged, never altered or recoloured) and a
  "YouTube Terms of Service" link (opens in a new tab); EN + TR; computer + phone; the Help page says the same.
- Tests: harness or e2e checks the mark + link exist in each of the four places; screenshot at phone width.
- Owner's pick: none needed.
- Done: 0.9.96.13 (with A11y, PR #197). "Results from YouTube · YouTube Terms of Service" (link to
  https://www.youtube.com/t/terms, new tab) under the link box's search results (`ui/search.ts` `attribution()`), in the
  Shorts view's ＋ Add window and in the ♾ window that holds 🎲 Discover and ✨ More like this (`room.ts`, `.yt-attrib`);
  EN + TR; the Help page says the same. Text attribution for now: YouTube's own logo file (brand guidelines: unchanged)
  is not in the repo; Design can add it from YouTube's brand resources if the audit asks for the logo. Planner's small
  fix with it: `scripts/e2e/room.mjs` no longer fails when YouTube's oEmbed doesn't answer (it waits 8 s, then says the
  room kept its fallback title). Harness `scripts/harness/yt-attrib/run.cjs` (stubbed search; computer + phone, EN +
  TR, 13 checks).

### Y2. Stored YouTube titles never older than 30 days (audit prep, from Research)
- Why: YouTube allows keeping non-authorized API data (titles) at most 30 days; a saved room's queue, `history` and
  `lastRoom` can live longer while the room is used.
- Done when: every stored YouTube title carries the time it was fetched; older than 30 days → refreshed on next use
  (oEmbed / videos.list) or dropped to a neutral "YouTube video"; search / pool / like caches stay ≤ 24 h (already);
  the privacy policy line about retention matches.
- Tests: unit (a 31-day-old title is refreshed or dropped, a 29-day one kept); e2e on a saved room with a fake clock or
  a seeded old record.
- Owner's pick: none needed.
- Done: 0.9.96.14 (PR below). `QueueItem.titleAt` (optional, no protocol bump) records when a title was looked up;
  `room-logic.ts` `TITLE_MAX_AGE_MS` (30 days), `staleTitle`, `freshItem`, `freshRoom`. The room object's
  `freshenTitles()` runs when someone joins (before `welcome`): YouTube titles older than 30 days or of unknown age
  are dropped from the room, the played list and its title cache, saved recaps older than 30 days lose their titles,
  and the playing item plus the next 10 queued are looked up again (oEmbed); meanwhile the page shows "YouTube · id".
  Search / pool / like caches were already ≤ 24 h. Privacy policy (EN + TR) says so. Tests: unit (29-day kept, 31-day
  and unknown-age dropped, other kinds untouched, `setItemTitle` records the time); a seeded e2e is not possible (e2e
  can't write a room's storage), local full e2e passes.
  With it: `scripts/e2e/handover.mjs`'s test clients open a socket once more when it drops with 1006 before
  `welcome`, as the site does (0.9.96.13's live run failed on its first attempt there: Cloudflare restarted the room's
  object right after the deploy).

### Y3. Usage counters for the YouTube quota form (audit prep, from Research)
- Why: the quota increase form asks for real daily usage; we have no numbers today.
- Done when: the Worker counts per UTC day the search / pool / like / oEmbed calls that reached YouTube and the units
  they cost (no query text, no IP, no room id), readable by the owner (e.g. `/api/youtube/usage` behind a secret header,
  or Workers Analytics Engine if free); kept ≤ 90 days.
- Tests: unit (counter adds the right units per call kind); e2e: a search raises the counter, the route without the
  header is refused.
- Owner's pick: none needed.
- Done: 0.9.96.15 (PR below). Shared `yt-usage.ts` (`UNIT_COST`: search.list 100, videos / channels / playlistItems 1,
  oEmbed 0; `addUsage`, `pruneUsage` (90 days), `cleanUsage`); the `YoutubeUsage` Durable Object (binding `USAGE`,
  migration `v9`, one instance `usage`) keeps per UTC day and kind (search / pool / like / channel / oembed) the
  requests that reached YouTube, the API calls by method and their units. `youtube.ts` counts every `callYouTube`
  (cache hits and refused requests count nothing), the room object counts its oEmbed title lookups. The owner reads
  `GET /api/youtube/usage` with the header `X-Usage-Token: <USAGE_TOKEN>` (a repo secret uploaded with the deploy;
  without it the route always answers 403). No words, ids, IPs or rooms are stored. Privacy policy (EN + TR) says so.
  Tests: unit `yt-usage.test.ts`; e2e `search.mjs` (refused without / with a wrong key; with the key in the live run,
  the counters read). A search raising the counter is not checked live: the e2e search is cached 24 h, and a fresh
  query would spend 101 units per deploy.

### Privacy: rewrite the privacy policy for KVKK + GDPR (H3, M7)
- Severity: high
- Why: the policy has no data controller, legal basis, rights and how to use them, transfers abroad, minimum age,
  complaint authority or exact date, and several facts are incomplete ("never shared with anyone", where names are
  kept, browser-id purposes, room info shown before joining, device labels, local keys, third-party requests, Life
  Poker); the Web Store data form has the same gaps.
- Done when: `privacy.html` (TR + EN, same content) covers every item in `security-review-2.md` §3 H3 and M7 with a
  dated change line; `docs/internal/web-store.md` lists voice / camera / chat images and `scripting`; a one-page breach
  plan exists in `docs/internal/`; the owner has had it read by a lawyer before the store submission.
- Tests: review against the stored-data table in `security-review-2.md`; owner's read-through.
- Owner's pick (2 Nov 2026, https://claude.ai/artifact/S9PHD4qRh8uaM2ehzHka6T): controller "Alperen Aktürk", contact screenwithme.app@gmail.com (the support
  address of the own domain later; no postal address); minimum age 13+, with "under 16 you need a parent's
  permission"; a lawyer reads policy + terms before the store submission if the owner can find one (not blocking);
  the up-to-3 names on the join card stay and the policy says so (M7). Planner: before the YouTube API audit (0.9.98).
- Lane: A, next (Planner, 5 Nov 2026; version 0.9.97.60). Use `kvkk-gdpr-denetim`'s `SKILL.md` from `my-awesome-list`
  as the checklist (attach it with `add_repo`, read-only).

### 🍿 Snack Bar: first solo side game (0.9.95; owner picked it, 2 Nov 2026)
- Why: the owner wants something to play alone while watching with friends; an idle game fits low attention and
  "progress over time". Details: `research/solo-games-accounts.md` Part A.
- Done when: 🎮 has a "Play on the side" entry that opens Snack Bar in a free window / side panel / phone sheet without
  scrolling; income only while the room's video plays, capped "while you were away" bonus, +10 % per other person in
  the room (more in voice), prestige "new cinema"; silent by default; never takes the room's keys or focus; save is
  one versioned JSON in `localStorage`; lazy chunk; EN + TR strings; original look, no film names.
- Tests: unit (economy: income per watched second, cap, together bonus, prestige, save migration); harness (fits at
  phone / small free window sizes without scrollbars, room keys 1–8 / Enter still reach the room).
- Look (owner, 3 Nov 2026, https://claude.ai/artifact/WSxxSneo6NT5Y5JcVKXxLi): **A "counter scene"** (illustrated counter
  lit from the left, Glowbeam as cashier, bought items appear on the counter, upgrade rows with level bars).
- Owner's pick (2 Nov 2026): yes, the flagship, "detailed, sweet and on our theme; I'm excited about it". Not silent:
  it gets its own cute sounds (game family in `sounds.ts`, the Sounds setting and volume apply; never during speech
  ducking). Name "Snack Bar" works in English first; TR label "Büfe". Build in 0.9.95 (Focus: new features frozen
  until then); the Planner makes a clickable look-and-feel option page first.

### 🌱 Window Garden: cozy collection game (0.9.95, after Snack Bar; owner, 2 Nov 2026)
- Why: owner: "basic but meaningful, a collection feel, sweet and cozy, with sweet sounds".
- Done when: a second "Play on the side" game: plants grow over watched minutes, water now and then, seeds / rare
  plants after a film ends or a full evening together, an album of every plant found (the collection); silent-ish
  cozy sounds; same rules as Snack Bar (free window / sheet without scrolling, never takes the room's keys, one
  versioned save in `localStorage`, lazy chunk, EN + TR).
- Tests: unit (growth, seed drops, album, save migration); harness (fits small windows and phones, no scrollbars).
- Owner's pick: done (idea); look **A "window sill"** (3 Nov 2026).

### 🔤 Daily word game, English + Turkish (0.9.95, third; owner, 2 Nov 2026) ⏳ word lists first
- Why: owner: instead of random logic puzzles, a word game like the popular daily five-letter one, in English and
  Turkish; "or something similar that is easier to make".
- Done when: our own name and look (never the original's name, colours or layout: trademark); a daily word the same
  for everyone (seed by date), 6 tries, letter hints, on-screen keyboard with Turkish letters, a share line without
  spoilers; works offline. Word lists: Research finds openly licensed EN and TR lists (answers ~1–2k common words,
  allowed guesses larger) with licenses we may ship (MIT / CC0 / CC BY); if no good TR list exists, the fallback is a
  word-free daily game of the same shape (e.g. a colour / emoji code breaker), owner picks.
- Tests: unit (scoring with repeated letters, Turkish İ/ı and other letters, date seed); harness (fits a phone).
- Research (2 Nov 2026, `research/word-game.md`): EN guesses = ENABLE (public domain), EN answers = 12dicts common
  words (public domain) ∩ 5 letters + a hand pass; TR = Zemberek-NLP lexicon (Apache 2.0, 4,619 five-letter lemmas,
  ~1–1.5k hand-picked answers, rule "no suffixes"); no TDK lists; credits line + `THIRD-PARTY-NOTICES`. To stay clear of
  the original's trademark and its "copyrighted gameplay" claims: own name (no "-dle"), no 5×6 square grid (e.g. a
  ticket / film-strip row per guess, 7 tries), theme colours + ✓ / • instead of green / yellow, no QWERTY strip right
  under the board, share text without coloured squares ("🍿 Word of the day #12 · 4/7"); tr-locale İ/ı handling.
- Owner's pick: board **A "ticket row"** (3 Nov 2026); name **Five Frames** (TR **Beş Kare**), owner 3 Nov 2026.

### Move my things to another device (Research)
- Why: browser-only saves (game progress, saved rooms, emoji collection) are lost on a new phone; accounts are costly.
  Details: `research/solo-games-accounts.md` Part B, option B.
- Done when: "Move to another device" shows a 6-digit code + QR; the other device enters / scans it and receives the
  blob once via a short-lived Durable Object (TV pairing pattern, nothing stored, 10 min expiry, rate-limited); the
  privacy policy mentions it.
- Tests: e2e (code → transfer → expiry, wrong code, rate limit); unit (blob versioning / merge).
- Owner's pick: part of accounts A (2 Nov 2026): next after the side games (0.9.95+), before 1.0 if time allows.
- Done: 0.9.96.4 (https://github.com/alperenakturk/screen-with-me/pull/174). Profile menu → 📲 or `/#move=<code>`;
  `MoveLink` (migration v8, `guardSocket` / `CONNECT_LIMIT`, 10 min, nothing stored; the sender presses Send first);
  `move.ts` pack / merge (games keep the save that got further). e2e `move.mjs`, unit `move.test.ts`, harness
  `move/run.cjs` (13). The same PR fixed poker.mjs's first-attempt live failure (the next hand now also moves on with
  any message).

### Accounts: owner's decision (decided 2 Nov 2026)
- Why: idle games and cross-device saves raise accounts; they touch the "no account" promise, GDPR / KVKK, Apple's
  in-app deletion rule and security. Details: `research/solo-games-accounts.md` Part B.
- Done when: the owner picked on an option page: A (browser only) / B (move code) / D (optional passkey account after
  1.0) / E (e-mail accounts), recorded in ROADMAP; research recommends A now, B next, D only if users ask.
- Tests: none (decision).
- Owner's pick (2 Nov 2026): **A, step by step, no account now**: progress in the browser, then the move-to-device
  code, an optional passkey account only after 1.0 and only if users ask; "no account" stays on the home page.
### Logo: direction C "Sidelit, light from the side" + mascot family (Design session; owner, 3 Nov 2026)
- Why: owner picked direction C on https://claude.ai/artifact/5dAZoG6shDuxN454YBm6ZZ and "the mascot's eyes stay in
  every case"; he wants many versions of C (small to big changes), the mascot fitted to it, and usage examples.
- Done when: the owner picked a version and a mascot variant on the Design session's page; then a Developer card
  updates `logo.ts`, `make-icons.mjs` (icons, favicon, small 16–32 px version), the store tile and `store/src` shots.
- Tests: the Developer's card: icons regenerate, favicon readable at 16 px, harness screenshots of the top bar.
- Owner's pick (3 Nov 2026, round 2): D1 night gold + T1 deep teal + N1 Glowbeam; built by card 6c. Replaced the "touch up today's mascot" pick if he chooses a C
  version; works with either name (Sidelit or ScreenWithMe).

## Done

### Security: no uncapped request body in a room (R3-1)
- Severity: high
- Why: `POST /api/rooms/:id/unsave` reads the whole body inside the room object; one chunked ~100 MB request from
  anyone with the room link resets the room and drops everyone (the H1 crash through another door).
- Done when: the Worker refuses an `unsave` POST without `Content-Length` or above ~1 KB; the object reads it with a
  capped reader (shared with `fallback.ts`); a per-IP limit on `/info` + `/unsave` (with the M4 card); a code comment
  states the rule "no Durable Object reads a request body without a cap".
- Tests: e2e (chunked oversize `unsave` → refused and the room still answers; a normal unsave by the host still works).
- Owner's pick: none needed.
- Done: 0.9.95.2 (PR below). Worker: an `unsave` POST without `Content-Length` → 411, above 1 KB → 413, any other method
  → 405; `/info` + `unsave` share the new `ROOM_INFO_LIMIT` binding (60 per IP and minute, Workers Free); an `unsave`
  POST without an `Origin` → 403 (browsers always send one on a POST). Room object:
  `readCapped(request, 1024)` (exported from `fallback.ts`, its comment states the rule); `TvLink /deliver` capped too.
  Test: e2e `saved.mjs` (chunked body refused, 4 KB body refused, the room still answers; the host's unsave still works).
- Done: 0.9.95.2 (Security housekeeping, 4 Nov 2026; details in the CLAUDE.md "Live" line).

### Security: secrets only in the deploy step (R3-2)
- Severity: medium
- Why: the Cloudflare token and the YouTube key sit in the environment of `npm ci`, the build and the live e2e, so a
  compromised dependency's install script or build plugin could read them and deploy to the account.
- Done when: the three secrets are set only on the "Deploy to Cloudflare" step (step-level `env:`, never job- or
  workflow-level); the key check uses `secrets` in an `if:`; the workflow has `permissions: contents: read`.
  Planner note (3 Nov 2026): the repo is private on GitHub Free, which has no Environments with branch rules for private
  repos, so the `production` environment part waits until the repo is public or paid; step-level secrets need no owner
  action.
- Tests: CI green on a PR; the next merge deploys and the live e2e passes; the install / build steps' environment has
  no `CLOUDFLARE_*` / `YOUTUBE_*` (a quick `env | grep -c` step that prints 0, removed afterwards).
- Owner's pick: none needed now (the environment part later).
- Done (0.9.97.4): the deploy job has no job-level `env:`; `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` and
  `YOUTUBE_API_KEY` (with `FEEDBACK_GITHUB_TOKEN` / `USAGE_TOKEN`) are set only on "Deploy to Cloudflare" (the live
  e2e keeps `USAGE_TOKEN` for its read check). "Check keys" turns `secrets.X != ''` into an output (`steps.keys.outputs.ok`)
  that the later steps' `if:` read. Instead of a one-off `env | grep -c` step, "Install and build" keeps a permanent
  guard: it fails if any deploy secret is in its environment. `permissions: contents: read` came with L10.
  The `production` environment waits for a public / paid repo.
- Done: 0.9.97.4 (Security housekeeping, 4 Nov 2026; details in the CLAUDE.md "Live" line).

### Privacy: YouTube leftovers (R3-5)
- Severity: low
- Why: the YouTube API script still comes from `www.youtube.com` (with the person's YouTube cookies where third-party
  cookies are allowed) while the policy says the player is "loaded from youtube-nocookie.com"; the CSP keeps
  `frame-src https://www.youtube.com` and `script-src https://s.ytimg.com`, probably unused.
- Done when: the policy (EN + TR) says the player code comes from youtube.com and the video frame from
  youtube-nocookie.com; the two CSP hosts are dropped if the YouTube harness still plays without them.
- Tests: `scripts/harness/yt-privacy/run.cjs` + `yt-room` with the trimmed CSP, no CSP violations in the console.
- Owner's pick: none needed.
- Done (0.9.97.5): the privacy policy (EN + TR) says the video frame comes from youtube-nocookie.com and the player code
  (IFrame Player API) from youtube.com, which may carry youtube.com cookies where third-party cookies are allowed;
  `_headers` drops `https://s.ytimg.com` from `script-src` and `https://www.youtube.com` from `frame-src`. The
  `yt-privacy` harness now records every `securitypolicyviolation` and checks there is none with the player loaded
  (run against `wrangler dev`, which serves `_headers`: green). With it, a live-e2e fix: `callYouTube` retries once
  after 400 ms on a 5xx or no answer and logs only the call's name and status (`search.mjs` failed its first live
  attempt on the 0.9.97.3 deploy with YouTube's "failed").
  Also: the 0.9.97.4 deploy (the first with the owner's `USAGE_TOKEN`) failed `search.mjs` "the owner's key reads them"
  on both attempts although the Worker had the secret; most likely whitespace around the pasted secret (a header loses
  it, the stored value keeps it). `youtubeUsage` now trims both sides, and the check prints the status.
- Done: 0.9.97.5 (Security housekeeping, 4 Nov 2026; details in the CLAUDE.md "Live" line).

### Security: fallback sessions per IP (R3-6)
- Severity: low
- Why: in a room with many custom emojis and chat images, two or three idle fallback sessions from one IP keep the
  object's 24 M budget full, so real hotspot users are closed with `1009 overflow`.
- Done when: at most ~3 fallback sessions per IP hash per object; a broadcast string counts once across sessions (or
  join images are sent after the first poll, in pages).
- Tests: e2e `fallback.mjs` (a 4th session from one IP refused; a second IP still joins a full-emoji room);
  hotspot harness still passes.
- Owner's pick: none needed.
- Done (0.9.97.6): `PollHub` keeps each session's IP hash (`X-SWM-Ip`, set only by the Worker) and refuses a 4th open
  session from one address in one object with `429 {code:'busy'}` (`FALLBACK_PER_IP` 3; the client's open fails and the
  room reconnects as after any failed open). Tests: e2e `fallback.mjs` (3 open, the 4th 429, again after one closes);
  harness `hotspot` green again (it had broken with card 6: it waited for the hidden people count and clicked the
  hidden sync-test button). R3-8 was done with L6.
- Done: 0.9.97.6 (Security housekeeping, 4 Nov 2026; details in the CLAUDE.md "Live" line).

### Security: requirements for the feedback endpoint (R3-7, with card 9)
- Severity: low (preventive)
- Why: card 9 writes user text into GitHub issues with a token; without limits it can flood the repo, ping people with
  `@` mentions or leak more than intended.
- Done when: fine-grained token = Issues: write on this repo only, with an expiry; `Origin` required; per-IP limit
  (≈ 3 / hour) and a global daily cap (≈ 50); body size capped while reading; text in a code block, `@` / `#123`
  neutralised; no IP, room id, names or chat stored; the optional e-mail and its retention named in the privacy
  policy; Turnstile only if spam appears.
- Tests: unit (payload builder escapes `@user`, `#1`, long text cut); e2e with the token off (`off`), limits, oversize
  body refused.
- Owner's pick: none needed (the owner creates the token when card 9 asks).

Cards from `security-review-2.md` (2 Nov 2026, `main` at 0.9.93.5), most severe first. Each card names its finding id
(H = high, M = medium, L = low); the details, file:line references and attack scenarios are in the review.
- Done: 0.9.96 (built into card 9) (Security housekeeping, 4 Nov 2026; details in the CLAUDE.md "Live" line).

### Privacy: a secret in the IP hash (M5)
- Severity: medium
- Why: the IP hash is an unsalted SHA-256, so every IPv4 address can be recovered from it; the policy calls it
  scrambled.
- Done when: `ipKey` is an HMAC with a Worker secret (rotated daily or a daily derived key), rate limits still work,
  and the policy describes it as it is (incl. chat images counted per IP).
- Tests: unit (same IP same day → same key, different day → different key), e2e emoji / image limits still pass.
- Owner's pick: none needed.
- Done: 0.9.96.19 (PR below). Shared `ip-hash.ts` (`hashIp` = HMAC-SHA-256 of the IP, 16 hex digits; `ipHashKey`,
  `newIpHashKey`); the `IpKeys` object (binding `IPKEYS`, migration `v10`, one instance) makes a random 32-byte key
  per UTC day and overwrites the old one, so no owner secret is needed and past days' hashes can't be matched to an
  address by anyone. The Worker (`ip-key.ts` `ipKey`) fetches it once per isolate and day; if the object can't be
  reached it hashes with an isolate-local random key for that moment (the site keeps working). Every rate limit and
  `X-SWM-Ip` use it; per-day counts keyed by it (emoji / image uploads, the YouTube share) restart with the new key at
  00:00 UTC. Privacy policy (EN + TR): what is counted (connections, emoji and chat images, searches) and how the
  daily keyed code works. Tests: unit `ip-hash.test.ts` (same day same code, another key another code, not the plain
  SHA-256); local full e2e (emoji / image limits) green.
- Done: 0.9.96.19 (Security housekeeping, 4 Nov 2026; details in the CLAUDE.md "Live" line).

### Privacy: no search words in our logs (M6)
- Severity: medium
- Why: Workers Logs keep `/api/youtube/search?q=<words>` with the caller's IP metadata, which contradicts the policy's
  "by the words, not by person".
- Done when: search words travel in a POST body (or are otherwise kept out of logged URLs), and the policy names our
  own logs and their retention.
- Tests: e2e `search.mjs`; a local check that the logged URL has no `q`.
- Owner's pick: none needed.
- Done: 0.9.96.20 (PR below). `POST /api/youtube/search` and `POST /api/podcasts/search` take the words as a form body
  (`q`, at most `WORDS_BODY_MAX` 2 KB, `readWords` in `youtube.ts`); a GET is 405, words only in the address count as
  none (400). Language, `short` and `page` stay in the address (no words). The site sends them with shared
  `wordsRequest(q)` (link-box search, Shorts ＋ Add, the ♾ topic feed, podcasts). Cache keys unchanged. Discover /
  More like this / channel carry no typed words (a category, a video id, a channel link or @handle) and stay GET.
  Privacy policy (EN + TR): our own Workers Logs (time, address, status, errors) kept at most 7 days, never with search
  words. Tests: e2e `search.mjs` + `podcasts.mjs` (GET with `q` → 405, `q` only in the address → 400, too large body
  → 400), harness `phone/run.cjs` checks the page's search request is a POST with no `q` in the address, harness
  `podcasts/run.cjs` reads the words from the body.
- Done: 0.9.96.20 (Security housekeeping, 4 Nov 2026; details in the CLAUDE.md "Live" line).

### Security: a daily YouTube quota budget (M3)
- Severity: medium
- Why: scripts without an `Origin` may search, limited only to 10 / min / IP, so one IP can spend the whole day's
  quota in ~10 minutes and turn search / Shorts feed / Discover off for everyone.
- Done when: a global daily unit budget (one Durable Object or KV counter) and a per-IP daily cap guard search, pool
  and like; the "quota" answer is used when the budget is out.
- Tests: unit for the budget logic; e2e `search.mjs` still passes.
- Owner's pick: none needed (the per-IP number can be tuned later).
- Done: 0.9.96.17 (PR below). Shared `yt-usage.ts`: `DAILY_UNIT_BUDGET` 9000 of YouTube's 10 000 units a day,
  `IP_DAILY_UNITS` 2000 per address (≈ 20 searches), `EXPECTED_UNITS` per request kind, `unitsToday`, `budgetCheck`.
  The `YoutubeUsage` object answers `POST /spend {ip, cost}` before each uncached request to YouTube (search, Discover,
  More like this, channel): today's counted units + units allowed but not yet counted + the cost must fit the budget
  (else `quota`), and the address's share today (else `busy`). The per-address numbers live in the object's memory
  only (the same scrambled IP hash as the rate limits, never stored), reset each UTC day. If the object can't be
  reached the request goes (YouTube's own quota is the backstop). Tests: unit `yt-usage.test.ts` (budget, per-address
  share, today's sum); e2e `search.mjs` unchanged and green (no key locally / in CI, so the budget path is not reached
  there; live searches go through it).
- Done: 0.9.96.17 (Security housekeeping, 4 Nov 2026; details in the CLAUDE.md "Live" line).

### Security: rate-limit the cheap routes that wake Durable Objects (M4)
- Severity: medium
- Why: `/api/version` creates a new object per call, `/api/rooms/:id/info` and fallback `send/poll/close` with any
  `sid` reach objects without a limit; a loop can spend the daily Durable Object allowance.
- Done when: `/api/version` needs a token from the deploy job (or is strictly limited), `/info` and all fallback
  requests have per-IP limits, the Worker checks `sid` against `^[0-9a-f]{32}$` before forwarding.
- Tests: e2e (bad `sid` answered by the Worker; `/info` limit), deploy job's `wait-live.mjs` still works.
- Owner's pick: none needed.
- Done: 0.9.96.18 (PR below). `/info` + `unsave` already counted against `ROOM_INFO_LIMIT` (R3-1). `/api/version` now
  counts against it too (its own key `version:<ip hash>`, 60 a minute; `wait-live.mjs` asks every 3 s = 20). The HTTP
  fallback's `send` / `poll` / `close` are checked by the Worker before any object wakes: a known step (else 400), a
  `sid` matching `^[0-9a-f]{32}$` (else 400), and the new `FALLBACK_LIMIT` (1200 per IP and minute; one batch is in
  flight at a time, so a fast network sends at most ~10 a second while drawing). The client (`socket.ts`) treats a 429
  as "wait 1.5 s and try again", keeping the batch, never as a failure. Tests: unit `socket.test.ts` (429 on send and
  poll: the message arrives, the socket stays open; fails on the old code), e2e `fallback.mjs` (malformed / missing
  `sid`, unknown step → 400).
- Done: 0.9.96.18 (Security housekeeping, 4 Nov 2026; details in the CLAUDE.md "Live" line).

### Security: make-host only by the real host (M2)
- Severity: medium
- Why: during the host's 20 s reload grace the oldest guest counts as host and can hand the role to themselves for good.
- Done when: `make-host` is refused unless the sender's key is `hostKey`.
- Tests: e2e `host.mjs` (host reloads, oldest guest's `make-host` → `not_host`, host returns as host).
- Owner's pick: none needed.
- Done: 0.9.96.16 (PR below). `makeHost` in the room object also needs the sender's key to be `hostKey`, so the guest
  who acts as host during the 20 s reload grace gets `not_host`; after the grace a join settles the role as before.
  e2e `host.mjs` covers it (fails on the old code).
- Done: 0.9.96.16 (Security housekeeping, 4 Nov 2026; details in the CLAUDE.md "Live" line).

### Security: one text cleaner for names, chat and titles (L1)
- Severity: low
- Why: zero-width and right-to-left control characters pass, so a guest can look exactly like the host or reverse
  the text of a message.
- Done when: one shared sanitizer (removes `\p{Cc}`, `\p{Cf}` except ZWJ inside emoji, lone surrogates; cuts by code
  point) is used for names, room names, chat, pin notes, titles (also URL file names and oEmbed) and guesses.
- Tests: unit in `protocol.test.ts` (U+200B, U+202E, U+2066, split surrogate pair).
- Owner's pick: none needed.
- Done: 0.9.96.21 (PR below). `protocol.ts` `cleanText(x, max)`: `\p{Cc}` → space, `\p{Cf}` removed except a ZWJ
  between two pictographs and flag tag characters after 🏴, lone surrogates dropped, spaces collapsed, cut by code
  point. Used by `cleanName`, `cleanRoomName`, `cleanChatText`, `cleanTitle`, pin notes and Draw & Guess guesses;
  the server's `resolveTitle` (oEmbed answers, file names) runs its result through `cleanTitle`. Tests: unit
  `protocol.test.ts` (6: U+200B, U+202E, U+2066/2069, BOM, ZWJ emoji and the England flag kept, split surrogates,
  code-point cut, titles, pin notes); local full e2e green.
- Done: 0.9.96.21 (Security housekeeping, 4 Nov 2026; details in the CLAUDE.md "Live" line).

### Security: safer media links (L4)
- Severity: low
- Why: `html5` / `page` items accept `http:`, user-info, `localhost` and private IPs, so one guest can make every
  viewer's browser request a device on their own network; `page` titles are chosen by the client.
- Done when: `html5` needs `https:`, user-info is refused, IP literals / private / `.local` hosts are refused, the
  page's host is shown next to a client-given title.
- Tests: unit (`cleanMedia` cases); e2e queue tests still pass.
- Owner's pick: none needed.
- Done: 0.9.96.22 (PR below). `protocol.ts` `isPublicMedia`: `html5` needs `https:`; `html5` and `page` refuse
  user-info, IP literals (v4 / v6, also hex forms the URL parser turns into dotted ones), single-label hosts and
  `localhost` / `.local` / `.internal` / `.lan` / `.home.arpa` / `.intranet`. The room refuses such a `load` /
  `enqueue` with the new error `bad_link` (EN + TR text), except on a local test server (`devHost`: the request's
  host is `localhost` / `127.0.0.1`, so the harnesses keep playing files from localhost). A film page's client-given
  title gets its site's name (`withHost`: "Title · site.example"). Tests: unit `protocol.test.ts` (3), e2e `links.mjs`
  (live: private address, http file, user-info refused, a public https file queued; local: local links still taken);
  locally checked the refusal through the HTTP fallback with another `Host`.
- Done: 0.9.96.22 (Security housekeeping, 4 Nov 2026; details in the CLAUDE.md "Live" line).

### Security: room abuse limits (L2, L3, L5)
- Severity: low
- Why: signal floods per connection reset on reconnect, `ready:false` lets a guest pause a host-only room again
  after a reconnect, and 51 sockets that never say `hello` make a room "full" for 150 s.
- Done when: signal limits are per person and target pair (a few offers per minute per pair); the wait cooldown is
  keyed by person / IP hash; "full" counts joined members and unjoined sockets close after ~15 s.
- Tests: e2e (`voice.mjs`, `wait.mjs` additions; unjoined sockets closed).
- Owner's pick: none needed.
- Done: 0.9.96.24 (PR below). L2: besides the old per-connection limit, signals (`signal`, `live-signal`) count per
  person (browser, `personSignalLimit` 120 burst / 12 a second) and per pair of people (`pairSignalLimit` 40 / 2 a
  second), so a reconnect no longer refills the budget; `RateLimiter` remembers at most 4000 keys. L3: the 30 s "don't
  make the room wait again" is copied to the person (`waitCooldowns`, from `WaitTracker.cooldowns()` when a wait ends or
  a member leaves) and handed to a new member id of the same browser (`holdOff`). L5: "full" counts joined people
  (`MAX_MEMBERS`) and at most 30 connections waiting for `hello` (`MAX_UNJOINED`); one that has not said `hello`
  15 s after opening (`UNJOINED_MS`) is closed with 4008 `no_hello` on the next arrival and in `pruneStale`. Tests:
  e2e `abuse.mjs` (a burst of 100 signals cut to 40, a reconnect gets 3; a silent socket closed with 4008), `wait.mjs`
  (a reconnect does not reset the cooldown); harness `voice/live.mjs` green; `voice/run.mjs` passes its connection
  checks (its two failing checks fail on main too: the fake-mic energy check with a sine wav and the "free tiles" check
  that predates 6g's one-window default; for the bug hunt).
- Done: 0.9.96.24 (Security housekeeping, 4 Nov 2026; details in the CLAUDE.md "Live" line).

### Security: game rules for every player (L6)
- Severity: low
- Why: any Draw & Guess player can reset or start the game, `undo` re-sends all strokes 8 times a second, the Quiz
  50/50 joker leaks the answer with a second identity, Poker's `people` grows without a cap and anyone can deal.
- Done when: host / opener checks on Draw `reset` / `start` and Poker `start`; `undo` ≤ 1/s; one hidden 50/50 pair
  per question; Poker `people` capped; (optional) game objects accept only a short-lived ticket from the room.
  Review 3 (R3-8): game, draw, quiz and poker objects accept `hello` only once per connection, as the room does.
- Tests: e2e `draw.mjs`, `quiz.mjs` and a Poker e2e case.
- Owner's pick: none needed.
- Done (0.9.96.25): Draw & Guess `start` / `reset`, Quiz `start` and Poker `start` only from the game's host (the first
  player / seat still connected; the same person who picks the settings, `not_host` otherwise; the Start button is
  dimmed for the others and the note says "X picks the settings and starts the game"); Draw `undo` has its own limiter
  (`RateLimiter(3, 1)`); the Quiz 50/50 reuses the pair already hidden for that question; Poker keeps at most
  `MAX_PEOPLE` 60 people (the longest-unseen without a seat or a connection go); game, draw, quiz and poker objects
  answer a second `hello` on a connection with `bad` (R3-8). Not done (optional in the card): a room ticket for game
  objects. Tests: e2e `draw.mjs` (host start / reset, second hello, undo burst), `quiz.mjs` (host start, second hello,
  one 50/50 pair), `poker.mjs` (host deals).
- Done: 0.9.96.25 (with R3-8) (Security housekeeping, 4 Nov 2026; details in the CLAUDE.md "Live" line).

### Security: small hygiene fixes (L7, L8)
- Severity: low
- Why: the TikTok resolver's later hops may use `http:`, another port or user-info; recaps older than 90 days stay in
  storage until read; the room's reset leaves in-memory tokens that are written back.
- Done when: every TikTok hop needs `https:`, no port, no user-info, and bodies are cancelled; recaps are pruned in
  the alarm / on load; `deleteAll` also clears `tvTokens`, `memberIds`, `counted`.
- Tests: unit for the TikTok URL check; e2e recap test.
- Owner's pick: none needed.
- Done (0.9.97.1): every TikTok redirect hop must pass `isTikTokHop` (shared `media.ts`: `https:`, no port, no
  user-info, a `tiktok.com` host) and each answer's body is cancelled; saved recaps past `RECAP_MAX_AGE_MS` leave
  storage when the room object loads and on every alarm (`pruneRecaps`, shared `freshRecaps`); the empty-room reset also
  clears `tvTokens`, `memberIds` and `counted`. Tests: unit `media.test.ts` (`isTikTokHop`), `recap.test.ts`
  (`freshRecaps`; a live 90-day e2e is not practical); full local e2e green.
- Done: 0.9.97.1 (Security housekeeping, 4 Nov 2026; details in the CLAUDE.md "Live" line).

### Privacy: a privacy link where people join (L9)
- Severity: low
- Why: the policy is only in the footer, which phones, the film page overlay and the Shorts view hide.
- Done when: the join card and the settings / ⋯ menu link to `privacy.html` in the page's language.
- Tests: phone harness check for the link.
- Owner's pick: none needed.
- Done (0.9.97.2): "🔒 Privacy" (`data-privacy-link`, `/privacy.html?lang=<page language>`) under the join card's
  button (`#join-privacy`), in the profile menu next to Help (`#profile-privacy`) and last in ⋯ More (computer and
  phone, `room-more.ts`, presses `#profile-privacy`, an anchor, so the film page's overlay lets it open). Tests:
  harness `room-more` (join link + ⋯ list + phone order), `phone` (⋯ has the privacy tile).
- Done: 0.9.97.2 (Security housekeeping, 4 Nov 2026; details in the CLAUDE.md "Live" line).

### Repo: dependency and workflow hygiene (L10)
- Severity: low
- Why: `npm audit` reports dev-only advisories in `undici` (via `wrangler`), there is no Dependabot, the workflow has
  no `permissions:` block, and there is no `SECURITY.md` (ROADMAP §3).
- Done when: `wrangler` updated and `npm audit` clean; `.github/dependabot.yml` (npm + actions, weekly);
  `permissions: contents: read` in `test.yml`; `SECURITY.md` with the contact address; owner turns on branch
  protection and secret scanning for `main`.
- Tests: CI green; `npm audit` 0.
- Owner's pick: needed only for the GitHub settings. Planner, 2 Nov 2026: on a private repo with GitHub Free,
  branch protection / rulesets and secret scanning are not available (paid plans, or free once the repo is public);
  the owner turns on the free parts (Dependabot alerts + security updates) now; branch rules come with the public repo
  or a GitHub Pro decision.
- Done (0.9.97.3): `npm audit fix` (wrangler 4.151 → 4.157, its miniflare / undici with it), `npm audit` 0;
  `.github/dependabot.yml` (npm with dev tools grouped, GitHub Actions, weekly); `permissions: contents: read` at the top
  of `test.yml`; `SECURITY.md` (the publisher address, what to send, 7-day answer, scope). Left for the owner: Dependabot
  alerts + security updates in the repo settings (STATUS hand tests).
- Done: 0.9.97.3 (Security housekeeping, 4 Nov 2026; details in the CLAUDE.md "Live" line).

### 6d. Fix: an empty side column in YouTube fullscreen (owner's bug, 3 Nov 2026; after 6b, before 6c)
- Why: owner's screenshot: in YouTube fullscreen the column from card 2a (`#fs-side`) stays as a wide empty strip
  when there are no notes, cameras or messages, pushing the video left.
- Done when: the column takes space only while it has something to show (notes / camera tiles; messages without making
  the video jump on every toast), else the player is full width beside the resting rail; still nothing over the player.
- Tests: harness: fullscreen with nothing to show → player ≈ full width; camera on → column appears; fails first.
- Owner's pick: none needed.
- Done: 0.9.93.20 (https://github.com/alperenakturk/screen-with-me/pull/150). `room.ts` `updateFsSide`: `.theater.fs-side-open` only while `#fs-side-notices` shows
  a note, the camera box is up or a message toast is on screen (a message keeps it `SIDE_LINGER_MS` 8 s, so a chat
  doesn't make the video jump); closed, the player's `right` is just the rail's gutter and the column fades out (0.22 s).
  Test: `scripts/harness/yt-room/run.cjs` (fullscreen with nothing to show: no column, player full width; a message
  opens it; when the messages are gone it closes again; failed on 0.9.93.17) and `cam-fs` (YouTube fullscreen: the
  cameras are in the column).

### 15. Home page, nicer and "works on your phone" (0.9.94, owner's request)
- Why: owner, 2 Nov 2026: improve the home page; it should show it works on a phone too and feel less like a
  screenshot.
- Done when: the direction the owner picks is built (Planner prepares an option page with 2–3 directions); the hero
  shows a computer and a phone in the same room; EN first, TR; fits without scrolling on the first screen at
  1366×768; the phone home (0.9.92.5 app start screen) is unchanged unless the pick says so; Lighthouse performance
  not worse than today.
- Tests: harness screenshots at 1920, 1366, 1024, 390 px; no console errors; owner's hand test.
- Owner's pick (2 Nov 2026, https://claude.ai/artifact/FVzrwoffrJPB5atVv2xQfn): hero **A "two screens, one moment"**
  (a laptop and a phone side by side, the same video moving at the same second, a sync line between them, chat bubbles
  passing from one to the other; the slogan stays); **gently alive** motion (the video runs, bubbles drift; still with
  `prefers-reduced-motion`); right under it **a strip of 3 short features** ("No app" · "Together in voice and
  camera" · "Games in the room"), the theme picker after it; **"Continue where you left off" as one thin line above
  the title** (card 5's overflow fix goes with it).
- Done: 0.9.93.19 (PR below). `home.ts` `.home-preview.two-screens`: a laptop (`.ts-laptop`) and a phone (`.ts-phone`)
  draw the same scene and run one shared progress animation (the same second on both), a dashed sync line with a moving
  dot between them (`.ts-sync`), my message drifting over the laptop and a friend's answer passing over to the phone
  (`.ts-bubble`), faces under the laptop; everything stands still with `prefers-reduced-motion`. `.home-strip`: "No app"
  · "Together in voice and camera" · "Games in the room" (EN + TR) between the hero and the theme picker. The phone
  home (app start screen) is unchanged: the strip is hidden there like the rest of the introduction. No new images
  or scripts (CSS only), so the page weighs the same. Test: new `scripts/harness/home/run.cjs` (49 checks: 1920, 1366,
  1024 and 390 px in EN + TR, hero fits the first screen, laptop + phone + sync line, the two progress bars in step,
  strip under the hero, phone home unchanged, no sideways scroll, no console errors, reduced motion).

### 6b. Settings sections opened alone are squeezed (owner's bug, 3 Nov 2026; after card 2b)
- Why: since 0.9.93.13 (card 6) ⚙️ → My screen and the ⋯ More sections (film time, save, rules) put the section into
  the hidden section list's narrow column: rows wrapped word by word, the right side of the dialog was empty and the
  list scrolled inside (owner's screenshot).
- Done when: alone, the section uses the whole dialog, rows keep the title + description + switch layout, nothing
  scrolls inside at 1366×768; a harness measures it and fails on the old main first.
- Done: 0.9.93.18 (PR below). `#settings-dialog.solo .settings-window` is one column (620 px wide, as tall as its
  content up to the window). Test: new `scripts/harness/settings-solo/run.cjs` (48 checks: every solo section, EN + TR,
  1366×768 and 1920×1080: the section's width, no row title over 2 lines, no inner scroll; 36 of them failed on the old
  main).

### 2b. Film page: the rail opens and closes at the edge (owner's B, 3 Nov 2026; after card 8)
- Why: the owner's pick on https://claude.ai/artifact/AKcDGhoFsNjhQryjhukfeD (B, his original wish): the film page's rail
  should come and go like the site's, never over the film.
- Done when: the mouse at the film's right edge opens the column and the film narrows to make room; the mouse leaving
  closes it and the film widens again; smooth, and a mouse passing by doesn't make the film jump.
- Done: 0.9.93.17 (PR below). Resting film = a 14 px gutter of our overlay (`#rail-edge` hears the mouse there); opens
  after 140 ms at the edge, closes 450 ms after leaving; the film follows the player's `right` transition (layout
  reported every step and at `transitionend`). Film-page specifics: the overlay often never hears the mouse leave, so
  the film frames' moves count as leaving, a stale `:hover` no longer holds the rail, and Chrome's replayed last
  position after the film widens is ignored. Test: `scripts/harness/embed/run.mjs` under `xvfb-run -a` (headful, real
  mouse: opens at the edge, film narrows, closes on the film and widens, a passing mouse doesn't open it, the rail's
  windows still work); headless runs pin the rail and skip those checks (headless Chrome misroutes the mouse there).

### 8. Extension permission explainer (0.9.94, with the Help page; from Research)
- Why: scanners rate "all websites" access as critical; users and guides struggle with "read and change site data";
  trust is a top complaint (Teleparty, Rave). Details: `research/newcomers-help-shorts.md` §3.
- Done when: the extension page and the "Filme git" card say in two plain lines why the extension asks for every site,
  that it does nothing outside a room, and link to the FAQ answer; the same text is ready for the store's permission
  justifications (ROADMAP 0.9.97).
- Tests: harness / e2e that the text and link are present (EN + TR).
- Owner's pick: none needed. Owner agreed 2 Nov 2026.
- Done: 0.9.93.16 (PR below). Two plain lines (EN + TR) with a link to `help.html#permissions` ("What it can and
  cannot see"): on the extension page under "What does it do?" (`#why-all-sites`, `#why-all-sites-tr`) and on the "Go
  to the film" install card (`.external-why`, i18n `externalWhy` / `externalWhyMore`; under 760 px tall only the link,
  so the card never overflows its box). The same text is ready as the store's short permission note
  (`docs/internal/web-store.md`, next to the `<all_urls>` justification). Test: `scripts/harness/help/run.cjs` (now 37
  checks: both languages on the extension page and the card, the link, the card fits at 1366×768 and 1024×640).

### 7. Help / FAQ page, English + Turkish (0.9.94 "Next" 2)
- Why: newcomers and store reviewers need one place for "how does it work", the extension's permissions and
  troubleshooting (voice does not connect, hotspot, Brave shields, autoplay).
- Done when: `/help` (EN, `?lang=tr` for Turkish, like `privacy.html`) with sections: how it works, the extension and
  why it asks each permission, voice / camera / streams, phones, troubleshooting (links to `/baglanti`), privacy
  summary, in the order users ask first (Research §2–3: 3 steps, who needs the extension, what it can and cannot
  see, "not in sync / video not found" checklist, connection, phones, voice and IP); in-product hints link to their
  answer; linked from the footer, the profile menu, the phone ⋯ sheet and the extension page; same numbers as the
  code (limits, retention); a non-Turkish reader understands the English text (0.9.94 gate).
- Tests: static page check in a harness (loads, both languages, every in-page link resolves, CSP has no errors);
  a "same numbers" spot check against `protocol.ts` limits.
- Owner's pick: none needed (Claude writes it; the owner reads the Turkish version).
- Done: 0.9.93.15 (PR below). `apps/web/public/help.html` (EN, Turkish with `?lang=tr` or the saved language, like
  `privacy.html`): how it works (3 steps), who needs the extension, what the extension can and cannot see (each
  permission), not in sync / video not found, can't connect (links `/baglanti`), voice / cameras / streams and the IP
  note, phones, privacy in short, contact. Linked from the footer, the profile menu (❔ `#profile-help`), ⋯ More on
  the computer and the phone ("Help and FAQ"), the extension page's footer and the "can't reach the room" card
  (`#connection`). `lang.js` maps a section link to the Turkish block's `-tr` id. Test: new
  `scripts/harness/help/run.cjs` (29 checks: served with the real `_headers` CSP, no errors in both languages, every
  contents link resolves and scrolls, no sideways scroll on a phone, the numbers match `protocol.ts` / `room.ts`, the
  room's links in both languages, ⋯ opens it in a new tab).

### 6a. Privacy: YouTube privacy-enhanced embed, loaded only when needed (H2; 0.9.94, before the Help page)
- Severity: high
- Why: the player uses `www.youtube.com` and the API is preloaded on every room page, so YouTube sets cookies before
  anyone chose a video, while the policy says "none of their cookies"; this also matters for the YouTube API audit.
- Done when: `YT.Player` uses `host: 'https://www.youtube-nocookie.com'`, `iframe_api` loads only when a YouTube item
  is about to play, and the policy describes the YouTube embed like the TikTok one.
- Tests: harness (no request to `www.youtube.com` on a room page with nothing playing; YouTube plays from the
  no-cookie host); existing room / Shorts harnesses; owner's hand test of YouTube playback.
- Owner's pick: none needed.
- Done: 0.9.93.14 (PR below). `players/youtube.ts`: `YT.Player` with `host: 'https://www.youtube-nocookie.com'`; the
  room no longer preloads `iframe_api` (it loads with the first YouTube item; the TV test page still loads it when it
  tests YouTube). Privacy policy: a "YouTube videos" section (EN + TR, like TikTok's), date 3 November 2026. Test: new
  `scripts/harness/yt-privacy/run.cjs` (no request to youtube.com / ytimg.com in a room with nothing playing, computer
  and phone; the player iframe is youtube-nocookie.com/embed; the API loads with the first video). The cloud's proxy
  blocks youtube-nocookie.com, so the YouTube harnesses route it to www.youtube.com (`scripts/harness/via-youtube.cjs`);
  real browsers use the no-cookie host.

### 6. Simplify the room (0.9.94 "Next" 1)
- Why: a newcomer sees too much at once; Research found every competitor's first room view is player + add a video +
  invite (`research/newcomers-help-shorts.md` §1).
- Done when (owner picked C + D): one "⋯ More" menu with the same items and order as the phone's ⋯ sheet (film time,
  save room, recap, shortcuts, sync test, room rules); the settings dialog keeps "My screen"; until the room's first
  video plays the room shows only add a video, invite, chat and join voice (the rest appears for everyone when
  something plays, or under ⋯); every feature reachable in ≤ 2 clicks; built after card 2 (the rail is the base);
  `store/src/room.html` updated; no scrollbars at 1024×640; first-tips still find their anchors.
- Tests: harness checks (every moved item opens from its new place; empty vs playing room, computer + phone);
  `phone`, `yt-room`, `room-extras`, `invite` harnesses still pass; owner's hand test.
- Owner's pick: C + D (2 Nov 2026, https://claude.ai/artifact/9AJXCNuwBojdibzZaX1baw).
- Done: 0.9.93.13 (PR below). C: `ui/room-more.ts` `roomMoreItems` is the one list (🎮 games, ⏰ film time for the host,
  💾 save, ✨ recap, ⌨️ shortcuts on a computer, 🧪 sync test (dimmed while something plays: it would replace it), 👑
  rules); the computer's `#room-more` ⋯ right of Invite opens it as a menu (`createRoomMoreMenu`), the phone's ⋯ sheet
  shows the same tiles in the same order after its invite / queue / people; the settings dialog opens one section
  alone (`open(section, solo)`, `#settings-dialog.solo` hides the section list), ⚙️ = "My screen" only; recap and
  shortcuts left the profile menu; ⋯ → Games opens the games hall under ⋯ through an invisible `#more-game` anchor (an
  `extraButtons` of the games stage). D: `.room.fresh` until the room's first item (any `state.item`), on a computer
  the rail, Share, the queue / people tabs and the empty card's sync test are hidden. Tests: new
  `scripts/harness/room-more/run.cjs` (fresh vs playing, every ⋯ item opens, ⚙️ solo, 1024×640, phone order);
  `one-rail` (a fresh room has no rail), `phone` (tiles by name), `yt-room`, `room-extras`, `invite` pass;
  `store/src/room.html` has the ⋯.

### 5. Home page: "Continue where you left off" overflows (0.9.93, owner's bug)
- Why: owner, 2 Nov 2026 (screenshot): a long video title runs out of the card under the room preview.
- Done when: the card's lines are one line each with an ellipsis (full title in `title`), the card never overlaps the
  preview at any width from 860 px up, and on phones.
- Tests: a harness check with a 200-character title at 1920, 1366, 1024 and 390 px; owner's hand test.
- Owner's pick: none needed.
- Done: 0.9.93.12 (PR below), in the shape the Planner gave (so card 15 only restyles around it): one thin line above
  the title (`.home-continue`, a pill; the whole line `a.continue-link` back into the room, cut with an ellipsis, the
  full text in its `title`; ✕ forgets it). Test: `room-extras` checks a 200-character title and room name at 1920, 1366,
  1024 and 390 px (one line, inside the left column, above the title, never over the preview).

### 4. Invite window: a real WhatsApp button and a QR tab (0.9.93, owner's feedback)
- Why: owner, 2 Nov 2026: the WhatsApp button shows a speech-bubble emoji; the QR text "A friend next to you can scan
  it with their phone's camera" reads badly.
- Done when: the WhatsApp button carries WhatsApp's own glyph (inline SVG, green as in WhatsApp's brand guidelines for
  share buttons, text "WhatsApp"); the window has two tabs "Link" and "QR"; the QR tab shows only the QR code (big)
  with "Copy image" (PNG to the clipboard, falls back to download) and no explanation sentence; EN + TR; fits without
  scrolling at 1024×640 and on a phone.
- Tests: `invite/run.cjs` updated (+ tab switch, copy image, no scroll); owner's hand test.
- Owner's pick: done (owner's words); the WhatsApp glyph follows WhatsApp's brand rules.
- Done: 0.9.93.11 (PR below). `ui/invite.ts`: tabs "Link" / "QR code" (`.invite-tabs`, `role=tablist`); the WhatsApp
  button carries WhatsApp's glyph (Simple Icons path, CC0, inline SVG) on WhatsApp green #25D366 with dark text for
  contrast; the QR tab shows the code big (`min(240px, 42dvh, 70vw)`, white frame) and "Copy image" (`qrPng`: 512 px
  PNG via a canvas → `ClipboardItem`; without an image clipboard it downloads `screenwithme-invite-qr.png`); the old
  explanation sentence (`invite.qr`) is gone; EN + TR. Test: `invite/run.cjs` (glyph + green, tabs, the QR tab's only
  text is "Copy image", a PNG on the clipboard, both tabs without scrolling at 1024×640, the QR tab on an iPhone 13).

### 2a. Nothing of ours over the YouTube player by itself (owner picked D, 2 Nov 2026; with card 2)
- Why: the same rule covers the see-through `#rail-edge` strip over the player's right edge, flying emojis over the
  video in the room view, the "3-2-1" countdown and notes over the video, and the dock / toasts / cameras over a YouTube
  player in fullscreen. Details and a recommendation per item (split layout: cameras and messages in a column
  beside the player, also in fullscreen): `research/youtube-overlay-rail.md` "Follow-up (Job 3)".
- Done when: the owner's D below is built; a harness asserts that, with nobody dragging anything, no element of ours
  intersects the YouTube iframe's box in the room view, Shorts view and fullscreen (popups only while open).
- Tests: harness overlap check in the room view, Shorts view and fullscreen.
- Owner's pick (2 Nov 2026, https://claude.ai/artifact/S9PHD4qRh8uaM2ehzHka6T): **D, like Watch2Gether**: on YouTube
  nothing of ours sits over the player by itself: `#rail-edge` goes (the edge is found from a thin gutter beside the
  player + document mousemove), flying emojis rise beside the video from the sender's face, the 3-2-1 countdown and
  notes sit above the video or in `.yt-notices`, in fullscreen the player shrinks for a side column with the camera
  strip (1–4 tiles) and the newest messages; automatic tile columns and reset positions never land on the player.
  Allowed: the person drags a camera window over the player themselves, and our popups (emojis, ⋯, settings) may
  open over it while open. The small remaining audit risk is accepted in writing (this card). Video files and film
  pages keep today's behaviour.
- Done: 0.9.93.10 (PR below). YouTube only (video files and film pages unchanged): `#rail-edge` moved off the player
  into a 14 px gutter beside it (`--edge-gutter`, the resting player ends there); emojis rise from the sender's face
  (`reactions.showFrom` + `reactionAnchor`, brought back from 0.9.92.9; with the side panel hidden or in fullscreen from
  the rail's 😀, which opens for a moment via `fullscreen.showRail()`); the 3-2-1 countdown is one of the notes
  (`NOTICES`, a card above the message box); fullscreen on a computer (`.theater.yt-fs`) has a column `#fs-side`
  between the player and the rail with the notes (`#fs-side-notices`), the cameras (`cam-float.ts` `sideColumn()`:
  automatic tile places, the pill and the one window default there; a place the person dragged is kept) and the
  newest messages at its bottom; "who paused" is hidden there. Tests: `yt-room` checks nothing of ours meets the
  YouTube frame resting, in the room view, fullscreen and the Shorts view (plus emojis, notes, messages, the gutter);
  `cam-fs` checks both camera layouts sit in the column in YouTube fullscreen. Also: `draw.mjs` waited for the words
  but read the previous state (the server sends `choices` just before `state`; live they can arrive apart): it now
  waits for the next round's "choose" state (0.9.93.9 deploy, first-attempt failure).

### 2. One rail everywhere: empty room and the film page (0.9.93 "Now" 1, owner's request)
- Why: owner, 2 Nov 2026: an empty room still shows the old bar under the video (😀 React, Games, Sync, 1×, ⇥, ⛶), and
  the extension's film page shows that bar and a rail at the same time. He wants the same right rail on every page:
  empty room, YouTube, video files, the film page; no bar under the video anywhere on a computer.
- Done when: on a computer the toolbar under the video is gone in every state (empty room, YouTube, file, test, film
  page in the shell); everything it held is in the rail or its ⋯ (Games, Pin, Sync, speed, Next, side panel / cinema
  mode, fullscreen); the empty room's rail shows only what makes sense with no video (😀, 🎮, 🎙 / 📷, ⋯, ⛶ dimmed);
  the rail's look follows Research's verdict "Rail look on YouTube": allowed → the film page's translucent rail over
  the video's edge everywhere; not allowed → everywhere (film page too) a rail that opens and closes, placed by the
  video's size, never covering the video; phones unchanged; `store/src/room.html` copy updated.
- Tests: `yt-room`, `embed/run.mjs` (film page: no toolbar, rail islands), `phone/run.cjs` still pass; new checks for
  the empty room; owner's hand test on the site and the film page.
- Owner's pick: done (one rail everywhere). Research verdict (2 Nov 2026, `research/youtube-overlay-rail.md`): an
  overlay on the YouTube player is **not allowed** (Required Minimum Functionality "Overlays and frames"), so the owner's
  rule applies: everywhere, the film page too, the rail opens and closes beside the video, placed by the video's size,
  never covering it. Extra test: `embed/run.mjs` checks the rail's box never intersects the film video's box.
- Done: 0.9.93.9 (PR below). The rail (`fs-dock`) is now on every computer page: `renderDock` also docks with no player
  (`rail-bare`: the empty room or a film card on the site, always out, 📌 / ⛶ dimmed) and marks every docked theater
  `side-rail`, so the YouTube column rules apply to all players (the video / empty card / overlays end at the rail,
  never under it). The toolbar under the video is hidden on the film page too; there the rail is a column that stays
  out (`railFixed`: the film is fitted once, left of it, instead of on every edge visit), ⋯ is back (speed, sync, next;
  not the side-panel item) and 🎮 is on it; the hole and its islands are the `#player` box left of the rail. Video files
  and the sync test follow YouTube: the rail comes at the right edge and the video makes room. Tests: new
  `scripts/harness/one-rail/run.cjs` (13 checks: empty room, file, fullscreen, sync test), `embed/run.mjs` (no toolbar,
  rail beside the film's video box in the room view and fullscreen, stays out while the film plays), `phone/run.cjs`,
  `yt-room`, `sound`. `store/src/room.html` shows the rail.

### 1a. Security: the HTTP fallback must not be able to crash a room (H1, M1; Planner: right after card 1)
- Severity: high
- Why: one person with the room link can reset the room's Durable Object (everyone drops) with a chunked POST body
  that is read uncapped, or with fallback sessions that never poll while repeated `hello`s queue every sticker and
  chat image (16 MB allowed per session).
- Done when: fallback POST bodies are read as a stream and stopped at `SEND_BODY_BYTES` (no body read for
  `open` / `close`); `QUEUE_BYTES` is 2–4 MB and the total per `PollHub` is capped; a session that does not poll within
  ~10 s of `open` is closed; a second `hello` on a joined connection is refused (or may not change the `cid`).
- Tests: e2e (chunked oversize POST → 413 and the room still answers; a session that never polls is closed; a second
  `hello` is refused), `fallback.mjs` and the hotspot harness still pass.
- Owner's pick: none needed.
- Done: 0.9.93.8 (PR below). `send` bodies are read as a stream and stopped at `SEND_BODY_BYTES` (`readCapped`; other
  bodies are cancelled unread); a session may queue 11 M characters (one full join into a room with 24 custom emojis +
  12 chat images is ≈ 10.1 M, so 2–4 MB would have closed real joins) and all sessions of an object 24 M together
  (`HUB_BYTES`); a session that has not polled 10 s after `open` is closed (sweep every 5 s); a second `hello` on a
  joined connection gets `bad_message`. Tests: `fallback.mjs` (chunked 2.5 MB body → 413 and the room still answers,
  a never-polling session closed after 10 s, second hello refused), hotspot harness.

### 1b. Security: cap queue votes (M1; with 1a)
- Severity: medium
- Why: `voters` grows without a cap and without checking the voter is present; with rotated browser ids it can pass
  the storage value limit and freeze the room's queue.
- Done when: voters per item are capped (e.g. `MAX_MEMBERS`) and only people in the room count; the second-`hello`
  fix from the card above is in.
- Tests: e2e (many votes from one connection with changing ids count once / stay capped).
- Owner's pick: none needed.
- Done: 0.9.93.8 (same PR). Votes keep only people in the room (pruned on every vote) and at most `MAX_MEMBERS` per
  item. Test: `fallback.mjs` (rotated ids count once, a second person adds one, back to 1 when they leave).

### 1. Fix: the rail never hides in YouTube fullscreen (0.9.93 "Now" 1, owner's bug)
- Why: owner, 2 Nov 2026 (screenshot, after 0.9.93.5): in fullscreen, with the mouse moved to the middle of the video,
  the right rail (💬 😀 📌 🎮 🎙 📷 ⋯ ⛶, mic and camera red because not in voice) stays however long he waits.
- Done when: in fullscreen and in the window the rail rests (`.dock-idle`) `HIDE_MS` after the mouse leaves the right
  edge, whatever was pressed before (rail buttons, Esc, shortcuts, emoji, the message box empty); root cause written in
  `STATUS.md`; the same check on the film page's rail.
- Tests: a `yt-room` harness check that fails on 0.9.93.5 first (enter fullscreen, move to the centre, wait 1 s →
  rail hidden), also after pressing 🎙 / 📷 outside voice and after ⋯ → Esc; owner's hand test.
- Owner's pick: none needed.
- Done: 0.9.93.7 (PR below). Root cause: a touch-screen laptop reports a coarse primary pointer, so the room took it
  for a tablet (rail always on screen by CSS, and a pressed rail button's focus held it in the non-edge mode). A mouse
  anywhere now keeps the computer behaviour (`hasMouse()`), focus only holds the rail for keyboard users, the hover
  flag is double-checked. `yt-room` (simulated touch laptop, fails on 0.9.93.6) and `embed/run.mjs` checks pass.

### Phone: next speed steps (0.9.93 "Now" 2)
- Why: the phone room should open and react fast on mid-range phones.
- Done when: voice / stream / TV code loads only when needed, phones get a lighter stylesheet, and an automatic phone
  speed test (4× slower CPU) runs against the built site with agreed budgets.
- Tests: the speed test itself in CI; `scripts/harness/phone/run.cjs` still passes.
- Owner's pick: none needed.
- Done: 0.9.93.6 (PR below). Lazy: TV room + remote + `tv.css`, invite window + QR, first-time tips, image tools. Room
  page JS 142.1 → 134.5 kB, CSS 35.7 → 34.0 kB gzipped; `scripts/size-budget.mjs` in CI; phone speed test
  `scripts/harness/phone-speed/run.cjs` (4× CPU, 4G): home 556 / join 478 / in room 369 ms. Voice / live stay in the
  room chunk; a phone-only stylesheet was not worth it (most rules shared). Phone harness passes.

### Root cause of the live e2e first-attempt failures
- Done: https://github.com/alperenakturk/screen-with-me/pull/113, https://github.com/alperenakturk/screen-with-me/pull/114
  (deploys restarted test rooms mid-test; the deploy job now waits for the new version).

## Moved 15 Nov 2026 (shipped 0.9.97.127–.136)

### SRC1. A "⠿ Sources" picker beside 🔍 Search: YouTube, Vimeo, search the web (owner, 14 Nov 2026; lane A)
- Why: the owner wants people to find a video without leaving Sidelit. Research (`research/competitors-how.md`) checked
  which sources are legal. The owner picked only these three: "only Vimeo, YouTube and search the internet; no archive
  stuff". Voice/camera servers (SFU) stay for later.
- What:
  - A ⠿ button beside the search box (computer room and the phone's 🔍 Search tab) opens a small grid of three tiles.
    The chosen source sticks per device.
  - **YouTube:** today's search (Data API), unchanged.
  - **Vimeo:** results from the Vimeo API (title, thumbnail, length) through a Worker route that holds the
    `VIMEO_TOKEN` secret. Never call Vimeo from the browser with the token. Rate-limit the route like the other search
    routes. Results play in our existing Vimeo player; only embeddable videos are shown.
  - **Search the web:** opens a new browser tab with a general web search for the typed words (one search engine, no
    "video site" list, no site filters). On return, a "Paste the link" hint focuses the box; a pasted link plays as it
    does today. No in-app browser and no page scraping.
  - No piracy site is named, suggested or special-cased anywhere. We stay a neutral sync tool.
  - Texts in `i18n.ts` and `i18n-tr.ts`; CSP gets only the hosts actually needed (Vimeo API through the Worker, so
    likely none in the page).
- Done when:
  - Each tile works on a computer and on a phone, in EN and TR.
  - Vimeo search returns and plays.
  - With the Vimeo secret unset, the Vimeo tile shows "not available yet" and nothing breaks.
  - Search the web opens one tab with the words in it.
  - Test Lab hook `sources.state` reports the chosen source and the last search.
- Tests: Worker unit tests for the Vimeo route (validation, cap, rate limit, no token leak); e2e search → play with a
  stubbed Vimeo answer; phone and computer harness for the grid; `check-texts`.
- Owner's step (when lane A asks): a free Vimeo developer app and its access token, saved in KeePass and added as a
  secret. The Planner gives the exact entry name and where to put it at that moment.
- Owner's pick: "only Vimeo, YouTube and search the internet" (Planner chat, 14 Nov 2026).
- Done: https://github.com/alperenakturk/screen-with-me/pull/443 (0.9.97.136)

### PH1. An app-like phone room: bottom tabs, one input row, chat sideways, join sound in step (owner, 13 Nov 2026; lane A)
- Why: on a phone, everyday actions hide behind the ＋ and ⋯ sheets (search a video is 2 taps away, games 3), the
  sheets repeat what Settings already has, and the join sound comes out of sync. The owner asked which phone features
  are needed, showed a competitor app's phone layout ("bottom tabs, one input row; do it our own way") and asked for a
  design pass ("more basic, fast, matching the PC").
- Spec: `docs/internal/design/phone-room.md` (Design, PR #422), **option A**, picked by the owner. Phone layout only
  (`html.ph-room`); computers and tablets are unchanged, and no feature code is deleted (things move or hide).
- What:
  - **Bottom tab bar** (`role=tablist`, the computer's `.tab` look): 🎬 Room · 🔍 Search · 🎮 Games · 👤 Me. Four
    panels, no router.
  - **Room tab:** the video, then a strip with the faces (tap → People + Invite) and 📌 Pin · ⏩ Speed · 🔄 Sync ·
    ⏭ Skip, then the chat with activity lines inline in italics, then ONE input row: 🔗 Invite · box · 🎙 · 📷 · 😀.
    ➤ swaps in for 🎙📷 while typing; 😀 holds the reactions and 🖼 Send an image. The ＋, ⋯ and Add-a-video sheets go.
  - **Search tab:** our own search / link box and results with thumbnails, plus "Up next" (the queue). It borrows
    `#media-form` and calls the same code as `openAdd()`.
  - **Games tab:** the games hall as a list (tables, then side games).
  - **Me tab:** Profile + Settings as grouped cards, each row a toggle or ›, with a one-line help text. It includes
    Save the room, Room rules, Film time (host), Theme, Sound & camera, Language, Help, Privacy and Terms.
  - **The owner's earlier picks stay, inside A:**
    - the 🧪 Sync test is gone from the phone (the Test Lab keeps it);
    - Recap only in Me;
    - the empty room says "🔍 Search a video" (goes to the Search tab) and "🔗 Invite";
    - sideways with a video: video + a column of ⛶ Watch fullscreen, 💬 and 🎙, with the tabs and input row hidden;
    - Shorts upright: the 9:16 video fills, and the feed becomes a 💬 sheet with a count;
    - the phone home page has no extension box.
  - **Fast:** no blur, shadow or grip on sheets; one 44 px radius-10 button shape; `room.css`'s phone section gets
    smaller (the md's rule table: about 26 rules out, 22 in).
  - **Join sound in step:** today `playIntro()` runs on the server's `welcome`, and `intro-sound.ts` makes a fresh
    `AudioContext` that waits at most 250 ms for `resume()`, so on a phone the sound comes late or not at all.
    - Unlock or reuse the shared context on the "Enter room" tap.
    - Start the picture and the sound from one clock: once the context is running, or the picture alone, never the
      sound late.
  - Nothing goes over the YouTube player.
- **Phone essentials** (owner, 13 Nov 2026, later the same day: "make the phone version more optimized and basic,
  many features can go; later we point to the app"). The Planner decided the list:
  - The phone keeps the essentials:
    - the video in sync, plus Search and Up next;
    - chat with images and reactions;
    - 🎙 and 📷 (flip included);
    - Invite and People (the host's kick and ban stay);
    - 📌 Pin, 🔄 Sync and ⏭ Skip;
    - the Games tab (tables and side games);
    - the Shorts view's bar.
  - These leave the phone (still on computers and tablets):
    - ⏩ Speed (this overrides the earlier "kept" note);
    - the camera size presets;
    - ✨ Recap and its history;
    - ⏰ Film time (setting it; a set time still shows as the banner);
    - editing 👑 Room rules (the rules still apply);
    - font choice and picture themes (the colour themes stay);
    - the Shorts ⋯ ♾ Feed and 🔁 Loop;
    - the first-time tips (the tabs make them unnecessary);
    - starting a screen share.
  - The Me tab is only: name + avatar, theme colour, language, sounds on/off, "check before joining voice", Save the
    room, Help, Feedback, Privacy, Terms.
  - **Note for phones and tablets.** It shows on touch devices without a mouse (`device.ts`, no sniffing): one small
    muted line under "Enter room" on the join card, and under "Create room" on the home page. It is not a pop-up and has
    no close button. Text (`i18n.ts` / `i18n-tr.ts`):
    - EN: "Sidelit is made for computers. Phones and tablets get the essentials; an app for them is on the way."
    - TR: "Sidelit bilgisayar için tasarlandı. Telefon ve tablette temel özellikler var; onlar için uygulamamız
      yolda."
    - When the app exists, the same line becomes the link to it (PWA1 / later Play).
- Done when:
  - On a phone each tab is one tap, and the four tabs fit at 360 px in Turkish.
  - The input row works: typing swaps in ➤, 😀 sends a reaction and an image.
  - Search adds and plays a video.
  - The Me tab holds exactly the essentials list; the phones-and-tablets note shows on touch devices only.
  - Sideways and Shorts behave as in the spec.
  - The intro sound starts with the picture or not at all.
  - The Test Lab hook `phoneRoom.state` reports the tab, the input-row state and the visible controls.
  - Nothing changes on a computer or a tablet.
- Tests:
  - `scripts/harness/phone/run.cjs` rewritten with text-based selectors for the tabs and input row.
  - `shorts-rail`, `room-more`, `settings`, `phone-sideways`, `first-tips`, `check-texts` and the size budget.
  - First look: `shots.cjs` phone and phone-land, EN + TR, Night + Matinee + one scene theme.
  - Owner's hand test: the phone room on his own phone.
- Owner's pick: council + Planner review and the owner's answers in the Planner chat, 13 Nov 2026 (removals: the
  duplicates and the sync test; promote: empty-room buttons, chat sideways, no extension box on the phone home page,
  Help); layout option A of `phone-room.md`, 13 Nov 2026. Kept on purpose: 📌 Pin, ⏭ Skip, 🔄 Sync, 💾 Save
  room.
- Done: https://github.com/alperenakturk/screen-with-me/pull/428 (0.9.97.127)

### PH2. Games on a phone: played inside the Games tab, upright only (owner, 13 Nov 2026; W + Game Studio, after PH1)
- Why: the owner wants the phone's games to live in the bottom bar's 🎮 Games tab: pick an idle game (Snack Bar, Window
  Garden, Five Frames) or an online table and play it right there, upright. His words: "every game fits upright; none
  has a landscape mode; nothing happens when the phone is turned."
- What:
  - **W (stage, `games/stage.ts` + the game-window rules in `room.css`):**
    - On a phone (`html.ph-room`) a game opens **inside the Games tab panel**: the video stays on top, and the tab bar
      stays at the bottom. It no longer takes the full screen with a small video in its head.
    - Leaving the tab keeps the game running (a dot on 🎮); coming back shows it again.
    - Tables still pause the video for everyone with the note.
    - The head shrinks to one row: name, "?", Leave / Close in ⋯.
    - **Turning the phone does nothing while a game is open.** No landscape game layout and no sideways room layout;
      the upright column stays, centred and scaled to the height.
    - When the game closes, the room's normal sideways behaviour comes back.
  - **Game Studio (every game's own layout):**
    - Every game (Classics, Sea Battle, Draw & Guess, Quiz, Last Heart, the Duel, Snack Bar, Window Garden, Five
      Frames) has one upright layout that fits the Games tab panel at 360×640 and up, without scrolling (only lists
      that grow scroll).
    - Every game's landscape-only phone rules go (`html.sideways` game rules).
    - The 44 px phone targets and the 13 px text floor hold.
  - Computers and tablets are unchanged.
- Done when:
  - On a phone, every game opens and plays inside the Games tab with the video above and the tabs below.
  - Turning the phone with a game open changes nothing.
  - games-sweep passes at phone sizes for every game.
  - Test Lab hook `phoneGames.state` reports the tab, the open game and its fit.
- Tests:
  - `game-window-head` / `state-matrix` get a phone Games-tab section and a "rotate with a game open" check.
  - games-sweep and game-proportions run at 360×640 and 390×844.
  - Owner's hand test: Snack Bar and one table with a friend on his phone, turning it mid-game.
- Owner's pick: "games in a bottom tab, upright; no landscape mode; nothing happens when the phone is turned" (Planner
  chat, 13 Nov 2026).
- Done: https://github.com/alperenakturk/screen-with-me/pull/434 (0.9.97.130)

### SAFE1. Report a person and "block for me" in the room (owner, 13 Nov 2026, from Research's `research/mobile-app.md`; lane A, after PH1)
- Why: a room has no way to report someone or to stop seeing one person's messages. This matters for safety at 1.0,
  and app stores require it (Apple 1.2). The owner said "yes, before 1.0".
- What:
  - The person menu (computer) and the person sheet (phone, PH1's People) get two rows: **🔇 Block for me** and
    **🚩 Report**.
  - **Block for me** is local only: that person's chat, reactions and images are hidden for you. It is kept per room
    (`me:<room>` style), reversible from the same menu, and sends nothing to the server. Your own messages still reach
    them.
  - **Report** sends a short form (reason chips + optional text, `cleanText`) through the existing `POST /api/feedback`
    path, labelled `report`. It carries the room id, the reported person's shown name, the last few chat lines they
    sent and a time. It never sends `cid`, IP or anything hidden. The server rate-limits it like feedback.
  - Hosts already have kick and ban; Report links to `terms.html#abuse` for the 72-hour process.
  - **Privacy:** reports are new data. `privacy.html` gets a dated "Changes" line in both languages (what a report
    holds, where it goes, how long it is kept).
- Done when:
  - Block hides that person's messages for you only, survives a reload and can be undone.
  - A report reaches the private feedback repository with the fields above and no hidden ids.
  - It is rate-limited.
  - The privacy page is updated in TR and EN.
  - Test Lab hook `safety.state` lists the blocked people and the last report result.
- Tests:
  - Server unit test for the report validation and its cap.
  - e2e: block, then a message from the blocked person is hidden for one client and shown for another.
  - The help harness checks that both privacy languages match.
  - `check-texts`.
  - Owner's hand test: block and report a friend in a real room.
- Owner's pick: "Yes, before 1.0" (Planner chat, 13 Nov 2026).
- Done: https://github.com/alperenakturk/screen-with-me/pull/432 (0.9.97.131)

### PWA1. A better home-screen app (owner, 13 Nov 2026, from Research's `research/mobile-app.md`; B2, after PH1)
- Why: the owner picked "the web app first". It is free and needs no store; Google Play comes after 1.0 and the own
  domain, and iOS only if Play shows demand.
- What:
  - `manifest.webmanifest`:
    - `lang: en` with an English name and description;
    - `id`, screenshots (phone + wide);
    - shortcuts ("Create room");
    - a `share_target` so a YouTube / video link shared from another app opens Sidelit ready to add it.
  - **Wake lock while a video plays**, released on pause or leave (a small module; one call from the room, agreed
    with lane A).
  - **iOS "Add to Home Screen" hint:** once, on the home page, iOS Safari only, dismissible, plain words.
  - Check standalone behaviour: the back button, the theme colour, opening invite links in the installed app.
  - The service worker rule stands: it never caches files.
- Done when:
  - Lighthouse PWA "installable" is green.
  - A link shared to Sidelit from the Android share sheet opens the add box with it.
  - The screen stays on while playing in the installed app.
  - The iOS hint shows once.
  - Test Lab hook `pwa.state` reports installed, wake lock and share target.
- Tests:
  - The manifest is checked in `checks` (JSON fields, English).
  - A harness for share-target URL handling.
  - Owner's hand test: install on his Android phone, share a YouTube link to it, watch with the screen on.
- Owner's pick: "Web app first" (Planner chat, 13 Nov 2026). Later and his to decide: Google Play ($25 once, after the
  domain), push notifications (new data), the iOS store ($99 a year).
- Done: https://github.com/alperenakturk/screen-with-me/pull/433 (0.9.97.132)

### QA1. Faster CI and fewer bugs reaching the owner (owner, 10 Nov 2026: "why do tests take so long, weren't we cutting them? and how are there so many bugs with this many tests?"; B2, ops)
- Why: a PR's CI takes ~15–20 min (the `site` job ~15 min, ~4–5 min of it installing), each main run (deploy + live e2e) ~25 min, and
  releases go one after another, so a small fix needs ~45 min to be live. Harnesses grew with every card. Meanwhile the
  owner still finds bugs in his first minutes: the checks test what each card named, not what a person sees in states
  nobody listed (side panel closed, YouTube room, a 1366 laptop, real mouse hover), and they never judge "looks right".
- Done when:
  1. **Speed:** a measured table of every CI job and step (median of the last 10 runs) in `docs/internal/architecture/`
     (CI section); install time cut (cache `node_modules` / Playwright deps keyed on the lockfile); jobs rebalanced so the
     longest PR job is ≤ 10 min; nothing skipped, no `paths-ignore` (CLAUDE.md), no check weakened. Report before → after.
  2. **State matrix for game windows and the room's right column:** one harness that opens every game in each allowed
     place × {side panel open, closed} × {YouTube, file, no video} × {1366, 1920, tablet} and checks: nothing cut off,
     nothing over a YouTube player, no free window over the video unless dragged, every head button visibly does
     something. Real-mouse checks (hover, drag, resize) run headful under `xvfb-run`.
  3. **A "first look" review before merging any UI change:** the PR attaches screenshots at 1366, 1920, tablet and phone
     of every screen it touched, and a fresh reviewer (a subagent given only the screenshots + CLAUDE.md product rules,
     not the developer's reasoning) lists what looks wrong; the developer fixes or answers each line in the PR. Written
     into CLAUDE.md §9 by the Planner once B2 has the tooling (`scripts/shots.mjs` or similar).
  4. **Fewer, fuller releases:** the Planner batches small fixes into one release per lane where it can (less waiting
     on deploy + live e2e); no change for B2.
- Tests: the new harness in CI; CI timings before/after in the PR.
- Owner's pick: none needed (technical).
- Done: QA1 shipped by B2 in Nov 2026 (CI 12:27 → 8:29, live e2e in 2 shards, canary gate, state matrix, shots.cjs); gate and retry hardened in #435 / #436.

### TH3. Home: a Neon that looks neon, four neutral people, other ideas for the screens (owner, 15 Nov 2026; Design → lane A)
- Why: the Neon home is "not neon at all"; the people under the devices are tied to one culture; he wants other
  ideas for the device screens.
- What:
  - **Neon home:** glow on the wordmark, buttons and device frames on a dark base, so it reads as neon, but calm:
    contrast ≥ 4.5:1, no flashing, soft glow. Other themes unchanged.
  - **The people (every theme):** 4 avatars, 2 women and 2 men, neutral (nothing tied to one nation, culture or
    religion); the line becomes "4 watching · 2 in voice" (both languages).
  - **The screens:** Design proposes 2–3 alternatives to today's sunset (a short preview each) and sends them to the
    Planner as text; the owner picks in the Planner chat; lane A builds the pick. Today's screens stay until then.
- Done when: Neon home and the 4 people are live in every theme; the screen pick is built or the owner kept today's;
  shots reviewed (QA1); contrast check green.
- Tests: `scripts/shots.cjs` home at 4 sizes, every theme; the contrast job.
- Owner's pick: his message with screenshots (Planner chat, 15 Nov 2026); the screens: pending his pick.
- Done: #462 (Developer A2, 16 Nov 2026).

### ST1. Watching a screen share: one button, fullscreen or a free window (owner, 15 Nov 2026; B2)
- Why: the stream viewer has too many confusing controls (fill the screen, frame, shrink, grow).
- What:
  - The stream viewer gets **one** control: "⛶ Fullscreen" ⇄ "🪟 Window".
  - In window mode the stream is a free window that can be dragged anywhere and resized from its corner, keeping its
    shape and its place after a reload, the same way the camera window does.
  - Everything else goes from the viewer: fill, frame, ±.
  - The phone keeps its own sideways behaviour.
- Done when:
  - A viewer on a computer has exactly one toggle.
  - Fullscreen and window both work, and the window drags and resizes smoothly.
  - Nothing goes over the YouTube player.
  - Test Lab hook `stream.view`.
- Tests: the stream harness at 1366 and 1920, a tablet check, and the owner's hand test with a friend's tab share.
- Owner's pick: "one button: fullscreen or a window I can put anywhere; simple" (Planner chat, 15 Nov 2026).
- Done: #451 (0.9.97.139), Developer B2: one ⛶ Fullscreen ⇄ 🪟 Window toggle; a free window on a computer (drag, corner resize, remembered across a reload, beside a YouTube player); phones unchanged; Test Lab `stream.view`; `voice/live.mjs` at 1366, 1920 and a tablet.
### WG2. Window Garden: steady buttons, a few simple new things (owner, 15 Nov 2026; Game Studio 2, after QZ2)
- Why: when texts change, buttons jump; the owner wants the garden nicer to play.
- What: no layout shift (fixed widths, reserved lines, tabular numbers); simple additions: backgrounds to pick, small
  customisations (pots, colours), one or two light mechanics.
- Done when: no button moves while playing (a layout-shift check); the additions live; Test Lab hook `garden.decor`.
- Tests: the window-garden harness with a layout-shift measure; shots.
- Owner's pick: his message (Planner chat, 15 Nov 2026).
- Done: #467 (Game Studio 2): the pot's card keeps one height (nothing moves; harness `garden-steady`), window views,
  pot colours, compost, Water all; Test Lab `garden.decor`.

### QZ2. Quiz: more and harder questions, typed answers, a tournament, more jokers (owner, 15 Nov 2026; Game Studio 2)
- Why: the owner wants more variety and more fun; an answer sometimes needs two clicks.
- What:
  - **Fix first:** an answer registers on the first click / tap.
  - **Questions:** +50 % more questions, new categories, more hard ones; a hard question gives a bigger bonus. Some
    typed-answer questions (forgiving: case, accents, one small typo). All written by us (no copied question banks).
  - **Tournament mode:** each player picks a category in turn, everyone answers; the winner has the most round wins,
    a tie goes to points.
  - **More jokers** (e.g. 50:50, skip, extra time, double points), few per game. EN + TR (`check-game-text.mjs`).
- Done when: the above live; the server validates typed answers and jokers; Test Lab hook `quiz.tournament`.
- Tests: quiz server unit tests (scoring, tie rule, typed match), `GameSocket` e2e with 3 players, harness.
- Owner's pick: his message (Planner chat, 15 Nov 2026).
- Done: #458 (first-press answers), #463 (587 checked questions, 3 new topics, typed answers,
  hard bonus), #466 (Double + Second chance jokers, tournament); Game Studio 2.

### GW2. Game windows: fullscreen or frame, any time; the frame goes anywhere (owner, 15 Nov 2026; Game Studio, first)
- Why: the owner meant two modes for every table, ⛶ Fullscreen and a 🪟 Frame; today fullscreen only works in a room
  with no video, and the frame is kept off the video.
- What:
  - **Tables:** a ⛶ / 🪟 switch in every table's head, usable any time. Fullscreen with a video: the video pauses
    (the same rule as the table auto-pause, #46) and ▶ resumes it when the game leaves fullscreen.
  - **Frame:** starts on the right, resizes in proportion, and can be dragged **anywhere, over the video too**,
    YouTube included (owner's decision, 15 Nov 2026, knowing YouTube's rule; never placed over the video by us).
  - **Solo side games** (Snack Bar, Window Garden, Five Frames): always a frame, with the same freedom.
  - **Sweep:** look for other rules like "only without a video" in the games hall and windows; fix them, list them.
- Done when: switch both ways with and without a video, on YouTube and a video file; the frame drags over the video;
  the phone keeps PH2 (Games tab, upright); Test Lab hook `games.mode`.
- Tests: game-windows harness (both modes, with a video), `npm run e2e` table pause/resume, phone harness.
- Owner's pick: his messages (Planner chat, 15 Nov 2026).
- Done: branch `claude/gw2-game-modes` (Game Studio, 16 Nov 2026; option A, real full screen, Planner 15 Nov).

### GP1. Games open at once and answer the first tap (owner, 15 Nov 2026; Game Studio, with GW2)
- Why: Classics stutter while opening; Snack Bar stutters and its pictures arrive late or missing.
- What: preload a game's chunk and art when the hall opens (or on hover / touch-start), decode images before the first
  frame, no layout jank while opening; Classics and Snack Bar ready in ≤ 300 ms after the click on the CI machine with
  the hall open. Check every game for a click that needs two taps (Quiz has one; GS2 fixes Quiz itself).
- Done when: open time measured in the PR for every game; no missing image on first open; Test Lab hook `games.open`.
- Tests: a games-hall timing harness, the snack-bar harnesses.
- Owner's pick: his message (Planner chat, 15 Nov 2026).
- Done: branch `claude/gp1-fast-open` (Game Studio, 16 Nov 2026).

### CH1. PRIORITY: chat history kept until the room is deleted (owner, 15 Nov 2026; lane A, right after SH1 item 0/1)
- Why: the owner and a friend saw their chat "deleted at random". The server keeps only the last 50 messages
  (`CHAT_HISTORY = 50` in `apps/server/src/room.ts`), so older ones vanish, after a reload or for someone who joins. A
  one-time room is wiped 24 h after it empties, a saved one after 30 days; that part stays.
- What:
  - Keep the chat until the room is deleted: at least the last 1,000 messages. Older ones are dropped quietly only past
    that cap ("compressed": their images and reactions go first, then the oldest texts).
  - A Durable Object value is capped at 128 KiB, so store the chat in pages (e.g. 100 messages per key) or in the
    object's SQLite storage. Never one big array.
  - On join, send the last 100; scrolling up loads older pages on demand. Rate-limited, `readCapped` rules apply.
  - Confirm that a deploy or a restart never clears the chat (the storage reload in the constructor). If something
    else wiped it, say what.
  - Images keep their current lifetime (IMG2). Message deletion (MSG1) works on the paged store.
  - The privacy page: chat is kept until the room is deleted (both languages, dated line).
- Done when:
  - 1,200 messages in a room: a reload shows the last 100, and scrolling reaches the 1,000th.
  - The chat survives a deploy (a harness restarts the object) and an empty room within its lifetime.
  - Test Lab hook `chat.history` (count, pages).
- Tests: room server unit tests (paging, cap, compaction, restart), e2e reload + scroll back, the owner's hand test.
- Owner's pick: "don't delete chat unless the room is deleted; maybe compress past some count; you decide" (Planner
  chat, 15 Nov 2026).
- Done: #455 (paged chat store, `chat-older`, Test Lab `chat.history`; live as v0.9.97.141) and #474 (chat-history e2e order).

### SR2. A search result plays on a click; a clear "＋ Queue" button adds it (owner, 15 Nov 2026; lane A, with CH1)
- Why: today a click on a search result's row adds it to the queue, and people expect it to open; "▶ Play now" is the
  only way to play.
- What:
  - A click or tap anywhere on a result row plays it now, the same as "▶ Play now".
  - Each row gets a small, clearly labelled **"＋ Queue"** button (icon and word, "＋ Sıraya" in Turkish, with a
    tooltip and aria-label). It adds the video to the queue without playing, with a short "Added to queue" confirmation.
  - The same rule for every source list (YouTube, Vimeo, Discover, feeds) and on the phone's Search tab. Targets
    ≥ 44 px on a phone. Keyboard: Enter plays; the button is reachable with Tab.
- Done when: a click plays, "＋ Queue" queues, and both are clear in EN and TR on a computer and a phone. Test Lab hook
  `search.results`.
- Tests: the sources and search harnesses, a phone harness, `check-texts`.
- **Also in SR2 (owner, 15 Nov 2026): a ♪ TikTok tile in "Where to search".** TikTok gives no search API, so the
  tile opens TikTok: a new tab on a computer, the TikTok app on a phone. It says "Copy a video's link and come back".
  When the person comes back, a big "📋 Paste and play" button appears; it reads the clipboard after a tap and asks
  first if needed. A pasted TikTok plays in the Shorts view, and several links go to the queue. The tile reads
  "TikTok" in plain text with a generic music-note icon: no TikTok logo without permission (Research
  `tiktok-shorts.md` §3). No scraping and no extension involvement.
- Owner's pick: his screenshot and message (Planner chat, 15 Nov 2026); the TikTok tile, option A.
- Done: #460 (17f4101): rows play on a tap, "＋ Queue" on every result list, ♪ TikTok tile, "📋 Paste and play"; Test Lab `sources.state`.

### GR1. PRIORITY: opening a game must never throw you out of the room and reload the page (owner, 16 Nov 2026; B2 + lane A)
- Why: the owner sees some games kick him out and reload when he opens them or presses Play. The likely cause is the
  stale-chunk path: after a deploy, a tab still running the old build asks for a lazy chunk (a game, a panel) whose
  hashed file is gone, and `main.ts` reloads the page (OFFLINE2). With CI3 batches, deploys are more frequent, so this
  will happen more.
- What:
  - **Confirm the cause first** (B2): reproduce with a tab open across a deploy and open each game; also rule out a game
    socket error. Report what it was.
  - **Keep old chunks for a while** (B2, deploy): each deploy also serves the previous builds' hashed assets for at
    least 24 h (e.g. carry the last builds' `assets/` forward), so an open tab never misses a chunk.
  - **Never a silent reload mid-room** (lane A, `main.ts` / `loadChunk`): if a chunk is still missing, show a calm
    "Sidelit was updated · ↻ Refresh" note and reload only on the tap; the room, name and seat come back after it.
- Done when: a tab open across two deploys opens every game without a reload (harness); a missing chunk shows the note,
  never reloads by itself; Test Lab hook `app.staleChunk`.
- Tests: a deploy-across harness (old build → new build, open all games), unit test of the note path.
- Owner's pick: his message (Planner chat, 16 Nov 2026).
- Done: #477 (B2: earlier builds' assets kept 7 days) and #476 (lane A: "Sidelit was updated · ↻ Refresh" note, never a silent reload in a room; Test Lab `app.staleChunk`; also the BUD2 phone-room race fix: `scripts/harness/phone-ready.cjs`).

### UI2. Rail ⋯ menu: one compact speed control; "Keep the controls open" starts off (owner, 15 Nov 2026; lane A, after EC1)
- Why: 12 speed buttons tire the eye; the owner found "Keep the controls open" ticked.
- What:
  - **Speed:** one row "⏩ Speed · 1×" instead of the grid. Tapping it opens a small picker: 0.5 / 1 / 1.25 / 1.5 / 2
    plus − / + (or a slider) for a custom speed from 0.25× to 3× in 0.05 steps. YouTube only plays its own rates, so
    there the custom value snaps to the nearest one. Same control in the phone ＋ sheet; the menu gets shorter.
  - **Keep the controls open:** `opt:railPin` must start off for everyone. Check that nothing (a migration, Test Lab,
    a default) turns it on by itself; if nothing does, the owner's browser saved it once (tell the Planner).
- Done when: speed row + picker work on YouTube, a file and the extension, synced; a fresh browser has the pin off;
  Test Lab hook `rail.speed`.
- Tests: sync-engine scenario for a custom rate, room harness for the menu height, phone ＋ sheet harness.
- Owner's pick: his message with screenshots (Planner chat, 15 Nov 2026).
- Done: #469 (bc77a73): one compact "⏩ Speed" row in the rail ⋯ menu, "Keep the controls open" off by default; Test Lab `rail.speed`.

### CI3. Release train: several finished PRs go live together, without the one-by-one wait (owner, 15 Nov 2026; B2, after #452)
- Why: the owner asked why every release waits on so many tests when most of them find nothing. The tests stay (on
  15 Nov they caught a Snack Bar text that fell under 11 px, which main's push run had let through). What costs is
  the queue: each PR is updated from main, runs the full PR CI again (~8.5 min), merges, then waits for its own
  deploy + live e2e (~11 min) before the next one may start, so three ready PRs take about an hour.
- What:
  - **One release for a batch:** PRs that are green merge as soon as they are green (no "update from main and re-run"
    when the files don't overlap); main's run deploys and runs the live e2e once for whatever has landed. The
    version and `CHANGELOG.md` block cover the batch (one fourth-part number per batch; the Planner assigns it).
  - **Main's push run checks what the PRs skipped:** the job that failed on 15 Nov (games-more) never runs on main, so
    a regression from a combination of two PRs or a date-dependent test reached main unseen. Run the jobs the merged
    PRs touched once on main before deploying (or a short nightly full run), so main never goes red silently.
  - **No date- or time-dependent results:** a test that depends on today's date (Snack Bar daily special, seasonal
    themes, schedules) forces every variant instead (lane A's per-special harness from #447 is the model).
  - **Keep:** every gate in CLAUDE.md §7 "CI" and §9 (live e2e green before the tag, the canary gate, no
    `paths-ignore`). Docs-only PRs keep skipping the heavy jobs.
- Done when: three ready code PRs go live in ≤ 25 min from the first merge (measured on a real batch); main's run
  catches a regression that only the combination of two PRs causes (a forced test case); no test result depends on the
  date (a forced-date run in CI); `docs/internal/architecture/reference.md` "CI" updated.
- Tests: the CI itself (a dry run on a test branch), the measurement in the PR.
- Owner's pick: his message (Planner chat, 15 Nov 2026).
- Done: #464, #472, #473, #480, #482 (tested-code mark, 2-min settle, CI numbering via `release-series.txt` +
  `changelog/next/` + `check-version-edits.mjs`, nightly forced-date sweep, 3 live shards, 7 PR jobs). Measured on
  main: 1 PR whose code a PR tested ≈ 13 min (merge → live e2e end); 2-PR untested combination 22 min (#473 + #474);
  busy 3-PR batch before #482: 38 min. After #482, busy batch #485 + #484 + #467 + #469 (2 code, 2 docs; run
  43891275318, v0.9.97.149): first merge 14:53 → live e2e end 15:34 = 41 min, of which 18 min waiting for the
  previous main run (#482's deploy + live e2e) to finish; the batch's own run (settle → live e2e end) 23 min; test jobs
  started 2 s after `changes` (runners free; on a busy office before #482: 4–9 min). Quiet path ≤ 25 min holds; a busy
  office adds the previous run's remaining time.

### GMP. Bigger table games: Five Frames Duel and Sea Battle for 2–6, spectators see the game, many more words (owner, 15 Nov 2026; Game Studio)
- Why: the owner wants these two games for groups. He also wants spectators to see what happens ("it's fine if they
  see, they are friends"), and the word game needs far more words.
- What:
  1. **Spectators see the game:** in Sea Battle and the Five Frames Duel a watcher sees every board live. That means
     the Duel players' letters, and in Sea Battle all ships and shots. Players still never see each other's hidden
     information (a player sees only their own ships, and in the Duel only the others' colour marks). The server sends
     watcher views only to watchers.
  2. **The Five Frames Duel for 2–6 players:** same rules, more players racing on the same word. The finish order
     ranks them, and the result card shows 1st to 6th. Lobby, head and phone Games-tab layouts fit 6.
  3. **Sea Battle for 2–6 players:** each player has a sea. On your turn you **choose which player to attack**, then
     fire; turns go round. A player whose ships are all sunk is out but keeps watching. The last one with ships wins.
     It is played for fun: no rule forces fairness.
  4. **Many more words, English and Turkish:**
     - The answer lists and the accepted-guess lists for both languages grow from open-licensed sources (licence
       checked: MIT / Apache / BSD / CC0 / CC-BY with attribution in `apps/web/public/third-party-notices.txt`).
     - Answers are common, clean words: no slurs, no adult words, no proper nouns. Guesses may be broader.
     - Turkish handles İ/ı correctly.
     - Size targets are the studio's to propose, e.g. 2,000+ answers and 10,000+ guesses per language.
     - The lists ship as lazy chunks so the room bundle doesn't grow.
- Done when:
  - Every hidden-information rule above is enforced by the server, with unit tests.
  - Both games run with 2, 3 and 6 players in e2e.
  - The phone Games tab fits 6 players at 360×640.
  - The word lists pass a licence note and a profanity filter check.
  - Test Lab hooks: `seaBattle.state`, `duel.state` (players, turn, target, watchers).
- Tests: server unit tests (turns, targets, elimination, watcher views), e2e with fake players, games-sweep at phone
  and laptop, and the owner's hand test with friends.
- Owner's pick: his message (Planner chat, 15 Nov 2026). He allows extra skills or tools for the word lists. The
  studio says which and why before using them.
- Done: #483 (Game Studio, 16 Nov 2026): (a) word lists + watchers in 0.9.97.138, (b) 2–6 players for the Duel and Sea Battle.

### SH2. Feeds: ♾ Shorts and ▶ Videos, reachable from the room, steerable, no repeats (owner, 15 Nov 2026; B2, after SH1)
- Why: the infinite Shorts feed only lives inside the Shorts view, its window is confusing, and a new feed brings back
  Shorts the room has already watched.
- What:
  1. **Reach it from the normal room:** the Queue ("Up next" / Sıra) shows the active ♾ feed as a row (its name and
     what it follows). It can be paused, resumed and steered there without entering the Shorts view.
  2. **A simple, clear ♾ window:** one screen with the active feed on top and plain choices. Steer the running feed
     instead of making a new one:
     - "Continue from this channel";
     - "Same topic, other country";
     - "More like this one";
     - "Change the topic".
     One line explains each; changes apply to the next Shorts without a restart.
  2b. **▶ Video feed (owner, 15 Nov 2026 evening):** the same idea for normal YouTube videos. The Queue gets two
     buttons, "♾ Shorts feed" and "▶ Video feed". A video feed starts from:
     - "like this video" (a pasted link or the playing one);
     - "this channel" (newest / random / most viewed);
     - "popular now" (country and category);
     - "a topic".
     It is steerable the same way.
     - **Quota-aware:** `search.list` costs 100 units of the 10,000 a day, so prefer the cheap calls: `playlistItems`
       of a channel's uploads, the `videos` `chart=mostPopular` with region and category, `videos.list` (1 unit each).
     - Cache per room and per query in the Worker.
     - Never call search per video.
     - Planner's extra ideas, for the studio to pick from if cheap: length filter (short / medium / long), "two
       channels mixed", continue a pasted playlist, "room votes between 3 next videos" (reuse voting), "each person's
       turn".
  3. **No repeats:** the room remembers the Short ids it has played, on the room's server object, ids only. A new or
     steered feed skips them.
     - A one-time room forgets them when it is deleted.
     - A saved room keeps the last 2,000 ids for 30 days.
     - The privacy page notes it in both languages if needed (ids of public videos, no personal data).
- Done when:
  - The feed is visible and steerable from the Queue on a computer and a phone.
  - Each steer changes the next Shorts.
  - A new feed doesn't replay watched ids (unit + e2e).
  - The memory is wiped with the room.
  - Test Lab hook `feed.state` (active feed, steer, remembered count).
- Tests: room server unit tests for the memory and its caps, e2e feed → steer → no repeat, the shorts harnesses, and
  the owner's hand test.
- Owner's pick: his message (Planner chat, 15 Nov 2026); the memory length is the Planner's call.
- Done: #488 (`claude/sh2-feeds`, 3b7275e, v0.9.97.151, live e2e green): the feed lives on the room object and shows as a Queue row for
  everyone (Pause / Resume, 🧭 Steer, ✕; "♾ Shorts feed" / "▶ Video feed" when none); ▶ video feed (popular now via
  `chart=mostPopular` 1 unit, channel newest / random / most viewed, like a video, topic); one window with four steers;
  the room remembers played YouTube ids (2000 / 30 days, wiped with the room; privacy page EN + TR); Test Lab
  `feed.state`; e2e `shorts.mjs` + `search.mjs`, CI harness `feed`. Lane A's TikTok note lives in the new ♾ tab.

### EC1. "Video ended" card in the middle of the screen, not in the chat (owner, 15 Nov 2026; lane A, small, after SR2)
- Why: with YouTube the "Video ended / ▶ Start next / Close" card sits in the chat panel (5B, 0.9.92.9), where it reads
  like a chat message and is easy to miss. The owner wants it in the middle of the screen, in a normal clean design.
- What:
  - `ui/end-card.ts` `showNextCard`: the card opens as a **centered dialog** over the room view (the same dialog kind as
    Settings: `role="dialog"`, a light dim behind it, focus on "▶ Start next", Esc / Close / a click outside closes it,
    the 60 s auto-close stays). Same place for YouTube, video files, fullscreen and the extension overlay; take
    `.end-card` out of `NOTICES` / `placeNotices` in `room.ts`.
  - Design: "Video ended" small and muted, the video's title in plain text (at most 2 lines, then …; the link only as
    a small ↗ next to it, no dotted underline), the two buttons side by side and full width on a phone (≥ 44 px).
    Fits at 1366, 1920, tablet and phone without scrolling; Design gives it one look before merge.
  - YouTube RMF: the card only appears after the video has ended, is a page dialog (not a layer attached to the
    player), and never covers the player while it plays. The Shorts view keeps its own place (BH12).
- Done when: the card shows centered on computer and phone, YouTube and a video file, normal and fullscreen; Close,
  Esc, outside click and Start next work; Test Lab hook `endcard.show`; shots reviewed (QA1).
- Tests: the room harness that covers the end card, `scripts/shots.cjs` for the end card at the 4 sizes.
- Owner's pick: his message with a screenshot (Planner chat, 15 Nov 2026).
- Progress (lane A, 16 Nov 2026): built in #465 (branch `claude/ec1-end-card`, main merged, texts in `ui/lab-texts.ts`); red only on the state-matrix games-window drag / hover flake (Game Studio fixing); merge once that is green.
- Done: #465 (`claude/ec1-end-card`, centered dialog, Test Lab `endcard.show`), live in v0.9.97.153 (live e2e green).

### SH1. Shorts view fixes: the way back on a phone, the first seconds, who is talking (owner, 15 Nov 2026; lane A)
- Why: three things the owner found in the Shorts view.
- What:
  0. **Urgent, the computer too (owner, 15 Nov 2026 evening):** the owner finds no "📱 Shorts view" button on a
     computer either after "↩ Room view". Today `#shorts-enter` sits in the toolbar under the video and shows only while
     a Short plays. Find why he can't see it (hidden layout, toolbar folded, SIMP1) and make the way back obvious on
     every device. Ship this first, alone if needed.
  1. **The way back on a phone:** after "↩ Room view" a phone has no way back into the Shorts view. `.shorts-enter` is
     hidden in `html.ph-room`, and `shortsOff:<room>` stays in session storage. While a Short plays, give the phone a
     clear "📱 Shorts view" entry in the Room tab (the strip under the video), and keep the computer's button.
  2. **The first 2–3 seconds:** when the next Short starts by itself, the owner misses its first 2–3 seconds. Find out
     why (preload, `command()` seek, the start being swallowed, the late-join offset) and fix it, so every viewer sees a
     Short from 0:00 together. Add a `sync-engine.test.ts` scenario if the sync engine is involved.
  3. **Who is talking:** in the Shorts bar's faces (and the phone strip's faces), a person who is speaking in voice
     gets a visible ring around their round avatar (a green glow and a slight grow), driven by the existing voice
     level.
     - It respects reduced motion (ring only, no grow).
     - It shows for yourself too, so you know your mic is going out.
  4. **TikTok, small (Research `research/tiktok-shorts.md` §6):**
     - Accept short `vm.`/`vt.tiktok.com` links when pasting many links; the Worker resolves them one by one.
     - When a TikTok plays, the ♾ window says that TikTok has no public feed and points to pasting or sharing links.
     - A harness swipes through a queue that mixes YouTube Shorts and TikToks.
     - No TikTok search or feed: TikTok offers none legally.
- Done when:
  - On a phone you can leave and re-enter the Shorts view any number of times.
  - An auto-advanced Short starts at 0:00 for everyone (a harness measures `currentTime` at start).
  - A speaking avatar lights up in the Shorts bar on a computer and a phone.
  - Test Lab hook `shorts.state` reports the view, the start offset and the speakers.
- Tests: the shorts-rail / shorts-door harnesses, a phone harness for the way back, a unit scenario for the start, and
  the owner's hand test.
- Owner's pick: his three points (Planner chat, 15 Nov 2026).
- Progress (lane A, 16 Nov 2026): items 0/1 live (#447, 0.9.97.137); item 3 (speaking ring) in #471, waiting for Game Studio's state-matrix hover fix; item 2 (start together, ready-based lead-in) in #486; item 4 (TikTok small) on `claude/sh1-tiktok-small`; the `shorts.state` start offset not started.
- Done: #447 (items 0/1, 0.9.97.137), #486 (item 2, ready-based lead-in, v0.9.97.150), #471 (item 3, speaking ring),
  #495 (`shorts.state` start offset), #489 (item 4, TikTok `vm.`/`vt.` links, harness `shorts-mixed`); all live in
  v0.9.97.153 (live e2e green).

### SH3. Shorts view on a computer: the chat in a panel you can open and close (owner's friend, 15 Nov 2026; lane A, after SH1)
- Why: in the Shorts view on a computer, 💬 opens only a box to send a message; you can't read the chat. A friend of
  the owner asked to see it, with a panel that opens and closes.
- What: 💬 in the Shorts view (computer) toggles a chat panel beside the upright video, in the empty space on the
  right: the room's chat list (newest at the bottom), the message box and 😀, ✕ to close. It never covers the video
  (nothing over the YouTube player); the open / closed choice is remembered per room (`shortsChat:<room>`); unread
  count on 💬 while closed. The phone keeps its 💬 sheet (PH1).
- Done when: open / close, send, read, unread count at 1366 and 1920 and on a sideways tablet; Test Lab hook
  `shorts.chat`.
- Tests: Shorts view harness (panel open, no overlap with the player), shots (QA1).
- Owner's pick: his message (Planner chat, 15 Nov 2026).
- Done: #499 (`claude/sh3-shorts-chat`, 💬 chat panel beside the upright video, `shortsChat:<room>`; Test Lab
  `shorts.chat`; harness `shorts-chat`), live in v0.9.97.155 (live e2e green).

### VC1. Voice: a deafen button, and the YouTube volume slider (owner, 15 Nov 2026; lane A, after SH1)
- Why: the owner wants a Discord-like "deafen" in voice, and on YouTube he can't drag the volume, because one click
  jumps it.
- What:
  1. **🎧 Deafen:** in voice, next to 🎙, a headphones button turns off what you hear from voice (everyone's voice,
     the stream's sound if any). It also mutes your own mic, like Discord, and shows the state to others (a crossed 🎧
     on your face). It is kept per room over a reload. The film's sound is untouched.
  2. **Volume dragging:** find why dragging the volume on a YouTube video doesn't work and one click jumps it. Check
     our rail's `#dock-vol`, an overlay or pointer capture over YouTube's own slider, and touch vs mouse. Make it drag
     smoothly on a computer and a phone. Never put anything of ours over YouTube's player.
- Done when:
  - Deafen silences voice for you only, shows to others, and survives a reload.
  - Volume drags smoothly.
  - Test Lab hook `voice.deafen`.
- Tests: voice e2e (deafen state), a harness for the volume drag, the owner's hand test.
- Owner's pick: his message (Planner chat, 15 Nov 2026).
- Done: #501 (`claude/vc1-deafen`, 🎧 deafen with optional `deaf` on the voice message (`setVoice`), YouTube volume drag via
  `focusBackFrom`; Test Lab `voice.deafen`; harnesses `deafen`, `yt-focus`), live in v0.9.97.155 (live e2e green).

### VC3. Voice that can't connect says so (VPN, strict networks) (owner, 16 Nov 2026; lane A, with VC1)
- Why: with a VPN (or a strict school / work network) voice "connects" but nobody hears anybody: voice goes directly
  between people, and these networks block the direct path. The owner chose a clear warning for now, no relay server
  (TURN) yet.
- What: watch each voice link; when one can't connect within ~10 s (ICE failed / never connected), show the person a
  plain note: "Your voice isn't reaching the others. A VPN or this network may be blocking it — turn the VPN off and try
  again." (TR too), with a small ⓘ in the people list on the link that failed. No technical words. Clears itself when the
  link works. The help page gets a short "Voice and VPNs" entry.
- Done when: a forced ICE failure shows the note and the ⓘ; a good link shows nothing; Test Lab hook `voice.blocked`.
- Tests: voice harness with a forced failed link; texts check.
- Owner's pick: "warning only for now" (Planner chat, 16 Nov 2026). A relay (Cloudflare TURN, 1,000 GB/month free) can
  come later as its own card if VPN users ask for it.
- Done: #502 (`claude/vc3-voice-blocked`, note + ⓘ after 10 s, help "Voice and VPNs"; Test Lab `voice.blocked`),
  live in v0.9.97.156 (live e2e green).

### MSG1. Delete a chat message for everyone; the host can delete others' (owner, 15 Nov 2026; lane A, after VC1)
- Why: there is no way to take back a message.
- What:
  - **Delete your own message:** in the message's menu (hover ⋯ on a computer, long-press on a phone), "🗑 Delete for
    everyone". It asks once. The server removes the text, any image and its reactions from the room's history and tells
    every client. In its place everyone sees a muted line: "Alex deleted a message".
  - **The host deletes anyone's message:** the same menu item on others' messages, only for the (acting) host. The line
    reads "The host deleted Sam's message" (or "Alex (host) deleted Sam's message").
  - Private messages: the sender can delete; the line shows only to the two people.
  - **Server rules:** validate the message id, check it is the sender's or the caller is host, and rate-limit. The
    deleted content is gone from the stored history (not just hidden), and replies or pins that quote it show "deleted
    message". Old clients ignore the new message type (optional field, no protocol bump unless needed).
  - Texts in `i18n.ts` / `i18n-tr.ts`.
  - The privacy page notes that deleted messages are removed from the room's history (both languages).
- Done when:
  - Your own and the host's deletes work for everyone, live and after a reload, with the right line.
  - A non-host can't delete others' messages (server-enforced, unit test).
  - Test Lab hook `chat.delete`.
- Tests: room server unit tests (permissions, history removal, rate limit), e2e with three clients (sender, host,
  other), phone long-press harness, the owner's hand test.
- Owner's pick: his message (Planner chat, 15 Nov 2026).

Game Studio cards (GMP, GW2, GP1, GT1, QZ2, WG2): `docs/internal/cards-games.md`.
- Done: #509 (`claude/msg1-delete-message`, `{t:'chat-delete'}` / `chat-deleted`, `ChatOwners`; Test Lab
  `chat.delete`; e2e `chat-delete.mjs`, harness `chat-delete`), live in v0.9.97.157 (live e2e green).

### CR2. YouTube Music playlists and albums into the queue (Research, 15 Nov 2026; owner's pick 17 Nov: "add it if easy"; lane A, after MSG1)
- Why: `music.youtube.com/watch?v=` already plays (`media.ts` accepts the host), but playlist / album links don't;
  SyncUp lists YouTube Music as a no-extension source (`research/competitors/no-extension-sources.md`).
- Done when: a `music.youtube.com/playlist?list=` (and `browse/` album link where it resolves to a playlist id) adds its
  videos to the queue through the Data API calls we already make (quota counted in the usage book); an
  embedding-disabled track shows the existing "can't play here" state and is skipped; help says YouTube Music links
  work; a Test Lab scenario adds a fixture playlist.
- Tests: unit (link parsing in `media.ts`), e2e with a mocked playlist answer, the owner's real check.
- Owner's pick: "add it if easy" (Planner chat, 17 Nov 2026).
- Test Lab hook: `queue.playlist` (three fixture tracks, no YouTube call).
- Progress (lane A, 16 Nov 2026): built on `claude/cr2-yt-playlists` (`/api/youtube/playlist`, `parsePlaylist`, harness
  `playlist`); album `browse/` links don't resolve to a playlist id without scraping, so help points to Share → Copy link.
- Done: #512 (`claude/cr2-yt-playlists`, `/api/youtube/playlist`, `parsePlaylist`; Test Lab `queue.playlist`; harness
  `playlist`) and #520 (`claude/cr2-playlist-404`, a private / unknown list = no items), live in v0.9.97.158 (live e2e green).

### GT1. Clearer tutorials and a "❓ How to play" button in every game (owner, 15 Nov 2026; Game Studio, after GMP)
- Why: the first-run tutorials are a little thin; players can't see them again.
- What: each tutorial a little more detailed and plain (EN + TR); "❓ How to play" in each game's menu replays it;
  no scrolling.
- Done when: every game has it; `check-game-text.mjs` green; Test Lab hook `games.tutorial`.
- Tests: games harnesses open the tutorial from the menu; shots at 4 sizes.
- Owner's pick: his message (Planner chat, 15 Nov 2026).
- Done: #496 (`claude/gt1-tutorials`, Game Studio, 16 Nov 2026; Test Lab `games.tutorial`).

### GW3. Games never take the whole screen: "big" means the video's place (owner, 17 Nov 2026; Game Studio, first)
- Why: GW2's ⛶ puts a table into real browser fullscreen (Esc note, chat and voice gone). The owner meant something
  else: "only videos ever go fullscreen".
- What:
  - A shared game is a frame that can move anywhere, over the YouTube player too (GW2 stays).
  - The frame's "big" button (it need not look like ⛶; pick a clear icon and words, e.g. "Fill the video's place")
    puts the game into the video's place (the player's frame). The side panel, chat, voice and the rail stay usable.
    Never `requestFullscreen` for a game, side game or panel; remove GW2's real fullscreen.
  - Shorts view: games only as free frames (no "big" button there).
  - Switching normal ↔ Shorts view while a game is open keeps the game, its mode and its connection: a frame stays a
    frame; a game in the video's place becomes a frame in Shorts and goes back when you return. Opening a game never
    drops the room or game connection.
- Done when: no game path calls fullscreen (a unit or harness check); the big mode fits the video's place at 1366,
  1920, tablet and phone without scroll; the Shorts switch harness keeps the game socket open (no reconnect); Test Lab
  hook `games.frame` (frame / video's place / Shorts); reference.md "Game windows" updated; owner's hand test.
- Owner's pick: his message (Planner chat, 17 Nov 2026): "tam ekran olan şeyler sadece videolar".
- Done: #525 (`claude/gw3-video-place`, Game Studio, 17 Nov 2026; check `scripts/check-games-fullscreen.mjs`, harness
  `games-shorts`, Test Lab `games.frame`); owner's hand test sent to the Planner.

### GW4. Opening a game never moves the room layout (owner, 17 Nov 2026; Game Studio, after GW3)
- Why: opening Five Frames (a side game) made the YouTube frame and the side panel / chat shift and shrink.
- What: a game (side game or table) opens over the existing screen (its frame, the video's place by the GW3 rule);
  the video, the rail and the side panel keep their size and place while a game opens, plays and closes.
- Done when: opening and closing every game at 1366, 1920 and a phone leaves the video and side panel rects unchanged
  (± 1 px); Test Lab hook `games.layoutStable` (records the rects before / after).
- Tests: a games harness compares `getBoundingClientRect()` of the player and `.side` before, during and after a
  game; shots at 4 sizes.
- Owner's pick: his message to the Planner (17 Nov 2026).
- Done: #532 (`claude/gw4-layout-stable`, Game Studio, 17 Nov 2026; harness `games-layout`, Test Lab
  `games.layoutStable`); owner's hand test sent to the Planner.

### GW5. Game frames scale in proportion, with a minimum and maximum size (owner, 17 Nov 2026; Game Studio; "very important")
- Why: making Five Frames narrower wraps its legend ("In the right place / In the word / Not in the word") and
  collapses the head buttons to icons. The owner wants every game to look the same at any size, only bigger or smaller.
- What: every game (side games incl. Snack Bar, Window Garden, Five Frames; every shared table) lays out once at a
  design size and scales as a whole (e.g. a fixed-ratio stage with `transform: scale` or container units), keeping
  its aspect ratio; a resizable frame keeps that ratio while dragged and stops at a minimum (still readable, controls
  ≥ 24 px, 44 px on a phone) and a maximum (the space it gets). No wrapping, no icon-only collapse, no scroll.
- Done when: each game at its minimum, a middle and its maximum size looks the same apart from scale; Test Lab hook
  `games.scaleCheck` (sets the frame to min / mid / max).
- Tests: games harness resizes each frame to min / mid / max and checks the ratio and that no text box wraps
  differently; shots per game at the three sizes; `CLAUDE.md` §6 "no scrolling inside a view" still holds.
- Owner's pick: his message to the Planner (17 Nov 2026).
- Done: #537 (`claude/gw5-proportional`, Game Studio, 17 Nov 2026; harness `games-scale`, Test Lab `games.scaleCheck`).
  Left open: Last Heart running in a sideways tablet's video's place ≈ 10 px small print (needs its own compact layout).

### SRC2. "What are we watching?" source picker: big grid (owner, 17 Nov 2026; lane A, first)
- Why: the ⠿ popover (SRC1) is small and menu-like; the owner wants big tiles with category chips.
- What: option A of `docs/internal/design/source-picker.md` (sketches `source-picker/a-computer.svg`,
  `a-phone.svg`): the 12 tiles and chips in that note, source vs action tiles, Coming tiles that explain; in the
  video's place on a computer, in the side panel's place while a YouTube video shows (nothing over the YouTube
  player), a bottom sheet on a phone; opened by ⠿ and the empty room's "🔍 Search a video"; no brand logos; arrow keys,
  Esc, focus return; no scroll inside the view.
- Done when: it replaces SRC1's popover on computer + phone; Test Lab hook `sources.picker`; harness in the `site`
  job (open, filter, pick a source, run an action, Esc); shots at 4 sizes; owner's hand test.
- Owner's pick: A "Big grid" (picks page, 17 Nov 2026).
- Done: #527 (`claude/src2-source-picker-grid`, lane A, 17 Nov 2026; live in v0.9.97.160; harness `sources`, Test Lab
  `sources.picker` / `sources.open`, shots `sources`, `sources-youtube`, `sources-music`); owner's hand test 27ab.

### GMP2. Sea Battle and the Five Frames Duel show and offer 3–6 players (owner, 17 Nov 2026; Game Studio)
- Why: the owner still sees "1–2 players" on Sea Battle and the Five Frames Duel; GMP b (#483, live since 0.9.97.153)
  should allow up to 6 (anyone can attack any other fleet).
- What: check the games hall and lobby labels and that the live build really seats 3–6 (old text, a missed path, or a
  cached build); fix what is wrong. Optional, Game Studio's call: 1–2 jokers for 3+ player Sea Battle if they make it
  more fun. Classics stay as they are.
- Done when: the hall and lobby say "2–6 players" (EN + TR) for both, a 4-player live game works; Test Lab hook
  `games.seats` (fills seats with bots).
- Tests: a games e2e with 4 `GameSocket` players in each; live e2e green; a hand test for the owner (3+ people).
- Owner's pick: his message to the Planner (17 Nov 2026).
- Done: #538 (`claude/gmp2-six-seats`, Game Studio, 17 Nov 2026): the server seated six since GMP b (#483), only
  the hall's `GAME_CATALOG` (`max: 2`) and the two descriptions said 2. Test Lab `games.seats` (three 🤖 friends),
  harness `lab-table-friend` (hall label, four players at each); e2e `sea-many` / `duel-many` (3 and 6) unchanged.

### FD1. Feed start window and Shorts view: design options, then build (owner, 17 Nov 2026; Design first, then lane A)
- Why: SH2's "♾ Shorts feed / ▶ Video feed" window and the Shorts view are cramped and unclear; things overlap; a
  Discover chip (Popular, Music …) starts the feed at once, before he has chosen.
- What (owner's asks):
  - Choose first, then a clear "Start feed" button; options more detailed and meaningful but simple-looking, not cramped;
    each control says what it does.
  - The window opens on the RIGHT side of the screen so the playing Short / video stays visible while he sets it up.
  - A started feed is seen by everyone; anyone may cancel it and start their own.
  - Host setting in Room rules: "Only the host can start a feed" (default: everyone can).
  - Tidy the Shorts view: nothing overlapping, clear labels.
- Design step: `docs/internal/design/feed-start.md` with 2–3 options (recommended first, a short preview each, computer
  + phone sketches), sent to the Planner as text. Build only after the owner's pick.
- **Owner's pick (17 Nov 2026, picks page):** A, right drawer with 3 steps on one screen (`design/feed-start.md` A,
  sketches `feed-start/a-*.svg` incl. the tidy Shorts view); the host rule also covers steering and stopping.
- Done when: the picked design is live; Test Lab hook `feed.start`; the host rule enforced on the server (protocol
  optional field) with an e2e; shots at 4 sizes; owner's hand test.
- Done: #529 (FD1a, v0.9.97.160) + #535 (FD1b, v0.9.97.161), 17 Nov 2026.

### FC1. PRIORITY: the feed's country choice really gives that country's videos (owner, 17 Nov 2026; lane A, first)
- Why: the owner picks Japan in the ♾ Shorts feed and keeps getting Indian videos; "the country options never work,
  something is wrong in the logic; this is important".
- Lead (Planner, not verified): the Shorts pool (`youtubePool`, `apps/server/src/youtube.ts`) is a `search.list` with
  `regionCode` + `relevanceLanguage` = the UI language (`tr` / `en`). On `search.list`, `regionCode` only limits to
  videos *viewable* in that country, not made there, and the language is never the country's (Japanese for Japan), so
  globally popular Shorts win. The ▶ video chart uses `videos.list chart=mostPopular` with `regionCode`, which is
  per-country: check whether it behaves correctly.
- What: audit every place a country is used (Shorts pool, video chart, 🧭 "Same topic, another country", the
  steering) and fix the logic so a chosen country yields that country's content: e.g. the country's main language
  as `relevanceLanguage` (a small country → language map), the chart where the API offers one, and a test that
  the chosen region reaches the request. Keep quota cost in mind (`EXPECTED_UNITS`) and the shared cache keys.
- Also (owner, same day): **words, country and kind combine.** Today the words box and the country are separate. He
  wants e.g. Japan + "hay" = Shorts tagged / titled "hay" from Japan, and Popular + Japan + "hay" = the most viewed of
  those. Make every pick in the feed window (kind chip, country, words / @channel) one combined query where the API
  allows it (`search.list` takes `q` + `regionCode` + `relevanceLanguage` + `videoCategoryId` + `order`;
  `chart=mostPopular` takes no words, so with words use `order=viewCount`); say plainly in the window what "Will
  play" means. Where a combination truly can't work, don't fake it: grey it out with a one-line reason.
- Also: **review the kind chips** (Popular, Music, Gaming, Comedy, Animals, Sports): check what each really returns
  per country (category ids that exist per region, empty or off-topic results) and keep, fix, rename or drop each;
  write the findings in the PR. Don't add complexity that doesn't pay off.
- Done when: Japan, Turkey, US, Brazil and Germany each give mostly that country's Shorts and videos, alone and
  combined with words and a kind (a live
  spot-check list in the PR); unit tests for the request parameters; Test Lab hook `feed.region`; owner's hand test.
- Owner's pick: his message to the Planner (17 Nov 2026).
- Done: #539 (v0.9.97.163), 17 Nov 2026.

### RC1. The session recap, redesigned: design options, then build (owner, 17 Nov 2026; Design first, then lane A)
- Why: today's recap (Profile menu, `ui/recap.ts`) is hard to find, looks out of place, and its phone-like story screen
  with side swipes is not what he wants. He wants something people love and use at the end of a session.
- What (owner's asks; he is undecided on the flow, so give options):
  - Findable but not screen-filling. Beautiful backgrounds with our logo, several cute designs; facts get their own
    background (e.g. "most emojis").
  - Ideas for getting people to see it at the end of a session although we can't know when they close the tab,
    without nagging people who already know it.
  - Flow he leans to: only the host can start it; others send "ask the host to show the recap"; on the host's yes it
    plays for everyone in the video's place like a newly opened video (Shorts view switches to the normal view), the
    queue unchanged: a horizontal, windowed, scrolling show (not a phone story), maybe with its own music. Content:
    when you started, how long you watched, the most-used emoji and who sent it, who talked most, etc.
  - Session rule: a "day" is a session, not a date. Proposal to check: a session starts after a gap of ≥ 4 h without
    activity (today's `SESSION_GAP_MS`); the recap can be shown once per session after ≥ 30 min of watching; after it
    is shown it cannot be shown again in that session; the next session resets it. The design note confirms or
    improves this rule.
- Design step: `docs/internal/design/session-recap.md` with 2–3 options for look, entry point and flow (recommended
  first, short previews), sent to the Planner as text. Build only after the owner's pick.
- **Owner's picks (17 Nov 2026, picks page):** look A night stage (one 16:9 scene per fact, own background each, logo,
  filmstrip); who A host shows, guests ask ("🙋 Ask the host", one toast "Show to everyone / Not now"); where A ✨ on the
  rail once ready (≥ 30 min, gold dot until opened); music A our own Web Audio pad, low, 🔇, off when sounds are muted.
  Defaults he saw and did not object to: nudges N1 / N2 / N4 (max one per person per session, "Don't remind me"), the
  session rule with Design's 4 improvements (`design/session-recap.md`).
- Done when: the picked design is live; Test Lab hook `recap.show`; server rule (once per session) with an e2e;
  privacy page checked (no new data unless stated); shots at 4 sizes; owner's hand test.

Game Studio cards (GMP, GW2, GP1, GT1, QZ2, WG2): `docs/internal/cards-games.md`.
- Done: #536 (v0.9.97.165), 17 Nov 2026.

### UI4. The owner's 17 Nov polish pass (owner, 17 Nov 2026; lane A, after FC1 and RC1)
- Why: the owner's notes after trying SRC2 / FD1 live.
- What:
  1. **No feed pill on top.** Remove the "♾ Feed: … · N left · by …" pill from above the video / the "Now playing"
     bar in the room view and the Shorts view. The feed shows only where the feed lives (the feed window / drawer and
     the queue's feed row). Keep pause / stop there.
  2. **Drive-In is the default theme.** Every new visitor and every room starts in the Drive-In theme
     (`themes.ts` `acikhava`); anyone can change it and the choice stays saved in the browser as today. A saved
     choice is never overwritten. (The owner: "I like it most right now; we may change it later.")
  3. **"What are we watching?" picker polish (SRC2):** (a) the grid sits too high with empty space below: centre it
     and balance the card in the space it gets; (b) service marks: show the official logo / icon of a service only
     where that brand's published guidelines allow it at tile size (YouTube's rules forbid the logo under 100 px and
     as the most prominent element, so YouTube and Shorts likely stay our glyph + the name; check TikTok, Vimeo,
     Dailymotion, YouTube Music, Spotify-like podcast marks one by one and write the findings in the PR; never a
     lookalike); (c) planned services: one tile "🎬 Subscription services · Coming" (everyone with their own
     subscription, via the extension), **no service names** (CLAUDE.md §6: a name only if it really works; store
     policy) unless the owner decides otherwise.
  4. **Shorts view "Other" button does nothing.** The rail's groups (Talk · Watch · Room) are liked; its "Other" /
     "More" entry doesn't work. Fix it (open its menu on laptop and phone) with a harness check.
- Done when: all four live on computer + phone; Test Lab hooks `ui.feedPill` (gone), `theme.default`, `sources.picker`
  layout check, `shorts.more`; shots at 4 sizes; owner's hand test.
- Owner's pick: his message to the Planner (17 Nov 2026).
- Done: #543 (v0.9.97.166), 17 Nov 2026.

### LH2. Last Heart fits a sideways tablet (Game Studio proposal, 17 Nov 2026; Game Studio)
- Why: on a sideways tablet (1180 × 820) Last Heart in the video's place needs ≈ 930 × 715 for seats + table + hand;
  the box is ≈ 740 × 650, so the whole game scales and its small print shows ≈ 10 px (rule: ≥ 13 px).
- What: a compact layout for a short, narrowish box (container query on the game box, like Quiz and Sea Battle):
  seats as a row of chips over the table, table cards and hand one size smaller, the status line on one row; nothing
  scrolls. The compact layout is for the video's place and the Games tab only, never switched by resizing a free
  window (GW5 rule).
- Done when: games-sweep `tabland` pokerPlay has no text under 13 px and nothing cut off (EN + TR, 2–6 players);
  games-scale unchanged; Test Lab hook `poker.compact`; shots at 4 sizes; owner's hand test on a sideways tablet.
- Done: #546 (`claude/lh2-poker-compact`, Game Studio, 17 Nov 2026): compact layout in the video's place on a short box
  (`poker.css`), three+ opponents as compact rows in the wide one, `shrinkToFit` grows an overflowing own box (six at
  Last Heart fell to 0.4); Lab `poker.compact`, games-sweep `pokerSix` (CI tabland row).

### LH3. Last Heart fits an upright tablet; the phone's pot box (Game Studio proposal, 17 Nov 2026; Game Studio)
- Why: on an upright tablet (820 × 1180) Last Heart running in the video's place gets a very short, wide box
  (≈ 714 × 349) and its text shows ≈ 10.6 px (rule: ≥ 13 px); game-proportions `upright/pokerPlay/stage` fails (also on
  main, not in CI). In a phone's Games tab the pot box clips its second feed line and the board slots leave its right
  third empty (first-look review on LH2).
- What: a layout for that short, wide box at 13 px (no scrolling, 2–6 players); the phone's pot box shows its lines and
  uses its width. Only the video's place and the Games tab; never a free window (GW5).
- Done when: game-proportions `upright` pokerPlay passes and runs in CI; games-sweep Last Heart rows stay green; Test Lab
  hook `poker.compact` covers it (six players); owner's hand test on an upright tablet.
- Owner's pick: the Planner's approval (17 Nov 2026).
- Done: #547 (`claude/lh3-poker-upright`, Game Studio, 17 Nov 2026): the compact table's container query takes the
  short, wide box too (tighter rows, newest feed line); phone pot box (board ≤ 40 px, newest feed line); games-sweep
  `tabup`, CI game-proportions `upright` + games-sweep `tabup` Last Heart row.

### XO1. Tic-tac-toe's board fills a sideways tablet's video place (Game Studio proposal, 17 Nov 2026; Game Studio)
- Why: on a sideways tablet the board is only 256 × 256 in a 740 × 653 box (games-sweep "the board is a fair size"; also
  on main, not in CI).
- What: the board grows to the box's height there, like the other boards.
- Done when: games-sweep `tabland` xox passes and runs in CI's tabland row; Test Lab hook `games.open.xox` opens it;
  owner's hand test on a sideways tablet.
- Owner's pick: the Planner's approval (17 Nov 2026).
- Done: #548 (`claude/xo1-classics-board`, Game Studio, 17 Nov 2026): waiting note and "Just watch" on one row in a
  not-wide video place (`classics.css`); CI tabland games-sweep row includes xox.

### BG1. Backgammon fits an upright tablet's video place (Game Studio proposal, 17 Nov 2026; Game Studio)
- Why: on an upright tablet (video place ≈ 714 × 349, side-by-side layout) backgammon's bar text showed 12.6 px and its
  🏆 pills were clipped at the right; games-sweep's "board is the hero" check flagged the intended side-by-side layout
  (found on LH3/XO1; also on main, not in CI).
- What: the column beside the board has room for the players' rows and the Stub row at 13 px; the check accepts the
  wide video place's side-by-side layout.
- Done when: games-sweep `tabup` Classics (xox, chess, backgammon) pass and run in CI; Test Lab hook `games.open.classics`
  opens the table; owner's hand test on an upright tablet.
- Owner's pick: the Planner's approval (17 Nov 2026).
- Done: #549 (`claude/bg1-backgammon-upright`, Game Studio, 17 Nov 2026): backgammon's board 46 % of a short, wide box,
  "0 watching" hidden there (`classics.css`); games-sweep hero check exception; CI tabup row adds xox, chess, backgammon.

### GD1. BUG: games throw players out at random (owner, 19 Nov 2026, "important"; Game Studio, first)
- Why: playing a table with a friend on different devices, one of them is thrown out of the game now and then with no
  message.
- What: find every path that drops a player from a table: the silent game connection (`GHOST_MS`, `ghost.ts`), the
  15 s ping on a background tab / phone sleep / Wi-Fi switch, `openSocket`'s HTTP fallback, the table's seat recovery
  after a reconnect, a table closed by its host, a stale-state reset. Log each drop reason (server and client, no
  personal data) and reproduce with two real browsers on different networks (throttled, one backgrounded). Fix the
  causes; a reconnect within the grace keeps the seat silently; a real removal always shows a plain message saying why.
- Done when: a 20-minute two-browser game per table kind (Classics, Sea Battle, Quiz, Draw & Guess, Last Heart) with
  a backgrounded tab, a 10 s network cut and a phone lock never drops a seat; every removal shows its reason;
  Test Lab scenario `game.drop` (cut, background, ghost) shows the message; an e2e in the `games` job with `GameSocket`.
- Tests: `ghost` unit tests, the new e2e, owner's hand test with a friend (B 10–14).
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/553 (`claude/game-drops`, Game Studio, 19 Nov 2026): the room's "at this table" mark re-sent after every
  room reconnect (both players reconnecting closed the table as empty after 2 min); game pages find a dead line
  (`link-watch.ts`) and take their seat back; Draw's grace 60 s; drop reasons in the Worker log; Test Lab `game.drop`;
  harness `games-drop`. Quiz's line watch waits for Game Studio 2.

### CAM2. BUG: the camera doesn't show on a laptop (owner, 19 Nov 2026; lane A, first)
- Why: the owner turns the camera on in a room on his laptop and no camera picture appears ("kamera modu açılmıyor").
- What: reproduce in Chromium with a fake camera (`--use-fake-device-for-media-stream`) at 1366 and 1920, with and
  without voice joined, in each theme; find where the camera window fails to open or stays hidden (permission state,
  the camera window's spot / size, a layout change since GW4–GW5, the 📷 button's state); fix it; if the browser
  refuses the camera, show a plain message saying why and how to allow it.
- Done when: 📷 on a laptop shows my camera window and the friend sees it, at 1366 and 1920; a refused permission
  shows a message; Test Lab hook `camera.open` (fake stream); a harness check in the `site` or `e2e` job.
- Tests: the new harness check; `scripts/shots.cjs` first look; owner's hand test on his laptop.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/555 (`claude/cam2-laptop-camera`, lane A, 19 Nov 2026): the
  camera window's remembered "−" opens again when cameras come back and when my camera turns on; a refused camera says
  why and how (browser / phone / computer / busy / none) next to the 📷 pressed; a left-and-rejoined person no longer
  waits ~11 s for voice and camera (DTLS goodbye closes the dead connection); Test Lab `camera.open`; harness
  `cam-laptop`; hand test 27ai.

### QZ4. Quiz: many more questions, kinds and topics, with easy / medium / hard (owner, 19 Nov 2026; Game Studio 2)
- Why: the owner wants a lot more variety.
- What: more topics and question kinds (e.g. true / false, which came first, odd one out, picture-free "guess the
  year"), every question tagged easy / medium / hard; a level choice in the lobby (Mixed by default); at least
  ~3× today's question count, EN + TR, facts checked, nothing about specific films or series (public-text rule).
  Keep the question data in a lazy chunk; mind `scripts/size-budget.mjs`.
- Done when: the lobby offers the level; each topic has questions at every level; `check-game-text.mjs` passes;
  Test Lab hook `quiz.level`; a unit test that every question has a level, a topic and both languages.
- Tests: unit + `games` e2e; owner's hand test.
- Owner's pick: none needed.
- Done: #554 (`claude/quiz-more-questions`, Game Studio 2, 19 Nov 2026): 5329 questions (fourth bank, 18 topics, kinds
  `first` / `odd` / `year`), every question levelled, the lobby's Level row, picking moved to `quiz-pick.ts` (the browser
  no longer loads the bank), Test Lab `quiz.level`.

### TG1. The Together card gets one row shorter while a side game is open (owner, 19 Nov 2026; lane A, after CAM2)
- Why: at 1366 Five Frames' window covers the Together card's "Join voice / Share" buttons.
- What: while a side game's window is open beside the chat, the Together card shows one row (🎙 Join voice and 📤
  Share side by side), so the buttons stay visible and clickable; back to full when the game closes.
- Done when: at 1366 and 1920 with Five Frames, Snack Bar and Window Garden open, Join voice and Share are visible and
  work; Test Lab hook `together.compact`; a harness check in the `site` job; first look shots.
- Tests: harness; owner's hand test.
- Owner's pick: A "Kart kısalsın" (Planner chat, 19 Nov 2026).
- Done: https://github.com/alperenakturk/screen-with-me/pull/558 (`claude/tg1-together-compact`, lane A, 19 Nov 2026):
  while a game window lies over the side panel the Together card is compact (title, small faces, counts in one row;
  the buttons in one row, Share icon-only in voice), the share menu lifts over the game window; Test Lab
  `together.compact`; harness `together-compact`; hand test 27ak.

### QZ3. Quiz: a real ×2 joker (owner, 19 Nov 2026, "important"; Game Studio 2, first)
- Why: the owner finds ×2 "Double" useless as it is (played before you know the answer).
- What (owner confirmed, 19 Nov 2026): ×2 can be pressed **after
  picking an answer**, until the answer is shown: "give me double points for this question". Pressed before picking,
  it still works but the press costs answer time and loses the first-answer bonus. Once per game, like now. ½ and ↺
  stay unless the Planner says otherwise. Server-checked (`apps/server/src/quiz.ts`), rules text and How to play in
  EN + TR.
- Done when: ×2 after an answer doubles that question's points for a right answer (0 for a wrong one, no penalty);
  before an answer it costs the bonus; Test Lab hook `quiz.joker.double`; server unit test; e2e step in `games`.
- Tests: unit + e2e; owner's hand test.
- Owner's pick: "Cevaptan sonra" (Planner chat, 19 Nov 2026).
- Done: QZ3 PR (`claude/quiz-double-joker`, Game Studio 2, 19 Nov 2026): ×2 after answering until the reveal (right ×2,
  wrong 0; before answering no first-answer bonus), the reveal waits 2.5 s for it, Test Lab `quiz.joker.double`; with
  GD1's follow-ups for Quiz (`watchLink`, 60 s grace).

### PH4. A phone is used upright, except to watch the video (owner, 19 Nov 2026; lane A)
- Why: owner's pick "Her şey dik, video izleme hariç; dönmeyi kontrol edemiyorsak not çıksın" (Planner chat, 19 Nov
  2026, "important"): games, settings and dialogs held sideways were cramped or scaled down (PH2's `upright-turned`).
- What: a sideways phone keeps today's sideways video watching (the video, ⛶ Watch fullscreen, 💬 / 🎙 beside it, the
  video's fullscreen). Anything else held sideways (the Games / Search / Me tabs, any game, settings, dialogs, the home
  page, joining) shows one calm full-screen note "📱↻ Turn your phone upright" / "Telefonu dik tut" in the theme's
  colours, and nothing under it can be tapped. Where the browser allows it (`screen.orientation.lock('portrait')`,
  Android in fullscreen) the screen is locked upright instead. `device.ts` only (`isPhone`, `isSideways`). Replaces
  PH2's `html.upright-turned` scaled column for phones (removed); tablets unchanged.
- Done when: the note shows and blocks taps in each of those places on a Galaxy S5, an iPhone SE and an iPhone 13
  held sideways (EN + TR) and never while watching, on a tablet or a computer; Test Lab hook `phone.turnNote`; harness
  `phone-sideways` in the `site` job; first look; reference section, `changelog/next`, STATUS hand test.
- Tests: harness `phone-sideways` (+ `game-window-head`, `safety`); owner's hand test 27al.
- Owner's pick: "Her şey dik, video izleme hariç" (Planner chat, 19 Nov 2026).
- Done: https://github.com/alperenakturk/screen-with-me/pull/561 (`claude/ph4-phone-upright`, lane A, 20 Nov 2026):
  `ui/turn-note.ts` with `device.ts` `lockPortrait()`, PH2's `upright-turned` removed, Test Lab `phone.turnNote`,
  harness `phone-sideways` rewritten (S5 / SE / 13, EN + TR); hand test 27al.

### PH3. The phone's Games tab: the empty room's buttons whole in the video strip (GPH1 review, 19 Nov 2026; lane A)
- Why: in the Games tab's short video strip (52–152 px) the empty room's title and its two 44 px buttons were cut at
  the top and under "Back to video" on 568–640 px phones.
- Done when: on an iPhone SE, a Galaxy S5 and an iPhone 13 with a game in the Games tab and no video, the strip shows
  only Search / Invite, whole, above "Back to video"; the Room tab keeps the full card; the page never scrolls; Test
  Lab hook `phoneRoom.gamesTab`; harness `phone-games-tab` in the `site` job.
- Tests: harness; owner's hand test 27am.
- Owner's pick: none needed (a bug from the GPH1 review). Its second fix (no page scroll held sideways in PH2's scaled
  column) was dropped: PH4 removed that column.
- Done: PH3 PR (`claude/ph3-phone-games-tab-v2`, lane A, 20 Nov 2026; first built on `claude/ph3-phone-games-tab`).

### FW1. Five Frames: real words only, plus the missing categories (owner, 19 Nov 2026; Game Studio 2, after QZ4)
- Why: Five Frames accepts odd non-words, and categories such as country and city names are missing.
- What: clean the answer and accepted-guess lists (EN and TR) to common real words; add categories (countries,
  cities, and others a player would expect: animals, food, …) as word lists by category, with the category shown
  as a hint; a guess must be a real word of the language (or of the category's list).
- Done when: no non-word in the answer lists (a check script over the lists); each new category has enough answers
  for weeks of play in both languages; Test Lab hook `fiveFrames.category`; unit tests.
- Tests: unit + list check; owner's hand test.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/563 (`claude/fw1-five-frames-words`, Game Studio 2, 20 Nov 2026): guesses must be seen ≥ 5 times and answers
  ≥ 20 times in OpenSubtitles (offline filter, `<lang>-keep.txt` exceptions): EN 7,716 / 2,036, TR 7,657 / 2,056;
  seven categories per language (`<lang>-cat-<id>.txt`, 22–44 words) with the category select as the hint, its own
  daily word, save and share line; `build-words.py --check`; Test Lab `fiveFrames.category`; harnesses `five-frames`
  and `lab-games`; tickets centred on the whole row, stub without the tear line; hand test 27an.

### GPH1. Games on phones: proportions, taps and type fixed for good (owner, 19 Nov 2026; Game Studio, after GD1)
- Why: the owner says the games' UI on a phone is very bad: wrong proportions, tapping problems, text that shifts,
  blocks that overlap.
- What: every table and side game on a phone upright and sideways (iPhone SE, a mid Android, a big phone): take
  screenshots yourself (`scripts/shots.cjs`, games sweep), compare, and fix: nothing overlaps, no text jumps size,
  every control ≥ 44 px and tappable, the game fits its space without scrolling (CLAUDE.md §6). A fresh subagent
  reviews the shots (QA1) before the PR.
- Done when: the games sweep at phone sizes shows no overlap or cut text for every game; tap-target check passes;
  Test Lab hook `games.phoneSweep`; the shots are in the PR.
- Tests: games sweep harness in the `games` job; owner's hand test on his phone.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/556, https://github.com/alperenakturk/screen-with-me/pull/562,
  https://github.com/alperenakturk/screen-with-me/pull/566 (v0.9.97.182),
  https://github.com/alperenakturk/screen-with-me/pull/567 (Game Studio, 19–20 Nov 2026): the sweep's "nothing over a
  control" check and Lab `games.phoneSweep`; Duel, Last Heart six seats, Snack Bar / Window Garden notes, board gutter;
  Classics steady at the start, "(you)" hidden in the tab, XOX # lines, Sea Battle mid-battle tidy, Last Heart cards on
  tall phones; Quiz top bar, Five Frames picker in the head row; side-game notes off the art in a computer's window.
  Sideways phones dropped (PH4: phones are upright). Open leftovers: `design/games/phone-review-gph1.md` "Part 3a/3b".
  Hand tests 27ao, 27ap.

### EMO1. A hands emoji page (owner, 21 Nov 2026; lane A2)
- Why: the owner wants hand / finger gestures (👍 👏 🙌 👋 🤞 🫶 …) as their own page in the reaction picker.
- What: a new "Hands" tab in the reactions / emoji picker (👍 👏 🙌 👋 🤞 🫶 ✌️ 👌 🤙 🤘 👊 🙏 …), skin-tone choice if cheap;
  EN + TR names. Owner's pick: "El işaretleri sayfası" (Planner chat, 21 Nov 2026).
- Done when: the tab shows and sends; Test Lab hook; harness step.
- Done: https://github.com/alperenakturk/screen-with-me/pull/578 (lane A2): two hand pages of 8, six skin tones.

### RAIL2. The rail beside the video stays put; hide it from the rail itself (owner, 21 Nov 2026; lane A2, first)
- Why: the vertical control column that slides in at the video's right edge should be fixed by default; hiding it
  lives in the ⋯ menu today.
- What: the rail is always shown (fixed) by default; a hide button on the rail itself switches it to auto-hide (slides
  in on hover / tap as today); pressing it again pins it. Remove "hide frame" from ⋯. Saved per browser. Fullscreen
  YouTube keeps its own rules (nothing over the YouTube player).
- Done when: fixed by default, toggle works and persists; Test Lab `rail.pin`; harness; first look.
- Done: https://github.com/alperenakturk/screen-with-me/pull/573

### GN1. A chat message when someone opens a game table (owner, 21 Nov 2026; lane A2)
- Why: when a game is already open, a new table or a newcomer is easy to miss.
- What: opening a shared table posts a system line in the chat: the game's cover, "Alex opened Sea Battle", a Join
  button (one per table, not repeated; gone or greyed when the table closes or is full). Replaces nothing else.
- Done when: two people: one opens a table, the other joins from the chat line; Test Lab `chat.gameInvite`; e2e.
- Done: https://github.com/alperenakturk/screen-with-me/pull/575 (lane A2). No "full" state: tables take watchers, so they never fill.

### QZ5. Quiz: no true / false, "closest guess" numbers, a guess round (owner, 21 Nov 2026; Game Studio "Quiz")
- What: (1) remove true / false questions; turn the good ones into normal multiple-choice; (2) replace typed answers
  with numeric "closest guess" questions (years, amounts, calculations by topic); no first-answer bonus; ×2, 50:50 and
  second chance don't work on them; in the classic game 1–3 of them by game length; (3) Tournament: after every
  topic round, a 5-question closest-guess finale, no jokers: closest 200, next 100, third 50, others 0 (2 players:
  200 / 0; 3 players: 200 / 100 / 0); (4) more fun topics (films and series without naming specific pirated titles,
  games, travel …).
- Done when: no true / false left (test); closest scoring unit-tested; finale e2e; texts EN + TR.
- Done: https://github.com/alperenakturk/screen-with-me/pull/579 (Game Studio "Quiz"). The finale counts as a round (its winner gets a round win, its points add up). Filling the video's place (GFIT1 `data-fill`) follows in a small second PR.

### GFIT1. Games open in the video's place and fill it; Classics (owner, 21 Nov 2026; Game Studio "Classics", first)
- Why: "in every game the right column is too wide and the game too narrow"; 99 % of players play in the video's place.
- What: the shared stage rule above (`stage.ts`, shared lobby / side column CSS: one narrow side width for all
  games), always open in the video's place; then Classics (chess, dama, backgammon, reversi, XOX, Four) fills it.
- Done when: every table opens in the video's place; Classics' board is the biggest square that fits; sweep shots.
- Done: https://github.com/alperenakturk/screen-with-me/pull/571 (stage) + https://github.com/alperenakturk/screen-with-me/pull/583 (Classics).

### CAM3. Camera: start framed, resize from any edge, a real grid (owner, 21 Nov 2026; lane A, first)
- Why: some browsers start in the free camera mode (an old saved choice); the framed window resizes only from its
  bottom-right corner; with 4 people the tiles sat 3 in a row + 1 alone below, wasting space; heads were cut.
- What: (1) reset everyone's saved camera mode once (new storage key or migration): every browser, old or new, starts
  in the framed mode; free mode stays a choice. (2) The framed window (and free tiles) resize from every edge and
  corner, keeping the ratio. (3) Grid like Google Meet, done better: never more tiles in a lower row than an upper
  one, rows fill top-left first and shrink downwards (2 = side by side or stacked by the window's shape; 3 = a row or
  a column; 4 = 2×2; 5 = 3+2; 6 = 3+3 or 2+2+2 …), the layout picked from the window's aspect ratio to give each tile
  the biggest size; faces never cut (object-fit cover with a centre-top focus, or contain when a tile is very off-ratio).
  Read how Meet / Zoom / Discord tile first and note it in the reference.
- Done when: 1–8 cameras at 3 window shapes give the rule above (a unit test over the layout function); resize from
  all 8 handles; a fresh and an old profile both start framed; Test Lab `camera.grid` (fake cameras 1–8); harness in
  `site`; first look.
- Owner's pick: his message (Planner chat, 21 Nov 2026).
- Done: https://github.com/alperenakturk/screen-with-me/pull/577 (lane A). The window's shape is free (the grid re-rows); tiles keep 4:3 (Planner, 21 Nov).

### FW2. Five Frames Duel / co-op: timer, points, levels, more words (owner, 21 Nov 2026; Game Studio "Five Frames")
- Bug: two players both showed "2nd" though one finished first.
- What: (1) a time limit chosen when the table opens; time up = out; (2) points: first to solve +3, plus 7 → 1 by the
  guess it took (1st guess 7 … 7th guess 1); (3) my own board big, the others smaller; (4) difficulty Easy / Medium
  (recommended, default) / Hard / Mixed for daily, categories and Duel: odd words like a root form ("Fırat" refused,
  odd roots asked) go to Hard or out; (5) research more word lists (names, cities …) and add only what the game
  accepts; the "?" explains what kinds of words are not used.
- Done when: ranking bug fixed with a test; timer and points server-checked; levels; e2e with 3 players.
- Done: https://github.com/alperenakturk/screen-with-me/pull/574, https://github.com/alperenakturk/screen-with-me/pull/584,
  https://github.com/alperenakturk/screen-with-me/pull/588 (v0.9.97.186–189; levels, GeoNames cities CC BY 4.0).

### VC4. Voice 8, cameras 6, a chat note past that (owner, 21 Nov 2026; lane A, with CAM3)
- Why: 5 in voice and 4 cameras ran without trouble; the owner wants more room.
- What: voice limit 6 → 8, camera limit 4 → 6 (server + client constants); when a room goes past what we
  recommend, one plain chat note says the connection may suffer with many cameras and how many we recommend. The
  "Seste 1/6 · 📷 0/4" counter leaves the Together card (TG2).
- Done when: 8 voices / 6 cameras accepted, the 9th / 7th refused with the existing message; the note once per room;
  e2e; reference updated.
- Done: https://github.com/alperenakturk/screen-with-me/pull/591 (v0.9.97.190).

### PTT1. Push-to-talk: any key, and research talking from another tab (owner, 21 Nov 2026; lane A, with CAM3)
- Why: a friend's push-to-talk stopped when he switched tabs; the key is fixed to V.
- What: (1) the push-to-talk key can be changed (press-a-key picker in the voice settings, saved per browser, Esc
  cancels, common shortcuts refused). (2) Research and write in the reference: browsers never see keys of an
  unfocused tab (Discord's web app has the same limit; its desktop app has global keys). Options: the extension's
  `chrome.commands` global shortcut (toggle only, no key-up), a Document Picture-in-Picture mini window with a
  hold-to-talk button. Build the best one that is safe, or put the finding to the Planner if it needs a pick.
- Done when: the key changes and works; Test Lab `voice.pttKey`; e2e or harness; the research note in the reference.
- Done: https://github.com/alperenakturk/screen-with-me/pull/599 (any key; 🪟 talk window via Document Picture-in-Picture; no new extension permission; the global `chrome.commands` toggle is a later idea).

### TG2. A cleaner Together card + a sound settings icon (owner, 21 Nov 2026; lane A, with CAM3)
- Why: the owner finds the card wordy (screenshot 21 Nov: "Birlikte" title, "Seste 1/6 · 📷 0/4", "Ayrıl" in
  text, "Bas-konuş (V)" checkbox wrapping, "Paylaş ▾").
- What: no "Together" title; no voice / camera counter (VC4's chat note replaces it); Leave as an icon button with
  a name (tooltip + aria); Share as an icon only; push-to-talk moves into a new 🔊 sound settings button (Discord-like
  popover: push-to-talk on/off and key, input / output device, mic volume, noise suppression if we have it). Keep
  44 px targets on phones and the TG1 compact layout. The profile menu keeps avatar and name; Developer decides what
  else stays there and tells the Planner.
- Done when: the new card at 1366 / 1920 / phone; all actions reachable by keyboard; Test Lab `together.layout`;
  first look with the old and new screenshot.
- Done: https://github.com/alperenakturk/screen-with-me/pull/604.

### RC2. Session recap: quiet sound, cinema look, a button after 2 hours (owner, 21 Nov 2026; lane A2)
- Why: the recap starts terribly loud; the owner wants a more cinema-like design; it should not appear by itself.
- What: (1) volume: start low (−18 dB or so) with a fade-in; (2) offer 3–4 royalty-free, licence-checked music
  options (short previews in the PR) and send them to the Planner: the owner picks; (3) a cinema look (curtains,
  marquee lights, film grain, credits roll) with 2–3 directions as images to the Planner before building; (4) after 2
  hours together a "✨ Session recap" button shows for the host and everyone; it can be played once per session;
  pressing it prepares and starts (no second press if preparing is fast). Ideas for later (not now): film data, see LB1.
- Done when: the button rule, the once-per-session rule, the volume; Test Lab `recap.button` (fake 2 h); e2e; the
  owner's picks recorded.
- Owner's pick: music and look (Planner asks with the options).
- Done: https://github.com/alperenakturk/screen-with-me/pull/581 + https://github.com/alperenakturk/screen-with-me/pull/593 (v0.9.97.191; look C marquee, music 1).

### FR1. Rate the film together (host, extension) (owner, 21 Nov 2026; lane A2, after RC2)
- Why: while watching a film through the extension, the host can start a short fun poll that gets people talking.
- What: a "⭐ Rate the film" button in the rail, host only, film page (extension) only. Everyone gets the same few
  fixed questions one after another: stars 0.5–5 (half stars, Letterboxd-like), "Who liked it most?", "Who liked it
  least?", and 1–2 more conversation starters; then a results card (average stars, picks with names) that invites
  "why?" in chat. Nice design; EN + TR; no film title is sent anywhere outside the room.
- Done when: two people on a demo film page answer and see the results; Test Lab `film.rate`; e2e; first look.
- Done: https://github.com/alperenakturk/screen-with-me/pull/595 (v0.9.97.191).

### LB1. Research: Letterboxd / film data (owner, 21 Nov 2026; Research)
- Question: can users connect Letterboxd (or we read film data) for recap comments and film suggestions? Check
  Letterboxd's API terms (access is by application), TMDB / Wikidata as alternatives, privacy, and what we may show.
  Output: `docs/internal/research/film-data.md` + a Proposed card.


Security and Research suggestions: `docs/internal/cards-proposed.md`.
- Done: research `docs/internal/research/film-data.md`, https://github.com/alperenakturk/screen-with-me/pull/605 (Letterboxd API closed to us; TMDB recommended; proposed card FILM1).

### DG2. Draw & Guess: a big canvas, a small side, the results bug (owner, 21 Nov 2026; Game Studio "Draw")
- Bug: when a drawing ends, the results view shrinks the play area to ~10 % (screenshot 21 Nov).
- What: canvas large like draw.io, players list compact, chat readable below or beside; results fit without shrinking.
- Done when: results keep the canvas size; layout at 3 sizes; e2e round with 3 players.
- Done: https://github.com/alperenakturk/screen-with-me/pull/582 (v0.9.97.188).

### SB2. Sea Battle: ship themes, drag to place, watch the attacker, a fun sinking (owner, 21 Nov 2026; Game Studio "Sea")
- What: (1) pick a ship theme (2–3 drawn sets, not plain squares); (2) place ships by dragging them straight onto the
  board (snap to the nearest valid spot, rotate with a tap / R); (3) with 3+ players: my own sea big, plus a second
  view that follows the current attacker: whose sea they aim at and where their pointer is (live, throttled); (4)
  when a player's fleet is gone: a short explosion, "ALEX SANK!" in a playful tone, their chip crossed out.
- Done when: all four at 2 and 4 players; e2e; first look; art licence-clean.
- Done: https://github.com/alperenakturk/screen-with-me/pull/576, https://github.com/alperenakturk/screen-with-me/pull/585, https://github.com/alperenakturk/screen-with-me/pull/589 (v0.9.97.187 / .191; Navy / Pirates / Bath toys).

### LH4. Last Heart: review, smooth animations, sounds, design (owner, 21 Nov 2026; Game Studio "Last Heart")
- What: a detailed play-through review (bugs, rules, layout at 3 sizes), then fixes; smooth card / chip animations
  and sounds if missing; a nicer table design. Report findings to the Planner before big redesigns.
- Done when: the review file `docs/internal/design/games/last-heart-review.md`, its fixes merged; e2e.
- Done: https://github.com/alperenakturk/screen-with-me/pull/592, https://github.com/alperenakturk/screen-with-me/pull/594, https://github.com/alperenakturk/screen-with-me/pull/596, https://github.com/alperenakturk/screen-with-me/pull/597, https://github.com/alperenakturk/screen-with-me/pull/601 (Game Studio "Last Heart", 21 Nov 2026; v0.9.97.193): review file (17 findings), out-of-turn moves keep the 30 s clock, "takes N from the middle" + per-seat net, deal / chip / pot motion + five sounds, `.pk` styles in poker.css, round table (pick A) in the video's place, harness `scripts/harness/last-heart/run.cjs` in the `games` job, area file `architecture/last-heart.md`.

### CI4. Flaky CI steps that cost a re-run (Planner, 21 Nov 2026; lane A, after TG2)
- Why: games-more "games-shorts: a Short opens the Shorts view" (a real YouTube Short via `via-youtube.cjs`, 15 s)
  and Sea "a tap in another corner zooms" fail on the first attempt of many PRs and pass on the re-run: each costs a
  full ~30 min CI run. cam-phone fails only inside cloud containers.
- What: no required step depends on a third-party site's response time (stub the player or serve a local Short; keep
  a real-YouTube check as a non-required step); find the Sea zoom race; document cam-phone's container limit.
- Done when: 10 CI runs in a row without a first-attempt failure on these steps.
- Done: https://github.com/alperenakturk/screen-with-me/pull/608 (lane A, 21 Nov 2026): `scripts/harness/fake-youtube.cjs` stands in for YouTube's player in every harness except yt-focus (continue-on-error, the one real-YouTube step); Sea zoom check waits for the zoom-out; cam-phone's container limit in `cloud-testing.md`. New harnesses use `fakeYouTube(ctx)` unless the test is about YouTube. The 10-run count starts at #608; the Planner watches it.

### QZ5b. Quiz fills the video's place; shared-stage leftovers (Planner, 21 Nov 2026; a fresh Game Studio session)
- Why: QZ5 left Quiz on its design shape (empty bands in the video's place); GFIT1's sweep left `tabup/tr/word` (the
  solo Five Frames legend at 12.8 px on an upright tablet in Turkish) below the 13 px rule; the topic chip wraps on a
  tablet; low disabled-button contrast and a small 🏆 count in Quiz.
- What: Quiz opts into `data-fill` + `var(--game-side)` (its own rules in room.css / lobby.css only); fix the three
  sweep findings.
- Done when: 1366 / 1920 / tablet / phone shots; games sweep green; first look.
- Done: https://github.com/alperenakturk/screen-with-me/pull/609, https://github.com/alperenakturk/screen-with-me/pull/612 (Game Studio "Quiz fill", 21 Nov 2026; v0.9.97.197): Quiz fills the video's place (`games/quiz.css`, `data-fill`), compact player rows (8 fit), sweep leftovers fixed (topic chip "…", grey jokers, 🏆 pill, Five Frames legend 14 px); Test Lab hook `quiz.fill`; #612: the lab `quiz.toEnd` step stopped skipping into a rematch (harness-only, not a player bug), quiz-click checks it.

### KB1. Every shortcut works without clicking first; one clear priority (owner, 22 Nov 2026; lane A)
- Why: today a key often needs a click on the player or the game first (focus is inside the YouTube iframe or
  nowhere useful); the owner wants keys to "just work" wherever they make sense.
- What: one key router for the room. Priority: typing in a text box > the open game (in the video's place or a free
  frame, the game gets every key it uses, e.g. Five Frames' letters, T, Enter, without a click on it) > the room's
  keys (Space = play / pause the video everywhere, also in the Shorts view and with a side game open; ← / → seek 5 s;
  ↑ / ↓ next / previous Short; T cinema mode; M mute in voice …). Focus never stays trapped in the YouTube iframe
  (after a click on the player, focus comes back to the page so keys keep working); no frame "selection" ring just
  to enable keys. A small "Keyboard shortcuts" list in help / `?` shows the table. Computer first; phones unchanged.
- Done when: a harness presses each key with focus in each place (body, YouTube iframe after a click, game frame,
  chat box) and checks the right action; Test Lab hook `keys.map` prints the active table; reference section; first
  look; owner's hand test.
- Done: https://github.com/alperenakturk/screen-with-me/pull/620 (lane A, 22 Nov 2026; v0.9.97.200): one key router `apps/web/src/ui/keys.ts` (typing > dialog > open game > focused widget > room keys), Space / K, ← / →, ↑ / ↓, T everywhere; Test Lab `keys.map`; harness `scripts/harness/keys` (games-more); room JS budget 150 kB.

### VS1. A video starts fast; never a silent black screen (owner, 22 Nov 2026; lane B)
- Why: opening a video sometimes shows black for ~8 s or needs a reload, even alone in the room; Watch2Gether
  starts at once.
- What: measure every step from link to first frame (`?measure=1`, server round trips, the everyone-ready wait, the
  YouTube iframe load, `command()` retries) alone and with 2 people; find why the black screen happens; start the
  video for whoever is ready (alone = at once) and show a clear "Loading video…" / "Waiting for Alex…" state, never a
  silent black; a stuck load retries by itself before asking for a reload.
- Done when: alone a YouTube video shows its first frame within ~2 s on the fake player harness and on live (timed);
  a `sync-engine.test.ts` scenario for the fix; Test Lab hook `video.startTiming`; the cause written in reference.
- Done: https://github.com/alperenakturk/screen-with-me/pull/630 (lane B, 22 Nov 2026; v0.9.97.200); follow-up https://github.com/alperenakturk/screen-with-me/pull/641 (an early tab click counts as the choice, harness `tab-early`). Start speed work continued as VS2.

### SHW1. Shorts move like Reels: wheel, swipe and keys with a smooth slide (owner, 22 Nov 2026; lane B, after VS1)
- Why: the owner wants Shorts to scroll like Reels on a computer: the mouse wheel moves to the next one, and the
  move slides (the old one goes up while the new one comes in).
- What: in the Shorts view the wheel / trackpad moves one Short per gesture (debounced), with a slide animation
  (off with reduce motion); the same slide for ↑ / ↓ (keys come from KB1's router) and phone swipes; everyone in the
  room still moves together.
- Done when: harness: one wheel gesture = one move for both people; Test Lab hook `shorts.slide`; first look.
- Done: https://github.com/alperenakturk/screen-with-me/pull/633 (lane B, 22 Nov 2026; v0.9.97.200): one wheel / swipe / ↑ ↓ = one Short with a slide, a lazy chunk with the Shorts view (0 kB room JS).

### CAM4. Camera window done properly, studied from Meet, Zoom and Discord (owner, 22 Nov 2026; a fresh session)
- Why: in the framed camera window most of the frame is background, not the camera (the owner sees ~5–10 % video);
  he wants it as good as the big call apps, on a computer first.
- What: research first (`docs/internal/research/camera-ui.md`: Meet, Zoom, Discord, Teams, FaceTime web: tile
  layouts, resize, pin, hide self, spotlight, minimise); then the camera fills ~95 % of its window, tiles reflow as
  the window is resized from all four sides and corners, pin a person, hide my own tile, a compact strip mode. Phone
  and tablet: keep it simple (only what is needed, nothing broken). Anything that would make the picture worse goes
  to the owner as a question instead.
- Owner's pick (22 Nov 2026): crop a little (never more than a quarter, face kept top-middle; window snaps to the cameras).
- Done when: research file; 1366 / 1920 shots with 1–6 cameras show ≥ 90 % camera area; resize harness; Test Lab hook
  `cam.layout`; first look; owner's hand test with friends.
- Done: https://github.com/alperenakturk/screen-with-me/pull/625, https://github.com/alperenakturk/screen-with-me/pull/636 (Camera lane, 22 Nov 2026; v0.9.97.200, QA-12 fix v0.9.97.203): research `research/camera-ui.md`, camera fills its window, resize from every edge. The camera was redone again as CAM5 (23 Nov).

### UI5. The room's video sits centred: a small empty band at the bottom (owner's friend, 22 Nov 2026; lane A, after KB1)
- Why: on a computer the video frame sits high; the friend wants it lower. The footer (privacy, terms…) stays gone.
- What: the room layout ends a little above the window's bottom: a plain empty band (no footer, no chat, no panel
  reaching into it), so the video frame reads as centred; the chat column ends at the same line. Computer only.
- Owner's pick (22 Nov 2026): A, a small band (~35 px at 1366, ~48 px at 1920).
- Done when: shots at 1366 and 1920 (before / after) to the Planner for the owner's pick; first look.
- Done: https://github.com/alperenakturk/screen-with-me/pull/626 (lane A, 22 Nov 2026; v0.9.97.200): a plain band `clamp(16px, calc(6dvh - 31px), 56px)` under the room view (16 px at 1366×768, ≈ 34 px at 1920×1080).

### NEON2. A new Neon theme: cyberpunk, bright, not dark-and-gridded (owner, 22 Nov 2026; Design, then lane A)
- Why: the owner dislikes today's Neon (dark, grid-like, odd mood, worst on the home screen) and Stub's Neon
  headphones do not sit on his head.
- What: Design makes 2–3 options of a cyberpunk neon look (colours, glow, home screen + room), and refits Stub's
  headphones; the owner picks in the Planner's chat; then a developer builds it (`themes.ts`, theme art scripts).
- Owner's pick (22 Nov 2026): A · Night City + the headphone refit (spec `docs/internal/design/neon2.md`).
- Done when: the pick is live; contrast rules (§7 Accessibility) hold; first look.
- Done: https://github.com/alperenakturk/screen-with-me/pull/619 (Design spec `design/neon2.md`), https://github.com/alperenakturk/screen-with-me/pull/621 (build, 22 Nov 2026; v0.9.97.199): Night City tokens, wordmark tube, scene art, refitted headphones; Neon stays a plain theme on a phone.

### NX1. Watching a film site without the extension (owner, 22 Nov 2026; Research, then lane A)
- Why: Watch2Gether lets people paste a film site link without an extension (it opens the site in a separate window
  and keeps its own room below); many people won't install an extension.
- What: research how Watch2Gether (and SyncUp, Teleparty, Kosmi) do it, what sync is possible without the extension
  (a page cannot read or control another site's video: manual "3-2-1 start together", room chat, voice), new tab vs
  new window and why; then a proposal: "Open the film in a window" + a simple sync remote for people without the
  extension, while extension users keep today's overlay.
- Owner's pick (22 Nov 2026): A, a film window + hand remote (Ready, 3-2-1, Pause everyone) + the always-on-top remote (built as NX2).
- Done when: `docs/internal/research/no-extension-films.md` + a build card the Planner sends to the owner.
- Done: https://github.com/alperenakturk/screen-with-me/pull/616 (Research, 22 Nov 2026: `research/no-extension-films.md`, `research/no-extension-sources.md`); built as NX2: https://github.com/alperenakturk/screen-with-me/pull/627, https://github.com/alperenakturk/screen-with-me/pull/639 (v0.9.97.201): "🪟 Watch in a window" + the hand remote (lazy `ui/hand-sync.ts`, Ready / 3-2-1 / Pause everyone, 📌 floating remote), Security review 5 R5-3 / R5-7 fixed. Slow-network click fix: HW1.

### SRC3. Every source we can play without the extension (owner, 22 Nov 2026; Research, then lane B)
- Why: the owner wants YouTube Music, Spotify, Dailymotion, Vimeo, SoundCloud, Twitch and any other source that can
  work, added now.
- What: refresh `research/more-players.md` + `no-extension-sources.md` (what works today, what each needs: a key, a
  login per listener, our own domain); then build in order of value: Vimeo (needs `VIMEO_TOKEN`), Dailymotion (DM1,
  needs the Player ID), SoundCloud, HLS / audio files, Twitch (after the domain), YouTube Music links (already playlists:
  check albums / songs); Spotify only if full tracks work (research said previews only).
- Owner's pick (22 Nov 2026): "add everything that can work"; picker: keep 12 tiles, 🔗 tile "Video, music or live link", 📻 Radio in place of "Dailymotion · Coming" until DM1. Spotify / Apple Music: the owner is still deciding. "JartJurt": dropped.
- Done when: the research table to the Planner; each source as its own PR with a fake-player harness.
- Done: https://github.com/alperenakturk/screen-with-me/pull/616 (research), audio file links (#617), https://github.com/alperenakturk/screen-with-me/pull/618, https://github.com/alperenakturk/screen-with-me/pull/622, https://github.com/alperenakturk/screen-with-me/pull/624, https://github.com/alperenakturk/screen-with-me/pull/628, https://github.com/alperenakturk/screen-with-me/pull/632 (B2, 22 Nov 2026; v0.9.97.198–.200): audio files, SoundCloud, Twitch videos / clips + Twitch / Kick live, HLS (lazy hls.js 1.7.4), 📻 web radio; Security review 5 R5-1 / R5-4 / R5-5. Not done by design: Spotify / Apple Music (owner deciding), Dailymotion (DM1, parked), Vimeo search waited for `VIMEO_TOKEN`. Fixes: SRC3-fix1.

### SET1. Search box ready, no remembered search source, a reset button (owner, 22 Nov 2026; lane A)
- What: the room opens on YouTube search every time (old `searchSource` key deleted) with the cursor in the link box on a computer; Settings → About → "Reset this browser's Sidelit data" (lazy `ui/browser-reset.ts`, the extension's copy emptied through the existing store-push message, no protocol bump); `privacy.html` EN + TR; Test Lab `sources.state`, `settings.resetState`.
- Done: https://github.com/alperenakturk/screen-with-me/pull/657 (v0.9.97.207).

### SET1b. The search box takes the cursor only in an empty room (Planner, 23 Nov 2026; lane A)
- What: with a video playing or queued the box is skipped, so Space / arrows / T work at once; a video starting gives the cursor up (`releaseReadyBox()` in `ui/keys.ts`); Test Lab `sources.state` reports `readySkipped`; harness `keys` SET1b block.
- Done: https://github.com/alperenakturk/screen-with-me/pull/662 (v0.9.97.210).

### UX7. Our own dialogs instead of the browser's; my camera never mirrored (owner, 22 Nov 2026; lane A)
- What: no native confirm / alert / prompt left on the site or in the extension (`ui/confirm.ts`: centred, Enter = yes, Esc = no, focus trapped); kick asks with the friend's name; my own camera is never mirrored anywhere; Test Lab `ui.kickDialog`, `voice.myCamTransform`; knock harness checks the kick dialog.
- Done: https://github.com/alperenakturk/screen-with-me/pull/659 (v0.9.97.208).

### GC1. Quiz and Five Frames trim, a Psychology topic (owner, 22 Nov 2026; Game Studio)
- What: 771 of 6666 quiz questions retired (`quiz-trim.ts`, ids unchanged), a `psychology` topic with 210 questions EN + TR (OpenStax facts, credited), Five Frames word list trimmed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/652, https://github.com/alperenakturk/screen-with-me/pull/653 (v0.9.97.207).

### GP1 (second card with this id). Games polish: one bot button, garden meters, guess results, two Sea themes, Last Heart bugs (owner, 22 Nov 2026; Game Studio)
- What: Classics and Sea Battle get one "Play vs bot" button (the stronger level); Window Garden pot meters and Test Lab `garden.dry`; Quiz closest-guess result table (harness `quiz-guess`); Sea Battle themes Vikings + Snack boats; Last Heart bug hunt (80k simulated hands, rematch / all-in / seat fixes).
- Done: https://github.com/alperenakturk/screen-with-me/pull/650, https://github.com/alperenakturk/screen-with-me/pull/654, https://github.com/alperenakturk/screen-with-me/pull/655, https://github.com/alperenakturk/screen-with-me/pull/656, https://github.com/alperenakturk/screen-with-me/pull/660 (v0.9.97.207–.208).

### SRC3-fix1. Vimeo starts, no white side bars, the box takes the video's shape (owner, 22 Nov 2026; lane B)
- What: Vimeo's slow first play no longer read as a blocked autoplay; side bars never white (`.slot iframe {color-scheme: light}`); on a computer the video box takes a 4:3 / upright picture's ratio (16:9 fallback, cinema mode too, a table gets the full box); plain "Start watching" wording EN + TR; Test Lab `player.autoplay` reports `picture` and `boxRatio`; harness `video-aspect`.
- Done: https://github.com/alperenakturk/screen-with-me/pull/645 (v0.9.97.206), https://github.com/alperenakturk/screen-with-me/pull/647 (v0.9.97.207), https://github.com/alperenakturk/screen-with-me/pull/661 (v0.9.97.209).

### EXT9. Film pages that move, "Not the film?", who is on the film page (owner, 23 Nov 2026; lane B)
- What: the real cause of the owner's broken film page was a site that redirects to a new address (not mixed versions): a redirect right after we send a tab is followed (EXT9-1, harness `embed/mixed.mjs`); `EXT_COMPAT` contract number and store detection via `update_url` (EXT9-1b); a "Not the film?" card with 🎯 Pick video / 👁 Show page / ✕ (EXT9-2, `design/film-ads.md`, no ad blocking); People shows "🎬 Film page" / "🏠 In the room" and a 🎬 on the face (EXT9-3); harness waits instead of sleeps.
- Done: EXT9-1 #667 (merged through https://github.com/alperenakturk/screen-with-me/pull/672), https://github.com/alperenakturk/screen-with-me/pull/672 (v0.9.97.212), https://github.com/alperenakturk/screen-with-me/pull/671 (v0.9.97.211), https://github.com/alperenakturk/screen-with-me/pull/669 with #682 (v0.9.97.214).

### VS2. Start speed, deeper: Shorts pre-cued, sync follow-ups (owner, 23 Nov 2026; lane B)
- What: the next Short is pre-cued and a lone viewer's late "primed" message counts (Shorts alone 1.60 → 1.07 s, two people 1.60 → 1.32 s; `research/start-speed.md`); a slowly playing fresh player is not rebuilt from 0:00; a move the server refuses as `rate_limited` is undone; a seek right after my own play survives the room's echo (Twitch race).
- Done: https://github.com/alperenakturk/screen-with-me/pull/673 (v0.9.97.212), https://github.com/alperenakturk/screen-with-me/pull/686 (v0.9.97.216). Open question routed to the owner: the 3-2-1 start countdown (answered 23 Nov: stays 3 s).

### SLOT1. The frame belongs to one thing per person (owner, 23 Nov 2026; lane A)
- What: `ui/frame-owner.ts` (video | game | camera | stream | none per person): a table, stream or camera in the video's place unloads only my video; leaving asks "The room is watching X — join in?"; rail ⋯ "Close the video"; streams open in the frame (⧉ Pop out / ▣ back); Shorts keep free frames; fullscreen with a table = the place made big, ⤢ Bigger = cinema. Replaces GW2 / GW3's YouTube rule (CLAUDE.md §7). Test Lab `frame.state`, `frame.close`, `frame.join`, `stream.frame`; harness `scripts/harness/frame-owner` (games-more).
- Done: https://github.com/alperenakturk/screen-with-me/pull/674 (v0.9.97.218).

### CAM5. Cameras three ways, like Meet (owner, 23 Nov 2026; Camera lane)
- What: in the frame (the others fill it, me small bottom right), fullscreen, or the framed window; the free layout and 🙈 removed; the bar is 📷 · frame · ⛶ · ⋯; a click hides a camera (👁 N brings it back); fixes for the window resizing by itself, the thin line, the other-tab picture-in-picture (all cameras) and the camera turning off after the film page (`voiceCam:<room>`, optional `quiet` field); `ui/cam-frame.ts` seam; Test Lab `cam.frame`, `cam.pip`; room JS budget 152 kB.
- Done: https://github.com/alperenakturk/screen-with-me/pull/670 (v0.9.97.211).

### RC4. The recap reaches everyone, only the host starts it (owner, 23 Nov 2026; lane A3)
- What: on the film page in "Show the page" mode the recap stage was 0×0: the show now takes the film page out of that mode and out of the film's fullscreen; the show carries the server time (`RecapShow.now`, optional); the server's alarm ends it 1 min after the last scene; guests get "🙋 Ask the host for the recap" (`not_host`); harness `recap/run.cjs`, local `recap/shell.mjs`; Test Lab `recap.state` reports `role` and `visible`.
- Done: https://github.com/alperenakturk/screen-with-me/pull/668 (v0.9.97.211).

### RC3. Recap group photo: three designs, everyone picks a pose (owner, 22 Nov 2026; Design, then lane A4)
- What: after the poster a design bar (Premiere default, Lantern night, Scrapbook); one shared 3-2-1, the camera if it is on (`PHOTO_DEFAULT_POSE = 'camera-if-on'`) or an avatar, "🚫 Not me", ⬇ PNG, ↻ up to 3 takes; extension film page draws everyone as avatars; `privacy.html` lines; Test Lab `recap.photo`; design `design/recap-photo.md`.
- Done: https://github.com/alperenakturk/screen-with-me/pull/651, https://github.com/alperenakturk/screen-with-me/pull/658 (design), https://github.com/alperenakturk/screen-with-me/pull/680 (v0.9.97.214), https://github.com/alperenakturk/screen-with-me/pull/685 (v0.9.97.217).

### DG3. Draw & Guess: the drawer earns too (owner, 23 Nov 2026; Game Studio)
- What: each correct guess credits the drawer 60–120 (time left), +80 when everyone guesses, 0 when nobody does (server only, no protocol bump; `design/games/draw-scoring.md`); the drawer's points on their own top line; how-to text EN + TR; Test Lab `draw.scoring`.
- Done: https://github.com/alperenakturk/screen-with-me/pull/666 (v0.9.97.210).

### WD2. Quiz: no question gives its answer away (Planner, 23 Nov 2026; Game Studio)
- What: currency options are units alone, spelling kin never side by side; element distractors start like the symbol; a `quiz-giveaway.ts` rule + unit test over every imported question; 30 retired (trim list 787); `design/games/quiz-giveaway.md`.
- Done: https://github.com/alperenakturk/screen-with-me/pull/676 (v0.9.97.213).

### CI5. Flaky CI steps, a fixed-wait ratchet, a flake tracker (council review, 23 Nov 2026; lane B ops)
- What: flake fixes (games-shorts / games-youtube / shorts-tidy: a real product bug, a link sent before the room's first welcome was dropped, fixed in `room.ts` `addMedia`; draw-layout, game-proportions, offline chunk, snack-bar-3, hand, player-letterbox, vimeo, video-start, quiz-guess); `scripts/check-waits.mjs` (a PR fails only for waits it adds); `scripts/ci-flakes.mjs` + a daily workflow writing `docs/internal/ci-flakes.md`; three harnesses moved from `site` to `e2e`.
- Done: https://github.com/alperenakturk/screen-with-me/pull/679, https://github.com/alperenakturk/screen-with-me/pull/681, https://github.com/alperenakturk/screen-with-me/pull/683, https://github.com/alperenakturk/screen-with-me/pull/688 (main run 45129272883 green, v0.9.97.213–.217). Tracked, not fixed: snack-bar-3 "eight stands", Draw & Guess 3-turn loop.

### CI6. A seek-safe shared CI test video (CI5 finding, 23 Nov 2026; lane B ops)
- What: the test video is served by a byte-range server (python http.server could not seek) and encoded with a keyframe every second; the video-seek check (incl. a seek to 30 s) runs in CI.
- Done: https://github.com/alperenakturk/screen-with-me/pull/690 (v0.9.97.217).

### VC2. Voice rejoin race; sharper cameras with few people (CI5 finding + owner, 23 Nov 2026; Camera lane)
- What: VC2.1: after a quick leave → rejoin a friend's link could stay new / new and the camera never came (Test Lab `voice.rejoin` loop in a lazy chunk); VC2.2: a per-friend quality ladder (640×480 with two people, steps down with more or on a weak link, back after ~15 s calm; Test Lab `cam.quality`); room JS budget 155 kB.
- Done: https://github.com/alperenakturk/screen-with-me/pull/684 (merged through https://github.com/alperenakturk/screen-with-me/pull/687), https://github.com/alperenakturk/screen-with-me/pull/687 (v0.9.97.215). The floor became 480×360 in CAM7.

### QZ7. Quiz fits a 360 px phone; Sea Battle's empty watchers button (CI5 finding, 23 Nov 2026; Game Studio)
- What: long questions and four answers whole at full size on a small phone; players as compact chips two to a row; the closest-guess table shows everyone; the end card and "Settings and scores" fit; Sea Battle hides its empty 👁 button until the state names watchers.
- Done: https://github.com/alperenakturk/screen-with-me/pull/689 (v0.9.97.217).

### QZ8. Quiz keeps its size on big screens; ties; Stub's bubble (QZ7 follow-up, 23 Nov 2026; Game Studio)
- What: in the video's place the card steps itself down for the longest questions (`fitCard`, `qz-s1..3`; never under 15 px text or 44 px buttons) instead of shrinking the game (sweep `quizLong`, CI game-windows job); Stub's bubble top left of the card; equal scores share a podium step (Quiz, Draw & Guess, result card); tie line EN + TR; the game head never cuts the opener mid-word (QA2); quiz-guess sockets rejoin.
- Done: https://github.com/alperenakturk/screen-with-me/pull/693 (v0.9.97.221). Polish leftovers: QZ9.

### CAM6. The camera stage claims the frame (SLOT1 follow-up, 23 Nov 2026; Developer)
- What: putting the cameras in the video's place goes through `camFrame()` → `frameOwner.claim('camera')`: only my video unloads, Join restores it in sync, removing the cameras releases the frame; the free camera window moves off the "Join in" button; Test Lab `frame.state` reports `cams`; the Test Lab sweep's `scenario.wait` stall fixed (`withVideo()` starts a fresh sync test with < 8 s left).
- Done: https://github.com/alperenakturk/screen-with-me/pull/691 (v0.9.97.219).

### HW1. "Watch in a window" works on a slow network (CI5 finding, 23 Nov 2026; Developer)
- What: a click that beats the lazy hand-sync chunk opens the blank window inside the click (`ui/film-window.ts`) and the chunk sends it to the film when it arrives; Test Lab `hand.window`.
- Done: https://github.com/alperenakturk/screen-with-me/pull/692 (v0.9.97.220).

### QA4. A full QA sweep of the site, with fixes (Planner, 22 Nov 2026; lane A)
- What: `scripts/shots.cjs` over every site screen and game (EN + TR, themes) plus a crawler; findings QA-1..QA-23 in
  `qa-sweep-22nov.md`; fixes: "You deleted a message", a fixed room-name example, `bluetooth` dropped from
  Permissions-Policy, 24 px TR / EN buttons, the empty phone chat's activity button hidden.
- Done: https://github.com/alperenakturk/screen-with-me/pull/635, https://github.com/alperenakturk/screen-with-me/pull/637, https://github.com/alperenakturk/screen-with-me/pull/638 (v0.9.97.201–.202). Open findings QA-15..QA-23 stay in `qa-sweep-22nov.md`.

### QA5. First-look shots use the YouTube stand-in (QA4 finding, 22 Nov 2026; lane A)
- What: `scripts/shots.cjs` serves the fake YouTube page, so a blocked real YouTube no longer shows a network error in
  the first-look pictures (`cloud-testing.md`).
- Done: https://github.com/alperenakturk/screen-with-me/pull/640 (v0.9.97.201).

### CAM7. Camera never below 480×360; a weak-link notice (owner, 23 Nov 2026; Camera / lane A)
- What: the per-friend quality ladder keeps a 480×360 floor at every step (only frame rate and bitrate fall, min 12
  fps); a link that cannot carry the floor pauses that copy (the friend freezes, never under 360p); "📶 Your connection
  is weak" on my tile and "📶 weak connection" on a friend's (EN + TR); Test Lab `cam.weak`.
- Done: https://github.com/alperenakturk/screen-with-me/pull/694 (v0.9.97.222).

### CAM8. Cameras open beside the video when the frame is busy (owner, 23 Nov 2026; Camera / lane A)
- What: 📷 with a video, game or stream in the frame opens the cameras in a free window (bottom of the side panel over
  the chat), nothing unloads; an empty frame takes the cameras straight in; 🖼 still puts them in the frame with
  "Join in?" for the others; turning the cameras off in an empty room lets the next video play at once.
- Done: https://github.com/alperenakturk/screen-with-me/pull/700 (v0.9.97.225).

### CI7. Two camera CI flakes (CI5 tracker, 23 Nov 2026; Camera / lane B ops)
- What: voice-rejoin: the answerer also asks for a new offer when the connection it answered is still `new` after
  `STUCK_AFTER_MS` (5 s) (`voice-p2p.ts` `waitOffer`, unit test); frame-owner waits for state instead of a fixed 1 s;
  both harnesses print diagnostics on a failure (`ci-flakes.md` "Fixes").
- Done: https://github.com/alperenakturk/screen-with-me/pull/704 (v0.9.97.227). Watched: frame-owner "closing the
  table leaves Join in?", game-windows `quizLong`, e2e "Video start time" (CI8 if they repeat).

### GN2. "Close my table and open the new game?" (owner, 23 Nov 2026; Game Studio)
- What: the opener of a table who picks another table game gets an in-page dialog "You have a {game} table open. Close
  it and open {new game}?" [Keep playing] [Close and open] (TR "Açık bir {oyun} masan var. Kapatıp {yeni oyun} masası
  açalım mı?"); the old table closes for everyone and the new one opens in the frame; side games switch without asking;
  Test Lab `game.switch`.
- Done: https://github.com/alperenakturk/screen-with-me/pull/696 (v0.9.97.223), https://github.com/alperenakturk/screen-with-me/pull/703 (TR copy, v0.9.97.226).

### QZ9. Quiz polish from QZ8's first look (Game Studio, 23 Nov 2026; Game Studio)
- What: the result card covers the lobby; the lose line follows the margin ("So close. One more round?" only after a
  close loss, else "Not your round this time. One more?"); the answers fill the card on a sideways tablet; the podium centred.
- Done: https://github.com/alperenakturk/screen-with-me/pull/697 (v0.9.97.224).

### AP1. A blocked autoplay starts muted, in sync, with "🔊 Tap for sound" (owner, 23 Nov 2026; lane B)
- What: when the browser refuses sound the video starts muted in step with the room with a small pill ("🔊 Click for
  sound" with a mouse, "🔊 Tap for sound" on touch; TR "Ses için tıkla / dokun"); one click or any click on the page
  gives sound; the old card only when even muted play is refused; Test Lab `autoplay.block`.
- Done: https://github.com/alperenakturk/screen-with-me/pull/695 (v0.9.97.223), https://github.com/alperenakturk/screen-with-me/pull/701 (wording by device, v0.9.97.225).

### DG4. Draw & Guess: themes and a target score (owner, 23 Nov 2026; Game Studio)
- What: lobby rows Game language, Theme (13 themes incl. Kids, EN + TR, ≥ 150 words each) and "Game ends" (after
  1 / 2 / 3 rounds or first to 500 / 1000 / 1500 / 2000); the picked theme above the word and in the head; a new table
  remembers the last theme and ending. One theme or Mixed; several themes at once not built (owner, 23 Nov).
- Done: https://github.com/alperenakturk/screen-with-me/pull/702 (v0.9.97.225).

### NAME3. Research: deep check of the three name finalists (owner, 23 Nov 2026; Research)
- What: domains, trademarks, products and handles, meanings in seven languages, the 50-point score:
  Seatlit 35, Sofalight 32, Lumisofa out (`docs/internal/research/name-3.md`).
- Done: https://github.com/alperenakturk/screen-with-me/pull/699 (v0.9.97.223). The owner's pick is pending.

### CAM9. Camera round 2 (owner, 23 Nov 2026; Camera / lane A)
- What: CAM9a the rail and its windows (emojis, ⋯, 🎮) stay above cameras in the frame (Test Lab `cam.rail`); CAM9b
  cameras open in a small own window beside an open side game, never over it; CAM9c a click on a friend's camera opens
  its menu (Pin, Mute for me, Hide for me; a hidden camera comes back from the face in the Together card); CAM9d one ⋮
  beside each name per tile, no overlap (`cam.tileMenu`); CAM9e a phone's camera comes back when the page shows again
  (app switch, notification shade); CAM9f 🖼 on the film page explains "only in the room view". Room JS budget 159 → 161 kB.
- Done: https://github.com/alperenakturk/screen-with-me/pull/708 (v0.9.97.229), https://github.com/alperenakturk/screen-with-me/pull/713 (CAM9b–d, f, v0.9.97.230), https://github.com/alperenakturk/screen-with-me/pull/716 (CAM9e, v0.9.97.230). Leftover branch
  `claude/cam9b-cameras-beside-game` for the owner to delete.

### UI6. Lane A small fixes (owner, 23 Nov 2026; lane A)
- What: UI6a range sliders fill to the thumb (0 % empty, 100 % full) and stay ≥ 24 px tall; UI6b an empty frame shows
  the start view again after a game closes; UI6c the phone's back button closes an open question and stays in the
  room; UI6d the podcast search is removed (no Podcasts tile or chip), the store listing text too; UI6e destructive
  questions (chat Delete for everyone, kick, turning saving off, clearing custom emoji) open with Cancel focused.
- Done: https://github.com/alperenakturk/screen-with-me/pull/707 (v0.9.97.229), https://github.com/alperenakturk/screen-with-me/pull/711 (v0.9.97.230), https://github.com/alperenakturk/screen-with-me/pull/712 (v0.9.97.230), https://github.com/alperenakturk/screen-with-me/pull/715 (v0.9.97.229),
  https://github.com/alperenakturk/screen-with-me/pull/724 (v0.9.97.231), https://github.com/alperenakturk/screen-with-me/pull/726 (store text, docs only).

### GC2. Game words and Quiz keys (owner, 23 Nov 2026; Game Studio)
- What: GC2a mashed keys never take a player out of a game; Tab to Leave table + Enter opens a danger confirm with
  Cancel focused; GC2b ambiguous Turkish quiz terms get English names ("(Connect 4)"); GC2c Five Frames accepts many
  more real Turkish words (9,210 guesses; no place names, Planner's call); GC2d Draw & Guess words paired across
  English and Turkish so mixed-language players get the same kinds of words; GC2e a Draw & Guess guess in the other
  language counts, the hint stays on one line, Snack Bar restart and How-to-play reset confirms open on Cancel.
- Done: https://github.com/alperenakturk/screen-with-me/pull/710 (v0.9.97.228), https://github.com/alperenakturk/screen-with-me/pull/717 (v0.9.97.229), https://github.com/alperenakturk/screen-with-me/pull/714 (v0.9.97.229), https://github.com/alperenakturk/screen-with-me/pull/718 (v0.9.97.229),
  https://github.com/alperenakturk/screen-with-me/pull/723 (v0.9.97.232). Leftover branch `five-frames-categories` for the owner to delete.

### NAME4. Rename the product to Seatlit (owner, 23 Nov 2026; lane A + docs)
- What: Sidelit → Seatlit everywhere a user sees it (site, tab title, extension name "Seatlit – Watch Videos Together
  in Sync", popup, font choice, recap file `seatlit-….png`, link preview, store package), privacy and terms Changes
  lines in both languages, `CLAUDE.md` and `docs/internal`. Kept: the repo name, the workers.dev address, storage
  keys, message sources. The domain purchase is decided Fri 27 Nov.
- Done: https://github.com/alperenakturk/screen-with-me/pull/720 (v0.9.97.230), https://github.com/alperenakturk/screen-with-me/pull/721 (docs, v0.9.97.229). Owner by hand: GitHub About description, social preview
  image, KeePass folder rename (Fri 27 Nov).

### SRC4. Twitch and Kick sync fixes (owner, 23 Nov 2026; lane B)
- What: Twitch past broadcasts play, pause and seek in sync; a Twitch live channel's pause and play (also with
  Twitch's own button) sync, play resumes at live; a Kick past-broadcast link opens a dialog that Kick shows only live
  channels here.
- Done: https://github.com/alperenakturk/screen-with-me/pull/719 (v0.9.97.230).

### NX3. Research: real sync of film-page links without the extension (owner, 23 Nov 2026; Research)
- What: no compliant way to sync a third-party film page without the extension (`research/no-extension-sync.md`).
  Owner 23 Nov: option a (keep as is) for now; b (Dailymotion) / c (creator hosts) decided Fri 27 Nov.
- Done: https://github.com/alperenakturk/screen-with-me/pull/722 (v0.9.97.230).

### CI8. Keep the e2e job under its timeout (CI7 follow-up, 23 Nov 2026; lane B ops)
- What: the "Shorts start time" and "Camera quality per people count" harnesses moved out of the `e2e` job (it had
  passed its 20 minutes twice) so the jobs stay about equal and under the timeout.
- Done: https://github.com/alperenakturk/screen-with-me/pull/725 (v0.9.97.231).

## Cards done 24–27 Nov 2026 (routed by the Planner straight to sessions without a board card; written here by the docs batch of 27 Nov)

### PH5. Phone simplification: games full screen, fixed cameras (owner, 24 Nov 2026; lane A)
- What: On a phone a game from 🎮 fills the screen; cameras whole in a fixed row; Five Frames uses the phone keyboard; broken phone-only features removed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/729, https://github.com/alperenakturk/screen-with-me/pull/730 (0.9.97.233).

### STORE3. Store readiness: fullscreen guard in room tabs only (audit 25 Nov 2026; lane B)
- What: The fullscreen helper runs only in the room's tab (`use_dynamic_url`), listing text refreshed, R6-1 fixed, embed harness.
- Done: https://github.com/alperenakturk/screen-with-me/pull/734, https://github.com/alperenakturk/screen-with-me/pull/735 (0.9.97.238).

### QA25. QA sweep fixes of 25 Nov (Planner, 25 Nov 2026; lane A)
- What: Accessibility, game windows never cover the chat box / tabs, phone Leave voice, camera button pressed state, TR labels, photo captions (`qa-sweep-25nov.md`).
- Done: https://github.com/alperenakturk/screen-with-me/pull/736, https://github.com/alperenakturk/screen-with-me/pull/737, https://github.com/alperenakturk/screen-with-me/pull/738, https://github.com/alperenakturk/screen-with-me/pull/739, https://github.com/alperenakturk/screen-with-me/pull/740, https://github.com/alperenakturk/screen-with-me/pull/741, https://github.com/alperenakturk/screen-with-me/pull/742, https://github.com/alperenakturk/screen-with-me/pull/743 (0.9.97.238).

### NX5. Remove the hand-sync window mode (owner, 26 Nov 2026; lane A)
- What: NX3 answer b: "Watch in a window" is gone; a film-page link without the extension shows one card with 🧩 Get the extension.
- Done: https://github.com/alperenakturk/screen-with-me/pull/747 (0.9.97.239).

### SRCPICK. A source picker in the search box (owner, 26 Nov 2026; lane A)
- What: "▶ YouTube ▾" at the search box's left edge picks YouTube, Vimeo, radio or the web; resets on reload.
- Done: https://github.com/alperenakturk/screen-with-me/pull/750 (0.9.97.239).

### CI10. Three CI flakes (CI5 tracker, 26 Nov 2026; lane B ops)
- What: Video-start slow buffer and two more flakes fixed; four green main runs.
- Done: https://github.com/alperenakturk/screen-with-me/pull/751, https://github.com/alperenakturk/screen-with-me/pull/752, https://github.com/alperenakturk/screen-with-me/pull/753, https://github.com/alperenakturk/screen-with-me/pull/754, https://github.com/alperenakturk/screen-with-me/pull/755 (main green).

### CAM10. Camera tiles like Meet (owner, 26 Nov 2026; Camera / lane A)
- What: Three or more people: equal tiles, a short last row centred; two people: the friend fills, you in the corner.
- Done: https://github.com/alperenakturk/screen-with-me/pull/756 (0.9.97.243).

### ALT1. Two alternative extensions to try: film window, film tab (owner, 26 Nov 2026; lane B)
- What: Downloadable Alt 1 (window) and Alt 2 (tab) builds on extension.html; the panel probe (PNL0) removed. Superseded by ALT3 (tab model only).
- Done: https://github.com/alperenakturk/screen-with-me/pull/757 (0.9.97.244).

### ALT2. Our full layer in the film window / tab (owner, 26 Nov 2026; lane B)
- What: The overlay in the Alt builds, "🏠 Show room", one voice owned by the room tab, the same `cid`. Superseded by ALT3.
- Done: https://github.com/alperenakturk/screen-with-me/pull/758 (0.9.97.245).

### ALT3. The tab model becomes the extension (owner, 27 Nov 2026; lane B)
- What: Confirm before opening the film tab, first steps on the film page, side panel without games; in-place mode and Alt builds deleted, `EXT_COMPAT` 2, offscreen permission gone; review `research/tab-model-review.md` (cover, SEC7-1/2/4, pause after play, reloaded room tab refinds the film tab).
- Done: https://github.com/alperenakturk/screen-with-me/pull/759, https://github.com/alperenakturk/screen-with-me/pull/763, https://github.com/alperenakturk/screen-with-me/pull/777, https://github.com/alperenakturk/screen-with-me/pull/787 (0.9.97.247).

### ALT4. Faces on top while the film plays in its tab (owner, 27 Nov 2026; lane B)
- What: Document Picture-in-Picture cameras opened from the room tab, "📷 Put faces on top" in the film tab's top bar, the room tab's note, ask once per room (`altNoAsk:<room>`); Test Lab `ext.facesPip`.
- Done: https://github.com/alperenakturk/screen-with-me/pull/801 (0.9.97.251).

### GL1. Game layouts; the rail held while a game owns the frame (owner, 27 Nov 2026; Game Studio)
- What: Duel, Sea Battle, Backgammon, Draw & Guess and Quiz phone layouts; Snack Bar TR overflow.
- Done: https://github.com/alperenakturk/screen-with-me/pull/760, https://github.com/alperenakturk/screen-with-me/pull/765, https://github.com/alperenakturk/screen-with-me/pull/772, https://github.com/alperenakturk/screen-with-me/pull/778, https://github.com/alperenakturk/screen-with-me/pull/792, https://github.com/alperenakturk/screen-with-me/pull/797 (0.9.97.249 (+ #797 Snack Bar, auto-merge)).

### QA26. Night QA sweep, 13 fixes (Planner, 27 Nov 2026; lane A)
- What: Destructive confirms red, connection-lost wording, privacy retention lines (SEC6-2 / SEC6-4), recap on small phones and more; doc `qa-sweep-27nov.md`.
- Done: https://github.com/alperenakturk/screen-with-me/pull/762, https://github.com/alperenakturk/screen-with-me/pull/764, https://github.com/alperenakturk/screen-with-me/pull/766, https://github.com/alperenakturk/screen-with-me/pull/767, https://github.com/alperenakturk/screen-with-me/pull/769, https://github.com/alperenakturk/screen-with-me/pull/771, https://github.com/alperenakturk/screen-with-me/pull/775, https://github.com/alperenakturk/screen-with-me/pull/776, https://github.com/alperenakturk/screen-with-me/pull/780, https://github.com/alperenakturk/screen-with-me/pull/782, https://github.com/alperenakturk/screen-with-me/pull/789, https://github.com/alperenakturk/screen-with-me/pull/790, https://github.com/alperenakturk/screen-with-me/pull/791, https://github.com/alperenakturk/screen-with-me/pull/796 (0.9.97.249).

### QA27. Host reload hold, "Up next", copy pass (QA26 follow-up, 27 Nov 2026; lane A)
- What: Seat and host held 10 s on reload (`SEAT_GRACE_MS`, `LEFT_CLOSE_CODE` 4100), the end card's "Up next:", one copy pass + TR placeholder.
- Done: https://github.com/alperenakturk/screen-with-me/pull/799, https://github.com/alperenakturk/screen-with-me/pull/800, https://github.com/alperenakturk/screen-with-me/pull/802 (0.9.97.251).

### THEME9. Every theme AA, scenes blurred in the room (owner, 27 Nov 2026; Design / lane A)
- What: Hover and contrast fixed in all themes, rail ink per theme, Matinee Join-in, scene blur in the room; `themes-gaps.md`.
- Done: https://github.com/alperenakturk/screen-with-me/pull/768, https://github.com/alperenakturk/screen-with-me/pull/770, https://github.com/alperenakturk/screen-with-me/pull/773, https://github.com/alperenakturk/screen-with-me/pull/779, https://github.com/alperenakturk/screen-with-me/pull/786, https://github.com/alperenakturk/screen-with-me/pull/788 (0.9.97.249).

### LOAD1. Load test and cheaper quiet rooms (Planner, 27 Nov 2026; lane B ops)
- What: `research/load-test.md` + `costs.md`; clock ping 5 min, fewer writes, quiet tables sleep, a join burst gets `join_busy` + retry (`join-burst.mjs`).
- Done: https://github.com/alperenakturk/screen-with-me/pull/774, https://github.com/alperenakturk/screen-with-me/pull/781, https://github.com/alperenakturk/screen-with-me/pull/783, https://github.com/alperenakturk/screen-with-me/pull/785, https://github.com/alperenakturk/screen-with-me/pull/793, https://github.com/alperenakturk/screen-with-me/pull/794 (0.9.97.249).

### CI11. Voice rejoin left a camera dark (CI flake, 27 Nov 2026; Camera / lane B ops)
- What: A real bug: the pair-signal limit (L2) refilled 2/s and starved a quick rejoin; now 6/s, burst 40. Next Security pass checks it.
- Done: https://github.com/alperenakturk/screen-with-me/pull/795 (0.9.97.248).

### SEC7. Security review 7 (Planner, 27 Nov 2026; Security)
- What: No high or medium findings; SEC7-1/2/4 fixed in ALT3, SEC7-3 moot; `security-review-7.md`.
- Done: https://github.com/alperenakturk/screen-with-me/pull/761, https://github.com/alperenakturk/screen-with-me/pull/784 (docs).

### GL3. Games layout from the owner's GL2 picks (owner, 28 Nov 2026; Game Studio)
- What: Classics picker rows, Quiz short score box + jokers, capped player lists with own rank, Sea Battle placing panel; joker shots A/B/C for the owner.
- Done: https://github.com/alperenakturk/screen-with-me/pull/811, https://github.com/alperenakturk/screen-with-me/pull/812.

### ROOM1. Room polish from the games first look (Planner, 28 Nov 2026; lane A)
- What: table-closed bubble beside the rail 🎮, broken-file message, compact table cards in chat, 2560 chat size, portrait iPad game height.
- Done: https://github.com/alperenakturk/screen-with-me/pull/813 (0.9.97.258).

### VC5. Own clicks heard back in voice (owner, 29 Nov 2026; lane A)
- What: two connections of one person (`sameVoicePerson` / `voicePartners` in `voice.ts`) never voice-link or play each other's audio; Test Lab `voice.selfTwoTabs`.
- Done: https://github.com/alperenakturk/screen-with-me/pull/814 (0.9.97.257).

### GL4. Joker pick B and the owner's 30 Nov game hand tests (owner, 29–30 Nov 2026; Game Studio)
- What: Quiz jokers under the score box, empty-space fixes across games, readable end card over a solid layer, side games never over the Together card, Five Frames keys steady, one-column Quiz answers ≤ 400 px, Esc keeps a table in place; sweep sizes win1000 / tabup768.
- Done: https://github.com/alperenakturk/screen-with-me/pull/819 (0.9.97.259/260), https://github.com/alperenakturk/screen-with-me/pull/827 (0.9.97.261).

### FR2. Rate the film at its end, better questions (owner, 30 Nov 2026; lane A)
- What: the host gets "The film is over — rate it together?" once per film (films ≥ 40 min, never YouTube / Shorts / live); six questions (score, liked most / least, watch again, who picks next, one word); results with the room's guess vs. reality; privacy page dated 30 Nov; Test Lab rate.filmEnded, rate.fill; room JS budget 165 kB.
- Done: https://github.com/alperenakturk/screen-with-me/pull/826, https://github.com/alperenakturk/screen-with-me/pull/830 (0.9.97.261).

### THEME10. Balcony replaces Matinee (owner, 30 Nov 2026; Design + lane A)
- What: owner picked direction C (`design/theme10.md`); daylight panels with a night top bar and film frame, saved `matinee` picks carry over, `.gr-card` keeps its own ink in every theme; contrast harness `endcard`, Test Lab `theme.endcard`.
- Done: https://github.com/alperenakturk/screen-with-me/pull/824 (design), https://github.com/alperenakturk/screen-with-me/pull/828 (0.9.97.261).

### FF5. Five Frames: two layout leftovers (lane A first look, 22 Nov 2026; next Game Studio)
- Why: on a phone the "Daily word" picker is cut to "Dail…"; on a laptop the Five Frames free window sticks out ~20 px
  past the side panel toward the video (both already on main).
- Done when: games sweep at phone + 1366 shows both fixed; Test Lab hook `games.open.word`; first look.
- Done: https://github.com/alperenakturk/screen-with-me/pull/835 (0.9.97.262).

### GL5. Games: small-window and tablet leftovers (Game Studio GL4 + local hand tests, 30 Nov 2026; Game Studio)
- Why: found while fixing GL4 and in the local rounds, all on main: at a 1000×680 window with the side panel the Quiz
  lobby / podium and Five Frames scale under 13 px; at 768×1024 the Five Frames free window is tiny (~9 px text);
  Draw & Guess on a sideways tablet: small canvas with a band under it; phone Quiz lobby has ~250 px bands above and
  below the card; Five Frames on a phone shows its title twice and says "Günlük" in one place, "Günün kelimesi" in
  another; the Turkish Last Heart deck choice wraps lopsided; the Draw & Guess head is cut to "Hayvanlar · 500 p…" at
  1920; in a portrait-tablet emulation (820×1180, mouse) Snack Bar "Under the video" covers the side tabs and chat box
  and Classics opens as a whole-screen stage over "Join voice" (shot
  `docs/internal/design/games/qa-30nov/2026-11-30-r3-snackbar-tablet-portrait-covers-chat.jpg`; check whether a
  real touch iPad does the same before changing it). Open design call: the Duel uses the daily word, so a friend who
  plays it learns today's solo word (decide, note it in the game's design file). THEME10's first look adds: the games
  hall popover covers the chat on a tablet, and on a phone the hall's second row sits under the tab bar.
- Done when: games sweep at win1000, tabup768, a sideways tablet and a phone shows no text under 13 px and no big
  bands; one Turkish name for the daily word; Test Lab hooks named in the PR; first look.
- Tests: games sweep sizes; owner's hand tests room1t, qa25t on a real iPad.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/835 (0.9.97.262). A touch iPad profile does not do what the mouse emulation did (no change); the Duel got its own word of the day (`design/games/five-frames-duel.md`); `games.fit` hook.

### QA3. Room leftovers from the 30 Nov local hand tests (Planner, 30 Nov 2026; lane A)
- Why: (1) in a YouTube room's ⛶ fullscreen (Chrome "In-window" mode too) a friend's chat messages never show on the
  fullscreen screen, only in the side chat outside it (board t98-2 step 3; shot
  `docs/internal/design/games/qa-30nov/2026-11-30-r3-yt-fullscreen-no-friend-message.jpg`); (2) flying room
  reactions cross the Quiz answers, and the owner read one as another player's pick; reactions should avoid a game in
  the video's place; (3) entering a saved room shows the auto name ("Jolly Couch") in the tab title for a moment
  before the room's own name.
- Done when: friend messages show in YouTube fullscreen (all three Chrome fullscreen choices) and in file-video
  fullscreen; reactions over a table keep clear of its play area; the saved room's tab title is its own name from the
  first paint; Test Lab hooks for (1) and (2); first look.
- Tests: harness for (1) and (3); owner's hand test t98-2.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/834 (0.9.97.263). A Chrome add-on's "lent" fullscreen now gets our fullscreen look (`.lent-fs`); Test Lab `fullscreen.state`, `reactions.place`, `room.tabTitle`.

### GL6. Games: Esc still pops a table out, and small round-4 leftovers (local hand tests round 4, 30 Nov 2026; Game Studio)
- Why: GL4's Esc fix is not enough on live 0.9.97.262: with a Quiz table in the video's place, click an answer and
  press Esc (focus on the page body too) and the table jumps out into a free window; with ⚙️ Settings open over a
  table, Esc closes Settings AND pops the table out (shots `docs/internal/design/games/qa-30nov/r4-quiz-esc-pops-table-1920.jpg`,
  `r4-settings-esc-pops-table-1000.jpg`). Small: the Duel's "Duel of the day #N · Medium" label is hidden on a phone;
  Stub's speech bubble ("A tricky one!", "Everyone got it!") hides behind the question card's corner; "Sam (you)" is cut
  to "Sam (…" in the phone Quiz strip; the chess board moves up 8 px once after "Play vs bot" on a phone; at a 1000×680
  window the Quiz end card still shows the lobby's "2 players ready" line faintly. Parked from GL5: Four in a Row on a
  phone has big holes and bands; Sea Battle's placing panel at 1366 ends right under Ready, and its placing board at
  1000 px is 243 px.
- Done when: Esc never moves a table out of the video's place (only the ⧉ button does), Settings' Esc closes only
  Settings; the rest fixed; Test Lab hook for the Esc case; games sweep; first look.
- Tests: a games harness that presses Esc after an answer and with Settings open; owner's hand test gl4d.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/846 (0.9.97.264). Root cause: a capture-phase Esc listener in `games/stage.ts` (GW3) removed; only the head's ▣ / 🪟 moves a table; Test Lab `games.escKeeps`, harness `scripts/harness/games-esc`.

### QA4. Room leftovers from local hand tests round 4 (Planner, 30 Nov 2026; lane A, after QA3)
- Why: (1) the film rating says "🎯 Tam isabet!" when the room's guesses tie 1–1 (FR2); (2) the first-visit "Invite
  your friends here… 1/3" tip comes back after Next / ✕ and sits over "Join voice"; (3) a file link that cannot play
  (media error 4) shows its red message in the chat column while the player stays black, instead of on the player;
  (4) a guest (another browser, "Sam") saw the host's saved room "Test Night" as "your room" (👑) on the home page:
  check what decides 👑 and fix it if a guest can get it (no host power must leak); (5) room chrome text at 10–12 px
  at 1366 / 1920 ("Show room activity", the chat placeholder; GL5 first look).
- Done when: each fixed or explained in the PR; Test Lab hooks for (1), (2), (4); harness for (4); first look.
- Tests: unit for (1); harness for (2)–(4); owner's hand tests named in the report.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/848 (0.9.97.265). (4) was a real leak: an acting host (oldest guest while the host is away) got 👑 and could unsave or rename a saved room; now `welcome.owner` / `{t:'owner'}` and settings saved / name need the real host key; Test Lab `room.owner`, `rate.tie`, `tips.show`. Room JS 165.0 / 165 kB.

### EXT-FIX. The film tab broke for the owner (owner, 30 Nov 2026; lane B)
- What: not reproduced with one current extension; only an old in-place build beside the current one gave all three symptoms. Shipped: a two-extensions guard on the site, an extension guard (a room tab is never sent to a film address), Test Lab `ext.follow` trail, e2e `two-ext.mjs`. The owner's case stays open until his trail line.
- Done: https://github.com/alperenakturk/screen-with-me/pull/855 (0.9.97.267).

### QA5. Room leftovers from local hand tests round 5 (Planner, 30 Nov 2026; lane A, after QA4)
- Why: (1) friend messages shown in fullscreen (QA3) use Times New Roman, not the site font (`.chat-text` in the
  fullscreen bubble; shot `docs/internal/design/games/qa-30nov/r5-fullscreen-message-serif-font-1920.jpg`); (2) a
  co-host kept the old "The film is over — rate it together?" offer under its "Join in?" prompt after the room moved on
  two items; (3) after closing a table and pressing "Start now" on a new link, the host's own screen still asked "The
  room is watching … Join in?" for the item it had just started; (4) SoundCloud: a "Sam seeked to 0:07" chat line
  appeared although Sam did nothing (an echo of the embed's own seek?).
- Done when: each fixed with a Test Lab hook or harness step; (4) gets a sync-engine scenario if it is an engine
  echo; first look.
- Tests: harness for (1)–(3), `sync-engine.test.ts` for (4) if needed; owner's hand tests.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/854 (0.9.97.266). Lazy move: feed runner and "Video ended" card, room JS 163.2 kB; SoundCloud late-seek echo fixed in the sync engine (3 scenarios).

### HOST1. A saved room's owner never loses it (owner, 30 Nov 2026; lane A, with QA5)
- Why: `settleHost` hands the host key for good to the oldest person when the host is away > 20 s and someone
  joins, in saved rooms too, so an owner can lose their own saved room by leaving while friends stay (found in QA4).
- Done when: in a saved room the host key never moves for good; the oldest person is acting host only while the owner
  is away (playback and room rules, never save / rename / 👑); the owner's browser is host again on return; one-time
  rooms unchanged; optional protocol fields only; Test Lab hook; reference "Host" section updated.
- Tests: `host.mjs` e2e and server unit tests; owner's hand test.
- Owner's pick: decided 30 Nov (keep the owner in saved rooms).
- Done: https://github.com/alperenakturk/screen-with-me/pull/856 (0.9.97.267). Optional `ownerAway`; `host.mjs` covers both room kinds.

### CAM13. Cameras leave the frame when a video starts; bigger camera place buttons (owner, 30 Nov 2026; Camera UI session)
- Why: when cameras are in the video's frame and someone starts a video, people must hunt for tiny "frame / free"
  buttons to get the video back.
- Done when: a video starting (by anyone) while my cameras are in the frame moves them to the free place by itself
  (the frame belongs to the video, SLOT1); they go back into the frame only when I put them there again; the
  frame / free / ⛶ buttons over the cameras are bigger and labelled on hover (44 px on touch); Test Lab hook; first
  look at 1366 / 1920 / phone.
- Tests: harness (cameras in frame → friend starts a YouTube video → cameras free); owner's hand test.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/858 (0.9.97.267). Test Lab `frame.videoStarts`.

### GH1. GitHub page, README and test docs rewritten from the current product (owner, 1 Dec 2026; lane B docs)
- Why: the README, the repo's About text and the test documentation lag behind the product.
- Done when: `README.md` + `README.tr.md` rewritten together (what Seatlit is, how to use the site and the extension
  today, screenshots from the live UI, the source-available licence, no "open source", no film or piracy names),
  the repo description and topics set through the API, `docs/internal/cloud-testing.md` and the testing parts of the
  reference describe the real CI jobs, harnesses and commands, `CHANGELOG.md` folded from `changelog/next/`, broken
  links fixed (`check-docs`, `check-name`, `check-domain` pass).
- Tests: docs checks; owner reads the README.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/870. README pair rewritten with `docs/readme/` shots, `cloud-testing.md` from `test.yml`, CHANGELOG folded. Repo About and topics could not be set (the proxy refuses repo settings writes): owner by hand.

### VC6. A frozen camera heals by itself, and camera off / on heals it too (owner, 30 Nov 2026; Voice + camera session)
- Why: with a shaky link the room says "connection problem", the friend's camera freezes on the other side (not on
  mine), and only leaving and rejoining voice brings it back. If a rejoin heals it, the link is there: we should heal
  it ourselves, and turning the camera off and on must heal it too.
- Done when: a frozen or dead remote video (no new frames for N s, `framesDecoded` stalls, ICE `disconnected` /
  `failed`) triggers an automatic repair (ICE restart, then renegotiation, then a rebuilt peer connection, with
  back-off) without anyone leaving voice; camera off → on renegotiates the video and fixes a frozen picture; the UI
  shows "reconnecting the camera…" briefly instead of a frozen frame; `voice-p2p.ts` / `live-p2p.ts` tests for each
  step; a harness that blocks the media path for 10 s and checks the picture comes back; Test Lab hook.
- Tests: unit + harness (two Chromiums, network cut); owner's hand test with a friend on a weak network.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/860 (0.9.97.268). Cause: the CAM7 pause never ended (no fresh loss reports); repair ladder `cam-repair.ts`, optional heal signal, harness `cam-heal`.

### CAM12. Meet-like floating call window when I leave the room tab (owner, 30 Nov 2026; Camera UI session)
- Why: today the floating window (ALT4 "faces on top", `ui/cam-pip.ts`) shows only when cameras are in the frame, and
  looks raw (a bare page with the site address). Meet shows a tidy call window whenever you switch tabs.
- Done when: switching away from the room tab (to the film tab or any tab) opens the floating window whenever I am
  in voice, whatever the cameras' place (frame or free) and even with no camera on; it looks like Meet: tiles for
  everyone (avatar with the speaking glow when the camera is off), my own tile, mic and camera toggles that work in
  place, and buttons for frame / free / fullscreen that bring the room tab to the front (fullscreen goes fullscreen
  there); clicking a tile also returns to the room; voice keeps working in the room tab; a setting to turn the auto
  window off (default on); EN + TR; a short design note with shots in `docs/internal/design/` first. Note: Chrome shows
  the site's address in the window's title bar and we cannot hide it (a custom domain makes it read better).
- Tests: harness for opening on tab switch (frame and free, voice only), toggles, return to room; first look.
- Owner's pick: none needed (follow Meet).
- Done: https://github.com/alperenakturk/screen-with-me/pull/859 (0.9.97.269). `docs/internal/design/cam-pip-meet.md`.

### CAM11. My own camera preview mirrored like Meet / Zoom (owner, 30 Nov 2026; lane A, with QA5; replaces UX7's rule)
- Moved 30 Nov: built by the camera UI session with CAM12 / CAM13, not with QA5.
- Why: the owner wants his own picture to move the way he moves (Meet / Zoom). UX7 (22 Nov) showed one's own
  camera unmirrored, which feels wrong to everyone.
- Done when: my own preview from the front (user-facing) camera, and a laptop webcam, is mirrored everywhere my tile
  shows; the rear camera is not; what others see is never mirrored (text readable); the group photo PNG unmirrored;
  `cam-phone` harness updated; Test Lab hook; reference updated.
- Tests: harness `cam-phone`; owner's hand test on a phone and a laptop.
- Owner's pick: decided 30 Nov.
- Done: https://github.com/alperenakturk/screen-with-me/pull/863 (0.9.97.270). Room JS 164.2 kB, budget back to 165.

### SEC8-1. A closed socket must not act: kick, refusal and flood close really end a connection (Security, 1 Dec 2026; lane A + games)
- Severity: **high** (`docs/internal/security-review-8.md` R8-1, reproduced locally)
- Why: `webSocketMessage` never checks `ws.readyState`; a kicked / refused / flood-closed client that ignores the
  Close frame keeps chatting, queueing and sending voice signals while invisible and unkickable.
- Done when: `room.ts` and the six game objects return early unless `ws.readyState === WebSocket.OPEN`; `kick`, the
  knock refusal and `closeFlooder` set `refused` on the attachment before closing; `voice-p2p.ts` drops an offer from
  a connection id that is not in the latest members; Test Lab hook `room.ghostKick` (lab server: a socket that
  ignores Close, readout of messages broadcast after the kick = 0); `reference.md` Kicks section updated.
- Tests: e2e: kick a raw client that ignores Close (and one after a flood close); nothing it sends reaches anyone.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/873 (0.9.97.272). `shut()` in room.ts, `isGone` in the game objects, voice drops signals from non-members; e2e `closed-ghost.mjs`.

### QA6. File-video end card gone and ghost pauses, SoundCloud echo, resume at the end (local hand tests round 6, 1 Dec 2026; lane A)
- Why: (1) a file video played to its natural end shows no "Video ended" card (queue empty, autoplay on) and the chat
  gets a pause nobody pressed ("X paused"), on computer and phone, 3 of 3 times; likely a regression of QA5's lazy
  end card (`ui/end-card.ts`) or its end handling (shots `docs/internal/design/games/qa-30nov/r6-file-end-*.jpg`);
  (2) SoundCloud still logs seeks and pauses nobody made ("Alperen 0:20 anına sardı", "durdurdu / oynattı") right
  after a track opens or changes, so QA5's late-seek window is not enough (shot `r6-soundcloud-ghost-pause-seek-1920.jpg`);
  (3) a saved room resumes a finished film at its very end (1:31:45 of 1:31:44), so it opens on the last frame and the
  host gets "rate it together?" at once: resume from the start when the saved spot is within the last minute;
  (4) two tabs of the same person count twice ("liked it most" lists Alperen twice, home says "3 inside" for 2
  people): count people, not connections (`personOf` like VC5); (5) the private-message placeholder keeps a friend's
  old name after a rename.
- Done when: each fixed with a harness or e2e step and a Test Lab hook; sync-engine scenarios for (1) and (2) if they
  are echoes; first look.
- Tests: harness for (1)–(5); owner's hand tests ec1, qa5 step 4.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/878 (0.9.97.274). Cause: an empty queue let the server stop the room as one person's pause; now an `ended` by the system and the end card; SoundCloud settle window; per-person counts.

### FR3. Film rating results card, design A "verdict tiles" (owner pick, 1 Dec 2026; lane A, after QA6)
- Why: the owner found the results card cluttered; he picked direction A in `docs/internal/design/fr3-rating-card.md`
  (shots `docs/internal/design/fr3/shots/a-*`).
- Done when: the card matches A at 1366 / 1920 / phone with 2, 4 and 8 people, EN + TR, every theme, no scrolling,
  long names with "…"; the histogram and duplicate chips gone; the "🟰 Same score for everyone" case; build notes in
  the design doc followed (`guessVerdict` "same", `.fr-same`, an 8-people long-name Test Lab scenario); first look.
- Tests: film-rate harness and unit tests updated; owner's hand test.
- Owner's pick: A (1 Dec 2026).
- Done: https://github.com/alperenakturk/screen-with-me/pull/894 (0.9.97.274). Test Lab `rate.demo`.

### STORE2. PRIORITY: Chrome Web Store submission by ~25 Nov (owner, 21 Nov 2026; lane B, owner submits)
- Why: the owner wants the extension in the store before Spotify Wrapped (~3 Dec); review can take days to 3 weeks.
  This moves the store step ahead of 1.0 (ROADMAP "Then"), owner's pick.
- What: bring `docs/internal/web-store.md` and `npm run store` up to date with the live version (listing texts EN +
  TR, screenshots from `store/src/`, permissions justification, privacy fields, the public-text rules of CLAUDE.md §6);
  a pre-submission check redone from `docs/internal/store-checklist.md` (STORE1 dry run, 7 Nov) (manifest, permissions, no remote code, privacy page, support contact); a step-by-step
  Turkish list for the owner (Developer Dashboard → upload zip → fields to paste → submit), including the Brave / Edge
  hand test right before. No `PROTOCOL_VERSION` bump while the review runs (CLAUDE.md §7).
- Done when: the store zip + screenshots + texts are ready on `main`, the checklist passes, the owner's steps are
  sent to the Planner; the owner submits.
- Owner's pick: "Hemen gönder" (Planner chat, 21 Nov 2026). Moved by the owner (23 Nov 2026): submit after Wednesday 26 Nov,
  the Edge / Brave hand test first; if the product name changes before, the listing texts and the zip follow (NAME3).
  Owner (26–27 Nov 2026): not submitted, no rush; the extension became the tab model (ALT3), so new screenshots, the
  listing and permission justifications in `web-store.md` are redone first.
- Done: replaced by STORE4 (1 Dec 2026).

### STORE4. Chrome Web Store package ready, old material removed (owner, 1 Dec 2026; lane B; owner submits)
- Why: the owner wants the extension ready to submit. STORE2's listing, screenshots and permission notes predate the
  tab model, CAM12's call window and the 30 Nov fixes.
- Done when: `docs/internal/web-store.md` and `docs/internal/store-checklist.md` rewritten for today's extension (EN
  + TR listing, short and long description, category, permission justifications per permission, single purpose, data
  use answers that match `privacy.html` after LEGAL2); new screenshots (1280×800) and promo tiles from `store/src/`
  with the current room, film tab and call window; `npm run store` builds the zip from the live version; manifest
  reviewed (least permissions, no remote code, host permissions justified); old in-place / Alt / window-mode wording
  removed from the store files and `apps/web/public/extension.html`; a step-by-step Turkish submission list for the
  owner sent to the Planner. The product name sits in one place so a rename (NAME pick pending) is a one-line change.
- Tests: `npm run store`, the extension harness, `check-name.mjs`, the store checklist; owner submits.
- Owner's pick: none needed (submission is the owner's).
- Done: https://github.com/alperenakturk/screen-with-me/pull/874 (0.9.97.272). Name in `store/listing.mjs`, shots by `scripts/store-capture.mjs`; the owner submits after EXT-SEC and the name pick.

### LEGAL2. Privacy, terms and KVKK / GDPR refresh before the store (owner, 1 Dec 2026; Security role writes, lane B builds)
- Why: many features changed since the last legal pass (film tab, call window, film rating with names, saved rooms
  30 days, chat 1000 messages, camera mirror, voice healing, Test Lab trail); the store review reads the privacy page.
- Done when: a KVKK / GDPR review (the `kvkk-gdpr-denetim` skill from alperenakturk/my-awesome-list) of what the
  code really collects, stores, sends and keeps, written to `docs/internal/security-review-legal-2.md`; `privacy.html`
  and `terms.html` updated in both languages with a dated "Changes" line, matching the code; `SECURITY.md` and
  `third-party-notices.txt` checked; the help harness passes (both languages match).
- Tests: help / privacy harnesses; owner reads the pages (and a lawyer before the store).
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/868, https://github.com/alperenakturk/screen-with-me/pull/877, https://github.com/alperenakturk/screen-with-me/pull/889; follow-ups P-LEGAL-A https://github.com/alperenakturk/screen-with-me/pull/898, P-LEGAL-C https://github.com/alperenakturk/screen-with-me/pull/897, P-LEGAL-D https://github.com/alperenakturk/screen-with-me/pull/899; review `docs/internal/security-review-legal-2.md`.

### SEC8. Security review 8 and a full bug sweep (owner, 1 Dec 2026; Security, read-only)
- Why: a lot shipped on 28–30 Nov (host ownership, extension guard, call window, voice healing, lazy chunks). The owner
  asked for a serious review of everything, missing nothing.
- Done when: `docs/internal/security-review-8.md` covers server (every message validator, rate limits, host / owner
  rules, saved rooms, storage caps, alarms), client (`innerHTML`, `cleanText`, CSP, frames), extension (permissions,
  bridge, messages, tab guard), privacy leaks (cid, IP hash, owner) and a bug sweep of the main flows; each finding
  has severity, steps and a proposed card under "Proposed"; the Planner turns them into fix cards.
- Tests: none (read-only); proofs with local runs where useful.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/872 (review `docs/internal/security-review-8.md`).

### SEC8-2. Vote and film-rating limits (Security, 1 Dec 2026; lane A)
- Severity: medium (R8-2, R8-11)
- Why: every `vote` writes storage and broadcasts the whole queue (~239 KB at 100 items) even when nothing changed;
  film-rating answers can be stuffed with new browser ids and `answers` / `expect` have no cap.
- Done when: `vote` returns early when the voter set is unchanged, has a per-person limiter and broadcasts a small
  order / counts message; `rename` returns early when unchanged; rating answers only from keys present since
  `rate-start` (capped at `MAX_MEMBERS`), `answers` capped; Test Lab hook `queue.voteSpam` (readout: broadcasts per
  vote burst).
- Tests: e2e: 20 identical votes give one broadcast; a second browser id after `rate-start` beyond the cap is refused.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/882.

### SEC8-3. Browser ids that can't touch `Object.prototype` (Security, 1 Dec 2026; lane A shared + Game Studio)
- Severity: medium (R8-3, proven in node)
- Why: `CLIENT_ID` accepts `__proto__`; five game objects key plain objects by it and write the attacker's name,
  avatar, score onto `Object.prototype`.
- Done when: `CLIENT_ID` matches what `clientId()` makes (24 lowercase hex, after checking older clients) and never a
  prototype name; game records (`people`, `answers`, `used`, `fifty`, `armed`, `streak`, `matchWins`) are
  `Object.create(null)` / `Map` or prefixed keys; Test Lab: the lab-server table friend can send that id and is refused.
- Tests: vitest: every `parse*Message` rejects `cid: '__proto__'`; e2e one game hello with it is refused.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/880.

### SEC8-5. Only real key presses and clicks reach the room from a film page (Security, 1 Dec 2026; lane B)
- Severity: medium (R8-5; proven in Chromium)
- Why: `content.ts` key and mouse listeners don't check `event.isTrusted`; a film page's fake keydown starts
  push-to-talk and opens the mic in the room tab.
- Done when: `if (!event.isTrusted) return;` in the keydown / keyup / mousedown / touchstart listeners; Test Lab
  `ext.fakeKey` (film page dispatches a PTT keydown; readout: not forwarded).
- Tests: embed harness case: a synthetic keydown from the page never reaches the site.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/879 (0.9.97.273).

### SEC8-6. Safe alias handoff (Security, 1 Dec 2026; lane A; must land before any alias in `site.config.json`)
- Severity: medium, latent (R8-6)
- Why: `leaveAlias()` resolves `//evil.example` as another host and appends all of localStorage (`cid` included).
- Done when: the target is built from `SITE.origin` with leading slashes collapsed and asserted to stay on
  `SITE.origin`; `cid` / `swm:labPass` left out of `extra` if the move code carries them; Test Lab readout of the
  computed target for a given path.
- Tests: unit tests for `//evil.com`, `/\evil.com`, `/r/abc?x=1`.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/883.

### SEC8-8. IPv6 /64 keys and room info behind the door (Security, 1 Dec 2026; lane A)
- Severity: low (R8-10, R8-12)
- Done when: `ipKey` keys IPv6 on its /64; `/api/rooms/:id/info` leaves out names and the title when knock is on;
  Test Lab readout of the computed IP key for a sample v6 address (lab server).
- Tests: unit test of the /64 cut; e2e `/info` with knock on shows no names.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/884.

### SEC8-9. Tables that don't get stuck (Security bug sweep, 1 Dec 2026; Game Studio)
- Severity: low (R8-18 – R8-21)
- Done when: Sea / Duel skip or free seats offline longer than a grace (from the alarm); Stub's move is scheduled
  from `scheduleAlarm`; a Duel seat taken mid-match starts at 0 wins; the watcher view of ships / letters follows the
  Planner's decision (see R8-21); Test Lab hook `table.leaveSeat`.
- Tests: e2e: 3 seated, one leaves while placing → the other two can start; Duel newcomer has 0 match wins.
- Owner's pick: needed only for R8-21 (watchers see ships live, or only after the game).
- Done: https://github.com/alperenakturk/screen-with-me/pull/891 (0.9.97.273).

### SEC8-10. Small site hardening (Security, 1 Dec 2026; lane A)
- Severity: low (R8-13, R8-15, R8-16, R8-17)
- Done when: `resetCopy` debounced per pair; `#move=` asks before merging and cleans names / emoji
  (`STICKER_DATA`, `cleanText`); `script-src` lists exact YouTube paths; static pages send `frame-ancestors 'none'`;
  Test Lab readout `voice.healCount`.
- Tests: unit (`mergeMove` rejects SVG, cleans names); a header check for one static page; the YouTube harness still
  loads the widget.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/890.

### GL7. Sea Battle placing at small windows; how-to-play over a result (local hand tests round 6, 1 Dec 2026; Game Studio)
- Why: GL6 said Sea Battle placing at a 1000×680 window puts the board big on the left with the buttons beside it, but
  live it is still a ~194 px board with Shuffle / Turn / Ready under it (shot
  `docs/internal/design/games/qa-30nov/r6-sea-battle-placing-small-1000x680.jpg`; 1920 is fine). The first-time
  "how to play" carousel (Quiz, Sea Battle, Classics) opened over the Quiz result card at 1000×680 and hid it until
  Skip. On a phone the Games tab is blank for about a second before the hall draws; a profile window opened from Me
  stayed on top of a Quiz question that started meanwhile.
- Done when: placing at 1000×680 matches GL6's promise (check the live build, not only the sweep), the carousel never
  covers a result or a running question, the hall paints at once (a placeholder), a starting question closes or
  yields over profile windows; games sweep; first look.
- Tests: games sweep at win1000 with 2 seated players; owner's hand test gl6 step 4.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/875 (0.9.97.273). Test Lab `sea.layout`, `games.tutorialYields`.

### GL8. Flaky game CI steps blocked the deploys (Planner, 1 Dec 2026; Game Studio)
- What: a real open race in `games/stage.ts` (two overlapping opens while a chunk loaded; the older one mounted last and dropped the table's lab hooks or showed "open in another tab"): every open takes a number, only the newest mounts; games-sweep, `keys` and together-compact harness waits fixed; causes in `docs/internal/ci-flakes.md`.
- Done: https://github.com/alperenakturk/screen-with-me/pull/900 (0.9.97.275).

### SEC8-4. The overlay talks only to its own room (Security, 1 Dec 2026; lane B + site)
- Severity: medium (R8-4, R8-7, R8-14; proven in Chromium)
- Why: a film page can navigate the overlay's inner frame to another room of our site and `shell.ts` hands it the
  person's settings; the page can also read the shell's address, frame its own copy and take over the shell port;
  the site trusts any `chrome-extension://` parent.
- Done when: a one-time token in the inner frame's fragment is echoed with the room id in every site → shell message
  and checked by `shell.ts` (mismatch → reset `frame.src`, no `store`); a per-open nonce from the background in the
  shell's `hello`, one live shell port per tab; `isShell` pinned to our extension id(s); Test Lab / harness
  `ext.shellNav`.
- Tests: embed harness: the film page navigates the inner frame and frames its own shell copy; no `store` is posted,
  the real overlay keeps working.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/887 (0.9.97.274). `EXT_COMPAT` 3: older extensions must update.

### SEC8-7. Overlay guard round 2 and `#swm-cover` only for our own film tab (Security, 1 Dec 2026; lane B + site)
- Severity: low (R8-8, R8-9; R7-2 remainder)
- Done when: the shell guard keeps restoring during a burst and re-appends a wrapped iframe; the site in shell mode
  checks visibility (IntersectionObserver v2 `trackVisibility`) before Join voice, camera on, unmute, ▶ / ⏸;
  `#swm-cover` honoured only when the address matches the session target; Test Lab `ext.shellGuard`.
- Tests: embed harness: opacity burst, wrapper div and top-layer decoy cases; a page with `#swm-cover` outside a room
  keeps its hash.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/892 (0.9.97.275). CI step "Hostile film pages" (`scripts/harness/embed/hostile.mjs`).

### SEC8-11. Review 8 info items and old leftovers (Security, 1 Dec 2026; Planner + lane B)
- Severity: info (security-review-8 §4; R6-2, R6-4)
- Done when: content scripts get session data through the background (session store back to trusted contexts),
  `restore()` checks `ROOM_ID_PATTERN`; `privacy.html` (EN + TR) says the browser ID also proves room ownership and
  lists `start:<id>`; the "IP notice" drift fixed in `voice.ts` / `lazy.ts` (and CLAUDE.md §7 by the Planner); Quiz
  `qid` out of `state`; live `curl -sI` of `/r/x` headers recorded; R6-2 / R6-4 done.
- Tests: existing suites; help harness (both languages match).
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/892 (extension items), https://github.com/alperenakturk/screen-with-me/pull/877 (privacy), https://github.com/alperenakturk/screen-with-me/pull/876 (CLAUDE.md). R8-14 open: pin `isShell` to the store extension id once it exists.

### EXT-FIX2. The film tab still fails for the owner on 0.9.97.275; update pain; overlay postMessage error (owner, 1 Dec 2026; lane B)
- Why: (1) the owner's laptop, only Seatlit 0.9.97.275 + AdBlock installed, Chrome says "managed by your
  organization": "Go to the film" still opens the film in the room's own tab and the overlay doesn't work there;
  (2) a friend on the newest zip first got a "file can't be accessed" load error; remove + install again fixed it;
  (3) the extension's Errors page on a working film tab: `Failed to execute 'postMessage' on 'DOMWindow': The target
  origin provided ('chrome-extension://<id>') does not match the recipient window's origin ('https://<film site>')`,
  `content.js:31`: the content script posts to the overlay frame while its window is still the film page's origin
  (before the shell loads, or after the page moved the frame).
- Done when: (1) reproduced or explained with the owner's trail (managed-browser policies, a room tab opened before the
  update, AdBlock, a Document Picture-in-Picture call window open, two film tabs) and fixed, or the room says plainly
  what to do; a guard so the room tab is never navigated whatever the cause; (2) `extension.html` update steps that
  can't half-load (fresh folder or stable file names), or the load error explained; (3) no post to a frame that is not
  yet ours (check its origin or wait for the shell's hello), no console error; Test Lab hook / harness step for each.
- Tests: embed harness (managed-policy-like case if possible, the frame-before-load case), `two-ext.mjs`, the owner's
  hand test on his laptop.
- Owner's pick: none needed. Never open or name the film site; use the film-server.
- Done: https://github.com/alperenakturk/screen-with-me/pull/907 (0.9.97.276). (1) not reproduced; the guard refuses any tab on our site and the popup's "Details for a bug report" keeps the last 24 tab steps (incl. "ROOM TAB went to … (not sent by Seatlit)"); a managed policy or limited site access that keeps Seatlit off the film site now shows a plain note in the room and the popup; (2) new-folder update steps + two FAQ items; (3) fixed; harness `scripts/harness/embed/ext-fix2.mjs`.

### LAB2. PRIORITY: a much better Test Lab for people and for AI testers (owner, 2 Dec 2026; lane A2, first)
- Why: the owner wants local sessions (Claude in Chrome) and himself to test every feature through the Test Lab,
  including what a browser test can't reach today (several people, cameras, voice, extension, games, Shorts, timers).
- Done when: (1) a cleaner Test Lab UI (search, groups by area, each hook says what it does and what to expect, one
  click per scenario, results readable at a glance); (2) every feature area has hooks (a coverage map lists areas
  without one; CI fails on a new area or card id without a hook); (3) an AI-friendly mode: plain, stable labels and
  `data-` attributes, a machine-readable list of hooks and their last result, fake people / cameras / voice to stand in
  for friends; (4) `docs/internal/inbox/README.md` "Standing job" points local sessions at it; the lab code never in
  reports. Test Lab texts as `LabText` pairs.
- Tests: harness for the lab itself; a local session round uses it; owner's look.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/911 (0.9.97.277). Search, ✓/✗ results, 🗺 Coverage and 🤖 For AI tabs; `lab-coverage.json` + `scripts/check-lab-coverage.mjs` (CI "Test Lab coverage"); stand-ins `media.fake`, `friends.voice`, `ext.pretend`; inbox README step 3b.

### EXT-REVIEW. The extension, reviewed by a team and checked against how others do it (owner, 2 Dec 2026; lane B)
- Why: the film tab still fails for the owner on his Mac (EXT-FIX2 not reproduced); he wants it solid before his next
  test, with a council-style review and research on how other watch-party / video-sync extensions open a new tab and put
  their own layer over a page.
- Done when: research note `docs/internal/research/extension-architecture.md` (public docs and source of watch-party
  and HTML5 sync extensions: tab handling, overlay vs side panel, frame / iframe video finding, update and install
  flows); several independent reviews of `apps/extension` (llm-council style); each confirmed problem fixed with a
  harness case; the owner's EXT-FIX2 popup trail steps still work. Never open or name piracy sites.
- Tests: embed harness, `two-ext.mjs`, `ext-fix2.mjs`, the owner's Mac hand test after.
- Owner's pick: none needed (big product changes go to the Planner first).
- Done: https://github.com/alperenakturk/screen-with-me/pull/910, https://github.com/alperenakturk/screen-with-me/pull/917 (0.9.97.278). Research `docs/internal/research/extension-architecture.md`; two independent reviews: no path sends a room tab to a film with one current build; 8 worker-restart / stale-state bugs fixed, harness `scripts/harness/embed/ext-review.mjs`. Follow-ups: EXT-SHADOW, EXT-FIND, EXT-FS.

### CAM14. Camera window and buttons polish (owner, 2 Dec 2026; camera, lane A)
- Why: (1) the call window that opens on another tab (CAM12) comes back on every tab switch after the person closed
  it with ✕; (2) it only appears when cameras are in full screen, not when they are in the free window beside a playing
  video; (3) the camera mode buttons (camera, free, window, full screen) move under the pointer when going right to
  left, so the next click misses; (4) the "one person on camera" badge sits glued to the tile's top-left corner.
- Done when: (1) ✕ keeps it closed for that room until the person turns it on again from ⋯ ("Show cameras on other
  tabs"); (2) it also opens from the free-window mode; (3) the buttons keep their place whatever size the view becomes;
  (4) the badge has a proper inset; Test Lab hooks; first look.
- Tests: harness; owner's hand test with three cameras.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/915, https://github.com/alperenakturk/screen-with-me/pull/919 (0.9.97.278). `callPipOff:<room>`, ⋯ "Show cameras on other tabs"; a silent loop keeps Chrome's media session on the room page (owner's hand test decides); buttons stay under the pointer; Test Lab `cam.stick`, `cam.call`.

### ROOM2. Shorts and room leftovers (owner, 2 Dec 2026; lane A)
- Why: (1) in Shorts the chat pushes the layout left when it opens; (2) the Shorts people circles are small: slightly
  bigger by default plus three sizes (small, medium, large; nothing huge); (3) typing in the feed search field jumps the
  caret and scrambles letters; (4) "a new feed started" reaches others as a small bottom toast: make it a clear, nice
  notice for everyone; (5) loop: anyone may turn it on; a room setting "Everyone can use loop" is on by default and only
  the host can turn it off; (6) audit the host-only settings: only the important ones stay host-only, the rest are
  free for everyone (list kept in the reference).
  (7) a side game moved over the side panel as a free window shrinks the voice / people box to small avatars: it keeps
  its normal size (owner, 2 Dec).
- Done when: each with a Test Lab hook or harness step; first look at 1366, 1920, tablet, phone.
- Tests: harness; owner's hand test.
- Owner's pick: none needed (owner, 2 Dec: loop free, host may switch it off).
- Done: https://github.com/alperenakturk/screen-with-me/pull/913 (0.9.97.278), https://github.com/alperenakturk/screen-with-me/pull/916 (0.9.97.279). Shorts chat in the right column, circles 80 / 96 / 116 px, feed search caret kept, feed-started card, `loopHostOnly`, `settings-access.ts` (reference "Who may change a room setting"), idle stream `<video>` removed (the "1.00" badge), side panel card keeps its size beside side games.

### CHAT1. @mentions with their own sound, and emoji reactions on messages (owner, 2 Dec 2026; lane A2, after LAB2)
- Why: friends want to call someone in chat and react to a message without typing.
- Done when: (1) typing @ suggests people in the room; a mention is highlighted; the person mentioned hears a distinct
  mention sound whether the chat is open, closed or the tab is in the background, and the tab title shows it; (2) any
  message can get an emoji reaction from the existing emoji / custom emoji set, counts under the message, one click to
  add or remove; server validates (optional protocol fields, rate limit, `cleanText`); Test Lab hooks; new sound per
  "Sound effects" steps.
- Tests: unit + e2e for mention / reaction messages; harness; owner's hand test.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/912, https://github.com/alperenakturk/screen-with-me/pull/918 (0.9.97.278). @mentions with the `mention` sound, "(@ N)" tab title; `chat-react` / `chat-reacts` (no bump), `CHAT_REACTIONS` with ❤️; `ui/chat-extras.ts`; privacy page EN + TR. "Disable emojis" leaves reactions on (Planner, 2 Dec).

### EXT-FS. Keep the room's rail and chat when a film site goes full screen (EXT-REVIEW, 2 Dec 2026; lane B; owner's pick pending)
- Why: a film site's bare `<video>` in full screen hides our layer (known limit); a wrapper around the video that goes
  full screen instead keeps the rail and chat on screen (as Synclify does).
- Done when: the owner picks; then the wrapper path with a harness case on the film-server, DRM untouched.
- Owner's pick: A, keep the rail and chat in full screen (2 Dec).
- Done: https://github.com/alperenakturk/screen-with-me/pull/923 (0.9.97.280). `fullscreen-guard.ts` makes the film page's `<html>` full screen inside the site's click (prefixed calls too); harness `scripts/harness/embed/ext-fs.mjs` (A–G, incl. side by side with our own full screen). Whether the film-page rail gets 📷 / 🎮 like our site: owner asked 2 Dec.

### QA7. First-look leftovers from ROOM2 (Planner, 2 Dec 2026; lane A + Game Studio)
- Why: at 1366 a game window covers the Chat / Queue / People tabs (QA-G1 `roomier`); the Shorts rail's feed button
  reads "Feed" while a feed runs and "Shorts feed" otherwise; the Five Frames resize grip sits against the Enter key.
- Done when: each fixed with a hook or harness step; first look.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/924 (0.9.97.281), https://github.com/alperenakturk/screen-with-me/pull/927 (0.9.97.282). Side games' window under the tabs at the panel's width (`snug`, `.tight`; `roomier` removed); the rail's feed button always "Feed"; Five Frames keys 24 px above the window foot; "Is this your film?" hidden in full screen. Test Lab `gameWindow.clear`, `ext.filmHelp` `fullscreen`. Follow-ups: GL9, CI13.

### CI13. Flaky game and old harness checks (Planner, 2 Dec 2026; Game Studio + lane A)
- Why: `games-resume` "reversi: I can make a move against Stub" failed once (#920), `games-sweep` Last Heart / Sea
  Battle once (#916), "Frame owner" once (#910); harnesses not in CI are out of date: `sound/run.mjs` (settings
  slider, XOX), `voice/run.mjs` (2 checks), `shorts-rail` (`bar.w <= 56`).
- Done when: each flake has a found cause and fix (never a skip); the old harnesses pass or are deleted with a reason.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/925 (0.9.97.283), https://github.com/alperenakturk/screen-with-me/pull/930 (0.9.97.284). Causes in `docs/internal/ci-flakes.md` "Fixes": Classics shelf single click (test), a late own-table answer opening over a joined table (product, `stage.ts`), lab friends on long polls past 6 connections (lab friends always WebSocket), cam-phone fixed wait; sound, voice, shorts-rail, side-games-polish harnesses updated and in CI; Shorts "Waiting for …" note on an upright phone fixed. Duel phone letters → GL9.

### GL9. Side games fit under the tabs on short windows; resize grip clear (QA7, 2 Dec 2026; Game Studio)
- Why: on short laptop windows (about 1366 × 657, a bookmarks bar) Snack Bar and Window Garden shrink to about 8.5 px
  text under the side panel's tabs and Five Frames still uses its older home over the tabs; the resize grip touches
  Snack Bar's "New cinema" and Window Garden's last plant tile (`gameWindow.clear` gap −7 px).
- Done when: shorter layouts for Snack Bar and Window Garden (like Five Frames' short tiers) so all three fit under the
  tabs at about 300 × 300 with ≥ 13 px text and 24 px buttons; the grip clear in all three; `gameWindow.clear` passes
  at 1366 × 657 and 1366 × 768; first look. Also (CI13, Planner): the Duel's end letters show on a phone (Pixel 7
  sweep check `pixel/en/duelOver`).
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/932 (0.9.97.286), https://github.com/alperenakturk/screen-with-me/pull/934 (0.9.97.285). Short tier `#game-stage.snug` for the three side games (≥ 13 px at 1366 × 657, under the tabs), catalog `fit` 250, grip clear (`gameWindow.clear`), shots size `laptop-short`; Duel end letters on a phone (sweep `GAMES=duelOver SIZES=pixel`). Follow-ups: GL10, CI14.

### MUS1. Research: a whole music playlist into the room in one paste (owner, 6 Dec 2026; Research)
- Why: the owner wants to paste a Spotify (or other) playlist link, or a screenshot of one, and have the room play the
  songs as a flow with a friend, instead of adding songs one by one. ROADMAP "Big services" asks for a research note
  first (terms, APIs), and new sources are frozen until 1.0 (council review), so this decides what is possible and when.
- Done when: `docs/internal/research/music-playlists.md` answers: reading a playlist's track list (Spotify Web API under
  its 2024–2026 rules, Deezer / Apple Music / YouTube Music / SoundCloud, scraping and its terms); matching tracks to
  YouTube videos within our YouTube quota (`YTQ1`); playing in Spotify itself (Web Playback SDK, embed, the extension
  on the Spotify web player, Spotify's developer terms); a screenshot or plain-text list → song names (plain parsing,
  in-browser OCR or a small model on the user's GPU, Cloudflare Workers AI) with size, licence, privacy and cost; a
  ranked recommendation with proposed build cards (each with its Test Lab hook) and the owner's question as text.
- Tests: none (research note); the docs CI checks.
- Owner's pick: after the note (which route, before or after 1.0).
- Done: https://github.com/alperenakturk/screen-with-me/pull/942 (docs only). Note: `docs/internal/research/music-playlists.md`; proposed cards MUS2–MUS5 copied to `CARDS.md` Proposed.

### MUS4. A Deezer playlist link fills the song list (Research MUS1, 6 Dec 2026; server)
- Why: Deezer is the one big service whose playlists can be read without a key.
- What: `api.deezer.com/playlist/{id}/tracks` via the Worker (cached a day, per-address limit, ≤ 100 songs), artist
  + title + length → MUS3's song list. Re-read Deezer's API terms and guidelines first; attribution "from Deezer".
- Done when: a public Deezer playlist link queues its songs as MUS3 items; private / unknown lists say so; Test Lab
  hook `deezer-list` with a fake Deezer answer.
- Tests: unit (answer parsing), server e2e with a fake Deezer.
- Owner's pick: build it or not (after MUS3).
- Dropped (Planner, 6 Dec 2026, under the owner's "you decide"): Deezer's developer terms (27 Oct 2026) reserve the API for approved developers (I/II), forbid combining its metadata with audiovisual content (III.2), linking it to other brands (III.1) and local copies (III.4). Deezer links get MUS2's help card; MUS3 (paste) and MUS5 (screenshot) cover Deezer users.

### MUS3. Paste a song list, the room finds each song on YouTube (Research MUS1, 6 Dec 2026; lane A + server)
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
- Owner's pick: owner 6 Dec 2026: before 1.0 (link or picture → the queue fills by itself). Start with the per-room cap; YTQ1 raises it later.
- Done: https://github.com/alperenakturk/screen-with-me/pull/947 (0.9.97.289). Next song only, Music category, safeSearch moderate, 30-day match cache, 40 searched songs per room a day, "♪ Wrong song?" from the same 5 results; usage kind `song`; privacy updated 6 Dec. On *.workers.dev the shared Cache API may do nothing (R4-9), so until the own domain only each room's memory saves repeat searches.

### GL11. Snack Bar text under 13 px at 1366 breaks the games CI job (lane A2 report, 6 Dec 2026; Game Studio)
- Why: the CI `games` job fails on clean `main` ("Games sweep" → laptop/en/snack: `.sb-pill.sb-state` 12.7 px,
  `.sb-level` 12.8 px, `.sb-tag-long` 12.7 px in a 300×418 window), so every code PR that runs it is red (MUS3, MUS5).
- Done when: the sweep passes at every size and language without lowering the 13 px floor or skipping the check; the
  cause is named (likely GL9's snug-window scaling); the Snack Bar Test Lab hook still opens the snug window.
- Tests: `scripts/harness/games-sweep/run.cjs` (all sizes), the games job green on the PR and on `main`.
- Owner's pick: none needed (a broken check).
- Done: https://github.com/alperenakturk/screen-with-me/pull/952 (0.9.97.287). Cause: GL9's snug window; two 61 px stands overflowed by 8 px, the stage scaled to 0.979 so text fell under 13 px and `fitRows` never dropped a stand (date-dependent, the ⭐ tag moves daily). Fix: in a snug window a `--fit` under 0.995 counts as overflow, read two frames later after the stage's refit.

### STORE5. Refresh the YouTube audit pack and the store package for everything since 1 Dec (owner, 6 Dec 2026; lane B docs)
- Why: the owner wants both submissions ready the day the name is picked. Since the last runs (STORE4 1 Dec, YTQ1 pack
  15–21 Nov) the product changed: song lists matched on YouTube (MUS3: a new API use, a 30-day match cache, a per-room
  cap), the screenshot reader (MUS5: CSP `'wasm-unsafe-eval'`, a third-party library), the music-link card (MUS2), the
  extension fixes (EXT-FIX2, EXT-REVIEW, EXT-FS), CAM14, CHAT1, LAB2, the privacy / terms changes of 1 and 6 Dec.
- Done when: `docs/internal/youtube-audit/` (`self-check.md`, `form-answers.md`, `quota.md`, `screencast.md`) and
  `docs/internal/store-checklist.md` + `web-store.md` are re-run against today's `main`, true and complete: every new
  YouTube API use described, the match cache checked against YouTube's data-storage rules (fix the code via a card if it
  breaks them), the quota arithmetic redone with song matching, permission and data-use answers re-checked, new store
  screenshots planned; every name / domain spot is one placeholder filled on the day; a one-page "day of the name"
  order (owner steps marked 👤) at the top of the audit README; `node scripts/check-yt-audit.mjs` and
  `node scripts/store-listing.mjs --check` green on the live site.
- Tests: the two scripts; docs CI.
- Owner's pick: none needed now (submission waits for the name and domain).
- Done: https://github.com/alperenakturk/screen-with-me/pull/956 (docs + scripts + store texts). Self-check re-run with every YouTube API use; form answers and screencast describe song matching; quota ask 150,000 units (100,000 if the 30-day usage peaks under 5,000/day; Planner, 6 Dec: decided on the day from the usage table); store answers re-checked (no new permission, no remote code); all 5 store screenshots to re-capture; `scripts/day-of-name.mjs` fills {NAME} / {SITE} / {HOST} / {CONTACT} (`--check` in CI); "Day of the name" order (15 steps) at the top of `youtube-audit/README.md`. Storage check (Developer Policies III.E.4.d): two song-list gaps → card YT-SONG30. `check-yt-audit.mjs` ran against main's build served locally (the session's network blocks workers.dev); re-run live on the day (step 7).

### MUS5. A screenshot of a playlist becomes a song list (Research MUS1, 6 Dec 2026; lane A)
- Why: covers Spotify, Apple Music and any app without touching their APIs; the owner's "AI" idea, done with OCR on
  the device.
- What: "📷 From a screenshot" in the add box opens a picture; Tesseract.js (Apache-2.0, self-hosted, a lazy chunk,
  EN + TR data) reads it in the browser; the lines go into an editable box; "Add" sends them to MUS3. The image never
  leaves the device. CSP: `'wasm-unsafe-eval'` for the room only (security review line), no new hosts;
  `third-party-notices.txt` line; size budget unchanged (lazy).
- Done when: a sample Spotify / Apple Music / YouTube Music screenshot (EN and TR UI) gives ≥ 90 % correct lines on
  a laptop; phone works or says "use a computer"; Test Lab hook `ocr-list` runs a bundled sample image.
- Tests: a harness with sample images, the size budget, the CSP check.
- Owner's pick: owner 6 Dec 2026: before 1.0. This is the Spotify / Apple Music / Deezer route (their lists can't be read from a link).
- Done: https://github.com/alperenakturk/screen-with-me/pull/946 (0.9.97.291). Self-hosted Tesseract under `/ocr/`; `'wasm-unsafe-eval'` only for `/r/*` and `/ocr/*`; only 📷 starts the reader, app noise dropped, < 2 song lines → "no song list in this picture", ≤ 50 lines checked by the person first, the picture never leaves the device; 71/72 songs exact on 8 synthetic shots; Test Lab `ocr.sample`, `ocr.sample nolist`. Privacy line + store-checklist §0: #959. E2E flake fix: #954.

### MUS2. A music-service playlist link explains what to do (Research MUS1, 6 Dec 2026; lane A)
- Why: today a pasted Spotify / Apple Music / Deezer / Tidal playlist link is a dead end. We can't read those lists
  (MUS1: Spotify's 2026 API rules; scraping is forbidden), but YouTube Music playlists already play (CR2).
- What: `media.ts` recognises `open.spotify.com/playlist|album/…`, `music.apple.com/…/playlist|album/…`,
  `deezer.com/…/playlist|album/…`, `link.deezer.com/…`, `tidal.com/…/playlist|album/…` as `musicList` (no new
  player kind). The add box and a chat link show one short card: "Seatlit can't open <service> lists from a link.
  Add a screenshot of the list, paste the song names, or paste a YouTube Music link." with a "📷 From a screenshot"
  button that opens MUS5 (owner, 6 Dec 2026) (EN + TR texts). No API call, no key. Optional: the
  list's name and picture via Spotify oEmbed through the Worker (cached) — only if `connect-src` / `img-src` changes
  are accepted (`i.scdn.co`); default off.
- Done when: each service's link shows the card in the add box and in chat (computer + phone); YouTube Music links
  still queue as before; Test Lab hook `music-list-link` pastes each service's sample link and checks the card;
  `media.test.ts` cases for every link form.
- Tests: unit (link forms), the add-box harness, `check-texts.mjs`.
- Owner's pick: owner 6 Dec 2026: before 1.0, after MUS5; Deezer links too (MUS4 dropped); the card offers "📷 From a screenshot" (MUS5) and "paste the song names" (MUS3).
- Done: https://github.com/alperenakturk/screen-with-me/pull/949 (0.9.97.292). Spotify, Apple Music, TIDAL, Deezer playlist / album links in the add box or chat show the card (📷 From a screenshot, paste the song names, the YouTube Music tip); YouTube Music lists still queue; Test Lab `music.link`. Room JS 164.939 / 165 kB (62 bytes left; JS1).

### YT-SONG30. No YouTube data from song lists is kept past 30 days (STORE5 report, 6 Dec 2026; lane A server)
- Why: YouTube's Developer Policies III.E.4.d: API data is kept "not longer than 30 calendar days", then deleted or
  refreshed; no exception for IDs. STORE5's self-check (rule 5) found two song-list gaps, and the YouTube form says we
  follow the rule (Planner, 6 Dec 2026: the form waits for this fix).
  1. The clock restarts on a copy: `songHitsFor` / `findSong` / `songOp` stamp `at = Date.now()` / `titleAt =
     Date.now()` even when the hits come from the 30-day shared cache, so a title can stay about 60 days.
  2. Old entries stay: `songHits` drops entries older than 30 days only when a new hit is stored; a saved room that
     never looks up another song keeps them.
- What: keep the time YouTube answered inside the cached body and carry it into `songHits[key].at` and `titleAt`;
  prune `songHits` in `freshenTitles` (the alarm path, no bare timers).
  Also (STORE5, small): one line in `privacy.html` "What stays on your device" (EN + TR, dated "Changes" line) about
  the extension's bug-report trail: the last 24 steps (tab number + site host), session storage, cleared when the
  browser closes, only shown in the toolbar window.
- Done when: a unit test for each gap; `docs/internal/youtube-audit/self-check.md` rule 5 turns ✅; Test Lab hook or
  scenario that ages a room's song memory past 30 days and checks it is dropped; the feature's reference section
  updated.
- Tests: unit tests, `npm run e2e` songs, `node scripts/check-yt-audit.mjs`.
- Owner's pick: none needed (a rule we already promise to follow).
- Done: https://github.com/alperenakturk/screen-with-me/pull/958 (0.9.97.293). Shared cache body `{at, hits}` keeps the time YouTube answered (old bare bodies searched again once); `pruneSongMemory` from the alarm and `freshenTitles`; Test Lab `limits.ageSongs`; privacy.html trail paragraph (EN + TR, 6 Dec change line); self-check rule 5 ✅.

### GW-EVAL. Are framed table games worth keeping? (owner, 6 Dec 2026; Game Studio; a report, no code)
- Why: the owner: tables in a free frame look bad, above all on a laptop; Sea Battle is tiny in the Shorts view and
  in other modes. A video makes sense in a frame, a focus game hardly does. Keep them for now; evaluate.
- What: shots of every table (Classics, Sea Battle, Draw & Guess, Quiz, Last Heart) as a free frame, in the video's
  place, in ⤢ big mode and in the Shorts view, at 1366, 1920 and tablet; what is too small, cut or hard to play; a
  recommendation per game (keep the free frame / the video's place and big mode only / other). Solo side games
  (Snack Bar, Window Garden, Five Frames) keep their windows. Use a fresh subagent's first look (QA1).
- Done when: `docs/internal/design/games/framed-tables.md` with the shots' findings and the recommendation, sent to the
  Planner as 2–4 options for the owner.

Every game card below shares these rules (owner, 21 Nov 2026): a table always opens in the video's place first (free
window only when the player picks it); in the video's place the game itself fills the space: the side column (players,
chat, menus) stays narrow and the board / play area is as large as it can be, centred and balanced when its shape
leaves room; check at 1366, 1920 and a phone. Each card: Test Lab hook, harness / e2e, first look, EN + TR.
- Done: https://github.com/alperenakturk/screen-with-me/pull/965 (`design/games/framed-tables.md`, 29 shots). Video's place and big mode fine everywhere; the free frame drops Draw & Guess, Sea Battle, Last Heart under 13 px on a laptop / tablet and covers the chat; the Shorts view is under the floor for every table (4.9–8.2 px; `besideShorts()` fits into ≈ 420 px). Owner's pick (6 Dec 2026): option 1 → GW-BIG.

### MUS6. The screenshot reader moves into the search-source menu; a pasted picture works too (owner, 6 Dec 2026; lane A)
- Why: the owner, on 0.9.97.292: the big "📷 From a screenshot" button at the end of the add box looks out of place and
  it is unclear what it does ("kocaman ekran görüntüsünden … estetik durmuyor").
- What: remove that button from the add-box row (computer and phone). Add one item to the search-source menu (the
  "▶ YouTube ▾" chooser in front of the box, `source-pick.ts`): "📷 Songs from a screenshot" with a one-line hint
  ("a picture of a playlist → its songs in the queue"); it opens MUS5's reader as today. Also: pasting an image
  (Ctrl+V / Cmd+V, or dropping a file) into the link box opens the same reader with that picture (owner's pick: MUS5's
  "only 📷 starts it" rule becomes "only 📷 or a picture put into the box"; a picture pasted anywhere else, e.g. chat,
  does nothing new). The lines still show for checking before "Add"; < 2 song lines → "no song list in this
  picture"; the picture never leaves the device. MUS2's card keeps its 📷 button. Update the MUS5 / MUS2 reference
  sections, and the privacy line if its wording names the button.
- Done when: no 📷 button in the add-box row at 1366, 1920, tablet and phone; the menu item opens the reader; a pasted
  and a dropped playlist picture open it with the lines read; a pasted picture with no list says so and adds nothing;
  Test Lab hook `ocr.paste` (pastes the bundled sample into the box); room JS stays ≤ 165 kB with no raise.
- Tests: the OCR harness, `check-texts.mjs`, size budget, `scripts/shots.cjs` first look (QA1).
- Owner's pick: owner 6 Dec 2026 (in the source menu; a pasted picture works too).
- Done: https://github.com/alperenakturk/screen-with-me/pull/963 (0.9.97.294). "📷 Songs from a screenshot" is the last item of the search-source menu; a picture pasted or dropped into the link box opens the reader; Test Lab `ocr.paste`; privacy page names the entry points; room JS 164.85 kB (lab command titles moved to the lab chunk).

### RAIL-ALWAYS. The rail works in every frame state (owner, 6 Dec 2026; lane A2; bug)
- Why: on "The room is watching “X”. Join in?" the rail beside the video (emoji, games, mic, camera, ⋯, ⛶, side
  panel) did not respond (owner's screenshot, The Strokes); it happened before too. The rail must always work.
- Done when: the cause is found and named; every rail button works with the frame owner `video`, `none` (Join in),
  `game`, `camera`, `stream`, an empty room, the Shorts view and the film page, at 1366 / 1920 / tablet; Test Lab
  scenario `rail.sweep` clicks each button in each state; a harness in CI.
- Done: https://github.com/alperenakturk/screen-with-me/pull/971 (0.9.97.295). Cause: the "Join in?" card covered the whole video's place one layer above the rail and swallowed its clicks. The rail now sits above every layer of the video's place; the card and a framed stream end at the rail's edge. Test Lab `rail.sweep`, scenario `railSweep`, CI harness `rail-always`.

### CAM-FILM. Cameras on the film page look like the room's, not a browser window (owner + a friend, 6 Dec 2026; lane B)
- Why: on the film tab the cameras open in the browser's picture-in-picture window (site address on top, big bar);
  a friend: "it takes so much room". With our extension the film page already carries our overlay, so the cameras can
  show there in the room's own camera look, the way they do over YouTube in the room.
- What: on a film page in the extension's shell, cameras show inside our overlay (the room's camera tiles, movable,
  never over the film's controls); no picture-in-picture there. Voice stays in the room tab (§7): the overlay shows
  video only (research the lightest way first, e.g. a receive-only connection from the shell). Other tabs (no shell)
  keep the picture-in-picture window, made simpler (Design: fewer buttons; the browser's own address bar can't go).
- Done when: the embed harness with the film server shows cameras in the overlay; voice untouched; Test Lab hook
  `cams.film`; Design's spec followed.
- Owner's pick (6 Dec 2026, `design/film-cameras.md`): A1 at first, then replaced the same day: no fixed place; the
  cameras use the free window as in the room (movable, resizable, remembered; default spot off the film's controls
  and the chat); B1, the small window 320 px wide in
  the room's colours with 3 buttons (mic, camera, back to the room) on hover and a red badge for a muted mic.
- Done: https://github.com/alperenakturk/screen-with-me/pull/972 (0.9.97.296), #975, #977. The room tab forwards the friends' camera pictures (video only) over a local WebRTC link to the film tab's overlay (`cam-film` extension messages, checked at each hop; nothing through our server); the room's free camera window, its own remembered place, default bottom right above the film's play bar; "Faces on top" hides meanwhile; the picture-in-picture window is 320 px with 3 buttons on hover. Test Lab `cams.film`.

### SRC-DOCK. The Sources picker opens in the video's place; a playing video moves to the side panel meanwhile (owner, 6 Dec 2026; lane A)
- Why: today the ⠿ picker opens in the video's frame only when nothing plays; with a YouTube item (or a film page) it
  opens over the side panel (`placement()` → `side`, so nothing of ours covers the YouTube player). On the owner's
  desktop it opened on the right, on his laptop (no video) in the middle: one button, two places ("bu saçma bir
  olay"). He wants it always in the main area, where people look.
- What (computer, `placement()` → always `video`): while the picker is open, the playing video leaves the frame and
  sits in the lower part of the side panel (owner's sketch: the Chat / Queue / People tabs and messages stay on top,
  shorter; the video below them, 16:9, full panel width; the message box stays usable under it). It keeps playing in
  sync; nothing of ours covers it (YouTube: the player stays ≥ 200 × 200 and is never overlaid). Closing the picker
  (✕, Esc, picking a tile) puts the video back in the frame. Move it with layout only, never by moving the iframe /
  `<video>` node in the DOM (a moved iframe reloads). A hidden side panel is shown for the time. A film page in the
  extension's shell keeps today's `side` placement (the film is not ours to move). Phone: unchanged (sheet). Check
  against §7 "the frame belongs to one thing per person": the picker is not a game or stream, so the video is moved,
  not unloaded; say so in the reference section. If the dock cannot keep 200 × 200 (a narrow window), fall back to
  today's `side` placement.
- Done when: at 1366, 1920 and tablet width the picker opens in the frame with and without a playing YouTube / direct
  video; the video plays on in the side panel without a reload or a sync jump (a second person stays within the usual
  drift) and returns on close; Test Lab hook `sources.dock` (opens the picker over a playing item, checks the dock size
  and that the player node was not re-created) and a scenario; room JS ≤ 165 kB with no raise (a lazy chunk or a trim,
  JS1).
- Tests: the Sources harness at the four sizes, a sync check while docked, `scripts/shots.cjs` first look (QA1).
- Owner's pick: owner 6 Dec 2026 (sketch: the video in the lower part of the side panel); a small video in a corner
  is the fallback only if the panel spot fails.
- Done: https://github.com/alperenakturk/screen-with-me/pull/968 (0.9.97.297). The picker always opens in the video's place on a computer / tablet; the loaded video moves by layout only (same player node, no reload, 0–18 ms between two browsers) to the side panel's lower part above the message box, full width, ≥ 200 px tall for a framed player; ✕ / Esc / a tile puts it back; a hidden side panel shows for the time; film pages and phones unchanged. Shared `ui/video-dock.ts`; Test Lab `sources.dock`, scenario `scenario.sourcesDock`.

### DOCK2. A game in the frame keeps my video playing beside it (owner, 6 Dec 2026; lane A, after SRC-DOCK)
- Why: someone may play a table game while the music or video goes on ("maybe he only listens to music").
- What: a table in the video's place or ⤢ big mode no longer unloads my video: the video docks like SRC-DOCK (the
  side panel's lower part; in big mode, with no side panel, a small window in the bottom-right corner), ≥ 200 × 200,
  never covered, in sync; its ✕ = leave the video (VIDEO-LEAVE). A stream still unloads the video (two sounds).
  CLAUDE.md §7 updated (6 Dec); update "Frame owner" / SLOT1 in the reference.
- Done when: each table in the frame and in big mode with a playing YouTube and a direct video, at 1366 / 1920 /
  tablet; no reload of the player; Test Lab hook `dock.game`.
- Done: https://github.com/alperenakturk/screen-with-me/pull/979 (0.9.97.298). A table in the video's place or ⤢ big mode keeps my video playing (1–4 ms between two browsers): the side panel's lower part, or a corner window (318 × 180; YouTube 354 × 200) in big mode / on an upright tablet; a "Now playing" bar with ✕ = `closeVideo()` (the table stays); leaving the table gives the frame back to the playing video with no "Join in?"; a stream still unloads it. `frameOwner.claim(kind, onLost, beside)`, `release(claim, 'video')`. Test Lab `dock.game`.

### MUS-UI. Small overlaps around the add box and the screenshot box (MUS6 first look, 6 Dec 2026; lane A, after DOCK2)
- Why: QA1 on MUS6 saw older faults, not from that card: the MUS2 music-link card overlaps the top of the empty
  frame (computer / tablet); on a phone the open source menu covers the row's right-hand buttons and the screenshot
  box's bottom overlaps the tab bar; the screenshot box's hint and count are small / low contrast; Vimeo's "not
  available yet" is faint; stray pixel dots by the frame edges.
- Also (RAIL-ALWAYS / CAM-FILM first looks): a free stream window in the Shorts view can sit over the Shorts bar's 💬
  and 😀; on a 480–580 px player the end card's right edge goes under the rail; at 800×544 full screen the rail
  shows a scrollbar.
- Done when: each fixed at 1366 / 1920 / tablet / phone (contrast ≥ 4.5:1 for the texts); QA1 first look clean on
  these screens; Test Lab hook `addbox.layout` (opens the menu, the card and the box, checks no overlap).
- Done: https://github.com/alperenakturk/screen-with-me/pull/981 (0.9.97.299). The music-link card is a full-width row under the link box in the page flow (the 1366 × 768 page grows ~120 px while it shows); the phone's source menu spans the box; the screenshot box ends above the tab bar; faint texts ≥ 13 px at 75–85 %. The "stray dots" are the Night theme's background stars (left). Test Lab `addbox.layout`. The other first-look findings went to ROOM-POLISH.

### ROOM-IDLE. A room left empty does not come back as a dead video (owner, 6 Dec 2026; lane A2 + server; bug)
- Why: everyone left; 12 hours later the room still showed "Now playing: Coldplay …" on a black player that never
  started, even after a reload (re-adding the same link worked).
- What: find why the player stays black (likely a "playing" state whose position ran hours past the end). Fix: when
  the last person leaves (after a grace of a few minutes, so a reload does not count; from the alarm), the server
  pauses the room at the current position. Coming back shows that video paused, with one clear "▶ Continue" in the
  frame; a press plays it for everyone. A position past the end moves to the next item, or to an empty room.
- Done when: an e2e leaves a room empty past the grace (lab clock) and comes back to a paused item that plays on
  "Continue"; a reload inside the grace changes nothing; Test Lab hook `room.idle`.
- Done: https://github.com/alperenakturk/screen-with-me/pull/974 (0.9.97.304). The last person leaving a playing room → after a 2-minute grace the alarm pauses it (`state.idle`; stale connections pruned so a closed tab counts as gone); coming back shows the paused video with "▶ Continue" (a guest in a host-only room sees a note); a place > 60 s past the end moves on (`next.past`: next item, or an empty room). ~24 extra alarms an hour per playing-empty room (costs.md). Test Lab `room.idle`; e2e idle.mjs, idle-ghost.mjs; harness room-idle.

### VIDEO-LEAVE. A plain way to leave the video (owner, 6 Dec 2026; lane A2)
- Why: someone who wants to play a game, talk on camera or watch a stream should be able to stop the video on their
  own screen without starting something else. Today "close video" (`frame.close`) hides in the rail's ⋯.
- What: a visible rail button (icon + name, e.g. "Leave the video") → `closeVideo()`; the frame shows "Join in?"
  (the video's place is where you join it back). After leaving, cameras can be put in the frame (🖼 / ⛶) and stay
  until a new item starts (CAM13; QUIET-START may change that). A stream I watch closing, or going to its small
  window, leaves "Join in?" in the frame.
- Done when: leave and join back at 1366 / 1920 / tablet; the room plays on for others; Test Lab hook `video.leave`.
- Done: https://github.com/alperenakturk/screen-with-me/pull/978 (0.9.97.303). "Leave the video" is its own rail button while the room's video plays in my frame (hidden in the Shorts view and on a sideways phone); the frame shows "Join in?" and can take cameras or a stream; a new item gives the frame back to the video (CAM13). Test Lab `video.leave`; harness video-leave.

### QUIET-START. A new video does not interrupt someone in full screen (owner, 6 Dec 2026; lane A2)
- Why: watching a friend's stream full screen, the owner saw "everyone starts, 3, 2, 1" for a video that never
  started on his screen.
- What: when my screen is in full screen with something that is not the video (a stream, the cameras, a game), a
  new item or play does not take the frame and shows no countdown; only the chat line ("X started …"); leaving full
  screen shows "Join in?". With the frame empty or holding the video: as today (the video, the countdown).
  Owner's pick (6 Dec 2026): a stream / game / cameras in the frame, not full screen, when a new item starts → the
  video takes the frame with the countdown; they move to their small (free) window (CAM13 widened to games and
  streams). DOCK2 still docks a playing video when a game is put in the frame later.
- Done when: no countdown and no take-over in full screen of each kind; Test Lab scenario `start.quiet`.
- Done: https://github.com/alperenakturk/screen-with-me/pull/985 (0.9.97.302). Full screen with a stream / my cameras: a new video takes nothing, no countdown, a chat line; leaving full screen shows "Join in?". Not full screen: the video takes the frame with the countdown, the stream / cameras go to their small window. Tables keep the frame (DOCK2 / GW-BIG; the new video plays docked beside): the owner's pick on tables is still open (7 Dec). Test Lab `start.quiet`, scenario `startQuiet`; harness quiet-start.

### STREAM-CARD. A clean stream card with the stream's own volume (owner, 6 Dec 2026; Design, then lane B)
- Why: the card in the voice panel ("● X is live · 👁 1/4 · Stop watching · Stop stream") looks odd and unpolished.
- What: Design proposes 2–3 clean layouts (who is live, viewers, watch / stop, stop my stream) using the design basics
  (hierarchy, spacing, one accent, icons with names); the owner picks in the Planner's chat; lane B builds it. Add the
  stream's own volume and mute (the shared tab's sound, apart from the person's voice).
- Done when: the picked layout at 1366 / 1920 / phone, QA1 first look; volume and mute work for a stream with sound;
  Test Lab hook `stream.card`.
- Owner's pick (6 Dec 2026, `design/stream-card.md`): option A, a stream row of its own under the voice buttons ("LIVE
  Sam · Screen · 👁 1/4", then the stream's volume + "Stop watching"; the host's "stop for everyone" in ⋯); the
  phone gets the card too; the live-card harness's "chat keeps its height" check (R23) changes on purpose.
- Done: https://github.com/alperenakturk/screen-with-me/pull/983 (0.9.97.300). Option A as a lazy chunk with its own CSS (room JS 164.3 / 165, CSS 37.7 / 38): the stream row under the voice buttons; watching shows the stream's volume (`opt:liveVolume`; disabled without a sound track or when deafened) + Stop watching + ⋯ (host: stop for everyone); my own stream shows quality + End stream; a one-line card on the phone; R23 changed on purpose. Test Lab `stream.card`.

### GW-BIG. Tables play only in the video's place and big mode (owner, 6 Dec 2026, GW-EVAL option 1; Game Studio, after DOCK2)
- Why: GW-EVAL (`design/games/framed-tables.md`): in a free frame three tables fall under 13 px on a laptop and cover
  the chat; beside a Short every table is at half size or less. The owner picked "only big".
- What: the five tables (Classics, Sea Battle, Draw & Guess, Quiz, Last Heart) open only in the video's place or ⤢ big
  mode on a computer / tablet; the table's 🪟 frame button and path go (stage.ts); opening a table in the Shorts view
  switches to the room view and opens it in the video's place; with DOCK2 the video keeps playing docked beside.
  Side games keep their windows; phones keep their layouts. Update the lab (`games.frame`, `games.place`), the
  game-proportions and games-sweep modes, the reference ("Frame owner", SLOT1).
- Done when: no table in a free frame or beside a Short at 1366 / 1920 / tablet; the games sweep green; Test Lab hook
  `games.bigOnly`; QA1 first look. Later polish (not in this card): head rows differ between tables, Quiz jokers'
  names, tablet touch sizes (Draw & Guess swatches, Last Heart raise buttons).
- Done: https://github.com/alperenakturk/screen-with-me/pull/982 (0.9.97.301). The 🪟 frame path is gone (old saved frame modes ignored); a table in the Shorts view switches to the room view with the Short docked beside and returns on close; 📱 at a table puts it away; a stream / camera stage / Join in taking my frame puts the table away. `game.toFrame` / `game.toPlace` removed. Test Lab `games.bigOnly`; 20 harnesses updated.

### DOCK-FIX. The docked video never covers a table's buttons (GW-BIG first look, 7 Dec 2026; lane A)
- Why: on an upright tablet (820×1180) the docked "Now playing" window sits in the table's lower-right corner and
  covers Sea Battle's Ready / Turn and every lobby's "Start the game"; in big mode at 1366 the corner window overlaps
  a Classics card and hangs past the table's foot (DOCK2, `ui/video-dock.ts`).
- Done when: at 1366 / 1920 / both tablet orientations, with each table in the video's place and in big mode, the
  docked video covers no control of the table and stays on screen (move it, shrink it to the 200 px floor, or put it
  outside the table); Test Lab `dock.game` checks the overlap; QA1 first look.
- Done: https://github.com/alperenakturk/screen-with-me/pull/987 (0.9.97.305). Upright tablet: the table gives up height once (`--dock-taller-chat`) so the video docks above the chat's message box; big mode: the corner window stays inside `.game-stage-body`, on screen, clear of the rail and of the table's controls, pictures and words (8 px), trying each corner. Test Lab `dock.game` checks the overlap.

### JS1. Trim the room page JS back toward 145 kB (Planner, 22 Nov 2026; lane A, after the store review)
- Moved up (Planner, 7 Dec 2026), now Ready: room JS is at 164.80 / 165 kB and room CSS at 37.98 / 38 kB: every new card has to move code
  out first. Run it alone, after A2, STREAM-CARD and GW-BIG land (it touches many room files). Earlier: the room page budget grew 145 → 157 kB in two days (SRC3, KB1, SHW1, NX2, SET1, UX7, CAM5, EXT9, VC2, SLOT1,
  CAM7), each step with a dated reason in `scripts/size-budget.mjs`; a heavier first load hurts weak phones.
- What: measure what each part adds (source map / bundle report); move cold paths into lazy chunks (link parsing for
  the new sources, dialogs, Test Lab hooks that are not needed at load, rarely used menus); no behaviour change.
- Done when: the room page JS is ≤ 148 kB and room CSS has ≥ 2 kB free with the budget lowered to match; every harness green; Test Lab hooks still
  answer (lazy ones load on first call); a note in `OPTIMIZATION.md`.
- Tests: size budget in CI, the full harness set, first look on the room page.
- Done: https://github.com/alperenakturk/screen-with-me/pull/988 (0.9.97.305). Room JS 164.3 → 147.9 kB (budget 165 → 148), CSS 37.7 → 35.2 kB (budget 38). Lazy-only English texts → `i18n-more.ts` (`check-texts.mjs` enforces its import); voice / camera and room Test Lab hooks load through `lazyLabHooks`. Note in `OPTIMIZATION.md`.

### ROOM-POLISH. Small copy and look leftovers from the 6 Dec first looks (Planner, 7 Dec 2026; lane A)
- Why: QA1 on SRC-DOCK, DOCK2, MUS-UI and RAIL-ALWAYS saw small faults outside those cards.
- What: my own table says "started by Alex" instead of "you"; "Join in?" wording when I am alone in the room; the
  YouTube tile keeps its ✓ while another kind of video plays (it marks the search source: make that clear); tile
  subtitles drop on tablet / phone; TR "Herhangi bir film sayfası" tight in its tile; TR table-head labels and the TR
  queue toggle wrap at tablet width; dim rail icons below the divider; "Leave cinema mode" vs "⤢ Bigger" naming; a
  focus ring on a game card without a mouse; the screenshot thumbnail is small; the phone dialog's backdrop dims the
  chat row only lightly.
- Also (6–7 Dec first looks): a free stream window in the Shorts view can sit over the Shorts bar's 💬 and 😀; on a
  480–580 px player the end card's right edge goes under the rail; at 800×544 full screen the rail shows a scrollbar;
  an iPhone stream filled by its own ⛶ is not real full screen, so a new video still takes it (QUIET-START); the
  `yt-room` harness (not in CI) fails on `main`: the rail's 😀 emoji isn't found with the side panel hidden; Sea
  Battle's setup card is tight to the box foot at 1366.
- Done when: each fixed or answered in the PR; QA1 first look clean on those screens; Test Lab hook `polish.copy`.
- Done: https://github.com/alperenakturk/screen-with-me/pull/989 (0.9.97.306). Fixed: "started by you"; alone in the room "“X” is still playing in this room. Watch it?" / "▶ Watch"; the ✓ tile reads "In the search box", tile lines kept on tablet / phone; a table's ⤢ uses the "Cinema mode" names; TR queue toggle shortened; Sea Battle's setup card, the end card and the Shorts-view stream window kept clear; bigger screenshot preview, darker phone backdrop; `yt-room` passes. Answered: the 800×544 rail scrollbar not reproduced; 📌 at 80 % on purpose; the "focus ring" was the mouse hover; TR table head does not wrap. Test Lab `polish.copy`. Room JS 148.0 / 148 kB.

### SNACK-CI. Snack Bar's busy view fits its snug window on CI (lane A report, 12 Dec 2026; lane A, Game Studio's files by the Planner's leave)
- Why: the `games` job fails on some days only, on `main` too (cdb93a8 passed on 7, 8 and 11 Dec and failed on 9, 10
  and 12 Dec): `laptop/tr/snackBusy` measures `.htp-open` 23×23 and `.sb-mode` 23 px high. The fixed 28 px button
  shrinks, so `refit` scales the whole busy Snack Bar to ≈ 0.83: the Turkish busy layout overflows the 300×418 snug
  window on CI's runner. It does not happen locally with the CI fonts. It blocks every PR (CAM-TABS #997).
- What: the games job uploads the sweep's shots for that pass (`SHOTS=` + upload-artifact) so CI's busy view can be
  seen; find the element that overflows (likely a Turkish line that wraps taller, maybe one that changes with the
  date or random guests); make the busy snug layout fit without scaling (no 24 px floor raised to hide it).
- Done when: the games job is green three runs in a row on different days' data (or with the date / random lines
  pinned in the sweep); Test Lab hook `snack.fit` reports the scale (1 at the snug size); no look change at other sizes.
- Tests: games-sweep in CI, the Snack Bar harnesses; QA1 first look of Snack Bar snug / busy in EN and TR.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/999 (0.9.97.307). Cause from CI's own numbers (`snack.fit`, logged by the games sweep): in the snug 300 × 418 window the busy TR head takes two lines and stands up to three on CI's fonts, so two stands overflowed and the stage scaled to 0.83. In a snug window GL11's overflow check now drops to one stand ("+N more") instead of scaling; laptop/tr/snackBusy fit 1. No floor raised; other sizes unchanged.

### CAM-TABS. The call window opens on every tab switch, like Meet; one switch in ⋯ turns it off (owner, 12 Dec 2026; lane A)
- Why: since CAM14 a ✕ on the call window (the cameras over other tabs, `ui/cam-pip.ts`) is remembered per room
  (`callPipOff:<room>`), so the cameras stop showing on other tabs until "↻ Show cameras on other tabs" in ⋯; the owner
  wants the opposite default, like Meet: always shown, and a person who doesn't want it turns it off in ⋯.
- What: (1) a ✕ closes the window for now only: the next time I leave the room tab while in voice it opens again; no
  per-room memory (old `callPipOff:*` keys are ignored and removed). (2) The camera ⋯ menu always offers one toggle,
  "Show cameras on other tabs" (✓ when on), the same setting as Settings → Sound & camera → "Open the call window when
  I switch tabs" (`opt:callPip`, default on, `swm-callpip`): one switch, two places. Off = no automatic window; a
  pop-out by hand still works. (3) Unchanged: CAM-FILM (the film tab's overlay shows the cameras, so the room tab closes
  Chrome's automatic window there), the silent keeper (`keepRoute`) only while armed, voice in the room tab.
- Done when: ✕ then another tab switch opens the window again; the ⋯ toggle and the settings switch stay in step both
  ways and survive a reload; Test Lab `cam.call` reports the setting and no `off` memory (a `toggle` action); harness
  `cam-call` part 6 rewritten for the new rule; reference "Card CAM14" paragraph updated; texts in EN + TR; room JS
  within its 148 kB budget (removing the memory code should pay for the menu item); QA1 first look of the ⋯ menu.
- Tests: harness `cam-call`, typecheck, unit; owner's hand test (Chrome: in voice, switch tabs → window; ✕; switch
  again → window again; ⋯ → off → switch → no window).
- Owner's pick: none needed (owner, 12 Dec 2026, chat).
- Done: https://github.com/alperenakturk/screen-with-me/pull/997 (0.9.97.308). A ✕ closes the call window for now only; CAM14's per-room memory removed (old `callPipOff:*` keys deleted). The cameras' ⋯ menu always offers "Show cameras on other tabs" (menuitemcheckbox), the same `opt:callPip` as Settings, which now uses the same words (Planner's pick: one name for one thing). The keeper runs only while armed. Test Lab `cam.call toggle`; harness `cam-call` part 6 rewritten. Room JS 151 508 / 151 552 bytes.

### LOCAL1. Work moves from cloud sessions to local sessions (owner, 14 Dec 2026; Planner)
- Why: the owner: "I want to work locally from now on; modular, so 'I'm continuing from here' brings it up to date."
- Done: CLAUDE.md §4 / §10 rewritten local-first (old text verbatim in `archive/claude-md-history.md`); project skills
  `.claude/skills/resume` and `.claude/skills/wrap-up`; `planner-handoff.md` handoff 11. The cloud check and Planner
  are switched off after the owner's first local `/resume`.

### NAME5. Full availability check for "Screen Tonight" (owner, 14 Dec 2026; 🔎 Research, local session)
- Why: the owner picked Screen Tonight for now (10-person vote, 4 of 30) and wants a thorough check, run locally,
  before anything is renamed or bought: "is this name taken?"
- What: (1) domains: `screentonight` .com / .app / .net / .tv / .io and close spellings (whois / registrar search,
  price if parked or for sale); (2) live sites, apps and extensions with the same or a confusable name (web search, App
  Store, Google Play, Chrome Web Store, Edge Add-ons, Product Hunt, GitHub), "StreamTonight" in detail; (3) handles:
  Instagram, TikTok, X, YouTube, Threads, Bluesky, GitHub, Reddit (taken and active, taken and empty, free); (4)
  trademarks: USPTO, EUIPO, WIPO Global Brand Database, TÜRKPATENT, classes 9, 38, 41, 42 (exact and close marks);
  (5) meaning and sound in English and Turkish ("tonight" = an evening-only feel?), spelling from hearing; (6) the same
  quick check (domains, handles, trademarks only) for the runners-up Screen Hang, Lumisofa and Vidimigo, as fallbacks.
  Use the owner's local browser where sites block bots; never sign in to his accounts, never buy anything.
- Done when: `docs/internal/research/name-screen-tonight.md` with a table per check, sources and dates, a clear
  go / risky / no-go with reasons, and what a rename would touch (CLAUDE.md §1 "kept on purpose" list stays); the
  owner gets a short Turkish summary with choices. No code change, so no Test Lab hook (research card).
- Tests: none (research); the owner's pick decides the next card.
- Owner's pick: none needed to start; the report ends with his decision.
- Done: https://github.com/alperenakturk/screen-with-me/pull/1005 (`research/name-screen-tonight.md`, 15 Dec 2026):
  🟡 risky, usable with care. The owner picked Screen Tonight the same night (card NAME6).

### EXT-FIND. Find video in blob / about frames and closed shadow roots (EXT-REVIEW P3, 2 Dec 2026; lane B)
- Why: some players hide the `<video>` in frames the content script can't reach (`match_origin_as_fallback`) or in
  closed shadow roots.
- Done when: harness pages with both cases are found and synced; manifest permissions unchanged or justified in `web-store.md`.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/1013 (card NIGHT1, 15 Dec 2026): blob / about frames via
  `match_origin_as_fallback` (no new permission), closed shadow roots via `chrome.dom.openOrClosedShadowRoot`; pages
  `/blobframe`, `/closed-shadow` in `real-sites.mjs` (CI `e2e`).

### VOL1. A friend's volume on a phone, as Discord does (owner, 17 Dec 2026, board decision tg2; 🔨 Developer lane A)
- Why: the owner, asked whether phones need the 🔊 voices volume: "do it as Discord does". Discord's phone app opens a
  person's own volume and "mute" when they are tapped. Our phone faces open the People sheet, which had no volume, and
  iPhone / iPad Safari ignore `audio.volume`, so the computer's slider would do nothing there.
- What: in the phone People sheet a person in voice (picture or name) opens their person menu (volume 0–100 %, Mute
  for me, …) as a bottom sheet; a voice turned down on iPhone / iPad plays through a Web Audio gain (`ui/voice-gain.ts`).
- Done when: the phone menu opens from the sheet only when both are in voice; the slider changes the voice on the plain
  path and on the gain path; nothing changes on a computer. Test Lab `voice.volumes` (`gain on` / `gain off`).
- Tests: harness `phone-volume` (CI site job beside `deafen`); the owner's real iPhone on the board.
- Done: https://github.com/alperenakturk/screen-with-me/pull/1039 (live 0.9.97.320+).

### FC2. The ♾ feed's country with a kind chip (NIGHT2 board fc1, 17 Dec 2026; 🔨 Developer lane B)
- Why: with Popular or Comedy picked, every country gets the same list (Hindi comedy Shorts, "Wait for the end…");
  Popular + words gives the same off-topic list everywhere. Without a chip the country works, and the ▶ video chart
  (`/api/youtube/chart`) is right per country. `feedSearchParams` (`packages/shared/src/youtube-search.ts`) sends
  `order=viewCount` with `regionCode`; YouTube reads `regionCode` as "viewable in", so view order returns the world's
  most viewed.
- What: with a country picked, keep relevance order (as the no-chip search does) and let the chip choose the category;
  "Popular" with a country takes `relevanceLanguage` + a recent `publishedAfter` window instead of world view order.
  Check the quota cost stays the same (one `search.list` per refill).
- Done when: JP / TR / BR / DE each give their own Popular and Comedy Shorts (titles in the country's language), and
  Popular + "hay" + JP gives Japanese "hay" Shorts; the summary line is unchanged.
- Tests: unit (`feedSearchParams` for country + chip, country + words, world); a live check with the YouTube key
  (the local server has none: a deploy preview or the live site after merge).
- Owner's pick: none needed (the owner said "try it" on 17 Dec).
- Done: https://github.com/alperenakturk/screen-with-me/pull/1041 (live 0.9.97.322; JP / BR Popular pools checked on live, 18 Dec).

### GL5T. Upright tablet side games in the Queue / People place (owner, 17 Dec 2026, board decision gl5t; 🎮 Game Studio, lane A)
- Why: on an upright iPad the side games (Snack Bar, Five Frames, Window Garden) opened over the chat (messages only as
  toasts) and, on a small tablet, over Join voice. The owner picked "in the Queue / People place".
- What: `stage.ts` `homeBox` upright: the column beside the chat, under the tabs when readable, else from the Together
  card down over the tabs (hidden while covered); never the chat or Join voice.
- Done when: iPad 820 × 1180 and Android 768 × 1024 keep the chat, the message box and Join voice free with text ≥ 11 px.
  Test Lab `gameWindow.clear` (existing hook).
- Tests: harnesses `tablet` and `game-window-head`.
- Done: https://github.com/alperenakturk/screen-with-me/pull/1040 (live 0.9.97.320+).

### LANG1 / LANG2 / LEGAL3 / EXT-ARCH. Launch-ready pass (owner, 18 Dec 2026: "as if it launches tomorrow"; 🧭 Planner + 🛡️ Security + 🔨 Developer)
- What: a full English copy pass (LANG1), a full Turkish copy pass (LANG2), the pre-launch KVKK / GDPR review applied
  (LEGAL3: Workers invocation logs off, privacy policy true to the code in both languages), and the extension finding a
  player that builds its video late (EXT-ARCH: archive.org).
- Done: https://github.com/alperenakturk/screen-with-me/pull/1049 (LANG1), https://github.com/alperenakturk/screen-with-me/pull/1051 and
  https://github.com/alperenakturk/screen-with-me/pull/1052 (LANG2), https://github.com/alperenakturk/screen-with-me/pull/1050 (LEGAL3),
  https://github.com/alperenakturk/screen-with-me/pull/1048 (EXT-ARCH). Review report: owner and lawyer items (L1–L12)
  listed in #1050's body.

### OG1. The invite preview in the inviter's language (owner, 19 Dec 2026: "Turkish in Turkish, English in English"; 🔨 Developer lane A)
- Why: link previews read the page's og tags without scripts, so since LANG1 every invite previewed in English.
- Done when: a link copied in a Turkish room previews in Turkish, others in English; e2e `preview.mjs`; reference.
- Done: https://github.com/alperenakturk/screen-with-me/pull/1059.

### SEC9. Security review 9 before the store submission (owner, 22 Dec 2026; 🛡️ Security + 🔨 Developer)
- Why: the owner's final check before the Chrome Web Store submission: review everything since review 8 (`6747277`)
  by area (server and room protocol, games, site, extension), check that R8 findings are really closed, fix High and
  Medium findings with tests; Low findings become cards.
- Done when: the fixes are live with their tests (e2e `vote-flood.mjs`, harness `hostile.mjs` part `hijack`),
  `docs/internal/security-review-9.md` is in the repo (only after the fixes are live), and the Low findings are cards.
  Test Lab: none (server pacing and the extension's overlay check, covered by e2e and the embed harness).
- Done: #1063 (nights, 0.9.97.331), #1064 (pacing + overlay check), #1065 (wipe + privacy text), #1066 (Vite), #1067 (date sweep harnesses), this report PR (live 0.9.97.333).

### APP2. The ground of the phone app: step 0 (owner, 23 Dec 2026; 🔨 Developer, own session)
- Why: every later step stands on it: an app that starts, its colours, fonts, places, identity, off switches and a player no page can abuse.
- What: `design/mobile-app-plan-0.md`, tasks 1-8, three pull requests. Outside `apps/mobile` only the workspace list, the change detector, two CI jobs and
  one small public file (`apps/web/public/app-config.json`).
- Done when: it builds on the owner's computer and in CI; the hostile page gets nothing; a change in `apps/mobile` alone releases nothing on the site.
- Tests: unit tests of layout, identity, switches and player messages; the hostile page on the emulator; the finished file checked. A diagnostics page in
  development builds takes the place of the Test Lab hook (spec §7, §11).
- Owner's pick: none needed (spec approved).
- Done: https://github.com/alperenakturk/screen-with-me/pull/1078 (one pull request instead of three). Not checked: iPhone (never compiled), real phones.

### Ops: wrangler's local test server dependency (npm audit, `ws` via miniflare)
- Severity: low (development only: the live Worker runs on Cloudflare, nothing of wrangler ships)
- Why: `npm audit` reports `ws` < 8.22.3 (memory exhaustion via automatic pong replies) through `wrangler` →
  `miniflare`.
- Done when: wrangler moves to a release whose miniflare uses a fixed `ws` (or an `overrides` entry), and CI's
  server-backed jobs stay green.
- Tests: the full CI.
- Done: https://github.com/alperenakturk/screen-with-me/pull/1103 (wrangler 4.177.0, `ws` 8.23.1; `npm audit`: 0).

### Security: the site's settings out of the content scripts' reach (review 9, E9-9; lane B)
- Severity: info (as R8-22): only a broken-into page process could use it.
- Why: a content script on any page can read `chrome.storage.local`, where the site's settings live (name, saved rooms, the browser id `site:cid`).
- Done when: the settings are kept where only the extension's own pages and its background read them, the site bridge asks the
  background (only for our own site), and everybody's saved settings move over once without a loss.
- Tests: `film-tab.mjs`, `ext-review.mjs`, `mixed.mjs` (old and new extension with the same settings); a new check that a film page's content
  script world reads no `site:` key.
- Owner's pick: none needed. Best before the first store users, since it moves saved data; not a reason to hold the submission.
- Done: https://github.com/alperenakturk/screen-with-me/pull/1102. The settings live in the extension's own IndexedDB; a real update from the live build kept all 44 test settings (1.5 MB one
  included). Found on the way: `prev-extension.mjs` cut the git history of a full clone (`--depth=1`); it no longer does.

### GL10. Side games first-look leftovers and old game harnesses (GL9, 2 Dec 2026; Game Studio)
- Why: empty bands below the side games at desktop and on a phone; Five Frames' cells off-centre (phone, laptop,
  desktop); the upright tablet's free window leaves an empty band on its left; Snack Bar on the upright tablet sits at a
  thin 0.005 margin in `snack-special`; old harnesses not in CI fail: `snack-bar` ("On the side" tab, badge wall),
  `garden` (796 × 460 wide-low), `side-games-polish` (1920 opens at 1.25, Five Frames' first cards), `five-frames`
  (needs Vite dev).
- Done when: each fixed or answered with a reason; the old harnesses pass and join the games job, or are deleted with a
  reason in the reference; first look.
- Owner's pick: none needed (owner's rule 28 Nov: no big empty spaces).
- Checked 18 Dec 2026 (local, built main): `garden` still fails "a wide, low window: the sill beside the pot's card" (the
  sill goes under it at 796 × 460); `snack-bar` fails two: one stand row with an empty band under "+3 more" in the
  smallest free window (900 × 560; GL11 lets a snug window go down to one stand, so the check or the reserve is out of
  date), and the badge wall with decorations clipped (grid 241 × 162 in 240 × 137: 41 badges in nine columns, a fixed
  30 px glyph in a ~26 px cell). `garden` writes its screenshots over the tracked `scripts/harness/garden/*.png`.
- Done: 25 Dec 2026 (https://github.com/alperenakturk/screen-with-me/pull/1105). Fixed: no empty band under Snack Bar on a computer or a phone, or beside
  a side game on an upright tablet (the window takes the column's width); "+N more" turns through every stand; the badge
  wall is whole in the smallest window with 24 px badges; Window Garden's name, lines and button no longer meet in a low
  window; the How-to-play card's words stay readable there (`snack-special` failed on them locally). Answered: Five Frames'
  cells were already centred at every size; the 796 × 460 check looked at a place a side game never plays in (its own
  window only, since 0.9.97.114), an upright tablet part replaces it. Harnesses: `garden`, `five-frames` (works out the
  day's word itself, no Vite) and `snack-bar` in CI game-windows (the games job was at its 20 min; its limit is 25 now); `side-games-polish` was already back (CI13). Their
  pictures are no longer tracked in git. First look (15 findings): fixed the squashed tickets on an upright tablet, the
  first stand hidden at 1366 × 657, the day's "×2" cut beside a long name, the decorations' cut names, the game showing
  through the badge wall and the popcorn machine under the ▶ pill; the rest answered in the PR. CI found one more fault: on
  a slow connection a Classics pick opened the How to play cards of the board before it (they wait for the answer now).

### SYNC2. YouTube in step to about a tenth of a second (24 Dec 2026; 🔨 Developer lane B)
- Why: small gaps were closed only for our own `<video>` players; on YouTube two people stayed up to a second apart for the whole video.
- Done when: a late guest or a jump ends within 0.3 s in 10 s and 0.1 s when steady, nobody pressing anything, and the room never hears of the speed step; a player that refuses the step behaves as before. Test Lab `video.drift` with -0.4 on YouTube.
- Tests: `sync-engine.test.ts`, `youtube-player.test.ts`, the app's `bridge.test.ts`; two headless browsers with the real YouTube. Still open: a real phone, a video with adverts, music by ear.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/1083 (0.9.97.338).

### CI16. The sweep of 24 Dec: two checks that failed on what no person sees (24 Dec 2026; 🔨 Developer)
- Why: the nightly date sweep was red on `main`. (1) `offline-reload`: the "Connection lost" card came after 30 s instead of 2 (2 of 6 tries on
  the owner's computer): the Test Lab's drop waited for the closing handshake, which nobody answers while the network is down. (2) `games-sweep`,
  busy Snack Bar: the measure ran between a longer number and the next paint, when the game had not refitted yet.
- Done when: the lab's drop takes effect at once (unit test, 10 of 10 tries at 2.3 s); a finding of the sweep is measured again a few frames later (a
  button really cut off still fails 40 of 40).
- Done: https://github.com/alperenakturk/screen-with-me/pull/1090.

### SYNC3. A pause pressed right after someone else's jump counts on YouTube (24 Dec 2026; 🔨 Developer lane B)
- Why: after our own seek the engine swallows the player's first "paused" for a second, because YouTube says it by itself while it jumps. A person's
  own pause in that second goes with it: the video plays on, for them and for the room. Found while building SYNC2; older than it.
- Do: measure what the real player says after a seek (how often "paused", for how long, on a slow line too), then let a pause that lasts count.
  A false pause stops everyone, so the player's own noise must never become one.
- Done when: a pause pressed 0.2-0.9 s after another person's jump stops the room; jumps alone never pause anybody (real YouTube, many jumps).
- Tests: scenarios in `sync-engine.test.ts`; two headless browsers with the real YouTube. Test Lab: the existing `video.*` commands reach it.
- Owner's pick: none needed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/1091.

### Security: room server tidy-ups from review 9 (S9-2, S9-4, S9-6, S9-7, S9-9; lane A)
- Severity: low / info (`docs/internal/security-review-9.md`)
- Why: a few small server gaps:
  - a room's `/info` can store a row in an object that has no alarm to delete it;
  - guest-allowed settings write and broadcast even when nothing changed;
  - client `X-SWM-*` headers are stripped on one path, not on all of them;
  - `SWM_LAB_OPEN` is not tied to localhost like the other lab switches;
  - a replaced connection runs `onLeave` twice.
- Done when:
  - `/info` writes nothing to an empty object, or it schedules the alarm;
  - a settings message that changes nothing writes and sends nothing;
  - every Worker → object path drops client `X-SWM-*` headers;
  - `SWM_LAB_OPEN` works only on localhost;
  - `onLeave` runs once.
- Tests: e2e (settings no-op sends nothing; `/info` on a fresh id leaves no row on the lab server); unit for the
  header strip. Test Lab: none (server only).
- Done: https://github.com/alperenakturk/screen-with-me/pull/1092. S9-9 was already closed by #1079 (`shut()` in `join`). The no-op settings check is in `quota.mjs` part 10, the `/info` one in part 9.

### Security: room page hardening from review 9 (W9-1, W9-3, W9-4, W9-5; lane A)
- Severity: low / info
- Why:
  - the hidden-click guard of the room layer (`ui/shell-visible.ts`) fails open if its chunk does not load;
  - the whole room page carries `'wasm-unsafe-eval'` that only the OCR worker needs;
  - the R8-16 / R8-17 headers have no regression test;
  - a `/r/<id>#back` link skips the join card for a returning visitor.
- Done when:
  - the guard fails closed (buttons inert until it is loaded) and counts unobserved buttons as hidden;
  - `'wasm-unsafe-eval'` only on the worker's own policy;
  - `scripts/e2e/preview.mjs` asserts the headers;
  - `#back` is honoured only for a room this browser was in.
- Tests: `hostile.mjs` guard part, the preview e2e, the room harness. Test Lab: `polish` / existing hooks.
- Done: https://github.com/alperenakturk/screen-with-me/pull/1092. W9-5 (`#back`) stays as it is on purpose: info level, the room's door still applies, and it would need new stored data.

### Security: extension tidy-ups from review 9 (E9-2, E9-5, E9-6, E9-7, E9-9, EXT-ID; lane B)
- Severity: low / info
- Why:
  - the overlay's inner site frame gets the same "is it ours" check as the outer frame (SEC9-2);
  - while a room is open, tabs that are not film tabs still connect briefly before going quiet;
  - the film page can see a few room-view marks on `<html>`;
  - `shell.js` need not be web-accessible;
  - content scripts can read `chrome.storage.local` (the site settings, browser id included).
- Done when:
  - shell.ts reloads a re-navigated inner frame at once and reports repeats (like `HIJACK_LIMIT`);
  - non-film tabs read the local `swm-live` flag before connecting;
  - the `<html>` marks carry nothing about the room's layout;
  - `web_accessible_resources` lists only `shell.html`;
  - the site settings move behind the background (not readable by content scripts).
- Tests: `hostile.mjs` (new inner-frame part), `film-tab.mjs`, the CI local film pages.
- Done: https://github.com/alperenakturk/screen-with-me/pull/1094 (E9-2 by the extension's own `frame-src`, E9-5, E9-7). E9-6 stays: the overlay is in the film page, which can always see it.
  E9-9 is its own card in `cards-proposed.md`; EXT-ID waits for the store id (`CARDS.md`).

### CI14. Extension voice re-join flake and a missing push run (GL9, 2 Dec 2026; lane B)
- Why: #934's e2e failed once on "the overlay joins again" (extension voice re-join; passed on rerun); GitHub created
  no push run of Tests for #932's merge commit (dispatched by hand after 15 min).
- Done when: the re-join race found and fixed (cause in `docs/internal/ci-flakes.md`, never a skip); a guard that
  notices a main merge without a Tests run (e.g. the next run or a scheduled check dispatches it).
- Owner's pick: none needed.

- 18 Dec 2026: the guard is in: `monitor.yml` job `missing-run` starts Tests on main for a commit with none (15 min).
  The re-join race did not happen locally (4 runs, 3 at once); film-tab now prints the room tab's answer
  (Test Lab `ext.altLayer`) when it fails. Left: the cause, from that line on its next failure.

- Seen 6 Dec 2026 (lane A, MUS3; each passed on re-run): cam-call "the drawn avatar picture loads inside the window", Sea
  Battle "a held R … sends one place", lab-video "the drift correction jumps back in step"; shorts-rail "big 2560×1440: the
  ♾ window stays on screen" fixed in #947 (the harness waits for the drawer's slide-in).
- Seen 6 Dec 2026 (lane B, CAM-FILM): film-tab "the overlay joins again" fails about one run in two in a cloud
  container, on untouched `main` too (the same race as above); offline-reload "Connection lost" failed once (#972),
  passed on re-run; site-more phone-sideways "watching" note once (#963).
- Flake (13 Dec, #999): `games-youtube` "in the room's fullscreen the table stays in the video's place" failed once, passed on its re-run. Fixed 18 Dec (a harness race: fullscreen asked for before the Sea Battle switch landed; `ci-flakes.md` "Fixes").
- 25 Dec 2026: the cause. It was no race in the voice code: "Join voice" pressed within a moment of coming back in the film tab's
  room layer did nothing, because the guard of hidden clicks (SEC8-7) still had its answer from while the button was hidden, and
  it said "Something on the film page is covering Moviemigo". `film-tab` and `hostile` now press at that very moment.
- Done: https://github.com/alperenakturk/screen-with-me/pull/1104 (the guard for a missing push run: #1055).

### EXT-FIX3. One site bridge per page (24 Dec 2026; 🔨 Developer lane B)
- Why: found while running the extension tests several at a time: with one extension on, a room sometimes said "Two Moviemigo extensions are on",
  hid "Go to the film" and asked the person to remove one. A page of ours that was loading while the extension went in got the bridge twice
  (the manifest's and the install step's).
- Done when: a page has one bridge however the install falls; a first install still reaches the open tabs without a reload; two really different
  extensions are still found.
- Tests: `ext-review.mjs` part F (3 answers without the fix, 1 with it), `two-ext.mjs`.
- Done: https://github.com/alperenakturk/screen-with-me/pull/1095.

### Privacy leftovers from the 22 Dec check (lane A + ops)
- Severity: low
- Why: `security-review-legal-2.md` §7 "Still open: developer":
  - `breach-plan.md` is missing four secrets and the current session process;
  - the feedback issue template and the policy word the e-mail deletion differently;
  - `terms.html` "never published outside the room" leaves out the join screen;
  - a room wipe does not reach its game tables.
- Done when:
  - the four texts are aligned (both languages, a dated change line where the policy or terms change);
  - optionally, the wipe is passed on to the table objects.
- Tests: the help harness (both languages); e2e `room-wipe.mjs` if the wipe reaches tables.
- Done: https://github.com/alperenakturk/screen-with-me/pull/1097. Found on the way: the feedback form itself still promised "within 90 days". The optional wipe of game tables is left out: they
  expire on their own and the policy says so.

### EC2. "Video ended" never opens over another dialog (owner, 24 Dec 2026; 🔨 Developer lane A)
- Why: found behind a red "Sound effects" check on main: a video that ended while someone was in Settings opened its card on top of Settings, took
  the focus to "▶ Start next" (the next key press started a video) and hid what they were doing.
- Done when: the card waits until the other dialog is closed (computer, tablet, phone), comes then with its focus as before, and never comes if the
  next video started meanwhile. Test Lab `endcard.show` says `waiting`.
- Tests: harness `end-card` (new checks, red on the code before it), `qa6`.
- Owner's pick: yes (24 Dec, "fix them now").
- Done: https://github.com/alperenakturk/screen-with-me/pull/1101.

### CI17. The checks that failed now and then (owner, 24 Dec 2026; 🔨 Developer)
- Why: 16 test jobs failed since 21 Dec on code that was fine. Each failure's log was read, and the suspects ran in a loop on GitHub's own machines.
- Found and fixed at the cause:
  - `sound`, `phone-sideways`: the 12-second Sync test ended meanwhile and its card covered the page; phone-sideways also pressed it before the
    friend was connected (the card below).
  - `pwa` "pausing lets the screen sleep again" (6 of some 160 tries): the test paused before the video itself had begun (its `pause()` at 994 ms, the
    room's `play()` at 995 ms), so nothing was paused. It waits until the video plays.
  - `sea` "Turn turns a picked ship": 1 random fleet in 2,700 has no ship that can turn; the test shuffles then.
  - `side-games-polish`: pressed the games hall's buttons before that lazy chunk was in, so no game opened.
  - Test Lab sweep, "covered: … fr-backdrop": the rating questions came after `rate.fill` and its Undo on a slow connection and stayed over the room;
    the lab's `film.rate` now waits for them.
- Already fixed before this card: `offline-reload` and the busy Snack Bar (CI16), two date-dependent harnesses (#1067), the extension's "Go to the
  film" (EXT-FIX3).
- Not found: ROOM2 hung once until the job's time ran out (no hang in 435 more runs) and the card below about `classics-switch` (no failure in
  35 full runs; Glowbeam never opens a fresh board, so the card's guess does not hold). A test that hangs now ends after 6 silent minutes and names its last
  line (`scripts/harness/quiet-limit.cjs`), and `classics-switch` prints what the table said.
- Tests: `quiet-limit.test.cjs`, `ci-workflow.test.mjs`; every changed harness at normal and at slowed speed.
- Done: https://github.com/alperenakturk/screen-with-me/pull/1101.

### Test: phone-sideways checks its own wait for the video (CI, 22 Dec 2026; lane A)
- Severity: test flake (first seen in PR #1065, CI run 50937801147, iPhone 13 EN: "sideways with a video: no note",
  the lab hook said `watching: false`; not in the 60 runs before it)
- Why: `scripts/harness/phone-sideways/run.cjs` part (2) waits for `.room.has-item` with `until` but ignores the
  result, so a slow video start (or a dialog, or a player error) fails later checks with no hint of which.
- Done when: the wait is a check of its own (`the friend's test video reaches Alex's room`) with a longer limit, and
  a `watching: false` failure prints which of `watching()`'s conditions failed (no item, another tab, player error,
  a game, a dialog); the harness passes 10 times in a row locally.
- Done: https://github.com/alperenakturk/screen-with-me/pull/1101 (CI17).

### Test: classics-switch waits for a board before Glowbeam moves (CI, 22 Dec 2026; Game Studio)
- Severity: test flake (PR #1066, e2e: "backgammon on the table" after "backgammon → xox"; the switch itself is
  unrelated to that PR)
- Why: `scripts/e2e/classics-switch.mjs` `onBoard()` asks for a fresh board that has not started, but Glowbeam may
  start it (its own first move or roll) before the check looks.
- Done when: `onBoard()` accepts a fresh game Glowbeam has opened (no winner, at most Glowbeam's first move), or
  the bot waits for the person's first move after a switch if that is the intended rule (Game Studio decides); the
  file passes 10 times in a row locally.
- Closed by CI17: https://github.com/alperenakturk/screen-with-me/pull/1101 (its guess was wrong; the test prints the evidence if it ever fails again).

### SYNC4. Our play button counts while YouTube still loads (found 25 Dec 2026; 🔨 Developer lane A; owner's go pending)
- Why: in a paused room a press on our play button, K or Space can be lost on YouTube. `togglePlay` (`ui/fullscreen.ts`) only tells the player;
  while YouTube loads (BUFFERING) it says "not paused" but sends no play event yet, and the engine's next `tick` (every 500 ms) finds a player
  that plays in a paused room and pauses it again. The slower the line, the surer the loss. YouTube's own button is not affected.
- Measured (stand-in player, local): 80 ms of loading: 3 of 24 presses lost; 300 ms: 3 of 6; 700 ms: every one. It also made the `party` harness
  fail once in CI (#1111). Not tried with the real YouTube yet.
- Do: the press goes through the engine, as the arrow keys do (`requestSeek`): a `requestPlay` that commands the player and tells the room at once.
- Done when: a press starts the room at any loading time, one press = one message, host mode still refuses a guest, a refused start (autoplay) still
  shows "Start watching".
- Tests: scenarios in `sync-engine.test.ts` (first red), the `party` harness with `bufferMs: 700`, a press on the real YouTube on a slowed line.
- Owner's go: 26 Dec 2026.
- Done: https://github.com/alperenakturk/screen-with-me/pull/1117. The room hears a press when the video really starts, as with YouTube's own button, not at once: told at once, a slow
  line would have made the person who pressed skip the seconds it took to load. A video that has not started after 15 s is given up.

### SYNC5. Somebody joining a paused room must not start the video (found 26 Dec 2026; 🔨 Developer lane A; owner's go pending)
- Why: with the real YouTube, a person who opens a paused room sometimes starts the video for everybody, without pressing anything. Seen in all
  three logged joins and in several more, on an untouched line and with loading slowed by 0.7 and 1.5 s; the code before SYNC4 does it too.
- Cause, as far as the log shows: the engine seeks the new player to the room's place; YouTube starts a video that has never played when it is
  told to seek; its "playing" comes 1.3 to 2 s later, after the engine's one second for its own commands, and is taken for a person's press.
- Do: a play that nobody pressed, from a player that has only been put in place, is ours: pause it again, tell nobody. SYNC3's `pressed` and SYNC4's
  `requestPlay` already tell a person's press apart.
- Done when: twenty joins into a paused room, real YouTube and the stand-in with slow loading, never start it; a press on YouTube's own button right
  after joining still does.
- Tests: scenarios in `sync-engine.test.ts` (first red), two browsers with `fake-youtube.cjs` `{ bufferMs: 1500, aheadS: 20 }`, two with the real YouTube.
- Owner's go: 27 Dec 2026.
- Done: https://github.com/alperenakturk/screen-with-me/pull/1118. The cause is in YouTube's own documents: `seekTo` on a video that has never played starts it. So instead of telling our own play
  from a person's afterwards, a video that has never played is no longer told to jump in a paused room: it is cued at the place (`PlayerAdapter.place`), as
  the phone app does. Everything that plays now was pressed by somebody. Left: a press in the first 0.15 s after YouTube's player is ready is lost (it was 0.8 s).

### HOST2. Host mode covers the next video (owner, 25 Dec 2026; 🔨 Developer lane A)
- Do: with "Only the host controls playback" on, "next" is the host's, like play, pause, seek and "previous". A video that ends moves the room on
  whoever's player says so first. The Shorts bar tells a guest why; "▶ Play next" (auto next off) comes up on the host's screen only.
- Done when: it works as above on the site and with a film in the extension (no new extension version needed); the phone app's buttons follow once
  #1111 and its Shorts are in main.
- Tests: e2e `modes`, `embed.test.ts`, harness `shorts-slide` (host mode) and `qa6` (2). Test Lab: `shorts.slide`, `endcard.show` (unchanged).
- Done: https://github.com/alperenakturk/screen-with-me/pull/1113; the app's "Next" with https://github.com/alperenakturk/screen-with-me/pull/1115.

### PARTY1. Party lights for the room (owner, 25 Dec 2026; 🔨 Developer lane A)
- Why: the owner asked for new "modes" with a night-party feel, stylish and sweet, never cluttered.
- Do: anybody switches the room's party lights on or off (`RoomSettings.party`, message `party`); everybody sees soft coloured light drift behind
  the room's panels, never over a video, a face or a text. Switch: ⋯ More on a computer and tablet, the 😀 sheet on a phone; Settings → My
  screen "Party lights" switches them off for me only.
- Done when: it works as above, calm (no flashing, still with reduced motion), off again when everybody has left; Test Lab `party.lights`.
- Tests: `protocol.test.ts`, e2e `modes` + `idle`, harness `party`, contrast page `party` (all themes).
- Owner's pick: none needed. The phone app draws the same field in its own card.
- Done: https://github.com/alperenakturk/screen-with-me/pull/1110; in the app with https://github.com/alperenakturk/screen-with-me/pull/1111.

### APP5. Ideas and a page of choices for the phone app (owner, 24 Dec 2026; 🔎 Research + 🎨 Design)
- Why: the owner asked for ideas out of the study of other products, the sensible ones judged, and working demos "from sound to
  design to features" that ask him questions, on one page he picks from.
- Do: judged ideas in `research/mobile-app/app-ideas.md`; the page in `design/mobile-app/choices/` (its `README.md`), published as a
  private Artifact; the open questions of the app and games sessions on the same page.
- Done when: the page works on a phone and a computer, his answers are read from it and written into `STATUS.md` and
  `mobile-app.md` §9; each chosen idea has a card. Nothing is built from an unanswered question. No Test Lab hook (no product code).
- State (24 Dec 2026): the page is ready (29 questions, #1082, #1084, #1086); it waits for his answers.
- Done (27 Dec 2026): all 29 answered; written into `design/mobile-app.md` §9 and `STATUS.md`; cards APP11 to APP23.

### APP11. The light: a real torch that waits (🔨 Developer + 🎨 Design)
- What: the soft light of `light-torch` in the seats, the row of small faces and the strip under a Short; three seconds on whoever writes or reacts (`light-words`; a voice wins, later); when nobody does anything it waits
  as a thin line under the film (`silence-wait`) and comes down from there.
- Done when: it looks the same in all four places of the faces, it never dims a face or a name below 4.5:1, it does not keep a phone drawing while nothing happens.
- Done: [#1120](https://github.com/alperenakturk/screen-with-me/pull/1120) (27 Dec 2026). `architecture/mobile.md` "The light". Tried on an emulator: seats, the row, the column beside a Short, the strip, a small phone, a tablet both ways, letters at 150 %, "Reduce motion"; a fresh reviewer's five points on the pictures answered (one beam on the strip, softer cone, light on the seat's back, the emoji on its own face, a thinner line). A quiet room draws no frames. Not seen on a real phone yet.

### APP12. Chat like subtitles, and a colour for everybody (🔨 Developer + 🎨 Design)
- What: the last words large, older ones smaller (`chat-subtitles`); touching the field turns it into the list there is today, so does scrolling back. Every person has a colour of their own for the name, the same on every phone in the
  room; gold stays for talking and the main button.
- Done when: long words, Turkish and letters at 200 % keep two lines on the smallest phone; every colour has 4.5:1; nobody's colour changes when somebody leaves.
- Done: [#1120](https://github.com/alperenakturk/screen-with-me/pull/1120) (27 Dec 2026). `architecture/mobile.md` "The chat looks like a film's subtitles", "Everybody's name has a colour". Tried on an emulator: large phone, 360 × 640, letters at 130 % and 200 %, party lights, a very long Turkish word, emoji alone, holding a line, a reaction, pull, tap, back, typing. A fresh reviewer's points: the closing arrow got its words, a small arrow stays where the button has no room, an emoji alone shows its sender in the list; kept as they are: the newest line on top (he picked it so), the waiting light while typing. Not tried on a real phone.

### APP13. Icon, first screen, invitation (🎨 Design + 🔨 Developer)
- What: Stub's face as the app's icon (`icon-stub`; also the Android one-colour icon and the opening picture); "Ayrı ekranlar, aynı an." in Turkish; an invitation is torn from the side (`tear-swipe`, a button does the same); the
  first screen's light turns to the room one points at or taps (`torch`; ordinary buttons for screen readers, a list from the fifth room on).
- Done when: the icon is read at 48 points beside others, the ticket can be torn with one thumb and without a swipe.
- Done: [#1121](https://github.com/alperenakturk/screen-with-me/pull/1121) (27 Dec 2026). `architecture/mobile.md` "The first screen, the invitation, the icon". Tried on an emulator: none, one, two, four and five rooms, a long name, letters at 130 % and 200 %, 360 × 640, lying, a tablet, both languages, without the server, a shared video, "Reduce motion"; the ticket torn from both sides, let go half way, by the button, and back from the name page. A fresh reviewer's twelve points: the faces no longer touch the lamp on a lying phone, the gold button says "Go to this room", rooms come before the tickets on a small phone, no strip of a next row, a smiling Stub on the ticket; kept: the dark button inside the light where it does not turn, the lying phone's and the tablet's order. The hint that the light can be turned is its swing when the app opens. Not tried on a real phone.

### APP15. A roll of tickets between two Shorts (🔨 Developer + 🎨 Design)
- What: between the Short that goes and the one that comes a perforated strip says who moved on (`short-roll`). Nothing lies over a player.
- Done when: twenty in a row by three people stay in step as in APP7 and the new one starts no later than today.
- Done: [#1123](https://github.com/alperenakturk/screen-with-me/pull/1123) (28 Dec 2026). `architecture/mobile.md` "Shorts". Measured on an emulator with real Shorts, two friends and the phone in turn: about 100 moves, each moved the room by exactly one. With the long and the short slide in turn (61 moves) the video ran 1.51 s and 1.59 s after the move in the middle, and was more than a second off the room for a moment in 9 of 31 and 13 of 30: the roll delays nothing (the emulator itself draws slowly). Looked at on phones of three sizes, lying, on a tablet, with the chat open, letters at 130 %, both languages, a long name, an ended Short, a film next, only the host moving, "remove animations". Repaired on the way: after my own move from a Short to a film the film slid in backwards. A fresh reviewer's twelve points: "Up next" and "Only the host moves on here" stand where the strip was empty, the words under the video change together with the strip, the dotted line begins and ends at the same distance everywhere; the solid notches and the night colour are the owner's pick (`short-roll`) and stay; the resting lamp, blurry pictures and cut names in the row under the video are older.

### APP14. The video stays above a board (🎮 Game Studio)
- What: on a phone the video stays above chess, backgammon, draughts, reversi, Four in a Row, tic-tac-toe and Sea Battle where it fits (`table-layout.ts` knows when); one button at the table gives the board the whole screen and brings the
  video back, and the phone remembers it. His note says "full screen if the UI allows": taken as the board's.
- Done when: every board keeps the least square of `mobile-app-games.md` §3 with the video above it, else the video rests; the button is found without the menu.
- Done: [#1122](https://github.com/alperenakturk/screen-with-me/pull/1122) (28 Dec 2026). `architecture/mobile.md` "The table games", `design/mobile-app-games.md` §3 and §5. Tried on an emulator: all six boards and Sea Battle at 360 × 800 and 411 × 914, 360 × 640 (chess rests, tic-tac-toe keeps the video), lying, a tablet both ways, letters at 130 % and 200 %, both languages; a whole chess game against a second person up to the ticket, a Short, a room without a video, the video running on at the room's second, the choice after a restart. A fresh reviewer's eleven points: the chat of a lying tablet no longer covers the names (the game moves over), "Computer" is back on the narrow plates; the dot on the speech bubble was there already; labels for the backgammon tray and the reversi counts, "Reply" / "Yaz" and the hint after a roll are older than this card and stay.

### APP16. 3-2-1 for the whole room (🔨 Developer; server, app, site)
- What: one countdown of the server that everybody sees at the same moment. (1) `starts`: a video chosen while a friend is still on the way stands ready and starts with 3-2-1 when they are in and loaded; the invitation says so before the tap that
  joins; "Start now" is always there. (2) "One minute": a pause with a reason (tea, door), "I'm back" counts 3-2-1.
- Done when: two phones and a browser start within 0.3 s of each other; somebody who never comes blocks nobody; the site shows the countdown too.
- Open: is waiting a switch of the room or a choice per video? Tried first as "while I am alone in the room and have just sent an invitation".
- Decided while building (28 Dec 2026): the server already counts 3-2-1 for a video that starts with two people (`countdown` in `room.ts`: `updatedAt` lies ahead); the app never showed it.
  - `PlaybackState.hold?: { why: 'friend' | 'tea' | 'door' | 'minute'; by: string }` on a paused state (like `idle`); any play, load or new item drops it.
  - `{ t: 'expect' }`: I have just sent an invitation. The room keeps only the time (30 min, gone when somebody joins or on "Start now"); while it lasts and I am alone, a video that starts from its beginning stands
    paused with `hold: friend`. The room's preview says so to whoever opens the link.
  - A second person joins: the room plays with `updatedAt` up to 8 s ahead (loading), and as soon as everybody's player is `primed` 3 s ahead. Numbers are shown only for the last 3 s. Whoever never loads blocks nobody.
  - `{ t: 'hold', why }` pauses with a reason, `{ t: 'go' }` starts from the same second with 3-2-1 (alone, or with the countdown switched off: at once). Both need the right to steer the room.
  - App: the number stands under the video, never on it, with a light tap of the phone; after my own pause the line under the video offers tea / door / one minute, then "I'm back". Site: the same line and the numbers.
- Done: [#1124](https://github.com/alperenakturk/screen-with-me/pull/1124). `architecture/mobile.md`, `reference.md`. Two test phones and a browser on a local server. Tried on an emulator only (28 Dec 2026).

### APP17. Both say yes (🔨 Developer; server, app; needs APP16)
- What: the same cards on everybody's phone, yes or no in secret; the first card all say yes to starts with 3-2-1 (`two-yes`). A page of "Add", no new button.
- Done when: nobody can see another's no, also not in what the server sends; pictures and titles from YouTube unaltered, no player under a card; one person leaving does not stop it.
- Done: [#1128](https://github.com/alperenakturk/screen-with-me/pull/1128). `reference.md` "Pick together", `mobile.md`. The website cannot take part yet (Proposed: APP31). Tried on an emulator only (28 Dec 2026).

### APP18. Who is behind, who is new, small helps (🔨 Developer; app, a little server)
- What: a phone that is behind for more than two seconds: its face steps back, the reason under it (`in-step`: loading, ad, phone locked); "first time here" beside a phone a saved room has never seen (`really-sam`); "Sam jumped to 12:40 · Undo"
  for a few seconds; "Alex picked this" with the title in large letters when a video starts; a link is checked before it is added; "Something is wrong" in "About this room" checks sound, video, sync and connection in turn.
- Done when: a face does not step back and forth more than once in five seconds; "first time here" says nothing about who somebody is; an undone jump moves everybody once. New data kept by the room → privacy page.
- Done: [#1129](https://github.com/alperenakturk/screen-with-me/pull/1129). App, server and site ("First time here"; privacy page). Tried on an emulator only (28 Dec 2026).

### APP19. House lights (🔨 Developer + 🎨 Design)
- What: a real pause lights the room and enlarges the faces, play darkens it again (`house-lights`). Never for loading, an ad or the server waiting for somebody.
- Done when: ten pauses in a minute do not flicker; with party lights on only the faces grow. The microphone part is in APP22.
- Done: [#1128](https://github.com/alperenakturk/screen-with-me/pull/1128). The microphone part is in APP22. Tried on an emulator only (28 Dec 2026).

### APP20. Hold a hand (🔨 Developer; server, app)
- What: in a room of exactly two: hold the friend's face, their phone hums; both hold, both beat together (`hold-hand`). Ends with the finger, a switch of its own in the settings, never from somebody blocked.
- Done when: both beats start within 0.1 s; a third person ends it; without vibration (iPhone with a camera on, a tablet) the light shows it.
- Done: [#1129](https://github.com/alperenakturk/screen-with-me/pull/1129). `mobile.md` "Hold a hand", e2e `touch.mjs`. Beats at most 0.07 s off their time on an emulator with a scripted friend; no real vibration felt yet; the website does not show it. Tried on an emulator only (28 Dec 2026).

### APP24. The chat like on the site (🔨 Developer; app)
- What: delete my own message, as the host anybody's (`chat-delete`); links can be opened after a question "leave the app?" (`links.ts`); see the pictures friends send (`chat-image`; sending needs moderation, later); @name with suggestions
  and a highlight (`chat-extras.ts`); a few words on a pin (`pin.note`); "Resumed at 41:10" (`state.resumed`); "Sam added / removed / moved" in the chat (`queue.change`).
- Done when: a deleted line is gone for everybody at once and stays gone after coming back; no address opens without the question; a picture never covers the video.
- Done: [#1127](https://github.com/alperenakturk/screen-with-me/pull/1127). Tried on an emulator only (28 Dec 2026).

### APP25. Adding and the queue (🔨 Developer; app)
- What: a YouTube playlist puts up to 50 videos into the queue (`/api/youtube/playlist`; today the answer is wrong: "open this one on the website"); several links at once; the queue's order by hand (`move`), also without dragging.
- Done when: a full queue takes what fits and says so; two people who move at once end with the same order.
- Done: [#1129](https://github.com/alperenakturk/screen-with-me/pull/1129). Tried on an emulator only (28 Dec 2026).

### APP26. The Shorts feed's sources (🔨 Developer; app)
- What: hold the feed without ending it (`feed.paused`); own words, a channel, "more like this", country and order as on the site; long videos without end (`kind: 'videos'`).
- Done when: the search quota is spent as sparingly as on the site; an old page in the same room goes on working.
- Done: [#1129](https://github.com/alperenakturk/screen-with-me/pull/1129). Tried on an emulator only (28 Dec 2026).

### APP27. The room's rules and the player (🔨 Developer; app)
- What: next by itself, wait for slow friends, 3-2-1 on or off, loop a Short, emojis off or slower, feed only for the host (`settings`, rights from `settings-access.ts`), in groups with a sentence each; speed for YouTube (`rate`); the screen stays on while
  a video plays (`wake-lock.ts`; first measure whether YouTube's page does it by itself). This replaces spec §4 "apply but are not changed here" (owner, 28 Dec: as many features as possible).
- Done when: a guest sees what counts but can change only what the site lets them; a phone never dims in the middle of a film and dims again after a pause.
- Done: [#1129](https://github.com/alperenakturk/screen-with-me/pull/1129). Tried on an emulator only (28 Dec 2026).

### APP28. Name, purpose, privacy and help right everywhere (🛡️ Security + 🔨 Developer; app, site)
- What: (1) under search results: from YouTube, with its logo and terms, as the site has it (`docs/youtube-audit/self-check.md` rules 1 and 9); (2) `privacy.html` and `terms.html` say what the app does: it is covered at all, rooms it opens are saved,
  the tickets and the room list on the phone, one id per room from a key in the phone's key store, "away" is seen by others, the clipboard only on "Paste", what a message to us carries, how to delete all of it; the app's agreement line names 13+;
  (3) app texts that disagree with it ("only your rooms see it", "even when everyone leaves"); (4) help and the licences of third parties reachable from the settings; (5) one screen that says in three pictures what Moviemigo is for.
- Done when: every sentence of the privacy page about the app is checked against its code; both languages match (help harness); a dated "Changes" line stands in both.
- Done: [#1125](https://github.com/alperenakturk/screen-with-me/pull/1125). The new sentences about the app wait for the lawyer like the rest of the page. Tried on an emulator only (28 Dec 2026).

### APP29. A phone lying down (🔨 Developer; app)
- What: step 6 of the app, drawn and approved long ago (`design/mobile-app/phone-10-sideways.png`, `design/mobile-app.md` "Lying down"), never built: a lying phone shows the video and nothing else, so nobody sees who is here, who paused, the 3-2-1 or
  that the line is lost. Beside the video: the faces and the button for the chat; a notice (paused, lost, waiting, 3-2-1) with its one button in the same column; the chat opens as a panel, the video gives way down to its smallest size, and the way
  out, the queue and the invitation stand under it. Writing needs the phone upright, reactions do not.
- Done when: nothing touches the video at any window size (tests of the layout); every notice of the upright room can be read and answered; a Short keeps its place; large letters and Turkish fit.
- Done: [#1125](https://github.com/alperenakturk/screen-with-me/pull/1125). Tried on an emulator only (28 Dec 2026).

### APP30. What Android gives (🔨 Developer; app)
- What: from `research/mobile-app/platforms.md` part B, each its own small change: (1) the phone's own "back" picture (predictive back) in a room, a sheet and a game; (2) the ticket shared as a picture; (3) a code to scan on the invitation (QR), for
  a friend in the same room; (4) hold the app's icon: "New room" and the last rooms; a link shared to a room directly (Direct Share); (5) a reminder of the phone itself at film time, asked for with one tap, off by default; (6) a small window on the home screen
  with the next film time. iPhone keeps what it has (same page, part A and C) until there is a Mac or a paid account.
- Done when: no new permission is asked before the tap that needs it; the merged manifest is read after each new library; room names leave the app only where the owner of the phone sees them, never an invitation key.
- Done: [#1129](https://github.com/alperenakturk/screen-with-me/pull/1129). `mobile.md` "Outside the app". The code to scan was there already; predictive back stays off (the framework holds the back button, reason in `mobile.md`). Tried on an emulator only (28 Dec 2026).

### APP32. The picture of a pasted link, whole (🔨 Developer; app)
- What: on the half-height "Add" page the large picture of a pasted link was cut by the page's lower edge.
- Done: 28 Dec 2026, in the pull request that brought this line. The picture takes the room there is (`linkPicture`). Tried on an emulator only.

### APP33. Large letters on the first screen and in the settings, and the settings in groups (🔨 Developer; app)
- What: the settings stood in groups without names (owner, 28 Dec: "sort into groups what can be sorted"); with the phone's largest letters the end of "Nobody is there now" stood in cream on the light and could not be read; what scrolls in the settings went through the phone's clock.
- Done: 28 Dec 2026, in the pull request that brought this line (`lineBelow` in `ui/fan.ts`, `ui/plain.tsx`). Tried on an emulator only (360 x 640, letters twice as large, English).

### APP31. The website takes part in "Pick together" and shows a held hand (🔨 Developer; site)
- What (as it stood under Proposed, 28 Dec 2026): today a browser in the room sees neither. A pick counts only those who take part and needs two of them: people on the website hold nobody up, but one app and one browser cannot pick together.
- Owner's go: 28 Dec 2026 ("yes, add it to the site").
- Done: 28 Dec 2026, in the pull request that brought this line. The site can start a pick, too, and hold a hand by pressing a face. `reference.md` "Pick together" and "Hold a hand"; harness `scripts/harness/pick-together` (CI `site`), Test Lab `both.*`, `hand.*`, `friends.pick`, `friends.hand`.
  Found on the way and repaired: a round that had found nothing opened again when one of the people left it. Tried with the app (emulator) and a fresh browser in one local room, both ways round; no real phone.

### APP34. The chat of the upright room: only messages, the older ones above (owner, 28 Dec 2026; 🔨 Developer, main session)
- Why: the owner likes the app, but the upright room mixes "Sam came" and "X opened this" with the messages, and a new message pushes the others the wrong way for him.
- What: the upright room shows only what people wrote, the older above, the newest below it and large; who came, what was added, what was opened stands in "All messages". Look at the room with six people on a phone and repair what is bad.
- Done when: seen on the emulator on a small phone and a normal one, with one, two and many messages and with six people; both languages.
- Tests: `room/titles.test.ts`, `room/chat-lines.test.ts`; pictures from the emulator (instead of a Test Lab hook).
- Owner's pick: his own words, nothing open.
- Done: 28 Dec 2026, in the pull request that brought this line (`lastWords` in `room/chat-lines.ts`, `room/titles.tsx`). Six people and more: five seats of the usual size, from the sixth on the faces stand closer. Tried on an emulator only.

### APP35. Shorts: "Add" in the place of "Next", and tags (owner, 28 Dec 2026; 🔨 Developer, main session)
- Why: a swipe already goes on, so the button for it only takes room; and a row of Shorts could only be started by one of six topics (own words were hidden on a second page).
- What: the strip under a Short has "Add"; a screen reader keeps "next" and "back" as actions. In "Add", under the topics, a row of tags; one tap keeps Shorts of that tag coming. After a search for Shorts, "Keep these coming". No server change.
- Done when: both ways start a row on the emulator, and a tag costs at most one search of the day for everybody (the site's day cache).
- Tests: unit tests of the tags and of what is asked for; emulator with the search stand-in.
- Owner's pick: his own words, nothing open.
- Done: 28 Dec 2026, in the pull request that brought this line (`tagFlow`, `sheets/find.tsx`, `room/shorts/tools.tsx`). Tried on an emulator with a stand-in for the search.

### APP36. YouTube beside the room (owner, 28 Dec 2026: "why can't we do what that other app does?"; 🔨 Developer, main session)
- Why: another app lets people walk through YouTube itself and start watching together from there; ours asked for a search or a link.
- What: "Look on YouTube" in "Add" opens YouTube's own site in a tab of the phone's browser over our app, with a button of ours in the browser's bar: it takes the address of the video that is open there into the room's "Add" page.
  Never a web view of our own with YouTube's site, never a script in it (YouTube's and Google Play's rules: `research/mobile-app/outside-films.md`, `google-play.md`). Android; an iPhone has no such button.
- Done when: tried on the emulator with Chrome: open, choose, our button, the video stands in "Add"; without a browser that can do it the way by "Share" is said.
- Tests: unit tests of what is taken from an address; emulator.
- Done: 28 Dec 2026, in the pull request that brought this line (`Browse.kt`, `youtubePage`). Tried on an emulator with Chrome: search on YouTube's own site, open a video, our button, the video stands in "Add"; on a page without a video our button says so. Not tried: another browser than Chrome.

### SNACK-DAY. Snack Bar on a small phone on some days, and the receipt check (date sweep, 25 Dec 2026; 🎮 Game Studio, low)
- Why: the nightly sweep (its pages on 1 Feb 2027) found two things. (1) On a 360 × 640 phone with a busy counter the game is 635 px tall in
  584 px, so the foot row and the cinema line are cut off, in English and Turkish; one stand's row is 85 px instead of 72, most likely the
  day's "⭐ ×2 today" line. (2) `snack-bar/run.cjs`: "the film's receipt waits" finds no receipt on that day; not known whether the check's
  dates or the game are at fault. (3) The sweep of 26 Dec (run 51923853910): the receipt again, and on an iPhone in Turkish with a busy counter four
  controls are 42 px instead of 44 (`.htp-open`, `.sb-mode`, `.sb-upgrades-open`, `.sb-price`).
- Do: keep the row's height with the day's line (or count it when the rows are chosen); find out about the receipt first.
- Done when: both pass with `SWM_TEST_DATE=2027-02-01` and today; Test Lab `games.phoneSweep` passes on that day.
- Tests: the phone sweep harness of `games-more` (`small/*/snackBusy`) and `snack-bar`, each with that date.
- Done: 28 Dec 2026, in the pull request that brought this line. (1) and (3) were the game: `fitRows` counted the stands with the first one's height, see "Card SNACK-DAY" in `architecture/reference.md`.
  (2) was the check: it wrote the film's end with its own clock, days before the page's. The same sweep of 28 Dec also failed `room-idle` ("the friend sees 3-2-1"): a fault of the site and the app on a device
  whose clock is ahead, repaired there too.

### APP40. Five small things the website has (owner, 28 Dec 2026, evening: "you can do these too, start"; 🔨 Developer, main session)
- What: (1) "Scroll Shorts together" from the first page, one tap; (2) what is on right now in each saved room on the first page; (3) the time on chat messages; (4) hiding flying emojis only for me; (5) a button that opens a video the app cannot play in the phone's browser.
- Done when: each works on the emulator with the website beside it, in both languages, with large letters and with TalkBack's names. Tests: unit tests per rule, the room test.
- Built 28 Dec 2026 ([#1134](https://github.com/alperenakturk/screen-with-me/pull/1134), in main since 29 Dec 2026): all five.

### APP41. Voice and cameras, the rest of it (owner, 28 Dec 2026, same words; 🔨 Developer; after APP40)
- What: the film gets quieter while somebody talks (a setting, as on the website); a friend's camera larger, or hidden for me; push to talk. Done when: tried on the emulator with website friends; how much quieter is judged on a real phone.
- Built 28 Dec 2026 ([#1136](https://github.com/alperenakturk/screen-with-me/pull/1136), in main since 29 Dec 2026): all three. Left: the owner's ear.

### APP42. A shared screen in the app (owner, 28 Dec 2026, same words; 🔨 Developer; after APP41)
- What: first watching a friend's shared screen, then sharing the phone's own (Android asks each time; the note says it runs). Privacy page in both languages. Done when: website and app see each other's screen on the emulator.
- Built 28 Dec 2026 ([#1137](https://github.com/alperenakturk/screen-with-me/pull/1137), in main since 29 Dec 2026): both ways, tried with a drawn picture, never a real screen.

### APP43. Sending a picture into the chat (owner, 28 Dec 2026, same words; 🔨 Developer; after APP42)
- What: the phone's own picture chooser (no permission for all photos), made small on the phone as on the website, the place in it removed; the website's rules about who may send. Done when: a picture from the app shows on the website and the other way round.
- Built 28 Dec 2026 ([#1138](https://github.com/alperenakturk/screen-with-me/pull/1138), in main since 29 Dec 2026).

### APP44. Videos beyond YouTube (owner, 28 Dec 2026, same words; 🔨 Developer; after APP43)
- What: the website's own list of services, each only with its official player; first a look at each one's rules inside an app. Done when: every one that is allowed plays in step with the website; the rest keep APP40's button.
- Built 28 Dec 2026 ([#1140](https://github.com/alperenakturk/screen-with-me/pull/1140), in main since 29 Dec 2026): Vimeo and video files. Twitch, Kick, SoundCloud and TikTok keep the button; why is in `architecture/mobile.md` "Vimeo and video files".

### APP45. The evening's recap and the group photo (owner, 28 Dec 2026, same words; 🎨 Design + 🔨 Developer; after APP23)
- What: next to the ticket: what was watched, who was there, the loudest moments; the group photo only from cameras whose people said yes, as on the website. Done when: it says the same as the website's recap of the same evening.
- Built 29 Dec 2026 ([#1141](https://github.com/alperenakturk/screen-with-me/pull/1141), in main since 29 Dec 2026): the show in the video's place, the group photo (Premiere; share, save), the page in "About this room", the back of the ticket. How: `architecture/mobile.md` "The evening's recap".

### APP46. Themes and letters (owner, 28 Dec 2026, same words; 🎨 Design + 🔨 Developer; after APP45)
- What: the website's ten looks and its letters in the app's own drawing; the room's theme and mine as on the website. Done when: every screen is readable in every look (4.5 : 1, checked by a test).
- Built 29 Dec 2026 ([#1142](https://github.com/alperenakturk/screen-with-me/pull/1142), in main since 29 Dec 2026): the ten themes beside the app's own look ("Default"), six fonts and the phone's own, chosen in Settings → Look, on at once. A theme belongs to one phone only, as on the website, where it belongs to one browser. Tickets, the mascot and the boards keep their colours in every look.

### CHAT-KEEP. The website never loses or misdirects a chat message (found 1 Jan 2027; lane A, a real fault, first)
- Why: seen on the live site: (1) a message sent while the line to the room is down disappears, the box is empty and nothing says so (`ui/chat.ts` empties the box without looking at what `send` answers); the same when it was sent too fast; (2) somebody writes a private message, the friend leaves: the words are gone and the same box writes to everybody, so the next try is read by the whole room.
- Do: as in the app: the words stay (or come back) until the room has them; the private box stays private and cannot send until the person presses ✕, which does not carry the words into the public box.
- Done when: a harness cuts the line, sends too fast and lets the friend leave; no word is lost or public; Test Lab `chat` scenarios.
- Built 1 Jan 2027 (owner: "do them all in order"; branch `claude/chat-keeps-words`): reference "Words that did not go out".

### VIMEO-NOTE. A protected Vimeo video says it cannot be played, and plays (found 28 Dec 2026 while building APP44; lane B, low)
- Why: on the website the notice "This video can't be played here" stands over some Vimeo videos that go on playing. Done when: the notice waits for the player's own error, or goes when time passes.
- Built 1 Jan 2027 (owner: "do them all in order"; branch `claude/video-why`): reference "Why a video does not play".

### STREAM-NOTE. "This file can't be played" stands over a friend's stream (found 29 Dec 2026 while trying the app; lane B, low)
- Why: somebody watches a friend's screen in the frame while the room's own video cannot be played: the notice about the video stands in the middle of the friend's screen. Done when: no notice about the room's video shows while a stream is in the frame, and it is back when the stream is left; a check in the stream harness.
- Built 1 Jan 2027 (owner: "do them all in order"; branch `claude/video-why`): reference "Why a video does not play".

### VIDEO-WHY. The website says why a video does not play, and what to do (found 1 Jan 2027; lane A)
- Why: every fault of a player gives one sentence ("its owner may have turned off playback on other sites"), also when that is not the reason, and without a button. A video that does not start asks for a reload of the page. The app tells "not allowed here", "gone" and "does not start" apart and offers "Try again", "Next" and "Open on YouTube".
- Do: the same three, with the same buttons; a pasted link is asked about before it goes to everybody (`core/link-check.ts` in the app). VIMEO-NOTE and STREAM-NOTE are about the same notice and go with it.
- Done when: a harness per reason; the rule of no own drawing over a playing player holds.
- Built 1 Jan 2027 (owner: "do them all in order"; branch `claude/video-why`): reference "Why a video does not play".

### CLEAR-WIN. Small windows one can read through (found 1 Jan 2027; 🎨 Design + lane A, small)
- Why: in the default look and four more the window of my profile and the "…" window let the page behind shine through the words (`.profile-pop`, `.room-more-pop` on `--surface`, 84 to 86 % opaque). The first tip covers the line that says no microphone was found. The home page's card "No app" stands on a phone under a line that says an app is on its way.
- Done when: both windows are solid in every look; the tip gives way to a fault; the card says something that stays true ("Nothing to install"); first look by a fresh reviewer.
- Built 1 Jan 2027 (owner: "do them all in order"; branch `claude/solid-windows`): 25 floating windows, not only the two; reference "Solid windows".

### APP48. Small things the website does better (found 1 Jan 2027, app and website side by side; 🔨 Developer; recommended)
- "Next" while a normal video plays and others wait in the queue (today only in Shorts, at the end, or through the queue); "Sync everyone to me"; the host's switch "only the host may share a screen" (the app obeys it and cannot set it); "leave the video" only for me, with a way back in;
  a friend whose player failed is not shown as "Video loading"; a line when somebody joins or leaves voice; "Watch again" at the end; the host may close somebody's game table.
- Done when: each works with a website friend in one room on the emulator; unit tests; small phone and tablet; `architecture/mobile.md`.
- Built 1 Jan 2027 (owner: "do them all in order"; branch `claude/app-small-things`).

### VOICE-LISTEN. Listen in voice without a microphone, on the website (found 1 Jan 2027; lane A)
- Why: a computer without a microphone (or with the permission refused) cannot join voice at all, also with "Join with my microphone off" ticked. The app has "Just listen"; the engine both share can do it already (`voice-p2p.ts`, `listen`).
- Done when: "Just listen" in the window before voice, offered by itself when no microphone is found; voice harness with no microphone.
- Built 1 Jan 2027 (owner: "do them all in order"; branch `claude/voice-just-listen`): reference "Voice without a microphone".

### BLOCK2. Blocking and reporting on the website as complete as in the app (found 1 Jan 2027; 🛡️ Security + lane A; before the store)
- Why: the website's block covers chat and emojis, the app's voice too; the app lists the people I blocked and reaches somebody who has just left. Its report has more reasons, offers the e-mail address when sending fails and the block in the same step.
- Done when: both do the same; texts in both languages; help and privacy page checked.
- Built 1 Jan 2027 on `claude/block-everywhere`: the rules moved to `packages/shared` (`blocks.ts`, `report.ts`, `silent.ts`), the website uses them for voice, cameras, streams, the drawing table, the chat and the report window; harness `block-everywhere`.

### FROM-APP. What is nicer in the app, brought to the website (found 1 Jan 2027; lane A)
- "Say why" after my own pause (the site shows a reason already, nobody there can give one); "Undo" after a jump; the video waits for the friend I have just invited ("Start now" is there); the names of who is in my saved rooms. (The ticket after an evening: card TICKET1.)
- Done when: the four work as in the app on a computer and an upright phone, beside a YouTube player and over a film page; harness, Test Lab hook.
- - Built 1 Jan 2027 (owner: "do them all in order"; branch `claude/from-app`): reference "After a pause, a jump and an invitation" and "Who is there"; harness `after-acts`, `film-tab`.

### TICKET1. The ticket after an evening, on the website (split from FROM-APP, 1 Jan 2027; lane A)
- Why: the app leaves a ticket after an evening together (when, with whom, for how long, what was on); the website leaves nothing.
- Done when: the home page shows the newest ticket and the older ones, kept in this browser only, with "Delete"; the same rules as in the app (shared code); privacy page in both languages; harness, Test Lab hook.
- Owner (1 Jan 2027): "do them all in order".
- Built 1 Jan 2027 on `claude/evening-ticket` (PR after #1153): the rules moved from the app to `packages/shared` (`evenings.ts`, `evening-words.ts`, `moments.ts`), `ui/evening.ts` writes, `ui/tickets.ts` shows; the same findings fixed in the app (names on the ticket, an old ticket says its date, one video is not "the longest"); harness `evening-ticket`, Test Lab `evening.now`.

### TALK-WORD. One name for the button of voice (found 1 Jan 2027; 🔨 Developer)
- Why: the app's button said "Talk" ("Konuş"), the website's "Join voice" ("Sese katıl"). Since one can join only to listen, the website's word is the true one.
- Owner's pick, 1 Jan 2027 (the board): "Sese katıl" in both.
- Built 1 Jan 2027 on `claude/app-join-voice`: the words of button and sheet; the letters under the dock's drawings are measured, no longer counted, so the longer word does not make the row small (`ui/fit.ts` `dockLetter`).

### GAMES-TIME. Snack Bar and Window Garden count the time together, not the film (found 28 Dec 2026 while drawing APP23; 🎮 Game Studio)
- Why: on the website both earn only while the room's video plays. YouTube's rules for its player do not want people rewarded for watching, and its people look at the site when we ask for more searches a day (YTQ1). In the app they count the time in a room with friends.
- Do: the same rule on the website: they count while somebody else is in the room, film or not. New texts in both languages, the same speed of growth.
- Done when: a paused room with two people earns, the help texts no longer speak of the film, Test Lab `games` scenarios follow.
- Owner's pick, 1 Jan 2027 (the board): "yes, the time in the room".

**App and website side by side (owner, 1 Jan 2027: "what does the site lack, what does the app lack"; both used on the live site on 1 Jan: the finished app on an emulator, friends on a computer and a phone-sized page).** The website's side is here, the app's in `cards-app.md` (APP48, APP49). Most useful first; each waits for the owner's yes.
- - Built: 1 Jan 2027, branch `claude/games-time` (on top of `claude/app-join-voice`): both games move while somebody else is in the room, film or not; receipt, better seed and lamp by the hour together; the tip jar's +10 % for an hour; Test Lab `games.together` "pretend a friend is here"; texts, pictures, harnesses, e2e and the balance check follow.

### APP47. A first page that does not look made by a machine (owner, 28 Dec 2026, 22:03; 🎨 Design, then 🔨 Developer; next after APP43)
- What: the owner about the first page: a triangle, a light that looks artificial and does not come out of anything, shapes pushed into each other. New drawings first (still pictures, several directions), the owner picks, then it is built. Done when: the owner has picked, the page works from the smallest phone to a tablet, with the largest letters (today "New room" is cut there), with no room, one, several, a shared link and tickets.
- **Owner's pick, 1 Jan 2027 (the board): 1 Auditorium**, out of four (Auditorium, Door, Sign, Projector): a screen between curtains with a picture on it, two rows of seats seen from behind, in the front one the friends who are in the room and a lit seat that says "You"; below it the room's name, who waits, "Take your seat"; then "Your other rooms" as small screens, lit where somebody is in; then the three buttons.
- Built 1 Jan 2027 (branch `claude/app-salon`): the hall, the small screens, all eleven looks, lying phone and tablet; the turning light is gone.

### APP50. The video over the whole screen of a lying phone
- Why: the website has a full screen; a lying phone of the app keeps a column of faces or the chat beside the video.
- Done when: a button (and the way back) gives the video everything a 16:9 picture can take; nothing of ours lies over YouTube's player; the microphone in use, a question of the room and a new message still reach me; kept for the next time; unit tests over many windows; emulator.
- Built 1 Jan 2027 (branch `claude/app-whole-film`): a button beside the film, kept on the phone; the player from edge to edge up to a strip with the way back, microphone, chat button, last words and questions; the phone's own bar goes meanwhile. A tablet keeps its view.

### APP51. A friend's camera over the whole screen
- Why: the website's camera windows grow to the full screen; in the app a camera is at most as large as its place.
- Done when: a tap on the large camera fills the window, the video rests or stays whole beside it as YouTube's rules ask, back by tap, swipe and Android's back; the voice goes on; emulator with a website friend's camera.
- Built 1 Jan 2027: `room/cam-place.tsx`, button on the large picture and on the person's page; back by tap, pull and Android's back; a knock at the door and toasts stand on it.

### APP52. A look at my microphone and camera before joining voice
- Why: the website shows a moving bar and my own picture before I am heard or seen.
- Done when: the sheet before voice shows that my microphone works and how I look, and nothing of it goes to anybody before "Join voice"; no permission is asked for before the tap that needs it; everything is closed when the sheet closes.
- Built 1 Jan 2027: a dressing room mirror whose bulbs light up with my voice (`sheets/tryout.tsx`), from the sheet before the first voice and from the list of people.

### APP53. How loud the room's sounds are
- Why: the app knows only on and off; the website has a slider.
- Done when: three or more steps in the settings with a sound to try, kept on the phone, "off" stays; unit tests.
- Built 1 Jan 2027: off, low, medium, full in the settings; a tap plays the bell that loud.

### APP56. Own emojis, and the colour of the hands
- Why: both are on the website; the app shows a friend's own emojis and cannot make or choose any.
- Done when: making one from a picture of the phone with the website's limits, sending it, removing it; the hands' colour chosen once and used everywhere a hand is sent.
- Built 1 Jan 2027: the tray has three ways (faces, hands, the room's own); an emoji out of a picture, seen on my face first; the skin tone for every hand.

### APP54. A list of songs, or a screenshot of one, into the queue
- Why: the website turns a pasted list (MUS3) and a screenshot (MUS5) into videos of the queue.
- Done when: the same shared rules (one place for both), pasted text and a picture from the phone's picker, each song seen and chosen before it goes in, the room's limit on adding said in words; the picture never leaves the phone; emulator.
- Built: 2 Jan 2027, pull request of `claude/app-song-lists` (one reader for both: the website's, in an unseen page; picture stays on the phone).
