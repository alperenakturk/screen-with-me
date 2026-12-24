import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { all } from './index.ts';

const files = readdirSync(new URL('..', import.meta.url), { recursive: true, encoding: 'utf8' }).filter((name) => /(^|[\\/])(common|words)\.ts$/.test(name));
const gaps = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();

describe('the words of the games', () => {
  it('are the same keys with the same {gaps} in both languages, none empty', async () => {
    for (const name of files) await import(/* @vite-ignore */ new URL(`../${name.replaceAll('\\', '/')}`, import.meta.url).href);
    expect(all.length).toBe(files.length);
    for (const { en, tr } of all) {
      expect(Object.keys(tr).sort()).toEqual(Object.keys(en).sort());
      for (const key of Object.keys(en)) {
        expect(gaps(tr[key]!), key).toEqual(gaps(en[key]!));
        expect(en[key]!.trim() && tr[key]!.trim(), key).toBeTruthy();
      }
    }
  });
});
