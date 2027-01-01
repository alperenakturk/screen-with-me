import { wider } from './looks.ts';
import { worn } from './theme.ts';

/** How wide the letters of our title font are, in parts of its size (read from `BricolageGrotesque-ExtraBold.ttf`, rounded up). */
const WIDTHS: Record<string, string> = {
  0.20: "'",
  0.22: ',’',
  0.26: '.',
  0.28: ':',
  0.30: 'ijlı',
  0.32: 'I!',
  0.34: '()',
  0.36: '1-',
  0.40: 'J',
  0.42: 'ft',
  0.44: '?',
  0.46: 'r',
  0.52: 'L7',
  0.54: 'z+',
  0.56: 's',
  0.58: 'cTZ',
  0.60: 'aevx',
  0.62: 'gkoyF235',
  0.64: 'uE4',
  0.66: 'bdhnpqPS9',
  0.68: 'Y068',
  0.70: 'BCKRV',
  0.72: 'ADX',
  0.74: 'GHOQU',
  0.76: '&',
  0.80: 'N',
  0.90: 'w',
  0.96: 'M',
  0.98: 'm',
  1.00: '%',
  1.02: 'W@',
};
const wide = new Map(Object.entries(WIDTHS).flatMap(([width, letters]) => [...letters].map((c) => [c, Number(width)] as const)));
/** An accent does not make a letter wider; what the font does not have (another script, an emoji) counts as a full square. */
const letter = (c: string) => wide.get(c) ?? wide.get(c.normalize('NFD')[0]!) ?? 1.1;
const SPACE = 0.23;
/** How much wider the titles of the chosen font are. What is always drawn in our own (the evening's recap) counts with 1. */
export const titleWide = (): number => wider[worn.now().letters];
/** How wide a name is in one line in our own title font, in parts of its size. */
export const titleWidth = (text: string): number => text.split(/\s+/).filter(Boolean).map(widthOf).reduce((sum, word, i) => sum + word + (i > 0 ? SPACE : 0), 0);
const widthOf = (word: string) => [...word].reduce((sum, c) => sum + letter(c), 0);

/** The size of the words under the dock's drawings, each in one line of `room`: the widest word decides for all. Our title font's letters are as wide as our text font's or wider, in every font to choose (fit.test.ts measures them). */
export const dockLetter = (words: readonly string[], room: number, scale: number): number =>
  Math.min(15, Math.floor(room / (Math.max(...words.map(titleWidth)) * titleWide() * Math.min(1.5, scale))));

/** The biggest title that breaks between words only, needs no more than `lines` lines and is no higher than `high`. A single endless word may still break. */
export function titleSize(text: string, width: number, { most, least, lines, high = Infinity, wide = titleWide() }: { most: number; least: number; lines: number; high?: number; wide?: number }): number {
  const words = text.split(/\s+/).filter(Boolean).map((word) => widthOf(word) * wide);
  for (let size = most; size > least; size--) {
    let [used, row] = [1, 0];
    let fits = true;
    for (const word of words) {
      if (word * size > width) { fits = false; break; }
      if (row > 0 && (row + SPACE + word) * size > width) { used++; row = word; } else row += (row > 0 ? SPACE : 0) + word;
    }
    if (fits && used <= lines && used * size * 1.02 <= high) return size;
  }
  return least;
}
