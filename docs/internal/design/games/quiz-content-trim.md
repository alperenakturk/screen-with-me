# Quiz content trim and the Psychology topic (card GC1)

Owner, 22 Nov 2026: "remove the really absurd / pointless questions, not the hard ones: ones nobody could know, silly
or useless ones, near-duplicates and themes that repeat too often (roughly 5–15 %)", and "add a Psychology category"
(a friend of the owner asked for it). Five Frames' word trim is in `five-frames-word-trim.md`.

## How the trim was done

- Every question still asked (6666, both languages) was exported per topic and read in full by ten reviewers (one
  brief, ten topic groups); an eleventh pass judged 177 cross-topic duplicate candidates (same answer, similar words).
- One reason word each: **unknowable** (nobody could know or work it out: a small country's population to 0.1
  million, an obscure river's length), **silly** (the answer is in the wording, a joke, plain arithmetic),
  **useless** (dull, teaches nothing), **duplicate** (the same fact asked again; the better-worded one stays),
  **repetitive** (thinning a template family that crowds the bank: "In which country is the city of …", mountain
  heights, river lengths, populations, areas, "official language of X" where the name gives it away), **wrong** (a
  broken Turkish side, an option that is also right).
- Hard stays: a question was never taken out for being hard. A sample of the list was read again by hand and three
  were put back (two Turkish-only questions marked for having no English, and the cranial nerves).
- **Mechanism:** ids are positions and browsers remember seen ids, so nothing is deleted. `quiz-trim.ts` lists
  `[id, reason, start of the question]`; `QUIZ_BANK` marks those entries `trimmed` and `isRetired` skips them. A test
  checks every id still starts with its recorded text and that none is ever asked.

## Result

**771 of 6666 questions taken out (11.6 %).** Every topic keeps every level in both languages (at least 49 per
topic and level). The closest-guess pool shrank most (954 → 670), because the big generated number families
(heights, lengths, populations, areas) were thinned.

| Topic | Removed | unknowable | silly | useless | duplicate | repetitive | wrong | Easy / medium / hard |
|---|---|---|---|---|---|---|---|---|
| geography | 69 | 20 | 2 | 0 | 4 | 43 | 0 | 4 / 16 / 49 |
| science | 64 | 18 | 6 | 2 | 18 | 20 | 0 | 21 / 14 / 29 |
| world | 64 | 19 | 15 | 0 | 17 | 13 | 0 | 12 / 18 / 34 |
| nature | 61 | 2 | 1 | 0 | 14 | 43 | 1 | 9 / 8 / 44 |
| travel | 56 | 2 | 7 | 0 | 9 | 38 | 0 | 17 / 17 / 22 |
| tech | 46 | 4 | 11 | 1 | 16 | 14 | 0 | 16 / 17 / 13 |
| language | 46 | 3 | 24 | 1 | 10 | 7 | 1 | 27 / 7 / 12 |
| sports | 45 | 5 | 8 | 0 | 19 | 13 | 0 | 14 / 14 / 17 |
| inventions | 38 | 1 | 6 | 0 | 30 | 1 | 0 | 14 / 13 / 11 |
| food | 35 | 4 | 12 | 0 | 7 | 12 | 0 | 17 / 8 / 10 |
| general | 34 | 2 | 12 | 0 | 4 | 16 | 0 | 12 / 8 / 14 |
| space | 29 | 2 | 11 | 0 | 14 | 2 | 0 | 14 / 7 / 8 |
| math | 28 | 2 | 2 | 0 | 9 | 15 | 0 | 13 / 4 / 11 |
| history | 27 | 3 | 5 | 1 | 11 | 7 | 0 | 10 / 6 / 11 |
| games | 21 | 6 | 4 | 1 | 8 | 2 | 0 | 10 / 3 / 8 |
| body | 20 | 3 | 7 | 0 | 5 | 5 | 0 | 7 / 3 / 10 |
| myths | 19 | 3 | 2 | 0 | 9 | 4 | 1 | 6 / 4 / 9 |
| arts | 18 | 3 | 6 | 0 | 2 | 7 | 0 | 6 / 5 / 7 |
| screen | 18 | 5 | 3 | 2 | 4 | 3 | 1 | 6 / 5 / 7 |
| music | 17 | 1 | 4 | 0 | 7 | 5 | 0 | 7 / 3 / 7 |
| puzzles | 16 | 0 | 4 | 0 | 7 | 5 | 0 | 10 / 1 / 5 |
| **all** | **771** | **108** | **152** | **8** | **224** | **275** | **4** | |

Follow-up for the Wikidata generator: in the currency family the right answer named the country and the wrong ones
did not ("What is the currency of Rwanda?" → "Rwandan franc"), so many gave themselves away; the reviewers retired the
obscure ones. **Done in card WD2** (`quiz-giveaway.md`): currency options are units now and those questions are back.

## Psychology (new topic `psychology`, eighth bank)

- 240 written by three writers to one spec (`quiz-questions-8.ts` header): settled textbook facts, each line naming
  the chapter of **OpenStax "Psychology 2e"** (Spielman, Jenkins, Lovett et al., Rice University 2020, **CC BY 4.0**,
  credited in `third-party-notices.txt`) that holds its fact. Our own wording; no text copied.
- Avoided on purpose: contested findings (Stanford prison experiment, ego depletion, power posing, learning styles,
  "how many basic emotions"), stigma, diagnosis, suicide / self-harm.
- An independent reviewer checked every fact, year and number, the Turkish terms (gizil öğrenme, mantığa bürüme,
  çalışkanlığa karşı aşağılık duygusu …) and duplicates against the bank: **30 turned down, 16 fixes on 13 questions**
  (e.g. a parking fine is negative, not positive, punishment; Calkins was refused the degree, so "officially awarded").
- **210 shipped:** easy 56, medium 76, hard 78; 30 closest guesses, 16 odd one out,
  14 which came first, 15 guess the year. That sits with the smaller topics after the trim (music 204,
  myths 201, puzzles 194).

Turned down:

| reason | question | note |
|---|---|---|
| duplicate | Ivan Pavlov's famous conditioning studies used which animals? | existing bank question 2182 (Pavlov's dogs) |
| duplicate | Which lobe of the brain mainly processes vision? | existing bank question 4123 (occipital lobe = vision) |
| duplicate | Which part of the brain is key for balance and coordination? | existing bank question 1291 (cerebellum balance, same wording) |
| duplicate | Which structure is vital for forming new long-term memories? | existing bank question 4124 (hippocampus forms memories) |
| duplicate | Which small structure regulates hunger, thirst and body temperature? | existing bank question 4182 (hypothalamus hunger/thirst/temperature) |
| duplicate | What connects the brain's two hemispheres? | existing bank question 1316 (corpus callosum) |
| duplicate | 'We use only 10 % of our brain.' What does science say? | existing bank question 5629 (10% brain myth) |
| duplicate | The left hemisphere mainly controls which side of the body? | existing bank question 1276 (left brain controls right side) |
| duplicate | In which stage of sleep do the most vivid dreams happen? | existing bank question 4141 (REM vivid dreams) |
| duplicate | Which hormone, released as it gets dark, helps make us sleepy? | existing bank question 1303 (melatonin) |
| duplicate | What is the light-sensitive layer at the back of the eye called? | existing bank question 1277 (retina, same wording) |
| duplicate | Which retinal cells work best in dim light? | existing bank question 4134 (rods dim light) |
| duplicate | Why does each eye have a blind spot? | existing bank question 4135 (blind spot = optic nerve) |
| duplicate | Traditionally, how many senses are humans said to have? | existing bank question 1247 (5 senses) |
| duplicate | How many tiny bones are in the middle ear? | existing bank question 1278 (3 middle-ear bones) |
| duplicate | How many basic tastes, including umami, are commonly listed? | existing bank question 4222 (5 basic tastes incl. umami) |
| duplicate | What is the fear of spiders called? | existing bank question 1418 (arachnophobia) |
| duplicate | Claustrophobia is an intense fear of what? | existing bank question 1765 (claustrophobia) |
| duplicate | Who was born first: Ivan Pavlov or B. F. Skinner? | same as P13 (Pavlov vs Skinner born first) |
| duplicate | Which brain area plays a key role in hunger and body temperature? | same as P39 (hypothalamus hunger/temperature) |
| duplicate | Which small, almond-shaped brain area is central to fear? | same as P38 (amygdala fear) |
| duplicate | How many levels does Maslow's classic hierarchy of needs have? | same as P18 (Maslow levels = 5) |
| duplicate | How many levels does Maslow's classic hierarchy of needs have? | same as P18 (Maslow levels = 5) |
| duplicate | Which form of therapy did Sigmund Freud create? | same as P0 (Freud created psychoanalysis) |
| duplicate | What is at the top of Maslow's hierarchy of needs? | same as P146 (top of Maslow = self-actualisation) |
| duplicate | Which branch of the nervous system switches on the fight-or-flight response? | same as P43 (sympathetic = fight or flight) |
| duplicate | What is the state of being completely absorbed in a challenging activity, losing track of time, called? | same fact as P149/P150 (flow); P149's question already defines flow |
| duplicate | How many stages are in Erik Erikson's theory of psychosocial development? | same as P142 (Erikson 8 stages) |
| silly | Odd one out: which of these is not a phobia? | answer obvious from the wording: the three wrong options all end in '-phobia'; phobia names also already in bank (1418, 1764, 1765) |
| silly | Odd one out: three are effects of being in a group. Which is not? | REM sleep among group effects is a giveaway, no knowledge needed |

## Every trimmed question

### arts

| id | lvl | reason | question (EN, else TR) | note |
|---|---|---|---|---|
| 273 | 1 | silly | Ballet is a form of… | Ballet is dance; answer obvious from wording |
| 1674 | 1 | repetitive | Which painter made a famous series of Sunflowers paintings? | Third Van Gogh question; keep 252 and 980 |
| 1675 | 2 | repetitive | How many strings does a cello have? | String-count family; repeats violin 254 pattern |
| 3335 | 1 | silly | The Mona Lisa is famous for her mysterious… | Mona Lisa smile with joke options; trivially obvious |
| 3397 | 2 | silly | In which Turkish folk dances do dancers click wooden spoons? | Spoons in question give away Kaşık oyunları |
| 3407 | 3 | repetitive | The Mona Lisa is painted on a panel of… | One Mona Lisa question too many; obscure panel wood |
| 3442 | 3 | unknowable | How many sonnets are in Shakespeare's famous 1609 collection? | Exact count of Shakespeare sonnets, nobody remembers |
| 3508 | 3 | repetitive | In which year was Robinson Crusoe first published? | Too many publication-year questions; thin family |
| 3519 | 3 | repetitive | In which year did work on the Sagrada Família begin? | Too many year questions; Sagrada start year obscure |
| 3520 | 3 | repetitive | In which year did New York's Guggenheim Museum building open? | Too many year questions; Guggenheim opening date obscure |
| 5557 | 1 | silly | In the Odyssey, how many eyes does the Cyclops Polyphemus have? | Cyclops/Tepegöz name gives away one eye |
| 5891 | 1 | silly | How many lines does a quatrain have? | Quatrain/dörtlük name gives away four lines |
| 5893 | 1 | silly | A sonnet has 14 lines. How many lines do two sonnets have together? | Arithmetic trick on sonnet lines; repeats 995 |
| 5895 | 2 | duplicate | In which year did William Shakespeare die? | Shakespeare death year; keeps 5568 |
| 5899 | 2 | repetitive | In which year was Vincent van Gogh born? | Painter birth-year family; Van Gogh birth year dull |
| 5902 | 3 | unknowable | How many lines does a villanelle have? | Villanelle line count is obscure exact figure |
| 5905 | 3 | unknowable | How tall is the Mona Lisa painting, in centimetres? | Exact height of Mona Lisa in centimetres |
| 6659 | 2 | duplicate | What is a mosaic? | Same as 990 (mosaic definition); keep 990 |

### body

| id | lvl | reason | question (EN, else TR) | note |
|---|---|---|---|---|
| 1315 | 3 | unknowable | Which U-shaped bone in the neck does not form a joint with any other bone? | Hyoid bone is obscure anatomy |
| 4101 | 3 | silly | Which glands make tears? | Answer in question (tear glands make tears) |
| 4107 | 3 | repetitive | Which thin bone runs alongside the shin bone? | Leg/arm bone-name family; fibula thinned |
| 4123 | 3 | repetitive | Which lobe of the brain mainly handles vision? | Brain-part family large; occipital lobe thinned |
| 4128 | 2 | silly | Which glands sit on top of the kidneys? | TR answer repeats question (Bobreklerin ustu -> Bobrekustu) |
| 4166 | 1 | silly | Which body parts do we hear with? | Trivial: we hear with ears |
| 4167 | 1 | silly | What is the joint in the middle of your leg called? | Trivial: knee is middle of leg |
| 4180 | 1 | silly | The "abs" are the muscles of which part of the body? | TR wording gives answer (Karin kasi -> Karin) |
| 4193 | 1 | silly | A dentist fills a cavity in which part of the body? | Answer obvious: dentist fills a tooth |
| 4220 | 1 | duplicate | How many lungs does a person usually have? | Lungs count; keeps 429 |
| 4221 | 2 | duplicate | How many baby (milk) teeth does a child usually have? | Milk teeth count; keeps 427 |
| 4268 | 3 | repetitive | In which year was a heart-lung machine first used successfully in open-heart surgery? | Medical-first-year family too large |
| 4273 | 3 | repetitive | In which year was the first pacemaker implanted in a patient? | Medical-first-year family too large |
| 4277 | 3 | unknowable | In which year did Casimir Funk coin the word "vitamine"? | Year Funk coined vitamine nobody knows |
| 4278 | 3 | unknowable | In which year was the first successful human hand transplant carried out? | Year of first hand transplant nobody knows |
| 5963 | 1 | silly | How many fingers and toes does a person have in total? | Trivial: ten fingers plus ten toes |
| 5976 | 3 | repetitive | How many finger bones (phalanges) are in one human hand? | Bone-count guess family too large |
| 6634 | 2 | duplicate | How does the body cool down when it is hot? | Sweating cools body; keeps 1261 |
| 6635 | 3 | duplicate | How do vaccines protect us? | How vaccines work; keeps 4150 |
| 6667 | 1 | duplicate | Which of these senses uses the nose? | Nose-smell asked again; keeps 1310 |

