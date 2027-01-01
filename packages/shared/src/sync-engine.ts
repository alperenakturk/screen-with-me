import type { Clock } from './clock.ts';
import type { PlayerAdapter, PlayerEvent } from './player.ts';
import { expectedPosition, type ClientMessage, type PlaybackAction, type PlaybackState } from './protocol.ts';

/** Kontrol döngüsü bu sıklıkla çalışır. */
export const TICK_MS = 500;
/** Biz oynatıcıya komut verdikten sonra bu süre içinde gelen, beklediğimiz olaylar "bizim" sayılır. */
export const PROGRAMMATIC_WINDOW_MS = 1000;
/** Duraklatma bu kadar beklenip öyle gönderilir: ilerleme çubuğunu sürüklerken oynatıcı anlık durur. */
export const PAUSE_DEBOUNCE_MS = 300;
/** Birisi bilerek bir şey yaptığında (oynat, ileri sar) bundan büyük fark varsa konum eşitlenir. */
export const ACTION_SEEK_SECONDS = 0.3;
/** Kendiliğinden oluşan kayma bundan büyükse sıçrayarak düzeltilir. */
export const DRIFT_SEEK_SECONDS = 1;
/** Kayma düzeltmesi için atladıktan sonra bu kadar beklenir (sürekli atlayıp donmasın). */
export const DRIFT_COOLDOWN_MS = 3000;
/**
 * The calm profile for weak devices (a TV, owner's report 30 Oct 2026): a TV that falls a little behind was jumped
 * every 3 s, rebuffered and fell behind again. It jumps only at a bigger gap, waits longer between jumps, never
 * nudges the rate and never makes the room wait for it.
 */
export const RELAXED_DRIFT_SEEK_SECONDS = 2.5;
export const RELAXED_DRIFT_COOLDOWN_MS = 10_000;
/** Hassas hız ayarı destekleyen oynatıcılarda bu farkta hafifçe hızlanıp yavaşlanır. */
export const NUDGE_START_SECONDS = 0.15;
export const NUDGE_STOP_SECONDS = 0.04;
export const NUDGE_FACTOR = 0.05;
/**
 * Card SYNC2: the same 5 % for a player that may take it although it does not promise to (`PlayerAdapter.mayNudge`,
 * YouTube). Measured on the real embed (24 Dec 2026): its time is right to 5 ms, leaving speed 1 loses 25 ms once and
 * coming back 3 ms, so a gap from 0.06 s is real and worth a step. A tick closes 25 ms, so stopping at 0.015 s lands
 * within 0.015 s of the room, far from where the next step would begin.
 */
export const STEP_START_SECONDS = 0.06;
export const STEP_STOP_SECONDS = 0.015;
/** …only after the video has run evenly for this long: never while it loads, jumps or shows an advert. */
export const STEP_STEADY_MS = 1000;
/** Evenly: between two ticks at most this far apart, the time moved as the clock did, give or take this much. */
export const STEP_TICK_MAX_MS = 1500;
export const STEP_UNEVEN_SECONDS = 0.15;
/** A step the player has not taken by then, it will not take: it is left alone from then on. */
export const STEP_ANSWER_MS = 2000;
/** The longest step (1 s of gap) needs 21 s. One that is not done by then does not do what the player says. */
export const STEP_MAX_MS = 30_000;
/** After a step that was cut short the next one waits this long, so an uneven player is not switched on and off. */
export const STEP_REST_MS = 5000;
/**
 * Oda "oynuyor" derken oynatıcı hâlâ başlamadıysa (yükleniyor, reklam vb.)
 * oynat komutu en fazla bu sıklıkla tekrarlanır.
 */
export const PLAY_RETRY_MS = 3000;
/** Oda oynarken video bu kadar süre ilerlemezse "hazır değilim" denir (oda bekler). */
export const STALL_REPORT_MS = 1500;
/** Kullanıcının ileri/geri sarması: beklenen ilerlemeden bu kadar fazla sıçrama. */
export const SEEK_DETECT_SECONDS = 0.75;
/** QA6 (2): while a slow player settles, a jump that lands this close to the room's position is its own noise. */
export const SETTLE_NEAR_SECONDS = 5;
/** QA6 (2): while a slow player settles, its play / pause counts only if it still holds this long after. */
export const SETTLE_CONFIRM_MS = 1500;
/** Night 17 Dec 2026: how long after a play a player that muted itself (Vimeo, sound refused) is still found muted. */
export const SELF_MUTE_CHECK_MS = 1500;
/**
 * Card SYNC4: for this long after a press on our own play button a video that still loads is left loading in a paused
 * room, and the play it then reports is the person's. After that it is given up: paused again, like before.
 */
export const PLAY_PRESS_MS = 15_000;
/** Night 17 Dec 2026: ← / → pressed again within this long builds on the last jump's target (YouTube's player still
 * reports the old time for a moment after a seek, so six quick → gave +5 s instead of +30 s). */
export const KEY_SEEK_CHAIN_MS = 1500;
/**
 * Card QA5 (4): for this long after our own seek, a jump that lands on its target (or back on where the player was
 * before it) is the player taking that seek late, not the person seeking (SoundCloud's widget: "Sam seeked to 0:07").
 */
export const LATE_SEEK_MS = 5000;
/**
 * Tab-model review S1: for this long after a change of mine, a room state older than that change (the echo of an
 * earlier one, say my seek before my play, arriving late through the extension's longer path) is not taken over it.
 * Short, so a room state that only looks older (another person's clock) is never held back for long.
 */
export const LOCAL_HOLD_MS = 2000;
/**
 * Card VS1: until a new player shows its first moving frame, a room clock at most this far ahead of where the player
 * stands is not chased with a seek. The room's clock runs from the moment the video was started, so a player that is
 * still loading is always a little behind; seeking it ahead threw its loading away and made it load again (a black
 * screen twice as long). It starts where it is and the drift correction brings it in line once it plays.
 */
export const START_GRACE_S = 4;
/** Card VS1: a player that says it is loading but has not moved this long after a play is told to play again. */
export const STUCK_RETRY_MS = 4000;
/** Card VS1: …and after this long without a first frame the page rebuilds it (`onStuck`, once per player). */
export const STUCK_REBUILD_MS = 8000;
/** Card VS2: a player whose small forward steps add up to this much has started, however slowly it moves. */
export const CREPT_STARTED_S = 0.25;

