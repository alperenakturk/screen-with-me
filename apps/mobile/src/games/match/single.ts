import type { BoardState, Mark } from '@swm/shared/games/board';
import { COLS, dropRow, ROWS } from '@swm/shared/games/four';
import { flipsOf, legalMoves, type ReversiState } from '@swm/shared/games/reversi';
import { aim, REACH, type Place } from '../touch/aim.ts';
import type { BoardShape } from '../table-layout.ts';

/** The games where one touch is a move: press to see it, slide to change it, lift to play it. */
export type SingleKind = 'xox' | 'four' | 'reversi';
export const isSingle = (kind: string): kind is SingleKind => kind === 'xox' || kind === 'four' || kind === 'reversi';

export const singleShape: Record<SingleKind, BoardShape> = {
  xox: { cols: 3, rows: 3, rim: 8, most: 160 },
  // One row more than the board has: there the disc hangs before it falls.
  four: { cols: COLS, rows: ROWS + 1, rim: 6, most: 78 },
  reversi: { cols: 8, rows: 8, rim: 6, most: 80, least: 38 },
};

/** The moves of the side whose turn it is. */
export function movesOf(kind: SingleKind, game: BoardState): number[] {
  if (game.winner !== null) return [];
  if (kind === 'xox') return game.board.flatMap((c, i) => (c === null ? [i] : []));
  if (kind === 'four') return Array.from({ length: COLS }, (_, c) => c).filter((c) => dropRow(game.board, c) >= 0);
  return legalMoves(game as ReversiState);
}

/** Which move a finger at `x`, `y` means (points from the board's corner), `null` = none: lifting there plays nothing. */
export function moveAt(kind: SingleKind, game: BoardState, cell: number, x: number, y: number): number | null {
  const { cols, rows, rim } = singleShape[kind];
  const left = x - rim;
  const top = y - rim;
  const moves = movesOf(kind, game);
  if (kind === 'four') {
    // The whole column is the target, also a little beside the board; far above or below it means "I thought better of it".
    if (left < -REACH || left > cols * cell + REACH || top < -2 * REACH || top > rows * cell + 2 * REACH) return null;
    const col = Math.max(0, Math.min(cols - 1, Math.floor(left / cell)));
    return moves.includes(col) ? col : null;
  }
  const places: Place[] = moves.map((id) => ({ id, x: ((id % cols) + 0.5) * cell, y: (Math.floor(id / cols) + 0.5) * cell }));
  return aim(places, left, top, Math.max(REACH, cell / 2));
}

/** The square a move lands on. */
export const landing = (kind: SingleKind, game: BoardState, move: number): number => (kind === 'four' ? dropRow(game.board, move) * COLS + move : move);
/** The discs a move would turn. */
export const turned = (kind: SingleKind, game: BoardState, side: Mark, move: number): number[] => (kind === 'reversi' ? flipsOf(game.board, side, move) : []);

/** "b3": letters across, numbers from the bottom, as every board game writes it. */
export const placeName = (cols: number, rows: number, cell: number): string => `${String.fromCharCode(97 + (cell % cols))}${rows - Math.floor(cell / cols)}`;