### food

| id | lvl | reason | question (EN, else TR) | note |
|---|---|---|---|---|
| 233 | 1 | silly | Popcorn is made from… | Popcorn / patlamış mısır from corn: answer in the wording |
| 243 | 1 | silly | Raisins are dried… | TR "Kuru üzüm ... → Üzüm" gives the answer away |
| 247 | 1 | silly | Beeswax is made by… | Beeswax made by bees: answer in the question |
| 896 | 1 | silly | Prunes are dried… | TR "Kuru erik ... → Erik" gives the answer away |
| 899 | 1 | silly | Marzipan is made mainly from which nut? | TR "Badem ezmesi ... → Badem" gives the answer away |
| 901 | 1 | repetitive | The baguette is a bread most associated with… | Baguette France repeats croissant/crêpes France |
| 908 | 1 | silly | Bolognese sauce takes its name from which Italian city? | Bolognese named after Bologna: obvious from the word |
| 1635 | 1 | repetitive | Lasagne is a dish from which country? | Another "Italian dish" (pizza, gelato, espresso, risotto kept) |
| 1654 | 3 | repetitive | The cashew tree is native to which country? | Obscure "native to" item; cashew also in 5547 |
| 3124 | 1 | repetitive | The burrito comes from which country’s cuisine? | Burrito Mexico repeats tacos Mexico (238) |
| 3153 | 1 | silly | Which spice is shaped like a star? | Star-shaped spice is star anise: answer in the wording |
| 3162 | 2 | repetitive | Apple strudel is a classic pastry of which country? | Third Austria dessert/dish (schnitzel, Sachertorte kept) |
| 3184 | 2 | silly | Cooking bay leaves come from which tree? | TR "defne yaprağı ... → Defne" gives the answer away |
| 3204 | 2 | silly | The Turkish milk pudding tavuk göğsü surprisingly contains… | Tavuk göğsü contains chicken: answer in the name |
| 3218 | 3 | repetitive | Stilton, a strong blue cheese, comes from which country? | Stilton England repeats cheddar England (3178) |
| 3219 | 3 | repetitive | Spanish Manchego cheese is made from which milk? | Third "which milk" cheese question (Roquefort, Parmigiano kept) |
| 3229 | 3 | repetitive | In knife work, a “brunoise” is a… | Knife-cut jargon family too big (julienne kept) |
| 3230 | 3 | repetitive | Cutting leafy herbs into fine ribbons is called… | Knife-cut jargon family too big (julienne kept) |
| 3294 | 1 | silly | Which is bigger: an ostrich egg or a hen’s egg? | Ostrich egg bigger than hen egg: pointless comparison |
| 3295 | 1 | silly | Which is usually bigger: a watermelon or a cantaloupe melon? | Watermelon bigger than cantaloupe: pointless comparison |
| 3296 | 1 | silly | Which tastes sweeter: a ripe mango or a lemon? | Mango sweeter than lemon: pointless comparison |
| 3299 | 2 | duplicate | Which has more calories per gram: fat or sugar? | Fat vs sugar calories given away by 5876 (9 kcal); keep 5876 |
| 3305 | 1 | duplicate | Odd one out: which is not a citrus fruit? | Citrus vs apple, same as 242; keep 242 |
| 3328 | 3 | unknowable | In which year did the first chocolate bar for eating go on sale in England? | Exact year of first English chocolate bar |
| 3329 | 3 | unknowable | In which year did Escoffier publish his famous “Le Guide Culinaire”? | Exact year of Escoffier's book |
| 3330 | 3 | unknowable | In which year did Denis Papin show his “steam digester”, an early pressure cooker? | Exact year of Papin's steam digester |
| 5872 | 1 | repetitive | A cake needs 3 eggs. How many eggs do you need for 7 cakes? | Recipe multiplication arithmetic, too many alike |
| 5874 | 1 | repetitive | One cake needs 150 g of sugar. How many grams do 4 cakes need? | Recipe multiplication arithmetic, too many alike |
| 5883 | 3 | repetitive | How many pints are in a gallon? | Pints per gallon repeats quarts per gallon (5878) |
| 5885 | 3 | unknowable | In standard quick pasteurisation, milk is heated to how many °C for 15 seconds? | Exact pasteurisation temperature nobody knows |
| 6619 | 2 | duplicate | Where does the dish paella come from? | Paella origin; keeps 237 |
| 6620 | 2 | duplicate | Where does kimchi come from? | Same kimchi fact as 236; keep 236 |
| 6640 | 2 | duplicate | How does yeast make bread rise? | Yeast gives off carbon dioxide, same as 939; keep 939 |
| 6661 | 1 | duplicate | What is hummus mainly made of? | Hummus made of chickpeas; keeps 232 |
| 6668 | 2 | duplicate | Which of these is botanically a fruit? | Tomato is botanically a fruit, same as 226; keep 226 |

### games

| id | lvl | reason | question (EN, else TR) | note |
|---|---|---|---|---|
| 6253 | 1 | silly | Which game controller has a stick you can push in any direction? | "Stick you can push" gives away "joystick" |
| 6257 | 1 | duplicate | The game company Nintendo comes from which country? | Given away by 6348 ("which Japanese city"); keep 6348 |
| 6265 | 1 | useless | In a jigsaw puzzle, which pieces do many people sort out first? | Opinion about habits, not a fact |
| 6282 | 1 | silly | In "Simon says", you only follow orders that begin with… | Answer "Simon says" is in the question |
| 6293 | 1 | silly | Mahjong has four wind tiles: east, south, west and… | Fourth compass direction is obvious |
| 6309 | 2 | repetitive | The earliest known dominoes come from which country? | Same "came from China" theme as 6310; keep 6310 |
| 6361 | 3 | duplicate | Which 1989 handheld had a colour screen, unlike the Game Boy? | Same theme as 6394 (colour rival to Game Boy); keep 6394 |
| 6363 | 3 | duplicate | Nintendo’s first product, hanafuda, were cards decorated with… | Gives away 6301 (Nintendo began with cards); keep 6301 |
| 6366 | 3 | unknowable | Some of the oldest known dice were found at Shahr-e Sukhteh, the "Burnt City", in… | Obscure archaeological site for oldest dice |
| 6380 | 3 | unknowable | The joker was first added to the deck for which card game? | Euchre as origin of the joker: obscure |
| 6396 | 3 | unknowable | Which Japanese company made the Neo Geo console of 1990? | Maker of Neo Geo: obscure company trivia |
| 6397 | 1 | duplicate | Add up all the dots on one standard die. What is the total? | Total dots on a die; keeps 1082 |
| 6398 | 1 | duplicate | A Go board has 19 lines each way. How many points are there where the lines cross? | Go board intersections; keeps 5757 |
| 6399 | 1 | silly | A Scrabble board is 15 squares by 15 squares. How many squares does it have? | Just 15 x 15 given in the question |
| 6403 | 1 | unknowable | How many AA batteries did the original Game Boy take? | Game Boy battery count: obscure, pointless |
| 6405 | 1 | duplicate | How many coloured stickers are on a classic 3×3 Rubik’s Cube? | Rubik stickers 54; keeps 5751 |
| 6410 | 2 | repetitive | In which year was the game company Atari founded? | Too many console/company founding-year guesses |
| 6415 | 2 | duplicate | How many tiles are in a double-nine set of dominoes? | Double-nine domino tiles; keeps 5761 |
| 6417 | 3 | duplicate | Add up all the dots on all the tiles of a double-six domino set. What is the total? | Double-six domino dots; keeps 5762 |
| 6421 | 3 | unknowable | At the start of backgammon, what is each player’s pip count (total pips to bear off)? | Backgammon starting pip count: nobody knows |
| 6425 | 3 | unknowable | How many pixels wide was the original Game Boy screen? | Game Boy screen width in pixels: nobody knows |

### general

| id | lvl | reason | question (EN, else TR) | note |
|---|---|---|---|---|
| 22 | 1 | silly | What do you use to keep the rain off? | Answer obvious: umbrella keeps rain off |
| 24 | 1 | silly | Whose job is to deliver letters and parcels? | Answer obvious from wording: postal worker delivers letters |
| 30 | 1 | silly | Which is the first month of the year? | Trivial: first month is January |
| 428 | 2 | duplicate | The smallest bone in the human body is in the… | Smallest bone in ear; keeps 4099 |
| 1414 | 1 | silly | Which month comes right after June? | Trivial: month after June |
| 1415 | 1 | silly | Which number is at the bottom of a standard clock face? | Trivial clock-face question |
| 1767 | 3 | repetitive | Nyctophobia is the fear of… | Phobia-name family too large |
| 1768 | 3 | repetitive | Ophidiophobia is the fear of… | Phobia-name family too large |
| 1770 | 1 | repetitive | How many kings are there in a standard deck of cards? | Card-deck family; kings = suits count, trivial |
| 1775 | 1 | silly | Which day of the week comes between Tuesday and Thursday? | Trivial: day between Tuesday and Thursday |
| 1778 | 2 | repetitive | A paper wedding anniversary marks how many years of marriage? | Wedding-anniversary family too large; paper is dull |
| 1779 | 3 | repetitive | A pearl wedding anniversary marks how many years of marriage? | Wedding-anniversary family too large; pearl thinned |
| 1787 | 3 | repetitive | How many horizontal stripes does the flag of Greece have? | Flag family large; Greek stripe count is obscure |
| 1788 | 3 | repetitive | Japan's flag is popularly called… | Flag family large; Hinomaru name obscure |
| 1799 | 3 | repetitive | How many inches are there in a yard? | Unit family; inches in yard derivable from neighbours |
| 1812 | 3 | repetitive | Which country has the international phone code +49? | Phone-code family; keep +44 and +90 |
| 1823 | 3 | repetitive | What does a milliner make? | English craft-word family; milliner unknown to TR players |
| 1824 | 3 | repetitive | What does a cooper traditionally make? | English craft-word family; cooper unknown to TR players |
| 1831 | 1 | silly | An hourglass measures time using… | Answer in the name (kum saati / hourglass) |
| 1834 | 1 | silly | What does a skull and crossbones on a bottle warn of? | Answer obvious: skull and crossbones means poison |
| 1864 | 1 | silly | What colour are the stripes of a zebra crossing on a dark road? | Answer in the name: zebra stripes are white |
| 1866 | 3 | repetitive | Which international car code belongs to Germany? | Third Germany code question (.de, +49, D) |
| 1870 | 1 | silly | What is the name for the middle of the night, 00:00? | Trivial: 00:00 is midnight |
| 1898 | 2 | duplicate | How many dots are there in total on a standard six-sided die? | Total dots on a die; keeps 1082 |
| 1902 | 2 | duplicate | How many cards are in a standard deck with its two jokers? | Same as deck-size question; keeps 15 |
| 1903 | 1 | silly | How many legs does a tripod have? | Answer in the name: tripod, uc ayakli |
| 1910 | 2 | silly | How many dots are on the double-six domino tile? | Answer in the question: double six is 12 |
| 1951 | 3 | unknowable | In which year did Melvil Dewey publish his library classification system? | Exact year of Dewey system nobody knows |
| 1952 | 3 | unknowable | In which year did Austria-Hungary issue the first official postcards? | Exact year of first postcards nobody knows |
| 5398 | 3 | duplicate | Which year will not be a leap year? | Same century leap-year rule; keeps 1932 |
| 5752 | 2 | repetitive | How many hours are in the month of July? | Time-arithmetic guess family too large |
| 5753 | 2 | repetitive | How many minutes are in a day and a half? | Time-arithmetic guess family too large |
| 5755 | 2 | repetitive | How many hours are in February in a year that is not a leap year? | Time-arithmetic guess family too large |
| 5760 | 3 | repetitive | How many hours are in a leap year? | Time-arithmetic family; near 3617 hours in a year |

### geography

