import { en } from './en.ts';
import { tr } from './tr.ts';

export type TextKey = keyof typeof en;
export type Language = 'en' | 'tr';
/** Each in its own words. */
export const LANGUAGES: readonly (readonly [Language, string])[] = [['en', 'English'], ['tr', 'Türkçe']];
export const tables: Record<Language, Record<TextKey, string>> = { en, tr };

/** English on every phone, as on the site; Turkish is chosen in the settings. */
let language: Language = 'en';
const listeners = new Set<() => void>();
export const getLanguage = (): Language => language;
export function setLanguage(next: Language): void {
  language = next;
  for (const listener of [...listeners]) listener();
}
export function onLanguage(listener: () => void): () => void {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** The words for `key`; `{name}` in them becomes `values.name`. */
export function t(key: TextKey, values: Record<string, string | number> = {}): string {
  return tables[language][key].replace(/\{(\w+)\}/g, (whole, name: string) => (Object.hasOwn(values, name) ? String(values[name]) : whole));
}
