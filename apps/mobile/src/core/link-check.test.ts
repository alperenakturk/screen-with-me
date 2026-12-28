import { describe, expect, it, vi } from 'vitest';
import { checkVideo } from './link-check.ts';

const answers = (status: number, body: unknown = '') => vi.fn(async (_address: string) => ({ status, text: async () => (typeof body === 'string' ? body : JSON.stringify(body)) }));

describe('is there such a video', () => {
  it('asks YouTube itself and tells the title', async () => {
    const ask = answers(200, { title: ' Big Buck Bunny ', author_name: 'Blender' });
    expect(await checkVideo('aqz-KE-bpKQ', ask)).toEqual({ kind: 'there', title: 'Big Buck Bunny' });
    expect(ask).toHaveBeenCalledWith('https://www.youtube.com/oembed?format=json&url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3Daqz-KE-bpKQ');
  });

  it.each([[400, 'gone'], [404, 'gone'], [401, 'locked'], [403, 'locked'], [429, 'unknown'], [500, 'unknown']])('%i means %s', async (status, kind) => {
    expect(await checkVideo('aqz-KE-bpKQ', answers(status, 'Bad Request'))).toEqual({ kind });
  });

  it('knows nothing when the answer makes no sense, the line is down or it takes too long', async () => {
    expect(await checkVideo('aqz-KE-bpKQ', answers(200, '<html>'))).toEqual({ kind: 'unknown' });
    expect(await checkVideo('aqz-KE-bpKQ', answers(200, { title: 5 }))).toEqual({ kind: 'unknown' });
    expect(await checkVideo('aqz-KE-bpKQ', async () => { throw new Error('offline'); })).toEqual({ kind: 'unknown' });
    vi.useFakeTimers();
    const slow = checkVideo('aqz-KE-bpKQ', () => new Promise(() => {}));
    await vi.advanceTimersByTimeAsync(5000);
    expect(await slow).toEqual({ kind: 'unknown' });
    vi.useRealTimers();
  });

  it('a title is only words, and not too long', async () => {
    const answer = await checkVideo('aqz-KE-bpKQ', answers(200, { title: `One\u202e\ntwo ${'x'.repeat(500)}` }));
    expect(answer.kind === 'there' && answer.title.startsWith('One two') && answer.title.length <= 200).toBe(true);
  });
});
