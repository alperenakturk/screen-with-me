import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { playerPage } from './page.ts';

const good = { videoId: 'aqz-KE-bpKQ', start: 12.4, key: '0123456789abcdef0123456789abcdef', appId: 'com.moviemigo.devclient' };

it('starts the wanted video in the privacy-friendly player, at the right second', () => {
  const html = playerPage(good);
  expect(html).toContain('"aqz-KE-bpKQ"');
  expect(html).toContain('https://www.youtube-nocookie.com');
  expect(html).toContain('start: 12');
});

it('takes nothing that could write into the page', () => {
  for (const videoId of ['', 'short', 'aqz-KE-bpKQQ', 'aqz-KE"bpKQ', '</script>xx', 'aqz KE bpKQ', undefined as unknown as string]) expect(() => playerPage({ ...good, videoId }), videoId).toThrow();
  for (const start of [-1, NaN, Infinity, 1e12, '1' as unknown as number]) expect(() => playerPage({ ...good, start })).toThrow();
  for (const key of ['', 'x'.repeat(32), good.key.toUpperCase(), `${good.key}"`]) expect(() => playerPage({ ...good, key })).toThrow();
  for (const appId of ['', 'com', 'com.a/../b', 'com.a"b.c', 'Com.App.x']) expect(() => playerPage({ ...good, appId })).toThrow();
});

it('lets only YouTube\'s script and our own run, only YouTube\'s player in, and nothing out', () => {
  const html = playerPage(good);
  const policy = html.match(/Content-Security-Policy" content="([^"]+)"/)![1]!;
  const rules = Object.fromEntries(policy.split(';').map((rule) => rule.trim().split(' ')).map(([name, ...values]) => [name, values]));
  expect(rules['default-src']).toEqual(["'none'"]);
  expect(rules['script-src']).toEqual([`'nonce-${good.key}'`, 'https://www.youtube.com']);
  expect(rules['frame-src']).toEqual(['https://www.youtube-nocookie.com', 'https://www.youtube.com']);
  for (const name of ['base-uri', 'form-action']) expect(rules[name]).toEqual(["'none'"]);
  expect(rules['connect-src']).toBeUndefined();
  expect(policy).not.toMatch(/unsafe|\*|http:|data:/);
});

it('only one file of the app may open a web page', () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const users = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f) && !/\.test\.ts$/.test(f) && /react-native-webview|<iframe|WebBrowser/.test(readFileSync(root + f, 'utf8')));
  expect(users.map((f) => f.replaceAll('\\', '/'))).toEqual(['player/youtube-view.tsx']);
});
