import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { playerPage } from './page.ts';

const good = { videoId: 'aqz-KE-bpKQ', start: 12.4, key: '0123456789abcdef0123456789abcdef', appId: 'com.moviemigo.devclient' };

it('starts the wanted video in the privacy-friendly player, at the right second', () => {
  const html = playerPage(good);
  expect(html).toContain('"aqz-KE-bpKQ"');
  expect(html).toContain('https://www.youtube-nocookie.com');
  expect(html).toContain('start: 12');
});

it('takes nothing that could write into the page', () => {
  for (const videoId of ['', 'short', 'aqz-KE-bpKQQ', 'aqz-KE"bpKQ', '</script>xx', 'aqz KE bpKQ', undefined as unknown as string]) expect(() => playerPage({ ...good, videoId }), videoId).toThrow();
  for (const start of [-1, NaN, Infinity, 1e12, '1' as unknown as number]) expect(() => playerPage({ ...good, start })).toThrow();
  for (const key of ['', 'x'.repeat(32), good.key.toUpperCase(), `${good.key}"`]) expect(() => playerPage({ ...good, key })).toThrow();
  for (const appId of ['', 'com', 'com.a/../b', 'com.a"b.c', 'Com.App.x']) expect(() => playerPage({ ...good, appId })).toThrow();
});

