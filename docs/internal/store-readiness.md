# Store readiness: Chrome Web Store review risks (25 Nov 2026)

> Role: 🔎 Research + 🛡️ Security (read-only), asked by the Planner before the submission (after 26 Nov 2026). Compared:
> `docs/internal/web-store.md` (form texts), `docs/internal/store-checklist.md` (STORE1 / STORE2), the five
> `store/screenshot-*.png` + `promo-small.png`, the built manifest (`apps/extension/dist/manifest.json`, 0.9.97.141)
> and the extension code on `main` at `3b4ecd7`, against the Chrome Web Store program policies (single purpose /
> quality guidelines, permissions, MV3 remote code, misleading and keyword-spam rules, limited use of user data,
> listing assets). `developer.chrome.com` is blocked in this container (DNS refused), so the policy points below are
> from the policies as known to this reviewer (mid 2026), not re-read today; the owner or a session with that host
> allowed should skim the current "Program Policies" page once before pressing Submit.

**Verdict:** no hard blocker found. The package, permissions and privacy tab are consistent with the code and the
privacy policy. Three things raise the chance of a rejection or a long "in-depth review" and are cheap to fix before
submitting (S-1 to S-3); the rest is polish. The `<all_urls>` host permission alone means a 1–3 week review; that is
expected and already in `web-store.md`.

## Ranked list

