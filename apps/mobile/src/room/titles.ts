import type { ChatLine } from '../core/room-store.ts';

export type Said = Extract<ChatLine, { kind: 'said' }>;
type Opened = Extract<ChatLine, { kind: 'opened' }>;

/** No phone shows more lines than this under the large one. */
const MOST = 12;

/** The chat as subtitles: the newest thing somebody said is the large line, or the title of a video that began after it; the rest follows, the newest first. */
export function lastWords(lines: readonly ChatLine[]): { now: Said | Opened | null; before: ChatLine[] } {
  let now: Said | Opened | null = null;
  const before: ChatLine[] = [];
  for (let i = lines.length - 1; i >= 0 && before.length < MOST; i--) {
    const line = lines[i]!;
    if (line.kind === 'said') {
      if (line.deleted) continue;
      if (now) before.push(line);
      else now = line;
    } else if (now === null && line.kind === 'opened' && line.title !== null) now = line;
    else if (i === lines.length - 1 || lines[i + 1]!.kind === 'said') before.push(line);
  }
  return { now, before };
}

/** Letters of the large line by its length: up to so many signs, how high they are, the space from line to line. */
const SIZES = [[46, 23, 28], [110, 20, 25], [Infinity, 17, 23]] as const;
/** The list's letters: nothing is smaller than those. */
const TEXT = 17;
/** Large letters grow with the phone's text size only so far, or a word would fill a line. */
const GROW = 1.5;
const NAME = { line: 27, max: 1.6 };
/** The button to all messages, under the lines. */
const BAR = 48;

export interface Large {
  size: number;
  line: number;
  /** How far the phone's text size enlarges it. */
  max: number;
  lines: number;
  /** Heights of the name over it and of the button under everything (0: there is none). */
  name: number;
  bar: number;
}

function placed(size: number, line: number, height: number, scale: number, bar: number): Large {
  const max = Math.max(GROW, (TEXT * scale) / size);
  const name = NAME.line * Math.min(scale, NAME.max);
  return { size, line, max, name, bar, lines: Math.floor((height - bar - name) / (line * Math.min(scale, max))) };
}

/** So wide is a letter, in shares of its height; rather too wide, so no words are cut off that were thought to fit. */
const LETTER = 0.6;

/**
 * How the newest words are drawn in this place. The button under them, if it is `wanted`, goes before it cuts something off: a tap on the words does the same.
 * Where they are too long either way it stays, and says where the rest is.
 */
export function wordsAt(text: string, { w, h }: { w: number; h: number }, scale: number, wanted = true): Large {
  const [, size, line] = SIZES.find(([signs]) => text.length <= signs)!;
  const [beside, bare] = [placed(size, line, h, scale, BAR), placed(size, line, h, scale, 0)];
  const need = Math.ceil((text.length * size * Math.min(scale, bare.max) * LETTER) / w);
  const large = wanted && (beside.lines >= need || (bare.lines < need && beside.lines >= 2)) ? beside : bare;
  return { ...large, lines: Math.max(1, large.lines) };
}

/** So high a picture may stand under the name (and one line of its words) in a place this high; 0: it is too low, so it is only told. */
export function pictureHigh(height: number, worded: boolean, scale: number): number {
  const left = height - NAME.line * Math.min(scale, NAME.max) - (worded ? 2 * SIZES[1][2] * Math.min(scale, GROW) : 0);
  return left < 96 ? 0 : Math.min(180, Math.floor(left));
}

/** The name and two lines of any words fit; in a lower place the chat stays a list. */
export const titlesFit = (height: number, scale: number): boolean => SIZES.every(([, size, line]) => placed(size, line, height, scale, 0).lines >= 2);