it('lets only YouTube\'s script and our own run, only YouTube\'s player in, and nothing out', () => {
  const html = playerPage(good);
  const policy = html.match(/Content-Security-Policy" content="([^"]+)"/)![1]!;
  const rules = Object.fromEntries(policy.split(';').map((rule) => rule.trim().split(' ')).map(([name, ...values]) => [name, values]));
  expect(rules['default-src']).toEqual(["'none'"]);
  expect(rules['script-src']).toEqual([`'nonce-${good.key}'`, 'https://www.youtube.com']);
  expect(rules['frame-src']).toEqual(['https://www.youtube-nocookie.com', 'https://www.youtube.com']);
  for (const name of ['base-uri', 'form-action']) expect(rules[name]).toEqual(["'none'"]);
  expect(rules['connect-src']).toBeUndefined();
  expect(policy).not.toMatch(/unsafe|\*|http:|data:/);
});

/** Runs the page's own script with a YouTube that only remembers what it was told. */
function run(options = good) {
  const script = playerPage(options).match(/<script nonce="[^"]+">([\s\S]*?)<\/script>/)![1]!;
  const sent: { t: string; video?: string; time?: number }[] = [];
  const player = {
    url: '', time: 0, state: 5,
    loadVideoById: vi.fn(({ videoId, startSeconds }: { videoId: string; startSeconds: number }) => { player.next = { videoId, startSeconds }; }),
    next: null as null | { videoId: string; startSeconds: number },
    cueVideoById: vi.fn(), setPlaybackRate: vi.fn(), getVideoLoadedFraction: () => 0.4,
    playVideo: vi.fn(), pauseVideo: vi.fn(), seekTo: vi.fn(),
    muted: false, mute: vi.fn(() => { player.muted = true; }), unMute: vi.fn(() => { player.muted = false; }), isMuted: () => player.muted, volume: 100, getVolume: () => player.volume, setVolume: vi.fn((to: number) => { player.volume = to; }),
    getVideoUrl: () => player.url, getCurrentTime: () => player.time, getDuration: () => 100, getPlaybackRate: () => 1, getPlayerState: () => player.state,
  };
  let tick = () => {};
  let events!: Record<string, (event?: { data: number }) => void>;
  const window = { ReactNativeWebView: { postMessage: (text: string) => sent.push(JSON.parse(text)) } } as Record<string, any>;
  const YT = { Player: function (_: string, config: { videoId: string; events: typeof events }) { events = config.events; player.url = `https://www.youtube.com/watch?t=12&v=${config.videoId}`; return player; } };
  new Function('window', 'YT', 'location', 'setInterval', script)(window, YT, { origin: 'https://com.moviemigo.devclient' }, (f: () => void) => { tick = f; });
  window.onYouTubeIframeAPIReady();
  let nr = 0;
  const tell = (name: string, ...given: unknown[]) => window.app[name](++nr, ...given);
  return { window, tell, player, sent, ready: () => events.onReady!(), change: (data = player.state) => { player.state = data; events.onStateChange!({ data }); }, tick: () => tick(), fail: (code: number) => events.onError!({ data: code }), block: () => events.onAutoplayBlocked!() };
}

it('a video asked for before YouTube is ready is not lost', () => {
  const page = run();
  page.tell('load', 'M7lc1UVf-VE', 30, true);
  expect(page.player.loadVideoById).not.toHaveBeenCalled();
  page.ready();
  expect(page.player.loadVideoById).toHaveBeenCalledWith({ videoId: 'M7lc1UVf-VE', startSeconds: 30 });
  const again = run();
  again.ready();
  expect(again.player.loadVideoById).not.toHaveBeenCalled();
});

it('tells that somebody switched the sound off, but not when it was ourselves', () => {
  const page = run();
  page.ready();
  page.change(1);
  expect(page.sent.at(-1)).toMatchObject({ quiet: false });
  page.player.muted = true;
  page.change(1);
  expect(page.sent.at(-1)).toMatchObject({ quiet: true });
  page.player.muted = false;
  page.player.volume = 0;
  page.change(1);
  expect(page.sent.at(-1)).toMatchObject({ quiet: true });
});

it('every state says which video it is about, as YouTube names it', () => {
  const page = run();
  page.ready();
  page.player.time = 50;
  page.tell('load', 'M7lc1UVf-VE', 0, true);
  page.change();
  expect(page.sent.at(-1)).toMatchObject({ t: 'state', video: 'aqz-KE-bpKQ', time: 50 });
  page.player.url = 'https://www.youtube.com/watch?v=M7lc1UVf-VE';
  page.player.time = 0;
  page.change();
  expect(page.sent.at(-1)).toMatchObject({ t: 'state', video: 'M7lc1UVf-VE', time: 0 });
});

it('a paused room gets the next video ready without starting it', () => {
  const page = run();
  page.ready();
  page.tell('load', 'M7lc1UVf-VE', 30, false);
  expect(page.player.cueVideoById).toHaveBeenCalledWith({ videoId: 'M7lc1UVf-VE', startSeconds: 30 });
  expect(page.player.loadVideoById).not.toHaveBeenCalled();
});

it('a video that waits, or is over, waits on at a new place instead of starting by itself', () => {
  for (const state of [5, -1, 0]) {
    const page = run();
    page.ready();
    page.change(state);
    page.tell('seek', 70);
    expect(page.player.cueVideoById).toHaveBeenCalledWith({ videoId: 'aqz-KE-bpKQ', startSeconds: 70 });
    expect(page.player.seekTo).not.toHaveBeenCalled();
    page.tell('play');
    page.tell('seek', 80);
    expect(page.player.seekTo).toHaveBeenCalledWith(80, true);
  }
  for (const state of [1, 2, 3]) {
    const page = run();
    page.ready();
    page.change(state);
    page.tell('seek', 70);
    expect(page.player.seekTo).toHaveBeenCalledWith(70, true);
    expect(page.player.cueVideoById).not.toHaveBeenCalled();
  }
});

it('a pause before YouTube is ready is not forgotten', () => {
  const page = run();
  page.tell('load', 'M7lc1UVf-VE', 30, true);
  page.tell('pause');
  page.ready();
  expect(page.player.loadVideoById).not.toHaveBeenCalled();
  expect(page.player.cueVideoById).toHaveBeenCalledWith({ videoId: 'M7lc1UVf-VE', startSeconds: 30 });
});

it('counts what it was told, and says nothing between a new video and YouTube\'s first word about it', () => {
  const page = run();
  page.ready();
  expect(page.sent.at(-1)).toMatchObject({ t: 'state', done: 0 });
  page.tell('play');
  page.tell('rate', 2);
  page.change(1);
  expect(page.sent.at(-1)).toMatchObject({ t: 'state', state: 1, done: 2 });
  const before = page.sent.length;
  page.tell('load', 'aqz-KE-bpKQ', 0, false);
  page.tick();
  expect(page.sent).toHaveLength(before);
  page.change(5);
  expect(page.sent.at(-1)).toMatchObject({ t: 'state', state: 5, done: 3 });
});

describe('a Short that begins again by itself (YouTube says no "ended" there)', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });
  const at = (page: ReturnType<typeof run>, time: number) => { page.player.time = time; vi.advanceTimersByTime(250); page.tick(); };
  const playing = (from: number) => {
    const page = run();
    page.ready();
    page.tell('play');
    page.change(1);
    at(page, from);
    page.sent.length = 0;
    return page;
  };

  it('is over for the room, and stands', () => {
    for (const busy of [false, true]) {
      const page = playing(busy ? 98 : 99.8);
      // A busy phone looks late.
      if (busy) vi.advanceTimersByTime(1600);
      page.player.time = 0;
      page.change(3);
      expect(page.player.pauseVideo).toHaveBeenCalledTimes(1);
      page.change(1);
      at(page, 0.1);
      page.change(2);
      expect(page.sent.length).toBeGreaterThan(2);
      for (const said of page.sent) expect(said).toMatchObject({ t: 'state', state: 0, time: 100 });
      expect(page.player.pauseVideo).toHaveBeenCalledTimes(2);
    }
  });

  it('is noticed without a word from YouTube too', () => {
    const page = playing(99.9);
    at(page, 0.1);
    expect(page.sent.at(-1)).toMatchObject({ state: 0, time: 100 });
  });

  it('plays again when somebody presses play, or the room does', () => {
    for (const press of [(page: ReturnType<typeof run>) => page.change(1), (page: ReturnType<typeof run>) => { page.tell('play'); page.change(1); }, (page: ReturnType<typeof run>) => { page.tell('seek', 0); page.change(1); }]) {
      const page = playing(99.9);
      at(page, 0.1);
      page.change(2);
      press(page);
      at(page, 0.3);
      expect(page.sent.at(-1)).toMatchObject({ state: 1, time: 0.3 });
    }
  });

  it('the room is at its end, or as good as there, and this phone jumps after it', () => {
    const past = playing(50);
    past.tell('seek', 101);
    expect(past.player.seekTo).not.toHaveBeenCalled();
    expect(past.sent.at(-1)).toMatchObject({ state: 0, time: 100 });
    const near = playing(50);
    near.tell('seek', 99.5);
    // Still the old time.
    at(near, 50.2);
    at(near, 0);
    expect(near.sent.at(-1)).toMatchObject({ state: 0, time: 100 });
    // A long video ends as ever, and may be a live one that has grown.
    const long = playing(50);
    long.player.getDuration = () => 700;
    long.tell('seek', 701);
    expect(long.player.seekTo).toHaveBeenLastCalledWith(701, true);
  });

  it('is none of these: our own jump to the start, a person\'s in the middle, the next video', () => {
    const ours = playing(99.9);
    ours.tell('seek', 0);
    at(ours, 99.95);
    at(ours, 0.1);
    const persons = playing(50);
    at(persons, 0.2);
    const next = playing(99.9);
    next.tell('load', 'M7lc1UVf-VE', 0, true);
    next.player.url = 'https://www.youtube.com/watch?v=M7lc1UVf-VE';
    next.change(-1);
    at(next, 0);
    next.change(1);
    at(next, 0.2);
    for (const page of [ours, persons, next]) {
      expect(page.player.pauseVideo).not.toHaveBeenCalled();
      expect(page.sent.at(-1)).toMatchObject({ state: 1 });
    }
  });

  it('nor a film that comes in the middle, while YouTube still tells of the Short before, or of nothing yet', () => {
    for (const nothing of [false, true]) {
      const page = playing(0.4);
      page.player.getDuration = () => (nothing ? 0 : 20);
      page.tell('load', 'M7lc1UVf-VE', 300, true);
      if (nothing) page.player.url = 'https://www.youtube.com/watch?v=M7lc1UVf-VE';
      page.change(3);
      at(page, nothing ? 0 : 0.4);
      at(page, nothing ? 0 : 0.6);
      page.player.url = 'https://www.youtube.com/watch?v=M7lc1UVf-VE';
      page.player.getDuration = () => 6000;
      page.change(1);
      at(page, 300);
      at(page, 300.2);
      expect(page.player.pauseVideo).not.toHaveBeenCalled();
      expect(page.sent.at(-1)).toMatchObject({ state: 1, time: 300.2 });
    }
  });
});

