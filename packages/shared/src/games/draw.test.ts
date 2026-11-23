import { describe, expect, it } from 'vitest';
import { DRAW_WORDS } from './draw-words.ts';
import { DRAW_ROUND_MS, cleanStroke, isClose, isCorrect, maskWord, parseDrawMessage, revealOrder, revealTimes } from './draw.ts';

describe('Çiz-Bil kuralları', () => {
  it('tahmin: büyük/küçük harf, Türkçe harfler ve boşluklar önemsiz', () => {
    expect(isCorrect('  KÖPEK ', 'köpek', 'tr')).toBe(true);
    expect(isCorrect('kopek', 'köpek', 'tr')).toBe(true);
    expect(isCorrect('IŞIK', 'ışık', 'tr')).toBe(true);
    expect(isCorrect('deniz  feneri', 'deniz feneri', 'tr')).toBe(true);
    expect(isCorrect('kedi', 'köpek', 'tr')).toBe(false);
    expect(isCorrect('Ice Cream', 'ice cream', 'en')).toBe(true);
  });

  it('çok yaklaştın: bir harf farkı, kısa kelimede değil', () => {
    expect(isClose('kaplumbaa', 'kaplumbağa', 'tr')).toBe(true);
    expect(isClose('zurafa', 'zürafa', 'tr')).toBe(false); // zaten doğru sayılır
    expect(isClose('zürafaa', 'zürafa', 'tr')).toBe(true);
    expect(isClose('at', 'ay', 'tr')).toBe(false);
    expect(isClose('elmalar', 'elma', 'tr')).toBe(false);
  });

  it('gizli kelime ve açılan harfler', () => {
    expect(maskWord('elma')).toBe('_ _ _ _');
    expect(maskWord('elma', [0, 3])).toBe('e _ _ a');
    expect(maskWord('ice cream')).toBe('_ _ _   _ _ _ _ _');
    const order = revealOrder('kaplumbağa', () => 0.3);
    expect(order).toHaveLength(3);
    expect(new Set(order).size).toBe(3);
    expect(revealOrder('at')).toHaveLength(0);
    expect(revealOrder('deniz feneri').every((i) => 'deniz feneri'[i] !== ' ')).toBe(true);
    expect(revealTimes(1000, 2)).toEqual([1000 + DRAW_ROUND_MS * 0.4, 1000 + DRAW_ROUND_MS * 0.6]);
  });

  it('mesaj doğrulama', () => {
    expect(cleanStroke({ c: 0, w: 1, p: [0, 0, 1000, 750] })).toEqual({ c: 0, w: 1, p: [0, 0, 1000, 750] });
    expect(cleanStroke({ c: 99, w: 1, p: [0, 0] })).toBeNull();
    expect(cleanStroke({ c: 0, w: 1, p: [0, 0, 1001, 3] })).toBeNull();
    expect(cleanStroke({ c: 0, w: 1, p: [0] })).toBeNull();
    expect(parseDrawMessage(JSON.stringify({ t: 'guess', text: '  çok   uzun  ' }))).toEqual({ t: 'guess', text: 'çok uzun' });
    expect(parseDrawMessage(JSON.stringify({ t: 'guess', text: '   ' }))).toBeNull();
    expect(parseDrawMessage(JSON.stringify({ t: 'choose', index: 3 }))).toBeNull();
    expect(parseDrawMessage(JSON.stringify({ t: 'hello', v: 1, name: 'Ali', lang: 'xx' }))).toEqual({ t: 'hello', v: 1, name: 'Ali' });
    expect(parseDrawMessage(JSON.stringify({ t: 'settings', lang: 'en', rounds: 3 }))).toEqual({ t: 'settings', lang: 'en', rounds: 3 });
    expect(parseDrawMessage(JSON.stringify({ t: 'settings', rounds: 9 }))).toBeNull();
  });

  it('kelime listeleri: tekrar yok, kısa ve dolu', () => {
    for (const list of Object.values(DRAW_WORDS)) {
      expect(list.length).toBeGreaterThan(100);
      expect(new Set(list).size).toBe(list.length);
      expect(list.every((w) => w.length >= 2 && w.length <= 20)).toBe(true);
    }
  });
});

describe('Draw & Guess 2 (P10)', () => {
  it('13 categories a language (DG4 added kids), no duplicates; the topic and redo messages', async () => {
    const { DRAW_CATEGORIES, DRAW_WORD_SETS, DRAW_WORDS } = await import('./draw-words.ts');
    expect(DRAW_CATEGORIES).toHaveLength(13);
    for (const lang of ['tr', 'en'] as const) {
      for (const c of DRAW_CATEGORIES) expect(DRAW_WORD_SETS[lang][c].length).toBeGreaterThanOrEqual(40);
      expect(new Set(DRAW_WORDS[lang]).size).toBe(DRAW_WORDS[lang].length);
    }
    const { parseDrawMessage } = await import('./draw.ts');
    expect(parseDrawMessage(JSON.stringify({ t: 'settings', topic: 'cinema' }))).toEqual({ t: 'settings', topic: 'cinema' });
    expect(parseDrawMessage(JSON.stringify({ t: 'settings', topic: 'spaceships' }))).toBeNull();
    expect(parseDrawMessage(JSON.stringify({ t: 'redo' }))).toEqual({ t: 'redo' });
  });
});

