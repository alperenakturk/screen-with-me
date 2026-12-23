import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, it, vi } from 'vitest';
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
    getVideoUrl: () => player.url, getCurrentTime: () => player.time, getDuration: () => 100, getPlaybackRate: () => 1, getPlayerState: () => player.state,
  };
  let tick = () => {};
  let events!: Record<string, (event?: { data: number }) => void>;
  const window = { ReactNativeWebView: { postMessage: (text: string) => sent.push(JSON.parse(text)) } } as Record<string, any>;
  const YT = { Player: function (_: string, config: { videoId: string; events: typeof events }) { events = config.events; player.url = `https://www.youtube.com/watch?t=12&v=${config.videoId}`; return player; } };
  new Function('window', 'YT', 'location', 'setInterval', script)(window, YT, { origin: 'https://com.moviemigo.devclient' }, (f: () => void) => { tick = f; });
  window.onYouTubeIframeAPIReady();
  return { window, player, sent, ready: () => events.onReady!(), change: () => events.onStateChange!(), tick: () => tick() };
}

it('a video asked for before YouTube is ready is not lost', () => {
  const page = run();
  page.window.app.load('M7lc1UVf-VE', 30, true);
  expect(page.player.loadVideoById).not.toHaveBeenCalled();
  page.ready();
  expect(page.player.loadVideoById).toHaveBeenCalledWith({ videoId: 'M7lc1UVf-VE', startSeconds: 30 });
  const again = run();
  again.ready();
  expect(again.player.loadVideoById).not.toHaveBeenCalled();
});

it('every state says which video it is about, as YouTube names it', () => {
  const page = run();
  page.ready();
  page.player.time = 50;
  page.window.app.load('M7lc1UVf-VE', 0, true);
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
  page.window.app.load('M7lc1UVf-VE', 30, false);
  expect(page.player.cueVideoById).toHaveBeenCalledWith({ videoId: 'M7lc1UVf-VE', startSeconds: 30 });
  expect(page.player.loadVideoById).not.toHaveBeenCalled();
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
  const users = readdirSync(root, { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f) && !/\.test\.ts$/.test(f) && /react-native-webview|<iframe|WebBrowser/.test(readFileSync(root + f, 'utf8')));
  expect(users.map((f) => f.replaceAll('\\', '/'))).toEqual(['player/youtube-view.tsx']);
});
