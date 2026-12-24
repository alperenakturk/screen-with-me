import { describe, expect, it } from 'vitest';
import { feedbackOf } from './feedback.ts';

const letter = { kind: 'bug', text: 'The picture stays black', email: '', about: null } as const;

describe('a word to us', () => {
  it('sends nothing about the phone unless the person wants it', () => {
    expect(feedbackOf(letter)).toEqual({ kind: 'bug', text: 'The picture stays black' });
    expect(feedbackOf({ ...letter, about: { app: '0.0.1 (1)', system: 'android 36' } })).toEqual({
      kind: 'bug', text: 'The picture stays black', info: { site: 'app 0.0.1 (1)', browser: 'android 36' },
    });
  });

  it('says what is missing', () => {
    expect(feedbackOf({ ...letter, text: ' a ' })).toBe('text');
    expect(feedbackOf({ ...letter, email: 'sam at home' })).toBe('email');
    expect(feedbackOf({ ...letter, email: ' sam@example.com ' })).toMatchObject({ email: 'sam@example.com' });
  });
});
