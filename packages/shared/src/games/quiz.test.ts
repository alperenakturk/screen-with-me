import { describe, expect, it } from 'vitest';
import { doubledAfter, QUIZ_DOUBLE_GRACE_MS, QUIZ_LEVELS, levelDifficulty, QUIZ_PROTOCOL_VERSION, QUIZ_QUESTIONS, SEEN_CHARS, decodeSeen, encodeSeen, fiftyFifty, parseQuizMessage, roundWinners, tournamentOrder, QUIZ_OFFER, QUIZ_FINALE_QUESTIONS, QUIZ_GUESS_POINTS, guessPoints, parseGuess, quizGuessCount, quizAnswerMs, QUIZ_ROUND_QUESTIONS } from './quiz.ts';
import { QUIZ_BANK, QUIZ_CATEGORIES, guessValue, isRetired } from './quiz-questions.ts';
import { longestQuestions, pickQuestions, quizOffer, quizPool } from './quiz-pick.ts';
import { questionShape, type QuizEntry } from './quiz-questions.ts';
import { QUIZ_BANK_7 } from './quiz-questions-7.ts';
import { QUIZ_BANK_8 } from './quiz-questions-8.ts';
import { QUIZ_TRIM } from './quiz-trim.ts';

describe('Quiz', () => {
  // GC2b (owner, 23 Nov 2026: "klasik dörtlü bağlama" read like the instrument): a Turkish term that is ambiguous or best
  // known by its English name carries the English in parentheses somewhere in its question ("Dört Taş (Connect 4)").
  // A new risky term goes into this table with the gloss it needs (null: the wording is never used).
  it('GC2b: ambiguous Turkish terms carry their English name', () => {
    const terms: [RegExp, RegExp | null][] = [
      [/dörtlü bağla/i, null],
      [/dört taş/i, /Connect 4/],
      [/yılan(lar)? (ve )?merdiven/i, /Snakes and Ladders/],
      // Clear when the question is about the web (a browser's cookie); else the English says which one is meant.
      [/çerez/i, /cookie|web|tarayıcı/i],
      [/tarayıcı/i, /browser|scanner|web|internet|sayfa/i],
      [/fidye yazılım/i, /ransomware/],
      [/derleyici/i, /compiler/],
      [/yeşil perde/i, /green screen/],
      [/yönetmen kurgusu/i, /director’s cut/],
    ];
    const bad: string[] = [];
    QUIZ_BANK.forEach((entry, id) => {
      const text = entry.tr;
      if (!text || isRetired(entry)) return;
      const all = [text.q, ...(text.o ?? []), ...(text.a ?? [])].join(' | ');
      for (const [term, gloss] of terms) if (term.test(all) && (!gloss || !gloss.test(all))) bad.push(`${id}: ${all}`);
    });
    expect(bad, bad.join('\n')).toEqual([]);
  });

  it('question bank: lots of questions, every category, four different options, no duplicates', () => {
    for (const lang of ['tr', 'en'] as const) {
      const pool = quizPool(lang);
      expect(pool.length).toBeGreaterThanOrEqual(380);
      // A question with the same right answer is asked once (QZ5: generic texts such as "Which of these came first?"
      // ask different things, told apart by their options).
      const texts = pool.map((id) => `${QUIZ_BANK[id]![lang]!.q} → ${QUIZ_BANK[id]![lang]!.o![0]}`);
      expect(new Set(texts).size).toBe(texts.length);
      for (const category of QUIZ_CATEGORIES) expect(quizPool(lang, category).length).toBeGreaterThanOrEqual(20);
    }
    for (const entry of QUIZ_BANK) {
      expect(entry.tr ?? entry.en).toBeTruthy();
      for (const text of [entry.tr, entry.en]) {
        if (!text) continue;
        expect(text.q.trim()).toBe(text.q);
        if (entry.typed) {
          expect(text.a!.length).toBeGreaterThan(0);
          expect(text.o).toBeUndefined();
          continue;
        }
        if (entry.k === 'guess') {
          expect(text.o).toBeUndefined();
          continue;
        }
        expect(new Set(text.o).size).toBe(text.o!.length);
        expect(text.o!.length).toBe(entry.tf === undefined && entry.k !== 'first' ? 4 : 2);
      }
    }
  });

  it('QZ4: every question has a level, a topic and both languages; every topic has every level', () => {
    expect(QUIZ_BANK.length).toBeGreaterThanOrEqual(5000);
    const bilingual = QUIZ_BANK.filter((e) => e.en && e.tr).length;
    expect(bilingual / QUIZ_BANK.length).toBeGreaterThan(0.97);
    for (const entry of QUIZ_BANK) {
      expect([1, 2, 3]).toContain(entry.d);
      expect(QUIZ_CATEGORIES).toContain(entry.c);
      if (entry.k === 'year') for (const o of entry.en?.o ?? []) expect(o).toMatch(/^\d{1,4}( BCE?)?$/);
    }
    // The new categories ask the four new kinds too.
    for (const kind of ['first', 'odd', 'year'] as const) expect(QUIZ_BANK.filter((e) => e.k === kind).length).toBeGreaterThan(80);
    for (const lang of ['tr', 'en'] as const)
      for (const category of QUIZ_CATEGORIES)
        for (const level of ['easy', 'medium', 'hard'] as const) expect(quizPool(lang, category, undefined, level).length, `${lang} ${category} ${level}`).toBeGreaterThanOrEqual(15);
  });

  it('QZ4: a level picks only that level (Mixed: every level, warming up) and is a valid setting', () => {
    for (const level of ['easy', 'medium', 'hard'] as const) {
      const qs = pickQuestions('en', 15, Math.random, 'mix', [], undefined, level);
      expect(qs).toHaveLength(15);
      expect(qs.every((q) => q.level === levelDifficulty(level) && QUIZ_BANK[q.id]!.d === q.level)).toBe(true);
    }
    // QZ6: Mixed still warms up (the first third no harder than the last) but never three of one level in a row.
    for (let run = 0; run < 50; run++) {
      const mixed = pickQuestions('tr', 15, Math.random, 'history').map((q) => q.level);
      const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
      expect(avg(mixed.slice(0, 5))).toBeLessThanOrEqual(avg(mixed.slice(10)));
      expect(mixed.some((l, i) => i >= 2 && l === mixed[i - 1] && l === mixed[i - 2]), mixed.join()).toBe(false);
    }
    // A level too small for the game tops up from the topic's other levels.
    const oddHard = pickQuestions('en', 15, Math.random, 'general', [], (e) => e.k === 'odd', 'hard');
    expect(oddHard).toHaveLength(15);
    for (const level of QUIZ_LEVELS) expect(parseQuizMessage(JSON.stringify({ t: 'settings', level }))).toEqual({ t: 'settings', level });
    expect(parseQuizMessage(JSON.stringify({ t: 'settings', level: 'expert' }))).toBeNull();
    expect(quizOffer('en', Math.random, 'hard')).toHaveLength(QUIZ_OFFER);
  });

  it('QZ4: a full seen bitmap of the grown bank fits in a hello', () => {
    const ids = Array.from({ length: 600 }, (_, i) => QUIZ_BANK.length - 1 - i * 3);
    const seen = encodeSeen(ids);
    expect(seen.length).toBeLessThanOrEqual(SEEN_CHARS);
    const hello = parseQuizMessage(JSON.stringify({ t: 'hello', v: QUIZ_PROTOCOL_VERSION, name: 'Alex', seen }));
    expect(hello && 'seen' in hello && decodeSeen(hello.seen!).sort((a, b) => a - b)).toEqual([...ids].sort((a, b) => a - b));
  });

  it('picked questions: different, options shuffled, the right option in the right place', () => {
    const questions = pickQuestions('tr', 15);
    expect(questions).toHaveLength(15);
    expect(new Set(questions.map((q) => q.id)).size).toBe(15);
    for (const q of questions) {
      const entry = QUIZ_BANK[q.id]!;
      expect(q.guess).toBeUndefined();
      expect(q.options[q.correct]).toBe(entry.tr!.o![0]);
      expect([...q.options].sort()).toEqual([...entry.tr!.o!].sort());
    }
    // The right option is not always in the same place.
    const spots = new Set(pickQuestions('en', 15).filter((q) => q.options.length === 4).map((q) => q.correct));
    expect(spots.size).toBeGreaterThan(1);
  });

  it('QZ7: the lab\'s longest questions: four kinds, the longest of each, the right answer last', () => {
    for (const lang of ['en', 'tr'] as const) {
      const qs = longestQuestions(lang);
      expect(qs.map((q) => (q.guess ? 'guess' : q.options.length))).toEqual([4, 4, 2, 'guess']);
      const live = QUIZ_BANK.filter((e) => e[lang] && !isRetired(e));
      const longestQ = Math.max(...live.filter((e) => guessValue(e) === null && e[lang]!.o?.length === 4).map((e) => e[lang]!.q.length));
      expect(qs[0]!.question.length).toBe(longestQ);
      for (const q of qs.filter((q) => !q.guess)) expect(q.correct).toBe(q.options.length - 1);
    }
  });

  it('topics, lengths and recently asked questions', () => {
    const space = pickQuestions('en', 5, Math.random, 'space');
    expect(space).toHaveLength(5);
    expect(space.every((q) => q.cat === 'space')).toBe(true);
    const first = pickQuestions('tr', 15);
    const second = pickQuestions('tr', 15, Math.random, 'mix', first.map((q) => q.id));
    expect(second.some((q) => first.some((f) => f.id === q.id))).toBe(false);
    // A topic smaller than what is avoided still fills the game.
    const all = quizPool('tr', 'math');
    expect(pickQuestions('tr', 10, Math.random, 'math', all)).toHaveLength(10);
  });

  it('50:50 hides two wrong options, never with fewer than four', () => {
    const [q] = pickQuestions('tr', 40).filter((x) => x.options.length === 4);
    for (let i = 0; i < 20; i++) {
      const hide = fiftyFifty(q!);
      expect(hide).toHaveLength(2);
      expect(hide).not.toContain(q!.correct);
    }
    expect(fiftyFifty({ id: 0, cat: 'general', level: 1, question: '?', options: ['Doğru', 'Yanlış'], correct: 0 })).toEqual([]);
  });

  it('message validation', () => {
    expect(parseQuizMessage(JSON.stringify({ t: 'answer', n: 3, pick: 2 }))).toEqual({ t: 'answer', n: 3, pick: 2 });
    expect(parseQuizMessage(JSON.stringify({ t: 'answer', n: 0, pick: 2 }))).toBeNull();
    expect(parseQuizMessage(JSON.stringify({ t: 'answer', n: 3, pick: 4 }))).toBeNull();
    expect(parseQuizMessage(JSON.stringify({ t: 'answer', n: 15, pick: 0 }))).toEqual({ t: 'answer', n: 15, pick: 0 });
    expect(parseQuizMessage(JSON.stringify({ t: 'joker', n: 2 }))).toEqual({ t: 'joker', n: 2 });
    // QZ5: a closest guess is a finite number (two decimals kept); text answers are gone.
    expect(parseQuizMessage(JSON.stringify({ t: 'answer', n: 5, num: 1889 }))).toEqual({ t: 'answer', n: 5, num: 1889 });
    expect(parseQuizMessage(JSON.stringify({ t: 'answer', n: 5, num: 3.14159 }))).toEqual({ t: 'answer', n: 5, num: 3.14 });
    expect(parseQuizMessage(JSON.stringify({ t: 'answer', n: 5, num: -40 }))).toEqual({ t: 'answer', n: 5, num: -40 });
    expect(parseQuizMessage(JSON.stringify({ t: 'answer', n: 5, num: '1889' }))).toBeNull();
    expect(parseQuizMessage(JSON.stringify({ t: 'answer', n: 5, num: 1e13 }))).toBeNull();
    expect(parseQuizMessage('{"t":"answer","n":5,"num":1e999}')).toBeNull();
    expect(parseQuizMessage(JSON.stringify({ t: 'answer', n: 5, text: 'Paris' }))).toBeNull();
    for (const op of ['skip', 'guess', 'finale', 'long']) expect(parseQuizMessage(JSON.stringify({ t: 'lab', op }))).toEqual({ t: 'lab', op });
    expect(parseQuizMessage(JSON.stringify({ t: 'lab', op: 'typed' }))).toBeNull();
    expect(parseQuizMessage(JSON.stringify({ t: 'settings', lang: 'en', topic: 'space', count: 5 }))).toEqual({ t: 'settings', lang: 'en', topic: 'space', count: 5 });
    expect(parseQuizMessage(JSON.stringify({ t: 'settings', topic: 'films', count: 7 }))).toBeNull();
    expect(parseQuizMessage(JSON.stringify({ t: 'hello', v: 1, name: 'Sam', lang: 'en' }))).toEqual({ t: 'hello', v: 1, name: 'Sam', lang: 'en' });
  });

});

