import { describe, expect, it } from 'vitest';
import { roomLayout, type LayoutInput, type Rect, type RoomLayout } from './room-layout.ts';

const NONE = { top: 0, right: 0, bottom: 0, left: 0 };
/** The phone the pictures are drawn on. */
const drawn = (over: Partial<LayoutInput> = {}): LayoutInput => ({
  width: 390, height: 844, insets: { top: 54, right: 0, bottom: 34, left: 0 }, keyboard: 0, textScale: 1, people: 3, view: 'room', ...over,
});
const small = (over: Partial<LayoutInput> = {}) => drawn({ width: 375, height: 667, insets: { ...NONE, top: 20 }, ...over });
const wide = (over: Partial<LayoutInput> = {}) => drawn({ width: 1180, height: 820, insets: { ...NONE, top: 10 }, ...over });
const upright = (over: Partial<LayoutInput> = {}) => drawn({ width: 820, height: 1180, insets: { ...NONE, top: 10 }, ...over });

/** The sheet lies behind chat and message field, so it is looked at on its own below. */
const parts = (l: RoomLayout) => (['top', 'video', 'faceArea', 'tools', 'strip', 'chat', 'composer'] as const).flatMap((name) => (l[name] ? [[name, l[name]] as [string, Rect]] : []));
const touch = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe('the drawn screens (mobile-app/screens.html)', () => {
  it('phone, room by voice: video at full width, big faces, buttons, chat, message field', () => {
    const l = roomLayout(drawn());
    expect(l.kind).toBe('phone');
    expect(l.video).toEqual({ x: 0, y: 102, w: 390, h: 219 });
    expect(l.top).toEqual({ x: 0, y: 54, w: 390, h: 48 });
    expect(l.faces).toBe('big');
    expect(l.faceArea!.y).toBeGreaterThanOrEqual(321);
    expect(l.chat!.y).toBeGreaterThan(l.tools!.y);
    expect(l.composer!.y + l.composer!.h).toBeLessThanOrEqual(844 - 34);
  });

  it('phone: more than three people, or somebody who types, makes the faces small and the chat long', () => {
    const talk = roomLayout(drawn());
    const many = roomLayout(drawn({ people: 4 }));
    expect(many.faces).toBe('small');
    expect(many.chat!.h).toBeGreaterThan(talk.chat!.h);
    const typing = roomLayout(drawn({ keyboard: 336 }));
    expect(typing.faces).toBe('small');
    expect(typing.top).toBeNull();
    expect(typing.video).toEqual({ x: 0, y: 54, w: 390, h: 219 });
    expect(typing.composer!.y + typing.composer!.h).toBeLessThanOrEqual(844 - 336);
  });

  it('phone: a Short at full width with one strip under it', () => {
    const l = roomLayout(drawn({ view: 'short' }));
    expect(l.video.w).toBe(390);
    expect(l.video.h).toBe(693);
    expect(l.strip!.y).toBeGreaterThanOrEqual(l.video.y + 693);
    expect(l.strip!.h).toBe(52);
    expect([l.top, l.chat, l.composer, l.tools]).toEqual([null, null, null, null]);
    expect(l.faceSize).toBe(50);
  });

  it('phone: the same Short smaller, with the chat open under it', () => {
    const l = roomLayout(drawn({ view: 'short-chat' }));
    expect(l.video).toEqual({ x: 89, y: 104, w: 212, h: 377 });
    expect(l.chat!.y).toBeGreaterThanOrEqual(494);
  });

  it('small old phone: the Short is a little narrower, so the strip has room', () => {
    const l = roomLayout(small({ view: 'short' }));
    expect(l.video.w).toBeGreaterThanOrEqual(320);
    expect(l.video.w).toBeLessThan(375);
    expect(l.strip!.y + l.strip!.h).toBeLessThanOrEqual(667);
    expect(roomLayout(small()).faces).toBe('small');
  });

  it('tablet lying: video and faces left, chat beside them', () => {
    const l = roomLayout(wide());
    expect(l.kind).toBe('tablet-wide');
    expect(l.video).toEqual({ x: 20, y: 68, w: 800, h: 450 });
    expect(l.chat!.x).toBeGreaterThan(820);
    expect(l.composer!.x).toBeGreaterThan(820);
    const short = roomLayout(wide({ view: 'short' }));
    expect(short.video).toEqual({ x: 392, y: 68, w: 412, h: 732 });
    expect(short.faces).toBe('column');
    expect(short.chat).not.toBeNull();
  });

  it('tablet upright: video over the whole width, faces and chat below it', () => {
    const l = roomLayout(upright());
    expect(l.kind).toBe('tablet-tall');
    expect(l.video).toEqual({ x: 0, y: 74, w: 820, h: 461 });
    expect(l.chat!.y).toBeGreaterThan(535);
    expect(l.chat!.x).toBeGreaterThan(l.faceArea!.x + l.faceArea!.w);
  });

  it('a phone lying down shows only the video for now', () => {
    const l = roomLayout(drawn({ width: 844, height: 390, insets: { top: 0, right: 47, bottom: 21, left: 47 } }));
    expect(l.kind).toBe('phone-side');
    expect(parts(l).map(([name]) => name)).toEqual(['video']);
  });
});

