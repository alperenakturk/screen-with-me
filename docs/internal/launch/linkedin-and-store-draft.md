# Launch notes: LinkedIn post and Chrome Web Store images (draft)

> **Draft for discussion, nothing here is decided.** Written 18 Dec 2026, the day of the rename to Moviemigo, as
> thinking notes for a later talk with the owner. Options, not picks. The store form itself (texts, permission
> justifications, data boxes, reviewer note) already lives in `docs/internal/web-store.md` and
> `docs/internal/store-checklist.md`; the order of the day lives in `docs/internal/youtube-audit/README.md`
> "Day of the name". This file does not repeat them; it only adds LinkedIn and an image plan.
>
> Marks used below: **[docs]** = taken from our repo docs · **[verify]** = general knowledge, check the current rules
> on the day before relying on it.

## 0. Timing (suggestion)

Post on LinkedIn **after** two things are live, so no link in the post or the profile changes later:
1. The own domain (`site.config.json` `origin` = the new address; custom domain steps A and B, `custom-domain.md`).
2. The Chrome Web Store listing is approved and public (then "Get the extension" can point to the store, not to an
   unpacked install).

If the store review drags on (with `<all_urls>` it can take 1–3 weeks [docs]), one option is to post once the domain
is up and say "the extension is in review"; a second short post can follow when it is approved.

## 1. LinkedIn

### 1.1 Post drafts (personal profile, English)

Rules for all three: short, honest, plain words, no hype words ("revolutionary", "game-changer"), no emoji walls, no
promises of unreleased features. Links: the site (own domain) in the post or the first comment (see open question 5).

**Option A: the learner's story**

```
I'm a student learning JavaScript, HTML and CSS. For the past months I've been building Moviemigo, a free tool to
watch a video together with friends, each on their own screen, at the same second.

You create a room, send the link, and when someone pauses or skips, it happens for everyone. Around the video there
is chat, voice, cameras, reactions and a few games to play while you wait. No account, no ads.

It has three parts: a website, a browser extension (for HTML5 video on other sites) and a small server on
Cloudflare that only passes short messages like "pause at 12:34". The video itself never goes through it.

I built it with AI-assisted development: I decided what to build and tested every step by hand, and AI tools helped
me write and check the code. I learned a lot about sync, browsers and testing on the way.

Try it with a friend: <SITE>
The extension: <STORE LINK>
Feedback is welcome.
```

**Option B: the problem first**

```
Watching something "together" over a call usually means someone says "3, 2, 1, play" and one person is always
a few seconds behind.

So I built Moviemigo: a free website where a room keeps everyone's video in sync. Pause, seek or change the speed
and it happens for everyone. Chat, voice and cameras sit next to the video. No sign-up; you send a link.

For videos on other websites there is a Chrome extension (now in the Chrome Web Store) that keeps that page's own
player in step with the room.

I'm a student and this is my biggest project so far, built with the help of AI coding tools.
<SITE>
```

**Option C: the short one (for a carousel or video post)**

```
I built Moviemigo: watch a video with friends, each on your own screen, at the same second.
Free, no account, no ads. Website + Chrome extension.
Made while learning JavaScript, with AI-assisted development.
<SITE>
```

**Optional Turkish variant (for a second post or the comments; only if the owner wants Turkish on his profile)**

```
JavaScript, HTML ve CSS öğrenen bir öğrenciyim. Son aylarda Moviemigo'yu yaptım: arkadaşlarınla bir videoyu,
herkes kendi ekranında, aynı saniyede izlemek için ücretsiz bir araç.

Oda kuruyorsun, linki gönderiyorsun; biri durdurunca ya da sarınca herkeste oluyor. Yanında sohbet, ses, kamera ve
beklerken oynanacak oyunlar var. Hesap yok, reklam yok. Yapay zekâ destekli geliştirmeyle yaptım.
<SITE>
```

