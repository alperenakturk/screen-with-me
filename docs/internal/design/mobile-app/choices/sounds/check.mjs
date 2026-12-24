// Measures the sounds make.mjs wrote and fails when one breaks a rule. Plain Node, never plays anything.
//   node check.mjs [folder]     the table, the comparison of the sets, then the verdict (exit code 1 on a failure)
// make.mjs borrows `loudness` from here, so both files mean the same thing by "loud".

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SR = 32000;
export const SETS = ['foyer', 'wood', 'glow'];
export const EVENTS = ['join', 'leave', 'message', 'reaction', 'next_short', 'mic_on', 'mic_off', 'invite_tear', 'film_start', 'your_turn', 'win', 'error'];
export const FREQUENT = ['message', 'reaction', 'next_short'];

const MAX_PEAK_DB = -9;
const MAX_EDGE = 0.01;
const MAX_JSON_BYTES = 1.6e6;
const LENGTH = { film_start: [500, 1800], other: [60, 500] };
const MIN_QUIETER_DB = 6;
const MAX_SHARE_ABOVE_6K = 0.25;
/** What a sound may lose on a phone's small speaker before it stops being the same sound. */
const MAX_PHONE_LOSS_DB = 7;
const MIN_PITCH_MOVE = 2;

const db = (x) => 20 * Math.log10(Math.max(x, 1e-9));

// ---------------------------------------------------------------------------------------------- measuring

/** RBJ biquad (high-pass or high shelf), run over the samples. */
function biquad(x, kind, f, q, gainDb = 0) {
  const w = (2 * Math.PI * f) / SR;
  const c = Math.cos(w);
  const alpha = Math.sin(w) / (2 * q);
  let b0, b1, b2, a0, a1, a2;
  if (kind === 'highpass') {
    [b0, b1, b2] = [(1 + c) / 2, -(1 + c), (1 + c) / 2];
    [a0, a1, a2] = [1 + alpha, -2 * c, 1 - alpha];
  } else {
    const A = 10 ** (gainDb / 40);
    const s = 2 * Math.sqrt(A) * alpha;
    [b0, b1, b2] = [A * (A + 1 + (A - 1) * c + s), -2 * A * (A - 1 + (A + 1) * c), A * (A + 1 + (A - 1) * c - s)];
    [a0, a1, a2] = [A + 1 - (A - 1) * c + s, 2 * (A - 1 - (A + 1) * c), A + 1 - (A - 1) * c - s];
  }
  const y = new Float64Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = v;
    y[i] = v;
  }
  return y;
}

/** A phone's loudspeaker, roughly: falls 12 dB per octave below 700 Hz. */
export const throughPhone = (x) => biquad(x, 'highpass', 700, 0.9);

/**
 * How loud a short sound is: K weighting (as in LUFS), then the loudest 200 ms, about the time the ear adds up.
 * A sound shorter than that counts as quieter, as it does for a person.
 */
export function loudness(x) {
  const win = Math.round(0.2 * SR);
  const padded = new Float64Array(x.length + win);
  padded.set(x);
  const k = biquad(biquad(padded, 'highshelf', 1682, 0.71, 4), 'highpass', 38, 0.5);
  let sum = 0, best = 0;
  for (let i = 0; i < k.length; i++) {
    sum += k[i] * k[i];
    if (i >= win) sum -= k[i - win] * k[i - win];
    best = Math.max(best, sum);
  }
  return 10 * Math.log10(best / win + 1e-12) - 0.69;
}

export const peakDb = (x) => db(x.reduce((m, v) => Math.max(m, Math.abs(v)), 0));
export const rmsDb = (x) => db(Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length));