describe('warming up', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });
  const standing = () => {
    const page = run();
    page.ready();
    page.tell('load', 'M7lc1UVf-VE', 0, false);
    page.player.url = 'https://www.youtube.com/watch?v=M7lc1UVf-VE';
    page.change(5);
    page.sent.length = 0;
    page.tell('prime');
    return page;
  };

  it('plays without sound up to the first picture, goes back, waits, and only then says a word: ready to start', () => {
    const page = standing();
    expect(page.player.muted).toBe(true);
    expect(page.player.playVideo).toHaveBeenCalledTimes(1);
    page.change(3);
    page.tick();
    expect(page.sent).toEqual([]);
    page.change(1);
    expect(page.player.pauseVideo).toHaveBeenCalledTimes(1);
    expect(page.player.seekTo).toHaveBeenCalledWith(0, true);
    expect(page.player.muted).toBe(false);
    expect(page.sent.at(-1)).toMatchObject({ t: 'state', state: 5, done: 2 });
    for (const after of [1, 2, 3, 2]) page.change(after);
    expect(page.sent.every((m) => (m as { state?: number }).state === 5)).toBe(true);
  });

  const coming = (inMs: number) => {
    const page = run();
    page.ready();
    page.sent.length = 0;
    page.tell('load', 'M7lc1UVf-VE', 3, false, Date.now() + inMs);
    return page;
  };
  it('a video the room starts in a moment is loaded at once, without sound, and waits at its place', () => {
    const page = coming(1500);
    expect(page.player.loadVideoById).toHaveBeenCalledWith({ videoId: 'M7lc1UVf-VE', startSeconds: 3 });
    expect(page.player.muted).toBe(true);
    // The last word of the video before.
    page.change(1);
    expect(page.player.pauseVideo).not.toHaveBeenCalled();
    expect(page.sent).toEqual([]);
    page.player.url = 'https://www.youtube.com/watch?v=M7lc1UVf-VE';
    page.change(-1);
    // Now nothing of the video before is to be seen any more.
    expect(page.sent.splice(0)).toMatchObject([{ t: 'opens', video: 'M7lc1UVf-VE' }]);
    vi.advanceTimersByTime(900);
    page.change(1);
    expect(page.player.seekTo).toHaveBeenCalledWith(3, true);
    expect(page.player.muted).toBe(false);
    expect(page.sent).toHaveLength(1);
    expect(page.sent[0]).toMatchObject({ t: 'state', video: 'M7lc1UVf-VE', state: 5 });
    vi.advanceTimersByTime(1000);
    expect(page.player.playVideo).not.toHaveBeenCalled();
  });

  it('is it not loaded by then, or only just, it plays on by itself, with sound', () => {
    for (const first of [2000, 1450]) {
      const page = coming(1500);
      page.player.url = 'https://www.youtube.com/watch?v=M7lc1UVf-VE';
      page.player.state = 3;
      vi.advanceTimersByTime(first);
      if (first === 2000) expect(page.sent.at(-1)).toMatchObject({ t: 'state', state: 3 });
      page.change(1);
      expect(page.player.muted).toBe(false);
      expect(page.player.pauseVideo).not.toHaveBeenCalled();
      // Before the start the app would stop it again.
      if (first === 1450) expect(page.sent.map((m) => m.t)).toEqual(['opens']);
      vi.advanceTimersByTime(60);
      expect(page.sent.at(-1)).toMatchObject({ t: 'state', state: 1 });
    }
  });

  it('the room pauses meanwhile: it stays where it is, however long ago the start was', () => {
    const page = coming(1500);
    page.player.url = 'https://www.youtube.com/watch?v=M7lc1UVf-VE';
    page.tell('pause');
    page.change(2);
    vi.advanceTimersByTime(3000);
    expect(page.player.playVideo).not.toHaveBeenCalled();
    expect(page.sent.at(-1)).toMatchObject({ t: 'state', state: 5 });
    const early = run();
    early.tell('load', 'M7lc1UVf-VE', 0, false, Date.now() + 1500);
    early.tell('pause');
    early.ready();
    expect(early.player.loadVideoById).not.toHaveBeenCalled();
    expect(early.player.cueVideoById).toHaveBeenCalled();
  });

  it('a start in the middle of it: sound on, and it just goes on', () => {
    const page = standing();
    page.change(3);
    page.tell('play');
    expect(page.player.muted).toBe(false);
    page.change(1);
    expect(page.player.pauseVideo).not.toHaveBeenCalled();
    expect(page.sent.at(-1)).toMatchObject({ t: 'state', state: 1, done: 3 });
  });

  it('once it waits, a play is a play, whoever asked for it', () => {
    const page = standing();
    page.change(1);
    page.change(2);
    page.change(1);
    expect(page.sent.at(-1)).toMatchObject({ t: 'state', state: 1 });
    page.change(2);
    expect(page.sent.at(-1)).toMatchObject({ t: 'state', state: 2 });
  });

  it('is told to stand until it does, and to play until it loads', () => {
    const page = standing();
    for (let i = 0; i < 6; i++) page.tick();
    expect(page.player.playVideo).toHaveBeenCalledTimes(3);
    page.change(1);
    page.tick();
    expect(page.player.pauseVideo).toHaveBeenCalledTimes(2);
    page.change(2);
    page.tick();
    expect(page.player.pauseVideo).toHaveBeenCalledTimes(2);
  });

  it('the sound comes back whatever happens: too slow, a pause, another video, an error, a phone that says no', () => {
    const ends: ((page: ReturnType<typeof standing>) => void)[] = [
      () => vi.advanceTimersByTime(8000), (p) => p.tell('pause'), (p) => p.tell('load', 'aqz-KE-bpKQ', 0, false), (p) => p.tell('seek', 20), (p) => p.fail(150), (p) => p.block(),
    ];
    for (const end of ends) {
      const page = standing();
      page.player.state = 3;
      end(page);
      expect(page.player.muted).toBe(false);
      expect(page.sent.some((m) => m.t === 'blocked')).toBe(false);
    }
  });

  it('leaves a sound alone that a person switched off, but not one it switched off itself a moment ago', () => {
    const page = standing();
    page.change(1);
    // YouTube still tells how it was.
    page.player.muted = true;
    const next = (id: string) => { page.tell('load', id, 0, false); page.player.url = `https://www.youtube.com/watch?v=${id}`; page.change(5); page.tell('prime'); page.change(1); };
    next('aqz-KE-bpKQ');
    expect(page.player.muted).toBe(false);
    vi.advanceTimersByTime(3000);
    page.player.muted = true;
    next('M7lc1UVf-VE');
    expect(page.player.muted).toBe(true);
  });

  it('a video that plays, or has played, is not touched', () => {
    for (const state of [0, 1, 2, 3]) {
      const page = run();
      page.ready();
      page.change(state);
      page.tell('prime');
      expect(page.player.playVideo).not.toHaveBeenCalled();
      expect(page.player.muted).toBe(false);
    }
  });
});

