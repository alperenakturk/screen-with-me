import type { PlainStore } from './stores.ts';

/** Whether this phone shows a room's party lights at all; the room itself and everybody else keep theirs. */
export interface Glow { get(): boolean; set(on: boolean): void; subscribe(listener: () => void): () => void; /** The phone has been wiped. */ clear(): void }

const KEY = 'party-lights';

export function createGlow(plain: PlainStore): Glow {
  let on = plain.get(KEY) !== 'off';
  const listeners = new Set<() => void>();
  const tell = (next: boolean) => { on = next; for (const listener of [...listeners]) listener(); };
  return {
    get: () => on,
    set(next) {
      tell(next);
      try { plain.set(KEY, next ? 'on' : 'off'); } catch { /* A full phone: it counts until the app is closed. */ }
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    clear: () => tell(true),
  };
}
