import { THEME_IDS } from '@swm/shared/themes';

/**
 * The looks of the app: its own (`own`, the pictures of docs/internal/design/mobile-app.md §9) and the website's ten
 * (`apps/web/src/styles.css`, `[data-theme]`), drawn in the app's own way. A dark look is the app's own turned to another
 * colour, as bright as before, with a light of its own; Balcony, the light one, has every colour written down.
 * `theme.ts` puts one on. theme.test.ts holds each to 4.5:1.
 */
export const LOOKS = ['own', ...THEME_IDS] as const;
export type Look = (typeof LOOKS)[number];

export const own = {
  /** The ground runs from `top` (upper left) to `night`. */
  top: '#22174f',
  night: '#08061a',
  /** In a room it runs from `dim` through `glow`, just below the video, to `night`. */
  dim: '#0b0820',
  glow: '#1b1242',
  /** Fields, sheets, quiet buttons. */
  raise: '#2a1f59',
  line: '#7467a8',
  /** Text on the ground. */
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
  /** The main button and what is chosen, and its second colour. */
  gold: '#ffc65a',
  amber: '#ff9b45',
  /** Text on both. */
  ink: '#140d33',
  /** Around a Short that fills the window. */
  black: '#000000',
  /** The triangle of the logo on the ground. */
  white: '#ffffff',
};
export type Colors = { [K in keyof typeof own]: string };

/** The light, from its source to its edge. */
export interface Beam { core: string; warm: string; edge: string }

export const ownBoard = {
  tray: '#3b2d7a',
  /** The two squares, and the empty hole of Four in a Row. */
  light: '#5a4aa3',
  dark: '#33276a',
  hole: '#120c2e',
  line: '#8d7fd0',
};

/** The hall of the first page: the film on its screen, the curtains, the seats in its light (the picked drawing of 1 Jan 2027). */
export const ownStage = {
  /** The evening sky from above to the sun, the words on it, the hills from far to near, the night train. */
  high: '#3a2a78', middle: '#a5497a', low: '#ff8f5a', sun: '#ffd28a',
  words: '#fff3d6',
  far: '#8c3f6d', hill: '#4d2560', field: '#27143f',
  train: '#170c2c', lamp: '#ffd98f',
  /** One fold of the curtain: where it begins, its body, its edge in the light, its shadow. */
  fold: '#2a0f33', cloth: '#5b1f45', bright: '#a8464f', shadow: '#3a1438',
  /** Seats: the row before the screen, the front row, mine in it, the backs nearest to us and their seam. */
  back: '#3b1c4c', front: '#4a2159', mine: '#6a2f5c', near: '#38194a', seam: '#7a3a66',
  /** What falls from the screen into the hall, and on the edge of a seat. */
  glow: '#ff9a5c', rim: '#ffc98a', rimLow: '#ff8f5a',
  /** The small screens of the other rooms: with somebody there, and empty. */
  on: '#ff9a5c', onLow: '#8c3f6d', off: '#3b2f74', offLow: '#241a52',
};
export type Stage = typeof ownStage;

export const ownNames: readonly string[] = ['#ff9478', '#6fdc94', '#62d8f2', '#c58bff', '#d0ea6a', '#ffb3e6', '#7fa9ff', '#ff7fa8'];

export interface Dress {
  color: Colors;
  beam: Beam;
  board: typeof ownBoard;
  stage: Stage;
  names: readonly string[];
  /** How strong the lights of the house and of the party get, of what they are in the app's own look. */
  lights: number;
  /** Dark words on a light ground: the phone's own bar and questions follow. */
  light: boolean;
}

const linear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gamma = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

/** The same brightness in another colour (OKLCh): `hue` in degrees, `much` of the old strength. */
export function turned(hex: string, hue: number, much: number): string {
  const [r, g, b] = [1, 3, 5].map((i) => linear(parseInt(hex.slice(i, i + 2), 16) / 255)) as [number, number, number];
  const [l, m, s] = [0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b, 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b, 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b].map(Math.cbrt) as [number, number, number];
  const bright = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const strong = Math.hypot(1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s) * much;
  const [a, q] = [strong * Math.cos((hue * Math.PI) / 180), strong * Math.sin((hue * Math.PI) / 180)];
  const [x, y, z] = [bright + 0.3963377774 * a + 0.2158037573 * q, bright - 0.1055613458 * a - 0.0638541728 * q, bright - 0.0894841775 * a - 1.291485548 * q].map((v) => v ** 3) as [number, number, number];
  return `#${[4.0767416621 * x - 3.3077115913 * y + 0.2309699292 * z, -1.2684380046 * x + 2.6097574011 * y - 0.3413193965 * z, -0.0041960863 * x - 0.7034186147 * y + 1.707614701 * z]
    .map((c) => Math.round(Math.min(1, Math.max(0, gamma(Math.max(0, c)))) * 255).toString(16).padStart(2, '0')).join('')}`;
}