Notes on the drafts:
- All feature claims come from `README.md` (sync, chat, voice, cameras, games, no account, video never passes through
  the server) [docs]. "No ads" is true for us; YouTube / Twitch / Kick players can show their own ads
  (`store-readiness.md` S-4), so "no ads from us" is the safer wording if someone asks.
- The extension sentence says "HTML5 video on other sites", never names a service or site (CLAUDE.md §6).
- "AI-assisted development" is stated once, plainly. Whether to name the tools (Claude Code) is open question 3.

### 1.2 What to attach

Three choices, roughly best first:

| Choice | What | Pros / cons |
|---|---|---|
| a. Short screen recording (30–60 s) | Two windows side by side: create room → send link → friend joins → pause in one, the other pauses → chat line + reaction → games hall | Shows the sync, which pictures can't. Needs a demo video (generated colour gradient, as in `store-capture.mjs`) and made-up names (Alex, Sam). Add burned-in captions; many people watch muted [verify]. |
| b. Carousel of 4–6 images | LinkedIn "document" post (a PDF, one image per page) [verify] | Easy to make from existing assets; reads well on phones. |
| c. One hero image | The GitHub banner or the social preview | Fastest; least informative. |

Suggested carousel (existing assets; all need the Moviemigo name on screen first, see 1.4):
1. `docs/internal/design/github/social-preview.png` (1280×640) or `banner-en@2x.png`: name + slogan "Different screens,
   same moment."
2. `docs/readme/home.jpg`: "One button makes a room."
3. `docs/readme/room.jpg`: "Chat, reactions and controls beside the video."
4. `docs/readme/cameras.jpg`: "Voice and cameras next to the video, never over it."
5. `docs/readme/games.jpg`: "Games to play while you wait."
6. `store/screenshot-2.png` (room tab → film tab) or `docs/readme/phone.jpg`: "Works with the extension on other
   sites / on a phone too."

Sizes: LinkedIn shows square (1080×1080) or portrait (1080×1350) images biggest in the feed [verify]. The repo assets
are landscape (1280×800 / 16:10 or wider), so either place them on a 1080×1350 dark background with one caption line,
or accept smaller landscape tiles. `store/src/shots.html` could grow a `?shot=li-1..6` mode for this later (an idea,
not a card).

**Link preview warning:** the site's `og:title` / `og:description` are Turkish ("Sana bir koltuk ayırdım 🍿 ·
Moviemigo", "Linke tıkla, odaya gir, film başlasın." in `apps/web/index.html`), built for WhatsApp invites. A link in
an English LinkedIn post will show that Turkish card. See open question 4.

### 1.3 "Projects" section on the profile

- **Title:** Moviemigo: watch videos together, in sync
- **Dates:** start month (owner to fill) – present
- **Link:** the site (own domain). Optionally a second media item: the GitHub repo.
- **Skills (tags):** JavaScript, TypeScript, HTML, CSS, Chrome Extensions, WebSockets, WebRTC, Cloudflare Workers,
  Playwright, Git / GitHub Actions. (Pick ~5; LinkedIn limits how many skills attach to a project [verify].)
- **Description** (≤ 2,000 characters [verify]; this draft is about 1,150):

```
Moviemigo is a free tool for watching a video together with friends, each on their own screen, at the same second.
No account and no ads: you create a room, share the link, and when anyone plays, pauses, seeks or changes the speed,
it happens for everyone.

What it does
- Website: rooms with a shared queue, YouTube search and many other link types, chat, reactions, voice and cameras
  (directly between browsers), table games and side games, English and Turkish. Works on computers and phones.
- Browser extension (Manifest V3, Chromium browsers): keeps the HTML5 video on another website in sync with the room
  and shows the room around it. It does nothing outside a room.
- Server: a Cloudflare Worker with one Durable Object per room. It only relays small messages; the video never
  passes through it.

How it is built
TypeScript everywhere, no front-end framework. The server is the single source of truth for each room's playback
state; clients estimate the server clock and a sync engine closes small drift by playing slightly faster or slower.
Every change goes through a pull request with unit tests, end-to-end tests against a real server and about a hundred
browser test pages; a merge deploys automatically.

I built it as a student learning web development, with AI-assisted development: I set the direction, tested by hand
and reviewed the work; AI tools helped write and check the code.

The source is public to read (all rights reserved).
```

