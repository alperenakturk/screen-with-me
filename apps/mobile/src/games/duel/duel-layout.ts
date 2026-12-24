import { MAX_TRIES, WORD_LENGTH, type Lang } from '@swm/shared/games/five-frames';
import type { Rect } from '../../layout/room-layout.ts';
import { between, rect, type TableNeeds } from '../table-layout.ts';

/** Where everything stands while I write. */
export interface DuelPlaces {
  /** The others with their marks, over everything. */
  others: Rect;
  /** Which game, and its time. */
  head: Rect;
  /** Seven rows of five squares. */
  board: Rect;
  /** Side of a square with its gap. */
  cell: number;
  /** One line: why a word did not count. */
  note: Rect;
  keys: Rect;
  /** When I have nothing to write: the head on top, all boards beside each other under it. */
  watch: { head: Rect; boards: Rect };
}

const GAP = 8;
const HEAD = 48;
const NOTE = 26;
const MOST = 72;
/** The stage ends 12 from the window's edge; keys need less. */
export const KEYS_OVER = 8;
/** Longer rows of keys than this a thumb does not reach over. */
const WIDEST = 600;
/** Up to two others side by side in a low row; more of them stand narrow, with the name under the marks. */
export const othersHeight = (others: number): number => (others === 0 ? 0 : others <= 2 ? 60 : 80);

/** The least and the wished stage, for `tableFrame`: squares of 36 with six people. */
export const duelNeeds: Omit<TableNeeds, 'keep'> = { least: { w: 300, h: 80 + HEAD + 7 * 36 + NOTE + 3 * 48 + 4 * GAP }, want: 780 };

/** `others`: how many play against me. The keys grow with the screen, not with the text: on a small one the board needs the height more. */
export function duelPlaces(stage: Rect, others: number): DuelPlaces {
  const high = othersHeight(others);
  const over = high ? high + GAP : 0;
  const watch = { head: rect(stage.x + (stage.w - Math.min(WIDEST, stage.w)) / 2, stage.y, Math.min(WIDEST, stage.w), HEAD), boards: rect(stage.x, stage.y + HEAD + GAP, stage.w, stage.h - HEAD - GAP) };
  const squares = (w: number, h: number) => between(Math.floor(Math.min(w / WORD_LENGTH, h / MAX_TRIES)), 1, MOST);
  if (stage.h < 560 && stage.w > stage.h) {
    // A phone lying down: the board left; right of it the time and the others in one row, and the keys.
    const cell = squares(stage.w * 0.4, stage.h);
    const [w, h] = [cell * WORD_LENGTH, cell * MAX_TRIES];
    const right = Math.min(WIDEST, stage.w - w - 20);
    const left = stage.x + (stage.w - w - 20 - right) / 2;
    const x = left + w + 20;
    const top = Math.max(HEAD, high);
    const them = Math.min(right * 0.6, others <= 2 ? others * 190 : others * 76);
    const row = between(Math.floor((stage.h - top - NOTE - GAP) / 3), 44, 60);
    const keys = rect(x, stage.y + stage.h - 3 * row, right, 3 * row);
    return {
      others: rect(x + right - them, stage.y, them, high), head: rect(x, stage.y + (top - HEAD) / 2, right - (them ? them + GAP : 0), HEAD),
      board: rect(left, stage.y + (stage.h - h) / 2, w, h), cell, keys, watch, note: rect(x, keys.y - GAP / 2 - NOTE, right, NOTE),
    };
  }
  const w = Math.min(WIDEST, stage.w);
  const x = stage.x + (stage.w - w) / 2;
  const row = between(Math.floor(stage.h * 0.09), 48, 64);
  // Eleven Turkish letters stand in one row: on a phone the keys go a little over the stage's edge.
  const keys = rect(x - KEYS_OVER, stage.y + stage.h - 3 * row, w + 2 * KEYS_OVER, 3 * row);
  const note = rect(x, keys.y - GAP - NOTE, w, NOTE);
  const head = rect(x, stage.y + over, w, HEAD);
  const from = head.y + HEAD + GAP;
  const cell = squares(w, note.y - 4 - from);
  const [bw, bh] = [cell * WORD_LENGTH, cell * MAX_TRIES];
  return { others: rect(x, stage.y, w, high), head, keys, board: rect(stage.x + (stage.w - bw) / 2, from + (note.y - 4 - from - bh) / 2, bw, bh), cell, note, watch };
}

/** The rows everybody knows from their phone; a Turkish one without the letters Turkish words do not have. */
const ROWS: Record<Lang, readonly string[]> = { en: ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'], tr: ['ertyuıopğü', 'asdfghjklşi', 'zcvbnmöç'] };

/** Every key's place, the gap between two included: a thumb between them still hits one. Enter and delete stand at the ends of the last row. */
export function keyPlaces(place: Rect, lang: Lang): { key: string; place: Rect }[] {
  const rows = ROWS[lang].map((letters) => Array.from(letters));
  const unit = Math.min(60, place.w / Math.max(...rows.map((r) => r.length)));
  const high = Math.floor(place.h / 3);
  return rows.flatMap((letters, r) => {
    const last = r === rows.length - 1;
    const side = last ? Math.min(unit * 1.9, (place.w - unit * letters.length) / 2) : 0;
    const y = place.y + r * high;
    const x = place.x + (place.w - unit * letters.length) / 2;
    // Both edges rounded, so neighbours share one.
    const from = (a: number, b: number): Rect => ({ x: Math.round(a), y, w: Math.round(b) - Math.round(a), h: high });
    const keys = letters.map((key, i) => ({ key, place: from(x + i * unit, x + (i + 1) * unit) }));
    return last ? [{ key: 'enter', place: from(x - side, x) }, ...keys, { key: 'back', place: from(x + unit * letters.length, x + unit * letters.length + side) }] : keys;
  });
}

/** Over each board: a name and how it stands. */
export const BOARD_HEAD = 42;
const BETWEEN = 14;

/** `n` boards with their heads, from the top, in as many columns as make them largest; `cell`: side of a square with its gap; `h`: all together; `tries`: how many rows they show. */
export function boardsGrid(n: number, place: Rect, tries = MAX_TRIES): { cell: number; h: number; places: Rect[] } {
  /** Between two columns: more than between two squares, or two words run into one. */
  const beside = between(place.w * 0.05, BETWEEN, 40);
  const sizes = Array.from({ length: Math.max(1, n) }, (_, i) => {
    const columns = i + 1;
    const rows = Math.ceil(n / columns);
    const w = (place.w - (columns - 1) * beside) / columns;
    const h = (place.h - (rows - 1) * BETWEEN) / rows - BOARD_HEAD;
    return { columns, rows, w, cell: between(Math.floor(Math.min(w / WORD_LENGTH, h / tries)), 1, 56) };
  });
  const { columns, rows, w, cell } = sizes.reduce((best, one) => (one.cell > best.cell ? one : best));
  const high = BOARD_HEAD + cell * tries;
  // A name needs more width than small squares; no more than there is.
  const wide = Math.min(w, Math.max(cell * WORD_LENGTH, 150));
  return {
    cell, h: rows * high + (rows - 1) * BETWEEN,
    places: Array.from({ length: n }, (_, i) => {
      const row = Math.floor(i / columns);
      const here = Math.min(columns, n - row * columns);
      const left = place.x + (place.w - here * wide - (here - 1) * beside) / 2;
      return { x: Math.round(left + (i % columns) * (wide + beside)), y: Math.floor(place.y + row * (high + BETWEEN)), w: Math.floor(wide), h: high };
    }),
  };
}
