import { describe, expect, it } from 'vitest';
import { parseRadioAnswer, parseRadioBrowser, RADIO_RESULTS } from './radio.ts';
import { cleanMedia, parseClientMessage, countdownMedia, isPublicMedia, maxRateFor } from './protocol.ts';

const station = (over: Record<string, unknown> = {}) => ({
  name: 'Night Jazz FM',
  url: 'http://radio.example.com/jazz.pls',
  url_resolved: 'https://radio.example.com/jazz',
  countrycode: 'NL',
  tags: 'jazz,smooth,lounge,chill',
  codec: 'MP3',
  lastcheckok: 1,
  hls: 0,
  ...over,
});

describe('web radio (card SRC3)', () => {
  it('keeps https stations that work in a browser', () => {
    const list = parseRadioBrowser([
      station(),
      station({ name: 'Broken', url_resolved: 'https://radio.example.com/b', lastcheckok: 0 }),
      station({ name: 'Plain http', url_resolved: 'http://radio.example.com/c', url: 'http://radio.example.com/c' }),
      station({ name: 'HLS', url_resolved: 'https://radio.example.com/d.m3u8', hls: 1 }),
      station({ name: 'Odd codec', url_resolved: 'https://radio.example.com/e', codec: 'WMA' }),
      station({ name: 'Same stream again' }),
      station({ name: '  Morning\u0007 Talk ', url_resolved: 'https://radio.example.com/talk', codec: 'aac+', countrycode: 'xx', tags: '' }),
    ]);
    expect(list).toEqual([
      { name: 'Night Jazz FM', url: 'https://radio.example.com/jazz', country: 'NL', tags: 'jazz, smooth, lounge' },
      { name: 'Morning Talk', url: 'https://radio.example.com/talk', country: '', tags: '' },
    ]);
    expect(parseRadioBrowser({ not: 'a list' })).toEqual([]);
    expect(parseRadioBrowser(Array.from({ length: 50 }, (_, i) => station({ url_resolved: `https://r.example.com/${i}` }))).length).toBe(RADIO_RESULTS);
  });

  it('checks our Worker\'s answer again in the page', () => {
    expect(parseRadioAnswer({ error: 'busy' })).toEqual({ error: 'busy' });
    expect(parseRadioAnswer(null)).toEqual({ error: 'failed' });
    expect(parseRadioAnswer({ items: [{ name: 'A', url: 'javascript:alert(1)' }, { name: 'B', url: 'https://r.example.com/b', country: 'TR', tags: 'pop' }] })).toEqual({
      items: [{ name: 'B', url: 'https://r.example.com/b', country: 'TR', tags: 'pop' }],
    });
  });

  it('is an optional https-only media kind with a title', () => {
    expect(cleanMedia({ kind: 'radio', url: 'https://r.example.com/s' })).toEqual({ kind: 'radio', url: 'https://r.example.com/s' });
    expect(cleanMedia({ kind: 'radio', url: 'http://r.example.com/s' })).toBeNull();
    expect(isPublicMedia({ kind: 'radio', url: 'https://192.168.1.2/s' })).toBe(false);
    expect(isPublicMedia({ kind: 'radio', url: 'https://r.example.com/s' })).toBe(true);
    expect(maxRateFor({ kind: 'radio', url: 'https://r.example.com/s' })).toBe(1);
    expect(countdownMedia({ kind: 'radio', url: 'https://r.example.com/s' })).toBe(false);
    expect(parseClientMessage(JSON.stringify({ t: 'load', media: { kind: 'radio', url: 'https://r.example.com/s' }, title: 'Night Jazz FM' }))).toMatchObject({ title: 'Night Jazz FM' });
  });
});
