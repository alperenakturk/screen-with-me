import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ServerClock } from './clock.ts';
import { RoomConnection } from './connection.ts';
import { KEEPALIVE_ACK } from './keepalive.ts';

/** Sahte WebSocket: açılır, gönderilenleri kaydeder; sunucu cevabını test yazar. */
class FakeSocket {
  static OPEN = 1;
  static all: FakeSocket[] = [];
  readyState = 0;
  sent: { t: string; c?: number }[] = [];
  private listeners: Record<string, ((event: { data?: string }) => void)[]> = {};
  constructor(readonly url: string) {
    FakeSocket.all.push(this);
    setTimeout(() => {
      this.readyState = 1;
      this.emit('open');
    }, 0);
  }
  addEventListener(type: string, fn: (event: { data?: string }) => void) {
    (this.listeners[type] ??= []).push(fn);
  }
  send(raw: string) {
    this.sent.push(JSON.parse(raw));
  }
  close() {
    this.readyState = 3;
  }
  emit(type: string, data?: unknown) {
    for (const fn of this.listeners[type] ?? []) fn({ data: data === undefined ? undefined : JSON.stringify(data) });
  }
  /** Sunucu bağlantıyı bu kodla kapatır. */
  closeWith(code: number) {
    this.readyState = 3;
    for (const fn of this.listeners['close'] ?? []) fn({ code } as never);
  }
  /** Sunucu: bu bağlantıdaki son ping'e cevap ver. */
  pong() {
    const ping = [...this.sent].reverse().find((m) => m.t === 'ping');
    if (ping) this.emit('message', { t: 'pong', c: ping.c, s: Date.now() });
  }
}

function connect() {
  const conn = new RoomConnection({
    serverUrl: 'http://test',
    roomId: 'abc123',
    name: 'Ali',
    clock: new ServerClock(() => Date.now()),
    onMessage: () => {},
  });
  conn.connect();
  return conn;
}

