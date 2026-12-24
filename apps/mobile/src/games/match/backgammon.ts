import { BAR, fromOf, legalMoves, OFF, POINTS, ROLL, toOf, type BackgammonState } from '@swm/shared/games/backgammon';
import type { Mark } from '@swm/shared/games/board';
import type { Rect } from '../../layout/room-layout.ts';
import { between, type BoardShape } from '../table-layout.ts';
import { REACH } from '../touch/aim.ts';

/**
 * The board turned upright for a phone: two columns of twelve points, each a lying triangle half the board wide, the bar
 * across the middle. My home is at the bottom right, my checkers come down to it and leave into the tray above it.
 */
export const backgammonShape: BoardShape = { cols: 11, rows: 13, rim: 6, most: 50 };
const HALF = 5.5;
/** Of the strip in the middle: their tray, both bars, my tray. */
const TRAY = 3;

/** A point as whoever plays O sees it: their home is 0 to 5 too. */
export const own = (point: number, bottom: Mark): number => (bottom === 'X' || point >= POINTS ? point : POINTS - 1 - point);

/** The strip of a point on the board, in points from the corner of its first square. */
export function strip(point: number, bottom: Mark, cell: number): Rect & { right: boolean } {
  const p = own(point, bottom);
  const right = p < 12;
  const row = right ? 11 - p : p - 12;
  return { x: right ? HALF * cell : 0, y: (row >= 6 ? row + 1 : row) * cell, w: HALF * cell, h: cell, right };
}

/** The bar of a side and its tray lie in the strip across the middle: mine to the right, theirs to the left. */
export const barOf = (side: Mark, bottom: Mark, cell: number): Rect => ({ x: (side === bottom ? HALF : TRAY) * cell, y: 6 * cell, w: (HALF - TRAY) * cell, h: cell });
export const trayOf = (side: Mark, bottom: Mark, cell: number): Rect => ({ x: side === bottom ? (2 * HALF - TRAY) * cell : 0, y: 6 * cell, w: TRAY * cell, h: cell });

/** Middle of the n-th checker of `count` on a point: from the edge inwards, closer together when there are many. */
export function checkerAt(point: number, bottom: Mark, cell: number, n: number, count: number): { x: number; y: number } {
  const s = strip(point, bottom, cell);
  const step = count <= 5 ? cell : ((5 - 1) * cell) / (count - 1);
  const along = cell / 2 + n * step;
  return { x: s.right ? s.x + s.w - along : along, y: s.y + s.h / 2 };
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
export function pointAt(ids: readonly number[], side: Mark, cell: number, x: number, y: number): number | null {
  let best: number | null = null;
  let nearest = REACH;
  for (const id of ids) {
    const r = id === BAR ? barOf(side, side, cell) : id === OFF ? trayOf(side, side, cell) : strip(id, side, cell);
    const far = Math.hypot(x - between(x, r.x, r.x + r.w), y - between(y, r.y, r.y + r.h));
    if (far < nearest) { nearest = far; best = id; }
  }
  return best;
}
