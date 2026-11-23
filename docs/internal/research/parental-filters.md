# Parental and family filters blocking the site (research, 23 Nov 2026)

**Trigger.** On 23 Nov 2026 the owner reported that a friend could not open the site from home. The home internet had a
child-safety filter switched on. This could be the ISP's "Güvenli İnternet" family profile or the router's parental
controls; we don't know which.

**Question.** Why does it block `screen-with-me.swm-server.workers.dev`? What fixes it, with a domain or without one, and
what does that cost?

**Limits of this research.** It was done from a cloud session that cannot reach the filters' DNS resolvers, `guvenlinet.org.tr`
or the ISPs' pages. **Nothing below was tested against a live filter.** The answer rests on the vendors' and BTK's
published rules, cited at the end. The first step in the recommendation is therefore a cheap diagnosis.

## 1. Short answer

There is no sign that anyone flagged our *content*. The block comes from **where the site lives**, and the cause depends
on the kind of filter:

1. **A whitelist filter blocks every site that is not on its list.**
   - Türk Telekom says its **"Çocuk" (child) profile works by whitelist**.
   - That profile is part of the BTK-run Güvenli İnternet service, which every Turkish ISP offers.
   - A small new site is not on that list, so it is blocked. A new own domain would be blocked too, until BTK adds it.
2. **A category filter blocks some categories outright.** Router and DNS filters (Trend Micro in TP-Link and ASUS
   routers, Cloudflare 1.1.1.3, NextDNS, OpenDNS, DNSFilter, Fortinet) do this to sites that are:
   - **uncategorized**;
   - **newly registered / newly seen**;
   - in **proxy / anonymizer / hosting** categories.

   `*.workers.dev` is a weak spot here for two reasons:
   - **Shared reputation.** Thousands of strangers' sites share the `workers.dev` name, and it is heavily abused for
     phishing and web proxies (the threat reports in the sources list many such subdomains).
   - **Categories are per domain.** Most vendors rate the registered domain (`workers.dev`). Our site inherits whatever
     label and reputation `workers.dev` has, and we can't change it.
3. **A blacklist filter blocks only what is on its list.** The Güvenli İnternet **"Aile" (family) profile** blocks the
   domains, subdomains and IPs on the BTK list. We found no report that BTK lists all of `workers.dev`; a Turkish court
   did block a single workers.dev subdomain in Sep 2026. If the friend is on the Aile profile, the BTK lookup in §3
   shows whether our address is on the list.

Most likely the friend is on (1) the Çocuk profile, or (2) a router filter that blocks uncategorized or unknown-reputation
sites. Neither is about anything we did, and both are fixed the same way: **a domain of our own that is categorized and
submitted to the lists.**

## 2. How each kind of filter treats us

| Filter | How it decides | `workers.dev` today | New own domain |
|---|---|---|---|
| Güvenli İnternet **Çocuk** (BTK; TT, Turkcell, Vodafone, all ISPs) | whitelist set by BTK | blocked unless listed | blocked unless listed; **a site owner may apply to BTK** (the "usul ve esaslar" give site owners a right to apply and object) |
| Güvenli İnternet **Aile** | blacklist set by BTK | open unless listed | open unless listed |
| ISP modem "aile profili" switches | same BTK profiles applied on the line | as above | as above |
| Router parental controls (TP-Link HomeShield / HomeCare, ASUS AiProtection = Trend Micro; Netgear; others) | category per age group; "uncategorized" or "proxy" often blocked for children | inherits `workers.dev`'s label | uncategorized until rated → **submit to Trend Micro Site Safety Center** |
| Cloudflare 1.1.1.3 (Families) | malware + adult categories from Cloudflare's categorization (same as Gateway) | depends on Cloudflare's `workers.dev` rating | rated by Cloudflare; **Cloudflare Radar categorization feedback** |
| NextDNS, DNSFilter, Netskope, Palo Alto | often block "newly registered domain" | not new | blocked **30 days** (Palo Alto 32) after registration, then drops off by itself |
| FortiGuard (Fortinet) | NRD ~10 days, then "Not Rated" (often blocked) until rated | inherits | **FortiGuard rating submission** |
| OpenDNS FamilyShield / Cisco Umbrella | adult + proxy/anonymizer; "newly seen" 24 h | inherits | Cisco Talos / Umbrella categorization request |
| Symantec / Bluecoat, Netstar, SonicWALL, Sophos | category; uncategorized often blocked in school / work profiles | inherits | one submission form each (§4) |

**Why not just fix `workers.dev`'s rating?** The category belongs to Cloudflare's shared domain, not to us.
- A recategorization request for one subdomain is often ignored, or applied to all of `workers.dev`, which vendors won't
  do for a domain full of phishing.
- Phishing reputation also rubs off: some engines rate `workers.dev`-like names as "suspicious".
- We can still try it for free (§3, step 3), but it is not a fix we control.