| # | Severity | What could get flagged | Where | Fix |
|---|---|---|---|---|
| S-1 | **Risk of rejection (misleading)** | The listing says "Runs only in the tab you joined a room with; dormant everywhere else" and screenshot 5 says "Dormant on every other page and tab", but `fullscreen-guard.js` is injected into the MAIN world of **every frame of every site** at `document_start` and replaces `Element.prototype.requestFullscreen` / `webkitEnterFullscreen` there (it only acts when `data-swm-room` is set). A reviewer who opens the zip sees a page-world script that patches a browser API on all sites. Also `content.js` runs everywhere (that one is plainly dormant). | `apps/extension/build.mjs` (content_scripts), `src/fullscreen-guard.ts`; `web-store.md` §1; `store/src/shots.html` | Best: register the MAIN-world guard only for shelled tabs (security review 6, R6-3 / SEC6-3). Cheapest: change the wording to "Does nothing outside the tab you joined a room with" and add one sentence to the host-permission justification: "A tiny page-world script on every page only redirects a fullscreen request while a room layer is open; otherwise it passes every call through unchanged." |
| S-2 | **Risk (single purpose / quality)** | The single purpose is "watch parties: keep one HTML5 video in sync". The description's "WHY MOVIEMIGO" list has 21 bullets, including games (chess, backgammon, Sea Battle, quiz, draw and guess, a card game for chips, a word race, side games), custom emojis, pictures in chat, ten themes, screen sharing. Reviewers judge the item by its listing; a long list of unrelated-looking features (a **card game for chips** reads like gambling to a skim reader) invites "multiple purposes" or "gambling" questions, although all of it lives on the website, not in the extension. | `web-store.md` §1 | Lead with sync; group the rest under one line: "Your room on the Moviemigo website also has voice and cameras, chat with pictures and emojis, and games to play while you wait." Drop "a card game for chips" (say "classic board and card games"). Keep ≤ 10 bullets. Add to the reviewer note: "games, themes and chat are features of the website shown in the room layer; the extension itself only syncs the video and shows that layer." |
| S-3 | **Risk (remote code / remotely controlled behaviour)** | MV3 forbids remotely hosted code. The room layer is our website in an iframe inside the extension page `shell.html`, and that website can ask the extension (through `shell.ts` → background port) to navigate the film tab, reopen a pop-up it closed, enter fullscreen, pick another video, start voice in the offscreen
page (`shell.ts` accepts `store-*`, `embed`, `layout`, `navigate`, `fullscreen`, `pick`, `open-ok`, `voice`, `reopen`,
only from its own iframe's window and the site's origin). The code is packaged, but the *behaviour* is steered by a remote page. `web-store.md` answers "No remote code" with an explanation "if asked". | `web-store.md` §2 "Are you using remote code?", §4 test note | Put the explanation into the reviewer note up front (not "if asked"): "The room layer is the public website in a sandboxed cross-origin iframe; it can only send a fixed set of typed messages (layout, navigate to the room's film page, fullscreen, pick a video, voice, reopen a closed pop-up) that the packaged extension checks by origin and type; no code is executed from it." |
| S-4 | Misleading (minor) | "No account, no ads, no third-party analytics or tracking" (listing + screenshot 5 "No ads, no trackers"). Since SRC3 / SRC4 a room can play Twitch and Kick in their own players, which "may show their own ads" and set cookies (the privacy policy says so); YouTube embeds can also show ads. | `web-store.md` §1, `store/src/shots.html` screenshot 5 | "No ads from us, no third-party analytics" / "We show no ads". |
| S-5 | Misleading (minor) | "Shared speed: other speed extensions can't knock the room out of sync" reads as interfering with other extensions. | `web-store.md` §1 | "Shared speed: everyone watches at the same speed". |
| S-6 | Accuracy | The list of players on the website omits SoundCloud, Twitch, Kick and web radio (added 22–24 Nov) but names Vimeo, TikTok, YouTube; not misleading, just stale. "Everyone ready … if someone is still buffering" uses a technical word (§6). | `web-store.md` §1; screenshot 3 subtitle "still buffering" | Add "SoundCloud, Twitch, Kick and web radio"; "still loading". |
| S-7 | Listing assets | Screenshot 2's right half is ~40 % empty under the room (the film view at 1280×800 inside a scaled browser), and its left window's chat column is empty below two lines; screenshot 5's popup covers the top bar. Not a policy issue (sizes are right: 1280×800 ×5, 440×280 tile, 128 icon). | `store/screenshot-2.png`, `-5.png` | Optional: crop the windows taller or put a short chat in; leave for after approval. |
| S-8 | Test instructions | The reviewer note sends the reviewer to `https://plyr.io/` and `https://videojs.com/` and says "Paste … into the link box and press Play now". Not re-checked today (the container can't reach them); if either home page no longer has a playable video on load, the reviewer sees "no video found". | `web-store.md` §4 | Owner (or a session with network) opens both once on submission day; keep a third: `https://www.jwplayer.com/developers/web-player-demos` or the Video.js "getting started" sample. |
| S-9 | Permissions | `scripting` is used only on install (`executeScript` of the packaged `site-bridge.js` into our own site's open tabs). Justified in `web-store.md`; fine. If SEC6-3 moves the fullscreen guard to `executeScript({world:'MAIN'})`, update that justification ("also injects the packaged fullscreen helper into the room's film tab when a room opens"). | `background.ts` l. 734 | Keep the text in step with the code. |
| S-10 | Fingerprinting | `web_accessible_resources` (`shell.html`, `shell.js`) for `<all_urls>` without `use_dynamic_url` lets any site detect the extension. Not a listed rejection reason, but privacy reviewers note it. | manifest | `use_dynamic_url: true` (security review 6, R6-3). |
| S-11 | Data disclosure | Checked the Privacy-tab ticks against `privacy.html` (25 Nov): personal communications, PII (nickname, device names), location (IP in P2P), user activity, website content, web history: all still match; nothing new needs a tick (the group photo never leaves the browsers; poses pass through like chat). | `web-store.md` §2 | None. |
| S-12 | Owner-only | 2-step verification and contact e-mail on the developer account; the Brave / Edge hand test right before submitting (`STATUS.md`); **no `PROTOCOL_VERSION` bump** while the review runs (CLAUDE.md §7). | `store-checklist.md` §0, §7 | The Planner reminds on submission day. |

## What is fine

- Manifest: MV3, `minimum_chrome_version` 116, name 39 chars, summary 122 chars, icons 16/32/48/128, three permissions
  each justified, no `tabs`, no `webRequest`, no `<all_urls>` for anything not needed (`content.js` must see players
  in cross-origin iframes; `activeTab` cannot follow an invited friend's link).
- No remote code in the zip (STORE2 scan; no `eval` / `new Function` added since, see security review 6 §1).
- Claims checked against the code: "ten themes" (`THEME_IDS`, 10), "1–8 send reactions, Enter opens chat, P pins"
  (`ui/keys.ts`), "the room waits … up to 12 s" (`WAIT_MAX_MS = 12_000`), "no account" (none exists), "voice is direct
  between the people in voice" (P2P, `voice-p2p.ts`; the SFU mode is not live).
- Public-text rules (CLAUDE.md §6): no film / series / piracy site names, no "open source", no donation prompt, the
  product is "Moviemigo" everywhere (`check-name` reads `web-store.md` too).
- Privacy policy URL, support URL and homepage resolve on the live address (unchanged since STORE2).

## Proposed cards

- **STORE3 (Planner + lane A copy; before submitting):** rewrite the listing's description (S-1 wording, S-2 shorter
  feature list without "card game for chips", S-4 "no ads from us", S-5, S-6) and put the remote-code explanation into
  the reviewer note (S-3); regenerate screenshot 3 / 5 captions (`store/src/shots.html`). Done when: `web-store.md`
  updated, `npm run store` rebuilt, `check-name` green, a fresh reviewer reads the new listing with only the policy
  headings and finds nothing; no Test Lab hook (store text only; say so in the card).
- **SEC6-3 (lane A, extension; may follow in the first update):** MAIN-world fullscreen guard only in shelled tabs +
  `use_dynamic_url` (S-1, S-10); see security review 6 for "Done when".
- **STORE4 (owner via Planner, submission day):** open the two demo pages of the reviewer note in Chrome with the
  extension and confirm a video is found (S-8). Done when: both play in sync between two windows; no hook (manual).
