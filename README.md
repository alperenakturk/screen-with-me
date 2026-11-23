<p align="center"><img src="docs/internal/design/github/banner-en.svg" width="100%" alt="Seatlit: Different screens, same moment."></p>

<p align="center">
  <a href="https://screen-with-me.swm-server.workers.dev"><b>Open Seatlit</b></a> ·
  <a href="https://screen-with-me.swm-server.workers.dev/extension.html">Get the extension</a> ·
  <a href="https://screen-with-me.swm-server.workers.dev/help.html?lang=en">Help</a> ·
  <a href="README.tr.md">🇹🇷 Türkçe</a>
</p>

<p align="center">
  <a href="https://github.com/alperenakturk/screen-with-me/actions/workflows/test.yml"><img src="https://github.com/alperenakturk/screen-with-me/actions/workflows/test.yml/badge.svg?branch=main" alt="CI"></a>
  <img src="https://img.shields.io/badge/version-0.9.97-e9b949" alt="Version 0.9.97">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-all%20rights%20reserved-lightgrey" alt="License: all rights reserved"></a>
  <img src="https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white" alt="TypeScript strict">
  <img src="https://img.shields.io/badge/Cloudflare-Workers%20%2B%20Durable%20Objects-f38020?logo=cloudflare&logoColor=white" alt="Cloudflare Workers + Durable Objects">
</p>

_Formerly Sidelit and ScreenWithMe._

Seatlit lets friends watch the same video at the same second, each on their own screen. Send a link and everyone is
in the room. When someone pauses, seeks or changes the speed, it happens for everyone. Chat, voice, cameras, reactions,
games and a shared queue sit around the video. It is free, there are no accounts and no ads.

- **YouTube, YouTube Shorts, TikTok, Vimeo, SoundCloud tracks, Twitch (past broadcasts, clips, live channels), Kick live channels, web radio stations, video files, HLS streams (.m3u8) and audio files** (.mp3, .m4a, .flac …) play right on the site. Nothing to
  install. No link at hand? Type a few words and search YouTube from the same box.
- **Any other website** with an HTML5 video (even inside an iframe) works with the browser extension: the tab goes to
  that site and the room opens over it, with the site's own player sitting in the room's video area.

<table>
  <tr>
    <td width="50%"><img src="docs/readme/room.jpg" alt="A room: the sync test playing for three people, the rail beside the video, the chat on the right"></td>
    <td width="50%"><img src="docs/readme/games.jpg" alt="The game hall open over the video: Draw &amp; Guess, Quiz, Last Heart and Classics"></td>
  </tr>
  <tr>
    <td>A room with three people. The sync badge says how far apart they are.</td>
    <td>The game hall. Games open next to the video, which keeps playing.</td>
  </tr>
  <tr>
    <td><img src="docs/readme/home.jpg" alt="The home page: Create room, Join with a code and Stub lighting a laptop, a tablet and a phone"></td>
    <td align="center"><img src="docs/readme/phone.jpg" width="230" alt="The room on a phone: the video on top, faces and voice buttons, then the chat"></td>
  </tr>
  <tr>
    <td>The home page. One button makes a room.</td>
    <td>On a phone the room is an app screen.</td>
  </tr>
</table>

## Features

### Watching together
| | |
|---|---|
| ⏯️ **Tight sync** | Play / pause / seek / speed (0.25×–4×, YouTube up to 2×) for everyone. Server-time based, measured **30–100 ms** apart on real players; small drift is closed silently by playing ±5 % faster or slower. A new video starts with a short "3, 2, 1, together!" so everyone begins at the same moment (the host can turn it off). |
| ⏳ **Everyone ready** | If someone's video stalls, the room waits for them (at most 12 s). Someone watching an ad never holds the room up. |
| 🧩 **Any website** | The extension finds the right video, also inside iframes and in players that load late or switch sources, and skips typical ads (short, muted looping or small corner videos). Wrong video? **🎯 Pick video** lets you choose. Pop-up ad tabs are closed and redirects keep the room open (both can be undone). |
| 🖼️ **Room over the film page** | The site's own room page opens as a layer over the film page, with a hole where the video goes. **👁 Show page** steps the room aside to close a pop-up covering the video. |
| 🖥️ **One remote** | Every player keeps its own bar (quality, captions, chapters), and the video is as big as the screen allows. Our buttons live in one slim rail: message, emojis, pin, game, mic, camera, screen share, ⋯ (speed, sync, next, side panel) and fullscreen. With YouTube the rail sits beside the video, never on it: it opens when the mouse reaches the video's right edge and closes when it leaves, in the window and in fullscreen, a window opened from it too ("Keep the controls open" in ⋯ or Settings pins it), and the room's notes appear in the chat panel instead of on the video. Press ? for the keyboard shortcuts. |
| 📱 **Shorts view** | A Shorts or TikTok link turns the room vertical: the video in the middle, friends seated on both sides, messages as bubbles and reactions rising from their avatars, cameras inside the avatar circles. ↑ / ↓, the mouse wheel or a swipe move everyone to the previous / next short; 🔁 loops. ♾ **Shorts feed** keeps the queue full on a topic, **🎲 Discover** picks popular categories and **✨ More like this** follows the playing short. TikTok plays in TikTok's official player. |
| 🔎 **YouTube search** | Type words and press 🔍 Search (or Enter): results open under the box; add one to the queue or play it now. Shorts are marked 📱 and open in the Shorts view. The API key stays on our server. |
| 🧪 **Sync test** | A built-in 12-second counter; a badge shows how far apart you are. |

