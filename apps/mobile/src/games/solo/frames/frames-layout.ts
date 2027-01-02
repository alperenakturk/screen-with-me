import { MAX_TRIES, WORD_LENGTH } from '@swm/shared/games/five-frames';
import type { Rect } from '../../../layout/room-layout.ts';
import { KEYS_OVER } from '../../duel/duel-layout.ts';
import { between, rect, RESULT_HEIGHT, type TableNeeds } from '../../table-layout.ts';

export interface FramesPlaces {
  /** Which word it is, or why a guess did not count. */
  line: Rect;
  /** Seven tickets, one under the other. */
  tickets: Rect;
  /** From one ticket to the next. */
  pitch: number;
  /** The keys; when it is over, the ticket with the result. */
  keys: Rect;
}

const GAP = 8;
const LINE = 44;
const WIDEST = 600;
const LEAST = 37;
const ROW = 46;

/** The least and the wished stage, for `tableFrame`. */
export const framesNeeds = (width: number): Omit<TableNeeds, 'keep'> => ({ least: { w: 296, h: LINE + 4 + MAX_TRIES * LEAST + GAP + 3 * ROW }, want: LINE + 4 + MAX_TRIES * (width >= 600 ? 62 : 50) + GAP + 3 * (width >= 600 ? 62 : 54) });

/** `over`: the result stands where the keys were and may need more height than they had. */
export function framesPlaces(stage: Rect, over: boolean): FramesPlaces {
  if (stage.h < 400 && stage.w > stage.h) {
    // A phone lying down: the tickets left, the line and the keys right of them.
    const pitch = between(Math.floor(stage.h / MAX_TRIES), 1, 50);
    const left = Math.floor((stage.w - 20) * 0.46);
    const right = stage.w - left - 20;
    const x = stage.x + left + 20;
    const high = over ? RESULT_HEIGHT : 3 * between(Math.floor((stage.h - LINE - GAP) / 3), 44, 60);
    const low = over ? stage.y + LINE + (stage.h - LINE - high) / 2 : stage.y + stage.h - high;
    return { line: rect(x, stage.y, right, LINE), pitch, tickets: rect(stage.x, stage.y + (stage.h - pitch * MAX_TRIES) / 2, left, pitch * MAX_TRIES), keys: rect(x, low, right, high) };
  }
  const w = Math.min(WIDEST, stage.w);
  const x = stage.x + (stage.w - w) / 2;
  const row = between(Math.floor(stage.h * 0.1), ROW, 62);
  const high = over ? Math.max(3 * row, RESULT_HEIGHT) : 3 * row;
  const keys = rect(x - (over ? 0 : KEYS_OVER), stage.y + stage.h - high, w + (over ? 0 : 2 * KEYS_OVER), high);
  const from = stage.y + LINE + 4;
  const room = keys.y - GAP - from;
  const pitch = between(Math.floor(room / MAX_TRIES), 1, 66);
  // A ticket stays a ticket: not wider than its frames can fill.
  const wide = Math.min(w, Math.max(296, pitch * 9));
  return { line: rect(x, stage.y, w, LINE), pitch, tickets: rect(stage.x + (stage.w - wide) / 2, from + (room - pitch * MAX_TRIES) / 2, wide, pitch * MAX_TRIES), keys };
}

export interface TicketShape { /** Height of the ticket. */ h: number; /** Where its tear line stands. */ tear: number; cell: { w: number; h: number; y: number }; xs: number[] }
/** One ticket: a stub with its number, a tear line, five frames. */
export function ticketShape(w: number, pitch: number): TicketShape {
  const h = pitch - (pitch >= 40 ? 5 : 4);
  const tear = Math.round(between(w * 0.12, 32, 52));
  const pad = pitch >= 40 ? 5 : 4;
  const gap = 5;
  const free = w - tear - 9 - pad - 1;
  const cell = Math.floor((free - gap * (WORD_LENGTH - 1)) / WORD_LENGTH);
  return { h, tear, cell: { w: cell, h: h - 2 * pad, y: pad }, xs: Array.from({ length: WORD_LENGTH }, (_, i) => tear + 9 + i * (cell + gap)) };
}
/** The ticket's outline, with a bite above and below its tear line. */
export const ticketPath = (w: number, h: number, tear: number, r = 9): string =>
  `M${r} 0H${tear - 5}a5 5 0 0 0 10 0H${w - r}a${r} ${r} 0 0 1 ${r} ${r}V${h - r}a${r} ${r} 0 0 1 ${-r} ${r}H${tear + 5}a5 5 0 0 0-10 0H${r}a${r} ${r} 0 0 1 ${-r} ${-r}V${r}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
