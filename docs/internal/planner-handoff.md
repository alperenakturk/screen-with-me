# Planner handoff

The Planner's working memory, so a fresh Planner session can continue without the old chat (owner, 16 Nov 2026:
"keep contexts small, everything needed must be in the repo"). The Planner rewrites this file at every handoff;
rules stay in `CLAUDE.md`, cards in `CARDS.md` / `cards-games.md` / `cards-proposed.md`, the owner's lists in `STATUS.md`.

## State on 2 Jan 2027, morning (local session, the owner asleep)
- **The list of the early morning is done, nothing of it is live.** Five product pull requests wait for the owner's yes: #1165 (harness: a block holds when the blocked person changes their name), #1166 APP57 (radio and a search beyond YouTube), #1167 APP55 (name and rooms to another phone), #1168 APP23 (Snack Bar, Window Garden, Five Frames in the app), #1169 FROM-APP-2 (five small things on the website).
- **How to merge, after his yes:** #1166, then #1167, then #1168 (each stands on the one before; merge commits, never squashed: `gh pr merge <n> --merge --match-head-commit <sha>`). #1165 and #1169 stand alone. Look at the checks again right before.
- **Tried:** unit tests, types, the local server, harnesses, the app's screens in Chrome with two people at 320, 390, tablet and lying. **Not tried:** the three app PRs on an emulator or a phone (this Mac shows no emulator and nothing was downloaded); real YouTube answers on #1169's "Show more"; a screen reader. Each PR says its own.
- **Next:** the owner's yes; then a try of the app on an emulator or his phone and a new app file for him; after 3 Jan #1139 and the other build-tool alerts of `apps/mobile`. The store, the domain and the privacy review wait until 16 Jan (owner).

