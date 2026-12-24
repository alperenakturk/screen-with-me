// Review 9 (S9-6, S9-7): two small Worker functions, tested here with the shared unit tests, which CI runs.
import { describe, expect, it } from 'vitest';
import { withoutInternalHeaders } from '../../../apps/server/src/ip.ts';
import { labCheck } from '../../../apps/server/src/lab-check.ts';

describe('S9-6: a client cannot speak as the Worker', () => {
  it('drops every X-SWM-* header, whatever its case, and keeps the rest', () => {
    const request = new Request('https://site.example/api/rooms/abc123/ws', {
      headers: { 'X-SWM-Ip': 'made-up', 'x-swm-room': 'other', 'X-Swm-Anything': '1', Origin: 'https://site.example', 'X-Wipe-Token': 'kept' },
    });
    const clean = withoutInternalHeaders(request);
    expect([...clean.headers.keys()].filter((name) => name.startsWith('x-swm-'))).toEqual([]);
    expect(clean.headers.get('X-Wipe-Token')).toBe('kept');
    expect(clean.url).toBe(request.url);
  });

  it('keeps the method and the body', async () => {
    const clean = withoutInternalHeaders(new Request('https://site.example/x', { method: 'POST', body: 'hello', headers: { 'X-SWM-Lease': 'a' } }));
    expect(clean.method).toBe('POST');
    expect(await clean.text()).toBe('hello');
  });

  it('passes a request without them on untouched', () => {
    const request = new Request('https://site.example/x', { headers: { Accept: '*/*' } });
    expect(withoutInternalHeaders(request)).toBe(request);
  });
});

describe('S9-7: the open Test Lab switch works on this computer only', () => {
  const ask = async (origin: string) => {
    const url = new URL('/api/lab/check', origin);
    const request = new Request(url, { method: 'POST', body: '{"code":"anything"}', headers: { Origin: url.origin } });
    return (await labCheck(request, url, { SWM_LAB_OPEN: '1' }, async () => 'key')).json();
  };

  it('opens on localhost', async () => {
    expect(await ask('http://localhost:8787')).toEqual({ ok: true });
    expect(await ask('http://127.0.0.1:8787')).toEqual({ ok: true });
  });

  it('stays shut on a public address', async () => {
    expect(await ask('https://site.example')).toEqual({ ok: false });
    expect(await ask('https://localhost.site.example')).toEqual({ ok: false });
  });
});
