import { describe, expect, it } from 'vitest';
import { bigIn, gridOf, gridUpTo } from './cam-grid.ts';
import { besideTwo, besideWords, DOCK_GAP, questionWidth, roomLayout, SEAT, toastPlace, type LayoutInput, type Rect, type RoomLayout, underFilm } from './room-layout.ts';

const NONE = { top: 0, right: 0, bottom: 0, left: 0 };
/** The phone the pictures are drawn on. */
const drawn = (over: Partial<LayoutInput> = {}): LayoutInput => ({
  width: 390, height: 844, insets: { top: 54, right: 0, bottom: 34, left: 0 }, keyboard: 0, textScale: 1, people: 3, view: 'room', voice: 2, notice: 'none', alone: false, sheet: false, ...over,
});
const small = (over: Partial<LayoutInput> = {}) => drawn({ width: 375, height: 667, insets: { ...NONE, top: 20 }, ...over });
const wide = (over: Partial<LayoutInput> = {}) => drawn({ width: 1180, height: 820, insets: { ...NONE, top: 10 }, ...over });
const upright = (over: Partial<LayoutInput> = {}) => drawn({ width: 820, height: 1180, insets: { ...NONE, top: 10 }, ...over });

/** The sheet lies behind chat and message field, so it is looked at on its own below. */
const parts = (l: RoomLayout) => (['top', 'video', 'faceArea', 'tools', 'dock', 'strip', 'grip', 'notice', 'alone', 'chat', 'composer', 'opener', 'said', 'reacts', 'grow'] as const).flatMap((name) => (l[name] ? [[name, l[name]] as [string, Rect]] : []));
const touch = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe('the drawn screens (mobile-app/screens.html)', () => {
  it('phone, room by voice: video at full width, big faces, buttons, chat, message field', () => {
    const l = roomLayout(drawn());
    expect(l.kind).toBe('phone');
    expect(l.video).toEqual({ x: 0, y: 102, w: 390, h: 219 });
    expect(l.top).toEqual({ x: 0, y: 54, w: 390, h: 48 });
    expect(l.faces).toBe('big');
    expect(l.faceArea!.y).toBeGreaterThanOrEqual(321);
    expect(l.dock!.y).toBeGreaterThanOrEqual(l.faceArea!.y + l.faceArea!.h);
    expect(l.chat!.y).toBeGreaterThan(l.dock!.y + l.dock!.h);
    expect(l.tools).toBeNull();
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

  it('the most common tablet has big faces: the video gives a few points for them', () => {
    const l = roomLayout(wide({ width: 1280, height: 800, insets: { ...NONE, top: 24, bottom: 24 }, voice: 0 }));
    expect([l.faces, l.video.w > 830, l.faceSize]).toEqual(['big', true, 109]);
    // What the video leaves free goes to the chat: the video begins where "Leave" does.
    expect([l.video.x, l.panel!.x - l.video.x - l.video.w]).toEqual([20, 20]);
  });

  it('phone: one row of buttons under the faces, at the full width, whatever is going on; it goes while somebody types', () => {
    for (const [over, high] of [[{}, 64], [{ people: 7 }, 64], [{ people: 1, alone: true }, 64], [{ notice: 'line' }, 64], [{ textScale: 1.5 }, 74], [{ textScale: 2, people: 6 }, 74]] as const) {
      const l = roomLayout(drawn(over));
      expect([l.dock!.x, l.dock!.w, l.dock!.h, l.dock!.y >= l.faceArea!.y + l.faceArea!.h]).toEqual([16, 358, high, true]);
    }
    expect(roomLayout(drawn({ keyboard: 336 })).dock).toBeNull();
    expect(roomLayout(drawn({ view: 'short-chat' })).dock).toBeNull();
    expect([roomLayout(wide()).dock, roomLayout(upright()).dock]).toEqual([null, null]);
  });

  it('phone, all messages open: they get the place of the buttons, the way back stands beside the faces', () => {
    for (const over of [{}, { voice: 0 as const }, { people: 8 }, { notice: 'line' as const }, { textScale: 2 }, { width: 360, height: 640 }, { width: 320, height: 568, insets: { ...NONE, top: 20 } }]) {
      const [closed, open] = [roomLayout(drawn(over)), roomLayout(drawn({ ...over, reading: true }))];
      expect(open.dock).toBeNull();
      // On the lowest phones faces and buttons share one row already.
      expect(open.chat!.h).toBeGreaterThanOrEqual((closed.chat?.h ?? 0) + (closed.dock!.y > closed.faceArea!.y + 40 ? 40 : 0));
      expect([open.top, open.composer, open.notice?.h]).toEqual([closed.top, closed.composer, closed.notice?.h]);
      // With its words, or it is taken for more people; as a drawing only where not even two faces and a number would stay beside it.
      expect([open.grip!.h, open.grip!.x + open.grip!.w]).toEqual([open.button, (over.width ?? 390) - 16]);
      expect(open.grip!.w === open.button || open.grip!.w >= 148).toBe(true);
      expect(open.faceArea!.w).toBeGreaterThanOrEqual(open.faceSize * 2.5);
      const all = parts(open);
      for (const [i, [a, one]] of all.entries()) for (const [b, other] of all.slice(i + 1)) expect(touch(one, other), `${a} on ${b}`).toBe(false);
    }
    expect(roomLayout(drawn({ reading: true })).grip!.w).toBe(148);
    // Somebody writes there: the keyboard's room, as ever. A tablet always shows them all.
    expect(roomLayout(drawn({ reading: true, keyboard: 336 }))).toEqual(roomLayout(drawn({ keyboard: 336 })));
    expect(roomLayout(wide({ reading: true }))).toEqual(roomLayout(wide()));
  });

  it('three seats stand beside each other wherever faces are big', () => {
    for (const l of [roomLayout(drawn()), roomLayout(drawn({ width: 360, height: 780 })), roomLayout(drawn({ notice: 'line' })), roomLayout(wide()), roomLayout(wide({ width: 1280, height: 800, voice: 0 }))]) {
      expect(l.faces).toBe('big');
      expect(3 * l.faceSize * SEAT.w).toBeLessThanOrEqual(l.faceArea!.w);
      expect(l.faceSize * SEAT.h).toBeLessThanOrEqual(l.faceArea!.h);
    }
  });

  it('four to six people have smaller seats, from seven on their faces stand beside each other', () => {
    const at = (people: number, over: Partial<LayoutInput> = {}) => roomLayout(drawn({ people, voice: 0, ...over }));
    expect([3, 4, 5, 6, 7].map((n) => [at(n).faces, at(n).seats])).toEqual([['big', 3], ['small', 5], ['small', 5], ['small', 6], ['small', 0]]);
    // A sixth seat makes all of them a little smaller, never so small that nobody is known any more.
    expect(at(6).faceSize).toBeGreaterThanOrEqual(38);
    expect(at(6, { width: 360, height: 780 }).seats).toBe(0);
    for (const l of [at(4), at(5), at(6), at(6, { width: 412, height: 915 }), at(2, { width: 375, height: 667, insets: { ...NONE, top: 20 } }), at(4, { width: 360, height: 740 })]) {
      expect(l.seats * l.faceSize * SEAT.w).toBeLessThanOrEqual(l.faceArea!.w);
      expect(l.faceSize * SEAT.low).toBeLessThanOrEqual(l.faceArea!.h);
      expect(l.chat!.h).toBeGreaterThanOrEqual(96);
    }
    expect(at(4, { textScale: 1.5 }).seats).toBe(0);
  });

  it('a low window: faces and buttons share one row', () => {
    const l = roomLayout(drawn({ width: 360, height: 500, insets: { ...NONE, top: 24, bottom: 24 }, voice: 0 }));
    expect([l.faces, l.dock!.h, l.dock!.w, l.dock!.x > l.faceArea!.x + l.faceArea!.w]).toEqual(['small', 48, 156, true]);
  });

  it('phone, cameras on: large pictures under the video, and the chat keeps its last lines', () => {
    for (const cams of [1, 2, 3, 4]) {
      const [without, l] = [roomLayout(drawn({ people: 5 })), roomLayout(drawn({ people: 5, cams }))];
      expect([l.faces, l.seats, l.video, l.composer]).toEqual(['cams', 0, without.video, without.composer]);
      const grid = gridOf(cams, l.faceArea!.w, l.faceArea!.h)!;
      expect(Math.min(grid.w, grid.h), String(cams)).toBeGreaterThanOrEqual(110);
      expect(l.chat!.h).toBeGreaterThanOrEqual(48);
      expect(l.dock!.y).toBeGreaterThan(l.faceArea!.y + l.faceArea!.h);
    }
    // Something is said: it stands above them.
    const told = roomLayout(drawn({ cams: 2, notice: 'line' }));
    expect(told.faces).toBe('cams');
    expect(told.faceArea!.y).toBeGreaterThanOrEqual(told.notice!.y + told.notice!.h + 8);
    // Alone the invitation stays under my own picture.
    expect(roomLayout(drawn({ people: 1, alone: true, cams: 1 }))).toMatchObject({ faces: 'cams', alone: { w: 346 } });
  });

  it('phone, one camera large: it gets more room than the row, the chat keeps its last lines and the video stays', () => {
    for (const cams of [2, 3, 4]) {
      const [even, l] = [roomLayout(drawn({ people: 5, cams })), roomLayout(drawn({ people: 5, cams, camBig: true }))];
      expect([l.faces, l.video, l.composer]).toEqual(['cams', even.video, even.composer]);
      const [big] = bigIn(cams, l.faceArea!)!;
      const row = gridOf(cams, even.faceArea!.w, even.faceArea!.h)!;
      expect(big!.w * big!.h, String(cams)).toBeGreaterThan(1.8 * row.w * row.h);
      expect(l.chat!.h).toBeGreaterThanOrEqual(48);
      expect(l.dock!.y).toBeGreaterThan(l.faceArea!.y + l.faceArea!.h);
    }
    // Too low a phone for that: they stay as they were.
    const low = { width: 360, height: 620, insets: { ...NONE, top: 24 }, people: 5, cams: 4 };
    const l = roomLayout(drawn({ ...low, camBig: true }));
    expect(l.faces !== 'cams' || bigIn(4, l.faceArea!) !== null || gridOf(4, l.faceArea!.w, l.faceArea!.h) !== null).toBe(true);
  });

  it('a lying tablet, cameras on: the pictures have all the room under the film, which stays as it is', () => {
    for (const [width, height] of [[1280, 800], [1280, 752], [1180, 820], [1024, 768]] as const) {
      const size = { width, height, insets: { ...NONE, top: 24, bottom: 20 }, people: 6 };
      const [without, l] = [roomLayout(drawn(size)), roomLayout(drawn({ ...size, cams: 4 }))];
      expect([l.video, l.panel], `${width}x${height}`).toEqual([without.video, without.panel]);
      const grid = gridUpTo(4, l.faceArea!.w, l.faceArea!.h)!;
      expect([grid.n, Math.min(grid.w, grid.h) >= 90], `${width}x${height}`).toEqual([4, true]);
      expect(l.faceArea!.y).toBeGreaterThanOrEqual(l.video.y + l.video.h + 8);
      const [a, b] = [l.faceArea!, l.tools!];
      expect(a.x + a.w <= b.x || b.x + b.w <= a.x).toBe(true);
    }
  });

  it('phone: who types or reads all messages, and a phone too low for pictures, has the faces', () => {
    for (const over of [{ keyboard: 336 }, { reading: true }, { width: 360, height: 480, insets: { ...NONE, top: 24 } }, { notice: 'card' as const }]) {
      const at = { people: 4, ...over };
      expect(roomLayout(drawn({ ...at, cams: 4 }))).toEqual(roomLayout(drawn(at)));
    }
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
    expect(l.strip!.y - l.video.y - l.video.h).toBeGreaterThanOrEqual(11);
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

  it('tablet upright: back and on stand under the Short, large and with words, wherever there is room for them', () => {
    const l = roomLayout(upright({ view: 'short' }));
    expect(l.tools!.y).toBeGreaterThanOrEqual(l.video.y + l.video.h + 16);
    expect([l.tools!.x, l.tools!.w]).toEqual([l.video.x, l.video.w]);
    expect(l.tools!.x + l.tools!.w).toBeLessThan(l.panel!.x);
    // With the keyboard up there is none: they go to the faces.
    const typing = roomLayout(upright({ view: 'short', keyboard: 430 }));
    expect(typing.tools!.x).toBeGreaterThan(typing.panel!.x);
  });

  it('tablet upright: video over the whole width, faces and chat below it', () => {
    const l = roomLayout(upright());
    expect(l.kind).toBe('tablet-tall');
    expect(l.video).toEqual({ x: 0, y: 74, w: 820, h: 461 });
    expect(l.chat!.y).toBeGreaterThan(535);
    expect(l.chat!.x).toBeGreaterThan(l.faceArea!.x + l.faceArea!.w);
  });

  it('phone: "Sam paused" stands above smaller faces, the video stays as it is', () => {
    const l = roomLayout(drawn({ notice: 'line' }));
    expect(l.video).toEqual(roomLayout(drawn()).video);
    expect(l.notice).toEqual({ x: 16, y: 333, w: 358, h: 48 });
    expect([l.faces, l.faceSize, l.dock!.y]).toEqual(['big', 66, 515]);
    expect(roomLayout(drawn({ notice: 'line', people: 6 })).faces).toBe('small');
    expect(roomLayout(drawn({ notice: 'line', keyboard: 336 })).notice).toBeNull();
  });

  it('phone: the card "Connection lost" stands in the place of the faces', () => {
    const l = roomLayout(drawn({ notice: 'card' }));
    expect([l.faces, l.faceArea, l.tools]).toEqual(['none', null, null]);
    expect(l.notice!.h).toBeGreaterThan(180);
    expect(l.chat).not.toBeNull();
  });

  it('phone: alone, the invitation stands where the chat would be', () => {
    const l = roomLayout(drawn({ people: 1, alone: true }));
    expect(l.faces).toBe('big');
    expect(l.chat).toBeNull();
    expect(l.alone!.y).toBeGreaterThan(l.dock!.y + l.dock!.h);
    expect(l.alone!.h).toBeGreaterThan(150);
    expect(roomLayout(small({ people: 1, alone: true })).alone).not.toBeNull();
    expect(roomLayout(wide({ people: 1, alone: true })).alone!.x).toBeGreaterThan(820);
  });

  it('while somebody types into a sheet its title, tabs and field are all to be seen, or it gets the whole window', () => {
    const small = { width: 360, height: 640, insets: { top: 24, right: 0, bottom: 24, left: 0 }, sheet: true };
    expect(roomLayout(drawn({ ...small, keyboard: 298 })).apart).toBe(true);
    for (const textScale of [1, 1.3, 2]) for (let height = 560; height <= 1000; height += 20) {
      const { sheet, apart } = roomLayout(drawn({ ...small, height, textScale, keyboard: 300 }));
      if (!apart) expect(sheet!.h).toBeGreaterThanOrEqual(130 * textScale + 52);
    }
    // Without the keyboard it stays under the video.
    expect(roomLayout(drawn(small)).sheet!.h).toBeGreaterThan(300);
  });

  it('a sheet opens under the video, on a tablet over the chat; what it covers is gone', () => {
    const phone = roomLayout(drawn({ sheet: true }));
    expect(phone.sheet).toEqual({ x: 0, y: 333, w: 390, h: 511 });
    expect(parts(phone).map(([name]) => name)).toEqual(['top', 'video']);
    const typing = roomLayout(drawn({ sheet: true, keyboard: 336 }));
    expect(typing.sheet!.y + typing.sheet!.h).toBe(844 - 336);
    expect(typing.sheet!.h).toBeGreaterThanOrEqual(200);
    const tablet = roomLayout(wide({ sheet: true }));
    expect(tablet.sheet).toEqual(tablet.panel);
    expect(parts(tablet).map(([name]) => name)).toEqual(['top', 'video', 'faceArea', 'tools']);
    expect(roomLayout(drawn({ width: 360, height: 520, sheet: true, keyboard: 300 })).apart).toBe(true);
  });

  it('while somebody types only the microphone stays; without voice there are no buttons for it', () => {
    expect(roomLayout(drawn({ keyboard: 336 })).tools!.w).toBe(48);
    expect(roomLayout(drawn({ voice: 0, keyboard: 336 })).tools).toBeNull();
    for (const view of [wide, upright]) expect(roomLayout(view({ voice: 0 })).tools).toBeNull();
  });

});

describe('a phone lying down', () => {
  const lying = (over: Partial<LayoutInput> = {}) => roomLayout(drawn({ width: 844, height: 390, insets: { top: 0, right: 47, bottom: 21, left: 47 }, voice: 0, ...over }));
  const names = (l: RoomLayout) => parts(l).map(([name]) => name).sort();
  const end = (r: Rect) => r.x + r.w;

  it('watching: the video as large as it can be, beside it the faces, the last words and the way to the chat', () => {
    const l = lying();
    expect(l.kind).toBe('phone-side');
    expect(names(l)).toEqual(['faceArea', 'opener', 'said', 'video']);
    expect(l.video.h).toBeGreaterThanOrEqual(350);
    expect(l.video.w / l.video.h).toBeCloseTo(16 / 9, 1);
    expect(l.faces).toBe('column');
    for (const r of [l.faceArea!, l.said!, l.opener!]) expect(r.x).toBeGreaterThanOrEqual(end(l.video) + 8);
    expect(l.opener).toMatchObject({ w: 48, h: 48 });
  });

  it('in voice the microphone stays in reach beside the film, next to the way to the chat, whatever is said', () => {
    for (const over of [{}, { cams: 3 }, { notice: 'line' as const }, { width: 1000, height: 400, insets: NONE }, { textScale: 2 }]) {
      const l = lying({ voice: 2, ...over });
      expect(l.tools).toMatchObject({ w: l.button, h: l.button });
      expect(l.tools!.x).toBeGreaterThanOrEqual(end(l.video) + 8);
      const without = lying({ voice: 0, ...over });
      expect(l.video).toEqual(without.video);
      // Beside it where the column is wide enough, else above it; there is still room for two pictures.
      const column = (l.faceArea ?? l.notice)!;
      if (column.w >= 2 * l.button + 8) expect([l.tools!.y, column.h]).toEqual([l.opener!.y, (without.faceArea ?? without.notice)!.h]);
      else expect(l.tools!.y + l.tools!.h).toBeLessThanOrEqual(l.opener!.y - 8);
      expect(l.tools!.y).toBeGreaterThanOrEqual(column.y + column.h + 8);
      expect(column.h).toBeGreaterThanOrEqual(130);
    }
  });

  it('a paused film takes nobody off the screen: two pictures stay above what is said, where the column is high enough', () => {
    const long = (over: Partial<LayoutInput> = {}) => lying({ width: 914, height: 411, voice: 2, cams: 3, notice: 'line', ...over });
    const l = long();
    expect(names(l)).toEqual(['faceArea', 'notice', 'opener', 'tools', 'video']);
    expect(l.faceArea!.h).toBeGreaterThanOrEqual(2 * 60 + 8);
    expect(l.notice!.y).toBeGreaterThanOrEqual(l.faceArea!.y + l.faceArea!.h + 8);
    // Words over three lines, a button and its own words.
    expect(l.notice!.h).toBeGreaterThanOrEqual(144);
    expect(long({ notice: 'card' }).faceArea).toBeNull();
    expect(long({ height: 350 }).faceArea).toBeNull();
    expect(long({ cams: 0 }).faceArea).toBeNull();
  });

  it('friends in voice without me change nothing there', () => expect(lying({ voice: 1 }).tools).toBeNull());

  it('a wide phone keeps video and column together in the middle, not one at each edge', () => {
    const l = lying({ width: 1000, height: 400, insets: NONE });
    const left = l.video.x;
    expect(Math.abs(left - (1000 - end(l.faceArea!)))).toBeLessThanOrEqual(1);
  });

  it('what has to be said stands where the faces are; the way to the chat stays', () => {
    for (const notice of ['line', 'card'] as const) {
      const l = lying({ notice });
      expect(names(l)).toEqual(['notice', 'opener', 'video']);
      expect(l.notice!.h).toBeGreaterThanOrEqual(240);
      expect(l.video).toEqual(lying().video);
    }
  });

  it('the chat open: a panel beside the video, which gives way; buttons and faces under it, reactions under the words', () => {
    const l = lying({ reading: true });
    expect(names(l)).toEqual(['chat', 'dock', 'faceArea', 'grip', 'reacts', 'video']);
    expect(l.video.w).toBeGreaterThanOrEqual(356);
    expect(l.panel!.x).toBeGreaterThanOrEqual(end(l.video) + 8);
    expect(l.dock!.y).toBeGreaterThanOrEqual(l.video.y + l.video.h + 6);
    expect(l.reacts!.y).toBeGreaterThanOrEqual(l.chat!.y + l.chat!.h);
    expect(l.chat!.h).toBeGreaterThanOrEqual(5 * 24);
    expect(names(lying({ reading: true, notice: 'line' }))).toContain('notice');
    expect(names(lying({ reading: true, alone: true, people: 1 }))).toContain('alone');
  });

  it('a sheet stands where the chat would, and the video goes on beside it', () => {
    const l = lying({ sheet: true });
    expect(l.sheet!.w).toBeGreaterThanOrEqual(260);
    expect(l.sheet!.x).toBeGreaterThanOrEqual(end(l.video) + 8);
    expect(l.video.w).toBeGreaterThanOrEqual(356);
    expect(names(l)).toEqual(['dock', 'faceArea', 'video']);
  });

  it('a Short: the faces and the way out left of it, back and on right of it, the chat always there', () => {
    for (const view of ['short', 'short-chat'] as const) {
      const l = lying({ view });
      expect(names(l)).toEqual(['chat', 'dock', 'faceArea', 'reacts', 'tools', 'video']);
      expect(l.video).toMatchObject({ w: 208, h: 369 });
      expect(end(l.faceArea!)).toBeLessThanOrEqual(l.video.x);
      expect(end(l.dock!)).toBeLessThanOrEqual(l.video.x);
      expect(l.dock!.h).toBeGreaterThanOrEqual(3 * 48);
      expect(l.tools!.x).toBeGreaterThanOrEqual(end(l.video));
      expect(l.panel!.x).toBeGreaterThanOrEqual(end(l.tools!));
    }
  });

  it('the smallest phone still has all of it; a window without room for it shows the video alone', () => {
    const old = { width: 568, height: 320, insets: { ...NONE, top: 0 } };
    expect(names(lying(old))).toEqual(['faceArea', 'opener', 'said', 'video']);
    expect(names(lying({ ...old, reading: true }))).toEqual(expect.arrayContaining(['chat', 'dock', 'grip', 'video']));
    expect(names(lying({ width: 400, height: 380, insets: NONE }))).toEqual(['video']);
    expect(names(lying({ keyboard: 200 }))).not.toContain('composer');
  });
});

describe('the film over the whole lying phone', () => {
  const PHONES = [[844, 390, { top: 0, right: 47, bottom: 21, left: 47 }], [914, 411, { ...NONE, left: 30 }], [800, 360, NONE], [740, 360, NONE], [640, 360, NONE], [568, 320, NONE]] as [number, number, LayoutInput['insets']][];
  const [LONG, OLD] = [PHONES[1]!, PHONES[4]!];
  const at = ([width, height, insets]: (typeof PHONES)[number], over: Partial<LayoutInput> = {}) => roomLayout(drawn({ width, height, insets, voice: 0, full: 'on', ...over }));
  const names = (l: RoomLayout) => parts(l).map(([name]) => name).sort();
  /** The largest 16:9 picture in a place. */
  const picture = (r: Rect) => Math.min(r.w, (r.h * 16) / 9);
  const end = (r: Rect) => r.x + r.w;

  it.each(PHONES)('%i x %i: from edge to edge up to a strip for the way back and the chat, and the film is larger or as large as the window is high', (...phone) => {
    const l = at(phone);
    const [width, height, insets] = phone;
    // The last words of the chat stand there for a moment, where the strip is wide enough for words.
    const room = width - insets.right - end(l.video) - 12 >= 84;
    // Not at the window's very edge.
    for (const [name, r] of parts(l).filter(([name]) => name !== 'video')) expect(width - insets.right - end(r), name).toBeGreaterThanOrEqual(4);
    expect(names(l)).toEqual(room ? ['grow', 'opener', 'said', 'video'] : ['grow', 'opener', 'video']);
    expect(l.video).toMatchObject({ x: insets.left, y: insets.top, h: height - insets.top - insets.bottom });
    expect(width - insets.right - end(l.video)).toBeLessThanOrEqual(116 + 12);
    const before = picture(at(phone, { full: 'may' }).video);
    expect(picture(l.video)).toBeGreaterThanOrEqual(Math.min(l.video.h * 16 / 9, before + 25) - 1);
    for (const r of [l.grow!, l.opener!]) expect([r.w, r.h, r.x >= end(l.video) + 8]).toEqual([48, 48, true]);
    expect(l.grow!.y).toBeLessThan(l.opener!.y);
  });

  it.each(PHONES)('%i x %i: the button for it stands over the faces, and takes nothing from the video', (...phone) => {
    const l = at(phone, { full: 'may' });
    const without = roomLayout(drawn({ width: phone[0], height: phone[1], insets: phone[2], voice: 0 }));
    expect(l.video).toEqual(without.video);
    expect(l.grow).toMatchObject({ w: 48, h: 48 });
    expect(l.faceArea!.y).toBeGreaterThanOrEqual(l.grow!.y + 48 + 6);
    expect(l.faceArea!.h).toBeGreaterThanOrEqual(100);
    expect(names(l)).toEqual(['faceArea', 'grow', 'opener', 'said', 'video']);
    expect(without.grow).toBeNull();
  });

  it('the microphone in use stays in reach', () => {
    for (const phone of PHONES) {
      const l = at(phone, { voice: 2 });
      expect(names(l).filter((name) => name !== 'said')).toEqual(['grow', 'opener', 'tools', 'video']);
      expect(l.video).toEqual(at(phone).video);
    }
  });

  it('what has to be said stands in the strip, or beside a smaller video as long as it is there', () => {
    const long = at(LONG, { notice: 'line' });
    expect([names(long), long.video]).toEqual([['grow', 'notice', 'opener', 'video'], at(LONG).video]);
    expect(long.notice!.w).toBeGreaterThanOrEqual(76);
    const old = at(OLD, { notice: 'line' });
    expect(old.notice!.w).toBeGreaterThanOrEqual(84);
    expect(old.video.w).toBeLessThan(at(OLD).video.w);
  });

  it('only for a film of a lying phone with nothing open beside it', () => {
    const phone = LONG;
    for (const over of [{ reading: true }, { sheet: true }, { view: 'short' as const }]) {
      const l = at(phone, over);
      expect([l, l.grow]).toEqual([{ ...at(phone, { ...over, full: undefined }) }, null]);
    }
    for (const window of [drawn(), wide(), upright(), small()]) expect(roomLayout({ ...window, full: 'on' })).toEqual(roomLayout(window));
  });
});

describe('the light of the film', () => {
  const video = { x: 20, y: 80, w: 800, h: 450 };
  it('comes down on faces that stand under it, however far', () => {
    expect(underFilm({ video, faceArea: { x: 20, y: 530, w: 800, h: 110 }, notice: null })).toBe(true);
    expect(underFilm({ video, faceArea: { x: 20, y: 620, w: 500, h: 48 }, notice: null })).toBe(true);
    expect(underFilm({ video, faceArea: { x: 20, y: 620, w: 500, h: 48 }, notice: { x: 20, y: 680, w: 500, h: 24 } })).toBe(true);
  });

  it('does not reach faces beside or over it, and never crosses something said', () => {
    expect(underFilm({ video, faceArea: null, notice: null })).toBe(false);
    expect(underFilm({ video, faceArea: { x: 830, y: 80, w: 100, h: 440 }, notice: null })).toBe(false);
    expect(underFilm({ video, faceArea: { x: 830, y: 540, w: 100, h: 60 }, notice: null })).toBe(false);
    expect(underFilm({ video, faceArea: { x: 20, y: 580, w: 800, h: 110 }, notice: { x: 20, y: 540, w: 800, h: 24 } })).toBe(false);
  });
});

describe('little room', () => {
  it('words have room beside two buttons on a common phone, not on a small one or with large letters', () => {
    expect([379, 328].map((w) => [besideWords(w, 1), besideTwo(w, 1)])).toEqual([[true, true], [true, false]]);
    expect([besideWords(379, 1.25), besideTwo(379, 1.25)]).toEqual([true, false]);
  });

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
  const LOOKS = [
    { voice: 2, notice: 'none', alone: false, sheet: false },
    { voice: 0, notice: 'line', alone: false, sheet: false },
    { voice: 2, notice: 'line', alone: false, sheet: false },
    { voice: 0, notice: 'card', alone: false, sheet: false },
    { voice: 0, notice: 'none', alone: true, sheet: false },
    { voice: 0, notice: 'line', alone: true, sheet: false },
    { voice: 1, notice: 'line', alone: false, sheet: true },
    { voice: 0, notice: 'none', alone: false, sheet: false, reading: true },
    { voice: 0, notice: 'card', alone: false, sheet: false, reading: true },
    { voice: 2, notice: 'none', alone: false, sheet: false, cams: 4 },
    { voice: 2, notice: 'line', alone: false, sheet: false, cams: 3 },
    { voice: 2, notice: 'none', alone: false, sheet: false, cams: 4, camBig: true },
    { voice: 2, notice: 'line', alone: false, sheet: false, cams: 2, camBig: true },
    { voice: 2, notice: 'line', alone: true, sheet: false, cams: 1 },
    { voice: 2, notice: 'none', alone: false, sheet: false, full: 'may' },
    { voice: 2, notice: 'line', alone: false, sheet: false, cams: 3, full: 'may' },
    { voice: 2, notice: 'none', alone: false, sheet: false, full: 'on' },
    { voice: 0, notice: 'card', alone: false, sheet: false, full: 'on' },
  ] as const;
  it.each(LOOKS)('nothing touches the video or anything else, nothing leaves the window, the video is never too small: %o', (look) => {
    const wrong: string[] = [];
    let seen = 0;
    for (let width = 260; width <= 1400; width += 30)
      for (let height = 320; height <= 1400; height += 30)
        for (const view of ['room', 'short', 'short-chat'] as const)
          for (const keyboard of [0, 250, 330, 430])
            for (const textScale of [1, 1.3, 2])
              for (const people of look.alone ? [1] : [1, 3, 8])
                for (const insets of [NONE, { top: 54, right: 0, bottom: 34, left: 0 }]) {
                  const input = { width, height, insets, keyboard, textScale, people, view, ...look };
                  const l = roomLayout(input);
                  const all = parts(l);
                  const say = (what: string) => { if (wrong.length < 12) wrong.push(`${what} ${JSON.stringify(input)} ${JSON.stringify(l)}`); };
                  const usable = height - (keyboard || insets.bottom) - insets.top;
                  seen++;
                  if (l.video.w < 200 || l.video.h < 200) say('video too small');
                  if (l.button < 48 || (l.faces !== 'none' && l.faceSize * (l.seats ? SEAT.w : 1) < 44) || (l.tools && (l.tools.w < l.button || l.tools.h < l.button))) say('too small to touch');
                  // With microphone and camera five buttons share the row; in a low window only as many as fit.
                  if (l.dock && l.dock.h > l.dock.w ? l.dock.w < l.button || l.dock.h < 3 * l.button : l.dock && (l.dock.h < l.button || (l.dock.h > l.button ? (l.dock.w - (2 + look.voice) * DOCK_GAP) / (3 + look.voice) < 39 : l.dock.w < 2 * l.button))) say('a button of the dock too small to touch');
                  for (const [name, r] of [...all, ...(l.sheet ? [['sheet', l.sheet] as [string, Rect]] : [])]) {
                    if (r.w <= 0 || r.h <= 0 || !Object.values(r).every(Number.isInteger)) say(`${name} is not a place`);
                    if (r.x < insets.left || r.y < 0 || r.x + r.w > width || r.y + r.h > height) say(`${name} leaves the window`);
                    if (r.y < insets.top) say(`${name} under the status bar`);
                  }
                  for (let i = 0; i < all.length; i++) for (let k = i + 1; k < all.length; k++) if (touch(all[i]![1], all[k]![1])) say(`${all[i]![0]} touches ${all[k]![0]}`);
                  if (l.panel && touch(l.panel, l.video)) say('the panel touches the video');
                  if (l.sheet && touch(l.sheet, l.video)) say('the sheet touches the video');
                  if (look.sheet && l.sheet) for (const [name, r] of all) if (touch(r, l.sheet)) say(`the sheet covers ${name}`);
                  if (look.sheet && l.sheet && l.sheet.y + l.sheet.h > height - (l.apart ? 0 : keyboard)) say('the sheet goes under the keyboard');
                  if (look.sheet && keyboard && !l.sheet && !l.apart) say('no place to type into the sheet');
                  if (l.composer && l.composer.y + l.composer.h > height - Math.max(l.apart ? 0 : keyboard, insets.bottom)) say('message field under the keyboard');
                  if (!look.sheet && keyboard && (view !== 'short' || l.kind.startsWith('tablet')) && !l.composer && !l.apart) say('no message field while typing');
                  if (l.apart && (!keyboard || (l.kind !== 'phone-side' && usable >= (look.sheet ? 290 + 130 * textScale : 340) && (view === 'room' || !look.sheet)))) say('a page of its own without need');
                  const over = look.sheet ? l.sheet : l.composer;
                  if (over && !l.apart) {
                    const toast = toastPlace(l.video, over, insets.top, height - Math.max(keyboard, insets.bottom));
                    if (touch(toast, l.video)) say('a toast on the video');
                    if (toast.h < 22 + 24 * Math.min(textScale, 1.6)) say('no room for a toast');
                  }
                  if (l.strip && l.strip.y + l.strip.h > height - insets.bottom) say('strip on the home bar');
                  if (l.kind === 'phone-side' && !keyboard && usable >= 300 && width - insets.left - insets.right >= 568) {
                    if (!look.sheet && !l.faceArea && !l.notice && !l.chat && !l.alone && !('full' in look && look.full === 'on')) say('a lying phone shows nobody');
                    if (!look.sheet && look.notice !== 'none' && !l.notice) say('nothing said lying down');
                    if (look.sheet && !l.sheet && width - insets.left - insets.right >= 640) say('no place for a sheet lying down');
                    if (!l.opener && !l.panel) say('no way to the chat lying down');
                    if (view === 'room' && 'full' in look && !l.grow) say('no way to the large film or back');
                  }
                  if (look.sheet || l.kind === 'phone-side') continue;
                  if (!l.faceArea && !l.strip && !l.notice && (!keyboard || usable >= 400)) say('no faces');
                  if (l.kind === 'phone' && view === 'room' && !keyboard && look.notice === 'none' && !('reading' in look) && !l.dock) say('no buttons');
                  if (l.faces === 'cams' && (!l.faceArea || !gridUpTo('cams' in look ? look.cams : 0, l.faceArea.w, l.faceArea.h) || (l.kind === 'phone' && ((l.chat?.h ?? 99) < 2 * 24 * textScale || (!l.chat && !l.alone))))) say('pictures without room for them or for the chat');
                  if (look.notice !== 'none' && !keyboard && view === 'room' && !l.notice) say('nothing said');
                  if (l.notice && l.notice.h < l.button) say('notice too low');
                  if (look.alone && !keyboard && view === 'room' && textScale === 1 && height > 1.4 * width && !l.alone && usable >= 640) say('no invitation');
                }
    expect(wrong).toEqual([]);
    expect(seen).toBeGreaterThan(10_000);
    // Hundreds of thousands of windows: a busy computer needs more than the usual five seconds.
  }, 40_000);
});

describe('a question beside the video of a lying phone', () => {
  const none = { top: 0, right: 0, bottom: 0, left: 0 };
  it('has a place where the chat has one', () => {
    for (const [width, height] of [[844, 390], [800, 360], [640, 360], [568, 320]] as const) {
      const place = questionWidth(width, height);
      expect(place, String(width)).toBeGreaterThanOrEqual(190);
      const { video } = roomLayout({ width, height, insets: none, keyboard: 0, textScale: 1, people: 2, view: 'room', voice: 0, notice: 'none', alone: false, sheet: false, reading: true });
      expect(video.x + video.w, String(width)).toBeLessThanOrEqual(width - place!);
    }
  });
  it('has none in a narrow or a very low window; there it takes the lower edge', () => {
    for (const [width, height] of [[411, 270], [393, 270], [360, 270], [500, 300], [700, 250], [900, 230]] as const) expect(questionWidth(width, height), `${width}x${height}`).toBeNull();
    expect(questionWidth(360, 800)).toBeNull();
    expect(questionWidth(1280, 800)).toBeNull();
  });
  it('the chat has no button where it could not open', () => {
    for (const height of [240, 250, 257]) {
      const watch = { width: 700, height, insets: none, keyboard: 0, textScale: 1, people: 2, view: 'room', voice: 0, notice: 'none', alone: false, sheet: false } as const;
      const opens = roomLayout({ ...watch, reading: true }).panel !== null;
      expect(roomLayout(watch).opener !== null, String(height)).toBe(opens);
    }
  });
});
