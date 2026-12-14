# 2026-12-15 Structure review (card NIGHT1, Research)
- Done: `docs/internal/research/structure-review-15dec.md` (measurements, ranked problems, ten proposals) and cards
  STRUCT1–STRUCT10 in `cards-proposed.md` "Proposed: structure review". No product code changed.
- Hand tests: none.
- Owner must: nothing; the Planner picks which STRUCT cards become Ready.
- Open: bug for tonight: `scripts/ocr-files.mjs:10` breaks `npm run dev` / `build` / `deploy` on Windows (use
  `fileURLToPath`); 52 `import()` sites outside `loadChunk` (STRUCT7); a committed `undefined/` folder (STRUCT8).
