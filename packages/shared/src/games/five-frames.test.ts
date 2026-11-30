import { describe, expect, it } from 'vitest';
import {
  ALPHABET, FRAMES_VERSION, MAX_TRIES,
  CATEGORY_IDS, answerFor, categoryAnswer, dayNumber, decodeCategories, freshFrames, isCategory, todayIn, liveStreak, guess, loadFrames, normalize, record, saveFrames, score, seeded, shareLine,
  solved, today, trayMarks, upper, wellFormed, type DayGame, levelWords, levelAnswer, DEFAULT_LEVEL, LEVELS, isLevel,
} from './five-frames.ts';

const allowAll = { allowed: () => true };
const allowNone = { allowed: () => false };

describe('Five Frames marks', () => {
  it('right place, in the word, not in the word', () => {
    expect(score('crane', 'crane')).toEqual(['hit', 'hit', 'hit', 'hit', 'hit']);
    expect(score('nacre', 'crane')).toEqual(['near', 'near', 'near', 'near', 'hit']);
    expect(score('fight', 'crane')).toEqual(['miss', 'miss', 'miss', 'miss', 'miss']);
  });

  it('repeated letters count only as often as the answer has them', () => {
    // One "e" in the answer: the right-place one wins, the other is not in the word.
    expect(score('geese', 'those')).toEqual(['miss', 'miss', 'miss', 'hit', 'hit']);
    expect(score('eerie', 'crane')).toEqual(['miss', 'miss', 'near', 'miss', 'hit']);
    // Two "l" in the answer, three in the guess: both right places take them, the first "l" gets nothing.
    expect(score('lolly', 'hello')).toEqual(['miss', 'near', 'hit', 'hit', 'miss']);
    // Two "l" in the answer, none in place: two "in the word" marks, and only two.
    expect(score('llama', 'hello')).toEqual(['near', 'near', 'miss', 'miss', 'miss']);
    // A right place later in the word takes the letter before an earlier "in the word".
    expect(score('apple', 'plate')).toEqual(['near', 'near', 'miss', 'near', 'hit']);
    expect(score('speed', 'abide')).toEqual(['miss', 'miss', 'near', 'miss', 'near']);
  });

  it('Turkish: İ/i and I/ı are different letters, lower case the Turkish way', () => {
    expect(normalize('IŞIK', 'tr')).toBe('ışık');
    expect(normalize('İNCİR', 'tr')).toBe('incir');
    expect(normalize('İncir', 'en')).not.toBe('incir');
    expect(upper('i', 'tr')).toBe('İ');
    expect(upper('ı', 'tr')).toBe('I');
    expect(score('ılgın', 'ilgin')).toEqual(['miss', 'hit', 'hit', 'miss', 'hit']);
    expect(score('kağıt', 'kâğıt'.normalize('NFC').replace('â', 'a'))).toEqual(['hit', 'hit', 'hit', 'hit', 'hit']);
    expect(wellFormed('çiçek', 'tr')).toBe(true);
    expect(wellFormed('çiçek', 'en')).toBe(false);
    expect(wellFormed('ışık', 'tr')).toBe(false);
    // Decomposed input (c + combining cedilla) composes into one letter.
    expect(wellFormed(normalize('çiçek', 'tr'), 'tr')).toBe(true);
  });

  it('the letter tray keeps each letter’s best mark', () => {
    const tray = trayMarks(['nacre', 'crane'], 'crane');
    expect(tray.get('n')).toBe('hit');
    expect(tray.get('e')).toBe('hit');
    expect(trayMarks(['fight'], 'crane').get('f')).toBe('miss');
  });

  it('alphabets: English 26 letters, Turkish 29, no duplicates', () => {
    expect(ALPHABET.en).toHaveLength(26);
    expect(ALPHABET.tr).toHaveLength(29);
    expect(new Set(ALPHABET.tr).size).toBe(29);
    expect(ALPHABET.tr).not.toContain('q');
  });
});

