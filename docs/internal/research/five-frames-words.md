# Five Frames word lists (FW3): licence-safe sources, English and Turkish

Research note, 22 Nov 2026 (Research helper). Read-only: no code changed. Builds on `word-game.md` (FW, FW1, FW2
history); this note does not repeat it, it judges what FW3 may import, including for commercial use.

## Summary

- **English: clearly safe.** ENABLE (**public domain**) + SCOWL 2020.12.07 (**MIT-like** permissive licence, keep its
  notice), which we already ship, cover every guess and answer we need. Moby (public domain) and Wordnik's list
  (**MIT**) are spare sources. Nothing to change for commercial use.
- **Turkish: clearly safe.** Zemberek-NLP's lexicon (**Apache 2.0**, already shipped) is the only good Turkish word
  list found with a permissive licence. Every other Turkish list is BY-SA (VikiSözlük, KeNet), MPL (hunspell-tr), or
  has no licence / comes from TDK (avoid).
- **Categories:** English from **Open English WordNet** hypernyms (CC BY 4.0, attribution, no share-alike) or
  Princeton WordNet 3.0 (permissive). Turkish: **KeNet is CC BY-SA 4.0 → do not ship**; build Turkish categories from
  **Wikidata Turkish labels (CC0)** + the Zemberek check + review instead.
- **One soft spot:** the "real word" and level filter uses FrequencyWords (**CC BY-SA 4.0**) only offline, nothing of
  it shipped except a 1–3 band digit. Low risk today; before paid features, consider replacing it (section 4).

## 1. What ships today (checked in the repo)

- `scripts/words/build-words.py` downloads the sources into a cache, writes `packages/shared/src/games/words/en.ts`
  and `tr.ts`: `WORDS` (all guesses glued together), answers as base-36 positions, `BANDS` (level 1–3), and
  `CATEGORIES` (seven hand-written lists per language: countries, cities, animals, food, jobs, nature, home, from
  `scripts/words/<lang>-cat-<id>.txt`). `words/blocked.ts` holds the bad-word list used by tests.
- Current sizes: English 7,716 guesses / 2,036 answers; Turkish 7,657 guesses / 2,056 answers.
- `apps/web/public/third-party-notices.txt` already credits ENABLE, SCOWL (full notice), Zemberek (Apache 2.0 full
  text), LDNOOBW (CC BY 4.0), FrequencyWords (filter only), GeoNames (CC BY 4.0).

## 2. English sources

