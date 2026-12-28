/**
 * Card APP18: "first time here". A room remembers which browsers and phones have been in it, by a scrambled code, and
 * when each first came. So the others see that a "Sam" on a phone the room has never seen is new here. It says nothing
 * about who anybody is.
 */
export interface Known {
  /** Since when the room knows everybody who comes. */
  from: number;
  /** When each first came. */
  seen: Record<string, number>;
}

/** So many are remembered; the oldest go first. */
export const KNOWN_MAX = 200;
/** One evening: so long somebody stays "new", and on a room's own first evening nobody is. */
export const EVENING_MS = 6 * 3_600_000;
/** A saved room lives so long after the last visit: whoever has not come in this time is new to it anyway. */
export const LEARN_MS = 30 * 86_400_000;

/** `old`: the room had visitors before it began to remember them. The same object when nothing changes. */
export function meet(known: Known | null, code: string, now: number, old: boolean): Known {
  if (known && Object.hasOwn(known.seen, code)) return known;
  const before = known ?? { from: old ? now + LEARN_MS : now, seen: {} };
  const kept = Object.entries(before.seen).slice(-(KNOWN_MAX - 1));
  return { from: before.from, seen: Object.fromEntries([...kept, [code, now]]) };
}

/** Whoever comes now and has never been here. With a full memory nobody can tell. */
export function isNew(known: Known | null, code: string, now: number): boolean {
  return known !== null && !Object.hasOwn(known.seen, code) && now - known.from >= EVENING_MS && Object.keys(known.seen).length < KNOWN_MAX;
}

/** Whoever is here, on their first evening in this room. */
export function firstHere(known: Known, code: string, now: number): boolean {
  const at = Object.hasOwn(known.seen, code) ? known.seen[code]! : null;
  return at !== null && now - at < EVENING_MS && at - known.from >= EVENING_MS && Object.keys(known.seen).length < KNOWN_MAX;
}
