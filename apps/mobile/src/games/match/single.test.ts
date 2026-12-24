import { describe, expect, it } from 'vitest';
import * as four from '@swm/shared/games/four';
import * as reversi from '@swm/shared/games/reversi';
import * as xox from '@swm/shared/games/xox';
import { landing, moveAt, movesOf, placeName, turned } from './single.ts';

describe('one touch, one move', () => {
  it('a finger on a taken square means its nearest free neighbour only within reach', () => {
    const game = xox.play(xox.newGame(), 'X', 4)!;
    expect(moveAt('xox', game, 100, 8 + 50, 8 + 50)).toBe(0);
    expect(moveAt('xox', game, 100, 8 + 150, 8 + 150)).toBeNull();
    expect(moveAt('xox', game, 100, -40, 50)).toBeNull();
  });

  it('a whole column is the target, a full one is none, far away is a change of mind', () => {
    let game = four.newGame();
    expect(moveAt('four', game, 50, 6 + 120, 10)).toBe(2);
    expect(moveAt('four', game, 50, 6 + 120, 340)).toBe(2);
    expect(moveAt('four', game, 50, -10, 100)).toBe(0);
    expect(moveAt('four', game, 50, -40, 100)).toBeNull();
    expect(moveAt('four', game, 50, 100, 420)).toBeNull();
    expect(landing('four', game, 2)).toBe(37);
    for (let i = 0; i < 6; i++) game = four.play(game, game.turn, 2)!;
    expect(movesOf('four', game)).toEqual([0, 1, 3, 4, 5, 6]);
    expect(moveAt('four', game, 50, 6 + 120, 100)).toBeNull();
  });

  it('reversi answers only where a line closes, on 48 points even when a square is 41', () => {
    const game = reversi.newGame();
    const moves = movesOf('reversi', game);
    expect(moves).toHaveLength(4);
    const move = moves[0]!;
    const middle = { x: 6 + ((move % 8) + 0.5) * 41, y: 6 + (Math.floor(move / 8) + 0.5) * 41 };
    expect(moveAt('reversi', game, 41, middle.x - 23, middle.y - 23)).toBe(move);
    expect(moveAt('reversi', game, 41, middle.x - 25, middle.y)).toBeNull();
    expect(turned('reversi', game, 'X', move)).toHaveLength(1);
  });

  it('plays nothing after the end', () => {
    expect(movesOf('xox', { ...xox.newGame(), winner: 'draw' })).toEqual([]);
  });

  it('names squares as the books do', () => {
    expect([placeName(8, 8, 0), placeName(8, 8, 63), placeName(3, 3, 4)]).toEqual(['a8', 'h1', 'b2']);
  });
});
