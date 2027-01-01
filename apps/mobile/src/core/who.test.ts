import { describe, expect, it } from 'vitest';
import { setLanguage, t } from '../texts/index.ts';
import { askNow, countWords, nowWords, others, thereWords, waitWords } from './who.ts';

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
      .toEqual(['Nobody is there now', 'Sam is there', 'Sam and Alex are there', 'Sam, Alex and 3 more']);
    expect([say(1), say(4), say(3, 'Sam')]).toEqual(['1 person is there', '4 people are there', '3 people are there']);
  });

  it('does not count my own seat, which waits for me after the app was closed', () => {
    const seat = { id: 'abc', name: null, at: 1, me: 'm1' };
    expect(others(info(2, 'Kim', 'Sam'), seat, 'Kim')).toMatchObject({ count: 1, people: [{ name: 'Sam' }] });
    expect(others(info(2, 'Kim', 'Sam'), { id: 'abc', name: null, at: 1 }, 'Kim').count).toBe(2);
    expect(others(info(2), seat, 'Kim').count).toBe(2);
  });
});

describe('who waits for me in the hall of the first page', () => {
  const say = (count: number, ...names: string[]) => waitWords({ count, playing: null, people: names.map((name) => ({ name, avatar: null })) }, t);

  it('names up to three, then counts', () => {
    setLanguage('en');
    expect(say(0)).toBe('Nobody is there now');
    expect(say(1, 'Riley')).toBe('Riley is waiting for you');
    expect(say(2, 'Riley', 'Mia')).toBe('Riley and Mia are waiting for you');
    expect(say(3, 'Riley', 'Mia', 'Sam')).toBe('Riley, Mia and Sam are waiting for you');
    expect(say(5, 'Riley', 'Mia', 'Sam', 'Kim', 'Jo')).toBe('Riley, Mia and 3 more are waiting for you');
  });

  it('with a video on they are not waiting, they watch', () => {
    const seen = (count: number, ...names: string[]) => waitWords({ count, playing: 'Big Buck Bunny', people: names.map((name) => ({ name, avatar: null })) }, t);
    setLanguage('en');
    expect(seen(0)).toBe('Nobody is there now');
    expect(seen(1, 'Riley')).toBe('Riley is watching');
    expect(seen(2, 'Riley', 'Mia')).toBe('Riley and Mia are watching');
    expect(seen(3, 'Riley', 'Mia', 'Sam')).toBe('Riley, Mia and Sam are watching');
    expect(seen(5, 'Riley', 'Mia', 'Sam', 'Kim', 'Jo')).toBe('Riley, Mia and 3 more are watching');
    setLanguage('tr');
    expect(seen(3, 'Riley', 'Mia', 'Sam')).toBe('Riley, Mia ve Sam izliyor');
  });

  it('a room with a door says only how many', () => {
    setLanguage('en');
    expect(say(1)).toBe('1 person is there');
    expect(say(4)).toBe('4 people are there');
  });

  it('under a small screen stands one short word', () => {
    setLanguage('tr');
    expect([undefined, null, { count: 0 }, { count: 2 }].map((info) => countWords(info, t))).toEqual(['', '', 'boş', '2 kişi']);
    setLanguage('en');
    expect([{ count: 0 }, { count: 1 }, { count: 2 }].map((info) => countWords(info, t))).toEqual(['empty', '1 person', '2 people']);
  });
});
