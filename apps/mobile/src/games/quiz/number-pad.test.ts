import { describe, expect, it } from 'vitest';
import { press, show, unitOf, valueOf, type Key } from './number-pad.ts';

const type = (...keys: Key[]) => keys.reduce(press, '');

describe('the number keys', () => {
  it('build a number', () => {
    expect(valueOf(type('1', '8', '8', '9'))).toBe(1889);
    expect(valueOf(type('3', 'point', '1', '4', '1'))).toBe(3.14);
    expect(valueOf(type('point', '5'))).toBe(0.5);
    expect(valueOf(type('4', '0', 'minus'))).toBe(-40);
    expect(valueOf(type('4', 'minus', 'minus'))).toBe(4);
    expect(valueOf(type('0', '0', '7'))).toBe(7);
    expect(valueOf(type('1', 'point', 'point', '2'))).toBe(1.2);
    expect(valueOf(type('1', '2', 'back'))).toBe(1);
  });
  it('is no number while there is no digit', () => {
    expect([valueOf(''), valueOf(type('minus')), valueOf(type('5', 'back'))]).toEqual([null, null, null]);
    expect(valueOf(type('5', 'point'))).toBe(5);
  });
  it('stops at what the table takes', () => {
    expect(valueOf(Array.from({ length: 20 }, () => '9' as Key).reduce(press, ''))).toBe(999_999_999_999);
  });
  it('is written as each language writes it, a year stays whole and millions are said', () => {
    expect(['In which year was the first PlayStation sold?', 'Roma\'daki Kolezyum hangi yılda açıldı?', 'How many hours are in a leap year?', 'Bir artık yılda kaç saat vardır?', 'About how many million people lived in Gabon in 2023?', 'Gabon\'un 2023 yılındaki nüfusu yaklaşık kaç milyondu?'].map(unitOf)).toEqual(['year', 'year', null, null, 'million', 'million']);
    expect([show(2.3, 'en', 'million'), show(2.3, 'tr', 'million')]).toEqual(['2.3 million', '2,3 milyon']);
    expect([show('1760000', 'en'), show('1760000', 'tr'), show(1889, 'en', 'year'), show(4096, 'en'), show(4096, 'tr'), show(9.58, 'tr'), show('-3.', 'en'), show(-40, 'tr')]).toEqual(['1,760,000', '1.760.000', '1889', '4,096', '4.096', '9,58', '−3.', '−40']);
  });
});
