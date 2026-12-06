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
/** Fewer song-like lines than this in a picture: "No song list found in this picture", nothing is added. */
export const SHOT_LINES_MIN = 2;

/** Words a music app shows in a song's second line before the artist ("Song • Artist • 3:21"). */
const KIND_WORDS = new Set(['song', 'video', 'single', 'ep', 'album', 'episode', 'podcast', 'şarkı', 'sarki', 'albüm', 'bölüm', 'tekli']);
const TIME = /^\d{1,2}:\d{2}(:\d{2})?$/;
const LETTER = /\p{L}/gu;
/** Marks the reader makes of icons and badges; "•" and "·" separate parts. Every regex here is one character class or
 * anchored and fixed-length, so none can take more than linear time on any text (CodeQL ReDoS). */
const ICON = /[|¦‖[\]{}<>«»©®™♥♡★☆✓✔⋯…⋮~@#^_=]/u;
const isEdgeJunk = (c: string) => !/[\p{L}\p{N}"'()!?.¿¡&]/u.test(c);

/**
 * Whole pieces that are a music app's own words, never a song (EN + TR): the app's name, its buttons, its headings.
 * Matched on the whole piece, lower case, so a song called "Home" by an artist under it still pairs as a song.
 */
const APP_WORDS = new Set([
  'spotify', 'apple music', 'tidal', 'youtube music', 'deezer', 'music', 'müzik',
  'liked songs', 'beğenilen şarkılar', 'shuffle', 'karıştır', 'play', 'çal', 'oynat', 'pause', 'duraklat', 'download',
  'indir', 'downloaded', 'indirildi', 'playlist', 'çalma listesi', 'albums', 'albümler', 'songs', 'şarkılar',
  'recommended', 'önerilen', 'recommended songs', 'önerilen şarkılar', 'add to playlist', 'çalma listesine ekle',
  'follow', 'takip et', 'following', 'takip ediliyor', 'search', 'ara', 'home', 'ana sayfa', 'your library',
  'kitaplığın', 'library', 'kitaplık', 'premium', 'made for you', 'senin için', 'now playing', 'şimdi çalıyor',
  'see all', 'tümünü gör', 'popular', 'popüler', 'edit', 'düzenle', 'sort', 'sırala', 'title', 'başlık', 'artist',
  'sanatçı', 'date added', 'eklenme tarihi', 'explicit', 'more', 'daha fazla', 'share', 'paylaş', 'up next', 'sıradaki',
  'lyrics', 'şarkı sözleri', 'queue', 'sıra', 'radio', 'radyo', 'new', 'yeni',
]);
/** Words of counts and lengths ("1,234,567 plays", "12 songs, 38 min", "2 hr 5 min"). */
const COUNT_WORDS = new Set(['plays', 'play', 'streams', 'songs', 'song', 'şarkı', 'min', 'mins', 'dk', 'sa', 'hr', 'h', 'saat', 'sec', 'sn', 'followers', 'takipçi', 'dinlenme', 'likes', 'beğeni', 'total', 'toplam', 'saves', 'monthly', 'listeners', 'aylık', 'dinleyici']);
const NUMBER = /^[\d.,:]+[kmb]?$/i;

/** A piece that is the app talking, not a song: its words, a count or a length. */
export function isAppNoise(text: string): boolean {
  const low = text.toLocaleLowerCase('tr').replace(/[.,:;!·•]/g, ' ').replace(/\s+/g, ' ').trim();
  if (APP_WORDS.has(low)) return true;
  const words = low.split(' ');
  return words.some((w) => NUMBER.test(w)) && words.every((w) => NUMBER.test(w) || COUNT_WORDS.has(w));
}

/** One piece's text without what is never part of a song's name. */
export function cleanPiece(raw: string): string {
  const spaced = [...raw].map((c) => (c === '•' || c === '·' ? ' • ' : c === '|' || c === '¦' ? ' | ' : ICON.test(c) ? ' ' : c)).join('');
  let tokens = spaced.split(/\s+/).filter(Boolean);
  // A capital I between words is often read as a bar ("Letters | Never Sent"); a dot between parts as "*", "+", "°".
  const isWord = (t: string | undefined) => !!t && /^\p{L}/u.test(t);
  tokens = tokens.flatMap((t, i) => {
    if (t === '|') return isWord(tokens[i - 1]) && isWord(tokens[i + 1]) ? ['I'] : [];
    if ((t === '*' || t === '+' || t === '°') && i > 0 && i < tokens.length - 1) return ['•'];
    return [t];
  });
  // A time at the end ("… 3:21"); the dot before it may be read as a stray letter ("Alex Rivers e 3:21").
  let timed = false;
  while (tokens.length && TIME.test(tokens[tokens.length - 1]!)) {
    tokens.pop();
    timed = true;
  }
  if (timed && tokens.length > 1 && [...tokens[tokens.length - 1]!].length === 1) tokens.pop();
  // A track number at the start ("1", "01.", "1)").
  if (tokens.length > 1 && /^\d{1,3}[.)]?$/.test(tokens[0]!)) tokens.shift();
  // The explicit-content box read as a lone "E" ("El", "EI", "B" on a grey box) before the artist.
  if (tokens.length > 1 && ['E', 'El', 'EI', 'B'].includes(tokens[0]!) && /^\p{Lu}/u.test(tokens[1]!)) tokens.shift();
  // A kind word before a dot read as a letter ("Song e Artist").
  if (tokens.length > 2 && KIND_WORDS.has(tokens[0]!.toLocaleLowerCase('tr')) && [...tokens[1]!].length === 1) tokens.splice(0, 2);
  // "Song • Artist • Album": drop the kind word and times; keep the rest joined with the dot.
  const parts = tokens
    .join(' ')
    .split('•')
    .map((p) => p.trim())
    .filter((p) => p && !KIND_WORDS.has(p.toLocaleLowerCase('tr')) && !TIME.test(p));
  let text = parts.join(' • ');
  // Stray marks at either end ("~ Title", "Title @").
  let a = 0;
  let b = text.length;
  while (a < b && (isEdgeJunk(text[a]!) || text[a] === ' ')) a++;
  while (b > a && (isEdgeJunk(text[b - 1]!) || text[b - 1] === ' ')) b--;
  text = text.slice(a, b);
  // A lone full stop at the end is a speck far more often than part of a song's name ("Mr." keeps it).
  if (text.endsWith('.') && !text.endsWith('..') && /\p{L}{3}$/u.test(text.slice(-4, -1))) text = text.slice(0, -1);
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
    .filter((p) => p.conf >= 40 && letters(p.text) >= 2 && height(p) > 0 && !isAppNoise(p.text));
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
  const split = twoSizes(steps.filter((step) => step > 0));
  const out: string[] = [];
  for (let i = 0; i < column.length; i++) {
    const title = column[i]!;
    const under = column[i + 1];
    if (under && split && steps[i]! < split && !/ [-–—] /.test(title.text)) {
      // "Artist • Album" in the second line: the artist is the first part.
      const artist = under.text.split(' • ')[0]!;
      out.push(`${artist} – ${title.text.replace(/ • /g, ' ')}`);
      i++;
    } else {
      out.push(title.text.replace(/ • /g, ' – '));
    }
  }
  const seen = new Set<string>();
  const lines = out.filter((line) => {
    const key = line.toLocaleLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  // Fewer than two song-like lines is not a song list (a photo, a random screenshot): nothing.
  return lines.length < SHOT_LINES_MIN ? [] : lines.slice(0, SHOT_LINES_MAX);
}
