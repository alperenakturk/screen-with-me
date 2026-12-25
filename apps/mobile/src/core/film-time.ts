/** Choosing when the film starts, in this phone's own time. */
export const STEP = 15 * 60_000;
/** So many days can be chosen, today with them. */
export const DAYS = 7;

/** The room's clock is known to a few hundredths of a second: 21:00 may come back as 20:59:59.9 and must still say 21:00. */
export const toMinute = (at: number): number => Math.round(at / 60_000) * 60_000;

const atDay = (time: number, days: number): number => {
  const day = new Date(time);
  day.setDate(day.getDate() + days);
  return day.getTime();
};
const midnight = (time: number): number => new Date(time).setHours(0, 0, 0, 0);

/** How many days from now, by the calendar: 0 is today. */
export const dayFrom = (now: number, at: number): number => Math.round((midnight(at) - midnight(now)) / 86_400_000);

/** Nine in the evening, the usual hour for a film; when that is near or gone, about half an hour from now. */
export function firstChoice(now: number): number {
  const nine = new Date(now).setHours(21, 0, 0, 0);
  return nine - now > 30 * 60_000 ? nine : Math.ceil((now + 30 * 60_000) / STEP) * STEP;
}

/** One step earlier or later, on the quarters of the hour; `null`: that is over, or too far away. */
export function step(at: number, by: 1 | -1, now: number): number | null {
  const next = by > 0 ? Math.floor(at / STEP) * STEP + STEP : Math.ceil(at / STEP) * STEP - STEP;
  return next > now && dayFrom(now, next) < DAYS ? next : null;
}

/** The same hour on another day; today's may be over, then the first one that is not. */
export function onDay(at: number, day: number, now: number): number {
  const next = atDay(at, day - dayFrom(now, at));
  return next > now ? next : Math.ceil((now + 1) / STEP) * STEP;
}

/** What is left, in the two largest parts that matter. */
export function leftOf(ms: number): { unit: 'sec' | 'min' | 'hour' | 'days'; n: number; min: number } {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  if (seconds < 60) return { unit: 'sec', n: seconds, min: 0 };
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return { unit: 'min', n: minutes, min: 0 };
  if (minutes < 48 * 60) return { unit: 'hour', n: Math.floor(minutes / 60), min: minutes % 60 };
  return { unit: 'days', n: Math.floor(minutes / 1440), min: 0 };
}
