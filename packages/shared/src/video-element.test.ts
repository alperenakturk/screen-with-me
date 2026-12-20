import { describe, expect, it } from 'vitest';
import { scoreVideo, wrapVideoElement, type VideoInfo } from './video-element.ts';

const video = (patch: Partial<VideoInfo>): VideoInfo => ({
  width: 1280,
  height: 720,
  duration: 5400,
  playing: false,
  visible: true,
  ...patch,
});

describe('scoreVideo', () => {
  it('ignores hidden and tiny videos', () => {
    expect(scoreVideo(video({ visible: false }))).toBe(0);
    expect(scoreVideo(video({ width: 160, height: 90 }))).toBe(0);
  });

  it('prefers the long film over a short ad of the same size', () => {
    const film = scoreVideo(video({ duration: 5400 }));
    const ad = scoreVideo(video({ duration: 30, playing: true }));
    expect(film).toBeGreaterThan(ad);
  });

  it('prefers a bigger player, and a playing one when otherwise equal', () => {
    expect(scoreVideo(video({ width: 1920, height: 1080 }))).toBeGreaterThan(scoreVideo(video({})));
    expect(scoreVideo(video({ playing: true }))).toBeGreaterThan(scoreVideo(video({})));
  });

  it('pushes likely ads far down: short, looping+muted, pinned small corner video', () => {
    const film = scoreVideo(video({ duration: Number.NaN }));
    // Film henüz yokken köşede oynayan 30 sn'lik reklam: süresi bilinmeyen (yüklenmemiş) filmden çok düşük.
    expect(scoreVideo(video({ width: 400, height: 225, duration: 30, playing: true, stickySmall: true }))).toBeLessThan(film / 50);
    expect(scoreVideo(video({ duration: 30 }))).toBeLessThan(film / 5);
    expect(scoreVideo(video({ loopMuted: true }))).toBeLessThan(scoreVideo(video({})) / 4);
  });

  it('still counts a video whose length is not known yet', () => {
    expect(scoreVideo(video({ duration: Number.NaN }))).toBeGreaterThan(0);
  });
});

describe('wrapVideoElement', () => {
  // EXT-ARCH: a player that removes its playing <video> (an ad handing over to the film, the next episode) makes the
  // browser pause the removed one. That pause is not the person's: it must not reach the engine (it paused the room).
  it('passes on a play / pause of a video on the page, not the pause of a video that left the page', () => {
    const element = Object.assign(new EventTarget(), { isConnected: true }) as unknown as HTMLVideoElement & { isConnected: boolean };
    const player = wrapVideoElement(element);
    const seen: string[] = [];
    player.onEvent((event) => seen.push(event));
    element.dispatchEvent(new Event('pause'));
    element.dispatchEvent(new Event('play'));
    expect(seen).toEqual(['pause', 'play']);
    element.isConnected = false;
    element.dispatchEvent(new Event('pause'));
    expect(seen).toEqual(['pause', 'play']);
    player.release();
  });
});
