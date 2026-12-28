import { describe, expect, it } from 'vitest';
import { linkParts } from './links.ts';

const links = (text: string) => linkParts(text).filter((p) => p.href !== undefined).map((p) => p.href);

describe('web addresses in a chat message', () => {
  it('splits the text and loses no letter of it', () => {
    const text = 'look: https://example.com/a?b=1, and www.example.org!';
    expect(linkParts(text)).toEqual([
      { text: 'look: ' }, { text: 'https://example.com/a?b=1', href: 'https://example.com/a?b=1' }, { text: ', and ' },
      { text: 'www.example.org', href: 'https://www.example.org/' }, { text: '!' },
    ]);
    expect(linkParts('nothing here')).toEqual([{ text: 'nothing here' }]);
    expect(linkParts('')).toEqual([]);
  });

  it('is done at once with a long row of marks', () => {
    const began = performance.now();
    expect(links(`https://example.com/${'!'.repeat(200_000)}a!?`)).toHaveLength(1);
    expect(performance.now() - began).toBeLessThan(500);
  });

  it('knows only addresses of web pages', () => {
    expect(links('javascript:alert(1) file:///etc/passwd intent://x moviemigo://room ftp://a.example')).toEqual([]);
    expect(links('https:// http://')).toEqual([]);
    expect(links('(https://example.com/x)')).toEqual(['https://example.com/x']);
  });
});
