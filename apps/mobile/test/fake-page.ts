import type { PlayerView } from '../src/player/bridge.ts';
import type { PlayerMessage } from '../src/player/messages.ts';

type State = 0 | 1 | 2 | 3 | 5 | -1;

/** Stands for the YouTube page in tests: takes the app's commands, plays by the clock, reports like page.ts. */
export class FakePage implements PlayerView {
  video: string;
  state: State = 5;
  rateNow = 1;
  length = 600;
  /** The phone does not let the sound start without a tap. */
  refuseSound = false;
  /** How long YouTube loads before the picture moves. */
  delay = 0;
  /** How often each command came. */
  asked = { play: 0, pause: 0, seek: 0, load: 0 };
  private base: number;
  private since = 0;
  private ticks = 0;
  private timer: ReturnType<typeof setInterval> | undefined;
  private starting: ReturnType<typeof setTimeout> | undefined;

  private readonly say: (m: PlayerMessage) => void;

  constructor(say: (m: PlayerMessage) => void, video: string, start = 0) {
    this.say = say;
    this.video = video;
    this.base = start;
  }

  /** YouTube answered: the page says so and shows its first video, standing still. */
  ready(): void {
    this.say({ t: 'ready' });
    this.report();
    this.timer = setInterval(() => {
      if (this.state === 1 && this.time >= this.length) this.become(0);
      if (this.state === 1 || ++this.ticks % 4 === 0) this.report();
    }, 250);
  }
  close(): void { clearInterval(this.timer); clearTimeout(this.starting); }

  get time(): number { return Math.min(this.length, this.base + (this.state === 1 ? ((Date.now() - this.since) / 1000) * this.rateNow : 0)); }

  report(): void {
    this.say({ t: 'state', video: this.video, state: this.state, time: this.time, duration: this.length, rate: this.rateNow, loaded: 1, at: Date.now() });
  }
  /** Something happens in the player itself: a tap on YouTube's own buttons, an advert, the end. */
  become(state: State): void {
    this.base = this.time;
    this.since = Date.now();
    this.state = state;
    this.report();
  }
  jump(to: number): void { this.base = to; this.since = Date.now(); this.report(); }

  play(): void {
    this.asked.play++;
    if (this.refuseSound) return this.say({ t: 'blocked' });
    if (this.state === 1) return;
    if (this.state === 0) this.base = 0;
    clearTimeout(this.starting);
    if (!this.delay) return this.become(1);
    this.become(3);
    this.starting = setTimeout(() => this.become(1), this.delay);
  }
  pause(): void {
    this.asked.pause++;
    clearTimeout(this.starting);
    if (this.state === 1 || this.state === 3) this.become(2);
  }
  seek(to: number): void { this.asked.seek++; this.jump(to); }
  rate(rate: number): void { this.base = this.time; this.since = Date.now(); this.rateNow = rate; this.report(); }
  load(id: string, start: number, play: boolean): void {
    this.asked.load++;
    clearTimeout(this.starting);
    this.video = id;
    this.base = start;
    this.state = 5;
    if (play) this.play(); else this.report();
  }
}