| Source | Licence (verified where) | Commercial | Share-alike | Attribution | Verdict |
|---|---|---|---|---|---|
| **ENABLE** (`enable1.txt`) | **Public domain**: "WORD.LST, is herewith formally released into the Public Domain. Anyone is free to use it or distribute it in any manner they see fit." (quoted in `word-game.md` from [Debian SCOWL copyright](https://sources.debian.org/src/scowl/7.1-1/Copyright/)) | Yes | No | None | **Use** (clearly safe) |
| **SCOWL** 2020.12.07 | **MIT-like**: "Permission to use, copy, modify, distribute and sell these word lists … for any purpose is hereby granted without fee, provided that the above copyright notice appears in all copies…" ([Copyright file](https://raw.githubusercontent.com/kevina/wordlist/master/scowl/Copyright), fetched) | Yes ("sell" is named) | No | Keep the notice (we do) | **Use** (clearly safe) |
| **12dicts** (Alan Beale) | Public domain per the 12dicts readme (**unverified**: wordlist.aspell.net blocked here) | Yes | No | None | Use with care: not needed (SCOWL size ≤ 35 already gives common answers) |
| **Moby Words II** | **Public domain**: "Use, sell, rework, excerpt and use in any way on any platform." (quoted in the SCOWL Copyright file, fetched) | Yes | No | None | Spare source; old and noisy |
| **Hunspell en_US** | Built from SCOWL, same notices (SCOWL README: "derived from many sources under a BSD compatible license … MIT-like", [README](https://raw.githubusercontent.com/en-wl/wordlist/master/README.md), fetched) | Yes | No | Keep notices | Not needed (same words as SCOWL) |
| **Wordnik wordlist** | **MIT** ([repo](https://github.com/wordnik/wordlist), fetched); offensive-word labels only in the paid data | Yes | No | MIT notice | Spare source; needs our bad-word filter |
| **Princeton WordNet 3.0 / 3.1** | WordNet licence, permissive: "Permission to use, copy, modify and distribute this software and database … for any purpose and without fee or royalty", notice on all copies, Princeton's name not in ads (text in [WNDB_License.txt](https://raw.githubusercontent.com/globalwordnet/english-wordnet/main/WNDB_License.txt), fetched; princeton.edu blocked here) | Yes | No | Keep the notice | **Use** for categories (hypernyms) |
| **Open English WordNet** (2023+) | **CC BY 4.0** + the Princeton notice ([LICENSE.md](https://raw.githubusercontent.com/globalwordnet/english-wordnet/main/LICENSE.md), fetched) | Yes | **No** | Credit both Princeton WordNet and the OEWN team | **Use** for categories (newer, fixes many errors) |
| **Wiktionary** | CC BY-SA (Wikimedia text) | Yes | **Yes** | Required | **Avoid** shipping |
| **FrequencyWords** (OpenSubtitles 2018) | Content CC BY-SA 4.0 (per our notices file) | Yes | **Yes** | Required | Filter only, see section 4 |

## 3. Turkish sources

| Source | Licence | Commercial | Share-alike | Verdict |
|---|---|---|---|---|
| **Zemberek-NLP** `master-dictionary.dict` | **Apache 2.0**, "Copyright 2018 Ahmet A. Akın, Mehmet D. Akın" ([LICENSE](https://raw.githubusercontent.com/ahmetaa/zemberek-nlp/master/LICENSE), fetched) | Yes | No | **Use** (clearly safe; already shipped with the full Apache text and a "modified by us" line) |
| **hunspell-tr** (tdd-ai) | **MPL 2.0** ([LICENSE](https://raw.githubusercontent.com/tdd-ai/hunspell-tr/master/LICENSE), fetched) | Yes | File-level copyleft (a modified MPL file must stay MPL and its source be available) | Use with care; not needed |
| **Turkish WordNet / KeNet** (olcaytaner / StarlangSoftware) | Code **GPL-3.0**; data (`kenet.xml`, `turkish*_dictionary.txt`) **CC BY-SA 4.0** ([repo README](https://github.com/olcaytaner/TurkishWordNet), fetched). 77,330 synsets, has hypernymy | Yes | **Yes** | **Avoid shipping** (categories from it would be BY-SA). At most a private cross-check |
| **VikiSözlük / Turkish Wiktionary** | CC BY-SA | Yes | **Yes** | **Avoid** |
| **mertemin/turkish-word-list** | **No licence** in the repo; words from VikiSözlük ([repo](https://github.com/mertemin/turkish-word-list), fetched) | No (no grant) | (BY-SA upstream) | **Avoid** |
| **TDK Güncel Türkçe Sözlük** and "TDK lists" / crawlers | No reuse licence (see `word-game.md`) | No | — | **Avoid** |
| **Wikidata lexemes and item labels (tr)** | **CC0** (Wikidata licensing, via search) | Yes | No | **Use** for Turkish category words (animals, foods, …); Turkish lexeme count **unverified** |
| **Unicode CLDR** (country names in Turkish) | Unicode licence, permissive (unverified here) | Yes | No | Fine for the countries category |
| **GeoNames** cities | CC BY 4.0 (already credited) | Yes | No | Fine (already used) |

## 4. The frequency filter (only soft spot)

FrequencyWords is BY-SA. We use it only at build time as a yes / no "is this a living word" test and to split answers
into three bands; only the band digit ships. A yes / no test and a 3-level band are very thin uses, and words
themselves are not protected, so the risk is low. Before any paid feature, two cleaner options:

- **English:** SCOWL's own size levels (10 … 95) are already a frequency grading under the permissive licence: use
  size ≤ 35 / 50 / 70 for bands 1 / 2 / 3. Google Books Ngram data is CC BY 3.0 (no share-alike; **unverified** here).
- **Turkish:** no permissive frequency list was verified. Options: count words ourselves in a CC0 / public-domain
  Turkish corpus (e.g. Wikidata labels and lexemes are CC0 but small), or keep the bands hand-reviewed. Leipzig Corpora
  Collection licence: **unverified**.

## 5. Recommendation for FW3

**Import nothing new for the guess / answer lists.** The current sources are the clearly safe ones:

| Language | Source | Download | Licence text |
|---|---|---|---|
| EN | ENABLE | https://raw.githubusercontent.com/dolph/dictionary/master/enable1.txt (a mirror; the build already uses it) | Public-domain statement, quoted in the SCOWL Copyright file and https://sources.debian.org/src/scowl/7.1-1/Copyright/ |
| EN | SCOWL 2020.12.07 | https://downloads.sourceforge.net/wordlist/scowl-2020.12.07.tar.gz | `Copyright` inside the tarball; also https://raw.githubusercontent.com/kevina/wordlist/master/scowl/Copyright |
| TR | Zemberek master dictionary | https://raw.githubusercontent.com/ahmetaa/zemberek-nlp/master/morphology/src/main/resources/tr/master-dictionary.dict | https://github.com/ahmetaa/zemberek-nlp/blob/master/LICENSE (Apache 2.0) |

**New categories (if FW3 adds themes):**

- **EN:** Open English WordNet release (https://github.com/globalwordnet/english-wordnet/releases), licence
  `LICENSE.md` + `WNDB_License.txt` in the repo. Walk hyponyms of e.g. `animal.n.01`, `food.n.02`, `fruit.n.01`,
  `vegetable.n.01`, `musical_instrument.n.01`, `body_part.n.01`, `color.n.01`, `sport.n.01`, `tool.n.01`,
  `clothing.n.01`; keep lemmas that are five letters a–z, already in our guess list, and in SCOWL size ≤ 50. Expect
  20–80 words per theme before review.
- **TR:** Wikidata SPARQL (CC0): Turkish labels of items under the same classes (e.g. animal taxa with
  `wdt:P31 wd:Q16521` filtered by fame, food `wd:Q2095`, fruits `wd:Q1364`, instruments `wd:Q34379`), or translate the
  English category words through Wikidata (the English lemma's item → its `tr` label). Keep labels that are five
  letters after Turkish lower-casing **and** are Zemberek lemmas. A Turkish reviewer drops odd ones. This avoids KeNet.
- Hand-written lists stay the default; generated lists only propose words.

**Build steps (both languages), as `build-words.py` already does:**

1. Five letters only, after lower-casing with the right locale: Turkish `İ → i`, `I → ı` (Python: map those two first,
   then `.lower()`; JS: `toLocaleLowerCase('tr-TR')`); English a–z only. Turkish letters allowed: a–z without q, w, x
   plus ç ğ ı ö ş ü; `â î û → a i u`.
2. Drop proper nouns, abbreviations, words with punctuation.
3. Frequency filter (section 4) to drop obscure Scrabble-only words; three bands for levels.
4. Profanity filter: LDNOOBW (CC BY 4.0, already credited) + our `<lang>-exclude.txt` eye review; extend with
   slurs and death / illness words we don't want as a daily answer.
5. Two lists per language: a **big guessable list** (everything that passes 1–3) and a **picked answers list** (common
   words, reviewed, keeps every earlier answer so old days don't change).
6. Credits: the notices file already has the lines; add, only if used:

```
Category word lists (2026): built with help from Open English WordNet (https://en-word.net/, CC BY 4.0,
Copyright the Open English WordNet team), itself based on Princeton WordNet 3.1 (WordNet 3.1 Copyright 2011 by
Princeton University; licence text: <path to the copy we ship>), and from Wikidata labels (CC0 1.0). The lists
are our own selection.
```

## Sources

- SCOWL copyright: https://raw.githubusercontent.com/kevina/wordlist/master/scowl/Copyright (fetched)
- SCOWL README: https://raw.githubusercontent.com/en-wl/wordlist/master/README.md (fetched)
- Open English WordNet: https://raw.githubusercontent.com/globalwordnet/english-wordnet/main/LICENSE.md and
  https://raw.githubusercontent.com/globalwordnet/english-wordnet/main/WNDB_License.txt (fetched)
- Wordnik wordlist: https://github.com/wordnik/wordlist (fetched)
- Zemberek: https://raw.githubusercontent.com/ahmetaa/zemberek-nlp/master/LICENSE (fetched)
- hunspell-tr: https://raw.githubusercontent.com/tdd-ai/hunspell-tr/master/LICENSE (fetched)
- Turkish WordNet / KeNet: https://github.com/olcaytaner/TurkishWordNet (fetched)
- turkish-word-list: https://github.com/mertemin/turkish-word-list (fetched)
- Wikidata licensing: https://www.wikidata.org/wiki/Wikidata:Licensing (via search; blocked here)
- Not reachable from this session (marked unverified above): wordlist.aspell.net (12dicts), wordnet.princeton.edu
