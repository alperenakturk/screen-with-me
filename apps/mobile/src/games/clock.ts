/** The table's clock against this phone's. Every message with the table's time is a sample; the quickest one is the truest. */
export interface TableClock {
  hear(tableNow: number): void;
  /** Milliseconds left until `endsAt` of the table's clock, never below 0. */
  left(endsAt: number): number;
}

const SAMPLES = 8;

export function createTableClock(now: () => number = Date.now): TableClock {
  // A message is always late, so table minus phone is always too small: the biggest of the last ones is the nearest.
  let samples: number[] = [];
  return {
    hear(tableNow) { samples = [...samples, tableNow - now()].slice(-SAMPLES); },
    left: (endsAt) => Math.max(0, endsAt - now() - (samples.length ? Math.max(...samples) : 0)),
  };
}
