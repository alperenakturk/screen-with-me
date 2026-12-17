---
name: wrap-up
description: End a Moviemigo work session cleanly so the next session (on any computer) can continue with /resume. Use when the owner says "bitir", "bugünlük bu kadar", "kapatıyorum", "kaydet ve çık" or types /wrap-up, and before a very long session is replaced by a fresh one.
---

# Wrap up (CLAUDE.md §4)

Nothing may live only in this chat. Never wrap up in the middle of a job: finish the current step first, or write
exactly where it stopped.

1. **Code work in flight:** commit on its `claude/...` branch (English, imperative, trailing `Co-Authored-By`), push,
   open or update its PR, turn on auto-merge if CI may finish later. Never push to `main`.
2. **The memory, in one docs PR** (branch `claude/wrap-up-<yyyy-mm-dd>`):
   - `docs/internal/STATUS.md` "Task queue": tick what is done; the remaining steps in order, each concrete enough that
     a fresh session can do it without this chat.
   - `docs/internal/planner-handoff.md`: rewrite "State on <date>": live version, open PRs and what each waits for,
     open questions to the owner (word for word, with the options), decisions made today (also in `STATUS.md`), next
     step.
   - Done cards: move verbatim to `docs/internal/archive/cards-done.md` with their `- Done: <PR> (<version>)` line;
     hand tests to the owner's board and `STATUS.md`.
   - Run `node scripts/check-docs.mjs --against origin/main` before committing.
3. **Tell the owner in Turkish:** what was done, what is waiting (CI, deploy, his answer), what `/resume` will do next,
   anything that runs in the background.
