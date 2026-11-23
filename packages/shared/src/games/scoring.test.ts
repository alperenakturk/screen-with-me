import { describe, expect, it } from 'vitest';
import { DRAW_ALL_BONUS, DRAW_MIN_POINTS, drawGuessPoints, drawerCredit, drawerPoints, quizPoints } from './scoring.ts';

const T = 10_000;

describe('Points', () => {
  it('quiz: speed, the first right answers and streaks', () => {
    expect(quizPoints(T, T, 1, 1)).toBe(200);
    expect(quizPoints(0, T, 1, 1)).toBe(100);
    expect(quizPoints(T, T, 2, 1)).toBe(175);
    expect(quizPoints(T, T, 3, 1)).toBe(160);
    expect(quizPoints(T, T, 4, 1)).toBe(150);
    // QZ3: ×2 played before answering: no first-answer bonus.
    expect(quizPoints(T, T, 1, 1, false)).toBe(150);
    expect(quizPoints(0, T, 8, 1)).toBe(50);
    expect(quizPoints(T, T, 1, 3)).toBe(220);
    expect(quizPoints(T, T, 1, 9)).toBe(230);
    expect(quizPoints(-5, T, 9, 0)).toBe(50);
  });

  it('draw: first and fast is best, later guessers and many wrong tries get less', () => {
    expect(drawGuessPoints(T, T, 1, 0)).toBe(200);
    expect(drawGuessPoints(T, T, 2, 0)).toBe(160);
    expect(drawGuessPoints(0, T, 1, 0)).toBe(60);
    // Two wrong tries are free, then −10 % each, at most half.
    expect(drawGuessPoints(T, T, 1, 2)).toBe(200);
    expect(drawGuessPoints(T, T, 1, 3)).toBe(180);
    expect(drawGuessPoints(T, T, 1, 50)).toBe(100);
    expect(drawGuessPoints(0, T, 8, 20)).toBe(DRAW_MIN_POINTS);
    // Strictly falling with the order.
    const byRank = [1, 2, 3, 4, 5].map((rank) => drawGuessPoints(T / 2, T, rank, 0));
    expect([...byRank].sort((a, b) => b - a)).toEqual(byRank);
    expect(new Set(byRank).size).toBe(5);
  });

  it('drawer (DG3): a credit per correct guess by its speed, plus the all-guessed bonus', () => {
    expect(drawerCredit(T, T)).toBe(120);
    expect(drawerCredit(0, T)).toBe(60);
    expect(drawerCredit(T / 2, T)).toBe(90);
    expect(drawerPoints([], 3)).toBe(0);
    expect(drawerPoints([100, 100], 0)).toBe(0);
    // Everyone guessed: the sum plus the bonus; one missing: no bonus.
    expect(drawerPoints([120, 110, 100], 3)).toBe(330 + DRAW_ALL_BONUS);
    expect(drawerPoints([120, 110], 3)).toBe(230);
  });

  it('drawer (DG3): a good drawing pays more than any single guess of that round', () => {
    // Four players, everyone guesses at the same moment: the drawer beats the first guesser at every speed.
    for (const left of [T, (3 * T) / 4, T / 2, T / 4, 0]) {
      const guesses = [1, 2, 3].map((rank) => drawGuessPoints(left, T, rank, 0));
      const drawer = drawerPoints([1, 2, 3].map(() => drawerCredit(left, T)), 3);
      expect(drawer).toBeGreaterThan(Math.max(...guesses));
    }
    // Two players (one guesser): the drawer gets at least as much as the guesser at every speed.
    for (const left of [T, T / 2, 0]) expect(drawerPoints([drawerCredit(left, T)], 1)).toBeGreaterThanOrEqual(drawGuessPoints(left, T, 1, 0));
    // More guessers → more for the drawer.
    const byCount = [1, 2, 3, 4].map((n) => drawerPoints(Array(n).fill(drawerCredit(T / 2, T)), 5));
    expect([...byCount].sort((a, b) => a - b)).toEqual(byCount);
  });
});
