import type { RoomSession } from '../core/room-session.ts';
import { dayFrom, leftOf, toMinute } from '../core/film-time.ts';
import { getLanguage, t } from '../texts/index.ts';

/** The room's time on this phone's clock. */
export const onPhone = (session: RoomSession, at: number): number => at - session.facts().offset;

/** "9:05 AM", "09:05". */
const hourOf = (at: number): string => new Date(at).toLocaleTimeString(getLanguage(), { hour: getLanguage() === 'tr' ? '2-digit' : 'numeric', minute: '2-digit' });
export const hourWords = (at: number): string => hourOf(toMinute(at));

/** When a message was sent: the hour, before today with its day, before the last week with its date. */
export function saidAt(at: number, now: number): string {
  const days = -dayFrom(now, at);
  return days < 1 ? hourOf(at) : `${new Date(at).toLocaleDateString(getLanguage(), days < 7 ? { weekday: 'short' } : { day: 'numeric', month: 'short' })} ${hourOf(at)}`;
}

/** "Today", "Tomorrow", then the day's name. */
export function dayWords(at: number, now: number): string {
  const day = dayFrom(now, toMinute(at));
  return day === 0 ? t('film.today') : day === 1 ? t('film.tomorrow') : new Date(toMinute(at)).toLocaleDateString(getLanguage(), { weekday: 'long' });
}

/** For today the hour is enough. `alone`: it stands by itself, not inside a sentence. */
export function whenWords(at: number, now: number, alone = false): string {
  const day = dayFrom(now, toMinute(at));
  return day === 0 ? hourWords(at) : day === 1 && !alone ? t('film.at.tomorrow', { time: hourWords(at) }) : `${dayWords(at, now)} ${hourWords(at)}`;
}

/** For a message somebody reads later: never "tomorrow". */
export const ticketWords = (at: number): string => t('film.ticket', { time: `${new Date(toMinute(at)).toLocaleDateString(getLanguage(), { weekday: 'long' })} ${hourWords(at)}` });

export function leftWords(ms: number): string {
  const { unit, n, min } = leftOf(ms);
  if (unit === 'sec' && n === 0) return t('film.soon');
  const left = unit === 'hour' && min ? t('film.hour.min', { n, min }) : t(`film.${unit}`, { n });
  return t('film.left', { left });
}
