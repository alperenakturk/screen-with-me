import { describe, expect, it } from 'vitest';
import { LINE, roomLayout, type LayoutInput } from './room-layout.ts';
import { CELL, DOTS, namesPlace, ROW, TABS, trayPlace } from './tray.ts';

const look = (width: number, height: number, more: Partial<LayoutInput> = {}): LayoutInput => ({
  width, height, insets: { top: 24, bottom: 24, left: 0, right: 0 }, keyboard: 0, textScale: 1, people: 3, view: 'room', voice: 0, notice: 'none', alone: false, sheet: false, ...more,
});
const trayOf = (input: LayoutInput) => { const l = roomLayout(input); return { l, tray: trayPlace(l.chat, l.composer, LINE) }; };

describe('the tray of reactions', () => {
  it('a phone: two rows of four, every one wider than a thumb', () => {
    const { l, tray } = trayOf(look(411, 914));
    expect(tray).toMatchObject({ columns: 4, cell: CELL });
    expect(tray!.place.w / 4).toBeGreaterThan(CELL);
    expect(tray!.place.y + tray!.place.h).toBeLessThan(l.composer!.y);
    expect(tray!.chat!.h).toBeGreaterThanOrEqual(4 * LINE);
  });

  it('never over the video, on no size', () => {
    let seen = 0;
    for (const width of [320, 360, 390, 411, 430, 600, 800, 1024, 1280]) for (const height of [480, 568, 640, 780, 914, 1280]) for (const notice of ['none', 'line', 'card'] as const) for (const people of [1, 3, 8]) {
      const { l, tray } = trayOf(look(width, height, { notice, people }));
      if (!tray) continue;
      seen++;
      const { place, columns } = tray;
      const chat = tray.chat!;
      const apart = place.x >= l.video.x + l.video.w || place.x + place.w <= l.video.x || place.y >= l.video.y + l.video.h;
      expect(apart, `${width}x${height}`).toBe(true);
      expect((place.w - 16) / columns).toBeGreaterThanOrEqual(48);
      expect(chat.y + chat.h).toBeLessThan(place.y);
      expect(chat.h).toBeGreaterThanOrEqual(2 * LINE);
    }
    expect(seen).toBeGreaterThan(60);
  });

  it('the party lights have a row under them where two lines of the chat still stay', () => {
    const [chat, field] = [{ x: 0, y: 360, w: 340, h: 300 }, { x: 0, y: 670, w: 340, h: 52 }];
    expect(trayPlace(chat, field, LINE, 'may')).toMatchObject({ row: true, tabs: true, place: { h: trayPlace(chat, field, LINE)!.place.h + ROW } });
    expect(trayPlace({ ...chat, y: 440, h: 220 }, field, LINE, 'may')).toMatchObject({ row: false, tabs: true });
  });

  it('what can be done with a message is never left out; where nobody may react it stands alone', () => {
    const [chat, field] = [{ x: 0, y: 400, w: 340, h: 260 }, { x: 0, y: 670, w: 340, h: 52 }];
    expect(trayPlace(chat, field, LINE, 'must')).toMatchObject({ row: true });
    expect(trayPlace({ ...chat, y: 450, h: 210 }, field, LINE, 'must')).toBeNull();
    expect(trayPlace({ ...chat, y: 540, h: 120 }, field, LINE, 'must', false)).toMatchObject({ row: true, place: { h: ROW } });
  });

  it('names to call stand on the field; a chat with no room for a line beside them waits until they are gone', () => {
    const [chat, field] = [{ x: 0, y: 400, w: 340, h: 260 }, { x: 0, y: 670, w: 340, h: 52 }];
    const names = namesPlace(chat, field, LINE)!;
    expect(names.place).toMatchObject({ x: 0, w: 340 });
    expect(names.place.h).toBeGreaterThanOrEqual(44);
    expect(names.place.y + names.place.h).toBeLessThanOrEqual(field.y);
    expect(names.chat!.y + names.chat!.h).toBeLessThanOrEqual(names.place.y);
    expect(namesPlace({ ...chat, y: 600, h: 60 }, field, LINE)).toMatchObject({ place: { y: names.place.y }, chat: null });
    expect(namesPlace({ ...chat, y: 632, h: 30 }, field, LINE)).toBeNull();
    expect(namesPlace(null, field, LINE)).toBeNull();
  });

  it('the ways to hands and own emojis matter more than the lights; with no room for them dots count the pages', () => {
    const [chat, field] = [{ x: 0, y: 360, w: 340, h: 300 }, { x: 0, y: 670, w: 340, h: 52 }];
    const [tabs, dots] = [trayPlace(chat, field, LINE)!, trayPlace({ ...chat, y: 460, h: 200 }, field, LINE)!];
    expect([tabs.tabs, dots.tabs, tabs.place.h - dots.place.h]).toEqual([true, false, TABS - DOTS]);
    expect(trayPlace({ ...chat, y: 410, h: 250 }, field, LINE, 'may')).toMatchObject({ row: false, tabs: true });
    expect(trayPlace({ ...chat, y: 400, h: 260 }, field, LINE, 'must')).toMatchObject({ row: true, tabs: false });
  });

  it('for the room every usual phone has the three ways: where two lines of the chat do not stay, the tray takes its whole place, never more', () => {
    for (const [w, h] of [[360, 780], [360, 800], [384, 832], [390, 844], [411, 866], [411, 914], [430, 932]] as const) {
      const l = roomLayout(look(w, h));
      const tray = trayPlace(l.chat, l.composer, LINE, 'may', true, true)!;
      expect(tray, `${w}x${h}`).toMatchObject({ tabs: true });
      expect(tray.place.y).toBeGreaterThanOrEqual(l.chat!.y - 8);
      expect(tray.chat === null).toBe(h < 866);
    }
    // A camera hole that makes the phone's own bar high: a little closer together, still as wide and high as a thumb needs.
    const low = roomLayout(look(360, 800, { insets: { top: 52, bottom: 24, left: 0, right: 0 } }));
    const close = trayPlace(low.chat, low.composer, LINE, 'may', true, true)!;
    expect(close).toMatchObject({ tabs: true, chat: null, cell: 48 });
    expect(close.place.y).toBeGreaterThanOrEqual(low.chat!.y - 8);
    // Whoever reacts to a message sees it: there nothing is covered.
    const l = roomLayout(look(360, 780));
    expect(trayPlace(l.chat, l.composer, LINE)).toBeNull();
  });

  it('no room: the field gives its own place', () => {
    expect(trayPlace({ x: 0, y: 400, w: 340, h: 110 }, { x: 0, y: 520, w: 340, h: 52 }, LINE)).toBeNull();
    expect(trayPlace(null, { x: 0, y: 520, w: 340, h: 52 }, LINE)).toBeNull();
  });
});
