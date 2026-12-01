import { hubOptions } from './fallback-gate.ts';
import { meterObject } from './meter.ts';
import { DurableObject } from 'cloudflare:workers';
import { PollHub } from './fallback.ts';
import { labOnRequest, labRemembered } from './lab.ts';
import {
  DRAW_CHOOSE_MS,
  DRAW_MAX_PLAYERS,
  DRAW_PROTOCOL_VERSION,
  DRAW_REVEAL_MS,
  DRAW_ROUND_MS,
  drawTargetEnd,
  isClose,
  maskWord,
  parseDrawMessage,
  pickDrawWords,
  revealOrder,
  revealTimes,
  type DrawClientMessage,
  type DrawEnd,
  type DrawLang,
  type DrawPhase,
  type DrawPlayer,
  type DrawRounds,
  type DrawTarget,
  type DrawTopic,
  type DrawServerMessage,
  type Stroke,
} from '@swm/shared/games/draw';
import { DRAW_WORDS, DRAW_WORD_SETS, drawPartners, isCorrectEither } from '@swm/shared/games/draw-words';
import { drawGuessPoints, drawerCredit, drawerPoints } from '@swm/shared/games/scoring';
import type { Avatar } from '@swm/shared/protocol';
import { RateLimiter } from './rate-limit.ts';
import { GHOST_MS, closeAsGone, closeGhosts, isGone, nextGhostCheck, noteClose, touch, wasGhost } from './ghost.ts';
import { personKey } from './person-key.ts';
import { FLOOD_CODE, floodGuard } from './limits.ts';
import { answerKeepalive, heardAt, startKeepalive } from './keepalive.ts';

/** Oda boş kaldıktan bu kadar sonra silinir. */
const EMPTY_TTL_MS = 24 * 60 * 60 * 1000;
/** BHG: with fewer than two players online a running game waits this long before it goes back to the lobby, so one
 * player's reload or short drop no longer ends the game for both. GD1: 60 s, not 20: a phone that locks for half a
 * minute, or a Wi-Fi switch with the page's reconnect on top, threw the game back to the lobby for both. */
const FEW_GRACE_MS = 60_000;
/** Odada en fazla bağlantı (aynı kişinin birkaç sekmesi dahil). */
const MAX_SOCKETS = 40;
/** Bir turdaki çizimin üst sınırı (nokta sayısı): geç gelen hepsini tek mesajda alır. */
const MAX_POINTS = 60_000;
/** Son kullanılan kelimeler tekrar gelmesin. */
/** DG4: the three offered words count as used too (an unpicked word is not offered again soon); a theme has 150+. */
const RECENT_WORDS = 90;

interface Attachment {
  id: string;
  /** GHOST: when the last message came, and whether the alarm closed it as a dead connection (`ghost.ts`). */
  seen?: number;
  ghost?: boolean;
  /** hello gelene kadar yok. */
  name: string | null;
  /** Kalıcı tarayıcı kimliği (puan ve sıra buna bağlı; istemcilere gitmez). */
  key?: string;
}

interface Person {
  /** İstemcilere giden kimlik (kalıcı anahtar gizli kalır). */
  pid: string;
  name: string;
  avatar?: Avatar;
  score: number;
}

interface Saved {
  phase: DrawPhase;
  lang: DrawLang;
  round: number;
  /** Oyuncuların anahtarları, geliş sırasıyla (çizme sırası). */
  order: string[];
  people: Record<string, Person>;
  drawer: string | null;
  choices: string[];
  word: string | null;
  guessed: string[];
  endsAt: number | null;
  /** Açılacak harfler (sırasıyla), açılma anları, kaçı açıldı. */
  reveal: number[];
  revealAt: number[];
  revealed: number;
  recent: string[];
  /** The word category (P10). */
  topic?: DrawTopic;
  /** DG4: points that end the game (0 / missing: after the rounds); why the last game ended. */
  target?: DrawTarget;
  end?: DrawEnd;
  emptySince: number | null;
  /** Since when fewer than two players are online in a running game (`FEW_GRACE_MS`). */
  fewSince?: number | null;
  /** How many times everyone draws; then the podium. */
  rounds: DrawRounds;
  /** Turns drawn per key in this game. */
  drawn: Record<string, number>;
  /** This round: wrong guesses per key, points per key (guessers, then the drawer at the end). */
  wrong: Record<string, number>;
  gains: Record<string, number>;
  /** DG3: this round, the drawer's credit for each correct guess (`drawerCredit`), paid at the end of the round. */
  credits?: number[];
}

