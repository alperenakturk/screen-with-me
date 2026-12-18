# Planner handoff

The Planner's working memory, so a fresh Planner session can continue without the old chat (owner, 16 Nov 2026:
"keep contexts small, everything needed must be in the repo"). The Planner rewrites this file at every handoff;
rules stay in `CLAUDE.md`, cards in `CARDS.md` / `cards-games.md` / `cards-proposed.md`, the owner's lists in `STATUS.md`.

## State on 18 Dec 2026 (rename to Moviemigo + launch-ready pass, local main session)
- **Name: Moviemigo** (owner, 18 Dec; NAME6 #1045). Repo name, live address, storage keys, extension id kept on purpose.
  GitHub description and topics updated; README + new shots #1047; banners and social preview redrawn (the owner
  uploads `docs/internal/design/github/social-preview.png` in Settings → Social preview by hand).
- **Launch-ready pass (owner: "as if it launches tomorrow"):** English copy #1049, Turkish copy #1051 + #1052,
  privacy review applied #1050 (Workers invocation logs off), archive.org extension fix #1048 (real-sites.mjs: plyr,
  hls.js, MediaElement, archive.org, TED, Wikimedia pass in real Chrome; video.js demos are sub-60 s clips by design).
- **Board:** only the owner's own hand tests remain (everything Claude tried was removed, 18 Dec).
- **Open question to the owner (ask again until answered):** the invite link preview (og:title / og:description in
  `apps/web/index.html`) is English for everyone since #1049 ("I saved you a seat 🍿 · Moviemigo"). Options: keep
  English (English-first rule) / back to Turkish.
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

## State on 17 Dec 2026 (night run NIGHT2, local main session)

**The night (card NIGHT2):** every board item tried in five lanes plus Android 16 (emulator), Firefox, WebKit, Edge,
Brave and Opera (installed tonight). Report `docs/internal/qa/night-17dec.md`. Fixes #1023–#1032 (+ #1033, a check
#1027 added that turned main's e2e red in Turkish). The owner's board (Artifact) is updated: passed items moved to the
"🤖 Claude denedi" group, notes on the rest, five decisions asked:
1. "Boş kalan oda: herkes çıkınca oda videoyu bitirmiyor, durduğu yerde bekletiyor; dönünce '▶ Devam et' çıkıyor.
   Böyle kalsın mı, yoksa video süresi dolunca sıradakine mi geçsin?" (keep (recommended) / move to the next).
2. "Dik tablette yan oyunlar … nereye açılsın?" (over the Queue / People column (recommended) / keep over the chat).
3. "Telefonda Beş Kare: kelime seçici 🔥'ün altında kendi satırında. Böyle kalsın mı?" (keep (recommended) / beside 🔥).
4. "Telefonda arkadaşların sesini kısıp açan 🔊 yok. Eklensin mi?" (no need (recommended) / add).
5. "Telefonda Balkon temasında Büfe açık renkli. Uygun mu?" (fine (recommended) / the night look).

**Name:** the finalist vote is open (STATUS "Name finalists"); nothing is bought before it ends.
**Day follow-up (17 Dec):** Twitch never started in the room: Twitch refuses to play while anything covers its frame;
fixed in #1037 (layers kept off the frame, its own pauses stay local). Android emulator checks t98-cam, cam9e, cam7,
vc6 passed on live. Report section "Follow-up on 17 Dec". **Next:** the owner's answers; check Twitch on live after
#1037 (two people, VOD 2960555530); Kick live and a real TikTok link; fc1 as a card; the Opera film-tab relay (after
the store); the room-idle candidate fix only if the owner sees it again.

## State on 15 Dec 2026 (night run NIGHT1, local main session)

