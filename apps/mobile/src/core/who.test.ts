import { describe, expect, it } from 'vitest';
import { t } from '../texts/index.ts';
import { others, thereWords } from './who.ts';

const people = (...names: string[]) => names.map((name) => ({ name, avatar: null }));
const info = (count: number, ...names: string[]) => ({ name: null, playing: null, waits: false, count, people: people(...names) });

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