## State on 2 Jan 2027, early morning (local main session; the last state of that session)
- **The owner goes on under another Claude account** and deletes the old chat ("everything needed must be saved so that I can say go on there"). First read: `inbox/2027-01-02-local-session-closes.md` and the private folder it names.
- **The picks of 1 Jan (the board), all "first":** for the app APP50 to APP57, for the website the five of FROM-APP-2; the first page "1 Auditorium"; the drawings of the solo games "fine, begin"; the website's two games count the time in the room; one name, "Join voice" / "Sese katıl"; MobSF stays.
- **Built since, each tried on an emulator with a friend on the website:** #1155 TALK-WORD, #1156 GAMES-TIME, #1157 the first page (APP47), #1158 the video over the whole lying phone (APP50), #1159 a friend's camera over the whole screen (APP51), #1160 the mirror before joining voice and the room's sounds in four steps (APP52, APP53), #1161 own emojis and skin tones (APP56), and #1163 the song list with the screenshot reader (APP54; its reader was tried in the finished app against the live site on 2 Jan: nine of nine Turkish songs).
- **Everything is live since 2 Jan 2027 (0.9.97.364), on the owner's word ("yes, all of it"):** #1147 to #1161 and #1163, merged in order, one deploy. No product pull request is open, no question to the owner is open.
- **Next, in this order:** APP57 (radio, a search beyond YouTube), APP55 (name and rooms to another phone), APP23 (the three solo games), FROM-APP-2. After 3 Jan: #1139 and the other build-tool alerts of `apps/mobile`.
- **The app and a local server:** the development build with `APP_ORIGIN=http://localhost:8787`, `adb reverse tcp:8787 tcp:8787` and `android:usesCleartextTraffic="true"` in the generated manifest (then `--no-prebuild`).
- Never two Android builds at once in one worktree: the second breaks the first one's folder.
- Seen, left as it is: somebody alone in a room where nothing was said yet gets one row of emojis instead of the whole tray (the invitation has the chat's place); after the first message the whole tray opens.
- **App file for the owner's phone:** `Moviemigo-2027-01-02.apk` in the owner's own Drive (arm64, public test key: only for the owner), with everything up to APP56.
- Still to do now that #1152 is live: a harness check of a block kept through a name change (see the private hand-over).
- Still never on a real phone, never on an iPhone.

## State on 1 Jan 2027, night (local main session)
- **The owner asked how the app is and what each side lacks, before going public.** The finished app (emulator) was used against the live site (0.9.97.363) with a friend on a computer and one on a phone-sized page: making a room, inviting, search, YouTube in step, Shorts, messages, emojis, voice and camera both ways, a game table, the lying phone, the ticket, settings. No crash, starts in 1.2 to 1.6 s there, 360 MB of memory. All scheduled runs since 29 Dec green.
- **Found:** two real faults of the website's chat (CHAT-KEEP), unhelpful video notices (VIDEO-WHY), see-through windows (CLEAR-WIN), no listening without a microphone (VOICE-LISTEN), a weaker block (BLOCK2); what the app does nicer (FROM-APP); what the app lacks (APP48, APP49). Cards in `cards-proposed.md` and `cards-app.md`; the owner said on 1 Jan: "do them all in order, and put what you have to ask on a board I can pick from". All built by the evening of 1 Jan, one pull request on the other, **waiting for the owner's yes to merge, in this order**: #1147 CHAT-KEEP, #1148 VIDEO-WHY, #1149 CLEAR-WIN, #1150 APP48, #1151 VOICE-LISTEN, #1152 BLOCK2, #1153 FROM-APP, #1154 TICKET1 (split from it).
  Each with a merge commit (`gh pr merge <n> --merge --match-head-commit <sha>`).
- **Open questions to the owner:** the four of 29 Dec (below), the picks for APP49 and FROM-APP-2 ("first / later / not needed"), and one name for one button: the app's "Talk" / "Konuş" or the website's "Join voice" / "Sese katıl" (recommended: the website's, since one can join only to listen). All on the board. Still never on a real phone, never on an iPhone.
- **The owner's board is new since 1 Jan** (https://claude.ai/artifact/NLwkmznSKtnaKiVunruqrS; the old one answers "not found", this session did not delete it). Source on his computer only. He picks there, presses "Copy" and pastes the text into the chat.

## State on 29 Dec 2026, night (local main session)
- **All three groups the owner started on 28 Dec are built**, APP23 and APP47 wait for the owner's word on their drawings. All in main since the night of 29 December, on the owner's word ("merge them all"): #1135, #1133, #1134, #1136, #1137, #1138, #1140, #1141, #1142 and the one that brought this line.
  Pull requests that stand on each other go in with a merge commit (`gh pr merge --merge`): squashed, each next one conflicts with its own older half.
- **Open questions to the owner:** (1) the first page's new drawing: 1 Auditorium (recommended), 2 Door, 3 Sign, 4 Projector (APP47); (2) the drawings of Snack Bar, Window Garden and Five Frames: fine, or what to change (APP23); (3) GAMES-TIME: the website's two games count the time together instead of the film (recommended); (4) MobSF: keep the program (2.5 GB on his computer) or delete it. All four stand on his board, tab "Kararların".
- **Tried in the finished (shrunk) kind of the app on an emulator:** entering a room, chat, sending a picture, voice and camera with the website, sharing the screen both ways, a video file, Vimeo, YouTube, the evening's recap, asking the host for it, the group photo and saving it, a theme, a font.
  Work for one message: about 0.07 s of the processor (0.65 s in the test build), for one flying emoji about 0.1 s plus drawing. **Never on a real phone, never on an iPhone.**
- **App file for the owner's phone:** `Moviemigo-2026-12-29.apk` in the owner's own Drive (arm64, public test key: only for the owner), with everything up to APP46. The same app for the emulator was opened against the live site: first page, joining by link, a room, Shorts, themes, deleting my data. It talks to the live server; the idle minute works once #1133 is live.
- **node-forge** (Dependabot alert, a build tool only) can be updated after 3 Jan 2027: `.npmrc` takes no package younger than 7 days, on purpose.
- **Found, waiting for a pick or a quiet hour:** GAMES-TIME (`cards-proposed.md`).
- A test app that talks to a local server: `node scripts/android.mjs dev` takes `APP_ORIGIN`, but only the debug kind may use an address without encryption; for one try add `android:usesCleartextTraffic="true"` by hand in the generated manifest and build with `--no-prebuild`.

## State on 28 Dec 2026, evening (local main session)
- **The owner's answers on the board:** the store waits ("fine"); the idle minute in games = 1 minute; MobSF = download it and scan. Then: "you can start on these too" for all three groups offered: five small things (APP40),
  what is left of voice and camera (APP41, APP42), the big ones (APP43 pictures in the chat, APP44 videos beyond YouTube, APP23 solo games, APP45 the evening's recap, APP46 themes). Order: as listed. Cards in `cards-app.md`.
- **G9-5 (games' idle minute)** is built for the server, the site and the app (`architecture/reference.md` "the idle minute"); tried on the site and on an emulator.
- **MobSF:** the owner's file of 28 Dec (`-4`) scanned on this computer without a network; nothing to repair in our own code (`research/mobile-app/security.md` §12). Everything else open with the owner is unchanged (below).

## State on 28 Dec 2026, afternoon (local main session)
- **The owner's two messages of 28 Dec, about 13:00:** he likes the app; the upright chat shows messages only, the older above (APP34); how do six people look; "let's add voice and camera to the phone now"; what does the site have that the app lacks; Shorts with "Add" and tags (APP35);
  "why can't we walk through YouTube like that other app?" (APP36).
- **Done, tried on an emulator only:** APP34, 35, 36 (cards in `archive/cards-done.md`). **Voice (APP37)** is built and connects with the website in a browser; it waits for a real phone. **Cameras (APP38)** are built too and were tried with up to three website friends at once (`architecture/mobile.md` "Cameras in voice"); they wait for the same phone.
- **Why not YouTube inside our own window:** YouTube's and Google Play's rules (`research/mobile-app/outside-films.md`); the phone's own browser over the app is the allowed way with nearly the same feel.
- **Measured on the way:** in the test build the room needs 4 to 5 s to lay itself out after the phone is turned on its side, with and without voice; most of it is the unoptimised code. Measured again with the finished build: 1.3 to 1.9 s, with two cameras 2 to 3 s, on an emulator that draws without a graphics chip; nothing to repair before a real phone says otherwise.
- **Which things of the website the app gets next (APP39):** answered in the evening, see above; what was not picked still waits in APP39.
- **App file for the owner's phone:** `Moviemigo-2026-12-28-4.apk` in the owner's own Drive (arm64, public test key: only for the owner), with all of this; it needs no new server. 49 MB instead of 36: the engine for voice and cameras. The finished app was tried against the real site too: a new person's first pages, voice and cameras with three browsers.
- **Found while doing that:** on a new phone without a room the card of a shared link was squeezed to nothing; the light now leaves it its place (`lampAbove` in `ui/fan.ts`).
- Live: everything up to #1132 (0.9.97.362), tests green. Everything else open with the owner is unchanged (below).

## State on 28 Dec 2026, late morning (local main session)
- **The phone app got everything of the owner's request below:** APP16, 17, 18, 19, 20, 24, 25, 26, 27, 28, 29, 30, 32 and 33 are done (pull requests #1124 to #1129 and the one that brought this line; cards with their notes in `archive/cards-done.md`), APP21 "Sounds" waits for the owner's ear.
  All of it was tried on an emulator with scripted friends on a local server, **nothing on a real phone, nothing on an iPhone**. What Android alone has: `architecture/mobile.md` "Outside the app".
- **Two real faults of the room found on the way and repaired:** a late answer to our own small speed step made the whole room play at 1.05x (#1126, live since the morning), and a jump while the room waited for somebody left it paused (#1129).
- **App file for the owner's phone (the one before):** `Moviemigo-2026-12-28-3.apk` in the owner's own Drive (arm64, public test key: only for the owner). Its new parts need the server of #1129. The finished (shrunk) app was tried on the emulator against the real site too: rooms, shortcuts and sounds work there.
- **APP31 (owner's go, 28 Dec, noon):** the website takes part in "Pick together", can start it, and shows and gives a held hand. Tried with the app on the emulator in one local room.
  The first look also saw older cut-off words in the ⠿ picker on a phone ("Herhangi bir fil…" and four lines); not touched, `STATUS.md` ideas.
- **Next step:** what the owner reports from the phone, then step 3 "Voice" once the phone is connected by USB. Everything else open with the owner is unchanged (below, 27 Dec).

## State on 28 Dec 2026, early morning (local main session)
- **The owner's request of 28 Dec, 05:13:** work on the app until 11:00 without questions: the picked cards, what the site has and the app lacks, categories, motion,
  name and privacy right everywhere, what differs on iPhone and Android (researched and written down). No store, account or money steps.
- **APP15 (a roll of tickets between two Shorts)** is done in [#1123](https://github.com/alperenakturk/screen-with-me/pull/1123), tried on an emulator only.
- **APP14 (the video stays above a board)** is done in [#1122](https://github.com/alperenakturk/screen-with-me/pull/1122), tried on an emulator only.
- **MobSF** has its record in the owner's tool box (28 Dec). Everything else open with the owner is unchanged (below).

## State on 27 Dec 2026, night (local main session)
- **SYNC5** (#1118) is live (0.9.97.352): joining a paused room starts the video for nobody any more. The owner's go: 27 Dec.
- **The owner answered all 29 questions of the page of choices.** Written down: `design/mobile-app.md` §9 (every pick), `STATUS.md`, thirteen cards APP11 to APP23 in the new `cards-app.md`
  (all APP cards moved there from `CARDS.md`). HOST2, PARTY1 and APP5 are done and in the archive.
- **APP11 (the light) and APP12 (coloured names, chat like subtitles)** are done in #1120, tried on an emulator only. The owner has an app file with both (27 Dec, own Drive).
- **APP13 (icon, first screen, invitation)** is done in [#1121](https://github.com/alperenakturk/screen-with-me/pull/1121), tried on an emulator only.
- Open with the owner, unchanged: the phone by USB, `WIPE_TOKEN`, ten hand tests on the board, the lawyer's ten questions, 2FA and contact e-mail of the publisher account, Edge Partner Center,
  `moviemigo.com`.

## State on 26 Dec 2026, evening (local main session)
- **SYNC4 (the owner: "fix it then"):** a press on our own play button counts while YouTube loads. This file came with its pull request.
- **Found on the way, for the owner's go:** SYNC5 (`CARDS.md` Proposed): joining a paused room can start the video for everybody.
- **The app for the owner's phone:** a release build of main (40f392b2, arm64, public test key, so only for the owner) is in the owner's own Drive;
  the owner tries it. What the owner reports goes first.
- Live: 0.9.97.350 (everything up to #1116), tests green. The open questions to the owner are unchanged.

## State on 25 Dec 2026, noon (local main session; the owner's computer goes off after it)
- **Shorts in the app (APP7) has its pull request** (this file came with it): Shorts joined with #1111, plus "Next" only for whoever may
  steer the room. App tests and `npm run room` pass against a server with HOST2.
- **HOST2 (#1113):** host mode covers the next video too (site, server; card in `CARDS.md`).
- **#1114, tests only:** `game-windows` failed on main and on #1112 with the same three Snack Bar checks; the harness pressed the button of
  "Video ended" instead of the game's own question. `site-more` may take 25 min now (a slow runner was cut off at 20).
- **In main:** #1111 (the app's party lights, pins, film time), #1112, #1113, #1114. Live at 12:20: 0.9.97.348 (party lights and HOST2); #1112 comes
  with the deploy after it.
- **Next step:** see that the Shorts pull request is in main and that the last deploy is green; then the owner's phone by USB, then step 3 "Voice".
- **The date sweep of 25 Dec was red** (it ran before #1114, with 1 Feb 2027 as the day): card SNACK-DAY, repaired in #1135.
- **Found on the way, for the owner's go:** SYNC4 (`CARDS.md` Proposed): in a paused room a press on our play button can be lost while YouTube loads.
- The open questions to the owner are unchanged: under "morning" and 24 Dec.

## State on 25 Dec 2026, morning (local main session)
- **The owner approved the four proposals for the app** (they are in `STATUS.md` and `design/mobile-app.md` §9: app id
  `com.moviemigo.client` once the domain is his, "Arkadaşının yanına otur.", the undrawn screens stay, games inside "Add") and
  asked for a night of design work on the app and for new things on top of what the site has, until 07:50.
- **In main:** #1108 (dock-fix check, tests only), #1109 (the app's design pass: seats, dock, reaction tray, question card, the ticket after an
  evening, APP8), #1110 (party lights on the site and server, PARTY1). **Open, in the order they go in:** #1112 (the site's film time
  shows the picked minute; a Sea Battle check follows the shuffled fleet), #1111 (party lights, pinned moments and the film time in the app, APP8 /
  APP9 / APP10, and what a fresh look at the pictures found). Both hold main as of #1110.
- 📱 **Shorts in the app (APP7) is finished on the emulator**, no pull request yet: `claude/app-shorts-next` = Shorts joined with #1111 (its state `dd9d8ed9`).
  Once #1111 is in main: a new branch from main with only `git diff dd9d8ed9 claude/app-shorts-next`, tests, PR. A room rule on the server that this
  work turned up was told to the owner in the chat (25 Dec); the session's own handover note has it.
- #1111 also makes the sources check wait for the queue's count (it failed once in CI after a fixed 0.8 s; whether the count was late or lost is
  not known: if it fails again after 5 s, it was lost, look at the site). Film time was seen starting the video by itself on the emulator.
- **Not tried yet:** the lights' smoothness on a real phone (measured only on the emulator: eight small steps a second), an iPhone.
- **Open with the owner:** everything under 24 Dec.
- **Next step:** merge the two and watch the deploys of #1110 and #1112; then Shorts; then the owner's phone by USB.

## State on 25 Dec 2026, night (local main session)
- **Five pull requests from the owner's "yes, fix them" and "go on with all the work" (24 Dec), each green, tried together; all live (0.9.97.346).** #1101 EC2 + CI17 ("Video ended" over Settings, the shaky checks), #1102 E9-9 (the extension keeps the site's
  settings in its own database, behind its background), #1103 wrangler 4.177.0 (`npm audit`: 0), #1104 CI14 (the "Join voice"
  press right after the film page comes back; the `e2e` job was at its 20 min limit, three site checks moved to `site`),
  #1105 GL10 (side games). Merged in this order, #1101 first (25 Dec); this file's PR (#1106) goes last.
- The phone app's step 2, Safety (APP6), is on main (#1100). 25 Dec, the owner: "get approved what needs approval, have it go on":
  the app's session goes on with step 4, Shorts (the approved spec's order while his phones are not connected). Asked him again:
  app id, the first screen's Turkish sentence, the three undrawn screens, the games button, MobSF. The study's session is
  archived at his wish (its notes are in its private repo).
- Two checks that failed now and then have no found cause (ROOM2's hang, the Classics switch): a time limit and evidence lines.
- In the owner's main checkout `scripts/harness/garden/garden-*.png` show as modified (a harness wrote over them); #1105
  takes them out of git, so `git pull` stops there until they are restored (`git checkout -- scripts/harness/garden`).
- After #1102 is live the owner updates the extension in his Chrome once; his settings move over by themselves.
- **Next step:** Ready holds only what waits for the domain or the owner (NAME6, YTQ1); without him: EXT-SHADOW (`CARDS.md`
  Proposed) and the low cards of `cards-proposed.md`. The open questions to him are under 24 Dec.

## State on 24 Dec 2026 (local main session)
- **Name, domain, store:** the product is Moviemigo (NAME6). The owner has not bought `moviemigo.com` yet; after it:
  `custom-domain.md` steps, contact e-mails, `check-yt-audit.mjs`, YTQ1, new store shots, then the submission (only the
  owner submits). Review 9 (SEC9, 22 Dec) was the last check before the store.
- **The phone and tablet app** (`apps/mobile`, cards APP1, APP3, APP4, APP5): the design document is approved (23 Dec).
  Two own sessions work on it, both started from the main one: 📱 the app (step 2, Safety, since 24 Dec afternoon) and
  🎮 its games (Five Frames Duel #1093, then Sea Battle). No APK goes to anybody before step 2 is done, and the owner
  hands it out himself.
- **24 Dec, the site:** live is 0.9.97.342: SYNC2 (#1083), CI16 (#1090: two checks of the red date sweep are steady) and
  SYNC3 (#1091: a pause pressed right after someone else's jump on YouTube counts). Review 9's low findings are closed for
  the server and the room page (#1092) and the extension (#1094); the games' are open (`cards-proposed.md`). EXT-FIX3
  (#1095): one extension was sometimes taken for two right after its install.
- **Open with the owner (never answer these for him):**
  - his page of choices for the app, 29 questions, no answer yet (`design/mobile-app/choices/`): each answer goes into
    `STATUS.md` and `design/mobile-app.md` §9, each chosen idea gets a card; "where do the games open" goes to the games
    session, "first words", "undrawn screens" and "app id" to the app session;
  - his Android phone by USB for the proof on a real phone (`research/mobile-app/device-test.md`);
  - how long a silent player may hold a turn in Sea Battle and the Duel (review 9, G9);
  - `WIPE_TOKEN`, the ten hand tests on the board, the lawyer's ten questions (`security-review-legal-2.md` §7), the
    publisher account's 2FA and verified e-mail, the Edge Partner Center account.
- **24 Dec, evening:** #1094–#1097 are live. The owner: "yes, fix them now" for the checks that failed now and then (CI17) and for "Video ended"
  opening over Settings (EC2): `claude/steady-tests`; what was found and what was not is on the card (`archive/cards-done.md`).
- **Next step:** E9-9 (`cards-proposed.md`), GL10, the `ws` update through miniflare.

## State on 18 Dec 2026 (rename to Moviemigo + launch-ready pass, local main session)
- **Name: Moviemigo** (owner, 18 Dec; NAME6 #1045). Repo name, live address, storage keys, extension id kept on purpose.
  GitHub description and topics updated; README + new shots #1047; banners and social preview redrawn (the owner
  uploads `docs/internal/design/github/social-preview.png` in Settings → Social preview by hand).
- **Launch-ready pass (owner: "as if it launches tomorrow"):** English copy #1049, Turkish copy #1051 + #1052,
  privacy review applied #1050 (Workers invocation logs off), archive.org extension fix #1048 (real-sites.mjs: plyr,
  hls.js, MediaElement, archive.org, TED, Wikimedia pass in real Chrome; video.js demos are sub-60 s clips by design).
- **Board:** only the owner's own hand tests remain (everything Claude tried was removed, 18 Dec).
- **Answered 19 Dec:** the invite preview follows the inviter's language (owner: "Turkish in Turkish, English in
  English"), card OG1.
- **Owner's to-dos:** after the deploy, Cloudflare → Workers → screen-with-me → Logs: confirm no line carries an IP
  (closes CF-8); a test mail to the contact inbox; buy `moviemigo.com`; then new store shots and the store submission
  (`docs/internal/launch/linkedin-and-store-draft.md` is a draft, nothing decided). Lawyer items: #1050 body (L1–L12).
- **Next step:** new store screenshots after the domain move; NAME6 stays in Ready until then.
- **Night of 18 Dec (after the pass):** #1036 date sweep fixed (#1054, CI15: a playing room waits for the server's
  clock before it seeks or plays); CI14 guard (#1055: Uptime starts Tests for a main commit with none) + a diagnostics
  line for the film-tab re-join flake; N7 (#1056: the LEGAL2 data map is the record of processing). GL10 re-checked
  (card). A review of #1048: a player that rebuilds its video outside the hole left it unpicked; page `/rebuild`
  reproduced it in CI and `asPageShows` now checks `currentVideo?.isConnected` (#1057).
- **Files in the owner's checkout, for him to decide (nothing deleted):** a tracked folder `undefined/` (12 theme
  screenshots, gece / matinee / sinema hall, garden and snack how-to, phone backgammon) came into the repo with commit
  `ccc86892` (#1005, 15 Dec): an ad hoc screenshot script whose output folder variable was undefined wrote
  `undefined/<theme>-<screen>.png`; no script in the repo writes those names now. Proposal: `git rm -r undefined` in a
  PR. The root `*.png` files (`real-sites-test-*`, `ext-fs-test-*`, `film-tab-test-*`, `film-help-*`) are the
  extension harnesses' screenshots, git-ignored. `scripts/harness/garden/garden-*.png` show as modified because the
  garden harness writes over these tracked files.
