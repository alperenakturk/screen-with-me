import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

const file = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url));

it('the widget shows the mascot as the app draws it', () => {
  // Android's own part cannot reach the app's pictures: after `npm run pictures`, copy it there.
  expect(file('modules/phone/android/src/main/res/drawable-nodpi/phone_stub.webp').equals(file('assets/stub/happy.webp'))).toBe(true);
});