beforeEach(() => {
  vi.useFakeTimers({ now: 1_000_000 });
  FakeSocket.all = [];
  vi.stubGlobal('WebSocket', FakeSocket);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('RoomConnection silence detection', () => {
  it('reconnects when pings get no answer (half-open connection)', async () => {
    const conn = connect();
    await vi.advanceTimersByTimeAsync(5);
    FakeSocket.all[0]!.pong(); // ilk cevaplar geldi, sonra sunucu sustu
    await vi.advanceTimersByTimeAsync(40_000);
    expect(FakeSocket.all.length).toBe(2);
    conn.close();
  });

  it('stays connected while the server answers, even if pings are far apart', async () => {
    const conn = connect();
    await vi.advanceTimersByTimeAsync(5);
    for (let i = 0; i < 12; i++) {
      await vi.advanceTimersByTimeAsync(10_000);
      FakeSocket.all[0]!.pong();
    }
    expect(FakeSocket.all.length).toBe(1);
    conn.close();
  });
});

describe('RoomConnection keepalive (QUOTA1a)', () => {
  it('sends the free keepalive on most ticks and a real clock ping once every 5 minutes', async () => {
    const conn = connect();
    await vi.advanceTimersByTimeAsync(5);
    const socket = FakeSocket.all[0]!;
    await vi.advanceTimersByTimeAsync(2_000); // the first pings after opening (clock samples)
    socket.sent.length = 0;
    for (let i = 0; i < 60; i++) {
      await vi.advanceTimersByTimeAsync(10_000);
      socket.emit('message', JSON.parse(KEEPALIVE_ACK));
      socket.pong();
    }
    const kinds = socket.sent.map((m) => m.t);
    expect(kinds.filter((t) => t === 'ping').length).toBe(2);
    expect(kinds.filter((t) => t === 'hb').length).toBe(58);
    conn.close();
  });

  it('stays connected on keepalive answers between pings and never hands them to the page', async () => {
    const seen: string[] = [];
    const conn = new RoomConnection({
      serverUrl: 'http://test',
      roomId: 'abc123',
      name: 'Alex',
      clock: new ServerClock(() => Date.now()),
      onMessage: (m) => seen.push(m.t),
    });
    conn.connect();
    await vi.advanceTimersByTimeAsync(5);
    const socket = FakeSocket.all[0]!;
    socket.pong();
    for (let i = 0; i < 18; i++) {
      await vi.advanceTimersByTimeAsync(10_000);
      // The runtime answers the keepalive, the object the real pings.
      if (socket.sent.at(-1)?.t === 'hb') socket.emit('message', JSON.parse(KEEPALIVE_ACK));
      else socket.pong();
    }
    expect(FakeSocket.all.length).toBe(1);
    expect(seen).not.toContain('hb');
    conn.close();
  });
});

describe('RoomConnection after a flood close (QUOTA1a)', () => {
  it('waits 10 s before reconnecting, doubles the wait for a repeat within 2 min, up to 2 min', async () => {
    const conn = connect();
    await vi.advanceTimersByTimeAsync(5);
    const waits: number[] = [];
    for (let round = 0; round < 6; round++) {
      const n = FakeSocket.all.length;
      FakeSocket.all[n - 1]!.closeWith(1008);
      const start = Date.now();
      while (FakeSocket.all.length === n) await vi.advanceTimersByTimeAsync(500);
      waits.push(Math.round((Date.now() - start) / 1000));
      await vi.advanceTimersByTimeAsync(5);
    }
    expect(waits).toEqual([10, 20, 40, 80, 120, 120]);
    conn.close();
  });

  it('starts again at 10 s once 2 minutes passed without another flood close', async () => {
    const conn = connect();
    await vi.advanceTimersByTimeAsync(5);
    FakeSocket.all[0]!.closeWith(1008);
    await vi.advanceTimersByTimeAsync(10_500);
    expect(FakeSocket.all.length).toBe(2);
    // The server keeps answering, then much later another flood close.
    for (let i = 0; i < 15; i++) {
      await vi.advanceTimersByTimeAsync(10_000);
      FakeSocket.all[1]!.emit('message', { t: 'hb' });
      FakeSocket.all[1]!.pong();
    }
    FakeSocket.all[1]!.closeWith(1008);
    await vi.advanceTimersByTimeAsync(9_000);
    expect(FakeSocket.all.length).toBe(2);
    await vi.advanceTimersByTimeAsync(1_500);
    expect(FakeSocket.all.length).toBe(3);
    conn.close();
  });

  it('a normal drop still reconnects within about a second', async () => {
    const conn = connect();
    await vi.advanceTimersByTimeAsync(5);
    FakeSocket.all[0]!.closeWith(1006);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(FakeSocket.all.length).toBe(2);
    conn.close();
  });
});

describe('RoomConnection.setAway (card APP3)', () => {
  const aways = (s: FakeSocket) => s.sent.filter((m) => m.t === 'away').map((m) => (m as { on?: boolean }).on);
  const hello = (s: FakeSocket) => s.sent.find((m) => m.t === 'hello') as { away?: boolean } | undefined;

  it('tells the server once for each change', async () => {
    const conn = connect();
    await vi.advanceTimersByTimeAsync(5);
    conn.setAway(true);
    conn.setAway(true);
    conn.setAway(false);
    conn.setAway(false);
    expect(aways(FakeSocket.all[0]!)).toEqual([true, false]);
    conn.close();
  });

  it('a connection that opens while away says so in its hello, one that opens after coming back does not', async () => {
    const conn = connect();
    await vi.advanceTimersByTimeAsync(5);
    expect(hello(FakeSocket.all[0]!)).not.toHaveProperty('away');
    conn.setAway(true);
    FakeSocket.all[0]!.closeWith(1006);
    await vi.advanceTimersByTimeAsync(1_500);
    expect(hello(FakeSocket.all[1]!)?.away).toBe(true);
    conn.setAway(false);
    FakeSocket.all[1]!.closeWith(1006);
    await vi.advanceTimersByTimeAsync(3_000);
    expect(hello(FakeSocket.all[2]!)).not.toHaveProperty('away');
    conn.close();
  });
});

/** Hiç açılmayan bağlantı (bazı mobil ağlarda el sıkışma asılı kalıyor); kapatılınca "close" olur. */
class HangingSocket extends FakeSocket {
  constructor(url: string) {
    super(url);
    this.readyState = 0;
  }
  override addEventListener(type: string, fn: (event: { data?: string }) => void) {
    // "open" hiç gelmesin.
    if (type !== 'open') super.addEventListener(type, fn);
  }
  override close() {
    this.readyState = 3;
    this.emit('close');
  }
}

describe('RoomConnection.labDrop (the Test Lab\'s "drop the connection")', () => {
  // The fake socket sends no close event on `close()`: what a browser does while the network is down.
  it('counts as dropped at once and comes back after the down time', async () => {
    const statuses: string[] = [];
    const conn = new RoomConnection({
      serverUrl: 'http://test',
      roomId: 'abc123',
      name: 'Alex',
      clock: new ServerClock(() => Date.now()),
      onMessage: () => {},
      onStatus: (s) => statuses.push(s),
    });
    conn.connect();
    await vi.advanceTimersByTimeAsync(5);
    expect(statuses.at(-1)).toBe('open');
    conn.labDrop(2_000);
    expect(statuses.at(-1)).toBe('reconnecting');
    await vi.advanceTimersByTimeAsync(1_900);
    expect(FakeSocket.all).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(200);
    expect(FakeSocket.all).toHaveLength(2);
    expect(statuses.at(-1)).toBe('open');
    // The old connection's own late close event changes nothing.
    FakeSocket.all[0]!.closeWith(4000);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(FakeSocket.all).toHaveLength(2);
    expect(statuses.at(-1)).toBe('open');
    conn.close();
  });
});

describe('RoomConnection open timeout', () => {
  it('gives up on a socket that never opens, tries the HTTP fallback, retries and counts the failures', async () => {
    vi.stubGlobal('WebSocket', HangingSocket);
    // The HTTP fallback cannot reach the server either.
    const fetches: string[] = [];
    vi.stubGlobal('fetch', (url: string) => {
      fetches.push(url);
      return Promise.reject(new TypeError('offline'));
    });
    const failures: number[] = [];
    const conn = new RoomConnection({
      serverUrl: 'http://test',
      roomId: 'abc123',
      name: 'Ali',
      clock: new ServerClock(() => Date.now()),
      onMessage: () => {},
      onFailures: (n) => failures.push(n),
    });
    conn.connect();
    await vi.advanceTimersByTimeAsync(5_000);
    expect(FakeSocket.all.length).toBe(1);
    expect(fetches).toEqual([]);
    await vi.advanceTimersByTimeAsync(2_000);
    expect(fetches[0]).toBe('http://test/api/rooms/abc123/ws?http=open');
    expect(failures).toEqual([1]);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(FakeSocket.all.length).toBeGreaterThanOrEqual(3);
    expect(failures.at(-1)).toBeGreaterThanOrEqual(2);
    conn.close();
  });
});

describe('handover: false (the Test Lab\'s fake friends)', () => {
  function storage() {
    const map = new Map<string, string>();
    vi.stubGlobal('sessionStorage', {
      getItem: (k: string) => map.get(k) ?? null,
      setItem: (k: string, v: string) => void map.set(k, String(v)),
      removeItem: (k: string) => void map.delete(k),
    });
    return map;
  }
  const open = (handover?: boolean, prev?: string) => {
    const conn = new RoomConnection({ serverUrl: 'http://test', roomId: 'abc123', name: 'Ali', clock: new ServerClock(() => Date.now()), onMessage: () => {}, ...(handover === undefined ? {} : { handover }), ...(prev === undefined ? {} : { prev }) });
    conn.connect();
    return conn;
  };

  it('neither takes the tab\'s handed-over member id nor leaves its own', async () => {
    const map = storage();
    map.set('swm:prev:abc123', JSON.stringify({ id: 'm-real', at: Date.now() }));
    const fake = open(false);
    await vi.advanceTimersByTimeAsync(1);
    const hello = FakeSocket.all[0]!.sent.find((m) => m.t === 'hello') as { prev?: string } | undefined;
    expect(hello?.prev).toBeUndefined();
    expect(map.has('swm:prev:abc123')).toBe(true);
    FakeSocket.all[0]!.emit('message', { t: 'welcome', you: 'm-fake', state: {}, queue: [], members: [], hostId: null, chat: [] });
    map.delete('swm:prev:abc123');
    fake.close();
    expect(map.has('swm:prev:abc123')).toBe(false);
  });

  it('a normal connection still takes and leaves it', async () => {
    const map = storage();
    map.set('swm:prev:abc123', JSON.stringify({ id: 'm-real', at: Date.now() }));
    const real = open();
    await vi.advanceTimersByTimeAsync(1);
    const hello = FakeSocket.all[0]!.sent.find((m) => m.t === 'hello') as { prev?: string } | undefined;
    expect(hello?.prev).toBe('m-real');
    real.close();
    expect(map.has('swm:prev:abc123')).toBe(true);
  });

  it('the phone app brings the member id it kept itself; a later welcome replaces it', async () => {
    open(false, 'm-phone');
    await vi.advanceTimersByTimeAsync(1);
    const socket = FakeSocket.all[0]!;
    expect(socket.sent.find((m) => m.t === 'hello')).toMatchObject({ prev: 'm-phone' });
    socket.emit('message', { t: 'welcome', you: 'm-new' });
    socket.closeWith(1006);
    await vi.advanceTimersByTimeAsync(2000);
    expect(FakeSocket.all[1]!.sent.find((m) => m.t === 'hello')).toMatchObject({ prev: 'm-new' });
  });
});
