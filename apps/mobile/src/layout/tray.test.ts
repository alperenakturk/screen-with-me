import { describe, expect, it } from 'vitest';
import { LINE, roomLayout, type LayoutInput } from './room-layout.ts';
import { CELL, PARTY, trayPlace } from './tray.ts';

const look = (width: number, height: number, more: Partial<LayoutInput> = {}): LayoutInput => ({
  width, height, insets: { top: 24, bottom: 24, left: 0, right: 0 }, keyboard: 0, textScale: 1, people: 3, view: 'room', voice: 0, notice: 'none', alone: false, sheet: false, ...more,
});
const trayOf = (input: LayoutInput) => { const l = roomLayout(input); return { l, tray: trayPlace(l.chat, l.composer, LINE) }; };

describe('the tray of reactions', () => {
  it('a phone: two rows of four, every one wider than a thumb', () => {
    const { l, tray } = trayOf(look(411, 914));
    expect(tray?.columns).toBe(4);
    expect(tray!.place.w / 4).toBeGreaterThan(CELL);
    expect(tray!.place.y + tray!.place.h).toBeLessThan(l.composer!.y);
    expect(tray!.chat.h).toBeGreaterThanOrEqual(4 * LINE);
  });

  it('never over the video, on no size', () => {
    let seen = 0;
    for (const width of [320, 360, 390, 411, 430, 600, 800, 1024, 1280]) for (const height of [480, 568, 640, 780, 914, 1280]) for (const notice of ['none', 'line', 'card'] as const) for (const people of [1, 3, 8]) {
      const { l, tray } = trayOf(look(width, height, { notice, people }));
      if (!tray) continue;
      seen++;
      const { place, chat, columns } = tray;
      const apart = place.x >= l.video.x + l.video.w || place.x + place.w <= l.video.x || place.y >= l.video.y + l.video.h;
      expect(apart, `${width}x${height}`).toBe(true);
      expect((place.w - 16) / columns).toBeGreaterThanOrEqual(48);
      expect(chat.y + chat.h).toBeLessThan(place.y);
      expect(chat.h).toBeGreaterThanOrEqual(2 * LINE);
    }
    expect(seen).toBeGreaterThan(60);
  });

  it('the party lights have a row under them where two lines of the chat still stay', () => {
    const [chat, field] = [{ x: 0, y: 400, w: 340, h: 260 }, { x: 0, y: 670, w: 340, h: 52 }];
    expect(trayPlace(chat, field, LINE, true)).toMatchObject({ party: true, place: { h: trayPlace(chat, field, LINE)!.place.h + PARTY } });
    expect(trayPlace({ ...chat, y: 450, h: 210 }, field, LINE, true)).toMatchObject({ party: false });
  });

  it('no room: the field gives its own place', () => {
    expect(trayPlace({ x: 0, y: 400, w: 340, h: 110 }, { x: 0, y: 520, w: 340, h: 52 }, LINE)).toBeNull();
    expect(trayPlace(null, { x: 0, y: 520, w: 340, h: 52 }, LINE)).toBeNull();
  });
});