| id | lvl | reason | question (EN, else TR) | note |
|---|---|---|---|---|
| 51 | 1 | silly | Antarctica is mostly covered by… | Answer obvious; options sand/forest/grass are absurd |
| 72 | 1 | silly | The city of Venice is famous for its… | Answer obvious; deserts/volcanoes/skyscrapers options are absurd |
| 2004 | 2 | duplicate | Whose flag has saffron, white and green stripes with a blue wheel? | India flag wheel; keeps 1783 |
| 5765 | 1 | duplicate | How many countries share a land border with Portugal? | Same fact as 5428 (Portugal borders only Spain); keep 5428 |
| 6605 | 3 | duplicate | Where is the Atacama Desert, one of the driest places on Earth? | Same fact as 1435 (Atacama is in Chile); keep 1435 |
| 6606 | 1 | duplicate | Where is Mount Everest? | Same fact as 5431 (Everest on Nepal-China border); keep 5431 |
| 6678 | 3 | repetitive | What is the capital of Gabon? | Obscure capital; thinning the oversized capital-city family |
| 6681 | 3 | repetitive | What is the capital of the Gambia? | Obscure capital; thinning the oversized capital-city family |
| 6684 | 3 | repetitive | What is the capital of Guinea? | Obscure capital; thinning the oversized capital-city family |
| 6687 | 3 | repetitive | What is the capital of Cape Verde? | Obscure capital; thinning the oversized capital-city family |
| 6689 | 2 | repetitive | What is the capital of Mauritania? | Obscure capital; thinning the oversized capital-city family |
| 6699 | 3 | repetitive | What is the capital of Mauritius? | Obscure capital; thinning the oversized capital-city family |
| 6709 | 3 | repetitive | What is the capital of the Seychelles? | Obscure capital; thinning the oversized capital-city family |
| 6712 | 3 | repetitive | What is the capital of Sierra Leone? | Obscure capital; thinning the oversized capital-city family |
| 6721 | 3 | repetitive | What is the capital of Timor-Leste? | Obscure capital; thinning the oversized capital-city family |
| 6723 | 3 | unknowable | What is the capital of Tuvalu? | Pacific microstate capital; too many obscure capital questions |
| 6725 | 3 | unknowable | What is the capital of Tonga? | Pacific microstate capital; too many obscure capital questions |
| 6729 | 3 | unknowable | What is the capital of the Solomon Islands? | Pacific microstate capital; too many obscure capital questions |
| 6731 | 3 | unknowable | What is the capital of Vanuatu? | Pacific microstate capital; too many obscure capital questions |
| 6735 | 3 | unknowable | What is the capital of Palau? | Pacific microstate capital; too many obscure capital questions |
| 6737 | 3 | unknowable | What is the capital of Micronesia? | Pacific microstate capital; too many obscure capital questions |
| 6739 | 3 | unknowable | What is the capital of the Marshall Islands? | Pacific microstate capital; too many obscure capital questions |
| 6741 | 3 | unknowable | What is the capital of Kiribati? | Pacific microstate capital; too many obscure capital questions |
| 6751 | 3 | unknowable | What is the capital of Saint Vincent and the Grenadines? | Obscure Caribbean microstate capital; capital family oversized |
| 6753 | 3 | unknowable | What is the capital of Saint Lucia? | Obscure Caribbean microstate capital; capital family oversized |
| 7152 | 2 | repetitive | About how big is Ivory Coast, in square kilometres? | Obscure country area guess; ~90-item area family thinned |
| 7156 | 3 | repetitive | About how big is the Gambia, in square kilometres? | Obscure country area guess; ~90-item area family thinned |
| 7162 | 3 | repetitive | About how big is Guinea-Bissau, in square kilometres? | Obscure country area guess; ~90-item area family thinned |
| 7164 | 2 | repetitive | About how big is Mauritania, in square kilometres? | Obscure country area guess; ~90-item area family thinned |
| 7165 | 3 | repetitive | About how big is Lesotho, in square kilometres? | Obscure country area guess; ~90-item area family thinned |
| 7168 | 3 | repetitive | About how big is Liberia, in square kilometres? | Obscure country area guess; ~90-item area family thinned |
| 7171 | 3 | repetitive | About how big is Malawi, in square kilometres? | Obscure country area guess; ~90-item area family thinned |
| 7173 | 2 | repetitive | About how big is Senegal, in square kilometres? | Obscure country area guess; ~90-item area family thinned |
| 7183 | 3 | repetitive | About how big is Sierra Leone, in square kilometres? | Obscure country area guess; ~90-item area family thinned |
| 7185 | 2 | repetitive | About how big is Slovenia, in square kilometres? | Obscure country area guess; ~90-item area family thinned |
| 7186 | 3 | repetitive | About how big is Eswatini, in square kilometres? | Obscure country area guess; ~90-item area family thinned |
| 7188 | 2 | repetitive | About how big is North Macedonia, in square kilometres? | Obscure country area guess; ~90-item area family thinned |
| 7191 | 2 | repetitive | About how big is Montenegro, in square kilometres? | Obscure country area guess; ~90-item area family thinned |
| 7192 | 3 | repetitive | About how big is Timor-Leste, in square kilometres? | Obscure country area guess; ~90-item area family thinned |
| 7195 | 3 | repetitive | About how big is the Solomon Islands, in square kilometres? | Obscure country area guess; ~90-item area family thinned |
| 7198 | 3 | repetitive | About how big is Vanuatu, in square kilometres? | Obscure country area guess; ~90-item area family thinned |
| 7204 | 3 | repetitive | About how big is Fiji, in square kilometres? | Obscure country area guess; ~90-item area family thinned |
| 7219 | 3 | repetitive | About how big is the Bahamas, in square kilometres? | Obscure country area guess; ~90-item area family thinned |
| 7230 | 3 | repetitive | About how big is El Salvador, in square kilometres? | Obscure country area guess; ~90-item area family thinned |
| 7238 | 2 | repetitive | About how big is Kuwait, in square kilometres? | Obscure country area guess; ~90-item area family thinned |
| 7477 | 2 | repetitive | About how long is the Ebro, in kilometres? | Minor river length guess; river-length family thinned |
| 7481 | 3 | unknowable | About how long is the Tobol, in kilometres? | Length of an obscure river; nobody can estimate it |
| 7487 | 3 | repetitive | About how long is the Tisza, in kilometres? | Minor river length guess; river-length family thinned |
| 7489 | 2 | repetitive | About how long is the Dniester, in kilometres? | Minor river length guess; river-length family thinned |
| 7490 | 3 | unknowable | About how long is the Chari River, in kilometres? | Length of an obscure river; nobody can estimate it |
| 7495 | 2 | repetitive | About how long is the Yamuna, in kilometres? | Minor river length guess; river-length family thinned |
| 7502 | 3 | repetitive | About how long is the Guadalquivir, in kilometres? | Minor river length guess; river-length family thinned |
| 7504 | 3 | unknowable | About how long is the Inn, in kilometres? | Length of an obscure river; nobody can estimate it |
| 7506 | 3 | repetitive | About how long is the Delaware River, in kilometres? | Minor river length guess; river-length family thinned |
| 7507 | 2 | repetitive | About how long is the Main, in kilometres? | Minor river length guess; river-length family thinned |
| 7508 | 3 | repetitive | About how long is the Sava, in kilometres? | Minor river length guess; river-length family thinned |
| 7509 | 2 | repetitive | About how long is the Limpopo River, in kilometres? | Minor river length guess; river-length family thinned |
| 7513 | 3 | unknowable | About how long is the Kura River, in kilometres? | Length of an obscure river; nobody can estimate it |
| 7515 | 3 | unknowable | About how long is the Pripyat River, in kilometres? | Length of an obscure river; nobody can estimate it |
| 7517 | 3 | unknowable | About how long is the Gambia River, in kilometres? | Length of an obscure river; nobody can estimate it |
| 7519 | 3 | unknowable | About how long is the Angara, in kilometres? | Length of an obscure river; nobody can estimate it |
| 7520 | 2 | repetitive | About how long is the Meuse, in kilometres? | Minor river length guess; river-length family thinned |
| 7521 | 3 | repetitive | About how long is the Moselle, in kilometres? | Minor river length guess; river-length family thinned |
| 7523 | 3 | repetitive | About how long is the Drava, in kilometres? | Minor river length guess; river-length family thinned |
| 7525 | 3 | unknowable | About how long is the Ubangi River, in kilometres? | Length of an obscure river; nobody can estimate it |
| 7526 | 2 | repetitive | About how long is the Syr Darya, in kilometres? | Minor river length guess; river-length family thinned |
| 7527 | 3 | unknowable | About how long is the Sutlej, in kilometres? | Length of an obscure river; nobody can estimate it |
| 7529 | 3 | unknowable | About how long is the Oka, in kilometres? | Length of an obscure river; nobody can estimate it |
| 7531 | 3 | repetitive | About how long is the Paraguay River, in kilometres? | Minor river length guess; river-length family thinned |

### history

| id | lvl | reason | question (EN, else TR) | note |
|---|---|---|---|---|
| 767 | 1 | silly | What usually filled a medieval castle’s moat? | Castle moat filled with water; obvious |
| 769 | 1 | duplicate | Paper was first invented in which country? | Paper invented in China; keeps 449 |
| 778 | 1 | duplicate | Petra, the city carved into rose-red rock, is in which country? | Petra country; keeps 523 |
| 795 | 2 | silly | Who introduced the Julian calendar? | Julian calendar → Julius Caesar; name gives it away |
| 1566 | 1 | silly | Roman aqueducts were built to carry… | Aqueducts carry water; answer in the word (TR "su kemeri") |
| 1598 | 3 | unknowable | Who was the first person to sail alone around the world, in 1895–1898? | Joshua Slocum, all options obscure sailors |
| 2759 | 1 | silly | Hudson Bay in Canada is named after which explorer? | Hudson Bay named after Henry Hudson; answer in the question |
| 2778 | 2 | repetitive | Aspendos, with one of the best-kept Roman theatres, is near which city? | Too many "which Turkish province" site questions; thin |
| 2808 | 3 | duplicate | Which Dutch spectacle maker applied for the first telescope patent, in 1608? | Same 1608 Dutch telescope fact as 5501; keep 5501 |
| 2814 | 3 | repetitive | Karakorum was the capital of which empire? | Too many "capital of" questions; obscure member |
| 2815 | 3 | repetitive | In 402, the Western Roman Empire moved its capital to which city? | Too many "capital of" questions; Ravenna obscure |
| 2817 | 3 | repetitive | Chang'an, today's Xi'an, was the capital of which Chinese dynasty? | Too many "capital of" questions; Chang'an obscure |
| 2819 | 3 | repetitive | Meroë, famous for its many small pyramids, was the capital of which kingdom? | Too many "capital of" questions; Meroë/Kush obscure |
| 2823 | 3 | duplicate | The world's first traffic light was put up in 1868 in which city? | First traffic light city; keeps 1794 |
| 2829 | 3 | unknowable | The Aztecs grew crops on small artificial islands called… | Chinampas: obscure term with obscure options |
| 2857 | 1 | duplicate | How many ships sailed with Columbus on his first voyage in 1492? | Three ships given away by odd-one-out 2876 |
| 2863 | 1 | duplicate | Which came first: the Great Pyramid of Giza or the Colosseum? | Pyramid vs Colosseum; keeps 1917 |
| 5834 | 1 | silly | How many years passed between the opening of the Eiffel Tower (1889) and the Burj Khalifa (2010)? | Pure subtraction, both years given in the question |
| 5837 | 1 | duplicate | In which year was Tutankhamun's tomb found? | Year 1922 given away by 793 (Howard Carter 1922) |
| 5838 | 1 | duplicate | In which year did Charles Lindbergh fly alone and nonstop across the Atlantic? | Year 1927 given away by 802 (Lindbergh 1927) |
| 5841 | 2 | repetitive | In which year did Toronto's CN Tower open? | Too many "which year did tower/building open" guesses |
| 5843 | 2 | repetitive | In which year was the Hoover Dam in the USA finished? | Too many "which year finished" building guesses |
| 5849 | 3 | unknowable | In which year did climbers first reach the top of Mont Blanc? | First Mont Blanc ascent year; nobody knows it |
| 5850 | 3 | useless | In which year did the excavations at Göbekli Tepe begin? | Year an excavation began; dull, no interest |
| 6611 | 2 | duplicate | Where was the ancient city of Troy? | Same fact as 183 (Troy in Turkey); keep 183 |
| 6654 | 2 | duplicate | What was the Silk Road? | Same as 5498 (Silk Road a network of routes); keep 5498 |
| 6655 | 3 | duplicate | What was a pharaoh? | Same as 768 (who were the pharaohs); keep 768 |

### inventions

