// Three sound sets for the phone app, made from nothing: no samples, no borrowed melodies, plain Node.
//   node make.mjs     writes <set>/<event>.wav (mono, 16 bit, 32 kHz) and sounds.json
// The noise is seeded, so the same code always writes the same files. Nothing is played. Rules: check.mjs.

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { EVENTS, SR, loudness, peakDb, rmsDb } from './check.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const TAU = Math.PI * 2;

// Notes (equal temperament, A4 = 440). All three sets stay in F, the key of the website's intro and sounds, because a
// phone and a computer often play in the same living room.
const [F3, C4, E4, F4, G4, A4, C5, D5, E5, F5, G5, A5, C6, E6] =
  [-16, -9, -5, -4, -2, 0, 3, 5, 7, 8, 10, 12, 15, 19].map((n) => 440 * 2 ** (n / 12));

/**
 * Wanted loudness of each event (LUFS-like, see `loudness`), the same plan for every set so that the choice is about
 * character, not volume. The often heard ones sit far below the film's start.
 */
const LOUD = {
  join: -25, leave: -26.5, message: -33.5, reaction: -34.5, next_short: -34.5, mic_on: -28, mic_off: -28.5,
  invite_tear: -25, film_start: -20.5, your_turn: -23.5, win: -22.5, error: -26,
};

// ---------------------------------------------------------------------------------------------- tools

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (u) => { const v = clamp(u); return v * v * (3 - 2 * v); };
const lerp = (a, b, u) => a + (b - a) * u;
/** From a to b in equal musical steps. */
const slide = (a, b, u) => a * (b / a) ** clamp(u);
/** A hill: 0 at the start, 1 at `top` (0 to 1), 0 at the end. */
const hill = (u, top) => (u < top ? smooth(u / top) : smooth((1 - u) / (1 - top)));

