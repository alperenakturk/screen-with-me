import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { loadAppConfig, mustUpdate, parseAppConfig, storedAppConfig } from './app-config.ts';

const plainStore = () => {
  const data = new Map<string, string>();
  return { data, get: (key: string) => data.get(key) ?? null, set: (key: string, value: string) => void data.set(key, value), clear: () => data.clear() };
};
const FREE = { min: 0, off: [] };

describe('parseAppConfig', () => {
  it('reads the file our site serves', () => {
    const text = readFileSync(new URL('../../../web/public/app-config.json', import.meta.url), 'utf8');
    expect(parseAppConfig(text)).toEqual(FREE);
  });

  it('keeps the parts it knows and leaves the others out', () => {
    expect(parseAppConfig('{"min":7,"off":["voice","shorts","later","voice",3],"new":1}')).toEqual({ min: 7, off: ['voice', 'shorts'] });
  });

  it('refuses everything else, above all the start page our site answers with for an unknown address', () => {
    const start = readFileSync(new URL('../../../web/index.html', import.meta.url), 'utf8');
    for (const text of [start, '', 'null', '[]', '7', '{}', '{"min":1}', '{"off":[]}', '{"min":-1,"off":[]}', '{"min":1.5,"off":[]}', '{"min":"9","off":[]}',
      '{"min":1e9,"off":[]}', '{"min":null,"off":[]}', '{"min":0,"off":"voice"}', `{"min":0,"off":[]${' '.repeat(5000)}}`]) expect(parseAppConfig(text), text.slice(0, 40)).toBeNull();
  });
});

describe('loadAppConfig', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('uses and remembers a good answer', async () => {
    const plain = plainStore();
    expect(storedAppConfig(plain)).toEqual(FREE);
    expect(await loadAppConfig(async () => '{"min":3,"off":["cameras"]}', plain)).toEqual({ min: 3, off: ['cameras'] });
    expect(storedAppConfig(plain)).toEqual({ min: 3, off: ['cameras'] });
  });

  it('no answer or a wrong one: the last good one counts, and it is not lost', async () => {
    const plain = plainStore();
    expect(await loadAppConfig(async () => { throw new Error('offline'); }, plain)).toEqual(FREE);
    await loadAppConfig(async () => '{"min":3,"off":[]}', plain);
    expect(await loadAppConfig(async () => '<!doctype html>', plain)).toEqual({ min: 3, off: [] });
    expect(await loadAppConfig(async () => { throw new Error('offline'); }, plain)).toEqual({ min: 3, off: [] });
  });

  it('waits five seconds at most; a later answer counts from the next start', async () => {
    const plain = plainStore();
    let answer = (_text: string): void => {};
    const loading = loadAppConfig(() => new Promise((resolve) => { answer = resolve; }), plain);
    await vi.advanceTimersByTimeAsync(5000);
    expect(await loading).toEqual(FREE);
    answer('{"min":4,"off":[]}');
    await vi.advanceTimersByTimeAsync(0);
    expect(storedAppConfig(plain)).toEqual({ min: 4, off: [] });
  });

  it('a stored text that got broken counts as nothing', () => {
    const plain = plainStore();
    plain.set('app-config', '{"min":');
    expect(storedAppConfig(plain)).toEqual(FREE);
  });
});

it('asks for an update only below the oldest allowed build', () => {
  expect(mustUpdate({ min: 5, off: [] }, 4)).toBe(true);
  expect(mustUpdate({ min: 5, off: [] }, 5)).toBe(false);
  expect(mustUpdate(FREE as { min: number; off: [] }, 1)).toBe(false);
});
