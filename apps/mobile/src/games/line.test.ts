import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SocketEvents, SwmSocket } from '@swm/shared/socket';
import { createLine, type LineState } from './line.ts';

class FakeSocket {
  readyState = 0;
  transport = 'ws' as const;
  sent: string[] = [];
  closed: number | undefined;
  private listeners: { [K in keyof SocketEvents]?: ((e: SocketEvents[K]) => void)[] } = {};
  constructor(readonly url: string) {}
  addEventListener<K extends keyof SocketEvents>(type: K, listener: (e: SocketEvents[K]) => void) {
    ((this.listeners[type] ??= []) as ((e: SocketEvents[K]) => void)[]).push(listener);
  }
  send(data: string) { this.sent.push(data); }
  close(code = 1000) { this.closed = code; this.readyState = 3; }
  open() { this.readyState = 1; for (const l of this.listeners.open ?? []) l({}); }
  says(message: unknown) { for (const l of this.listeners.message ?? []) l({ data: JSON.stringify(message) }); }
  drops(code = 1006) { this.readyState = 3; for (const l of this.listeners.close ?? []) l({ code, reason: '', wasClean: false }); }
}

function table() {
  const sockets: FakeSocket[] = [];
  const states: LineState[] = [];
  const heard: unknown[] = [];
  const line = createLine<{ t: string }, { t: string }>({
    origin: 'https://example.test', path: 'draw', table: 'a b', clockEvery: 4,
    hello: () => ({ t: 'hello' }),
    onMessage: (m) => heard.push(m),
    onState: (s) => states.push(s),
    open: (url) => { const s = new FakeSocket(url); sockets.push(s); return s as unknown as SwmSocket; },
  });
  return { line, sockets, states, heard, last: () => sockets.at(-1)! };
}
const welcome = (s: FakeSocket) => { s.open(); s.says({ t: 'welcome', you: 'me' }); };

describe('the line to a table', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.spyOn(Math, 'random').mockReturnValue(0); });
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

  it('says hello first and is open once the table has answered', () => {
    const { line, last, states, heard } = table();
    line.connect();
    expect(last().url).toBe('wss://example.test/api/draw/a%20b/ws');
    expect(line.send({ t: 'start' })).toBe(false);
    last().open();
    expect(last().sent).toEqual(['{"t":"hello"}']);
    expect(states).toEqual(['connecting']);
    last().says({ t: 'welcome', you: 'me' });
    expect(states).toEqual(['connecting', 'open']);
    expect(heard).toEqual([{ t: 'welcome', you: 'me' }]);
    expect(line.send({ t: 'start' })).toBe(true);
  });

  it('comes back by itself after a drop, each time a little later', () => {
    const { line, sockets, last, states } = table();
    line.connect();
    welcome(last());
    last().drops();
    expect(states.at(-1)).toBe('reconnecting');
    vi.advanceTimersByTime(499);
    expect(sockets).toHaveLength(1);
    vi.advanceTimersByTime(1);
    expect(sockets).toHaveLength(2);
    last().drops();
    vi.advanceTimersByTime(999);
    expect(sockets).toHaveLength(2);
    vi.advanceTimersByTime(1);
    expect(sockets).toHaveLength(3);
    welcome(last());
    expect(states.at(-1)).toBe('open');
  });

  it('stops when the table says no for good', () => {
    for (const [code, state] of [[4000, 'outdated'], [4001, 'full'], [4002, 'other']] as const) {
      const { line, sockets, last, states } = table();
      line.connect();
      last().open();
      last().drops(code);
      vi.advanceTimersByTime(60_000);
      expect(states.at(-1)).toBe(state);
      expect(sockets).toHaveLength(1);
    }
  });

  it('waits ten seconds after it was closed for sending too much', () => {
    const { line, sockets, last } = table();
    line.connect();
    welcome(last());
    last().drops(1008);
    vi.advanceTimersByTime(9_000);
    expect(sockets).toHaveLength(1);
    vi.advanceTimersByTime(1_500);
    expect(sockets).toHaveLength(2);
  });

  it('keeps the line warm, with a real question now and then', () => {
    const { line, last } = table();
    line.connect();
    welcome(last());
    for (let i = 0; i < 8; i++) { vi.advanceTimersByTime(15_000); last().says({ t: 'hb' }); }
    expect(last().sent.slice(1)).toEqual(['{"t":"ping"}', '{"t":"hb"}', '{"t":"hb"}', '{"t":"hb"}', '{"t":"ping"}', '{"t":"hb"}', '{"t":"hb"}', '{"t":"hb"}']);
  });

  it('finds a line that died without a word and opens a new one', () => {
    const { line, sockets, last, heard } = table();
    line.connect();
    const first = last();
    welcome(first);
    vi.advanceTimersByTime(15_000);
    vi.advanceTimersByTime(10_000);
    expect(sockets).toHaveLength(2);
    expect(first.closed).toBe(1000);
    // What the old one still says, or its late end, counts for nothing.
    first.says({ t: 'state' });
    first.drops();
    vi.advanceTimersByTime(1_000);
    expect(heard).toHaveLength(1);
    expect(sockets).toHaveLength(2);
  });

  it('closes while the phone is locked and is back at once', () => {
    const { line, sockets, last, states } = table();
    line.connect();
    welcome(last());
    line.away(true);
    expect(last().closed).toBe(1000);
    vi.advanceTimersByTime(600_000);
    expect(sockets).toHaveLength(1);
    line.away(false);
    expect(sockets).toHaveLength(2);
    welcome(last());
    expect(states.at(-1)).toBe('open');
  });

  it('opens nothing after it was closed', () => {
    const { line, sockets, last, states } = table();
    line.connect();
    welcome(last());
    line.close();
    line.away(true);
    line.away(false);
    line.retry();
    vi.advanceTimersByTime(60_000);
    expect(sockets).toHaveLength(1);
    expect(states.at(-1)).toBe('closed');
  });

  it('"Try again" does not wait for the next try', () => {
    const { line, sockets, last } = table();
    line.connect();
    last().drops();
    line.retry();
    expect(sockets).toHaveLength(2);
    vi.advanceTimersByTime(3_000);
    expect(sockets).toHaveLength(2);
  });

  it('leaves out what is not a message', () => {
    const { line, last, heard } = table();
    line.connect();
    last().open();
    last().says(null);
    last().says('x');
    last().says({ no: 1 });
    expect(heard).toEqual([]);
  });
});
