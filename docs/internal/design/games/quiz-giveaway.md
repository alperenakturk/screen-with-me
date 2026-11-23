# Quiz: no answer gives itself away (card WD2)

Card WD2 (23 Nov 2026), a follow-up of GC1 (`quiz-content-trim.md`). The Wikidata-imported currency family asked
"What is the currency of Rwanda?" with "Rwandan franc" among "Namibian dollar · Vanuatu vatu · Panamanian balboa": the
answer was the one option naming the country. The card asked for the fix in `scripts/quiz-import` and a scan of every
other imported family for the same pattern.

## The rule

A question **gives its answer away** when the right option shares a name, or the stem of a name, with the question and
no wrong option does. Stems: the same word, a shared start of 4+ letters reaching to within two letters of the shorter
word (Rwanda / Rwandan, Norway / Norwegian, Türkiye / Türk), or a one- or two-letter code that starts the other word
(the symbol Ca / Calcium). A family's own template words (in more than a quarter of its questions: "currency",
"başkenti") never count. Code: `packages/shared/src/games/quiz-giveaway.ts`; both languages are checked separately.

## Why not the card's first idea

"Wrong options of the same shape" (Rwandan franc · Burundian franc · Congolese franc · Ugandan shilling) still names
Rwanda only in the right one, so the player still matches the name. The reverse question ("Which country uses the
Rwandan franc?") has the same match the other way round. So a currency is now asked by its **unit alone**: the four
options are units, and none says whose it is.

## What changed

| Family | Before | After |
|---|---|---|
| currency (58 lines) | full names ("Rwandan franc") | units: EN the label's last word (pound sterling → Pound), TR the last word without its possessive (Ruanda frangı → Frank; `TR_UNIT`). Wrong units from the same continent first; spelling kin (krona / krone / króna / koruna, rial / riyal, dinar / denar, som / somoni, rupee / rufiyaa) never next to each other. 57 option lists rewritten in place; the 14 currency questions GC1 retired as "silly" are asked again (the duplicates stay retired). |
| element, symbol → name | any wrong elements | wrong elements that also start like the symbol where they exist (C: Carbon · Chlorine · Cobalt · Copper; O: Oxygen · Oganesson · Osmium). |
| element, name → symbol | same first letter | also a wrong symbol that starts the name where one exists (polonium: Po · P · Pd · Pa). 22 element option lists rewritten in place. |
| element, no fix possible | | 22 retired: only one element starts with the symbol (Ba, Br, Fr, U, Xe …), or the symbol is the name's first two letters and no other symbol starts the name (europium Eu, molybdenum Mo …). |
| language | | 8 more retired (Turkmen, Slovene, Maldivian, Nepali, Mongolian, Kyrgyz, Albanian; Burmese in Turkish "Myanmarca"): the language is named after the country, no wrong option can hide that. GC1 had retired 21 of the same kind. |
| capital, city | | none found (the builder already turned down answers inside the question). Guess families have no options. |

Trim list: 771 → 787 lines (−14 currency back, +30). Question texts did not change, so ids and the browsers' seen lists
stay valid.

## How the import keeps ids

`build.mjs` no longer reproduces the released element file line for line (a few element lines come out in another
order or not at all), so a full re-emit would shift ids. `emit.mjs` now fixes a released family **in place**: a line
takes the rebuilt options only when the rebuilt question with the same `// wd:` source has the very same text; nothing
is added, dropped or reordered. `build.mjs` marks what still gives itself away (`⚠ giveaway` in `review.md`, a count
on the console) instead of dropping it; such a line is retired in `quiz-trim.ts`. A brand-new family (no file yet)
leaves giveaways out.

## Test

`quiz-giveaway.test.ts`: the rule on hand examples; no imported capital, city, currency, language or element question
still asked gives itself away in either language; every currency option is one word.
