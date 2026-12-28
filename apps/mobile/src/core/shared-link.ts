import { readLink, type Found } from './links.ts';

/** What another app handed over ("Share" → Moviemigo). It waits until there is a room to watch it in. */
export interface Shared { text: string; found: Found; key: number }

/** The field shows what was picked, not the words around it or the marks YouTube hangs on its addresses. */
const shown = (text: string, found: Found): string => (found.kind !== 'video' ? text.trim() : found.short ? `https://youtube.com/shorts/${found.id}` : `https://youtu.be/${found.id}`);

export interface SharedLinks {
  get(): Shared | null;
  /** From the phone: any app can send any text, so it opens nothing by itself but the door of a room, where a tap is asked for. */
  arrived(text: string | null): void;
  clear(): void;
  subscribe(listener: () => void): () => void;
}

export function createSharedLinks({ origin, inRoom, ticket }: { origin: string; inRoom(): boolean; ticket(roomId: string): void }): SharedLinks {
  let shared: Shared | null = null;
  let key = 0;
  const listeners = new Set<() => void>();
  const set = (next: Shared | null) => {
    if (next === shared) return;
    shared = next;
    for (const listener of [...listeners]) listener();
  };
  return {
    get: () => shared,
    arrived(text) {
      const found = text === null ? null : readLink(text, origin);
      if (!text || !found) return;
      if (found.kind === 'room' && !inRoom()) { set(null); return ticket(found.id); }
      set({ text: shown(text, found), found, key: ++key });
    },
    clear: () => set(null),
    subscribe(listener) { listeners.add(listener); return () => { listeners.delete(listener); }; },
  };
}
