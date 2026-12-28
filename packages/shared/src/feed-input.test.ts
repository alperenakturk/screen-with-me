import { describe, expect, it } from 'vitest';
import { landFlag, readOwnFeed } from './feed-input.ts';

describe('what somebody types for a feed', () => {
  it('knows a channel, a video and words', () => {
    expect(readOwnFeed('  @Blender ')).toEqual({ kind: 'channel', c: '@Blender', name: '@Blender' });
    expect(readOwnFeed('https://www.youtube.com/channel/UCSMOQeBJ2RAnuFungnQOxLg')).toEqual({ kind: 'channel', c: 'UCSMOQeBJ2RAnuFungnQOxLg', name: null });
    expect(readOwnFeed('https://youtu.be/eRsGyueVLvQ')).toEqual({ kind: 'like', id: 'eRsGyueVLvQ' });
    expect(readOwnFeed('funny   cats')).toEqual({ kind: 'topic', q: 'funny cats' });
    expect(readOwnFeed('x'.repeat(200))).toEqual({ kind: 'topic', q: 'x'.repeat(80) });
    expect(readOwnFeed('   ')).toBeNull();
  });

  it('writes a country as its flag', () => {
    expect([landFlag('auto'), landFlag('world'), landFlag('JP')]).toEqual(['', '🌐', '🇯🇵']);
  });
});
