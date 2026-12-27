import { describe, expect, it } from 'vitest';
import { FACE, foreground, icon, mono, opening } from './stub-icon.mjs';

/** Where a point of the 64 grid lies on the picture, in parts of the picture's width, from its middle. */
const from = (svg, x, y) => {
  const [, scale, turn] = /data-stub[^>]*scale\(([\d.]+)\) rotate\((-?[\d.]+)\)/.exec(svg).map(Number);
  const box = Number(/viewBox="-?[\d.]+ -?[\d.]+ ([\d.]+)/.exec(svg)[1]);
  const [dx, dy, a] = [(x - 32) * scale, (y - 32) * scale, (turn * Math.PI) / 180];
  return Math.hypot(dx * Math.cos(a) - dy * Math.sin(a), dx * Math.sin(a) + dy * Math.cos(a)) / box;
};
const { left, right, top, bottom, round } = FACE;
/** The ticket's corners are round: the point farthest out lies on their arc. */
const corners = [[left, top], [right, top], [left, bottom], [right, bottom]].map(([x, y]) => {
  const [cx, cy] = [x === left ? x + round : x - round, y === top ? y + round : y - round];
  const far = Math.hypot(cx - 32, cy - 32);
  return [cx + ((cx - 32) / far) * round, cy + ((cy - 32) / far) * round];
});

describe('the icon on the phone', () => {
  it('stays whole in every shape Android cuts: inside the middle 66 of 108', () => {
    for (const svg of [foreground(), mono()]) for (const [x, y] of corners) expect(from(svg, x, y)).toBeLessThan(33 / 108);
  });
  it('is no smaller than half of what Android shows', () => {
    for (const svg of [foreground(), mono()]) expect(from(svg, right, 32)).toBeGreaterThan(0.5 * (36 / 108));
  });
  it('stays whole in the circle around the opening picture (192 of 240 points)', () => {
    for (const [x, y] of corners) expect(from(opening(), x, y)).toBeLessThan(96 / 240);
  });
  it('has its night behind it on the iPhone and nothing behind it on Android', () => {
    expect(icon()).toContain('data-night');
    for (const svg of [foreground(), mono(), opening()]) expect(svg).not.toContain('data-night');
  });
  it('is one colour where the phone paints it itself', () => {
    expect([...new Set(mono().match(/#[0-9a-f]{3,6}/gi))]).toEqual(['#fff']);
  });
});
