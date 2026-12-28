import { describe, expect, it } from 'vitest';
import type { Member } from '@swm/shared/protocol';
import type { ChatLine } from '../core/room-store.ts';
import { roomLayout } from '../layout/room-layout.ts';
import { lastWords, pictureHigh, titlesFit, wordsAt } from './titles.ts';

const who = (name: string): Member => ({ id: name, name, avatar: 'x', pk: name }) as unknown as Member;
const said = (id: string, over: object = {}): ChatLine => ({ kind: 'said', id, at: 0, who: who('Sam'), text: id, picture: null, deleted: false, to: null, ...over });
const came = (id: string): ChatLine => ({ kind: 'came', id, at: 0, who: who('Kim') });
const opened = (id: string, over: object = {}): ChatLine => ({ kind: 'opened', id, at: 0, who: who('Alex'), item: id, title: `Film ${id}`, from: null, ...over });
const ids = (lines: readonly ChatLine[]) => lines.map((line) => line.id);

describe('the last words', () => {
  it('the newest thing somebody said is the large one; what was said before it stands above, the oldest first', () => {
    const { now, before } = lastWords([said('a'), said('b'), said('c')]);
    expect([now?.id, ids(before)]).toEqual(['c', ['a', 'b']]);
  });

  it('only what people wrote: who came, what was opened and what was added stand in all messages', () => {
    const { now, before } = lastWords([came('1'), said('a'), opened('2'), said('b'), came('3'), opened('4')]);
    expect([now?.id, ids(before)]).toEqual(['b', ['a']]);
    expect(lastWords([came('1'), opened('2')])).toEqual({ now: null, before: [] });
  });

  it('a deleted message is not shown; no more lines than anybody could see are handed on, and those are the newest', () => {
    expect([lastWords([said('a'), said('b'), said('c', { deleted: 'self' })]).now?.id, ids(lastWords([said('a'), said('b', { deleted: 'host' }), said('c')]).before)]).toEqual(['b', ['a']]);
    const { before } = lastWords(Array.from({ length: 100 }, (_, i) => said(`${i}`)));
    expect(before.length).toBeLessThanOrEqual(12);
    expect(before.at(-1)?.id).toBe('98');
  });
});

describe('how large they are', () => {
  const long = 'x'.repeat(400);
  it('short words are the largest; nothing is ever smaller than in the list, at any text size of the phone', () => {
    for (const scale of [0.85, 1, 1.3, 1.5, 2, 3.1]) {
      const sizes = ['hi', 'x'.repeat(80), long].map((text) => { const w = wordsAt(text, { w: 340, h: 400 }, scale); return w.size * Math.min(scale, w.max); });
      expect(sizes[0]! >= sizes[1]! && sizes[1]! >= sizes[2]!, `${scale}: ${sizes}`).toBe(true);
      expect(sizes[2]!).toBeGreaterThanOrEqual(17 * scale - 0.01);
    }
  });

  it('long words get the lines the place has, never more', () => {
    for (const h of [180, 260, 400]) {
      const w = wordsAt(long, { w: 340, h }, 1);
      expect(w.lines * w.line).toBeLessThanOrEqual(h);
      expect(w.lines).toBeGreaterThanOrEqual(2);
    }
    expect(wordsAt(long, { w: 340, h: 400 }, 1).lines).toBeGreaterThan(wordsAt(long, { w: 340, h: 180 }, 1).lines);
  });

  it('on small phones and with large letters two lines of the newest words fit, or it stays the list', () => {
    let shown = 0;
    for (const [width, height] of [[320, 568], [360, 640], [375, 667], [390, 844], [411, 914]] as const) for (const textScale of [1, 1.3, 1.5, 2]) for (const people of [2, 3, 5, 8]) {
      const { chat } = roomLayout({ width, height, insets: { top: 24, right: 0, bottom: 16, left: 0 }, keyboard: 0, textScale, people, view: 'room', voice: 0, notice: 'none', alone: false, sheet: false });
      if (!chat || !titlesFit(chat.h, textScale)) continue;
      shown++;
      for (const text of ['hi', 'x'.repeat(80), long]) {
        const w = wordsAt(text, chat, textScale);
        expect(w.name + w.lines * w.line * Math.min(textScale, w.max) + w.bar, `${width}×${height} at ${textScale}`).toBeLessThanOrEqual(chat.h);
        expect(w.lines).toBeGreaterThanOrEqual(text === 'hi' ? 1 : 2);
      }
    }
    expect(shown).toBeGreaterThan(40);
    expect(titlesFit(70, 1)).toBe(false);
  });

  it('a picture stands under the name where there is room for it, else it is told', () => {
    expect(pictureHigh(300, false, 1)).toBe(180);
    expect(pictureHigh(200, true, 1)).toBeGreaterThan(96);
    expect(pictureHigh(200, true, 1)).toBeLessThan(200 - 27 - 50 + 1);
    expect([pictureHigh(150, true, 1), pictureHigh(110, false, 1)]).toEqual([0, 0]);
  });

  it('in a low place the words go before the button: a tap on them does the same', () => {
    const bar = (text: string, h: number, wanted = true) => wordsAt(text, { w: 312, h }, 1, wanted).bar;
    const three = 'ışığı söndürüp şu koltuğa geçtim, filmin kalanını oradan izliyorum';
    // One line, three lines: the button only where it cuts nothing off.
    expect([bar('best part', 124), bar(three, 124), bar(three, 200)]).toEqual([48, 0, 48]);
    // Cut off with it and without it: then the button says where the rest is.
    expect([bar(long, 200), wordsAt(long, { w: 312, h: 200 }, 1).lines >= 2]).toEqual([48, true]);
    // Nothing more to show, or the reactions stand there.
    expect([bar(long, 260, false), wordsAt(long, { w: 312, h: 260 }, 1, false).lines > wordsAt(long, { w: 312, h: 260 }, 1).lines]).toEqual([0, true]);
  });
});
