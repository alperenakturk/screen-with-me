import { GAME_KEEPALIVE_MS, KEEPALIVE, KEEPALIVE_ACK } from '@swm/shared/keepalive';
import { OPEN, openSocket, UPGRADE_CODE, type SwmSocket } from '@swm/shared/socket';

/**
 * `open`: the table has answered. The last three are final: this app is too old for the table, no place left, another
 * game goes on under this id.
 */
export type LineState = 'connecting' | 'open' | 'reconnecting' | 'away' | 'closed' | 'outdated' | 'full' | 'other';

export interface LineOptions<Out, In> {
  origin: string;
  /** The table's kind in the server's address: `games`, `draw`, `quiz`, `duel`, `sea`. */
  path: string;
  table: string;
  /** Said first on every new connection. */
  hello(): Out;
  onMessage(message: In): void;
  onState(state: LineState): void;
  /** Every this many keepalives a real question (`GAME_CLOCK_EVERY` or `TABLE_CLOCK_EVERY`): it wakes the table, so it costs. */
  clockEvery: number;
  open?(url: string): SwmSocket;
}

/** One connection to one table. It comes back by itself; the seat is the phone's own, so it is the same seat again. */
export interface Line<Out> {
  connect(): void;
  /** `false`: nothing was sent, there is no line right now. */
  send(message: Out): boolean;
  /** The phone is locked or shows another app, or is back. */
  away(on: boolean): void;
  retry(): void;
  close(): void;
}

const REFUSED: Partial<Record<number, LineState>> = { 4000: 'outdated', 4001: 'full', 4002: 'other' };
const RETRY_MS = 500;
const RETRY_MAX_MS = 10_000;
const SPREAD_MS = 300;
/** Closed for sending far too much: never knock again at once. */
const FLOOD_CLOSE = 1008;
const FLOOD_MS = 10_000;
/** A connection that neither opens nor closes (`openSocket` tries its second way within this time). */
const OPEN_MS = 16_000;
const CHECK_MS = 5_000;
/** A phone that wakes up or changes networks may keep a line that carries nothing: no answer for this long = a new one. */
const DEAD_MS = 8_000;

export function createLine<Out extends { t: string }, In extends { t: string }>(options: LineOptions<Out, In>): Line<Out> {
  const { open = (url: string) => openSocket(url) } = options;
  const url = `${options.origin.replace(/^http/, 'ws')}/api/${options.path}/${encodeURIComponent(options.table)}/ws`;
  let socket: SwmSocket | null = null;
  let state: LineState | null = null;
  let tries = 0;
  let ticks = 0;
  let sentAt = 0;
  let askedAt = 0;
  let heardAt = 0;
  let again: ReturnType<typeof setTimeout> | undefined;
  let check: ReturnType<typeof setInterval> | undefined;

  const become = (next: LineState) => {
    if (next === state) return;
    state = next;
    options.onState(next);
  };
  /** Nothing opens any more, or not until the phone is back. */
  const resting = () => state === 'closed' || state === 'away' || state === 'outdated' || state === 'full' || state === 'other';

  function drop() {
    clearTimeout(again);
    clearInterval(check);
    const old = socket;
    socket = null;
    old?.close(1000);
  }

  function dial() {
    drop();
    become(state === null || state === 'connecting' ? 'connecting' : 'reconnecting');
    const mine = open(url);
    const since = Date.now();
    socket = mine;
    let up = false;
    check = setInterval(() => {
      const now = Date.now();
      if (!up) { if (now - since >= OPEN_MS) later(0); return; }
      if (askedAt > heardAt && now - askedAt >= DEAD_MS) return dial();
      if (now - sentAt < GAME_KEEPALIVE_MS) return;
      sentAt = now;
      if (askedAt <= heardAt) askedAt = now;
      mine.send(ticks++ % options.clockEvery === 0 ? '{"t":"ping"}' : KEEPALIVE);
    }, CHECK_MS);
    mine.addEventListener('open', () => {
      if (socket !== mine) return;
      up = true;
      ticks = 0;
      sentAt = heardAt = Date.now();
      askedAt = 0;
      mine.send(JSON.stringify(options.hello()));
    });
    mine.addEventListener('message', ({ data }) => {
      if (socket !== mine) return;
      heardAt = Date.now();
      // Asked and answered within the same millisecond is an answer too.
      askedAt = 0;
      if (data === KEEPALIVE_ACK) return;
      let message: In | null;
      try { message = JSON.parse(data) as In | null; } catch { return; }
      if (typeof message !== 'object' || typeof message?.t !== 'string') return;
      if (message.t === 'welcome') { tries = 0; become('open'); }
      options.onMessage(message);
    });
    mine.addEventListener('close', ({ code }) => {
      if (socket === mine) later(code);
    });
  }

  function later(code: number) {
    drop();
    const no = REFUSED[code];
    if (no) return become(no);
    become('reconnecting');
    const wait = code === UPGRADE_CODE ? 0 : code === FLOOD_CLOSE ? FLOOD_MS : Math.min(RETRY_MAX_MS, RETRY_MS * 2 ** tries++);
    again = setTimeout(dial, wait + Math.random() * SPREAD_MS);
  }

  return {
    connect() { if (state === null) dial(); },
    send(message) {
      if (state !== 'open' || socket?.readyState !== OPEN) return false;
      socket.send(JSON.stringify(message));
      return true;
    },
    away(on) {
      if (on === (state === 'away') || (on && resting())) return;
      if (on) { drop(); return become('away'); }
      tries = 0;
      dial();
    },
    retry() {
      if (resting() || state === 'open' || state === null) return;
      tries = 0;
      dial();
    },
    close() { drop(); become('closed'); },
  };
}
