import { cleanName, isAvatar, personOf, ROOM_ID_PATTERN, SYSTEM_MEMBER_ID, type Avatar, type Member } from './protocol.ts';

/** Where it is kept: the phone's own store, or one room's key in a browser. */
export interface BlockStore { get(key: string): string | null; set(key: string, value: string): void }

/**
 * "Block for me": whom this phone no longer shows. It stays on the phone; neither the room nor the other person hears of
 * it. The room's key for a person changes with their name, their place in the room does not, so both are remembered, and
 * whichever is new is added as long as the other still fits. Keys count in one room only, and so does a block.
 */
export interface Blocked { room: string; name: string; avatar: Avatar | null; at: number; keys: readonly string[] }

export interface RoomBlocks {
  has(who: Member): boolean;
  add(who: Member): void;
  remove(who: Member): void;
  /** Everybody the room knows of, those who are there and those who wrote something: remembers new keys of people who are blocked. */
  meet(people: readonly Member[]): void;
  subscribe(listener: () => void): () => void;
}

export interface Blocks {
  /** Newest first. */
  list(): readonly Blocked[];
  room(id: string): RoomBlocks;
  remove(one: Blocked): void;
  /** The phone has been wiped. */
  clear(): void;
  subscribe(listener: () => void): () => void;
}

const KEY = 'blocks';
const MOST = 200;
/** Of one person: the first ones and the newest ones. */
const FIRST_KEYS = 4;
const LAST_KEYS = 36;
const KEY_MAX = 120;

const keysOf = (who: Member) => [personOf(who), `i:${who.id}`].map((key) => key.slice(0, KEY_MAX));
const cut = (keys: readonly string[]) => (keys.length > FIRST_KEYS + LAST_KEYS ? [...keys.slice(0, FIRST_KEYS), ...keys.slice(-LAST_KEYS)] : keys);

function read(plain: BlockStore): Blocked[] {
  let data: unknown;
  try { data = JSON.parse(plain.get(KEY) ?? '[]'); } catch { return []; }
  if (!Array.isArray(data)) return [];
  return data.flatMap((raw: unknown): Blocked[] => {
    if (typeof raw !== 'object' || raw === null) return [];
    const { room, name, avatar, at, keys } = raw as Record<string, unknown>;
    const clean = cleanName(name);
    const known = Array.isArray(keys) ? keys.filter((k): k is string => typeof k === 'string' && k.length <= KEY_MAX) : [];
    if (typeof room !== 'string' || !ROOM_ID_PATTERN.test(room) || !clean || typeof at !== 'number' || !Number.isFinite(at) || known.length === 0) return [];
    return [{ room, name: clean, avatar: isAvatar(avatar) ? avatar : null, at, keys: cut(known) }];
  }).slice(0, MOST);
}

export function createBlocks(plain: BlockStore, now: () => number = Date.now): Blocks {
  let all: readonly Blocked[] = read(plain);
  const listeners = new Set<{ room: string | null; tell: () => void }>();

  const save = (next: readonly Blocked[]) => {
    all = next;
    // A full phone: the list counts until the app is closed.
    try { plain.set(KEY, JSON.stringify(next)); } catch { /* see above */ }
  };
  const tell = (room: string | null) => { for (const one of [...listeners]) if (one.room === null || room === null || one.room === room) one.tell(); };
  const listen = (room: string | null, listener: () => void) => {
    const entry = { room, tell: listener };
    listeners.add(entry);
    return () => void listeners.delete(entry);
  };
  const find = (room: string, who: Member) => {
    const keys = keysOf(who);
    return all.find((one) => one.room === room && one.keys.some((key) => keys.includes(key)));
  };

  return {
    list: () => all,
    room: (room) => ({
      has: (who) => all.length > 0 && find(room, who) !== undefined,
      add(who) {
        if (who.id === SYSTEM_MEMBER_ID) return;
        const before = find(room, who);
        const keys = cut([...new Set([...(before?.keys ?? []), ...keysOf(who)])]);
        save([{ room, name: who.name, avatar: who.avatar ?? null, at: now(), keys }, ...all.filter((one) => one !== before)].slice(0, MOST));
        tell(room);
      },
      remove(who) {
        const keys = keysOf(who);
        const rest = all.filter((one) => one.room !== room || !one.keys.some((key) => keys.includes(key)));
        if (rest.length === all.length) return;
        save(rest);
        tell(room);
      },
      meet(people) {
        const here = all.filter((one) => one.room === room);
        if (!here.length) return;
        const met = [...new Map(people.map((who) => { const keys = keysOf(who); return [keys.join(' '), keys] as const; })).values()];
        let next = all;
        for (const one of here) {
          const known = new Set(one.keys);
          // One key leads to the next, in whatever order the people stand.
          for (let before = 0; before !== known.size;) {
            before = known.size;
            for (const keys of met) if (keys.some((key) => known.has(key))) for (const key of keys) known.add(key);
          }
          if (known.size > one.keys.length) next = next.map((x) => (x === one ? { ...one, keys: cut([...known]) } : x));
        }
        if (next !== all) save(next);
      },
      subscribe: (listener) => listen(room, listener),
    }),
    remove(entry) {
      // Its first key never goes; the entry itself may have learned a new one since it was read.
      const rest = all.filter((one) => one.room !== entry.room || one.keys[0] !== entry.keys[0]);
      if (rest.length === all.length) return;
      save(rest);
      tell(entry.room);
    },
    clear() { all = []; tell(null); },
    subscribe: (listener) => listen(null, listener),
  };
}

/** The website kept a room's blocks as key → name before: the same, as `createBlocks` reads it. Anything else stays as it is. */
export function fromNames(room: string, raw: string | null): string | null {
  let old: unknown;
  try { old = JSON.parse(raw ?? 'null'); } catch { return raw; }
  if (typeof old !== 'object' || old === null || Array.isArray(old)) return raw;
  return JSON.stringify(Object.entries(old).map(([key, name]) => ({ room, name, at: 0, keys: [key] })));
}

/** The people as voice and streams may know them: whom I blocked neither talks, shows nor watches anything. */
export const quiet = (people: readonly Member[], blocked: (who: Member) => boolean): Member[] =>
  people.map((who) => { if (!blocked(who)) return who; const { voice: _, live: __, watching: ___, ...rest } = who; return rest; });
