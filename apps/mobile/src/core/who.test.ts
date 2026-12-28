import { describe, expect, it } from 'vitest';
import { t } from '../texts/index.ts';
import { askNow, nowWords, others, thereWords } from './who.ts';

const people = (...names: string[]) => names.map((name) => ({ name, avatar: null }));
const info = (count: number, ...names: string[]) => ({ name: null, playing: null, waits: false, count, people: people(...names) });

describe('what is on in a room', () => {
  it('is told while somebody is there', () => {
    expect(nowWords({ ...info(1, 'Sam'), playing: 'Big Buck Bunny' }, t)).toBe('On now: Big Buck Bunny');
    expect(nowWords({ ...info(0), playing: 'Big Buck Bunny' }, t)).toBeNull();
    expect(nowWords(info(1, 'Sam'), t)).toBeNull();
    expect(nowWords(null, t)).toBeNull();
    expect(nowWords(undefined, t)).toBeNull();
  });

  it('is asked for the room in the light every time, for the other first ones once a minute', () => {
    const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    expect(askNow(ids, 'b', {}, 100_000)).toEqual(['b', 'a', 'c', 'd', 'e', 'f']);
    expect(askNow(ids, 'b', { a: 100_000, b: 100_000, c: 100_000, d: 100_000, e: 40_000, f: 40_001 }, 100_000)).toEqual(['b', 'e']);
    expect(askNow(ids, 'h', { a: 100_000, b: 100_000, c: 100_000, d: 100_000, e: 100_000, f: 100_000 }, 100_000)).toEqual(['h']);
    expect(askNow([], undefined, {}, 0)).toEqual([]);
  });
});

describe('who is there', () => {
  it('says names as far as there are some, else how many', () => {
    const say = (count: number, ...names: string[]) => thereWords(info(count, ...names), t);
    expect([say(0), say(1, 'Sam'), say(2, 'Sam', 'Alex'), say(5, 'Sam', 'Alex', 'Max')])
      .toEqual(['Nobody is there now', 'Sam is there', 'Sam and Alex are there', 'Sam, Alex and 3 more are there']);
    expect([say(1), say(4), say(3, 'Sam')]).toEqual(['1 person is there', '4 people are there', '3 people are there']);
  });

  it('does not count my own seat, which waits for me after the app was closed', () => {
    const seat = { id: 'abc', name: null, at: 1, me: 'm1' };
    expect(others(info(2, 'Kim', 'Sam'), seat, 'Kim')).toMatchObject({ count: 1, people: [{ name: 'Sam' }] });
    expect(others(info(2, 'Kim', 'Sam'), { id: 'abc', name: null, at: 1 }, 'Kim').count).toBe(2);
    expect(others(info(2), seat, 'Kim').count).toBe(2);
  });
});