| id | lvl | reason | question (EN, else TR) | note |
|---|---|---|---|---|
| 4914 | 1 | duplicate | The first railway locomotives were powered by… | First locomotives steam; keeps 3740 |
| 4918 | 1 | silly | What do we call a moving staircase? | Moving staircase; TR answer repeats the question wording |
| 4919 | 1 | duplicate | The sandwich is said to be named after an English… | Sandwich named after earl; keeps 1793 |
| 4924 | 1 | silly | A quill pen is made from a… | Quill made of feather; TR question names the answer |
| 4925 | 1 | duplicate | A magnetic compass needle points roughly towards… | Compass points north; keeps 12 |
| 4942 | 2 | duplicate | Who made the first mercury thermometer, in 1714? | Same as 2764 (Fahrenheit mercury thermometer); keep 2764 |
| 4945 | 1 | duplicate | Elisha Otis made which machine safe with an automatic brake? | Otis made lift safe; keeps 2765 |
| 4948 | 1 | duplicate | Henry Ford's Model T was the first car built on a moving… | Same as 2766 (Model T assembly line); keep 2766 |
| 4949 | 2 | duplicate | Who first flew an aeroplane across the English Channel, in 1909? | Bleriot Channel flight; keeps 2788 |
| 4951 | 1 | duplicate | In 1926, John Logie Baird gave a famous early demonstration of… | Same as 2763 (Baird television 1926); keep 2763 |
| 4963 | 2 | duplicate | The Ottoman admiral Piri Reis is famous for his 1513… | Answer given away by 2761 (Piri Reis 1513 map) |
| 4973 | 2 | silly | Wallace Carothers invented which synthetic fibre in 1935? | Only synthetic option is nylon; obvious, also overlaps 5094 |
| 4975 | 2 | duplicate | Eratosthenes, around 240 BC, was the first known person to measure… | Same as 2806 (Eratosthenes measured Earth); keep 2806 |
| 4988 | 3 | duplicate | Who built the first practical steam engine for pumping water out of mines, in 1712? | Newcomen engine; keeps 3804 |
| 4991 | 2 | duplicate | Who first saw bacteria, through his own microscopes, in the 1670s? | Same as 2807 (Leeuwenhoek bacteria); keep 2807 |
| 5004 | 3 | duplicate | James Hargreaves' spinning jenny made which job much faster? | Same as 2801 (spinning jenny thread); keep 2801 |
| 5005 | 3 | duplicate | Bi Sheng made early movable type, around 1040, in which country? | Same as 2799 (movable type in China); keep 2799 |
| 5018 | 2 | duplicate | The first traffic light was put up in 1868 in which city? | First traffic light city; keeps 1794 |
| 5075 | 3 | duplicate | How many days did the ancient Egyptian calendar year have? | Egyptian calendar days; keeps 2828 |
| 5077 | 1 | duplicate | Which came first: the steam locomotive or the aeroplane? | Same as 2864 (steam train vs airplane); keep 2864 |
| 5080 | 1 | duplicate | Which came first: the telegraph or the telephone? | Telegraph vs telephone; keeps 1925 |
| 5091 | 1 | duplicate | Odd one out: which was not invented in ancient China? | Same as 2878 (not invented in China: telescope); keep 2878 |
| 5092 | 1 | silly | Odd one out: which is not a way to record sound? | Telescope as non-recording device; obvious, telescope answer overused |
| 5098 | 2 | duplicate | Odd one out: which is not one of Thomas Edison's inventions? | Same as 2885 (not by Edison: telephone); keep 2885 |
| 5109 | 2 | duplicate | In which year did Ford's Model T car go on sale? | Model T year; keeps 3891 |
| 5110 | 2 | duplicate | In which year was the first Nobel Prize awarded? | First Nobel Prizes year; keeps 1941 |
| 5111 | 3 | duplicate | In which year did Samuel Morse send "What hath God wrought" by telegraph from Washington to Baltimore? | Morse telegraph year; keeps 1945 |
| 5112 | 3 | duplicate | In which year did Wilhelm Röntgen discover X-rays? | Year 1895 given away by 5021 (Röntgen 1895) |
| 5114 | 3 | duplicate | In which year did Isaac Newton publish his Principia, with the laws of motion? | Principia year; keeps 2537 |
| 5117 | 3 | unknowable | In which year did Edison open his Pearl Street power station in New York? | Pearl Street power station opening year; obscure |
| 5722 | 2 | duplicate | How long did the Wright brothers' first powered flight last? | Same as 5509 (Wright flight 12 seconds); keep 5509 |
| 6032 | 1 | silly | How many years passed between Karl Benz's car (1886) and the Wright brothers' first flight (1903)? | Pure subtraction with both years given |
| 6033 | 1 | silly | The telephone was patented in 1876. How many years later is 2026? | Pure subtraction: 2026 minus 1876 |
| 6039 | 2 | duplicate | In which year did Edward Jenner give the first smallpox vaccination? | Jenner vaccine year; keeps 5113 |
| 6040 | 2 | duplicate | In which year did Levi Strauss and Jacob Davis patent work trousers with metal rivets? | Year 1873 given away by 4941 |
| 6046 | 3 | repetitive | In which year did Christopher Sholes patent his typewriter? | Too many "which year patented" guesses; obscure Sholes |
| 6048 | 3 | duplicate | In which year did Walter Hunt patent the safety pin? | Year 1849 given away by 5019 (Walter Hunt) |
| 6049 | 3 | duplicate | In which year did the Lumière brothers first show films to a paying audience? | Year 1895 given away by 2767 (Lumière Paris 1895) |

### language

| id | lvl | reason | question (EN, else TR) | note |
|---|---|---|---|---|
| 1185 | 1 | silly | Which punctuation mark goes at the end of a question? | Question ends with a question mark: answer in wording |
| 1236 | 1 | duplicate | "Ciao" is an informal greeting in which language? | Ciao is Italian, given away by 5623; keep 5623 |
| 3939 | 3 | repetitive | 'Mahalo' means 'thank you' in which language? | Thank-you family too big; Hawaiian also in 1195 |
| 3943 | 3 | repetitive | 'Sawubona' is a greeting in which language? | Greeting family too big; obscure Zulu member |
| 3947 | 3 | repetitive | Counting 'yī, èr, sān' is 1, 2, 3 in which language? | Counting 1-2-3 repeats 3946 template |
| 4010 | 3 | silly | What is the national language of Luxembourg? | Language of Luxembourg is Luxembourgish: obvious |
| 4060 | 1 | duplicate | Which came first: Latin or Italian? | Latin before Italian given away by 1183 |
| 4062 | 2 | duplicate | Which came first: Samuel Johnson's dictionary or Noah Webster's dictionary? | Johnson vs Webster given away by 4013 and 4092 |
| 4070 | 3 | duplicate | Which alphabet has more letters: Arabic or Hebrew? | Arabic vs Hebrew letters given by 4049/1242 |
| 4073 | 3 | duplicate | Which alphabet has more letters: Spanish or Italian? | Spanish vs Italian letters given by 3976/3977 |
| 4097 | 3 | unknowable | In which year was the Royal Spanish Academy (RAE) founded? | Exact founding year of the Spanish Academy |
| 4098 | 3 | unknowable | In which year did Konrad Duden publish his first German spelling dictionary? | Exact year of Duden's first dictionary |
| 5613 | 3 | duplicate | In which century was the Korean alphabet, Hangul, created? | Hangul century given away by 4095; keep 4095 |
| 5621 | 1 | duplicate | What do we call a word that shows an action, like 'run' or 'eat'? | Verb definition, same as 3903; keep 3903 |
| 5942 | 1 | repetitive | How many times does the letter E appear in the word "excellence"? | Letter-counting puzzle family too big |
| 5945 | 1 | useless | How many words are in the sentence "The quick brown fox jumps over the lazy dog"? | Counting words in a sentence teaches nothing |
| 5950 | 2 | wrong | How many letters does the German alphabet have, counting ä, ö, ü and ß? | German alphabet count 30 is disputed (26 or 30) |
| 5953 | 2 | repetitive | How many letters are in the word "Mediterranean"? | Letter-counting puzzle family too big |
| 5956 | 3 | duplicate | In which year was the Korean alphabet, Hangul, made public? | Hangul year 1446, same as 4095; keep 4095 |
| 5959 | 3 | unknowable | How many languages are listed in the Eighth Schedule of India's constitution? | Count of languages in India's Eighth Schedule |
| 6656 | 1 | duplicate | What is a synonym? | Synonym definition, same as 3906; keep 3906 |
| 6990 | 1 | silly | Which of these is an official language of Turkey? | Official language of Turkey is Turkish: obvious |
| 6992 | 3 | repetitive | Which of these is an official language of Guinea-Bissau? | Portuguese in Guinea-Bissau repeats Angola/Mozambique (4005) |
| 6993 | 1 | silly | Which of these is an official language of France? | Official language of France is French: obvious |
| 6994 | 2 | duplicate | Which of these is an official language of Andorra? | Catalan in Andorra, same as 1244; keep 1244 |
| 6996 | 1 | silly | Which of these is an official language of Japan? | Official language of Japan is Japanese: obvious |
| 6999 | 1 | silly | Which of these is an official language of Italy? | Official language of Italy is Italian: obvious |
| 7002 | 1 | silly | Which of these is an official language of Germany? | Official language of Germany is German: obvious |
| 7007 | 1 | silly | Which of these is an official language of Spain? | Official language of Spain is Spanish: obvious |
| 7011 | 1 | silly | Which of these is an official language of Poland? | Official language of Poland is Polish: obvious |
| 7016 | 2 | silly | Which of these is an official language of North Korea? | Official language of North Korea is Korean: obvious |
| 7017 | 1 | repetitive | Which of these is an official language of Chile? | Spanish in Chile repeats Mexico/Argentina items |
| 7019 | 1 | silly | Which of these is an official language of Greece? | Official language of Greece is Greek: obvious |
| 7020 | 2 | silly | Which of these is an official language of Uzbekistan? | Official language of Uzbekistan is Uzbek: obvious |
| 7023 | 2 | silly | Which of these is an official language of Tajikistan? | Official language of Tajikistan is Tajik: obvious |
| 7024 | 1 | silly | Which of these is an official language of Portugal? | Official language of Portugal is Portuguese: obvious |
| 7026 | 1 | silly | Which of these is an official language of Sweden? | Official language of Sweden is Swedish: obvious |
| 7027 | 1 | silly | Which of these is an official language of Vietnam? | Official language of Vietnam is Vietnamese: obvious |
| 7028 | 1 | silly | Which of these is an official language of Indonesia? | Official language of Indonesia is Indonesian: obvious |
| 7029 | 1 | silly | Which of these is an official language of Bulgaria? | Official language of Bulgaria is Bulgarian: obvious |
| 7031 | 1 | silly | Which of these is an official language of Hungary? | Official language of Hungary is Hungarian: obvious |
| 7032 | 1 | silly | Which of these is an official language of Iceland? | Official language of Iceland is Icelandic: obvious |
| 7033 | 1 | silly | Which of these is an official language of Croatia? | Official language of Croatia is Croatian: obvious |
| 7034 | 1 | silly | Which of these is an official language of Thailand? | Official language of Thailand is Thai: obvious |
| 7035 | 1 | silly | Which of these is an official language of South Korea? | Official language of South Korea is Korean: obvious |
| 7036 | 1 | silly | Which of these is an official language of the Czech Republic? | Official language of Czech Republic is Czech: obvious |

### math

| id | lvl | reason | question (EN, else TR) | note |
|---|---|---|---|---|
| 288 | 1 | silly | How many minutes is half an hour? | Trivial: half an hour is 30 minutes |
| 1058 | 1 | duplicate | A standard "STOP" road sign has how many sides? | STOP sign sides; keeps 1762 |
| 1086 | 1 | repetitive | Which number is "XII" in Roman numerals? | Roman-numeral family too large |
| 1088 | 2 | repetitive | Which number is "D" in Roman numerals? | Roman-numeral family too large |
| 1094 | 2 | duplicate | Which mathematician is said to have shouted "Eureka!" in his bath? | Eureka in the bath; keeps 600 |
| 1696 | 1 | repetitive | What is 6 × 7? | Times-table drill family too large |
| 1727 | 3 | duplicate | How many minutes are there in one day? | Minutes in a day; keeps 1773 |
| 3530 | 1 | repetitive | What is 9 × 9? | Times-table drill family too large |
| 3541 | 1 | duplicate | About how many weeks are there in a year? | Weeks in a year; keeps 19 |
| 3544 | 1 | repetitive | How many hours are there in two days? | Hours-in-days family; near 5745 |
| 3554 | 1 | duplicate | Which Roman numeral stands for 100? | Roman C = 100; keeps 27 |
| 3556 | 1 | silly | A percentage shows a number as a part of… | Answer in the word per cent |
| 3611 | 3 | unknowable | Which symbol did Robert Recorde introduce in 1557? | Who introduced equals sign in 1557: obscure |
| 3616 | 3 | repetitive | How many minutes are there in a week? | Time-conversion family too large |
| 3658 | 1 | duplicate | How many years are there in a decade? | Years in a decade; keeps 1763 |
| 3659 | 1 | repetitive | What is 7 × 9? | Arithmetic drill guess family too large |
| 3662 | 1 | repetitive | What is 17 + 26? | Arithmetic drill guess family too large |
| 3706 | 3 | repetitive | In which year was Leonhard Euler born? | Mathematician birth-year family; options 10 apart |
| 3709 | 3 | unknowable | In which year did John Napier publish his work on logarithms? | Exact year of Napier logarithms nobody knows |
| 3710 | 3 | repetitive | In which year was Blaise Pascal born? | Mathematician birth-year family; options 10 apart |
| 3712 | 3 | repetitive | In which year was Srinivasa Ramanujan born? | Mathematician birth-year family; options 10 apart |
| 3713 | 3 | duplicate | In which year was Newton’s Principia first published? | Principia year; keeps 2537 |
| 3715 | 3 | repetitive | In which year was Gottfried Leibniz born? | Mathematician birth-year family; options 10 apart |
| 5907 | 1 | repetitive | What is 45 + 38? | Arithmetic drill guess family too large |
| 5917 | 2 | repetitive | What is the sum of the whole numbers from 1 to 20? | Sum 1..n family; keep 1..10 and 1..100 |
| 5923 | 3 | repetitive | What is 37 × 37? | Arithmetic drill guess family too large |
| 6652 | 2 | duplicate | What is a prime number? | Prime definition; keeps 3545 |
| 6653 | 3 | duplicate | What is the median of 2, 3, 7, 9 and 20? | Median of five numbers; keeps 3580 |

### music

| id | lvl | reason | question (EN, else TR) | note |
|---|---|---|---|---|
| 4482 | 1 | silly | Which percussion instrument is a metal bar bent into three sides? | Answer given by "bent into three sides" |
| 4523 | 3 | duplicate | The steelpan (steel drum) was born in… | Steelpan origin; keeps 1367 |
| 4537 | 2 | duplicate | The djembe is a goblet-shaped drum from… | Djembe origin; keeps 4344 |
| 4540 | 1 | duplicate | The long wooden alphorn is a symbol of… | Alphorn country; keeps 4346 |
| 4611 | 1 | silly | How many musicians play in a quintet? | Answer given by the word quintet / beşli |
| 4671 | 1 | silly | Odd one out: which is not a note in do-re-mi? | "Ka" is obviously not a note |
| 4678 | 3 | duplicate | In which year did Mozart die? | Given away by 4677 birth year plus 6003 age |
| 4680 | 3 | repetitive | In which year did Johann Sebastian Bach die? | Too many composer birth/death year questions |
| 4690 | 3 | repetitive | In which year was Antonio Vivaldi born? | Too many composer birth/death year questions |
| 4691 | 3 | repetitive | In which year did Franz Schubert die? | Composer death year; Schubert age kept in 5673 |
| 4693 | 3 | repetitive | In which year was Joseph Haydn born? | Too many composer birth/death year questions |
| 5660 | 2 | duplicate | How many quarter notes last as long as one half note? | Half note equals two quarter beats; keep 6001 |
| 5666 | 1 | repetitive | Which instrument family does the banjo belong to? | Too many "which instrument family" questions |
| 6000 | 1 | silly | How many beats are in 3 bars of 4/4 time? | Plain multiplication, not music knowledge |
| 6004 | 2 | duplicate | How many lines and spaces does a musical staff have together? | Follows trivially from staff lines; keep 5996 |
| 6008 | 3 | unknowable | How many strings does a concert pedal harp have? | Exact pedal harp string count is obscure |
| 6658 | 1 | duplicate | What is a duet? | What a duet is; keep 4477 |

