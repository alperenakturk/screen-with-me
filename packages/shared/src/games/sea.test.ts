import { describe, expect, it } from 'vitest';
import {
  SEA_RULES,
  around,
  botShot,
  seaShipsVisible,
  checkFleet,
  fleetSunk,
  knownEmpty,
  nearestPlace,
  parseSeaMessage,
  randomFleet,
  seaClock,
  shipCells,
  shotResult,
  sunkShips,
  type SeaView,
  type ShipPlace,
} from './sea.ts';

/** A seeded random source (so the tests repeat). */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x1_0000_0000;
  };
}

const R = SEA_RULES;
/** Ships along rows 0, 2, 4, 6, 8 from column 0: valid with gaps between them. */
const ROWS: ShipPlace[] = R.fleet.map((_, i) => ({ at: i * 2 * R.size, down: false }));

describe('sea battle rules', () => {
  it('lays a ship along a row or down a column, never off the sea', () => {
    expect(shipCells(R, 3, { at: 0, down: false })).toEqual([0, 1, 2]);
    expect(shipCells(R, 3, { at: 0, down: true })).toEqual([0, 10, 20]);
    expect(shipCells(R, 3, { at: 8, down: false })).toBeNull();
    expect(shipCells(R, 3, { at: 80, down: true })).toBeNull();
    expect(shipCells(R, 2, { at: 100, down: false })).toBeNull();
  });

  it('finds the cells around a cell, fewer at the edges', () => {
    expect(around(10, 0).sort((a, b) => a - b)).toEqual([1, 10, 11]);
    expect(around(10, 55)).toHaveLength(8);
  });

  it('accepts a fleet with gaps and refuses overlap, touching and the wrong count', () => {
    expect(checkFleet(R, ROWS)).toHaveLength(5);
    const overlap = [...ROWS];
    overlap[1] = { at: 0, down: true };
    expect(checkFleet(R, overlap)).toBeNull();
    const touching = [...ROWS];
    touching[1] = { at: 10, down: false }; // right under the first ship
    expect(checkFleet(R, touching)).toBeNull();
    const corner = [...ROWS];
    corner[1] = { at: 15, down: false }; // touches the first ship (cells 0–4) at the corner 4 / 15
    expect(checkFleet(R, corner)).toBeNull();
    expect(checkFleet({ ...R, touch: true }, touching)).not.toBeNull();
    expect(checkFleet(R, ROWS.slice(1))).toBeNull();
  });

  it('SB2: a dragged ship snaps to the nearest spot that fits, or nowhere', () => {
    // The 2-ship let go half off the right edge: one cell back onto the sea.
    expect(nearestPlace(R, ROWS, 4, 8, 9, false)).toEqual({ at: 88, down: false });
    // Turned down at the right edge: it fits where it is.
    expect(nearestPlace(R, ROWS, 4, 7, 9, true)).toEqual({ at: 79, down: true });
    // Squeezed between the first two ships: nothing fits within reach.
    expect(nearestPlace(R, ROWS, 4, 1, 0, false)).toBeNull();
    // Every answer is a valid fleet.
    const p = nearestPlace(R, ROWS, 2, 5, 5, true)!;
    expect(checkFleet(R, ROWS.map((q, i) => (i === 2 ? p : q)))).not.toBeNull();
  });
  it('always makes a valid random fleet', () => {
    const random = seeded(7);
    for (let i = 0; i < 200; i++) expect(checkFleet(R, randomFleet(R, random))).not.toBeNull();
  });

  it('tells a miss, a hit and a sinking, and when the fleet is gone', () => {
    const ships = checkFleet(R, ROWS)!;
    expect(shotResult(ships, [], 9)).toBe('miss');
    expect(shotResult(ships, [], 80)).toBe('hit');
    expect(shotResult(ships, [80], 81)).toBe('sunk');
    expect(sunkShips(ships, [80, 81])).toEqual([4]);
    const everything = ships.flat();
    expect(fleetSunk(ships, everything.slice(1))).toBe(false);
    expect(fleetSunk(ships, everything)).toBe(true);
  });

  it('knows the water around a sunk ship is empty when ships may not touch', () => {
    const view: SeaView = { shots: [[80, 1], [81, 1]], sunk: [[80, 81]] };
    const empty = knownEmpty(R, view);
    expect(empty.has(70)).toBe(true);
    expect(empty.has(82)).toBe(true);
    expect(empty.has(80)).toBe(false);
    expect(knownEmpty({ ...R, touch: true }, view).size).toBe(0);
  });
});

