import { describe, expect, it } from 'vitest';
import { checkFleet, SEA_RULES, shipCells, type ShipPlace } from '@swm/shared/games/sea';
import { cellAt, crowded, dropAt, loupeAt, shipAt, stepped, turned } from './touch.ts';

const FLEET: ShipPlace[] = [0, 20, 40, 60, 80].map((at) => ({ at, down: false }));
const CELL = 34;
const middle = (cell: number): [number, number] => [((cell % 10) + 0.5) * CELL, (Math.floor(cell / 10) + 0.5) * CELL];

describe('a finger on the sea', () => {
  it('means the nearest square that can be shot, within reach of a thumb', () => {
    const all = new Set(Array.from({ length: 100 }, (_, i) => i));
    expect(cellAt(all, CELL, ...middle(37))).toBe(37);
    all.delete(37);
    const [x, y] = middle(37);
    expect(cellAt(all, CELL, x + 9, y)).toBe(38);
    expect(cellAt(all, CELL, x, y - 9)).toBe(27);
    // Off the sea: taken back. A little over the edge still counts.
    expect(cellAt(all, CELL, -40, y)).toBeNull();
    expect(cellAt(all, CELL, -5, y)).toBe(30);
  });

  it('takes the ship under it or beside it', () => {
    expect(shipAt(SEA_RULES, FLEET, CELL, ...middle(2))).toEqual({ ship: 0, part: 2 });
    expect(shipAt(SEA_RULES, FLEET, CELL, middle(81)[0], middle(81)[1] + 20)).toEqual({ ship: 4, part: 1 });
    expect(shipAt(SEA_RULES, FLEET, CELL, ...middle(99))).toBeNull();
  });

  it('a ship let go lands on the nearest place that is allowed', () => {
    const next = dropAt(SEA_RULES, FLEET, 4, CELL, 7.2 * CELL, 7.8 * CELL);
    expect(next?.[4]).toEqual({ at: 87, down: false });
    expect(checkFleet(SEA_RULES, next!)).not.toBeNull();
    // Beside another ship is not allowed: one row further.
    const pushed = dropAt(SEA_RULES, FLEET, 4, CELL, 0, 3.1 * CELL);
    expect(pushed === null || checkFleet(SEA_RULES, pushed) !== null).toBe(true);
    expect(dropAt(SEA_RULES, FLEET, 4, CELL, 40 * CELL, 0)).toBeNull();
  });

  it('a ship never jumps far: held where nothing near is allowed it goes back, and the screen says why', () => {
    // Two rows around a ship of 5 at the edge are taken; the place under the finger is beside others.
    const tight: ShipPlace[] = [{ at: 0, down: false }, { at: 20, down: false }, { at: 40, down: false }, { at: 60, down: false }, { at: 80, down: false }];
    for (let row = 0; row < 10; row += 0.5) for (let col = 0; col < 9; col += 0.5) {
      const next = dropAt(SEA_RULES, tight, 4, CELL, col * CELL, row * CELL);
      const at = next?.[4]!.at;
      if (at !== undefined) expect(Math.hypot(Math.floor(at / 10) - row, (at % 10) - col)).toBeLessThanOrEqual(2);
    }
    expect(crowded(SEA_RULES, tight, 4, CELL, 0, 3 * CELL)).toBe(true);
    expect(dropAt(SEA_RULES, tight, 4, CELL, 0, 3 * CELL)).toBeNull();
    expect(crowded(SEA_RULES, tight, 4, CELL, 7 * CELL, 8 * CELL)).toBe(false);
    // Off the sea is not beside another ship.
    expect(crowded(SEA_RULES, tight, 4, CELL, 40 * CELL, 0)).toBe(false);
  });

  it('a tap turns a ship around the square touched, or not at all', () => {
    const next = turned(SEA_RULES, FLEET, { ship: 4, part: 0 });
    expect(next?.[4]!.down).toBe(true);
    expect(checkFleet(SEA_RULES, next!)).not.toBeNull();
    const alone: ShipPlace[] = [{ at: 44, down: false }, ...[0, 6, 90, 97].map((at) => ({ at, down: false }))];
    expect(checkFleet(SEA_RULES, alone)).not.toBeNull();
    expect(shipCells(SEA_RULES, 5, turned(SEA_RULES, alone, { ship: 0, part: 2 })![0]!)).toContain(46);
  });
});

describe('a ship without a finger', () => {
  it('goes one place on, and over what stands in its way', () => {
    expect(stepped(SEA_RULES, FLEET, 4, 0, 1)?.[4]).toEqual({ at: 81, down: false });
    expect(stepped(SEA_RULES, FLEET, 4, 0, -1)).toBeNull();
    // The ship of 3 in row 7 is in the way, and nothing may touch it.
    const next = stepped(SEA_RULES, FLEET, 4, -1, 0);
    expect(next === null || checkFleet(SEA_RULES, next) !== null).toBe(true);
    expect(stepped(SEA_RULES, FLEET.map((p, i) => (i === 4 ? { at: 88, down: false } : p)), 4, -1, 0)?.[4]).toEqual({ at: 78, down: false });
  });
});

describe('the enlarged water', () => {
  it('stands beside the finger, never under it, always on the screen', () => {
    for (const [w, h] of [[351, 531], [375, 667], [390, 844], [844, 390], [820, 1180]] as const) for (let x = 0; x <= w; x += 13) for (let y = 60; y <= h; y += 17) {
      const size = { w: 138, h: 166 };
      const p = loupeAt({ x, y }, size, { x: 0, y: 0, w, h });
      expect(p.x >= 0 && p.y >= 0 && p.x + size.w <= w && p.y + size.h <= h, `${w} ${h} ${x} ${y}`).toBe(true);
      const dx = Math.max(p.x - x, x - p.x - size.w, 0);
      const dy = Math.max(p.y - y, y - p.y - size.h, 0);
      expect(Math.max(dx, dy), `${w} ${h} ${x} ${y}`).toBeGreaterThanOrEqual(26);
    }
  });
});
