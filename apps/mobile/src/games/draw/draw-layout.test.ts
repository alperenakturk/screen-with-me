import { describe, expect, it } from 'vitest';
import type { Rect } from '../../layout/room-layout.ts';
import { drawPlaces, TALK_LINE, VERDICT, type Role } from './draw-layout.ts';

const touch = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (a: Rect, b: Rect) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
const ROLES: Role[] = ['draw', 'guess', 'look'];
/** What the table's frame leaves on a window. */
const stage = (width: number, height: number, top = 47, low = 38): Rect => ({ x: 12, y: top + 52, w: width - 24, h: height - top - 52 - low });

describe('where everything stands at the easel', () => {
  it('nothing lies on anything else or leaves the stage, the paper is 4 : 3', () => {
    let seen = 0;
    for (let width = 320; width <= 1400; width += 17) for (let height = 340; height <= 1400; height += 23) for (const role of ROLES) for (const button of [48, 56]) for (const people of [2, 8]) {
      const s = stage(width, height, 20, 4);
      // Drawing in one column needs about the height of the smallest phone.
      if (role === 'draw' && s.h < 460 && !(s.w >= 560 && s.w >= s.h * 1.25)) continue;
      if (role === 'draw' && s.h < 310) continue;
      const p = drawPlaces(s, role, people, button);
      const name = `${width}x${height} ${role} ${button} ${people}`;
      const all = [p.head, p.paper, p.people, p.talk, p.tools, p.colors, p.field, p.card].filter((r) => r !== null);
      all.forEach((a, i) => {
        if (!(a.w > 0 && a.h > 0 && inside(a, s)) || all.slice(i + 1).some((b) => touch(a, b))) throw new Error(`${name}: ${JSON.stringify(p)}`);
      });
      if (Math.abs(p.paper.w - (p.paper.h * 4) / 3) > 1) throw new Error(name);
      seen++;
    }
    expect(seen).toBeGreaterThan(10_000);
  });

  it('all colours are in view, each as wide as a thumb from 360 points on', () => {
    for (let width = 360; width <= 1300; width += 5) {
      const { colors, tools } = drawPlaces(stage(width, 800), 'draw', 3);
      expect([tools!.x, tools!.w]).toEqual([colors!.x, colors!.w]);
      expect(colors!.w / colors!.cols).toBeGreaterThanOrEqual(48);
      expect(colors!.h / Math.ceil(21 / colors!.cols)).toBeGreaterThanOrEqual(48);
    }
    expect(drawPlaces(stage(360, 800), 'draw', 3).colors!.cols).toBe(7);
  });

  it('who draws on an ordinary phone has the whole width, on the smallest nearly', () => {
    expect(drawPlaces(stage(390, 844), 'draw', 3).paper.w).toBeGreaterThanOrEqual(364);
    expect(drawPlaces(stage(375, 667, 20, 4), 'draw', 3).paper.w).toBeGreaterThanOrEqual(349);
    expect(drawPlaces(stage(360, 640, 24, 4), 'draw', 3).paper.w).toBeGreaterThanOrEqual(290);
  });

  it('above the keyboard there are the paper, the field and the last guess', () => {
    for (const [width, height, top, keyboard] of [[390, 844, 47, 336], [375, 667, 20, 260], [360, 780, 24, 300], [412, 915, 24, 330]] as const) {
      const p = drawPlaces(stage(width, height, top, keyboard + 8), 'guess', 3);
      expect(p.paper.h, String(width)).toBeGreaterThanOrEqual(180);
      expect(p.talk!.h).toBeGreaterThanOrEqual(TALK_LINE);
      expect(p.field!.h).toBeGreaterThanOrEqual(48);
    }
  });

  it('a lying window has the paper left and the rest right of it', () => {
    for (const [width, height] of [[844, 390], [1180, 820]] as const) {
      const p = drawPlaces(stage(width, height, 0, 21), 'draw', 3);
      expect(p.colors!.x).toBeGreaterThanOrEqual(p.paper.x + p.paper.w);
      expect(p.head.x).toBeGreaterThanOrEqual(p.paper.x + p.paper.w);
    }
  });

  it('typing on a lying phone: the paper as high as the place, my last guess beside it, no empty strips', () => {
    for (const [width, height, keyboard] of [[844, 390, 209], [740, 360, 200], [932, 430, 220]] as const) {
      const s = { x: 12, y: 4, w: width - 24, h: height - keyboard - 12 };
      const p = drawPlaces(s, 'guess', 3);
      expect(p.paper.h).toBe(s.h);
      expect(p.talk!.h).toBeGreaterThanOrEqual(TALK_LINE);
      expect(p.paper.w + p.head.w).toBeGreaterThanOrEqual(s.w * 0.85);
    }
  });

  it('on a tablet everybody stands with name and points beside the paper, on an ordinary phone under it', () => {
    for (const people of [2, 8]) expect(drawPlaces(stage(1180, 820, 24, 20), 'draw', people).people!.list).toBe(true);
    expect(drawPlaces(stage(390, 844), 'draw', 3).people!.list).toBe(false);
  });

  it('a turn is over: a row for each of eight people on every upright phone', () => {
    for (const s of [stage(375, 667, 20, 4), stage(390, 844), stage(360, 640, 24, 4)]) expect(drawPlaces(s, 'look', 8).card!.h).toBeGreaterThanOrEqual(VERDICT + 8 * 32);
  });
});