### 1.4 Things to avoid

- Never "open source". The repo is public, source-available, all rights reserved (`LICENSE`, CLAUDE.md §6).
- Never name films, series, piracy sites or DRM services, not even as "works with ..."; a service is named only if it
  really works (YouTube, Vimeo, TikTok, SoundCloud, Twitch, Kick are the website's own players [docs]).
- No screenshots that show the old names (Seatlit, Sidelit, ScreenWithMe) or the `workers.dev` address once the domain
  is live. Today `docs/readme/*.jpg` and `store/*.png` were captured before the rename and very likely show "Seatlit"
  in the header / tab titles: re-shoot before using them.
- No promises of unreleased things (an app, more services, DRM support, a store date before it is approved).
- No donation ask in the post (donations only after 1.0, `VIZYON.md`).
- No real people's names or faces in demo shots unless they agreed; use Alex / Sam / Jo / Mia and avatars.
- No private e-mail in the post; the contact for feedback is the site's feedback form / help page.

## 2. Chrome Web Store

### 2.1 Images: what the store asks for

| Asset | Size | Required? | We have | Source |
|---|---|---|---|---|
| Store icon | 128×128 PNG (artwork ~96×96 with transparent padding [verify]) | Yes | `store/icon128.png` | [docs] size; padding rule [verify] |
| Screenshots | 1280×800 (or 640×400), 1 to 5 | At least 1 [verify] | `store/screenshot-1..5.png`, 1280×800 | [docs] |
| Small promo tile | 440×280 | Yes for a public listing [verify] | `store/promo-small.png` | [docs] size |
| Marquee promo tile | 1400×560 | Optional (used only if the store features the item) | `store/promo-marquee.png` | [docs] |
| Promo video | a YouTube link | Optional [verify] | none | could reuse the 1.2a recording |
| Edge Add-ons logo | 300×300 | Yes, for Edge | `store/edge-logo-300.png` | [docs] `web-store.md` §5 |

The sizes match `web-store.md` §1 and `store-checklist.md` §2. Whether the small promo tile is strictly required and
the icon padding rule: re-read the current "Supplying images" page on the day [verify].

### 2.2 Which 5 screenshots, in what order

Today's plan in `web-store.md` §1 is good; keeping it, with caption ideas (the current headlines are in
`store/src/shots.html`):

1. **Film tab with the room around the video** (chat with a reaction under a line, CHAT1). Caption: "Watch videos
   together, in sync, on almost any site."
2. **Room tab → "Go to the film" → film opens in a new tab.** Caption: "Your room stays in its tab; the film opens
   beside it."
3. **The call window over the film tab** (polished, CAM14). Caption: "Your call floats on top while you watch."
4. **A game table in the room.** Caption: "Play together while you wait."
5. **Privacy points + the invite window.** Caption: "Private by design: no account, no ads from us, idle outside a
   room."

Alternative worth discussing: swap 4 (games) for a "pick the right video" shot (the picker), which is closer to the
extension's single purpose; games are a website feature and `store-readiness.md` S-2 warns that a listing full of
non-sync features invites "multiple purposes" questions.

### 2.3 What must be re-made after the rename

Everything that shows a name or the address, so in practice **all images**:
- `store/promo-small.png`, `promo-marquee.png`, the browser-tab title in every screenshot: drawn from `PRODUCT` in
  `store/listing.mjs` (`'Moviemigo'` since NAME6, 18 Dec). `npm run store` redraws them
  [docs].
