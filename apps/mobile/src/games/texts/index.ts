import { getLanguage, type Language } from '../../texts/index.ts';

export type Table<K extends string> = Record<Language, Record<K, string>>;
/** Every table of words of the games, for the test that compares the languages. */
export const all: Table<string>[] = [];

/** The words of one part of the games: both languages side by side, chosen when they are asked for. `{name}` becomes `values.name`. */
export function words<K extends string>(table: Table<K>): (key: K, values?: Record<string, string | number>) => string {
  all.push(table);
  return (key, values = {}) => table[getLanguage()][key].replace(/\{(\w+)\}/g, (whole, name: string) => (Object.hasOwn(values, name) ? String(values[name]) : whole));
}