describe('Quiz closest guesses (QZ5)', () => {
  it('no true / false and no typed words are asked any more, in any topic, level or language', () => {
    for (const lang of ['tr', 'en'] as const)
      for (const topic of ['mix', ...QUIZ_CATEGORIES] as const)
        for (const kind of ['choice', 'guess'] as const)
          for (const id of quizPool(lang, topic, undefined, 'mix', kind)) {
            const e = QUIZ_BANK[id]!;
            expect(e.tf, `${id}`).toBeUndefined();
            expect(isRetired(e)).toBe(false);
            if (kind === 'choice') expect(e[lang]!.o).toHaveLength(e.k === 'first' ? 2 : 4);
            else expect(guessValue(e)).not.toBeNull();
          }
    // Every game of every topic, level and length: four options (two on "which came first") or a closest guess.
    for (const level of QUIZ_LEVELS)
      for (const topic of ['mix', ...QUIZ_CATEGORIES] as const) {
        const qs = pickQuestions('en', 15, Math.random, topic, [], undefined, level, quizGuessCount(15));
        expect(qs).toHaveLength(15);
        for (const q of qs) expect(q.guess ? q.options.length === 0 && Number.isFinite(q.value) : q.options.length >= 2 && !['True', 'False'].includes(q.options[0]!)).toBe(true);
      }
  });

  it('every category has closest-guess questions; the fifth bank brings three new topics', () => {
    for (const lang of ['tr', 'en'] as const) {
      const guesses = quizPool(lang, 'mix', undefined, 'mix', 'guess');
      expect(guesses.length).toBeGreaterThanOrEqual(300);
      const texts = guesses.map((id) => QUIZ_BANK[id]![lang]!.q);
      expect(texts.filter((q, i) => texts.indexOf(q) !== i)).toEqual([]);
      for (const topic of QUIZ_CATEGORIES) expect(quizPool(lang, topic, undefined, 'mix', 'guess').length, `${lang} ${topic}`).toBeGreaterThanOrEqual(10);
    }
    for (const topic of ['screen', 'games', 'travel'] as const) expect(QUIZ_CATEGORIES).toContain(topic);
    // A fifth-bank guess carries its number; an old typed number counts as a guess only when both languages agree.
    expect(guessValue({ c: 'math', d: 1, k: 'guess', n: 391, en: { q: '17 × 23?' }, tr: { q: '17 × 23?' } })).toBe(391);
    expect(guessValue({ c: 'math', d: 1, typed: true, en: { q: '?', a: ['12', 'twelve'] }, tr: { q: '?', a: ['12'] } })).toBe(12);
    expect(guessValue({ c: 'math', d: 1, typed: true, en: { q: '?', a: ['Paris'] } })).toBeNull();
    expect(guessValue({ c: 'math', d: 1, typed: true, en: { q: '?', a: ['12'] }, tr: { q: '?', a: ['13'] } })).toBeNull();
  });

  it('a classic game asks 1–3 of them, spread out, the last one closing the game; 20 s each', () => {
    expect([5, 10, 15].map(quizGuessCount)).toEqual([1, 2, 3]);
    for (const [count, at] of [[5, [4]], [10, [4, 9]], [15, [4, 9, 14]]] as const) {
      const qs = pickQuestions('en', count, Math.random, 'mix', [], undefined, 'mix', quizGuessCount(count));
      expect(qs.map((q, i) => (q.guess ? i : -1)).filter((i) => i >= 0)).toEqual([...at]);
    }
    // A topic or level short of guesses still fills the game (from the topic's other levels, then from every topic).
    expect(pickQuestions('tr', 5, Math.random, 'travel', [], undefined, 'hard', 5).every((q) => q.guess)).toBe(true);
    expect(quizAnswerMs(true)).toBe(20_000);
    expect(quizAnswerMs(false)).toBe(15_000);
    expect(QUIZ_FINALE_QUESTIONS).toBe(5);
  });

  it('QZ6 closest scoring: only the closest scores; equally close ones by speed 200 / 150 / 100 / 50', () => {
    expect(QUIZ_GUESS_POINTS).toEqual([200, 150, 100, 50]);
    const pts = (r: Record<string, { points: number }>) => Object.fromEntries(Object.entries(r).map(([k, x]) => [k, x.points]));
    const places = (r: Record<string, { place: number }>) => Object.fromEntries(Object.entries(r).map(([k, x]) => [k, x.place]));
    // 2 players: one closest 200, the other 0; the same number: the faster 200, the slower 150.
    expect(guessPoints({ a: 10, b: 11 }, 10, ['b', 'a'])).toEqual({ a: { place: 1, points: 200 }, b: { place: 2, points: 0 } });
    expect(pts(guessPoints({ a: 12, b: 12 }, 10, ['b', 'a']))).toEqual({ a: 150, b: 200 });
    // 3 players: no points for second closest any more (it was 100).
    expect(pts(guessPoints({ a: 10, b: 13, c: 20 }, 11, ['c', 'b', 'a']))).toEqual({ a: 200, b: 0, c: 0 });
    // 3 players, the same distance on either side: both closest, the faster first; the third far off.
    const three = guessPoints({ a: 9, b: 11, c: 15 }, 10, ['b', 'c', 'a']);
    expect(pts(three)).toEqual({ a: 150, b: 200, c: 0 });
    expect(places(three)).toEqual({ a: 2, b: 1, c: 3 });
    // 4 players, all equally close: 200 / 150 / 100 / 50 by answer order.
    expect(pts(guessPoints({ a: 5, b: 15, c: 5, d: 15 }, 10, ['d', 'a', 'c', 'b']))).toEqual({ d: 200, a: 150, c: 100, b: 50 });
    // 4 players, one closest: 200 / 0 / 0 / 0 (it was 200 / 100 / 50 / 0).
    expect(pts(guessPoints({ a: 1890, b: 1900, c: 1850, d: 2000 }, 1889, ['d', 'c', 'b', 'a']))).toEqual({ a: 200, b: 0, c: 0, d: 0 });
    // 8 players, six tied: 200, 150, 100, 50, 50, 50 by speed; the two others 0, placed after the six.
    const eight = guessPoints({ a: 100, b: 100, c: 100, d: 100, e: 100, f: 100, g: 90, h: 300 }, 100, ['h', 'f', 'e', 'd', 'c', 'b', 'a', 'g']);
    expect(pts(eight)).toEqual({ f: 200, e: 150, d: 100, c: 50, b: 50, a: 50, g: 0, h: 0 });
    expect(places(eight)).toEqual({ f: 1, e: 2, d: 3, c: 4, b: 5, a: 6, g: 7, h: 8 });
    // 8 players, two tied for closest, the rest spread: only the two score.
    expect(pts(guessPoints({ a: 50, b: 51, c: 49, d: 60, e: 70, f: 80, g: 90, h: 0 }, 50.5, ['c', 'h', 'b', 'a', 'd', 'e', 'f', 'g']))).toEqual({ a: 150, b: 200, c: 0, d: 0, e: 0, f: 0, g: 0, h: 0 });
    // Decimals: 3.14 − 1 and 3.14 + 1 are equally close (no floating-point error decides).
    expect(pts(guessPoints({ a: 2.14, b: 4.14 }, 3.14, ['a', 'b']))).toEqual({ a: 200, b: 150 });
    // Someone missing from the order counts as the slowest; nobody guessed: nothing.
    expect(pts(guessPoints({ a: 7, b: 7 }, 7, ['b']))).toEqual({ a: 150, b: 200 });
    expect(guessPoints({}, 5, [])).toEqual({});
  });

  it('a typed guess reads like people write numbers', () => {
    expect(parseGuess('1889')).toBe(1889);
    expect(parseGuess(' 1 440 ')).toBe(1440);
    expect(parseGuess('1,440')).toBe(1440);
    expect(parseGuess('1.440')).toBe(1440);
    expect(parseGuess('12.345.678')).toBe(12345678);
    expect(parseGuess('3,14')).toBe(3.14);
    expect(parseGuess('3.14159')).toBe(3.14);
    expect(parseGuess('0.125')).toBe(0.13);
    expect(parseGuess('−40')).toBe(-40);
    expect(parseGuess('-40')).toBe(-40);
    expect(parseGuess('.5')).toBe(0.5);
    for (const bad of ['', '-', 'abc', '12a', '1e5', '1.2.3', '1,2,3']) expect(parseGuess(bad), bad).toBeNull();
  });
});

