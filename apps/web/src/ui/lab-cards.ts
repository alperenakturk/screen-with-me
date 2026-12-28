import type { BothCard } from '@swm/shared/both';

/**
 * Test Lab, "Pick together": four open films as the cards, so a try costs no search. A file of its own: the lab loads
 * without a room, and importing ui/both.ts from there would split the room's chunk.
 */
export const LAB_CARDS: BothCard[] = [
  { id: 'aqz-KE-bpKQ', title: 'Big Buck Bunny', seconds: 635 },
  { id: 'eRsGyueVLvQ', title: 'Sintel', seconds: 888 },
  { id: 'R6MlUcmOul8', title: 'Tears of Steel', seconds: 734 },
  { id: 'TLkA0RELQ1g', title: 'Elephants Dream', seconds: 654 },
];
