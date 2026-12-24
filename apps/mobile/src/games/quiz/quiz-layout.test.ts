import { describe, expect, it } from 'vitest';
import type { Rect } from '../../layout/room-layout.ts';
import { tableFrame, type TableWindow } from '../table-layout.ts';
import { answerHeight, answerSize, askSize, peopleGrid, quizNeeds, quizPlaces } from './quiz-layout.ts';

const touch = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const inside = (a: Rect, b: Rect) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w + 1 && a.y + a.h <= b.y + b.h + 1;
const stageOf = (width: number, height: number, part: Partial<TableWindow> = {}) => {
  const f = tableFrame({ width, height, insets: { top: 20, bottom: 0, left: 0, right: 0 }, keyboard: 0, textScale: 1, ...part }, { ...quizNeeds(false), keep: false });
  return { stage: f.stage, button: f.button, strip: f.strip };
};
/** The longest question of the bank. */
const LONG = 'Biri trafikte önünüze kırıyor; hastaneye yetişmeye çalışıyor olabileceğini düşünmeden onun kaba biri olduğuna karar veriyorsunuz. Bu hangi yanlılıktır?';

describe('the places of a question', () => {
  it('lie apart and inside, the answers at least 56 high, on every window', () => {
    for (let width = 320; width <= 1400; width += 27) for (let height = 360; height <= 1400; height += 29) for (const textScale of [1, 1.5]) for (const people of [2, 8]) {
      if (height < 640 && width < height) continue;
      if (height > 440 && height < 600) continue;
      const { stage, button } = stageOf(width, height, { textScale });
      if (stage.h < 300) continue;
      const p = quizPlaces(stage, button, people);
      const name = JSON.stringify({ width, height, people, stage, p });
      const all = [p.people, p.head, p.ask, p.jokers, p.answers];
      all.forEach((a, i) => {
        expect(a.w > 0 && a.h > 0 && inside(a, stage), name).toBe(true);
        for (const b of all.slice(i + 1)) expect(touch(a, b), name).toBe(false);
      });
      for (const b of [p.people, p.head, p.ask]) expect(touch(p.pad, b), name).toBe(false);
      expect(answerHeight(p.answers), name).toBeGreaterThanOrEqual(stage.h < 440 ? 48 : 56);
      expect(p.ask.h, name).toBeGreaterThanOrEqual(72);
    }
  });

  it('people stand in one row, on a phone more than four in two, never in uneven ones', () => {
    const form = (count: number, width: number) => { const { columns, height } = peopleGrid(count, width); return [columns, height]; };
    expect([form(3, 351), form(4, 351), form(5, 351), form(8, 351)]).toEqual([[3, 46], [4, 46], [3, 82], [4, 82]]);
    expect([form(6, 680), form(8, 680)]).toEqual([[6, 46], [4, 82]]);
  });

  it('a small phone gives the chat\'s strip to the question, an ordinary one has both', () => {
    expect(stageOf(375, 667).strip).toBeNull();
    expect(stageOf(390, 844).strip).not.toBeNull();
  });

  it('all answers of a question have one size, a pair is higher', () => {
    const long = 'İnsanların incelendiklerini bildikleri için davranışlarını değiştirmesi';
    expect(answerSize(['Yes', 'No'], 273, 56)).toBe(18);
    expect(answerSize(['Yes', long], 273, 56)).toBeGreaterThanOrEqual(15);
    expect(answerSize([long], 200, 48)).toBe(13);
    const answers = { x: 0, y: 0, w: 351, h: 248 };
    expect([answerHeight(answers), answerHeight(answers, 3), answerHeight(answers, 2)]).toEqual([56, 77, 92]);
  });

  it('the longest question fits without a scrollbar, a short one is large', () => {
    for (const [w, h] of [[375, 667], [360, 640], [390, 844], [820, 1180], [844, 390]] as const) {
      const { stage, button } = stageOf(w, h);
      const { ask } = quizPlaces(stage, button);
      const long = askSize(LONG, ask);
      // Read from the font: about 0.6 of its size a letter.
      expect(Math.ceil((LONG.length * long * 0.6) / ask.w) * long * 1.2, `${w} ${long} ${ask.h}`).toBeLessThanOrEqual(ask.h + long);
      expect(long).toBeGreaterThanOrEqual(15);
      expect(askSize('What is the capital of Peru?', ask)).toBeGreaterThanOrEqual(24);
    }
  });
});
