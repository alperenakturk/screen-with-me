// QZ10 (owner, 28 Nov 2026): Five Frames answers that are real words but not everyday ones (obscure, archaic, formal,
// jargon, slang, odd forms). From `COMMON_FROM_DAY` on, Easy and Medium (the default, and the daily word) never give
// them; Hard and Mixed still do, and they stay allowed guesses. Picked by reading every band 1 and 2 answer (review:
// docs/internal/design/games/five-frames-word-trim.md "QZ10"). Frozen like `retired.ts`: a change moves every day
// from `COMMON_FROM_DAY` on.

export const COMMON_FROM_DAY = 30;

/** Per language, words split by spaces. */
export const UNCOMMON: Readonly<Record<'en' | 'tr', string>> = {
  en:
    'abide abode adept adorn afoot alloy aloft aloof amiss ample angst anime annex anvil aorta arbor array atone ' +
    'avail avert banal bayou bebop beech belch berth bilge blare blimp bogus bonny borne bravo brawn brood brook ' +
    'brunt bugle cache caper caste chasm chump churn cinch clack clang clank clasp clink clout clump clunk conga ' +
    'corps coupe coven covet creed crock crypt cushy cynic dandy defer derby deter deuce dicey dingo doggy dogma ' +
    'dorky douse dowry drake drier druid dunce eater edict elope elude emcee envoy erect ether ethic evade exert ' +
    'farce femur feral filly flank flint flora fluke flunk focal forte foyer franc friar frisk frock futon gable ' +
    'gamma gauze gavel ghoul giddy gizmo gland gloat gnome gorge gouge gourd graft grail grate gruel gruff gully ' +
    'gusto gutsy hardy heath heave hefty helix hence henna heron hitch hoard hoist hooky hubby hutch hydra imply ' +
    'inept jaded jazzy jerky jetty jiffy kiddo klutz knack knave kooky lapse larva lasso latex leech legit lemur ' +
    'libel limbo liner lingo livid lofty loopy lotto lowly lucid lurch macho mambo manga mangy manic manor mason ' +
    'maxim midst mince miser modem mogul motif mover mower musty nexus nifty oldie omega onset optic oxide pager ' +
    'parry pasty penal peril perky pesky pious pixie plait pluck plumb poach poise polka pooch posse prism privy ' +
    'promo prone prose prowl proxy prude purge putty quail quark quart query raspy ratty regal renal repel rerun ' +
    'resin revel revue rigor roost rotor rouge rouse rowdy rumba rummy rupee sable salve sappy saucy saver scamp ' +
    'scoff scoot scorn scour scram seedy sever shale shard shrew sidle sleet slink smelt smite smith snare snipe ' +
    'snuff sonar sonic spasm spawn speck spook spout spurt steed stein stint stoke stoop stout suave sully surly ' +
    'swill swish tabby taffy taker talon tardy tarot teeny tibia tinny titan totem tract tramp tripe tubby tunic ' +
    'tweed twine ultra uncut undue valor vigil vigor viola vista vixen vouch waive waver whack wharf whiff whoop ' +
    'wield winch woozy wreak yearn zilch',
  tr:
    'ahali ahenk aktar aleni amade ambar amber amele aslen aygır ayrık azami aşina banjo basma basım batıl bizon ' +
    'bohem bucak bulgu burma büküm cenin cihan cirit dekan demeç denek denli deyiş deşik dikme dinar diyar dizin ' +
    'dolgu doğma duyum dökme ebedi ekler emsal engin enzim erzak etken evvel fahri fatih fedai ferdi fesat fiili ' +
    'fikri fitil flora frank gafil galon gayrı gazap gedik gereç getto geyşa gülle gıcır gıpta hacet haciz haraç ' +
    'havai havan haşin helak heyet hissi hoppa humma humor humus husus hüner idrak ihsan ikmal iksir ileti ilmek ' +
    'imece incik infaz irfan ithaf itham işlev kabil kadim kahya kaide kalas kamil karış kasti kasıt kaval kelam ' +
    'kemal kerim kinci koğuş kroşe kulaç kumru köhne külçe kıdem kırma kırım kışın lakin latif lehçe levha levye ' +
    'lisan lonca lüfer lütuf lüzum mahal mahir majör malik malum mason matem mazur medet melon metan mevki moloz ' +
    'murat muska muson mösyö nahoş nakış nazır nebze nezih nikel nutuk nüfuz oksit oğlak peder plato polka pürüz ' +
    'ramak resif revir ringa rosto rumba saban sahra salgı salim sanrı sargı sedir sicil sicim sikke simya sinüs ' +
    'sitem sonar sonda sufle sunak sülün süngü sürme sıhhi sırık tabip tabir tabur tadım talan talim tavus tayfa ' +
    'tefek tekel tekil tekin telef temin tesir titan tomar topak topuz totem tufan tugay tunik tutam tuval tuzla ' +
    'tümen tütsü umumi unsur uğrak varis vizon volta yahni yahut yalın yaman yaver yazın yeşim yitik yumru zihni ' +
    'çalım çanak çekiş çoluk çomak çorak çömez çıkma çığır ötürü ünlem üzere üzeri ıslah şaman şayan şayet şebek',
};