describe('Five Frames days', () => {
  it('day 1 is 1 Nov 2026 in the player’s own calendar', () => {
    expect(dayNumber(new Date(2026, 10, 1, 0, 1))).toBe(1);
    expect(dayNumber(new Date(2026, 10, 1, 23, 59))).toBe(1);
    expect(dayNumber(new Date(2026, 10, 3, 12))).toBe(3);
    expect(dayNumber(new Date(2027, 0, 1))).toBe(62);
    // Across a daylight-saving change the count still moves one a day.
    expect(dayNumber(new Date(2027, 2, 29)) - dayNumber(new Date(2027, 2, 27))).toBe(2);
  });

  it('the seeded random gives the same numbers everywhere', () => {
    const a = seeded(42);
    const b = seeded(42);
    const first = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(first);
    expect(first.every((x) => x >= 0 && x < 1)).toBe(true);
  });

  it('every word comes once per round, rounds differ, languages differ', () => {
    const words = Array.from({ length: 50 }, (_, i) => `w${String(i).padStart(3, '0')}`);
    const round1 = Array.from({ length: 50 }, (_, d) => answerFor(d + 1, words, 'en'));
    const round2 = Array.from({ length: 50 }, (_, d) => answerFor(d + 51, words, 'en'));
    expect(new Set(round1).size).toBe(50);
    expect(new Set(round2).size).toBe(50);
    expect(round2).not.toEqual(round1);
    expect(answerFor(7, words, 'en')).toBe(answerFor(7, words, 'en'));
    expect(Array.from({ length: 10 }, (_, d) => answerFor(d + 1, words, 'tr'))).not.toEqual(round1.slice(0, 10));
    expect(answerFor(-5, words, 'en')).toBe(answerFor(1, words, 'en'));
    expect(() => answerFor(1, [], 'en')).toThrow();
  });
});

describe('Five Frames streak shown (BH2)', () => {
  it('holds through today and yesterday, breaks after a missed day', () => {
    const stats = { streak: 3, last: 5 };
    expect(liveStreak(stats, 5)).toBe(3);
    expect(liveStreak(stats, 6)).toBe(3);
    expect(liveStreak(stats, 7)).toBe(0);
  });
});

describe('Five Frames play', () => {
  it('checks guesses: length, letters, repeats, known words; the answer is always allowed', () => {
    const game: DayGame = { day: 3, guesses: [] };
    expect(guess(game, 'cran', 'crane', 'en', allowAll)).toBe('short');
    expect(guess(game, 'cr4ne', 'crane', 'en', allowAll)).toBe('letters');
    expect(guess(game, 'zzzzz', 'crane', 'en', allowNone)).toBe('unknown');
    expect(guess(game, ' Nacre ', 'crane', 'en', allowAll)).toBeNull();
    expect(guess(game, 'NACRE', 'crane', 'en', allowAll)).toBe('repeat');
    expect(guess(game, 'CRANE', 'crane', 'en', allowNone)).toBeNull();
    expect(solved(game, 'crane')).toBe(true);
    expect(guess(game, 'fight', 'crane', 'en', allowAll)).toBe('done');
    expect(game.guesses).toEqual(['nacre', 'crane']);
  });

  it('seven tries, then the day is over', () => {
    const game: DayGame = { day: 1, guesses: [] };
    const tries = ['aaaaa', 'bbbbb', 'ccccc', 'ddddd', 'eeeee', 'fffff', 'ggggg'];
    for (const t of tries) expect(guess(game, t, 'crane', 'en', allowAll)).toBeNull();
    expect(game.guesses).toHaveLength(MAX_TRIES);
    expect(guess(game, 'hhhhh', 'crane', 'en', allowAll)).toBe('done');
  });

  it('a Turkish guess typed with capital İ / I matches', () => {
    const game: DayGame = { day: 1, guesses: [] };
    expect(guess(game, 'İNCİR', 'incir', 'tr', allowNone)).toBeNull();
    expect(solved(game, 'incir')).toBe(true);
  });

  it('the share line tells the day and tries, never the word', () => {
    expect(shareLine('Five Frames', { day: 12, guesses: ['nacre', 'fight', 'trace', 'crane'] }, 'crane')).toBe('🍿 Five Frames #12 · 4/7');
    const lost = { day: 13, guesses: Array.from({ length: 7 }, () => 'fight') };
    expect(shareLine('Beş Kare', lost, 'crane')).toBe('🍿 Beş Kare #13 · X/7');
    expect(shareLine('Five Frames', lost, 'crane')).not.toMatch(/crane|fight/i);
  });
});