it('reports four times a second while it plays, once a second otherwise', () => {
  const page = run();
  page.ready();
  const reports = (ticks: number) => { const before = page.sent.length; for (let i = 0; i < ticks; i++) page.tick(); return page.sent.length - before; };
  expect(reports(8)).toBe(2);
  page.player.state = 1;
  expect(reports(8)).toBe(8);
  expect(page.sent.at(-1)).toMatchObject({ t: 'state', loaded: 0.4 });
});

it('only one file of the app may open a web page', () => {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const users = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f) && !/\.test\.ts$/.test(f) && /react-native-webview|<WebView|WebBrowser/.test(readFileSync(root + f, 'utf8')));
  expect(users.map((f) => f.replaceAll('\\', '/'))).toEqual(['player/youtube-view.tsx']);
});

describe('quieter while somebody talks', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('goes down to about a third within a moment, not at once, and comes back as it was', () => {
    const page = run();
    page.ready();
    page.window.app.soft(true);
    vi.advanceTimersByTime(100);
    expect(page.player.volume).toBeLessThan(100);
    expect(page.player.volume).toBeGreaterThan(40);
    vi.advanceTimersByTime(1000);
    expect(page.player.volume).toBe(35);
    page.window.app.soft(false);
    vi.advanceTimersByTime(1000);
    expect(page.player.volume).toBe(100);
  });

  it('said twice, or turned round on the way, it still knows how loud it was', () => {
    const page = run();
    page.ready();
    page.window.app.soft(true);
    page.window.app.soft(true);
    vi.advanceTimersByTime(1000);
    page.window.app.soft(false);
    vi.advanceTimersByTime(100);
    page.window.app.soft(true);
    vi.advanceTimersByTime(1000);
    expect(page.player.volume).toBe(35);
    page.window.app.soft(false);
    vi.advanceTimersByTime(1000);
    expect(page.player.volume).toBe(100);
    page.player.setVolume.mockClear();
    page.window.app.soft(false);
    vi.advanceTimersByTime(1000);
    expect(page.player.setVolume).not.toHaveBeenCalled();
  });

  it('is no command: the page counts nothing and reports nothing for it', () => {
    const page = run();
    page.ready();
    const before = page.sent.length;
    page.window.app.soft(true);
    expect(page.sent.length).toBe(before);
  });

  it('a page that broke while it was quiet leaves nothing behind for the next one', () => {
    const page = run();
    page.player.volume = 35;
    page.ready();
    expect(page.player.volume).toBe(100);
  });
});