export interface SyncEngineOptions {
  clock: Clock;
  send: (message: ClientMessage) => void;
  /** Tarayıcı sesli otomatik oynatmayı engellediğinde çağrılır; arayüz "başlat" butonu göstermeli. */
  onAutoplayBlocked?: () => void;
  /**
   * Card SRC3-fix1: the player plays after all (it was slow to say so, or the person pressed play in the player's own
   * bar): the "Start watching" prompt goes, it no longer belongs over a playing video.
   */
  onAutoplayCleared?: () => void;
  /**
   * Card AP1: when the browser refuses to play with sound, try again muted (browsers always allow a muted start) and
   * only report "blocked" if even that is refused. The site turns it on; the extension keeps the old behaviour.
   */
  mutedFallback?: boolean;
  /**
   * Card AP1: the video now plays muted because the browser refused sound (true; the page shows "Tap for sound"), or
   * that is over (false: a gesture brought the sound back, or a new player came).
   */
  onAutoplayMuted?: (muted: boolean) => void;
  /**
   * Oynayan video sona erdiğinde (her öğe için bir kez) çağrılır; arayüz sıradakini ister. `past` (card ROOM-IDLE): the
   * room's place is past the video's end (left playing for hours, or paused there), not a player that just ended.
   */
  onEnded?: (itemId: string, past?: boolean) => void;
  /**
   * Card ROOM-IDLE: report a room place past the video's end (`onEnded(id, true)`). Only where the player is surely the
   * room's own item (the site); never on a film page, where an ad or a preview may be the video for a while.
   */
  pastEnd?: boolean;
  /**
   * Hız kilidi: hız sadece requestRate ile (bizim hız menümüzden) değişir. Oynatıcıda
   * başka bir şey hızı değiştirirse (ör. başka bir hız eklentisinin kısayolu) odaya
   * yayılmaz, video odanın hızına geri döner. Eklentide açık; sitede kapalı.
   */
  lockRate?: boolean;
  /** Hız kilidi bir değişikliği geri aldığında (arayüz "hızı çubuktan değiştir" diyebilir). */
  onRateLocked?: () => void;
  /** Weak device (TV): see RELAXED_DRIFT_SEEK_SECONDS. */
  relaxed?: boolean;
  /**
   * Card VS1: the fast start (the site; the extension keeps its old behaviour until it opts in): a loading player is not
   * sent chasing the room clock (START_GRACE_S) and a player that never moves is asked again (STUCK_RETRY_MS).
   */
  fastStart?: boolean;
  /** Card VS1: the player has not shown a frame for `STUCK_REBUILD_MS` after the first play (once per player). */
  onStuck?: () => void;
  /** Test için değiştirilebilir. */
  wallNow?: () => number;
}

/** Hız kilidi başka bir eklentiyle inatlaşmasın: bu sürede en fazla bu kadar geri alınır. */
const RATE_REVERT_LIMIT = 6;
const RATE_REVERT_WINDOW_MS = 5000;
/**
 * Card ROOM-IDLE: the room's place this far past a video's end means it ended long ago. A minute, not a few seconds: a
 * room that stopped at the end on a late "ended" (a background tab's timers run once a minute) keeps its "Video ended".
 */
const PAST_END_S = 60;
/** ROOM-IDLE: how long that must hold before the room is told (a moment's wrong length never ends it). */
const PAST_HOLD_MS = 3000;

type Command = 'play' | 'pause' | 'rate' | 'seek' | 'step';

/**
 * Sunucudaki oda durumunu (PlaybackState) yerel oynatıcıya uygular ve
 * kullanıcının oynatıcıda yaptığı değişiklikleri sunucuya bildirir.
 *
 * En zor kısım şunu ayırt etmek: oynatıcı "durdu" dediğinde kullanıcı mı
 * durdurdu, yoksa biz mi durdurduk? Motor oynatıcıya her komut verdiğinde
 * hangi olayı beklediğini not eder (durdur dediyse bir "durdu" olayı).
 * Kısa süre içinde gelen beklenen olaylar yok sayılır; beklenmeyen her olay
 * kullanıcıdan gelmiş kabul edilir. Böylece biz bir şey yaparken kullanıcının
 * bastığı "durdur" kaybolmaz.
 *
 * YouTube "ileri sarıldı" olayı vermediği için sarmalar, zamanın beklenmedik
 * şekilde sıçramasından anlaşılır.
 */
export class SyncEngine {
  private player: PlayerAdapter | null = null;
  private state: PlaybackState | null = null;
  /** Son komuttan sonra kontrol döngüsünün düzeltme yapmadan beklediği an. */
  private programmaticUntil = 0;
  /** Biz sardıktan sonra oynatıcının bildirdiği zaman bir süre güvenilmez. */
  private seekSettleUntil = 0;
  /** QA6 (2): until then a slow player's play / pause / jumps are its own noise (`PlayerAdapter.settleMs`). */
  private noiseUntil = 0;
  /** QA6 (2): play / pause events of a settling player that were kept from the room (Test Lab). */
  private settleNoise = 0;
  /** QA5 (4): our last seek: where the player was, where it was sent, when (`LATE_SEEK_MS`). */
  private ownSeek: { from: number; to: number; wall: number } | null = null;
  /** Verdiğimiz komutlar yüzünden beklenen olaylar. */
  private expected: Record<PlayerEvent, number> = { play: 0, pause: 0, ratechange: 0 };
  /** SYNC3: nobody had pressed anything lately when we last sought, so a press the browser tells of came after it. */
  private calmSeek = false;
  private lastSample: { wall: number; time: number; playing: boolean } | null = null;
  private driftCooldownUntil = 0;
  private nudgeRate: number | null = null;
  /** SYNC2: the last step asked of a player that only may take it: its speed, when, and whether the player runs at it. */
  private step: { player: PlayerAdapter; rate: number; wall: number; taken: boolean } | null = null;
  /** SYNC2: this player was asked for a step and did something else: it is not asked again. */
  private stepRefusedBy: PlayerAdapter | null = null;
  /** SYNC2: since when the video has run evenly, and until when the next step waits. */
  private evenSince = 0;
  private stepRestUntil = 0;
  /** SYNC2: steps taken so far (Test Lab). */
  private steps = 0;
  /** The last ← / → jump: where it went and when (`wallNow`). */
  private keySeek: { target: number; at: number } | null = null;
  /** Hız kilidinin son geri almaları (inatlaşma sınırı için). */
  private rateReverts: number[] = [];
  private pauseTimer: ReturnType<typeof setTimeout> | null = null;
  private tickTimer: ReturnType<typeof setInterval> | null = null;
  private autoplayBlocked = false;
  /** `cannotPlay`: this player will not show the video. */
  private broken = false;
  /** Card AP1: the engine muted this player because the browser refused to play it with sound. */
  private autoMuted = false;
  /** 🐞 Test Lab (card AP1): acts as the browser's autoplay rule until a gesture: refuse sound, or refuse any play. */
  private labRefuse: 'sound' | 'all' | null = null;
  private endedItemId: string | null = null;
  /** ROOM-IDLE: the item already reported as past its end (once per item). */
  private pastItemId: string | null = null;
  /** ROOM-IDLE: this tick found the place past the end (the "ended" path then leaves it to `past`). */
  private pastLike = false;
  /** ROOM-IDLE: since when (wall clock) the place has been past the end without a break. */
  private pastSince: number | null = null;
  private lastPlayAttempt = -Infinity;
  /** "Herkes hazır": sunucuya en son ne dedik, video ne zamandan beri ilerlemiyor. */
  private readyReported = true;
  private stallSince: number | null = null;
  /** Last measured gap to the room (s, + = ahead) and how many drift jumps so far: the TV's sync status line. */
  private drift: number | null = null;
  private jumps = 0;
  /** QA5 (4): jumps taken for our own seek landing late (Test Lab). */
  private lateSeeks = 0;
  /** S1: my latest change (`at`, server time as sent) and when it was made (wall time). */
  private localAt = 0;
  private localWall = -Infinity;
  private readonly wallNow: () => number;
  /** Fires when a "3-2-1" countdown's start comes (see `current`). */
  private holdTimer: ReturnType<typeof setTimeout> | null = null;
  /** 🐞 Test Lab (card DL4) only: until this wall time the video counts as stuck (see `labStall`). */
  private labStallUntil = 0;
  /** Card VS1: this player has shown a moving frame; when it was first told to play; `onStuck` already called. */
  private started = false;
  /** The item the attached player was asked to load ahead for (`prime`). */
  private primedItem: string | null = null;
  /** Card VS2: forward steps (seconds) since attach, while playing (see `CREPT_STARTED_S`). */
  private crept = 0;
  private firstPlayAt: number | null = null;
  private stuckReported = false;
  /** Card SYNC4: play or pause pressed on our own controls, until the player answers it (see `requestPlay`). */
  private press: { play: boolean; wall: number } | null = null;

