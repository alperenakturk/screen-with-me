# Inbox: reports from local sessions

A local Claude Code session on the owner's computer (`CLAUDE.md` §10 "Local sessions") leaves its report here as
`YYYY-MM-DD-<short-slug>.md`, in a docs-only PR with auto-merge, instead of the owner copying it by hand.

The Planner reads every file here (on its daily check and whenever the owner says a local job is done), moves what
matters into `STATUS.md`, the board, cards or the archive, and then deletes the file in its next docs PR. This README
stays.

## Report format (English)

```
# <date> <job title>
- Done: what was done, with PR links.
- Hand tests: one line per test, "<board id or STATUS number> PASS|FAIL|SKIPPED: what was seen" (failures with
  steps, browser, device and a screenshot path if one was committed under docs/internal/inbox/shots/).
- Owner must: decisions, sign-ins, payments or secrets the session stopped at.
- Open: anything left.
```

Never put secrets, passwords, card numbers, e-mails or personal data in a report.

## Standing job: "next hand-test round"

When the owner tells a local session "Seatlit: run the next hand-test round" (or "sıradaki test turu"), it does this
without further prompting:

1. Read `CLAUDE.md` (§10 "Local sessions") and this file. Find the last round's number from the git history of this
   folder (`git log --oneline -- docs/internal/inbox/`) and read that report (`git show <commit>:<path>`) so passed
   items are not repeated.
2. Open the owner's board (https://claude.ai/artifact/NWZG7GLH4JzAnZt1rNgrJo) on the live site. Test in this order:
   items with the newest version first, then the 🆕 group, then 🌙, then 📦, then the PARTIAL items' remaining steps.
3. Tools: Claude in Chrome for the owner's Chrome (A); the Claude app's built-in browser with viewport emulation as a
   second person and for other sizes (B). Phone / tablet sizes use a touch device profile and are marked "APPROX
   (emulation, not a real device)". English names in test data (Alex / Sam); a saved test room.
4. Never: enter passwords, card data or the Test Lab code; approve mic / camera / screen prompts; open piracy sites;
   buy anything. Such steps are SKIPPED with WHY and NEEDS.
5. Write `YYYY-MM-DD-hand-tests-<n>.md` here in the format above: each item "<board id> PASS|PARTIAL|FAIL|SKIPPED:
   what was seen" (a FAIL with steps, size, browser and a screenshot under `shots/` prefixed `r<n>-`), totals, an
   "Owner's list" grouped by what it needs (phone, iPad, friend + voice, extension, network, Test Lab code, by hand),
   and "Owner must:". If context runs low, push what is done before stopping.
6. Open a docs-only PR with auto-merge; when it is merged, tell the owner in Turkish, in one line:
   "<n>. tur test raporu hazır, Planner'a 'yerel bitti' de."
