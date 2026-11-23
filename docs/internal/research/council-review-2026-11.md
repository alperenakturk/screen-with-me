# Council review, November 2026: seven critics on Sidelit as it is today

_Research session, 23 Nov 2026, the owner's request via the Planner. Read-only: no code changed. Input: `CLAUDE.md`,
`ROADMAP.md` (Focus + gates), `STATUS.md`, `CARDS.md`, `VIZYON.md`, `OPTIMIZATION.md`, `perf-1.md`, `gate-0.9.98.md`,
`qa-sweep-22nov.md`, `security-review-5.md`, `research/market-and-competitors-2026.md`,
`research/store-and-youtube-audit.md`, `reference.md` headings, the 110 unfolded `changelog/next/` files (the last two
weeks), the GitHub PR and Actions history of 16–23 Nov, and 18 screenshots._

**Screenshots:** the live address is blocked by this session's network policy (proxy 403), so `main` at `dc93a02`
was built and served with `wrangler dev` (same code as live) and `scripts/shots.cjs` took home, join, empty room, room
with a video, games hall, sources picker, invite, Settings (Me, Room) at 1366 × 768 and iPhone 13, English, Night theme.
They are in `.shots/council/` (git-ignored, rebuilt in a minute with
`node scripts/shots.cjs http://localhost:8787 --screens home,join,room,room-video,games-hall,settings-me,settings-room,sources,invite --sizes laptop,phone --out .shots/council`).

**In progress tonight (not judged as finished):** frame slot model, camera redo (CAM4), extension + film page flow
(NX1 / NX2), start speed (VS1), recap fixes, Draw & Guess scoring. Where a critic touches these, it says so.

**Numbers used throughout (measured, 23 Nov):**
- 198 PRs merged 16–23 Nov (96 the week before). Releases went from `v0.9.97.84` (8 Nov) to `v0.9.97.208`: ~124
  releases in 15 days, about 8 a day.
- Of last week's PR titles: ~69 about games, ~67 docs / cards / research / reviews, 18 Shorts / feeds, 18 CI / harness /
  budget, 14 new sources, 13 phone / tablet, 11 voice / camera, **8 about the extension or the film page**.
- CI since 16 Nov: PR "Tests" runs 43 green on the first attempt, 11 green only on the second attempt, 3 red
  (≈ 1 in 4 PR runs needed a rerun or failed). On `main`: 20 green, 4 red, 25 cancelled by the next merge.
- Room page JS budget: 150.8 kB of 151 kB gzipped. It was 145 kB on 21 Nov and was raised three times on 22 Nov
  (145 → 146.5 → 149 → 151), past the "hard stop 147.5 kB" written in `OPTIMIZATION.md` the same day.
- Owner's hand-test list in `STATUS.md`: ~80 open items (A–D + C's ~60 release lines). `changelog/next/`: 110 files,
  226 bullets not yet folded into `CHANGELOG.md` (whose newest block is 3–8 Nov).
- The 0.9.98 gate (`gate-0.9.98.md`) has had every script-checkable item ✅ since 8 Nov; it waits only on the owner's
  hand-test round. 15 days and ~124 releases later it is still open, and the Focus table still calls it "Now".

---

## 1. First-time user / UX designer

**What works.** The home page is good: one promise ("Different screens, same moment"), "Free · no account · no ads",
two clear buttons, a picture that explains sync. The empty room on a laptop is calm and gives two numbered steps. The
phone room is an honest app screen (Room · Search · Games · Me) with two big actions. Nothing is broken on the screens
looked at.

**What a newcomer trips over.**
1. **Too many ways to do the same thing.** Above the video: a search box, ⠿ (sources), 🔍, "Add to queue", "Play now":
   five controls for "put a video on". The top bar has ⋯ and the rail has another ⋯. Mic and camera are on the rail
   *and* under "Join voice" in the Together card (and on the phone in the bottom bar). Settings has 7 categories,
   including "Film time" and "Room rules" that a first-timer never needs. ROADMAP item "3. Simplify the room: rarely
   used features under More" is still unticked since 31 Oct, while ~20 features were added.
