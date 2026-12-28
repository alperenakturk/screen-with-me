import type { BoardState, Mark } from '@swm/shared/games/board';
import { legalMoves as chessMoves, PROMOTIONS, type ChessState, type PieceKind } from '@swm/shared/games/chess';
import { legalMoves as damaMoves, mustCapture, type DamaState } from '@swm/shared/games/dama';
import { aim, REACH } from '../touch/aim.ts';
import type { BoardShape } from '../table-layout.ts';

/** The games where a piece goes from one square to another. */
export type PairKind = 'dama' | 'chess';
export const pairShape: BoardShape = { cols: 8, rows: 8, rim: 6, most: 80, least: 38 };
const SQUARES = 64;

/** Where a square is drawn: whoever plays O sees the board from their own side. */
export const seen = (square: number, bottom: Mark): number => (bottom === 'X' ? square : SQUARES - 1 - square);

/** From every piece that can move to its squares (four promotions are one square). */
export function pairMoves(kind: PairKind, game: BoardState): Map<number, number[]> {
  const moves = new Map<number, number[]>();
  for (const move of kind === 'chess' ? chessMoves(game as ChessState) : damaMoves(game as DamaState)) {
    const from = Math.floor(move / SQUARES) % SQUARES;
    const to = move % SQUARES;
    const known = moves.get(from) ?? [];
    if (!known.includes(to)) known.push(to);
    moves.set(from, known);
  }
  return moves;
}

/** The move as the table wants it; `piece`: what a pawn at the end becomes. */
export const encode = (from: number, to: number, piece: (typeof PROMOTIONS)[number] = 'q'): number => PROMOTIONS.indexOf(piece) * SQUARES * SQUARES + from * SQUARES + to;
export const promotes = (kind: PairKind, game: BoardState, from: number, to: number): boolean => kind === 'chess' && (game as ChessState).kinds[from] === 'p' && (to < 8 || to >= SQUARES - 8);

/** The nearest of `ids` to a point, from the corner of the first square. */
export function squareAt(ids: readonly number[], bottom: Mark, cell: number, x: number, y: number): number | null {
  const places = ids.map((id) => ({ id, x: ((seen(id, bottom) % 8) + 0.5) * cell, y: (Math.floor(seen(id, bottom) / 8) + 0.5) * cell }));
  return aim(places, x, y, Math.max(REACH, cell / 2));
}

/** The piece that must go on taking, if any. */
export const chained = (kind: PairKind, game: BoardState): number | null => (kind === 'dama' && game.winner === null ? (game as DamaState).chain : null);
/** Taking is a duty now: the pieces that can do it are marked. */
export const mustTake = (kind: PairKind, game: BoardState): boolean => kind === 'dama' && mustCapture(game as DamaState);
export const kindAt = (kind: PairKind, game: BoardState, square: number): PieceKind | 'man' | 'king' =>
  (kind === 'chess' ? ((game as ChessState).kinds[square] as PieceKind) : (game as DamaState).kings.includes(square) ? 'king' : 'man');
/** The king in check. */
export const checked = (kind: PairKind, game: BoardState): number | null =>
  (kind === 'chess' && (game as ChessState).check ? game.board.findIndex((who, i) => who === game.turn && (game as ChessState).kinds[i] === 'k') : null);
/** The square the piece on `after.last` came from: the only one its side has left. */
export function leftFrom(before: BoardState, after: BoardState): number | null {
  const who = after.last === undefined ? null : after.board[after.last];
  if (!who) return null;
  const left = before.board.flatMap((was, i) => (was === who && after.board[i] === null ? [i] : []));
  return left.length === 1 ? left[0]! : null;
}
/** Where the last move came from (draughts does not say). */
export const cameFrom = (kind: PairKind, game: BoardState): number | null => (kind === 'chess' ? (game as ChessState).from ?? null : null);
