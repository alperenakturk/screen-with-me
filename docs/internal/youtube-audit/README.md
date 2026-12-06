# YouTube API audit pack (card YTQ1, refreshed by STORE5) and the day of the name

## Day of the name: both submissions, in order

The YouTube API audit form and the Chrome Web Store + Edge submission both wait for one thing: the product name and
its own domain. Everything else is ready (STORE5, 6 Dec 2026). On the day, do these in order. 👤 = only the owner;
everything else is a Developer (lane B) session the Planner opens. Each step is small; never skip one.

**Before the day (no name needed):**
- Card YT-SONG30 merged (two small fixes in how song-list matches are stored, `self-check.md` rule 5).
- MUS5 and MUS2 merged, and this pack and `store-checklist.md` §0 re-checked for them (privacy text, notices).

**The day:**
1. 👤 Pick the name and the domain with the Planner (in the Planner's chat).
2. 👤 Buy the domain on **Cloudflare Registrar**, in the same Cloudflare account as the site
   (`docs/internal/custom-domain.md` §2 step 1). KeePass entry: `Cloudflare – <domain> registrar`. Tell the Planner the
   domain.
3. Developer, only if the name changes: one rename PR. `PRODUCT` in `store/listing.mjs` (the extension, the store
   texts and images follow by themselves), the site's own texts, `scripts/check-name.mjs` (the old name joins `OLD`),
   `README.md` + `README.tr.md`, `privacy.html` / `terms.html` (EN + TR, a dated "Changes" line).
4. Developer: **custom domain step A** (`custom-domain.md` §2 steps 3–5): the domain added to `wrangler.jsonc` routes
   and to `site.config.json` aliases; release. The extension of this release knows the new domain.
5. 👤 **Cloudflare Email Routing** for the domain: `support@`, `privacy@`, `abuse@` forward to the publisher Gmail
   (`custom-domain.md` §4). Then a Developer changes the contact e-mail in `privacy.html`, `terms.html`, `help.html`,
   `SECURITY.md` (EN + TR).
6. Developer: **custom domain step B** (`custom-domain.md` §2 steps 6–7): `site.config.json` `origin` becomes the new
   domain; release; `node scripts/check-domain.mjs --live` green. No store version exists yet, so steps A and B may go
   out the same week (only unpacked installs, which reinstall from the extension page).
7. Developer: `node scripts/check-yt-audit.mjs` (it reads the new address from `site.config.json`): all green.
   `node scripts/day-of-name.mjs --out <folder outside the repo>` writes every text of this pack and `web-store.md`
   with the name, the address and the contact filled in: the owner pastes from those files.
8. Developer: the screenshots in `self-check.md` (day-of checklist) and the screencast (`screencast.md`) on the new
   domain; the store screenshots re-captured (`web-store.md` §1 "To re-capture", then `npm run store`) and given one
   fresh first look.
9. 👤 Read the YouTube usage counters (`quota.md` "The usage table": one `curl` with the token from KeePass) and send
   the JSON (only numbers) to the Planner. The Developer fills the table and picks 150,000 or 100,000 units
   (`quota.md` "The request").
10. 👤 Google Cloud console: open the YouTube API key's settings; if it has website (HTTP referrer) restrictions, add
    the new domain (normally it has none: only our server uses it).
11. 👤 **YouTube form** (https://support.google.com/youtube/contact/yt_api_form), signed in with the Google account that
    owns the Cloud project of `YOUTUBE_API_KEY`: paste the filled `form-answers.md`; type the legal name, the address
    and the project number yourself (they never go into the repository); attach the screenshots and the screencast
    link; submit. Google gives no review time: plan for 4–12 weeks.
12. 👤 **Google Search Console**: verify the domain (a DNS TXT record in Cloudflare), so the store can show it as the
    official URL (`custom-domain.md` §5).
13. 👤 **Chrome Web Store** (`store-checklist.md` §6): the Brave / Edge hand test; 2-step verification on the publisher
    account; open the three demo pages once with the extension; upload the zip, paste the filled `web-store.md` texts,
    upload the images, tick the boxes, **Submit for review**.
14. 👤 **Edge Partner Center** (`web-store.md` §5): the same zip, texts and images.
15. Planner: while either review runs, no `PROTOCOL_VERSION` bump; record each answer; once the quota is granted, the
    new number goes into `docs/internal/costs.md` and `DAILY_UNIT_BUDGET` is raised to 90 % of it.

**Placeholders.** The pack never writes the name or the address by hand: `{NAME}` (`store/listing.mjs` `PRODUCT`),
`{SITE}` / `{HOST}` (`site.config.json`), `{CONTACT}` (the privacy policy's e-mail). `node scripts/day-of-name.mjs`
prints today's values; `--check` (CI) refuses a hand-written name or address in these files. `<…>` is what the owner
types into a form himself.

## The pack

Everything needed to submit the **YouTube API Services – Audit and Quota Extension Form**
(https://support.google.com/youtube/contact/yt_api_form) for a bigger daily quota than the free 10,000 units.
Research behind it: `docs/internal/research/youtube-audit.md` (form fields, rules, timing).

| File | What it is |
|---|---|
| `self-check.md` | Every YouTube API use in today's code, each rule the audit checks, our status, the evidence, the screenshots to take |
| `form-answers.md` | The form's answers in English, field by field, ready to paste (after `day-of-name.mjs`) |
| `quota.md` | How much quota to ask for, with the arithmetic (song lists included), and the usage table |
| `screencast.md` | The 2–3 minute screen recording the reviewer gets, scene by scene |
| `scripts/check-yt-audit.mjs` | Checks a running site's privacy policy, terms and YouTube logo for what the audit needs |
| `scripts/day-of-name.mjs` | Fills the placeholders; `--check` in CI |

## Status (6 Dec 2026)
- Self-check: every rule passes except two, both stated openly:
  - the YouTube logo is drawn 20 px tall, below the brand page's 100 px (it can't fit our 260 px windows or a phone;
    the form says so, `form-answers.md` §8);
  - song-list matches can be stored a little longer than 30 days in two edge cases (`self-check.md` rule 5): card
    YT-SONG30 proposed to the Planner, to merge before the form goes in.
- `check-yt-audit.mjs` green against the built site of today's `main`.
- Still open: the name and the domain (owner), YT-SONG30, the screenshots and the screencast on the new domain.
