import { BAR, fromOf, legalMoves, OFF, POINTS, ROLL, toOf, type BackgammonState } from '@swm/shared/games/backgammon';
import type { Mark } from '@swm/shared/games/board';
import type { Rect } from '../../layout/room-layout.ts';
import { between, type BoardShape } from '../table-layout.ts';
import { REACH } from '../touch/aim.ts';

/**
 * The board turned upright for a phone: two columns of twelve points, each a lying triangle half the board wide, the bar
 * across the middle. My home is at the bottom right, my checkers come down to it and leave into the tray above it.
 */
export const backgammonShape: BoardShape = { cols: 11, rows: 13, rim: 6, most: 50, least: 24 };
/** As it lies on a table, for a place that is wider than high: the bar in the middle, the trays right of both homes. */
export const lyingShape: BoardShape = { cols: 14, rows: 11, rim: 6, most: 50, least: 24 };
const HALF = 5.5;
/** Of the strip in the middle of the upright board: their tray, both bars, my tray. */
const TRAY = 3;

/** How the board stands before me: whose side is at the bottom, the side of a square, which of the two forms. */
export interface Way { bottom: Mark; cell: number; lying: boolean }
type Edge = 'left' | 'right' | 'top' | 'bottom';

/** A point as whoever plays O sees it: their home is 0 to 5 too. */
export const own = (point: number, bottom: Mark): number => (bottom === 'X' || point >= POINTS ? point : POINTS - 1 - point);

const place = (x: number, y: number, w: number, h: number, cell: number): Rect => ({ x: x * cell, y: y * cell, w: w * cell, h: h * cell });

/** The strip of a point on the board, from the corner of its first square, and the edge its checkers stand at. */
export function strip(point: number, { bottom, cell, lying }: Way): Rect & { edge: Edge } {
  const p = own(point, bottom);
  const near = p < 12;
  if (lying) {
    const col = near ? 11 - p : p - 12;
    return { ...place(col >= 6 ? col + 1 : col, near ? HALF : 0, 1, HALF, cell), edge: near ? 'bottom' : 'top' };
  }
  const row = near ? 11 - p : p - 12;
  return { ...place(near ? HALF : 0, row >= 6 ? row + 1 : row, HALF, 1, cell), edge: near ? 'right' : 'left' };
}

/** Where hit checkers wait: mine to the right of theirs, or below them. */
export function barOf(side: Mark, { bottom, cell, lying }: Way): Rect {
  const mine = side === bottom;
  return lying ? place(6, mine ? HALF : 0, 1, HALF, cell) : place(mine ? HALF : TRAY, 6, HALF - TRAY, 1, cell);
}
/** Where checkers that are off lie. */
export function trayOf(side: Mark, { bottom, cell, lying }: Way): Rect {
  const mine = side === bottom;
  return lying ? place(13, mine ? HALF : 0, 1, HALF, cell) : place(mine ? 2 * HALF - TRAY : 0, 6, TRAY, 1, cell);
}

/** Middle of the n-th checker of `count` on a point: from the edge inwards, closer together when there are many. */
export function checkerAt(point: number, way: Way, n: number, count: number): { x: number; y: number } {
  const { cell } = way;
  const { x, y, w, h, edge } = strip(point, way);
  const step = count <= 5 ? cell : ((5 - 1) * cell) / (count - 1);
  const along = cell / 2 + n * step;
  if (edge === 'left' || edge === 'right') return { x: edge === 'right' ? x + w - along : x + along, y: y + h / 2 };
  return { x: x + w / 2, y: edge === 'bottom' ? y + h - along : y + along };
}

/** What one side did between two boards: where checkers left, and how many came where. */
export function moved(before: readonly number[], after: readonly number[], side: Mark): { from: number[]; to: Map<number, number> } {
  const mine = (n: number) => Math.max(0, side === 'X' ? n : -n);
  const from: number[] = [];
  const to = new Map<number, number>();
  for (let point = 0; point < POINTS; point++) {
    const more = mine(after[point]!) - mine(before[point]!);
    if (more < 0) from.push(point);
    if (more > 0) to.set(point, more);
  }
  return { from, to };
}

/** From every checker that can move to where it can go; the dice themselves are not here. */
export function checkerMoves(game: BackgammonState): Map<number, number[]> {
  const moves = new Map<number, number[]>();
  for (const move of legalMoves(game)) {
    if (move === ROLL) continue;
    const from = fromOf(move);
    moves.set(from, [...(moves.get(from) ?? []), toOf(move)]);
  }
  return moves;
}

/** What a finger at `x`, `y` means: the place it is on, or the nearest one up to 24 beside it. */
export function pointAt(ids: readonly number[], way: Way, x: number, y: number): number | null {
  let best: number | null = null;
  let nearest = REACH;
  for (const id of ids) {
    const r = id === BAR ? barOf(way.bottom, way) : id === OFF ? trayOf(way.bottom, way) : strip(id, way);
    const far = Math.hypot(x - between(x, r.x, r.x + r.w), y - between(y, r.y, r.y + r.h));
    if (far < nearest) { nearest = far; best = id; }
  }
  return best;
}
