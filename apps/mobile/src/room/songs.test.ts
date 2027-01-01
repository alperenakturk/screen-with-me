import type { QueueItem } from '@swm/shared/protocol';
import { expect, it } from 'vitest';
import { chosen, corrected, flipped, intoRows, mayAsk, songState, titleOf } from './songs.ts';

const song = (q: string, len?: number) => (len === undefined ? { q } : { q, len });
const row = (item: Partial<QueueItem>): QueueItem => ({ id: 'a', media: { kind: 'youtube', id: 'dQw4w9WgXcQ' }, title: null, by: 'Sam', ...item });

it('every song of a list is chosen at first; one more picture puts its own below, each song once', () => {
  const first = intoRows([], [song('Queen – One', 200), song('Abba – Two')]);
  expect(first).toEqual([{ key: 1, q: 'Queen – One', len: 200, on: true }, { key: 2, q: 'Abba – Two', on: true }]);
  const off = flipped(first, 2);
  const both = intoRows(off, [song('ABBA - two (Official Video)'), song('Cher – Three')]);
  expect(both.map(({ key, q, on }) => [key, q, on])).toEqual([[1, 'Queen – One', true], [2, 'Abba – Two', false], [3, 'Cher – Three', true]]);
  expect(chosen(both)).toEqual([{ q: 'Queen – One', len: 200 }, { q: 'Cher – Three' }]);
});

it('never more than fifty', () => {
  const many = Array.from({ length: 40 }, (_, i) => song(`Band – Song ${i}`));
  const more = Array.from({ length: 40 }, (_, i) => song(`Group – Tune ${i}`));
  expect(intoRows(intoRows([], many), more)).toHaveLength(50);
});

it('a name read wrongly can be put right; an empty one goes, and one put right is chosen', () => {
  const rows = flipped(intoRows([], [song('Quecn – One'), song('Abba – Two')]), 1);
  expect(corrected(rows, 1, '  Queen   – One\n')).toMatchObject([{ key: 1, q: 'Queen – One', on: true }, { key: 2 }]);
  expect(corrected(rows, 1, '   ')).toMatchObject([{ key: 2 }]);
  expect(corrected(rows, 2, 'x'.repeat(300))[1]!.q).toHaveLength(120);
  expect(corrected(rows, 2, 'Abba – Two')).toBe(rows);
});

it('a song of the queue has its own words until it is found, and then says where it came from', () => {
  const waits = row({ media: { kind: 'song' }, song: { q: 'Queen – One' } });
  expect(titleOf(waits)).toBe('Queen – One');
  expect(songState(waits)).toBe('next');
  expect(songState(row({ media: { kind: 'song' }, song: { q: 'x', finding: true } }))).toBe('finding');
  expect(songState(row({ media: { kind: 'song' }, song: { q: 'x', miss: 'none' } }))).toBe('none');
  const found = row({ title: 'Queen - One (Official Video)', song: { q: 'Queen – One' } });
  expect(titleOf(found)).toBe('Queen - One (Official Video)');
  expect(songState(found)).toBe('found');
  expect(songState(row({ title: 'A film' }))).toBeNull();
  expect(titleOf(row({}))).toBeNull();
});

it('looking for one again is offered where it could not be found, another one where it was', () => {
  const miss = (why: 'cap' | 'quota' | 'busy' | 'none' | 'failed' | 'off') => mayAsk(row({ media: { kind: 'song' }, song: { q: 'x', miss: why } }));
  expect([miss('none'), miss('cap'), miss('busy'), miss('failed'), miss('off')]).toEqual(['find', 'find', 'find', 'find', null]);
  expect(mayAsk(row({ media: { kind: 'song' }, song: { q: 'x' } }))).toBeNull();
  expect(mayAsk(row({ title: 'A', song: { q: 'x' } }))).toBe('other');
  expect(mayAsk(row({ title: 'A' }))).toBeNull();
});
