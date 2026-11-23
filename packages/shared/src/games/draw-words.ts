// Draw & Guess words (P10, 4 Nov 2026; DG4, 23 Nov 2026: 150+ a theme, `kids` added): easy to draw, known to
// everyone, family friendly; the room's host picks a theme (or all of them). English and Turkish lists are separate
// files (not translations). No brands, film, series or character names, nothing religious, political, scary-gory or
// rude. Server only: the page gets the theme ids from `draw-themes.ts`.

import { DRAW_CATEGORIES, type DrawCategory } from './draw-themes.ts';
import { DRAW_WORDS_EN } from './draw-words-en.ts';
import { DRAW_WORDS_TR } from './draw-words-tr.ts';

export { DRAW_CATEGORIES, type DrawCategory };

export const DRAW_WORD_SETS: Record<'tr' | 'en', Record<DrawCategory, readonly string[]>> = { tr: DRAW_WORDS_TR, en: DRAW_WORDS_EN };

/** Every word of a language (all themes; a word in two themes once). */
export const DRAW_WORDS: Record<'tr' | 'en', readonly string[]> = {
  tr: [...new Set(DRAW_CATEGORIES.flatMap((c) => DRAW_WORD_SETS.tr[c]))],
  en: [...new Set(DRAW_CATEGORIES.flatMap((c) => DRAW_WORD_SETS.en[c]))],
};
