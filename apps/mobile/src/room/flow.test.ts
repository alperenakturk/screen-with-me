import { describe, expect, it } from 'vitest';
import { flowOf, hasLand, hasOrder, runs, wishOf, type Wish } from './flow.ts';

const say = { pool: (kind: string) => `~${kind}`, like: 'Like it', chanOf: 'This channel' };
const wish = (part: Partial<Wish> = {}): Wish => ({ kind: 'shorts', pool: null, own: '', near: null, region: 'auto', order: 'newest', ...part });
const of = (part: Partial<Wish>, playing: string | null = 'eRsGyueVLvQ') => flowOf(wish(part), playing, say);

describe('what is to keep coming', () => {
  it('is nothing before something is chosen', () => {
    expect(of({})).toBeNull();
    expect(of({ own: '  ' })).toBeNull();
  });

  it('a topic, in a country', () => {
    expect(of({ pool: 'music' })).toEqual({ label: '~music', source: { kind: 'pool', pool: 'music', region: 'auto' } });
    expect(of({ pool: 'music', region: 'JP' })?.source).toEqual({ kind: 'pool', pool: 'music', region: 'JP' });
  });

  it('own words go together with a topic and a country, in one search', () => {
    expect(of({ own: 'hay', pool: 'music', region: 'JP' })).toEqual({ label: '~music · hay · 🇯🇵', source: { kind: 'topic', q: 'hay', pool: 'music', region: 'JP' } });
    expect(of({ own: 'hay' })).toEqual({ label: 'hay', source: { kind: 'topic', q: 'hay', region: 'auto' } });
  });

  it('a channel or a link counts as it is', () => {
    expect(of({ own: '@Blender', pool: 'music', region: 'JP' })).toEqual({ label: '@Blender', source: { kind: 'channel', c: '@Blender' } });
    expect(of({ own: 'https://youtu.be/aqz-KE-bpKQ' })).toEqual({ label: 'Like it', source: { kind: 'like', id: 'aqz-KE-bpKQ' } });
    // The order is asked for with long videos only, as on the site.
    expect(of({ own: '@Blender', order: 'popular' })?.source).toEqual({ kind: 'channel', c: '@Blender' });
    expect(of({ own: '@Blender', order: 'popular', kind: 'videos' })?.source).toEqual({ kind: 'channel', c: '@Blender', order: 'popular' });
  });

  it('what is on now can lead on, as long as it is on', () => {
    expect(of({ near: 'like', own: 'hay' })).toEqual({ label: 'Like it', source: { kind: 'like', id: 'eRsGyueVLvQ' } });
    expect(of({ near: 'chanOf', kind: 'videos', order: 'random' })).toEqual({ label: 'This channel', source: { kind: 'chanOf', id: 'eRsGyueVLvQ', order: 'random' } });
    expect(of({ near: 'like' }, null)).toBeNull();
  });

  it('asks for a country and an order only where they change something', () => {
    const [topic, channel, near] = [wish({ pool: 'music' }), wish({ own: '@Blender', kind: 'videos' }), wish({ near: 'like' })];
    expect([topic, channel, near].map(hasLand)).toEqual([true, false, false]);
    expect([topic, channel, near, wish({ near: 'chanOf', kind: 'videos' }), wish({ own: '@Blender' })].map(hasOrder)).toEqual([false, true, false, true, false]);
  });

  it('knows what runs already', () => {
    const feed = { kind: 'shorts', label: '~music', source: { kind: 'pool', pool: 'music', region: 'auto' }, paused: false, by: 'a', steers: 0 } as const;
    expect([runs(feed, wish({ pool: 'music' }), of({ pool: 'music' })), runs(feed, wish({ pool: 'music', kind: 'videos' }), of({ pool: 'music', kind: 'videos' })), runs(feed, wish({ pool: 'sports' }), of({ pool: 'sports' })), runs(null, wish(), null)]).toEqual([true, false, false, false]);
    // Without a country it is one's own, too.
    expect(runs({ ...feed, source: { kind: 'pool', pool: 'music' } }, wish({ pool: 'music' }), of({ pool: 'music' }))).toBe(true);
  });

  it('begins with what runs', () => {
    const feed = { label: 'x', paused: false, by: 'a', steers: 0 };
    expect(wishOf(null, 'videos')).toEqual(wish({ kind: 'videos' }));
    expect(wishOf({ ...feed, kind: 'videos', source: { kind: 'topic', q: 'hay', pool: 'music', region: 'JP' } }, 'shorts')).toEqual(wish({ kind: 'videos', own: 'hay', pool: 'music', region: 'JP' }));
    expect(wishOf({ ...feed, kind: 'shorts', source: { kind: 'pool', pool: 'music', region: 'world' } }, 'videos')).toEqual(wish({ pool: 'music', region: 'world' }));
    expect(wishOf({ ...feed, kind: 'videos', source: { kind: 'channel', c: '@Blender', order: 'random' } }, 'shorts')).toEqual(wish({ kind: 'videos', own: '@Blender', order: 'random' }));
    expect(wishOf({ ...feed, kind: 'shorts', source: { kind: 'like', id: 'aqz-KE-bpKQ' } }, 'videos')).toEqual(wish());
  });
});
