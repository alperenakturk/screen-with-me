import { cleanText, type QueueItem } from '@swm/shared/protocol';
import { SONG_LIST_MAX, SONG_TEXT_MAX, songKey, type SongLine } from '@swm/shared/song-list';

/** A song of a list before it goes into the queue: seen, chosen, and put right where it was read wrongly. */
export interface SongRow extends SongLine { key: number; on: boolean }

/** Further songs come below; the same one only once. */
export function intoRows(rows: readonly SongRow[], songs: readonly SongLine[]): SongRow[] {
  const known = new Set(rows.map((row) => songKey(row.q)));
  let key = Math.max(0, ...rows.map((row) => row.key));
  const fresh = songs.filter(({ q }) => { const name = songKey(q); return !known.has(name) && known.add(name); });
  return [...rows, ...fresh.map((song) => ({ key: ++key, ...song, on: true }))].slice(0, SONG_LIST_MAX);
}

export const flipped = (rows: readonly SongRow[], key: number): SongRow[] => rows.map((row) => (row.key === key ? { ...row, on: !row.on } : row));

export function corrected(rows: readonly SongRow[], key: number, text: string): readonly SongRow[] {
  const q = cleanText(text, SONG_TEXT_MAX);
  if (q === '') return rows.filter((row) => row.key !== key);
  return rows.some((row) => row.key === key && row.q === q) ? rows : rows.map((row) => (row.key === key ? { ...row, q, on: true } : row));
}

export const chosen = (rows: readonly SongRow[]): SongLine[] => rows.filter((row) => row.on).map(({ q, len }) => (len === undefined ? { q } : { q, len }));

/** What a row of the queue is called; a song still to find has the words of its list. `null`: nobody knows. */
export const titleOf = (item: QueueItem): string | null => (item.media.kind === 'song' ? item.song?.q ?? null : item.title);

/** Where a song of a list stands. `null`: it is not one. */
export function songState({ media, song }: QueueItem): 'next' | 'finding' | 'found' | NonNullable<NonNullable<QueueItem['song']>['miss']> | null {
  if (!song) return null;
  if (media.kind !== 'song') return 'found';
  return song.finding ? 'finding' : song.miss ?? 'next';
}

/** What can be asked of the room about it: to look for it again, or for another video of it. */
export function mayAsk(item: QueueItem): 'find' | 'other' | null {
  const state = songState(item);
  return state === null || state === 'next' || state === 'finding' || state === 'off' ? null : state === 'found' ? 'other' : 'find';
}
