import { describe, expect, it } from 'vitest';
import { EVENING_MS, KNOWN_MAX, LEARN_MS, firstHere, isNew, meet, type Known } from './first-visit.ts';

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const start = 1_800_000_000_000;
const evening = (...comes: [string, number][]): Known => comes.reduce<Known | null>((known, [code, at]) => meet(known, code, start + at, false), null)!;

describe('first time here', () => {
  it('nobody is "new" on the evening a room is made', () => {
    const known = evening(['host', 0], ['sam', HOUR]);
    expect(firstHere(known, 'host', start)).toBe(false);
    expect(firstHere(known, 'sam', start + HOUR)).toBe(false);
    expect(isNew(known, 'max', start + 2 * HOUR)).toBe(false);
  });

  it('on a later evening whoever never was here is, for that evening', () => {
    const known = evening(['host', 0], ['sam', HOUR], ['max', DAY]);
    expect(firstHere(known, 'max', start + DAY)).toBe(true);
    expect(firstHere(known, 'max', start + DAY + EVENING_MS - 1)).toBe(true);
    expect(firstHere(known, 'max', start + DAY + EVENING_MS)).toBe(false);
    expect(firstHere(known, 'sam', start + DAY)).toBe(false);
    expect(isNew(known, 'robin', start + DAY)).toBe(true);
    expect(isNew(known, 'sam', start + DAY)).toBe(false);
  });

  it('coming back does not make anybody new again, and changes nothing', () => {
    const known = evening(['host', 0], ['max', DAY]);
    expect(meet(known, 'max', start + 9 * DAY, false)).toBe(known);
    expect(firstHere(known, 'max', start + 9 * DAY)).toBe(false);
  });

  it('a room older than its own memory says nothing about anybody until that can be true', () => {
    let known = meet(null, 'sam', start, true);
    known = meet(known, 'max', start + DAY, true);
    expect(firstHere(known, 'max', start + DAY)).toBe(false);
    known = meet(known, 'robin', start + LEARN_MS + EVENING_MS, true);
    expect(firstHere(known, 'robin', start + LEARN_MS + EVENING_MS)).toBe(true);
  });

  it('a full memory forgets its oldest, and then does not call anybody new', () => {
    let known = meet(null, 'host', start, false);
    for (let i = 0; i < KNOWN_MAX; i++) known = meet(known, `p${i}`, start + DAY + i, false);
    expect(Object.keys(known.seen)).toHaveLength(KNOWN_MAX);
    expect(Object.hasOwn(known.seen, 'host')).toBe(false);
    expect(isNew(known, 'host', start + 2 * DAY)).toBe(false);
    expect(firstHere(known, `p${KNOWN_MAX - 1}`, start + DAY + KNOWN_MAX)).toBe(false);
  });

  it('knows no names of objects', () => {
    const known = evening(['host', 0]);
    for (const code of ['constructor', '__proto__', 'toString']) expect(firstHere(known, code, start + DAY)).toBe(false);
  });
});