describe('Draw & Guess themes and target score (DG4)', () => {
  it('the word lists: every theme in both languages, 150+ words, no duplicates, letters and single spaces only', async () => {
    const { DRAW_CATEGORIES, DRAW_WORD_SETS } = await import('./draw-words.ts');
    const shape = { en: /^[a-z]+( [a-z]+){0,2}$/, tr: /^[a-zçğıöşüâîû]+( [a-zçğıöşüâîû]+){0,2}$/ };
    for (const lang of ['en', 'tr'] as const) {
      for (const c of DRAW_CATEGORIES) {
        const list = DRAW_WORD_SETS[lang][c];
        expect(list.length, `${lang}.${c}`).toBeGreaterThanOrEqual(150);
        expect(new Set(list).size, `${lang}.${c} duplicates`).toBe(list.length);
        expect(list.filter((w) => !shape[lang].test(w) || w.length > 20), `${lang}.${c} bad words`).toEqual([]);
      }
    }
  });

  it('GC2d: EN and TR lists name the same concepts; unmatched words are reported and few', async () => {
    const { DRAW_PAIRS } = await import('./draw-pairs.ts');
    const { DRAW_CATEGORIES } = await import('./draw-words.ts');
    const unmatched: string[] = [];
    for (const c of DRAW_CATEGORIES) {
      const pairs = DRAW_PAIRS[c];
      const one = pairs.filter(([en, tr]) => !en || !tr);
      expect(pairs.every(([en, tr]) => en || tr), c).toBe(true);
      unmatched.push(...one.map(([en, tr]) => `${c}: ${en ?? `– / ${tr}`}${en ? ' / –' : ''}`));
      // At most a tenth of a theme in one language only (Turkish dishes with no English name …).
      expect(one.length, `${c} unmatched: ${one.map((p) => p[0] ?? p[1]).join(', ')}`).toBeLessThanOrEqual(pairs.length / 10);
    }
    // The report: every one-language word (a new one shows up here; pair it or keep it on purpose).
    if (unmatched.length) console.info(`Draw & Guess words in one language only (${unmatched.length}):\n${unmatched.join('\n')}`);
    expect(unmatched.length).toBeLessThanOrEqual(30);
  });

  it('GC2e: a right guess in the other language counts; one-language words and wrong words do not', async () => {
    const { drawPartners, isCorrectEither } = await import('./draw-words.ts');
    expect(drawPartners('cat', 'en')).toContain('kedi');
    expect(drawPartners('kedi', 'tr')).toContain('cat');
    expect(isCorrectEither('Kedi', 'cat', 'en')).toBe(true);
    expect(isCorrectEither('kopek', 'dog', 'en')).toBe(true); // plain letters, as in the same language
    expect(isCorrectEither('CAT', 'kedi', 'tr')).toBe(true);
    expect(isCorrectEither('cat', 'cat', 'en')).toBe(true);
    expect(isCorrectEither('köpek', 'cat', 'en')).toBe(false);
    expect(drawPartners('lahmacun', 'tr')).toEqual([]);
    expect(isCorrectEither('lahmacun', 'lahmacun', 'tr')).toBe(true);
    // A word in two themes may have two partners; each counts.
    for (const p of drawPartners('fan', 'en')) expect(isCorrectEither(p, 'fan', 'en')).toBe(true);
    const { parseDrawMessage } = await import('./draw.ts');
    expect(parseDrawMessage(JSON.stringify({ t: 'lab', op: 'guessOther' }))).toEqual({ t: 'lab', op: 'guessOther' });
  });

  it('the theme pick: only words of the list, never a recent one while enough are left, all again when not', async () => {
    const { pickDrawWords } = await import('./draw.ts');
    const all = ['cat', 'dog', 'fish', 'bird', 'cow'];
    let seed = 7;
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 50; i++) {
      const got = pickDrawWords(all, ['cat', 'dog'], 3, random);
      expect(new Set(got).size).toBe(3);
      expect(got.every((w) => ['fish', 'bird', 'cow'].includes(w))).toBe(true);
    }
    const again = pickDrawWords(all, ['cat', 'dog', 'fish'], 3, random);
    expect(again).toHaveLength(3);
    expect(again.every((w) => all.includes(w))).toBe(true);
    expect(pickDrawWords(['a', 'a', 'b'], [], 3, random).sort()).toEqual(['a', 'b']);
  });

  it('the target score: ends at the end of the turn someone reaches it, or at the turn limit; never by rounds', async () => {
    const { drawTargetEnd, DRAW_TARGET_MAX_TURNS } = await import('./draw.ts');
    expect(drawTargetEnd([480, 300], 500, 6)).toBeNull();
    expect(drawTargetEnd([500, 300], 500, 6)).toBe('target');
    expect(drawTargetEnd([120, 1700], 1500, 9)).toBe('target');
    expect(drawTargetEnd([10, 20], 2000, DRAW_TARGET_MAX_TURNS)).toBe('turns');
    expect(drawTargetEnd([9999], 0, 99)).toBeNull();
  });

  it('the settings message: target scores and the kids theme pass, anything else is dropped', async () => {
    const { parseDrawMessage } = await import('./draw.ts');
    expect(parseDrawMessage(JSON.stringify({ t: 'settings', target: 1000 }))).toEqual({ t: 'settings', target: 1000 });
    expect(parseDrawMessage(JSON.stringify({ t: 'settings', target: 0 }))).toEqual({ t: 'settings', target: 0 });
    expect(parseDrawMessage(JSON.stringify({ t: 'settings', target: 750 }))).toBeNull();
    expect(parseDrawMessage(JSON.stringify({ t: 'settings', target: '500' }))).toBeNull();
    expect(parseDrawMessage(JSON.stringify({ t: 'settings', topic: 'kids', target: 500, extra: 1 }))).toEqual({ t: 'settings', topic: 'kids', target: 500 });
  });
});