function seeded(text) {
  let s = 2166136261;
  for (const c of text) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** State variable filter; `freq` is a number or a function of seconds. */
function filter(x, kind, freq, q = 0.7) {
  const y = new Float64Array(x.length);
  let s1 = 0, s2 = 0;
  for (let i = 0; i < x.length; i++) {
    const g = Math.tan((Math.PI * Math.min(typeof freq === 'function' ? freq(i / SR) : freq, SR * 0.45)) / SR);
    const h = 1 / (1 + g * (g + 1 / q));
    const v3 = x[i] - s2;
    const band = h * (s1 + g * v3);
    const low = s2 + g * band;
    s1 = 2 * band - s1;
    s2 = 2 * low - s2;
    y[i] = kind === 'low' ? low : kind === 'band' ? band / q : x[i] - band / q - low;
  }
  return y;
}

/** The sheet one sound is drawn on. Every method adds to it, `at` in seconds. */
class Sheet {
  constructor(name, seconds) {
    this.x = new Float64Array(Math.ceil(seconds * SR));
    this.rnd = seeded(name);
  }

  add(at, y, amp = 1) {
    const n = Math.round(at * SR);
    for (let i = 0; i < y.length && n + i < this.x.length; i++) if (n + i >= 0) this.x[n + i] += y[i] * amp;
    return this;
  }

  /**
   * Something struck: a soft push of `contact` seconds into a row of resonators [Hz, amount, seconds to fade by 1/e].
   * A longer push is a softer mallet and wakes fewer high partials, as with real wood and brass.
   */
  strike(at, partials, amp, contact) {
    const push = Math.max(3, Math.round(contact * SR));
    const force = Float64Array.from({ length: push }, (_, i) => Math.sin((Math.PI * (i + 0.5)) / push) ** 2);
    const area = force.reduce((a, b) => a + b, 0);
    for (const [f, amount, tau] of partials) {
      if (f > 9000) continue;
      const w = (TAU * f) / SR;
      const r = Math.exp(-1 / (tau * SR));
      const y = new Float64Array(Math.min(this.x.length, push + Math.ceil(tau * 8 * SR)));
      let y1 = 0, y2 = 0;
      for (let i = 0; i < y.length; i++) {
        const v = 2 * r * Math.cos(w) * y1 - r * r * y2 + ((force[i] ?? 0) / area) * Math.sin(w);
        y2 = y1; y1 = v;
        y[i] = v;
      }
      this.add(at, y, amp * amount);
    }
    return this;
  }

  /** A sine with a moving pitch and its own volume curve; both are functions of 0 to 1 over `len` seconds. */
  tone(at, len, freq, shape, amp, phase = 0) {
    const y = new Float64Array(Math.round(len * SR));
    let p = phase;
    for (let i = 0; i < y.length; i++) {
      const u = i / y.length;
      p += (TAU * (typeof freq === 'function' ? freq(u) : freq)) / SR;
      y[i] = Math.sin(p) * shape(u);
    }
    return this.add(at, y, amp);
  }

  /** Moving air or cloth: noise through a band whose centre moves. */
  air(at, len, freq, q, shape, amp) {
    const y = new Float64Array(Math.round(len * SR));
    for (let i = 0; i < y.length; i++) y[i] = this.rnd() * 2 - 1;
    const f = filter(filter(y, 'band', (t) => freq(t / len), q), 'low', 5000, 0.6);
    for (let i = 0; i < f.length; i++) f[i] *= shape(i / f.length);
    return this.add(at, f, amp);
  }

  /**
   * Paper: fibres letting go one by one. Many tiny cracks (a few strong, most weak), `density(u)` per second, heard
   * through a sheet that rings briefly around `freq(u)`.
   */
  paper(at, len, density, freq, amp, q = 1.1) {
    const y = new Float64Array(Math.round(len * SR));
    for (let i = 0; i < y.length; i++) {
      if (this.rnd() < density(i / y.length) / SR) y[i] = (this.rnd() < 0.5 ? -1 : 1) * Math.min(3.5, (this.rnd() + 0.05) ** -0.5);
    }
    const sheet = filter(y, 'band', (t) => freq(t / len), q);
    const body = filter(y, 'band', (t) => freq(t / len) * 0.45, 1.6);
    for (let i = 0; i < y.length; i++) sheet[i] += body[i] * 0.6;
    return this.add(at, filter(sheet, 'low', 5600, 0.6), amp);
  }

  /** A small room: four crossed echoes that lose their highs. `t60` seconds, `dark` in Hz. */
  room(wet, t60, dark, size = 1) {
    const taps = [0.0151, 0.0193, 0.0237, 0.0291].map((t) => Math.round(t * size * SR));
    const lines = taps.map((n) => new Float64Array(n));
    const gain = taps.map((n) => 10 ** ((-3 * n) / (t60 * SR)));
    const low = [0, 0, 0, 0];
    const k = 1 - Math.exp((-TAU * dark) / SR);
    const dry = this.x.slice();
    for (let i = 0; i < dry.length; i++) {
      const out = lines.map((line, j) => (low[j] += k * (line[i % taps[j]] * gain[j] - low[j])));
      const half = (out[0] + out[1] + out[2] + out[3]) / 2;
      for (let j = 0; j < 4; j++) lines[j][i % taps[j]] = dry[i] + out[j] - half;
      this.x[i] += wet * (out[0] - out[1] + out[2] - out[3]);
    }
    return this;
  }
}

// ---------------------------------------------------------------------------------------------- set 1: foyer
// The minute before the film: a ticket is punched, a brass bell on the counter, the curtain moves, the gong calls.

/** The conductor's punch: a dull bite through card, then the spring lets go. */
function punch(s, at, amp) {
  s.strike(at, [[310, 0.7, 0.014], [505, 1, 0.012], [830, 0.7, 0.008], [1420, 0.4, 0.005]], amp, 0.0014);
  s.paper(at, 0.016, (u) => 11000 * (1 - u), () => 2300, amp * 0.5);
  s.strike(at + 0.03, [[910, 0.5, 0.007], [1730, 0.4, 0.004], [2650, 0.2, 0.003]], amp * 0.7, 0.0007);
}

/** A small brass bowl under a felt hammer: two halves slightly apart in pitch, so it breathes. */
function brass(s, at, f, amp, tau = 0.16, contact = 0.0012) {
  s.strike(at, [
    [f, 1, tau], [f * 1.007, 0.5, tau * 0.9], [f * 2.01, 0.6, tau * 0.6], [f * 2.74, 0.45, tau * 0.45],
    [f * 4.12, 0.2, tau * 0.22], [f * 5.4, 0.1, tau * 0.12],
  ], amp, contact);
}

const foyer = {
  join: ['A ticket is punched, then two small brass notes go up', 0.46, (s) => {
    punch(s, 0, 0.7);
    brass(s, 0.075, A4, 0.75, 0.07);
    brass(s, 0.195, E5, 0.9, 0.12);
    s.room(0.2, 0.35, 2200);
  }],
  leave: ['The same two notes go down and the velvet falls shut', 0.46, (s) => {
    brass(s, 0, E5, 0.75, 0.06);
    brass(s, 0.12, A4, 0.9, 0.12);
    s.air(0.16, 0.28, (u) => slide(1100, 480, u), 0.8, (u) => hill(u, 0.3), 0.3);
    s.room(0.2, 0.35, 1800);
  }],
  message: ['A slip of paper is pushed across the counter', 0.15, (s) => {
    s.air(0, 0.1, (u) => slide(1300, 2300, u), 1, (u) => hill(u, 0.6), 0.5);
    s.paper(0.01, 0.08, (u) => 3200 * hill(u, 0.6), () => 2700, 0.3);
    s.strike(0.086, [[640, 1, 0.012], [1190, 0.6, 0.007], [1980, 0.3, 0.004]], 0.7, 0.0009);
  }],
  reaction: ['One kernel of popcorn pops, a smaller one answers', 0.13, (s) => {
    const pop = (at, from, to, amp) => {
      s.tone(at, 0.055, (u) => slide(from, to, u * 1.6), (u) => Math.min(1, u * 14) * Math.exp(-u * 4.2) * smooth((1 - u) * 6), amp);
      s.paper(at + 0.002, 0.02, (u) => 7000 * (1 - u), () => 2100, amp * 0.1);
    };
    pop(0, 560, 1250, 0.8);
    pop(0.066, 800, 1600, 0.4);
  }],
  next_short: ['The next ticket is pulled off the roll', 0.18, (s) => {
    s.air(0, 0.17, (u) => slide(900, 2400, u), 1.1, (u) => hill(u, 0.75), 0.4);
    [0, 0.036, 0.066, 0.09, 0.11].forEach((t, i) => {
      const f = slide(620, 1150, i / 4);
      s.strike(t + 0.006, [[f, 1, 0.007], [f * 1.9, 0.5, 0.004]], 0.35 + i * 0.09, 0.0009);
    });
  }],
  mic_on: ['A brass switch on the wall is pushed up', 0.24, (s) => {
    s.strike(0, [[495, 1, 0.02], [1130, 0.6, 0.01]], 0.85, 0.0007);
    s.paper(0, 0.008, () => 9000, () => 2300, 0.2);
    brass(s, 0.058, 740, 0.9, 0.06, 0.0006);
  }],
  mic_off: ['The same switch goes down', 0.24, (s) => {
    brass(s, 0, 740, 0.75, 0.025, 0.0006);
    s.paper(0.06, 0.008, () => 9000, () => 1700, 0.2);
    brass(s, 0.06, 495, 0.95, 0.07, 0.0008);
  }],
  invite_tear: ['The ticket tears along its holes, faster and faster, and the stub comes off', 0.46, (s) => {
    const holes = 15;
    for (let i = 0; i < holes; i++) {
      const u = i / (holes - 1);
      const at = 0.02 + 0.31 * (1 - (1 - u) ** 1.6);
      const f = slide(1300, 2900, u);
      s.paper(at, 0.018, (v) => 11000 * (1 - v), () => f, 0.16 + 0.12 * u);
      s.strike(at, [[f * 0.38, 1, 0.005], [f * 0.7, 0.6, 0.004]], 0.1 + 0.06 * u, 0.0009);
    }
    s.paper(0.02, 0.32, (u) => 1200 + 2600 * u, (u) => slide(1500, 3000, u), 0.1);
    s.strike(0.338, [[560, 1, 0.014], [1040, 0.8, 0.009], [1800, 0.4, 0.005]], 0.4, 0.0009);
    s.paper(0.338, 0.035, (u) => 10000 * (1 - u), () => 2300, 0.26);
    s.air(0.345, 0.11, (u) => slide(1700, 800, u), 1, (u) => hill(u, 0.15), 0.18);
  }],
  film_start: ['The velvet curtain opens and a soft gong calls', 1.78, (s) => {
    s.air(0, 0.75, (u) => slide(480, 1500, hill(u, 0.55)), 0.7, (u) => hill(u, 0.45) * (0.8 + 0.2 * Math.sin(u * 31)), 0.9);
    // The gong: the low partials speak at once, the high ones bloom a moment later and fade first.
    const at = 0.36, len = 1.42;
    const partials = [
      [1, 0.5, 0.008, 0.9], [1.006, 0.3, 0.01, 0.9], [1.5, 0.35, 0.01, 0.8], [2.0, 0.9, 0.01, 0.8], [2.013, 0.5, 0.012, 0.8],
      [2.52, 0.6, 0.03, 0.7], [3.01, 0.7, 0.05, 0.7], [3.63, 0.45, 0.09, 0.45], [4.21, 0.4, 0.17, 0.46], [5.03, 0.28, 0.2, 0.4],
      [6.12, 0.17, 0.23, 0.34], [7.35, 0.1, 0.25, 0.28],
    ];
    for (const [ratio, amp, bloom, tau] of partials) {
      s.tone(at, len, F3 * ratio, (u) => (1 - Math.exp((-u * len) / bloom)) * Math.exp((-u * len) / tau) * smooth((1 - u) * 3), amp, s.rnd() * TAU);
    }
    // Between them a crowd of weak ones that agree with nothing: that is what makes metal of a chord.
    for (let i = 0; i < 26; i++) {
      const ratio = 2.2 + 7 * (i / 26) + s.rnd() * 0.25;
      const bloom = 0.05 + ratio * 0.028, tau = 1.5 / ratio ** 0.9;
      s.tone(at, len, F3 * ratio, (u) => (1 - Math.exp((-u * len) / bloom)) * Math.exp((-u * len) / tau) * smooth((1 - u) * 3), 0.32 / ratio ** 0.5, s.rnd() * TAU);
    }
    s.strike(at, [[240, 0.5, 0.03], [430, 0.8, 0.025], [700, 0.7, 0.015], [1130, 0.4, 0.008]], 0.8, 0.0018);
    s.room(0.22, 0.9, 2000, 1.6);
  }],
  your_turn: ['The bell on the counter, twice: you are next', 0.44, (s) => {
    for (const [at, amp] of [[0, 0.6], [0.125, 1]]) {
      s.strike(at, [
        [D5, 1, 0.12], [D5 * 1.004, 0.5, 0.11], [D5 * 2, 0.4, 0.08], [D5 * 2.76, 0.4, 0.06], [D5 * 5.4, 0.1, 0.02],
      ], amp, 0.0008);
    }
    s.room(0.18, 0.35, 2600);
  }],
  win: ['Three brass notes up and paper confetti coming down', 0.5, (s) => {
    [[0, C5, 0.6], [0.07, F5, 0.75], [0.14, A5, 1]].forEach(([at, f, amp]) => brass(s, at, f, amp, 0.12, 0.001));
    s.paper(0.14, 0.35, (u) => 1100 * (1 - u) ** 1.2, (u) => slide(3000, 1600, u), 0.42, 1.6);
    s.room(0.2, 0.4, 2600);
  }],
  error: ['The ticket is crumpled, and a hand stops the gong', 0.32, (s) => {
    [0, 0.045, 0.1].forEach((at, i) => s.paper(at, 0.05, (u) => 9000 * (1 - u) ** 1.5, () => 2500 - i * 500, 0.34 - i * 0.05));
    // The hand comes down on the metal: the note sags as it dies.
    const sag = (u) => 1.06 - 0.1 * smooth(u * 1.6);
    for (const [f, amp, tau] of [[415, 1, 5], [437, 0.6, 6], [830, 0.7, 7], [1140, 0.5, 9], [1720, 0.2, 13]]) {
      s.tone(0.105, 0.21, (u) => f * sag(u), (u) => Math.min(1, u * 60) * Math.exp(-u * tau) * smooth((1 - u) * 4), amp * 0.8);
    }
  }],
};

// ---------------------------------------------------------------------------------------------- set 2: wood
// Everything happens on one small table: a wooden bar, a felt mallet, a knuckle. Dry, no room, nothing rings on.

/** A wooden bar under felt: the high partials give the "tok", the table under it a short thump. */
function bar(s, at, f, amp, tau = 0.055, contact = 0.0006) {
  const t = tau * (523 / f) ** 0.5;
  s.strike(at, [[f, 1, t], [f * 2.72, 0.3, t * 0.22], [f * 3.95, 0.42, t * 0.24], [f * 9.3, 0.08, t * 0.07]], amp, contact);
  s.strike(at, [[290, 0.5, 0.012], [455, 0.5, 0.009], [980, 0.35, 0.005]], amp, 0.0011);
  s.air(at, 0.014, () => 1100, 0.8, (u) => hill(u, 0.2), amp * 0.35);
}
/** A hollow block: several close partials, gone at once. */
function block(s, at, f, amp, tau = 0.014, contact = 0.001) {
  s.strike(at, [[f, 1, tau], [f * 1.47, 0.45, tau * 0.7], [f * 2.38, 0.3, tau * 0.45], [f * 3.4, 0.12, tau * 0.3]], amp, contact);
}
/** A knuckle on the table top. */
function knock(s, at, amp, up = 1) {
  s.strike(at, [[235, 0.7, 0.03], [390, 1, 0.024], [610, 0.8, 0.016], [940, 0.45, 0.01], [1500, 0.3, 0.006]].map(([f, a, t]) => [f * up, a, t]), amp, 0.0011);
}

const wood = {
  join: ['Two wooden bars, a step up', 0.27, (s) => { bar(s, 0, C5, 0.8); bar(s, 0.095, F5, 1); }],
  leave: ['The same two bars, a step down', 0.27, (s) => { bar(s, 0, F5, 0.85); bar(s, 0.095, C5, 1); }],
  message: ['One felt tap', 0.1, (s) => bar(s, 0, E5, 1, 0.024, 0.0009)],
  reaction: ['A wooden button drops and bounces', 0.12, (s) => {
    [[0, 1], [0.052, 0.55], [0.084, 0.3]].forEach(([at, amp]) => block(s, at, 1240, amp, 0.01, 0.0007));
  }],
  next_short: ['A wooden bead rolls one place on', 0.12, (s) => {
    [0, 0.028, 0.051, 0.069].forEach((t, i) => block(s, t, slide(590, 1000, i / 3), 0.55 + i * 0.15, 0.007, 0.0007));
  }],
  mic_on: ['A peg is tipped up: low, high', 0.13, (s) => { block(s, 0, 400, 0.8, 0.016, 0.0016); block(s, 0.055, 640, 1, 0.018); }],
  mic_off: ['The peg is tipped back: high, low', 0.13, (s) => { block(s, 0, 640, 0.8, 0.014); block(s, 0.055, 400, 1, 0.022, 0.0016); }],
  invite_tear: ['A thumb runs along a wooden comb and the last tooth sings', 0.42, (s) => {
    const teeth = 14;
    for (let i = 0; i < teeth; i++) {
      const u = i / (teeth - 1);
      block(s, 0.27 * (1 - (1 - u) ** 1.5), slide(430, 1150, u), 0.4 + 0.3 * u, 0.007, 0.0013);
    }
    s.air(0, 0.29, (u) => slide(700, 1700, u), 0.9, (u) => hill(u, 0.8), 0.14);
    bar(s, 0.292, G5, 0.9, 0.07, 0.0009);
  }],
  film_start: ['Three knocks on the stage floor, as in an old theatre, then one low chord', 1.6, (s) => {
    [[0, 0.7], [0.27, 0.8], [0.54, 0.95]].forEach(([at, amp]) => { knock(s, at, amp, 1.25); });
    // The chord is rolled softly, as with four mallets, so it lasts without getting louder.
    for (let i = 0; i < 12; i++) {
      const u = i / 11;
      const amp = 0.62 * (0.55 + 0.45 * Math.sin(Math.PI * (0.15 + 0.7 * u)));
      bar(s, 0.84 + i * 0.044, [F4, C5, A4, F5][i % 4], amp, 0.13, 0.001);
    }
    bar(s, 1.372, F4, 0.55, 0.12, 0.0012);
    bar(s, 1.372, C5, 0.55, 0.12, 0.0012);
  }],
  your_turn: ['Knock, knock on the table, and one bright bar', 0.4, (s) => {
    knock(s, 0, 0.8, 1.15); knock(s, 0.1, 0.8, 1.15); bar(s, 0.215, A5, 0.95, 0.075, 0.0009);
  }],
  win: ['Two bars take turns, faster than you can count, and land on a third', 0.46, (s) => {
    [F5, A5, F5, A5].forEach((f, i) => bar(s, i * 0.05, f, 0.55 + i * 0.09, 0.04, 0.0009));
    bar(s, 0.235, C6, 0.9, 0.09, 0.0008); bar(s, 0.235, F5, 0.7, 0.085, 0.0009);
  }],
  error: ['A peg that does not fit: a bump, then it slips down two steps', 0.22, (s) => {
    const thud = (at, f, amp) => {
      s.strike(at, [[f, 1, 0.028], [f * 1.41, 0.7, 0.022], [f * 2.2, 0.6, 0.014]], amp, 0.0016);
      s.air(at, 0.03, () => 800, 0.8, (u) => hill(u, 0.2), amp * 0.3);
    };
    thud(0, 494, 1); thud(0.075, 415, 0.75); thud(0.122, 370, 0.7);
  }],
};

// ---------------------------------------------------------------------------------------------- set 3: glow
// One lamp in a dark room. A lamp does not strike, it swells: first the warm partials, then the bright ones; going out,
// the bright ones leave first. The app's own picture ("one warm light") as sound.

const GLASS = [[1, 1], [2, 0.34], [2.76, 0.17], [4.07, 0.1], [5.43, 0.045]];
/** `rise`, `hold`, `fall` in seconds; `warm` below 1 takes the bright partials away; `to` lets the note lean. */
function lamp(s, at, f, amp, rise, hold, fall, { warm = 1, to = f } = {}) {
  const len = rise + hold + fall;
  GLASS.forEach(([ratio, amount], k) => {
    const late = 1 + k * 0.22;
    const early = 1 - k * 0.13;
    const shape = (u) => {
      const t = u * len;
      return smooth(clamp((t - rise * (late - 1)) / rise)) * smooth(clamp((rise + hold + fall * early - t) / (fall * early)));
    };
    // Two almost equal glasses: the light trembles a little.
    for (const [cents, part] of [[-3, 0.6], [4, 0.4]]) {
      const c = ratio * 2 ** (cents / 1200);
      s.tone(at, len, (u) => slide(f, to, u) * c, shape, amp * amount * part * warm ** k, k * 1.3 + part);
    }
  });
}

const glow = {
  join: ['A lamp is turned up: three glass tones light one after another', 0.5, (s) => {
    lamp(s, 0, F4, 0.7, 0.09, 0.1, 0.24); lamp(s, 0.08, C5, 0.7, 0.09, 0.08, 0.23); lamp(s, 0.17, G5, 0.75, 0.1, 0.04, 0.19);
    s.room(0.22, 0.6, 3000, 1.4);
  }],
  leave: ['The lamp is turned down: the same tones go out from the top', 0.5, (s) => {
    lamp(s, 0, G5, 0.75, 0.045, 0.01, 0.16, { warm: 0.9 }); lamp(s, 0.05, C5, 0.7, 0.07, 0.05, 0.2, { warm: 0.8 });
    lamp(s, 0.13, F4, 0.8, 0.09, 0.07, 0.21, { warm: 0.7 });
    s.room(0.22, 0.6, 2400, 1.4);
  }],
  message: ['A small glint', 0.2, (s) => { lamp(s, 0, A5, 0.8, 0.03, 0.015, 0.13); s.room(0.15, 0.4, 3000); }],
  reaction: ['A firefly blinks', 0.14, (s) => lamp(s, 0, C6, 0.8, 0.028, 0, 0.1, { to: E6, warm: 0.6 })],
  next_short: ['A beam of light passes over', 0.21, (s) => {
    // The overtones of one low note light up in turn, like a torch moving across them.
    for (let k = 2; k <= 7; k++) {
      s.tone((k - 2) * 0.019, 0.105, F3 * k * 1.5, (u) => hill(u, 0.4), 0.75 / k ** 0.6, k);
    }
    s.air(0, 0.2, (u) => slide(700, 2600, u), 1.6, (u) => hill(u, 0.55), 0.1);
  }],
  mic_on: ['A dimmer slides up', 0.2, (s) => {
    s.tone(0, 0.2, (u) => slide(C4 * 1.5, G5 * 0.94, smooth(u * 1.5)), (u) => hill(u, 0.55), 0.8);
    s.tone(0, 0.2, (u) => 2 * slide(C4 * 1.5, G5 * 0.94, smooth(u * 1.5)), (u) => hill(u, 0.7) * u, 0.5);
  }],
  mic_off: ['The dimmer slides down', 0.2, (s) => {
    s.tone(0, 0.2, (u) => slide(G5 * 0.94, C4 * 1.5, smooth(u * 1.5 - 0.25)), (u) => hill(u, 0.35), 0.8);
    s.tone(0, 0.2, (u) => 2 * slide(G5 * 0.94, C4 * 1.5, smooth(u * 1.5 - 0.25)), (u) => hill(u, 0.25) * (1 - u), 0.5);
  }],
  invite_tear: ['The ticket opens and light falls out of the gap', 0.5, (s) => {
    const row = [F4, A4, C5, E5, G5, A5, C6, E6];
    for (let i = 0; i < 16; i++) {
      const u = i / 15;
      const f = row[Math.min(7, Math.floor(u * 6 + s.rnd() * 2))];
      s.tone(0.01 + 0.3 * u ** 0.8, 0.11 + 0.06 * u, f, (v) => hill(v, 0.22), 0.2 + 0.25 * u, s.rnd() * TAU);
    }
    s.paper(0, 0.33, (u) => 3000 * hill(u, 0.8), (u) => slide(1300, 2900, u), 0.3);
    s.air(0, 0.42, (u) => slide(800, 3000, u), 1.1, (u) => hill(u, 0.75), 0.4);
    s.room(0.25, 0.6, 3200, 1.4);
  }],
  film_start: ['The house lights sink, the projector lamp comes up to full and stays a moment', 1.8, (s) => {
    lamp(s, 0, F4, 0.45, 0.6, 0.5, 0.65, { warm: 0.8 });
    lamp(s, 0.18, C5, 0.6, 0.55, 0.4, 0.6); lamp(s, 0.4, G5, 0.55, 0.5, 0.25, 0.58); lamp(s, 0.58, A5, 0.5, 0.42, 0.18, 0.55);
    lamp(s, 0.74, E6, 0.3, 0.32, 0.14, 0.52, { warm: 0.6 });
    s.air(0.1, 1.4, (u) => slide(500, 2600, u), 0.9, (u) => hill(u, 0.7), 0.12);
    s.room(0.28, 1, 3000, 1.7);
  }],
  your_turn: ['The lamp leans to you: a glow, then a brighter one', 0.48, (s) => {
    lamp(s, 0, C5, 0.55, 0.045, 0.02, 0.1, { warm: 0.6 });
    lamp(s, 0.17, C5, 0.7, 0.05, 0.05, 0.2); lamp(s, 0.18, A5, 0.5, 0.05, 0.03, 0.2);
    s.room(0.2, 0.5, 3000, 1.4);
  }],
  win: ['Two flashes, then every lamp is on and sparks come down', 0.5, (s) => {
    [F5, A5].forEach((f) => { lamp(s, 0, f, 0.3, 0.03, 0, 0.07); lamp(s, 0.1, f, 0.45, 0.03, 0, 0.07); });
    [F4, C5, F5, A5].forEach((f) => lamp(s, 0.2, f, 0.5, 0.045, 0.05, 0.2));
    [E6, C6, A5].forEach((f, i) => s.tone(0.25 + i * 0.05, 0.12, f, (u) => hill(u, 0.2), 0.32));
    s.room(0.25, 0.6, 3200, 1.4);
  }],
  error: ['The lamp flickers and sags', 0.34, (s) => {
    const flicker = (u) => hill(u, 0.12) * (0.62 + 0.38 * Math.cos(u * 0.34 * TAU * 11));
    for (const [ratio, amp] of [[1, 0.8], [1.06, 0.4], [2, 0.3], [3.1, 0.12]]) {
      s.tone(0, 0.34, (u) => slide(A4, E4, smooth(u * 1.1)) * ratio, flicker, amp, ratio);
    }
  }],
};

// ---------------------------------------------------------------------------------------------- finishing and writing

/** Cuts silence, takes away what no phone can play, softens both ends, sets the loudness. */
function finish(x, target) {
  let y = filter(filter(x, 'high', 160, 0.6), 'low', 7000, 0.6);
  const quiet = y.reduce((m, v) => Math.max(m, Math.abs(v)), 0) * 0.004;
  const first = y.findIndex((v) => Math.abs(v) > quiet);
  const last = y.findLastIndex((v) => Math.abs(v) > quiet);
  y = y.slice(Math.max(0, first - Math.round(0.001 * SR)), last + 1);
  const rise = Math.round(0.0015 * SR), fall = Math.round(Math.min(0.02, (y.length / SR) * 0.15) * SR);
  for (let i = 0; i < rise; i++) y[i] *= smooth(i / rise);
  for (let i = 0; i < fall; i++) y[y.length - 1 - i] *= smooth(i / fall);
  const gain = 10 ** ((target - loudness(y)) / 20);
  y = y.map((v) => v * gain);
  const over = peakDb(y) + 9.3;
  if (over > 0) console.warn(`  peak held back by ${over.toFixed(1)} dB`);
  return over > 0 ? y.map((v) => v * 10 ** (-over / 20)) : y;
}

function wav(y) {
  const b = Buffer.alloc(44 + y.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + y.length * 2, 4); b.write('WAVEfmt ', 8);
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(SR, 24); b.writeUInt32LE(SR * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(y.length * 2, 40);
  y.forEach((v, i) => b.writeInt16LE(Math.round(v * 32767), 44 + i * 2));
  return b;
}

const round = (v, d) => Number(v.toFixed(d));
const json = {};
for (const [set, sounds] of Object.entries({ foyer, wood, glow })) {
  mkdirSync(join(HERE, set), { recursive: true });
  json[set] = {};
  for (const event of EVENTS) {
    const [, seconds, draw] = sounds[event];
    const sheet = new Sheet(`${set}/${event}`, seconds);
    draw(sheet);
    // Wood is the set for people who want to hear almost nothing.
    const y = finish(sheet.x, LOUD[event] - (set === 'wood' ? 2.5 : 0));
    const bytes = wav(y);
    writeFileSync(join(HERE, set, `${event}.wav`), bytes);
    json[set][event] = {
      ms: Math.round((y.length / SR) * 1000), peakDb: round(peakDb(y), 1), rmsDb: round(rmsDb(y), 1),
      wav: `data:audio/wav;base64,${bytes.toString('base64')}`,
    };
  }
  console.log(`${set}: ${EVENTS.length} sounds`);
}
writeFileSync(join(HERE, 'sounds.json'), `${JSON.stringify(json)}\n`);