/** Power spectrum of `size` samples from `from` (Hann window, zero padded). */
function spectrum(x, from, len, size) {
  const re = new Float64Array(size), im = new Float64Array(size);
  for (let i = 0; i < len; i++) re[i] = (x[from + i] ?? 0) * (0.5 - 0.5 * Math.cos((2 * Math.PI * (i + 0.5)) / len));
  for (let i = 1, j = 0; i < size; i++) {
    let bit = size >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) [re[i], re[j]] = [re[j], re[i]];
  }
  for (let n = 2; n <= size; n <<= 1) {
    const a = (-2 * Math.PI) / n;
    for (let i = 0; i < size; i += n) {
      for (let k = 0; k < n / 2; k++) {
        const c = Math.cos(a * k), s = Math.sin(a * k);
        const p = i + k, q = p + n / 2;
        const tr = re[q] * c - im[q] * s, ti = re[q] * s + im[q] * c;
        re[q] = re[p] - tr; im[q] = im[p] - ti;
        re[p] += tr; im[p] += ti;
      }
    }
  }
  return Float64Array.from({ length: size / 2 }, (_, i) => re[i] * re[i] + im[i] * im[i]);
}

const FRAME = 1024, HOP = 160, SIZE = 4096;
const binHz = SR / SIZE;

export function measure(x) {
  const frames = [];
  for (let at = -FRAME / 2; at < x.length - FRAME / 4; at += HOP) frames.push(spectrum(x, at, FRAME, SIZE));
  const total = new Float64Array(SIZE / 2);
  for (const f of frames) for (let i = 0; i < f.length; i++) total[i] += f[i];
  let sum = 0, weighted = 0, high = 0, sharp = 0, logSum = 0, count = 0;
  for (let i = 1; i < total.length; i++) {
    const hz = i * binHz;
    sum += total[i];
    weighted += total[i] * hz;
    if (hz > 6000) high += total[i];
    if (hz > 2500 && hz <= 6000) sharp += total[i];
    if (hz > 200 && hz < 6000) { logSum += Math.log(total[i] + 1e-15); count++; }
  }
  const mean = total.subarray(Math.ceil(200 / binHz), Math.floor(6000 / binHz)).reduce((a, b) => a + b, 0) / count;

  // Pitch per frame = the strongest partial between 220 Hz and 2.5 kHz; its move = the last part against the first.
  const track = frames.map((f) => {
    let best = 0, energy = 0;
    for (let i = Math.ceil(220 / binHz); i < 2500 / binHz; i++) { energy += f[i]; if (f[i] > f[best]) best = i; }
    return { semi: 12 * Math.log2((best || 1) * binHz / 440), energy };
  });
  const loud = Math.max(...track.map((t) => t.energy));
  const active = track.filter((t) => t.energy > loud * 0.003);
  const part = Math.max(1, Math.round(active.length * 0.2));
  const avg = (list) => list.reduce((s, t) => s + t.semi * t.energy, 0) / list.reduce((s, t) => s + t.energy, 0);
  const move = avg(active.slice(-part)) - avg(active.slice(0, part));

  // Attack: when a 5 ms envelope first reaches 70 % of its top.
  const env = [];
  const step = Math.round(0.005 * SR);
  for (let i = 0; i < x.length; i += step) env.push(Math.sqrt(x.subarray(i, i + step).reduce((s, v) => s + v * v, 0) / step));
  const attack = env.findIndex((v) => v >= 0.7 * Math.max(...env)) * 5;

  return {
    ms: (x.length / SR) * 1000,
    peak: peakDb(x),
    rms: rmsDb(x),
    loud: loudness(x),
    phoneLoud: loudness(throughPhone(x)),
    centroid: weighted / sum,
    above6k: high / sum,
    sharp: sharp / sum,
    noisy: Math.exp(logSum / count) / mean,
    move,
    attack,
    map: melMap(frames),
  };
}

