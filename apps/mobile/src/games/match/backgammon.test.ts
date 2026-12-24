import { describe, expect, it } from 'vitest';
import { BACKGAMMON, BAR, newGame, OFF, ROLL } from '@swm/shared/games/backgammon';
import { backgammonShape, barOf, checkerAt, checkerMoves, lyingShape, moved, pointAt, strip, trayOf, type Way } from './backgammon.ts';

const CELL = 30;
const UP: Way = { bottom: 'X', cell: CELL, lying: false };
const LYING: Way = { ...UP, lying: true };
const middle = (r: { x: number; y: number; w: number; h: number }) => [r.x + r.w / 2, r.y + r.h / 2] as const;

describe('the backgammon board, upright and lying', () => {
  it.each([[UP, backgammonShape], [LYING, lyingShape]] as const)('24 points, two bars and two trays share the board without touching', (way, shape) => {
    const all = [...Array.from({ length: 24 }, (_, p) => strip(p, way)), barOf('X', way), barOf('O', way), trayOf('X', way), trayOf('O', way)];
    for (const [i, a] of all.entries()) {
      expect(a.x >= 0 && a.y >= 0 && a.x + a.w <= shape.cols * CELL && a.y + a.h <= shape.rows * CELL).toBe(true);
      for (const b of all.slice(i + 1)) expect(a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h, `${i}`).toBe(false);
    }
  });

  it('both players have their home at the bottom right', () => {
    expect(strip(0, UP)).toEqual(strip(23, { ...UP, bottom: 'O' }));
    expect(strip(0, UP)).toMatchObject({ edge: 'right', y: 12 * CELL });
    expect(strip(23, UP)).toMatchObject({ edge: 'left', y: 12 * CELL });
    expect(strip(0, LYING)).toEqual(strip(23, { ...LYING, bottom: 'O' }));
    expect(strip(0, LYING)).toMatchObject({ edge: 'bottom', x: 12 * CELL });
    expect(strip(23, LYING)).toMatchObject({ edge: 'top', x: 12 * CELL });
    expect(trayOf('X', LYING)).toMatchObject({ x: 13 * CELL, y: 5.5 * CELL });
  });

  it('a finger on a point, the bar or the tray finds it; far from all it finds nothing', () => {
    for (const way of [UP, LYING]) {
      const ids = [0, 5, 6, 11, 12, 23, BAR, OFF];
      for (const id of ids) {
        const r = id === BAR ? barOf('X', way) : id === OFF ? trayOf('X', way) : strip(id, way);
        expect(pointAt(ids, way, ...middle(r))).toBe(id);
      }
    }
    expect(pointAt([0], UP, 40, 20)).toBeNull();
    // Beside the only usable point it still counts.
    expect(pointAt([5], UP, 250, 8.4 * CELL)).toBe(5);
  });

  it('fifteen checkers stay on their half', () => {
    for (let n = 0; n < 15; n++) expect(checkerAt(3, UP, n, 15).x).toBeGreaterThan(5.5 * CELL + CELL / 2 - 1);
    for (let n = 0; n < 15; n++) expect(checkerAt(3, LYING, n, 15).y).toBeGreaterThan(5.5 * CELL + CELL / 2 - 1);
  });

  it('what a side has just done can be shown', () => {
    const before = newGame().pts;
    const after = [...before];
    after[23] = 1; after[17] = 1; after[12] = 4; after[7] = 4;
    expect(moved(before, after, 'X')).toEqual({ from: [12, 23], to: new Map([[7, 1], [17, 1]]) });
    expect(moved(before, after, 'O')).toEqual({ from: [], to: new Map() });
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