### myths

| id | lvl | reason | question (EN, else TR) | note |
|---|---|---|---|---|
| 4787 | 3 | duplicate | The Epic of Gilgamesh, one of the oldest stories, comes from… | Gilgamesh origin; keeps 3381 |
| 4789 | 1 | duplicate | What did Cinderella leave behind at the ball? | Cinderella glass slipper; keeps 3398 |
| 4804 | 2 | duplicate | Who wrote the fairy tale “Thumbelina”? | Thumbelina by Andersen given away by 4893 |
| 4811 | 1 | duplicate | In Aesop’s fable, the shepherd boy kept falsely crying… | "Boy Who Cried Wolf" listed in 4894 gives answer |
| 4833 | 1 | wrong | How many bears are in the story of Goldilocks? | Turkish title "Üç Ayı" gives the answer away |
| 4884 | 2 | repetitive | In Greek myth, who came first: Gaia (the Earth) or Zeus? | Third "older than Zeus" question; kept 4875, 4881 |
| 4904 | 2 | duplicate | According to legend, in which year was Rome founded? | Rome founding year; keeps 2890 |
| 4909 | 3 | repetitive | In which year did La Fontaine publish his first book of fables? | Another fable publication year; La Fontaine covered by 4816 |
| 4910 | 3 | repetitive | In which year was Andersen’s “The Ugly Duckling” first published? | Third Andersen publication year; kept 4906 |
| 4911 | 3 | repetitive | In which year was Andersen’s “The Little Mermaid” first published? | Third Andersen publication year; kept 4906 |
| 4912 | 3 | unknowable | In which year did William Caxton print Aesop’s fables in English? | Caxton's Aesop printing year, nobody can know |
| 5683 | 3 | duplicate | In the oldest Greek telling, what did Pandora open? | Given away by 4709 (Pandora opened a jar) |
| 5705 | 3 | duplicate | In Norse myth, which god rode the eight-legged horse Sleipnir? | Sleipnir is Odin's horse; given away by 6019 |
| 6014 | 1 | silly | In Norse myth, how many eyes did Odin keep after trading one for wisdom? | Answer given by 5687 and the wording itself |
| 6015 | 1 | duplicate | How many heads does Cerberus, the guard dog of the underworld, have? | Three-headed Cerberus given away by 4717 |
| 6017 | 1 | silly | The famous collection of Arabian tales is told over how many nights? | Answer is in the collection's name |
| 6026 | 3 | unknowable | In Greek myth, each Hundred-Handed One also had how many heads? | Heads of Hundred-Handed Ones, obscure figure |
| 6028 | 3 | unknowable | How many gods made up the Great Ennead of Heliopolis in Egyptian myth? | Ennead size, obscure Egyptian detail for normal players |
| 6662 | 2 | duplicate | What is a centaur in Greek myths? | Same fact as 5707 (centaur half horse) |

### nature

| id | lvl | reason | question (EN, else TR) | note |
|---|---|---|---|---|
| 162 | 2 | wrong | What is a group of lions called? | Turkish has no collective noun; TR options meaningless |
| 719 | 1 | duplicate | What is a baby goat called? | Young goat kid; keeps 408 |
| 2538 | 1 | duplicate | What is a baby cow called? | Young cow calf; keeps 407 |
| 2539 | 1 | duplicate | What is a baby horse called? | Young horse foal; keeps 406 |
| 2558 | 1 | repetitive | What is a scientist who studies plants called? | Too many "scientist who studies" questions |
| 2566 | 1 | repetitive | What is a scientist who studies rocks and Earth's history called? | Too many "scientist who studies" questions |
| 2641 | 3 | duplicate | Who created the two-part scientific naming system for living things? | Linnaeus naming system; keeps 2185 |
| 2694 | 2 | duplicate | Which lays bigger eggs: the ostrich or the emu? | Ostrich largest eggs; keep 1543 |
| 5477 | 2 | duplicate | What was the giant supercontinent that broke up into today's continents? | Pangaea supercontinent; keep 2598 |
| 5484 | 2 | duplicate | How long can goldfish really remember things? | Goldfish memory; keeps 5410 |
| 5821 | 1 | silly | How many legs do 3 spiders and 2 ants have in total? | Arithmetic puzzle, not nature knowledge |
| 5830 | 3 | unknowable | How many chromosomes does a dog have? | Dog chromosome count nobody knows |
| 5832 | 3 | unknowable | Earthworms have pairs of heart-like pumps. How many pairs? | Earthworm heart pair count is obscure |
| 6618 | 2 | duplicate | Where do wild kangaroos live? | Wild kangaroos; keeps 2544 |
| 6631 | 1 | duplicate | How do bees make honey? | Bees make honey from nectar; keep 703 |
| 6632 | 2 | duplicate | How do fish breathe under water? | Fish breathe with gills; keep 157 |
| 6633 | 3 | duplicate | How do bats find insects in the dark? | Bat echolocation; keep 2581 |
| 6645 | 1 | duplicate | What is a tadpole? | Tadpole grows into a frog; keep 151 |
| 6663 | 1 | duplicate | Which of these animals is a mammal? | Which is a mammal (dolphin); keeps 139 |
| 6664 | 2 | duplicate | Which of these is not an insect? | Spider not an insect; keeps 2702 |
| 7391 | 3 | repetitive | How high is Burkhan Khaldun, in metres? | Mountain-height family too big; Burkhan Khaldun is obscure |
| 7394 | 2 | repetitive | How high is Dhaulagiri, in metres? | Dhaulagiri: one more ~8000 m peak height |
| 7395 | 3 | repetitive | How high is Jezercë, in metres? | Mountain-height family too big; Jezercë is obscure |
| 7401 | 3 | repetitive | How high is Shishapangma, in metres? | Shishapangma: one more ~8000 m peak height |
| 7403 | 3 | repetitive | How high is Mount Parnassus, in metres? | Mountain-height family too big; Parnassus is obscure |
| 7407 | 3 | repetitive | How high is Pumori, in metres? | Mountain-height family too big; Pumori is obscure |
| 7409 | 3 | repetitive | How high is Mount Song, in metres? | Mountain-height family too big; Mount Song is obscure |
| 7411 | 3 | repetitive | How high is Mount Narodnaya, in metres? | Mountain-height family too big; Narodnaya is obscure |
| 7413 | 3 | repetitive | How high is Mount Wutai, in metres? | Mountain-height family too big; Wutai is obscure |
| 7414 | 3 | repetitive | How high is Fansipan, in metres? | Mountain-height family too big; Fansipan is obscure |
| 7417 | 3 | repetitive | How high is Snæfellsjökull, in metres? | Mountain-height family too big; Snæfellsjökull is obscure |
| 7418 | 3 | repetitive | How high is Mount Emei, in metres? | Mountain-height family too big; Emei is obscure |
| 7422 | 3 | repetitive | How high is Illimani, in metres? | Mountain-height family too big; Illimani is obscure |
| 7423 | 3 | repetitive | How high is Finsteraarhorn, in metres? | Mountain-height family too big; Finsteraarhorn is obscure |
| 7424 | 3 | repetitive | How high is the Piz Bernina, in metres? | Mountain-height family too big; Piz Bernina is obscure |
| 7425 | 3 | repetitive | How high is Mount Yamantau, in metres? | Mountain-height family too big; Yamantau is obscure |
| 7426 | 3 | repetitive | How high is Mount Pilatus, in metres? | Mountain-height family too big; Pilatus is obscure |
| 7428 | 3 | repetitive | How high is the Brocken, in metres? | Mountain-height family too big; Brocken is obscure |
| 7429 | 3 | repetitive | How high is the Mönch, in metres? | Mountain-height family too big; Mönch is obscure |
| 7433 | 3 | repetitive | How high is Manaslu, in metres? | Manaslu: one more ~8000 m peak height |
| 7437 | 3 | repetitive | How high is Broad Peak, in metres? | Broad Peak: one more ~8000 m peak height |
| 7438 | 3 | repetitive | How high is Grímsvötn, in metres? | Mountain-height family too big; Grímsvötn is obscure |
| 7439 | 3 | repetitive | How high is Gasherbrum II, in metres? | Gasherbrum II: one more ~8000 m peak height |
| 7444 | 3 | repetitive | How high is Galdhøpiggen, in metres? | Mountain-height family too big; Galdhøpiggen is obscure |
| 7446 | 3 | repetitive | How high is Aneto, in metres? | Mountain-height family too big; Aneto is obscure |
| 7447 | 3 | repetitive | How high is Musala, in metres? | Mountain-height family too big; Musala is obscure |
| 7450 | 3 | repetitive | How high is Khan Tengri, in metres? | Mountain-height family too big; Khan Tengri is obscure |
| 7452 | 3 | repetitive | How high is Pico Bolívar, in metres? | Mountain-height family too big; Pico Bolívar is obscure |
| 7453 | 3 | repetitive | How high is Kebnekaise, in metres? | Mountain-height family too big; Kebnekaise is obscure |
| 7454 | 3 | repetitive | How high is Llullaillaco, in metres? | Mountain-height family too big; Llullaillaco is obscure |
| 7457 | 3 | repetitive | How high is Mount Helicon, in metres? | Mountain-height family too big; Helicon is obscure |
| 7458 | 3 | repetitive | How high is Monte Perdido, in metres? | Mountain-height family too big; Monte Perdido is obscure |
| 7460 | 3 | repetitive | How high is Shkhara, in metres? | Mountain-height family too big; Shkhara is obscure |
| 7461 | 3 | repetitive | How high is Gangkhar Puensum, in metres? | Mountain-height family too big; Gangkhar Puensum is obscure |
| 7463 | 3 | repetitive | How high is Galeras, in metres? | Mountain-height family too big; Galeras is obscure |
| 7465 | 3 | repetitive | How high is Phou Bia, in metres? | Mountain-height family too big; Phou Bia is obscure |
| 7466 | 3 | repetitive | How high is Parinacota, in metres? | Mountain-height family too big; Parinacota is obscure |
| 7467 | 3 | repetitive | How high is Noshaq, in metres? | Mountain-height family too big; Noshaq is obscure |
| 7468 | 3 | repetitive | How high is Nevado Sajama, in metres? | Mountain-height family too big; Sajama is obscure |
| 7469 | 3 | repetitive | How high is Ras Dashen, in metres? | Mountain-height family too big; Ras Dashen is obscure |
| 7471 | 3 | repetitive | How high is Jengish Chokusu, in metres? | Mountain-height family too big; Jengish Chokusu is obscure |

### puzzles