/** Two colours mixed; `share` of the second. */
const mixed = (a: string, b: string, share: number) => `#${[1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - share) + parseInt(b.slice(i, i + 2), 16) * share).toString(16).padStart(2, '0')).join('')}`;

/** What a dark look changes: the colour of the hall, of its seats and of a seat in the light, the words and the light. */
interface Turn { /** Whose name would look like the main button gets the app's own gold, which is free here. */ name?: string; lights?: number; hall: [hue: number, much: number]; seats?: [hue: number, much: number]; lit?: [hue: number, much: number]; cream: string; gold: string; amber: string }

function dress({ hall, seats = hall, lit, cream, gold, amber, name, lights = 1 }: Turn): Dress {
  const into = (names: readonly (keyof Colors)[], [hue, much]: [number, number]) => Object.fromEntries(names.map((name) => [name, turned(own[name], hue, much)]));
  const onStage = (names: readonly (keyof Stage)[], [hue, much]: [number, number]) => Object.fromEntries(names.map((name) => [name, turned(ownStage[name], hue, much)]));
  const high = turned(ownStage.high, ...hall);
  return {
    color: {
      ...own,
      ...into(['top', 'night', 'dim', 'glow', 'raise', 'line', 'soft', 'face', 'ink'], hall),
      ...into(['seat', 'seatLow', 'seam'], seats),
      ...(lit ? into(['warm', 'warmLow'], lit) : {}),
      cream, gold, amber,
    },
    beam: { core: cream, warm: gold, edge: amber },
    board: Object.fromEntries(Object.entries(ownBoard).map(([name, hex]) => [name, turned(hex, ...hall)])) as unknown as typeof ownBoard,
    stage: {
      ...ownStage,
      ...onStage(['field', 'train', 'hill', 'off', 'offLow'], hall),
      ...onStage(['fold', 'cloth', 'bright', 'shadow', 'back', 'front', 'near', 'seam'], seats),
      ...(lit ? onStage(['mine'], lit) : {}),
      // The evening has the look's own light: from its night through its second colour to its first.
      high, middle: mixed(high, amber, 0.4), low: amber, sun: mixed(gold, cream, 0.5), far: mixed(turned(ownStage.hill, ...hall), amber, 0.4),
      words: cream, lamp: mixed(gold, cream, 0.5), glow: amber, rim: mixed(gold, cream, 0.3), rimLow: amber, on: mixed(gold, amber, 0.5), onLow: mixed(high, amber, 0.5),
    },
    names: ownNames.map((one) => (one === name ? own.gold : one)),
    lights,
    light: false,
  };
}

