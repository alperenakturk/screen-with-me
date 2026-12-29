import { expect, it, vi } from 'vitest';
import { createWardrobe } from './wardrobe.ts';

const phone = () => {
  const kept = new Map<string, string>();
  return { kept, get: (k: string) => kept.get(k) ?? null, set: (k: string, v: string) => void kept.set(k, v), clear: () => kept.clear() };
};

it('puts the kept look on at the start, and the chosen one at once', () => {
  const plain = phone();
  const wear = vi.fn();
  const wardrobe = createWardrobe(plain, wear);
  expect(wear).toHaveBeenLastCalledWith('own', 'own');
  wardrobe.look('okyanus');
  expect(wear).toHaveBeenLastCalledWith('okyanus', 'own');
  wardrobe.letters('rounded');
  expect(wear).toHaveBeenLastCalledWith('okyanus', 'rounded');
  const again = vi.fn();
  createWardrobe(plain, again);
  expect(again.mock.calls).toEqual([['okyanus', 'rounded']]);
});

it('takes a look or letters that no longer exist off', () => {
  const plain = phone();
  plain.set('look', 'opera');
  plain.set('letters', 'constructor');
  const wear = vi.fn();
  createWardrobe(plain, wear);
  expect(wear).toHaveBeenLastCalledWith('own', 'own');
});

it('goes back to the app’s own when the phone has been wiped', () => {
  const plain = phone();
  const wear = vi.fn();
  const wardrobe = createWardrobe(plain, wear);
  wardrobe.look('neon');
  plain.clear();
  wardrobe.clear();
  expect(wear).toHaveBeenLastCalledWith('own', 'own');
  expect(plain.kept.size).toBe(0);
});

it('counts until the app is closed on a full phone', () => {
  const wear = vi.fn();
  createWardrobe({ get: () => null, set: () => { throw new Error('full'); }, clear: () => {} }, wear).look('tren');
  expect(wear).toHaveBeenLastCalledWith('tren', 'own');
});
