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
