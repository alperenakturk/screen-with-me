// SAFE1 (owner, 13 Nov 2026) + BLOCK2: "🔇 Block for me". Local only: what that person writes, sends, says and shows is
// hidden here, and they neither hear nor see me in voice; nothing goes to the server. The list is the phone app's own
// (`shared/blocks.ts`), kept per room in `block:<room>`; the film page's layer gets it with the other settings.
import { createBlocks as createList, fromNames, quiet, type Blocked, type RoomBlocks } from '@swm/shared/blocks';
import type { Member } from '@swm/shared/protocol';
import { load, save } from '../storage.ts';
import { lazyLabHooks } from '../debug-lab.ts';
import { loadChunk } from './lazy.ts';

export interface Blocks extends Pick<RoomBlocks, 'has' | 'add' | 'meet'> {
  /** Blocks or unblocks; true when they are blocked now. */
  toggle(who: Member): boolean;
  /** The people as voice and streams may know them. */
  quiet(people: readonly Member[]): Member[];
  /** Everybody blocked in this room, newest first. */
  list(): readonly Blocked[];
  /** From that list, also when they are not here. */
  remove(one: Blocked): void;
  /** The last report's result (`ok`, `busy`, `off`, `failed`), for the Test Lab. */
  lastReport: string;
}

/** `changed` runs after every change, another tab's too. */
export function createBlocks(roomId: string, changed: () => void): Blocks {
  const key = `block:${roomId}`;
  const open = () => createList({ get: () => fromNames(roomId, load(key)), set: (_, value) => save(key, value) });
  let all = open();
  const room = () => all.room(roomId);
  const blocks: Blocks = {
    has: (who) => room().has(who),
    add: (who) => (room().add(who), changed()),
    meet: (people) => room().meet(people),
    toggle(who) {
      const now = !room().has(who);
      if (now) room().add(who);
      else room().remove(who);
      changed();
      return now;
    },
    quiet: (people) => quiet(people, blocks.has),
    list: () => all.list(),
    remove: (one) => (all.remove(one), changed()),
    lastReport: 'none',
  };
  addEventListener('storage', (event) => {
    if (event.key !== key) return;
    all = open();
    changed();
  });
  lazyLabHooks('safety', () => loadChunk(() => import('./blocked-list.ts')).then((m) => m && (() => m.safetyLab(blocks))));
  return blocks;
}
