/**
 * Where everything stands in the hall of the first page (the owner's pick of 1 Jan 2027, "Auditorium"): a screen between
 * curtains, a row of seats before it, and the front row with my seat in the middle. Measured on the picked drawing, which is
 * 390 wide and 366 high. The place the page has left decides, never the name of the device.
 */
export interface Row { /** The left edge of every seat. */ x: number[]; y: number; size: number }
export interface Hall {
  screen: { x: number; y: number; w: number; h: number };
  /** The row before the screen; a low hall has none. */
  back: Row | null;
  front: Row;
  /** My seat in the front row. */
  mine: number;
}

/** So wide are the curtains at least, beside the widest screen. */
const CURTAIN = 47;
const EDGE = 14;
/** From one seat to the next, in seat widths. */
const PITCH = 1.1;
const BACK_PITCH = 1.143;
const SMALLEST = 40;
/** Lower than this there is no place for the second row. */
const LOW = 200;

const rowOf = (width: number, count: number, size: number, pitch: number, y: number): Row => {
  const first = (width - (count - 1) * pitch - size) / 2;
  return { x: Array.from({ length: count }, (_, i) => first + i * pitch), y, size };
};

export function hallOf(width: number, height: number): Hall {
  const low = height < LOW;
  const wanted = Math.max(SMALLEST, height * 0.17);
  const sizeOf = (count: number) => Math.min(wanted, (width - 2 * EDGE) / (count * PITCH));
  let count = 5;
  // A wide hall gets more seats rather than an empty floor beside them.
  while (sizeOf(count + 2) >= Math.max(SMALLEST, 0.85 * wanted)) count += 2;
  const size = sizeOf(count);
  const front = rowOf(width, count, size, size * PITCH, height - size * (low ? 1.3 : 1.71));
  const small = size * 0.68;
  const pitch = small * BACK_PITCH;
  const back = low ? null : rowOf(width, Math.floor((width - 2 * EDGE - small) / pitch) + 1, small, pitch, front.y - size * 0.5);
  const bottom = back ? back.y - size * 0.5 : front.y + size * 0.1;
  const top = Math.min(30, height * 0.08);
  const h = Math.min(bottom - top, ((width - 2 * CURTAIN) * 9) / 16);
  const w = (h * 16) / 9;
  // A high hall: what is left stands above and below the screen.
  const y = top + (bottom - h - top) * 0.55;
  return { screen: { x: (width - w) / 2, y, w, h }, back, front, mine: (count - 1) / 2 };
}

export interface Place { row: 'front' | 'back'; seat: number }

/** Where somebody's picture begins in their seat: in the front row the head stands out a little, in the second one lower, so that the front row hides where the picture ends. */
export const figureTop = (row: Place['row'], { y, size }: Row): number => (row === 'front' ? y - size * 0.1 : y + size * 0.04);

/** So many friends share the last seat ("+3") when there are more of them than seats; 0: everybody sits. */
export function more(hall: Hall, friends: number): number {
  const seats = hall.front.x.length - 1 + (hall.back?.x.length ?? 0);
  return friends > seats ? friends - seats + 1 : 0;
}

/** The seats of so many friends: next to me first, then outwards, then the row before the screen from its middle. Whoever finds none is only in the words. */
export function seated({ front, back, mine }: Hall, friends: number): Place[] {
  const outwards = (count: number, middle: number) => Array.from({ length: count }, (_, i) => i).sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle) || a - b);
  return [
    ...outwards(front.x.length, mine).filter((seat) => seat !== mine).map((seat): Place => ({ row: 'front', seat })),
    ...(back ? outwards(back.x.length, (back.x.length - 1) / 2).map((seat): Place => ({ row: 'back', seat })) : []),
  ].slice(0, friends);
}
