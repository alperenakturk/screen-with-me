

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
