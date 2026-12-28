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
/** "No" and "Yes" side by side. */
const WORDS = 150;

export interface DeckPlace {
  /** The buttons stand beside the card, not under it. */
  beside: boolean;
  width: number;
  foot: number;
}

/** The card's upper half, with the picture. */
export const topHigh = (width: number): number => EDGE + Math.round(((width - 2 * EDGE) * 9) / 16) + UNDER;
const fits = (high: number, foot: number) => Math.floor(((high - EDGE - UNDER - foot) * 16) / 9) + 2 * EDGE;

export function deckOf({ w, h }: { w: number; h: number }): DeckPlace {
  const beside = w >= 1.4 * h;
  const wide = beside ? w - 3 * MARGIN - WORDS : Math.min(w - 2 * MARGIN, 480);
  const high = beside ? h - PEEK - 2 * GAP : h - HEAD - BUTTONS - PEEK - 3 * GAP;
  const large = fits(high, FOOT);
  const foot = large >= Math.min(wide, 240) ? FOOT : LOW_FOOT;
  return { beside, foot, width: Math.max(160, Math.min(wide, foot === FOOT ? large : fits(high, LOW_FOOT))) };
}
