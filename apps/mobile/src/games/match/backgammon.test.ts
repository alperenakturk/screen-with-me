import { describe, expect, it } from 'vitest';
import { BACKGAMMON, BAR, newGame, OFF, ROLL } from '@swm/shared/games/backgammon';
import { backgammonShape, barOf, checkerAt, checkerMoves, pointAt, strip, trayOf } from './backgammon.ts';

const CELL = 30;
const middle = (r: { x: number; y: number; w: number; h: number }) => [r.x + r.w / 2, r.y + r.h / 2] as const;

describe('the upright backgammon board', () => {
  it('24 points, two bars and two trays share the board without touching', () => {
    const all = [...Array.from({ length: 24 }, (_, p) => strip(p, 'X', CELL)), barOf('X', 'X', CELL), barOf('O', 'X', CELL), trayOf('X', 'X', CELL), trayOf('O', 'X', CELL)];
    for (const [i, a] of all.entries()) {
      expect(a.x >= 0 && a.y >= 0 && a.x + a.w <= backgammonShape.cols * CELL && a.y + a.h <= backgammonShape.rows * CELL).toBe(true);
      for (const b of all.slice(i + 1)) expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h, `${i}`).toBe(false);
    }
  });

  it('both players have their home at the bottom right', () => {
    expect(strip(0, 'X', CELL)).toEqual(strip(23, 'O', CELL));
    expect(strip(0, 'X', CELL)).toMatchObject({ right: true, y: 12 * CELL });
    expect(strip(23, 'X', CELL)).toMatchObject({ right: false, y: 12 * CELL });
  });

  it('a finger on a point, the bar or the tray finds it; far from all it finds nothing', () => {
    const ids = [0, 5, 6, 11, 12, 23, BAR, OFF];
    for (const id of ids) {
      const r = id === BAR ? barOf('X', 'X', CELL) : id === OFF ? trayOf('X', 'X', CELL) : strip(id, 'X', CELL);
      expect(pointAt(ids, 'X', CELL, ...middle(r))).toBe(id);
    }
    expect(pointAt([0], 'X', CELL, 40, 20)).toBeNull();
    // Beside the only usable point it still counts.
    expect(pointAt([5], 'X', CELL, 250, 8.4 * CELL)).toBe(5);
  });

  it('fifteen checkers stay on their half', () => {
    for (let n = 0; n < 15; n++) expect(checkerAt(3, 'X', CELL, n, 15).x).toBeGreaterThan(5.5 * CELL + CELL / 2 - 1);
  });

  it('every move offered is one the rules take', () => {
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let game = newGame();
    for (let i = 0; i < 400 && game.winner === null; i++) {
      const moves = [...checkerMoves(game)].flatMap(([from, tos]) => tos.map((to) => from * 32 + to));
      const move = moves.length ? moves[i % moves.length]! : ROLL;
      const next = BACKGAMMON.play(game, game.turn, move, random);
      expect(next, `${i}: ${move}`).not.toBeNull();
      game = next as typeof game;
    }
    expect(game.winner).not.toBeNull();
  });
});
