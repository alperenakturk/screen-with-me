import { describe, expect, it } from 'vitest';
import { SAMPLE_MAX_AGE_MS, ServerClock, toMinute } from './clock.ts';

describe('toMinute', () => {
  it('keeps a chosen minute, although the clock estimate moved by some hundredths of a second since', () => {
    const nine = Date.UTC(2027, 4, 3, 21);
    expect([toMinute(nine - 80), toMinute(nine), toMinute(nine + 80)]).toEqual([nine, nine, nine]);
  });
});

describe('ServerClock', () => {
  it('estimates the server offset from the lowest-latency sample', () => {
    let local = 1000;
    const clock = new ServerClock(() => local);
    expect(clock.synced).toBe(false);

    // Sunucu 5 saniye ileride. 1. ölçüm: 400ms gidiş-dönüş, asimetrik (yanıltıcı).
    local = 1400;
    clock.addSample(1000, 6300);
    // 2. ölçüm: 40ms gidiş-dönüş, simetrik → doğru fark.
    local = 2040;
    clock.addSample(2000, 7020);

    expect(clock.synced).toBe(true);
    expect(clock.rtt).toBe(40);
    expect(clock.now()).toBe(7040);
  });

  it('drops samples older than SAMPLE_MAX_AGE_MS, so a clock that jumped is not judged by an old sample (LOAD1)', () => {
    let local = 1000;
    const clock = new ServerClock(() => local);
    // A fast old sample: the server is 5 s ahead.
    local = 1010;
    clock.addSample(1000, 6005);
    expect(clock.now()).toBe(6010);
    // Later the local clock jumped 2 s forward; a slower new sample says the server is now only 3 s ahead.
    local = 1000 + SAMPLE_MAX_AGE_MS + 60_000;
    clock.addSample(local - 100, local - 100 + 3000 + 50);
    expect(clock.rtt).toBe(100);
    expect(clock.now()).toBe(local + 3000);
  });
});
