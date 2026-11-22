import { describe, expect, it } from 'vitest';
import { parseVimeoMessage, vimeoCommand, vimeoPlayFailure } from './vimeo-protocol.ts';

// Card SRC3-fix1: the Vimeo embed's wire format, as Vimeo's own player.js speaks it.
describe('vimeo protocol', () => {
  it('sends calls the way player.js does (value {} for play / pause, none for getters and ping)', () => {
    expect(vimeoCommand('play')).toEqual({ method: 'play', value: {} });
    expect(vimeoCommand('pause')).toEqual({ method: 'pause', value: {} });
    expect(vimeoCommand('getDuration')).toEqual({ method: 'getDuration' });
    expect(vimeoCommand('ping')).toEqual({ method: 'ping' });
    expect(vimeoCommand('setCurrentTime', 12.5)).toEqual({ method: 'setCurrentTime', value: 12.5 });
    expect(vimeoCommand('addEventListener', 'play')).toEqual({ method: 'addEventListener', value: 'play' });
    expect(vimeoCommand('setMuted', false)).toEqual({ method: 'setMuted', value: false });
  });

  it('takes both the "ready" event and the answer to our ping as ready', () => {
    expect(parseVimeoMessage({ event: 'ready' })).toEqual({ kind: 'ready' });
    expect(parseVimeoMessage('{"event":"ready","player_id":"x"}')).toEqual({ kind: 'ready' });
    expect(parseVimeoMessage({ method: 'ping' })).toEqual({ kind: 'ready' });
    expect(parseVimeoMessage('{"method":"ping"}')).toEqual({ kind: 'ready' });
  });

  it('reads events, answers and errors from objects and JSON strings, and drops junk', () => {
    expect(parseVimeoMessage('{"event":"play","data":{"seconds":3,"duration":60}}')).toEqual({ kind: 'event', name: 'play', info: { seconds: 3, duration: 60 } });
    expect(parseVimeoMessage({ event: 'pause' })).toEqual({ kind: 'event', name: 'pause', info: {} });
    expect(parseVimeoMessage({ method: 'getDuration', value: 61 })).toEqual({ kind: 'answer', method: 'getDuration', value: 61 });
    expect(parseVimeoMessage({ event: 'error', data: { name: 'NotAllowedError', message: 'no', method: 'play' } })).toEqual({
      kind: 'event',
      name: 'error',
      info: { name: 'NotAllowedError', message: 'no', method: 'play' },
    });
    expect(parseVimeoMessage('not json')).toBeNull();
    expect(parseVimeoMessage(null)).toBeNull();
    expect(parseVimeoMessage(42)).toBeNull();
    expect(parseVimeoMessage({ other: 1 })).toBeNull();
  });

  it('calls only the browser refusal "blocked"; a locked video is an error; anything else is asked again', () => {
    expect(vimeoPlayFailure({ name: 'NotAllowedError', method: 'play' })).toBe('blocked');
    expect(vimeoPlayFailure({ name: 'PasswordError', method: 'play' })).toBe('error');
    expect(vimeoPlayFailure({ name: 'PrivacyError', method: 'play' })).toBe('error');
    expect(vimeoPlayFailure({ name: 'Error', method: 'play' })).toBe('retry');
    expect(vimeoPlayFailure({ name: 'AbortError', method: 'play' })).toBe('retry');
    expect(vimeoPlayFailure({})).toBe('retry');
  });
});
