import { describe, expect, it } from 'vitest';
import type { ChatLine } from '../core/room-store.ts';
import { begins, newFor, onlyEmoji, onlySaid, unreadBy } from './chat-lines.ts';

const said = (id: string, at: number, over: object = {}): ChatLine => ({ kind: 'said', id: `${id}${at}`, at, who: { id, name: id }, text: 'hi', picture: null, deleted: false, to: null, ...over });

describe('the lines of the chat', () => {
  it('face and name stand once above what one person writes', () => {
    expect(begins(said('sam', 0), undefined)).toBe(true);
    expect(begins(said('sam', 1000), said('sam', 0))).toBe(false);
    expect(begins(said('sam', 1000), said('alex', 0))).toBe(true);
    // The same person after coming in anew has another id.
    expect(begins(said('b', 1000, { who: { id: 'b', name: 'Sam', pk: '1' } }), said('a', 0, { who: { id: 'a', name: 'Sam', pk: '1' } }))).toBe(false);
  });

  it('they stand there again after a pause, after a small line, and when it is for one person only', () => {
    expect(begins(said('sam', 400_000), said('sam', 0))).toBe(true);
    expect(begins(said('sam', 1000), { kind: 'came', id: 'x', at: 0, who: { id: 'alex', name: 'Alex' } })).toBe(true);
    expect(begins(said('sam', 1000, { to: { id: 'me', name: 'Kim' } }), said('sam', 0))).toBe(true);
  });

  it('what is not a message is left out where only messages stand; a deleted one says so there', () => {
    const lines: ChatLine[] = [said('sam', 0), { kind: 'came', id: 'x', at: 1, who: { id: 'alex', name: 'Alex' } }, said('sam', 2, { deleted: 'self' })];
    expect(onlySaid(lines).map((line) => line.id)).toEqual(['sam0', 'sam2']);
  });

  it('somebody else has written since I last looked', () => {
    const lines = [said('sam', 0), said('me', 1), said('alex', 2)];
    expect(newFor('me', lines, 'sam0')).toBe(true);
    expect(newFor('me', lines, 'alex2')).toBe(false);
    // My own words, a deleted line and "Kim came in" are no news.
    expect(newFor('me', [said('sam', 0), said('me', 1), said('alex', 2, { deleted: 'self' }), { kind: 'came', id: 'x', at: 3, who: { id: 'kim', name: 'Kim' } }], 'sam0')).toBe(false);
    // I have looked at an empty chat, and at a line that is no longer kept.
    expect([newFor('me', [], null), newFor('me', lines, null), newFor('me', lines, 'long gone')]).toEqual([false, true, true]);
  });

  it('how much is new beside the video of a lying phone, the newest last', () => {
    const lines = [said('sam', 0), said('me', 1), said('alex', 2), said('sam', 3, { deleted: 'self' }), said('sam', 4)];
    expect(unreadBy('me', lines, 'sam0').map((l) => l.id)).toEqual(['alex2', 'sam4']);
    expect(unreadBy('me', lines, 'sam4')).toEqual([]);
    expect(unreadBy('me', lines, null)).toHaveLength(3);
  });

  it('up to three emoji alone are big', () => {
    for (const text of ['🍿', '😂😂😂', '❤️', '👏🏽', '👨‍👩‍👧', '🇹🇷', '🔥 🎉']) expect(onlyEmoji(text), text).toBe(true);
    for (const text of ['', ' ', 'ok 🍿', '12', ':)', '😂😂😂😂', 'ığü', '—', 'こんにちは']) expect(onlyEmoji(text), text).toBe(false);
  });
});