- `store/src/captures/*.png` (real screens from 1 Dec 2026 [docs]): the site's own header / wordmark and the invite
  box's address are inside the pictures, so they need a real re-capture with `scripts/store-capture.mjs` after the
  own domain is in `site.config.json` [docs: `web-store.md` §1 "To re-capture"].
- `store/icon128.png`, `edge-logo-300.png`: only if the logo changes with the name (open question 1).
- `store/listing-en.txt` / `listing-tr.txt`: regenerated from `listing.mjs` (never hand-edited) [docs].
- While re-capturing, apply the cheap wording fixes from `store-readiness.md` if still open: shot 5 "No ads, no
  tracking" → "No ads from us" (S-4).
- After: one fresh first look at the images (QA1 style) [docs].

### 2.4 Submission walkthrough

1. Finish the "Day of the name" steps 1–8 (`youtube-audit/README.md`): domain, address, contact e-mails, re-captured
   images, `day-of-name.mjs` fills the texts [docs].
2. Developer account: chrome.google.com/webstore/devconsole with the publisher Google account (already exists,
   non-trader [docs]). A one-time registration fee (about US$5) if it was not paid yet [verify].
3. Turn on 2-step verification on that Google account; it is required to publish [docs + verify]. Verify the contact
   e-mail in the dashboard [docs].
4. Hand test in Brave and Edge right before submitting (STATUS.md hand test 36) [docs].
5. Open the three demo pages of the reviewer note once in Chrome with the extension; a video must be found [docs].
6. **New item** → upload `store/screenwithme-<version>.zip` (the file name keeps the old prefix on purpose) [docs].
7. **Store listing** tab: texts from the filled `listing-en.txt`, then add Turkish; category; the images from 2.1;
   homepage and support URLs [docs: `web-store.md` §1].
8. **Privacy** tab: single purpose statement, the three permission justifications (`storage`, `scripting`,
   `<all_urls>`), "No remote code", the data-usage boxes, the three statements, privacy policy URL [docs: §2].
9. **Distribution**: Free, all regions; Public or Unlisted (see below) [docs: §3].
10. Reviewer note / test instructions [docs: §4].
11. Consider ticking "publish manually after approval" (deferred publishing) so the listing goes live when the owner
    chooses, e.g. together with the LinkedIn post [verify: the option's current name and place].
12. **Submit for review.** Expect a few days; with `<all_urls>` 1–3 weeks is normal [docs]. No `PROTOCOL_VERSION`
    bump while it runs [docs].
13. Same package on Edge Partner Center [docs: §5].
14. After approval: `extension.html` gets an "Add to Chrome" button, site links point to the store [docs].

**Unlisted vs public:** Unlisted = only people with the link can find and install it; good for a quiet first week
with friends, and it still goes through the same review [docs + verify]. Public = searchable in the store. Switching
from Unlisted to Public later is a distribution change, which may trigger another short review [verify].

## 3. Open questions for the owner

1. Does the logo / icon change with the name, or only the wordmark? (Decides whether `icon128.png` and the Edge logo
   are re-made.)
2. LinkedIn: which draft tone (A learner story, B problem first, C short)? English only, or a Turkish one too?
3. Name the AI tools used (e.g. "built with Claude Code") or keep "AI-assisted development" general?
4. The site's link preview (`og:` tags) is Turkish. Keep it (invites are mostly Turkish friends) or make an English
   one for LinkedIn / the store? (A product-language decision: English first per CLAUDE.md §3, but the invite slogan is
   the owner's.)
5. Link in the post body or in the first comment? (People say LinkedIn shows posts with outside links less [verify];
   the owner may not care.)
6. Store first as Unlisted for a week, or Public right away?
7. Screenshot 4: keep games, or swap for the "pick the right video" shot?
8. Attach a short screen recording (needs a free hour to record and caption) or a carousel?
9. Link the GitHub repo on LinkedIn too, or only the site?
