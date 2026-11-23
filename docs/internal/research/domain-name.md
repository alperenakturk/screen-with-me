# Domain for Sidelit: sidelit.com, sidelit.app and alternatives (research, 23 Nov 2026)

**Question (owner, via the Planner).** The owner buys the site's own domain this week. Are `sidelit.com` and
`sidelit.app` free? If taken: by whom, what is on them, are they for sale, when do they expire? If free: price and
renewal at Cloudflare Registrar. Close alternatives, name clashes, a recommendation.

**How it was checked.** This is the first research that could reach the registries (earlier: `name-sidelit-check.md`
§"Domains", all blocked). The environment's network now allows the public RDAP servers. Lookups ran on
**23 Nov 2026, ~01:40 UTC**:

- **`.com` / `.net`:** Verisign (`rdap.verisign.com`).
- **`.app`:** Google Registry (`pubapi.registry.google`).
- **`.io`:** Identity Digital (`rdap.identitydigital.services`).
- **`.co`:** `rdap.registry.co`.
- **`.tv`:** `rdap.nic.tv`.
- **The two taken sites** were opened directly.

Trademark registries (USPTO, EUIPO, TÜRKPATENT) were still not reachable. Prices come from web search excerpts, not
from Cloudflare's checkout. Not legal advice.

## 1. Results

| Domain | Status (RDAP) | Details |
|---|---|---|
| **sidelit.com** | ❌ **taken since 2 Feb 2009** | Registrar Namecheap; **expires 2 Feb 2028**; last changed 7 Jun 2026 (renewed); NS `net21.com` / `sitewelder.com`. `www.sidelit.com` serves **"John D. C. Masters Photography"**, a personal portfolio, with the line "Proofs of age on file" (the US notice adult and nude-art sites carry). No "for sale" page, no broker. |
| **sidelit.app** | ❌ **taken since 21 Jun 2026** | Registrar Name.com; expires 21 Jun 2027; hosted on Vercel. A **live product named "Sidelit"**: "See it differently", an iOS & Android app that offers other angles on a worry ("Not advice. Not therapy."). Free tier + **Pro $2.99 / month**. Operator **Focovi LLC**, Delaware law; terms and privacy "Effective June 2026"; `hello@` / `privacy@sidelit.app`. |
| getsidelit.com | ✅ free (Verisign 404) | |
| sidelitapp.com | ✅ free | |
| watchsidelit.com | ✅ free | |
| sidelit.net | ✅ free | |
| sidelit.co | ✅ free (`.co` registry 404) | |
| sidelit.io | ✅ free (Identity Digital 404) | |
| sidelit.tv | ✅ free (`.tv` registry 404) | |

"Free" means not registered at the time of the lookup. A free name can be taken any day, so buy as soon as the owner
picks.

### What "taken" means here

- **sidelit.com is not realistically buyable.**
  - The owner has held it 17 years and renewed it this June until 2028.
  - It runs a real site and has no for-sale signal.
  - A cold offer through a broker (Namecheap / Afternic / Sedo) costs a broker fee. A personal-name portfolio domain
    often isn't sold at all, or only for high three to four figures.
  - Not worth it now. If the owner ever wants it, a backorder or broker request is the only way. Do not contact the
    holder from a project address before the owner decides.
- **sidelit.com is also a risk for us whatever we buy.**
  - Anyone who types "sidelit.com" from memory lands on an adult-flagged photography portfolio.
  - Parental filters may file it under nudity, and our users include young people.
  - This argues for an address that does not *look* like `sidelit.<something>` with a typo-able ending. `getsidelit.com`
    is still a .com, so a person who remembers "it's a .com" types the right thing.
- **sidelit.app is gone for good.**
  - It belongs to an active company, renewed yearly, with paying users.

## 2. Name clashes (bonus from the lookups)

| Who | What | Since | Risk for us |
|---|---|---|---|
| **Focovi LLC, "Sidelit"** (`sidelit.app`) | Consumer mobile app in the App Store and Google Play, paid tier | June 2026, **before our rename (3 Nov 2026)** | 🟠 **The real one.** Same name, same broad class (downloadable software, class 9; online services, class 42). They are the earlier user in the US. The markets differ (a reflection / wellness tool vs. a watch-together tool), which lowers the chance of confusion, but app stores and a later USPTO filing by them could still lead to a complaint. No registered "Sidelit" mark was found in web search mirrors (only SIDELITE, SLIDELITE for lights and furniture). |
| kulaxa/sidelit (GitHub) | Linux sidebar showing coding agents' state, v0.11 (Oct 2026) | 2026 | 🟢 open-source dev tool, no domain, no store |
| heath0xFF/sidelit (GitHub) | macOS Markdown editor for coding agents ("working name") | 2026 | 🟢 same |
| Steel Art "Sidelit™" signs | Illuminated signage | older | 🟢 other goods (class 11/20); noted in `name-simple-and-sidelit.md` |
| "SIDLIT 2026" | Education conference | yearly | 🟢 different spelling and field |

