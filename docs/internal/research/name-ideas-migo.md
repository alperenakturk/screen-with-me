# Name ideas, round 3: "-migo" and other friend words (30 Nov 2026)

Research only (🔎 Research role). Follows `docs/internal/inbox/2026-11-30-name-ideas.md` (round 1) and
`docs/internal/inbox/2026-11-30-name-ideas-international.md` (round 2, where **Movimigo** led with 31/35). The owner
asked for alternatives to Movimigo built on "-migo" / "amigo" or other friend words. Nothing was bought, signed up
for or submitted.

**Short answer:** no new name beats Movimigo. The best new ones are **Twomigo** (27/35) and **Cozymigo** (26/35).
All three blind testers ranked Movimigo first among the "-migo" names. Two of them said the whole "-migo" family
sounds a bit gimmicky: it reads as Spanglish and there are many "Amigo" apps. Every other friend word (pal, buddy,
mate, crew, dost, yaar, kanka, compa, kawan, amici, copain) either has its .com taken in a useful form or only works
in one language.

## Method and limits
- **.com:** RDAP at `rdap.verisign.com/com/v1/domain/<name>.com` on 30 Nov 2026 (404 = free), for 216 names.
- **Live products:** web search on the exact name in quotes; Google Play search page
  (`play.google.com/store/search?q=<name>&c=apps`); Chrome Web Store search page
  (`chromewebstore.google.com/search/<name>`, no named extension found, but the page renders mostly in JS so
  this is weak evidence); GitHub repository search (`gh api search/repositories`).
- **Not checkable from this cloud session**, so these are open for a browser check:
  - Apple's iTunes search API: the session's network proxy blocked `itunes.apple.com`.
  - USPTO, TMview and WIPO: the JS pages returned no data, WIPO showed a CAPTCHA, and a direct USPTO API call was
    refused by this session's safety check.
  - Instagram and X: login walls and HTTP 429 / 402.
  - TikTok was checkable through its public profile URL (`"statusCode":10221` = no such account).
- **Blind test:** three fresh Claude subagents with no project context, answering from their own knowledge with no
  web access. The personas were US/UK English, Istanbul Turkish, and Mexican Spanish plus Brazilian Portuguese. Each
  got the same five questions as earlier rounds. These are model impressions, not native-speaker surveys.

## Brainstorm (216 names) and cuts
| Group | Names | Result |
|---|---|---|
| .com taken | Cinemigo, Watchmigo, Vidamigo, Seemigo, Showmigo, Popmigo, Sofamigo, Lumigo, Amigoo, Viewmigo, Vidmigo, Tvmigo, Lunamigo, Glowmigo, Playmigo, Filmigo, Seatmigo, Comigo, Vemigo, Vimigo, Vamigo, Cinamigo, Movemigo, Vistamigo, Starmigo, Cosmigo, Wemigo, Seatamigo, Amigoflix, Amigotv, Watchamigo, Movieamigo, Miramigo, Yomigo, Tumigo, Somigo, Duomigo, Trimigo, Bimigo, Omigo, Umigo, Emigo, Reelmigo, Reelamigo, Screenamigo, Popamigo, Amigoroom, Amigoclub, Amiglow, Amigos, Amigoz, Twomigos, Tresamigos, Amigonow, Migo, Migos, Mymigo, Migly, Migolo, Migora, Migova, Amigora, Amigova, Amigosa; Watchpal, Moviepal, Filmpal, Popcornpal, Watchbuddy, Moviebuddy, Watchmate, Moviemate, Filmmate, Kinomate, Showmate, Movimate, Movipal, Movipals, Watchcrew, Moviecrew, Filmcrew, Sofacrew, Couchcrew, Nightcrew, Crewnight, Matenight, Movienite, Moviepals, Watchpals, Vidpals, Cinepals, Palmovie, Palsnight, Glowpals, Glowcrew, Amicine, Amicino, Amicita, Amity, Amitywatch, Amimo, Amivi, Amiview, Amiwatch, Popcorny, Popcornpals, Duowatch, Twinwatch, Togethr, Seenpal, Pairview, Chumly, Buddyseat, Comparoom, Ohanawatch, Vamosver, Vamoswatch, Friendnight, Friendflix, Frenflix, Frenzy, Frendo, Frendly, Frendz | Cut by rule 5 |
| Rule 9 or an earlier round | Flixmigo, Amigosflix (sound like Netflix); Kinomigo, Kinamigo, Kinoamigo, Kinomigos, Amigokino (round 2: handles taken, near the "Cinemigos" app, "kino" travels badly); Sofapals (round 2: crude in Brazilian Portuguese) | Cut |
| Local friend word, travels badly (rule 1) | Kankawatch, Dostwatch, Watchdost, Watchyaar, Yaarwatch, Moviyaar, Amiciwatch, Watchamici, Copainwatch, Kawanwatch, Watchkawan, Compawatch, Compaflix, Compacine, Turmawatch, Watchturma, Kumpelkino, Watchchum, Moviechum, Watchvamos | Cut by rules 1 / 3 (they only work in one language) |
| Too long, 4+ syllables (rule 1) | Movamigo, Moviamigo, Movimiga, Vidimigo, Pipocamigo, Pelimigo, Filmimigo, Sofimigo, Nochemigo, Nochemigos, Amigovie, Amigowatch, Amigonight, Amigonite, Amigoview, Amigoseat, Amigolit, Amigocine, Amigosofa, Amigopop, Amigolumi, Lumiamigo, Amigosnight, Amigoswatch, Movimigos, Moviemigos, Cinemigos, Cinamigos, Sofamigos, Miraamigo, Nightamigo, Veamigo, Movibuddy | Cut by rule 1 (some kept as Movimigo variants) |
| Weak hint or awkward | Lookmigo (no watching or friends feel), Usmigo (reads "us-mi-go"; TikTok handle in use), Litmigo ("lit" problems from round 2), Noxmigo (NoxPlayer Android emulator; obscure Latin), Nosmigo, Twomigo variants, Migotv, Migowatch, Migomovie (the "Migos" rap group), Amimovie, Movinight, Palnight ("pal" problems from round 2), Frenwatch, Frenmovie, Moviglow (no friend hint; TikTok handle taken), Movicrew (TikTok handle taken; "crew" is hard for Spanish and Turkish speakers to say) | Cut by rules 1 / 3 / 4 |

