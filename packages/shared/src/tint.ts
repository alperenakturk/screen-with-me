/** Card APP12: every person of a room has a colour for their name, the same on every screen. The room hands out a number; what it looks like is each client's own. */
export const TINTS = 8;

/** The colour for somebody new: the one the fewest of those `here` have, looked for from the next in turn on (`given` = how many the room has handed out). */
export function pickTint(here: readonly number[], given: number): number {
  const taken = (tint: number) => here.filter((one) => one === tint).length;
  const inTurn = Array.from({ length: TINTS }, (_, i) => (given + i) % TINTS);
  return inTurn.reduce((best, tint) => (taken(tint) < taken(best) ? tint : best));
}
