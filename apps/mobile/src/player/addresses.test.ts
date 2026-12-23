import { expect, it } from 'vitest';
import { frameMayLoad, outsideAddress } from './addresses.ts';

it('frames may load pages (YouTube shows its adverts in frames, and nobody may block those), never other apps or files', () => {
  for (const url of ['https://www.youtube-nocookie.com/embed/aqz-KE-bpKQ?start=3', 'https://googleads.g.doubleclick.net/pagead/x', 'https://ad_server.example/x', 'about:blank', 'about:srcdoc', 'data:text/html,x', 'blob:https://www.youtube.com/1-2'])
    expect(frameMayLoad(url), url).toBe(true);
  for (const url of ['http://www.youtube.com/embed/x', 'intent://x', 'tel:123', 'market://details?id=x', 'moviemigo://r/abcd', 'file:///x', 'javascript:0', 'HTTPS//x', 'https:evil', 'blob:null/1', '', ' https://x.example/', undefined as unknown as string])
    expect(frameMayLoad(url), url).toBe(false);
});

it('outside the app only an ordinary secure address opens, in the phone\'s browser', () => {
  for (const url of ['https://www.youtube.com/watch?v=aqz-KE-bpKQ', 'https://youtu.be/aqz-KE-bpKQ', 'https://shop.example.com:443/a?b=c#d', 'https://my_shop.example.com/', 'https://xn--e1afmkfd.xn--p1ai/', `https://ads.example/${'x'.repeat(6000)}`])
    expect(outsideAddress(url), url.slice(0, 60)).toBe(url);
  for (const url of ['http://www.youtube.com/', 'https://www.youtube.com@evil.example/', 'https://user:pass@evil.example/', 'https://localhost/', 'https://192.168.1.1/', 'https://[::1]/', 'https://evil.example:8443/', 'https:\\\\evil.example', 'https://evil.example\\@x',
    'intent://www.youtube.com#Intent;end', 'vnd.youtube:x', 'moviemigo://r/abcd', 'tel:112', 'javascript:0', `https://a.example/${'x'.repeat(9000)}`, 'https://a.example/ b', 'https://a.example/\n', '', null, 7]) expect(outsideAddress(url), String(url).slice(0, 60)).toBeNull();
});
