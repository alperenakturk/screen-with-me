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
  /** Behind the first letter of somebody without a picture. */
  face: '#5a4d90',
  /** The cinema seats under the video: their back at the upper edge, their lower part, the seam between; `warm` is a seat in the light. */
  seat: '#40317f',
  seatLow: '#2d2160',
  seam: '#5a4a9c',
  warm: '#5c2a68',
  warmLow: '#3f1c55',
  /** The light, from its source to its edge: cream, gold, amber. */
  gold: '#ffc65a',
  amber: '#ff9b45',
  /** Text on the light. */
  ink: '#140d33',
  /** The dotted line of the ticket. */
  perforation: '#8a4a12',
  /** Around a Short that fills the window. */
  black: '#000000',
  /** The triangle of the logo. */
  white: '#ffffff',
} as const;

/** The colours of people's names, in the order the room gives them out (`tint.ts`). No gold: that is the light and the main button. */
export const names: readonly string[] = ['#ff9478', '#6fdc94', '#62d8f2', '#c58bff', '#d0ea6a', '#ffb3e6', '#7fa9ff', '#ff7fa8'];

/** How strongly a face and a name are drawn while somebody else is in the light, or while their person is away. */
export const dim = 0.8;

/** The light on a face, from its middle (0) to its edge (1): colour and strength (`torch-shape.ts`). */
export const torch: readonly (readonly [number, string, number])[] = [[0, color.cream, 1], [0.4, '#ffdc92', 0.95], [0.56, color.gold, 0.66], [0.78, color.amber, 0.24], [1, color.amber, 0]];

/** The lights of the house, on while the film stands still: a warm lamp on each wall, and how strong it gets (theme.test.ts). */
export const house = { lamp: '#ff8a45', light: 0.22 } as const;

/**
 * The party lights: four gels before a warm lamp and the flecks of a mirror ball, after the website's (`ui/party.css`
 * there), clearer because the ground here is bluer. `light` and `fleck`: how strong they get at most (gold is bright by
 * itself); theme.test.ts holds the room's words on them to 4.5:1.
 */
export const party = {
  gold: '#ff8a2b',
  rose: '#f0407f',
  teal: '#0aa89e',
  plum: '#a03ce0',
  lamp: '#ffdc98',
  amber: '#ffb648',
  blush: '#ff8f8a',
  light: { gold: 0.25, rose: 0.34, teal: 0.3, plum: 0.42 },
  fleck: 0.1,
} as const;

/** The settings look like the phone's own, light and dark (`phone-12`). `press`: what can be tapped inside a text. */
export interface PlainColors { ground: string; card: string; line: string; text: string; soft: string; press: string; danger: string }
export const plain: Readonly<Record<'ios' | 'android', Readonly<Record<'light' | 'dark', PlainColors>>>> = {
  ios: {
    dark: { ground: '#000000', card: '#1c1c1e', line: '#38383a', text: '#ffffff', soft: '#98989f', press: '#ffc65a', danger: '#ff6961' },
    light: { ground: '#f2f2f7', card: '#ffffff', line: '#e2e2e6', text: '#000000', soft: '#6c6c70', press: '#8f5400', danger: '#c4271b' },
  },
  android: {
    dark: { ground: '#141218', card: '#211f26', line: '#938f99', text: '#e6e0e9', soft: '#cac4d0', press: '#ffc65a', danger: '#ffb4ab' },
    light: { ground: '#f3edf7', card: '#ffffff', line: '#79747e', text: '#1d1b20', soft: '#49454f', press: '#7d5200', danger: '#b3261e' },
  },
};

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
  ['cream', 'face'], ['cream', 'seat'], ['cream', 'seatLow'], ['cream', 'warm'], ['cream', 'warmLow'], ['soft', 'seatLow'],
  ['ink', 'cream'], ['ink', 'gold'], ['ink', 'amber'],
];
