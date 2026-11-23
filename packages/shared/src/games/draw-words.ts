// Draw & Guess words (P10, 4 Nov 2026; DG4, 23 Nov 2026: 150+ a theme, `kids` added; GC2d, 23 Nov 2026: one list of
// English ↔ Turkish pairs, `draw-pairs.ts`): easy to draw, known to everyone, family friendly; the room's host picks a
// theme (or all of them). No brands, film, series or character names, nothing religious, political, scary-gory or rude.
// Server only: the page gets the theme ids from `draw-themes.ts`.

import { DRAW_CATEGORIES, type DrawCategory } from './draw-themes.ts';
import { DRAW_PAIRS } from './draw-pairs.ts';
import { isCorrect } from './draw.ts';

export { DRAW_CATEGORIES, type DrawCategory };

const side = (lang: 'en' | 'tr'): Record<DrawCategory, readonly string[]> =>
  Object.fromEntries(DRAW_CATEGORIES.map((c) => [c, DRAW_PAIRS[c].map((p) => p[lang === 'en' ? 0 : 1]).filter((w): w is string => !!w)])) as unknown as Record<DrawCategory, readonly string[]>;

export const DRAW_WORD_SETS: Record<'tr' | 'en', Record<DrawCategory, readonly string[]>> = { tr: side('tr'), en: side('en') };

/**
 * GC2e: the word's partner(s) in the other language (from `DRAW_PAIRS`; a word in two themes may have two, e.g. "fan"
 * → "vantilatör" / "hayran"); none for a one-language word such as "lahmacun".
 */
export function drawPartners(word: string, lang: 'tr' | 'en'): string[] {
  const mine = lang === 'en' ? 0 : 1;
  const out = new Set<string>();
  for (const c of DRAW_CATEGORIES)
    for (const pair of DRAW_PAIRS[c]) {
      const other = pair[1 - mine];
      if (pair[mine] === word && other) out.add(other);
    }
  return [...out];
}

/** GC2e (owner, 23 Nov 2026): a right guess in either language counts, so mixed-language friends can play together. */
export function isCorrectEither(guess: string, word: string, lang: 'tr' | 'en'): boolean {
  if (isCorrect(guess, word, lang)) return true;
  const other = lang === 'en' ? 'tr' : 'en';
  return drawPartners(word, lang).some((p) => isCorrect(guess, p, other));
}

/** Every word of a language (all themes; a word in two themes once). */
export const DRAW_WORDS: Record<'tr' | 'en', readonly string[]> = {
  tr: [...new Set(DRAW_CATEGORIES.flatMap((c) => DRAW_WORD_SETS.tr[c]))],
  en: [...new Set(DRAW_CATEGORIES.flatMap((c) => DRAW_WORD_SETS.en[c]))],
};
