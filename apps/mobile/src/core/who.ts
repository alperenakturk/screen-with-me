import type { RoomInfo } from './site-api.ts';
import type { SavedRoom } from './saved-rooms.ts';
import type { TextKey } from '../texts/index.ts';

export type Say = (key: TextKey, values?: Record<string, string | number>) => string;

/** The others in a room, as the first screen and the ticket show them. An app that was closed inside a room still has its seat there: that one is me. */
export function others(info: RoomInfo, saved: SavedRoom | undefined, me: string | null): RoomInfo {
  const mine = saved?.me && me !== null ? info.people.findIndex((p) => p.name === me) : -1;
  if (mine < 0) return info;
  return { ...info, count: Math.max(0, info.count - 1), people: info.people.filter((_, i) => i !== mine) };
}

/** "Sam and Alex are there". A room with a door only says how many. */
export function thereWords({ count, people }: Pick<RoomInfo, 'count' | 'people'>, t: Say): string {
  if (count === 0) return t('home.empty');
  const [a, b] = people;
  if (!a) return t(count === 1 ? 'home.count.one' : 'home.count', { n: count });
  if (count === 1) return t('home.one', { a: a.name });
  if (!b) return t('home.count', { n: count });
  return count === 2 ? t('home.two', { a: a.name, b: b.name }) : t('home.many', { a: a.name, b: b.name, n: count - 2 });
}
