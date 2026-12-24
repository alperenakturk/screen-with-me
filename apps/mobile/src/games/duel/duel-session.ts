import { GAME_CLOCK_EVERY } from '@swm/shared/keepalive';
import { DUEL_PROTOCOL_VERSION, type DuelClientMessage, type DuelServerMessage } from '@swm/shared/games/duel';
import { letters, WORD_LENGTH, type Lang } from '@swm/shared/games/five-frames';
import { createLine, type Line, type LineOptions } from '../line.ts';
import type { Seat } from '../match/match-session.ts';
import { createDuelStore, maySet, maySit, mayType, myself, type DuelStore } from './duel-store.ts';

export type DuelSettings = Omit<Extract<DuelClientMessage, { t: 'settings' }>, 't'>;

export interface DuelOptions extends Seat {
  /** The phone's language: a table I open asks for words in it. */
  lang: Lang;
  /** I have just opened this table. */
  begin?: boolean;
  now?(): number;
  connect?(options: LineOptions<DuelClientMessage, DuelServerMessage>): Line<DuelClientMessage>;
}

export interface DuelSession {
  store: DuelStore;
  type(letter: string): void;
  back(): void;
  enter(): void;
  ready(on: boolean): void;
  /** Ready for the next game. */
  again(): void;
  sit(): void;
  /** Between two matches. */
  set(settings: DuelSettings): void;
  lang(lang: Lang): void;
  /** Milliseconds until the game's time is over; 0 without a limit. */
  left(): number;
  away(on: boolean): void;
  retry(): void;
  leave(): void;
}

export function createDuel(options: DuelOptions): DuelSession {
  const { name, avatar, cid, now = Date.now } = options;
  const store = createDuelStore(now);
  /** My language is said once, before anybody has chosen another. */
  let wish = options.begin ? options.lang : null;

  const line = (options.connect ?? createLine<DuelClientMessage, DuelServerMessage>)({
    origin: options.origin, path: 'duel', table: options.table, clockEvery: GAME_CLOCK_EVERY,
    hello: () => ({ t: 'hello', v: DUEL_PROTOCOL_VERSION, name, avatar, cid }),
    onState: (state) => store.link(state),
    onMessage(message) {
      store.receive(message);
      if (message.t !== 'state' || wish === null) return;
      if (message.phase === 'wait' && message.round === 0 && message.lang !== wish) line.send({ t: 'lang', lang: wish });
      wish = null;
    },
  });
  line.connect();

  return {
    store,
    type: (letter) => store.type(letter),
    back: () => store.back(),
    enter() {
      const state = store.get();
      if (!mayType(state)) return;
      if (letters(state.typed).length < WORD_LENGTH) return store.refuse('short');
      if (line.send({ t: 'guess', word: state.typed })) store.sent();
    },
    ready(on) { if (myself(store.get()) && store.get().table?.phase !== 'play') line.send({ t: 'ready', on }); },
    again() { if (myself(store.get()) && store.get().table?.phase === 'over') line.send({ t: 'rematch' }); },
    sit() { if (maySit(store.get())) line.send({ t: 'sit' }); },
    set(settings) { if (maySet(store.get())) line.send({ t: 'settings', ...settings }); },
    lang(lang) { if (maySet(store.get()) && store.get().table?.lang !== lang) line.send({ t: 'lang', lang }); },
    left() { const { endsAt } = store.get(); return endsAt === null ? 0 : Math.max(0, endsAt - now()); },
    away: (on) => line.away(on),
    retry: () => line.retry(),
    leave: () => line.close(),
  };
}
