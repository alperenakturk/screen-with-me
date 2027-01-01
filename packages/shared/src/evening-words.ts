import type { Evening } from './evenings.ts';
import { friendlyRoomName } from './room-id.ts';

type Language = 'en' | 'tr';
/** The words themselves are the app's and the website's own. */
export type EveningWord = `evening.${'time' | 'hours' | 'minutes' | 'video' | 'videos' | 'short' | 'shorts' | 'game' | 'games' | 'best.line' | 'watched' | 'with'}` | 'list.and';
type Say = (key: EveningWord, values?: Record<string, string | number>) => string;

/** Until five in the morning it is still last night. */
const NIGHT_MS = 5 * 3_600_000;
export const dayOf = ({ at }: Pick<Evening, 'at'>): Date => new Date(at - NIGHT_MS);
const part = (e: Pick<Evening, 'at'>, language: Language, how: Intl.DateTimeFormatOptions) => dayOf(e).toLocaleDateString(language, how);
export const weekday = (e: Pick<Evening, 'at'>, language: Language): string => part(e, language, { weekday: 'long' });
/** "December 18", "18 Aralık". */
export const dateOf = (e: Pick<Evening, 'at'>, language: Language): string => part(e, language, { day: 'numeric', month: 'long' });
/** A weekday is the last one of its name; an evening of a week ago or longer is called by its date. */
const WEEK_MS = 7 * 86_400_000;
export const dayName = (e: Pick<Evening, 'at'>, language: Language, now = Date.now()): string => (now - e.at < WEEK_MS ? weekday(e, language) : dateOf(e, language));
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

/** One video or Short was on: "the longest" would be an odd thing to say of it. */
export const onlyOne = ({ videos, shorts }: Pick<Evening, 'videos' | 'shorts'>): boolean => videos + shorts === 1;
export const names = (e: Evening, t: Say): string => joined(e.people.map((p) => p.name), t);

/** What is sent when the ticket is shared. Never the room itself: its address lets people in. */
export function toSend(e: Evening, language: Language, t: Say): string {
  const on = whatWasOn(e, t);
  return [
    `🎟️ ${roomOf(e, language)}, ${dateOf(e, language)}`,
    t('evening.with', { who: names(e, t), time: howLong(e, t) }),
    ...(on ? [on] : []),
    ...(e.best ? [t(onlyOne(e) ? 'evening.watched' : 'evening.best.line', { title: e.best.title })] : []),
  ].join('\n');
}
