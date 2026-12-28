import { describe, expect, it } from 'vitest';
import { angleTo, BEGIN, edgeAt, fanOf, giveWay, lampAbove, lineBelow, litAt, PITCH, rearAt, SOURCE, type FanInput } from './fan.ts';

/** The first screen's own numbers (`index.tsx`), for a window of this size. `lower`: what stands under the light. */
const place = (width: number, height: number, count: number, lower = 192): FanInput => {
  const scale = width >= 600 ? Math.min(1.93, width / 610) : 1;
  return { width, top: 90, bottom: height - lower, left: Math.max(Math.min(196, width * 0.53), width * 0.52), words: 150 * scale, scale, count, list: width >= 600 ? 0 : 56 };
};
const SCREENS = [[360, 640], [360, 800], [393, 852], [411, 914], [430, 932], [600, 960], [800, 1280], [1280, 800]] as const;
const fans = SCREENS.flatMap(([w, h]) => [2, 3, 4, 9].map((n) => ({ is: `${w}x${h}, ${n} rooms`, input: place(w, h, n), fan: fanOf(place(w, h, n)) })));
const fitting = fans.flatMap(({ is, input, fan }) => (fan ? [{ is, input, fan }] : []));

describe('the light of the first screen turns to a room', () => {
  it('finds a place in every upright window from 360 x 800 on, for as many as four rooms', () => {
    // In a low one two rooms still have it; with more the light stays on the last room, as before.
    expect(fans.filter(({ fan }) => !fan).map(({ is }) => is)).toEqual(['360x640, 3 rooms', '360x640, 4 rooms', '360x640, 9 rooms']);
    expect(fanOf(place(393, 852, 3))!.count).toBe(3);
    expect(fanOf(place(411, 914, 4))!.count).toBe(4);
    expect(fanOf(place(800, 1280, 9))!.count).toBe(4);
  });

  it.each(fitting)('the light never falls on the words of another room: $is', ({ input, fan }) => {
    for (let lit = 0; lit < fan.count; lit++) {
      const rows = fan.rows(lit);
      rows.forEach((y, row) => {
        if (row === lit) return;
        for (const x of [input.left, input.left + input.words]) {
          if (row < lit) expect(y + 14 * input.scale).toBeLessThanOrEqual(edgeAt(fan, x, fan.angles[lit]!, -1));
          else expect(y - 14 * input.scale).toBeGreaterThanOrEqual(edgeAt(fan, x, fan.angles[lit]!, 1));
        }
      });
    }
  });

  it.each(fitting)('nothing leaves the place it has, neither words nor light: $is', ({ input, fan }) => {
    for (let lit = 0; lit < fan.count; lit++) {
      for (const y of fan.rows(lit)) { expect(y - PITCH / 2).toBeGreaterThanOrEqual(input.top); expect(y + PITCH / 2).toBeLessThanOrEqual(fan.bottom); }
      expect(edgeAt(fan, input.width, fan.angles[lit]!, -1)).toBeGreaterThanOrEqual(input.top);
      expect(edgeAt(fan, input.width, fan.angles[lit]!, 1)).toBeLessThanOrEqual(fan.bottom);
    }
  });

  it.each(fitting)('the room in the light has a face, a line and a name of 26 points in two lines inside it: $is', ({ input, fan }) => {
    expect(fan.high).toBeGreaterThanOrEqual(74 * input.scale + 2 * 26);
    for (let lit = 0; lit < fan.count; lit++) {
      const y = fan.rows(lit)[lit]!;
      expect(y - fan.high / 2).toBeGreaterThanOrEqual(edgeAt(fan, input.left, fan.angles[lit]!, -1));
      expect(y + fan.high / 2).toBeLessThanOrEqual(edgeAt(fan, input.left, fan.angles[lit]!, 1));
    }
  });

  it.each(fitting)('the triangle keeps its corners in the window however far it is turned: $is', ({ fan }) => {
    for (const angle of fan.angles) expect(rearAt(fan, angle)).toBeGreaterThanOrEqual(2);
  });

  it('leaves the list of the other rooms its place', () => {
    for (const { input, fan } of fitting) expect(input.bottom - fan.bottom).toBe(input.count > fan.count ? input.list : 0);
  });

  it('turns enough to be seen, and its rooms can be told apart by a thumb', () => {
    for (const { fan } of fitting) {
      const turn = (fan.angles.at(-1)! - fan.angles[0]!) * (180 / Math.PI);
      expect(turn).toBeGreaterThan(5);
      for (let lit = 0; lit < fan.count; lit++) fan.rows(lit).forEach((y, i, all) => { if (i > 0) expect(y - all[i - 1]!).toBeGreaterThan(PITCH - 0.01); });
    }
  });

  it('gives up in a window where the light could only point at one room', () => {
    expect(fanOf(place(800, 360, 4))).toBeNull();
    expect(fanOf(place(393, 852, 1))).toBeNull();
  });
});

