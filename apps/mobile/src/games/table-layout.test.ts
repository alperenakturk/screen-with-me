import { describe, expect, it } from 'vitest';
import { backgammonShape } from './match/backgammon.ts';
import { pairShape } from './match/pair.ts';
import { singleShape } from './match/single.ts';
import { seaNeeds, seaPlaces } from './sea/sea-layout.ts';
import type { Rect } from '../layout/room-layout.ts';
import { boardNeeds, boardPlaces, buttonOf, chatSheet, overPlaces, tableFrame, type BoardShape, type TableWindow } from './table-layout.ts';

const touch = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (a: Rect, b: Rect) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
const EIGHT: BoardShape = { cols: 8, rows: 8, rim: 4, most: 80 };
const THREE: BoardShape = { cols: 3, rows: 3, rim: 4, most: 132 };
const phone = (width: number, height: number, part: Partial<TableWindow> = {}): TableWindow =>
  ({ width, height, insets: { top: 47, bottom: 34, left: 0, right: 0 }, keyboard: 0, textScale: 1, ...part });
const small = phone(375, 667, { insets: { top: 20, bottom: 0, left: 0, right: 0 } });
const at = (w: TableWindow, shape: BoardShape, keep = false) => tableFrame(w, { ...boardNeeds(shape, w.width, buttonOf(w.textScale)), keep });
/** Every board, with the smallest square of docs/internal/design/mobile-app-games.md §3. */
const BOARDS: [name: string, shape: BoardShape, square: number][] = [
  ['chess and draughts', pairShape, 38], ['reversi', singleShape.reversi, 38], ['Four in a Row', singleShape.four, 40], ['tic-tac-toe', singleShape.xox, 40], ['backgammon', backgammonShape, 24],
];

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

  it('no board has smaller squares than it can be played with while the video is above it', () => {
    let kept = 0;
    for (let width = 320; width < 600; width += 7) for (let height = 560; height <= 1000; height += 5) for (const textScale of [1, 1.3, 2]) for (const bottom of [0, 24, 48]) {
      const window = phone(width, height, { textScale, insets: { top: 30, bottom, left: 0, right: 0 } });
      for (const [name, shape, square] of BOARDS) {
        const f = at(window, shape, true);
        if (!f.video) continue;
        const p = boardPlaces(f.stage, shape, f.button);
        const all = [p.board, p.other, p.mine, p.actions];
        // One comparison per window: thousands of `expect`s with their words took seconds on a busy computer.
        const good = p.cell >= square && all.every((a, i) => inside(a, f.stage) && !all.some((b, j) => j > i && touch(a, b)));
        if (!good) expect.fail(JSON.stringify({ name, width, height, textScale, bottom, f, p }));
        kept++;
      }
      const sea = tableFrame(window, { ...seaNeeds(width), keep: true });
      if (sea.video) for (const people of [2, 6]) if (seaPlaces(sea.stage, people, false).sea.cell < 26) expect.fail(JSON.stringify({ width, height, bottom, people }));
    }
    expect(kept).toBeGreaterThan(10_000);
  });

  it('the video stays above every board on the phones most people have, and rests on the smallest', () => {
    // Width, height, the status bar, the bar at the foot: gestures or three buttons.
    for (const [width, height, top, bottom] of [[360, 780, 30, 24], [360, 800, 30, 24], [360, 800, 30, 48], [375, 812, 50, 34], [390, 844, 47, 34], [393, 852, 59, 34], [393, 873, 34, 24], [412, 915, 34, 24], [412, 915, 34, 48], [430, 932, 59, 34]] as const) {
      const window = phone(width, height, { insets: { top, bottom, left: 0, right: 0 } });
      for (const [name, shape] of BOARDS) expect(at(window, shape, true).video, `${name} ${width} x ${height}`).not.toBeNull();
      expect(tableFrame(window, { ...seaNeeds(width), keep: true }).video, `Sea Battle ${width} x ${height}`).not.toBeNull();
    }
    for (const window of [small, phone(360, 640, { insets: { top: 24, bottom: 0, left: 0, right: 0 } })]) expect(at(window, pairShape, true)).toMatchObject({ video: null, canKeep: false });
  });

  it('a lying tablet has the video and the chat beside the board', () => {
    const f = at(phone(1180, 820, { insets: { top: 24, bottom: 20, left: 0, right: 0 } }), EIGHT, true);
    expect(f.kind).toBe('wide');
    expect(f.video!.x).toBe(f.panel!.x);
    expect(f.video!.x).toBeGreaterThan(f.stage.x + f.stage.w);
    expect(boardPlaces(f.stage, EIGHT).cell).toBeGreaterThanOrEqual(60);
  });

  it('on a lying tablet the whole screen means the chat goes into one row too', () => {
    for (const [width, height] of [[1024, 768], [1180, 820], [1280, 800], [1366, 1024]] as const) for (const [name, shape] of BOARDS) {
      const window = phone(width, height, { insets: { top: 24, bottom: 20, left: 0, right: 0 } });
      const needs = boardNeeds(shape, width);
      const kept = tableFrame(window, { ...needs, keep: true });
      const whole = tableFrame(window, { ...needs, keep: false, whole: true });
      const told = JSON.stringify({ name, width, height, whole });
      expect(whole, told).toMatchObject({ kind: 'wide', canKeep: true, video: null, panel: null });
      expect(whole.strip, told).not.toBeNull();
      expect(touch(whole.stage, whole.strip!), told).toBe(false);
      expect(boardPlaces(whole.stage, shape).cell, told).toBeGreaterThanOrEqual(boardPlaces(kept.stage, shape).cell);
    }
    const chess = (whole: boolean) => boardPlaces(tableFrame(phone(1280, 740, { insets: { top: 24, bottom: 0, left: 0, right: 0 } }), { ...boardNeeds(pairShape, 1280), keep: !whole, whole }).stage, pairShape).cell;
    expect(chess(true)).toBeGreaterThan(chess(false));
  });

  it('the chat opened over a lying tablet leaves the board to be seen', () => {
    const all = { x: 0, y: 72, w: 1280, h: 668 };
    const window = phone(1280, 740, { insets: { top: 24, bottom: 0, left: 0, right: 0 } });
    const chat = chatSheet(all);
    expect(inside(chat, all)).toBe(true);
    expect(chat.w).toBeGreaterThanOrEqual(360);
    for (const [name, shape, square] of BOARDS) {
      const beside = tableFrame(window, { ...boardNeeds(shape, 1280), keep: false, whole: true, aside: chat.w });
      const p = boardPlaces(beside.stage, shape);
      expect(beside, name).toMatchObject({ canKeep: true, video: null, panel: null, strip: null });
      expect(touch(chat, beside.stage), name).toBe(false);
      for (const part of [p.board, p.other, p.mine, p.actions]) expect(inside(part, beside.stage), name).toBe(true);
      expect(p.cell, name).toBeGreaterThanOrEqual(square);
    }
    for (const narrow of [{ x: 0, y: 72, w: 390, h: 700 }, { x: 0, y: 72, w: 800, h: 1100 }, { x: 0, y: 48, w: 914, h: 360 }]) expect(chatSheet(narrow)).toEqual(narrow);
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
  it('where one above and one below the board would make its squares too small, the two stand side by side over it', () => {
    const { stage } = at(phone(360, 800, { insets: { top: 30, bottom: 24, left: 0, right: 0 } }), pairShape, true);
    const { other, mine, board, cell } = boardPlaces(stage, pairShape);
    expect(cell).toBe(40);
    expect([other.y, other.h, other.w]).toEqual([mine.y, mine.h, mine.w]);
    expect(other.x).toBeLessThan(mine.x);
    expect(mine.y + mine.h).toBeLessThan(board.y);
    const tall = boardPlaces(at(phone(360, 800), pairShape).stage, pairShape);
    expect(tall.other.y < tall.board.y && tall.mine.y > tall.board.y).toBe(true);
  });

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
    for (let width = 320; width <= 1400; width += 29) for (let height = width >= 640 ? 375 : 560; height <= 1400; height += 31) for (const keep of [false, true]) for (const shape of [EIGHT, THREE]) {
      const { stage } = at(phone(width, height), shape, keep);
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
