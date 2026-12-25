import { describe, expect, it } from 'vitest';
import { STEP_MS, swing } from './drift.ts';

describe('the party lights’ drift', () => {
  it('begins where it is told, on its way up, and comes back', () => {
    expect(swing(0, 50, 0.3)).toBeCloseTo(0.3);
    expect(swing(1, 50, 0.3)).toBeGreaterThan(0.3);
    expect(swing(50, 50, 0)).toBeCloseTo(1);
    expect(swing(100, 50, 0)).toBeCloseTo(0);
  });

  it('moves so little in one step that nobody sees the step', () => {
    let most = 0;
    for (let t = 0; t < 120; t += STEP_MS / 1000) most = Math.max(most, Math.abs(swing(t + STEP_MS / 1000, 34, 0) - swing(t, 34, 0)));
    // The quickest glow, and the widest way of all: half a window.
    expect(most).toBeLessThan(0.006);
  });
});
