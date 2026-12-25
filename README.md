<!-- The product name is written only once in this file: in the first sentence under the banner. A rename changes
     that line here and the same line in README.tr.md (the banner images come from docs/internal/design/github/). -->
<p align="center"><img src="docs/internal/design/github/banner-en.svg" width="100%" alt="Different screens, same moment."></p>

<p align="center">
  <a href="https://screen-with-me.swm-server.workers.dev"><b>Open the site</b></a> ·
  <a href="https://screen-with-me.swm-server.workers.dev/extension.html">Get the extension</a> ·
  <a href="https://screen-with-me.swm-server.workers.dev/help.html?lang=en">Help</a> ·
  <a href="README.tr.md">🇹🇷 Türkçe</a>
</p>

<p align="center">
  <a href="https://github.com/alperenakturk/screen-with-me/actions/workflows/test.yml"><img src="https://github.com/alperenakturk/screen-with-me/actions/workflows/test.yml/badge.svg?branch=main" alt="Tests"></a>
  <a href="https://github.com/alperenakturk/screen-with-me/releases"><img src="https://img.shields.io/github/v/tag/alperenakturk/screen-with-me?sort=semver&label=live&color=e9b949" alt="Live version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-all%20rights%20reserved-lightgrey" alt="License: all rights reserved"></a>
</p>

**Moviemigo** is a free way to watch a video together with friends, each on their own screen, at the same second.
There are no accounts and no ads. Send a link and your friends are in the room; when someone pauses, seeks or changes
the speed, it happens for everyone. Chat, voice, cameras, reactions, games and a shared queue sit around the video.

It has three parts:

| Part | What it does |
|---|---|
| **The site** | Rooms, the sync, chat, voice and cameras, games. YouTube links, video and audio files and many other links play right in the room, with nothing to install. Works on computers and phones. |
| **The browser extension** | For any other website with an HTML5 video (also inside an iframe): it keeps that site's own player in sync with the room. Chromium-based desktop browsers. |
| **The server** | A Cloudflare Worker with one Durable Object per room. It only relays small messages ("pause at 12:34"), the chat and the queue. Video never passes through it. |

<table>
  <tr>
    <td width="50%"><img src="docs/readme/home.jpg" alt="The home page: Create room, Join with a code, and the mascot lighting a laptop, a tablet and a phone"></td>
    <td width="50%"><img src="docs/readme/room.jpg" alt="A room playing a video file: the link box on top, the rail of buttons beside the video, the chat on the right"></td>
  </tr>
  <tr>
    <td>The home page. One button makes a room.</td>
    <td>A room. The rail beside the video holds reactions, pins, games, the mic and the camera.</td>
  </tr>
  <tr>
    <td><img src="docs/readme/cameras.jpg" alt="Two cameras in a small window under the chat while the video plays"></td>
    <td><img src="docs/readme/games.jpg" alt="The games hall open over the video: Draw &amp; Guess, Quiz, Last Heart, Classics, Sea Battle and Five Frames Duel"></td>
  </tr>
  <tr>
    <td>Cameras open beside the video, never over it.</td>
    <td>The games hall. A game opens next to the video, which keeps playing.</td>
  </tr>
  <tr>
    <td><img src="docs/readme/rating.jpg" alt="The room's rating card: the room's score, everyone's stars, who liked it most and least, watch it again, one word"></td>
    <td align="center"><img src="docs/readme/phone.jpg" width="230" alt="The room on a phone: the video on top, the chat, and tabs for Room, Search, Games and Me"></td>
  </tr>
  <tr>
    <td>After the film, the room rates it together.</td>
    <td>On a phone the room is an app screen.</td>
  </tr>
</table>

<sub>Screenshots of the current site, taken from a local copy with a generated demo video.</sub>

## How to use it

1. **Create a room.** Open the site and press **Create room**. Tick "Save the room" for a named room with a link
   that stays (kept 30 days after the last visit); otherwise it is a one-time room.
2. **Invite.** The invite window opens by itself: copy the link, share it, send it on WhatsApp or show the QR code.
   A friend who opens the link picks a name and an avatar and is in. No sign-up.
3. **Pick what to watch.** Type words to search YouTube, or paste a link. These play on the site itself:
   YouTube (also Shorts and YouTube Music playlists), TikTok, Vimeo, SoundCloud, Twitch, Kick live channels, web radio
   stations, video and audio files, and HLS streams (`.m3u8`). Links go into a shared queue that anyone can reorder
   and vote on; ⠿ opens "What are we watching?" with more sources and topic feeds. A playlist from another music app?
   Paste its song list into the link box, or 📷 reads a screenshot of it on your device (the picture is never uploaded) and lists its songs for the queue.