/** A small picture of the sound (24 bands, 10 ms steps, 40 dB deep), to compare two sounds with each other. */
function melMap(frames) {
  const mel = (hz) => 2595 * Math.log10(1 + hz / 700);
  const lo = mel(200), hi = mel(8000), bands = 24;
  const rows = [];
  for (let t = 0; t < frames.length; t += 2) {
    const row = new Float64Array(bands);
    for (let i = 1; i < SIZE / 2; i++) {
      const b = Math.floor(((mel(i * binHz) - lo) / (hi - lo)) * bands);
      if (b >= 0 && b < bands) row[b] += frames[t][i];
    }
    rows.push(row);
  }
  const top = Math.max(...rows.map((r) => Math.max(...r)));
  return rows.map((r) => Array.from(r, (v) => Math.max(0, 40 + 10 * Math.log10(v / top + 1e-12))));
}

/** 0 = nothing in common, 1 = the same picture. */
export function likeness(a, b) {
  let ab = 0, aa = 0, bb = 0;
  for (let t = 0; t < Math.max(a.map.length, b.map.length); t++) {
    for (let i = 0; i < 24; i++) {
      const p = a.map[t]?.[i] ?? 0, q = b.map[t]?.[i] ?? 0;
      ab += p * q; aa += p * p; bb += q * q;
    }
  }
  return ab / Math.sqrt(aa * bb);
}

// ---------------------------------------------------------------------------------------------- the files

export function readWav(bytes) {
  const tag = (at) => bytes.toString('latin1', at, at + 4);
  if (tag(0) !== 'RIFF' || tag(8) !== 'WAVE') throw new Error('not a WAV file');
  let format = null;
  for (let at = 12; at + 8 <= bytes.length; ) {
    const size = bytes.readUInt32LE(at + 4);
    if (tag(at) === 'fmt ') {
      format = [bytes.readUInt16LE(at + 8), bytes.readUInt16LE(at + 10), bytes.readUInt32LE(at + 12), bytes.readUInt16LE(at + 22)].join();
    } else if (tag(at) === 'data') {
      if (format !== [1, 1, SR, 16].join()) throw new Error(`must be mono, 16 bit, ${SR} Hz (is ${format})`);
      return Float64Array.from({ length: size / 2 }, (_, i) => bytes.readInt16LE(at + 8 + i * 2) / 32768);
    }
    at += 8 + size + (size % 2);
  }
  throw new Error('no samples');
}

