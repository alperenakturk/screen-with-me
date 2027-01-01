import { afterEach, describe, expect, it } from 'vitest';
import { setLanguage, t } from '../texts/index.ts';
import { dayOf, dayName, howLong, joined, month, onlyOne, toSend, weekday, whatWasOn } from '@swm/shared/evening-words';
import type { Evening } from '@swm/shared/evenings';

const at = (...when: [number, number, number, number, number]) => ({ at: new Date(...when).getTime() });
const evening: Evening = {
  id: 'x', room: 'friday123', name: 'Friday crew', ...at(2026, 11, 18, 21, 5), end: 0, ms: 102 * 60_000, videos: 2, shorts: 31, games: 0,
  people: ['Sam', 'Alex', 'Maya'].map((name) => ({ key: name, name, ms: 1 })), best: { title: 'Six scoops, one cone', ms: 1, heard: 0 },
};

describe('evening words', () => {
  afterEach(() => setLanguage('en'));

  it('two in the morning is still last night', () => {
    expect([weekday(evening, 'en'), month(evening, 'en'), dayOf(evening).getDate()]).toEqual(['Friday', 'December', 18]);
    expect(weekday(at(2026, 11, 19, 2, 0), 'en')).toBe('Friday');
    expect(weekday(at(2026, 11, 19, 9, 0), 'tr')).toBe('Cumartesi');
  });

  it('says the weekday of the last days only: an old "Friday" would be taken for the last one', () => {
    const days = (n: number) => evening.at + n * 86_400_000;
    expect([0, 1, 6].map((n) => dayName(evening, 'en', days(n)))).toEqual(['Friday', 'Friday', 'Friday']);
    expect([7, 40].map((n) => dayName(evening, 'en', days(n)))).toEqual(['December 18', 'December 18']);
    expect(dayName(evening, 'tr', days(7))).toBe('18 Aralık');
  });

  it('says of a single video that it was watched, not that it was the longest', () => {
    const one = { ...evening, videos: 1, shorts: 0 };
    expect([onlyOne(evening), onlyOne(one), onlyOne({ ...one, videos: 0, shorts: 1 })]).toEqual([false, true, true]);
    expect(toSend(one, 'en', t)).toContain('\n1 video\nWe watched: Six scoops, one cone');
    setLanguage('tr');
    expect(toSend(one, 'tr', t)).toContain('\n1 video\nİzlediğimiz: Six scoops, one cone');
  });

  it('says how long and what was on', () => {
    expect([102, 60, 12, 0].map((n) => howLong({ ms: n * 60_000 }, t))).toEqual(['1 h 42 min together', '1 h together', '12 min together', '1 min together']);
    expect(whatWasOn({ videos: 2, shorts: 31, games: 1 }, t)).toBe('2 videos, 31 Shorts and 1 game');
    expect(whatWasOn({ videos: 1, shorts: 0, games: 0 }, t)).toBe('1 video');
    expect(whatWasOn({ videos: 0, shorts: 0, games: 0 }, t)).toBeNull();
    expect(joined(['Sam'], t)).toBe('Sam');
  });

  it('shares words only: the room\'s address lets people in and is never in them', () => {
    expect(toSend(evening, 'en', t)).toBe('🎟️ Friday crew, December 18\nWith Sam, Alex and Maya, 1 h 42 min together\n2 videos and 31 Shorts\nThe longest: Six scoops, one cone');
    setLanguage('tr');
    expect(toSend(evening, 'tr', t)).toBe('🎟️ Friday crew, 18 Aralık\nSam, Alex ve Maya ile 1 saat 42 dk birlikte\n2 video ve 31 Shorts\nEn uzunu: Six scoops, one cone');
    expect(toSend({ ...evening, name: null }, 'en', t)).not.toContain('friday123');
  });
});
