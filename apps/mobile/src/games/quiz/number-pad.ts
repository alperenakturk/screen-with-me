/** A number typed on our own keys, as it stands: digits, one point, a minus before it. The value and the look come from it. */
export type Key = '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | 'point' | 'minus' | 'back';

/** The table keeps two decimals and nothing beyond a million millions. */
const WHOLE = 12;
const DECIMALS = 2;

export function press(typed: string, key: Key): string {
  if (key === 'back') return typed.slice(0, -1);
  if (key === 'minus') return typed.startsWith('-') ? typed.slice(1) : `-${typed}`;
  const [whole = '', decimals] = typed.replace('-', '').split('.');
  if (key === 'point') return decimals !== undefined ? typed : `${typed}${whole ? '' : '0'}.`;
  if (decimals !== undefined ? decimals.length >= DECIMALS : whole.length >= WHOLE) return typed;
  // No number begins with "00".
  if (decimals === undefined && whole === '0') return typed.slice(0, -1) + key;
  return typed + key;
}

/** `null`: not a number yet. */
export function valueOf(typed: string): number | null {
  if (!/\d/.test(typed)) return null;
  const value = Number(typed);
  return Number.isFinite(value) ? (value === 0 ? 0 : value) : null;
}

const marks = { en: { group: ',', point: '.' }, tr: { group: '.', point: ',' } } as const;
export const pointOf = (language: 'en' | 'tr'): string => marks[language].point;

/** What the number counts, as far as it changes how it is written: a year's digits are never parted, millions are said behind it. */
export type Unit = 'year' | 'million' | null;
/** The bank asks in these words. */
export const unitOf = (question: string): Unit => (/\b(what|which) year\b|hangi yıl|kaç yılında/i.test(question) ? 'year' : /how many million|kaç milyon/i.test(question) ? 'million' : null);

/** "1,760,000" and "-3.5" in English, "1.760.000" and "-3,5" in Turkish; a year stays whole: "1889"; "5.9 million". */
export function show(typed: string | number, language: 'en' | 'tr', unit: Unit = null): string {
  const text = String(typed);
  const minus = text.startsWith('-');
  const [whole = '', decimals] = text.replace('-', '').split('.');
  const { group, point } = marks[language];
  const grouped = unit !== 'year' || whole.length > 4 ? whole.replace(/\B(?=(\d{3})+$)/g, group) : whole;
  return `${minus ? '−' : ''}${grouped}${decimals === undefined ? '' : point + decimals}${unit === 'million' ? (language === 'tr' ? ' milyon' : ' million') : ''}`;
}
