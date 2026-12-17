# QA sweep, 27 Nov 2026 (night UI bug hunt, card QA26)

Role: 🔨 Developer, lane A. A night pass over the site and the room page on a local build of `main` (`1183525` and
later), looking for bugs a person would see; each real bug fixed in a small PR. Out of scope tonight (other sessions):
the extension and the film-page overlay side panel (ALT3), game layouts and the rail's auto-hide (GL1), themes
(THEME), server load code (LOAD).

**How:** `npm run build` + `wrangler dev` with the lab flags, the film server with an 11-min test video;
`scripts/shots.cjs` (EN: 33 screens × laptop, desktop, upright tablet, iPhone 13, 360 px Android, sideways iPhone;
TR: 20 screens × laptop, tablet, iPhone 13, 360 px) reviewed by fresh subagents with only the pictures; own Playwright
walks with 2–3 people (EN laptop + EN iPhone + TR 1920): join, play a file, chat, queue three links, reactions,
kick, reload a guest, take a guest offline 8 s and back, reload the host; every top-bar dialog opened and closed with
the keyboard (focus goes in and comes back), each phone tab visited on an iPhone 13 and a 360 px phone with a scan
for clipped text, buttons off screen, page-wide scroll and targets under 24 px.

Severity: **bug** (broken or against a §6 / §7 rule) · **ux** · **polish**. Setup artifacts were dropped: empty
YouTube thumbnails and a black YouTube player (YouTube blocked here, CI4 stand-in), the Test Lab camera window over
the empty frame (`camera-grid` / `camera-5` force the window; real cameras go into an empty frame since CAM8, as
answered in #756), no camera window on phones (phones use the camera row), a "Moviemigo was updated" note in a few
shots (the site was rebuilt while the shots ran).

## Fixed tonight

All PRs below are merged (13 fix PRs, plus the SEC6 docs PR #782); each has a harness check in CI.

| Id | Sev | Where | What was wrong | PR |
|---|---|---|---|---|
| Q27-1 | bug | chat · phone (and computer) | Once the chat scrolls, message text ran under the floating "Show / Hide activity" pill | #762 |
| Q27-2 | bug | recap show · 360 px phone, host | The touch-sized control row was wider than the screen: Pause and ✕ cut at both edges | #764 |
| Q27-3 | bug | search results · 360 px phone | The meta line's ellipsis ate the video's length ("Harbour Films · 30:…") | #766 |
| Q27-4 | polish | "This link is a web page" dialog · laptop, desktop | "Cancel" dropped alone to a second row | #767 |
| Q27-5 | polish | ⚙️ Room | "This is a one-time room…" was full white; every other helper line is muted | #769 |
| Q27-6 | bug | recap show · sideways phone (touch) | The filmstrip's scene buttons were squeezed to ~16 px (< 24 px target); the "2 / 2" count stands in | #771 |
| Q27-7 | bug | connection card · everyone, phone most | A connection that worked and dropped (server restart, Wi-Fi blip) showed "this network may be blocking the room… set your DNS to 1.1.1.1"; now "Connection lost · Reconnecting…" | #775 |
| Q27-9 | polish | Queue · running feed row | The "✕" that ends a feed had no visible border on the tinted row (a bare glyph beside Pause / Steer) | #780 |
| Q27-13 | ux | kick dialog · phone | "…(People tab → Removed)": a phone has no People tab; on a phone it now says "(tap the faces → People → Removed)" (QA-S9) | #789 |
| Q27-25 | ux | Shorts view rail · computer | 🎙 Voice and 📷 Camera looked "on" (lighter grey) while not in voice (QA-S16) | #790 |
| Q27-12 | ux | kick dialog · all themes | "Remove" (bans the person) wore the accent colour, so it looked safe (also found by THEME9); now `--danger`, ≥ 4.5 : 1 in all ten themes | #791 |
| SEC6-4 / SEC6-2 | docs | privacy.html, reference.md | (Planner, from security review 6) the retention table now lists Vimeo 24 h and radio 1 h caches (EN + TR, dated Changes line); reference.md notes `connect-src https:` on `/r/*` is not an exfiltration barrier | #782 |
| Q27-8 | bug | Turkish texts | Recap heading "Özetle" (imperative) → "Kısaca"; "3.5 / 5" → "3,5 / 5" (and the star buttons' names, the camera status seconds); "Adın, resmin ve teman" → "avatarın" (QA-T3, T9, T12 of 25 Nov) | #776 |

## Found, left open (with reason)

| Id | Sev | Where | What | Why left |
|---|---|---|---|---|
| Q27-10 | ux | room activity · everyone | A host's reload writes four lines: "Alex left", "Riley is now the host", "Alex joined", "Alex is now the host" (a guest's reload: left + joined). On a phone activity shows by default, so a flaky connection fills the chat. A reload gets a new member id (`newId` per connection), so the client cannot pair the two safely. | Needs a rule (server: a short grace that keeps a reloading person's seat and host; or the client holds "left" a few seconds): a card |
| Q27-11 | ux | end card · all sizes | "Video ended" then a title then "Play next": unclear whether the title ended or plays next; TR "▶ Sıradakini / başlat" wraps on a phone | Copy: Planner's pick ("Up next: …") |
| Q27-15 | polish | home · laptop | "Games in the room: XOX, Draw & Guess, quiz": EN readers know "Tic-tac-toe"; "quiz" lower-case | Copy |
| Q27-16 | polish | search chips, sources | "Shorts feed" is 📱 in the results chips but ♾ in the sources grid and the Queue; dropdown "Web" vs tile "Search the web" | Copy / icon pick |
| Q27-17 | polish | Queue | Phone heading "UP NEXT", computer tab "Queue" (glossary: queue) | Copy |
| Q27-18 | polish | recap summary · sideways and 360 px phone | The "Moviemigo · Session recap" badge sits over the sign's top-left bulbs | Recap art |
| Q27-19 | polish | voice card | "Leave voice" is an icon only on a computer, "🚪 Leave voice" on a phone; the phone card has no deafen / 🔊 settings | Design / phone scope (§6) |
| Q27-20 | polish | Turkish wording | "Hareketleri gizle / göster" for room activity ("hareket" reads as body movement; "Oda olaylarını…"?); home intro mixes "izle" with "birbirinizi gör"; "🏠 Odada" rules chip is vague; key cap "Space" (→ "Boşluk"); TR queue toggle "…sıradakine otomatik / geç" leaves "geç" alone on a tablet | Copy (Planner); not changed tonight |
| Q27-22 | polish | door card · laptop | The host's "Sam wants to join · Let in · Refuse" card sits over the toolbar's right end ("Şimdi aç" cut) and the top of the Together card until answered | Transient card; position pick |
| Q27-23 | polish | search box · 1024 px, TR | The placeholder "YouTube'da ara ya da bir link yapıştır" is cut mid-word ("…bir link ya") | Shorter TR placeholder at narrow widths (copy) |
| Q27-26 | ci | contrast job | `laptop · neon · table: no command games.open.classics` on #771 (recap CSS only); re-run | Not ours; possible Test Lab readiness race in `contrast/run.cjs` |
| Q27-27 | ci / games | games-more · `laptop/tr/snackBusy` | "every text whole (no …)" failed on #790 (Shorts CSS only): Snack Bar's `.sb` box 294 × 406 in 294 × 401 in Turkish ("7,41 Mr+603 Mn/sn") — 5 px too tall, maybe a recent games change or a flake | Games are off limits tonight (GL1); reported to the Planner, job re-run |
| Q27-24 | ci | e2e `voice-rejoin` | "Sam rejoins, a flash join first: both cameras move again" failed three times tonight on unrelated PRs (#762, #766, #790), passed on re-run (CI7 flake in `ci-flakes.md`) | Not ours; noted for the CI owner |
| Q27-21 | harness | `shots.cjs` | `settings-view` / `settings-rules` on a phone show the top of the Me sheet, not the section (QA-S6 / S27); `camera-*` screens show nothing on phones | Harness follow-up |

## Checked and fine

- Keyboard: Invite, ⋯ More and ⚙️ Settings take the focus inside on open (Copy / first item / Close) and give it back
  to their button on Escape (EN laptop, TR tablet).
- Reload and reconnect: a reloaded guest comes back into the room with the chat and the playing video, no join card;
  8 s offline and back: no stuck "reconnecting", no page error, no console error in any walk.
- Kick: the guest sees "You were removed · Home"; after a reload still removed.
- No page-wide sideways scroll on any phone tab (Room, Search, Games, Me) at iPhone 13 and 360 px, EN and TR; no
  clipped text found by the scan; every button ≥ 24 px in the room and on the join card (laptop + phone).
- Long names (31-letter one-word name, 32-character name with spaces) and a long unbroken chat line with a URL:
  truncated with an ellipsis in faces, People list and the phone People sheet, wrapped in the chat bubble; no page-wide
  scroll on a laptop, an upright tablet or a 360 px phone.
- Door ("Ask before letting people in"), laptop host + phone guest and the reverse: the guest's waiting card, the
  host's card, "Let in" works.
- 1280 × 720 and 1024 × 640 laptops, EN + TR: the room page fits (no page scroll).
- A real server restart (10 s down) with an EN laptop and a TR iPhone in the room: both show the drop, both come back
  by themselves, chat flows again (only the card's wording was wrong, Q27-7).
- Search results at 1280 × 720, 1366 × 768, 1920 × 1080: the list overlays, the page does not grow (QA-S15 of 25 Nov
  is fixed).
- A sideways phone outside the video shows "Turn your phone upright" (by design, PH4).

## Hand tests for the owner (after the deploy)

1. Phone, a room with a video: send a few long chat lines until the chat scrolls; scroll up a little. No message text
   runs under the "Hide activity" pill (Q27-1).
2. Phone, Search tab: search a few words. Each result's length ("30:32") is whole; a long channel name ends in "…" (Q27-3).
3. Computer: paste a film-page link (not YouTube). "This link is a web page": three buttons on one row (Q27-4).
4. Computer, a room you host, second browser joins: People → ✕ next to them. "Remove" is red in your theme (try Night and
   Matinee); on a phone host the text says "tap the faces → People → Removed" (Q27-12, Q27-13). Chat ⋯ "Delete for
   everyone" and ⚙️ Me "Reset" are red too; "Make host" stays the theme colour.
5. Computer, in a room: turn Wi-Fi off for ~20 s. The card says "📶 Connection lost · Reconnecting…", not "this network
   may be blocking… DNS 1.1.1.1"; Wi-Fi on: it goes away by itself (Q27-7). Same on a phone (the only sign there).
6. Turkish: Rate the film (film page, as host): a half star reads "3,5 / 5"; the recap's summary scene says "KISACA";
   ⚙️ Ben → Profil reads "Adın, avatarın ve teman" (Q27-8).
7. Computer, Shorts view, not in voice: 🎙 Voice and 📷 Camera look like the other rail buttons, only ♾ Feed is lit (Q27-25).
8. Phone held sideways during a recap show: "2 / 2" instead of tiny 1 / 2 buttons; a small (360 px) phone: Pause and ✕
   both fully on screen (Q27-2, Q27-6).

