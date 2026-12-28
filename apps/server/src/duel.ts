import { hubOptions } from './fallback-gate.ts';
import { meterObject } from './meter.ts';
import { DurableObject } from 'cloudflare:workers';
import { PollHub } from './fallback.ts';
import { labOnRequest, labRemembered } from './lab.ts';
import { RateLimiter } from './rate-limit.ts';
import type { Avatar } from '@swm/shared/protocol';
import {
  DUEL_DEFAULT_TIME,
  DUEL_IDLE_MS,
  DUEL_MAX_SEATS,
  DUEL_PROTOCOL_VERSION,
  boardDone,
  boardSolved,
  duelGuess,
  duelHoldsUp,
  duelOutcome,
  duelPlace,
  duelPoints,
  duelRanks,
  duelTimeUp,
  duelWordsVisible,
  hardModeMiss,
  matchOver,
  matchWinner,
  parseDuelMessage,
  practiceWord,
  type DuelClientMessage,
  type DuelPhase,
  type DuelPlayer,
  type DuelServerMessage,
  type DuelTime,
} from '@swm/shared/games/duel';
import { DEFAULT_LEVEL, dayNumber, decodeWords, duelAnswer, normalize, playableWords, score, soloWordsNear, type Lang, type Level } from '@swm/shared/games/five-frames';
import * as EN from '@swm/shared/games/words/en';
import * as TR from '@swm/shared/games/words/tr';
import { GHOST_MS, closeAsGone, closeGhosts, isGone, nextGhostCheck, noteClose, touch, wasGhost } from './ghost.ts';
import { personKey } from './person-key.ts';
import { FLOOD_CODE, floodGuard } from './limits.ts';
import { answerKeepalive, heardAt, startKeepalive } from './keepalive.ts';

const EMPTY_TTL_MS = 24 * 60 * 60 * 1000;
/**
 * SEC8-9 (security review 8, R8-18): a seated player gone this long gives the seat up, so the table never waits for
 * them for good: between games the seat is freed; during a game their board counts as finished. A local lab server
 * waits only a few seconds (the e2e `game-seats.mjs`).
 */
const SEAT_GRACE_MS = 60_000;
const LAB_SEAT_GRACE_MS = 3_000;
const MAX_SOCKETS = 40;
const MAX_PEOPLE = 60;

/** The word lists, unpacked once per isolate when a duel first needs them. */
const lists = new Map<Lang, { allowed: Set<string>; answers: string[]; bands: string }>();
function wordList(lang: Lang): { allowed: Set<string>; answers: string[]; bands: string } {
  let list = lists.get(lang);
  if (!list) {
    const mod = lang === 'tr' ? TR : EN;
    list = { ...decodeWords(mod.WORDS, mod.ANSWERS), bands: mod.BANDS };
    lists.set(lang, list);
  }
  return list;
}

interface Attachment {
  id: string;
  /** GHOST: when the last message came, and whether the alarm closed it as a dead connection (`ghost.ts`). */
  seen?: number;
  ghost?: boolean;
  name: string | null;
  /** Persistent browser id (the seat is tied to it; never sent to clients). */
  key?: string;
}

interface Person {
  pid: string;
  name: string;
  avatar?: Avatar;
}

interface Seat {
  key: string;
  ready: boolean;
  wins: number;
  guesses: string[];
  /** FW2: the time ran out on this board; points at this table (all games). */
  timeUp?: boolean;
  points?: number;
  /** SEC8-9: since when nobody of this seat is connected (never sent to clients). */
  awaySince?: number;
  /** G9-5: without a time limit: when this board counts as finished, because somebody waits and no guess comes. */
  idleAt?: number;
}

interface Saved {
  seats: (Seat | null)[];
  phase: DuelPhase;
  lang: Lang;
  /** The word of this game (never sent before the game is over). */
  answer: string;
  /** The day of the day's word, or null for a practice word. */
  daily: number | null;
  /** The table already played the day's word (every next game is practice). */
  dailyDone: boolean;
  winner: number | null;
  draw: boolean;
  /** GMP b: the seats in the order they found the word this game, and each seat's place once it is over. */
  solved: number[];
  ranks: number[];
  round: number;
  /** NG1: one game or best of three; hard mode. */
  bestOf: 1 | 3;
  hard: boolean;
  /** FW2: the time limit per game (seconds, 0 = none), when the running game's time ends, and the last game's points. */
  time: DuelTime;
  /** FW2: the words' level (the day's word and practice words come from it). */
  level: Level;
  endsAt: number | null;
  gained: number[];
  /** The match: wins per seat and games played in it; over = the next Ready starts a new match. */
  matchWins: number[];
  matchGames: number;
  people: Record<string, Person>;
  emptySince: number | null;
}

