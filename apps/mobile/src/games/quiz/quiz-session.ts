import { GAME_CLOCK_EVERY } from '@swm/shared/keepalive';
import { encodeSeen, QUIZ_PROTOCOL_VERSION, QUIZ_SEEN_KEEP, type QuizCategory, type QuizClientMessage, type QuizJoker, type QuizLang, type QuizServerMessage } from '@swm/shared/games/quiz';
import { createTableClock } from '../clock.ts';
import { createLine, type Line, type LineOptions } from '../line.ts';
import type { Seat } from '../match/match-session.ts';
import { answersOf, canAnswer, createQuizStore, enough, isHost, mayJoke, type QuizStore } from './quiz-store.ts';

export type QuizSettings = Omit<Extract<QuizClientMessage, { t: 'settings' }>, 't'>;

export interface QuizOptions extends Seat {
  /** The phone's language: whoever comes first asks in it. */
  lang: QuizLang;
  /** Questions this phone has already been asked, the newest last; the table picks others. */
  seen?: readonly number[];
  onSeen?(ids: readonly number[]): void;
  now?(): number;
  connect?(options: LineOptions<QuizClientMessage, QuizServerMessage>): Line<QuizClientMessage>;
}

export interface QuizSession {
  store: QuizStore;
  /** `false`: too late, already answered, or no line. */
  answer(pick: number): boolean;
  guess(num: number): boolean;
  joker(kind: QuizJoker): void;
  pick(topic: QuizCategory): void;
  /** The host's, between two games. */
  set(settings: QuizSettings): void;
  start(): void;
  /** Milliseconds until the running question, pick or reveal ends. */
  left(): number;
  away(on: boolean): void;
  retry(): void;
  leave(): void;
}

export function createQuiz(options: QuizOptions): QuizSession {
  const { name, avatar, cid, lang } = options;
  const store = createQuizStore();
  const clock = createTableClock(options.now);
  let seen = [...(options.seen ?? [])].slice(-QUIZ_SEEN_KEEP);

  function remember(id: number | undefined) {
    if (id === undefined || seen.includes(id)) return;
    seen = [...seen, id].slice(-QUIZ_SEEN_KEEP);
    options.onSeen?.(seen);
  }

  const line = (options.connect ?? createLine<QuizClientMessage, QuizServerMessage>)({
    origin: options.origin, path: 'quiz', table: options.table, clockEvery: GAME_CLOCK_EVERY,
    hello: () => ({ t: 'hello', v: QUIZ_PROTOCOL_VERSION, name, avatar, cid, lang, ...(seen.length ? { seen: encodeSeen(seen) } : {}) }),
    onState: (state) => store.link(state),
    onMessage(message) {
      if (message.t === 'welcome' || message.t === 'pong') clock.hear(message.now);
      if (message.t === 'state') remember(message.qid);
      store.receive(message);
    },
  });
  line.connect();

  const table = () => store.get().table;
  const between = () => isHost(store.get()) && (table()?.phase === 'lobby' || table()?.phase === 'over');

  return {
    store,
    answer(pick) {
      const state = store.get();
      if (!canAnswer(state) || state.table!.guess || answersOf(state)[pick]?.look !== 'free') return false;
      if (!line.send({ t: 'answer', n: state.table!.n, pick })) return false;
      store.mine({ pick });
      return true;
    },
    guess(num) {
      const state = store.get();
      if (!canAnswer(state) || !state.table!.guess || !line.send({ t: 'answer', n: state.table!.n, num })) return false;
      store.mine({ num });
      return true;
    },
    joker(kind) {
      const state = store.get();
      if (mayJoke(state, kind) && line.send({ t: 'joker', n: state.table!.n, kind })) store.joked(kind);
    },
    pick(cat) {
      const { table: now, me } = store.get();
      if (now?.phase === 'pick' && now.picker === me && now.offer?.includes(cat)) line.send({ t: 'pick', cat });
    },
    set(settings) { if (between()) line.send({ t: 'settings', ...settings }); },
    start() { if (between() && enough(store.get())) line.send({ t: 'start' }); },
    left: () => { const ends = table()?.endsAt; return ends == null ? 0 : clock.left(ends); },
    away: (on) => line.away(on),
    retry: () => line.retry(),
    leave: () => line.close(),
  };
}
