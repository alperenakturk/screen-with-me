# Quiz question sources: licences and an import pipeline

Research note, 22 Nov 2026 (Research helper). Read-only: no code changed.

## Summary

- **Clearly safe to import:** Wikidata structured data (**CC0**), Natural Earth (**public domain**), CIA World
  Factbook archive (**public domain**, US government; the Factbook stopped in Feb 2026, so its numbers are frozen at
  its last edition). Facts themselves are not copyrighted; what is protected is someone's *wording* and *selection*.
- **Avoid shipping:** Open Trivia DB and OpenTriviaQA (**CC BY-SA 4.0**: share-alike would pull our bank, and arguably
  the bundle around it, under BY-SA), The Trivia API (**CC BY-NC 4.0** for free use, paid licence for commercial use),
  jService / J! Archive (Jeopardy clues are Jeopardy Productions' property), Wikipedia *text* (CC BY-SA).
- **Best new source:** questions **generated from Wikidata** with SPARQL (capitals, continents, currencies, elements,
  heights, lengths, populations, founding years) with English and Turkish labels, then checked by script and by a
  reviewer. Realistic yield: **about 1,500–2,500 good questions** in both languages, most of them geography, science
  and closest-number questions.
- Hand-written questions (the current ~5,750) stay the core: generated questions are narrower and drier.
- Several primary pages could not be opened from this session (network block); those points are marked **unverified**
  and cite the best secondary source found.

## 1. What we have today (for the pipeline's output format)

- Banks: `packages/shared/src/games/quiz-questions.ts` (+ `-2` … `-5`, `quiz-bank-4/`, `quiz-bank-5/`). An entry is
  `QuizEntry`: `c` (one of 21 categories in `quiz-categories.ts`), `d` (1–3), `en` / `tr` = `{ q, o }` with the right
  option first (the server shuffles), or `k: 'guess'` + `n` (a closest-number question, no options), `tf`, `typed`,
  `k: 'first' | 'odd' | 'year'`.
- Ids are positions: **only append, never insert** (browsers remember seen ids). An import therefore goes into a **new
  bank file** (e.g. `quiz-bank-6/wikidata-geo.ts`) appended at the end of `QUIZ_BANK_*`.
- Rule in the header of `quiz-questions.ts`: no film / series / game titles, nothing political or religiously
  contested. All questions so far say "Written for Sidelit"; an imported file must say where its facts came from.

## 2. Sources compared

Licence verdicts assume our situation: the repo is public but **all rights reserved, source-available**; the bank is
compiled into our proprietary bundle; paid features may come later.

| Source | Licence (where verified) | Commercial OK? | Share-alike? | Attribution | Turkish | Verdict |
|---|---|---|---|---|---|---|
| **Wikidata** (items, properties, lexemes) | **CC0** for the main, Property and Lexeme namespaces ([Wikidata:Licensing](https://www.wikidata.org/wiki/Wikidata:Licensing), via search result; the page itself was blocked here) | Yes | No | Not required (a thank-you line is polite) | Good labels for well-known items; gaps for obscure ones | **Use** (main source) |
| **Natural Earth** | **Public domain**: "No permission is needed to use Natural Earth. Crediting the authors is unnecessary." ([terms mirror](https://public.data.npolar.no/quantarctica/Quantarctica/Basemap/World/1st_ReadMe_NE_50m_Countries_Terms%20of%20Use%20Natural%20Earth.htm); [naturalearthdata.com/about](https://www.naturalearthdata.com/about/) not reachable here) | Yes | No | Optional ("Made with Natural Earth") | Names in `NAME_TR` field (unverified) | **Use** for country facts (area, continent, neighbours) as a cross-check |
| **CIA World Factbook** (archive) | **Public domain**: "may be copied freely without permission" ([copyright page](https://www.cia.gov/the-world-factbook/about/copyright-and-contributors/), via search). The CIA seal is restricted. **Discontinued 4 Feb 2026** ([NBC](https://www.nbcnews.com/politics/politics-news/cia-discontinues-publication-world-factbook-reference-tool-rcna257515)) | Yes | No | Not required | None (English only) | **Use with care**: good for cross-checking numbers, but frozen from 2026; never use the seal |
| **REST Countries** (apilayer) | Code **MPL 2.0**; data mostly from mledoze/countries ([repo](https://github.com/apilayer/restcountries), archived Jun 2024) | — | — | — | — | **Avoid**: archived, and its data source is ODbL (next row) |
| **mledoze/countries** | **ODbL 1.0** ([LICENSE](https://github.com/mledoze/countries/blob/master/LICENSE)) | Yes | **Yes** (a "derivative database" must stay ODbL; a "produced work" only needs a notice) | Required | **No `tur` translation** | **Avoid**: share-alike risk, no Turkish, Wikidata has the same facts |
| **Unicode CLDR** country / language / currency names | Unicode licence (permissive, notice kept) (unverified here; already judged fine in `word-game.md`) | Yes | No | Keep the Unicode notice | **Yes, full Turkish names** | **Use** for Turkish country names and currency names |
| **Open Trivia DB** (opentdb.com) | **CC BY-SA 4.0** ("All data provided by the API is available under the Creative Commons Attribution-ShareAlike 4.0 International License", [api_config](https://opentdb.com/api_config.php), via search; site blocked here) | Yes, in theory | **Yes** | Required | None (English only) | **Avoid**: BY-SA on a bank compiled into a proprietary bundle; also US-centric, many film / game titles (against our rule), ~4–5k questions (unverified count) |
| **The Trivia API** (the-trivia-api.com) | Free tier **CC BY-NC 4.0**; commercial use needs a paid subscription ([freepublicapis listing](https://freepublicapis.com/the-trivia-api), secondary; official terms page blocked here: **unverified**) | **No** (without paying) | No | Required | None | **Avoid** (would block paid features; a live API is also against our offline rule) |
| **OpenTriviaQA** (uberspot) | **CC BY-SA 4.0** ([LICENSE](https://github.com/uberspot/OpenTriviaQA/blob/master/LICENSE)); the author "gathered" the questions, sources not named | Doubtful | **Yes** | Required | None | **Avoid**: share-alike and unclear origin (likely scraped) |
| **jService / J! Archive** (Jeopardy clues) | J! Archive: the show "and all elements thereof, including … copyright … are the property of Jeopardy Productions, Inc."; reuse terms forbid republication and monetisation ([j-archive.com](https://j-archive.com), [jeopardy_clue_dataset](https://www.github.com/jwolle1/jeopardy_clue_dataset)) | **No** | — | — | None | **Avoid completely** |
| **Wikipedia** (text) | **CC BY-SA 4.0** (and GFDL for most text) ([Help:Copyright](https://www.wikipedia.org/wiki/Help:Copyright), via search) | Yes | **Yes** | Required, per article | Turkish Wikipedia exists | **Avoid copying text**. Use only to *check* a fact; facts are free, sentences are not |
| **TÜİK** (Turkish statistics) | No general reuse / commercial licence found; the micro-data rules ask researchers to cite TÜİK ([search](https://www.turkiye.gov.tr/turkiye-istatistik-kurumu-baskanligi-tuik?lang=en_US)). **Unverified** | Unclear | — | Cite "Source: TÜİK" if used | Native | **Use with care**: take single facts (e.g. "81 provinces", a city's population, rounded) and cite; never copy tables. Prefer the same numbers from Wikidata (often referenced to TÜİK) |
| **Turkish Wikidata labels** | CC0 (part of Wikidata) | Yes | No | Not required | — | **Use**, always with a review pass (missing labels, odd casing, transliterations) |

**Licence lines for `apps/web/public/third-party-notices.txt`** (only for what we actually use):

```
Quiz facts (2026): some quiz questions are written by us from facts in Wikidata (https://www.wikidata.org/),
whose structured data is dedicated to the public domain under CC0 1.0
(https://creativecommons.org/publicdomain/zero/1.0/). No licence is needed; credited here with thanks.
Country facts were cross-checked with Natural Earth (public domain, https://www.naturalearthdata.com/) and
The World Factbook by the US Central Intelligence Agency (public domain). Turkish country and currency names:
Unicode CLDR, Copyright © Unicode, Inc., under the Unicode License (full text: <path to the copy we ship>).
```

(If TÜİK numbers are used directly: "Some Turkish figures: Türkiye İstatistik Kurumu (TÜİK), https://www.tuik.gov.tr/".)

## 3. Why share-alike is the blocker

CC BY-SA 4.0 lets anyone use the material commercially, but anything *adapted* from it must be shared under BY-SA too.
A question bank built from BY-SA questions is an adaptation; shipped inside our bundle, it would have to be offered
under BY-SA, which clashes with "all rights reserved". Rewording each question does not reliably escape this when the
selection and order come from the BY-SA set (and the EU / Turkey also protect databases as such; the Turkish
provision in FSEK is **unverified** here). ODbL has the same effect for databases. GPL is the same idea for code. So:
**CC0 / public domain / MIT / Apache / BSD / CC BY are fine; BY-SA, ODbL, GPL, NC are not, for anything shipped.**
Using a BY-SA source only to *check* one of our facts ships nothing of it and is fine.

## 4. Generating questions from Wikidata

**Question families that work** (each has a clear single answer, labels in both languages, and enough same-type
items for distractors):

| Family | SPARQL core | Kind | Rough yield after review |
|---|---|---|---|
| Capital of a country | `?c wdt:P31 wd:Q3624078; wdt:P36 ?cap` (sovereign state) | 4 options | ~150 |
| Country of a famous city / landmark | `wdt:P17` on cities with `wikibase:sitelinks` ≥ 80 | 4 options | ~200 |
| Continent of a country | `wdt:P30` | 4 options | ~100 (many are too easy) |
| Currency, official language | `wdt:P38`, `wdt:P37` | 4 options | ~200 |
| Chemical element symbol / number | `wdt:P31 wd:Q11344; wdt:P246; wdt:P1086` | 4 options + guess | ~150 |
| Height of mountains | `wdt:P2044` (elevation), sitelinks ≥ 40 | guess (metres) | ~150 |
| Length of rivers | `wdt:P2043` | guess (km) | ~100 |
| Population of countries / big cities | `wdt:P1082` with the latest `pq:P585` | guess (rounded) | ~250 |
| Area of countries | `wdt:P2046` | guess + "which is bigger" (`first`-like) | ~200 |
| Founding / opening year of landmarks, bridges, universities | `wdt:P571`, `wdt:P1619` | `year` / guess | ~200 |
| Planets, moons, stars (counts, diameters) | `wdt:P397`, `wdt:P2120` | guess / options | ~80 |
| Animal facts (class, max speed, lifespan) | `wdt:P171` chain, `wdt:P2052`, `wdt:P2250` | options / guess | ~150 (data patchy) |

Sum: roughly **2,000 candidates that survive automatic checks, 1,500–2,500 kept after review**, plus a few hundred
"which is bigger / older / higher" pairs that can be made from the same numbers.

**Distractors (3 wrong options):** pick from the **same query result** (same class), close in fame
(`wikibase:sitelinks` within ±50 %) and, for geography, close in place (same continent or region), so the wrong
answers are plausible. Never pick an item that is also a correct answer (e.g. a country with two capitals; drop those
questions). For numbers in 4-option form: the true value rounded, plus three values from other items of the same type
or ×0.5 / ×1.5 / ×2, rounded the same way, at least 15 % apart.

**Closest-number questions (`k: 'guess'`):** round to a sensible precision (heights to the metre as given; lengths to
10 km; populations to 2–3 significant figures and say "about … million"); state the unit and, for changing numbers,
the year in the question ("about how many people lived in Japan in 2024?"). Skip a value when Wikidata has two
statements of the same rank that differ by more than 2 %.

**Difficulty `d`:** from fame: sitelinks ≥ 150 → 1, 60–150 → 2, below → 3; a reviewer can move it.

**Category `c`:** by family: geography, science, space, nature, history, world, travel.

**Turkish:** take `rdfs:label` with `"tr"`; if any option lacks a Turkish label, the question becomes English-only
(`tr` left out, as the format allows) or is dropped. Turkish question templates are written by us ("… ülkesinin
başkenti neresidir?"), with suffixes handled by templates that avoid case endings on the label ("Başkenti hangisidir:
Japonya?" style is wrong; prefer "Japonya'nın başkenti hangisidir?" with an apostrophe rule and a vowel-harmony
helper, and a review of every generated line). Country / currency names: prefer CLDR's Turkish names over Wikidata's
where they differ.

## 5. Recommended pipeline

```
scripts/quiz-import/
  queries/<family>.rq          one SPARQL query per family (checked in, short)
  fetch.mjs                    runs the queries against query.wikidata.org (with a generic User-Agent),
                               writes .cache/quiz-import/<family>.json (raw, not committed)
  build.mjs                    raw JSON -> candidates.json (question, options / n, labels EN + TR, d, c,
                               source tag "wikidata:Q123" for each fact)
  check.mjs                    the automatic checks below; writes rejected.json with a reason per item
  review.md (generated)        a human-readable table for the reviewer (EN | TR | answer | options | source)
  emit.mjs                     the approved candidates -> packages/shared/src/games/quiz-bank-6/<family>.ts
```

Network note: `query.wikidata.org` (and `opentdb.com`, `www.wikidata.org`) are **not reachable** from this cloud
session; the fetch step needs that host allowed or runs on the owner's computer. Everything after `fetch` is offline.

**Automatic checks (`check.mjs`):**

1. **Dedupe against the bank:** normalise (lower-case, no punctuation, numbers as digits) and compare the English
   question and the answer with every existing entry; also flag the same *fact* (same answer + same key noun, e.g.
   "Canberra" + "capital").
2. **Answer uniqueness:** the correct option must not be a valid answer to any other option's fact (e.g. two
   capitals, disputed borders); options pairwise distinct in both languages after normalisation.
3. **Same type:** all four options from the same class (all countries, all cities, all elements …).
4. **Numbers:** rounded per family; `n` finite and positive; guess questions state the unit; four-option numbers
   ≥ 15 % apart.
5. **No living-person questions** and nothing about politics, religion, wars, borders under dispute (drop items with
   `wdt:P1336` "territory claimed by", disputed capitals like Jerusalem, Taiwan / Kosovo / Western Sahara status
   questions).
6. **No film / series / game titles** (product rule): drop any candidate whose label or options are instances of
   creative works (`wdt:P31/wdt:P279* wd:Q17537576`), and run the existing title checks if any.
7. **Labels:** every option has an English label; Turkish labels present or the item becomes English-only; no Latin
   transliteration left in a Turkish label where CLDR has a Turkish name.
8. **Freshness:** populations and areas carry the year; values older than 2015 are dropped for populations.
9. **Length:** question ≤ the bank's longest line; options short enough for the phone layout.

**Review:** a reviewer (the Game Studio or an LLM pass followed by a human spot check of at least 1 in 10) reads
`review.md`: wording, difficulty, Turkish grammar, "is this fun?". Reject dull questions (a fifth "capital of X" in a
row is not fun: cap each family per difficulty level).

**Emit:** a new file per family under `quiz-bank-6/`, header comment "Facts from Wikidata (CC0), written for
Sidelit", each entry keeps a source tag in a parallel array or a comment (`// wd:Q17`) so a wrong fact can be traced;
appended at the end of the bank (ids are positions). Tests: the existing `quiz.test.ts` rules + a new test that every
imported entry has both labels or is marked single-language.

## 6. Not recommended

- Scraping any quiz site, quiz app or TV quiz, whatever its licence page says (wording and selection are protected).
- Live calls to a trivia API during a game (against our offline rule and our privacy rule).
- Translating Open Trivia DB questions into Turkish: still an adaptation of BY-SA material.
- Using an LLM to "rewrite" a BY-SA set: same problem; LLM help is fine for wording *our own* Wikidata-based questions.

## Sources

- Wikidata licensing: https://www.wikidata.org/wiki/Wikidata:Licensing (via search; blocked here)
- Open Trivia DB: https://opentdb.com/api_config.php (via search; blocked here),
  https://forums.pixeltailgames.com/t/what-am-i-allowed-to-do-with-the-content-from-opentdb/26248
- The Trivia API: https://freepublicapis.com/the-trivia-api (secondary; official page blocked: unverified)
- OpenTriviaQA: https://github.com/uberspot/OpenTriviaQA (LICENSE fetched: CC BY-SA 4.0)
- J! Archive: https://j-archive.com ; https://www.github.com/jwolle1/jeopardy_clue_dataset
- Wikipedia: https://www.wikipedia.org/wiki/Help:Copyright (via search)
- CIA World Factbook: https://www.cia.gov/the-world-factbook/about/copyright-and-contributors/ ;
  end of publication: https://www.nbcnews.com/politics/politics-news/cia-discontinues-publication-world-factbook-reference-tool-rcna257515
- Natural Earth: https://www.naturalearthdata.com/about/ (blocked here) and terms mirror above
- REST Countries: https://github.com/apilayer/restcountries ; mledoze/countries: https://github.com/mledoze/countries
  (LICENSE fetched: ODbL 1.0)
- TÜİK: no reuse terms found (unverified)