const fresh = (): Saved => ({
  seats: [null, null], phase: 'wait', lang: 'en', answer: '', daily: null, dailyDone: false, winner: null, draw: false, solved: [], ranks: [], round: 0,
  bestOf: 1, hard: false, time: DUEL_DEFAULT_TIME, level: DEFAULT_LEVEL, endsAt: null, gained: [], matchWins: [0, 0], matchGames: 0, people: {}, emptySince: null,
});

/** The platform's secure random numbers for practice words (never `Math.random`, review 4 R4-7). */
function secureRandom(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0]! / 0x1_0000_0000;
}

/**
 * ⚔️ Five Frames Duel: one table = one object (its id comes from the room). Two seats race on the same word; everyone
 * else watches. The answer and every guess live only here: each connection gets its own view (`view`), with its own
 * words and, for the other board, the marks only; the answer and all words once the game is over.
 */
export class Duel extends DurableObject<Env> {
  private data: Saved = fresh();
  private readonly limit = new RateLimiter(20, 8);
  /** A local lab server (`lab.ts`): only then does a `lab` message do anything. */
  private lab = false;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    meterObject(this, ctx, env, 'duel');
    startKeepalive(ctx);
    void ctx.blockConcurrencyWhile(async () => {
      const saved = await ctx.storage.get<Saved>('duel');
      if (saved?.seats) this.data = { ...fresh(), ...saved };
    });
  }

  private readonly polls = new PollHub({
    admit: (socket) => this.admit(socket),
    message: (socket, raw) => this.webSocketMessage(socket, raw),
    closed: (socket, code) => this.webSocketClose(socket, code),
    schedule: () => this.scheduleAlarm(),
  }, hubOptions(this.env));

  override async fetch(request: Request): Promise<Response> {
    this.lab = await labOnRequest(this.ctx.storage, this.env, request, this.lab);
    const polled = await this.polls.handle(request);
    if (polled) return polled;
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected WebSocket', { status: 426 });
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    await this.admit(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  private async admit(server: WebSocket): Promise<void> {
    if (this.sockets().length > MAX_SOCKETS) {
      this.sendTo(server, { t: 'error', code: 'full' });
      server.close(4001, 'full');
      return;
    }
    server.serializeAttachment({ id: crypto.randomUUID().slice(0, 8), name: null, seen: Date.now() } satisfies Attachment);
    if (this.data.emptySince !== null) {
      this.data.emptySince = null;
      await this.save();
    }
  }

  /** QUOTA1a: the per-connection message ceiling (`limits.ts`). */
  private readonly flood = floodGuard(this.env, 'MSG_RATE');
  /** QUOTA1a: a socket's last message or the runtime's last free-keepalive answer, whichever is later. */
  private readonly heard = (ws: unknown, seen: number | undefined) => heardAt(this.ctx, ws, seen);

  override async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    touch(ws);
    if (answerKeepalive(ws, raw)) return;
    // SEC8-1: a socket closed as a flooder or ghost (or closing, its client ignoring the Close frame) is done.
    if (isGone(ws)) return;
    // QUOTA1a: a connection that sends far more than any player would is closed (its leave runs once, here).
    if (!this.flood.allow(ws)) {
      closeAsGone(ws, FLOOD_CODE, 'flood', JSON.stringify({ t: 'error', code: 'rate' }));
      await this.left(ws);
      return;
    }
    const me = ws.deserializeAttachment() as Attachment;
    const message = typeof raw === 'string' ? parseDuelMessage(raw) : null;
    if (!message) return this.sendTo(ws, { t: 'error', code: 'bad' });
    if (message.t === 'ping') return this.sendTo(ws, { t: 'pong', now: Date.now() });
    if (!this.limit.allow(me.id)) return this.sendTo(ws, { t: 'error', code: 'rate' });
    if (message.t === 'hello') return me.name === null ? this.hello(ws, me, message) : this.sendTo(ws, { t: 'error', code: 'bad' });
    if (me.name === null || !me.key || !this.data.people[me.key]) return this.sendTo(ws, { t: 'error', code: 'bad' });
    await this.apply(ws, me.key, message);
  }

  override async webSocketClose(ws: WebSocket, code: number): Promise<void> {
    noteClose('duel', code);
    try {
      ws.close(code === 1005 ? 1000 : code);
    } catch {
      // Already closed.
    }
    if (wasGhost(ws)) return;
    await this.left(ws);
  }

  override async webSocketError(ws: WebSocket): Promise<void> {
    if (wasGhost(ws)) return;
    await this.left(ws);
  }

  override async alarm(): Promise<void> {
    const now = Date.now();
    await this.polls.sweepDue(now);
    // FW2: the running game's time ran out.
    if (this.data.phase === 'play' && this.data.endsAt !== null && now >= this.data.endsAt) {
      this.timeUp();
      await this.save();
      this.broadcast();
    }
    // GHOST: sockets silent past `GHOST_MS` died without a close frame; they leave like a real close.
    for (const ws of closeGhosts(this.sockets(), Date.now(), GHOST_MS, this.heard)) await this.left(ws);
    if (this.sockets().length === 0 && this.data.emptySince !== null && now - this.data.emptySince >= EMPTY_TTL_MS) {
      await this.ctx.storage.deleteAll();
      this.data = fresh();
      return;
    }
    const idle = this.endIdleBoards(now);
    if ((await this.freeAwaySeats(now)) || idle) {
      this.idleClocks();
      await this.save();
      this.broadcast();
    }
    await this.scheduleAlarm();
  }

  /** SEC8-9: notes since when each seat's player is gone (and clears it when they are back); true if anything changed. */
  private noteAway(except?: WebSocket): boolean {
    let changed = false;
    const now = Date.now();
    for (const s of this.data.seats) {
      if (!s) continue;
      const here = this.online(s.key, except);
      if (here && s.awaySince !== undefined) {
        delete s.awaySince;
        changed = true;
      } else if (!here && s.awaySince === undefined) {
        s.awaySince = now;
        changed = true;
      }
    }
    return changed;
  }

  private async seatGrace(): Promise<number> {
    this.lab ||= await labRemembered(this.ctx.storage, this.env);
    return this.lab ? LAB_SEAT_GRACE_MS : SEAT_GRACE_MS;
  }

  /** A seat whose player is gone past the grace and whose board still holds the table up. */
  private holdsUp(s: Seat | null, now: number, grace: number): s is Seat & { awaySince: number } {
    if (!s || s.awaySince === undefined || now - s.awaySince < grace) return false;
    return this.data.phase !== 'play' || !boardDone(s, this.data.answer);
  }

  /**
   * SEC8-9 (R8-18): a seat gone past the grace stops holding the table up. Between games it is freed (with its match
   * wins; the others start once all of them are ready); during a game its board counts as finished, and the game ends
   * once every board is.
   */
  private async freeAwaySeats(now: number): Promise<boolean> {
    const d = this.data;
    const grace = await this.seatGrace();
    let changed = false;
    d.seats.forEach((s, i) => {
      if (!this.holdsUp(s, now, grace) || this.online(s.key)) return;
      changed = true;
      if (d.phase === 'play') s.timeUp = true;
      else {
        d.seats[i] = null;
        if (i < d.matchWins.length) d.matchWins[i] = 0;
      }
    });
    if (!changed) return false;
    if (d.phase === 'play') {
      const outcome = duelOutcome(this.boards(), d.answer, -1, d.solved);
      if (outcome !== null) this.finish(outcome);
    } else if (this.allReady()) this.start();
    return true;
  }

  /** G9-5: in a game without a time limit a board that keeps a finished player waiting has a minute (`duelHoldsUp`); true if any clock started or stopped. */
  private idleClocks(except?: WebSocket): boolean {
    const d = this.data;
    const holds = d.phase === 'play' && d.endsAt === null ? duelHoldsUp(this.boards(), d.seats.map((s) => !!s && this.online(s.key, except)), d.answer) : [];
    let changed = false;
    d.seats.forEach((s, i) => {
      if (!s || !!holds[i] === (s.idleAt !== undefined)) return;
      changed = true;
      if (holds[i]) s.idleAt = Date.now() + DUEL_IDLE_MS;
      else delete s.idleAt;
    });
    return changed;
  }

  /** G9-5: boards whose minute is over count as finished, and the game ends once every board is. */
  private endIdleBoards(now: number): boolean {
    const d = this.data;
    const late = d.seats.filter((s): s is Seat => s?.idleAt !== undefined && now >= s.idleAt);
    if (d.phase !== 'play' || !late.length) return false;
    for (const s of late) s.timeUp = true;
    const outcome = duelOutcome(this.boards(), d.answer, -1, d.solved);
    if (outcome !== null) this.finish(outcome);
    return true;
  }

  private async hello(ws: WebSocket, me: Attachment, message: Extract<DuelClientMessage, { t: 'hello' }>): Promise<void> {
    if (message.v !== DUEL_PROTOCOL_VERSION) {
      this.sendTo(ws, { t: 'error', code: 'version' });
      ws.close(4000, 'version');
      return;
    }
    const key = personKey(message.cid, me.id);
    const d = this.data;
    const person = d.people[key] ?? { pid: crypto.randomUUID().slice(0, 8), name: message.name };
    person.name = message.name;
    if (message.avatar) person.avatar = message.avatar;
    delete d.people[key];
    d.people[key] = person;
    this.trimPeople();
    // The first two people sit; a reload keeps the seat and the board (tied to the browser id).
    if (!d.seats.some((s) => s?.key === key)) {
      const free = d.seats.findIndex((s) => s === null);
      if (free >= 0) d.seats[free] = this.newSeat(key);
    }
    me.name = message.name;
    me.key = key;
    ws.serializeAttachment(me);
    this.noteAway();
    this.idleClocks();
    await this.save();
    this.sendTo(ws, { t: 'welcome', you: person.pid, now: Date.now() });
    this.broadcast();
    await this.scheduleAlarm();
  }

  private newSeat(key: string): Seat {
    return { key, ready: false, wins: 0, guesses: [] };
  }

  private trimPeople(): void {
    const d = this.data;
    const keys = Object.keys(d.people);
    let extra = keys.length - MAX_PEOPLE;
    for (const k of keys) {
      if (extra <= 0) break;
      if (d.seats.some((s) => s?.key === k) || this.online(k)) continue;
      delete d.people[k];
      extra--;
    }
  }

  private seatOf(key: string): number {
    return this.data.seats.findIndex((s) => s?.key === key);
  }

  /** Both seated players are ready: new boards and the word (the table's first game the Duel's word of the day, then practice). */
  private start(): void {
    const d = this.data;
    const list = wordList(d.lang);
    const day = dayNumber();
    // FW2: the level's word of the day, practice words from the level. GL5: the Duel's own word of the day, never the
    // solo game's (today's or tomorrow's, any level), and no practice word is one of those either.
    const todays = duelAnswer(day, list.answers, list.bands, d.lang, d.level);
    if (d.dailyDone) {
      // GC1: practice words skip the retired answers too; QZ10: at Easy and Medium the uncommon ones as well.
      const solo = soloWordsNear(day, list.answers, list.bands, d.lang);
      const words = playableWords(list.answers, list.bands, d.lang, d.level).filter((w) => !solo.has(w));
      d.answer = practiceWord(words.length ? words : playableWords(list.answers, list.bands, d.lang, d.level), todays, secureRandom);
      d.daily = null;
    } else {
      d.answer = todays;
      d.daily = day;
      d.dailyDone = true;
    }
    d.phase = 'play';
    d.winner = null;
    d.draw = false;
    d.solved = [];
    d.ranks = [];
    d.gained = [];
    d.round++;
    d.endsAt = d.time ? Date.now() + d.time * 1000 : null;
    // A new match after the last one ended (or the first); else the next game of this match.
    if (this.matchDone()) {
      d.matchWins = d.seats.map(() => 0);
      d.matchGames = 0;
    }
    while (d.matchWins.length < d.seats.length) d.matchWins.push(0);
    for (const s of d.seats) {
      if (!s) continue;
      s.guesses = [];
      s.ready = false;
      delete s.timeUp;
    }
  }

  /** The boards as the rules see them (null = an empty seat). */
  private boards(): ({ guesses: string[]; timeUp?: boolean } | null)[] {
    return this.data.seats.map((s) => s);
  }

  /** A game is over (`outcome` = the winning seat or a draw): places, points, the match score. */
  private finish(outcome: number | 'draw'): void {
    const d = this.data;
    const boards = this.boards();
    d.phase = 'over';
    d.endsAt = null;
    d.ranks = duelRanks(boards, d.answer, d.solved);
    d.gained = duelPoints(boards, d.answer, d.solved);
    d.seats.forEach((s, i) => {
      if (s) s.points = (s.points ?? 0) + (d.gained[i] ?? 0);
    });
    d.matchGames++;
    if (outcome === 'draw') d.draw = true;
    else {
      d.winner = outcome;
      d.matchWins[outcome] = (d.matchWins[outcome] ?? 0) + 1;
    }
    // The score in the bar counts matches won (a single game is a match of one).
    if (matchOver(d.bestOf, d.matchWins, d.matchGames)) {
      const w = matchWinner(d.matchWins);
      if (w !== null) d.seats[w]!.wins++;
    }
  }

  /** FW2: the game's time ran out (from the alarm, or a guess that came after it). */
  private timeUp(): void {
    const d = this.data;
    if (d.phase !== 'play') return;
    this.finish(duelTimeUp(this.boards(), d.answer, d.solved));
  }

  /** GMP b: two or more seated and every seated player ready. */
  private allReady(): boolean {
    const seated = this.data.seats.filter((s): s is Seat => !!s);
    return seated.length >= 2 && seated.every((s) => s.ready);
  }

  /** The current match is over (or none has started): the next game starts a new one. */
  private matchDone(): boolean {
    const d = this.data;
    return d.matchGames === 0 || matchOver(d.bestOf, d.matchWins, d.matchGames);
  }

  private async apply(ws: WebSocket, key: string, message: DuelClientMessage): Promise<void> {
    const d = this.data;
    const seat = this.seatOf(key);
    const phaseBefore = d.phase;
    switch (message.t) {
      case 'lang': {
        if (seat < 0) return this.sendTo(ws, { t: 'error', code: 'not_player' });
        if (d.phase === 'play') return this.sendTo(ws, { t: 'error', code: 'in_progress' });
        if (d.lang === message.lang) return;
        d.lang = message.lang;
        // A new language: both say ready again.
        for (const s of d.seats) if (s) s.ready = false;
        break;
      }
      case 'settings': {
        // Only between matches: a seated player picks one game or best of three, and hard mode.
        if (seat < 0) return this.sendTo(ws, { t: 'error', code: 'not_player' });
        if (d.phase === 'play' || !this.matchDone()) return this.sendTo(ws, { t: 'error', code: 'in_progress' });
        if (message.bestOf !== undefined) d.bestOf = message.bestOf;
        if (message.hard !== undefined) d.hard = message.hard;
        if (message.time !== undefined) d.time = message.time;
        if (message.level !== undefined) d.level = message.level;
        for (const s of d.seats) if (s) s.ready = false;
        break;
      }
      case 'ready': {
        if (seat < 0) return this.sendTo(ws, { t: 'error', code: 'not_player' });
        if (d.phase === 'play') return;
        d.seats[seat]!.ready = message.on;
        if (this.allReady()) this.start();
        break;
      }
      case 'rematch': {
        // "Play again" = ready for the next game (a practice word).
        if (seat < 0) return this.sendTo(ws, { t: 'error', code: 'not_player' });
        if (d.phase !== 'over') return;
        d.seats[seat]!.ready = true;
        if (this.allReady()) this.start();
        break;
      }
      case 'guess': {
        if (seat < 0) return this.sendTo(ws, { t: 'error', code: 'not_player' });
        // A guess that arrives after the other one won (or a draw) doesn't count: the server decides who was first.
        if (d.phase !== 'play') return this.sendTo(ws, { t: 'error', code: 'over' });
        // FW2: a guess after the time ran out doesn't count (the alarm may not have fired yet); the game ends here.
        if (d.endsAt !== null && Date.now() >= d.endsAt) {
          this.timeUp();
          this.sendTo(ws, { t: 'error', code: 'time' });
          break;
        }
        const board = d.seats[seat]!;
        // NG1 hard mode: the letters found so far must be used again (checked before the list, so the hint is precise).
        if (d.hard && board.guesses.length) {
          const word = normalize(message.word, d.lang);
          const miss = word.length ? hardModeMiss(board.guesses, d.answer, word) : null;
          if (miss && Array.from(word).length === 5) return this.sendTo(ws, { t: 'error', code: 'hard', letter: miss.letter, ...(miss.at !== undefined ? { at: miss.at } : {}) });
        }
        const error = duelGuess(board, message.word, d.answer, d.lang, (w) => wordList(d.lang).allowed.has(w));
        if (error) return this.sendTo(ws, { t: 'error', code: error });
        // G9-5: a guess: a new minute.
        delete board.idleAt;
        const boards = this.boards();
        if (boardSolved(boards[seat]!, d.answer) && !d.solved.includes(seat)) d.solved.push(seat);
        const outcome = duelOutcome(boards, d.answer, seat, d.solved);
        if (outcome !== null) this.finish(outcome);
        break;
      }
      case 'sit': {
        if (seat >= 0) return;
        // Only between games: a free seat, or the seat of someone who left (a new board, no wins).
        if (d.phase === 'play') return this.sendTo(ws, { t: 'error', code: 'in_progress' });
        // GMP b: up to six seats; a new one is added while there is room.
        let free = d.seats.findIndex((s) => s === null || !this.online(s.key));
        if (free < 0 && d.seats.length < DUEL_MAX_SEATS) free = d.seats.push(null) - 1;
        if (free < 0) return this.sendTo(ws, { t: 'error', code: 'full' });
        d.seats[free] = this.newSeat(key);
        // SEC8-9 (R8-20): a newcomer never inherits the match wins of the seat's last player.
        if (free < d.matchWins.length) d.matchWins[free] = 0;
        for (const s of d.seats) if (s) s.ready = false;
        break;
      }
      case 'lab': {
        this.lab ||= await labRemembered(this.ctx.storage, this.env);
        if (!this.lab) return this.sendTo(ws, { t: 'error', code: 'lab_off' });
        if (seat < 0) return this.sendTo(ws, { t: 'error', code: 'not_player' });
        if (d.phase !== 'play') return this.sendTo(ws, { t: 'error', code: 'not_playing' });
        // FW2: end the time now (to see the time-up end without waiting).
        if (message.op === 'timeup') {
          this.timeUp();
          break;
        }
        // G9-5: the minute is over now for every board somebody waits for (the alarm ends them, as it would).
        if (message.op === 'idle') {
          for (const s of d.seats) if (s?.idleAt !== undefined) s.idleAt = Date.now();
          break;
        }
        return this.sendTo(ws, { t: 'reveal', answer: d.answer });
      }
      default:
        return;
    }
    const clocks = this.idleClocks();
    await this.save();
    this.broadcast();
    // FW2: a game started or ended: the alarm follows its time limit (G9-5: or a board's minute).
    if (d.phase !== phaseBefore || clocks || d.seats.some((s) => s?.idleAt !== undefined)) await this.scheduleAlarm();
  }

  private async left(ws: WebSocket): Promise<void> {
    // SEC8-9: the seat's player is gone from now on (the alarm frees the seat after the grace).
    const away = this.noteAway(ws);
    const clocks = this.idleClocks(ws);
    if (this.sockets(ws).length === 0) {
      this.data.emptySince = Date.now();
      await this.save();
      await this.scheduleAlarm();
      return;
    }
    if (away || clocks) {
      await this.save();
      await this.scheduleAlarm();
    }
    this.broadcast(ws);
  }

  private async scheduleAlarm(): Promise<void> {
    const times: number[] = [];
    if (this.data.emptySince !== null) times.push(this.data.emptySince + EMPTY_TTL_MS);
    if (this.data.phase === 'play' && this.data.endsAt !== null) times.push(this.data.endsAt);
    // G9-5: the first board whose minute ends.
    if (this.data.phase === 'play') for (const s of this.data.seats) if (s?.idleAt !== undefined) times.push(s.idleAt);
    const due = this.polls.nextDue();
    if (due !== null) times.push(due);
    const ghost = nextGhostCheck(this.sockets(), this.heard);
    if (ghost !== null) times.push(ghost);
    // SEC8-9: the first seat whose grace ends, while it can still hold the table up.
    if (this.sockets().length) {
      const grace = await this.seatGrace();
      for (const s of this.data.seats) if (s?.awaySince !== undefined && this.holdsUp(s, s.awaySince + grace, grace)) times.push(s.awaySince + grace);
    }
    if (times.length) await this.ctx.storage.setAlarm(Math.min(...times));
    else await this.ctx.storage.deleteAlarm();
  }

  private online(key: string, except?: WebSocket): boolean {
    return this.sockets(except).some((ws) => (ws.deserializeAttachment() as Attachment | null)?.key === key);
  }

  /** What one connection may see: its own words, the other board's marks; the answer and every word once it is over. */
  private view(key: string | undefined, except?: WebSocket): DuelServerMessage {
    const d = this.data;
    const mine = key ? this.seatOf(key) : -1;
    const over = d.phase === 'over';
    // GMP: a watcher (said hello, no seat) sees every board's letters live (`duelWordsVisible`).
    const watcher = !!key && mine < 0 && !!d.people[key];
    // G9-5: without a limit my own minute, or the longest one while I wait or watch.
    const idle = (d.seats[mine]?.idleAt !== undefined ? [d.seats[mine]!] : d.seats).flatMap((s) => (s?.idleAt !== undefined ? [s.idleAt] : []));
    const endsAt = d.phase !== 'play' ? null : (d.endsAt ?? (idle.length ? Math.max(...idle) : null));
    const players: (DuelPlayer | null)[] = d.seats.map((s, i) => {
      if (!s) return null;
      const person = d.people[s.key];
      const board = { guesses: s.guesses };
      return {
        id: person?.pid ?? `gone-${i}`,
        name: person?.name ?? '?',
        ...(person?.avatar ? { avatar: person.avatar } : {}),
        online: this.online(s.key, except),
        ready: s.ready,
        wins: s.wins,
        // Marks only while the game goes on (no letters); an empty board between games.
        marks: d.answer ? s.guesses.map((w) => score(w, d.answer)) : [],
        ...(duelWordsVisible(mine, i, watcher, over) ? { words: [...s.guesses] } : {}),
        solved: !!d.answer && boardSolved(board, d.answer),
        out: !!d.answer && boardDone({ guesses: s.guesses, ...(s.timeUp ? { timeUp: true } : {}) }, d.answer) && !boardSolved(board, d.answer),
        ...(duelPlace(d.solved, i) ? { place: duelPlace(d.solved, i) } : {}),
        ...(s.timeUp ? { timeUp: true } : {}),
        points: s.points ?? 0,
        ...(over ? { gained: d.gained[i] ?? 0 } : {}),
      };
    });
    const seated = new Set(d.seats.map((s) => s?.key));
    const watchers = Object.entries(d.people)
      .filter(([k]) => !seated.has(k) && this.online(k, except))
      .map(([, p]) => ({ id: p.pid, name: p.name, ...(p.avatar ? { avatar: p.avatar } : {}) }));
    return {
      t: 'state',
      phase: d.phase,
      lang: d.lang,
      daily: d.daily,
      players,
      seat: mine,
      winner: d.winner,
      draw: d.draw,
      ...(over ? { answer: d.answer, ranks: d.seats.map((s, i) => (s ? (d.ranks[i] ?? 0) : 0)) } : {}),
      round: d.round,
      bestOf: d.bestOf,
      hard: d.hard,
      time: d.time,
      level: d.level,
      ...(endsAt !== null ? { left: Math.max(0, endsAt - Date.now()) } : {}),
      match: { games: d.matchGames, wins: [...d.matchWins], over: this.matchDone(), winner: this.matchDone() && d.matchGames ? matchWinner(d.matchWins) : null },
      watchers,
    };
  }

  private broadcast(except?: WebSocket): void {
    for (const ws of this.sockets(except)) {
      const me = ws.deserializeAttachment() as Attachment | null;
      if (!me?.name) continue;
      this.sendTo(ws, this.view(me.key, except));
    }
  }

  private async save(): Promise<void> {
    await this.ctx.storage.put('duel', this.data);
  }

  private sockets(except?: WebSocket): WebSocket[] {
    return [...this.ctx.getWebSockets(), ...this.polls.sockets()].filter((ws) => ws !== except && ws.readyState === WebSocket.OPEN && !wasGhost(ws));
  }

  private sendTo(ws: WebSocket, message: DuelServerMessage): void {
    try {
      ws.send(JSON.stringify(message));
    } catch {
      // Closed.
    }
  }
}
