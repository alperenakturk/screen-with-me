import type { FeedInfo, FeedSource } from '@swm/shared/feed';
import type { Language } from '../texts/index.ts';

/** Tags people really put under Shorts, narrower than the six topics. Words of everyday life only: no film, no channel, no brand. */
export const TAGS: Record<Language, readonly string[]> = {
  en: ['#cats', '#dogs', '#football', '#basketball', '#cooking', '#baking', '#satisfying', '#travel', '#nature', '#space', '#cars', '#drawing', '#dance', '#magic', '#crafts', '#facts'],
  tr: ['#kedi', '#köpek', '#futbol', '#basketbol', '#yemek', '#tatlı', '#rahatlatıcı', '#gezi', '#doğa', '#uzay', '#araba', '#çizim', '#dans', '#sihirbazlık', '#elişi', '#ilginçbilgiler'],
};

/** Shorts with these words, one after another. Not tied to a country: the site then asks YouTube once a day for everybody who picks them. */
export const tagFlow = (words: string): { label: string; source: FeedSource } => ({ label: words, source: { kind: 'topic', q: words, region: 'world' } });

/** The tag whose row runs now. */
export const tagNow = (feed: FeedInfo | null): string | null => (feed?.kind === 'shorts' && feed.source.kind === 'topic' && feed.source.q.startsWith('#') ? feed.source.q : null);
