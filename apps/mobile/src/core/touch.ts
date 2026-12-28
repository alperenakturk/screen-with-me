import type { Member } from '@swm/shared/protocol';

/** Card APP20, "Hold a hand": my finger rests on their face and their phone hums; when both hold, both beat together. */
export type Held = 'none' | 'mine' | 'theirs' | 'both';

/** While a finger rests, it is said again this often. */
export const AGAIN_MS = 2000;
/** So long without a word and they have let go: a line that broke never says so. */
export const GONE_MS = 5000;
/** One beat of a calm heart. */
export const BEAT_MS = 1050;

export const heldOf = (mine: boolean, theirs: boolean): Held => (mine ? (theirs ? 'both' : 'mine') : theirs ? 'theirs' : 'none');

/** Until the next beat. `now` is the room's clock, the same on both phones: so neither has to tell the other when. */
export const untilBeat = (now: number): number => BEAT_MS - (now % BEAT_MS);

/** Whom I could hold: the other one of exactly two people (`everyone`), both looking at the room. */
export function handOf(people: readonly Member[], me: string | null, shut: (who: Member) => boolean): string | null {
  const mine = people.find((m) => m.id === me);
  const other = people.find((m) => m !== mine);
  if (!mine || !other || people.length !== 2 || mine.away || other.away || shut(other)) return null;
  return other.id;
}
