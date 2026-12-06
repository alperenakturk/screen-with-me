/**
 * Card MUS5: a screenshot of a playlist becomes song lines. The screenshot reader (apps/web/src/ui/shot-read.ts) gives
 * the text pieces it found with their boxes; this turns them into "Artist – Title" lines, one per song, without any
 * knowledge of a particular app:
 *   1. each piece is cleaned (track numbers, times, the explicit "E" box, "Song •" / "Şarkı •" labels, dots, icons);
 *   2. the song column is the left edge most pieces share (the header, the album and date columns start elsewhere);
 *   3. a line with a smaller line right under it is a song title over its artist; the pair becomes "Artist – Title".
 * The person checks and fixes the lines before anything is added, so a mistake here costs one edit, never a wrong song.
 */

export interface ShotPiece {
  text: string;
  /** 0–100, the reader's confidence. */
  conf: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/** At most this many songs from one picture (the paste box's own cap is the song list's). */
export const SHOT_LINES_MAX = 50;

/** Words a music app shows in a song's second line before the artist ("Song • Artist • 3:21"). */
const KIND_WORDS = /^(song|video|single|ep|album|episode|podcast|şarkı|sarki|albüm|bölüm|tekli)$/i;
const TIME = /^\d{1,2}:\d{2}(:\d{2})?$/;
const LETTER = /\p{L}/gu;

/** One piece's text without what is never part of a song's name. */
export function cleanPiece(raw: string): string {
  let text = raw
    // A capital I between words is often read as a bar ("Letters | Never Sent").
    .replace(/(?<=\p{L} )[|¦](?= \p{L})/gu, 'I')
    // Dots between parts ("Song • Artist") are often read as "*", "+" or "°".
    .replace(/ [*+°] /g, ' • ')
    .replace(/[|¦‖[\]{}<>«»©®™♥♡★☆✓✔⋯…⋮•·]+/g, (m) => (/[•·]/.test(m) ? ' • ' : ' '))
    .replace(/\s+/g, ' ')
    .trim();
  // A time at the end ("… 3:21") and a track number at the start ("1 ", "01.", "1)").
  // (a dot before the time may be read as a stray letter: "Alex Rivers e 3:21").
  text = text.replace(/(\s+(•|\S))?\s*\d{1,2}:\d{2}(:\d{2})?\s*$/u, '').replace(/^\d{1,3}\s*[.)]?\s+(?=\S)/, '');
  // The explicit-content box read as a lone "E" (or "[E]", "El", "B" on a grey box) before the artist.
  text = text.replace(/^(E|El|EI|B)\s+(?=\p{Lu})/u, '');
  // A kind word before a dot read as a letter ("Song e Artist").
  text = text.replace(/^(\p{L}+)\s+\S\s+(?=\p{L})/u, (m, word: string) => (KIND_WORDS.test(word) ? '' : m));
  // "Song • Artist • Album": drop the kind word and times; keep the rest joined with the dot.
  const parts = text.split(/\s*•\s*/).map((p) => p.trim()).filter((p) => p && !KIND_WORDS.test(p) && !TIME.test(p));
  text = parts.join(' • ');
  // Stray marks the reader makes of icons at either end ("~ Title", "Title @").
  text = text.replace(/^[^\p{L}\p{N}"'(¿¡]+/u, '').replace(/[^\p{L}\p{N}"')!?.]+$/u, '').trim();
  // A lone full stop at the end is a speck far more often than part of a song's name.
  text = text.replace(/(?<=\p{L}{3})\.$/u, '');
  return text;
}

const letters = (text: string) => text.match(LETTER)?.length ?? 0;
const height = (p: ShotPiece) => p.y1 - p.y0;

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

/**
 * The value between the short and the long steps, or 0 when the steps are all about one size. The two groups are the
 * split with the least spread inside each group (Otsu's method in one dimension); their averages must differ by a
 * third or more.
 */
export function twoSizes(steps: number[]): number {
  const sorted = [...steps].sort((a, b) => a - b);
  const mean = (list: number[]) => list.reduce((sum, v) => sum + v, 0) / list.length;
  const spread = (list: number[]) => {
    const m = mean(list);
    return list.reduce((sum, v) => sum + (v - m) ** 2, 0);
  };
  let best = { cost: Infinity, at: 0 };
  for (let i = 1; i < sorted.length; i++) {
    const cost = spread(sorted.slice(0, i)) + spread(sorted.slice(i));
    if (cost < best.cost) best = { cost, at: i };
  }
  if (!best.at) return 0;
  const short = mean(sorted.slice(0, best.at));
  const long = mean(sorted.slice(best.at));
  return long > short * 1.35 ? (sorted[best.at - 1]! + sorted[best.at]!) / 2 : 0;
}

/** The song lines in a screenshot's text pieces, top to bottom. */
export function songLines(input: ShotPiece[]): string[] {
  const pieces = input
    .map((p) => ({ ...p, text: cleanPiece(p.text) }))
    .filter((p) => p.conf >= 40 && letters(p.text) >= 2 && height(p) > 0);
  if (!pieces.length) return [];
  const lineHeight = median(pieces.map(height));

  // 2. The song column: the left edge shared by the most pieces (within about a line's height).
  const tolerance = lineHeight * 1.6;
  let column = pieces;
  for (const p of pieces) {
    const near = pieces.filter((q) => Math.abs(q.x0 - p.x0) <= tolerance);
    if (near.length > column.length || column === pieces) column = near;
  }
  // A list too short to have a column (one or two lines) keeps everything.
  if (column.length < 2) column = pieces;
  column = [...column].sort((a, b) => a.y0 - b.y0);

  // 3. Title over artist. The steps from one line's top to the next come in two sizes in a two-line list: short
  // (title → its artist) and long (artist → the next song's title). Boxes' heights are too uneven to compare (accents,
  // "&"), the steps are not. One size only: a one-line list, no pairs.
  const steps = column.slice(1).map((p, i) => p.y0 - column[i]!.y0);
  const sorted = [...steps].sort((a, b) => a - b);
  const split = twoSizes(steps.filter((step) => step > 0));
  const out: string[] = [];
  for (let i = 0; i < column.length; i++) {
    const title = column[i]!;
    const under = column[i + 1];
    if (under && split && steps[i]! < split && !/\s[-–—]\s/.test(title.text)) {
      // "Artist • Album" in the second line: the artist is the first part.
      const artist = under.text.split(' • ')[0]!;
      out.push(`${artist} – ${title.text.replace(/ • /g, ' ')}`);
      i++;
    } else {
      out.push(title.text.replace(/ • /g, ' – '));
    }
  }
  const seen = new Set<string>();
  return out.filter((line) => {
    const key = line.toLocaleLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).slice(0, SHOT_LINES_MAX);
}
