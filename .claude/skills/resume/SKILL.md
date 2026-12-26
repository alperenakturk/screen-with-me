---
name: resume
description: Continue Moviemigo work where the last session stopped, from the repo's own memory. Use at the start of a session, or when the owner says "devam", "devam ediyorum", "kaldığımız yerden", "nerede kalmıştık", "güncele gel" or types /resume.
---

# Resume (CLAUDE.md §4)

The repo is the memory. Bring this session up to date, tell the owner where we are, then continue. Talk to the owner in
Turkish; write everything in the repo in English.

1. **Sync.** `git fetch origin`, then check `git status`. If the working tree has uncommitted changes, do not discard
   them: say what they are and ask the owner (they may be his). If on `main` and clean, `git pull --ff-only`. If on a
   `claude/...` branch, check whether its PR merged (`gh pr view` or `gh api repos/alperenakturk/screen-with-me/pulls?head=alperenakturk:<branch>`);
   if merged, switch to an up-to-date `main`; if open, stay and say so. Run `npm install` only when `package-lock.json`
   changed since the last pull.
   **Sibling repos (owner, 14 Dec 2026):** the owner's planner `../zihnimin-kivrimlari` and his skills catalogue
   (alet çantası) `../my-awesome-list` sit next to this folder. If one is there and clean, `git pull --ff-only` it
   too; if missing, say so (clone with `gh repo clone alperenakturk/<name> ../<name>` only when he agrees). Owner
   tasks follow `zihnimin-kivrimlari`'s own `CLAUDE.md`; skills come from `my-awesome-list`. Never copy their private
   data into this public repo.
2. **Read the state** (in this order, only what is needed):
   - `docs/internal/STATUS.md` "Task queue" (the first unchecked item is where work goes on), "Owner's to-dos",
     "Pending decisions".
   - `docs/internal/planner-handoff.md` (open questions to the owner, what was in flight).
   - `docs/internal/CARDS.md` "In progress" and the top of "Ready" (run order line), `cards-app.md` and `cards-games.md` Ready.
   - `docs/internal/inbox/` reports (except `README.md`).
   - Open PRs (`gh pr list` or `gh api repos/alperenakturk/screen-with-me/pulls?state=open`) and the last runs on
     `main` (`gh run list --branch main --limit 3`): is the live deploy green, which version is live (latest `v*` tag).
3. **Tell the owner, short, in Turkish:** live version; what was finished since the last session; what is in flight
   (open PRs, red CI); open questions he still has to answer (ask them again, with choices); his to-dos due now; the
   next step you will take. No more than about 12 lines.
4. **Continue** with the first unfinished task-queue item or the top Ready card, using a visible task list (CLAUDE.md
   §5). If nothing is queued, say so and ask what he wants next.

Never start work that has no card. Never answer an open owner question yourself.
