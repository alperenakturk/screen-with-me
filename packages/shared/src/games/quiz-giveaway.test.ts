import { describe, expect, it } from 'vitest';
import { givesAway, sameStem, templateWords, words } from './quiz-giveaway.ts';
import { QUIZ_BANK, type QuizEntry } from './quiz-questions.ts';
import { QUIZ_BANK_7 } from './quiz-questions-7.ts';
import { QUIZ_BANK_8 } from './quiz-questions-8.ts';
import { Q7_CAPITAL } from './quiz-bank-7/capital.ts';
import { Q7_CITY } from './quiz-bank-7/city.ts';
import { Q7_CURRENCY } from './quiz-bank-7/currency.ts';
import { Q7_LANGUAGE } from './quiz-bank-7/language.ts';
import { Q7_ELEMENT } from './quiz-bank-7/element.ts';

describe('Quiz: an answer never gives itself away (WD2)', () => {
  it('reads names and their stems the way a player would', () => {
    expect(words("Ruanda'nın para birimi nedir?")).toEqual(['ruanda', 'para', 'birimi', 'nedir']);
    expect(sameStem('rwanda', 'rwandan')).toBe(true);
    expect(sameStem('norway', 'norwegian')).toBe(true);
    expect(sameStem('turkiye', 'turk')).toBe(true);
    expect(sameStem('ca', 'calcium')).toBe(true);
    expect(sameStem('mali', 'malawi')).toBe(false);
    const tpl = new Set(['what', 'is', 'the', 'currency', 'of']);
    expect(givesAway({ q: 'What is the currency of Rwanda?', o: ['Rwandan franc', 'Namibian dollar', 'Vanuatu vatu', 'Omani rial'] }, tpl)).toBe(true);
    // A wrong option of the same shape is a fair trap, not a giveaway.
    expect(givesAway({ q: 'What is the currency of Rwanda?', o: ['Rwandan franc', 'Rwandan shilling', 'Vanuatu vatu', 'Omani rial'] }, tpl)).toBe(false);
    expect(givesAway({ q: 'What is the currency of Rwanda?', o: ['Franc', 'Shilling', 'Kwacha', 'Cedi'] }, tpl)).toBe(false);
  });

  it('no imported question still asked gives its answer away, in either language', () => {
    const start = QUIZ_BANK.length - QUIZ_BANK_8.length - QUIZ_BANK_7.length;
    const families: readonly (readonly QuizEntry[])[] = [Q7_CAPITAL, Q7_CITY, Q7_CURRENCY, Q7_LANGUAGE];
    const ids = new Map(QUIZ_BANK_7.map((e, i) => [e, start + i]));
    const bad: string[] = [];
    for (const family of [...families, Q7_ELEMENT]) {
      const choice = family.filter((e) => e.en?.o && e.tr?.o);
      for (const lang of ['en', 'tr'] as const) {
        const tpl = templateWords(choice.map((e) => e[lang]!.q));
        for (const e of choice) {
          const id = ids.get(e)!;
          expect(QUIZ_BANK[id]![lang]!.q).toBe(e[lang]!.q);
          if (!QUIZ_BANK[id]!.trimmed && givesAway(e[lang]!, tpl)) bad.push(`${id} ${e[lang]!.q} → ${e[lang]!.o!.join(' · ')}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it('a currency question offers four units of the same shape: none names a country', () => {
    for (const e of Q7_CURRENCY)
      for (const lang of ['en', 'tr'] as const) {
        expect(e[lang]!.o!.length).toBe(4);
        for (const o of e[lang]!.o!) expect(o.split(' ').length, o).toBe(1);
      }
  });
});
