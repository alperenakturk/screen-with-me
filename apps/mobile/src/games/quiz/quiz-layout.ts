import type { Rect } from '../../layout/room-layout.ts';
import { titleSize } from '../../ui/fit.ts';
import { between, rect, type TableNeeds } from '../table-layout.ts';

/** Where everything of a question stands. It does not move between question, answer and reveal, so no thumb misses. */
export interface QuizPlaces {
  /** `up`: people over the question. `side`: people in a column of their own. `lying`: the question left, the answers right. */
  form: 'up' | 'side' | 'lying';
  people: Rect;
  /** Which question, the beam and the seconds. */
  head: Rect;
  ask: Rect;
  /** Jokers; in the reveal, how it went for me. */
  jokers: Rect;
  /** The four answers. */
  answers: Rect;
  /** Number keys: the place of the jokers and the answers together. */
  pad: Rect;
}

const GAP = 10;
const PEOPLE = 62;
const HEAD = 48;
const LOW = 12;
/** Four answers of 56 with their gaps. */
const LEAST = 4 * 56 + 3 * 8;
/** Longer lines than this nobody reads against the clock. */
const WIDEST = 620;

/** The least and the wished stage, for `tableFrame`. */
export const quizNeeds = (big: boolean): Omit<TableNeeds, 'keep'> => ({ least: { w: 300, h: big ? 610 : 560 }, want: 760 });

/** `wide`: a tablet that lies: its people stand beside the question. */
export function quizPlaces(whole: Rect, button: number, wide = false): QuizPlaces {
  // Under the last answer comes the chat's strip or the phone's own edge: a thumb in a hurry must not hit those.
  const stage = { ...whole, h: whole.h - LOW };
  const lying = stage.h < 560 && stage.w > stage.h;
  if (lying) {
    const right = Math.floor(stage.w * 0.48);
    const left = stage.w - right - 16;
    const x = stage.x + left + 16;
    const answers = between(stage.h - button - GAP, 0, 4 * 72 + 24);
    const people = Math.min(PEOPLE, Math.floor(stage.h * 0.22));
    return {
      form: 'lying',
      head: rect(stage.x, stage.y, left, HEAD),
      ask: rect(stage.x, stage.y + HEAD + GAP, left, stage.h - HEAD - people - 2 * GAP),
      people: rect(stage.x, stage.y + stage.h - people, left, people),
      jokers: rect(x, stage.y, right, button),
      answers: rect(x, stage.y + button + GAP, right, answers),
      pad: rect(x, stage.y, right, stage.h),
    };
  }
  const side = wide && stage.w >= 640;
  const column = side ? between(stage.w * 0.3, 190, 260) : 0;
  const w = Math.min(WIDEST, stage.w - (side ? column + 24 : 0));
  const x = side ? stage.x + (stage.w - column - 24 - w) / 2 : stage.x + (stage.w - w) / 2;
  const top = side ? 0 : PEOPLE + GAP;
  const y = stage.y + top;
  const h = stage.h - top;
  const answers = between(Math.floor(h * 0.46), LEAST, 4 * 76 + 24);
  const low = stage.y + stage.h - answers;
  const jokers = low - GAP - button;
  const ask = y + HEAD + GAP;
  return {
    form: side ? 'side' : 'up',
    people: side ? rect(x + w + 24, stage.y, column, stage.h) : rect(x, stage.y, w, PEOPLE),
    head: rect(x, y, w, HEAD),
    ask: rect(x, ask, w, jokers - GAP - ask),
    jokers: rect(x, jokers, w, button),
    answers: rect(x, low, w, answers),
    pad: rect(x, jokers, w, low + answers - jokers),
  };
}

/** Four share the place; two or three are higher, but not without end. */
export const answerHeight = (answers: Rect, count = 4): number => Math.min(count < 4 ? 92 : Infinity, Math.floor((answers.h - (count - 1) * 8) / count));

/** The question's letters: as large as its place allows, never cut. */
export const askSize = (text: string, place: Rect, scale = 1): number => titleSize(text, place.w - 8, { most: Math.round(between(place.h / 5, 26, 38) * Math.min(scale, 1.4)), least: 15, lines: 9, high: (place.h * 1.02) / 1.2 });

/** How wide our text font runs, in parts of its size; rounded up a little. */
const letter = (c: string) => (/[iıljI.,:;'’!|]/.test(c) ? 0.27 : /[ftr()\s"“”-]/.test(c) ? 0.37 : /[mwMW%]/.test(c) ? 0.86 : /[A-ZÇĞİÖŞÜ]/.test(c) ? 0.68 : 0.55);
const widthOf = (word: string) => [...word].reduce((sum, c) => sum + letter(c), 0);
const SPACE = 0.25;

function rowsOf(text: string, size: number, width: number): number {
  let [rows, row] = [1, 0];
  for (const word of text.split(' ').map(widthOf)) {
    if (row > 0 && (row + SPACE + word) * size > width) { rows++; row = word; } else row += (row > 0 ? SPACE : 0) + word;
  }
  return rows;
}

/** One size for all answers of a question: as large as the longest one allows. */
export function answerSize(texts: readonly string[], width: number, height: number): number {
  const fits = (size: number) => texts.every((text) => rowsOf(text, size, width) * Math.round(size * 1.2) <= height - 8);
  let size = height >= 68 ? 20 : 18;
  while (size > 13 && !fits(size)) size--;
  return size;
}
