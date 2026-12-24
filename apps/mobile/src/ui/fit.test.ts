import { describe, expect, it } from 'vitest';
import { titleSize } from './fit.ts';

const how = { most: 41, least: 18, lines: 3 };

describe('the size of a title', () => {
  it('is the biggest one that breaks between words only', () => {
    expect(titleSize('Friday crew', 172, how)).toBe(41);
    const long = titleSize('Lighthouse club', 172, how);
    expect(long).toBeLessThan(35);
    expect(long).toBeGreaterThan(24);
  });
  it('knows the real width of a word: "Saturday" on the ticket stays whole', () => {
    expect(titleSize('Saturday Station', 190, { most: 46, least: 22, lines: 3 })).toBeLessThanOrEqual(41);
    expect(titleSize('Saturday Station', 190, { most: 46, least: 22, lines: 3 })).toBeGreaterThan(38);
    expect(titleSize('Çağrı Şöleni', 190, how)).toBe(titleSize('Cagri Soleni', 190, how));
  });
  it('is no higher than its place', () => {
    expect(titleSize('Friday crew', 172, { ...how, high: 61 })).toBe(29);
    expect(titleSize('Friday crew', 172, { ...how, high: 200 })).toBe(41);
  });
  it('gets smaller for many words and never too small', () => {
    expect(titleSize('The Wednesday documentary club of our street', 172, how)).toBeLessThan(titleSize('The Wednesday club', 172, how));
    expect(titleSize('a'.repeat(40), 172, how)).toBe(18);
    expect(titleSize('', 172, how)).toBe(41);
  });
});
