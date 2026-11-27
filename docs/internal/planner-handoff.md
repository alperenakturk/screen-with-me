# Planner handoff

The Planner's working memory, so a fresh Planner session can continue without the old chat (owner, 16 Nov 2026:
"keep contexts small, everything needed must be in the repo"). The Planner rewrites this file at every handoff;
rules stay in `CLAUDE.md`, cards in `CARDS.md` / `cards-games.md` / `cards-proposed.md`, the owner's lists in `STATUS.md`.

## State on 27 Nov 2026, ~15:50 UTC (handoff 8; previous Planner session_015Fyri5kTriLMfFZE1iQiQP)

**Speak Turkish to the owner, always.** Plain, no flattery (CLAUDE.md §5). Ask with AskUserQuestion (clickable,
recommended first). An unanswered question stays open: re-ask every reply. Keep sessions cheap (a COST RULE line in
every brief: lean, few subagents, stop after the report). Never hand off or stop a session mid-task.

**Live:** v0.9.97.251. No building session is running. Open PRs: only #797 (Snack Bar short-window fix, GL1,
auto-merge on; if CI stays red, re-run once or open a tiny games session) and old Dependabot PRs.

**Big changes 24–27 Nov (details in `planner-batch-queue.md`):**
- **Extension = tab model** (owner 27 Nov): the room stays in its tab; "Go to the film" asks once per room, then
  opens the film in a new tab with our overlay + side panel (no games there); one voice, owned by the room tab;
  floating camera window (Document PiP) from the room tab; old in-place mode and Alt builds deleted (EXT_COMPAT 2 shows
  "update your extension" to old installs); offscreen permission gone. CLAUDE.md §7/§8/§10 updated (#798).
  Review: `research/tab-model-review.md`. Proposed later: S2 one connection per person.
- **Store: not submitted** (owner: no rush). Before submitting: new screenshots, re-read `web-store.md` (listing and
  permission justifications for the tab model), Brave / Edge hand test.
- Night 27 Nov: QA26 (13 UI fixes), GL1 (game layouts, rail held while a game owns the frame), THEME9 (all themes AA,
  scene blur in room), LOAD1 (load test: `research/load-test.md`, costs.md; quiet rooms/tables now sleep; join burst
  `join_busy` + retry), Security review 7 (+ addendum, no high/medium), CI11 (pair signal refill 2→6/s: real voice
  rejoin bug; next Security pass: one-line check of that L2 change), QA27 (seat + host held 10 s on reload; "Up next";
  copy pass), ALT3/ALT4 (tab model).
- Planner decisions made without the owner (technical): MAX_UNJOINED stays 30 (busy + retry instead); ghost alarm
  stays 90 s; Last Heart phone gap kept (Stub's spot); "Put faces on top" stays in the film tab's top bar.

**Done 27 Nov by handoff-8's Planner (session_015Fyri4QVJdmsjMmWS6WQZx):** the docs batch below (queue file archived
verbatim in `archive/status-history.md`, then deleted), the board (🆕 group), both scheduled tasks re-bound.

**Was: the docs batch** from `docs/internal/planner-batch-queue.md` (then delete that file):
move done cards + their hand tests to `archive/cards-done.md` / STATUS "Owner's hand tests"; add the open hand tests to
the owner's board (Artifact NWZG7GLH4JzAnZt1rNgrJo; local copy is gone, re-read it with `Artifact read`; keep it ≤ ~25
open items: drop obsolete ones like the window-mode, Alt 1/Alt 2 and in-place overlay tests); record the decisions above
in STATUS / ROADMAP Focus. STATUS limit 30 KB, CLAUDE.md is at 30.69 of 30.72 KB (any new rule must replace text).

**Open with the owner:**
- Saturday 28 Nov 12:30 Istanbul (trigger `trig_01MtvYUmtKatPRoDi1iQ4SV9`, bound to the OLD Planner: re-create it
  bound to yourself with the same prompt via `get_trigger`, delete the old one): buy seatlit.com (+ .app) and handles?
  NX3 b (Dailymotion) / c (creator hosts)? Cloudflare card for the TURN relay? KeePass folder Sidelit → Seatlit
  (then update CLAUDE.md §1/§5).
- Hand tests waiting: the night's 8 (tab model, Five Frames rail, Matinee, reconnect text, red kick) + ALT4 (floating
  cameras, ask once) + QA27 (reload, Up next). He is at school / internship on weekdays; don't push.
- Parked by the owner: Quiz conquest mode (STATUS ideas, rules not chosen).
- Leftover branches he may delete by hand: five-frames-categories, claude/cam9b-cameras-beside-game, claude/nx4-hand-card.

**Owner's planner:** `alperenakturk/zihnimin-kivrimlari` (attach it; follow its CLAUDE.md: pull first, run
`python3 -I .araclar/plan_senkron.py`, commit + push; tasks in `05 Günlük Sistem/Görevler.md`; calendar in sync).
Never copy his personal data into this repo.

**Scheduled (bound to the old Planner, re-create bound to yourself, then delete the old):** "Daily context check"
`trig_01MBAFgXk1F5ceAiVUfBvcHJ` (18:41 Istanbul) and the Saturday trigger above.