describe('quiz bank 2 and rotation (P9)', () => {
  it('the bank grew past 1100 questions, every one valid, with a difficulty on the new ones', () => {
    expect(QUIZ_BANK.length).toBeGreaterThan(1100);
    for (const entry of QUIZ_BANK) {
      expect(entry.en || entry.tr).toBeTruthy();
      for (const text of [entry.en, entry.tr]) {
        if (!text) continue;
        expect(text.q.length).toBeLessThanOrEqual(160);
        if (entry.typed || entry.k === 'guess') continue;
        expect(new Set(text.o).size).toBe(text.o!.length);
        expect(text.o!.length).toBe(entry.tf === undefined && entry.k !== 'first' ? 4 : 2);
      }
    }
    expect(QUIZ_BANK.slice(-700).every((e) => e.d === 1 || e.d === 2 || e.d === 3)).toBe(true);
  });

  it('a browser seen-list: questions travel as a small bitmap', () => {
    const ids = [0, 7, 8, 9, 300, 1170];
    const text = encodeSeen(ids);
    expect(text.length).toBeLessThan(SEEN_CHARS);
    expect(decodeSeen(text)).toEqual(ids);
    expect(decodeSeen('!!!')).toEqual([]);
    const hello = parseQuizMessage(JSON.stringify({ t: 'hello', v: QUIZ_PROTOCOL_VERSION, name: 'Sam', seen: encodeSeen(Array.from({ length: 600 }, (_, i) => i * 2)) }));
    expect(hello && hello.t === 'hello' && hello.seen && decodeSeen(hello.seen)).toHaveLength(600);
  });

  it('skips seen questions while enough are left, and starts no harder than it ends', () => {
    const pool = quizPool('en', 'space');
    const avoid = pool.slice(0, pool.length - 12);
    const picked = pickQuestions('en', 10, Math.random, 'space', avoid);
    expect(picked.every((q) => !avoid.includes(q.id))).toBe(true);
    const levels = picked.map((q) => QUIZ_BANK[q.id]!.d ?? 2);
    expect(levels[0]).toBeLessThanOrEqual(levels[levels.length - 1]!);
  });
});

