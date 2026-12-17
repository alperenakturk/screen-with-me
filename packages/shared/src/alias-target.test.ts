// SEC8-6 (security review 8, R8-6): leaving an old address of the site always lands on the main address, whatever the
// path says (the handoff that follows carries this browser's saves).
import { describe, expect, it } from 'vitest';
import { aliasTarget } from '../../../apps/web/src/alias-target.ts';

const MAIN = 'https://moviemigo.example';

describe('aliasTarget (SEC8-6)', () => {
  it('keeps the page and its query on the main address', () => {
    expect(aliasTarget('/r/abc123', '?x=1', MAIN)).toBe(`${MAIN}/r/abc123?x=1`);
    expect(aliasTarget('/', '', MAIN)).toBe(`${MAIN}/`);
  });

  it('a protocol-relative path never leaves the main address', () => {
    for (const path of ['//evil.example/x', '///evil.example', '/\\evil.example', '\\\\evil.example/x', '/\\/evil.example']) {
      const target = new URL(aliasTarget(path, '?a=b', MAIN));
      expect(target.origin, path).toBe(MAIN);
    }
    // What the old code did, for the record: the same input went to another site.
    expect(new URL('//evil.example/x', MAIN).origin).toBe('https://evil.example');
  });
});
