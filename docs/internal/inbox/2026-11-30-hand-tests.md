# 2026-11-30 Hand tests on live (local session, Claude in Chrome + built-in browser)

- Done: live site v0.9.97.25x tested on a Windows laptop. Person A = the owner's Chrome (Claude in Chrome, viewport
  1568×703, theme Neon, then Matinee, set back to Neon at the end); person B = the Claude desktop app's built-in browser
  (800×600, English UI, no extension). Room created for the test, YouTube demo films (Blender open movies). No product
  code touched. Dailymotion Studio checked (below). Screenshots in `docs/internal/inbox/shots/`.
- Hand tests (board id, then STATUS number where there is one):
  - gl3a PASS: Classics picker is a 3×2 grid of big cards, no big empty bands above or below.
  - gl3b PASS: score box ends at the last name; three big jokers bottom right with short lines; 50:50 hid two wrong
    answers and then reads "Kullanıldı"; after answering, ×2 reads "Şimdi bas: bu cevap iki kat". Not done: the
    `quiz.crowd` Test Lab hook.
  - gl3c PASS: Sea Battle placing panel: score, wide "Bota karşı oyna", Stub's waiting line, ship styles (they change
    the ships), Karıştır / Döndür, Hazır. Not done: Last Heart buttons.
  - gl2a PASS: Five Frames opened as a free window with no jump (two captures right after the click were identical).
    Not done: Duel reload.
  - gl2b PASS (Reversi only): seat reads "Alperen (sen)" in full, disc count under it. Not done: Draw & Guess hint.
  - qa27r / 47 PASS: host reloads with B inside: no left / host / joined lines, still host (crown, ✕ buttons).
  - qa27b / 48 PASS: with "Video bitince sıradakine otomatik geç" off, the end dialog shows "Sıradaki:" + the next
    title; "▶ Başlat" starts it. (With the switch on, the next video starts by itself, as designed.)
  - nx5 / 49 PASS (browser without the extension): "🧩 Get the extension", "Add anyway", "Cancel" on one row; Add anyway
    gives the site name, one line and one "🧩 Get the extension".
  - srcpick / 50 PASS: "▶ YouTube ▾" → Radyo → "jazz" lists stations; reload is back to YouTube; keyboard only
    (Shift+Tab, Enter, ↓, Enter) switches to Vimeo and returns focus to the box. Not done: phone.
  - theme9 / 53 PARTIAL: Matinee rail is warm brown, "Join in?" over the closed video readable, dialogs dim warm.
    FAIL inside Matinee: the Quiz end card's podium names and scores are dark text on the dark card, unreadable
    (`shots/2026-11-30-quiz-end-matinee.png`). Other themes not checked.
  - qa26a / 54 PASS (Neon): our own "Sam odadan çıkarılsın mı?" dialog, "Çıkar" red (rgb 255 77 109), Cancel focused,
    Enter keeps Sam. Not done: Matinee, chat "Delete for everyone", Reset.
  - qa25w / 55 FAIL: A opened Five Frames (side game) at 1568×703: its free window sat over the top of the side panel
    and covered "Sese katıl" (only its left edge showed). B's fresh window at 800×600 did not cover it, so the
    position may be one remembered in A's browser; still, the rule says it never covers Join voice.
    `shots/2026-11-30-five-frames-covers-voice.jpg`.
  - vs2a / 1 PASS (partial): A seeks far ahead, B lands on the same second (6:28 / 6:28), nobody pulled back. Not done:
    a seek within 0.5 s of play, Twitch, slow computer.
  - set1b / 3 PASS (2 of 4): reloaded empty room: cursor in the search box; B joining a playing room: no cursor, Space
    pauses for both. Not done: friend adds a video while the cursor is in the box. Note: right after creating a room
    (name card → "Odaya gir") focus was on a hidden `.invite-copy` "Kopyala" button, not the search box; after a reload
    it was in the box.
  - slot1 / 4 PASS (partial): a table in A's frame unloads only A's video, B keeps playing; closing it shows "Oda şu an
    … izliyor. Sen de katılır mısın?" + Katıl. Not done: 🪟 pop-out prompt, ⋯ → Close the video, fullscreen.
  - ux7 / 11 PASS (kick part): our own dialog with the friend's name; Cancel keeps them. Not done: Remove, camera text.
  - gn2 / 25 PASS: "Açık bir Amiral Battı masan var. Kapatıp Bilgi yarışması masası açalım mı?"; Oynamaya devam keeps
    it; Kapat ve aç opens Quiz and B's chat card says "The table closed"; Quiz head "Bilgi yarışması · Alperen açtı"
    not cut at 1568.
  - qz9 / 26 PARTIAL: big loss line shown to B ("Not your round this time. One more?"), two-player podium centred.
    FAIL: the end card does not cover the lobby: "▶ Yeni oyun" and "2 kişi hazır" show below the card in both
    browsers (`shots/2026-11-30-quiz-end-matinee.png`). Close-loss line not tried.
  - gc2a / 32 PASS (partial): Tab-focused "Masadan kalk" + Enter opens the question with "Vazgeç" focused, Enter again
    keeps you in. Mashing letters, digits, Space, Esc, Tab: the game stayed, but afterwards A's Quiz was in a free
    (popped-out) window instead of the video's place; probably a shortcut key among the mashed keys. Check whether a
    key should pop a table out while a game has focus.
  - gc2c / 33 PASS (partial): Turkish Five Frames accepts "zübük", refuses "küvez" ("Not in the word list"). Tried
    in B's browser so the owner's own daily game stays untouched. Not tried: küvöz, evden, gelip, Draw & Guess.
  - ui6d / 31 PASS: "🔍 Video ara" grid and chips have no Podcast.
  - ui6e / 31 PASS (kick part only): Cancel is focused. Chat delete not tried.
  - name4 / 34 PARTIAL: tab title and logo say Seatlit. Settings → Font: the first option is "Cihazımın yazı tipi",
    "Seatlit" is second. The test says "the first choice is Seatlit"; Planner to decide whether that is a FAIL.
  - ap1 / 27 SKIPPED: after F5 the owner's Chrome allowed autoplay with sound on this site, so the muted case and its
    pill never appeared (the pill stayed hidden, correctly).
  - qz10a SKIPPED: not played, to keep the owner's own daily word (#30) untouched in his Chrome.
  - qz10b SKIPPED: only a 5-question game; question 2 was a birth-year one, nothing back to back.
  - tab1–tab6 / 40–45, store3 / 46, ext9c / 16, name4ext SKIPPED: the Seatlit extension is not installed in this Chrome
    (the room shows "Eklentiyi kur"). Owner must install it (below).
  - cam*, vc2*, rc3, rc4, cam10, cam8, cam7, ci11 (voice / camera) SKIPPED: need a microphone / camera permission and a
    second device.
  - qa26b / 54 Wi-Fi part SKIPPED (no network switch). All 📱 phone and 📲 tablet items SKIPPED.
  - Not reached: gl1, src3box, src4a–c, dg3, dg4, qz8, cam9*, ui6a–c, the 📦 earlier group.
