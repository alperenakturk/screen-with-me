import { describe, expect, it } from 'vitest';
import { cleanFilmCamSignal, FILM_CAM_MAX_SDP, FILM_CAM_MAX_TRACKS } from './film-cam.ts';

describe('CAM-FILM: the film cameras link messages', () => {
  it('keeps the known kinds as clean copies', () => {
    expect(cleanFilmCamSignal({ kind: 'ask', extra: 1 })).toEqual({ kind: 'ask' });
    expect(cleanFilmCamSignal({ kind: 'hello', peer: 'p1abc' })).toEqual({ kind: 'hello', peer: 'p1abc' });
    expect(cleanFilmCamSignal({ kind: 'offer', peer: 'p1', sdp: 'v=0\r\n' })).toEqual({ kind: 'offer', peer: 'p1', sdp: 'v=0\r\n' });
    expect(cleanFilmCamSignal({ kind: 'ice', peer: 'p1', candidate: 'candidate:1 1 udp 1 1.2.3.4 5 typ host', mid: '0', index: 0 })).toEqual({ kind: 'ice', peer: 'p1', candidate: 'candidate:1 1 udp 1 1.2.3.4 5 typ host', mid: '0', index: 0 });
    expect(cleanFilmCamSignal({ kind: 'ice', peer: 'p1', candidate: '', mid: null, index: null })).toEqual({ kind: 'ice', peer: 'p1', candidate: '', mid: null, index: null });
    expect(cleanFilmCamSignal({ kind: 'map', peer: 'p1', tracks: [{ mid: '0', member: 'abc123def456' }] })).toEqual({ kind: 'map', peer: 'p1', tracks: [{ mid: '0', member: 'abc123def456' }] });
    expect(cleanFilmCamSignal({ kind: 'map', peer: 'p1', tracks: [{ mid: '1', member: 'm1', me: true, talk: 'yes' }, { mid: '2', member: 'm2', talk: true }] })).toEqual({ kind: 'map', peer: 'p1', tracks: [{ mid: '1', member: 'm1', me: true }, { mid: '2', member: 'm2', talk: true }] });
    expect(cleanFilmCamSignal({ kind: 'shown', peer: 'p1', visible: true, tiles: 2.7 })).toEqual({ kind: 'shown', peer: 'p1', visible: true, tiles: 2 });
    expect(cleanFilmCamSignal({ kind: 'bye', peer: 'p1' })).toEqual({ kind: 'bye', peer: 'p1' });
  });

  it('refuses odd shapes and sizes', () => {
    expect(cleanFilmCamSignal(null)).toBeNull();
    expect(cleanFilmCamSignal({ kind: 'hello' })).toBeNull();
    expect(cleanFilmCamSignal({ kind: 'hello', peer: '<b>' })).toBeNull();
    expect(cleanFilmCamSignal({ kind: 'nope', peer: 'p1' })).toBeNull();
    expect(cleanFilmCamSignal({ kind: 'offer', peer: 'p1', sdp: 'x'.repeat(FILM_CAM_MAX_SDP + 1) })).toBeNull();
    expect(cleanFilmCamSignal({ kind: 'ice', peer: 'p1', candidate: 'x', mid: '<0>', index: 0 })).toBeNull();
    expect(cleanFilmCamSignal({ kind: 'map', peer: 'p1', tracks: [{ mid: '0' }] })).toBeNull();
    expect(cleanFilmCamSignal({ kind: 'map', peer: 'p1', tracks: Array.from({ length: FILM_CAM_MAX_TRACKS + 1 }, (_, i) => ({ mid: String(i), member: 'm' })) })).toBeNull();
  });
});