## 3. Recommendation

**Do step 1 now (free). Buy the domain now and submit it.** The domain move itself (`custom-domain.md`) can follow on
its own schedule.

1. **Diagnose (free, this week).** Ask the friend for a screenshot of the block page, or of the error. What it shows
   tells which filter it is:
   - a BTK / ISP page that says "Güvenli İnternet" → the ISP's profile; the friend checks which one (Çocuk or Aile) in
     the ISP's app;
   - a router page with a Trend Micro / HomeShield / AiProtection logo → the router;
   - a plain "site can't be reached" → a DNS filter such as 1.1.1.3, OpenDNS or NextDNS.

   Also look the address up at `guvenlinet.org.tr/sorgula` (needs a Turkish connection).
2. **Immediate help for the friend (free).** The parent who set the filter can allow the site:
   - on the router: the allow list / "Approved sites";
   - on NextDNS / AdGuard / CleanBrowsing: the allow list;
   - on Güvenli İnternet, there is no personal allow list. They can move the line from Çocuk to Aile, which is free by
     SMS code per ISP (see `guvenlinet.org.tr/basvuru`).

   This is the family's choice. We don't tell users to switch filters off.
3. **Submit the current address (free, ~1 hour, may not stick).** Use the forms in §4 to submit
   `screen-with-me.swm-server.workers.dev` as "Streaming Media / Entertainment" (or the vendor's nearest category).
   Low odds, for the reasons in §2.
4. **Own domain (recommended fix, ~$10–15 a year).**
   - **Which.** A `.com`; `.app` if the `.com` is taken. Both go on **Cloudflare Registrar** (at cost, same account as the
     Worker; `custom-domain.md` §2 step 1). Avoid cheap novelty TLDs (`.xyz`, `.top`, `.click`, `.online`…): many
     filters rate them as high-risk by default.
   - **The clock.** Buy it **as early as possible**, even before the move. Newly-registered blocks end 10–32 days after
     registration whatever we do, and the age counts from **registration**, not from when the site moves there.
   - **First, a holding page.** Put the site (or a small honest landing page) on the domain at once, so vendors see real
     content when they review it.
   - **Then submit it** to every vendor in §4 (one afternoon, owner or Developer). Most answer in 1–5 days.
   - **Then apply to BTK** for the Güvenli İnternet Çocuk whitelist: the friend's case, and probably the most common
     filter for Turkish families.
5. **Watch it.** After the move, one Developer card adds a line to `scripts/monitor.mjs` (or the uptime cron) that asks
   Cloudflare's 1.1.1.3 and OpenDNS FamilyShield whether the domain resolves, and opens an issue if it stops resolving.
   GitHub Actions can reach these over DoH; this cloud session cannot.

**Without a domain** we can only do steps 1–3. Nothing in the code changes how filters see `workers.dev`, and `pages.dev`
or other shared hosts have the same problem.

## 4. Where to submit a domain (all free; no account unless noted)

| Vendor (used by) | Check and submit |
|---|---|
| **BTK Güvenli İnternet** (all Turkish ISPs' Aile / Çocuk profiles) | check: `https://www.guvenlinet.org.tr/sorgula`; apply / object: the contact on `guvenlinet.org.tr` (site owner's right in BTK's "Güvenli İnternet Hizmetine İlişkin Usul ve Esaslar"). The exact form was not reachable from here: **the first job of whoever does this step** is to find it |
| **Cloudflare** (1.1.1.3, Cloudflare Gateway, Zero Trust customers) | `https://radar.cloudflare.com/categorization-feedback/` (Cloudflare login helps; we have one) |
| **Trend Micro** (TP-Link HomeShield/HomeCare, ASUS AiProtection, Trend home products) | Site Safety Center `https://global.sitesafety.trendmicro.com/` → check → "request a review" |
| **Cisco Talos / Umbrella / OpenDNS** | `https://talosintelligence.com/reputation_center` → "Web categorization" dispute (Cisco account) |
| **Fortinet FortiGuard** (many schools, offices, some ISPs) | check `https://www.fortiguard.com/webfilter`, submit `https://www.fortiguard.com/faq/wfratingsubmit` |
| **Symantec / Bluecoat (Broadcom)** | `https://sitereview.bluecoat.com/` |
| **Palo Alto Networks** | `https://urlfiltering.paloaltonetworks.com/` (NRD drops after 32 days by itself) |
| **Netstar** (some Japanese / Asian router and mobile filters) | `https://www.netstar-inc.com/eng/` "URL category inquiry" (form address not verified here) |
| **SonicWALL** | `https://cfssupport.sonicwall.com/Support/web/eng/newui/ratingReview.jsp` |
| **Sophos** | `https://support.sophos.com/support/s/filesubmission` → "Web Address" |
| **Webroot / BrightCloud** (many routers and OEM filters) | `https://www.brightcloud.com/tools/url-ip-lookup.php` → change request |
| **NextDNS, DNSFilter, Quad9** | NextDNS: new domains unblock after 30 days; DNSFilter: a customer must ask; Quad9: check `https://www.quad9.net/result/` |

Category to ask for, the same everywhere: **"Streaming Media" / "Entertainment"** (secondary "Games" is fine). Never
"Proxy", "File sharing" or "Peer-to-peer", even though voice goes peer-to-peer.

## 5. Costs

| Item | Cost |
|---|---|
| `.com` at Cloudflare Registrar | ≈ $10.5 a year, the same at renewal (at cost) |
| `.app` at Cloudflare Registrar | ≈ $13–15 a year (`.app` forces HTTPS, which we use anyway) |
| Cloudflare Email Routing (support@ / privacy@ / abuse@) | free |
| Vendor submissions, BTK application | free; ~half a day of work in all |
| Monitor line (step 5) | free (GitHub Actions minutes, public repo) |

Prices are from third-party comparisons of Sep 2026. Check `cloudflare.com/products/registrar/` at purchase.

## 6. Proposed card (for the Planner)

**DOM1: Own domain early, and get it past family filters.**
- **What**
  - The owner buys a `.com` (or `.app`) on Cloudflare Registrar now.
  - A Developer does `custom-domain.md` step A at once (the domain as an alias, ideally before the store's first
    version).
  - The owner or a session submits the domain to the vendors in `parental-filters.md` §4 and applies to BTK for the
    Güvenli İnternet whitelist.
  - After step B, a monitor line checks 1.1.1.3 and OpenDNS FamilyShield.
- **Why.** Homes with a child filter can't open `workers.dev`: one friend could not, 23 Nov 2026. Newly-registered blocks
  need 10–32 days to age out, so the clock should start before launch.
- **Done when**
  - the domain serves the site;
  - Cloudflare Radar, Trend Micro, FortiGuard and Talos show it as Streaming / Entertainment;
  - the BTK application has been sent and its answer logged in STATUS;
  - the friend's home opens it (a hand test);
  - the monitor check is in CI;
  - Test Lab: none (no UI). The monitor's own run is the scenario.

## Sources
- Türk Telekom, Güvenli İnternet (Çocuk = whitelist, Aile = blacklist): https://www.turktelekom.com.tr/guvenli-internet, https://www.turktelekom.com.tr/destek/destek-servisleri
- BTK, Güvenli İnternet Hizmetine İlişkin Usul ve Esaslar: https://www.btk.gov.tr/uploads/boarddecisions/guvenli-internet-hizmetine-iliskin-usul-ve-esaslar.pdf
- GüvenliNet, profile codes per ISP and lookup: https://www.guvenlinet.org.tr/basvuru
- Turkcell, Güvenli İnternet settings: https://www.turkcell.com.tr/destek/islem-merkezi/ayarlarim/guvenli-internet-ayarlarimi-nasil-degistirebilirim
- Court block of a single workers.dev subdomain (Sep 2026): https://boceksozendayakistiyor.5785.workers.dev/
- Cloudflare, 1.1.1.1 for Families uses Gateway categorization: https://blog.cloudflare.com/introducing-1-1-1-1-for-families/ and the 1.1.1.3 miscategorization post: https://blog.cloudflare.com/the-mistake-that-caused-1-1-1-3-to-block-lgbtqia-sites-today
- Palo Alto, NRD for 32 days: https://knowledgebase.paloaltonetworks.com/KCSArticleDetail?id=kA10g000000PPImCAO
- Fortinet, NRD / newly observed domain logic: https://community.fortinet.com/fortigate-3/troubleshooting-tip-newly-registered-domain-and-newly-observed-domain-and-webfilter-category-processing-logic-132212
- Netskope NRD 30 days: https://community.netskope.com/real-time-protection-key-policies-72/best-practices-newly-registered-domains-ndrs-7668
- DNSFilter new domains: https://www.dnsfilter.com/blog/risks-and-dangers-of-new-domains
- Vendor submission list: https://gist.github.com/grovesNL/2d00b568038bd28896d44d1b5b3299cd
- workers.dev phishing abuse and vendors rating it: https://ringsafe.in/cloudflare-fronted-phishing-in-2026-how-workers-pages-tunnels-and-r2-became-default-phishing-infrastructure/, https://phishfort.com/cloudflare-drop-trusted-cdn-phishing-abuse/, https://gridinsoft.com/online-virus-scanner/url/worker-dev
- Parental control over / under-blocking study (TP-Link, Netgear, ASUS…): https://tma.ifip.org/2025/wp-content/uploads/sites/14/2025/06/tma2025_paper51.pdf
- Trend Micro categories and Site Safety Center: https://helpcenter.trendmicro.com/en-us/article/tmka-10607
- Registrar prices: https://www.cloudflare.com/products/registrar/, https://frontdeskreview.com/software/domain-registrars/cloudflare-registrar/
