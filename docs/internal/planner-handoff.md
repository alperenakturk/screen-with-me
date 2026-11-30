# Planner handoff

The Planner's working memory, so a fresh Planner session can continue without the old chat (owner, 16 Nov 2026:
"keep contexts small, everything needed must be in the repo"). The Planner rewrites this file at every handoff;
rules stay in `CLAUDE.md`, cards in `CARDS.md` / `cards-games.md` / `cards-proposed.md`, the owner's lists in `STATUS.md`.

## State on 29 Nov 2026, ~23:30 UTC (handoff 9; Planner session_015Fyri4QVJdmsjMmWS6WQZx, cloud)

**Speak Turkish to the owner, always.** Plain, no flattery (CLAUDE.md §5). Ask with clickable choices (recommended
first); the cloud worker restarted twice mid-question on 28 Nov, so also write the questions as plain text with short
answer codes ("1a 2b"). An unanswered question stays open: re-ask every reply. COST RULE line in every brief.

**The owner may move the Planner to a local Claude Code session on his computer** (29 Nov). Everything needed is in
this repo; nothing lives only in chat. A local Planner may lack the cloud tools (`send_message`, `create_session`,
`list_sessions`, scheduled tasks): then it tells the owner which step needs the cloud and continues the rest.

**Live:** v0.9.97.254+ (GL3 #811). Open PRs: #813 ROOM1 (room polish R1–R5; was blocked by an expired GitHub sign-in,
told to push on 29 Nov), #814 VC5 (own voice heard back: voice linked two connections of one person; fix = never link
voice between connections of the same person, `voicePartners` / `sameVoicePerson`; auto-merge). Old Dependabot PRs.

**Cloud sessions running (they report to the cloud Planner session above):**
- ROOM1 lane A session_015Fyri2w4Wuz9cveFW2HAQ5 (#813). Owner hand tests: close-table note beside 🎮 not over the logo;
  broken file link says "This file can't be played…"; table cards 1–2 lines; 2560 chat readable; upright iPad game taller.
- VC5 lane A session_015Fyri5eAMYyRzR22FETfRV (#814). Owner hand test: same room in two tabs, both in voice, tap the
  desk: no own clicks heard; a friend is still heard.
- GL4 Game Studio session_015Fyri6hSKiLkQrUK8Z4na3: owner's pick **B** (Quiz jokers right under the score box on big
  screens) + games-owned empty-space leftovers (phone bands, Draw canvas band, tablet side columns, Last Heart labels,
  picker card wrap, TR table head icon-only, duplicate "opened a table" line, 2560 duel/stage).
Archive each after its final report. Archived today: GL2, GL3, QZ10 (QZ10 still idle: archive it).

**Done 28 Nov:** QZ10 (#805 #806 #808: Quiz difficulty 20/60/20, style families never twice in a row, Five Frames
everyday words from day 30), GL2 (#807 #809: no jump on open, positioning pass), GL3 (#811 #812: owner's picks),
docs #810 (KeePass folder → Seatlit, GL2 picks). Hand tests for all are on the board's 🆕 group.

**Open with the owner (re-ask):** buy seatlit.com (+ .app?) and handles; a Cloudflare card for the TURN relay (budget
brake, 1,000 GB free); NX3: Dailymotion needs a Player ID free accounts seem unable to create (owner to check his own
Dailymotion Studio → Players) else c (creator hosts). Owner rule 28 Nov: **no big empty spaces in the UI.**
Ideas from ROOM1 for his pick later: scale the room head / link row on 2560 like the side panel.

**Board:** https://claude.ai/artifact/NWZG7GLH4JzAnZt1rNgrJo (Decisions tab supports pictures: `pics` per decision,
images as data URIs in `IMGS`). Rebuild it from `Artifact read`, never from memory.

**Scheduled (bound to the cloud Planner):** daily context check `trig_01Kjet6oQCZKdh5ALfohDPH2` (18:41 Istanbul).
Old disabled one `trig_01MBAFgXk1F5ceAiVUfBvcHJ` may be deleted by hand. Lineage note: the cloud Planner is session
depth 7 of 8, so at most one more cloud Planner can be opened from it.

**Owner's planner:** `alperenakturk/zihnimin-kivrimlari` (follow its CLAUDE.md; tasks in `05 Günlük Sistem/Görevler.md`).
