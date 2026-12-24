import type { Member } from '@swm/shared/protocol';

/**
 * Whom this phone has blocked, as a table knows them: a table has ids of its own, and the name somebody sat down with. So every
 * name counts that they had in the room while I was there. Who leaves the room stays silent, or their last words would come back;
 * a name that somebody I do see has now is let go again.
 */
export function createSilent() {
  const people = new Map<string, { names: Set<string>; blocked: boolean }>();
  return (members: readonly Member[], blocked: readonly string[] = []): ReadonlySet<string> => {
    const here = new Set(members.map((m) => m.id));
    for (const { id, name } of members) {
      const one = people.get(id) ?? { names: new Set(), blocked: false };
      one.names.add(name);
      one.blocked = blocked.includes(id);
      people.set(id, one);
    }
    const seen = new Set(members.filter((m) => !blocked.includes(m.id)).map((m) => m.name));
    const silent = new Set<string>();
    for (const [id, one] of people) if (one.blocked) for (const name of one.names) if (here.has(id) || !seen.has(name)) silent.add(name);
    return silent;
  };
}