4. **Any other site: the extension.** Install the extension (from the site's extension page, about a minute), paste
   the page's link in the room and press **Go to the film and watch together**. The first time in a room it asks; then the film opens in
   its own tab next to the room. The extension finds the page's video, keeps it in sync with the room both ways and
   puts a slim layer of the room's buttons on the film page. The room itself (voice, cameras, chat, games) stays in
   its own tab; **🏠 Show room** takes you back. Outside a room the extension does nothing.
5. **Talk and see each other.** **Join voice** to talk while you watch (mute, push-to-talk, per-person volume).
   Turn on your camera: cameras open in a small window beside the video, in the video's place when nothing else is
   there, or full screen. When you switch to another tab while in voice, a small **call window** floats on top with
   everyone in the call, so you still see and hear your friends while the film plays in its own tab (Chrome and Edge).
   Voice, cameras and screen sharing go directly between browsers and are encrypted; because the
   connection is direct, people in voice can see each other's IP address (Settings → Sound & camera → "Who sees what").
6. **Play.** 🎮 opens the games hall. Tables to play together: Classics (tic-tac-toe, Four in a Row, draughts, chess,
   backgammon, reversi; against a friend or our bot Stub), Draw & Guess, Quiz, Last Heart, Sea Battle and Five Frames
   Duel. Side games for yourself while you watch: Snack Bar, Window Garden and Five Frames. A game opens next to the
   video, which keeps playing.
7. **Rate the film.** When the film is over, the host can press ⭐ **Rate the film**: everyone answers a few quick
   questions (half stars, who liked it most, watch it again?, one word for it) and the room sees the results together.
   A playful recap of the session, with a group photo to download, comes at the end.

More: reactions and custom emojis (on the video or on a chat message), @mentions with their own sound, pinned moments, private messages, a planned start time with a countdown, a Shorts
view for scrolling short videos together, 10 themes, party lights for the whole room, English and Turkish. The host sets the room's rules in ⚙️
Settings and can hand the host role on, remove people or ask before letting people in. Press **?** in a room for the
keyboard shortcuts. The [help page](https://screen-with-me.swm-server.workers.dev/help.html?lang=en) explains
everything step by step.

### Where it works

- **The site:** current Chrome, Edge, Brave, Opera, Vivaldi, Firefox and Safari, on computers, phones and tablets. It
  also installs as an app.
- **The extension:** Chromium-based desktop browsers (Chrome, Edge, Brave, Opera, Vivaldi). It is not in the Chrome
  Web Store yet; the [extension page](https://screen-with-me.swm-server.workers.dev/extension.html) shows how to
  install it by hand.
- **Not supported:** services that protect their video with DRM. Copy protection is never bypassed.
- The tool is a neutral sync tool for any HTML5 video: it never hosts or relays video, it only keeps the players that
  each person opens themselves in step.

## Privacy and terms

- **No accounts.** You pick a name and an avatar for each room; they stay in your browser.
- **Video never passes through the server.** Each person plays the video in their own browser.
- **Short retention.** A one-time room is deleted 24 hours after it is empty, a saved room 30 days after its last
  visit. Voice, cameras and screen sharing go directly between browsers and are never stored.

Everything stored and why: [privacy policy](https://screen-with-me.swm-server.workers.dev/privacy.html?lang=en) ·
[terms of use](https://screen-with-me.swm-server.workers.dev/terms.html?lang=en) (reporting abuse:
[terms, "Report"](https://screen-with-me.swm-server.workers.dev/terms.html?lang=en#abuse)).
Found a security or privacy problem? See [SECURITY.md](SECURITY.md); please don't open a public issue.

## License

© 2026 Alperen Aktürk. **All rights reserved** ([LICENSE](LICENSE)). The source code is published so it can be
read; it is source-available, not open source. It may not be copied, modified, distributed or used without written
permission. Third-party parts keep their own licences:
[third-party-notices.txt](apps/web/public/third-party-notices.txt).

## For developers

TypeScript (strict) everywhere, no front-end framework: Vite for the site, esbuild for the Manifest V3 extension,
Cloudflare Workers + Durable Objects (WebSocket Hibernation) for the server, Vitest and Playwright for the tests.

```
packages/shared   protocol + validation, room rules, sync engine, server clock, connection, link parsing
apps/server       the Worker and the Durable Objects (one per room, one per game table)
apps/web          the site (plain TS / HTML / CSS)
apps/extension    the extension (background, content script, the film page's layer, site bridge, popup)
scripts/          end-to-end tests (e2e/), browser harnesses (harness/), checks and release scripts
store/            Chrome Web Store package and screenshots
```

How the sync works, in short: the server is the single source of truth for each room's playback state
(`{ item, paused, position, rate, updatedAt }`); clients estimate the server's clock with a few ping / pongs and
compute where the video should be. The sync engine commands the player, ignores only the events it expected from its
own commands, and closes small drift by playing slightly faster or slower. Networks that block WebSockets get an
HTTP fallback with the same messages.

Requires Node.js 22 or newer (CI uses 24; `--experimental-strip-types` scripts need 22.6+).

```bash
npm install
npm run dev                  # server on :8787 + site on :5173 (the site proxies /api to the server)
npm run typecheck            # every package
npm test                     # unit tests (Vitest): sync engine, protocol, room rules, games …
npm run build                # extension + site
npm run e2e                  # end-to-end: fake users against the real server code (local server by default)
npm run build:extension:dev  # an extension that talks to the local server
```

Load the extension: `chrome://extensions` → Developer mode → **Load unpacked** → `apps/extension/dist`.

**Tests.** Every pull request runs, in parallel GitHub Actions jobs: the checks (typecheck, unit tests, texts in both
languages, names, the site's address, size budgets), the end-to-end suite against a local `wrangler dev` server, and
about a hundred Playwright browser harnesses (site, accessibility, theme contrast, voice and cameras with fake
devices, phones and tablets, every game, the extension in a real Chromium). A docs-only change skips them. A merge to
`main` deploys to Cloudflare, runs the end-to-end suite against the live site and tags the version `v<version>`; a
nightly run repeats every test with the browser clock moved days ahead, and an uptime check runs every 30 minutes.
What changed in each version: [CHANGELOG.md](CHANGELOG.md). Step-by-step test commands:
[docs/internal/cloud-testing.md](docs/internal/cloud-testing.md).