  constructor(private readonly options: SyncEngineOptions) {
    this.wallNow = options.wallNow ?? (() => performance.now());
  }

  attach(player: PlayerAdapter): void {
    this.detach();
    // Önceki oynatıcıda "hazır değilim" demiş olabiliriz; yeni oynatıcıyla temiz başla.
    if (!this.readyReported) this.reportReady(true);
    this.stallSince = null;
    this.player = player;
    this.lastSample = null;
    this.nudgeRate = null;
    // The same player handed over anew may still answer the step from before: that is ours, not a person's.
    if (this.step?.player !== player) this.step = null;
    this.stepRestUntil = 0;
    this.started = false;
    this.crept = 0;
    this.firstPlayAt = null;
    this.stuckReported = false;
    this.autoplayBlocked = false;
    this.broken = false;
    this.setAutoMuted(false);
    this.expected = { play: 0, pause: 0, ratechange: 0 };
    this.noiseUntil = player.settleMs ? this.wallNow() + player.settleMs : 0;
    player.onEvent((event) => this.handlePlayerEvent(player, event));
    this.tickTimer = setInterval(() => this.tick(), TICK_MS);
    this.enforce(ACTION_SEEK_SECONDS);
    // Card SH1 (2): a player that is in place during a Short's lead-in (it has loaded and holds at the start) tells the
    // room, so the lead-in ends as soon as everyone is primed instead of waiting out its cap.
    // Card VS1: a player that can load ahead (YouTube) does so first, so the hold is spent loading, and says "primed"
    // once it can start at once.
    this.primedItem = null;
    if (this.holdLeft() > 0) this.prime(player);
  }

  /** Loads the held item ahead (if the player can) and tells the room, once per attached player and item. */
  private prime(player: PlayerAdapter): void {
    const item = this.state?.item;
    if (!item || this.primedItem === item.id) return;
    this.primedItem = item.id;
    const primed = () => {
      if (this.player === player && this.state?.item?.id === item.id) this.options.send({ t: 'ready', ready: this.readyReported, primed: item.id });
    };
    if (player.prime) void player.prime().then(primed);
    else primed();
  }

  /** Card VS1: has the attached player shown a moving frame yet? */
  hasStarted(): boolean {
    return this.started;
  }

  /**
   * Card VS1: the player is new, has not shown a frame yet and is where the room's playing stretch began: a room
   * that is only a few seconds ahead is just the time it took to load, not a reason to seek (see START_GRACE_S).
   */
  private lateStart(state: PlaybackState, player: PlayerAdapter, gap: number): boolean {
    return this.options.fastStart === true && !this.started && !state.paused && gap > 0 && gap <= START_GRACE_S && Math.abs(player.getTime() - state.position) < 0.5;
  }

  detach(): void {
    if (this.tickTimer !== null) clearInterval(this.tickTimer);
    this.tickTimer = null;
    this.cancelPauseTimer();
    // SYNC2: YouTube keeps the speed for the next video in the same player.
    if (this.player !== null && this.stepping(this.player)) this.clearNudge(this.player, this.state);
    this.player = null;
    this.started = false;
    this.press = null;
  }

  /**
   * The player's time jumped since the sample `last` by more than it could have moved by itself: the person sought in
   * the player (our own seeks clear the sample and wait `seekSettleUntil`). A stall only loses time, which the
   * `advance` margin allows.
   */
  private jumpedSince(last: { wall: number; time: number; playing: boolean } | null, player: PlayerAdapter, wall: number, time: number): boolean {
    if (last === null || wall < this.seekSettleUntil) return false;
    const elapsed = (wall - last.wall) / 1000;
    const advance = last.playing ? elapsed * player.getRate() : 0;
    // Video takılırsa zaman ilerlemez; bu sarma sayılmasın diye `advance` kadar pay bırakılır.
    if (Math.abs(time - (last.time + advance)) <= advance + SEEK_DETECT_SECONDS) return false;
    // QA5 (4): our own seek, taken late: the player lands on its target (or reports where it was before it once more).
    const own = this.ownSeek;
    if (own !== null && wall - own.wall < LATE_SEEK_MS) {
      const since = ((wall - own.wall) / 1000) * player.getRate();
      const near = (base: number) => time >= base - SEEK_DETECT_SECONDS && time <= base + since + SEEK_DETECT_SECONDS;
      if (near(own.to) || near(own.from)) {
        this.lateSeeks++;
        return false;
      }
    }
    // QA6 (2): a slow player still settling (after it opened, or after our seek) wanders around where the room is (an
    // old position once more, a late landing): not the person's. A jump far from the room (to 2:00) is still theirs.
    const state = this.current();
    if (wall < this.noiseUntil && state !== null && Math.abs(time - expectedPosition(state, this.options.clock.now())) <= SETTLE_NEAR_SECONDS) {
      this.settleNoise++;
      return false;
    }
    return true;
  }