describe('Quiz ×2 after answering (QZ3)', () => {
  it('doubles a right answer, a wrong one stays 0, and the reveal waits only briefly for it', () => {
    expect(doubledAfter({ gained: 180, rank: 1 })).toBe(360);
    expect(doubledAfter({ gained: 0 })).toBe(0);
    expect(QUIZ_DOUBLE_GRACE_MS).toBeGreaterThanOrEqual(1500);
    expect(QUIZ_DOUBLE_GRACE_MS).toBeLessThanOrEqual(3000);
  });
});

describe('Quiz tournament and jokers (QZ2)', () => {
  it('messages: joker kinds, a pick, tournament settings; anything else refused', () => {
    expect(parseQuizMessage(JSON.stringify({ t: 'joker', n: 4, kind: 'double' }))).toEqual({ t: 'joker', n: 4, kind: 'double' });
    expect(parseQuizMessage(JSON.stringify({ t: 'joker', n: 4 }))).toEqual({ t: 'joker', n: 4 });
    expect(parseQuizMessage(JSON.stringify({ t: 'joker', n: 4, kind: 'triple' }))).toBeNull();
    // A tournament of 8 players × 2 laps × 3 questions and its 5-question finale numbers up to 53.
    expect(parseQuizMessage(JSON.stringify({ t: 'answer', n: 53, pick: 1 }))).toEqual({ t: 'answer', n: 53, pick: 1 });
    expect(parseQuizMessage(JSON.stringify({ t: 'answer', n: 54, pick: 1 }))).toBeNull();
    expect(parseQuizMessage(JSON.stringify({ t: 'pick', cat: 'body' }))).toEqual({ t: 'pick', cat: 'body' });
    expect(parseQuizMessage(JSON.stringify({ t: 'pick', cat: 'mix' }))).toBeNull();
    expect(parseQuizMessage(JSON.stringify({ t: 'settings', mode: 'tournament', laps: 2 }))).toEqual({ t: 'settings', mode: 'tournament', laps: 2 });
    expect(parseQuizMessage(JSON.stringify({ t: 'settings', mode: 'league', laps: 3 }))).toBeNull();
  });

  it('an offer is three different categories with enough questions', () => {
    for (const lang of ['en', 'tr'] as const) {
      const offer = quizOffer(lang);
      expect(offer).toHaveLength(QUIZ_OFFER);
      expect(new Set(offer).size).toBe(QUIZ_OFFER);
      for (const cat of offer) expect(quizPool(lang, cat).length).toBeGreaterThanOrEqual(QUIZ_ROUND_QUESTIONS * 4);
    }
  });

  it('a round goes to its best scorer, a tie to all of them, nobody when nobody scored', () => {
    expect(roundWinners({ a: 300, b: 120, c: 0 })).toEqual(['a']);
    expect(roundWinners({ a: 200, b: 200, c: 50 })).toEqual(['a', 'b']);
    expect(roundWinners({ a: 0, b: 0 })).toEqual([]);
    expect(roundWinners({})).toEqual([]);
  });

  it('QZ6: the tournament ranks by points (default, a tie to round wins) or by trophies (a tie to points)', () => {
    const players = [
      { id: 'a', wins: 1, score: 900 },
      { id: 'b', wins: 2, score: 300 },
      { id: 'c', wins: 1, score: 950 },
      { id: 'd', score: 2000 },
      { id: 'e', wins: 3, score: 900 },
    ];
    expect(tournamentOrder(players, 'trophies').map((p) => p.id)).toEqual(['e', 'b', 'c', 'a', 'd']);
    expect(tournamentOrder(players).map((p) => p.id)).toEqual(['d', 'c', 'e', 'a', 'b']);
    expect(tournamentOrder(players, 'points').map((p) => p.id)).toEqual(['d', 'c', 'e', 'a', 'b']);
    for (const win of ['points', 'trophies']) expect(parseQuizMessage(JSON.stringify({ t: 'settings', win }))).toEqual({ t: 'settings', win });
    expect(parseQuizMessage(JSON.stringify({ t: 'settings', win: 'luck' }))).toBeNull();
  });
});

