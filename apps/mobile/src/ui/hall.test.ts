import { describe, expect, it } from 'vitest';
import { figureTop, hallOf, more, seated, type Hall } from './hall.ts';

/** The places the first page gives its hall: phones from the smallest on, with and without tickets under it, a lying phone's half, tablets. */
const PLACES = [[320, 150], [360, 118], [360, 170], [360, 235], [390, 366], [430, 404], [600, 420], [800, 640], [700, 700], [380, 290], [340, 240]] as const;
const halls = PLACES.map(([w, h]) => ({ is: `${w}x${h}`, w, h, hall: hallOf(w, h) }));
const right = ({ x, w }: { x: number; w: number }) => x + w;

describe('the hall of the first page', () => {
  it('is the picked drawing on an ordinary phone', () => {
    const { screen, front, back } = hallOf(390, 366);
    expect(screen.w).toBeGreaterThan(280);
    expect(front.x).toHaveLength(5);
    expect(front.size).toBeGreaterThan(58);
    expect(back!.x).toHaveLength(7);
  });

  it.each(halls)('everything stands inside its place: $is', ({ w, h, hall }) => {
    const { screen, front, back } = hall;
    expect(screen.x).toBeGreaterThanOrEqual(24);
    expect(right(screen)).toBeLessThanOrEqual(w - 24);
    expect(screen.y).toBeGreaterThanOrEqual(0);
    for (const row of back ? [front, back] : [front]) {
      expect(row.x[0]!).toBeGreaterThanOrEqual(6);
      expect(row.x.at(-1)! + row.size).toBeLessThanOrEqual(w - 6);
    }
    expect(front.y + front.size).toBeLessThanOrEqual(h);
  });

  it.each(halls)('the screen has the shape of a film, in the middle, and is the largest thing there: $is', ({ w, hall: { screen, front } }) => {
    expect(screen.w / screen.h).toBeCloseTo(16 / 9, 1);
    expect(screen.x + screen.w / 2).toBeCloseTo(w / 2, 0);
    expect(screen.w).toBeGreaterThan(2 * front.size);
  });

  it.each(halls)('faces in the front row are big enough to know, and no seat covers more than the lowest part of the screen: $is', ({ hall: { screen, front, back } }) => {
    expect(front.size).toBeGreaterThanOrEqual(38);
    expect((back ?? front).y).toBeGreaterThanOrEqual(screen.y + screen.h * 0.88);
  });

  it('where there is more height than the screen needs, it hangs between ceiling and seats, not on the seats', () => {
    const { screen, back } = hallOf(390, 429);
    const [above, under] = [screen.y, back!.y - screen.y - screen.h];
    expect(above).toBeGreaterThan(40);
    expect(under).toBeGreaterThan(40);
  });

  it.each(halls)('nobody in the second row ends before the front row hides them: $is', ({ hall: { back, front } }) => {
    if (back) expect(figureTop('back', back) + back.size).toBeGreaterThan(front.y + front.size * 0.15);
    // In the front row the backs nearest to us begin there.
    expect(figureTop('front', front) + front.size).toBeGreaterThan(front.y + front.size * 0.8);
  });

  it('says how many friends found no seat', () => {
    const hall = hallOf(360, 118);
    const seats = hall.front.x.length - 1;
    expect([0, seats, seats + 1, seats + 5].map((friends) => more(hall, friends))).toEqual([0, 0, 2, 6]);
  });

  it.each(halls)('my seat is the middle one: $is', ({ w, hall: { front, mine } }) => {
    expect(front.x.length % 2).toBe(1);
    expect(front.x[mine]! + front.size / 2).toBeCloseTo(w / 2, 0);
  });
});

describe('who sits where', () => {
  const hall: Hall = hallOf(390, 366);
  const places = seated(hall, 30);

  it('friends sit next to me first, never on my seat, then in the row before the screen', () => {
    expect(places.slice(0, 4).map((p) => [p.row, p.seat])).toEqual([['front', 1], ['front', 3], ['front', 0], ['front', 4]]);
    expect(places.some((p) => p.row === 'front' && p.seat === hall.mine)).toBe(false);
    expect(places.slice(4).every((p) => p.row === 'back')).toBe(true);
  });

  it('nobody shares a seat, and who has none is not drawn: the words say how many there are', () => {
    expect(new Set(places.map((p) => `${p.row}${p.seat}`)).size).toBe(places.length);
    expect(places).toHaveLength(4 + 7);
    expect(seated(hall, 2)).toHaveLength(2);
    expect(seated(hall, 0)).toEqual([]);
  });
});
