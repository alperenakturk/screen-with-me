import { describe, expect, it } from 'vitest';
import { BUTTONS, deckOf, FOOT, GAP, HEAD, PEEK, topHigh } from './deck.ts';

const high = (width: number, foot = FOOT) => topHigh(width) + foot;

describe('where the cards lie', () => {
  it('on an upright phone the card is as wide as the sheet allows, with everything under each other', () => {
    const pack = deckOf({ w: 360, h: 480 });
    expect(pack).toMatchObject({ beside: false, width: 316 });
    expect(HEAD + high(pack.width) + PEEK + BUTTONS + 3 * GAP).toBeLessThanOrEqual(480);
  });

  it('a low sheet has a smaller card, never one that is cut off', () => {
    for (const h of [310, 330, 400]) {
      const pack = deckOf({ w: 360, h });
      expect(pack.beside).toBe(false);
      expect(HEAD + high(pack.width, pack.foot) + PEEK + BUTTONS + 3 * GAP, String(h)).toBeLessThanOrEqual(h);
      expect(pack.width).toBeGreaterThanOrEqual(160);
    }
  });

  it('a wide low place has the buttons beside the card', () => {
    for (const [w, h] of [[420, 270], [700, 280], [640, 220]] as const) {
      const pack = deckOf({ w, h });
      expect(pack.beside, `${w}x${h}`).toBe(true);
      expect(high(pack.width, pack.foot) + PEEK + 2 * GAP).toBeLessThanOrEqual(h);
      // "No" and "Yes" side by side need this much.
      expect(w - pack.width - 3 * 22).toBeGreaterThanOrEqual(150);
    }
  });

  it('on a tablet it does not grow without end', () => {
    expect(deckOf({ w: 800, h: 1100 })).toMatchObject({ beside: false, width: 480 });
  });
});
