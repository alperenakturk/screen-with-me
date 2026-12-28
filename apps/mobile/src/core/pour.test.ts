import type { ClientMessage } from '@swm/shared/protocol';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fits, pour, POUR_GAP_MS } from './pour.ts';

const videos = ['aaaaaaaaaaa', 'bbbbbbbbbbb', 'ccccccccccc'].map((id, i) => ({ id, short: i === 1, title: i === 0 ? 'Ice' : null }));

describe('many videos in one go', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('go one after the other in their order, a little apart, as the room takes them', () => {
    const sent: ClientMessage[] = [];
    pour(videos, 'enqueue', (m) => { sent.push(m); return true; });
    expect(sent).toEqual([{ t: 'enqueue', media: { kind: 'youtube', id: 'aaaaaaaaaaa' }, title: 'Ice' }]);
    vi.advanceTimersByTime(POUR_GAP_MS);
    expect(sent[1]).toEqual({ t: 'enqueue', media: { kind: 'youtube', id: 'bbbbbbbbbbb', short: true } });
    vi.advanceTimersByTime(10 * POUR_GAP_MS);
    expect(sent).toHaveLength(3);
  });

  it('the first one starts at once when they are to play now', () => {
    const sent: ClientMessage[] = [];
    pour(videos, 'load', (m) => { sent.push(m); return true; });
    vi.advanceTimersByTime(10 * POUR_GAP_MS);
    expect(sent.map((m) => m.t)).toEqual(['load', 'enqueue', 'enqueue']);
  });

  it('wait when the line is away, and stop when somebody leaves the room', () => {
    let line = true;
    const sent: ClientMessage[] = [];
    const stop = pour(videos, 'enqueue', (m) => { if (line) sent.push(m); return line; });
    line = false;
    vi.advanceTimersByTime(5 * POUR_GAP_MS);
    expect(sent).toHaveLength(1);
    line = true;
    vi.advanceTimersByTime(POUR_GAP_MS);
    expect(sent).toHaveLength(2);
    stop();
    vi.advanceTimersByTime(10 * POUR_GAP_MS);
    expect(sent).toHaveLength(2);
  });

  it('only as many as the queue has room for; the one that starts now needs none', () => {
    expect(fits(0, 50, 'enqueue')).toBe(50);
    expect(fits(90, 50, 'enqueue')).toBe(10);
    expect(fits(90, 50, 'load')).toBe(11);
    expect(fits(100, 50, 'enqueue')).toBe(0);
    expect(fits(100, 50, 'load')).toBe(1);
  });
});
