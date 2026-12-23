import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../../app.config.ts';
import { loadAppConfig, mustUpdate, PARTS, parseAppConfig, storedAppConfig } from './app-config.ts';

const plainStore = () => {
  const data = new Map<string, string>();
  return { data, get: (key: string) => data.get(key) ?? null, set: (key: string, value: string) => void data.set(key, value), clear: () => data.clear() };
};
const FREE = { min: { android: 0, ios: 0 }, off: [] };
const file = (android: unknown, ios: unknown, off: unknown = []) => JSON.stringify({ min: { android, ios }, off });

describe('parseAppConfig', () => {
  // Whatever is switched off there on a bad day, these must stay green: they check that the file works, not what it says.
  it('reads the file our site serves: only parts there are, no build that nobody has', () => {
    const text = readFileSync(new URL('../../../web/public/app-config.json', import.meta.url), 'utf8');
    const config = parseAppConfig(text);
    expect(config).not.toBeNull();
    for (const part of JSON.parse(text).off) expect(PARTS).toContain(part);
    expect(config!.min.android).toBeLessThanOrEqual(app.android!.versionCode!);
    expect(config!.min.ios).toBeLessThanOrEqual(Number(app.ios!.buildNumber));
  });

  it('keeps the parts it knows and leaves the others out', () => {
    expect(parseAppConfig('{"min":{"android":7,"ios":2,"web":9},"off":["voice","shorts","later","voice",3],"new":1}')).toEqual({ min: { android: 7, ios: 2 }, off: ['voice', 'shorts'] });
  });

  it('refuses everything else, above all the start page our site answers with for an unknown address', () => {
    const start = readFileSync(new URL('../../../web/index.html', import.meta.url), 'utf8');
    for (const text of [start, '', 'null', '[]', '7', '{}', '{"min":{"android":1,"ios":1}}', '{"off":[]}', '{"min":1,"off":[]}', '{"min":null,"off":[]}', '{"min":{"android":1},"off":[]}',
      file(-1, 0), file(0, 1.5), file('9', 0), file(0, 1e9), file(null, 0), file(0, 0, 'voice'), `{"min":{"android":0,"ios":0},"off":[]${' '.repeat(5000)}}`]) expect(parseAppConfig(text), text.slice(0, 40)).toBeNull();
  });
});

describe('loadAppConfig', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('uses and remembers a good answer', async () => {
    const plain = plainStore();
    expect(storedAppConfig(plain)).toEqual(FREE);
    expect(await loadAppConfig(async () => file(3, 2, ['cameras']), plain)).toEqual({ min: { android: 3, ios: 2 }, off: ['cameras'] });
    expect(storedAppConfig(plain)).toEqual({ min: { android: 3, ios: 2 }, off: ['cameras'] });
  });

  it('no answer or a wrong one: the last good one counts, and it is not lost', async () => {
    const plain = plainStore();
    expect(await loadAppConfig(async () => { throw new Error('offline'); }, plain)).toEqual(FREE);
    await loadAppConfig(async () => file(3, 0), plain);
    expect(await loadAppConfig(async () => '<!doctype html>', plain)).toEqual({ min: { android: 3, ios: 0 }, off: [] });
    expect(await loadAppConfig(async () => { throw new Error('offline'); }, plain)).toEqual({ min: { android: 3, ios: 0 }, off: [] });
  });

  it('a full phone: the answer counts all the same', async () => {
    const full = { ...plainStore(), set: () => { throw new Error('disk full'); } };
    expect(await loadAppConfig(async () => file(3, 0), full)).toEqual({ min: { android: 3, ios: 0 }, off: [] });
  });

  it('waits five seconds at most; a later answer counts from the next start', async () => {
    const plain = plainStore();
    let answer = (_text: string): void => {};
    const loading = loadAppConfig(() => new Promise((resolve) => { answer = resolve; }), plain);
    await vi.advanceTimersByTimeAsync(5000);
    expect(await loading).toEqual(FREE);
    answer(file(4, 0));
    await vi.advanceTimersByTimeAsync(0);
    expect(storedAppConfig(plain)).toEqual({ min: { android: 4, ios: 0 }, off: [] });
  });

  it('a stored text that got broken counts as nothing', () => {
    const plain = plainStore();
    plain.set('app-config', '{"min":');
    expect(storedAppConfig(plain)).toEqual(FREE);
  });
});

it('asks for an update only below the oldest allowed build of the same system', () => {
  const config = { min: { android: 5, ios: 2 }, off: [] };
  expect(mustUpdate(config, 'android', 4)).toBe(true);
  expect(mustUpdate(config, 'android', 5)).toBe(false);
  expect(mustUpdate(config, 'ios', 4)).toBe(false);
  expect(mustUpdate(config, 'ios', 1)).toBe(true);
  expect(mustUpdate(FREE, 'ios', 1)).toBe(false);
});
