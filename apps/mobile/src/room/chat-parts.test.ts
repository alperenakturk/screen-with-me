import { describe, expect, it } from 'vitest';
import { chatParts, siteOf } from './chat-parts.ts';

const people = { names: ['Alex', 'Alex Smith', 'Sam'], me: 'Sam' };
const of = (text: string) => chatParts(text, people).map((p) => [p.kind, p.text]);

describe('what stands in a message', () => {
  it('finds names and addresses beside each other', () => {
    expect(of('hey @Alex Smith, see https://example.com/x. @sam?')).toEqual([
      ['plain', 'hey '], ['name', '@Alex Smith'], ['plain', ', see '], ['link', 'https://example.com/x'], ['plain', '. '], ['me', '@sam'], ['plain', '?'],
    ]);
  });

  it('an address keeps what looks like a name in it', () => {
    expect(of('https://example.com/@Alex/1')).toEqual([['link', 'https://example.com/@Alex/1']]);
  });

  it('tells which site an address really opens', () => {
    expect(['https://www.example.com/a', 'https://youtube.com@evil.example/watch?v=1', 'http://sub.example.org:8080/', 'https://exämple.com/', 'no address'].map(siteOf))
      .toEqual(['example.com', 'evil.example', 'sub.example.org:8080', 'xn--exmple-cua.com', 'no address']);
  });

  it('most messages are one piece', () => {
    expect(chatParts('hello there', people)).toEqual([{ kind: 'plain', text: 'hello there' }]);
    expect(chatParts('', people)).toEqual([]);
  });
});