2. **The rail is unlabeled icons.** Eight icons beside the video (😀 📌 🎮 🎙 📷 ⋯ ⛶ ▯) with no words. A first-timer
   cannot tell "pin" from "games" without hovering.
3. **The sources picker promises things that do not work.** 12 tiles, one greyed "Vimeo · Not available yet", and a
   "Subscription services · Coming" row. A first-timer reads that as "Netflix soon", which `VIZYON.md` itself puts
   after 1.0 and only "with everyone's own subscription". "Coming" tiles are a debt you show every user.
4. **Product changelog inside the game picker.** The games hall opens with "✨ What's new: tidier lobbies…, Duel words
   start in your page's language". This is release-note language aimed at the owner and testers, not at a guest who
   wants to play.
5. **Mixed message about the extension.** Home says "No app · a link", the top bar shows "🧩 Extension" on every page
   and in the room, the empty room says "Paste a YouTube link", the picker says "Any film page · With the extension".
   The newcomer does not learn *when* they need it. (NX1 / NX2 in progress addresses part of this.)
6. **Consistency drift is now systemic, not occasional.** QA sweep 22 Nov: four table lobbies that look different,
   "Start the game" vs "Ready", "Game language" vs "Word language", "Five Frames" vs "Five Frames Duel" for the same
   game. Each game was polished alone; there is no shared lobby / header / result component that games must use.
7. Small: the English home lists "XOX" (Turkish name; English speakers say Tic-tac-toe) against the §3 English-first
   rule.

**Proposal.** A "newcomer pass" card group *before* the store listing brings strangers: (a) one input + one button
above the video (search or paste; Enter = play now if the room is empty, add to queue otherwise; ⠿ inside the input);
(b) rail labels on hover-free first use, or a labeled rail on ≥ 1366 px; (c) remove every "Coming" / "Not available
yet" tile from the UI; (d) move "What's new" out of the games hall into About; (e) one shared lobby + result component
for all tables.

## 2. Product strategist

**Diagnosis: the roadmap says "feature complete", the work says "feature growth".** The principles are clear ("Quality
over quantity before 1.0", "New features and ideas: frozen", "0.9.99 = no new features after it"). On 22 Nov the owner
unfroze ten items at once (KB1, VS1, SHW1, CAM4, UI5, NEON2, NX1, SRC3 + DM1, Vimeo, FILM1), "start everything today,
next to the store submission". SRC3 alone means Vimeo, Dailymotion, SoundCloud, HLS / audio, Twitch, radio,
YouTube Music. This is a second product scope, opened three days before the store submission.

**Where the effort goes vs where the moat is.** The competitor scan (below) says Sidelit's real edge is *"any HTML5
site, synced on the real player, free, no account"*. That is the extension + film page path. Last week it got ~8 of
198 PRs. Games got ~69. Games are a nice retention extra, but nobody installs a watch-party tool for Last Heart.

**Launch readiness.** Missing for a real launch, by the roadmap's own list: own domain (YouTube audit, store support
URL and policy URLs want it), trademark check, a closed beta with real strangers (never run), privacy-friendly error
reporting, GitHub Issues as the single bug list (never adopted; bugs live in STATUS / QA docs), Help/FAQ completeness.
The store submission (~25 Nov) is happening *before* these, which is the owner's call, but then the listing, the
extension and the site must stop moving together for the review window (see §3, §5).

**What to cut or freeze (proposal):**
- Freeze **new sources** after Vimeo (already built); Dailymotion / SoundCloud / Twitch / Radio / Spotify go after 1.0.
  Each source is a new player, a new harness, new policy text and a new failure mode.
- Freeze **new games and game features**; only bug fixes and the shared lobby (§1.6).
- Freeze **themes** after NEON2. Nine themes + seven fonts is already more than any competitor.
- **Keep**: VS1 (start speed: the one thing Watch2Gether beats us on, per the owner), KB1, NX1/NX2 (people without
  the extension), the camera redo (in progress), the store.
- Make the 0.9.98 call now (its gate has been script-green since 8 Nov) or drop the version gates as a fiction; a gate
  that is not called for 15 days stops meaning anything.

## 3. QA / reliability engineer

