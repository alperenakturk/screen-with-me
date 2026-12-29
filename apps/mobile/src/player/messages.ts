import { MAX_SECONDS, VIDEO_ID } from './page.ts';

/**
 * What the player's page may tell the app. The page is a stranger: any frame in the web view, adverts too, can send
 * messages. So a message counts only from our own page's address, with the key made for this one page, and with values
 * that make sense; it is copied, never passed on as it came (the server treats clients the same way).
 */
export type PlayerMessage =
  | { t: 'ready' }
  /** `state` is YouTube's own number (-1 not started, 0 ended, 1 playing, 2 paused, 3 loading, 5 ready to start); `at` = `Date.now()` in the page; `loaded` = the part of the video that has arrived, 0 to 1; `video` = the one YouTube talks about, which after a change is still the old one for a moment; `quiet` = somebody switched its sound off in the player; `done` = the number of the last of the app's commands this page has carried out. */
  | { t: 'state'; video: string; state: -1 | 0 | 1 | 2 | 3 | 5; time: number; duration: number; rate: number; loaded: number; at: number; done: number; quiet: boolean }
  /** YouTube has let go of the video before and begins with this one. */
  | { t: 'opens'; video: string }
  | { t: 'error'; code: number; done: number }
  /** The phone did not let the sound start without a tap. */
  | { t: 'blocked' };

export interface MessageGate {
  /** `null` = not a message of our page. `from` is the sender's address as the web view reports it. */
  read(data: unknown, from: unknown): PlayerMessage | null;
  /** How many were turned away, for the diagnostics page. */
  readonly refused: number;
}

const MAX_LENGTH = 1000;
const MAX_PER_SECOND = 40;
const MAX_CLOCK_GAP_MS = 60_000;
const STATES: readonly unknown[] = [-1, 0, 1, 2, 3, 5];

/** More commands than anybody can give one page. */
const MAX_DONE = 1e9;

const inside = (value: unknown, low: number, high: number): value is number => typeof value === 'number' && value >= low && value <= high;
const whole = (value: unknown, high: number): value is number => inside(value, 0, high) && Number.isInteger(value);

/** `film`: the page shows this one film and no other (film-page.ts), so what it says of a video's name does not count. */
export function createMessageGate({ key, origin, now, film }: { key: string; origin: string; now: () => number; film?: string }): MessageGate {
  let refused = 0;
  let recent: number[] = [];

  const parse = (data: unknown): PlayerMessage | null => {
    if (typeof data !== 'string' || data.length > MAX_LENGTH) return null;
    let raw: unknown;
    try { raw = JSON.parse(data); } catch { return null; }
    if (typeof raw !== 'object' || raw === null) return null;
    const m = raw as Record<string, unknown>;
    if (m.key !== key) return null;
    switch (m.t) {
      case 'ready':
      case 'blocked':
        return { t: m.t };
      case 'error':
        return whole(m.code, 999) && whole(m.done, MAX_DONE) ? { t: 'error', code: m.code, done: m.done } : null;
      case 'opens':
        return film === undefined && typeof m.video === 'string' && VIDEO_ID.test(m.video) ? { t: 'opens', video: m.video } : null;
      case 'state': {
        const { state, time, duration, rate, loaded, at, done } = m;
        const video = film ?? m.video;
        if (typeof video !== 'string' || (film === undefined && !VIDEO_ID.test(video))) return null;
        if (!STATES.includes(state) || !inside(time, 0, MAX_SECONDS) || !inside(duration, 0, MAX_SECONDS) || !inside(rate, 0.05, 16) || !inside(loaded, 0, 1) || !whole(done, MAX_DONE)) return null;
        if (!inside(at, now() - MAX_CLOCK_GAP_MS, now() + MAX_CLOCK_GAP_MS)) return null;
        return { t: 'state', video, state: state as 1, time, duration, rate, loaded, at, done, quiet: m.quiet === true };
      }
      default:
        return null;
    }
  };

  return {
    get refused() { return refused; },
    read(data, from) {
      // Android names the sender's origin, iPhone the page's address. Strangers do not count into the limit below, or an
      // advert could silence our own page.
      if (from !== origin && from !== `${origin}/`) { refused++; return null; }
      const time = now();
      // Entries from the future are left over from before the phone's clock was set back.
      recent = recent.filter((t) => t <= time && time - t < 1000);
      const message = recent.length < MAX_PER_SECOND ? parse(data) : null;
      // Not remembered beyond the limit, so a flood costs no memory.
      if (recent.length < MAX_PER_SECOND) recent.push(time);
      if (!message) refused++;
      return message;
    },
  };
}
