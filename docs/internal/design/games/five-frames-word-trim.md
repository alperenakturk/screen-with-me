# Five Frames word trim (card GC1)

Owner, 22 Nov 2026: take obscure or odd answer words out of Five Frames, keeping the rule that a day that already
happened never changes. The Quiz part of the card is in `quiz-content-trim.md`.

## How

- Two reviewers read every answer (English 2036, Turkish 2056) and the ten category lists of each language, one brief:
  **obscure** (most adults would not know it: jargon, dialect, archaic), **odd** (abbreviations, bare past verb forms,
  inflected forms instead of a lemma, interjections, foreign words, spelling variants, names and units), **crude**
  (slurs, vulgar or sexual double meanings, grim words). Hard words stay: Hard mode keeps real, rarer words.
- I read both lists again and put back nine English words that are fair Hard answers (nadir, glyph, tilde, geode,
  offal, scion, folio) or fair city answers (Adana, Konya), and kept Turkish plants at 21 words (hatmi, funda stay
  there; funda still leaves the daily word).
- Turkish came out low (2 %): the Turkish list is lemmas picked by hand, so it had little to take out; I did not pad it.

## QZ10: everyday words for Normal (28 Nov 2026)

Owner: Normal (Medium, the default and the daily word) gave absurd words. Medium drew bands 1–2, and band 2 held words
such as edict, friar, gable, waive (EN) or helak, lütuf, sikke, telef (TR). Two reviewers read every band 1 and 2
answer with one brief: would a typical adult know it readily and find it fair? I then took a few soft Turkish calls
back out (konak, kiler, mecaz, sıfat, terim, senet) and added a few after reading a 200-day sample (EN evade, imply,
repel; TR malum, şayet, ebedi, temin, dekan).

- **EN:** 330 flagged (band 1: 13 of 845, band 2: about 45 %). **TR:** 252 (band 1: about 3 %, band 2: about 31 %).
- The list is `words/uncommon.ts`. From **day 30 (30 Nov 2026)** on, Easy and Medium never give these words; Hard
  and Mixed still do, and every word stays an allowed guess. Days 1–29 keep their words (fingerprint test).


- **EN:** 140 of 2036 daily answers (6.9 %): crude 12, obscure 48, odd 80; categories 7 (cities 7).
- **TR:** 41 of 2056 daily answers (2.0 %): obscure 25, odd 16; categories 11 (cities 9, clothes 1, nature 1).

## Past days stay as they were

