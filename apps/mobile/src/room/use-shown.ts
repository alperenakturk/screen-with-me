import { useCallback, useEffect, useState } from 'react';
import { useReader } from '../ui/reader.ts';

/** So long the buttons stand on a picture; a tap brings them back, or takes them away sooner. */
const STAY_MS = 4000;

/**
 * The buttons on a picture that fills its place: there at first, gone after a moment, back with a tap. Whoever uses a screen
 * reader always has them. `seen`: there is a picture; until then they stay.
 */
export function useShown(seen: boolean): { shown: boolean; flip(): void; stay(): void } {
  const reads = useReader();
  const [touched, setTouched] = useState({ on: true, n: 0 });
  useEffect(() => {
    if (!touched.on || !seen) return;
    const wait = setTimeout(() => setTouched((now) => ({ ...now, on: false })), STAY_MS);
    return () => clearTimeout(wait);
  }, [touched, seen]);
  const flip = useCallback(() => setTouched((now) => ({ on: !now.on, n: now.n + 1 })), []);
  const stay = useCallback(() => setTouched((now) => ({ on: true, n: now.n + 1 })), []);
  return { shown: touched.on || reads || !seen, flip, stay };
}
