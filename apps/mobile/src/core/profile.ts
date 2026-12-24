import { cleanName, isAvatar, type Avatar } from '@swm/shared/protocol';
import type { PlainStore } from './stores.ts';

/** The name and face this phone comes in with. A room only ever sees them after a tap on "Come in". */
export interface Profile { name: string; avatar: Avatar }

const KEY = 'profile';

export function profile(plain: PlainStore): { get(): Profile | null; set(name: string, avatar: Avatar): Profile | null } {
  return {
    get() {
      try {
        const { name, avatar } = JSON.parse(plain.get(KEY) ?? 'null') as { name?: unknown; avatar?: unknown };
        const clean = cleanName(name);
        return clean && isAvatar(avatar) ? { name: clean, avatar } : null;
      } catch { return null; }
    },
    /** `null` = nothing is left of the name; nothing was kept. */
    set(name, avatar) {
      const clean = cleanName(name);
      if (!clean) return null;
      const mine = { name: clean, avatar };
      try { plain.set(KEY, JSON.stringify(mine)); } catch { /* A full phone asks again at the next start. */ }
      return mine;
    },
  };
}
