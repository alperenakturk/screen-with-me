import { beforeEach, describe, expect, it } from 'vitest';
import { createMessageGate, type MessageGate } from './messages.ts';

const KEY = '0123456789abcdef0123456789abcdef';
const ORIGIN = 'https://com.moviemigo.devclient';
let clock = 1_000_000;
let gate: MessageGate;
const state = { t: 'state', video: 'aqz-KE-bpKQ', state: 1, time: 12.5, duration: 60, rate: 1, loaded: 0.5, at: clock, done: 3, quiet: false };
const text = (message: object, key: unknown = KEY) => JSON.stringify({ key, ...message });

beforeEach(() => { clock = 1_000_000; gate = createMessageGate({ key: KEY, origin: ORIGIN, now: () => clock }); });

describe('messages from the player\'s page', () => {
  it('lets the five kinds through, copied: nothing else in them survives', () => {
    expect(gate.read(text({ t: 'ready' }), ORIGIN)).toEqual({ t: 'ready' });
    expect(gate.read(text({ ...state, room: 'x', key2: 1 }), `${ORIGIN}/`)).toEqual(state);
    expect(gate.read(text({ t: 'error', code: 150, done: 0 }), ORIGIN)).toEqual({ t: 'error', code: 150, done: 0 });
    expect(gate.read(text({ t: 'blocked' }), ORIGIN)).toEqual({ t: 'blocked' });
    expect(gate.read(text({ t: 'opens', video: 'M7lc1UVf-VE', more: 1 }), ORIGIN)).toEqual({ t: 'opens', video: 'M7lc1UVf-VE' });
    expect(gate.refused).toBe(0);
    // A page that says nothing about its sound, or nonsense, counts as one with sound.
    for (const quiet of [undefined, 1, 'yes']) expect(gate.read(text({ ...state, quiet }), ORIGIN)).toEqual(state);
    expect(gate.read(text({ ...state, quiet: true }), ORIGIN)).toEqual({ ...state, quiet: true });
    for (const video of ['../evil', 5, undefined]) expect(gate.read(text({ t: 'opens', video }), ORIGIN)).toBeNull();
  });

  it('a page with one film says nothing about which: that is known here', () => {
    const one = createMessageGate({ key: KEY, origin: ORIGIN, now: () => clock, film: 'https://films.example/a.mp4' });
    const { video: _, ...bare } = state;
    expect(one.read(text(bare), ORIGIN)).toEqual({ ...state, video: 'https://films.example/a.mp4' });
    expect(one.read(text({ ...state, video: 'M7lc1UVf-VE' }), ORIGIN)).toEqual({ ...state, video: 'https://films.example/a.mp4' });
    expect(one.read(text({ t: 'opens', video: 'M7lc1UVf-VE' }), ORIGIN)).toBeNull();
    expect(gate.read(text(bare), ORIGIN)).toBeNull();
  });

  it('refuses every other sender, look-alikes too', () => {
    for (const from of ['https://www.youtube.com', 'https://www.youtube-nocookie.com', `${ORIGIN}.evil.example`, `${ORIGIN}@evil.example`, `${ORIGIN}:8443`, 'http://com.moviemigo.devclient',
      'https://com.moviemigo.devclien', 'null', '', 'about:blank', undefined, null, 7, { toString: () => ORIGIN }]) expect(gate.read(text({ t: 'ready' }), from), String(from)).toBeNull();
    expect(gate.refused).toBe(14);
  });

  it('refuses a message without this page\'s key', () => {
    for (const key of ['', KEY.toUpperCase(), `${KEY}0`, KEY.slice(1), null, 0, [KEY], { KEY }]) expect(gate.read(text({ t: 'ready' }, key), ORIGIN)).toBeNull();
    expect(gate.read(JSON.stringify({ t: 'ready' }), ORIGIN)).toBeNull();
  });

  it('refuses what is not a message', () => {
    for (const data of ['', 'ready', '{', 'null', '[]', '7', undefined, null, 7, { key: KEY, t: 'ready' }, text({}), text({ t: 'open' }), text({ t: '__proto__' }), text({ t: ['ready'] }), text({ t: 'ready', fill: 'x'.repeat(1000) })])
      expect(gate.read(data, ORIGIN), String(data).slice(0, 40)).toBeNull();
  });

  it('refuses numbers that make no sense', () => {
    for (const wrong of [{ time: -1 }, { done: -1 }, { done: 1.5 }, { done: undefined }, { time: 2e9 }, { time: '3' }, { time: null }, { duration: -1 }, { duration: 1e12 }, { video: 'short' }, { video: null }, { video: 'aqz-KE-bpKQ"' }, { rate: 0 }, { rate: 99 }, { loaded: -0.1 }, { loaded: 1.1 }, { loaded: null }, { state: 4 }, { state: 1.5 }, { state: '1' }, { at: clock - 61_000 }, { at: clock + 61_000 }, { at: null }])
      expect(gate.read(text({ ...state, ...wrong }), ORIGIN), JSON.stringify(wrong)).toBeNull();
    // JSON has no NaN; a page can still write a number that overflows.
    expect(gate.read(text(state).replace('12.5', '1e999'), ORIGIN)).toBeNull();
    for (const code of [-1, 1000, 1.5, '150', undefined]) expect(gate.read(text({ t: 'error', code, done: 0 }), ORIGIN)).toBeNull();
  });

  it('takes a channel that has been live for years, and a video that ended', () => {
    for (const fine of [{ time: 1.4e8, duration: 1.4e8 }, { state: 0, time: 60 }, { duration: 0 }]) expect(gate.read(text({ ...state, ...fine }), ORIGIN)).toEqual({ ...state, ...fine });
  });

  it('stops a flood: at most forty in a second, refused ones count too', () => {
    for (let i = 0; i < 20; i++) expect(gate.read(text({ t: 'blocked' }), ORIGIN)).not.toBeNull();
    for (let i = 0; i < 20; i++) gate.read('nonsense', ORIGIN);
    expect(gate.read(text({ t: 'blocked' }), ORIGIN)).toBeNull();
    clock += 1001;
    expect(gate.read(text({ t: 'blocked' }), ORIGIN)).toEqual({ t: 'blocked' });
  });

  it('a stranger who floods cannot silence our own page', () => {
    for (let i = 0; i < 500; i++) gate.read(text({ t: 'blocked' }), 'https://ads.example');
    expect(gate.read(text({ t: 'ready' }), ORIGIN)).toEqual({ t: 'ready' });
  });

  it('goes on when the phone\'s clock is set back', () => {
    for (let i = 0; i < 50; i++) gate.read(text({ t: 'blocked' }), ORIGIN);
    clock -= 3_600_000;
    expect(gate.read(text({ t: 'blocked' }), ORIGIN)).toEqual({ t: 'blocked' });
  });
});
