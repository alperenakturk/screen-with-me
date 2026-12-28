import { afterEach, describe, expect, it } from 'vitest';
import { setLanguage } from '../texts/index.ts';
import { dayWords, hourWords, leftWords, saidAt, ticketWords, whenWords } from './film-words.ts';

const at = (day: number, hour: number, minute = 0) => new Date(2027, 4, day, hour, minute).getTime();
/** The space between the hour and "PM" is a narrow one. */
const plain = (words: string) => words.replace(/\s/g, ' ');

describe('when something was said', () => {
  afterEach(() => setLanguage('en'));

  it('the hour today, with the day in the last week, with the date before that', () => {
    const now = at(20, 16);
    expect([at(20, 9, 5) + 59_900, at(19, 23, 59), at(14, 21), at(13, 21)].map((when) => plain(saidAt(when, now)))).toEqual(['9:05 AM', 'Wed 11:59 PM', 'Fri 9:00 PM', 'May 13 9:00 PM']);
    setLanguage('tr');
    expect([at(20, 9, 5), at(19, 21), at(13, 21)].map((when) => plain(saidAt(when, now)))).toEqual(['09:05', 'Çar 21:00', '13 May 21:00']);
  });
});

describe('the words of the film time', () => {
  afterEach(() => setLanguage('en'));

  it('says the hour today, the day before it later, and never loses a minute to the clocks', () => {
    setLanguage('en');
    const now = at(3, 16);
    expect([at(3, 21), at(3, 21) - 80, at(4, 21) - 80, at(5, 21)].map((when) => plain(whenWords(when, now)))).toEqual(['9:00 PM', '9:00 PM', 'tomorrow 9:00 PM', 'Wednesday 9:00 PM']);
    expect(plain(whenWords(at(4, 0) - 80, now, true))).toBe('Tomorrow 12:00 AM');
    expect(dayWords(at(3, 21), now)).toBe('Today');
    // Somebody reads the ticket tomorrow.
    expect(plain(ticketWords(at(4, 21)))).toBe('We start on Tuesday 9:00 PM.');
  });

  it('says it in Turkish', () => {
    setLanguage('tr');
    expect([hourWords(at(3, 21)), whenWords(at(4, 21), at(3, 16)), leftWords(125 * 60_000), leftWords(0)]).toEqual(['21:00', 'yarın 21:00', '2 sa 5 dk kaldı', 'Birazdan']);
  });
});