  /** Sunucudan yeni oda durumu geldiğinde çağrılır. */
  receive(state: PlaybackState): void {
    // S1 (tab-model review): an echo older than my latest change, right after it, would undo that change (a pause
    // pressed just after a play was lost: the late echo of the seek before the play made the engine think the room was
    // paused, so the pause was not sent). Keep my change; the echo of the change itself (or anything newer) follows.
    if (
      this.state !== null &&
      state.item !== null &&
      this.state.item?.id === state.item.id &&
      state.updatedAt < this.localAt &&
      this.wallNow() - this.localWall < LOCAL_HOLD_MS
    ) {
      return;
    }
    // Card VS2 follow-up (CI5, 23 Nov 2026): I jumped in the player a moment ago and the next tick has not reported it
    // yet, but a room state (say the echo of my own play) arrives first. Applying it would seek me back and the jump
    // would be lost for everyone. The jump is newer than that state: take the state, then send the jump on top of it.
    const player = this.player;
    if (player !== null && this.state !== null && state.item !== null && this.state.item?.id === state.item.id && this.state.rate === state.rate) {
      const wall = this.wallNow();
      const time = player.getTime();
      if (this.jumpedSince(this.lastSample, player, wall, time)) {
        if (this.holdTimer !== null) clearTimeout(this.holdTimer);
        this.holdTimer = null;
        this.state = state;
        this.lastSample = { wall, time, playing: !player.isPaused() };
        this.localChange('seek', { position: time });
        // Play / pause still follow the room (the jump only moves the position).
        this.enforce(ACTION_SEEK_SECONDS);
        return;
      }
    }
    // SYNC4: the room plays by now, or shows another video: nothing is left of my press.
    if (this.press?.play && (!state.paused || state.item?.id !== this.state?.item?.id)) this.press = null;
    const rateChanged = this.state !== null && this.state.rate !== state.rate;
    const stoodStill = this.state?.paused === true && this.state.item?.id === state.item?.id;
    this.state = state;
    if (rateChanged) this.nudgeRate = null;
    if (this.holdTimer !== null) clearTimeout(this.holdTimer);
    this.holdTimer = null;
    const hold = this.holdLeft();
    if (hold > 0) this.holdTimer = setTimeout(() => this.enforce(ACTION_SEEK_SECONDS), hold + 10);
    // Card APP16: the room stood still (waiting for a friend) with my player in place; now it is about to start.
    if (hold > 0 && stoodStill && player !== null && !this.started) this.prime(player);
    this.enforce(ACTION_SEEK_SECONDS);
  }

  /**
   * "3-2-1, together" (0.9.93.2): the server starts a new video a few seconds ahead (`updatedAt` in the future while
   * playing). Until then the room is held at its start: the player waits paused there (and buffers), it reports no
   * stall, and everyone starts at the same moment. Milliseconds left, 0 when not holding.
   */
  holdLeft(): number {
    const s = this.state;
    if (s === null || s.paused || s.item === null) return 0;
    return Math.max(0, s.updatedAt - this.options.clock.now());
  }

  /** The room's state as the player should follow it now: a held start counts as paused at its position. */
  private current(): PlaybackState | null {
    const s = this.state;
    return s !== null && this.holdLeft() > 0 ? { ...s, paused: true } : s;
  }

  getState(): PlaybackState | null {
    return this.state;
  }

  /** Arayüzdeki hız seçicisi için. */
  requestRate(rate: number): void {
    const player = this.player;
    if (player === null || this.state === null) return;
    this.nudgeRate = null;
    this.command('rate');
    player.setRate(rate);
    this.localChange('rate', { rate, position: player.getTime() });
  }

  /**
   * Card YTK: a jump of `delta` seconds from our own keys (← / →), shared with the room like a seek made in the player.
   * Clamped to 0 and, when known, to just before the end. Returns false when there is nothing to move.
   */
  requestSeek(delta: number): boolean {
    const player = this.player;
    if (player === null || this.state === null || this.state.item === null) return false;
    const duration = player.getDuration();
    const end = duration > 1 ? duration - 0.5 : Infinity;
    const wall = this.wallNow();
    const now = player.getTime();
    // The player may not show the last jump yet: a quick next press counts from where that jump went.
    const chained = this.keySeek !== null && wall - this.keySeek.at < KEY_SEEK_CHAIN_MS && Math.abs(now - this.keySeek.target) > SEEK_DETECT_SECONDS;
    const target = Math.max(0, Math.min(end, (chained ? this.keySeek!.target : now) + delta));
    this.keySeek = { target, at: wall };
    this.seekTo(target);
    this.localChange('seek', { position: target });
    return true;
  }

  /**
   * Card SYNC4: play / pause from our own controls (the button, K / Space, the TV's remote): the person's, like a press on
   * the player's own button. The room hears it when the player does it. YouTube says "not paused" while it still loads
   * and "play" only when it moves: without this the tick paused it in between and the press was lost. Nor is the answer
   * taken for the noise of my own jump a moment before. False without a player (the caller tells it itself).
   */
  requestPlay(play: boolean): boolean {
    const player = this.player;
    if (player === null || this.state === null || this.state.item === null) return false;
    const press = (this.press = { play, wall: this.wallNow() });
    if (play) {
      void player.play().then((result) => {
        if (result === 'blocked' && this.press === press) this.press = null;
      });
    } else player.pause();
    return true;
  }

  /** SYNC4: is a press of mine still waiting for the player to do it? (A pause is done at once or not at all.) */
  private pressed(play: boolean): boolean {
    return this.press?.play === play && this.wallNow() - this.press.wall < (play ? PLAY_PRESS_MS : PROGRAMMATIC_WINDOW_MS);
  }

  /** "Herkesi bana eşitle": kendi oynatıcımın konumunu odaya yayar. */
  syncEveryoneToMe(): void {
    const player = this.player;
    if (player === null || this.state === null || this.state.item === null) return;
    this.localChange('seek', { position: player.getTime() });
  }

  /** Otomatik oynatma engellendikten sonra kullanıcı "başlat"a bastığında çağrılır. */
  resume(): void {
    this.autoplayBlocked = false;
    this.enforce(ACTION_SEEK_SECONDS);
  }

