import { describe, expect, it } from 'vitest';
import { createDraft } from './draft.ts';

describe('what stands in the message field', () => {
  it('a private word never goes into the field for everybody, nor to another reader', () => {
    const draft = createDraft();
    draft.write('to all');
    draft.turn('s');
    expect(draft.text()).toBe('');
    draft.write('only you');
    draft.turn('s');
    expect(draft.text()).toBe('only you');
    draft.turn('k');
    expect(draft.text()).toBe('');
    draft.write('and you');
    draft.turn(null);
    expect(draft.text()).toBe('to all');
  });

  it('gives words the room did not take back once, and never over something new', () => {
    const draft = createDraft();
    expect(draft.back({ key: 3, text: 'lost' })).toBe(true);
    expect(draft.text()).toBe('lost');
    draft.write('');
    expect(draft.back({ key: 3, text: 'lost' })).toBe(false);
    draft.write('new');
    expect([draft.back({ key: 4, text: 'again' }), draft.text()]).toEqual([false, 'new']);
  });
});
