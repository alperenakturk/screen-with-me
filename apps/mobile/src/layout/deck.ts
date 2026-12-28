/** How large the cards of "Pick together" are in the place their sheet has. */
export const HEAD = 44;
export const BUTTONS = 56;
export const GAP = 12;
/** So much of the next card shows under the first one. */
export const PEEK = 10;
/** Under the picture: two lines of the title and the time. In a low place one line is enough. */
export const FOOT = 80;
const LOW_FOOT = 56;
/** The paper around the picture; under it as much more as the notches at the sides need, or they would bite into it. */
export const EDGE = 10;
const UNDER = 12;
const MARGIN = 22;
/** The column with "No" and "Yes" beside the card, and what it needs before the two stand side by side in it. */
const WORDS = 150;
const PAIR = 230;

export interface DeckPlace {
  /** The buttons stand beside the card, not under it. */
  beside: boolean;
  /** The buttons stand on each other: side by side their words would break. */
  stack: boolean;
  /** No line over the card: what it says stands in the sheet's head. */
  tight: boolean;
  width: number;
  foot: number;
}

/** The card's upper half, with the picture. */
export const topHigh = (width: number): number => EDGE + Math.round(((width - 2 * EDGE) * 9) / 16) + UNDER;
const fits = (high: number, foot: number) => Math.floor(((high - EDGE - UNDER - foot) * 16) / 9) + 2 * EDGE;

/** `letters`: how much larger than usual this phone writes. */
export function deckOf({ w, h }: { w: number; h: number }, letters = 1): DeckPlace {
  const beside = w >= 1.4 * h;
  const wide = beside ? w - 3 * MARGIN - WORDS : Math.min(w - 2 * MARGIN, 480);
  const tight = !beside && h < 340;
  const high = beside ? h - PEEK - 2 * GAP : h - BUTTONS - PEEK - 2 * GAP - (tight ? 0 : HEAD + GAP);
  const large = fits(high, FOOT);
  const foot = large >= Math.min(wide, 240) ? FOOT : LOW_FOOT;
  const width = Math.max(150, Math.min(wide, foot === FOOT ? large : fits(high, LOW_FOOT)));
  return { beside, stack: beside && w - 3 * MARGIN - width < PAIR * letters, tight, foot, width };
}