  /** Card SRC3-fix1: is the "Start watching" prompt due (the browser refused to play and nobody clicked yet)? */
  isAutoplayBlocked(): boolean {
    return this.autoplayBlocked;
  }

  /** 🐞 Test Lab (card SRC3-fix1): acts as if the browser had refused to play, so the prompt and one click can be tried. */
  labBlockAutoplay(): boolean {
    const player = this.player;
    if (player === null) return false;
    this.command('pause');
    player.pause();
    this.autoplayBlocked = true;
    this.options.onAutoplayBlocked?.();
    return true;
  }

  /** Card AP1: does the video play muted because the browser refused sound (the "Tap for sound" pill is due)? */
  isAutoplayMuted(): boolean {
    return this.autoMuted;
  }

  /**
   * Card AP1: the person clicked or pressed a key in the page, so the browser now lets the page play with sound. A
   * muted start gets its sound back (`unmute` false: someone else wants this player muted, say the TV remote; then
   * only the pill goes) and a refused start is tried again. Never changes the room. True if something changed.
   */
  gesture(unmute = true): boolean {
    this.labRefuse = null;
    const player = this.player;
    let changed = false;
    if (this.autoMuted) {
      this.setAutoMuted(false);
      if (unmute && player) player.setMuted?.(false);
      changed = true;
    }
    if (this.autoplayBlocked) {
      this.resume();
      changed = true;
    }
    return changed;
  }

  private setAutoMuted(on: boolean): void {
    if (this.autoMuted === on) return;
    this.autoMuted = on;
    this.options.onAutoplayMuted?.(on);
  }

  /**
   * 🐞 Test Lab (card AP1): from now until the next gesture the engine acts as if the browser refused to play with
   * sound ('sound': the video must go on muted, with the pill) or refused any play ('all': the "Start watching"
   * prompt). The video is paused first, so the next play meets the rule. False without a player.
   */
  labRefuseAutoplay(mode: 'sound' | 'all'): boolean {
    const player = this.player;
    if (player === null) return false;
    this.labRefuse = mode;
    if (this.autoMuted) {
      this.setAutoMuted(false);
      player.setMuted?.(false);
    }
    this.command('pause');
    player.pause();
    this.lastPlayAttempt = -Infinity;
    this.enforce(ACTION_SEEK_SECONDS);
    return true;
  }

  /** One play, through the Test Lab's pretend browser rule when one is set. */
  private tryPlay(player: PlayerAdapter): Promise<'ok' | 'blocked'> {
    const refuse = this.labRefuse;
    if (refuse === 'all' || (refuse === 'sound' && !(player.isMuted?.() ?? false))) {
      if (!player.isPaused()) {
        this.command('pause');
        player.pause();
      }
      return Promise.resolve('blocked');
    }
    return player.play();
  }

  private clearAutoplayBlocked(): void {
    this.autoplayBlocked = false;
    this.options.onAutoplayCleared?.();
  }

  destroy(): void {
    this.detach();
    if (this.holdTimer !== null) clearTimeout(this.holdTimer);
    this.holdTimer = null;
    this.state = null;
  }

  /**
   * Oda durumunu oynatıcıya uygular. Sadece gerçekten farklı olanlar için
   * komut verir; hiçbir şey değişmediyse oynatıcıya dokunmaz.
   */
  private enforce(seekThreshold: number): void {
    const player = this.player;
    const state = this.current();
    if (player === null || state === null || state.item === null) return;

    // Kayma için hafifçe hızlanıyorsak (nudge) bu bilerek yapılan bir fark; bozma.
    // (SYNC2: a step the player has not answered yet is the tick's to judge.)
    const wantedRate = this.nudgeRate ?? state.rate;
    if (!this.stepping(player) && Math.abs(player.getRate() - wantedRate) > 0.01) {
      this.nudgeRate = null;
      this.command('rate');
      player.setRate(state.rate);
    }

    // Card CI15: a playing room's place depends on the server's clock. Until the first clock sample is in (usually well
    // under a second after connecting), a wrong local clock (days off) would seek past the video's end and end the room
    // for everyone: wait instead. The tick asks again every TICK_MS while the room plays and the player does not.
    if (!state.paused && !this.options.clock.synced) return;
    const target = expectedPosition(state, this.options.clock.now());
    const gap = target - player.getTime();
    if (Math.abs(gap) > seekThreshold && !this.lateStart(state, player, gap)) this.seekTo(target);

    if (state.paused) {
      if (!player.isPaused() && !this.pressed(true)) {
        this.command('pause');
        player.pause();
      }
    } else if (player.isPaused() && !player.isEnded() && !this.autoplayBlocked && this.pauseTimer === null) {
      // (pauseTimer: kullanıcı az önce duraklattı ve gönderilmeyi bekliyor; onu ezme.)
      this.startPlay(player);
    }
  }

  private startPlay(player: PlayerAdapter): void {
    this.command('play');
    this.lastPlayAttempt = this.wallNow();
    this.firstPlayAt ??= this.lastPlayAttempt;
    const mutedBefore = player.isMuted?.() ?? false;
    void this.tryPlay(player).then((result) => {
      if (this.player !== player) return;
      if (result !== 'blocked') {
        // Night 17 Dec 2026 (board ap1): Vimeo's player mutes itself when the browser refuses sound and still plays:
        // the same muted start as ours, so the same pill offers the sound back.
        if (this.options.mutedFallback && !mutedBefore && player.isMuted) {
          const check = () => {
            if (this.player === player && !this.autoMuted && !player.isPaused() && player.isMuted?.()) this.setAutoMuted(true);
          };
          check();
          setTimeout(check, SELF_MUTE_CHECK_MS);
        }
        return;
      }
      // Card AP1: refused with sound: start muted, in step with the room, and let the page offer the sound back.
      if (this.options.mutedFallback && player.setMuted && !(player.isMuted?.() ?? false)) {
        player.setMuted(true);
        this.command('play');
        this.lastPlayAttempt = this.wallNow();
        void this.tryPlay(player).then((muted) => {
          if (this.player !== player) return;
          if (muted === 'blocked') {
            // Even a muted start is refused: the sound comes back as it was and "Start watching" shows.
            player.setMuted?.(false);
            this.blocked();
            return;
          }
          this.setAutoMuted(true);
        });
        return;
      }
      this.blocked();
    });
  }

  private blocked(): void {
    this.autoplayBlocked = true;
    this.options.onAutoplayBlocked?.();
  }

