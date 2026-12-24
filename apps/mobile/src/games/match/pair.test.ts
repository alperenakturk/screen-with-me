import { describe, expect, it } from 'vitest';
import { CHESS, newGame as newChess, type ChessState } from '@swm/shared/games/chess';
import { DAMA, newGame as newDama } from '@swm/shared/games/dama';
import type { BoardState } from '@swm/shared/games/board';
import { checked, encode, leftFrom, pairMoves, promotes, seen, squareAt } from './pair.ts';

describe('the last move of draughts', () => {
  it('is seen from the board before it, also over a piece that is taken', () => {
    const board = (marks: Record<number, 'X' | 'O'>, last?: number) => ({ board: Array.from({ length: 64 }, (_, i) => marks[i] ?? null), last }) as unknown as BoardState;
    expect(leftFrom(board({ 40: 'X', 32: 'O', 0: 'X' }), board({ 24: 'X', 0: 'X' }, 24))).toBe(40);
    expect(leftFrom(board({ 40: 'X' }), board({ 40: 'X' }, 40))).toBeNull();
  });
});

describe('draughts and chess under a finger', () => {
  it('every move offered is one the rules take', () => {
    for (const [kind, rules, game] of [['chess', CHESS, newChess()], ['dama', DAMA, newDama()]] as const) {
      const moves = pairMoves(kind, game);
      expect(moves.size).toBeGreaterThan(5);
      for (const [from, tos] of moves) for (const to of tos) expect(rules.play(game, 'X', encode(from, to)), `${kind} ${from}-${to}`).not.toBeNull();
    }
  });

  it('whoever plays O has their own pieces at the bottom, and the finger finds them there', () => {
    const cell = 44;
    expect(seen(8, 'O')).toBe(55);
    // O's king's pawn stands on e7 (square 12), drawn at row 6, column 3.
    expect(squareAt([12, 11], 'O', cell, 3.5 * cell, 6.5 * cell)).toBe(12);
    expect(squareAt([12, 11], 'X', cell, 4.5 * cell, 1.5 * cell)).toBe(12);
    expect(squareAt([12], 'X', cell, 0, 7 * cell)).toBeNull();
  });

  it('a pawn at the end asks what it becomes, once per square', () => {
    const game = { ...newChess(), board: Array(64).fill(null), kinds: '.'.repeat(64) } as ChessState;
    game.board[8] = 'X'; game.board[63] = 'X'; game.board[39] = 'O';
    game.kinds = [...game.kinds].map((k, i) => (i === 8 ? 'p' : i === 63 || i === 39 ? 'k' : k)).join('');
    expect(pairMoves('chess', { ...game, castle: '' } as ChessState).get(8)).toEqual([0]);
    expect(promotes('chess', game, 8, 0)).toBe(true);
    expect(CHESS.play({ ...game, castle: '' } as ChessState, 'X', encode(8, 0, 'n'))).toMatchObject({ kinds: expect.stringMatching(/^n/) });
  });

  it('names the king that is in check', () => {
    let game: ChessState = newChess();
    for (const [from, to] of [[52, 36], [13, 21], [59, 31]] as const) game = CHESS.play(game, game.turn, encode(from, to)) as ChessState;
    expect(checked('chess', game)).toBe(4);
  });
});
