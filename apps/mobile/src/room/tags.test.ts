import { cleanFeedSource } from '@swm/shared/feed';
import { readOwnFeed } from '@swm/shared/feed-input';
import { cleanText } from '@swm/shared/protocol';
import { describe, expect, it } from 'vitest';
import { tagFlow, tagNow, TAGS } from './tags.ts';

describe('the tags for Shorts', () => {
  it('both languages have the same number of them, each once, each one word', () => {
    expect(TAGS.en.length).toBe(TAGS.tr.length);
    for (const tags of Object.values(TAGS)) {
      expect(new Set(tags).size).toBe(tags.length);
      for (const tag of tags) expect(tag).toMatch(/^#\p{L}+$/u);
    }
  });

  it('one tap starts a row the server takes as it is, read as words and never as a channel', () => {
    for (const tag of [...TAGS.en, ...TAGS.tr]) {
      const { label, source } = tagFlow(tag);
      expect([label, source]).toEqual([tag, { kind: 'topic', q: tag, region: 'world' }]);
      expect(cleanFeedSource(source, cleanText)).toEqual(source);
      expect(readOwnFeed(tag)).toEqual({ kind: 'topic', q: tag });
    }
  });

  it('the one that runs is known, also as the words of a search', () => {
    const feed = (q: string, kind = 'shorts') => ({ kind, label: q, source: { kind: 'topic', q }, paused: false, by: 'a', steers: 0 }) as Parameters<typeof tagNow>[0];
    expect([tagNow(feed('#cats')), tagNow(feed('#cats', 'videos')), tagNow(feed('cats')), tagNow(null)]).toEqual(['#cats', null, null, null]);
  });
});
