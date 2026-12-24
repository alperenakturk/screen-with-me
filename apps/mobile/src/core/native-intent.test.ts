import { expect, it } from 'vitest';
import { redirectSystemPath } from '../app/+native-intent.ts';

it('opens the first screen for every address from outside, and leaves an open app as it is', () => {
  for (const path of ['moviemigo://', 'moviemigo://dev', 'moviemigo://r/abcd1234', 'https://example.com/r/abcd1234', '/dev', '', '../../dev', 'moviemigo://%2Fdev'])
    expect([redirectSystemPath({ path, initial: true }), redirectSystemPath({ path, initial: false })], path).toEqual(['/', null]);
});