describe('little room', () => {
  const typing = (width: number, height: number, top: number, keyboard: number, over: Partial<LayoutInput> = {}) => roomLayout(drawn({ width, height, insets: { ...NONE, top }, keyboard, people: 4, ...over }));

  it('typing: faces and buttons go before the video or the message field would be covered', () => {
    for (const l of [typing(1024, 600, 24, 280), typing(320, 568, 20, 253)]) {
      expect(l.faces).toBe('none');
      expect([l.faceArea, l.tools]).toEqual([null, null]);
      expect(l.composer).not.toBeNull();
      expect(l.apart).toBe(false);
    }
    expect(typing(390, 844, 54, 336).faceArea).not.toBeNull();
  });

  it('typing without room for the field under the video: it opens on a page of its own, the rest stays as it was', () => {
    const l = typing(360, 520, 24, 300);
    expect(l).toEqual({ ...typing(360, 520, 24, 0), apart: true });
    expect(typing(844, 390, 0, 200).apart).toBe(true);
    expect(typing(360, 520, 24, 0).apart).toBe(false);
  });

  it('a very narrow window: the Short left, one column with faces and buttons beside it', () => {
    const l = typing(280, 653, 24, 0, { view: 'short-chat' });
    expect(l.video).toMatchObject({ x: 0, w: 200 });
    expect(l.tools!.w).toBeGreaterThanOrEqual(l.button);
    expect(l.faceArea!.w).toBeGreaterThanOrEqual(l.faceSize);
  });

  it('large text: the chat shows at least one whole line or is left out', () => {
    for (let height = 560; height < 760; height++) {
      const { chat } = typing(320, height, 20, 290, { view: 'short-chat', textScale: 2 });
      if (chat) expect(chat.h).toBeGreaterThanOrEqual(48);
    }
  });
});

describe('every window', () => {
  it('nothing touches the video or anything else, nothing leaves the window, the video is never too small', () => {
    const wrong: string[] = [];
    let seen = 0;
    for (let width = 260; width <= 1400; width += 20)
      for (let height = 320; height <= 1400; height += 20)
        for (const view of ['room', 'short', 'short-chat'] as const)
          for (const keyboard of [0, 250, 330, 430])
            for (const textScale of [1, 1.3, 2])
              for (const people of [1, 3, 8])
                for (const insets of [NONE, { top: 54, right: 0, bottom: 34, left: 0 }]) {
                  const input = { width, height, insets, keyboard, textScale, people, view };
                  const l = roomLayout(input);
                  const all = parts(l);
                  const say = (what: string) => { if (wrong.length < 12) wrong.push(`${what} ${JSON.stringify(input)} ${JSON.stringify(l)}`); };
                  seen++;
                  if (l.video.w < 200 || l.video.h < 200) say('video too small');
                  if (l.button < 48 || l.faceSize < 44 || (l.tools && (l.tools.w < l.button || l.tools.h < l.button))) say('too small to touch');
                  for (const [name, r] of all) {
                    if (r.w <= 0 || r.h <= 0 || !Object.values(r).every(Number.isInteger)) say(`${name} is not a place`);
                    if (r.x < insets.left || r.y < 0 || r.x + r.w > width || r.y + r.h > height) say(`${name} leaves the window`);
                    if (r.y < insets.top) say(`${name} under the status bar`);
                  }
                  for (let i = 0; i < all.length; i++) for (let k = i + 1; k < all.length; k++) if (touch(all[i]![1], all[k]![1])) say(`${all[i]![0]} touches ${all[k]![0]}`);
                  if (l.panel && touch(l.panel, l.video)) say('the sheet touches the video');
                  if (l.composer && l.composer.y + l.composer.h > height - Math.max(l.apart ? 0 : keyboard, insets.bottom)) say('message field under the keyboard');
                  if (keyboard && (view !== 'short' || l.kind.startsWith('tablet')) && !l.composer && !l.apart) say('no message field while typing');
                  if (l.apart && (!keyboard || (l.kind !== 'phone-side' && height - keyboard - insets.top >= 340))) say('a page of its own without need');
                  if (l.strip && l.strip.y + l.strip.h > height - insets.bottom) say('strip on the home bar');
                  if (l.kind !== 'phone-side' && !l.faceArea && !l.strip && (!keyboard || height - keyboard - insets.top >= 400)) say('no faces');
                }
    expect(wrong).toEqual([]);
    expect(seen).toBeGreaterThan(50_000);
  });
});
