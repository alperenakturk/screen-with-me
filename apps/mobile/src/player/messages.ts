/**
 * What the player's page may tell the app. The page is a stranger: any frame in the web view, adverts too, can send
 * messages. So a message counts only from our own page's address, with the key made for this one page, and with values
 * that make sense; it is copied, never passed on as it came (the server treats clients the same way).
 */
export type PlayerMessage =
  | { t: 'ready' }
  /** `state` is YouTube's own number (-1 not started, 0 ended, 1 playing, 2 paused, 3 loading, 5 ready to start); `at` = `Date.now()` in the page. */
  | { t: 'state'; state: -1 | 0 | 1 | 2 | 3 | 5; time: number; duration: number; rate: number; at: number }
  | { t: 'error'; code: number }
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
/** Years, because a live channel counts from its start. */
const MAX_SECONDS = 1e8;
const MAX_CLOCK_GAP_MS = 60_000;
const STATES: readonly unknown[] = [-1, 0, 1, 2, 3, 5];

const inside = (value: unknown, low: number, high: number): value is number => typeof value === 'number' && value >= low && value <= high;

export function createMessageGate({ key, origin, now }: { key: string; origin: string; now: () => number }): MessageGate {
  let refused = 0;
  let recent: number[] = [];

  const parse = (data: unknown, from: unknown): PlayerMessage | null => {
    // Android names the sender's origin, iPhone the page's address.
    if (from !== origin && from !== `${origin}/`) return null;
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
        return inside(m.code, 0, 999) && Number.isInteger(m.code) ? { t: 'error', code: m.code } : null;
      case 'state': {
        const { state, time, duration, rate, at } = m;
        if (!STATES.includes(state) || !inside(time, 0, MAX_SECONDS) || !inside(duration, 0, MAX_SECONDS) || !inside(rate, 0.05, 16)) return null;
        if (!inside(at, now() - MAX_CLOCK_GAP_MS, now() + MAX_CLOCK_GAP_MS)) return null;
        return { t: 'state', state: state as 1, time, duration, rate, at };
      }
      default:
        return null;
    }
  };

  return {
    get refused() { return refused; },
    read(data, from) {
      const time = now();
      recent = recent.filter((t) => time - t < 1000);
      const message = recent.length < MAX_PER_SECOND ? parse(data, from) : null;
      // Not remembered beyond the limit, so a flood costs no memory.
      if (recent.length < MAX_PER_SECOND) recent.push(time);
      if (!message) refused++;
      return message;
    },
  };
}