describe('Five Frames stats and save', () => {
  it('counts a finished day once; a streak needs the day before', () => {
    const save = freshFrames();
    const win = (day: number, n: number): DayGame => ({ day, guesses: [...Array.from({ length: n - 1 }, (_, i) => `aaaa${'bcdefg'[i]}`), 'crane'] });
    expect(record(save, 'en', { day: 1, guesses: ['nacre'] }, 'crane')).toBe(false); // not finished
    expect(record(save, 'en', win(1, 3), 'crane')).toBe(true);
    expect(record(save, 'en', win(1, 3), 'crane')).toBe(false);
    record(save, 'en', win(2, 1), 'crane');
    expect(save.stats.en).toMatchObject({ played: 2, won: 2, streak: 2, best: 2, last: 2 });
    expect(save.stats.en.tries.slice(0, 3)).toEqual([1, 0, 1]);
    record(save, 'en', win(4, 2), 'crane'); // day 3 skipped
    expect(save.stats.en.streak).toBe(1);
    record(save, 'en', { day: 5, guesses: Array.from({ length: 7 }, () => 'fight') }, 'crane');
    expect(save.stats.en).toMatchObject({ played: 4, won: 3, streak: 0, best: 2 });
    expect(save.stats.tr.played).toBe(0);
  });

  it('today’s game is kept for the day, a new day starts empty', () => {
    const save = freshFrames();
    const game = today(save, 'tr', 9);
    game.guesses.push('incir');
    expect(today(save, 'tr', 9).guesses).toEqual(['incir']);
    expect(today(save, 'tr', 10).guesses).toEqual([]);
    expect(today(save, 'en', 10).day).toBe(10);
  });

  it('round-trips as one versioned JSON and cleans what is wrong', () => {
    const save = freshFrames();
    today(save, 'en', 3).guesses.push('nacre');
    record(save, 'tr', { day: 2, guesses: ['incir'] }, 'incir');
    const text = saveFrames(save);
    expect(JSON.parse(text).v).toBe(FRAMES_VERSION);
    expect(loadFrames(text)).toEqual(save);
    for (const raw of [null, '', '{', 3, { v: 9 }]) expect(loadFrames(raw)).toEqual(freshFrames());
    const cleaned = loadFrames({
      v: FRAMES_VERSION,
      games: { en: { day: 4, guesses: ['CRANE', 'cr4ne', 7, 'toolong', 'nacre'] }, tr: { day: 'x', guesses: ['IŞILT'] }, de: { day: 1, guesses: [] } },
      stats: { en: { played: 3, won: 9, streak: 2, best: 1, last: 4, tries: [1, 'x', -2] } },
    });
    expect(cleaned.games.en).toEqual({ day: 4, guesses: ['crane', 'nacre'] });
    expect(cleaned.games.tr).toEqual({ day: 0, guesses: ['ışılt'] });
    expect('de' in cleaned.games).toBe(false);
    expect(cleaned.stats.en).toMatchObject({ played: 3, won: 3, streak: 2, best: 2, last: 4 });
    expect(cleaned.stats.en.tries).toEqual([1, 0, 0, 0, 0, 0, 0]);
  });
});