- Other findings (not on the board):
  - Quiz shows another player's pick before the reveal: in B's view A's avatar sat on answer C while the timer still
    ran (5 s) and B had not answered (`shots/2026-11-30-quiz-pick-visible.jpg`). Fine if intended, else it gives the
    answer away.
  - Quiz answers break mid-word in a 800×600 window: "Saplarınd|an", "Tohumları|ndan", "Köklerind|en"
    (`shots/2026-11-30-quiz-word-break.jpg`).
  - Five Frames on-screen keyboard jumps ~37 px when the line "Five letters, please" / "Not in the word list" appears
    or goes, so taps land on the wrong keys (it happened to me twice). `shots/2026-11-30-five-frames-kb-message.jpg`
    (line shown) vs `shots/2026-11-30-five-frames-kb-no-message.jpg`.
  - Repo: `main` has a folder literally named `http:/localhost:5300/video.webm/` (iPhone-13.png, iPhone-SE.png,
    1366-*.png, cam4-*.png …). `:` is invalid in Windows paths, so `git pull` on Windows fails with "invalid path" and
    a local session cannot check out `main` (this report was read from `origin/main` with `git show` and uploaded through
    GitHub's web upload instead). Suggest deleting the folder
    and ignoring `http:/`.
  - Known, already in work: the "Alperen masayı kapattı" note shows top left over the logo (ROOM1 #813); "opened a
    table" appears twice in chat (system line + card; for B a card + a bottom banner) (GL4).
  - Observation: after the host's reload, the earlier "opened a table" lines were gone from the host's chat.
- Dailymotion (NX3): the owner's account is signed in. Studio's menu has Yükle, Medya (Video, Çalma listeleri),
  Analizler, Ödemeler, Ayarlar (Hesap, Legal, Bir özellik önerin, Theme, Oturumu kapatın); there is no Players section.
  Opening `/partner/<id>/embed/players` directly redirects to Account → Edit profile. So this free account cannot create
  a Player: no Player ID. Nothing was changed in the account.
- Extension round (same day, after the owner installed the extension in Chrome):
  - tab1 / 40 PARTIAL: in a new room, "Şimdi aç" with a film-page link (plyr.io demo) asked at once with our own dialog
    "Film yeni bir sekmede açılacak · Odan sohbet ve seste burada kalır. Tamam mı?" (Vazgeç / 🎬 Filmi aç): PASS.
    After "Filmi aç" the tab the room was in showed plyr.io, and Claude in Chrome's tab group held no room tab any more.
    Whether the room stayed in its own tab outside the group, or the room tab itself was navigated to the film, could
    not be seen. Owner to check once: does the room tab stay open next to the film tab?
  - Rest of 40–46, 16 SKIPPED: tool limit, not a product bug. The film tab carries our overlay as a
    `chrome-extension://` frame, and Claude in Chrome refuses every screenshot, click and script there ("Cannot access a
    chrome-extension:// URL of different extension"). Extension tests stay hand tests for the owner, or run in the
    cloud harness (`scripts/harness/embed/run.mjs`).
  - Retry (owner asked): same room, "Filme git ve birlikte izle": no question this time (tab6 / 45 first half PASS),
    but again the room's own tab (same Chrome tab id) went to plyr.io within 1 s, and Back in that tab brought the
    room page back. So the room tab itself was navigated; no film tab opened beside it. The page reported extension
    0.9.97.257, kind "tab", compat 2. `background.ts` `altGo` only ever opens the film with `chrome.tabs.create`
    (index + 1, `openerTabId`) and the site has no same-tab fallback, so the cause may be Claude in Chrome's own tab
    group / window (the tab is driven from an automation group) rather than the product.
  - tab1 / 40 room-tab part PASS (owner, by hand, normal Chrome window): "the room stays, the film opens in a new tab,
    no problem". So the same-tab navigation above happens only under Claude in Chrome's automation group: not a
    product bug, nothing to fix.
  - set1b note withdrawn: right after "Odaya gir" in an empty room the invite dialog opens by itself (setting "Odada
    yalnızken davet penceresini aç", on by default), so focus on its "Kopyala" button is by design.
- Owner must:
  - Run the extension tab-model tests (40–46, 16) by hand; a local Claude in Chrome session cannot drive pages under
    our overlay.
  - Voice / camera, phone and tablet tests remain his.
  - The GitHub CLI token on this computer is invalid (`gh auth login` needed); this PR was opened from the browser.
  - NX3 decision: Dailymotion b needs a Player ID this free account cannot make → c (creator hosts) or a paid / partner
    Dailymotion account.
- Open: the items marked "Not done" / "Not reached" above.