**What the owner should know.** Trademark law protects a name per *goods and services*, so two apps with the same name
in different fields can coexist. But the Chrome Web Store, App Store and Play Store act on complaints, and a US company
with paying users is the one most likely to complain if it grows. This doesn't block buying a domain. It matters most
**before the store listing goes public** (submitted ~25 Nov 2026), because renaming after reviews and users is costly.
The name is the owner's decision. Concrete checks:

- `tmsearch.uspto.gov` and EUIPO eSearch: search "SIDELIT" and owner "Focovi".
- TÜRKPATENT: search "SIDELIT".
- Ask the attorney the question already in `name-research.md` §"Questions for a lawyer".

## 3. Prices (Cloudflare Registrar, at cost; renewal = same price)

| TLD | ~ per year | Note |
|---|---|---|
| `.com` | **~$10.11–10.46** | Verisign's wholesale + ICANN fee; cheapest, most trusted |
| `.net` | ~$11–12 | |
| `.co` | ~$12 | Easily mistyped as `.com`, which here leads to the adult-flagged portfolio |
| `.app` | ~$13 (n/a: taken) | HSTS-preloaded (HTTPS only); fine for us, since we only serve HTTPS |
| `.io` | ~$34–45 | 3–4× the price; registry wholesale is high |
| `.tv` | ~$30–40 | Not confirmed for Cloudflare |

Sources disagree by cents to a few dollars. The owner sees the real price at checkout
(`dash.cloudflare.com` → Domain Registration → Register Domains). Cloudflare charges no markup and renews at the same
price.

## 4. Filters and the choice of ending

From `parental-filters.md`:

- **`.com` is the safest** for filters. Novelty endings are more often blocked as "suspicious".
- **Every new domain is "newly registered" for 10–32 days**, whatever the ending, so buy first and move later.
- `.com`, `.net`, `.co`, `.io` are all common and not on typical "risky TLD" lists. `.com` has the best reputation.
- The prefix `get…` doesn't matter to filters. They rate the domain's content once it's submitted for categorization.

## 5. Recommendation

**Buy `getsidelit.com` now** (~$10.5 / year at Cloudflare). Optionally also buy `sidelit.net` or `sidelit.co`
(~$12 each) only as redirects, never as the main address.

Why:

- **Both first choices are taken and not for sale.** `.com` is a 17-year personal site. `.app` is a live company
  with the same name.
- **`.com` has the best trust with filters, schools and people**, and costs the least. `get<name>.com` is a common,
  well-understood pattern for apps whose bare `.com` is taken.
- **People who remember "it's a .com" still type correctly.** With `sidelit.co`, a slip of one letter lands them on
  an adult-flagged site.
- `sidelit.io` costs 3–4× for no gain to our users; `.tv` is similar.
- `watchsidelit.com` is longer and harder to say aloud. `sidelitapp.com` is fine but reads like the Focovi app.

**Separate from the domain, the owner's call:** the Focovi "Sidelit" app is a name clash that predates our rename. If
the owner wants to reconsider the name, the cheapest moment is **before** the store listing is approved and **before**
the domain is bought. Then a new name gets its own domain check, the same way as here.

After the purchase: `custom-domain.md` §2 step 1 (KeePass entry), then tell the Planner. Submit the domain for
categorization the same day (`parental-filters.md` §4).

## Sources

- RDAP: `rdap.verisign.com/com/v1/domain/<name>`, `pubapi.registry.google/rdap/domain/sidelit.app`,
  `rdap.identitydigital.services/rdap/domain/sidelit.io`, `rdap.registry.co/co/domain/sidelit.co`,
  `rdap.nic.tv/domain/sidelit.tv` (23 Nov 2026).
- Sites: `https://www.sidelit.com/`, `https://www.sidelit.app/` (+ `/terms/`, `/privacy/`), 23 Nov 2026.
- GitHub: [kulaxa/sidelit](https://github.com/kulaxa/sidelit), [heath0xFF/sidelit](https://github.com/heath0xFF/sidelit).
- Trademark mirrors: [SIDELITE 75016076](https://markinton.com/trademark/sidelite-75016076),
  [SLIDELITE 88546084](https://markinton.com/trademark/slidelite-88546084).
- Prices: [Cloudflare Registrar](https://www.cloudflare.com/products/registrar/),
  [PriceWorld (Cloudflare)](https://priceworld.com/domains/cloudflare/),
  [domaindetails](https://domaindetails.com/registrars/cheapest),
  [dev.to registrar comparison](https://dev.to/techsifted/best-domain-registrars-in-2026-where-to-actually-buy-your-domain-1h47).
