import type { Rect } from '../../../layout/room-layout.ts';
import { between, rect, type TableNeeds } from '../../table-layout.ts';

export interface SnackPlaces {
  /** The foyer with the guests, down to the counter. */
  scene: Rect;
  /** The counter's board: who it is open for, or what has just happened. */
  counter: Rect;
  /** The two shelves with the eight stands. */
  shelves: Rect;
  /** One stand with its tag below it. */
  cell: { w: number; h: number; /** Side of its picture. */ art: number };
  /** How many a tap buys, and the way to the recipes. */
  foot: Rect;
  /** How large a guest is, and the middle of each, from the scene's left. */
  guest: number;
  seats: number[];
}

const COUNTER = 32;
/** A tag's button. Seen of it are 30. */
export const TAG = 44;
const FOOT = 46;
const GAP = 4;
const WIDEST = 680;
/** The sign with the coins, over the guests. */
export const SIGN = { w: 138, h: 50 };

/** The least and the wished stage, for `tableFrame`. */
export const snackNeeds = (width: number): Omit<TableNeeds, 'keep'> => ({ least: { w: 296, h: 428 }, want: width >= 600 ? 620 : 500 });

export function snackPlaces(stage: Rect): SnackPlaces {
  const aside = stage.h < 400 && stage.w > stage.h * 1.4;
  const all = Math.min(aside ? stage.w : WIDEST, stage.w);
  const x0 = stage.x + (stage.w - all) / 2;
  const w = aside ? Math.floor((all - 14) * 0.46) : all;
  const right = aside ? all - w - 14 : all;
  const x = aside ? x0 + w + 14 : x0;
  const room = aside ? stage.h - FOOT - GAP : stage.h * 0.55 - FOOT;
  const art = Math.round(between(Math.min(Math.floor(room / 2) - TAG, right / 4 - 12), 44, 104));
  const shelf = art + TAG;
  const high = 2 * shelf;
  const foot = rect(x, stage.y + stage.h - FOOT, right, FOOT);
  const shelves = rect(x, foot.y - GAP - high, right, high);
  const sceneHigh = aside ? stage.h - COUNTER : shelves.y - GAP - COUNTER - stage.y;
  const scene = rect(x0, stage.y, w, sceneHigh);
  const guest = Math.floor(between(Math.min(sceneHigh - SIGN.h - 6, w * 0.29), 60, 170));
  return { scene, counter: rect(x0, stage.y + sceneHigh, w, COUNTER), shelves, cell: { w: Math.floor(right / 4), h: shelf, art }, foot, guest, seats: [0.18, 0.5, 0.82].map((part) => Math.round(w * part)) };
}