export const looks: Readonly<Record<Look, Dress>> = {
  own: { color: own, beam: { core: own.cream, warm: own.gold, edge: own.amber }, board: ownBoard, stage: ownStage, names: ownNames, lights: 1, light: false },
  /** Night: a blue hour, violet light. */
  gece: dress({ hall: [277, 0.86], lit: [300, 1.1], cream: '#eceefa', gold: '#c1a2ff', amber: '#8f8bff', name: '#c58bff', lights: 0.65 }),
  /** Balcony: the matinee, with the daylight in. */
  matinee: {
    color: {
      ...own,
      top: '#f6f2ea', night: '#e2dcd0', dim: '#e7e2d8', glow: '#f3efe6', raise: '#fbf9f5', line: '#857d8c',
      cream: '#1c1a24', soft: '#4b4653', face: '#cbc3ea',
      seat: '#e9bfb6', seatLow: '#e0aea5', seam: '#c28a80', warm: '#f7d793', warmLow: '#efc470',
      gold: '#4a3fb0', amber: '#6d3aa6', ink: '#ffffff',
    },
    beam: { core: '#fff3d6', warm: '#ffc65a', edge: '#ff9b45' },
    board: ownBoard,
    stage: {
      high: '#8fb6e0', middle: '#bcd3ea', low: '#f6dfb9', sun: '#fff3d6', words: '#1c1a24',
      far: '#a9bda6', hill: '#7f9f86', field: '#5d7f6a', train: '#4b3f63', lamp: '#fff0c4',
      fold: '#c98f84', cloth: '#dba297', bright: '#f3c9bd', shadow: '#cf978b',
      back: '#dfada3', front: '#e6b9af', mine: '#f7d793', near: '#dba79c', seam: '#c28a80',
      glow: '#ffd98a', rim: '#fff8e8', rimLow: '#ffe2a8',
      on: '#ffc65a', onLow: '#f0905a', off: '#bdb4d3', offLow: '#9c90b8',
    },
    names: ['#a63a00', '#17640e', '#00665f', '#7c1fd8', '#5c5200', '#a5107d', '#1a5494', '#a3123f'],
    lights: 0.5,
    light: true,
  },
  /** Ocean: deep water, the light falls in from above. */
  okyanus: dress({ hall: [238, 0.72], lit: [190, 0.8], cream: '#e6f4fb', gold: '#43cdec', amber: '#3fa7f0', name: '#62d8f2', lights: 0.9 }),
  /** Sunset: from plum to coral. */
  gunbatimi: dress({ hall: [350, 0.6], seats: [15, 0.8], lit: [45, 0.9], cream: '#ffeee6', gold: '#ff9b70', amber: '#ff6f7d', name: '#ff9478', lights: 0.78 }),
  /** Neon: magenta light, cyan at its edge. */
  neon: dress({ hall: [296, 1.12], lit: [335, 1.3], cream: '#f8f0ff', gold: '#ff7ae4', amber: '#2fd6ee', name: '#ffb3e6', lights: 0.65 }),
  /** Moonlit Nights: a blue night over the water, from the lantern to the moon. */
  lokum: dress({ hall: [268, 0.8], lit: [30, 0.7], cream: '#f6eedf', gold: '#f0bd66', amber: '#9db4ec' }),
  /** Arabian Nights: golden sand, the dunes behind it turn purple. */
  binbirgece: dress({ hall: [308, 0.72], seats: [22, 0.95], lit: [60, 0.7], cream: '#f8efdc', gold: '#eecb88', amber: '#c987b8' }),
  /** Picture Palace: nearly black, red velvet, brass. */
  sinema: dress({ hall: [272, 0.34], seats: [20, 1], lit: [40, 1], cream: '#f6efdd', gold: '#efc25a', amber: '#d98f3d' }),
  /** Drive-In: coral lamps in a violet evening. */
  acikhava: dress({ hall: [291, 0.96], seats: [320, 0.8], lit: [20, 0.9], cream: '#f4eeff', gold: '#ff9d82', amber: '#a58bff', name: '#ff9478', lights: 0.85 }),
  /** Night Express: steel blue, green leather, the signal is green. */
  tren: dress({ hall: [262, 0.5], seats: [172, 0.55], lit: [85, 0.6], cream: '#eef1f8', gold: '#7cdcb1', amber: '#e3b55c', name: '#6fdc94' }),
};

/** The letters, as on the website (`apps/web/src/fonts.ts` there). The names are the fonts' own (PostScript) names and the names of the files: Android and iPhone both find them. */
export const letters = {
  own: { title: 'BricolageGrotesque-ExtraBold', text: 'Figtree-Regular', strong: 'Figtree-SemiBold', bold: 'Figtree-Bold' },
  poster: { title: 'Fraunces-ExtraBold', text: 'Manrope-Regular', strong: 'Manrope-SemiBold', bold: 'Manrope-Bold' },
  polished: { title: 'BricolageGrotesque-ExtraBold', text: 'PlusJakartaSans-Regular', strong: 'PlusJakartaSans-SemiBold', bold: 'PlusJakartaSans-Bold' },
  readable: { title: 'AtkinsonHyperlegibleNext-ExtraBold', text: 'AtkinsonHyperlegibleNext-Regular', strong: 'AtkinsonHyperlegibleNext-SemiBold', bold: 'AtkinsonHyperlegibleNext-Bold' },
  rounded: { title: 'Nunito-ExtraBold', text: 'Nunito-Regular', strong: 'Nunito-SemiBold', bold: 'Nunito-Bold' },
  easy: { title: 'Lexend-ExtraBold', text: 'Lexend-Regular', strong: 'Lexend-SemiBold', bold: 'Lexend-Bold' },
  /** The phone's own, which its settings may have changed. */
  device: { title: 'sans-serif-black', text: 'sans-serif', strong: 'sans-serif-medium', bold: 'sans-serif-medium' },
} as const;
export type Letters = keyof typeof letters;
/** How much wider their titles run than our own font's (`fit.ts` has its letters one by one; fit.test.ts measures the files). */
export const wider: Record<Letters, number> = { own: 1, poster: 1.16, polished: 1, readable: 1.08, rounded: 1.03, easy: 1.2, device: 1.12 };
export const LETTERS = Object.keys(letters) as readonly Letters[];
