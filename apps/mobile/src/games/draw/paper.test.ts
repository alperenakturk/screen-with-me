import { describe, expect, it } from 'vitest';
import type { Stroke } from '@swm/shared/games/draw';
import { createPaper } from './paper.ts';

const piece = (g: number, ...p: number[]): Stroke => ({ c: 0, w: 1, p, g });
const box = piece(1, 200, 200, 600, 200, 600, 500, 200, 500, 200, 200);
const fill = (g: number, x: number, y: number, c = 2): Stroke => ({ c, w: 0, p: [x, y], f: 1, g });

describe('the drawing', () => {
  it('joins the pieces of one press and paints the finished part only once', () => {
    const paper = createPaper();
    paper.add(piece(1, 10, 10, 20, 20));
    const { done } = paper.picture();
    paper.add(piece(1, 20, 20, 30, 40));
    expect(paper.picture()).toMatchObject({ open: { path: 'M10 10L20 20L30 40', color: '#1b1b1f', width: 10 } });
    expect(paper.picture().done).toBe(done);
    paper.add(piece(2, 100, 100));
    expect(paper.picture().done).toHaveLength(1);
    expect(paper.picture().open!.path).toBe('M100 100h.01');
  });

  it('a line that left the paper goes on somewhere else', () => {
    const paper = createPaper();
    paper.add(piece(1, 10, 10, 0, 20));
    paper.add(piece(1, 0, 200, 50, 200));
    expect(paper.picture().open!.path).toBe('M10 10L0 20M0 200L50 200');
  });

  it('undo gives the same picture as never having drawn it, without looking for the areas again', () => {
    const [a, b] = [createPaper(), createPaper()];
    for (const s of [box, fill(2, 300, 300), piece(3, 0, 0, 100, 100), fill(4, 900, 700, 5)]) a.add(s);
    const red = a.picture().done.find((s) => s.area)!.path;
    a.set([box, fill(2, 300, 300)]);
    for (const s of [box, fill(2, 300, 300)]) b.add(s);
    const plain = (p: ReturnType<typeof a.picture>) => [...p.done, p.open].map((s) => s && { ...s, key: '' });
    expect(plain(a.picture())).toEqual(plain(b.picture()));
    expect(a.picture().done.find((s) => s.area)!.path).toBe(red);
    // And the cells are right again too: the same second fill finds the same place.
    a.add(fill(5, 900, 700, 5));
    b.add(fill(5, 900, 700, 5));
    expect(plain(a.picture())).toEqual(plain(b.picture()));
  });

  it('a fill where nothing changes paints nothing, and still counts as one step', () => {
    const paper = createPaper();
    paper.add(fill(1, 10, 10, 1));
    expect(paper.picture().done).toEqual([]);
    expect(paper.strokes()).toHaveLength(1);
  });
});