// FW1: a daily word per category, the category in the share line, its own save per language and category.
describe('categories', () => {
  const words = ['spain', 'italy', 'japan', 'china', 'india', 'egypt', 'chile', 'nepal'];

  it('every category answer comes from its list, the same for everyone, and categories do not walk in step', () => {
    for (let day = 1; day <= 30; day++) {
      expect(words).toContain(categoryAnswer(day, words, 'en', 'countries'));
      expect(categoryAnswer(day, words, 'en', 'countries')).toBe(categoryAnswer(day, [...words], 'en', 'countries'));
    }
    const a = Array.from({ length: 8 }, (_, i) => categoryAnswer(i + 1, words, 'en', 'countries')).join();
    const b = Array.from({ length: 8 }, (_, i) => categoryAnswer(i + 1, words, 'en', 'cities')).join();
    expect(a).not.toBe(b);
    // One round uses every word once.
    expect(new Set(Array.from({ length: 8 }, (_, i) => categoryAnswer(i + 1, words, 'en', 'countries'))).size).toBe(8);
  });

  it('decodes packed lists, a missing one as empty', () => {
    const cats = decodeCategories({ countries: 'spainitaly', cities: 'ürdünmısır' });
    expect(cats.countries).toEqual(['spain', 'italy']);
    expect(cats.cities).toEqual(['ürdün', 'mısır']);
    expect(cats.food).toEqual([]);
    expect(CATEGORY_IDS.every((c) => isCategory(c))).toBe(true);
    expect(isCategory('daily')).toBe(false);
  });

  it('keeps a game per language and category, separate from the daily word, and saves it', () => {
    const save = freshFrames();
    todayIn(save, 'en', 'countries', 5).guesses.push('spain');
    today(save, 'en', 5).guesses.push('house');
    expect(todayIn(save, 'en', 'countries', 5).guesses).toEqual(['spain']);
    expect(todayIn(save, 'tr', 'countries', 5).guesses).toEqual([]);
    expect(todayIn(save, 'en', 'cities', 5).guesses).toEqual([]);
    // A new day starts the category fresh.
    expect(todayIn(save, 'en', 'countries', 6).guesses).toEqual([]);
    todayIn(save, 'en', 'countries', 6).guesses.push('italy');
    const back = loadFrames(saveFrames(save));
    expect(back.cats['en:countries']).toEqual({ day: 6, guesses: ['italy'] });
    expect(back.games.en).toEqual({ day: 5, guesses: ['house'] });
    // Unknown keys and junk are dropped.
    const junk = loadFrames({ ...JSON.parse(saveFrames(save)), cats: { ...save.cats, 'en:planets': { day: 1, guesses: ['venus'] }, 'en:food': 3 } });
    expect(Object.keys(junk.cats).sort()).toEqual(['en:cities', 'en:countries', 'tr:countries']);
  });

  it('a save without categories still loads', () => {
    const old = JSON.parse(saveFrames(freshFrames()));
    delete old.cats;
    expect(loadFrames(old).cats).toEqual({});
  });

  it('the share line names the category, never the word', () => {
    const game = { day: 12, guesses: ['italy', 'spain'] };
    expect(shareLine('Five Frames', game, 'spain', '🌍 Countries')).toBe('🍿 Five Frames #12 · 🌍 Countries · 2/7');
    expect(shareLine('Five Frames', game, 'spain')).toBe('🍿 Five Frames #12 · 2/7');
  });
});


describe('Five Frames levels (FW2)', () => {
  const words = ['apple', 'bread', 'cider', 'dough', 'egret', 'fjord'];
  const bands = '112233';
  it('Easy plays common words, Medium common and known, Hard known and rare, Mixed all', () => {
    expect(levelWords(words, bands, 'easy')).toEqual(['apple', 'bread']);
    expect(levelWords(words, bands, 'medium')).toEqual(['apple', 'bread', 'cider', 'dough']);
    expect(levelWords(words, bands, 'hard')).toEqual(['cider', 'dough', 'egret', 'fjord']);
    expect(levelWords(words, bands, 'mixed')).toEqual(words);
    // No bands (or the wrong length): every word, never an empty list.
    expect(levelWords(words, undefined, 'easy')).toEqual(words);
    expect(levelWords(words, '12', 'easy')).toEqual(words);
    expect(levelWords(words, '333333', 'easy')).toEqual(words);
  });
  it('each level has its own word of the day, the same for everyone', () => {
    for (let day = 1; day < 40; day++) {
      expect(['apple', 'bread']).toContain(levelAnswer(day, words, bands, 'en', 'easy'));
      expect(['cider', 'dough', 'egret', 'fjord']).toContain(levelAnswer(day, words, bands, 'en', 'hard'));
      expect(levelAnswer(day, words, bands, 'en', 'hard')).toBe(levelAnswer(day, words, bands, 'en', 'hard'));
    }
    expect(DEFAULT_LEVEL).toBe('medium');
    expect(LEVELS.every(isLevel)).toBe(true);
    expect(isLevel('expert')).toBe(false);
  });
  it('a category plays its level too', () => {
    for (let day = 1; day < 20; day++) expect(['apple', 'bread']).toContain(categoryAnswer(day, words, 'en', 'food', 'easy', bands));
  });
  it('keeps a game per level and the level picked across a reload; Medium is the save from before levels', () => {
    const save = freshFrames();
    today(save, 'en', 5).guesses.push('apple');
    today(save, 'en', 5, 'hard').guesses.push('egret');
    todayIn(save, 'tr', 'food', 5, 'easy').guesses.push('elmas');
    save.level = 'hard';
    const back = loadFrames(saveFrames(save));
    expect(back.level).toBe('hard');
    expect(today(back, 'en', 5).guesses).toEqual(['apple']);
    expect(today(back, 'en', 5, 'hard').guesses).toEqual(['egret']);
    expect(todayIn(back, 'tr', 'food', 5, 'easy').guesses).toEqual(['elmas']);
    const junk = loadFrames(JSON.stringify({ ...JSON.parse(saveFrames(save)), level: 'expert', lv: { 'xx:easy': { day: 5, guesses: [] }, 'en:nope': { day: 5, guesses: [] }, 'en:moon:hard': { day: 5, guesses: [] } } }));
    expect(junk.level).toBeUndefined();
    expect(junk.lv).toBeUndefined();
  });
});

