import { checkFleet, nearestPlace, shipCells, type SeaRules, type ShipPlace } from '@swm/shared/games/sea';
import type { Rect } from '../../layout/room-layout.ts';

/** A thumb is wider than a square of a phone's sea: this far beside it still counts. */
export const REACH = 24;

/** How far a point is from a square, and from its middle. */
function far(size: number, cell: number, x: number, y: number, side = 10): [number, number] {
  const left = (cell % side) * size;
  const top = Math.floor(cell / side) * size;
  const dx = Math.max(left - x, x - left - size, 0);
  const dy = Math.max(top - y, y - top - size, 0);
  return [Math.hypot(dx, dy), Math.hypot(left + size / 2 - x, top + size / 2 - y)];
}

/** The square of `cells` a finger at (`x`, `y`) on the sea means. */
export function cellAt(cells: Iterable<number>, size: number, x: number, y: number, side = 10): number | null {
  let best: number | null = null;
  let least: [number, number] = [REACH, Infinity];
  for (const cell of cells) {
    const d = far(size, cell, x, y, side);
    if (d[0] > least[0] || (d[0] === least[0] && d[1] >= least[1])) continue;
    best = cell;
    least = d;
  }
  return best;
}

export interface Hold { ship: number; /** Which of its squares, from the top or the left. */ part: number }

export function shipAt(rules: SeaRules, fleet: readonly ShipPlace[], size: number, x: number, y: number): Hold | null {
  const parts = fleet.map((place, i) => shipCells(rules, rules.fleet[i]!, place) ?? []);
  const cell = cellAt(parts.flat(), size, x, y, rules.size);
  const ship = cell === null ? -1 : parts.findIndex((cells) => cells.includes(cell));
  return ship < 0 ? null : { ship, part: parts[ship]!.indexOf(cell!) };
}

const moved = (fleet: readonly ShipPlace[], ship: number, place: ShipPlace | null): ShipPlace[] | null => place && fleet.map((p, i) => (i === ship ? place : p));

/** Further than this many squares a ship let go would seem to jump. */
const NEAR = 2;

/** The fleet once this ship is let go with its corner at (`x`, `y`): at the nearest place that is allowed, if one is near. */
export const dropAt = (rules: SeaRules, fleet: readonly ShipPlace[], ship: number, size: number, x: number, y: number): ShipPlace[] | null =>
  moved(fleet, ship, nearestPlace(rules, fleet, ship, y / size, x / size, fleet[ship]!.down, NEAR));

/** The ship is held over the sea, but on or beside another one. */
export function crowded(rules: SeaRules, fleet: readonly ShipPlace[], ship: number, size: number, x: number, y: number): boolean {
  const [row, col] = [Math.round(y / size), Math.round(x / size)];
  if (row < 0 || col < 0 || row >= rules.size || col >= rules.size) return false;
  const place = { at: row * rules.size + col, down: fleet[ship]!.down };
  return shipCells(rules, rules.fleet[ship]!, place) !== null && checkFleet(rules, moved(fleet, ship, place)!) === null;
}

/** The fleet once this ship is turned around the square held; `null`: it has no room to. */
export function turned(rules: SeaRules, fleet: readonly ShipPlace[], { ship, part }: Hold): ShipPlace[] | null {
  const { at, down } = fleet[ship]!;
  const step = down ? part : -part;
  // The held square stays: the first one moves from beside it to above it, or back.
  const row = Math.floor(at / rules.size) + step;
  const col = (at % rules.size) - step;
  return moved(fleet, ship, nearestPlace(rules, fleet, ship, row, col, !down));
}

/** The fleet with this ship one place further, over whatever stands in the way; for a hand that does not drag. */
export function stepped(rules: SeaRules, fleet: readonly ShipPlace[], ship: number, down: number, right: number): ShipPlace[] | null {
  const { at, down: lies } = fleet[ship]!;
  for (let k = 1; k < rules.size; k++) {
    const row = Math.floor(at / rules.size) + k * down;
    const col = (at % rules.size) + k * right;
    if (row < 0 || col < 0 || row >= rules.size || col >= rules.size) return null;
    const next = moved(fleet, ship, { at: row * rules.size + col, down: lies })!;
    if (checkFleet(rules, next)) return next;
  }
  return null;
}

const GAP = 34;
/** Where the enlarged water stands: above the finger, or beside it where there is no room above. */
export function loupeAt(finger: { x: number; y: number }, { w, h }: { w: number; h: number }, room: Rect): { x: number; y: number } {
  const within = (at: number, from: number, to: number) => Math.max(from, Math.min(to, at));
  const x = (at: number) => within(at, room.x, room.x + room.w - w);
  if (finger.y - GAP - h >= room.y) return { x: x(finger.x - w / 2), y: finger.y - GAP - h };
  const left = finger.x - room.x > room.x + room.w - finger.x;
  return { x: x(left ? finger.x - GAP - w : finger.x + GAP), y: within(finger.y - h * 0.7, room.y, room.y + room.h - h) };
}
