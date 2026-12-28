import { describe, expect, it } from 'vitest';
import type { Said } from './titles.ts';
import { lineActs } from './line-acts.ts';

const line = (more: Partial<Said> = {}): Said => ({ kind: 'said', id: 'x', at: 0, who: { id: 's', name: 'Sam' }, text: 'hello', picture: null, deleted: false, to: null, ...more });
const acts = (l: Said, mine: boolean, host = false, react = true) => { const a = lineActs(l, { mine, host, react }); return a && [a.react && 'react', a.copy && 'copy', a.remove && 'remove'].filter(Boolean); };

describe('what can be done with a message', () => {
  it('everybody reacts and copies; mine and, for the host, everybody\'s can be deleted', () => {
    expect(acts(line(), false)).toEqual(['react', 'copy']);
    expect(acts(line(), true)).toEqual(['react', 'copy', 'remove']);
    expect(acts(line(), false, true)).toEqual(['react', 'copy', 'remove']);
    expect(acts(line(), false, true, false)).toEqual(['copy', 'remove']);
  });

  it('a private one belongs to the two: no reactions, and the host does not touch it', () => {
    const secret = line({ to: { id: 'k', name: 'Kim' } });
    expect(acts(secret, true)).toEqual(['copy', 'remove']);
    expect(acts(secret, false, true)).toEqual(['copy']);
  });

  it('a picture has no words to copy; where nothing can be done, nothing opens', () => {
    expect(acts(line({ text: '', picture: 'p' }), false)).toEqual(['react']);
    expect(acts(line({ text: '', picture: 'p' }), false, false, false)).toBe(null);
    expect(acts(line({ deleted: 'self', text: '' }), true)).toBe(null);
  });
});