  private handlePlayerEvent(player: PlayerAdapter, event: PlayerEvent): void {
    const state = this.current();
    if (player !== this.player || state === null) return;
    if (event === 'ratechange' && this.step !== null && this.answersStep(player, state, this.step)) return;
    // SYNC4: the answer to a press on our own controls is the person's, whatever else is expected or settling.
    const mine = event !== 'ratechange' && this.pressed(event === 'play');
    if (mine) this.press = null;
    // Bizim komutumuzun beklenen sonucu mu? Öyleyse yok say.
    if (!mine && this.wallNow() < this.programmaticUntil && this.expected[event] > 0) {
      this.expected[event]--;
      // SYNC3: a play / pause the room does not have, after a press that came after our seek, is the person's.
      if (event !== (state.paused ? 'play' : 'pause') || !this.calmSeek || !player.pressed?.()) return;
    }
    // QA6 (2): a slow player still settling after it opened or after our command: its play / pause is not the person's.
    // The tick keeps it to the room (a widget that started on its own is paused again, one that paused plays on).
    // A person's own play / pause holds; the widget's flap (a pause and a play back) does not: so a play / pause in those
    // seconds counts only if the player still differs from the room `SETTLE_CONFIRM_MS` later (meanwhile the tick does
    // not correct it, as while a YouTube pause waits).
    if (!mine && this.wallNow() < this.noiseUntil && (event === 'play' || event === 'pause')) {
      if (event === 'play' && this.autoplayBlocked) this.clearAutoplayBlocked();
      if (this.pauseTimer !== null) return;
      this.pauseTimer = setTimeout(() => {
        this.pauseTimer = null;
        const now = this.current();
        if (this.player !== player || now === null) return;
        const playing = !player.isPaused();
        if (now.paused && playing) this.localChange('play', { paused: false, position: player.getTime() });
        else if (!now.paused && !playing && !player.isEnded()) this.localChange('pause', { paused: true, position: player.getTime() });
        else this.settleNoise++;
      }, SETTLE_CONFIRM_MS);
      return;
    }

    switch (event) {
      case 'play':
        this.cancelPauseTimer();
        if (this.autoplayBlocked) this.clearAutoplayBlocked();
        if (state.paused) this.localChange('play', { paused: false, position: player.getTime() });
        break;
      case 'pause': {
        if (state.paused || this.pauseTimer !== null) break;
        const sendPause = () => {
          const current = this.current();
          if (this.player === player && current !== null && !current.paused && player.isPaused() && !player.isEnded()) {
            this.localChange('pause', { paused: true, position: player.getTime() });
          }
        };
        // YouTube ilerleme çubuğu sürüklenirken anlık "durdu" der; orada biraz beklenir.
        // Tarayıcının kendi <video>'su bunu yapmaz: duraklatma hemen gönderilir
        // (beklerken gelen bir oda mesajı kullanıcının duraklatmasını ezmesin).
        if (!player.seekNoise) {
          sendPause();
          break;
        }
        this.pauseTimer = setTimeout(() => {
          this.pauseTimer = null;
          sendPause();
        }, PAUSE_DEBOUNCE_MS);
        break;
      }
      case 'ratechange': {
        const rate = player.getRate();
        if (this.nudgeRate !== null && Math.abs(rate - this.nudgeRate) < 0.001) return;
        if (Math.abs(rate - state.rate) > 0.01) {
          this.nudgeRate = null;
          if (this.options.lockRate) {
            // Bizim menümüzden gelmeyen hız değişikliği: odaya yayma, geri al.
            const now = this.wallNow();
            this.rateReverts = this.rateReverts.filter((t) => now - t < RATE_REVERT_WINDOW_MS);
            if (this.rateReverts.length < RATE_REVERT_LIMIT) {
              this.rateReverts.push(now);
              this.command('rate');
              player.setRate(state.rate);
              this.options.onRateLocked?.();
            }
            break;
          }
          this.localChange('rate', { rate, position: player.getTime() });
        }
        break;
      }
    }
  }

