import { describe, expect, it } from 'vitest';
import { color } from './theme.ts';
import { glowAt, NEAR, torchOf } from './torch-shape.ts';

const part = (hex: string, i: number) => parseInt(hex.slice(i, i + 2), 16);
const over = (top: string, ground: string, share: number) => `#${[1, 3, 5].map((i) => Math.round(part(top, i) * share + part(ground, i) * (1 - share)).toString(16).padStart(2, '0')).join('')}`;
const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => part(hex, i) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const contrast = (a: string, b: string) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x! + 0.05) / (y! + 0.05); };
/** A colour of the ground where the light has come `far` of its way (0 = its middle, 1 = its edge). */
const lit = (ground: string, far: number) => { const at = glowAt(far); return over(at.color, ground, at.alpha); };

describe('the torch', () => {
  it('shines from the film’s lower edge around the whole face, and has gone before its own edge', () => {
    for (const [size, down] of [[88, 73], [120, 100], [48, 30], [34, 18]] as const) {
      const { width, height, x, y, rx, ry } = torchOf(size, down);
      expect([x, y]).toEqual([width / 2, down]);
      expect(rx).toBeGreaterThan(size / 2);
      expect(ry).toBeGreaterThan(size / 2);
      expect(width).toBeGreaterThanOrEqual(2 * rx);
      expect(height).toBeGreaterThanOrEqual(down + ry);
    }
    expect(glowAt(0).alpha).toBe(1);
    expect(glowAt(1).alpha).toBe(0);
    expect(glowAt(3).alpha).toBe(0);
  });

  it('fades without a step', () => {
    for (let far = 0; far < 1; far += 0.01) {
      const less = glowAt(far).alpha - glowAt(far + 0.01).alpha;
      expect(less).toBeGreaterThanOrEqual(0);
      expect(less).toBeLessThan(0.025);
    }
  });

  it('leaves the words beside the small faces under a Short readable', () => {
    const { size, words } = NEAR;
    const { rx } = torchOf(size, size / 2, NEAR.reach);
    for (const text of ['cream', 'soft'] as const) expect(contrast(color[text], lit(color.raise, words / rx)), text).toBeGreaterThanOrEqual(4.5);
  });

  it('leaves the names beside a column of faces readable', () => {
    for (const size of [48, 68, 92]) {
      const { rx } = torchOf(size, size, NEAR.reach);
      for (const ground of [color.glow, color.night]) expect(contrast(color.cream, lit(ground, (size / 2 + 18) / rx)), String(size)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('leaves the number after the last seat readable', () => {
    // It stands half a seat and a little further than the face in the light.
    const { rx } = torchOf(100, 80);
    for (const ground of [color.glow, color.night]) expect(contrast(color.cream, lit(ground, 81 / rx))).toBeGreaterThanOrEqual(4.5);
  });
});