describe('Five Frames answer trim (GC1)', async () => {
  // FNV-1a over the words: a short fingerprint of every answer, the same on every machine.
  const hash = (text: string) => {
    let h = 0x811c9dc5;
    for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0)!, 0x01000193) >>> 0;
    return h.toString(16);
  };
  const { decodeWords, retiredWords } = await import('./five-frames.ts');
  const { RETIRED_FROM_DAY } = await import('./words/retired.ts');
  const lists = {
    en: await import('./words/en.ts'),
    tr: await import('./words/tr.ts'),
  };
  const days = (lang: 'en' | 'tr', from: number, to: number) => {
    const m = lists[lang];
    const { answers } = decodeWords(m.WORDS, m.ANSWERS);
    const cats = decodeCategories(m.CATEGORIES);
    const out: string[] = [];
    for (let d = from; d < to; d++) {
      for (const lv of LEVELS) out.push(levelAnswer(d, answers, m.BANDS, lang, lv));
      for (const c of CATEGORY_IDS) for (const lv of LEVELS) out.push(categoryAnswer(d, cats[c], lang, c, lv, (m.CATEGORY_BANDS as Record<string, string>)[c]));
    }
    return { out };
  };

  it('never changes a day before the trim: days 1–24 give the words they gave before it', () => {
    expect(RETIRED_FROM_DAY).toBe(25);
    // The fingerprint of every level's and category's answers for days 1–24, taken before the trim.
    const before = { en: 'fef59189', tr: '7873b1bb' };
    for (const lang of ['en', 'tr'] as const) expect(hash(days(lang, 1, RETIRED_FROM_DAY).out.join(' ')), lang).toBe(before[lang]);
  });

  it('from the trim on, a retired word is never the answer, yet stays an allowed guess', () => {
    for (const lang of ['en', 'tr'] as const) {
      expect(retiredWords(lang, 'daily').size).toBeGreaterThan(0);
      const m = lists[lang];
      const { allowed, answers } = decodeWords(m.WORDS, m.ANSWERS);
      const cats = decodeCategories(m.CATEGORIES);
      for (const w of retiredWords(lang, 'daily')) expect(answers.includes(w) && allowed.has(w), `${lang} ${w}`).toBe(true);
      for (const c of CATEGORY_IDS) {
        for (const w of retiredWords(lang, c)) expect(cats[c].includes(w), `${lang} ${c} ${w}`).toBe(true);
        // A category keeps enough words for three weeks without a repeat.
        expect(cats[c].filter((w) => !retiredWords(lang, c).has(w)).length, `${lang} ${c}`).toBeGreaterThanOrEqual(21);
      }
      // Each list's own retired words never come (a word retired from the daily list may still be a country's name).
      for (let d = RETIRED_FROM_DAY; d < RETIRED_FROM_DAY + 400; d++) {
        for (const lv of LEVELS) expect(retiredWords(lang, 'daily').has(levelAnswer(d, answers, m.BANDS, lang, lv)), `${lang} day ${d} ${lv}`).toBe(false);
        for (const c of CATEGORY_IDS) for (const lv of LEVELS) expect(retiredWords(lang, c).has(categoryAnswer(d, cats[c], lang, c, lv, (m.CATEGORY_BANDS as Record<string, string>)[c])), `${lang} ${c} day ${d}`).toBe(false);
      }
      // A trim, not a purge.
      expect(retiredWords(lang, 'daily').size / answers.length).toBeLessThan(0.16);
    }
  });
});