describe('Quiz balance (QZ6)', () => {
  it('never asks the same shape twice in a row, in Mixed never the same topic, and caps each shape', () => {
    for (const lang of ['en', 'tr'] as const)
      for (let run = 0; run < 200; run++) {
        const count = ([5, 10, 15] as const)[run % 3]!;
        const qs = pickQuestions(lang, count, Math.random, 'mix', [], undefined, 'mix', quizGuessCount(count));
        const shapes = qs.map((q) => questionShape(QUIZ_BANK[q.id]!));
        for (let i = 1; i < qs.length; i++) {
          // The plain "what …?" / "which …?" questions (half the bank) may follow each other on different topics.
          if (shapes[i] !== 'what' && shapes[i] !== 'which') expect(shapes[i], `${lang} ${shapes.join(',')}`).not.toBe(shapes[i - 1]);
          expect(qs[i]!.cat, `${lang} ${qs.map((q) => q.cat).join(',')}`).not.toBe(qs[i - 1]!.cat);
        }
        for (const shape of ['year', 'capital', 'who', 'number', 'where', 'odd', 'first'])
          expect(shapes.filter((x) => x === shape).length, `${shape} in ${shapes.join(',')}`).toBeLessThanOrEqual(Math.ceil((count - quizGuessCount(count)) / 4));
      }
  });

  it('in one topic, the same shape back to back is rare (only when the topic has nothing else left)', () => {
    let pairs = 0;
    let repeats = 0;
    for (const topic of QUIZ_CATEGORIES)
      for (let run = 0; run < 20; run++) {
        const shapes = pickQuestions('en', 10, Math.random, topic).map((q) => questionShape(QUIZ_BANK[q.id]!));
        for (let i = 1; i < shapes.length; i++, pairs++) if (shapes[i] === shapes[i - 1] && shapes[i] !== 'what' && shapes[i] !== 'which') repeats++;
      }
    expect(repeats / pairs).toBeLessThan(0.02);
  });

  it('reads the shape of a question', () => {
    const e = (q: string, k?: QuizEntry['k']): QuizEntry => ({ c: 'general', en: { q, o: ['a', 'b', 'c', 'd'] }, ...(k ? { k } : {}) });
    expect(questionShape(e('In which year did the Berlin Wall fall?'))).toBe('year');
    expect(questionShape(e('What is the capital of Peru?'))).toBe('capital');
    expect(questionShape(e('Who painted the ceiling of the Sistine Chapel?'))).toBe('who');
    expect(questionShape(e('How many legs does a spider have?'))).toBe('number');
    expect(questionShape(e('In which country is Machu Picchu?'))).toBe('where');
    expect(questionShape(e('How does a rainbow form?'))).toBe('how');
    expect(questionShape(e('Which of these is a mammal?'))).toBe('which');
    expect(questionShape(e('What is the largest ocean?'))).toBe('what');
    expect(questionShape(e('Odd one out?', 'odd'))).toBe('odd');
    expect(questionShape({ c: 'general', tr: { q: 'Kaç gezegen var?', o: ['8', '7', '9', '10'] } })).toBe('number');
  });
});

