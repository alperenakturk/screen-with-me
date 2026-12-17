# Night design review (15 Dec 2026)

_Design session, card NIGHT1. Live site https://screen-with-me.swm-server.workers.dev (footer v0.9.97.308), English,
default theme of a fresh browser. Playwright Chromium at 1366×768 and 1920×1080 (mouse), 768×1024 (touch, Android
tablet user agent, `html.tablet-up`) and 390×844 (touch, Android phone user agent, `html.phone`). Pages: home, join card,
empty room, playing room (Big Buck Bunny, Blender's own YouTube upload), first-visit tips, invite dialog, games hall,
⚙️ Settings (every section), ⋯ More, reactions, phone source picker, help, privacy, extension page. A scripted audit
ran on each screen (text contrast against the real background, text under 12 px, targets under 24 px and 44 px on
touch, buttons without a name, horizontal overflow, images without `alt`), plus a keyboard walk, a
`prefers-reduced-motion` check and a read of `styles.css`, `room.css`, `home.css`, `tablet.css`, `ui/sources.css`,
`ui/first-tips.ts`, `ui/reactions.ts`. Guidelines quoted as `rule-name` come from the ui-ux-pro-max skill's UX list;
"one bold thing, everything else quiet" from the frontend-design skill. No screenshots are committed; each finding
says what a person sees._

**Not checked here:** voice and cameras (no second person), the extension's film page, Turkish, themes other than the
default, a real phone. On the emulated phone (device pixel ratio 2) the YouTube frame was drawn in the top-left quarter
of its box in screenshots; at ratio 1 (tablet run) it filled the box, so this is most likely a headless-screenshot
artefact, but one look on a real phone settles it.

## Summary
The product is in good shape on the basics: the contrast audit found no failing text on any page, nothing overflows
sideways at any size, reduced motion stops every running animation on the home page, the room's tab order now starts
at the top bar and reaches the rail (a11y-1 K1, K2 fixed), the ⋯ menu follows the menu-button pattern (K3 fixed) and
Settings traps focus (K4 fixed). The upright tablet room fits without scrolling.

What is left is mostly about the **first minutes of a new host** and **small touch targets**:
1. The first tip bubble lands on "Add to queue" / "Play now" right after the invite dialog closes, so the first
   click a new host makes after pasting a link hits the bubble (a real blocker, not only a test quirk).
2. Two tiny controls break the project's own 24 px rule (emoji page ▲▼, the ✕ that deletes a custom emoji); the ✕
   only shows on hover, so touch users can't reach it at all.
3. On touch tablets the top bar and the Together card keep their mouse sizes (27–34 px tall).
4. Brand consistency: help / privacy / terms look like a different product, and emoji icons sit beside line icons.

Counts: 3 high, 8 medium, 11 low. Twelve are bug fixes a developer can just do; the rest are owner choices.

## High

### H1. The first tip covers "Add to queue" and "Play now"
- **Where:** room, 1366×768 and 1920×1080, first visit of a new host. `ui/first-tips.ts` (`KEEP_CLEAR`, `place()`),
  `.first-tip` in `room.css` (≈ line 8174).
- **What a person sees:** creating a room opens the invite dialog; after closing it, bubble "1/3 Invite your friends
  here…" appears under 🔗 Invite and lies over the right end of the link row. Pasting a link and pressing **Play now**
  does nothing: the click lands on the bubble (Playwright reported the same: "first-tip … intercepts pointer
  events").
- **Why it matters:** it blocks the one action the whole page leads to (`focus-not-obscured`, `no-blocking-animation`:
  never block input with an overlay the person did not open).
- **Proposal:** add the link row's buttons to `KEEP_CLEAR`: `button[value="enqueue"]`, `button[value="load"]` (and
  `#media-sources` ⠿ and the 🔍 `.media-search` button) so `place()` picks a spot that leaves them clear (left of the Invite button, or
  above the Together card). Also skip tip 1 when the invite dialog has just been shown in this visit: it says the same
  thing twice within five seconds.
- **Type:** bug fix (safe). Test Lab `tips.state` already reports `covers`; extend its list in the same change.

### H2. Emoji page ▲▼ buttons are 22×17 px and share one name
- **Where:** room, every size, reactions bar (rail 🙂). `room.css` `.reaction-page` (≈ line 1496: `width: 22px;
  height: 17px; font-size: 8px`), `ui/reactions.ts` lines 165–166.
- **What a person sees:** two tiny arrows with 8 px glyphs at the end of the emoji row; both read "More emojis" to a
  screen reader, although one goes up and one goes down.
- **Why it matters:** below the project's invariant "targets ≥ 24 px" (CLAUDE.md §7, `web-target-size`), hard to hit
  with a trackpad; identical names for opposite actions (`aria-labels`).
- **Proposal:** one 28×28 button per direction (or a single "More emojis" button that cycles pages), glyph 12 px; names
  "Previous emojis" / "Next emojis" (EN + TR keys).
- **Type:** bug fix (safe).

### H3. Deleting a custom emoji needs a hover and a 17 px target
- **Where:** reactions bar and the custom-emoji picker. `room.css` `.sticker-x` (≈ line 2662: 17×17, `display: none`
  until `.sticker-wrap:hover` or `:focus-visible`), `ui/reactions.ts` lines 161, 200, 364.
- **What a person sees:** on a computer a small ✕ appears on hover at the emoji's corner; on a phone or tablet there is
  no hover, so the ✕ never appears.
- **Why it matters:** `hover-vs-tap` (don't rely on hover alone), `web-target-size` (24 px), `touch-target-size`
  (44 px on touch).
- **Proposal:** on `html.is-touch` show the ✕ always (or open a small menu on long-press with "Delete"); size 24 px
  with the visible circle kept at 17 px (padding / `::before` hit area).
- **Type:** bug fix (safe).

## Medium

### M1. Touch tablet: top bar and room buttons keep mouse sizes
- **Where:** 768×1024, `html.tablet-up`, room. `tablet.css` (no size rules for the top bar yet).
- **What a person sees:** ⋯ More 35×27, 🔗 Invite 86×32, Join voice 120×34, Next ⏭ 72×33, "Show room activity"
  151×28, the Shorts / Video feed buttons 33 px tall, the queue's autoplay switch 40×23. Rail buttons are fine.
- **Why it matters:** `touch-target-size` (44 px); `tablet.md` already proposed "touch targets ≥ 44 px on tablets".
- **Proposal:** in `tablet.css`, `html.tablet-up.in-room :is(.topbar .btn, .topbar .nav-link, .voice-join,
  .live-share, …) { min-height: 44px; }` and the same for the two feed buttons and the switch row. No layout change.
- **Type:** bug fix (safe).

### M2. Join card: the avatar's ✎ badge is 2.3:1
- **Where:** join card, every size. `room.css` `.join-avatar-edit` (≈ line 850: white 11 px glyph on `--accent`).
- **What a person sees:** a small coral circle with a faint white pencil on the avatar; on the default coral accent it
  is 2.31:1 (3.69:1 on the violet phone accent).
- **Why it matters:** CLAUDE.md §7 "white text on a button ≥ 4.5:1"; the badge is the only hint that the avatar can
  be changed (`color-contrast`).
- **Proposal:** `color: var(--on-accent)` as `.btn.primary` uses, glyph 12 px, badge
  22 px.
- **Type:** bug fix (safe).

### M3. Tips don't know what the host already did
- **Where:** room, first visit, 1366×768. `ui/first-tips.ts`.
- **What a person sees:** bubble 2/3 "Paste a YouTube or TikTok link here…" points at the box while it already holds
  the pasted link; bubble 3/3 hangs over the Chat / Queue tabs and onto the rail.
- **Why it matters:** `progressive-disclosure` / tips should follow the person; a tip about something already done reads
  as noise and teaches people to close tips unread.
- **Proposal:** skip a tip whose step is done (input not empty or a video playing → skip 2; in voice → skip 3); keep
  bubble 3 inside the side panel (add `#fs-dock` to `KEEP_CLEAR`).
- **Type:** bug fix (safe).

### M4. Phone source picker: 7 of 11 lines end in "…"
- **Where:** 390×844, room → "Search a video" sheet. `ui/sources.css` `.srcp-line` (≈ line 196: `white-space:
  nowrap; text-overflow: ellipsis`).
- **What a person sees:** "Popular, back to …", "Find one, paste i…", "Playlists and alb…", "Video, music or l…",
  "Find a video, bri…", "With the extensi…", "Opens the game…".
- **Why it matters:** `truncation-strategy` (prefer wrapping; a cut hint explains nothing). The one-line rule keeps
  tiles even on a computer, where the lines fit.
- **Proposal:** `.srcp[data-place='sheet'] .srcp-line { white-space: normal; display: -webkit-box;
  -webkit-line-clamp: 2; -webkit-box-orient: vertical; }` and a `min-height` of two lines on every tile so heights stay
  equal; or shorter phone copy.
- **Type:** bug fix (safe; keeps the "equal heights" intent).

### M5. Phone picker offers "Any film page · With the extension"
- **Where:** same sheet, 390×844.
- **What a person sees:** a tile for film pages through the extension, which cannot run on a phone (§10 "Known
  limits"); tapping it leads to a dead end.
- **Why it matters:** offering an action that can't work (`error-feedback`, `content-priority` on mobile).
- **Proposal:** hide the tile on `html.phone`, or keep it dimmed with the line "On a computer" (owner picks).
- **Type:** owner choice.

### M6. Help, privacy and terms look like another product
- **Where:** `/help`, `/privacy`, `/terms`, `/extension`, every size. Their own page styles.
- **What a person sees:** a neutral grey page (`#0f1014`), the system font (`system-ui`), violet links
  (`rgb(143 116 255)`), "← Moviemigo" as a text link and no logo; the room and home use the night-blue drive-in palette,
  the Moviemigo font and coral / gold accents, and the 🎨 button on these pages doesn't change them.
- **Why it matters:** `consistency` (same style across pages); people arrive here from the room's ⓘ and footer links
  and lose the sense of being on the same site.
- **Proposal:** reuse the site's header (logo + TR/EN) and theme tokens (`--bg`, `--text`, `--accent`, the chosen
  font) on these pages; keep the calm reading column (760 px) and the high contrast. One small shared CSS file, no
  scene art.
- **Type:** owner choice (look); the token wiring afterwards is safe.

### M7. Emoji and line icons mixed in the same rows
- **Where:** room. Rail: 🎮 Games (coloured emoji) between line icons; side tabs 💬 🎵 👥; Settings nav 👤 🖥️ 🏠 👑 ⏰
  🔊 ℹ️; phone room 📌 🔄 beside ⏭; 🧩 Extension in the top bar.
- **What a person sees:** in the rail every button is a thin white outline except a small purple-tinted controller,
  which looks like a different state (selected or disabled) rather than a different action.
- **Why it matters:** `icon-style-consistent`, `no-emoji-icons`; "spend boldness in one place" (frontend-design): the
  room's character already lives in the mascot and the theme scenes.
- **Proposal:** line icons for every control (rail, tabs, Settings nav, phone buttons); keep emoji where they are
  content (reactions, chat, avatars, game art, toasts).
- **Type:** owner choice.

### M8. Six coral buttons on the empty room
- **Where:** room, empty, 1366×768: Invite, Add to queue, Join voice, Copy invite link, Search a video, chat send.
- **What a person sees:** six buttons in the same filled accent; the eye has no single "start here".
- **Why it matters:** `primary-action` (one primary per screen), `visual-hierarchy`.
- **Proposal:** while the room is empty only the empty state's own buttons are filled (Copy invite link, Search a
  video); the top Invite, Add to queue and Join voice turn outlined until a video plays (then Add to queue / Join voice
  may take the accent again). The send arrow stays filled (it is the chat's own primary).
- **Type:** owner choice.

## Low

| # | Where (size · file) | What a person sees | Proposal | Type |
|---|---|---|---|---|
| L1 | Phone room · `ui/sources-pop.ts` | "Search a video" opens the source sheet first; one more tap ("YouTube") before the keyboard opens. | Focus the search box directly and show the sources as a row of chips under it. | owner |
| L2 | Home, phone + tablet · `i18n.ts` | Tile "No app · A link, on a computer or a phone" right under "an app for them is on the way". Tile "Games in the room · Tic-tac-toe, Draw & Guess, Quiz" while the hall lists Draw & Guess, Quiz, Last Heart, Classics, Sea Battle, Five Frames Duel. | Copy pass: "Nothing to install" for the tile; games line from the hall ("Draw & Guess, Quiz, Sea Battle and more"). | owner (copy) |
| L3 | Home 1920×1080 · `home.css` `.hm-main` / `.hm-feat` | The hero text starts at x 116, the feature row at x 389: two left edges on one screen (at 1366: 47 vs 112). | Give the feature row the hero's left edge (same padding box), or centre the hero column under the 1240 px cap from `home-15b.md`. | owner (15e layout) |
| L4 | Room, cameras in a strip · `room.css` `.voice-cams.strip .cam-name` (line 8043) | Names under camera tiles at 10 px. | 12 px minimum (`readable-font-size`), one line with ellipsis + `title`. | bug fix |
| L5 | Five Frames / Duel board · `games/five-frames.css` lines 52–53 | Keyboard focus on the board is a 1.5 px gold line at 55 % opacity, hard to see on the dark ticket. | 2 px solid `--ff-gold` ring with 2 px offset (`focus-appearance`). | bug fix |
| L6 | Invite dialog · `ui/invite.css` `.invite-sub` | "Anyone who opens this link comes into this room. No account needed." is balanced into two half-width lines with the right half of the dialog empty. | `text-wrap: pretty` instead of `balance` for body lines. | bug fix |
| L7 | Join card · `room.ts` join markup | No heading level 1 ("Your name" is not a heading); still open from `a11y-1.md` S6. | Make the room's name the `h1` of the join card. | bug fix |
| L8 | Playing room, computer | "Now playing · Big Buck Bunny…" above the frame and YouTube's own title inside it: the title twice, 40 px of height. | Show the row only for sources without their own title bar, or fold it into a hover chip. | owner |
| L9 | `room.css` line 1488 | A Turkish code comment ("Emoji sayfası değiştiren küçük ▲▼"). | Translate when H2 touches the rule (§3). | bug fix |
| L10 | `/privacy` on a phone | 25,759 px tall (6,700 words) with the contents list only at the top. | A small "↑ Contents" link after each section (or a sticky one). | owner |
| L11 | Room · keyboard | After the YouTube frame the walk passes 12+ stops inside the player before the rail. | Fine (native), but a "Skip to the room buttons" link right after the player would help keyboard users. | owner |

## Already decided, not repeated here
- The room's name and people count left the top bar on purpose (card SIMP1; `room.css` ≈ 10914).
- The room footer lives in Settings → About (SIMP1).
- The home first-screen layout is 15e's space-evenly (`home.css` ≈ line 36); L3 only notes its side effect.

## For the developer tonight (bug fixes, safe)
H1 + M3 `ui/first-tips.ts` · H2 `room.css` `.reaction-page` + `ui/reactions.ts` · H3 `room.css` `.sticker-x` ·
M1 `tablet.css` · M2 `room.css` `.join-avatar-edit` · M4 `ui/sources.css` · L4, L5, L6, L7, L9.
Each UI change runs `scripts/shots.cjs` (first look, §9 2b) at 1366, 1920, tablet and phone.
