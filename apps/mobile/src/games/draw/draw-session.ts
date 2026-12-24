import {
  DRAW_PROTOCOL_VERSION, type DrawClientMessage, type DrawLang, type DrawRounds, type DrawServerMessage, type DrawTarget, type DrawTopic,
} from '@swm/shared/games/draw';
import { GAME_CLOCK_EVERY } from '@swm/shared/keepalive';
import { createTableClock } from '../clock.ts';
import { createLine, type Line, type LineOptions } from '../line.ts';
import type { Seat } from '../match/match-session.ts';
import { createDrawStore, drawing, mayGuess, type DrawStore, type Mark } from './draw-store.ts';

export interface DrawOptions extends Seat {
  /** The language of the words, if I open the table. */
  lang: DrawLang;
  connect?(options: LineOptions<DrawClientMessage, DrawServerMessage>): Line<DrawClientMessage>;
}

export interface DrawSettings { lang?: DrawLang; rounds?: DrawRounds; topic?: DrawTopic; target?: DrawTarget }

export interface DrawSession {
  store: DrawStore;
  settings(change: DrawSettings): void;
  start(): void;
  /** Ends the running game for everybody; only the host may. */
  reset(): void;
  choose(index: number): void;
  /** My drawing: a piece of a line, a fill, undo, redo, clear. Seen at once, sent in order. */
  mark(mark: Mark): void;
  /** `false`: there is no line, the words stay in the field. */
  guess(text: string): boolean;
  /** Milliseconds left of this phase; 0 without a clock. */
  left(): number;
  away(on: boolean): void;
  retry(): void;
  leave(): void;
}

/** The table answers three undos at once and then one a second (it sends the whole drawing to everybody each time). */
const UNDOS = 3;
const UNDO_MS = 1100;
/** The time is up and the table still says nothing: a question wakes it. */
const LATE_MS = 1500;

export function createDraw(options: DrawOptions): DrawSession {
  const { name, avatar, cid, lang } = options;
  const store = createDrawStore(lang);
  const clock = createTableClock();
  /** My marks on their way. Behind an undo that has to wait, everything waits, or the table would undo the wrong line. */
  let box: Mark[] = [];
  let undos: number[] = [];
  let pumping: ReturnType<typeof setTimeout> | undefined;
  let late: ReturnType<typeof setTimeout> | undefined;

  const line = (options.connect ?? createLine<DrawClientMessage, DrawServerMessage>)({
    origin: options.origin, path: 'draw', table: options.table, clockEvery: GAME_CLOCK_EVERY,
    hello: () => ({ t: 'hello', v: DRAW_PROTOCOL_VERSION, name, avatar, cid, lang }),
    onState(state) {
      if (state !== 'open') empty();
      store.link(state);
    },
    onMessage(message) {
      if (message.t === 'welcome' || message.t === 'pong') clock.hear(message.now);
      store.receive(message);
      if (message.t !== 'state') return;
      if (message.phase !== 'draw') empty();
      watch();
    },
  });

  function empty() {
    box = [];
    undos = [];
    clearTimeout(pumping);
    pumping = undefined;
  }

  function pump() {
    pumping = undefined;
    while (box.length) {
      const next = box[0]!;
      if (next.t === 'undo' || next.t === 'redo') {
        const now = Date.now();
        undos = undos.filter((at) => now - at < UNDOS * UNDO_MS);
        if (undos.length >= UNDOS) { pumping = setTimeout(pump, undos[0]! + UNDOS * UNDO_MS - now); return; }
        undos.push(now);
      }
      if (!line.send(next)) return empty();
      box.shift();
    }
  }

  function watch() {
    clearTimeout(late);
    const { endsAt } = store.get();
    if (endsAt === null) return;
    late = setTimeout(() => { line.send({ t: 'ping' }); watch(); }, Math.max(clock.left(endsAt), LATE_MS) + LATE_MS);
  }

  line.connect();

  return {
    store,
    settings: (change) => void line.send({ t: 'settings', ...change }),
    start: () => void line.send({ t: 'start' }),
    reset: () => void line.send({ t: 'reset' }),
    choose: (index) => void line.send({ t: 'choose', index }),
    mark(mark) {
      const state = store.get();
      if (state.link !== 'open' || !drawing(state) || (mark.t === 'undo' && !state.mayUndo) || (mark.t === 'redo' && !state.mayRedo)) return;
      store.mark(mark);
      box.push(mark);
      if (!pumping) pump();
    },
    guess(text) {
      if (!mayGuess(store.get()) || !line.send({ t: 'guess', text })) return false;
      store.guessed(text);
      return true;
    },
    left() {
      const { endsAt } = store.get();
      return endsAt === null ? 0 : clock.left(endsAt);
    },
    away: (on) => line.away(on),
    retry: () => line.retry(),
    leave() {
      empty();
      clearTimeout(late);
      line.close();
    },
  };
}
