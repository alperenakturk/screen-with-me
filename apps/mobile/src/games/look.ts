import { boards, paper } from '../ui/theme.ts';

/**
 * The look of the boards (docs/internal/design/mobile-app-games.md §6): a tray lifted from the dark, two violets, and two
 * sides that are the two ends of the light. X is cream and solid, O is night with an amber edge: apart in brightness and in
 * shape, not only in colour. theme.test.ts holds the pieces to 3:1 on every square.
 */
export const board = {
  get tray() { return boards.tray; },
  /** The two squares, and the empty hole of Four in a Row. */
  get light() { return boards.light; },
  get dark() { return boards.dark; },
  get hole() { return boards.hole; },
  get line() { return boards.line; },
  x: paper.cream,
  xEdge: '#b9a375',
  /** The outline of a cream piece whose form matters (chess, a crown). */
  xInk: '#5a4310',
  o: '#160f38',
  oEdge: paper.amber,
  /** Where a piece may go, and the last move. */
  mark: paper.gold,
};

/** Drawn on its ground, at least 3:1. */
export const boardPairs: readonly (readonly [keyof typeof board, keyof typeof board])[] = [
  ['x', 'light'], ['x', 'dark'], ['x', 'tray'], ['x', 'hole'], ['oEdge', 'light'], ['oEdge', 'dark'], ['oEdge', 'tray'], ['oEdge', 'hole'], ['oEdge', 'o'],
  ['xInk', 'x'], ['mark', 'light'], ['mark', 'dark'], ['line', 'hole'],
];