describe('Stub at sea', () => {
  it('never shoots the same cell twice or water known to be empty', () => {
    for (const level of [1, 2] as const) {
      const random = seeded(level);
      const view: SeaView = { shots: [[80, 1], [81, 1], [0, 0]], sunk: [[80, 81]] };
      const blocked = knownEmpty(R, view);
      for (let i = 0; i < 50; i++) {
        const cell = botShot(R, view, level, random);
        expect([0, 80, 81].includes(cell)).toBe(false);
        expect(blocked.has(cell)).toBe(false);
      }
    }
  });

  it('follows an open hit to a cell next to it', () => {
    for (const level of [1, 2] as const) {
      const cell = botShot(R, { shots: [[44, 1]], sunk: [] }, level, seeded(3));
      expect([34, 54, 43, 45]).toContain(cell);
    }
  });

  it('keeps to the line of two hits (medium)', () => {
    const cell = botShot(R, { shots: [[44, 1], [45, 1]], sunk: [] }, 2, seeded(5));
    expect([43, 46]).toContain(cell);
  });

  it('sinks a whole random fleet in a fair number of shots (medium beats easy on average)', () => {
    const shotsToWin = (level: 1 | 2, seed: number) => {
      const random = seeded(seed);
      const ships = checkFleet(R, randomFleet(R, random))!;
      const fired: [number, 0 | 1][] = [];
      for (let n = 0; n < 100; n++) {
        const sunk = sunkShips(ships, fired.map(([c]) => c)).map((i) => ships[i]!);
        if (sunk.length === ships.length) return n;
        const cell = botShot(R, { shots: fired, sunk }, level, random);
        fired.push([cell, ships.some((s) => s.includes(cell)) ? 1 : 0]);
      }
      return 100;
    };
    let easy = 0;
    let medium = 0;
    for (let seed = 1; seed <= 12; seed++) {
      easy += shotsToWin(1, seed);
      medium += shotsToWin(2, seed);
    }
    expect(medium / 12).toBeLessThan(70);
    expect(medium).toBeLessThan(easy);
  });
});

describe('sea battle messages', () => {
  it('copies good messages and refuses bad ones', () => {
    expect(parseSeaMessage(JSON.stringify({ t: 'shot', cell: 42 }))).toEqual({ t: 'shot', cell: 42 });
    expect(parseSeaMessage(JSON.stringify({ t: 'shot', cell: 100 }))).toBeNull();
    expect(parseSeaMessage(JSON.stringify({ t: 'shot', cell: 4.5 }))).toBeNull();
    expect(parseSeaMessage(JSON.stringify({ t: 'place', ships: ROWS }))).toEqual({ t: 'place', ships: ROWS });
    expect(parseSeaMessage(JSON.stringify({ t: 'place', ships: ROWS.slice(1) }))).toBeNull();
    expect(parseSeaMessage(JSON.stringify({ t: 'ready', on: 'yes' }))).toBeNull();
    expect(parseSeaMessage(JSON.stringify({ t: 'bot', level: 3 }))).toBeNull();
    expect(parseSeaMessage(JSON.stringify({ t: 'lab', op: 'reveal' }))).toEqual({ t: 'lab', op: 'reveal' });
    expect(parseSeaMessage('not json')).toBeNull();
    const hello = parseSeaMessage(JSON.stringify({ t: 'hello', v: 1, name: 'Alex', cid: 'c'.repeat(32), extra: 1 }));
    expect(hello).toEqual({ t: 'hello', v: 1, name: 'Alex', cid: 'c'.repeat(32) });
  });
});

// GMP (owner, 15 Nov 2026): watchers see every ship live; a player only their own; everyone at the end.
describe('SB2: the shooter\'s live aim', () => {
  it('copies an aim (a cell or none) and refuses a bad one', () => {
    expect(parseSeaMessage(JSON.stringify({ t: 'aim', target: 2, cell: 37, x: 1 }))).toEqual({ t: 'aim', target: 2, cell: 37 });
    expect(parseSeaMessage(JSON.stringify({ t: 'aim', target: 0, cell: null }))).toEqual({ t: 'aim', target: 0, cell: null });
    expect(parseSeaMessage(JSON.stringify({ t: 'aim', target: 6, cell: 1 }))).toBeNull();
    expect(parseSeaMessage(JSON.stringify({ t: 'aim', target: 1, cell: 100 }))).toBeNull();
    expect(parseSeaMessage(JSON.stringify({ t: 'aim', target: 1 }))).toBeNull();
    expect(parseSeaMessage(JSON.stringify({ t: 'aim', target: '1', cell: 3 }))).toBeNull();
  });
});

