import { expect, it } from 'vitest';
import { mayLoad, outsideAddress } from './addresses.ts';

const APP = 'com.moviemigo.devclient';

it('the whole view stays on our own page', () => {
  for (const url of [`https://${APP}`, `https://${APP}/`, 'about:blank']) expect(mayLoad(url, true, APP), url).toBe(true);
  for (const url of ['https://www.youtube.com/embed/aqz-KE-bpKQ', `https://${APP}.evil.example/`, `https://${APP}@evil.example/`, `https://${APP}/other`, `https://${APP}/?x=1`, `http://${APP}/`, 'https://evil.example/',
    'intent://x#Intent;scheme=https;end', 'tel:123', 'file:///sdcard/x', 'javascript:alert(1)', 'data:text/html,x', 'about:blank#x', 'content://x', '', ' ', undefined as unknown as string]) expect(mayLoad(url, true, APP), url).toBe(false);
  // Android does not say which frame asks; it asks for ordinary addresses only when the whole view would move.
  expect(mayLoad('https://www.youtube.com/embed/aqz-KE-bpKQ', undefined, APP)).toBe(false);
});

it('frames may load ordinary pages (YouTube shows its adverts in frames, and nobody may block those), never other apps or files', () => {
  for (const url of ['https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ?start=3', 'https://googleads.g.doubleclick.net/pagead/x', 'about:blank', 'about:srcdoc']) expect(mayLoad(url, false, APP), url).toBe(true);
  for (const url of ['http://www.youtube.com/embed/x', 'intent://x', 'tel:123', 'market://details?id=x', 'moviemigo://r/abcd', 'file:///x', 'javascript:0', 'HTTPS//x', 'https:evil', '']) expect(mayLoad(url, false, APP), url).toBe(false);
});

it('outside the app only an ordinary secure address opens, in the phone\'s browser', () => {
  for (const url of ['https://www.youtube.com/watch?v=aqz-KE-bpKQ', 'https://youtu.be/aqz-KE-bpKQ', 'https://shop.example.com:443/a?b=c#d']) expect(outsideAddress(url)).toBe(url);
  for (const url of ['http://www.youtube.com/', 'https://www.youtube.com@evil.example/', 'https://user:pass@evil.example/', 'https://localhost/', 'https://192.168.1.1/', 'https://[::1]/', 'https://evil.example:8443/', 'https:\\\\evil.example', 'https://evil.example\\@x',
    'intent://www.youtube.com#Intent;end', 'vnd.youtube:x', 'moviemigo://r/abcd', 'tel:112', 'javascript:0', `https://a.example/${'x'.repeat(2048)}`, 'https://a.example/ b', 'https://a.example/\n', '', null, 7]) expect(outsideAddress(url), String(url)).toBeNull();
});
