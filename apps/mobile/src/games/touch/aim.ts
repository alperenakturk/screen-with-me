/** A place a finger can mean right now: its number for the game and its middle. */
export interface Place { id: number; x: number; y: number }

/** Half of 48, the smallest thing a thumb hits surely. */
export const REACH = 24;

/**
 * Which place a touch means: the nearest usable one, if the touch is within `reach` of its middle (across and up).
 * Squares of a board are smaller than a thumb, but only a few can be used at any moment; each of those answers on 48
 * points, and between two neighbours the nearer one wins.
 */
export function aim(places: readonly Place[], x: number, y: number, reach = REACH): number | null {
  let best: number | null = null;
  let least = Infinity;
  for (const p of places) {
    const dx = Math.abs(p.x - x);
    const dy = Math.abs(p.y - y);
    if (dx > reach || dy > reach) continue;
    const far = dx * dx + dy * dy;
    if (far < least) { least = far; best = p.id; }
  }
  return best;
}