describe('Five Frames everyday words (QZ10)', async () => {
  const hash = (text: string) => {
    let h = 0x811c9dc5;
    for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0)!, 0x01000193) >>> 0;
    return h.toString(16);
  };
  const { answerFor, decodeWords, levelSalt, levelWords, playableWords, retiredWords, uncommonWords } = await import('./five-frames.ts');
  const { COMMON_FROM_DAY } = await import('./words/uncommon.ts');
  const lists = { en: await import('./words/en.ts'), tr: await import('./words/tr.ts') };

  it('never changes a day before it: days 1–29 give the words they gave before QZ10', () => {
    expect(COMMON_FROM_DAY).toBe(30);
    const before = { en: '8cecd447', tr: 'be194800' };
    for (const lang of ['en', 'tr'] as const) {
      const m = lists[lang];
      const { answers } = decodeWords(m.WORDS, m.ANSWERS);
      const cats = decodeCategories(m.CATEGORIES);
      const out: string[] = [];
      for (let d = 1; d < COMMON_FROM_DAY; d++) {
        for (const lv of LEVELS) out.push(levelAnswer(d, answers, m.BANDS, lang, lv));
        for (const c of CATEGORY_IDS) for (const lv of LEVELS) out.push(categoryAnswer(d, cats[c], lang, c, lv, (m.CATEGORY_BANDS as Record<string, string>)[c]));
      }
      expect(hash(out.join(' ')), lang).toBe(before[lang]);
    }
  });

  it('from then on, Easy and Medium (the daily word) give only everyday words; Hard and Mixed are unchanged', () => {
    for (const lang of ['en', 'tr'] as const) {
      const m = lists[lang];
      const { allowed, answers } = decodeWords(m.WORDS, m.ANSWERS);
      const uncommon = uncommonWords(lang);
      // Every uncommon word is a real answer and stays an allowed guess; Medium keeps a long round of words.
      for (const w of uncommon) expect(answers.includes(w) && allowed.has(w), `${lang} ${w}`).toBe(true);
      expect(playableWords(answers, m.BANDS, lang, 'medium').length, lang).toBeGreaterThan(1100);
      expect(playableWords(answers, m.BANDS, lang, 'easy').length, lang).toBeGreaterThan(780);
      const seen = new Set<string>();
      for (let d = COMMON_FROM_DAY; d < COMMON_FROM_DAY + 400; d++) {
        for (const lv of ['easy', 'medium'] as const) {
          const w = levelAnswer(d, answers, m.BANDS, lang, lv);
          expect(uncommon.has(w) || retiredWords(lang, 'daily').has(w), `${lang} day ${d} ${lv} ${w}`).toBe(false);
          if (lv === 'medium') seen.add(w);
        }
        for (const lv of ['hard', 'mixed'] as const)
          expect(levelAnswer(d, answers, m.BANDS, lang, lv)).toBe(answerFor(d, levelWords(answers, m.BANDS, lv), lang, levelSalt(lv), retiredWords(lang, 'daily')));
      }
      // One word a day, no repeat within the walk's round.
      expect(seen.size, lang).toBe(400);
    }
  });
});

describe("GL5: the Duel's word of the day", () => {
  it('is never a solo word of today or tomorrow (any level), is a playable word, and is the same for everyone', async () => {
    const { decodeWords, duelAnswer, playableWords, soloWordsNear } = await import('./five-frames.ts');
    for (const lang of ['en', 'tr'] as const) {
      const m = lang === 'en' ? await import('./words/en.ts') : await import('./words/tr.ts');
      const { answers } = decodeWords(m.WORDS, m.ANSWERS);
      for (let day = 30; day < 90; day++) {
        const solo = soloWordsNear(day, answers, m.BANDS, lang);
        for (const level of LEVELS) {
          const word = duelAnswer(day, answers, m.BANDS, lang, level);
          expect(solo.has(word), `${lang} ${level} day ${day}`).toBe(false);
          expect(playableWords(answers, m.BANDS, lang, level)).toContain(word);
          expect(duelAnswer(day, answers, m.BANDS, lang, level)).toBe(word);
        }
      }
    }
  });
});
