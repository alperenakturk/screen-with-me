import { expect, it, vi } from 'vitest';
import { KEPT_MAX, createEmojis, ownPages, reactOf, toned } from './emojis.ts';

const store = (kept = new Map<string, string>()) => ({ get: (k: string) => kept.get(k) ?? null, set: (k: string, v: string) => void kept.set(k, v), clear: () => kept.clear() });
const picture = (n: number) => `data:image/webp;base64,AAA${String(n).padStart(5, '0')}`;

it('keeps my emojis on this phone, the newest first, and takes one away again', () => {
  const plain = store();
  const emojis = createEmojis(plain);
  const heard = vi.fn();
  emojis.subscribe(heard);
  emojis.keep(picture(1));
  emojis.keep(picture(2));
  emojis.keep(picture(1));
  expect([emojis.get(), createEmojis(plain).get(), heard.mock.calls.length]).toEqual([[picture(1), picture(2)], [picture(1), picture(2)], 3]);
  emojis.drop(picture(1));
  expect(createEmojis(plain).get()).toEqual([picture(2)]);
  emojis.clear();
  expect(emojis.get()).toEqual([]);
});

it('holds so many and lets the oldest go', () => {
  const emojis = createEmojis(store());
  for (let n = 0; n < KEPT_MAX + 3; n++) emojis.keep(picture(n));
  expect([emojis.get().length, emojis.get()[0], emojis.get().includes(picture(2)), emojis.get().includes(picture(3))]).toEqual([KEPT_MAX, picture(KEPT_MAX + 2), false, true]);
});

it('takes nothing for a picture that is none, and lives without room on the phone', () => {
  expect(createEmojis(store(new Map([['my-emojis', '{"a":1}']]))).get()).toEqual([]);
  expect(createEmojis(store(new Map([['my-emojis', 'x']]))).get()).toEqual([]);
  expect(createEmojis(store(new Map([['my-emojis', JSON.stringify([picture(1), 'https://example.com/a.png', 4])]]))).get()).toEqual([picture(1)]);
  const full = createEmojis({ get: () => null, set: () => { throw new Error('full'); }, clear: () => {} });
  full.keep(picture(1));
  expect(full.get()).toEqual([picture(1)]);
});

it('a hand has my colour wherever it stands, everything else stays as it is', () => {
  expect(toned('👍', 3)).toBe('👍🏽');
  expect(toned('✌️', 1)).toBe('✌🏻');
  expect(toned('👏', 5)).toBe('👏🏿');
  expect(toned('👍', 0)).toBe('👍');
  expect(toned('😂', 4)).toBe('😂');
  expect(toned('❤️', 4)).toBe('❤️');
});

it('one word stands for an emoji and for one of the room\'s own', () => {
  expect(reactOf('😂')).toEqual({ emoji: '😂' });
  expect(reactOf('s:0123456789ab')).toEqual({ sticker: '0123456789ab' });
});

it('the last pages: a new one first, then the room\'s own, then mine that the room does not have', () => {
  const room = new Map(Array.from({ length: 8 }, (_, n) => [`00000000000${n}`, { data: picture(n), mine: n === 2 }]));
  const pages = ownPages(room, [picture(3), picture(40)], { me: false, add: true });
  expect(pages.map((page) => page.length)).toEqual([8, 2]);
  expect(pages[0]![0]).toEqual({ kind: 'add' });
  expect(pages[0]![3]).toEqual({ kind: 'room', id: '000000000002', data: picture(2), may: true });
  expect(pages[0]![1]).toMatchObject({ kind: 'room', may: false });
  expect(pages[1]![1]).toEqual({ kind: 'kept', data: picture(40) });
  // Whoever hosts the room may take away any of them.
  expect(ownPages(room, [], { me: true, add: true })[0]![1]).toMatchObject({ may: true });
  expect(ownPages(new Map(), [], { me: false, add: false })).toEqual([]);
});
