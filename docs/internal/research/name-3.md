# Name, round 3: deep check of Seatlit, Sofalight, Lumisofa (research, 23 Nov 2026)

**Question (owner via the Planner, 23 Nov 2026).** `name-2.md` left three finalists to replace "Sidelit" (out:
`sidelit.com` is an adult-flagged photographer site, `sidelit.app` is another company's live app; `domain-name.md`).
The owner asked for a complete check so he does not have to run the trademark search himself.

**Not legal advice.** Every "clean" below means: *no conflicting live mark found in that register as of
23 Nov 2026*. A trademark attorney ("marka vekili") can still find things a word search misses.

**Summary.**

| Rank | Name | Score /50 | Blocker? |
|---|---|---|---|
| 1 | **Seatlit** | **35** | None found. One known risk: the SEAT car brand (reputed in the EU and Türkiye, files software marks) |
| 2 | **Sofalight** | **32** | None found. Weak in search (sofa lamps); `@sofalight` on YouTube is taken |
| 3 | Lumisofa | 25 | **Yes, in practice:** "lumi" is Spanish slang for a prostitute |

**Recommendation: Seatlit**, fallback Sofalight. Drop Lumisofa.

## 0. What could be reached this time

Unlike `name-2.md`, the official registers were reached directly. The environment's network was widened for this job
(the WIPO, USPTO, TÜRKPATENT, store and helper hosts) and the searches ran in headless Chromium, like a person using
the sites, on **23 Nov 2026, 09:45–11:25 UTC**.

| Source | Reached? | How |
|---|---|---|
| Domains (.com .net .app .io .co .tv) | ✅ | Registry RDAP (Verisign, Google Registry, Identity Digital, `.co`, `.tv`); 404 = not registered |
| **USPTO** (US) | ✅ | `tmsearch.uspto.gov` wordmark search; checked with a control ("softlight" → 19 records, "sidelite" → 3) |
| **WIPO Global Brand Database** (77.7 M records, 90 sources, incl. EUIPO, US, UK, DE, FR, ES and Madrid designations of TR) | ✅ | `branddb.wipo.int` "brand name contains"; control "softlight" → 90 records |
| **TÜRKPATENT** (national TR register) | ✅ | `turkpatent.gov.tr/arastirma-yap?form=trademark`, all classes; control "softlight" → 6 records |
| EUIPO eSearch / TMview directly | ❌ | `tmdn.org` redirects automated visitors to an error page; EUIPO data was covered through WIPO GBD instead |
| Chrome Web Store, Google Play | ✅ | store search pages |
| App Store, Product Hunt, Crunchbase | partly | web search only (Product Hunt shows a bot check) |
| GitHub | ✅ repos / ❌ handles | repo search API works; `github.com/<name>` answers 403 to this network |
| Social handles | partly | YouTube ✅; Instagram (429), X (403), TikTok (empty page) block automated visits |
| Google Safe Browsing | n/a | no `.com` is registered, so there is no site to rate yet (see §4) |

## 1. Domains (RDAP, 23 Nov 2026 09:46 UTC; `.io` re-checked 11:25 UTC)

| | .com | .net | .app | .io | .co | .tv |
|---|---|---|---|---|---|---|
| **seatlit** | ✅ free | ✅ | ✅ | ✅ | ✅ | ✅ |
| **sofalight** | ✅ free | ✅ | ✅ | ❔ registry rate-limited (429 twice) | ✅ | ✅ |
| **lumisofa** | ✅ free | ✅ | ✅ | ✅ | ✅ | ✅ |

None is parked or for sale: they are simply unregistered, so they cost the normal price. **Cloudflare Registrar**
sells at cost (no markup, renewal = first-year price). Its checkout was not reachable; third-party trackers give
**.com ≈ $10.46 / year** (Verisign's wholesale price rose ~$0.71 on 1 Nov 2026, so expect ≈ $11.2) and
**.app ≈ $13–14.2 / year**. `.io` ≈ $29–50, `.co` ≈ $8–12, `.tv` not listed. The owner sees the exact price at
checkout. A free name can be taken any day.

## 2. Trademarks

Classes that matter for us: **9** (software, extension, apps), **38** (chat, voice, video), **41** (entertainment,
games), **42** (online software / SaaS).

### 2.1 Exact names and close spellings

| Query | USPTO (US) | WIPO GBD (EU, UK, DE, FR, ES, Madrid …) | TÜRKPATENT (TR) |
|---|---|---|---|
| **seatlit** | 0 | 0 | 0 |
| seatlight / seatlite | 0 / 0 | 0 / 0 | 0 / – |
| seatli… (prefix, TR) | – | – | 1: **SEATLINE** (2014/95541, class 20 furniture, KOBAL İnşaat) |
| **sofalight** | 0 | 0 | 0 |
| sofalite | 0 | 2, both off-field: FR class 5/29 (**expired 2008**), Morocco classes 1/2/17 chemicals | 0 |
| sofalit | 0 | 2, FR class 20 furniture, **both expired** (2003, 2021) | 0 |
| **lumisofa** | 0 | 0 | 0 |
| lumisof… / lumisofia | 0 / 0 | – / 0 | 0 / – |

**Result: no live mark identical or close to any of the three names in classes 9, 38, 41 or 42 in the US, the
WIPO-covered registers (incl. EUIPO) or Türkiye, as of 23 Nov 2026.** The only near hits are dead or in furniture /
chemicals.

### 2.2 The words inside the names

A mark can also clash through its strongest part. What the registers show:

- **SEAT (Seatlit).**
  - **SEAT, S.A.** (the car maker) has **120 filings in TÜRKPATENT**, including recent ones in our classes: "cupra
    connect" (2025, cl. 9), "cupra pulse" (2025, cl. 9 / 41), "exponential experience" (2023, cl. 9 / 41), "cupra
    design house" (2025, cl. 42). In the EU it is a reputed mark (`name-2.md` §4). None of its marks is "SEAT" +
    another word in software, and none is close to "Seatlit".
  - In the US, the live "SEAT" marks in our classes belong to others and are far from us: cybersecurity training
    (reg. 8468142, cl. 41 / 42) and a fibre-optic coupler (sn 99515010, cl. 9).
  - **Risk: low–medium, unchanged from `name-2.md`.** It matters only if we file our own mark in the EU or Türkiye
    (SEAT may oppose on reputation, EUTMR art. 8(5), SMK art. 6/5) or if SEAT ever complains about the store listing.
    "Seat" is an everyday English word and cars are far from a video tool, which weakens such a claim.
- **SOFA (Sofalight, Lumisofa).**
  - US: **SOFA** (Sofa Inc., sn 98125708, cl. 9 / 42, live): AI interior-design and furniture price-comparison
    software. Off-field. Also live: RED SOFA (cl. 9 and 41), SOFA KINGDOM (cl. 41), SOFA YOGA (cl. 41). "Sofa" is
    crowded and weak, so no one owns it for software; it also makes our own mark weaker.
  - "SOFA" apps exist near our field (App Store "Sofa Time" TV tracker, "Sofa: Downtime Organizer" on Product Hunt),
    but none is called Sofalight.
- **LIGHT / SOFTLIGHT (Sofalight).** SOFTLIGHT is live in TR (2023/179128, classes 11 / 17 / 20 / 21 / 35 / 44:
    lighting and furniture) and the US (reg. 8032003, cl. 20 furniture). Off-field; a different word to the ear
    ("soft" vs "sofa").
- **LUMI (Lumisofa).** 840 US records contain "LUMI"; live ones in our classes include D2L LUMI (cl. 9 / 42),
    LUMI (Expedia, sn 50218698, cl. 38 / 41, filed Nov 2026) and LUMI (Bramol, cl. 9 / 41 / 42). "Lumi" is crowded;
    "Lumisofa" as a whole is not close to any of them, but our own mark would be weak.

### 2.3 Legal risk per name

| Name | Risk | Why |
|---|---|---|
| **Seatlit** | 🟡 low–medium | Clean as a whole. SEAT S.A. is reputed and files software marks in TR / EU; worst realistic case is an opposition if we file in the EU / TR, or a letter. |
| **Sofalight** | 🟢 low | Clean as a whole; "sofa" and "light" are common words nobody owns for software. Weak to enforce ourselves. |
| **Lumisofa** | 🟢 low (legal) | Clean as a whole; weak. Its problem is meaning (§4), not law. |

## 3. Products, stores, repos, handles (23 Nov 2026)

| | Seatlit | Sofalight | Lumisofa |
|---|---|---|---|
| Chrome Web Store | no results | no results | no results |
| Google Play | no app of that name (only fuzzy "Sat…" apps) | none (only "…light" apps) | none |
| App Store / Product Hunt / Crunchbase (web search) | none | none ("Sofa" apps only) | none |
| GitHub repos | 1 unrelated (`seatlite-observer`, 0 ★) | 3 tiny personal repos (`GisaGato/SofaLight`, `Muedgar/sofalight_v2_client`, `sofalights` profile) | 0 |
| Web, first page | "Seat-Lite" aircraft seat (Ameco, iF Design 2023), generic "seat" pages | sofa beds and sofa lamps called "Sofa Light" | "Luma" / "Lumis" / "Lumo" sofas |
| YouTube `@name` | ✅ free (404) | ❌ **taken** (an existing channel, no description) | ✅ free |
| Instagram, X, TikTok | not verifiable here | not verifiable here | not verifiable here |

No company, app or extension with any of the three names was found. The social handles must be claimed (and so
checked) by the owner by hand (§6).

## 4. Meanings, slang, filters

| Language | Seatlit | Sofalight | Lumisofa |
|---|---|---|---|
| English | "seat" + "lit" (lit up). "Lit" is also slang for drunk / high (since ~1900) and for "exciting" (2010s); mild | plain, warm | "lumi" means nothing; reads like a sofa model |
| Turkish | read like the **SEAT** car ("se-at"); "lit" = litre (abbr.) | "sofa" is Turkish too (the central hall of a traditional house); "light" = diet product ("light kola") | fully phonetic; no meaning |
| Spanish | read like the SEAT car (a Spanish brand) | "sofá" = sofa; fine | ❌ **"lumi" / "lumia" = prostitute** (colloquial, Spain; SpanishDict, Langenscheidt, Wiktionary; the same word that made news around Nokia's "Lumia"). "Lumisofa" can be heard as "hooker sofa" |
| German | "Sitz-…"; fine | fine | fine |
| French | "lit" = **bed**, so "seat-bed"; harmless, cosy | fine | fine |
| Portuguese | fine | "sofá" = sofa; fine | fine |
| Arabic | no meaning found | no meaning found | no meaning found |
| Other | – | – | Finnish "lumi" = snow; Albanian "lumi" = the river; Romanian "lumi" = worlds (all harmless) |

**Adult / spam.** None of the three `.com` domains is registered, so there is no site for Safe Browsing or parental
filters to rate. That is the best possible start: no history, no old adult or spam category (unlike `sidelit.com`).
First-page search results contain nothing adult for any name. Only the Spanish slang under Lumisofa is an adult
association. After buying, submit the domain for categorization (`parental-filters.md` §4).

## 5. Saying and spelling

| | English speaker hears it → types | Turkish speaker hears it → types |
|---|---|---|
| **Seatlit** | "SEET-lit" → `seatlit` mostly right; risks "seat lid", "seatlight" (buy nothing extra; one redirect domain is optional) | reads "se-at-lit"; from hearing "siit-lit" may type `sitlit` / `siitlit`. Needs to be seen once |
| **Sofalight** | "SO-fa-light" → right; risk `sofalite` | "sofa-layt" → may type `sofalayt`; once seen, easy |
| **Lumisofa** | "LOO-mee-SO-fa" → `loomisofa`, `lumisopha` | read and typed right the first time |

## 6. Score (same 50-point scale as `name-2.md`: five judges × 10)

| Name | Brand strategist | Trademark lawyer | EN user | TR user | Store / filters | **Sum** | Change vs `name-2.md` |
|---|---|---|---|---|---|---|---|
| **Seatlit** | 8 | 6 | 8 | 5 | 8 | **35** | +1: registers confirm no SEATLIT / near mark anywhere |
| **Sofalight** | 6 | 7 | 6 | 6 | 7 | **32** | +2: clean registers, empty stores; YouTube handle taken |
| Lumisofa | 4 | 6 | 4 | 8 | 3 | **25** | −3: Spanish slang is an adult association a store or filter reviewer can hit |

## 7. Recommendation

1. **Seatlit** (`seatlit.com`). Strongest name, now with the register check behind it: no live "Seatlit" or close
   mark in the US, the EU (via WIPO) or Türkiye, no product, all domains free. The SEAT risk stays a *filing* risk:
   before we file our own mark (after 1.0, `name-2.md` §4), show it to a marka vekili with SEAT's TR filings above.
2. **Sofalight** (`sofalight.com`) if the owner wants zero SEAT question or a warmer, plainer word. Clean but weak in
   search; use `@sofalightapp` or similar where `@sofalight` is taken.
3. **Lumisofa: drop.** The Spanish slang is the kind of thing a reviewer or a parent finds in one search.

## 8. What the owner still has to do himself

Nothing for trademarks before buying: the search is done (§2). Only things that need his accounts:

1. **Buy the `.com`** at Cloudflare Registrar the same day he picks (≈ $10.5–11.2 / year; auto-renew on). Optional:
   the matching `.app` (≈ $13–14). KeePass entry and DNS steps: `custom-domain.md` §2.
2. **Claim the handles the same day**: Instagram, X, TikTok, YouTube, GitHub (org). They could not be checked from
   here; if one is taken, use `<name>app`. A few minutes each.
3. Later (after 1.0): our own mark, TÜRKPATENT first (`name-2.md` §4); for Seatlit, ask a marka vekili about SEAT
   first (most do a free preliminary search).

## Sources

All checked 23 Nov 2026.

- RDAP: `rdap.verisign.com/com/v1/domain/<name>.com` (and `/net/`), `pubapi.registry.google/rdap/domain/<name>.app`,
  `rdap.identitydigital.services/rdap/domain/<name>.io`, `rdap.registry.co/co/domain/<name>.co`,
  `rdap.nic.tv/domain/<name>.tv`.
- Registers: [USPTO trademark search](https://tmsearch.uspto.gov/search/search-information),
  [WIPO Global Brand Database](https://branddb.wipo.int/en/similarname),
  [TÜRKPATENT Marka Araştırma](https://www.turkpatent.gov.tr/arastirma-yap?form=trademark). Record numbers are
  quoted in §2 so they can be looked up again.
- Stores: [Chrome Web Store search](https://chromewebstore.google.com/search/seatlit),
  [Google Play search](https://play.google.com/store/search?q=seatlit&c=apps), and the same for the other names;
  GitHub `api.github.com/search/repositories?q=<name>`; YouTube `youtube.com/@<name>`.
- Web: [Seat-Lite aircraft seat (iF Design)](https://ifdesign.com/en/winner-ranking/project/seat-lite-aircraft-seat/573048),
  [Sofa Light sofa bed](https://brionexi.ua/en/sofa-light),
  [Sofa: Downtime Organizer (Product Hunt)](https://www.producthunt.com/products/sofa-4/launches).
- Slang: ["lumi" (Wiktionary via kaikki.org)](https://kaikki.org/dictionary/Spanish/meaning/l/lu/lumi.html),
  [SpanishDict "lumia"](https://www.spanishdict.com/translate/lumia),
  [Langenscheidt "lumi"](https://en.langenscheidt.com/spanish-german/lumi),
  [Windows Central on "Lumia"](https://www.windowscentral.com/lumia-spanish-prostitute),
  [Merriam-Webster on "lit"](https://www.merriam-webster.com/wordplay/lit-meaning-origin).
- EU reputed marks: [EUIPO Guidelines, Part C, art. 8(5)](https://guidelines.euipo.europa.eu/binary/1922895/2005000000).
- Prices (third-party, not Cloudflare's checkout): [whtop .com at Cloudflare](https://www.whtop.com/plans/cloudflare.com/135912),
  [domainoffer .app at Cloudflare](https://domainoffer.net/tld/app/cloudflare),
  [Cloudflare low-cost domains](https://www.cloudflare.com/es-es/application-services/solutions/low-cost-domain-names/).
