/**
 * Moving a piece, by two taps or by dragging: a tap on a piece picks it up, a tap on a lit place puts it there; or the
 * finger takes it along and lets go over the place. Ids are the game's own (squares, points); what a finger is on says
 * `hit`, asked only for places that mean something now.
 */
export interface Grip {
  /** From every piece that can move to where it can go. */
  moves: ReadonlyMap<number, readonly number[]>;
  hit(ids: readonly number[], x: number, y: number): number | null;
}

export interface Hold {
  /** The piece picked up. */
  picked: number | null;
  /** Where the finger came down, while it is down. */
  down: { x: number; y: number; again: boolean } | null;
  /** The finger takes the piece along. */
  drag: { x: number; y: number } | null;
  /** The place it would go to if the finger were lifted now. */
  over: number | null;
}

/** A finger that rests still moves this much. */
const REST = 8;
export const EMPTY: Hold = { picked: null, down: null, drag: null, over: null };

const goals = (grip: Grip, picked: number | null) => (picked === null ? [] : grip.moves.get(picked) ?? []);

export function press(grip: Grip, hold: Hold, x: number, y: number): Hold {
  const to = goals(grip, hold.picked);
  const at = grip.hit([...to, ...grip.moves.keys()], x, y);
  if (at === null) return EMPTY;
  // A place that is a goal is a goal, also where another of my pieces could be meant.
  if (to.includes(at)) return { ...hold, down: { x, y, again: false }, over: at };
  return { picked: at, down: { x, y, again: at === hold.picked }, drag: null, over: null };
}

export function slide(grip: Grip, hold: Hold, x: number, y: number): Hold {
  if (!hold.down || hold.picked === null) return hold;
  if (!hold.drag && Math.hypot(x - hold.down.x, y - hold.down.y) < REST) return hold;
  return { ...hold, drag: { x, y }, over: grip.hit(goals(grip, hold.picked), x, y) };
}

/** `play`: the move made by lifting the finger. A piece let go nowhere returns and stays picked up. */
export function lift(hold: Hold): { hold: Hold; play: { from: number; to: number } | null } {
  if (hold.picked !== null && hold.down && hold.over !== null) return { hold: EMPTY, play: { from: hold.picked, to: hold.over } };
  if (hold.down?.again && !hold.drag) return { hold: EMPTY, play: null };
  return { hold: { picked: hold.picked, down: null, drag: null, over: null }, play: null };
}
