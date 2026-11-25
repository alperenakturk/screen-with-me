# QA sweep, 25 Nov 2026 (pre-store audit)

> **Status: in progress.** If this session stops, the next one continues from "Remaining steps" without asking.

## Remaining steps (handoff)

1. ✅ Local build + lab server (`docs/internal/cloud-testing.md` sequence; `wrangler dev --var SWM_LAB_SERVER:1 …`).
2. ✅ Security review → `security-review-6.md`. ✅ Store readiness → `store-readiness.md`.
3. ✅ Screenshots taken (EN 420 site + 105 games/photo at 7 sizes; TR 94 at 3 sizes) and games + TR reviewed by fresh
   reviewers; ⏳ the EN site screens still need their reviewers (split by size, `scripts/shots.cjs` + `REVIEW.md`).
4. ✅ a11y / keys / contrast harnesses green; ⏳ own axe sweep over every screen (laptop + phone, `bypassCSP`) to fold in.
5. ⏳ Performance timings (`scripts/harness/perf/run.cjs`, `phone-speed`) on an idle machine; size analysis done
   (below, to be written).
6. ⏳ Write the findings tables (games, TR, site, a11y, text, perf), proposed cards, then the docs-only PR and the
   summary to the Planner.
