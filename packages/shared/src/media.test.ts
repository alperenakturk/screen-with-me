import { describe, expect, it } from 'vitest';
import { isAudioFileUrl, isKickPage, isHlsUrl, parseStream, parseSoundCloud, soundcloudPage, isTikTokHop, isTikTokShortLink, parseMediaInput, parseMediaList, parseTikTok, parseVimeo, sameMedia, samePage, sharedLink, TIKTOK_SHORT_MAX, parsePlaylist, musicList } from './media.ts';
import { cleanMedia, countdownMedia, isValidMedia, maxRateFor } from './protocol.ts';

describe('samePage', () => {
  it('ignores the #fragment and a trailing slash', () => {
    expect(samePage('https://a.example/x/', 'https://a.example/x#swm=abcd')).toBe(true);
    expect(samePage('https://a.example/x?ep=1', 'https://a.example/x?ep=2')).toBe(false);
    expect(samePage('https://a.example/x', 'https://b.example/x')).toBe(false);
  });
});

describe('parseMediaInput', () => {
  it.each([
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://youtube.com/watch?v=dQw4w9WgXcQ&t=42s&list=abc', 'dQw4w9WgXcQ'],
    ['https://m.youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://youtu.be/dQw4w9WgXcQ?si=xyz', 'dQw4w9WgXcQ'],
    ['https://www.youtube.com/embed/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['https://www.youtube.com/live/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ['  dQw4w9WgXcQ  ', 'dQw4w9WgXcQ'],
  ])('%s → YouTube %s', (input, id) => {
    expect(parseMediaInput(input)).toEqual({ kind: 'youtube', id });
  });

  it('marks Shorts links as vertical (short)', () => {
    expect(parseMediaInput('https://www.youtube.com/shorts/dQw4w9WgXcQ')).toEqual({ kind: 'youtube', id: 'dQw4w9WgXcQ', short: true });
    expect(parseMediaInput('youtube.com/shorts/dQw4w9WgXcQ?feature=share')).toEqual({ kind: 'youtube', id: 'dQw4w9WgXcQ', short: true });
  });

  it('accepts direct video links', () => {
    expect(parseMediaInput('https://example.com/movie.mp4')).toEqual({
      kind: 'html5',
      url: 'https://example.com/movie.mp4',
    });
    expect(parseMediaInput('https://cdn.example.com/a/b/clip.WEBM?token=1')).toMatchObject({ kind: 'html5' });
  });

  it('plays SoundCloud track links in SoundCloud\'s widget (card SRC3)', () => {
    expect(parseMediaInput('https://soundcloud.com/some-artist/a-track')).toEqual({ kind: 'soundcloud', user: 'some-artist', track: 'a-track' });
    expect(parseMediaInput('m.soundcloud.com/some_artist/a-track?in=x/sets/y')).toEqual({ kind: 'soundcloud', user: 'some_artist', track: 'a-track' });
    expect(parseMediaInput('https://soundcloud.com/a/b/s-AbC123x')).toEqual({ kind: 'soundcloud', user: 'a', track: 'b', secret: 's-AbC123x' });
    // Profiles, sets, likes and SoundCloud's own pages are not tracks: they stay pages.
    for (const link of ['https://soundcloud.com/some-artist', 'https://soundcloud.com/some-artist/sets/mix', 'https://soundcloud.com/some-artist/likes', 'https://soundcloud.com/discover/sets/x', 'https://soundcloud.com/a/b/c']) {
      expect(parseMediaInput(link)?.kind).toBe('page');
    }
    expect(parseSoundCloud(new URL('https://example.com/a/b'))).toBeNull();
    expect(soundcloudPage({ user: 'a', track: 'b', secret: 's-xyz' })).toBe('https://soundcloud.com/a/b/s-xyz');
    expect(cleanMedia({ kind: 'soundcloud', user: 'a', track: 'b', secret: 'bad', extra: 1 })).toEqual({ kind: 'soundcloud', user: 'a', track: 'b' });
    expect(cleanMedia({ kind: 'soundcloud', user: 'a/b', track: 'b' })).toBeNull();
    expect(maxRateFor({ kind: 'soundcloud', user: 'a', track: 'b' })).toBe(1);
    expect(countdownMedia({ kind: 'soundcloud', user: 'a', track: 'b' })).toBe(true);
    expect(sameMedia({ kind: 'soundcloud', user: 'a', track: 'b' }, { kind: 'soundcloud', user: 'a', track: 'b', secret: 's-123' })).toBe(true);
    const list = parseMediaList('https://soundcloud.com/a/b soundcloud.com/c/d');
    expect(list.media.map((m) => m.kind)).toEqual(['soundcloud', 'soundcloud']);
  });

  it('reads Twitch broadcasts, clips and live channels, and Kick live channels (card SRC3)', () => {
    expect(parseMediaInput('https://www.twitch.tv/videos/2245001234?t=1h2m3s')).toEqual({ kind: 'twitch', video: '2245001234' });
    expect(parseMediaInput('https://player.twitch.tv/?video=v123456&parent=example.com')).toEqual({ kind: 'twitch', video: '123456' });
    expect(parseMediaInput('https://clips.twitch.tv/FunnyClipSlug-abc_123')).toEqual({ kind: 'twitch', clip: 'FunnyClipSlug-abc_123' });
    expect(parseMediaInput('https://www.twitch.tv/somechannel/clip/FunnyClipSlug')).toEqual({ kind: 'twitch', clip: 'FunnyClipSlug' });
    expect(parseMediaInput('https://clips.twitch.tv/embed?clip=FunnyClipSlug&parent=x')).toEqual({ kind: 'twitch', clip: 'FunnyClipSlug' });
    expect(parseMediaInput('twitch.tv/somechannel')).toEqual({ kind: 'live', site: 'twitch', channel: 'somechannel' });
    expect(parseMediaInput('https://m.twitch.tv/somechannel')).toEqual({ kind: 'live', site: 'twitch', channel: 'somechannel' });
    expect(parseMediaInput('https://kick.com/some-channel')).toEqual({ kind: 'live', site: 'kick', channel: 'some-channel' });
    expect(parseMediaInput('https://player.kick.com/some_channel')).toEqual({ kind: 'live', site: 'kick', channel: 'some_channel' });
    // The sites' own pages, lists and Kick's past broadcasts stay pages.
    for (const link of ['https://www.twitch.tv/directory', 'https://www.twitch.tv/somechannel/videos', 'https://kick.com/video/abc-123', 'https://kick.com/categories', 'https://www.twitch.tv/videos/abc']) {
      expect(parseMediaInput(link)?.kind).toBe('page');
    }
    expect(parseStream(new URL('https://example.com/videos/1'))).toBeNull();
    expect(cleanMedia({ kind: 'twitch', video: '12', clip: 'x' })).toEqual({ kind: 'twitch', video: '12' });
    expect(cleanMedia({ kind: 'live', site: 'youtube', channel: 'x' })).toBeNull();
    expect(cleanMedia({ kind: 'live', site: 'kick', channel: 'a b' })).toBeNull();
    expect(maxRateFor({ kind: 'twitch', video: '1' })).toBe(1);
    expect(countdownMedia({ kind: 'live', site: 'kick', channel: 'x' })).toBe(false);
    expect(sameMedia({ kind: 'live', site: 'kick', channel: 'x' }, { kind: 'live', site: 'twitch', channel: 'x' })).toBe(false);
    expect(sameMedia({ kind: 'twitch', video: '1' }, { kind: 'twitch', video: '1' })).toBe(true);
    expect(parseMediaList('twitch.tv/videos/1 https://kick.com/abc').media.map((m) => m.kind)).toEqual(['twitch', 'live']);
  });

  it('plays audio file links on the site too (card SRC3)', () => {
    for (const ext of ['mp3', 'm4a', 'aac', 'oga', 'opus', 'flac', 'wav', 'MP3']) {
      expect(parseMediaInput(`https://cdn.example.com/music/track.${ext}?x=1`)).toMatchObject({ kind: 'html5' });
    }
    expect(isAudioFileUrl('https://cdn.example.com/a/song.flac')).toBe(true);
    expect(isAudioFileUrl('https://cdn.example.com/a/movie.mp4')).toBe(false);
    expect(isAudioFileUrl('not a url')).toBe(false);
    expect(parseMediaInput('https://example.com/mp3-player')).toMatchObject({ kind: 'page' });
    // HLS streams (card SRC3) are the html5 kind too.
    expect(parseMediaInput('https://cdn.example.com/live/index.M3U8?token=x')).toMatchObject({ kind: 'html5' });
    expect(isHlsUrl('https://cdn.example.com/a/master.m3u8')).toBe(true);
    expect(isHlsUrl('https://cdn.example.com/a/movie.mp4')).toBe(false);
  });

  it('treats any other web address as a page to watch with the extension', () => {
    expect(parseMediaInput('https://film-site.example/dizi/bolum-1')).toEqual({
      kind: 'page',
      url: 'https://film-site.example/dizi/bolum-1',
    });
    expect(parseMediaInput('film-site.example/izle')).toMatchObject({ kind: 'page', url: 'https://film-site.example/izle' });
  });

  it.each(['', 'hello world', 'merhaba', 'https://www.youtube.com/watch?v=short', 'https://www.youtube.com/', 'javascript:alert(1)', 'ftp://x.example/a'])(
    'rejects %j',
    (input) => {
      expect(parseMediaInput(input)).toBeNull();
    },
  );
});

describe('sameMedia', () => {
  it('compares by content', () => {
    expect(sameMedia({ kind: 'youtube', id: 'a' }, { kind: 'youtube', id: 'a' })).toBe(true);
    expect(sameMedia({ kind: 'youtube', id: 'a' }, { kind: 'youtube', id: 'b' })).toBe(false);
    expect(sameMedia(null, null)).toBe(true);
    expect(sameMedia(null, { kind: 'html5', url: 'x' })).toBe(false);
  });
});

describe('parseMediaList', () => {
  it('reads many links separated by spaces, new lines or commas', () => {
    const { media, skipped } = parseMediaList('https://youtu.be/aaaaaaaaaaa\nhttps://www.youtube.com/shorts/bbbbbbbbbbb, https://cdn.example/v.mp4');
    expect(media).toEqual([
      { kind: 'youtube', id: 'aaaaaaaaaaa' },
      { kind: 'youtube', id: 'bbbbbbbbbbb', short: true },
      { kind: 'html5', url: 'https://cdn.example/v.mp4' },
    ]);
    expect(skipped).toBe(0);
  });

  it('drops duplicates and film pages', () => {
    const { media, skipped } = parseMediaList('https://youtu.be/aaaaaaaaaaa https://youtu.be/aaaaaaaaaaa https://film.example/watch https://youtu.be/ccccccccccc');
    expect(media.map((m) => (m.kind === 'youtube' ? m.id : m.kind))).toEqual(['aaaaaaaaaaa', 'ccccccccccc']);
    expect(skipped).toBe(1);
  });

  it('keeps searches and single links out', () => {
    expect(parseMediaList('funny cats compilation').media).toEqual([]);
    expect(parseMediaList('programming javascript').media).toEqual([]);
    expect(parseMediaList('https://youtu.be/aaaaaaaaaaa').media).toEqual([]);
  });

  it('stops at the limit', () => {
    const ids = Array.from({ length: 40 }, (_, i) => `https://youtu.be/${String(i).padStart(11, 'x')}`);
    const { media, skipped } = parseMediaList(ids.join(' '));
    expect(media).toHaveLength(30);
    expect(skipped).toBe(10);
  });
});

describe('TikTok links (0.9.91.18)', () => {
  it('reads video links, with the @handle when there is one', () => {
    expect(parseMediaInput('https://www.tiktok.com/@scout2015/video/6718335390845095173')).toEqual({ kind: 'tiktok', id: '6718335390845095173', user: 'scout2015' });
    expect(parseMediaInput('tiktok.com/@a.b_c/video/7234567890123456789?is_from_webapp=1&sender_device=pc')).toEqual({ kind: 'tiktok', id: '7234567890123456789', user: 'a.b_c' });
    expect(parseMediaInput('https://m.tiktok.com/v/6718335390845095173.html')).toEqual({ kind: 'tiktok', id: '6718335390845095173' });
    expect(parseMediaInput('https://www.tiktok.com/embed/v2/6718335390845095173')).toEqual({ kind: 'tiktok', id: '6718335390845095173' });
    expect(parseMediaInput('https://www.tiktok.com/player/v1/6718335390845095173')).toEqual({ kind: 'tiktok', id: '6718335390845095173' });
  });
  it('never turns other TikTok pages into film pages', () => {
    expect(parseMediaInput('https://www.tiktok.com/@scout2015')).toBeNull();
    expect(parseMediaInput('https://www.tiktok.com/foryou')).toBeNull();
  });
  it('knows short share links (the server resolves them)', () => {
    expect(isTikTokShortLink('https://vm.tiktok.com/ZMabc123/')).toBe(true);
    expect(isTikTokShortLink('vt.tiktok.com/ZSxyz789')).toBe(true);
    expect(isTikTokShortLink('https://vm.tiktok.com/')).toBe(false);
    expect(isTikTokShortLink('https://evil.com/vm.tiktok.com/ZMabc123')).toBe(false);
    expect(parseTikTok(new URL('https://www.tiktok.com/@x/video/7000000000000000001'))).toEqual({ kind: 'tiktok', id: '7000000000000000001', user: 'x' });
  });
  it('compares and lists TikTok links like the others', () => {
    expect(sameMedia({ kind: 'tiktok', id: '7000000000000000001' }, { kind: 'tiktok', id: '7000000000000000001', user: 'x' })).toBe(true);
    expect(sameMedia({ kind: 'tiktok', id: '7000000000000000001' }, { kind: 'youtube', id: 'dQw4w9WgXcQ' })).toBe(false);
    const list = parseMediaList('https://www.tiktok.com/@a/video/7000000000000000001 https://youtu.be/dQw4w9WgXcQ');
    expect(list.media.map((m) => m.kind)).toEqual(['tiktok', 'youtube']);
  });
  it('keeps TikTok short share links in a list, in order, for the server to follow', () => {
    const list = parseMediaList('https://vm.tiktok.com/ZMabc123/ https://youtu.be/dQw4w9WgXcQ vt.tiktok.com/ZSxyz789 https://vm.tiktok.com/ZMabc123/');
    expect(list.items).toEqual(['https://vm.tiktok.com/ZMabc123/', { kind: 'youtube', id: 'dQw4w9WgXcQ' }, 'vt.tiktok.com/ZSxyz789']);
    expect(list.media).toEqual([{ kind: 'youtube', id: 'dQw4w9WgXcQ' }]);
    expect(parseMediaList('https://vm.tiktok.com/ZMabc123/ https://vm.tiktok.com/ZMabc456/').items).toHaveLength(2);
    const many = Array.from({ length: 12 }, (_, i) => `https://vm.tiktok.com/ZMabc${String(i).padStart(3, '0')}/`);
    const capped = parseMediaList(many.join(' '));
    expect(capped.items).toHaveLength(TIKTOK_SHORT_MAX);
    expect(capped.skipped).toBe(12 - TIKTOK_SHORT_MAX);
    expect(parseMediaList('https://vm.tiktok.com/ZMabc123/').items).toEqual([]);
  });
  it('validates TikTok media and its speed', () => {
    expect(isValidMedia({ kind: 'tiktok', id: '123' })).toBe(false);
    expect(cleanMedia({ kind: 'tiktok', id: '7000000000000000001', user: 'bad user!' })).toEqual({ kind: 'tiktok', id: '7000000000000000001' });
    expect(maxRateFor({ kind: 'tiktok', id: '7000000000000000001' })).toBe(1);
    expect(maxRateFor({ kind: 'youtube', id: 'dQw4w9WgXcQ' })).toBe(2);
  });
});

describe('Vimeo links (card P1)', () => {
  it('reads video links, with the unlisted hash when there is one', () => {
    expect(parseMediaInput('https://vimeo.com/76979871')).toEqual({ kind: 'vimeo', id: '76979871' });
    expect(parseMediaInput('vimeo.com/76979871/')).toEqual({ kind: 'vimeo', id: '76979871' });
    expect(parseMediaInput('https://www.vimeo.com/76979871?share=copy')).toEqual({ kind: 'vimeo', id: '76979871' });
    expect(parseMediaInput('https://vimeo.com/123456789/abcdef1234')).toEqual({ kind: 'vimeo', id: '123456789', hash: 'abcdef1234' });
    expect(parseMediaInput('https://vimeo.com/channels/staffpicks/76979871')).toEqual({ kind: 'vimeo', id: '76979871' });
    expect(parseMediaInput('https://vimeo.com/groups/shortfilms/videos/76979871')).toEqual({ kind: 'vimeo', id: '76979871' });
    expect(parseMediaInput('https://vimeo.com/showcase/1234/video/76979871')).toEqual({ kind: 'vimeo', id: '76979871' });
    expect(parseMediaInput('https://player.vimeo.com/video/76979871')).toEqual({ kind: 'vimeo', id: '76979871' });
    expect(parseMediaInput('https://player.vimeo.com/video/123456789?h=abcdef1234&badge=0')).toEqual({ kind: 'vimeo', id: '123456789', hash: 'abcdef1234' });
    expect(parseVimeo(new URL('https://evil.com/76979871'))).toBeNull();
  });
  it('leaves other Vimeo pages as film pages', () => {
    expect(parseMediaInput('https://vimeo.com/staffpicks')?.kind).toBe('page');
    expect(parseMediaInput('https://vimeo.com/showcase/1234')?.kind).toBe('page');
    expect(parseMediaInput('https://vimeo.com/123/not-a-hash!')?.kind).toBe('page');
  });
  it('is validated, compared, listed, 1× and counted down like a normal video', () => {
    expect(cleanMedia({ kind: 'vimeo', id: '76979871', hash: 'abcdef12', extra: 1 })).toEqual({ kind: 'vimeo', id: '76979871', hash: 'abcdef12' });
    expect(cleanMedia({ kind: 'vimeo', id: '76979871', hash: '<script>' })).toEqual({ kind: 'vimeo', id: '76979871' });
    expect(isValidMedia({ kind: 'vimeo', id: 'abc' })).toBe(false);
    expect(isValidMedia({ kind: 'vimeo', id: '1234567890123' })).toBe(false);
    expect(sameMedia({ kind: 'vimeo', id: '1' }, { kind: 'vimeo', id: '1', hash: 'abcdef' })).toBe(true);
    expect(sameMedia({ kind: 'vimeo', id: '1' }, { kind: 'tiktok', id: '1' })).toBe(false);
    expect(parseMediaList('https://vimeo.com/1 vimeo.com/2 https://youtu.be/dQw4w9WgXcQ').media).toHaveLength(3);
    expect(maxRateFor({ kind: 'vimeo', id: '1' })).toBe(1);
    expect(countdownMedia({ kind: 'vimeo', id: '1' })).toBe(true);
  });
});

describe('isTikTokHop', () => {
  it('follows only https TikTok addresses on the default port without user-info', () => {
    expect(isTikTokHop(new URL('https://www.tiktok.com/@a/video/123'))).toBe(true);
    expect(isTikTokHop(new URL('https://vm.tiktok.com/ZMabc/'))).toBe(true);
    expect(isTikTokHop(new URL('http://www.tiktok.com/@a/video/123'))).toBe(false);
    expect(isTikTokHop(new URL('https://www.tiktok.com:8443/x'))).toBe(false);
    expect(isTikTokHop(new URL('https://user:pw@www.tiktok.com/x'))).toBe(false);
    expect(isTikTokHop(new URL('https://tiktok.com.evil.example/x'))).toBe(false);
    expect(isTikTokHop(new URL('https://nottiktok.com/x'))).toBe(false);
  });
});

describe('sharedLink (PWA1 share target)', () => {
  it('takes the url field first, then a link inside the text', () => {
    expect(sharedLink('https://youtu.be/abc123', 'Look https://example.com/x')).toBe('https://youtu.be/abc123');
    expect(sharedLink(null, 'Funny cat video https://youtu.be/abc123?si=xyz', 'Funny cat')).toBe('https://youtu.be/abc123?si=xyz');
    expect(sharedLink('', 'watch this: https://www.youtube.com/watch?v=abc123).', null)).toBe('https://www.youtube.com/watch?v=abc123');
  });
  it('returns null without an http(s) link', () => {
    expect(sharedLink(null, 'just some words', 'title')).toBeNull();
    expect(sharedLink('javascript:alert(1)', 'ftp://x.y/z')).toBeNull();
    expect(sharedLink(`https://example.com/${'a'.repeat(2100)}`)).toBeNull();
  });
  it('stays fast on long runs of closing punctuation', () => {
    const start = Date.now();
    expect(sharedLink(`https://example.com/x${'!'.repeat(50_000)}y`)).toBe('https://example.com/x');
    expect(sharedLink(`see https://example.com/x${'!'.repeat(3000)}`)).toBe('https://example.com/x');
    expect(Date.now() - start).toBeLessThan(200);
  });
});

describe('YouTube Music playlists and albums (card CR2)', () => {
  it('reads the list id of a YouTube Music or YouTube playlist link, an album share link too', () => {
    expect(parsePlaylist('https://music.youtube.com/playlist?list=PLabcdefghijklmnop')).toBe('PLabcdefghijklmnop');
    expect(parsePlaylist('music.youtube.com/playlist?list=OLAK5uy_kAbCdEfGhIjKlMnOpQrStUvWxYz012345&si=xyz')).toBe('OLAK5uy_kAbCdEfGhIjKlMnOpQrStUvWxYz012345');
    expect(parsePlaylist('https://www.youtube.com/playlist?list=PLabcdefghijklmnop')).toBe('PLabcdefghijklmnop');
  });
  it('a video inside a list stays that video; mixes, private lists and other sites are not playlists', () => {
    expect(parsePlaylist('https://music.youtube.com/watch?v=dQw4w9WgXcQ&list=PLabcdefghijklmnop')).toBeNull();
    expect(parseMediaInput('https://music.youtube.com/watch?v=dQw4w9WgXcQ&list=PLabcdefghijklmnop')).toEqual({ kind: 'youtube', id: 'dQw4w9WgXcQ' });
    expect(parsePlaylist('https://www.youtube.com/playlist?list=RDdQw4w9WgXcQ')).toBeNull();
    expect(parsePlaylist('https://www.youtube.com/playlist?list=WL')).toBeNull();
    expect(parsePlaylist('https://music.youtube.com/playlist?list=LM')).toBeNull();
    expect(parsePlaylist('https://example.com/playlist?list=PLabcdefghijklmnop')).toBeNull();
    expect(parsePlaylist('funny cats')).toBeNull();
  });
});

describe('isKickPage (card SRC4)', () => {
  it('knows a Kick past broadcast or clip, not a channel or another site', () => {
    expect(isKickPage('https://kick.com/video/7f3a5b1c-1234-4cde-9abc-1234567890ab')).toBe(true);
    expect(isKickPage('https://kick.com/sample/videos/7f3a5b1c-1234-4cde-9abc-1234567890ab')).toBe(true);
    expect(isKickPage('https://kick.com/sample/clips/clip_01HABCDEF')).toBe(true);
    expect(isKickPage('https://kick.com/sample?clip=clip_01HABCDEF')).toBe(true);
    expect(isKickPage('https://kick.com/sample')).toBe(false);
    expect(isKickPage('https://example.com/video/1')).toBe(false);
    expect(parseMediaInput('https://kick.com/sample/videos/7f3a5b1c-1234-4cde-9abc-1234567890ab')?.kind).toBe('page');
  });
});

describe('musicList (card MUS2)', () => {
  it.each([
    ['https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M?si=abc123', 'Spotify'],
    ['open.spotify.com/album/4aawyAB9vmqN3uQ7FjRGTy', 'Spotify'],
    ['https://open.spotify.com/intl-tr/playlist/37i9dQZF1DXcBWIGoYBM5M', 'Spotify'],
    ['https://spotify.link/AbCdEf123', 'Spotify'],
    ['spotify:playlist:37i9dQZF1DXcBWIGoYBM5M', 'Spotify'],
    ['https://music.apple.com/us/playlist/todays-hits/pl.f4d106fed2bd41149aaacabb233eb5eb', 'Apple Music'],
    ['https://music.apple.com/tr/album/some-album/1440857781', 'Apple Music'],
    ['https://music.apple.com/library/playlist/p.AbCdEf', 'Apple Music'],
    ['https://tidal.com/browse/playlist/0a3b2c1d-1111-2222-3333-444455556666', 'TIDAL'],
    ['https://listen.tidal.com/album/123456789', 'TIDAL'],
    ['https://tidal.com/playlist/0a3b2c1d-1111-2222-3333-444455556666', 'TIDAL'],
    ['https://www.deezer.com/en/playlist/1234567', 'Deezer'],
    ['https://www.deezer.com/tr/album/302127', 'Deezer'],
    ['deezer.com/playlist/1234567', 'Deezer'],
    ['https://link.deezer.com/s/30abcXYZ', 'Deezer'],
    ['https://deezer.page.link/AbC123', 'Deezer'],
  ])('%s → %s', (link, service) => expect(musicList(link)).toBe(service));

  it.each([
    'https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC',
    'https://open.spotify.com/',
    'https://music.youtube.com/playlist?list=PLabc',
    'https://www.deezer.com/en/track/3135556',
    'https://www.deezer.com/en/',
    'https://music.apple.com/us/song/x/123',
    'my spotify playlist',
    'https://open.spotify.com/playlist/37i9 and more',
  ])('%s is not a music-service list', (link) => expect(musicList(link)).toBeNull());

  it('a YouTube Music playlist still queues as a playlist', () => expect(parsePlaylist('https://music.youtube.com/playlist?list=PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG')).toBe('PLx0sYbCqOb8TBPRdmBHs5Iftvv9TPboYG'));
});
