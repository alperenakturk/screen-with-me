/**
 * What the hand feels: `tick` a new square under the finger, `land` a piece comes down, `turn` it is my move now, `won`,
 * `no` a guess that was wrong. The phone's own setting for touch feedback decides whether anything is felt.
 */
export type Feel = 'tick' | 'land' | 'turn' | 'won' | 'no';

let hand: (what: Feel) => void = () => undefined;
/** The phone's part (haptics) is put in from outside, so everything here runs without a phone. */
export const setHand = (next: (what: Feel) => void): void => { hand = next; };
export const feel = (what: Feel): void => hand(what);