The day's word is the list shuffled with a fixed seed (`answerFor`), so taking a word out of a list would move every
day, past ones too. Instead the words stay in the lists and `words/retired.ts` names them per list (the daily word,
each category). From **day 25 (25 Nov 2026, each player's own date)** on, a list with retired words plays a fresh walk
over the words left (its own seed); days 1–24 still draw from the whole list, so they keep their word. Retired words
stay allowed guesses. A test fingerprints every level's and category's answers for days 1–24 against the values taken
before the change, and walks 400 days from day 25 to check no retired word comes.

Cost: day 25 starts a new round, so a word seen in the first 24 days can come again sooner than once per round.

Later trims: `retired.ts` is frozen from day 25 on too (changing it moves days ≥ 25); a later trim adds a second trim
day the same way.

## English

| list | word | band | reason | note |
|---|---|---|---|---|
| daily | began | 1 | odd | past verb form |
| daily | begun | 1 | odd | past verb form |
| daily | chose | 1 | odd | past verb form |
| daily | drank | 1 | odd | past verb form |
| daily | dealt | 1 | odd | past verb form |
| daily | eaten | 1 | odd | past verb form |
| daily | flown | 1 | odd | past verb form |
| daily | froze | 2 | odd | past verb form |
| daily | heard | 1 | odd | past verb form |
| daily | knelt | 2 | odd | past verb form |
| daily | leapt | 2 | odd | past verb form |
| daily | meant | 1 | odd | past verb form |
| daily | risen | 2 | odd | past verb form |
| daily | shone | 2 | odd | past verb form |
| daily | shook | 1 | odd | past verb form |
| daily | slept | 1 | odd | past verb form |
| daily | smote | 3 | odd | past verb form |
| daily | stood | 1 | odd | past verb form |
| daily | swore | 1 | odd | past verb form |
| daily | swung | 2 | odd | past verb form |
| daily | threw | 1 | odd | past verb form |
| daily | tried | 1 | odd | past verb form |
| daily | woken | 2 | odd | past verb form |
| daily | wrote | 1 (was a past answer) | odd | past verb form |
| daily | wrung | 3 | odd | past verb form |
| daily | arose | 2 | odd | past verb form |
| daily | awoke | 2 | odd | past verb form |
| daily | clung | 2 | odd | past verb form |
| daily | crept | 2 | odd | past verb form |
| daily | drove | 1 | odd | past verb form |
| daily | dwelt | 3 | odd | past verb form |
| daily | flung | 2 | odd | past verb form |
| daily | shown | 1 | odd | past verb form |
| daily | slung | 3 | odd | past verb form |
| daily | slunk | 3 | odd | past verb form |
| daily | stung | 2 | odd | past verb form |
| daily | blown | 1 | odd | past verb form |
| daily | taken | 1 (was a past answer) | odd | past verb form |
| daily | swept | 1 (was a past answer) | odd | past verb form |
| daily | aspic | 3 | obscure | aspic jelly, little known |
| daily | auger | 3 | obscure | tool jargon |
| daily | burro | 3 | obscure | regional loanword for donkey |
| daily | calyx | 3 | obscure | botany jargon |
| daily | canto | 3 | obscure | poetry jargon |
| daily | chock | 3 | obscure | rare noun |
| daily | clime | 3 | obscure | archaic poetic |
| daily | cruet | 3 | obscure | rare tableware word |
| daily | cubit | 3 | obscure | archaic unit |
| daily | curio | 3 | obscure | rare |
| daily | dross | 3 | obscure | rare, literary |
| daily | dryad | 3 | obscure | mythology jargon |
| daily | duchy | 3 | obscure | rare historic term |
| daily | grist | 3 | obscure | only in idiom |
| daily | guano | 3 | obscure | rare; bird droppings |
| daily | joist | 3 | obscure | building jargon |
| daily | kudzu | 3 | obscure | regional plant name |
| daily | laity | 3 | obscure | church jargon |
| daily | lipid | 3 | obscure | biology jargon |
| daily | locus | 3 | obscure | technical |
| daily | modal | 3 | obscure | technical |
| daily | ovoid | 3 | obscure | technical |
| daily | pasha | 2 | obscure | historic title |
| daily | prate | 3 | obscure | archaic |
| daily | pupal | 3 | obscure | biology jargon |
| daily | skein | 3 | obscure | rare craft word |
| daily | sloop | 3 | obscure | sailing jargon |
| daily | stave | 3 | obscure | rare |
| daily | stile | 3 | obscure | rare, regional |
| daily | tenon | 3 | obscure | carpentry jargon |
| daily | toady | 3 | obscure | rare |
| daily | umber | 3 | obscure | rare color term |
| daily | whelk | 3 (was a past answer) | obscure | rare seafood |
| daily | whelp | 3 | obscure | archaic |
| daily | borax | 3 | obscure | chemical, rare |
| daily | rebus | 3 | obscure | rare |
| daily | shuck | 3 | obscure | regional |
| daily | cheep | 3 | obscure | sound word |
| daily | mealy | 3 | obscure | rare adjective |
| daily | waxen | 3 | obscure | literary |
| daily | oaken | 3 | obscure | literary |
| daily | afire | 3 | obscure | archaic |
| daily | conic | 3 (was a past answer) | obscure | math jargon |
| daily | zonal | 3 (was a past answer) | obscure | technical |
| daily | diode | 3 | obscure | electronics jargon |
| daily | quaff | 3 | obscure | archaic |
| daily | slake | 3 | obscure | rare, literary |
| daily | croup | 3 | obscure | rare illness |
| daily | avast | 3 | odd | pirate interjection |
| daily | quoth | 3 | odd | archaic verb form |
| daily | thine | 2 | odd | archaic pronoun |
| daily | olden | 2 | odd | only in 'olden days' |
| daily | howdy | 1 | odd | interjection |
| daily | shush | 2 | odd | interjection |
| daily | cluck | 2 | odd | sound word |
| daily | quack | 2 | odd | sound word |
| daily | neigh | 3 | odd | sound word |
| daily | splat | 2 | odd | sound word |
| daily | amigo | 2 | odd | Spanish word |
| daily | adieu | 2 | odd | French word |
| daily | matzo | 3 | odd | foreign food name |
| daily | swami | 2 | odd | foreign title |
| daily | circa | 2 | odd | Latin preposition |
| daily | quasi | 3 | odd | prefix, not a word alone |
| daily | amino | 2 | odd | only in 'amino acid' |
| daily | bicep | 3 | odd | nonstandard singular |
| daily | mould | 2 | odd | British spelling variant |
| daily | tonne | 3 | odd | spelling variant of ton |
| daily | datum | 3 | odd | rare singular of data |
| daily | fungi | 3 | odd | plural form |
| daily | hertz | 3 | odd | eponym unit name |
| daily | joule | 3 | odd | eponym unit name |
| daily | login | 3 | odd | tech compound |
| daily | retry | 3 | odd | tech jargon |
| daily | cupid | 2 | odd | proper name |
| daily | terry | 1 | odd | also a first name |
| daily | cabby | 3 | odd | slang variant |
| daily | idler | 3 | odd | odd agent noun |
| daily | newsy | 3 | odd | odd -y adjective |
| daily | wormy | 3 | odd | odd -y adjective |
| daily | soupy | 3 | odd | odd -y adjective |
| daily | nervy | 3 | odd | odd -y adjective |
| daily | filmy | 3 | odd | odd -y adjective |
| daily | amply | 3 | odd | odd adverb |
| daily | dully | 3 | odd | odd adverb |
| daily | hotly | 3 | odd | odd adverb |
| daily | nobly | 3 | odd | odd adverb |
| daily | dimly | 3 | odd | odd adverb |
| daily | parse | 3 | odd | programming jargon |
| daily | chink | 2 | crude | ethnic slur |
| daily | paddy | 1 | crude | ethnic slur for Irish |
| daily | prick | 1 | crude | vulgar double meaning |
| daily | spank | 2 | crude | sexual connotation |
| daily | pinup | 3 | crude | sexual connotation |
| daily | thong | 2 | crude | underwear, giggly |
| daily | loony | 2 | crude | mental illness slur |
| daily | bidet | 3 | crude | toilet word |
| daily | bowel | 2 | crude | bodily, unpleasant |
| daily | abort | 2 | crude | sensitive connotation |
| daily | palsy | 3 | crude | disease name |
| daily | mange | 3 | crude | animal disease |
| cities | jinan | – | obscure | unknown to most English speakers |
| cities | tomsk | – | obscure | unknown to most English speakers |
| cities | turku | – | obscure | unknown to most English speakers |
| cities | daegu | – | obscure | unknown to most English speakers |
| cities | najaf | – | obscure | little known; war-news association |
| cities | mosul | – | crude | mainly known from war news |
| cities | sanaa | – | crude | mainly known from war news |

## Turkish

| list | word | band | reason | note |
|---|---|---|---|---|
| daily | bilir | 1 | odd | verb form "knows", not a lemma |
| daily | düşün | 1 | odd | imperative "think", not a lemma |
| daily | elden | 1 | odd | inflected "from hand" (el+den) |
| daily | kükre | 3 | odd | imperative of kükremek |
| daily | neler | 1 | odd | plural of "ne", not a lemma |
| daily | olmaz | 1 | odd | verb form "won't do" |
| daily | sever | 1 | odd | verb form "loves" |
| daily | tanış | 1 | odd | imperative "meet", not a noun |
| daily | çalar | 1 | odd | verb form, only in "çalar saat" |
| daily | ölçer | 2 | odd | verb form / suffix-only word |
| daily | şekli | 1 | odd | possessive form of "şekil" |
| daily | pırıl | 1 | odd | only reduplicated "pırıl pırıl" |
| daily | sudan | 1 (was a past answer) | odd | country name / inflected "su" |
| daily | hertz | 3 | odd | foreign unit named after person |
| daily | cemal | 2 | odd | reads as a male first name |
| daily | selvi | 3 | odd | spelling variant of "servi" (both listed) |
| daily | kinik | 3 | obscure | rare duplicate of "sinik" |
| daily | bezik | 3 | obscure | old card game, little known |
| daily | borda | 3 | obscure | naval jargon (ship's side) |
| daily | civan | 3 | obscure | archaic, poetic "youth" |
| daily | funda | 3 (was a past answer) | obscure | heather; few speakers know it |
| daily | imbik | 3 | obscure | alembic, archaic lab jargon |
| daily | içkin | 2 | obscure | philosophy jargon "immanent" |
| daily | keton | 3 | obscure | chemistry jargon |
| daily | kolcu | 3 | obscure | archaic guard / customs officer |
| daily | kulun | 3 | obscure | foal, dialectal/rare |
| daily | kuyum | 3 | obscure | only known inside "kuyumcu" |
| daily | lobut | 3 | obscure | club/pin, rare sports jargon |
| daily | melik | 3 | obscure | archaic word for king |
| daily | nafta | 3 | obscure | chemistry jargon (naphtha) |
| daily | nazal | 3 | obscure | phonetics jargon |
| daily | seren | 3 | obscure | sailing jargon (yard of mast) |
| daily | sevim | 3 | obscure | rare; reads as female name |
| daily | sorum | 1 | obscure | rare root of "sorumluluk" |
| daily | şefik | 3 | obscure | archaic; reads as a name |
| daily | tonoz | 3 | obscure | architecture jargon (vault) |
| daily | turba | 3 | obscure | peat; little known |
| daily | yüküm | 3 | obscure | rare legal word "obligation" |
| daily | öncel | 3 | obscure | rare coinage "predecessor" |
| daily | örgün | 3 | obscure | education jargon, rarely used |
| daily | şilep | 3 | obscure | cargo-ship jargon |
| cities | dakka | – | odd | Dhaka; reads as slang "dakka" |
| cities | kursk | – | obscure | small Russian city, little known |
| cities | tomsk | – | obscure | small Russian city, little known |
| cities | trier | – | obscure | small German city |
| cities | mainz | – | obscure | German city, little known |
| cities | turku | – | obscure | Finnish city, little known |
| cities | tampa | – | obscure | US city, little known in Turkey |
| cities | necef | – | obscure | Iraqi city, little known |
| cities | reims | – | obscure | foreign spelling, hard to guess |
| clothes | jüpon | – | obscure | petticoat, archaic loanword |
| nature | ladin | – | obscure | spruce; rare, band 1 too low |