describe('Quiz bank from Wikidata (WD1)', () => {
  it('every imported question is bilingual and well formed (emit.mjs writes its Wikidata source on its line)', () => {
    expect(QUIZ_BANK_7.length).toBeGreaterThan(500);
    for (const entry of QUIZ_BANK_7) {
      const line = JSON.stringify(entry);
      expect(entry.en && entry.tr, line).toBeTruthy();
      expect(entry.tr!.q, line).not.toMatch(/\(|undefined/);
      expect([1, 2, 3]).toContain(entry.d);
      if (entry.k === 'guess') expect(entry.n! > 0, line).toBe(true);
      else expect(entry.en!.o).toHaveLength(4);
    }
    // The bank still fits the seen bitmap browsers send.
    expect(QUIZ_BANK.length).toBeLessThanOrEqual(SEEN_CHARS * 6);
  });
});

describe('Quiz content trim and Psychology (GC1)', () => {
  it('each trimmed id still names the question it was meant for, and is never asked', () => {
    const ids = QUIZ_TRIM.map(([id]) => id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [id, reason, start] of QUIZ_TRIM) {
      const entry = QUIZ_BANK[id]!;
      expect((entry.en ?? entry.tr)!.q.startsWith(start), `trim ${id}`).toBe(true);
      expect(['unknowable', 'silly', 'useless', 'duplicate', 'repetitive', 'wrong']).toContain(reason);
      expect(isRetired(entry)).toBe(true);
    }
    const trimmed = new Set(ids);
    for (const lang of ['en', 'tr'] as const)
      for (const kind of ['choice', 'guess'] as const) expect(quizPool(lang, 'mix', undefined, 'mix', kind).some((id) => trimmed.has(id))).toBe(false);
    // A trim, not a purge: 5–15 % of the questions asked before it.
    const before = QUIZ_BANK.filter((e, id) => !isRetired(e) || trimmed.has(id)).length - QUIZ_BANK_8.length;
    expect(ids.length / before).toBeGreaterThan(0.05);
    expect(ids.length / before).toBeLessThan(0.15);
  });

  it('Psychology sits with the other topics: both languages, every level, some closest guesses', () => {
    expect(QUIZ_BANK_8.every((e) => e.c === 'psychology' && e.en && e.tr && e.d)).toBe(true);
    for (const lang of ['en', 'tr'] as const) {
      for (const level of ['easy', 'medium', 'hard'] as const) expect(quizPool(lang, 'psychology', undefined, level).length).toBeGreaterThanOrEqual(40);
      expect(quizPool(lang, 'psychology', undefined, 'mix', 'guess').length).toBeGreaterThanOrEqual(15);
    }
  });
});
