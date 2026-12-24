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

/** The bank asks for years in these words; their digits are never parted. */
export const asksYear = (question: string): boolean => /\b(what|which) year\b|hangi yıl|kaç yılında/i.test(question);

/** "1,760,000" and "-3.5" in English, "1.760.000" and "-3,5" in Turkish; a year stays whole: "1889". */
export function show(typed: string | number, language: 'en' | 'tr', year = false): string {
  const text = String(typed);
  const minus = text.startsWith('-');
  const [whole = '', decimals] = text.replace('-', '').split('.');
  const { group, point } = marks[language];
  const grouped = !year || whole.length > 4 ? whole.replace(/\B(?=(\d{3})+$)/g, group) : whole;
  return `${minus ? '−' : ''}${grouped}${decimals === undefined ? '' : point + decimals}`;
}
