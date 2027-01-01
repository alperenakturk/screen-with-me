import type { PlayerView } from '../src/player/bridge.ts';
import type { PlayerMessage } from '../src/player/messages.ts';

type State = 0 | 1 | 2 | 3 | 5 | -1;

/**
 * Stands for the YouTube page in tests: takes the app's commands, plays by the clock, reports like page.ts. Like the real
 * one it hears nothing but `load` before it is ready, and a jump during the start plays on.
 */
export class FakePage implements PlayerView {
  video: string;
  state: State = 5;
  rateNow = 1;
  length = 600;
  /** The phone does not let the sound start without a tap. */
  refuseSound = false;
  /** YouTube forgets this many plays, as it sometimes does right after it got ready. */
  drops = 0;
  /** YouTube stands on its first picture and answers neither a play nor a jump, until it is given the video anew. */
  asleep = false;
  /** How long YouTube loads before the picture moves. */
  delay = 0;
  /** How long YouTube loads after a jump; meanwhile it says "loading" and the old time, and another jump begins it anew. */
  loading = 0;
  /** How long a command needs to get here, and a report to get back. */
  there = 0;
  back = 0;
  /** How long YouTube needs to do what the page tells it; until then it tells how things were. */
  inner = 0;
  /** Nobody has written down which time YouTube gives for a video that only stands ready: its start, or 0. */
  readySaysZero = false;
  /** How often each command came. */
  asked = { play: 0, pause: 0, seek: 0, load: 0, prime: 0 };
  /** Quieter, because somebody talks. */
  isSoft = false;
  /** It plays to its first picture without a sound, and says nothing meanwhile. */
  private warming = false;
  private warm = false;
  private base: number;
  private since = 0;
  private ticks = 0;
  private up = false;
  private done = 0;
  private nr = 0;
  private quietUntil = 0;
  private plays = false;
  private closed = false;
  private early: [id: string, start: number, play: boolean, until: number] | null = null;
  private timer: ReturnType<typeof setInterval> | undefined;
  private starting: ReturnType<typeof setTimeout> | undefined;

  private readonly say: (m: PlayerMessage) => void;

  constructor(say: (m: PlayerMessage) => void, video: string, start = 0) {
    const word = (m: PlayerMessage) => { if (!this.closed) say(m); };
    this.say = (m) => { if (this.back) setTimeout(() => word(m), this.back); else word(m); };
    this.video = video;
    // The page can give YouTube only whole seconds for the first video.
    this.base = Math.floor(start);
  }

  /** YouTube answered: the page says so and shows its first video, standing still. */
  ready(): void {
    this.up = true;
    this.say({ t: 'ready' });
    if (this.early) this.open(...this.early); else this.report();
    this.timer = setInterval(() => {
      if (this.state === 1 && this.time >= this.length) this.become(0);
      if (this.state === 1 || ++this.ticks % 4 === 0) this.report();
    }, 250);
  }
  /** The page is gone; what it had still to say does not arrive any more. */
  close(): void { this.closed = true; clearInterval(this.timer); clearTimeout(this.starting); }

  get time(): number { return Math.min(this.length, this.base + (this.state === 1 ? ((Date.now() - this.since) / 1000) * this.rateNow : 0)); }

  report(): void {
    if (this.warming || Date.now() < this.quietUntil) return;
    this.say({ t: 'state', video: this.video, state: this.state, time: this.readySaysZero && this.state === 5 ? 0 : this.time, duration: this.length, rate: this.rateNow, loaded: 1, at: Date.now(), done: this.done, quiet: false });
  }
  /** Something happens in the player itself: a tap on YouTube's own buttons, an advert, the end. */
  become(state: State): void {
    this.base = this.time;
    this.since = Date.now();
    this.state = state;
    this.quietUntil = 0;
    if (state === 1) this.plays = true;
    if (state === 2 || state === 0) this.plays = false;
    this.report();
  }
  jump(to: number): void { this.base = to; this.since = Date.now(); this.report(); }
  /** A jump that has not come through yet goes to here. */
  private target: number | null = null;
  private land(state: State): void { if (this.target !== null) { this.become(3); this.base = this.target; this.target = null; } this.become(state); }

  private then(run: () => void, quiet = false): void {
    const nr = ++this.nr;
    const command = () => { this.done = nr; if (!this.up) return; if (quiet) this.quietUntil = Date.now() + 1000; if (this.inner) setTimeout(() => { if (!this.closed) run(); }, this.inner); else run(); this.report(); };
    if (this.there) setTimeout(command, this.there); else command();
  }
  private begin(): void {
    if (this.refuseSound) return this.say({ t: 'blocked' });
    if (this.state === 1) return;
    if (this.state === 0) this.base = 0;
    clearTimeout(this.starting);
    this.warming = false;
    const wait = this.warm ? 0 : this.delay || (this.target === null ? 0 : this.loading);
    if (!wait) return this.become(1);
    this.become(3);
    this.starting = setTimeout(() => this.land(1), wait);
  }
  private open(id: string, start: number, play: boolean, until = 0): void {
    this.quietUntil = 0;
    clearTimeout(this.starting);
    this.warming = this.warm = false;
    this.target = null;
    this.video = id;
    this.base = start;
    this.state = 5;
    this.plays = play;
    if (play && !this.asleep) this.begin(); else if (!play && until > Date.now()) this.warmUp(until); else this.report();
  }
  private warmUp(until = 0): void {
    this.warming = true;
    const left = Date.now() + this.delay - until;
    // Too late to wait: it plays on by itself, and speaks from the moment it should have started.
    if (until && left > 0) this.starting = setTimeout(() => { this.warming = false; this.plays = true; this.become(3); this.starting = setTimeout(() => this.become(1), left); }, until - Date.now());
    else this.starting = setTimeout(() => { this.warming = false; this.warm = true; this.report(); }, this.delay);
  }

  soft(on: boolean): void { this.isSoft = on; }
  prime(): void {
    this.asked.prime++;
    this.then(() => {
      if (this.state !== 5 && this.state !== -1) return;
      this.warmUp();
    });
  }
  play(): void { this.asked.play++; this.then(() => { this.plays = true; if (this.asleep) return; if (this.drops > 0) this.drops--; else this.begin(); }); }
  pause(): void {
    this.asked.pause++;
    if (this.early) { this.early[2] = false; this.early[3] = 0; }
    this.then(() => { this.plays = false; clearTimeout(this.starting); if (this.warming) { this.warming = false; this.warm = true; } if (this.state === 1 || this.state === 3) this.land(2); });
  }
  seek(to: number): void {
    this.asked.seek++;
    this.then(() => {
      if (this.asleep) return;
      const still = this.state !== 1 && this.state !== 2 && this.state !== 3;
      if (still) return this.open(this.video, to, this.plays);
      if (!this.loading || this.state === 2) return this.jump(to);
      this.become(3);
      this.target = to;
      clearTimeout(this.starting);
      this.starting = setTimeout(() => this.land(1), this.loading);
    });
  }
  rate(rate: number): void { this.then(() => { this.base = this.time; this.since = Date.now(); this.rateNow = rate; this.report(); }); }
  load(id: string, start: number, play: boolean, until = 0): void {
    this.asked.load++;
    if (!this.up) this.early = [id, start, play, until];
    else this.asleep = false;
    this.then(() => this.open(id, start, play, until), true);
  }
}
