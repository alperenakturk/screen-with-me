import { friendlyRoomName } from '@swm/shared/room-id';
import type { Language } from '../texts/index.ts';
import type { Evening } from './evenings.ts';
import type { Say } from './who.ts';

/** Until five in the morning it is still last night. */
const NIGHT_MS = 5 * 3_600_000;
export const dayOf = ({ at }: Pick<Evening, 'at'>): Date => new Date(at - NIGHT_MS);
const part = (e: Pick<Evening, 'at'>, language: Language, how: Intl.DateTimeFormatOptions) => dayOf(e).toLocaleDateString(language, how);
export const weekday = (e: Pick<Evening, 'at'>, language: Language): string => part(e, language, { weekday: 'long' });
export const month = (e: Pick<Evening, 'at'>, language: Language, how: 'long' | 'short' = 'long'): string => part(e, language, { month: how });
/** "Monday, 28 December": the day an evening of this room began on. */
export const dayWords = (from: number, language: Language): string => dayOf({ at: from }).toLocaleDateString(language === 'en' ? 'en-GB' : language, { weekday: 'long', day: 'numeric', month: 'long' });
export const roomOf = (e: Evening, language: Language): string => e.name ?? friendlyRoomName(e.room, language);

/** "Sam", "Sam and Alex", "Sam, Alex and Maya". */
export function joined(words: readonly string[], t: Say): string {
  const last = words.at(-1) ?? '';
  return words.length < 2 ? last : t('list.and', { a: words.slice(0, -1).join(', '), b: last });
}

/** "1 h 42 min together". */
export function howLong({ ms }: Pick<Evening, 'ms'>, t: Say): string {
  const all = Math.max(1, Math.round(ms / 60_000));
  const [h, n] = [Math.floor(all / 60), all % 60];
  return h === 0 ? t('evening.minutes', { n }) : n === 0 ? t('evening.hours', { h }) : t('evening.time', { h, n });
}

/** "2 videos, 31 Shorts and 1 game"; `null`: we only talked. */
export function whatWasOn({ videos, shorts, games }: Pick<Evening, 'videos' | 'shorts' | 'games'>, t: Say): string | null {
  const parts = [
    videos > 0 && t(videos === 1 ? 'evening.video' : 'evening.videos', { n: videos }),
    shorts > 0 && t(shorts === 1 ? 'evening.short' : 'evening.shorts', { n: shorts }),
    games > 0 && t(games === 1 ? 'evening.game' : 'evening.games', { n: games }),
  ].filter((x) => x !== false);
  return parts.length ? joined(parts, t) : null;
}

/** What is sent when the ticket is shared. Never the room itself: its address lets people in. */
export function toSend(e: Evening, language: Language, t: Say): string {
  const on = whatWasOn(e, t);
  return [
    `🎟️ ${roomOf(e, language)}, ${part(e, language, { day: 'numeric', month: 'long' })}`,
    t('evening.with', { who: joined(e.people.map((p) => p.name), t), time: howLong(e, t) }),
    ...(on ? [on] : []),
    ...(e.best ? [t('evening.best.line', { title: e.best.title })] : []),
  ].join('\n');
}
