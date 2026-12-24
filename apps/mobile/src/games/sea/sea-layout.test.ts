import { describe, expect, it } from 'vitest';
import type { Rect } from '../../layout/room-layout.ts';
import { tableFrame } from '../table-layout.ts';
import { RIM, seaNeeds, seaPlaces, seasGrid } from './sea-layout.ts';

const touch = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (a: Rect, b: Rect) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w + 1 && a.y + a.h <= b.y + b.h + 1;
const frame = (width: number, height: number, keep = false, insets = { top: 20, bottom: 0, left: 0, right: 0 }, textScale = 1) =>
  tableFrame({ width, height, insets, keyboard: 0, textScale }, { ...seaNeeds(width - insets.left - insets.right), keep });

describe('the places of a sea battle', () => {
  it('lie apart and inside on every window, with and without a second sea', () => {
    // One list for all windows: an `expect` for each of a hundred thousand pairs takes seconds.
    const wrong: string[] = [];
    for (let width = 320; width <= 1400; width += 27) for (let height = 340; height <= 1400; height += 29) for (const textScale of [1, 1.5]) for (const keep of [false, true]) for (const people of [2, 6]) for (const both of [false, true]) {
      if (height < 600 && width < 560) continue;
      const { stage } = frame(width, height, keep, undefined, textScale);
      const p = seaPlaces(stage, people, both);
      const check = (what: string, fine: boolean) => { if (!fine) wrong.push(`${what} ${JSON.stringify({ width, height, keep, people, both, stage, p })}`); };
      const all = [p.people, p.line, p.sea.place, p.foot, ...(p.second ? [p.second.name, p.second.place] : [])];
      all.forEach((a, i) => {
        check(`${i} inside`, a.w > 0 && a.h > 0 && inside(a, stage));
        all.forEach((b, k) => { if (k > i) check(`${i} apart from ${k}`, !touch(a, b)); });
      });
      for (const sea of [p.sea, ...(p.second ? [p.second] : [])]) check('ten squares and the edge', [sea.place.w, sea.place.h].every((side) => side === 10 * sea.cell + RIM.lead + RIM.tail));
      check('squares large enough', p.sea.cell >= (width < 360 || height < 390 ? 22 : 26));
      check('a button fits', p.foot.h >= 48);
    }
    expect(wrong.slice(0, 3)).toEqual([]);
  });

  it('squares of 32 and more on a small phone; an ordinary one can keep the video, with squares of 27', () => {
    const cell = (stage: Rect) => seaPlaces(stage, 2, false).sea.cell;
    expect(cell(frame(375, 667).stage)).toBeGreaterThanOrEqual(32);
    const iphone = { top: 47, bottom: 34, left: 0, right: 0 };
    expect(cell(frame(390, 844, false, iphone).stage)).toBeGreaterThanOrEqual(34);
    const kept = frame(390, 844, true, iphone);
    expect(kept.video).not.toBeNull();
    expect(kept.strip).not.toBeNull();
    expect(cell(kept.stage)).toBeGreaterThanOrEqual(27);
  });

  it('a tablet has room for both seas and the video', () => {
    for (const [w, h] of [[820, 1180], [1180, 820]] as const) {
      const { stage, video } = frame(w, h, true);
      const { sea, second, foot } = seaPlaces(stage, 2, true);
      expect(video!.h).toBeGreaterThanOrEqual(200);
      expect(sea.cell).toBeGreaterThanOrEqual(40);
      expect(second!.cell).toBeGreaterThanOrEqual(22);
      // The ships still afloat stand under the sea they belong to, not under mine.
      expect(foot).toMatchObject({ x: sea.place.x, w: sea.place.w });
      expect(foot.y).toBeGreaterThanOrEqual(sea.place.y + sea.place.h);
    }
  });

  it('a phone lying down: one large sea, everything else beside it', () => {
    const { stage } = frame(844, 390, false, { top: 0, bottom: 21, left: 47, right: 47 });
    const { sea, second, people } = seaPlaces(stage, 2, true);
    expect(sea.cell).toBeGreaterThanOrEqual(28);
    expect(second).toBeNull();
    expect(people.x).toBeGreaterThan(sea.place.x + sea.place.w);
  });
});

describe('all seas after a game', () => {
  it('fit for every number of people', () => {
    for (const [w, h] of [[351, 330], [366, 470], [430, 300], [780, 380]] as const) for (let n = 2; n <= 6; n++) {
      const all = { x: 5, y: 7, w, h };
      const { places, cell } = seasGrid(n, all);
      places.forEach((a, i) => { expect(inside(a, all), `${w} ${h} ${n}`).toBe(true); for (const b of places.slice(i + 1)) expect(touch(a, b)).toBe(false); });
      expect(cell).toBeGreaterThanOrEqual(n > 3 ? 9 : 10);
    }
  });
});
