import { describe, expect, it } from 'vitest';
import { createTableClock } from './clock.ts';

describe('the table clock', () => {
  it('counts by the table, however wrong the phone is', () => {
    let phone = 5_000_000;
    const clock = createTableClock(() => phone);
    clock.hear(1_000);
    expect(clock.left(11_000)).toBe(10_000);
    phone += 4_000;
    expect(clock.left(11_000)).toBe(6_000);
    phone += 40_000;
    expect(clock.left(11_000)).toBe(0);
  });

  it('believes the quickest message, and forgets old ones when the phone changes its time', () => {
    let phone = 0;
    const clock = createTableClock(() => phone);
    clock.hear(1_000);
    // 300 ms on the way.
    phone = 300; clock.hear(1_000);
    expect(clock.left(2_000)).toBe(700);
    phone = -10_000;
    for (let i = 0; i < 8; i++) clock.hear(1_300);
    expect(clock.left(2_300)).toBe(1_000);
  });

  it('without a word from the table it takes the phone as it is', () => {
    expect(createTableClock(() => 100).left(400)).toBe(300);
  });
});
