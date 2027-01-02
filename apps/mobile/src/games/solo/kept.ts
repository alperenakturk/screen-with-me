import type { PlainStore } from '../../core/stores.ts';

/** A game's save in the phone's store, held open while the game grows. */
export interface Kept<T> {
  value(): T;
  save(): void;
}

/**
 * Somebody else may write or delete it meanwhile ("Move to another phone", "Forget everything"): then theirs counts, and
 * what is held here is read anew instead of being written over it.
 */
export function keep<T>(plain: PlainStore, key: string, load: (raw: string | null) => T): Kept<T> {
  let raw = plain.get(key);
  let value = load(raw);
  const look = () => {
    const now = plain.get(key);
    if (now === raw) return;
    raw = now;
    value = load(now);
  };
  return {
    value() { look(); return value; },
    save() {
      look();
      const next = JSON.stringify(value);
      // A phone without room left plays on.
      try { plain.set(key, next); raw = next; } catch { /* kept in memory */ }
    },
  };
}