function main(folder) {
  const problems = [];
  const fail = (where, what) => problems.push(`${where}: ${what}`);
  const json = JSON.parse(readFileSync(join(folder, 'sounds.json'), 'utf8'));
  const jsonBytes = statSync(join(folder, 'sounds.json')).size;
  if (jsonBytes > MAX_JSON_BYTES) fail('sounds.json', `${jsonBytes} bytes, over ${MAX_JSON_BYTES}`);
  if (Object.keys(json).join() !== SETS.join()) fail('sounds.json', `sets are ${Object.keys(json)}`);

  const all = {};
  for (const set of SETS) {
    all[set] = {};
    const files = readdirSync(join(folder, set)).filter((f) => f.endsWith('.wav')).sort();
    if (files.join() !== EVENTS.map((e) => `${e}.wav`).sort().join()) fail(set, `files are ${files}`);
    console.log(`\n${set.padEnd(12)}   ms   peak    rms   loud  phone  centroid  >6k  2.5-6k  noisy  attack  pitch move`);
    for (const event of EVENTS) {
      const name = `${set}/${event}`;
      const bytes = readFileSync(join(folder, set, `${event}.wav`));
      const x = readWav(bytes);
      const m = (all[set][event] = measure(x));
      const row = json[set]?.[event];
      if (row?.wav !== `data:audio/wav;base64,${bytes.toString('base64')}`) fail(name, 'sounds.json holds another sound than the file');
      if (Math.abs((row?.peakDb ?? 0) - m.peak) > 0.1 || Math.abs((row?.rmsDb ?? 0) - m.rms) > 0.1 || Math.abs((row?.ms ?? 0) - m.ms) > 1) {
        fail(name, 'sounds.json has other numbers than the file');
      }

      const [min, max] = LENGTH[event] ?? LENGTH.other;
      if (m.ms < min || m.ms > max) fail(name, `${m.ms.toFixed(0)} ms, must be ${min} to ${max}`);
      if (m.peak > MAX_PEAK_DB) fail(name, `peak ${m.peak.toFixed(1)} dBFS, over ${MAX_PEAK_DB}`);
      if (Math.abs(x[0]) > MAX_EDGE || Math.abs(x.at(-1)) > MAX_EDGE) fail(name, 'clicks at its start or end');
      if (m.above6k > MAX_SHARE_ABOVE_6K) fail(name, `${(m.above6k * 100).toFixed(0)} % of its energy is above 6 kHz`);
      if (m.loud - m.phoneLoud > MAX_PHONE_LOSS_DB) fail(name, `loses ${(m.loud - m.phoneLoud).toFixed(1)} dB on a phone speaker`);

      const cell = (v, w, d = 0) => v.toFixed(d).padStart(w);
      console.log(
        `  ${event.padEnd(11)}${cell(m.ms, 5)}${cell(m.peak, 7, 1)}${cell(m.rms, 7, 1)}${cell(m.loud, 7, 1)}${cell(m.phoneLoud, 7, 1)}` +
        `${cell(m.centroid, 8)} Hz${cell(m.above6k * 100, 4)}%${cell(m.sharp * 100, 7)}%${cell(m.noisy, 7, 2)}${cell(m.attack, 5)} ms` +
        `${(m.move >= 0 ? '+' : '') + m.move.toFixed(1)} st`.padStart(12),
      );
    }

    const s = all[set];
    for (const event of FREQUENT) {
      // On earphones, on the phone's speaker, and as plain RMS of the whole file: quieter in every one of them.
      for (const [key, how] of [['loud', 'loudness'], ['phoneLoud', 'loudness on a phone speaker'], ['rms', 'RMS']]) {
        const gap = s.film_start[key] - s[event][key];
        if (gap < MIN_QUIETER_DB) fail(`${set}/${event}`, `only ${gap.toFixed(1)} dB under film_start in ${how}`);
      }
    }
    for (const [event, way] of [['join', 1], ['leave', -1], ['mic_on', 1], ['mic_off', -1]]) {
      if (s[event].move * way < MIN_PITCH_MOVE) fail(`${set}/${event}`, `must ${way > 0 ? 'rise' : 'fall'} (moves ${s[event].move.toFixed(1)} semitones)`);
    }
    if (Math.abs(s.join.move + s.leave.move) > 4) fail(`${set}/leave`, 'is not the mirror of join');
  }

  console.log('\nHow alike the sets are, event by event (1 = the same)');
  const pairs = [['foyer', 'wood'], ['foyer', 'glow'], ['wood', 'glow']];
  console.log(' '.repeat(14) + pairs.map((p) => p.join('-').padStart(12)).join(''));
  for (const event of EVENTS) {
    console.log(`  ${event.padEnd(12)}${pairs.map(([a, b]) => likeness(all[a][event], all[b][event]).toFixed(2).padStart(12)).join('')}`);
  }
  console.log('\nThe sounds easiest to mix up inside a set');
  for (const set of SETS) {
    const list = [];
    EVENTS.forEach((a, i) => EVENTS.slice(i + 1).forEach((b) => list.push([likeness(all[set][a], all[set][b]), `${a} / ${b}`])));
    list.sort((p, q) => q[0] - p[0]);
    console.log(`  ${set.padEnd(7)}${list.slice(0, 4).map(([v, n]) => `${n} ${v.toFixed(2)}`).join(', ')}`);
  }

  console.log(`\nsounds.json: ${(jsonBytes / 1e6).toFixed(2)} MB`);
  if (problems.length) {
    console.error(`\nFAILED\n${problems.map((p) => `  ${p}`).join('\n')}`);
    process.exit(1);
  }
  console.log('OK');
}

if (process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === join(process.argv[1]).toLowerCase()) {
  main(process.argv[2] ?? dirname(fileURLToPath(import.meta.url)));
}