describe('who sees the ships', () => {
  it('a player sees only their own sea\'s ships while the game goes on', () => {
    expect(seaShipsVisible(0, 0, false, false)).toBe(true);
    expect(seaShipsVisible(0, 1, false, false)).toBe(false);
    expect(seaShipsVisible(1, 0, false, false)).toBe(false);
  });
  it('a seated player never gets the watcher view, even if marked as a watcher by mistake', () => {
    expect(seaShipsVisible(0, 1, true, false)).toBe(false);
  });
  it('a watcher (no seat) sees every ship live', () => {
    expect(seaShipsVisible(-1, 0, true, false)).toBe(true);
    expect(seaShipsVisible(-1, 1, true, false)).toBe(true);
  });
  it('a connection that has not said hello yet sees no ship', () => {
    expect(seaShipsVisible(-1, 0, false, false)).toBe(false);
  });
  it('everyone sees every ship once the game is over', () => {
    expect(seaShipsVisible(0, 1, false, true)).toBe(true);
    expect(seaShipsVisible(-1, 1, false, true)).toBe(true);
  });
});

describe('GMP b: Sea Battle for 2–6', () => {
  it('turns go round the seats still afloat', async () => {
    const { nextAlive } = await import('./sea.ts');
    expect(nextAlive([true, true, true], 0)).toBe(1);
    expect(nextAlive([true, false, true], 0)).toBe(2);
    expect(nextAlive([true, false, true], 2)).toBe(0);
    expect(nextAlive([false, true, false, false, true, true], 5)).toBe(1);
    expect(nextAlive([true, false, false], 0)).toBe(0);
  });

  it('places: the last fleet afloat first, then the last one sunk', async () => {
    const { seaRanks } = await import('./sea.ts');
    // Seats 3, 0, 1 sank in that order (seat 4 empty); seat 2 won.
    expect(seaRanks(5, 2, [3, 0, 1])).toEqual([3, 2, 1, 4, 0]);
    expect(seaRanks(2, 1, [0])).toEqual([2, 1]);
  });

  it('a shot names its target seat; a bad target is refused', async () => {
    const { parseSeaMessage } = await import('./sea.ts');
    expect(parseSeaMessage(JSON.stringify({ t: 'shot', cell: 5, target: 3 }))).toEqual({ t: 'shot', cell: 5, target: 3 });
    expect(parseSeaMessage(JSON.stringify({ t: 'shot', cell: 5 }))).toEqual({ t: 'shot', cell: 5 });
    expect(parseSeaMessage(JSON.stringify({ t: 'shot', cell: 5, target: 6 }))).toBeNull();
    expect(parseSeaMessage(JSON.stringify({ t: 'shot', cell: 5, target: -1 }))).toBeNull();
  });
});

describe('G9-5: a player who is here but does not play', () => {
  const person = { bot: false, afloat: true, here: true };
  const stub = { ...person, bot: true };
  it('the clock runs while somebody else waits for the turn', () => {
    expect(seaClock([person, person], 0, 0)).toBe('run');
    expect(seaClock([person, person], 1, 1)).toBe('run');
    expect(seaClock([person, null, person], 2, 0)).toBe('run');
  });
  it('nobody waits: Stub does not, nor somebody who has left, has sunk or was never there', () => {
    expect(seaClock([person, stub], 0, 0)).toBe('off');
    expect(seaClock([person, stub], 1, 0)).toBe('off');
    expect(seaClock([person, { ...person, here: false }], 0, 0)).toBe('off');
    expect(seaClock([person, { ...person, afloat: false }, null], 0, 0)).toBe('off');
  });
  it('somebody who has left is not waited for either: their turn runs out too', () => {
    expect(seaClock([{ ...person, here: false }, person], 0, 0)).toBe('run');
  });
  it('everybody\'s turn ran out in a row: the clock sleeps, so a forgotten table does nothing', () => {
    expect(seaClock([person, person], 0, 2)).toBe('asleep');
    expect(seaClock([person, person, person], 0, 2)).toBe('run');
    expect(seaClock([person, person, { ...person, afloat: false }], 0, 2)).toBe('asleep');
  });
  it('messages: start the clock again, and the lab\'s "this minute is over"', () => {
    expect(parseSeaMessage(JSON.stringify({ t: 'wake', x: 1 }))).toEqual({ t: 'wake' });
    expect(parseSeaMessage(JSON.stringify({ t: 'lab', op: 'idle' }))).toEqual({ t: 'lab', op: 'idle' });
  });
});
