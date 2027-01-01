# 2027-01-02 The local main session closes: read this first after "devam et"

The owner closes the local main session and deletes its chat; a new session under another Claude account goes on, on the
same computer. Nothing is only in the old chat.

## Where everything is
1. **The newest work is not on `main` yet.** It is a row of pull requests, each standing on the one before, that wait for
   the owner's yes. The newest state of `STATUS.md`, `planner-handoff.md` and the cards is on the last of them:
   `git show origin/claude/app-song-lists:docs/internal/planner-handoff.md` (also `cards-app.md`, `cards-proposed.md`).
2. **The rest of the hand-over is private:** the owner's private repo `alperenakturk/watch-together-research`, next to this
   folder (`..\watch-together-research\moviemigo-handoff\HANDOFF.md`): the owner's rules given in chat, what must not stand in a public
   repo, and the tools (`kit/`). Read it before doing anything.
3. **The worktree** of the newest branch: `.claude/worktrees/app-choices` (if it is gone:
   `git worktree add .claude/worktrees/app-choices claude/app-song-lists`, then `npm install` at its root and in `apps/mobile`).

## The pull requests, in the order they go in
#1147 CHAT-KEEP, #1148 VIDEO-WHY, #1149 CLEAR-WIN, #1150 APP48, #1151 VOICE-LISTEN, #1152 BLOCK2, #1153 FROM-APP,
#1154 TICKET1, #1155 TALK-WORD, #1156 GAMES-TIME, #1157 APP47, #1158 APP50, #1159 APP51, #1160 APP52 and APP53, #1161 APP56,
#1163 APP54 (`claude/app-song-lists`, the last one). Each `gh pr merge <n> --merge --match-head-commit <sha>`: a merge commit, never squashed.

All of them are finished and tried on an emulator. #1163 changes the website too (the reader of screenshots, its headers, the privacy page): once it is
live, try one screenshot of a playlist in the app against the live site.

## Open question to the owner (ask in every reply until it is answered)
- "Bu parçalar canlıya çıksın mı?" (Do these pieces go live?) Product pull requests go in only after the owner's yes.

## The owner's picks of 1 Jan 2027 (from the board)
- First page of the app: "1 Auditorium" (built, APP47). The drawings of the three solo games: fine, begin (APP23). Snack Bar and Window
  Garden on the website count the time in the room (built). One name for voice: "Join voice" / "Sese katıl" (built). MobSF stays.
- First for the app: APP50 to APP57. First for the website: the five of FROM-APP-2.

## Next, in this order
1. The owner's yes, then the merges above, one by one, with a look at each deploy.
2. APP57 (radio and a search beyond YouTube), APP55 (name and rooms to another phone), APP23 (the three solo games), FROM-APP-2.
3. After 3 Jan 2027: #1139 (node-forge) and the other build-tool alerts of `apps/mobile` (`.npmrc` takes nothing younger than 7 days, on purpose).

## The board
It belongs to the old account; a new session creates its own (source in the private folder above) and puts the new address into
`CLAUDE.md` §2. Every question on it is answered except the open one above.
