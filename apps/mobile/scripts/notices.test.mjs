import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { packagesIn, notices } from './notices.mjs';

const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
/** Used to build the app, not in it. */
const TOOLS = ['@swm/shared', 'expo-build-properties'];

describe('the licences of the work by others in the app', () => {
  it('the page names everything package.json brings in (after adding a library: node scripts/notices.mjs)', () => {
    const page = read('../../web/public/app-notices.txt');
    const missing = Object.keys(JSON.parse(read('../package.json')).dependencies).filter((name) => !TOOLS.includes(name) && !page.includes(`\n- ${name} `));
    expect(missing).toEqual([]);
  });

  it('finds the packages in the source map of a bundle, one of them within another', () => {
    const map = { sources: ['/node_modules/react/index.js', 'C:\\app\\node_modules\\expo\\node_modules\\@expo\\inner\\a.ts', '/src/app/index.tsx'] };
    expect(packagesIn(map)).toEqual(['@expo/inner', 'react']);
    expect(packagesIn({ sections: [{ map }] })).toEqual(['@expo/inner', 'react']);
  });

  it('says a licence once for all who share it, and stops at a package without one', () => {
    const one = { name: 'a', version: '1.0.0', licence: 'MIT', text: 'Copyright Ann\r\nMay be used.' };
    const text = notices([one, { ...one, name: 'b', text: 'Copyright Ann\nMay be used.\n' }], 'Rest.');
    expect(text.match(/May be used/g)).toHaveLength(1);
    expect(text).toContain('\n- a 1.0.0 (MIT)\n- b 1.0.0 (MIT)\n');
    expect(text).toContain('Rest.');
    expect(() => notices([{ ...one, text: null }], '')).toThrow('a');
  });
});
