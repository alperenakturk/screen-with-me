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
    expect(draft.back({ key: 3, text: 'lost' })).toBe('back');
    expect(draft.text()).toBe('lost');
    draft.write('');
    expect(draft.back({ key: 3, text: 'lost' })).toBe('old');
    draft.write('new');
    expect([draft.back({ key: 4, text: 'again' }), draft.text()]).toEqual(['taken', 'new']);
    expect(draft.back({ key: 4, text: 'again' })).toBe('old');
  });

  it('what came back before the screens were built anew does not come back again', () => {
    const draft = createDraft(4);
    expect([draft.back({ key: 4, text: 'again' }), draft.text()]).toEqual(['old', '']);
    expect(draft.back({ key: 5, text: 'lost' })).toBe('back');
  });
});
