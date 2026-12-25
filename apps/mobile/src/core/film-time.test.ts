import { describe, expect, it } from 'vitest';
import { dayFrom, firstChoice, leftOf, onDay, step, toMinute } from './film-time.ts';

const at = (day: number, hour: number, minute = 0) => new Date(2027, 4, day, hour, minute).getTime();

describe('film time', () => {
  it('suggests nine in the evening, or soon when that is near', () => {
    expect(firstChoice(at(3, 16, 7))).toBe(at(3, 21));
    expect(firstChoice(at(3, 20, 40))).toBe(at(3, 21, 15));
    expect(firstChoice(at(3, 23, 50))).toBe(at(4, 0, 30));
  });

  it('a chosen minute stays that minute, whatever the clocks differ by', () => {
    expect([toMinute(at(3, 21) - 80), toMinute(at(3, 21) + 80), toMinute(at(4, 0) - 80)]).toEqual([at(3, 21), at(3, 21), at(4, 0)]);
  });

  it('steps along the quarters, never into the past or past the week', () => {
    expect(step(at(3, 21), 1, at(3, 16))).toBe(at(3, 21, 15));
    expect(step(at(3, 21, 10), 1, at(3, 16))).toBe(at(3, 21, 15));
    expect(step(at(3, 21, 10), -1, at(3, 16))).toBe(at(3, 21));
    expect(step(at(3, 16, 15), -1, at(3, 16, 5))).toBeNull();
    expect(step(at(9, 23, 45), 1, at(3, 16))).toBeNull();
  });

  it('keeps the hour when the day changes, and never lands in the past', () => {
    expect(onDay(at(3, 21), 2, at(3, 16))).toBe(at(5, 21));
    expect(onDay(at(5, 9), 0, at(3, 16, 5))).toBe(at(3, 16, 15));
    expect([dayFrom(at(3, 23, 59), at(4, 0, 1)), dayFrom(at(3, 1), at(3, 23))]).toEqual([1, 0]);
  });

  it('says what is left in the parts that matter', () => {
    expect(leftOf(12_400)).toEqual({ unit: 'sec', n: 13, min: 0 });
    expect(leftOf(-5)).toEqual({ unit: 'sec', n: 0, min: 0 });
    expect(leftOf(11.2 * 60_000)).toEqual({ unit: 'min', n: 12, min: 0 });
    expect(leftOf(125 * 60_000)).toEqual({ unit: 'hour', n: 2, min: 5 });
    expect(leftOf(3.5 * 86_400_000)).toEqual({ unit: 'days', n: 3, min: 0 });
  });
});