  private tick(): void {
    const player = this.player;
    const state = this.current();
    if (player === null || state === null || state.item === null) return;

    const wall = this.wallNow();
    const time = player.getTime();
    const playing = !player.isPaused();
    const last = this.lastSample;
    this.lastSample = { wall, time, playing };
    // Video bitmiş değilse (geri sarıldı), bir dahaki bitişte yine "sıradaki" istensin.
    if (!player.isEnded()) this.endedItemId = null;
    // Card ROOM-IDLE: the room's place is past this video's end (a room left playing for hours, or paused there): it
    // ended long ago. Only with the server's clock known (a fast local clock must never end the room early), with my
    // player itself at its end (not an ad or a previous video's length while a new one loads), never having played this
    // item (a natural end, even one my throttled tab notices late, has its own "ended" path below) and for PAST_HOLD_MS
    // in a row.
    const length = player.getDuration();
    const past = (this.pastLike =
      this.options.pastEnd === true &&
      this.options.clock.synced &&
      !this.started &&
      Number.isFinite(length) &&
      length > 1 &&
      time >= length - 2 &&
      expectedPosition(state, this.options.clock.now()) > length + PAST_END_S);
    if (!past || this.pastItemId === state.item.id) this.pastSince = null;
    else if (this.pastSince === null) this.pastSince = wall;
    else if (wall - this.pastSince >= PAST_HOLD_MS) {
      this.pastItemId = state.item.id;
      this.options.onEnded?.(state.item.id, true);
      return;
    }
    // Card VS1: the first moving frame (two samples in a row, playing, a natural step: not a seek).
    const step = last !== null && playing && last.playing ? time - last.time : 0;
    // Card VS2 (fresh-player fix): a player that plays but slowly (a starved machine, choppy decoding) moves less than
    // 0.05 s per tick; it still moves. Its forward steps add up (a seek's jump is never one of them: the sample after a
    // seek starts afresh), and 0.25 s of them count as its first frame too, so it is not taken for a stuck player and
    // rebuilt from 0:00 (which threw its place away: CI, 23 Nov 2026, a fresh player 12 s behind, then back to 0:00).
    if (step > 0 && step < 2) this.crept += step;
    const moved = (step > 0.05 && step < 2) || this.crept >= CREPT_STARTED_S;
    if (moved) this.started = true;
    // Card SRC3-fix1: a "blocked" player that plays now (a late start, or a play from its own bar) is no longer blocked.
    if (this.autoplayBlocked && playing) this.clearAutoplayBlocked();

    // Card SYNC2: a step lasts only while the video runs evenly in a playing room at speed 1.
    const elapsed = last === null ? Infinity : (wall - last.wall) / 1000;
    const even =
      last !== null && playing && last.playing && elapsed * 1000 <= STEP_TICK_MAX_MS && Math.abs(time - last.time - elapsed * player.getRate()) <= STEP_UNEVEN_SECONDS;
    if (!even) this.evenSince = wall;
    if (this.stepping(player) && (!even || state.paused || state.rate !== 1)) this.cutStep(player, state, wall);

    // 0) "Herkes hazır": video takıldıysa ya da tekrar hazırsa sunucuya söyle.
    this.trackReadiness(player, state, wall, last, time);

    // 1) Kullanıcı ileri/geri sardı mı? (Biz yeni sardıysak zaman ölçümü henüz güvenilmez.)
    if (this.jumpedSince(last, player, wall, time)) {
      this.localChange('seek', { position: time });
      return;
    }

    // Kendi komutumuzun sonucunu ya da kullanıcının duraklatmasının kesinleşmesini bekle.
    if (wall < this.programmaticUntil || this.pauseTimer !== null) return;

    // 2) Oynatıcı odadan farklı durumda kaldıysa (otomatik oynatma, oynatıcı tuhaflıkları) düzelt.
    if (state.paused && playing) {
      if (this.pressed(true)) return; // SYNC4: it loads because I pressed play
      this.command('pause');
      player.pause();
      return;
    }
    if (!state.paused && !playing) {
      if (player.isEnded()) {
        // ROOM-IDLE: a player loaded past the end says "ended" too; that one is told as `past` above, not here.
        if (this.endedItemId !== state.item.id && !this.pastLike) {
          this.endedItemId = state.item.id;
          this.options.onEnded?.(state.item.id);
        }
      } else if (!this.autoplayBlocked && wall - this.lastPlayAttempt >= PLAY_RETRY_MS) {
        this.enforce(DRIFT_SEEK_SECONDS);
      }
      return;
    }

    // 2b) Card VS1: told to play, says it is loading, but no frame has ever moved. YouTube sometimes drops a play sent
    // right after it got ready or after a seek and then sits there "loading" for good: ask again, and in the end let
    // the page build the player anew (before this, only a drift seek a few seconds later could wake it, or a reload).
    if (this.options.fastStart && !state.paused && playing && !this.started && !moved && this.firstPlayAt !== null && !this.autoplayBlocked) {
      if (!this.stuckReported && wall - this.firstPlayAt >= STUCK_REBUILD_MS) {
        this.stuckReported = true;
        this.options.onStuck?.();
        return;
      }
      if (wall - this.lastPlayAttempt >= STUCK_RETRY_MS) {
        this.startPlay(player);
        return;
      }
    }

    // 3) Kayma düzeltmesi.
    if (state.paused || !this.options.clock.synced || wall < this.driftCooldownUntil) return;
    const target = expectedPosition(state, this.options.clock.now());
    const diff = time - target;
    if (this.lateStart(state, player, -diff)) return;
    this.drift = diff;
    const relaxed = this.options.relaxed === true;
    if (Math.abs(diff) > (relaxed ? RELAXED_DRIFT_SEEK_SECONDS : DRIFT_SEEK_SECONDS)) {
      this.clearNudge(player, state);
      this.seekTo(target);
      this.jumps++;
      this.driftCooldownUntil = wall + (relaxed ? RELAXED_DRIFT_COOLDOWN_MS : DRIFT_COOLDOWN_MS);
    } else if (player.fineRate && !relaxed) {
      if (Math.abs(diff) > NUDGE_START_SECONDS) {
        const rate = state.rate * (diff > 0 ? 1 - NUDGE_FACTOR : 1 + NUDGE_FACTOR);
        if (this.nudgeRate !== rate) {
          this.nudgeRate = rate;
          this.command('rate');
          player.setRate(rate);
        }
      } else if (Math.abs(diff) < NUDGE_STOP_SECONDS) {
        this.clearNudge(player, state);
      }
    } else if (!relaxed) {
      this.stepTowards(player, state, diff, wall);
    }
  }

  /** Card SYNC2: is a player that only may take a 5 % step on one now? */
  private stepping(player: PlayerAdapter): boolean {
    return this.nudgeRate !== null && !player.fineRate;
  }

  /**
   * Card SYNC2: closes a gap below `DRIFT_SEEK_SECONDS` on a player that may take a 5 % step (YouTube): asks for it,
   * reads back what the player does, and goes back to 1 at the goal. A player that does anything else is left alone.
   */
  private stepTowards(player: PlayerAdapter, state: PlaybackState, diff: number, wall: number): void {
    const step = this.step;
    if (this.stepping(player) && step !== null) {
      if (Math.abs(player.getRate() - step.rate) < 0.001) step.taken = true;
      const late = wall - step.wall >= (step.taken ? STEP_MAX_MS : STEP_ANSWER_MS);
      if (late) this.stepRefusedBy = player;
      if (late || (step.rate > 1 ? diff > -STEP_STOP_SECONDS : diff < STEP_STOP_SECONDS)) this.clearNudge(player, state);
      return;
    }
    if (Math.abs(diff) <= STEP_START_SECONDS || state.rate !== 1 || !this.started) return;
    if (wall - this.evenSince < STEP_STEADY_MS || wall < this.stepRestUntil) return;
    if (player === this.stepRefusedBy || player.mayNudge?.() !== true) return;
    const rate = diff > 0 ? 1 - NUDGE_FACTOR : 1 + NUDGE_FACTOR;
    this.nudgeRate = rate;
    this.step = { player, rate, wall, taken: false };
    this.steps++;
    this.command('step');
    player.setRate(rate);
  }

  /** The step is over before its goal (a pause, a jump, buffering, an advert, somebody's hand in the speed menu). */
  private cutStep(player: PlayerAdapter, state: PlaybackState, wall: number): void {
    this.clearNudge(player, state);
    this.stepRestUntil = wall + STEP_REST_MS;
  }

  /**
   * Card SYNC2: the player's speed changed after a step was asked for. True = that was the step, not a person. Told
   * apart by the speed itself: an event may never come (the player stays at 1), so none is "expected".
   */
  private answersStep(player: PlayerAdapter, state: PlaybackState, step: { rate: number; wall: number; taken: boolean }): boolean {
    const rate = player.getRate();
    const wall = this.wallNow();
    if (Math.abs(rate - step.rate) < 0.001) {
      if (this.stepping(player)) step.taken = true;
      // Over already, yet never answered: this is the late answer, and our "back to 1" is right behind it.
      else if (step.taken || wall - step.wall >= STEP_MAX_MS) return false;
      return true;
    }
    if (!this.stepping(player)) return false;
    // Back at the speed of the room: by somebody's hand, or the word about the step before.
    if (rate === state.rate) {
      if (step.taken) this.cutStep(player, state, wall);
      return true;
    }
    // Rounded to a speed of its own (0.95 → 0.75): straight back. Anything further away is a person's choice.
    if (!step.taken && Math.abs(rate - step.rate) < 0.24) {
      this.stepRefusedBy = player;
      this.clearNudge(player, state);
      return true;
    }
    return false;
  }

