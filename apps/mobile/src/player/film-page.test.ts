import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { filmPage, type Film } from './film-page.ts';

const vimeo: Film = { kind: 'vimeo', id: '76979871' };
const file: Film = { kind: 'html5', url: 'https://films.example/night-train.mp4' };
const good = { film: vimeo, start: 12.4, key: '0123456789abcdef0123456789abcdef', appId: 'com.moviemigo.devclient' };
const VIMEO = 'https://player.vimeo.com';

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(1_000_000); });
afterEach(() => vi.useRealTimers());

const rulesOf = (html: string) => {
  const policy = html.match(/Content-Security-Policy" content="([^"]+)"/)![1]!;
  return { policy, rules: Object.fromEntries(policy.split(';').map((rule) => rule.trim().split(' ')).map(([name, ...values]) => [name, values])) };
};

it('takes nothing that could write into the page', () => {
  for (const id of ['', '12a', '1'.repeat(13), '1"', undefined as unknown as string]) expect(() => filmPage({ ...good, film: { kind: 'vimeo', id } }), id).toThrow();
  for (const hash of ['x', 'abc"def', 'zzzzzzz', '']) expect(() => filmPage({ ...good, film: { ...vimeo, hash } as Film }), hash).toThrow();
  for (const url of ['', 'http://films.example/a.mp4', 'javascript:alert(1)', 'https://films.example/a b.mp4', `https://films.example/${'a'.repeat(3000)}.mp4`, 'https://']) expect(() => filmPage({ ...good, film: { kind: 'html5', url } }), url).toThrow();
  for (const start of [-1, NaN, Infinity, 1e12]) expect(() => filmPage({ ...good, start })).toThrow();
  expect(() => filmPage({ ...good, key: `${good.key}"` })).toThrow();
  expect(() => filmPage({ ...good, appId: 'com.a"b.c' })).toThrow();
  const html = filmPage({ ...good, film: { kind: 'html5', url: 'https://films.example/</script><script>alert(1)</script>.mp4' } });
  expect(html.match(/<\/script>/g)).toHaveLength(1);
});

it('lets in only Vimeo\'s player, or only the file, and no script but our own', () => {
  const forVimeo = rulesOf(filmPage(good));
  const forFile = rulesOf(filmPage({ ...good, film: file }));
  expect(forVimeo.rules['frame-src']).toEqual([VIMEO]);
  expect(forVimeo.rules['media-src']).toBeUndefined();
  expect(forFile.rules['media-src']).toEqual(['https:']);
  expect(forFile.rules['frame-src']).toBeUndefined();
  for (const { policy, rules } of [forVimeo, forFile]) {
    expect(rules['default-src']).toEqual(["'none'"]);
    expect(rules['script-src']).toEqual([`'nonce-${good.key}'`]);
    expect(rules['connect-src']).toBeUndefined();
    expect(policy).not.toMatch(/unsafe|\*|http:|data:/);
  }
});

type Sent = { key: string; t: string; state?: number; time?: number; duration?: number; rate?: number; loaded?: number; done?: number; quiet?: boolean; code?: number };

/** Runs the page's own script; what stands in the page only remembers what it was told. */
function run(film: Film, element: Record<string, unknown>, start = 12.4, others: Record<string, unknown> = {}) {
  const script = filmPage({ ...good, film, start }).match(/<script nonce="[^"]+">([\s\S]*?)<\/script>/)![1]!;
  const sent: Sent[] = [];
  const notes = { style: {} as Record<string, string> };
  const window = { ReactNativeWebView: { postMessage: (text: string) => sent.push(JSON.parse(text)) } } as Record<string, any>;
  let hears: (event: { origin: string; source: unknown; data: unknown }) => void = () => {};
  new Function('window', 'document', 'addEventListener', script)(window, { getElementById: (id: string) => (id === 'film' ? element : others[id] ?? notes) }, (_: string, f: typeof hears) => { hears = f; });
  let nr = 0;
  return {
    sent, notes, tell: (name: string, ...given: unknown[]) => window.app[name](++nr, ...given), soft: (on: boolean) => window.app.soft(on),
    last: () => sent.filter(({ t }) => t === 'state').at(-1)!, kinds: () => sent.map(({ t }) => t),
    hear: (data: unknown, origin = VIMEO, source = element.contentWindow) => hears({ origin, source, data }),
  };
}

describe('a file', () => {
  function open(start = 12.4) {
    const on: Record<string, (() => void)[]> = {};
    const video = {
      src: '', videoWidth: 640, currentTime: 0, duration: 100, paused: true, ended: false, readyState: 4, seeking: false, playbackRate: 1, volume: 1, muted: false, error: null as null | { code: number },
      buffered: { length: 0, start: () => 0, end: () => 0 }, answer: undefined as undefined | Promise<void>,
      addEventListener: (name: string, f: () => void) => { (on[name] ??= []).push(f); },
      play: vi.fn(() => { video.paused = false; video.ended = false; is('play'); return video.answer ?? Promise.resolve(); }),
      pause: vi.fn(() => { if (video.paused) return; video.paused = true; is('pause'); }),
    };
    const is = (name: string) => { for (const f of on[name] ?? []) f(); };
    const page = run(file, video, start);
    return { ...page, video, is, ready: () => is('loadedmetadata') };
  }

  it('stands ready at the right second and says so', () => {
    const page = open();
    expect(page.video.src).toBe(file.url);
    expect(page.sent).toEqual([]);
    page.ready();
    expect(page.kinds()).toEqual(['ready', 'state']);
    expect(page.video.currentTime).toBe(12.4);
    expect(page.last()).toMatchObject({ key: good.key, state: 5, time: 12.4, duration: 100, rate: 1, loaded: 1, done: 0, quiet: false });
    expect(page.video.play).not.toHaveBeenCalled();
  });

  it('plays, pauses, jumps and changes its speed as it is told, and counts each', () => {
    const page = open();
    page.ready();
    page.tell('play');
    expect(page.last()).toMatchObject({ state: 1, done: 1 });
    page.tell('seek', 40);
    expect(page.last()).toMatchObject({ state: 1, time: 40, done: 2 });
    page.tell('rate', 1.5);
    page.is('ratechange');
    expect(page.last()).toMatchObject({ rate: 1.5, done: 3 });
    page.tell('pause');
    expect(page.last()).toMatchObject({ state: 2, time: 40, done: 4 });
  });

  it('tells what somebody does with its own buttons, and that it loads or is over', () => {
    const page = open();
    page.ready();
    page.video.play();
    expect(page.last()).toMatchObject({ state: 1, done: 0 });
    page.video.readyState = 2;
    page.is('waiting');
    expect(page.last().state).toBe(3);
    page.video.readyState = 4;
    page.is('playing');
    expect(page.last().state).toBe(1);
    page.video.ended = page.video.paused = true;
    page.is('ended');
    expect(page.last().state).toBe(0);
  });

  it('while a jump of ours loads it says the time before, as YouTube does; a jump on its own bar shows at once', () => {
    const page = open();
    page.ready();
    page.tell('play');
    page.video.currentTime = 20;
    Object.assign(page.video, { seeking: true, readyState: 1 });
    page.tell('seek', 40);
    expect(page.last()).toMatchObject({ state: 3, time: 20 });
    // It is there, but has nothing to play yet.
    Object.assign(page.video, { seeking: false, readyState: 2 });
    page.is('seeked');
    expect(page.last()).toMatchObject({ state: 3, time: 20 });
    page.video.readyState = 4;
    page.is('canplay');
    expect(page.last()).toMatchObject({ state: 1, time: 40 });
    Object.assign(page.video, { currentTime: 70, readyState: 1 });
    page.is('waiting');
    expect(page.last()).toMatchObject({ state: 3, time: 70 });
    page.video.readyState = 4;
    page.tell('pause');
    Object.assign(page.video, { seeking: true, readyState: 1 });
    page.tell('seek', 10);
    expect(page.last()).toMatchObject({ state: 3, time: 70 });
    Object.assign(page.video, { seeking: false, readyState: 4 });
    page.is('seeked');
    expect(page.last()).toMatchObject({ state: 2, time: 10 });
    // The same film from another second, playing: the same. Only put there, it stands ready.
    Object.assign(page.video, { seeking: true, readyState: 1 });
    page.tell('load', '', 90, true);
    expect(page.last()).toMatchObject({ state: 3, time: 10 });
    page.tell('load', '', 30, false);
    expect(page.last()).toMatchObject({ state: 5, time: 30 });
    page.tell('play');
    expect(page.last()).toMatchObject({ state: 3, time: 30 });
  });

  it('a jump on its own bar counts before it has ever played, one of ours does not', () => {
    const page = open();
    page.ready();
    page.is('seeking');
    page.is('seeked');
    expect(page.last()).toMatchObject({ state: 5, time: 12.4 });
    // Past its end: the phone puts it at the end itself.
    let at = 0;
    Object.defineProperty(page.video, 'currentTime', { get: () => at, set: (to: number) => { at = Math.min(to, 100); } });
    page.tell('load', '', 103, false, 0);
    page.is('seeking');
    page.is('seeked');
    expect(page.last()).toMatchObject({ state: 5, time: 100 });
    page.video.currentTime = 71;
    page.is('seeking');
    page.is('seeked');
    expect(page.last()).toMatchObject({ state: 2, time: 71 });
  });

  it('put past its end it only stands ready: nobody went there, and nothing is over', () => {
    const page = open(103);
    page.ready();
    page.video.currentTime = 100;
    page.video.ended = true;
    page.is('seeked');
    expect(page.last()).toMatchObject({ state: 5 });
    page.tell('play');
    page.video.ended = true;
    page.is('ended');
    expect(page.last()).toMatchObject({ state: 0, time: 100 });
  });

  it('shows its notes only for a file that is sound alone, never while a film loads', () => {
    const film = open();
    film.ready();
    expect(film.notes.style.display).toBeUndefined();
    const song = open();
    song.video.videoWidth = 0;
    song.ready();
    expect(song.notes.style.display).toBe('block');
    // A streamed film may tell its size later.
    song.video.videoWidth = 640;
    song.is('resize');
    expect(song.notes.style.display).toBe('none');
  });

  it('put to a second without playing it only stands ready again', () => {
    const page = open();
    page.ready();
    page.tell('play');
    page.tell('load', '', 3, false, 0);
    expect(page.video.paused).toBe(true);
    expect(page.last()).toMatchObject({ state: 5, time: 3 });
    page.tell('load', '', 7, true, 0);
    expect(page.last()).toMatchObject({ state: 1, time: 7 });
  });

  it('what is asked for before it is there is done then, and only the newest', () => {
    const page = open();
    page.tell('load', '', 30, false, 0);
    page.tell('load', '', 31, true, 0);
    expect(page.video.play).not.toHaveBeenCalled();
    page.ready();
    expect(page.video.currentTime).toBe(31);
    expect(page.video.play).toHaveBeenCalledOnce();
    const other = open();
    other.tell('load', '', 30, true, 0);
    other.tell('pause');
    other.ready();
    expect(other.video.play).not.toHaveBeenCalled();
    expect(other.video.currentTime).toBe(30);
  });

  it('says that the phone wants a tap, and that a file does not open', async () => {
    const page = open();
    page.ready();
    page.video.answer = Promise.reject(Object.assign(new Error(), { name: 'NotAllowedError' }));
    page.tell('play');
    await vi.advanceTimersByTimeAsync(0);
    expect(page.kinds()).toContain('blocked');
    page.video.error = { code: 4 };
    page.is('error');
    expect(page.sent.at(-1)).toMatchObject({ t: 'error', code: 5, done: 1 });
    const cut = open();
    cut.ready();
    cut.video.answer = Promise.reject(Object.assign(new Error(), { name: 'AbortError' }));
    cut.tell('play');
    await vi.advanceTimersByTimeAsync(0);
    expect(cut.kinds()).not.toContain('blocked');
  });

  it('says how much has arrived, also when nobody knows its length', () => {
    const page = open();
    page.video.readyState = 2;
    page.video.buffered = { length: 2, start: ((i: number) => [0, 10][i]!) as () => number, end: ((i: number) => [5, 50][i]!) as () => number };
    page.ready();
    expect(page.last()).toMatchObject({ state: 5, loaded: 0.5 });
    page.video.duration = Infinity;
    page.video.readyState = 4;
    page.is('canplay');
    expect(page.last()).toMatchObject({ duration: 0, loaded: 1 });
  });

  it('gets quieter in steps while somebody talks, and as loud as before afterwards; its own mute is told', async () => {
    const page = open();
    page.ready();
    page.video.volume = 0.8;
    page.soft(true);
    expect(page.video.volume).toBeGreaterThan(0.6);
    await vi.advanceTimersByTimeAsync(1000);
    expect(page.video.volume).toBeCloseTo(0.28);
    page.soft(false);
    await vi.advanceTimersByTimeAsync(1000);
    expect(page.video.volume).toBeCloseTo(0.8);
    page.video.muted = true;
    page.is('volumechange');
    expect(page.last().quiet).toBe(true);
  });

  it('speaks four times a second while it plays, once a second while it stands', async () => {
    const page = open();
    page.ready();
    const count = () => page.sent.length;
    let before = count();
    await vi.advanceTimersByTimeAsync(2000);
    expect(count() - before).toBe(2);
    page.tell('play');
    before = count();
    await vi.advanceTimersByTimeAsync(2000);
    expect(count() - before).toBe(8);
  });
});

describe('Vimeo', () => {
  function open(film: Film = vimeo) {
    const told: { method: string; value?: unknown }[] = [];
    const frame = { src: '', contentWindow: { postMessage: (message: { method: string }, to: string) => { expect(to).toBe(VIMEO); told.push(message); } }, addEventListener: () => {} };
    const page = run(film, frame);
    return { ...page, told, frame, asked: (method: string) => told.filter((one) => one.method === method), event: (event: string, data = {}) => page.hear({ event, data }), ready: () => { page.hear(JSON.stringify({ event: 'ready' })); page.hear({ method: 'getDuration', value: 62 }); } };
  }

  it('is Vimeo\'s own player, which follows nobody and keeps the maker\'s name', () => {
    const src = new URL(open().frame.src);
    expect(src.origin + src.pathname).toBe(`${VIMEO}/video/76979871`);
    expect(src.searchParams.get('dnt')).toBe('1');
    expect(src.searchParams.get('autoplay')).toBe('0');
    for (const name of ['title', 'byline', 'portrait', 'controls']) expect(src.searchParams.get(name)).toBeNull();
    expect(new URL(open({ ...vimeo, hash: 'abcdef12' }).frame.src).searchParams.get('h')).toBe('abcdef12');
  });

  it('listens only to Vimeo', () => {
    const page = open();
    page.hear({ event: 'ready' }, 'https://evil.example');
    page.hear({ event: 'ready' }, VIMEO, {} as never);
    for (const odd of ['{', null, 7, 'x']) page.hear(odd);
    expect(page.sent).toEqual([]);
    page.ready();
    expect(page.kinds()[0]).toBe('ready');
    expect(page.last()).toMatchObject({ state: 5, time: 12.4, duration: 62, loaded: 1 });
    expect(page.asked('setCurrentTime')).toEqual([]);
  });

  it('starts at the room\'s second: it is told so with the first play', () => {
    const page = open();
    page.ready();
    page.tell('play');
    expect(page.asked('setCurrentTime')).toEqual([{ method: 'setCurrentTime', value: 12.4 }]);
    expect(page.asked('play')).toEqual([{ method: 'play', value: {} }]);
    expect(page.last()).toMatchObject({ state: 3, time: 12.4 });
    page.event('play', { seconds: 12.4, duration: 62 });
    expect(page.last()).toMatchObject({ state: 1, done: 1 });
  });

  it('its clock runs on between its words, and stands while it loads', async () => {
    const page = open();
    page.ready();
    page.tell('play');
    page.event('playing', { seconds: 12.4 });
    await vi.advanceTimersByTimeAsync(500);
    expect(page.last().time).toBeCloseTo(12.9);
    page.event('bufferstart');
    const { time, state } = page.last();
    expect(state).toBe(3);
    await vi.advanceTimersByTimeAsync(1500);
    expect(page.last().time).toBeCloseTo(time!);
    page.event('bufferend');
    expect(page.last().state).toBe(1);
  });

  it('a jump is under way until Vimeo says that it is there', () => {
    const page = open();
    page.ready();
    page.tell('play');
    page.event('play', { seconds: 12.4 });
    page.tell('seek', 40);
    expect(page.last()).toMatchObject({ state: 3, time: 12.4 });
    page.event('timeupdate', { seconds: 12.9 });
    page.tell('seek', 41);
    expect(page.last()).toMatchObject({ state: 3, time: 12.4 });
    page.event('bufferstart');
    page.event('seeked', { seconds: 41.1 });
    expect(page.last()).toMatchObject({ state: 3, time: 12.4 });
    page.event('bufferend');
    expect(page.last()).toMatchObject({ state: 1 });
    expect(page.last().time).toBeCloseTo(41.1);
  });

  it('a jump past its end does not leave it loading for ever', async () => {
    const page = open();
    page.ready();
    page.tell('play');
    page.event('play', { seconds: 12.4 });
    page.tell('seek', 40);
    await vi.advanceTimersByTimeAsync(11_000);
    page.event('timeupdate', { seconds: 18 });
    await vi.advanceTimersByTimeAsync(250);
    expect(page.last()).toMatchObject({ state: 1 });
    expect(page.last().time).toBeCloseTo(18.25);
  });

  it('hears of a play it was never told of', () => {
    const page = open();
    page.ready();
    page.event('timeupdate', { seconds: 0.2 });
    page.event('timeupdate', { seconds: 0.45 });
    page.event('timeupdate', { seconds: 0.7 });
    page.event('timeupdate', { seconds: 0.95 });
    // It began at its own start; the room is elsewhere.
    expect(page.last()).toMatchObject({ state: 3, time: 12.4 });
    expect(page.asked('setCurrentTime').at(-1)!.value).toBe(12.4);
  });

  it('tells pause, end, a tap that is wanted, and a video that may not play here', () => {
    const page = open();
    page.ready();
    page.tell('play');
    page.event('error', { name: 'NotAllowedError', method: 'play', message: '' });
    expect(page.sent.some(({ t }) => t === 'blocked')).toBe(true);
    expect(page.last().state).toBe(2);
    page.event('play', { seconds: 12.4 });
    page.event('pause', { seconds: 13 });
    expect(page.last()).toMatchObject({ state: 2, time: 13 });
    page.event('ended', { seconds: 62 });
    expect(page.last().state).toBe(0);
    page.event('error', { name: 'RangeError', method: 'setCurrentTime' });
    expect(page.kinds()).not.toContain('error');
    page.event('error', { name: 'PrivacyError', method: 'play' });
    expect(page.sent.at(-1)).toMatchObject({ t: 'error', code: 150 });
  });

  it('gives Vimeo a few seconds to get over a mistake of its own: it often has another copy', async () => {
    const page = open();
    page.ready();
    page.tell('play');
    page.event('error', { name: 'PlaybackError', message: '' });
    expect(page.last()).toMatchObject({ state: 3 });
    await vi.advanceTimersByTimeAsync(3000);
    page.event('playing', { seconds: 12.4 });
    await vi.advanceTimersByTimeAsync(20_000);
    expect(page.kinds()).not.toContain('error');
    expect(page.last().state).toBe(1);
    page.event('error', { name: 'PlaybackError', message: '' });
    await vi.advanceTimersByTimeAsync(20_000);
    expect(page.sent.filter(({ t }) => t === 'error')).toEqual([expect.objectContaining({ code: 5 })]);
  });

  it('a play that comes after we took it back is not a person\'s: it stands again', () => {
    const page = open();
    page.ready();
    page.tell('play');
    page.tell('pause');
    page.event('play', { seconds: 12.4 });
    expect(page.last()).toMatchObject({ state: 2, done: 2 });
    expect(page.asked('pause')).toHaveLength(2);
    page.event('error', { name: 'AbortError', method: 'play', message: '' });
    expect(page.last().state).toBe(2);
    // From now on it is.
    page.event('play', { seconds: 12.4 });
    expect(page.last().state).toBe(1);
    // And one that was answered was not taken back.
    page.tell('pause');
    page.tell('play');
    page.hear({ method: 'play', value: {} });
    page.tell('pause');
    page.event('play', { seconds: 12.4 });
    expect(page.last().state).toBe(1);
  });

  it('turns the sound back on that Vimeo took away to get started, never the one a person did', () => {
    const page = open();
    page.ready();
    page.tell('play');
    page.event('volumechange', { volume: 1, muted: true });
    page.event('play', { seconds: 12.4 });
    expect(page.asked('setMuted')).toEqual([]);
    page.hear({ method: 'play', value: {} });
    expect(page.asked('setMuted')).toEqual([{ method: 'setMuted', value: false }]);
    page.event('volumechange', { volume: 1, muted: false });
    page.event('volumechange', { volume: 1, muted: true });
    expect(page.last().quiet).toBe(true);
    page.tell('pause');
    page.tell('play');
    page.hear({ method: 'play', value: {} });
    expect(page.asked('setMuted')).toHaveLength(1);
  });

  it('has one speed, and gets quieter too', async () => {
    const page = open();
    page.ready();
    page.tell('rate', 1.05);
    expect(page.asked('setPlaybackRate')).toEqual([]);
    expect(page.last().rate).toBe(1);
    page.soft(true);
    await vi.advanceTimersByTimeAsync(1000);
    expect(page.asked('setVolume').at(-1)!.value).toBeCloseTo(0.35);
    page.soft(false);
    await vi.advanceTimersByTimeAsync(1000);
    expect(page.asked('setVolume').at(-1)!.value).toBeCloseTo(1);
    page.event('volumechange', { volume: 0 });
    expect(page.last().quiet).toBe(true);
  });
});

describe('a radio station', () => {
  const radio: Film = { kind: 'radio', url: 'https://radio.example/live' };
  function open(start = 30) {
    const on: Record<string, (() => void)[]> = {};
    const is = (name: string) => { for (const f of on[name] ?? []) f(); };
    const sound = {
      src: '', paused: true, ended: false, readyState: 0, volume: 1, muted: false, answer: undefined as undefined | Promise<void>,
      addEventListener: (name: string, f: () => void) => { (on[name] ??= []).push(f); },
      removeAttribute: vi.fn((name: string) => { if (name === 'src') sound.src = ''; }), load: vi.fn(() => { sound.readyState = 0; }),
      play: vi.fn(() => { sound.paused = false; return sound.answer ?? Promise.resolve(); }),
      pause: vi.fn(() => { if (sound.paused) return; sound.paused = true; is('pause'); }),
    };
    let click = () => {};
    const button = { className: '', label: '', setAttribute: (_: string, value: string) => { button.label = value; }, addEventListener: (_: string, f: () => void) => { click = f; } };
    const page = run(radio, sound, start, { press: button });
    const heard = () => { sound.readyState = 4; is('playing'); };
    return { ...page, sound, button, is, heard, press: () => click(), ready: () => vi.advanceTimersByTime(0) };
  }

  it('lets in the sound and no script but our own, and nothing of its address can end the script', () => {
    const { rules, policy } = rulesOf(filmPage({ ...good, film: radio }));
    expect(rules['media-src']).toEqual(['https:']);
    expect(rules['frame-src']).toBeUndefined();
    expect(policy).not.toMatch(/unsafe|\*|http:|data:/);
    for (const url of ['http://radio.example/live', 'https://radio.example/a b', 'javascript:alert(1)']) expect(() => filmPage({ ...good, film: { kind: 'radio', url } }), url).toThrow();
    const html = filmPage({ ...good, film: { kind: 'radio', url: 'https://radio.example/</script><script>alert(1)</script>' }, words: { play: '</script>', pause: '"' } });
    expect(html.match(/<\/script>/g)).toHaveLength(1);
  });

  it('loads nothing before it is played, and is there at once', () => {
    const page = open();
    page.ready();
    expect(page.kinds()).toEqual(['ready', 'state']);
    expect(page.last()).toMatchObject({ state: 5, time: 30, duration: 0, rate: 1, loaded: 1 });
    expect(page.sound.src).toBe('');
    expect(page.button).toMatchObject({ className: '', label: 'Play' });
  });

  it('opens the stream when the room plays and closes it when it pauses; the time is the room\'s', () => {
    const page = open();
    page.ready();
    page.tell('play');
    expect(page.sound.src).toBe(radio.url);
    expect(page.button).toMatchObject({ className: 'on opens', label: 'Pause' });
    page.heard();
    expect(page.button.className).toBe('on');
    vi.advanceTimersByTime(4000);
    expect(page.last()).toMatchObject({ state: 1, time: 34, done: 1 });
    page.tell('seek', 90);
    expect(page.last()).toMatchObject({ state: 1, time: 90, done: 2 });
    expect(page.sound.play).toHaveBeenCalledTimes(1);
    page.tell('pause');
    expect(page.sound.src).toBe('');
    vi.advanceTimersByTime(3000);
    expect(page.last()).toMatchObject({ state: 2, time: 90, done: 3 });
    page.tell('play');
    expect(page.sound.src).toBe(radio.url);
    expect(page.kinds()).not.toContain('error');
  });

  it('a press on the record is a person\'s: no command is counted', () => {
    const page = open();
    page.press();
    expect(page.sound.play).not.toHaveBeenCalled();
    page.ready();
    page.press();
    expect(page.last()).toMatchObject({ state: 1, done: 0 });
    page.press();
    expect(page.last()).toMatchObject({ state: 2, done: 0 });
  });

  it('says that the phone wants a tap, that it stopped the sound, and that a station does not open', async () => {
    const page = open();
    page.ready();
    page.sound.answer = Promise.reject(Object.assign(new Error(), { name: 'NotAllowedError' }));
    page.tell('play');
    await vi.advanceTimersByTimeAsync(0);
    expect(page.kinds()).toContain('blocked');
    expect(page.button.className).toBe('');
    page.sound.answer = undefined;
    page.press();
    page.heard();
    page.sound.pause();
    expect(page.last().state).toBe(2);
    page.press();
    page.is('error');
    expect(page.sent.at(-1)).toMatchObject({ t: 'error', code: 5 });
  });

  it('opens a stream anew that ends after a while, never one that ends at once', () => {
    const page = open();
    page.ready();
    page.tell('play');
    page.heard();
    vi.advanceTimersByTime(60_000);
    page.is('ended');
    expect(page.sound.play).toHaveBeenCalledTimes(2);
    expect(page.kinds()).not.toContain('error');
    page.is('ended');
    expect(page.sound.play).toHaveBeenCalledTimes(2);
    expect(page.sent.at(-1)).toMatchObject({ t: 'error', code: 5 });
  });
});
