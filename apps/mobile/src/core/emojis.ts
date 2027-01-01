import { HAND_REACTIONS, handInTone, isStickerData, SKIN_TONES, type Reaction } from '@swm/shared/protocol';
import type { PlainStore } from './stores.ts';

/** So many of my own stay on this phone, as in a browser; the oldest goes when another one comes. */
export const KEPT_MAX = 12;
const KEY = 'my-emojis';

/** My own emojis (card APP56): kept on this phone only. A room gets one when I put it there, never by itself. */
export interface Emojis { /** The newest first. */ get(): readonly string[]; keep(data: string): void; drop(data: string): void; subscribe(listener: () => void): () => void; /** The phone has been wiped. */ clear(): void }

export function createEmojis(plain: PlainStore): Emojis {
  let all: readonly string[] = read(plain.get(KEY));
  const listeners = new Set<() => void>();
  const tell = (next: readonly string[]) => { all = next; for (const listener of [...listeners]) listener(); };
  const write = (next: readonly string[]) => {
    tell(next);
    try { plain.set(KEY, JSON.stringify(next)); } catch { /* A full phone: they stay until the app is closed. */ }
  };
  return {
    get: () => all,
    keep: (data) => write([data, ...all.filter((one) => one !== data)].slice(0, KEPT_MAX)),
    drop: (data) => write(all.filter((one) => one !== data)),
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    clear: () => tell([]),
  };
}

function read(kept: string | null): string[] {
  try {
    const all: unknown = JSON.parse(kept ?? '[]');
    return Array.isArray(all) ? all.filter(isStickerData).slice(0, KEPT_MAX) : [];
  } catch { return []; }
}

const HANDS: ReadonlySet<string> = new Set(HAND_REACTIONS);
/** A hand in the colour I chose (`tone`: its place among `SKIN_TONES`). */
export const toned = (emoji: string, tone: number): string => (HANDS.has(emoji) ? handInTone(emoji, SKIN_TONES[tone] ?? '') : emoji);
/** The choices as they are kept. */
export const TONES = SKIN_TONES.map((_, i) => String(i));

/** The room writes one of its own emojis as `s:` and its id, everything else as it looks. */
export const OWN = 's:';
export const reactOf = (key: string): { emoji: Reaction } | { sticker: string } => (key.startsWith(OWN) ? { sticker: key.slice(OWN.length) } : { emoji: key as Reaction });

export type RoomEmojis = ReadonlyMap<string, { data: string; mine: boolean }>;
export type OwnCell = { kind: 'add' } | { kind: 'room'; id: string; data: string; /** I may take it out of the room. */ may: boolean } | { kind: 'kept'; data: string };

/** Eight to a page: a new one, what the room has, and what I keep and the room does not have. */
export function ownPages(room: RoomEmojis, kept: readonly string[], { me: host, add }: { /** The room is mine. */ me: boolean; add: boolean }): OwnCell[][] {
  const there = new Set([...room.values()].map((one) => one.data));
  const all: OwnCell[] = [
    ...(add ? [{ kind: 'add' as const }] : []),
    ...[...room].map(([id, { data, mine }]) => ({ kind: 'room' as const, id, data, may: host || mine })),
    ...kept.filter((data) => !there.has(data)).map((data) => ({ kind: 'kept' as const, data })),
  ];
  return Array.from({ length: Math.ceil(all.length / 8) }, (_, i) => all.slice(i * 8, (i + 1) * 8));
}
