import { describe, expect, it } from 'vitest';
import { backgammonShape } from './match/backgammon.ts';
import { pairShape } from './match/pair.ts';
import type { Rect } from '../layout/room-layout.ts';
import { boardNeeds, boardPlaces, overPlaces, tableFrame, type BoardShape, type TableWindow } from './table-layout.ts';

const touch = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (a: Rect, b: Rect) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
const EIGHT: BoardShape = { cols: 8, rows: 8, rim: 4, most: 80 };
const THREE: BoardShape = { cols: 3, rows: 3, rim: 4, most: 132 };
const phone = (width: number, height: number, part: Partial<TableWindow> = {}): TableWindow =>
  ({ width, height, insets: { top: 47, bottom: 34, left: 0, right: 0 }, keyboard: 0, textScale: 1, ...part });
const small = phone(375, 667, { insets: { top: 20, bottom: 0, left: 0, right: 0 } });
const at = (w: TableWindow, shape: BoardShape, keep = false) => tableFrame(w, { ...boardNeeds(shape, w.width), keep });

describe('the frame around a table', () => {
  it('nothing lies on anything else, nothing leaves the window, the video is whole or gone', () => {
    let seen = 0;
    for (let width = 320; width <= 1400; width += 27) for (let height = 320; height <= 1400; height += 31) {
      for (const textScale of [1, 1.5]) for (const keyboard of [0, 300]) for (const keep of [false, true]) for (const shape of [EIGHT, THREE]) {
        if (keyboard && height < 560) continue;
        const window = phone(width, height, { textScale, keyboard });
        const f = at(window, shape, keep);
        const name = JSON.stringify({ width, height, textScale, keyboard, keep, cols: shape.cols, f });
        const all = [f.top, f.stage, f.video, f.strip, f.panel].filter((r) => r !== null);
        all.forEach((a, i) => {
          expect(a.w > 0 && a.h > 0, name).toBe(true);
          expect(inside(a, { x: 0, y: 47, w: width, h: height - 47 - (keyboard || 34) }), name).toBe(true);
          for (const b of all.slice(i + 1)) expect(touch(a, b), name).toBe(false);
        });
        if (f.video) expect(f.video.w >= 200 && f.video.h >= 200 && keep && f.canKeep, name).toBe(true);
        else if (keep && !keyboard) expect(f.canKeep, name).toBe(false);
        if (f.strip) expect(f.strip.h, name).toBeGreaterThanOrEqual(48);
        seen++;
      }
    }
    expect(seen).toBeGreaterThan(10_000);
  });

  it('a phone rests the video unless it is asked to stay, and says when it can', () => {
    expect(at(phone(390, 844), EIGHT)).toMatchObject({ kind: 'phone', video: null, canKeep: true });
    const kept = at(phone(390, 844), EIGHT, true);
    expect(kept.video!.h).toBeGreaterThanOrEqual(200);
    expect(boardPlaces(kept.stage, EIGHT).cell).toBeGreaterThanOrEqual(40);
    expect(at(small, EIGHT, true)).toMatchObject({ video: null, canKeep: false });
  });

  it('the video can stay above chess and backgammon on the iPhones most people have', () => {
    for (const [height, top] of [[844, 47], [852, 59]] as const) {
      for (const [shape, square] of [[pairShape, 38], [backgammonShape, 24]] as const) {
        const window = phone(390, height, { insets: { top, bottom: 34, left: 0, right: 0 } });
        const frame = tableFrame(window, { ...boardNeeds(shape, 390, square), keep: true });
        expect(frame.video).toMatchObject({ h: 200 });
        expect(boardPlaces(frame.stage, shape, frame.button).cell).toBeGreaterThanOrEqual(square);
      }
    }
  });

  it('a lying tablet has the video and the chat beside the board', () => {
    const f = at(phone(1180, 820, { insets: { top: 24, bottom: 20, left: 0, right: 0 } }), EIGHT, true);
    expect(f.kind).toBe('wide');
    expect(f.video!.x).toBe(f.panel!.x);
    expect(f.video!.x).toBeGreaterThan(f.stage.x + f.stage.w);
    expect(boardPlaces(f.stage, EIGHT).cell).toBeGreaterThanOrEqual(60);
  });

  it('a lying phone gives everything to the game while somebody types', () => {
    const lying = at({ width: 844, height: 390, insets: { top: 0, bottom: 21, left: 47, right: 47 }, keyboard: 200, textScale: 1 }, EIGHT);
    expect([lying.top.h, lying.stage.y, lying.stage.h]).toEqual([0, 4, 390 - 200 - 8 - 4]);
  });

  it('while the keyboard is open only the game stays', () => {
    expect(at(phone(390, 844, { keyboard: 336 }), EIGHT, true)).toMatchObject({ video: null, strip: null, panel: null });
  });
});

describe('a board and its people', () => {
  it('the squares are whole, everything lies apart and inside the stage', () => {
    for (let width = 320; width <= 1400; width += 13) for (let height = 420; height <= 1400; height += 17) for (const shape of [EIGHT, THREE, { cols: 7, rows: 7, rim: 6, most: 76 }]) {
      const { stage } = at(phone(width, height), shape);
      const p = boardPlaces(stage, shape);
      const name = JSON.stringify({ width, height, shape, stage, p });
      const all = [p.board, p.other, p.mine, p.actions];
      expect(p.board.w === shape.cols * p.cell + 2 * shape.rim && p.board.h === shape.rows * p.cell + 2 * shape.rim, name).toBe(true);
      all.forEach((a, i) => {
        for (const b of all.slice(i + 1)) expect(touch(a, b), name).toBe(false);
        if (height >= 480 || width > height) expect(inside(a, stage), name).toBe(true);
      });
    }
  });

  it('the ticket at the end covers neither the board nor the people', () => {
    for (let width = 320; width <= 1400; width += 29) for (let height = width >= 640 ? 375 : 560; height <= 1400; height += 31) for (const shape of [EIGHT, THREE]) {
      const { stage } = at(phone(width, height), shape);
      const { places: p, ticket } = overPlaces(stage, shape, 160);
      const name = JSON.stringify({ width, height, stage, p, ticket });
      expect(p.cell, name).toBeGreaterThan(14);
      expect(ticket.h >= 160 && inside(ticket, stage), name).toBe(true);
      for (const other of [p.board, p.other, p.mine]) expect(touch(ticket, other), name).toBe(false);
    }
  });

  it('on an ordinary phone a chess square is at least 44, on the smallest 40', () => {
    expect(boardPlaces(at(phone(390, 844), EIGHT).stage, EIGHT).cell).toBeGreaterThanOrEqual(44);
    expect(boardPlaces(at(small, EIGHT).stage, EIGHT).cell).toBeGreaterThanOrEqual(40);
    expect(boardPlaces(at(phone(360, 640, { insets: { top: 24, bottom: 0, left: 0, right: 0 } }), EIGHT).stage, EIGHT).cell).toBeGreaterThanOrEqual(40);
  });
});