**Bug classes seen in the last two weeks** (PR titles, QA sweep, STATUS ideas list):
1. **Layout regressions in games across sizes**: GPH1 parts 3a/3b, PH2–PH4, XO1, QZ5b, DG2, GFIT1, GW3–GW5, LH2–LH4,
   QA-3..QA-9. The same kind of bug (something cut, covered or tiny at one of six sizes) is found and fixed game by game.
   Root cause: every game owns its own layout for six screen shapes; there is no shared stage contract test.
2. **Reconnect / lifecycle**: GD1 (players thrown off tables), "rematch" bugs in Last Heart, a dropped link while
   connecting (STATUS ideas), stale chunks after a deploy (GR1).
3. **Size / budget breaks**: #478, #557, the room JS budget raised three times in one day, a QA string (QA-10) waiting
   because "the room chunk budget is frozen". The budget is acting as a merge blocker, then being raised to unblock.
4. **Harness timing flakes**: #473, #542, #480 (CI3), `rail-speed`, `quota.mjs`, `feed/run.cjs`, `cam-phone` in
   containers. ≈ 1 in 4 PR runs needed a rerun. Each flake gets a local wait fix; the pattern ("wait for state, not a
   delay") is known but not enforced.
5. **Multi-session merge churn**: main is often red briefly from two green PRs together (#641 "main's red
   shorts-tidy"). 25 of 49 main "Tests" runs were cancelled by the next merge, so many merged states were never fully
   tested on main.

**Extension version skew is the biggest untested risk.** Today the extension and the site always carry the same
number, and the site shows "update your extension" when the bridge's version is older than `/extension-version.json`
(`ext-update.ts`, reference "Outdated extension notice"). Once the extension is in the store, the store copy is frozen
for days to weeks of review while the site deploys ~8 times a day. Unless the check compares a *compatibility* number
rather than the release number, **every store user will be told their extension is outdated after the next deploy**,
and there is no "update" they can do. (Checked on `dc93a02`: `ext-update.ts`'s comment says "in the Web Store version
Chrome updates by itself, so this stays quiet there", but no code tells a store install apart: no `installType` /
`update_url` check anywhere in `apps/`. `checkExtensionVersion()` compares the release numbers only.) Worse, any site-side change to the shell / overlay messages can break the store
extension silently. No harness runs today's site against *the extension as submitted*. (Feedback round 1 already had
"Up-to-date extension was told outdated".) This needs a check before submission.

**Sync.** The core sync engine looks healthy (QA sweep: server restart → reconnect in ~9 s, A/B within 0.01 s). The open
item is VS1 (black screen ~8 s on start), in progress.

**Proposals.** (a) An "extension compatibility" number separate from the release number, bumped only when the
site ↔ extension contract changes, plus a CI job that runs the embed harness against the last *submitted* extension
zip. (b) A shared game-stage contract test (every game at 6 sizes: nothing cut, nothing covered, targets ≥ 44 px on
phones) instead of per-game fixes. (c) A lint / CI rule that fails `waitForTimeout` in harnesses. (d) Merge queue or
batching so main is tested at every merged state.

## 4. Performance engineer

**State.** Fine for users today: Lighthouse 94–100, phone home / join / room 618 / 528 / 473 ms against a 1500 ms
budget (PERF1, 8 Nov). The first stylesheet is 5.8 kB. Lazy chunks (games, stage, voice, hls.js) are used correctly.

**Concerns.**
1. **The JS budget has become a negotiation.** 150.8 / 151 kB. Three raises in one day, each for a good reason (KB1's
   router, SRC3's link parsing, the camera window built at room open). The written plan is to bring it down "after the
   store review" by making `media.ts` link parsing lazy. Meanwhile small UX fixes (QA-10) wait for "an offset". The
   budget protects nothing if it moves every time it is hit, and blocks small fixes when it doesn't.
2. **`room-*.js` is 96.8 kB gzipped in one chunk.** Everything a room *may* use loads at open: settings, the sources
   picker, the feed drawer, recap, rating, report, block, film time, the camera window (now eager). The phone pays
   for all of it.
3. **No field data.** All numbers are lab numbers from the cloud container. The roadmap's "Performance budget: room
   join < 30 s, CPU while watching, memory on long sessions" is unticked; nobody has measured CPU / memory of the
   extension on a 2-hour film page, or of a room tab with chat history (1000 messages, CH1) and a game open.
4. **PERF1 is 15 days and ~124 releases old.** The phone room time grew +28 % in the week before it.

**Proposals.** (a) Split `room-*.js` by first use: settings, sources picker, feed drawer, recap / rate / report / block
as lazy chunks (probably −20 to −30 kB), then *lower* the budget to the new size + 3 kB. (b) A 2-hour soak harness
(film page + room tab: CPU, memory, listeners) once before the store. (c) Re-run PERF1 now; make it monthly. (d) Opt-in
client timing beacons (the roadmap's privacy-friendly error report) once there are users.

## 5. Privacy / security and store-policy reviewer

**Strong points.** Five security reviews plus a Cloudflare audit; CSP; caps on bodies; per-IP limits; IP notice before
peer-to-peer voice; no `innerHTML` for user data; DRM never bypassed; privacy page in two languages with dated changes.

**Store risks (Chrome Web Store), in order:**
1. **`<all_urls>` host permission + content scripts on every site + a remote website in an iframe overlay.** This is
   exactly the shape reviewers look at hardest ("broad host permissions … may take longer"). The justification must
   be crisp: single purpose = "watch any HTML5 video together, in sync". Today the overlay also carries chat, voice,
   camera, screen share, 6 table games, 3 side games, reactions, recap, ratings, radio, podcasts. A reviewer may read
   that as multiple purposes, and the overlay's content changes 8×/day without a store review, which is close to the
   "remotely hosted code" concern even though it is a website in an iframe. The reviewer note must say: the extension
   ships no remote JS; the iframe is our website, same as opening it in a tab; the extension only finds and controls
   the `<video>`.
2. **The listing must match the extension *as submitted*.** If the site keeps changing what the overlay looks like
   during review, screenshots can be "misleading" by the time a reviewer looks.
3. **"Subscription services · Coming"** in the UI, while the policy-safe public line is "a neutral sync tool for any
   HTML5 video", invites a question about DRM services. Remove it before the review.
4. **Version skew** (§3): a store user permanently told "outdated" is also a support / rating problem on day one.

**YouTube API terms.** The audit pack is prepared (YTQ1); blocked on the own domain. The game frame over YouTube by the
user's own drag (GW2) is an exception to "nothing of ours over the player" that an auditor may not accept; keep the
screenshots and screencast free of it.

**KVKK / GDPR.** New data stores since the last policy pass need a line each in `privacy.html`: chat history of 1000
messages per room (CH1), message deletion, block lists, reports with technical info (SAFE1), the TMDB film details
(FILM1, proposed), radio / podcast / Vimeo outbound requests (R5-1 widened `connect-src https:` site-wide). CF-8
(what Cloudflare's invocation logs hold vs the policy) is still open and needs the owner's one click. A data map table
(what, where, how long, who sees it) in `privacy.html`'s source doc would make each future pass mechanical.

**Proposals.** (a) Store "freeze window": from submission until approval, no change to the shell / overlay contract,
and the listing screenshots taken from the submitted build. (b) Drop "Coming" rows. (c) A short permissions-and-purpose
paragraph in the reviewer note (draft in `web-store.md`). (d) One privacy pass against a data map before 1.0.

## 6. Competitor analyst

Public information only (store listings, help pages, press; prices marked uncertain where sources disagree). Full
earlier scan: `research/market-and-competitors-2026.md` (3 Nov).

| | Watch2Gether | Teleparty | Discord | Kast |
|---|---|---|---|---|
| Platforms | web + Chrome / Firefox extension ("W2gSync" for other sites) | Chrome, Edge, Firefox extensions, iOS app | desktop, web, mobile apps | desktop, iOS, Android apps |
| What plays | YouTube, Vimeo, Dailymotion, … in embedded players; any site via W2gSync | Netflix, Disney+, Hulu, Prime, Max, YouTube (each user's own subscription); more with Premium | Watch Together: YouTube only; Go Live: any screen (DRM = black) | screen share / virtual browser |
| Account | no (rooms vanish after 24 h); free account keeps rooms | streaming account needed; extension for every guest | Discord account + a server | yes |
| Money | ads + house video; Plus / Pro remove ads (≈ €3–12 / month, uncertain) | ≈ $6.59 / month Premium; voice / video chat Premium since 2023 | Nitro for 1080p+ streams | Premium for HD (status uncertain: a rival says it shut down) |
| Sync | commands official players | commands each user's player | Discord syncs YouTube embed; Go Live streams pixels | streams pixels |
| Complaints | ads, "this video cannot be played", drift on long videos, dated UI | price, Premium creep, extension breaking | 720p cap, ads in YouTube activity even with Premium, account wall | watermark, quality |
| Scale | — | 4.1★ / ~17 K ratings on Chrome, claims 10–20 M users | > 200 M monthly users (no Watch Together figure) | — |

Sources: w2g.tv community and Chrome listing; teleparty.com support, App Store and Chrome listings, Trustpilot;
support-apps.discord.com "Watch Together", support.discord.com Go Live; kast.zendesk.com, kosmi.io (all via search
excerpts, the hosts were blocked for direct reads).

**Reading.** Sidelit's honest edges: free voice / camera (Teleparty paywalls them), no ads (W2G's loudest complaint),
no account (Discord's wall), any site on the real player at native quality (only W2gSync is close; pixel streamers
lose quality and black out on DRM), games without an account. Its gaps: **not in a store** (Teleparty's 17 K ratings
are trust), **no DRM services** (Teleparty's whole business), **start speed** (owner: W2G starts at once), and **being
found**. None of the competitors win on breadth of features; they win on one job done reliably plus distribution.
Adding SoundCloud or Radio does not move any of these.

## 7. Process critic

**How work happens today.** One Planner, 3–6 building sessions in parallel at night, Security / Research / Design
sessions on demand, all coordinated through markdown files (CLAUDE.md, STATUS, CARDS, ROADMAP, cards-games,
cards-proposed, planner-handoff, reference.md, archive) and `send_message`. ~200 PRs a week, ~8 releases a day.

**What keeps recurring.**
1. **The process is a third of the output.** ~67 of 198 PRs last week touched docs / cards / reviews / research. The
   rules file is at its 30 KB cap; `docs/internal/` is 37 MB, 133 markdown files; `reference.md` is 404 KB and its
   split into area files (planned 9 Nov) is still open; STATUS ≈ 29 KB and ROADMAP ≈ 32 KB against ≈ 15 KB targets.
   Rules are added by date ("owner, 22 Nov") and rarely removed, so they contradict each other (ROADMAP's "At most 2–3
   parallel sessions" vs CLAUDE.md §4 "more when the queue is big"; "Frozen: new features" vs "Unfrozen now").
2. **The owner is the bottleneck by design, and the queue to him only grows.** ~80 open hand tests; a 0.9.98 gate
   waiting since 8 Nov; picks asked for colours, band heights (UI5: "~35 px at 1366"), a pot colour. Each release adds
   hand-test lines faster than one person can run them, so the list stops being a test plan and becomes a backlog.
3. **Problems are solved locally, not at the root.** Game layout bugs fixed per game per size; flakes fixed per harness;
   the budget raised per card; "keep X steady" PRs (#532, #548, #553, #558, #566, #567, #573) are the symptom of
   missing shared contracts.
4. **Parallel sessions split by files, not by outcome.** It avoids merge conflicts but not product conflicts: one
   session adds a rail button while another tidies the rail; one adds strings while another protects the budget.
5. **Velocity is measured, outcome is not.** Nobody outside the owner and his friends has used it. 124 releases with
   zero real-user signal is a lot of polish aimed by guesswork.

**Proposals.** (a) A weekly "cut day": one PR that removes rules, docs and hand tests rather than adds. (b) Hand tests
capped at ~15 open, grouped by session ("one evening with a friend"); older single-release lines either get an
automated check or are dropped. (c) Shared contracts first (game stage, lobby, budget per chunk) so lanes stop fixing
the same class. (d) Fewer, longer-lived building sessions on outcomes ("the store build is stable", "a stranger can
start in 30 s") instead of many sessions on many small cards. (e) Get 5–10 real strangers in (closed beta) and let
their problems drive the next cards.

---

## Synthesis: the top 10 problems, ranked

Ranked by harm to the 1.0 / store goal × how soon it bites.

### 1. Scope is growing again right before the store and 1.0
Ten items unfrozen on 22 Nov; SRC3 alone is six new players; games take a third of all PRs.
- **A. Hard freeze now:** finish only what is in progress tonight + VS1 + KB1 + store; everything else waits for 1.0.
  Fast and safe; the owner loses the new sources for weeks.
- **B. Soft freeze:** keep NX1/NX2 and Vimeo, freeze the rest of SRC3, new games and new themes. Keeps the "no
  extension" story; still a lot of motion during review.
- **C. Keep going, gate by store review only.** Most fun; highest risk of a broken store build and a rejected review.
- **Recommendation: B.**

### 2. Extension ↔ site version skew once the extension is in the store
Same number on both, 8 deploys a day, a store copy frozen for days to weeks → "outdated" for every store user, and
possible silent breakage of the overlay.
- **A. A compatibility number** (`EXT_COMPAT`, bumped only when the shell / bridge contract changes); the notice uses it;
  a CI job runs the embed harness against the last submitted zip. Small card, permanent fix.
- **B. Freeze the shell / bridge files** during review and turn the notice off for store installs. Quick, manual, easy
  to forget.
- **C. Do nothing until a user complains.** Not acceptable for day one ratings.
- **Recommendation: A**, before the submission if at all possible, otherwise B for the review window then A.

### 3. Store review risk: broad permissions + an overlay that does many things
- **A. Tight listing and reviewer note** (single purpose, no remote JS, iframe = our site), remove "Coming" rows, take
  screenshots from the submitted build. Cheap.
- **B. Also slim the overlay for the store build** (hide games and side features on the film page until approved).
  Lower risk, but changes product behaviour.
- **C. Optional host permissions** (`activeTab` / on-click per site instead of `<all_urls>`). Fastest review, but a
  worse "it just works" experience and a bigger code change.
- **Recommendation: A now; C as a researched card for the second store version if the first review stalls.**

### 4. The 0.9.98 gate and the owner's hand-test queue have become fiction
~80 open lines, a gate open 15 days.
- **A. Call it:** owner runs section A (9 items, one evening with a friend) and says "0.9.98"; the rest of C is
  folded into a ~15-item list; single-release lines older than 7 days are dropped or automated.
- **B. Drop the version gates** and keep only "live e2e green" + the owner's test before the store. Honest, less
  ceremony; loses the milestone structure the owner asked for.
- **C. Keep as is.** The list keeps growing.
- **Recommendation: A.**

### 5. No real users yet
Zero signal from strangers after ~200 releases since 8 Nov.
- **A. Closed beta now** (5–10 people outside the owner's friends, 2 weeks, a feedback button that exists already,
  a short survey). Takes the owner's time to recruit.
- **B. Soft public launch with the store listing**, watch reports and the feedback repo. More data, less control.
- **C. Wait for 1.0.** More polish without evidence.
- **Recommendation: A, overlapping with the store review.**

### 6. The newcomer sees too many controls and some promises that don't work
Five controls to put a video on, unlabeled rail, two ⋯ menus, "Coming" tiles, changelog in the games hall.
- **A. A newcomer pass** (one input + one button, labeled rail on wide screens, no "Coming", move "What's new" to
  About). One card group, lane A.
- **B. A "simple mode" default** with "Show all controls" in Settings. Two UIs to keep working.
- **C. Leave it, add a first-visit tour.** Tours are skipped; the clutter stays.
- **Recommendation: A.**

### 7. Effort is not on the differentiator
Extension / film page got ~4 % of last week's PRs; it is the one thing competitors can't match for free.
- **A. Make the next card group outcome-based:** "a stranger with the store extension watches a film page with a
  friend in < 60 s", measured with the embed harness and the owner's Brave / Edge test.
- **B. Add a dedicated extension lane** with its own session. More parallelism, more coordination cost.
- **C. Keep the lane mix.**
- **Recommendation: A** (NX1/NX2 in progress already fits it).

### 8. Same bug classes fixed one by one (game layouts, harness flakes, budget)
- **A. Shared contracts:** one game-stage + lobby + result component with a 6-size contract test; a CI lint against
  fixed waits in harnesses; per-chunk budgets. Pays back from the second game on.
- **B. More QA sweeps** (like 22 Nov). Finds bugs; doesn't stop them.
- **C. Accept it.**
- **Recommendation: A**, for Game Studio and lane B after the store build is stable.

### 9. The room JS budget is a moving target
150.8 / 151 kB after three raises in a day.
- **A. Split the room chunk** (settings, sources picker, feed drawer, recap / rate / report / block lazy), then lower
  the budget to what's left + 3 kB, with no more raises without the Planner. Real work, durable.
- **B. Keep raising** with a written reason each time. Easy; the number stops meaning anything.
- **C. Replace the single budget with phone-speed timing only.** Measures what users feel; lets bytes creep.
- **Recommendation: A**, after the store freeze window.

### 10. Process overhead: docs and coordination are a third of the output
- **A. Cut day weekly + finish the `reference.md` split + cap STATUS / ROADMAP at their targets.** Planner-owned.
- **B. Fewer parallel sessions** (2–3 as ROADMAP says, not 6), each on an outcome. Slower PR count, less churn.
- **C. Keep the structure, add more automation** (more CI checks on docs). Adds to the overhead it measures.
- **Recommendation: A + B together.**

---

## Questions only the owner can decide

1. **Scope until 1.0.**
   - (Recommended) **Soft freeze:** finish tonight's work + VS1, KB1, NX1/NX2, Vimeo; stop new sources, games and
     themes until 1.0. _Preview: fewer, steadier releases; the store build stays close to what reviewers see._
   - **Hard freeze:** only tonight's work + VS1 + store. _Preview: the calmest path, Vimeo and NX wait._
   - **Keep everything unfrozen** (22 Nov decision stands). _Preview: most features soonest, highest review risk._
2. **The store submission date (~25 Nov).**
   - (Recommended) **Submit on time, but with a freeze window**: no change to the extension ↔ overlay contract until
     approved; "Coming" rows removed first. _Preview: review starts this week, the site keeps shipping elsewhere._
   - **Delay ~1 week** to add the compatibility number (problem 2) first. _Preview: safer for store users, misses
     the ~3 Dec Wrapped timing the owner wanted._
   - **Submit as is.** _Preview: fastest; risks "outdated" on every store install and a rejection._
3. **The 0.9.98 gate.**
   - (Recommended) **Run section A (9 items, one evening with a friend) and call 0.9.98**; the hand-test list is cut
     to ~15. _Preview: one evening, then a clean list._
   - **Drop version gates** and use "live e2e green + owner's pre-store test" only. _Preview: less ceremony._
   - **Keep the gate as written.** _Preview: the list keeps growing._
4. **A closed beta with strangers.**
   - (Recommended) **Yes, 5–10 people for 2 weeks, starting with the store listing.** _Preview: the owner finds them
     (school, online communities); Claude prepares the invite, survey and feedback routing._
   - **Only friends until 1.0.** _Preview: no recruiting, no outside signal._
   - **Public soft launch instead.** _Preview: more people, less control, needs the own domain first._
5. **How many building sessions at once.**
   - (Recommended) **2–3, each on one outcome** (store build stable; newcomer path < 60 s; games contracts). _Preview:
     fewer PRs, fewer "keep X steady" fixes._
   - **Keep 4–6 by file lanes.** _Preview: today's pace and today's churn._
6. **Workers Paid ($5 / month) at the store launch** (CF-1: on Free, one abuser can stop the whole site for the day).
   - (Recommended) **Stay on Free until real traffic, with the usage alerts set** (owner's open Cloudflare to-do).
     _Preview: no cost; a bad day means the site is down until 00:00 UTC._
   - **Go Paid at the store launch.** _Preview: no daily stop; no hard spending cap, a budget alert is the brake._

---

_Read-only review. Nothing in the product was changed. Cards from this file are the Planner's to write._
