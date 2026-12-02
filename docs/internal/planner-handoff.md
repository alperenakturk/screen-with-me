# Planner handoff

The Planner's working memory, so a fresh Planner session can continue without the old chat (owner, 16 Nov 2026:
"keep contexts small, everything needed must be in the repo"). The Planner rewrites this file at every handoff;
rules stay in `CLAUDE.md`, cards in `CARDS.md` / `cards-games.md` / `cards-proposed.md`, the owner's lists in `STATUS.md`.

## State on 2 Dec 2026, ~17:00 UTC (handoff 10; old Planner session_015Fyri4QVJdmsjMmWS6WQZx, cloud, ~400k)

**Speak Turkish to the owner, always.** Plain, no flattery (CLAUDE.md §5). Ask with clickable choices (recommended
first) and also write them as plain text, since a worker restart can drop a pending question. An unanswered question
stays open: re-ask every reply. **Exception:** the product name: the owner said (1 Dec) he decides after asking friends
and tells the Planner himself; don't re-ask (leaning Movimigo; reports in `docs/internal/research/name-ideas-*.md`).

**Why a new Planner and who opened it:** the old Planner was at lineage depth 7 of 8. A session it opens is depth 8 and
can't open sessions or set `send_later`, so the owner opened this Planner himself (depth 0). First steps:
1. Re-bind the daily context check `trig_01Kjet6oQCZKdh5ALfohDPH2` to this session (`update_trigger` can't move it:
   create a new one with the same prompt bound to this session, then delete the old one). Its prompt: read the inbox,
   `list_sessions` + `get_session` `context_usage`, hand off past ~400k only between jobs.
2. Archive the old Planner session_015Fyri4QVJdmsjMmWS6WQZx once this one works.
3. Board: https://claude.ai/artifact/NWZG7GLH4JzAnZt1rNgrJo — read it with `Artifact read` (it is the source),
   edit and republish to the same `url`. TESTS lines `{d,g,f,id,t,v,how}`; newest group "🆕 Önce bunlar: 2 Aralık
   işleri" (lab2, chat1, room2, cam14, extrev, extfs, qa7, ci13 + GL9's test still to add: short laptop window, Snack
   Bar / Window Garden / Five Frames under the tabs, grip clear; Duel letters on a phone at the end).

**Live:** v0.9.97.286. No building session running. Open PRs: only old Dependabot ones and #43 (old name-ideas branch).

**Done 1–2 Dec (all in `archive/cards-done.md`):** the 1 Dec night (STORE4, LEGAL2, SEC8-x, GH1, EXT-FIX, GL7, GL8,
QA6, FR3 …), then EXT-FIX2, LAB2 (new Test Lab: search, results, coverage map + CI check `check-lab-coverage.mjs`,
fake camera / friends, AI tab), EXT-REVIEW (8 extension restart / stale-state bugs; most likely Mac explanation: the
film tab opens beside the room tab and looks like the same tab), CAM14, ROOM2, CHAT1 (@mentions + reactions), EXT-FS
(film site's full screen keeps our layer, same as our own full screen), CI13 (flake causes, two product races), QA7,
GL9 (+ Duel phone letters).

**Owner's decisions 2 Dec** (in `STATUS.md`): P-LEGAL-B no click-to-load (a lawyer question); loop for everyone, host
may switch it off; only important settings host-only (`settings-access.ts`); EXT-FS A; film-page rail stays (no 📷 /
🎮); "Disable emojis" leaves chat reactions on (Planner's call, owner may change); study mode and couples mode noted
in `ROADMAP.md` Phase 2 (after 1.0, notes only).

**Next work (Planner's call, start when the owner wants more):** Proposed `EXT-SHADOW` (overlay in a closed shadow root
against ad blockers' hide rules; the owner asked what it is, explained, no objection), `EXT-FIND` (video in blob /
about frames and closed shadow roots), `GL10` (side-game leftovers + old game harnesses), `CI14` (extension voice
re-join flake, missing push run). Lanes: split by files; room JS is at ~164.2 / 165 kB (lazy chunks, never raise it);
every new card needs a Test Lab hook and a `lab-coverage.json` "cards" entry, or CI fails; parallel PRs that each fix
part of the coverage map deadlock — merge them in one PR.

**Owner's to-dos (remind when relevant, in Turkish):** update the extension (new folder → Remove old → Load unpacked)
and run the board's 2 Dec tests, the Mac film-tab test first (send the popup's "Details for a bug report" if the layer
doesn't show); `WIPE_TOKEN` production secret (KeePass fields given 1 Dec); GitHub About + social preview after the
name; read the 1 Dec privacy / terms changes, a lawyer before the store; store submission only after the Planner says
ready (after the name); local hand-test round (`Seatlit: run the next hand-test round`); delete leftover branches by
hand (git delete was refused here).

**Owner's planner:** `alperenakturk/zihnimin-kivrimlari` (follow its CLAUDE.md; tasks in `05 Günlük Sistem/Görevler.md`).
