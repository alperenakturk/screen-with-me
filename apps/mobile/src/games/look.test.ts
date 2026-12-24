import { describe, expect, it } from 'vitest';
import { board, boardPairs } from './look.ts';

const light = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

describe('the boards', () => {
  it('pieces and marks stand out from what they lie on', () => {
    for (const [on, under] of boardPairs) {
      const [a, b] = [light(board[on]), light(board[under])].sort((x, y) => y - x) as [number, number];
      expect((a + 0.05) / (b + 0.05), `${on} on ${under}`).toBeGreaterThanOrEqual(3);
    }
  });
});
