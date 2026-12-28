import { logError } from './errors.ts';
import { hubOptions } from './fallback-gate.ts';
import { meterObject } from './meter.ts';
import { DurableObject } from 'cloudflare:workers';
import { PollHub } from './fallback.ts';
import { labOnRequest, labRemembered } from './lab.ts';
import { RateLimiter } from './rate-limit.ts';
import type { Avatar } from '@swm/shared/protocol';
import {
  SEA_BOT_DELAY_MS,
  SEA_MAX_SEATS,
  SEA_PROTOCOL_VERSION,
  SEA_RULES,
  SEA_TURN_MS,
  botShot,
  checkFleet,
  fleetSunk,
  nextAlive,
  parseSeaMessage,
  randomFleet,
  seaClock,
  seaRanks,
  seaShipsVisible,
  shotResult,
  sunkShips,
  type SeaBotLevel,
  type SeaClientMessage,
  type SeaPhase,
  type SeaPlayer,
  type SeaServerMessage,
  type SeaSideView,
  type ShipPlace,
  type ShotResult,
} from '@swm/shared/games/sea';
import { GHOST_MS, closeAsGone, closeGhosts, isGone, nextGhostCheck, noteClose, touch, wasGhost } from './ghost.ts';
import { personKey } from './person-key.ts';
import { FLOOD_CODE, floodGuard } from './limits.ts';
import { answerKeepalive, heardAt, startKeepalive } from './keepalive.ts';

const EMPTY_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_SOCKETS = 40;
const MAX_PEOPLE = 60;
const BOT_KEY = 'bot:glowbeam';
/**
 * SEC8-9 (security review 8, R8-18): a seated player gone this long gives the seat up, so the table never waits for
 * them for good: while placing the seat is freed; in battle their fleet counts as sunk (out). A local lab server waits
 * only a few seconds (the e2e `game-seats.mjs`).
 */
const SEAT_GRACE_MS = 60_000;
const LAB_SEAT_GRACE_MS = 3_000;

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
  bot?: SeaBotLevel;
  places: ShipPlace[];
  ready: boolean;
  wins: number;
  /** SEC8-9: since when nobody of this seat is connected (never sent to clients). */
  awaySince?: number;
}

interface Saved {
  seats: (Seat | null)[];
  phase: SeaPhase;
  /** Shots fired at seat i's sea. */
  shots: number[][];
  turn: number;
  /** Who shoots first in the next game (swaps on every rematch). */
  first: number;
  winner: number | null;
  last?: { by: number; cell: number; result: ShotResult; target?: number };
  /** GMP b: the seats whose fleets sank this game, in that order; each seat's place once it is over. */
  out: number[];
  ranks: number[];
  people: Record<string, Person>;
  emptySince: number | null;
  /** SEC8-9 (R8-19): when Stub plays its turn, run from the alarm (an eviction never loses the move). */
  botAt?: number | null;
  /** G9-5: when the turn passes on (null: no clock), how many turns in a row ended without a shot, and whose the last one was. */
  turnEndsAt?: number | null;
  passed?: number;
  late?: number;
}

const fresh = (): Saved => ({ seats: [null, null], phase: 'place', shots: [[], []], turn: 0, first: 0, winner: null, out: [], ranks: [], people: {}, emptySince: null });

/** The platform's secure random numbers for fleets and the bot (never `Math.random`, review 4 R4-7). */
function secureRandom(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0]! / 0x1_0000_0000;
}

/**
 * 🚢 Sea Battle: one table = one object (its id comes from the room). Two seats; everyone else watches. Both fleets live
 * only here: each connection gets its own view (`view`), with the ships of its own seat and, for the other sea, only
 * the shots and the sunk ships. Stub can take the second seat.
 */