**Name (18 Dec update):** Moviemigo, final; NAME6 renamed the product; the owner buys `moviemigo.com` and submits to
the store soon (task queue). **The night (card NIGHT1):** PRs #1008–#1014, report
`docs/internal/qa/night-15dec.md`, inbox note `inbox/2026-12-15-night1.md`. The extension was the focus (owner: "the most
important part, check every failure case"): every embed harness passes on Windows (Chromium, Edge, Brave); new
`real-sites.mjs` (legal demo players + local page shapes, the local ones in CI). Fixed: web-component players
(archive.org), blob frames, closed shadow roots (card EXT-FIND done), "film page didn't open" for a site that is down,
an HTTP-error page (404) says so, Brave's camera window, extension FAQ. CI's `game-windows` jump (Snack Bar, Linux
only) was reproduced under Linux Chromium in WSL (`scratchpad` script; see the report) and fixed.

**All six answered the same morning (owner, 15 Dec; `STATUS.md` "Owner's decisions (15 Dec 2026)"):** 1 link row in
the peek, 2 the default font first, named "Default" (not the product's name), 3 one counting line, 4 keep 60 s, 5 the
ranking list (closed), 6 the cloud Planner stays for now and then; its daily check runs again, read-only (owner, 15 Dec). Built in PR
`claude/night-picks`. The questions as asked:
1. "Sinema modunda ⠿ Kaynaklar düğmesine ulaşılamıyor: üst kenar şeridi bağlantı satırını da göstersin mi, yoksa bu adım
   kalksın mı?" (options: show the link row in the top-edge peek (recommended) / drop the step).
2. "Yazı tipi listesinde Moviemigo en üstte mi olsun?" (Moviemigo first (recommended) / keep "my device's font" first).
3. "YouTube Music listesi 16 sohbet satırı yerine tek satır '16 şarkı eklendi' mi yazsın?" (one line (recommended) / keep).
4. "60 saniyeden kısa videolar reklam sayılıyor; böyle kalsın mı?" (keep (recommended) / lower to 30 s).
5. "10. oyu verenin '3, 14, belki 11' sayıları sıralama listesinden mi okundu?" (yes / no, the 22-name list).
6. "Buluttaki günlük kontrol (trig_01YZe3WWdVSZWtzGr8GNwPNM) dursun mu?" (stop it and archive the cloud Planner
   (recommended) / keep).

**Live:** 0.9.97.310 (#1009 / #1012 / #1013 / #1014 deploying as the next number at the end of the night). Open PRs: #1017
(this docs PR, auto-merge), Dependabot ones and #43 / #970 (old). Background: nothing.

**Next (Planner's call):** EXT-SHADOW (overlay in a closed shadow root), GL10, CI14; the tablet first-tip overlap (low);
NAME6 after the owner's week of asking about the name.

## State on 14 Dec 2026 (handoff 11: cloud → local; cloud Planner session_015Fyri4EGtFotG8TasGTBoP)

**From now on the owner works locally** (CLAUDE.md §4): one main session wears every hat; start with the `resume`
skill, end with `wrap-up`. Speak Turkish to the owner, plain, no flattery; ask with clickable choices and plain text;
re-ask an open question at every reply.

**Live:** v0.9.97.308. No other session running. Open PRs: only old Dependabot ones and #43 (old name-ideas branch).

**Done since handoff 10 (all in `archive/cards-done.md`):** music lists (MUS2, MUS3, MUS5, MUS6, YT-SONG30), Sources
picker in the middle (SRC-DOCK), the video docked beside games (DOCK2, DOCK-FIX), tables only big (GW-EVAL, GW-BIG),
ROOM-IDLE, VIDEO-LEAVE, QUIET-START, STREAM-CARD, CAM-FILM, RAIL-ALWAYS, MUS-UI, JS1 (room JS 148 kB), ROOM-POLISH,
SNACK-CI, CAM-TABS (call window on every tab switch, one toggle in ⋯), STORE5, GL11.

**Open with the owner:**
- Name: Moviemigo (owner, 18 Dec), renamed by NAME6. Then the "day of the name" order in
  `docs/internal/youtube-audit/README.md`: buy the domain, move, YTQ1 submission, store submission.
- Not yet confirmed: the 10th voter's numbers "3, 14, maybe 11" were read from the ranking list (Screen Tonight,
  Moviemigo, Moviemigo), not the 22-name list (Sofaduet, Movie With You, Screen With Us). Ask once more.
- His to-dos (`STATUS.md`): the board's hand tests ("6 Aralık" and "12 Aralık" groups; CAM-TABS needs a friend and
  Chrome), `WIPE_TOKEN`, Cloudflare / Google Cloud checks, legal reading before the store.

**The cloud Planner stays (owner, 14 Dec 2026: "stay online too"):** session_015Fyri4EGtFotG8TasGTBoP and its daily
check `trig_01YZe3WWdVSZWtzGr8GNwPNM` keep running. The local main session leads; the cloud one pulls `main` before
every answer, and the two never edit `STATUS.md`, `CARDS.md` or this file at the same time (the one that starts first
says so in the chat; the other waits or works on a different file).

**Next work after NAME5 (Planner's call):** Proposed `EXT-SHADOW`, `EXT-FIND`, `GL10`, `CI14`; the "Ideas waiting"
leftovers in `STATUS.md` (7 and 13 Dec first looks). The board Artifact: https://claude.ai/artifact/NWZG7GLH4JzAnZt1rNgrJo
(newest group "🆕 Önce bunlar: 12 Aralık işleri"); if a local session can't edit it, add hand tests to `STATUS.md`
"Owner's hand tests" and tell the owner.

