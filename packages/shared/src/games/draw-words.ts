// Draw & Guess words (P10, 4 Nov 2026; DG4, 23 Nov 2026: 150+ a theme, `kids` added; GC2d, 23 Nov 2026: one list of
// English ↔ Turkish pairs, `draw-pairs.ts`): easy to draw, known to everyone, family friendly; the room's host picks a
// theme (or all of them). No brands, film, series or character names, nothing religious, political, scary-gory or rude.
// Server only: the page gets the theme ids from `draw-themes.ts`.

import { DRAW_CATEGORIES, type DrawCategory } from './draw-themes.ts';
import { DRAW_PAIRS } from './draw-pairs.ts';

export { DRAW_CATEGORIES, type DrawCategory };

const side = (lang: 'en' | 'tr'): Record<DrawCategory, readonly string[]> =>
  Object.fromEntries(DRAW_CATEGORIES.map((c) => [c, DRAW_PAIRS[c].map((p) => p[lang === 'en' ? 0 : 1]).filter((w): w is string => !!w)])) as unknown as Record<DrawCategory, readonly string[]>;

export const DRAW_WORD_SETS: Record<'tr' | 'en', Record<DrawCategory, readonly string[]>> = { tr: side('tr'), en: side('en') };

/** Every word of a language (all themes; a word in two themes once). */
export const DRAW_WORDS: Record<'tr' | 'en', readonly string[]> = {
  tr: [...new Set(DRAW_CATEGORIES.flatMap((c) => DRAW_WORD_SETS.tr[c]))],
  en: [...new Set(DRAW_CATEGORIES.flatMap((c) => DRAW_WORD_SETS.en[c]))],
};
