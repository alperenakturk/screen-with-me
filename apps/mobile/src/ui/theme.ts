import type { ImageStyle, TextStyle, ViewStyle } from 'react-native';
import { letters as families, looks, own, ownBoard, ownNames, ownStage, type Beam, type Colors, type Letters, type Look, type Stage } from './looks.ts';

/**
 * What the app wears now (`looks.ts`): a dark cinema with one warm light, or another look. No screen writes a colour, a
 * font or a size of its own. `wear` changes all of this in its place, so a colour is read while drawing, never kept:
 * styles are made with `sheet`, and every screen listens with `useWorn` (`use-worn.ts`; worn.test.ts looks after it).
 */
export const color: Colors = { ...own };
/** The light on the ground: of the first page, of the torch. Words on it are `paper.ink`. */
export const beam: Beam = { ...looks.own.beam };
/** The colours of people's names, in the order the room gives them out (`tint.ts`). None like the main button. */
export const names: string[] = [...ownNames];
/** The ground of the games' boards; their pieces are in `games/look.ts`. */
export const boards = { ...ownBoard };
/** The hall of the first page (`hall.tsx`). */
export const stage: Stage = { ...ownStage };
export const font: Record<'title' | 'text' | 'strong' | 'bold', string> = { ...families.own };

/** A ticket is the same in every look, like the mascot. */
export const paper = { cream: own.cream, gold: own.gold, amber: own.amber, ink: own.ink, /** The dotted line. */ perforation: '#8a4a12' } as const;
/** What always lies on black: a friend's shown screen, the evening's recap. */
export const film: Readonly<Colors> = own;
/** The letters of what is a picture of ours: the group photo, a ticket for friends. */
export const drawn = families.own;

/** How strongly a face and a name are drawn while somebody else is in the light, or while their person is away. */
export const dim = 0.8;

/** The light on a face, from its middle (0) to its edge (1): colour and strength (`torch-shape.ts`). */
const torchOf = ({ core, warm, edge }: Beam, strong = 1): [number, string, number][] => [[0, core, 1], [0.4, core === own.cream ? '#ffdc92' : warm, 0.95], [0.56, warm, 0.66 * strong], [0.78, edge, 0.24 * strong], [1, edge, 0]];
export const torch: [number, string, number][] = torchOf(beam);

/** The lights of the house, on while the film stands still: a warm lamp on each wall, and how strong it gets (theme.test.ts). */
const HOUSE = 0.22;
export const house = { lamp: '#ff8a45', light: HOUSE };

/**
 * The party lights: four gels before a warm lamp and the flecks of a mirror ball, after the website's (`ui/party.css`
 * there), clearer because the ground here is bluer. `light` and `fleck`: how strong they get at most (gold is bright by
 * itself); theme.test.ts holds the room's words on them to 4.5:1.
 */
const PARTY = { gold: 0.25, rose: 0.34, teal: 0.3, plum: 0.42 };
export const party = {
  gold: '#ff8a2b',
  rose: '#f0407f',
  teal: '#0aa89e',
  plum: '#a03ce0',
  lamp: '#ffdc98',
  amber: '#ffb648',
  blush: '#ff8f8a',
  light: { ...PARTY },
  fleck: 0.1,
};

/** The settings look like the phone's own, light and dark (`phone-12`). The same in every look: they are the phone's. `press`: what can be tapped inside a text. */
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

export const size = { title: 29, name: 23, text: 17, small: 15, smallest: 14 } as const;

/** Text on its ground as the pictures use it; theme.test.ts holds each pair to 4.5:1. */
export const pairs: readonly (readonly [keyof typeof color, keyof typeof color])[] = [
  ['cream', 'top'], ['cream', 'night'], ['cream', 'raise'],
  ['soft', 'top'], ['soft', 'night'], ['soft', 'raise'],
  ['gold', 'top'], ['gold', 'night'], ['gold', 'raise'],
  ['cream', 'face'], ['cream', 'seat'], ['cream', 'seatLow'], ['cream', 'warm'], ['cream', 'warmLow'], ['soft', 'seatLow'],
  ['ink', 'cream'], ['ink', 'gold'], ['ink', 'amber'],
];
export const beamPairs: readonly (keyof Beam)[] = ['core', 'warm', 'edge'];
export const paperPairs = ['cream', 'gold', 'amber'] as const;

type Styles = Record<string, ViewStyle | TextStyle | ImageStyle>;
const sheets: (() => void)[] = [];
/** Styles with colours or fonts in them: made again when the look changes. */
export function sheet<T extends Styles>(make: () => T): T {
  const styles = make();
  sheets.push(() => { Object.assign(styles, make()); });
  return styles;
}

let now: { look: Look; letters: Letters } = { look: 'own', letters: 'own' };
const listeners = new Set<() => void>();
export const worn = { /** The same object until something changes. */ now: () => now, /** Dark words on a light ground. */ light: () => looks[now.look].light };
export function onWear(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
/** Puts a look and its letters on, everywhere at once. */
export function wear(look: Look, letters: Letters): void {
  if (now.look === look && now.letters === letters) return;
  now = { look, letters };
  const next = looks[look];
  Object.assign(color, next.color);
  Object.assign(beam, next.beam);
  Object.assign(boards, next.board);
  Object.assign(stage, next.stage);
  Object.assign(font, families[letters]);
  names.splice(0, names.length, ...next.names);
  torch.splice(0, torch.length, ...torchOf(next.beam, /* By day a lamp reaches less far. */ next.light ? 0.4 : 1));
  house.light = HOUSE * next.lights;
  for (const gel of ['gold', 'rose', 'teal', 'plum'] as const) party.light[gel] = PARTY[gel] * next.lights;
  for (const again of sheets) again();
  for (const listener of listeners) listener();
}