describe('a line in cream under the light', () => {
  /** The light's lower edge as it is drawn. */
  const edge = (x: number, width: number, open: number) => SOURCE + ((open - SOURCE) * (x - BEGIN)) / (width - BEGIN);

  it('begins so low that its end is not on the light', () => {
    for (const [end, width, open] of [[308, 360, 150], [200, 360, 150], [340, 393, 150]] as const) {
      expect(lineBelow(end, width, open, 1)).toBeGreaterThan(edge(end, width, open));
      expect(lineBelow(end, width, open, 1)).toBeLessThan(edge(end, width, open) + 12);
    }
  });
  it('needs no more than the light itself, however long it is, and no less than the lamp', () => {
    expect(lineBelow(900, 360, 150, 1)).toBeLessThanOrEqual(158);
    expect(lineBelow(20, 360, 150, 1)).toBeGreaterThanOrEqual(SOURCE);
  });
});

describe('the finger turns the light', () => {
  const fan = fanOf(place(411, 914, 4))!;
  const middle = (fan.count - 1) / 2;

  it('to the room whose name it points at', () => {
    for (let lit = 0; lit < fan.count; lit++) fan.rows(lit).forEach((y, row) => {
      let now = lit;
      // The names move while the light turns, so the finger rests a moment on the one it wants.
      for (let i = 0; i < 4; i++) now = litAt(fan.leave, now, angleTo(fan, fan.aim, y));
      if (Math.abs(row - lit) <= 1) expect(now).toBe(row);
    });
  });

  it('and does not flicker between two rooms', () => {
    for (let lit = 0; lit < fan.count; lit++) {
      for (let angle = -1; angle <= 1; angle += 0.01) {
        const first = litAt(fan.leave, lit, angle);
        expect(litAt(fan.leave, first, angle)).toBe(first);
      }
    }
  });

  it('never past the first or the last', () => {
    expect(litAt(fan.leave, Math.floor(middle), -1.4)).toBe(0);
    expect(litAt(fan.leave, Math.floor(middle), 1.4)).toBe(fan.count - 1);
  });

  it('holds on to its room and follows a little, but not out of its place', () => {
    const last = fan.count - 1;
    expect(giveWay(fan.angles, 1, fan.angles[1]!)).toBe(fan.angles[1]);
    expect(giveWay(fan.angles, 1, fan.angles[1]! + 0.2)).toBeCloseTo(fan.angles[1]! + 0.05);
    expect(giveWay(fan.angles, 1, 1.4)).toBeCloseTo(fan.angles[1]! + 0.12);
    expect(giveWay(fan.angles, 0, -1.4)).toBeCloseTo(fan.angles[0]! - 0.03);
    expect(giveWay(fan.angles, last, 1.4)).toBeCloseTo(fan.angles[last]! + 0.03);
  });
});

describe('a card under the light of the first page', () => {
  it('the light makes room for it and stays below the head of the page', () => {
    expect(lampAbove({ top: 108, bottom: 638, middle: 426, open: 300 })).toEqual({ middle: 373, open: 265 });
    expect(lampAbove({ top: 80, bottom: 364, middle: 284, open: 204 })).toEqual({ middle: 222, open: 142 });
  });
  it('a light that leaves enough room stays where it is', () => expect(lampAbove({ top: 108, bottom: 760, middle: 400, open: 240 })).toEqual({ middle: 400, open: 240 }));
});
