import { afterEach, describe, expect, it } from 'vitest';
import { setLanguage, t, tables, type TextKey } from './index.ts';

/** Which ones, not how often: Turkish says "ona" where English says the name again. */
const gaps = (text: string) => [...new Set(text.match(/\{\w+\}/g))].sort();

describe('texts', () => {
  afterEach(() => setLanguage('en'));

  it('has the same keys and the same {gaps} in both languages, and no empty text', () => {
    expect(Object.keys(tables.tr).sort()).toEqual(Object.keys(tables.en).sort());
    for (const key of Object.keys(tables.en) as TextKey[]) {
      expect(gaps(tables.tr[key]), key).toEqual(gaps(tables.en[key]));
      expect(tables.en[key].trim() && tables.tr[key].trim(), key).toBeTruthy();
    }
  });

  it('speaks English until told otherwise', () => {
    expect(t('first.title')).toBe('Pick a seat next to a friend.');
    setLanguage('tr');
    expect(t('first.title')).toBe('Arkadaşının yanına otur.');
  });
});
