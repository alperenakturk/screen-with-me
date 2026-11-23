// Points for the timed guessing games (Quiz, Draw & Guess). Pure functions, so the formulas are tested and the same
// numbers can be explained in the UI. Owner's rules (Oct 2026): the first right answer is worth clearly more, the
// last one and answers after many wrong tries are worth less, and the drawer earns for every
// guesser (DG3: drawing well must pay; one good drawing round is worth more than one good guess).

/** Share of the time left, 0–1. */
const share = (leftMs: number, totalMs: number): number => (totalMs > 0 ? Math.max(0, Math.min(leftMs, totalMs)) / totalMs : 0);

/** Quiz: speed part 50–150, bonus for the first three right answers (50 / 25 / 10) and a streak bonus (+10 for every
 * right answer in a row after the first, at most +30). A wrong or missing answer gets 0. Best case 230. */
export const QUIZ_RANK_BONUS = [50, 25, 10] as const;
export function quizPoints(leftMs: number, totalMs: number, rank: number, streak: number, rankBonus = true): number {
  const speed = 50 + Math.round(100 * share(leftMs, totalMs));
  // QZ3: a ×2 Double pressed before answering gives up the first-answer bonus.
  const bonus = rankBonus ? (QUIZ_RANK_BONUS[rank - 1] ?? 0) : 0;
  return speed + bonus + 10 * Math.min(3, Math.max(0, streak - 1));
}

/** Wrong guesses that cost nothing (typos, a first idea). */
export const DRAW_FREE_TRIES = 2;
export const DRAW_MIN_POINTS = 10;

/**
 * Draw & Guess, a guesser: `200 × time × order × tries`.
 * - time: 0.3 (last second) … 1 (at once)
 * - order: 0.8 for every earlier guesser (1st 1, 2nd 0.8, 3rd 0.64, …): the first is worth clearly more, the last least
 * - tries: −10 % for every wrong guess after the first two free ones, never below half
 * At least 10.
 */
export function drawGuessPoints(leftMs: number, totalMs: number, rank: number, wrong: number): number {
  const time = 0.3 + 0.7 * share(leftMs, totalMs);
  const order = 0.8 ** Math.max(0, rank - 1);
  const tries = Math.max(0.5, 1 - 0.1 * Math.max(0, wrong - DRAW_FREE_TRIES));
  return Math.max(DRAW_MIN_POINTS, Math.round(200 * time * order * tries));
}

/**
 * Draw & Guess, the drawer (DG3, 23 Nov 2026, after skribbl.io's model: the drawer earns for every player who guesses,
 * more for fast guesses, plus a bonus when everyone got it). Each correct guess credits the drawer
 * `60 + 60 × time` (60 at the last second … 120 at once; wrong tries and the guesser's place do not matter); at the end
 * of the round the drawer gets the sum, plus 80 when every possible guesser guessed. Nobody guessed → 0.
 * So the drawer gains with every guesser and, from two guessers on, outscores each of them; one guesser alone (a
 * two-player game) never outscores the drawer either. A good drawing is now the best round a player can have.
 */
export const DRAW_DRAWER_BASE = 60;
export const DRAW_DRAWER_SPEED = 60;
export const DRAW_ALL_BONUS = 80;

/** The drawer's credit for one correct guess, made with `leftMs` of `totalMs` left. */
export function drawerCredit(leftMs: number, totalMs: number): number {
  return Math.round(DRAW_DRAWER_BASE + DRAW_DRAWER_SPEED * share(leftMs, totalMs));
}

/** The drawer's round points: the credits of the guesses, plus the all-guessed bonus. */
export function drawerPoints(credits: readonly number[], possible: number): number {
  if (!credits.length || possible <= 0) return 0;
  const sum = credits.reduce((total, x) => total + x, 0);
  return sum + (credits.length >= possible ? DRAW_ALL_BONUS : 0);
}
