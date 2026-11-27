# Planner batch queue (raw notes, 22–27 Nov 2026)

The outgoing Planner's running log of done cards, hand tests, decisions and follow-ups not yet moved into STATUS,
CARDS, cards-games, archive or the owner's board. The next Planner works through it, then deletes this file.
Everything before "## Docs batch PR #698" that PRs #698 / #705 / #727 already handled can be skipped.

## VC2 done (live v0.9.97.215) — VC2.1 #684 voice rejoin, VC2.2 #687 camera sharpness (640x480 ladder), JS budget 154→155 kB
Hand tests:
1. Two computers, both in voice with camera; one leaves+rejoins voice 5x: other camera back within ~2 s each time (Test Lab voice.rejoin 5).
2. Two people, camera in frame/fullscreen: friend's picture sharper (cam.quality shows L0 640x480).
3. Optional 3–4 people: cam.quality steps down (3=L1, 4=L2 427x320), no freezing.
4. Optional weak Wi-Fi/hotspot: picture shrinks a step instead of freezing, back after ~15 s calm.
## CI6 (test video range server + 1 s keyframes) in CI5's #690; QZ7 #689 (quiz 360px + sea watch button)
## RC3 done (live v0.9.97.217) — #680 + #685 recap group photo (Premiere default, Lantern night, Scrapbook; camera-if-on; privacy updated)
Hand tests:
1. Two computers, cameras on, show recap: after poster picker bar appears, 3-2-1 same on both, ⬇ downloads PNG.
2. One picks 🚫 Not me: no picture/name of them in any copy.
3. Camera off → default 🙂 avatar; camera on → 📷.
4. Phone upright: picker under video, buttons easy.
5. ↻ One more: new 3-2-1 for everyone, max 3 takes.
6. Extension film page: everyone drawn as avatar with one-line note.
## CI5 + CI6 done (main green, run 45129272883): #679 #681 #683 #688 #690. Product fix in #679: link sent before first welcome was dropped (room.ts addMedia).
New card candidate HW1: "Watch in a window" click before hand-sync chunk loads opens nothing on slow networks → preload chunk when dialog opens (lane A, small).
Tracked flakes: snack-bar-3 eight stands; Draw&Guess 3-turn loop; Twitch 2:00 (fixed by VS2 #686).
## SLOT1 done (live v0.9.97.217) #674 frame owner. Hand tests (two browsers, video playing):
1. Table in video's place in A: A's video stops+disappears; B keeps watching.
2. A moves table out (🪟) → "The room is watching X — join in?" → Join loads at room time.
3. Rail ⋯ → Close the video: only that browser stops; Join brings back.
4. Stream in B, join in A: opens in frame; ⧉ Pop out / ▣ back.
5. Camera in frame unloads video (after CAM6).
6. Shorts: no join prompt, free frames.
7. Fullscreen with table = table big; ⤢ Bigger = cinema with chat.
8. Phone layouts as before.
Follow-up CAM6: camera stage claims the frame via camFrame()/frameOwner.claim('camera').
Local-only failures seen by SLOT1 (main CI green): cinema 1920 size, game-proportions wide quiz/duel, yt-room emoji → check later.
## QZ7 done (live v0.9.97.217) #689 quiz phone fit + sea watch button. Hand tests (phone ~360 px):
1. Quiz with a friend: long questions + 4 answers whole, readable, easy taps, nothing scrolls.
2. Players as small chips 2/row under question; 3–4 players no scroll.
3. After a closest-guess question, result table shows all; chips return next question.
4. End: result card then "Settings and scores": podium and settings fit.
Follow-up QZ8 (Game Studio): P1 long questions shrink game at 1366/tablet in video's place; P2 Stub bubble over chip/button on phone; P3 0–0 tie podium; P4 TR tie line copy; P5 TR table head cut at 1366; P6 quiz-guess flake.
## VS2 done: #673 (live .212, Shorts 1.60→1.07 s alone, 1.32 s two people) + #686 (live .216). Hand tests:
a. Twitch/YouTube: play then seek far ahead within ~0.5 s: friend jumps too, nobody pulled back.
b. Optional slow machine: join while playing; stutters but keeps place, never restarts at 0:00.
Open owner question (VS2's): playback start 3-2-1 countdown 3 s / 2 s / end when everyone ready → route to a fresh session when answered.
## Reminder: when another branch needs deleting by the owner, remind him about five-frames-categories too (owner, 23 Nov).
## CAM6 #691 live, HW1 #692 merged (deploy running), CAM7 #694 open auto-merge. Weak chip wording: (a) kept (Planner's call).
Hand tests:
1. CAM6: two browsers, video file playing; one opens cameras bar, presses 🖼: its video stops, other keeps playing; ▶ Join returns in sync; cameras out of frame: Join button not hidden behind camera window.
2. HW1: slow connection, paste film-page link, click 🪟 Watch in a window at once: film window opens.
3. CAM7: in voice with camera + friends: picture stays clear; weak link shows "📶 Bağlantın zayıf" on own tile, friend's "📶 zayıf bağlantı" and freezes instead of going blurry.
## QZ8 done #693 live v0.9.97.221. Hand tests:
1. Computer ≥1366, Quiz in video's place, TR: long questions stay big, game doesn't shrink.
2. Same on tablet sideways + upright.
3. 0–0 game: both on same gold step; line "Berabere! Bir el daha oynayıp kazananı belirleyin."
4. Phone, a question everyone misses: Stub's "Zorlu bir soruydu!" top-left of card, covers nothing, gone next question.
5. Computer: title "Bilgi yarışması", "Robin açtı" never cut.
Polish ideas (Game Studio small card later): result card shows lobby at edges; lose line "Çok yaklaştın" after big loss; sideways tablet empty space under answers; podium off-centre on sideways tablet. scenario.wait flake: probably fixed by CAM6 dev's withVideo fix (#691) — check ci-flakes.md.
## Docs batch PR #698 (auto-merge). Next batch: move CAM7 + GN2 to done after live tag; add GN2 hand tests; place QA4/QA5 (#635 #637 #638 #640), QA-15..QA-23, OBS1 cards; update Cloudflare/Google Cloud owner to-do lines.
## Owner 23 Nov: camera opens in a free window outside the video when frame holds video/game; in the frame only when empty (card CAM8). → Update CLAUDE.md §7 'frame belongs to one thing' invariant line in next Planner PR.
## AP1 done #695 live v0.9.97.223 (+ wording follow-up A by device). Hand tests (Chrome):
1. Room, start video, F5, touch nothing: keeps playing muted, "🔊 Ses için tıkla" pill at top.
2. Click pill: sound on, no stop/jump, friend unaffected.
3. Repeat 1, click chat box instead: sound on, pill gone.
4. Repeat with YouTube and Vimeo.
Ideas: file video's own mute next to our pill; phone room no play/pause/progress over a file video; tablet empty chat box large.
New cards: DG4 Draw & Guess themes + target score (session_015Fyri6StxqqApsMHBdq7BT). CAM8 camera opens free window outside video when frame busy. NAME3 done #699 (Seatlit 35, Sofalight 32, Lumisofa out) — waiting owner pick.
## GN2 #696 live .223, QZ9 #697 live .224. Hand tests:
1. GN2: Sea Battle open, pick Quiz: dialog "Açık bir Amiral Battı masan var. Kapatıp Bilgi yarışması masası açalım mı?"; Oynamaya devam keeps; Kapat ve aç: Quiz opens, second device's Sea Battle gone.
2. GN2: side game while table open: switches without asking.
3. 1366 TR Quiz head: "Bilgi yarışması" + button words, no "Robin a…".
4. QZ9: big loss → "Bu tur senin değildi. Bir tur daha?"; close loss → "Çok yaklaştın. Bir tur daha?".
5. QZ9: end card covers lobby; two-player podium centred.
6. QZ9: sideways tablet answers fill the card.
TR switch wording → A ("… masası açalım mı?") sent to DG4 session. CI7 camera flakes → camera dev session after CAM8.
## AP1 wording #701 live .225. Flake to watch: 'Video start time' two people, Sam's first frame never came (main e995ed7, green on re-run) → add to CI7 or ci-flakes.
## Live: HW1 #692, CAM7 #694, CAM8 #700. CI7 #704 pending (voice-rejoin answerer re-asks offer if answered conn still "new" after 5 s; frame-owner waits). Watch 3 green runs via ci-flakes.md.
CAM8 hand tests (computer):
1. Video playing, press 📷: cameras open at the bottom of side panel over chat; video keeps playing, nothing covered.
2. Same with a table in video's place: table stays, cameras beside it.
3. Empty room, 📷: cameras fill the video's place.
4. Camera window open, press 🖼: cameras into video's place; "Join in?" when they leave.
5. Camera off in empty room, then play a video: plays at once, no "Join in?".
## DG4 #702 live .225 (13 themes incl. Kids, EN+TR ≥150 each; "Game ends": after 1/2/3 rounds or first to 500/1000/1500/2000), TR switch copy #703 live .226. Multi-theme: not built (Planner: A, not needed now).
Hand tests (two browsers):
1. Lobby rows: Game language, Theme, Game ends; nothing scrolls, also phone.
2. Theme Animals: drawer's 3 words animals, "Theme: Animals" above, head shows Animals under "Drawing 1".
3. First to 500: ends at end of turn someone reaches 500; result card "First to 500 points: game over!".
4. Türkçe + "Çocuklar (kolay)": easy Turkish words.
5. New table same browser: last theme + ending preselected.
6. Game switch TR question "… masası açalım mı?".
Video start time flake seen twice today (e995ed7) → watch.
## CI7 #704 live (run 45186561987, 2nd attempt). Flakes to watch: frame-owner 'Sam: closing the table leaves Join in?' (no diag; maybe 2-min CI film ends), game-windows quizLong, Video start time. → small CI card next round if they repeat.
## Owner 23 Nov evening: working name Seatlit (spelling "Sealit" in his msg → confirm), buy decision Fri 27 Nov (reminder trig_01GHk752x6cQQyKGGL3QdWVi). No rename work before.
New sessions: CAM9 camera round 2 (session_015Fyri5t3HGhAj6n8zxdi52), UI6 lane A small fixes incl. remove Podcast (session_015Fyri4LFom8HxHu1Je5qN9), GC2 words + quiz fixes (session_015Fyri6NY2Etnp8QW3FDedA).
Idea post-1.0: bots in rooms like Discord bots → ROADMAP phase 2 / STATUS ideas.
Answered: film search by name not built (FILM1 parked).
## Owner 23 Nov: FILM1 / TMDB film details → after 1.0 (ROADMAP Phase 2 line).
## Owner 23 Nov 20:35: name = Seatlit, integrate now (NAME4 session_015Fyri2fWsSJRsJYkfVuK1H). Repo name/domain/workers.dev address kept for now. Domain buy decision still Fri 27 Nov (reminder kept). SRC4 Twitch/Kick sync session_015Fyri2Yet7WCLqYroGyrhD.
## GC2 (games session_015Fyri6NY2Etnp8QW3FDedA): GC2a #710 quiz kick = Tab→Leave table + Enter-Enter (danger confirm), GC2b #717 TR glosses, GC2c #714 Five Frames TR 9,210 guesses, GC2d #718 draw EN/TR pairs; GC2e (cross-language guess) added. Decisions (Planner): Five Frames no place names; Draw accepts other-language guess. Deploy run 2147 pending.
Hand tests: 1 Tab to Leave table + Enter → Cancel focused, Enter again stays. 2 Mash keys 10 s → game stays. 3 TR quiz Oyunlar/Teknoloji → English glosses "(Connect 4)". 4 Beş Kare TR: zübük, küvöz, evden, gelip accepted; küvez refused. 5 Draw EN+TR players same theme → same kinds of words.
UI6e: danger confirm for chat delete/kick/saveOff/clearStickers → lane A.
NX3: research #722, no compliant way; owner question A/B/C open (A recommended). SRC4 #719 Twitch fixes.
## Owner 23 Nov 22:20: NX3 'a' = keep as is for now; b/c later — reminder Fri 27 Nov 10:05 Istanbul. Asked: can an adult site be synced via extension (theory) → answered; idea: adult-site policy (block or not) pending owner.
## NAME4 done #720 code + #721 docs (CLAUDE.md renamed). Not live yet (last tag .229). Watch next tag.
Hand tests: 1 site name + tab title Seatlit. 2 Settings→Font first choice "Seatlit", own pick kept. 3 reload extension: "Seatlit – Watch Videos Together in Sync", popup "Seatlit'i aç". 4 recap photo seatlit-….png. 5 link preview Seatlit (cache may lag). 6 old phone home-screen app name may stay Sidelit until re-added.
Owner by hand: GitHub About description; social preview upload docs/internal/design/github/social-preview.png; store package is Seatlit (not submitted yet, so no withdraw question). KeePass folder rename question open (a rename / b keep).
## CAM9a–f live v0.9.97.230 (#708 #713 #716). JS budget 159→161 kB. Leftover branch claude/cam9b-cameras-beside-game to delete (with five-frames-categories reminder).
Hand tests: 1 cams in frame → rail emojis/⋯/🎮 open on top. 2 side game, no video, camera on → small own window, not covering game. 3 click friend's camera → menu (Pin, Mute for me, Hide for me); hide → back via face in Together card. 4 two people in frame: one ⋮ beside each name, no overlap. 5 phone friend switches app/shade → camera back in a few s. 6 film page 🖼 → note "only in room view".
## Owner: KeePass folder → Seatlit, he'll do it Fri 27 Nov; then update CLAUDE.md §5 'Sidelit' folder name.
## UI6a–e live (#707 #711 #712 #715 #724), CI8 #725 live. Store texts: remove podcasts (lane A follow-up).
Hand tests: 1 volume slider 0% empty / 100% full. 2 empty room, game in video's place then close → start screen back. 3 phone: game card question has Cancel; back button closes it, stay in room. 4 no Podcasts tile/chip. 5 chat Delete for everyone opens on Cancel; Enter twice doesn't delete.
Open owner question: VPN/TURN timing a (after store, fallback-only + brake, needs card) / b after 1.0 / c never.
## SRC4 #719, NX3 #722, CI8 #725 all live. Leftover branches to delete: claude/src4-twitch-kick-sync, claude/nx3-no-extension-sync, claude/ci8-rebalance-e2e, claude/cam9b-cameras-beside-game (+ five-frames-categories, owner).
SRC4 hand tests: a Twitch VOD two browsers play/pause/seek both. b Twitch live pause with Twitch's button → other pauses, play resumes live. c Kick VOD link → dialog says Kick shows only live channels.
## Owner 24 Nov: phone simplification PH5 (games full screen, fixed cams, fix half-visible cam, Five Frames system keyboard, remove broken features; REMOVE list to confirm) — session started.
## PH5 done live v0.9.97.233 (#729 #730). Hand tests (real phone + computer):
1 phone game from 🎮 fills screen, no video/tabs; computer keeps playing. 2 in game 💬 chat + 🎙. 3 leave game → Room tab "join in?" → video back in sync. 4 cams 3–4 devices while watching: whole pictures, faces clear, "+k" with 4+. 5 no video, cams on → big tiles; start video → row. 6 game with cams → fixed row above game. 7 Five Frames tap word → phone keyboard, TR letters, delete, Enter, no zoom. 8 Shorts: ↩ Oda at right end of bar returns to room. 9 sideways fullscreen 💬 → small chat box.
Known: phone harness sideways part fails on main (not in CI) → small card later.
## 25 Nov: audit PR #733 (qa-sweep-25nov, security-review-6, store-readiness). STORE3 lane B (session_015Fyri4z5e7EvCinUpBDufi): #735 merged (listing text), #734 pending (fullscreen guard only in room tabs, use_dynamic_url, R6-1, embed harness). QA25 lane A (session_015Fyri4neK1jFZe5psFQJ5q). Blocker: games-sweep tr/snackBusy htp-open overlap.
STORE3 hand tests: 1 room film page, film's own ⛶ → room fullscreen. 2 normal tab, fullscreen works. 3 submission day: plyr.io, videojs.com, JW demos with extension → video found.
## Owner 26 Nov: NX3 answer = b → window mode removed (card NX5, QA25 session). SRCPICK source picker card. Idea from owner: extension two-tab model (film in separate tab with injected panel, room stays) → design/prototype card EXT10, timing question asked.
## Owner 26 Nov: leaning to two-tab extension before store (b) but wants council+research first → EXT10 research session. STORE submission waits for this decision.
## Owner 26 Nov: extension model — run PNL0 1-hour probe first, then decide (council #748 recommends side panel only, then submit once; store submission postponed, ~4–6 weeks if panel). PNL0 session_015Fyri59ipubbFdMHtwNezR. CLAUDE.md §10 'submitted ~25 Nov' and STATUS STORE2 need updating in next Planner docs PR.
## Owner wants persistent reminders until PNL0 probe tested (reminder 26 Nov 10:00 + every reply).
## QA25 done live v0.9.97.238 (#736–#743). Hand tests: 1 laptop Snack Bar/Five Frames: can type in chat, Join voice visible. 2 iPad upright Snack Bar: Join voice + tabs visible, chat works. 3 phone in voice: "🚪 Leave voice" under video. 4 (obsolete after NX5). 5 camera on → 📷 green. 6 iPad sideways Tic-tac-toe: bigger head buttons "↩ Leave"/"⏹ End". 7 TR Shorts laptop "↩ Odaya dön" full. 8 group photo captions never "…".
Open owner question: camera tiles A equal tiles ~80% fill (rec) / B today's fill rule / C me as normal tile for 4 and 6.
Flake: video-start "slow buffer first frame" 3× → CI card. Branch claude/nx4-hand-card to delete.
## STORE3 done live v0.9.97.238 (#734 #735). Hand tests: 1 film page in room, film's ⛶ → room fullscreen. 2 normal tab fullscreen normal. 3 STORE4 day: plyr/videojs/jwplayer demos video found. CI10 session opened for 3 flakes.
## NX5 #747 + SRCPICK #750 live v0.9.97.239. Hand tests: 1 Chrome w/o extension paste film link → dialog 🧩/Add anyway/Cancel; Add anyway → card with one "🧩 Get the extension". 2 phone/Firefox → "needs extension on a computer", small "Open the site". 3 search box "▶ YouTube ▾" → pick Radio, search, reload → YouTube. 4 keyboard only. 5 phone "▶ ▾" list, placeholder not cut. QA25 hand test 4 obsolete.
## CI10 done (#751–#755), 4 green runs. Leftovers to watch: phone-sideways note flake (run 45723206286), game-proportions wide 2560 lobby <28% (not in CI), Five Frames compact card flake, sea corner tap cause open.
## CAM10 done #756 live v0.9.97.243 (equal tiles, 2 = corner). Hand tests: 1 two people: friend big, you corner. 2 three–five people: equal boxes, 5 = 3+2 centred. 3 ⛶ fullscreen same layout.
## Owner 26 Nov: probe kit confusing → ALT1 card: two real alternative extensions (Alt1 film window, Alt2 film tab) downloadable on extension.html; panel-probe removed. Session started. Side panel not included unless owner asks.
## ALT1 done #757 live v0.9.97.244: alt extensions (window/tab) on extension.html, probe removed. Owner test pending; question after testing: which model (a keep overlay / b Alt1 / c Alt2 / d drop).
## Owner 26 Nov: Alt 1 works; ALT2 card: our trimmed layer in film window (picker, voice controls shared with room tab, Show room, no back-to-room; closing film keeps room+voice). Open: chat/emoji in film window?

## Idea (owner, 26 Nov): Quiz conquest mode (QZC)
- Owner: a conquest mode for Quiz, genre of trivia-conquest games (answer to take regions, battle other players).
  Owner sets the rules himself. Our own map/name/look, never a copy of an existing game.
- Planner draft rules sent; waiting for owner's answers (map, round shape, duel, win). No card until answered.
- ALT2 (26 Nov): #758 drafted (trimmed version); being reworked to full overlay in film window/tab, shared voice via room tab, same cid, "🏠 Show room". Quiz conquest design talk session: session_015Fyri2nKQKT42ojvgCdMon.
- Quiz conquest: PARKED by owner 27 Nov. Add to STATUS "Ideas waiting for the owner's pick": "Quiz conquest mode (basic): map regions taken by questions, attack neighbours, capital; owner parked it 27 Nov 2026, rules not chosen yet. Open choices: map (own island recommended), pawn vs neighbour rule, round style (everyone picks a target + one shared question recommended), catch-up rules, ending (N rounds + early win recommended), mode inside Quiz vs separate table (inside Quiz recommended)." Bigger board-game-like idea kept in owner's planner (Proje Fikirleri). Session archived.
- ALT2 done: PR #758, v0.9.97.245. Full overlay in Alt1 window / Alt2 tab, "🏠 Show room", one voice (room tab) mirrored, same cid (people count persons), closing film keeps room+voice ("🎬 Open the film again"). Lab ext.altLayer. Room JS budget 163 kB. Flake noted: "Voice leave and rejoin" round 15 10.1 s (camera reconnect) once. Hand test = 6 steps (board item alt2).
- ALT3 card (owner 27 Nov): confirm before opening film window/tab; clearer first steps on film page (start video → is it your film / pick it) in all builds; side panel in Alt layer without games. Session session_015Fyri4ynGtfWy6qG1P3yjT. Owner leans to Alt 2 (tab) as default, decision after his Alt 2 hand test.
- 27 Nov owner: drop Alt 1 window; tab model becomes main extension (ALT3 extended, all night, karpathy-guidelines, review doc research/tab-model-review.md). Old in-place overlay kept as alt zip pending owner Q (delete or keep?). GL1 Game Studio session session_015Fyri6VHpjZjnTmf81KtSv: rail no auto-expand during games + game layout pass.
- NOTE: owner's screenshot showed a piracy site as film page; never name it in repo/docs; sessions never open it.
- Owner 27 Nov: old in-place overlay mode DELETED too; one extension = tab model. Update CLAUDE.md §7 extension rule / §8 extension description in the docs batch after ALT3 lands.
- ALT3 PR3 uses EXT_COMPAT 'out of date' notice for old in-place extensions (store never submitted). Fix CLAUDE.md §10 'submitted ~25 Nov' -> postponed.
- Night 27 Nov (until 05:00 UTC): QA26 session_015Fyri5y1uwQUUzcqoSHyUt, Security review 7 session_015Fyri4gBcSruzGcGoERs6D, LOAD1 session_015Fyri2wuMrcsdLpRXjpZbe, THEME9 session_015Fyri6hAhq6hLnhUZcaQGx, + ALT3, GL1. Checks scheduled 02:30, 04:15, wrap 05:05 UTC. After 08:00 Istanbul: owner approval needed to continue.
- Security review 7 PR #761: no high/medium. SEC7-1/2/4 -> ALT3; SEC7-3 moot (Alt builds removed); SEC6-2 + SEC6-4 -> QA26.
- ALT3: #759 live v0.9.97.246 (confirm, first steps, side panel no games); #763 merged (tab = one build, Alt1 gone). PR3 in progress.
- GL1: #760 merged (rail held out while game in frame). In flight #765 Duel layout, #772 Sea Battle + Backgammon, #778 Draw & Guess.
- QA26: #782 SEC6-4/6-2 (privacy retention YouTube 24h/Vimeo 24h/radio 1h/TikTok week; dated Changes). Open: #762 #764 #766 #767 #769 #771 #775 #776 #780.
- LOAD1: #774 load test+doc, #781 clock ping 5 min, #783 fewer writes. First Free limit = DO duration 13k GB-s/day: ~15–50 busy 2-h room evenings/day (60–200 people) talking, ~170 watching. Paid ~0.65 cent/busy room-hour; 100 rooms nightly ≈ 21 $/mo. Burst >30 joins → Planner chose 'busy' + auto-retry (MAX_UNJOINED stays 30).
- Security 7 done (#761, addendum #784), archived. Before any store upload: re-read web-store.md listing + permission justifications for the tab model (opens a tab). Its 'under review' note is stale: never submitted.
- LOAD1 #785 join_busy + retry; e2e join-burst.mjs 45 at once all in; 50/50 in 3.2 s.
- QA26 #769 merged (settings one-time room line muted).
- LOAD1 #783 merged.
- GL1 #778 merged (Draw & Guess canvas gap). FLAKE: 'Voice leave and rejoin' e2e failed again (#772; also #758) — card CI11 candidate.
- THEME9: #786 themes-gaps.md; #768 (hover/contrast all themes AA), #779 (Matinee Join-in readable) merged; #770 rail ink + Ocean, #773 scene blur in CI. Kick 'Remove' danger colour -> QA26.
- QA26 merged #775 (dropped connection says Reconnecting), #780 queue feed ✕ framed, #776 TR wording, #767 web-page dialog buttons one row. Open #762 #764 #766 #771 #782.
- ALT3: #777 PR3 remove in-place mode in CI; PR4 tab-model-review (review doc, first-open cover, SEC7-1/2/4, S1 pause-after-play fix, reloaded room tab refinds film tab, host buttons both tabs, run.mjs tab model). Actions runners jammed (30–40 min queue); main runs cancel each other.
- LOAD1 #781 merged.
- QA26 #791 destructive confirm (kick red), extended to all irreversible confirms; #789 phone kick text, #790 Shorts rail voice/cam state.
- #791 destructive red on: kick, delete for everyone, clear room emoji, stop saving room, home stop saving, reset browser, close/switch table, Classics end match (+#789).
- GL1 #772 merged (Sea Battle + Backgammon). Deploy: no main run finished since v0.9.97.246 — merges cancel running deploys; will land together once merges pause. Check at wrap that final deploy + live e2e green and tag.
- v0.9.97.247 live (#763 tab = one extension). #777, #787 rebased (privacy.html conflict both lines kept), CI queued.
- GL1 #765 merged (Five Frames Duel layout). 4/4 on main; continuing with Quiz/Classics/Last Heart/side games.
- QA26 merged #764 (recap controls 360 px), #766 (search result length on narrow phones), #782. Open #762 #771 #789 #790 #791.
- LOAD1 #774 merged (load test doc + costs.md). #793 docs tables/fallback/alarm; idle table ≈150 GB-s/h → LOAD1 implementing 5-min ping Classics/Sea + slower ghost alarm. Flakes: camera rejoin round, phone Draw&Guess layout.
- ALT3 #777 merged (in-place removed, EXT_COMPAT 2, offscreen permission gone!). #787 CI.
- QA26 merged #771 (recap touch <760 '2 / 2'), #789, #791. Open #762 #790.
- Snack Bar TR overflow 5px returned (games-more on #790) -> GL1. CI11 voice-rejoin flake session session_015Fyri2Vtg9iLPbmnmcUiUy (stop 05:00).
- CI11 #795: real product bug — pair signal limit (L2) refill 2/s starved quick voice rejoin → dark camera until 15 s watchdog. Refill 2→6/s (burst 40). Next Security pass: one-line check of L2 loosening.
- CI11 #795 merged 04:11 UTC; session archived.
- LOAD1 DONE (archived): #774 #781 #783 #785 #793 #794. Free: busy 4-room ≈465 GB-s/h → ~14 two-h nights ≈55 people/day busy; quiet room 38 GB-s/h → ~170 nights ≈700 people/day. Paid: busy room-h 0.65¢, quiet 0.06¢; 100 rooms/night ≈ $21/mo, 1000 ≈ $200/mo. CPU 2–10%, p50 10–40 ms. Ghost alarm: Planner decided leave as is (90 s). Check deploy run 45938489287 (#794+#795) green.
- THEME9 DONE (archived): #768 #770 #773 #779 #788 #786. Left: art placement (Design): Drive-In screen cut 1366, Cinema sconce, Night Express clock hidden 1920, 1001 Nights palm, Neon tubes; Sunset banding; game tile art. Hand tests T1–T5 (Matinee join-in readable + rail brown + warm dim; scene themes blurred in room; Ocean hover/aqua; Moonlit red; games hall What's new colour).
- ALT3 DONE (archived): #759 #763 #777 #787. Hand tests A1–A8 (ask → new tab; first steps 1·Start 2·Is this your film; side panel no 🎮, Show room; one voice; pause right after play syncs; reload room tab still follows; close film tab keeps room/voice; 10 min background still connected). Owner Qs: Q1 faces while watching (A PiP camera window / B cams in film tab / C keep); Q2 room tab empty frame (A big cameras / B film still / C text); Q3 ask before film (A once per room / B every time / C first time on this computer). Store screenshots need renewing. Proposed S2 one connection per person (later).
- QA26 DONE (archived): 13 fixes #762 #764 #766 #767 #769 #771 #775 #776 #780 #782 #789 #790 #791; doc #796 qa-sweep-27nov.md. Hand tests Q1–Q8 (in doc, Turkish). Planner decisions (technical/copy, owner not needed): Q1 host-reload noise → (a) server keeps seat+host ~10 s (card QA27a); Q2 end card → (a) "Up next: …" (QA27b); Q3 copy pass → (a) one small text PR (QA27c). Left: door card over 'Şimdi aç' laptop, TR search placeholder cut 1024.
- GL1 #797 Snack Bar TR 5px fix (counter pic shrinks <460 px); #792 Quiz-only layout (Last Heart part dropped).
- GL1 DONE (archived): #760 #765 #772 #778 merged; #792 Quiz phone + #797 Snack fix open (auto-merge). Hand tests G1–G6. Last Heart phone gap Q: Planner chose A (keep, Stub's spot). Later card: games-sweep iphoneSide/smallSide sizes stale (upright rule); Pixel 7 Duel revealed letters 0 px mini grid.
- 05:06 UTC wrap: tag v0.9.97.248 exists; main run for #796 FAILED (site: 'Phone held sideways' — known flake); #792 run in progress; #797 open. Need: green main → deploy → tag. All night sessions archived.
- OWNER PICKS 27 Nov 08:05: cameras while watching = floating PiP window; room-tab empty frame = keep text + line saying cameras are on (where); confirm = once per room; continue with small work (1–2 sessions). Sessions: ALT4 session_015Fyri4zsG5S7NdQAhq6UmH; QA27 session_015Fyri3dvecUvXJ33i4SFvt. Planner to do docs batch (STATUS/CARDS/archive, CLAUDE.md §7 extension rule → tab model, §8 extension description, §10 store not submitted + offscreen gone) + board update.
- 05:53 UTC: v0.9.97.249 LIVE (all night work through #792). #798 merged. #797 still open. New PRs: #799 #800 #802 (QA27), #801 (ALT4).
- ALT4 DONE #801 (v0.9.97.251): faces PiP from room tab, "📷 Put faces on top" in film tab top bar (Planner keeps A: top bar), room note, ask once per room (altNoAsk:<room>). Lab ext.facesPip. Hand tests F1–F6. Room JS 164 kB budget.
- QA27 DONE #799 (seat+host hold 10 s, SEAT_GRACE_MS, LEFT_CLOSE_CODE 4100; acting host handover now after 10 s), #800 (Up next), #802 (copy pass + TR placeholder). Left: door card over 'Şimdi aç' laptop; TR shortcuts card single-word wrap. Hand tests R1–R4. Both sessions archived. Fri NX3/Cloudflare/domain → Sat 28 Nov 12:30 trigger trig_01MtvYUmtKatPRoDi1iQ4SV9.
