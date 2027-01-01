import type { PlainStore } from './stores.ts';

/** One of several steps, kept on this phone. */
export interface Choice<T extends string> { get(): T; set(next: T): void; subscribe(listener: () => void): () => void; /** The phone has been wiped. */ clear(): void }

/** `start`: what counts until somebody chooses, and for a word this version does not know (a switch of before said "on"). */
export function createChoice<T extends string>(plain: PlainStore, key: string, all: readonly T[], start: T): Choice<T> {
  const kept = plain.get(key);
  let now = all.find((one) => one === kept) ?? start;
  const listeners = new Set<() => void>();
  const tell = (next: T) => { now = next; for (const listener of [...listeners]) listener(); };
  return {
    get: () => now,
    set(next) {
      tell(next);
      try { plain.set(key, next); } catch { /* A full phone: it counts until the app is closed. */ }
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    clear: () => tell(start),
  };
}
