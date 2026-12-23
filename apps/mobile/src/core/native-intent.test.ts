import { expect, it } from 'vitest';
import { redirectSystemPath } from '../app/+native-intent.ts';

it('opens the first screen for every address from outside', () => {
  for (const path of ['moviemigo://', 'moviemigo://dev', 'moviemigo://r/abcd1234', 'https://example.com/r/abcd1234', '/dev', '', '../../dev', 'moviemigo://%2Fdev'])
    for (const initial of [true, false]) expect(redirectSystemPath({ path, initial })).toBe('/');
});
