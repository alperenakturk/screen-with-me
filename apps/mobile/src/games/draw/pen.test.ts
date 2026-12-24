import { describe, expect, it } from 'vitest';
import { STROKE_MAX_POINTS, type Stroke } from '@swm/shared/games/draw';
import { createPen } from './pen.ts';

function pen() {
  const sent: Stroke[] = [];
  let [undone, live]: [number, readonly number[]] = [0, []];
  const it = createPen({ send: (s) => sent.push(s), undo: () => { undone++; }, live: (p) => { live = [...p]; }, first: 0 });
  return { it, sent, undone: () => undone, live: () => live };
}

describe('a finger on the paper', () => {
  it('draws in pieces that hold together, one press one group', () => {
    const { it: p, sent, live } = pen();
    p.use({ kind: 'pen', color: 6, size: 2 });
    p.down(100, 100, 0);
    p.move(120, 100, 40);
    p.tick(60);
    expect(sent).toHaveLength(0);
    expect(live()).toEqual([100, 100, 120, 100]);
    p.tick(120);
    p.move(140, 110.4, 130);
    p.tick(150);
    p.tick(175);
    p.up(180);
    p.down(5, 5, 300);
    p.up(320);
    expect(sent).toEqual([{ c: 6, w: 2, p: [100, 100, 120, 100], g: 1 }, { c: 6, w: 2, p: [120, 100, 140, 110], g: 1 }, { c: 6, w: 2, p: [5, 5], g: 2 }]);
    expect(live()).toEqual([]);
  });

  it('never sends more points than the table takes', () => {
    const { it: p, sent } = pen();
    p.down(0, 0, 0);
    for (let i = 1; i <= 300; i++) p.move((i * 7) % 1000, (i * 5) % 750, 1);
    p.up(2);
    expect(Math.max(...sent.map((s) => s.p.length / 2))).toBeLessThanOrEqual(STROKE_MAX_POINTS);
    sent.slice(1).forEach((s, i) => expect(s.p.slice(0, 2)).toEqual(sent[i]!.p.slice(-2)));
  });

  it('ends at the edge when the finger leaves, and goes on where it comes back', () => {
    const { it: p, sent } = pen();
    p.down(20, 300, 0);
    p.move(-30, 320, 20);
    p.move(-60, 500, 40);
    p.move(10, 600, 60);
    p.move(50, 600, 80);
    p.up(90);
    expect(sent).toEqual([{ c: 0, w: 1, p: [20, 300, 0, 320], g: 1 }, { c: 0, w: 1, p: [10, 600, 50, 600], g: 1 }]);
    p.down(-5, 10, 200);
    p.move(50, 50, 220);
    p.up(230);
    expect(sent).toHaveLength(2);
  });

  it('two fingers at once take back, and leave no dot', () => {
    const { it: p, sent, undone, live } = pen();
    p.down(100, 100, 0);
    p.move(104, 101, 30);
    p.second(60);
    expect(live()).toEqual([]);
    p.move(110, 110, 80);
    p.up(160);
    expect([sent.length, undone()]).toEqual([0, 1]);
    // In the middle of a line a second finger is only a resting hand.
    p.down(100, 100, 1000);
    p.move(200, 100, 1100);
    p.tick(1200);
    p.second(1210);
    p.up(1300);
    expect([sent.length, undone()]).toEqual([1, 1]);
  });

  it('the bucket pours where the finger lifts, and nowhere outside', () => {
    const { it: p, sent } = pen();
    p.use({ kind: 'fill', color: 2, size: 1 });
    p.down(10, 10, 0);
    p.move(500, 400, 50);
    p.up(100);
    p.down(10, 10, 200);
    p.move(500, 900, 250);
    p.up(300);
    expect(sent).toEqual([{ c: 2, w: 0, p: [500, 400], f: 1, g: 1 }]);
  });

  it('stops when the time is up', () => {
    const { it: p, sent } = pen();
    p.down(100, 100, 0);
    p.move(200, 100, 20);
    p.stop();
    p.move(300, 100, 40);
    p.up(60);
    expect(sent).toHaveLength(0);
    p.down(100, 100, 100);
    p.up(120);
    expect(sent).toHaveLength(1);
  });
});
