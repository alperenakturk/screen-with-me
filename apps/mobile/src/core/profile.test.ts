import { expect, it } from 'vitest';
import { profile } from './profile.ts';

const plainStore = () => {
  const data = new Map<string, string>();
  return { data, get: (key: string) => data.get(key) ?? null, set: (key: string, value: string) => void data.set(key, value), clear: () => data.clear() };
};

it('keeps a cleaned name and a face there is', () => {
  const plain = plainStore();
  expect(profile(plain).get()).toBeNull();
  expect(profile(plain).set('  Alex\u202e\n  B ', 'chef')).toEqual({ name: 'Alex B', avatar: 'chef' });
  expect(profile(plain).get()).toEqual({ name: 'Alex B', avatar: 'chef' });
  expect(profile(plain).set('x'.repeat(80), 'chef')!.name).toHaveLength(32);
});

it('refuses an empty name and forgets nothing for it', () => {
  const plain = plainStore();
  profile(plain).set('Sam', 'chef');
  expect(profile(plain).set(' \u200b ', 'elf')).toBeNull();
  expect(profile(plain).get()).toEqual({ name: 'Sam', avatar: 'chef' });
});

it('reads nothing strange back', () => {
  const plain = plainStore();
  for (const text of ['x', 'null', '[]', '{"name":7,"avatar":"chef"}', '{"name":"","avatar":"chef"}', '{"name":"Sam","avatar":"__proto__"}']) {
    plain.data.set('profile', text);
    expect(profile(plain).get(), text).toBeNull();
  }
});
