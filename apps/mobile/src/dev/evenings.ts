import type { Evening } from '@swm/shared/evenings';
import { phoneStore } from '../core/phone-stores.ts';

const DAY = 86_400_000;
const MINUTE = 60_000;
const people = (...who: [string, NonNullable<Evening['people'][number]['avatar']>][]) => who.map(([name, avatar]) => ({ key: name, name, avatar, ms: MINUTE }));

/** Diagnostics: evenings that never were, for a look at their tickets. The app reads them when it starts again. */
export function writeEvenings(now = Date.now()): void {
  const one = (daysAgo: number, minutes: number, rest: Pick<Evening, 'name' | 'people'> & Partial<Evening>): Evening => {
    const at = now - daysAgo * DAY;
    return { id: `test-${daysAgo}`, room: 'testevening1', at, end: at + minutes * MINUTE, ms: minutes * MINUTE, videos: 0, shorts: 0, games: 0, ...rest };
  };
  phoneStore.set('evenings', JSON.stringify([
    one(1, 102, { name: 'Friday crew', people: people(['Sam', 'detective'], ['Alex', 'robot'], ['Maya', 'fairy']), videos: 2, shorts: 31, best: { title: 'Big Buck Bunny 60fps 4K - Official Blender Foundation Short Film', video: 'aqz-KE-bpKQ', ms: 1, heard: now }, loud: [{ kind: 'talker', name: 'Sam', avatar: 'detective', n: 48 }, { kind: 'emoji', emoji: '😂', n: 23 }, { kind: 'reactor', name: 'Maya', avatar: 'fairy', n: 31, emoji: '🍿' }, { kind: 'pauser', name: 'Alex', avatar: 'robot', n: 7 }] }),
    one(9, 47, { name: null, people: people(['Sam', 'detective']), games: 3 }),
    one(40, 180, { name: 'The long room of everybody who came along', people: people(['Sam', 'detective'], ['Alex', 'robot'], ['Maya', 'fairy'], ['Robin', 'chef'], ['Kim', 'astronaut'], ['Jo', 'pirate'], ['Lee', 'robot']) }),
  ] satisfies Evening[]));
}
