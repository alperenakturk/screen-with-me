/**
 * The look of the app (docs/internal/design/mobile-app.md §9, the pictures' source `mobile-app/screens.html`): a dark
 * cinema with one warm light. No screen writes a colour, a font or a size of its own.
 */
export const color = {
  /** The ground runs from `top` (upper left) to `night`. */
  top: '#22174f',
  night: '#08061a',
  /** In a room it runs from `dim` through `glow`, just below the video, to `night`. */
  dim: '#0b0820',
  glow: '#1b1242',
  /** Fields, sheets, quiet buttons. */
  raise: '#2a1f59',
  line: '#7467a8',
  /** Text on the dark ground. */
  cream: '#fff3d6',
  soft: '#c3b9e4',
  /** The light, from its source to its edge: cream, gold, amber. */
  gold: '#ffc65a',
  amber: '#ff9b45',
  /** Text on the light. */
  ink: '#140d33',
  /** The dotted line of the ticket. */
  perforation: '#8a4a12',
  /** The triangle of the logo. */
  white: '#ffffff',
} as const;

/** The names are the fonts' own (PostScript) names and the names of the files: Android and iPhone both find them. */
export const font = {
  title: 'BricolageGrotesque-ExtraBold',
  text: 'Figtree-Regular',
  strong: 'Figtree-SemiBold',
  bold: 'Figtree-Bold',
} as const;

export const size = { title: 29, name: 23, text: 17, small: 15, smallest: 14 } as const;

/** Text on its ground as the pictures use it; theme.test.ts holds each pair to 4.5:1. */
export const pairs: readonly (readonly [keyof typeof color, keyof typeof color])[] = [
  ['cream', 'top'], ['cream', 'night'], ['cream', 'raise'],
  ['soft', 'top'], ['soft', 'night'], ['soft', 'raise'],
  ['gold', 'top'], ['gold', 'night'], ['gold', 'raise'],
  ['ink', 'cream'], ['ink', 'gold'], ['ink', 'amber'],
];
