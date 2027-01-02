import { beforeEach, describe, expect, it } from 'vitest';
import type { Media } from '@swm/shared/protocol';
import { filmPlace, pageName, playableOf, watchPage, whereFrom } from './playable.ts';

const youtube: Media = { kind: 'youtube', id: 'aqz-KE-bpKQ' };
const vimeo: Media = { kind: 'vimeo', id: '76979871' };
const radio: Media = { kind: 'radio', url: 'https://radio.example/live' };
const file: Media = { kind: 'html5', url: 'https://films.example/night/Night%20Train.mp4?x=1' };

describe('what this phone can play', () => {
  it('YouTube shares one page, every other film has one of its own', () => {
    expect(playableOf(youtube)).toEqual({ name: 'aqz-KE-bpKQ', page: 'youtube', film: null });
    expect(playableOf(vimeo)).toEqual({ name: 'vimeo:76979871', page: 'vimeo:76979871', film: vimeo });
    expect(playableOf({ ...vimeo, hash: 'abcdef12' } as Media)?.name).toBe('vimeo:76979871:abcdef12');
    expect(playableOf(file)).toEqual({ name: (file as { url: string }).url, page: (file as { url: string }).url, film: file });
    expect(playableOf(radio)).toEqual({ name: 'radio:https://radio.example/live', page: 'radio:https://radio.example/live', film: radio });
    for (const media of [youtube, vimeo, file, radio]) expect(pageName(playableOf(media)!.name)).toBe(playableOf(media)!.page);
  });

  it('leaves out what it cannot show as it should be', () => {
    for (const media of [
      null, undefined, { kind: 'test' }, { kind: 'page', url: 'https://films.example/night' }, { kind: 'html5', url: 'http://films.example/a.mp4' },
      { kind: 'tiktok', id: '7000000000000000000' }, { kind: 'soundcloud', user: 'sam', track: 'song' }, { kind: 'twitch', video: '123' }, { kind: 'live', site: 'kick', channel: 'sam' }, { kind: 'radio', url: 'http://radio.example/live' },
    ] as (Media | null | undefined)[]) expect(playableOf(media), JSON.stringify(media)).toBeNull();
  });
});

describe('where a film comes from', () => {
  it('is said in a word, and where its own page is', () => {
    expect(whereFrom(vimeo)).toBe('Vimeo');
    expect(whereFrom(file)).toBe('films.example');
    expect(whereFrom(radio)).toBe('radio.example');
    expect(watchPage(radio)).toBeNull();
    expect(whereFrom(youtube)).toBe('YouTube');
    expect(watchPage(youtube)).toBe('https://www.youtube.com/watch?v=aqz-KE-bpKQ');
    expect(watchPage({ ...vimeo, hash: 'abcdef12' } as Media)).toBe('https://vimeo.com/76979871/abcdef12');
    expect(watchPage(file)).toBeNull();
  });
});

describe('a file somebody else picked', () => {
  let place: ReturnType<typeof filmPlace>;
  beforeEach(() => { place = filmPlace(); });

  it('waits for my yes, once for each place it comes from', () => {
    expect(place.waits(file)).toBe('films.example');
    place.yes(file);
    expect(place.waits(file)).toBeNull();
    expect(place.waits({ kind: 'html5', url: 'https://films.example/other.mp4' })).toBeNull();
    expect(place.waits({ kind: 'html5', url: 'https://films.example.evil.example/other.mp4' })).toBe('films.example.evil.example');
    expect(place.waits({ kind: 'html5', url: 'https://films.example:8443/other.mp4' })).toBe('films.example:8443');
  });

  it('asks for a radio station too: it plays from its own address', () => {
    expect(place.waits(radio)).toBe('radio.example');
    place.yes(radio);
    expect(place.waits(radio)).toBeNull();
  });

  it('tells whoever shows it that I said yes, and nobody who left', () => {
    let told = 0;
    const leave = place.subscribe(() => { told += 1; });
    place.yes(vimeo);
    place.yes(file);
    place.yes(file);
    expect(told).toBe(1);
    leave();
    place.yes({ kind: 'html5', url: 'https://other.example/a.mp4' });
    expect(told).toBe(1);
  });

  it('is not asked for YouTube and Vimeo, or where nothing is on', () => {
    for (const media of [youtube, vimeo, null, undefined]) expect(place.waits(media)).toBeNull();
  });
});
