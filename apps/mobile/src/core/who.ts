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

/** So many of the newest rooms are asked what is on in them, and the ones out of the light only this often. */
const ROOMS = 6;
const ROUND_MS = 60_000;

/** Which rooms the first screen asks now, the one in the light first. `asked`: when each was asked last. */
export function askNow(ids: readonly string[], lit: string | undefined, asked: Readonly<Record<string, number>>, now: number): string[] {
  const rest = ids.slice(0, ROOMS).filter((id) => id !== lit && now - (asked[id] ?? -Infinity) >= ROUND_MS);
  return lit === undefined ? rest : [lit, ...rest];
}

/** What is on in a room while somebody is there. An empty room keeps its last video, and that is no news. */
export const playingIn = (info: Pick<RoomInfo, 'count' | 'playing'> | null | undefined): string | null => (info && info.count > 0 ? info.playing : null);
export function nowWords(info: Pick<RoomInfo, 'count' | 'playing'> | null | undefined, t: Say): string | null {
  const title = playingIn(info);
  return title === null ? null : t('home.now', { title });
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

/** "Riley, Mia and Sam are waiting for you", under the hall of the first page; "are watching" while something is on. */
export function waitWords(info: Pick<RoomInfo, 'count' | 'people' | 'playing'>, t: Say): string {
  const { count, people: [a, b, c] } = info;
  const what = playingIn(info) === null ? 'home.wait' : 'home.watch';
  if (!a || (count > 1 && !b)) return thereWords(info, t);
  if (count <= 1) return t(`${what}.one`, { a: a.name });
  if (count === 2) return t(`${what}.two`, { a: a.name, b: b!.name });
  return count === 3 && c ? t(`${what}.three`, { a: a.name, b: b!.name, c: c.name }) : t(`${what}.many`, { a: a.name, b: b!.name, n: count - 2 });
}

/** Under the small screen of another room. Nothing while we do not know. */
export function countWords(info: Pick<RoomInfo, 'count'> | null | undefined, t: Say): string {
  return !info ? '' : info.count === 0 ? t('home.small.empty') : t(info.count === 1 ? 'home.small.one' : 'home.small', { n: info.count });
}