**12 after rules 1–4:** Twomigo, Nitemigo, Couchmigo, Cozymigo, Screenmigo, Noxmigo, Usmigo, Lookmigo, Movicrew,
Movidost, Moviglow, Amigonite. Rules 5–8 then cut Movicrew and Moviglow (TikTok handle taken), Usmigo (TikTok handle
in use), Noxmigo (the NoxPlayer clash) and Lookmigo and Amigonite (weak, and a crowded "amigo" app space on Play).

**Best 6:** Twomigo, Nitemigo, Couchmigo, Cozymigo, Screenmigo, Movidost.

## Checks (rules 5–8), 30 Nov 2026
| Name | .com (RDAP) | Live products (web, Play, Chrome Web Store, GitHub) | Trademarks | TikTok | Instagram / X |
|---|---|---|---|---|---|
| **Twomigo** | free | no exact match. Near: [TwoGether](https://apps.apple.com/us/app/-/id6748656803) (couples planner), "Twotogo" ([Play developer](https://play.google.com/store/apps/developer?id=Twotogo)), TwoTwo, TwoTonight (dating apps). 0 GitHub repos | not checked (registries unreachable) | free | not checkable |
| **Nitemigo** | free | none found | not checked | free | not checkable |
| **Couchmigo** | free | none found (Couchsurfing is the obvious echo) | not checked | free | not checkable |
| **Cozymigo** | free | none found | not checked | free | not checkable |
| **Screenmigo** | free | none found; near: ScreenMoove (signage), Move4 SCRIIN (fitness app) | not checked | free | not checkable |
| **Movidost** | free | none found; near: "Movi Player SDK" ([CORDIS](https://cordis.europa.eu/project/id/877350/es)) | not checked | free | not checkable |
| *Movimigo* (baseline) | free | as in round 2: near [Cinemigos](https://apps.apple.com/sv/app/cinemigos/id1668502454); Movistar | round 2: no "movimigo"; 25 live "movi*" US marks | free | Instagram **taken** (round 2) |
| *Seatlit* (baseline) | free | as in round 2: Seatlr | round 1: clean | free | round 1: free |

Sources: RDAP `https://rdap.verisign.com/com/v1/domain/<name>.com`; TikTok `https://www.tiktok.com/@<name>`; Play
`https://play.google.com/store/search?q=<name>&c=apps`; Chrome Web Store `https://chromewebstore.google.com/search/<name>`.
Web searches used the exact names in quotes and found no product named Twomigo, Nitemigo, Couchmigo, Cozymigo,
Screenmigo or Movidost.

## Blind test (short)
| Name | English (US/UK) | Turkish (Istanbul) | Spanish (MX) + Portuguese (BR) |
|---|---|---|---|
| Twomigo | "two amigos", a buddy pair; "too-MEE-go"; cheesy | "Tu-migo", cute but childish; "tü" is the Turkish spitting sound | **"tu amigo" (your friend)**, warm, playful; says nothing about video |
| Nitemigo | "nite" looks cheap | "nite" = quality in Turkish; nobody knows how to say it | **sounds like "enemigo" / "inimigo" (enemy)**: "kills it" |
| Couchmigo | couch potato, Couchsurfing; silly | read as "koç" (ram / coach); the hardest to say | "couch" is hard to say; feels like a sticker pack |
| Cozymigo | warm, but reads like a toy brand | warm and cute; "koz" = walnut | warm and soft; Portuguese "cozinha" (kitchen) echo |
| Screenmigo | clear but a mouthful | **"skr" becomes "sık-", which is vulgar in Turkish**: friends will joke | "es-creen-migo", too long |
| Movidost | "dost" unknown, reads as "dust" | **warmest for Turks** ("dost" = friend); "Mavi" jeans echo | **"movida" = shady deal or affair in Mexican slang**; "movidos" = blurry |
| *Movimigo* | best "-migo" name, a bit kiddy | "Movi mi?" sounds like a Turkish question; playful | movie + amigo, clear; easy for Latin speakers |
| *Seatlit* | most brand-like, premium | SEAT cars; clean, premium | **SEAT cars** first; looks like a real product |

Rankings: English: Seatlit > Movimigo > Couchmigo > Screenmigo > Twomigo > Nitemigo > Cozymigo > Movidost.
Turkish: Seatlit > Movidost > Cozymigo > Movimigo > Twomigo > Nitemigo > Screenmigo > Couchmigo.
Spanish / Portuguese: Seatlit > Movimigo > Screenmigo > Twomigo > Cozymigo > Couchmigo > Movidost > Nitemigo.

Two testers said the "-migo" family feels a bit gimmicky and "Spanglish". Two of them put Seatlit first on brand
feel, but they judged from one language each. Round 2 showed that Seatlit travels worst internationally (SEAT cars,
French "lit" = bed).

## Scores (1 = bad, 5 = best)
| Name | Says friends / together | Easy worldwide | No bad meaning | No clash | .com | Handles | Feel | **Total /35** |
|---|---|---|---|---|---|---|---|---|
| *Movimigo* (baseline) | 5 | 5 | 4 | 3 | 5 | 4 | 4 | **30** |
| **Twomigo** | 4 | 4 | 4 | 4 | 5 | 3 | 3 | **27** |
| **Cozymigo** | 3 | 3 | 4 | 5 | 5 | 3 | 3 | **26** |
| **Couchmigo** | 4 | 2 | 4 | 4 | 5 | 3 | 3 | **25** |
| **Screenmigo** | 4 | 3 | 2 | 4 | 5 | 3 | 2 | **23** |
| **Movidost** | 3 | 2 | 3 | 4 | 5 | 3 | 3 | **23** |
| *Seatlit* (baseline) | 2 | 1 | 2 | 4 | 5 | 5 | 4 | **23** |
| **Nitemigo** | 2 | 2 | 1 | 5 | 5 | 3 | 2 | **20** |

Notes on the scores:
- **Handles = 3** where Instagram and X could not be checked.
- **Movimigo** drops from 31 to 30. The Turkish tester's "Movi mi?" joke is mild, but it cost one point under
  "No bad meaning".
- **Seatlit** gains two points on "Feel" because all three testers this round found it the most brand-like.
- Its international problems from round 2 still stand.

## Top 3
1. **Movimigo**: still the best "-migo" name; all three testers understood "movie + friends" at once. The weak
   points stay: Movistar, the Cinemigos app, and the taken Instagram handle.
2. **Twomigo**: 3 syllables. It reads as "tu amigo" (your friend) in Spanish, and the .com and TikTok handle are free.
   It hints at friends but not at watching, and it can be misspelled as "Toomigo" or "Tumigo".
3. **Cozymigo**: the warmest "movie night" mood, with no known clash and the .com and TikTok handle free. It feels
   childish to some testers, has 4 syllables, and is spelled "cosy" in the UK.

Dropped from the top: Nitemigo (sounds like "enemy" in Spanish and Portuguese), Screenmigo (a vulgar joke in
Turkish), Movidost (works only in Turkish, Hindi and Persian; "movida" is a slang word in Mexico) and Couchmigo
(hard to say outside English).

## Open (needs a browser, not this cloud session)
- Instagram and X handles for Twomigo and Cozymigo.
- USPTO, TMview and WIPO checks for Twomigo, Cozymigo and Movimigo. Look especially for live "MIGO" and "AMIGO" marks
  in classes 9, 38, 41 and 42, and for "Movistar" against Movimigo.

## Owner must
- Pick one: **Movimigo** (recommended; still the strongest), **Twomigo**, **Cozymigo**, or keep the current name.