const fresh = (): Saved => ({
  phase: 'lobby',
  lang: 'tr',
  round: 0,
  order: [],
  people: {},
  drawer: null,
  choices: [],
  word: null,
  guessed: [],
  endsAt: null,
  reveal: [],
  revealAt: [],
  revealed: 0,
  recent: [],
  emptySince: null,
  rounds: 2,
  drawn: {},
  wrong: {},
  gains: {},
});

/**
 * Çiz-Bil odası: bir oyun = bir nesne. Tur akışı lobi → kelime seçimi → çizim → kelimenin açıklanması → sıradaki
 * çizen. Süreler depo alarmıyla yürür (nesne uyusa da tur biter). Çizim sadece bellekte (uyanınca boş tuval: kabul).
 */
export class Draw extends DurableObject<Env> {
  private data: Saved = fresh();
  /** A local lab server (`lab.ts`, Test Lab DL3b): only then does a `lab` message do anything. */
  private lab = false;
  private strokes: Stroke[] = [];
  /** Drawing actions taken away with undo, newest last (redo puts them back; a new stroke forgets them). */
  private undone: Stroke[][] = [];
  private points = 0;
  private readonly limit = new RateLimiter(20, 8);
  private readonly strokeLimit = new RateLimiter(80, 40);
  private readonly guessLimit = new RateLimiter(6, 2);
  /** `undo` re-sends the whole drawing to everyone: about once a second (security review 2, L6). */
  private readonly undoLimit = new RateLimiter(3, 1);

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    meterObject(this, ctx, env, 'draw');
    startKeepalive(ctx);
    void ctx.blockConcurrencyWhile(async () => {
      const saved = await ctx.storage.get<Saved>('draw');
      // Older saves lack the newer fields.
      if (saved && Array.isArray(saved.order)) this.data = { ...fresh(), ...saved };
    });
  }

  /** HTTP fallback connections (`fallback.ts`). */
  private readonly polls = new PollHub({
    admit: (socket) => this.admit(socket),
    message: (socket, raw) => this.webSocketMessage(socket, raw),
    closed: (socket, code) => this.webSocketClose(socket, code),
    schedule: () => this.scheduleAlarm(),
  }, hubOptions(this.env));

  override async fetch(request: Request): Promise<Response> {
    this.lab = await labOnRequest(this.ctx.storage, this.env, request, this.lab);
    // Networks where the WebSocket never opens (phone hotspots): the same connection over plain HTTP requests.
    const polled = await this.polls.handle(request);
    if (polled) return polled;
    if (request.headers.get('Upgrade') !== 'websocket') return new Response('Expected WebSocket', { status: 426 });
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    await this.admit(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  /** A new connection (WebSocket or HTTP fallback). */
  private async admit(server: WebSocket): Promise<void> {
    if (this.sockets().length > MAX_SOCKETS) {
      this.sendTo(server, { t: 'error', code: 'full' });
      server.close(4001, 'full');
    } else {
      server.serializeAttachment({ id: crypto.randomUUID().slice(0, 8), name: null, seen: Date.now() } satisfies Attachment);
      if (this.data.emptySince !== null) {
        this.data.emptySince = null;
        await this.save();
      }
    }
  }

  /** QUOTA1a: the per-connection message ceiling (`limits.ts`). */
  private readonly flood = floodGuard(this.env, 'DRAW_MSG_RATE');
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
    const message = typeof raw === 'string' ? parseDrawMessage(raw) : null;
    if (!message) return this.sendTo(ws, { t: 'error', code: 'bad' });
    // A phase whose time is up moves on now, whatever the alarm does (live alarms were seen running tens of seconds
    // late right after a deploy, leaving everyone on the reveal screen): every message (the pages ping) checks.
    if (this.overdue()) {
      await this.advance(Date.now());
      await this.scheduleAlarm();
    }
    if (message.t === 'ping') return this.sendTo(ws, { t: 'pong', now: Date.now() });
    const limiter = message.t === 'stroke' ? this.strokeLimit : message.t === 'guess' ? this.guessLimit : message.t === 'undo' || message.t === 'redo' ? this.undoLimit : this.limit;
    if (!limiter.allow(me.id)) return this.sendTo(ws, { t: 'error', code: 'rate' });
    // One hello per connection, as in the room (review 3, R3-8): a second one could rename or re-key a live socket.
    if (message.t === 'hello') return me.name === null ? this.hello(ws, me, message) : this.sendTo(ws, { t: 'error', code: 'bad' });
    if (me.name === null || !me.key || !this.data.people[me.key]) return this.sendTo(ws, { t: 'error', code: 'bad' });
    await this.apply(ws, me.key, message);
  }

  override async webSocketClose(ws: WebSocket, code: number): Promise<void> {
    noteClose('draw', code);
    try {
      ws.close(code === 1005 ? 1000 : code);
    } catch {
      // Zaten kapanmış.
    }
    if (wasGhost(ws)) return;
    await this.left(ws);
  }

  override async webSocketError(ws: WebSocket): Promise<void> {
    if (wasGhost(ws)) return;
    await this.left(ws);
  }

  /** Is a phase's time (or a hint letter's) already up? */
  private overdue(): boolean {
    const d = this.data;
    const now = Date.now();
    if (d.phase === 'lobby' || d.phase === 'over') return false;
    if (d.endsAt !== null && now >= d.endsAt) return true;
    return d.phase === 'draw' && d.revealed < d.revealAt.length && now >= d.revealAt[d.revealed]!;
  }

  override async alarm(): Promise<void> {
    const now = Date.now();
    await this.polls.sweepDue(now);
    // GHOST: sockets silent past `GHOST_MS` died without a close frame; they leave like a real close.
    for (const ws of closeGhosts(this.sockets(), Date.now(), GHOST_MS, this.heard)) await this.left(ws);
    await this.advance(now);
    const d = this.data;
    if (d.phase !== 'lobby' && d.phase !== 'over' && d.fewSince && this.tooFew(now)) await this.toLobby();
    if (this.sockets().length === 0 && d.emptySince !== null && now - d.emptySince >= EMPTY_TTL_MS) {
      await this.ctx.storage.deleteAll();
      this.data = fresh();
      this.strokes = [];
      this.undone = [];
      return;
    }
    await this.scheduleAlarm();
  }

  /** Moves the game on to whatever its clock says now (from the alarm, or a message that found it overdue). */
  private async advance(now: number): Promise<void> {
    const d = this.data;
    if (d.phase === 'choose' && d.endsAt !== null && now >= d.endsAt) {
      // Süre doldu, seçmedi: ilk kelime.
      await this.beginDraw(d.choices[0] ?? this.pickWords(1)[0]!);
    } else if (d.phase === 'draw') {
      let changed = false;
      while (d.revealed < d.revealAt.length && now >= d.revealAt[d.revealed]!) {
        d.revealed++;
        changed = true;
      }
      if (d.endsAt !== null && now >= d.endsAt) await this.endRound();
      else if (changed) {
        await this.save();
        this.broadcastState();
      }
    } else if (d.phase === 'reveal' && d.endsAt !== null && now >= d.endsAt) {
      await this.nextRound();
    }
  }

  private async hello(ws: WebSocket, me: Attachment, message: Extract<DrawClientMessage, { t: 'hello' }>): Promise<void> {
    if (message.v !== DRAW_PROTOCOL_VERSION) {
      this.sendTo(ws, { t: 'error', code: 'version' });
      ws.close(4000, 'version');
      return;
    }
    const key = personKey(message.cid, me.id);
    const d = this.data;
    if (!d.people[key]) {
      // Yer yoksa bağlı olmayan birinin yeri boşalır (çizen değilse).
      if (d.order.length >= DRAW_MAX_PLAYERS) {
        const gone = d.order.find((k) => k !== d.drawer && !this.online(k));
        if (!gone) {
          this.sendTo(ws, { t: 'error', code: 'full' });
          ws.close(4001, 'full');
          return;
        }
        d.order = d.order.filter((k) => k !== gone);
        delete d.people[gone];
      }
      // Odanın dili ilk gelenin dili.
      if (d.order.length === 0 && d.phase === 'lobby') d.lang = message.lang ?? 'tr';
      d.order.push(key);
      d.people[key] = { pid: crypto.randomUUID().slice(0, 8), name: message.name, score: 0, ...(message.avatar ? { avatar: message.avatar } : {}) };
    } else {
      const person = d.people[key]!;
      person.name = message.name;
      if (message.avatar) person.avatar = message.avatar;
    }
    me.name = message.name;
    me.key = key;
    ws.serializeAttachment(me);
    await this.save();
    this.sendTo(ws, { t: 'welcome', you: d.people[key]!.pid, now: Date.now() });
    if (d.phase === 'draw' && this.strokes.length) this.sendTo(ws, { t: 'strokes', list: this.strokes });
    if (d.phase === 'choose' && d.drawer === key) this.sendTo(ws, { t: 'choices', words: d.choices });
    this.broadcastState();
    // GHOST: the alarm also watches this connection for silence.
    await this.scheduleAlarm();
  }

  /** The host: the first player (in arrival order) who is still connected. */
  private hostKey(except?: WebSocket): string | null {
    return this.data.order.find((k) => this.online(k, except)) ?? null;
  }

  private async apply(ws: WebSocket, key: string, message: DrawClientMessage): Promise<void> {
    const d = this.data;
    switch (message.t) {
      case 'lab':
        // Test Lab (DL3b): the current phase ends now, on a local lab server only (`lab.ts`).
        this.lab ||= await labRemembered(this.ctx.storage, this.env);
        if (!this.lab) return this.sendTo(ws, { t: 'error', code: 'lab_off' });
        // GC2e: I guess the word in the other language (a Test Lab hook for the cross-language match).
        if (message.op === 'guessOther') {
          const other = d.phase === 'draw' && d.word ? drawPartners(d.word, d.lang)[0] : undefined;
          if (other) await this.guess(ws, key, other);
          return;
        }
        if (this.data.endsAt !== null) {
          this.data.endsAt = Date.now();
          await this.advance(this.data.endsAt);
        }
        return;
      case 'settings':
        if (d.phase !== 'lobby' && d.phase !== 'over') return;
        if (this.hostKey() !== key) return this.sendTo(ws, { t: 'error', code: 'not_host' });
        if (message.lang) d.lang = message.lang;
        if (message.rounds) d.rounds = message.rounds;
        if (message.topic) d.topic = message.topic;
        if (message.target !== undefined) d.target = message.target;
        await this.save();
        this.broadcastState();
        return;
      case 'start':
        if (d.phase !== 'lobby' && d.phase !== 'over') return;
        if (this.hostKey() !== key) return this.sendTo(ws, { t: 'error', code: 'not_host' });
        if (this.onlineKeys().length < 2) return this.sendTo(ws, { t: 'error', code: 'too_few' });
        for (const person of Object.values(d.people)) person.score = 0;
        d.drawn = {};
        delete d.end;
        d.round = 0;
        d.drawer = null;
        await this.nextRound();
        return;
      case 'choose':
        if (d.phase !== 'choose' || d.drawer !== key) return this.sendTo(ws, { t: 'error', code: 'not_drawer' });
        if (!d.choices[message.index]) return;
        await this.beginDraw(d.choices[message.index]!);
        return;
      case 'stroke':
        if (d.phase !== 'draw' || d.drawer !== key) return this.sendTo(ws, { t: 'error', code: 'not_drawer' });
        if (this.points + message.s.p.length / 2 > MAX_POINTS) return;
        this.points += message.s.p.length / 2;
        this.strokes.push(message.s);
        this.undone = [];
        this.broadcast({ t: 'stroke', s: message.s }, ws);
        return;
      case 'undo': {
        if (d.phase !== 'draw' || d.drawer !== key) return this.sendTo(ws, { t: 'error', code: 'not_drawer' });
        // Take the last drawing action away (all pieces of one pen press share a group; old clients' pieces are each
        // their own action), then everyone redraws the rest.
        const last = this.strokes.pop();
        if (!last) return;
        const group = [last];
        if (last.g !== undefined) while (this.strokes.length && this.strokes[this.strokes.length - 1]!.g === last.g) group.unshift(this.strokes.pop()!);
        this.undone = [...this.undone, group].slice(-20);
        this.points = this.strokes.reduce((n, x) => n + x.p.length / 2, 0);
        this.broadcast({ t: 'strokes', list: this.strokes });
        return;
      }
      case 'redo': {
        if (d.phase !== 'draw' || d.drawer !== key) return this.sendTo(ws, { t: 'error', code: 'not_drawer' });
        const group = this.undone.pop();
        if (!group) return;
        this.strokes.push(...group);
        this.points = this.strokes.reduce((n, x) => n + x.p.length / 2, 0);
        this.broadcast({ t: 'strokes', list: this.strokes });
        return;
      }
      case 'clear':
        if (d.phase !== 'draw' || d.drawer !== key) return this.sendTo(ws, { t: 'error', code: 'not_drawer' });
        this.strokes = [];
        this.undone = [];
        this.points = 0;
        this.broadcast({ t: 'clear' }, ws);
        return;
      case 'guess':
        await this.guess(ws, key, message.text);
        return;
      case 'reset':
        if (this.hostKey() !== key) return this.sendTo(ws, { t: 'error', code: 'not_host' });
        this.data = { ...fresh(), lang: d.lang, rounds: d.rounds, topic: d.topic, target: d.target, order: d.order, people: d.people, recent: d.recent };
        for (const person of Object.values(this.data.people)) person.score = 0;
        this.strokes = [];
        this.undone = [];
        this.points = 0;
        await this.save();
        this.broadcast({ t: 'clear' });
        this.broadcastState();
        await this.scheduleAlarm();
        return;
      default:
        return;
    }
  }

  private async guess(ws: WebSocket, key: string, text: string): Promise<void> {
    const d = this.data;
    const person = d.people[key]!;
    // Lobide ve tur aralarında sohbet gibi (herkese).
    if (d.phase !== 'draw' || !d.word) {
      this.broadcast({ t: 'guess', from: person.pid, name: person.name, text });
      return;
    }
    // Çizen ve bilenler kendi aralarında yazışır (kelimeyi söylemesinler diye diğerlerine gitmez).
    if (key === d.drawer || d.guessed.includes(key)) {
      if (isCorrectEither(text, d.word, d.lang)) return;
      const insiders = new Set([d.drawer, ...d.guessed]);
      this.broadcast({ t: 'guess', from: person.pid, name: person.name, text, secret: true }, undefined, (k) => insiders.has(k));
      return;
    }
    // GC2e: the word in the other language counts too ("kedi" for "cat").
    if (isCorrectEither(text, d.word, d.lang)) {
      const rank = d.guessed.length + 1;
      const left = (d.endsAt ?? Date.now()) - Date.now();
      const points = drawGuessPoints(left, DRAW_ROUND_MS, rank, d.wrong[key] ?? 0);
      d.credits = [...(d.credits ?? []), drawerCredit(left, DRAW_ROUND_MS)];
      person.score += points;
      d.gains[key] = points;
      d.guessed.push(key);
      this.broadcast({ t: 'correct', from: person.pid, name: person.name, points, rank });
      // Herkes bildiyse tur biter.
      if (this.onlineKeys().every((k) => k === d.drawer || d.guessed.includes(k))) await this.endRound();
      else {
        await this.save();
        this.broadcastState();
      }
      return;
    }
    d.wrong[key] = (d.wrong[key] ?? 0) + 1;
    if (isClose(text, d.word, d.lang)) this.sendTo(ws, { t: 'close', text });
    this.broadcast({ t: 'guess', from: person.pid, name: person.name, text });
  }

  /** Sıradaki çizen (bağlı olanlar arasında, sırayla, `rounds` kez çizmemiş olan); kimse kalmadıysa kürsü, 2 kişiden
   * az kaldıysa lobi. */
  private async nextRound(): Promise<void> {
    const d = this.data;
    const online = d.order.filter((k) => this.online(k));
    if (this.tooFew(Date.now())) return this.toLobby();
    // DG4: a "first to N points" game ends at the end of the turn that took someone there (or at the turn limit).
    const target = d.target ?? 0;
    const end = drawTargetEnd(Object.values(d.people).map((p) => p.score), target, d.round);
    if (end) return this.gameOver(end);
    const from = d.drawer ? d.order.indexOf(d.drawer) : -1;
    let drawer: string | null = null;
    for (let i = 1; i <= d.order.length; i++) {
      const k = d.order[(from + i) % d.order.length]!;
      // By rounds: everyone draws `rounds` times. To a target: the turns just go round.
      if (online.includes(k) && (target || (d.drawn[k] ?? 0) < d.rounds)) {
        drawer = k;
        break;
      }
    }
    if (!drawer) return this.gameOver('rounds');
    d.drawn[drawer] = (d.drawn[drawer] ?? 0) + 1;
    d.wrong = {};
    d.gains = {};
    d.credits = [];
    d.phase = 'choose';
    d.round += 1;
    d.drawer = drawer;
    d.choices = this.pickWords(3);
    d.recent = [...d.choices, ...d.recent.filter((w) => !d.choices.includes(w))].slice(0, RECENT_WORDS);
    d.word = null;
    d.guessed = [];
    d.endsAt = Date.now() + DRAW_CHOOSE_MS;
    d.reveal = [];
    d.revealAt = [];
    d.revealed = 0;
    this.strokes = [];
    this.undone = [];
    this.points = 0;
    await this.save();
    this.broadcast({ t: 'clear' });
    this.broadcast({ t: 'choices', words: d.choices }, undefined, (k) => k === drawer);
    this.broadcastState();
    await this.scheduleAlarm();
  }

  private async beginDraw(word: string): Promise<void> {
    const d = this.data;
    const now = Date.now();
    d.phase = 'draw';
    d.word = word;
    d.choices = [];
    d.endsAt = now + DRAW_ROUND_MS;
    d.reveal = revealOrder(word);
    d.revealAt = revealTimes(now, d.reveal.length);
    d.revealed = 0;
    d.recent = [word, ...d.recent.filter((w) => w !== word)].slice(0, RECENT_WORDS);
    await this.save();
    this.broadcastState();
    await this.scheduleAlarm();
  }

  private async endRound(): Promise<void> {
    const d = this.data;
    // DG3, the drawer: a credit per correct guess (faster = more) + a bonus when every possible guesser got it
    // (everyone here but the drawer, plus those who guessed and left).
    if (d.drawer && d.people[d.drawer] && d.word) {
      const possible = new Set([...this.onlineKeys().filter((k) => k !== d.drawer), ...d.guessed]).size;
      const points = drawerPoints(d.credits ?? [], possible);
      d.people[d.drawer]!.score += points;
      d.gains[d.drawer] = points;
    }
    d.phase = 'reveal';
    d.endsAt = Date.now() + DRAW_REVEAL_MS;
    await this.save();
    this.broadcastState();
    await this.scheduleAlarm();
  }

  private async gameOver(end: DrawEnd): Promise<void> {
    const d = this.data;
    d.phase = 'over';
    d.end = end;
    d.drawer = null;
    d.word = null;
    d.choices = [];
    d.guessed = [];
    d.gains = {};
    d.endsAt = null;
    this.strokes = [];
    this.undone = [];
    this.points = 0;
    await this.save();
    this.broadcastState();
    await this.scheduleAlarm();
  }

  /** Fewer than two players online for longer than the grace (`FEW_GRACE_MS`)? Starts or clears the count. */
  private tooFew(now: number, except?: WebSocket): boolean {
    const d = this.data;
    if (this.onlineKeys(except).length >= 2) {
      d.fewSince = null;
      return false;
    }
    d.fewSince ??= now;
    return now - d.fewSince >= FEW_GRACE_MS;
  }

  private async toLobby(): Promise<void> {
    const d = this.data;
    d.fewSince = null;
    d.phase = 'lobby';
    d.drawer = null;
    d.word = null;
    d.choices = [];
    d.guessed = [];
    d.endsAt = null;
    this.strokes = [];
    this.undone = [];
    this.points = 0;
    await this.save();
    this.broadcast({ t: 'clear' });
    this.broadcastState();
    await this.scheduleAlarm();
  }

  /** Random words of the game's theme (and language), leaving out the recently used ones. */
  private pickWords(count: number): string[] {
    const { topic, lang, recent } = this.data;
    return pickDrawWords(!topic || topic === 'mix' ? DRAW_WORDS[lang] : DRAW_WORD_SETS[lang][topic], recent, count);
  }

  private async left(ws: WebSocket): Promise<void> {
    const d = this.data;
    const remaining = this.sockets(ws);
    if (remaining.length === 0) {
      d.emptySince = Date.now();
      // Oda boşaldı: oyun lobiye döner (geri gelen yeniden başlatır).
      d.phase = 'lobby';
      d.drawer = null;
      d.word = null;
      d.endsAt = null;
      await this.save();
      await this.scheduleAlarm();
      return;
    }
    const key = (ws.deserializeAttachment() as Attachment | null)?.key;
    const stillHere = (k: string) => remaining.some((s) => (s.deserializeAttachment() as Attachment | null)?.key === k);
    const online = d.order.filter(stillHere);
    if (d.phase !== 'lobby' && d.phase !== 'over' && this.tooFew(Date.now(), ws)) return this.toLobby();
    if (d.fewSince) {
      await this.save();
      await this.scheduleAlarm();
    }
    // Çizen gitti: tur biter (kelime açıklanır, sıradakine geçilir).
    if (key && key === d.drawer && !stillHere(key) && (d.phase === 'choose' || d.phase === 'draw')) return this.endRound();
    // Kalanların hepsi bildiyse tur biter.
    if (d.phase === 'draw' && online.every((k) => k === d.drawer || d.guessed.includes(k))) return this.endRound();
    this.broadcastState(ws);
  }

  private async scheduleAlarm(): Promise<void> {
    const d = this.data;
    const times: number[] = [];
    if (d.endsAt !== null && d.phase !== 'lobby') times.push(d.endsAt);
    if (d.fewSince && d.phase !== 'lobby' && d.phase !== 'over') times.push(d.fewSince + FEW_GRACE_MS);
    if (d.phase === 'draw' && d.revealed < d.revealAt.length) times.push(d.revealAt[d.revealed]!);
    if (d.emptySince !== null) times.push(d.emptySince + EMPTY_TTL_MS);
    // BH8: HTTP fallback sessions that stop polling are closed in the alarm.
    const due = this.polls.nextDue();
    if (due !== null) times.push(due);
    const ghost = nextGhostCheck(this.sockets(), this.heard);
    if (ghost !== null) times.push(ghost);
    if (times.length) await this.ctx.storage.setAlarm(Math.min(...times));
    else await this.ctx.storage.deleteAlarm();
  }

  private onlineKeys(except?: WebSocket): string[] {
    return this.data.order.filter((k) => this.online(k, except));
  }

  private online(key: string, except?: WebSocket): boolean {
    return this.sockets(except).some((ws) => (ws.deserializeAttachment() as Attachment | null)?.key === key);
  }

  private stateFor(key: string | undefined, except?: WebSocket): DrawServerMessage {
    const d = this.data;
    const players: DrawPlayer[] = d.order.map((k) => {
      const p = d.people[k]!;
      const gained = d.phase === 'reveal' ? d.gains[k] : undefined;
      return {
        id: p.pid,
        name: p.name,
        ...(p.avatar ? { avatar: p.avatar } : {}),
        score: p.score,
        guessed: d.guessed.includes(k),
        ...(gained !== undefined ? { gained } : {}),
        online: this.online(k, except),
      };
    });
    const showWord = d.word !== null && (d.phase === 'reveal' || (d.phase === 'draw' && key === d.drawer));
    return {
      t: 'state',
      phase: d.phase,
      players,
      drawer: d.drawer ? (d.people[d.drawer]?.pid ?? null) : null,
      hint: d.word && d.phase === 'draw' ? maskWord(d.word, d.reveal.slice(0, d.revealed)) : '',
      ...(showWord ? { word: d.word! } : {}),
      endsAt: d.endsAt,
      round: d.round,
      lang: d.lang,
      rounds: d.rounds,
      topic: d.topic ?? 'mix',
      ...(d.target ? { target: d.target } : {}),
      ...(d.phase === 'over' && d.end ? { end: d.end } : {}),
      host: (() => {
        const hk = this.hostKey(except);
        return hk ? d.people[hk]!.pid : null;
      })(),
    };
  }

  /** Herkese kendi durumu (kelime sadece çizene gider). */
  private broadcastState(except?: WebSocket): void {
    for (const ws of this.sockets(except)) {
      const a = ws.deserializeAttachment() as Attachment | null;
      if (!a?.name) continue;
      this.sendTo(ws, this.stateFor(a.key, except));
    }
  }

  private async save(): Promise<void> {
    await this.ctx.storage.put('draw', this.data);
  }

  private sockets(except?: WebSocket): WebSocket[] {
    return [...this.ctx.getWebSockets(), ...this.polls.sockets()].filter((ws) => ws !== except && ws.readyState === WebSocket.OPEN && !wasGhost(ws));
  }

  private sendTo(ws: WebSocket, message: DrawServerMessage): void {
    try {
      ws.send(JSON.stringify(message));
    } catch {
      // Kapanmış.
    }
  }

  /** Adı olan herkese (isteğe bağlı: biri hariç, ya da sadece anahtarı uyanlara). */
  private broadcast(message: DrawServerMessage, except?: WebSocket, only?: (key: string) => boolean): void {
    const text = JSON.stringify(message);
    for (const ws of this.sockets(except)) {
      const a = ws.deserializeAttachment() as Attachment | null;
      if (!a?.name || (only && (!a.key || !only(a.key)))) continue;
      try {
        ws.send(text);
      } catch {
        // Kapanmış.
      }
    }
  }
}
