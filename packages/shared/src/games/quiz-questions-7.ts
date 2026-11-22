// Quiz questions, seventh bank (card WD1, 22 Nov 2026): questions generated from Wikidata facts (CC0) by
// scripts/quiz-import and reviewed: capitals, cities, currencies, official languages, populations, areas, elements,
// mountains and rivers, EN + TR. One file per family in `quiz-bank-7/`. Ids continue after the sixth bank in this
// fixed order: only ever append.

import type { QuizEntry } from './quiz-questions.ts';
import { Q7_CAPITAL } from './quiz-bank-7/capital.ts';
import { Q7_CITY } from './quiz-bank-7/city.ts';
import { Q7_CURRENCY } from './quiz-bank-7/currency.ts';
import { Q7_LANGUAGE } from './quiz-bank-7/language.ts';
import { Q7_POPULATION } from './quiz-bank-7/population.ts';
import { Q7_AREA } from './quiz-bank-7/area.ts';
import { Q7_ELEMENT } from './quiz-bank-7/element.ts';
import { Q7_MOUNTAIN } from './quiz-bank-7/mountain.ts';
import { Q7_RIVER } from './quiz-bank-7/river.ts';

export const QUIZ_BANK_7: readonly QuizEntry[] = [
  ...Q7_CAPITAL,
  ...Q7_CITY,
  ...Q7_CURRENCY,
  ...Q7_LANGUAGE,
  ...Q7_POPULATION,
  ...Q7_AREA,
  ...Q7_ELEMENT,
  ...Q7_MOUNTAIN,
  ...Q7_RIVER,
];