  /**
   * 🐞 Test Lab: moves my video `seconds` away from the room as if it had drifted (our own seek, so it is not taken for
   * the user's): the drift correction has to bring it back. False without a player.
   */
  labDrift(seconds: number): boolean {
    const player = this.player;
    if (player === null) return false;
    this.seekTo(Math.max(0, player.getTime() + seconds));
    return true;
  }

  /**
   * 🐞 Test Lab: for `ms` my video counts as stuck, as when it buffers: after `STALL_REPORT_MS` the room hears "not
   * ready" and waits (at most its own limit), and "ready" again once the time is over.
   */
  labStall(ms: number): void {
    this.labStallUntil = this.wallNow() + Math.max(0, ms);
  }

  /** Gap to the room (seconds, null before the first measurement) and drift jumps since start. */
  syncStats(): { drift: number | null; jumps: number; steps: number; stepRefused: boolean; lateSeeks: number; settleNoise: number } {
    const stepRefused = this.player !== null && this.player === this.stepRefusedBy;
    return { drift: this.drift, jumps: this.jumps, steps: this.steps, stepRefused, lateSeeks: this.lateSeeks, settleNoise: this.settleNoise };
  }

  /**
   * Oda oynarken video STALL_REPORT_MS boyunca ilerlemezse (yükleniyor, reklam,
   * otomatik oynatma engeli) "hazır değilim" der; ilerlemeye başlayınca ya da oda
   * beklerken yeterince yüklenince "hazırım" der. Sadece değişince mesaj gider.
   */
  private trackReadiness(
    player: PlayerAdapter,
    state: PlaybackState,
    wall: number,
    last: { wall: number; time: number; playing: boolean } | null,
    time: number,
  ): void {
    // Otomatik oynatma engelli: video kullanıcı basana kadar ilerlemez. Bu "yükleniyor"
    // değildir; odayı bekletirsek oda dur-kalk döngüsüne girer.
    if (this.autoplayBlocked || this.broken) {
      this.stallSince = null;
      if (!this.readyReported) this.reportReady(true);
      return;
    }
    if (state.paused) {
      this.stallSince = null;
      if (!this.readyReported && wall >= this.labStallUntil && (player.canPlayThrough?.() ?? true)) this.reportReady(true);
      return;
    }
    if (player.isEnded()) return;
    const advancing = wall >= this.labStallUntil && last !== null && Math.abs(time - last.time) > 0.05;
    if (advancing) {
      this.stallSince = null;
      if (!this.readyReported) this.reportReady(true);
      return;
    }
    this.stallSince ??= wall;
    // A relaxed device (TV) never makes the room wait: it catches up on its own.
    if (this.readyReported && !this.options.relaxed && wall - this.stallSince >= STALL_REPORT_MS) this.reportReady(false);
  }

  /** Card APP48: the page says why this player shows nothing (or tries again). Nobody waits for it, and it is not "loading". */
  cannotPlay(broken: boolean): void {
    this.broken = broken;
    this.stallSince = null;
    if (broken && !this.readyReported) this.reportReady(true);
  }

  private reportReady(ready: boolean): void {
    this.readyReported = ready;
    this.options.send({ t: 'ready', ready });
  }

  private clearNudge(player: PlayerAdapter, state: PlaybackState | null): void {
    if (this.nudgeRate === null) return;
    this.nudgeRate = null;
    this.command(player.fineRate ? 'rate' : 'step');
    player.setRate(state?.rate ?? 1);
  }

  /** Yerel kullanıcının yaptığı değişikliği hemen uygular (sunucuyu beklemeden) ve sunucuya yollar. */
  private localChange(action: Exclude<PlaybackAction, 'load' | 'next'>, patch: Partial<PlaybackState>): void {
    const state = this.state;
    if (state === null) return;
    const at = this.options.clock.now();
    const next: PlaybackState = { ...state, ...patch, updatedAt: at };
    this.state = next;
    this.localAt = at;
    this.localWall = this.wallNow();
    if (action === 'rate') {
      this.options.send({ t: 'rate', rate: next.rate, position: next.position, at });
    } else {
      this.options.send({ t: action, position: next.position, at });
    }
  }

  private seekTo(seconds: number): void {
    if (this.player && this.stepping(this.player)) this.clearNudge(this.player, this.state);
    // SYNC5: put there without a sound, so a play that comes now is somebody's press and not this jump's noise.
    if (this.state?.paused && this.player?.place?.(seconds)) {
      this.lastSample = null;
      return;
    }
    this.command('seek');
    if (this.player) this.ownSeek = { from: this.player.getTime(), to: seconds, wall: this.wallNow() };
    this.player?.seek(seconds);
    this.lastSample = null;
  }

  /** Oynatıcıya komut vermeden hemen önce çağrılır: hangi olayın geleceğini not eder. */
  private command(kind: Command): void {
    // SYNC2: its answer is known by its speed (`answersStep`), and nothing else has to wait for it.
    if (kind === 'step') return;
    const wall = this.wallNow();
    if (wall >= this.programmaticUntil) this.expected = { play: 0, pause: 0, ratechange: 0 };
    this.programmaticUntil = wall + PROGRAMMATIC_WINDOW_MS;
    // Its answer may still be on its way when the room changes again: only a seek alone leaves no doubt.
    if (kind === 'play' || kind === 'pause') this.calmSeek = false;
    if (kind === 'play') this.expected.play++;
    else if (kind === 'pause') this.expected.pause++;
    else if (kind === 'rate') this.expected.ratechange++;
    else {
      this.seekSettleUntil = wall + PROGRAMMATIC_WINDOW_MS;
      // QA6 (2): a slow player flaps after our seek (as after it opened), not after a play / pause: those stay short, so
      // a person's own quick moves right after someone else's are still sent.
      const settle = this.player?.settleMs;
      if (settle) this.noiseUntil = Math.max(this.noiseUntil, wall + settle);
      // YouTube sararken kendiliğinden "oynuyor/durdu" diyebilir.
      this.calmSeek = this.player?.pressed?.() === false;
      if (this.player?.seekNoise) {
        this.expected.play++;
        this.expected.pause++;
      }
    }
  }

  private cancelPauseTimer(): void {
    if (this.pauseTimer !== null) clearTimeout(this.pauseTimer);
    this.pauseTimer = null;
  }
}