export class Sea extends DurableObject<Env> {
  private data: Saved = fresh();
  private readonly limit = new RateLimiter(20, 8);
  /** SB2: the shooter's live aim has its own small budget (the page sends at most ~6 a second); extra aims are dropped. */
  private readonly aims = new RateLimiter(10, 8);
  /** A local lab server (`lab.ts`): only then does a `lab` message do anything. */
  private lab = false;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    meterObject(this, ctx, env, 'sea');
    startKeepalive(ctx);
    void ctx.blockConcurrencyWhile(async () => {
      const saved = await ctx.storage.get<Saved>('sea');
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
    const message = typeof raw === 'string' ? parseSeaMessage(raw) : null;
    if (!message) return this.sendTo(ws, { t: 'error', code: 'bad' });
    if (message.t === 'ping') return this.sendTo(ws, { t: 'pong', now: Date.now() });
    if (message.t === 'aim') return this.aim(ws, me, message);
    if (!this.limit.allow(me.id)) return this.sendTo(ws, { t: 'error', code: 'rate' });
    if (message.t === 'hello') return me.name === null ? this.hello(ws, me, message) : this.sendTo(ws, { t: 'error', code: 'bad' });
    if (me.name === null || !me.key || !this.data.people[me.key]) return this.sendTo(ws, { t: 'error', code: 'bad' });
    await this.apply(ws, me.key, message);
  }

  override async webSocketClose(ws: WebSocket, code: number): Promise<void> {
    noteClose('sea', code);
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
    // GHOST: sockets silent past `GHOST_MS` died without a close frame; they leave like a real close.
    for (const ws of closeGhosts(this.sockets(), Date.now(), GHOST_MS, this.heard)) await this.left(ws);
    if (this.sockets().length === 0 && this.data.emptySince !== null && now - this.data.emptySince >= EMPTY_TTL_MS) {
      await this.ctx.storage.deleteAll();
      this.data = fresh();
      return;
    }
    // SEC8-9: Stub's turn, and seats whose player has been gone past the grace.
    if (this.data.botAt && now >= this.data.botAt) {
      this.data.botAt = null;
      await this.botPlays();
    }
    if (await this.freeAwaySeats(now)) await this.changed();
    // G9-5: the turn's minute is over and somebody waits.
    if (this.data.turnEndsAt && now >= this.data.turnEndsAt) await this.turnPasses();
    await this.scheduleAlarm();
  }

  /** SEC8-9: notes since when each seat's player is gone (and clears it when they are back); true if anything changed. */
  private noteAway(except?: WebSocket): boolean {
    let changed = false;
    const now = Date.now();
    for (const s of this.data.seats) {
      if (!s || s.bot) continue;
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

  /**
   * SEC8-9 (R8-18): a seat gone past the grace stops holding the table up. While placing it is freed (the others start
   * once all of them are ready); in battle its fleet is out, the turn moves on, and the last fleet afloat wins.
   */
  private async freeAwaySeats(now: number): Promise<boolean> {
    const d = this.data;
    const grace = await this.seatGrace();
    let changed = false;
    d.seats.forEach((s, i) => {
      if (!s || s.bot || s.awaySince === undefined || now - s.awaySince < grace || this.online(s.key)) return;
      if (d.phase === 'place') {
        d.seats[i] = null;
        changed = true;
      } else if (d.phase === 'play' && !d.out.includes(i)) {
        d.out.push(i);
        changed = true;
        const alive = this.alive();
        const left = alive.filter(Boolean).length;
        if (left <= 1) {
          const winner = alive.indexOf(true);
          d.phase = 'over';
          d.winner = winner >= 0 ? winner : null;
          if (winner >= 0) {
            d.seats[winner]!.wins++;
            d.ranks = seaRanks(d.seats.length, winner, d.out);
          }
        } else if (d.turn === i) this.newTurn(nextAlive(alive, i));
      }
    });
    if (changed) this.startIfReady();
    return changed;
  }

  /** Whose turn it is from now on (the same seat again after a hit), with a new minute. */
  private newTurn(seat: number): void {
    this.data.turn = seat;
    this.data.turnEndsAt = null;
  }

  /** Somebody has played, or a battle begins: nobody is late. */
  private played(): void {
    this.data.passed = 0;
    delete this.data.late;
  }

  private turnState(except?: WebSocket): ReturnType<typeof seaClock> {
    const d = this.data;
    if (d.phase !== 'play') return 'off';
    const alive = this.alive();
    return seaClock(d.seats.map((s, i) => (s ? { bot: !!s.bot, afloat: alive[i]!, here: this.online(s.key, except) } : null)), d.turn, d.passed ?? 0);
  }

  /** G9-5: the turn's clock runs only while another person waits (`seaClock`); true if it started or stopped. */
  private turnClock(except?: WebSocket): boolean {
    const d = this.data;
    const before = d.turnEndsAt ?? null;
    d.turnEndsAt = this.turnState(except) === 'run' ? (before ?? Date.now() + SEA_TURN_MS) : null;
    return d.turnEndsAt !== before;
  }

  /** G9-5: whoever is on turn has let their minute go by: the next one shoots. */
  private async turnPasses(): Promise<void> {
    const d = this.data;
    d.turnEndsAt = null;
    if (this.turnState() === 'run') {
      d.passed = (d.passed ?? 0) + 1;
      d.late = d.turn;
      this.newTurn(nextAlive(this.alive(), d.turn));
    }
    await this.changed();
  }

  /** GMP b: two to six seated, every one of them ready: the battle starts. */
  private startIfReady(): void {
    const d = this.data;
    const seated = d.seats.filter((s): s is Seat => !!s);
    if (d.phase !== 'place' || seated.length < 2 || !seated.every((s) => s.ready)) return;
    d.phase = 'play';
    d.out = [];
    d.ranks = [];
    while (d.shots.length < d.seats.length) d.shots.push([]);
    if (!d.seats[d.first]) d.first = nextAlive(d.seats.map((x) => !!x), d.first);
    this.newTurn(d.first);
    this.played();
  }

  private async hello(ws: WebSocket, me: Attachment, message: Extract<SeaClientMessage, { t: 'hello' }>): Promise<void> {
    if (message.v !== SEA_PROTOCOL_VERSION) {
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
    // The first two people sit; a reload keeps the seat (tied to the browser id).
    if (!d.seats.some((s) => s?.key === key)) {
      const free = d.seats.findIndex((s) => s === null);
      if (free >= 0) d.seats[free] = this.newSeat(key);
    }
    me.name = message.name;
    me.key = key;
    ws.serializeAttachment(me);
    this.noteAway();
    this.turnClock();
    await this.save();
    this.sendTo(ws, { t: 'welcome', you: person.pid, now: Date.now() });
    this.broadcast();
    await this.scheduleAlarm();
  }

  private newSeat(key: string, bot?: SeaBotLevel): Seat {
    return { key, places: randomFleet(SEA_RULES, secureRandom), ready: !!bot, wins: 0, ...(bot ? { bot } : {}) };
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

  private ships(seat: number): number[][] {
    const s = this.data.seats[seat];
    return (s && checkFleet(SEA_RULES, s.places)) ?? [];
  }

  /** GMP b: seated, with ships afloat, during this game. */
  private alive(): boolean[] {
    const d = this.data;
    return d.seats.map((s, i) => !!s && !d.out.includes(i));
  }

  /** A fresh game on the same seats: new fleets for Stub, nobody ready, the next player shoots first. */
  private newGame(swap: boolean): void {
    const d = this.data;
    const seated = d.seats.map((s) => !!s);
    if (swap || !seated[d.first]) d.first = nextAlive(seated, d.first);
    d.phase = 'place';
    d.shots = d.seats.map(() => []);
    d.winner = null;
    d.out = [];
    d.ranks = [];
    delete d.last;
    this.newTurn(d.first);
    this.played();
    for (const s of d.seats) {
      if (!s) continue;
      s.places = randomFleet(SEA_RULES, secureRandom);
      s.ready = !!s.bot;
    }
  }

  private async apply(ws: WebSocket, key: string, message: SeaClientMessage): Promise<void> {
    const d = this.data;
    const seat = this.seatOf(key);
    switch (message.t) {
      case 'place': {
        if (seat < 0) return this.sendTo(ws, { t: 'error', code: 'not_player' });
        if (d.phase !== 'place' || d.seats[seat]!.ready) return this.sendTo(ws, { t: 'error', code: 'in_progress' });
        if (!checkFleet(SEA_RULES, message.ships)) return this.sendTo(ws, { t: 'error', code: 'bad_fleet' });
        d.seats[seat]!.places = message.ships;
        break;
      }
      case 'shuffle': {
        if (seat < 0) return this.sendTo(ws, { t: 'error', code: 'not_player' });
        if (d.phase !== 'place' || d.seats[seat]!.ready) return this.sendTo(ws, { t: 'error', code: 'in_progress' });
        d.seats[seat]!.places = randomFleet(SEA_RULES, secureRandom);
        break;
      }
      case 'ready': {
        if (seat < 0) return this.sendTo(ws, { t: 'error', code: 'not_player' });
        if (d.phase !== 'place') return;
        d.seats[seat]!.ready = message.on;
        this.startIfReady();
        break;
      }
      case 'shot': {
        if (seat < 0) return this.sendTo(ws, { t: 'error', code: 'not_player' });
        if (d.phase !== 'play' || d.turn !== seat) return this.sendTo(ws, { t: 'error', code: 'not_your_turn' });
        // GMP b: I choose whose sea to shoot at (two players: the other one); never mine, an empty seat or a sunk fleet.
        const target = message.target ?? (d.seats.length === 2 ? 1 - seat : -1);
        if (target === seat || !this.alive()[target]) return this.sendTo(ws, { t: 'error', code: 'bad_target' });
        if (!this.fire(seat, message.cell, target)) return this.sendTo(ws, { t: 'error', code: 'shot_twice' });
        break;
      }
      case 'bot': {
        // Stub takes (or leaves) the other seat; only a seated player asks, and never over a person who is here.
        if (seat < 0) return this.sendTo(ws, { t: 'error', code: 'not_player' });
        // GMP b: Stub plays only at a table of two.
        if (d.seats.length > 2) return this.sendTo(ws, { t: 'error', code: 'too_many' });
        const other = 1 - seat;
        const there = d.seats[other];
        if (message.level === 0) {
          if (!there?.bot) return;
          d.seats[other] = null;
          this.newGame(false);
          break;
        }
        if (there && !there.bot && this.online(there.key)) return this.sendTo(ws, { t: 'error', code: 'seat_taken' });
        if (there?.bot) there.bot = message.level;
        else {
          d.seats[other] = this.newSeat(BOT_KEY, message.level);
          this.newGame(false);
        }
        break;
      }
      case 'sit': {
        if (seat >= 0) return;
        // A free seat, or the seat of someone who left (their fleet stays with the seat).
        // Stub's seat too: a person takes it and a new game starts.
        let free = d.seats.findIndex((s) => s === null || (!s.bot && !this.online(s.key)));
        if (free < 0) free = d.seats.findIndex((s) => s?.bot);
        // GMP b: a new seat while ships are being placed, up to six.
        if (free < 0 && d.phase !== 'play' && d.seats.length < SEA_MAX_SEATS) {
          free = d.seats.push(null) - 1;
          d.shots.push([]);
          if (d.phase === 'over') this.newGame(false);
          for (const s of d.seats) if (s && !s.bot) s.ready = false;
        }
        if (free < 0) return this.sendTo(ws, { t: 'error', code: 'full' });
        const old = d.seats[free];
        if (old && !old.bot) {
          const { awaySince: _, ...kept } = old;
          d.seats[free] = { ...kept, key };
        }
        else {
          d.seats[free] = this.newSeat(key);
          if (old?.bot) this.newGame(false);
        }
        break;
      }
      case 'rematch': {
        if (seat < 0) return this.sendTo(ws, { t: 'error', code: 'not_player' });
        if (d.phase !== 'over') return;
        this.newGame(true);
        break;
      }
      case 'wake': {
        // G9-5: the clock sleeps; somebody who still plays wants the game to go on.
        if (seat < 0) return this.sendTo(ws, { t: 'error', code: 'not_player' });
        if (!this.alive()[seat] || this.turnState() !== 'asleep') return;
        d.passed = 0;
        break;
      }
      case 'lab': {
        this.lab ||= await labRemembered(this.ctx.storage, this.env);
        if (!this.lab) return this.sendTo(ws, { t: 'error', code: 'lab_off' });
        if (seat < 0) return this.sendTo(ws, { t: 'error', code: 'not_player' });
        const other = nextAlive(d.seats.map((x) => !!x), seat);
        if (message.op === 'reveal') return this.sendTo(ws, { t: 'reveal', seat: other, ships: this.ships(other) });
        // G9-5: the turn's minute is over now (the alarm passes it on, as it would).
        if (message.op === 'idle') {
          if (d.turnEndsAt) d.turnEndsAt = Date.now();
          break;
        }
        // One ship left on each side: everything else already sunk.
        if (d.seats.filter(Boolean).length < 2) return this.sendTo(ws, { t: 'error', code: 'too_few' });
        for (const s of d.seats) if (s) s.ready = true;
        d.phase = 'play';
        d.winner = null;
        d.out = [];
        d.ranks = [];
        delete d.last;
        this.newTurn(seat);
        this.played();
        d.shots = d.seats.map((_, i) => this.ships(i).slice(0, -1).flat());
        break;
      }
      default:
        return;
    }
    await this.changed();
  }

  /**
   * SB2: with three or more seats, the shooter's live aim goes to everyone else at the table (players and watchers) so
   * their second view can follow it. Only the seat whose turn it is, at a fleet afloat that isn't its own; never stored,
   * nothing else changes (no save, no state broadcast). Over its budget or wrong: dropped without an answer.
   */
  private aim(ws: WebSocket, me: Attachment, message: Extract<SeaClientMessage, { t: 'aim' }>): void {
    const d = this.data;
    if (me.name === null || !me.key || d.phase !== 'play' || d.seats.length <= 2) return;
    const seat = this.seatOf(me.key);
    if (seat < 0 || seat !== d.turn || message.target === seat || !this.alive()[message.target]) return;
    if (!this.aims.allow(me.id)) return;
    const out: SeaServerMessage = { t: 'aim', by: seat, target: message.target, cell: message.cell };
    for (const other of this.sockets(ws)) {
      if ((other.deserializeAttachment() as Attachment | null)?.name) this.sendTo(other, out);
    }
  }

  /**
   * One shot by `seat` at `target`'s sea; false if that cell was shot before. GMP b: a sunk fleet is out (keeps
   * watching); the game ends when one fleet is left afloat. A miss passes the turn to the next seat still afloat.
   */
  private fire(seat: number, cell: number, target: number): boolean {
    const d = this.data;
    const shots = (d.shots[target] ??= []);
    if (shots.includes(cell)) return false;
    const ships = this.ships(target);
    const result = shotResult(ships, shots, cell);
    shots.push(cell);
    d.last = { by: seat, cell, result, target };
    this.played();
    if (fleetSunk(ships, shots) && !d.out.includes(target)) d.out.push(target);
    const alive = this.alive();
    if (alive.filter(Boolean).length <= 1) {
      d.phase = 'over';
      d.winner = seat;
      d.seats[seat]!.wins++;
      d.ranks = seaRanks(d.seats.length, seat, d.out);
    } else this.newTurn(result === 'miss' || !SEA_RULES.again ? nextAlive(alive, seat) : seat);
    return true;
  }

  private async changed(): Promise<void> {
    this.botTurn();
    this.turnClock();
    await this.save();
    this.broadcast();
    await this.scheduleAlarm();
  }

  /** SEC8-9 (R8-19): Stub's turn is a time in the table's state, played from the alarm (§7), never a bare timer. */
  private botTurn(): void {
    const d = this.data;
    const seat = d.seats.findIndex((s) => s?.bot);
    if (seat < 0 || d.phase !== 'play' || d.turn !== seat) {
      d.botAt = null;
      return;
    }
    d.botAt ??= Date.now() + SEA_BOT_DELAY_MS;
  }

  private async botPlays(): Promise<void> {
    const d = this.data;
    const seat = d.seats.findIndex((s) => s?.bot);
    const bot = d.seats[seat];
    if (!bot?.bot || d.phase !== 'play' || d.turn !== seat) return;
    const target = 1 - seat;
    const ships = this.ships(target);
    const shots = d.shots[target]!;
    const view = { shots: shots.map((c) => [c, ships.some((s) => s.includes(c)) ? 1 : 0] as const), sunk: sunkShips(ships, shots).map((i) => ships[i]!) };
    try {
      this.fire(seat, botShot(SEA_RULES, view, bot.bot, secureRandom), target);
    } catch (error) {
      logError('sea: bot', error);
    }
    await this.changed();
  }

  private async left(ws: WebSocket): Promise<void> {
    // SEC8-9: the seat's player is gone from now on (the alarm frees the seat after the grace).
    const away = this.noteAway(ws);
    // G9-5: whoever is left may have nobody to wait for any more.
    const clock = this.turnClock(ws);
    if (this.sockets(ws).length === 0) {
      this.data.emptySince = Date.now();
      await this.save();
      await this.scheduleAlarm();
      return;
    }
    if (away || clock) {
      await this.save();
      await this.scheduleAlarm();
    }
    this.broadcast(ws);
  }

  private async scheduleAlarm(): Promise<void> {
    const times: number[] = [];
    if (this.data.emptySince !== null) times.push(this.data.emptySince + EMPTY_TTL_MS);
    const due = this.polls.nextDue();
    if (due !== null) times.push(due);
    const ghost = nextGhostCheck(this.sockets(), this.heard);
    if (ghost !== null) times.push(ghost);
    // SEC8-9: Stub's turn and the first seat whose grace ends (only while that can still hold the table up).
    if (this.data.botAt) times.push(this.data.botAt);
    if (this.data.turnEndsAt) times.push(this.data.turnEndsAt);
    if (this.data.phase !== 'over' && this.sockets().length) {
      const grace = await this.seatGrace();
      // A fleet already out in battle holds nothing up (its seat stays for the result).
      this.data.seats.forEach((s, i) => {
        if (s?.awaySince !== undefined && !s.bot && !this.data.out.includes(i)) times.push(s.awaySince + grace);
      });
    }
    if (times.length) await this.ctx.storage.setAlarm(Math.min(...times));
    else await this.ctx.storage.deleteAlarm();
  }

  private online(key: string, except?: WebSocket): boolean {
    if (key === BOT_KEY) return true;
    return this.sockets(except).some((ws) => (ws.deserializeAttachment() as Attachment | null)?.key === key);
  }

  /**
   * What one connection may see: a player its own ships, the other sea's shots and sunk ships; everything once the game
   * is over. GMP (owner, 15 Nov 2026: "it's fine if they see, they are friends"): a watcher (someone who said hello and
   * has no seat) sees every ship live. A seated player never gets that view, also not in a second tab.
   */
  private view(key: string | undefined, except?: WebSocket): SeaServerMessage {
    const d = this.data;
    const mine = key ? this.seatOf(key) : -1;
    const watcher = !!key && mine < 0 && !!d.people[key];
    const fleets = d.seats.map((_, i) => this.ships(i));
    const players: (SeaPlayer | null)[] = d.seats.map((s, i) => {
      if (!s) return null;
      const person = d.people[s.key];
      return {
        id: s.bot ? `bot-${i}` : (person?.pid ?? `gone-${i}`),
        name: s.bot ? 'Stub' : (person?.name ?? '?'),
        ...(person?.avatar && !s.bot ? { avatar: person.avatar } : {}),
        online: this.online(s.key, except),
        ...(s.bot ? { bot: s.bot } : {}),
        ready: s.ready,
        left: fleets[i]!.length - sunkShips(fleets[i]!, d.shots[i] ?? []).length,
        wins: s.wins,
        ...(d.out.includes(i) ? { out: true } : {}),
      };
    });
    const seas: SeaSideView[] = d.seats.map((_, i) => {
      const ships = fleets[i]!;
      const shots = d.shots[i] ?? [];
      const side: SeaSideView = {
        shots: shots.map((c) => [c, ships.some((s) => s.includes(c)) ? 1 : 0] as const),
        sunk: sunkShips(ships, shots).map((n) => ships[n]!),
      };
      if (seaShipsVisible(mine, i, watcher, d.phase === 'over')) side.ships = ships;
      return side;
    });
    const seated = new Set(d.seats.map((s) => s?.key));
    const watchers = Object.entries(d.people)
      .filter(([k]) => !seated.has(k) && this.online(k, except))
      .map(([, p]) => ({ id: p.pid, name: p.name, ...(p.avatar ? { avatar: p.avatar } : {}) }));
    return {
      t: 'state',
      phase: d.phase,
      players,
      seas,
      turn: d.turn,
      ...(d.phase === 'play' && d.turnEndsAt ? { turnLeft: Math.max(0, d.turnEndsAt - Date.now()) } : {}),
      ...(d.phase === 'play' && d.late !== undefined ? { late: d.late } : {}),
      ...(this.turnState(except) === 'asleep' ? { asleep: true as const } : {}),
      winner: d.winner,
      seat: mine,
      ...(mine >= 0 && d.phase === 'place' ? { places: d.seats[mine]!.places } : {}),
      watchers,
      ...(d.last ? { last: d.last } : {}),
      ...(d.phase === 'over' && d.ranks.length ? { ranks: d.seats.map((s, i) => (s ? (d.ranks[i] ?? 0) : 0)) } : {}),
      rules: { size: SEA_RULES.size, fleet: [...SEA_RULES.fleet], again: SEA_RULES.again, touch: SEA_RULES.touch },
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
    await this.ctx.storage.put('sea', this.data);
  }

  private sockets(except?: WebSocket): WebSocket[] {
    return [...this.ctx.getWebSockets(), ...this.polls.sockets()].filter((ws) => ws !== except && ws.readyState === WebSocket.OPEN && !wasGhost(ws));
  }

  private sendTo(ws: WebSocket, message: SeaServerMessage): void {
    try {
      ws.send(JSON.stringify(message));
    } catch {
      // Closed.
    }
  }
}
