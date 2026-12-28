import type { PlainStore } from './stores.ts';

/** A switch of this phone that is on until somebody turns it off: a room's party lights (the room and everybody else keep theirs), "Hold a hand". */
export interface Glow { get(): boolean; set(on: boolean): void; subscribe(listener: () => void): () => void; /** The phone has been wiped. */ clear(): void }

export function createGlow(plain: PlainStore, key = 'party-lights'): Glow {
  let on = plain.get(key) !== 'off';
  const listeners = new Set<() => void>();
  const tell = (next: boolean) => { on = next; for (const listener of [...listeners]) listener(); };
  return {
    get: () => on,
    set(next) {
      tell(next);
      try { plain.set(key, next ? 'on' : 'off'); } catch { /* A full phone: it counts until the app is closed. */ }
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    clear: () => tell(true),
  };
}