| id | lvl | reason | question (EN, else TR) | note |
|---|---|---|---|---|
| 5192 | 1 | silly | A rooster lays an egg on the top of a pointed roof. Which side does it roll down? | Joke trick riddle (roosters don't lay eggs) |
| 5200 | 1 | silly | There are 3 apples and you take away 2. How many apples do you have? | Wording trick with ambiguous answer, not a real puzzle |
| 5203 | 3 | duplicate | What is the smallest number that 2, 3, 4, 5 and 6 all divide into evenly? | Same LCM question; keeps 3618 |
| 5234 | 1 | silly | What lets you look right through a wall? | Answer obvious; not a real riddle |
| 5267 | 1 | repetitive | What comes next? 2, 4, 6, 8, … | Trivial arithmetic sequence; same as opt sequence family (5118) |
| 5268 | 1 | repetitive | What comes next? 5, 10, 15, 20, … | Trivial arithmetic sequence; same as opt sequence family (5118) |
| 5269 | 1 | repetitive | What comes next? 100, 90, 80, 70, … | Trivial arithmetic sequence; same as opt sequence family (5118) |
| 5270 | 2 | repetitive | What comes next? 1, 4, 7, 10, … | Trivial arithmetic sequence; same as opt sequence family (5118) |
| 5287 | 3 | duplicate | Five people meet and each shakes hands with every other person once. How many handshakes are there? | Five-person handshakes; keeps 3615 |
| 5301 | 1 | silly | Which is heavier: 1 kg of iron or 2 kg of feathers? | Answer obvious from wording; near-dup of 5191 |
| 5306 | 3 | duplicate | Which comes first in a day: 1,000 minutes after midnight or 4:30 pm? | Same 1,000 minutes = 16h40 fact as 5298; keep 5298 |
| 5323 | 1 | duplicate | Odd one out: which shape does not have four sides? | Not four-sided shape; keeps 3690 |
| 5741 | 1 | duplicate | On a 24-hour clock, what time is 13:00? | Same 24h-to-12h conversion as 5162; keep 5162 |
| 6055 | 1 | duplicate | At exactly 4 o'clock, how many degrees is the smaller angle between a clock's hands? | Same as 5157 (clock angle at 4:00); keep 5157 |
| 6065 | 3 | duplicate | Each cut takes 2 minutes. How many minutes does it take to cut a 10 m log into 1 m pieces? | Same log-cutting fencepost puzzle as 5198; keep 5198 |
| 6067 | 3 | repetitive | How many digits do you write in total when writing all the numbers from 1 to 100? | Same count-the-digits template as 5212; keep 5212 |

### science

| id | lvl | reason | question (EN, else TR) | note |
|---|---|---|---|---|
| 1460 | 1 | silly | What is the everyday name of H₂O? | H2O is water; answer obvious, and 83 covers it |
| 2157 | 1 | duplicate | A compass needle points roughly towards which direction? | Compass points north; keeps 12 |
| 2163 | 1 | repetitive | What is the SI unit of mass? | Too many SI-unit questions; kilogram is trivial |
| 2164 | 1 | repetitive | What is the SI unit of length? | Too many SI-unit questions; metre is trivial |
| 2180 | 1 | silly | What do we call a scientist who studies chemicals and how they react? | "studies chemicals" gives away "chemist" |
| 2195 | 3 | useless | Robert Bunsen, who gave his name to a lab burner, came from which country? | Bunsen's nationality is dull trivia |
| 2196 | 3 | useless | André-Marie Ampère, who gave his name to the unit of current, came from… | Ampere's nationality is dull trivia |
| 2208 | 2 | repetitive | Which element has the chemical symbol S? | Chemical-symbol family far too large (~90 items) |
| 2210 | 2 | repetitive | Which element has the chemical symbol Mg? | Chemical-symbol family far too large (~90 items) |
| 2239 | 1 | duplicate | A ramp is which kind of simple machine? | Ramp simple machine; keeps 1737 |
| 2292 | 2 | repetitive | How many electrons does a neutral hydrogen atom have? | Trivial atomic-number/electron count; family too large |
| 2303 | 3 | duplicate | Which came first: Darwin's On the Origin of Species or Mendeleev's periodic table? | Years given away by 571 and 585 texts |
| 2306 | 2 | silly | Which is bigger: a water molecule or a single hydrogen atom? | Molecule vs one of its atoms: obvious |
| 2316 | 1 | silly | Which carries heat faster: a metal spoon or a wooden spoon? | Metal vs wooden spoon: obvious from everyday life |
| 2333 | 3 | unknowable | In which year was helium first found on Earth? | Year helium found on Earth: nobody knows |
| 2335 | 3 | repetitive | In which year did Ernest Rutherford publish his model of the atomic nucleus? | Too many discovery-year questions; Rutherford 1911 obscure |
| 2337 | 3 | repetitive | In which year did Gregor Mendel publish his pea-plant experiments? | Too many discovery-year questions; Mendel 1866 obscure |
| 2339 | 3 | unknowable | In which year was the International System of Units (SI) adopted? | Year SI adopted: nobody knows or cares |
| 2346 | 3 | repetitive | In which year did Pierre and Marie Curie announce the discovery of radium? | Too many discovery-year questions; radium 1898 obscure |
| 5436 | 1 | silly | How many cells is a single bacterium made of? | "Single bacterium" gives away "one cell" |
| 5781 | 1 | repetitive | How many atoms are in one molecule of carbon dioxide (CO₂)? | Same atoms-in-molecule template as 2295; keep 2295 |
| 5785 | 1 | silly | Light travels about 300,000 km every second. About how many km does it travel in 2 seconds? | Simple doubling of a number given in the question |
| 5790 | 2 | duplicate | Water freezes at 0 °C. What is that in kelvins? | Same fact as 575 (absolute zero 273.15); keep 575 |
| 5795 | 3 | duplicate | In which year did Charles Darwin publish On the Origin of Species? | Question 571 states 1859 in its text; keep 571 |
| 6612 | 1 | duplicate | Where in a plant cell does photosynthesis happen? | Same as 2252 (chloroplast); keep 2252 |
| 6625 | 2 | duplicate | How does a rainbow form? | Same as 104 (rainbow refraction); keep 104 |
| 6644 | 3 | duplicate | What is an isotope? | Same as 1484 (isotope); keep 1484 |
| 6665 | 1 | duplicate | Which of these is a liquid at room temperature? | Same as 561 (mercury liquid); keep 561 |
| 7240 | 1 | duplicate | Which element has the chemical symbol Au? | Same as 88 (gold Au); keep 88 |
| 7243 | 1 | duplicate | What is the atomic number of gold? | Same as 2215 (gold atomic number 79); keep 2215 |
| 7245 | 3 | unknowable | What is the atomic number of europium? | Atomic number of europium: nobody knows |
| 7246 | 1 | duplicate | Which element has the chemical symbol Fe? | Same as 89 (iron Fe); keep 89 |
| 7249 | 1 | duplicate | Which element has the chemical symbol Ag? | Same as 90 (silver Ag); keep 90 |
| 7251 | 3 | repetitive | What is the chemical symbol of hassium? | Superheavy-element symbol family too large; thin it |
| 7255 | 1 | duplicate | Which element has the chemical symbol H? | Same as 2155 (hydrogen H); keep 2155 |
| 7257 | 3 | unknowable | What is the atomic number of cerium? | Atomic number of cerium: nobody knows |
| 7260 | 3 | repetitive | What is the chemical symbol of seaborgium? | Superheavy-element symbol family too large; thin it |
| 7266 | 3 | unknowable | What is the atomic number of samarium? | Atomic number of samarium: nobody knows |
| 7267 | 1 | duplicate | Which element has the chemical symbol C? | Same as 2154 (carbon C); keep 2154 |
| 7270 | 1 | duplicate | What is the atomic number of carbon? | Same as 576 (carbon atomic number 6); keep 576 |
| 7275 | 3 | unknowable | What is the atomic number of lutetium? | Atomic number of lutetium: nobody knows |
| 7286 | 2 | unknowable | What is the atomic number of scandium? | Atomic number of scandium: nobody knows |
| 7290 | 3 | repetitive | What is the chemical symbol of bohrium? | Superheavy-element symbol family too large; thin it |
| 7299 | 3 | unknowable | What is the atomic number of promethium? | Atomic number of promethium: nobody knows |
| 7312 | 1 | duplicate | Which element has the chemical symbol Ca? | Same as 2204 (calcium Ca); keep 2204 |
| 7317 | 3 | unknowable | What is the atomic number of praseodymium? | Atomic number of praseodymium: nobody knows |
| 7334 | 2 | unknowable | What is the atomic number of niobium? | Atomic number of niobium: nobody knows |
| 7341 | 3 | repetitive | What is the chemical symbol of darmstadtium? | Superheavy-element symbol family too large; thin it |
| 7342 | 1 | duplicate | Which element has the chemical symbol K? | Same as 586 (potassium K); keep 586 |
| 7344 | 3 | repetitive | What is the chemical symbol of terbium? | Lanthanide symbol family too large; thin it |
| 7347 | 3 | unknowable | What is the atomic number of terbium? | Atomic number of terbium: nobody knows |
| 7353 | 3 | repetitive | What is the chemical symbol of roentgenium? | Superheavy-element symbol family too large; thin it |
| 7355 | 2 | unknowable | What is the atomic number of palladium? | Atomic number of palladium: nobody knows |
| 7361 | 2 | unknowable | What is the atomic number of molybdenum? | Atomic number of molybdenum: nobody knows |
| 7367 | 2 | unknowable | What is the atomic number of osmium? | Atomic number of osmium: nobody knows |
| 7368 | 3 | repetitive | What is the chemical symbol of holmium? | Lanthanide symbol family too large; thin it |
| 7373 | 2 | unknowable | What is the atomic number of tellurium? | Atomic number of tellurium: nobody knows |
| 7374 | 3 | repetitive | What is the chemical symbol of ytterbium? | Lanthanide symbol family too large; thin it |
| 7377 | 3 | unknowable | What is the atomic number of ytterbium? | Atomic number of ytterbium: nobody knows |
| 7379 | 2 | unknowable | What is the atomic number of hafnium? | Atomic number of hafnium: nobody knows |
| 7383 | 3 | repetitive | What is the chemical symbol of nihonium? | Superheavy-element symbol family too large; thin it |
| 7385 | 2 | unknowable | What is the atomic number of tantalum? | Atomic number of tantalum: nobody knows |
| 7386 | 3 | repetitive | What is the chemical symbol of moscovium? | Superheavy-element symbol family too large; thin it |
| 7389 | 3 | repetitive | What is the chemical symbol of thulium? | Lanthanide symbol family too large; thin it |

### screen

| id | lvl | reason | question (EN, else TR) | note |
|---|---|---|---|---|
| 6068 | 1 | duplicate | In video, what does "fps" stand for? | fps meaning; keeps 3726 |
| 6083 | 1 | silly | In stop-motion animation, what does the animator move a little between shots? | Joke distractors (the sun, the audience) make answer obvious |
| 6102 | 1 | duplicate | "Yeşilçam" is the nickname of the classic film industry of which country? | Yeşilçam asked again in 6149 (better); keep 6149 |
| 6117 | 1 | silly | Animation works because pictures shown quickly one after another look… | Answer obvious from wording, joke distractors |
| 6130 | 2 | duplicate | Alfred Hitchcock liked to appear briefly in his own films. These are called… | Cameo definition already asked in 6088; keep 6088 |
| 6189 | 3 | unknowable | Silent film star Mary Pickford, "America’s Sweetheart", was born in… | Mary Pickford's birthplace, obscure |
| 6193 | 3 | unknowable | Émile Cohl, who made one of the first hand-drawn cartoons in 1908, was from… | Émile Cohl's nationality, obscure name |
| 6204 | 3 | unknowable | The machine that added laugh tracks to TV sitcoms was nicknamed the… | 'Laff box' nickname, obscure trivia |
| 6209 | 3 | silly | In Indian films, songs are usually sung by… | Joke distractors (robots, audience) at d3 |
| 6218 | 1 | duplicate | How many frames per second does a standard cinema film show? | Cinema frames per second; keeps 5890 |
| 6220 | 1 | useless | How many seconds long is a 90-minute film? | Plain arithmetic (90x60), teaches nothing |
| 6230 | 2 | repetitive | In which year was the first Golden Globe Awards ceremony held? | Festival/award founding-year family; Golden Globe year thinned |
| 6233 | 2 | repetitive | At 24 frames per second, how many frames are in a 90-minute film? | Third frames-per-second arithmetic question; 6219 kept |
| 6234 | 2 | wrong | In which year did the BBC start the world’s first regular high-definition TV service? | 1936 'high-definition' misleads; modern players read HD differently |
| 6237 | 2 | repetitive | In which year was the first Berlin Film Festival held? | Festival founding-year family; Berlin year thinned |
| 6239 | 3 | unknowable | How many lines make up one picture in the PAL analogue TV standard? | PAL line count 625, obscure technical figure |
| 6241 | 3 | useless | 35 mm film has 16 frames per foot. At 24 fps, how many feet of film run through the projector each minute? | Multi-step feet-of-film arithmetic, dull |
| 6244 | 3 | unknowable | How many minutes did the first Academy Awards ceremony, in 1929, last? | Length of first Oscars ceremony in minutes; nobody knows |

### space

| id | lvl | reason | question (EN, else TR) | note |
|---|---|---|---|---|
| 129 | 2 | silly | What is the short name of the International Space Station? | ISS answer spelled out by the wording |
| 134 | 2 | silly | The North Star (Polaris) shows which direction? | North Star points north; answer is in the name |
| 1500 | 1 | silly | How many natural moons does Earth have? | How many moons Earth has: obvious, pointless |
| 1521 | 3 | duplicate | Which planet did William Herschel discover in 1781? | Same answer/fact as 5459 (Uranus first by telescope); keep 5459 |
| 1526 | 3 | duplicate | In which year did Yuri Gagarin become the first person in space? | Gives away 122 (first person in space); keep 122 |
| 2351 | 1 | repetitive | Which planet is named after the Roman god of the sea? | Fourth "named after Roman god" item; thin family |
| 2440 | 1 | silly | What do we call the vehicle that carries astronauts and satellites into space? | Rocket vs glider/blimp/jet ski; answer obvious |
| 2446 | 1 | silly | What do we call the time Earth takes to go once around the Sun? | Earth's trip around Sun is a year; trivial definition |
| 2453 | 1 | silly | Which country did Neil Armstrong fly for? | Armstrong flew for the USA; answer obvious, pointless |
| 2458 | 1 | silly | What do we call trips to space for paying passengers who are not career astronauts? | Space tourism answer obvious from wording |
| 2460 | 1 | silly | Which object is the brightest in the daytime sky? | Brightest daytime object is the Sun; trivially obvious |
| 2491 | 2 | duplicate | How many large moons of Jupiter did Galileo discover? | Answer given by 1514 (Galileo's four moons); keep 1514 |
| 2507 | 1 | duplicate | Which is bigger: Jupiter or Saturn? | Jupiter bigger than Saturn; given by 113; keep 113 |
| 5457 | 2 | duplicate | Besides Saturn, how many planets in our Solar System have rings? | Same as 680 (four ringed planets); keep 680 |
| 5466 | 3 | duplicate | What will the Sun become at the very end of its life? | Same as 2376 (Sun ends as white dwarf); keep 2376 |
| 5799 | 1 | duplicate | Counting outward from the Sun, which planet number is Earth? | Same as 640 (Earth is third planet); keep 640 |
| 5800 | 1 | unknowable | How many days did the Apollo 11 mission last, from launch to splashdown? | Exact Apollo 11 mission length in days, marked easy |
| 5802 | 1 | silly | The Moon's gravity is one sixth of Earth's. If a backpack weighs 60 kg on Earth, how many kg would it weigh on the Moon? | Arithmetic restating 2431 (one-sixth gravity) |
| 5803 | 1 | silly | How many years passed between the first person in space (1961) and the first Moon landing (1969)? | Subtraction 1969-1961 given in the question |
| 5804 | 2 | duplicate | How many days pass from one full Moon to the next (to one decimal)? | Same as 653 (29.5-day lunar cycle); keep 653 |
| 5809 | 2 | silly | Sunlight takes about 8 minutes 20 seconds to reach Earth. How many seconds is that? | Arithmetic 8 min 20 s in seconds; gives away 127 |
| 5810 | 3 | duplicate | How many Earth days does Mercury take to go round the Sun? | Same as 2396 (Mercury 88-day year); keep 2396 |
| 5813 | 3 | duplicate | How many hours long is a day on Mars (to one decimal)? | Same fact as 662 (Mars day near Earth's); keep 662 |
| 5814 | 3 | unknowable | How fast does Earth travel round the Sun, in km per second (to one decimal)? | Earth's orbital speed to one decimal km/s |
| 5815 | 3 | repetitive | How many Earth years does Saturn take to go round the Sun (to two decimals)? | Orbital period to two decimals; too many period questions |
| 6615 | 1 | duplicate | Where is the asteroid belt? | Same as 658 (asteroid belt location); keep 658 |
| 6636 | 2 | duplicate | How does the Moon cause tides on Earth? | Same as 624 (Moon's gravity causes tides); keep 624 |
| 6648 | 1 | duplicate | What is a comet mostly made of? | Comet made of; keeps 1508 |
| 6649 | 3 | duplicate | What is a light-year? | Same as 137 (light-year measures distance); keep 137 |

### sports

| id | lvl | reason | question (EN, else TR) | note |
|---|---|---|---|---|
| 212 | 1 | silly | Where does a boxing match take place? | Boxing in a ring; obvious with absurd options |
| 224 | 2 | silly | In which of these sports do players "spike" the ball? | Spike with golf/swimming/chess options is obvious |
| 826 | 1 | duplicate | How many rings are on the Olympic flag? | Olympic rings count; keeps 34 |
| 828 | 1 | duplicate | How many squares are on a chessboard? | Chessboard squares; keeps 17 |
| 835 | 1 | duplicate | How many minutes does a regular football match last? | Football match length; keeps 31 |
| 882 | 3 | repetitive | How many players does a polo team have on the field? | Players-per-team family too big; polo thinned |
| 883 | 3 | repetitive | How many players are in a curling team? | Players-per-team family too big; curling thinned |
| 1609 | 2 | repetitive | How many players does a netball team have on the court? | Players-per-team family too big; netball thinned |
| 1612 | 2 | repetitive | In golf, what is a score of two under par on a hole called? | Six golf score-term questions; eagle thinned |
| 1619 | 2 | duplicate | Hurling is a traditional sport of which country? | Hurling country; keeps 1371 |
| 1627 | 3 | repetitive | How high is the net in men’s indoor volleyball? | Too many equipment-measurement questions; volleyball net height |
| 1628 | 3 | unknowable | How much does the javelin weigh in men’s javelin throw? | Exact javelin weight is obscure figure |
| 1629 | 3 | unknowable | How much does the shot weigh in men’s shot put? | Exact shot put weight 7.26 kg is obscure |
| 2945 | 1 | silly | In rock, paper, scissors, what does rock beat? | Rock beats scissors; playground joke question |
| 2960 | 3 | repetitive | In snooker, which coloured ball is worth 2 points? | Snooker ball values family; keep 1613 and 2959 |
| 2981 | 2 | duplicate | Capoeira, a martial art mixed with music and dance, comes from… | Capoeira origin; keeps 1347 |
| 2991 | 2 | duplicate | In the ancient Olympics, winners were crowned with a wreath of… | Olympic olive wreath; keeps 2744 |
| 3018 | 3 | duplicate | Kabaddi, a tag-and-wrestling team sport, is traditional in which country? | Kabaddi origin; keeps 1372 |
| 3029 | 3 | repetitive | What is the diameter of a table tennis ball? | Too many equipment-measurement questions; ball diameter dull |
| 3066 | 1 | silly | In a game of tennis doubles, how many players are on each side of the net? | Doubles means two; obvious from wording |
| 3071 | 2 | duplicate | How many checkers does each player have in backgammon? | Backgammon checkers; keeps 1395 |
| 3072 | 2 | duplicate | How many points (triangles) are on a backgammon board? | Backgammon points; keeps 1403 |
| 3076 | 3 | duplicate | How many tiles are in a standard double-six set of dominoes? | Double-six domino tiles; keeps 1083 |
| 3082 | 1 | silly | Which is heavier: a golf ball or a table tennis ball? | Golf ball heavier than ping-pong ball, obvious |
| 3083 | 1 | silly | Which is bigger: a basketball or a tennis ball? | Basketball bigger than tennis ball, obvious |
| 3089 | 2 | duplicate | Which team has more players on the ice or court: ice hockey or basketball? | Given away by 201 and 855 player counts |
| 3092 | 3 | repetitive | Which has more players on the field: rugby union or Australian rules football? | Players-per-team comparison; Australian rules obscure |
| 3116 | 3 | repetitive | At which year’s Olympics was the Olympic flag first flown? | Too many sports year questions; Olympic flag year obscure |
| 3117 | 3 | repetitive | In which year was golf’s Open Championship first played? | Too many sports year questions; Open Championship year obscure |
| 3121 | 3 | repetitive | In which year did basketball first appear at the Olympics as a medal sport? | Too many sports year questions; Olympic basketball year obscure |
| 5366 | 1 | silly | What shape is a rugby ball? | Rugby ball shape is common knowledge with joke options |
| 5513 | 1 | duplicate | Which is the only chess piece that can jump over other pieces? | Knight question already in 210; keep 210 |
| 5521 | 2 | duplicate | How do athletes ride a luge sled? | Same as 2973 (luge on back, feet first); keep 2973 |
| 5852 | 1 | silly | How many players are on the pitch in total at the start of a football match? | Just 11 times two; repeats 200 |
| 5853 | 1 | duplicate | How many minutes long is each half of a football match? | Half of 90 minutes from 835; keep 835 |
| 5854 | 1 | repetitive | How many players does a cricket team have on the field? | Players-per-team family too big; cricket thinned |
| 5860 | 2 | duplicate | How many seconds does the shot clock give a team to shoot in basketball (NBA and FIBA)? | Same as 871 (shot clock 24 s); keep 871 |
| 5861 | 2 | duplicate | How many hurdles does a runner jump in the 110 metres hurdles? | 110 m hurdles count; keeps 888 |
| 5865 | 3 | repetitive | How many km is the cycling part of an Olympic-distance triathlon? | Triathlon distances; keep 3023, thin this one |
| 5866 | 3 | unknowable | Mike Powell's 1991 long jump world record: how many metres? | Exact long jump record by obscure athlete |
| 5867 | 3 | unknowable | How many feathers does a standard badminton shuttlecock have? | Feather count of a shuttlecock nobody knows |
| 5868 | 3 | unknowable | Javier Sotomayor's 1993 high jump world record: how many metres? | Exact high jump record by obscure athlete |
| 6623 | 2 | duplicate | Where did the modern Olympic Games first take place, in 1896? | First modern Olympics city; keeps 860 |
| 6660 | 1 | duplicate | What is a marathon? | Same as 205 (marathon 42 km); keep 205 |
| 6671 | 2 | duplicate | Which of these sports is played on ice? | Curling on ice given away by 2936 and 217 |

### tech

| id | lvl | reason | question (EN, else TR) | note |
|---|---|---|---|---|
| 317 | 1 | silly | What is electronic mail usually called? | Electronic mail called email; answer in the question |
| 321 | 1 | silly | Wind turbines make electricity from… | Wind turbines use wind; answer in the question |
| 323 | 1 | silly | What is software that protects against computer viruses called? | Antivirus answer given by "viruses" in wording |
| 1105 | 2 | duplicate | Who invented the World Wide Web? | World Wide Web inventor; keeps 446 |
| 1120 | 2 | repetitive | What does "IP" in "IP address" stand for? | Acronym family too large; thin IP expansion |
| 1124 | 2 | repetitive | What does "SSD" stand for? | Acronym family too large; SSD expansion is dull |
| 3717 | 1 | repetitive | What does “PC” stand for? | Acronym family too large; PC expansion trivial |
| 3748 | 1 | repetitive | What does “PIN” stand for? | Acronym family too large; thin PIN expansion |
| 3750 | 1 | silly | A camera with 12 megapixels takes photos of about… | 12 megapixels = 12 million pixels; answer in wording |
| 3757 | 2 | repetitive | What does “LCD” stand for? | Acronym family too large; thin LCD expansion |
| 3763 | 2 | repetitive | What does “ISP” stand for? | Acronym family too large; thin ISP expansion |
| 3765 | 2 | repetitive | What does “LAN” stand for? | Acronym family too large; thin LAN expansion |
| 3766 | 2 | repetitive | What does “CCTV” stand for? | Acronym family too large; thin CCTV expansion |
| 3774 | 2 | duplicate | Who patented the first practical petrol-powered motor car, in 1886? | Karl Benz car; keeps 2762 |
| 3790 | 3 | repetitive | What does “JPEG” stand for? | Acronym family too large; JPEG expansion obscure |
| 3791 | 3 | repetitive | What does “BIOS” stand for? | Acronym family too large; BIOS expansion obscure |
| 3802 | 3 | duplicate | Who made lifts safe with a brake that stops a falling car? | Otis lift brake; keeps 1791 |
| 3817 | 3 | repetitive | In “TCP/IP”, what does “TCP” stand for? | Acronym family too large; TCP expansion obscure |
| 3845 | 1 | repetitive | What is the binary number 11 in decimal? | Binary-to-decimal family too large; thin trivial one |
| 3846 | 1 | silly | How many different digits does the binary system use? | Binary uses two digits: answer in the word |
| 3849 | 2 | repetitive | How is the decimal number 8 written in binary? | Binary conversion family too large; thin |
| 3860 | 1 | duplicate | Which came first: the printing press or the telescope? | Printing press vs telescope; keeps 1913 |
| 3874 | 1 | duplicate | Odd one out: which is not an image file type? | Repeats 1153/1154 (jpg image, MP3 audio) |
| 3890 | 3 | duplicate | In which year did Samuel Morse send “What hath God wrought” by telegraph? | Morse telegraph year; keeps 1945 |
| 3898 | 3 | unknowable | In which year did James Watt patent his separate condenser for steam engines? | Exact year of Watt's condenser patent |
| 5590 | 1 | duplicate | Which of these is the biggest? | Same as 1113 (largest data unit); keep 1113 |
| 5591 | 2 | duplicate | Which kind of rechargeable battery powers most mobile phones? | Lithium-ion batteries; keeps 3751 |
| 5593 | 2 | duplicate | Which programming language runs inside web browsers to make pages interactive? | JavaScript in browsers; keeps 3736 |
| 5595 | 2 | silly | The volt, the unit of voltage, is named after which scientist? | Volt named after Volta; answer in the word |
| 5597 | 1 | silly | What do inkjet printers spray onto the paper? | Inkjet printers spray ink; answer in the name |
| 5602 | 3 | duplicate | Charles Babbage designed which early computer, never finished in his lifetime? | Same as 1109 (Babbage's Analytical Engine); keep 1109 |
| 5926 | 1 | useless | How many letter keys are in the top letter row of a QWERTY keyboard? | Count of top-row letter keys; dull |
| 5927 | 1 | silly | How many arrow keys does a standard computer keyboard have? | Four arrow keys; obvious and pointless |
| 5928 | 1 | duplicate | A Full HD screen is 1920 pixels wide and how many pixels tall? | Same as 1134 (Full HD 1920x1080); keep 1134 |
| 5933 | 2 | repetitive | What is the binary number 11111111 in decimal? | Binary conversion; same 255 answer as 1749 |
| 5934 | 2 | silly | How many frames are in one minute of video at 60 frames per second? | Pure multiplication 60x60; repeats 5929 template |
| 5935 | 2 | duplicate | In 8-bit colour, how many different values can each colour channel (red, green or blue) take? | Same as 1132 (a byte holds 256 values); keep 1132 |
| 5936 | 3 | duplicate | In which year did Ray Tomlinson send the first email between two computers? | Same as 1149 (first email 1970s); keep 1149 |
| 5937 | 3 | silly | How many pixels does a 1920 × 1080 screen have in total? | Pure multiplication 1920x1080, no trivia |
| 5938 | 3 | unknowable | In which year was the first Bluetooth specification (1.0) released? | Bluetooth 1.0 spec year; dull exact date |
| 5939 | 3 | unknowable | How many bits long is a network card's MAC address? | MAC address bit length; niche networking detail |
| 5941 | 3 | unknowable | In which year was the QR code invented? | QR invention year; QR family already large |
| 6629 | 2 | duplicate | How does GPS find where you are? | Same as 3732 (GPS uses satellites); keep 3732 |
| 6630 | 3 | duplicate | How does a QR code store information? | Same as 322 (what a QR code stores); keep 322 |
| 6650 | 1 | silly | What is a password for? | What a password is for; trivially obvious |
| 6673 | 2 | duplicate | Which of these stores data without power? | Same fact as 3780 (flash memory in USB sticks); keep 3780 |

### travel

| id | lvl | reason | question (EN, else TR) | note |
|---|---|---|---|---|
| 6465 | 1 | silly | Which of these does a boarding pass usually show? | Boarding pass shows seat number; wrong options are absurd |
| 6466 | 1 | silly | A round-trip ticket takes you… | Round-trip means there and back; obvious from wording |
| 6528 | 3 | unknowable | YYZ is the code of the main airport of which city? | YYZ cannot be reasoned out from Toronto |
| 6537 | 3 | repetitive | About what voltage do home sockets in Japan give? | Second voltage question; kept 6502 (USA) |
| 6544 | 3 | unknowable | What is the currency of Mongolia called? | Mongolian currency name, nobody can reason it out |
| 6545 | 3 | repetitive | What is the currency of Cambodia called? | Obscure currency name; currency family is large |
| 6566 | 3 | repetitive | The Roskilde music festival takes place in which country? | Second obscure festival-location question; kept Sziget, Glastonbury |
| 6570 | 3 | repetitive | Whitehaven Beach, with its bright white silica sand, is in… | Obscure Australian beach; Australia beach theme already covered |
| 6581 | 1 | silly | A hotel room costs 80 euros a night. How many euros do 5 nights cost? | Simple multiplication 80x5, not trivia |
| 6582 | 1 | silly | A plane flies at 900 km/h for 3 hours. How many kilometres does it cover? | Simple multiplication 900x3, not trivia |
| 6584 | 1 | duplicate | How high is Mount Everest in metres, by the 2020 survey? | Everest height; keeps 5763 |
| 6586 | 2 | duplicate | How tall, in metres, is the Elizabeth Tower, home of Big Ben? | Elizabeth Tower height; keeps 5994 |
| 6589 | 2 | duplicate | What is the official height of Dubai's Burj Khalifa in metres? | Burj Khalifa height; keeps 5984 |
| 6593 | 2 | duplicate | How many hours is Tokyo ahead of Istanbul? | Derivable from 6578 and 6579; kept those |
| 6594 | 3 | duplicate | How long is the Great Wall of China with all its branches, in km, by China's 2012 survey? | Great Wall length; keeps 5992 |
| 6600 | 3 | duplicate | How high is Angel Falls in Venezuela, the tallest waterfall on Earth, in metres? | Angel Falls height; keeps 5776 |
| 6607 | 2 | duplicate | Where is the ancient city of Petra? | Petra country; keeps 523 |
| 6608 | 1 | duplicate | Where is Cappadocia, known for its fairy chimneys and balloon flights? | Cappadocia in Türkiye; kept 6456 (balloons), weaker wording |
| 6759 | 3 | repetitive | In which country is the city of Ulsan? | Obscure Korean city; family thinned, kept Busan, Seoul |
| 6765 | 3 | repetitive | In which country is the city of Najaf? | Second Iraqi shrine city; kept 6756 Karbala |
| 6777 | 3 | repetitive | In which country is the city of Okayama? | Obscure Japanese city; kept Tokyo, Osaka |
| 6780 | 3 | repetitive | In which country is the city of Cochabamba? | Third Bolivian city; kept La Paz, Santa Cruz |
| 6785 | 3 | repetitive | In which country is the city of Blantyre? | Second Malawi city; kept 6758 Lilongwe |
| 6791 | 3 | repetitive | In which country is the city of Ibadan? | Second Nigerian city at d3; kept Kano, Lagos |
| 6793 | 2 | repetitive | In which country is the city of Rostov-on-Don? | Fourth Russian city; city-country family thinned |
| 6794 | 3 | repetitive | In which country is the city of Al Ain? | Fourth UAE city; kept Dubai, Abu Dhabi, Sharjah |
| 6797 | 3 | repetitive | In which country is the city of Callao? | Obscure Peruvian port; city-country family thinned |
| 6800 | 3 | repetitive | In which country is the city of Asyut? | Fourth Egyptian city; kept Cairo, Giza, Port Said |
| 6803 | 3 | repetitive | In which country is the city of Namangan? | Obscure Uzbek city; kept Tashkent |
| 6805 | 2 | repetitive | In which country is the city of Łódź? | Obscure Polish city; kept Warsaw |
| 6807 | 2 | repetitive | In which country is the city of Belo Horizonte? | Fourth Brazilian city; kept São Paulo, Recife |
| 6810 | 2 | repetitive | In which country is the city of Edmonton? | Second western Canadian city; kept 6782 Calgary |
| 6812 | 2 | silly | In which country is the city of Bursa? | Bursa is in Turkey; trivial for Turkish players |
| 6817 | 2 | silly | In which country is the city of Antalya? | Antalya is in Turkey; trivial for Turkish players |
| 6820 | 2 | repetitive | In which country is the city of Recife? | Fourth Brazilian city; family thinned |
| 6822 | 2 | silly | In which country is the city of Adana? | Adana is in Turkey; trivial for Turkish players |
| 6823 | 3 | repetitive | In which country is the city of Cabinda? | Third Angolan city; kept Luanda |
| 6829 | 3 | repetitive | In which country is the city of Benguela? | Third Angolan city; kept Luanda |
| 6837 | 3 | repetitive | In which country is the city of Ibagué? | Fourth Colombian city; kept Medellín, Cali |
| 6841 | 1 | repetitive | In which country is the city of Krasnodar? | Fourth Russian city; kept St Petersburg, Vladivostok |
| 6854 | 3 | repetitive | In which country is the city of Valledupar? | Fourth Colombian city; kept Medellín, Cali |
| 6862 | 2 | repetitive | In which country is the city of Herat? | Third Afghan city; kept Kabul, Kandahar |
| 6870 | 2 | repetitive | In which country is the city of Karaganda? | Third Kazakh city; kept Almaty |
| 6874 | 2 | repetitive | In which country is the city of Faisalabad? | Fourth Pakistani city; kept Karachi, Lahore, Peshawar |
| 6878 | 2 | repetitive | In which country is the city of Goiânia? | Fourth Brazilian city; family thinned |
| 6884 | 2 | repetitive | In which country is the city of Chiba? | Fourth Japanese city; kept Tokyo, Osaka |
| 6891 | 1 | repetitive | In which country is the city of Cologne? | Fourth German city; kept Berlin, Munich, Hamburg |
| 6913 | 1 | repetitive | In which country is the city of Asmara? | African capitals family too large; thinned |
| 6914 | 1 | repetitive | In which country is the city of N'Djamena? | African capitals family too large; thinned |
| 6918 | 1 | repetitive | In which country is the city of Lomé? | African capitals family too large; thinned |
| 6919 | 1 | repetitive | In which country is the city of Birmingham? | Fourth UK city; kept London, Liverpool, Glasgow |
| 6920 | 1 | repetitive | In which country is the city of Niamey? | African capitals family too large; thinned |
| 6921 | 1 | repetitive | In which country is the city of Conakry? | African capitals family too large; thinned |
| 6924 | 1 | duplicate | In which country is the city of Vladivostok? | Given away by 6497 (Trans-Siberian to Vladivostok) |
| 6927 | 1 | repetitive | In which country is the city of Bangui? | African capitals family too large; thinned |
| 6931 | 1 | repetitive | In which country is the city of Nouakchott? | African capitals family too large; thinned |

### world

| id | lvl | reason | question (EN, else TR) | note |
|---|---|---|---|---|
| 4323 | 1 | duplicate | The horon is a folk dance of which Turkish region? | Horon region; keeps 3360 |
| 4332 | 2 | duplicate | The Crown Jewels of the United Kingdom are kept in… | Crown Jewels location; keeps 2774 |
| 4343 | 2 | duplicate | The waltz became famous in the ballrooms of which city? | Waltz city; keeps 3393 |
| 4389 | 3 | duplicate | Kathakali, a dance drama with painted faces, comes from which country? | Kathakali origin; keeps 3439 |
| 4424 | 1 | silly | April Fools' Day falls on which day of April? | April Fools' Day date is given away by the wording |
| 4443 | 2 | duplicate | Which is older: the Parthenon or the Colosseum? | Parthenon vs Colosseum; keeps 2868 |
| 4467 | 3 | duplicate | In which year did the Brooklyn Bridge open? | Brooklyn Bridge year; keeps 2893 |
| 4474 | 3 | duplicate | In which year did the first bridge across the Bosphorus open? | Bosphorus Bridge year; keeps 2898 |
| 5651 | 2 | duplicate | When it was built, the Eiffel Tower was meant to stand for about how long? | Eiffel Tower planned lifespan; keeps 5495 |
| 5989 | 2 | repetitive | How many stars are on the flag of New Zealand? | Flag star-count family too big; NZ near-duplicates Australia |
| 5993 | 3 | unknowable | How many floors does the Burj Khalifa have above ground? | Exact Burj Khalifa floor count; Burj theme repeats |
| 6933 | 1 | duplicate | What is the currency of Turkey? | Same currency fact as 4289; keep 4289 |
| 6935 | 3 | silly | What is the currency of Rwanda? | Answer repeats the country name; distractors don't, so it's a giveaway |
| 6936 | 1 | duplicate | What is the currency of the United States? | Same currency fact as 1376; keep 1376 |
| 6937 | 2 | silly | What is the currency of the Democratic Republic of the Congo? | Answer repeats the country name; distractors don't, so it's a giveaway |
| 6938 | 3 | silly | What is the currency of Costa Rica? | Answer repeats the country name; distractors don't, so it's a giveaway |
| 6941 | 3 | silly | What is the currency of Guinea? | Answer repeats the country name; distractors don't, so it's a giveaway |
| 6944 | 3 | silly | What is the currency of Honduras? | Answer repeats the country name; distractors don't, so it's a giveaway |
| 6951 | 3 | silly | What is the currency of Malawi? | Answer repeats the country name; distractors don't, so it's a giveaway |
| 6955 | 1 | duplicate | What is the currency of Egypt? | Same currency fact as 4294; keep 4294 |
| 6956 | 2 | duplicate | What is the currency of Ghana? | Same currency fact as 4298; keep 4298 |
| 6957 | 1 | duplicate | What is the currency of Brazil? | Same currency fact as 1351; keep 1351 |
| 6959 | 3 | silly | What is the currency of Cape Verde? | Answer repeats the country name; distractors don't, so it's a giveaway |
| 6962 | 3 | silly | What is the currency of Liberia? | Answer repeats the country name; distractors don't, so it's a giveaway |
| 6971 | 3 | silly | What is the currency of Suriname? | Answer repeats the country name; distractors don't, so it's a giveaway |
| 6973 | 2 | duplicate | What is the currency of the United Arab Emirates? | Same currency fact as 4292; keep 4292 |
| 6974 | 3 | silly | What is the currency of Guyana? | Answer repeats the country name; distractors don't, so it's a giveaway |
| 6975 | 1 | duplicate | What is the currency of Sweden? | Same currency fact as 4290; keep 4290 |
| 6978 | 1 | duplicate | What is the currency of Vietnam? | Same currency fact as 1356; keep 1356 |
| 6980 | 3 | silly | What is the currency of the Comoros? | Answer repeats the country name; distractors don't, so it's a giveaway |
| 6982 | 2 | silly | What is the currency of Namibia? | Answer repeats the country name; distractors don't, so it's a giveaway |
| 6985 | 2 | duplicate | What is the currency of Ecuador? | Same currency fact as 4303; keep 4303 |
| 6986 | 3 | silly | What is the currency of South Sudan? | Answer repeats the country name; distractors don't, so it's a giveaway |
| 6989 | 3 | silly | What is the currency of Belize? | Answer repeats the country name; distractors don't, so it's a giveaway |
| 7039 | 3 | unknowable | About how many million people lived in Gabon in 2023? | Small-country population to decimals; nobody could know |
| 7042 | 3 | unknowable | About how many million people lived in the Gambia in 2021? | Small-country population to decimals; nobody could know |
| 7045 | 3 | unknowable | About how many million people lived in Liberia in 2021? | Small-country population to decimals; nobody could know |
| 7048 | 3 | unknowable | About how many million people lived in Malawi in 2018? | Small-country population to decimals; nobody could know |
| 7050 | 2 | repetitive | About how many million people lived in Mauritania in 2022? | Thinning huge 'how many million people' family; obscure member |
| 7054 | 3 | unknowable | About how many million people lived in Eswatini in 2023? | Small-country population to decimals; nobody could know |
| 7057 | 3 | unknowable | About how many million people lived in Timor-Leste in 2024? | Small-country population to decimals; nobody could know |
| 7060 | 3 | unknowable | About how many million people lived in Papua New Guinea in 2020? | Small-country population to decimals; nobody could know |
| 7061 | 1 | repetitive | About how many million people lived in Belarus in 2024? | Thinning huge 'how many million people' family; obscure member |
| 7063 | 3 | unknowable | About how many million people lived in Jamaica in 2019? | Small-country population to decimals; nobody could know |
| 7064 | 1 | repetitive | About how many million people lived in Estonia in 2024? | Thinning huge 'how many million people' family; obscure member |
| 7065 | 2 | repetitive | About how many million people lived in Latvia in 2024? | Thinning huge 'how many million people' family; obscure member |
| 7066 | 3 | unknowable | About how many million people lived in Guatemala in 2018? | Small-country population to decimals; nobody could know |
| 7068 | 2 | repetitive | About how many million people lived in Slovenia in 2022? | Thinning huge 'how many million people' family; obscure member |
| 7069 | 3 | unknowable | About how many million people lived in Honduras in 2021? | Small-country population to decimals; nobody could know |
| 7071 | 2 | repetitive | About how many million people lived in North Macedonia in 2021? | Thinning huge 'how many million people' family; obscure member |
| 7075 | 3 | unknowable | About how many million people lived in El Salvador in 2024? | Small-country population to decimals; nobody could know |
| 7078 | 3 | unknowable | About how many million people lived in Costa Rica in 2024? | Small-country population to decimals; nobody could know |
| 7081 | 3 | unknowable | About how many million people lived in Nicaragua in 2024? | Small-country population to decimals; nobody could know |
| 7082 | 2 | repetitive | About how many million people lived in Bahrain in 2023? | Thinning huge 'how many million people' family; obscure member |
| 7083 | 3 | unknowable | About how many million people lived in Oman in 2018? | Small-country population to decimals; nobody could know |
| 7084 | 1 | repetitive | About how many million people lived in Croatia in 2021? | Thinning huge 'how many million people' family; obscure member |
| 7087 | 3 | unknowable | About how many million people lived in the Central African Republic in 2023? | Small-country population to decimals; nobody could know |
| 7095 | 3 | unknowable | About how many million people lived in the Republic of the Congo in 2024? | Small-country population to decimals; nobody could know |
| 7098 | 3 | unknowable | About how many million people lived in Djibouti in 2023? | Small-country population to decimals; nobody could know |
| 7101 | 3 | unknowable | About how many million people lived in Equatorial Guinea in 2023? | Small-country population to decimals; nobody could know |
| 7109 | 2 | repetitive | About how many million people lived in Kyrgyzstan in 2021? | Thinning huge 'how many million people' family; obscure member |
| 7117 | 1 | repetitive | About how many million people lived in Lithuania in 2023? | Thinning huge 'how many million people' family; obscure member |
| 7140 | 2 | repetitive | About how many million people lived in Botswana in 2023? | Thinning huge 'how many million people' family; obscure member |
| 7146 | 2 | repetitive | About how many million people lived in Eritrea in 2019? | Thinning huge 'how many million people' family; obscure member |
