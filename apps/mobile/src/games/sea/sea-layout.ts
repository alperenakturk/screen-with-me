import type { Rect } from '../../layout/room-layout.ts';
import { between, gridOf, rect, type TableNeeds } from '../table-layout.ts';

/** Around the squares: room for the letters above and the numbers at the left, an edge at the other two sides. */
export const RIM = { lead: 16, tail: 4 } as const;
const EDGES = RIM.lead + RIM.tail;
const SIDE = 10;
export const sideOf = (cell: number): number => SIDE * cell + EDGES;

/** A sea with its edge, and the side of a square. */
export interface SeaPlace { place: Rect; cell: number }

export interface SeaPlaces {
  /** Everybody at the table: two plates, or up to six narrow ones. */
  people: Rect;
  /** Two plates stand under each other. */
  stacked: boolean;
  /** One line (beside the sea: two): what has happened, whose turn it is. */
  line: Rect;
  sea: SeaPlace;
  /** Where there is room: my own sea, while the large one is the one I shoot at. Its name and ships stand under it (`name`), as under the large one. */
  second: (SeaPlace & { name: Rect }) | null;
  /** The buttons while placing, then the ships of the large sea that are still afloat. */
  foot: Rect;
}

const PEOPLE = 52;
const CHIPS = 60;
const LINE = 26;
const FOOT = 48;
const GAP = 8;
const MOST = 52;
/** Beside a sea: a column for the people and the words. */
const COLUMN = 360;
const BESIDE = 20;
/** Smaller than this a second sea says nothing. */
const LEAST_SECOND = 18;

const cellIn = (side: number, most = MOST) => between(Math.floor((side - EDGES) / SIDE), 1, most);
/** The large sea's share where another one stands beside it. */
const share = (w: number) => (w - BESIDE) * 0.6;
const peopleHigh = (people: number) => (people > 2 ? CHIPS : 2 * PEOPLE + GAP);
const UP = PEOPLE + LINE + FOOT + 2.5 * GAP;

/** The least and the wished stage, for `tableFrame`: on a phone squares of 27. */
export function seaNeeds(width: number): Omit<TableNeeds, 'keep'> {
  const least = { w: 290, h: UP + CHIPS - PEOPLE + sideOf(26) };
  if (width < 600) return { least, want: UP + sideOf(cellIn(width - 24)) + 24 };
  const w = width - 40;
  const main = sideOf(cellIn(share(w)));
  const second = sideOf(cellIn(Math.min(COLUMN, w - main - BESIDE)));
  return { least, want: Math.max(main + GAP + FOOT, peopleHigh(2) + 2 * LINE + LINE + second + 2 * GAP) };
}

/** `people`: seats at the table; `both`: a second sea is wanted. */
export function seaPlaces(stage: Rect, people: number, both: boolean): SeaPlaces {
  const beside = stage.w >= 500 || stage.w > stage.h * 1.2;
  if (!beside) {
    const high = people > 2 ? CHIPS : PEOPLE;
    const fixed = UP + high - PEOPLE;
    const cell = cellIn(Math.min(stage.w, stage.h - fixed));
    const side = sideOf(cell);
    // What is over makes the gaps wider before it goes above and below.
    const spare = Math.max(0, stage.h - fixed - side);
    const gap = GAP + Math.min(10, spare / 4);
    const y = stage.y + (stage.h - (fixed - 2.5 * GAP + 2.5 * gap + side)) / 2;
    const row = (at: number, h: number) => rect(stage.x, at, stage.w, h);
    const sea = rect(stage.x + (stage.w - side) / 2, y + high + gap + LINE + gap / 2, side, side);
    return { people: row(y, high), stacked: false, line: row(y + high + gap, LINE), sea: { place: sea, cell }, second: null, foot: row(sea.y + side + gap, FOOT) };
  }

  // Low or wide: the sea left, everything else in a column right of it.
  const cell = cellIn(Math.min(stage.h, share(stage.w)));
  const side = sideOf(cell);
  const column = Math.min(COLUMN, stage.w - side - BESIDE);
  const top = peopleHigh(people);
  const words = 2 * LINE;
  // Two seas: the ships of the large one stand right under it, where there is room.
  const fits = both && side + GAP + FOOT <= stage.h;
  const small = both ? cellIn(Math.min(column, stage.h - top - words - LINE - 2 * GAP - (fits ? 0 : FOOT + 2 * GAP)), cell) : 0;
  const second = small >= LEAST_SECOND ? sideOf(small) : 0;
  const under = fits && second > 0;
  const told = top + GAP + words + (second ? GAP + LINE + second : 0);
  const all = Math.min(stage.h, Math.max(under ? side + GAP + FOOT : side, under ? told : told + GAP + FOOT));
  const y = stage.y + (stage.h - all) / 2;
  const x = stage.x + (stage.w - side - BESIDE - column) / 2;
  const right = x + side + BESIDE;
  const line = rect(right, y + top + GAP, column, words);
  return {
    people: rect(right, y, column, top), stacked: people <= 2, line,
    sea: { place: rect(x, second ? y : y + (all - side) / 2, side, side), cell },
    second: second ? { place: rect(right, line.y + words + GAP, second, second), name: rect(right, line.y + words + GAP + second, second, LINE), cell: small } : null,
    foot: under ? rect(x, y + side + GAP, side, FOOT) : rect(right, y + all - FOOT, column, FOOT),
  };
}

/** Over each sea after a game: a face, a name, how many ships are left. */
export const SEA_HEAD = 42;
/** The edge of a sea without letters and numbers. */
export const PLAIN_RIM = 4;
export const seasGrid = (n: number, place: Rect) => gridOf(n, place, { cols: SIDE, rows: SIDE, rim: PLAIN_RIM, most: 34 }, SEA_HEAD);
