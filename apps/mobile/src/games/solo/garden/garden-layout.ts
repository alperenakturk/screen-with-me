import { POTS } from '@swm/shared/games/garden';
import type { Rect } from '../../../layout/room-layout.ts';
import { between, rect, type TableNeeds } from '../../table-layout.ts';

/** The pots are drawn on a sill 360 wide; `scale` makes them as large as the place allows. */
export const SILL = { w: 360, board: 24, /** From the sill up to the top of the tallest flower. */ tall: 262 };
/** Where the pots stand, in parts of the sill. */
const SPOTS = [0.17, 0.5, 0.83];
const LINE = 34;
const TRAY = 88;
const GAP = 6;
const CAN = 72;
const WIDEST = 720;

export interface GardenPlaces {
  /** The window with the sill at its lower edge. */
  window: Rect;
  scale: number;
  /** How far the sill's upper edge is from the window's top. */
  sill: number;
  /** The middle of each pot, from the window's left. */
  pots: number[];
  /** What a finger can hit of a pot: from the top of its plant down to the sill. */
  reach: { w: number; h: number };
  /** Who is here, or what has just happened. */
  line: Rect;
  /** The book of plants and the seeds. */
  tray: Rect;
  /** Where the can stands while nobody holds it. */
  can: Rect;
  /** The seeds stand under each other beside the window. */
  aside: boolean;
}

/** The least and the wished stage, for `tableFrame`. */
export const gardenNeeds = (width: number): Omit<TableNeeds, 'keep'> => ({ least: { w: 296, h: 220 + LINE + TRAY + 2 * GAP }, want: (width >= 600 ? 460 : 330) + LINE + TRAY + 2 * GAP });

export function gardenPlaces(stage: Rect): GardenPlaces {
  const aside = stage.h < 400 && stage.w > stage.h * 1.4;
  const side = aside ? between(stage.w * 0.34, 180, 280) : 0;
  const w = Math.min(WIDEST, stage.w - (aside ? side + 16 : 0));
  const x = aside ? stage.x : stage.x + (stage.w - w) / 2;
  const h = aside ? stage.h : stage.h - LINE - TRAY - 2 * GAP;
  const scale = Math.min(w / SILL.w, h / (SILL.tall + SILL.board));
  const window = rect(x, stage.y, w, h);
  const right = x + w + 16;
  const tray = aside ? rect(right, stage.y + 52 + GAP, side, stage.h - 52 - GAP) : rect(x, stage.y + h + LINE + 2 * GAP, w, TRAY);
  const can = aside ? rect(tray.x + tray.w - CAN, tray.y, CAN, TRAY) : rect(tray.x + tray.w - CAN, tray.y, CAN, tray.h);
  return {
    window, scale, aside, sill: Math.round(h - SILL.board * scale),
    pots: SPOTS.slice(0, POTS).map((part) => Math.round(w * part)),
    reach: { w: Math.floor(w * 0.32), h: Math.round(SILL.tall * scale * 0.86) },
    line: aside ? rect(right, stage.y, side, 52) : rect(x, stage.y + h + GAP, w, LINE),
    tray, can,
  };
}

/** The can's spout is at the finger; over the right half the can lies on its other side, so it never leaves the window. */
export const turned = (x: number, width: number): boolean => x > width * 0.55;
/** Where the finger has the spout, in the window. It never goes so high that the can would leave it: above lies the film. */
export const spoutAt = ({ window }: Pick<GardenPlaces, 'window'>, pageX: number, pageY: number, size: number): { x: number; y: number } => ({ x: between(pageX - window.x, 0, window.w), y: Math.max(pageY - window.y, CAN_UP * size) });
/** So far the can reaches above the finger. */
export const CAN_UP = 110;
/** The pot under the water, if the finger is above its rim. */
export function wetPot({ pots, window, sill, scale }: Pick<GardenPlaces, 'pots' | 'window' | 'sill' | 'scale'>, x: number, y: number): number | null {
  if (y > sill + 10 || y < 0) return null;
  const near = pots.findIndex((pot) => Math.abs(pot - x) < Math.min(window.w / 6, 52 * scale));
  return near < 0 ? null : near;
}
