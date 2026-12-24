import { describe, expect, it } from 'vitest';
import { roomLayout, type LayoutInput, type Rect } from '../layout/room-layout.ts';
import { chatPlaces, ROW, rowPlace } from './room-places.ts';

const windows: Record<string, Pick<LayoutInput, 'width' | 'height' | 'insets'>> = {
  'small phone': { width: 360, height: 640, insets: { top: 24, right: 0, bottom: 0, left: 0 } },
  'old iPhone': { width: 375, height: 667, insets: { top: 20, right: 0, bottom: 0, left: 0 } },
  'iPhone': { width: 390, height: 844, insets: { top: 47, right: 0, bottom: 34, left: 0 } },
  'large phone': { width: 412, height: 915, insets: { top: 36, right: 0, bottom: 24, left: 0 } },
  'foldable': { width: 673, height: 841, insets: { top: 30, right: 0, bottom: 24, left: 0 } },
  'tablet': { width: 800, height: 1280, insets: { top: 24, right: 0, bottom: 24, left: 0 } },
  'lying tablet': { width: 1280, height: 800, insets: { top: 24, right: 0, bottom: 24, left: 0 } },
};
const room = (window: string, more: Partial<LayoutInput> = {}) => roomLayout({ ...windows[window]!, keyboard: 0, textScale: 1, people: 2, view: 'room', voice: 0, notice: 'none', alone: false, sheet: false, ...more });
const inside = (a: Rect, b: Rect) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
const touch = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe("the games' row in the room", () => {
  it.each(Object.keys(windows))('%s: it stands in the chat\'s place and touches nothing', (window) => {
    for (const view of ['room', 'short-chat'] as const) for (const people of [1, 2, 5]) for (const textScale of [1, 1.3, 1.6]) {
      const before = room(window, { view, people, textScale, alone: people === 1 });
      const { row, chat, alone } = rowPlace(before, textScale);
      const from = before.chat ?? before.alone!;
      expect(row, `${view} ${people} ${textScale}`).toMatchObject({ h: ROW });
      expect(inside(row!, from)).toBe(true);
      for (const rest of [chat, alone]) if (rest) { expect(inside(rest, from)).toBe(true); expect(touch(rest, row!)).toBe(false); }
      expect(touch(row!, before.video)).toBe(false);
    }
  });

  it('a chat too low for both gives its place to the row', () => {
    const chat = { x: 24, y: 500, w: 300, h: 80 };
    expect(rowPlace({ chat, alone: null }, 1)).toEqual({ row: { ...chat, h: ROW }, chat: null, alone: null });
    expect(rowPlace({ chat: { ...chat, h: 40 }, alone: null }, 1)).toEqual({ row: null, chat: { ...chat, h: 40 }, alone: null });
    expect(rowPlace({ chat: null, alone: null }, 1).row).toBeNull();
  });

  it('a small phone with a paused Short has no room for it; without the words about the pause it has', () => {
    for (const window of ['small phone', 'old iPhone']) {
      expect(rowPlace(room(window, { view: 'short-chat', notice: 'line' }), 1).row).toBeNull();
      expect(rowPlace(room(window, { view: 'short-chat' }), 1).row).not.toBeNull();
    }
  });
});

describe("the room's chat at a table", () => {
  it('has its field at the lower edge, and above the lines what the room asks', () => {
    for (const place of [{ x: 0, y: 0, w: 360, h: 420 }, { x: 0, y: 0, w: 390, h: 700 }, { x: 0, y: 0, w: 356, h: 300 }]) for (const textScale of [1, 1.6]) for (const asks of [false, true]) {
      const { bar, chat, field } = chatPlaces(place, asks, textScale);
      const all = [bar, chat, field].filter((r) => r !== null);
      expect(bar !== null).toBe(asks);
      expect(chat).not.toBeNull();
      for (const [i, one] of all.entries()) { expect(inside(one, place)).toBe(true); for (const other of all.slice(i + 1)) expect(touch(one, other)).toBe(false); }
    }
  });

  it('a low window keeps the field and lets the rest go', () => {
    const { bar, chat, field } = chatPlaces({ x: 0, y: 0, w: 750, h: 78 }, true, 1);
    expect([bar, chat]).toEqual([null, null]);
    expect(field).toMatchObject({ y: 14, h: 52 });
  });
});