### Together
| | |
|---|---|
| 🔗 **One link, no accounts** | Open a room and the invite window is already there: the link with Copy, Share or WhatsApp, and a QR code a friend next to you can scan with their phone. The invite opens one short screen for them: who is waiting and what is playing, their name and avatar, one button in. Three small tips show the way the first time. Paste a link anywhere in the room (or drop it on the page) and it goes to the queue. Every room gets a friendly name (like "Velvet Lounge"), and the home page offers "Continue where you left off". Name and avatar are kept per room. |
| 🎙 **Voice & cameras** | Join voice and talk while you watch: mute, push-to-talk (hold V or a key you choose, even from another tab with the small talk window), see who speaks. Cameras as free windows you drag and resize, a spotlight layout, or one window; in fullscreen they move onto the video. Per-person volume, mute and hide just for you; a pre-join check to pick microphone, camera and speaker. Voice survives reloads and short connection drops. Peer-to-peer and encrypted (the server never hears it), up to 8 people and 6 cameras; the room says before you join that people in voice can see each other's IP address. Works on film pages too. |
| 📺 **Screen sharing** | Share a screen, window or tab (with your camera in the corner if you like) to up to 4 viewers, 720p, peer-to-peer. The picture sits in the video or floats anywhere; "sharp text" or "smooth" quality. Not for re-broadcasting films. |
| 💬 **Chat & reactions** | Messaging-app bubbles, images (paste or drop), safe clickable links, private messages to one person (🔒, never kept in the room's history). A 😀 React tray with emoji pages and custom emojis (images / GIFs added to one room, optionally kept in your own collection); reactions rise with the sender's name. 📌 Pins mark moments with a note. |
| 🎮 **Games in the room** | Classics (one table: pick tic-tac-toe, Four in a Row, Turkish draughts (dama), chess, backgammon or reversi, against a friend or against Stub (easy or medium) when you're alone; "Change game" switches the board at any time, and mid-game it asks first), Last Heart (a 2–6 player card game where you bet life instead of chips), Sea Battle (hide your fleet and sink theirs first, with a friend or against Stub), Draw & Guess (pick one of 12 word categories; eraser, undo and redo) and a quiz (over 5,300 questions in 18 topics; easy, medium, hard or mixed; true / false, odd one out, which came first, guess the year; the ones you have seen rarely come back; Turkish / English). A games gallery with a picture card per game ("Together" / "On the side"), up to 4 tables at once; games open in a small free window sized for each game (or in the video's place, remembered per game) while the film keeps going. **Play on the side:** 🍿 Snack Bar, a little idle game of your own that earns only while you are in a room and its video plays (nothing while you are away) (more with friends, more in voice; everyone's serves fill the room's shared tip jar for +10 %), and 🌱 Window Garden, plants on a window sill that grow while you watch and fill an album (a bloom can give a cutting to a friend in the room), and 🎟️ Five Frames, one five-letter word a day in English or Turkish (a solid frame ✓ right place, a dashed frame • in the word, a faded × not in it); each one starts with a few "How to play" picture cards; a game window's ✕ only puts it away (a game is never lost by it, and the browser asks before you close the tab mid-game); your progress stays in your browser (📲 "Move to another device" takes it to your phone once with a 6-digit code). |
| 🎵 **Queue & voting** | Add, reorder, play now; paste up to 30 links at once. 👍 votes reorder the queue; auto-next can be turned off. |
| ⏰ **Film time** | Plan the start ("in 30 minutes", "tonight 9 pm" or any time); everyone sees a countdown and the video starts for all at once. |
| 💾 **Saved rooms & recap** | One-off or named saved rooms (kept 30 days) that remember where each video stopped. A playful recap of the session with a downloadable image. |

### Everywhere
| | |
|---|---|
| 📱 **Made for phones** | On a phone the room is an app screen: the video edge to edge, everyone's faces and cameras under it, then the chat. ＋ and ⋯ open bottom sheets (add a video, games, invite, settings…), the back button closes them, ⛶ gives a real fullscreen (iPhone too) with a slim column of buttons beside the video. Shorts and games take the whole screen. Everything except film pages works on a phone. **Tablets:** upright, the video sits on top with its buttons beside it and two columns below (the chat; Together, Queue and People), with no scrolling; sideways, the room looks like it does on a computer. |
| 📶 **Hard networks** | On networks where WebSockets never open (some phone hotspots) the room switches by itself to an HTTP fallback and back again when it can. If a room can't be reached, "Try again" and a connection test are one tap away. |
| 📲 **Install as an app** | The site installs as an app on phones and computers and always loads the latest version. |
| 🎨 **Look & sound** | 10 themes (plain and illustrated), a short intro, soft generated sound effects (no files; adjustable or off). English and Turkish, on the site and in the extension (English by default). |

### Host & safety
| | |
|---|---|
| 👑 **Room host** | The first person in is the host and sets the rules in ⚙️ Settings: host-only playback, locked queue, emoji limits, host-only streams, ready check. If the host is gone for more than 20 s, hosting passes to whoever has been in the room longest. The host can hand the role to someone else (👑 in People), remove and ban people, and turn on "Ask before letting people in": someone new waits at the door until the host lets them in or refuses. |
| 🔐 **Private by design** | Video plays in each person's own browser; the server only relays small "pause at 12:34" messages and the room's chat. The extension is dormant outside a room, and the film page can't read which room you are in. User text is never written as HTML; rate limits (also per IP), an origin check, a strict Content-Security-Policy and a frame guard protect the site. |

## How it works

```mermaid
flowchart LR
  subgraph A[Alex's browser]
    SA[Site / extension] --> EA[Sync engine]
    EA <--> PA[(Player)]
  end
  subgraph B[Sam's browser]
    SB[Site / extension] --> EB[Sync engine]
    EB <--> PB[(Player)]
  end
  EA <-- WebSocket --> R{{Durable Object<br/>one per room}}
  EB <-- WebSocket --> R
```

- **The server is the single source of truth.** A room's state is just `{ item, paused, position, rate, updatedAt }`;
  the current position is `position + (serverNow − updatedAt) × rate`. Messages are only sent when someone *does* something.
- **Clock sync.** Clients estimate server time with a few ping/pongs (a mini NTP) and do all math in server time.
- **"Was that the user or me?"** When the engine commands the player it records which event it expects
  (e.g. one `pause`). Expected events are ignored for a moment; anything unexpected is a user action.
  This prevents echo loops without swallowing a real pause.
- **Seeks** are detected from unexpected jumps in time (YouTube has no seek event).
- **Drift** above 1 s jumps back into place; smaller drift is closed by playing ±5 % faster/slower.
- **One Durable Object per room**: rooms scale independently; with WebSocket Hibernation an idle room costs
  nothing. Timers that must survive sleep (ready-check timeout, scheduled start, room deletion) use one storage alarm.
- **Networks without WebSockets** (some phone hotspots): if the WebSocket doesn't open within 6 s the client switches
  by itself to an HTTP fallback (a held request for what the room says, small posts for what we say) with the very
  same messages and rules, and moves back to a WebSocket once one opens again.

### Extension in one paragraph
A Manifest V3 extension with no UI and no room connection of its own. When a page is opened in a room, the site
sends the tab there; on the film page the extension opens `shell.html` as a full-screen layer, which asks the
background for the room and loads the site's room page (`/r/ROOM?shell=1`). The site keeps the room connection;
the extension only relays: a content script in every frame reports its best video, the background picks the
winner and the same sync engine as the site runs there, playback messages go to the site, room state comes back.
The site reports where its player area is; the top frame clips a hole there (`clip-path`) and moves the film's
player into it.

## Privacy

- **No accounts.** You pick a name and an avatar for each room. They stay in your browser.
- **Video never passes through us.** Each person plays the video in their own browser. The server only relays small
  messages such as "pause at 12:34", the room's chat and its queue.
- **Short retention.** A one-off room is deleted 24 hours after it is empty, a saved room after 30 days. Voice,
  cameras and screen sharing go directly between browsers and are never stored.
- **The extension sleeps outside a room.** It does nothing on a page until you open that page from a room, and the
  film site cannot read which room you are in.

Everything we store and why is in the [privacy policy](https://screen-with-me.swm-server.workers.dev/privacy.html?lang=en).

## Security

Found a security or privacy problem? Please don't open a public issue. Use
[private vulnerability reporting](https://github.com/alperenakturk/screen-with-me/security/advisories/new) or e-mail
the address in [SECURITY.md](SECURITY.md).

## Quality

| Check | What it covers |
|---|---|
| Unit tests (`npm test`) | 410 passing: sync engine with a fake clock and player, protocol validation, room rules, ready check, game rules, sound policy, the HTTP fallback, recap, video scoring |
| End-to-end (`npm run e2e`, in CI against a local and then the live server) | Fake users against the real server code: queue, chat, images, host and kick, handover, ready check, pins, custom emojis, host modes, saved rooms, recap, Shorts, search, voice / stream signalling, every game, the HTTP fallback |
| Real Chrome with the extension (`scripts/harness/embed`) | The room layer over a film page: hole placement, no page flash, see-through messages, the film's own bar kept, the dock, video picker, ad tabs, redirects, pre-roll ads |
| Real voice, cameras and streams (`scripts/harness/voice`) | Two Chromes with fake devices: received audio energy and camera frames are measured, on the site and on film pages; free camera / stream windows; browsers that block direct connections |
| Phones, Shorts, YouTube room, TikTok, sounds, hotspot (`scripts/harness/*`) | iPhone and Android layouts, the Shorts rail at many screen sizes, nothing over the YouTube player, a stand-in for TikTok's player protocol, which sounds really play, a proxy that swallows WebSockets |
| Real players (extension code on public demo pages) | **Plyr, hls.js, Video.js**: detection ✓, remote and local actions ✓, 26–100 ms apart |
| Live site (`.github/workflows/monitor.yml`) | An uptime check every 30 minutes (home page, server version, a room join); an `outage` issue while it is down |

What changed in each version: [CHANGELOG.md](CHANGELOG.md). Every version that went live after its tests passed is tagged `v<version>`.


## Tech

TypeScript (strict) everywhere, no front-end framework · Vite · Cloudflare Workers + Durable Objects
(SQLite-backed, WebSocket Hibernation) · Chrome Manifest V3 + esbuild · Vitest · GitHub Actions.

```
packages/shared   protocol + validation, room rules, sync engine, clock, connection, media parsing,
                  ready check, recap, video scoring, logo
apps/server       Worker + Durable Object (one per room)
apps/web          the site (plain TS/HTML/CSS)
apps/extension    browser extension (background, content script, room layer "shell", site bridge, popup)
scripts/          end-to-end tests, real-Chrome extension harness, icon / theme art / avatar generators
store/            Chrome Web Store package and screenshots
```

## Development

Requires Node.js 20+ (CI uses 24).

```bash
npm install
npm run dev          # server on :8787 + site on :5173 (proxies /api)
npm test             # unit tests
npm run typecheck
npm run e2e          # end-to-end against the local server
```

Extension: `npm run build:extension:dev`, then `chrome://extensions` → Developer mode → **Load unpacked** →
`apps/extension/dist`.

Deploy: every push to `main` is tested and then deployed by GitHub Actions (needs the `CLOUDFLARE_API_TOKEN` and
`CLOUDFLARE_ACCOUNT_ID` secrets of the `production` environment; tagging uses the `TAG_TOKEN` repository secret), followed by the end-to-end tests against the live server.
Locally: `npx wrangler login` once, then `npm run deploy`.

## License

© 2026 Alperen Aktürk. All rights reserved ([LICENSE](LICENSE)). The source is published so it can be read. It may not
be copied, modified, distributed or used without written permission. Third-party parts (the word lists, build tools)
keep their own licences: [third-party-notices.txt](apps/web/public/third-party-notices.txt).

## Limitations

- DRM-protected streaming services are not supported yet.
- The extension is not in the Chrome Web Store yet (manual install, about a minute).
- The extension works in Chromium-based desktop browsers (Chrome, Edge, Brave, Opera, Vivaldi). The website also opens in Firefox and Safari (rooms with YouTube or video files, chat, games, voice); pages from other sites need a desktop Chromium browser with the extension.
- Seatlit never hosts or relays video content; it only synchronizes players that each person opens themselves.
