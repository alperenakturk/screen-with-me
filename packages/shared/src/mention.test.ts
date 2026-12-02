import { describe, expect, it } from 'vitest';
import { mentionMatches, mentionParts, mentionQuery, mentions } from './mention.ts';

describe('mentions', () => {
  it('finds @name case-insensitively with word edges', () => {
    expect(mentions('hey @alex look', 'Alex')).toBe(true);
    expect(mentions('@Alex!', 'Alex')).toBe(true);
    expect(mentions('@Alexander', 'Alex')).toBe(false);
    expect(mentions('mail sam@alex.com', 'Alex')).toBe(false);
    expect(mentions('Alex without at', 'Alex')).toBe(false);
    expect(mentions('hi @Alex Smith', 'Alex Smith')).toBe(true);
    expect(mentions('hi @Alex', null)).toBe(false);
    expect(mentions('çok iyi @Şule.', 'şule')).toBe(true);
  });
  it('splits text into parts, longest name first', () => {
    expect(mentionParts('hi @Alex Smith and @Sam', ['Alex', 'Alex Smith', 'Sam'])).toEqual([
      { text: 'hi ' },
      { text: '@Alex Smith', name: 'Alex Smith' },
      { text: ' and ' },
      { text: '@Sam', name: 'Sam' },
    ]);
    expect(mentionParts('no names', ['Sam'])).toEqual([{ text: 'no names' }]);
  });
  it('reads what is typed after @', () => {
    expect(mentionQuery('hi @al')).toBe('al');
    expect(mentionQuery('@')).toBe('');
    expect(mentionQuery('a@b')).toBeNull();
    expect(mentionQuery('no at')).toBeNull();
    expect(mentionQuery('@alex said that this is a long sentence')).toBeNull();
  });
  it('suggests names', () => {
    expect(mentionMatches('a', ['Alex', 'Sam', 'alba', 'Me'], 'Me')).toEqual(['Alex', 'alba']);
    expect(mentionMatches('', ['Alex', 'Me'], 'Me')).toEqual(['Alex']);
  });
});
