/**
 * Security M5: the short form of a visitor's IP address that our rate limits use. It is an HMAC-SHA-256 with a random
 * key that the server makes once per UTC day and throws away the next day, cut to 16 hex digits: without the key
 * nobody (us included, once the day is over) can work the address back out of it, and the same address gives the same
 * value only within one day.
 */
export async function hashIp(ip: string, key: CryptoKey): Promise<string> {
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`swm-ip:${ip}`));
  return Array.from(new Uint8Array(mac).slice(0, 8), (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * SEC8-8 (security review 8, R8-10): the part of an address that names one visitor. An IPv6 address keeps only its
 * first four groups (the /64 a home or phone line gets; one /64 holds 2^64 addresses, so the full address would let
 * one line look like any number of visitors). An IPv4 address (also one written as `::ffff:1.2.3.4`) stays whole.
 * Anything else comes back as it is.
 */
export function ipPrefix(ip: string): string {
  const lower = ip.trim().toLowerCase();
  // A zone id (`fe80::1%eth0`) is dropped (indexOf, not a regex: CodeQL, no slow match on many '%').
  const raw = lower.includes('%') ? lower.slice(0, lower.indexOf('%')) : lower;
  if (!raw.includes(':')) return raw;
  const mapped = /^(?:0{0,4}:){0,5}(?:0{0,4}:)?:?ffff:(\d{1,3}(?:\.\d{1,3}){3})$/.exec(raw);
  if (mapped) return mapped[1]!;
  const [head = '', tail, extra] = raw.split('::');
  if (extra !== undefined) return raw;
  const groups = (part: string) => (part ? part.split(':') : []);
  // An IPv4 tail (`…:1.2.3.4`) counts as two groups; only the first four groups are kept anyway.
  const front = groups(head);
  const back = tail === undefined ? [] : groups(tail).flatMap((g) => (g.includes('.') ? ['0', '0'] : [g]));
  const full = tail === undefined ? front : [...front, ...Array(Math.max(0, 8 - front.length - back.length)).fill('0'), ...back];
  if (full.length !== 8 || !full.every((g) => /^[0-9a-f]{1,4}$/.test(g))) return raw;
  return `${full.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':')}::/64`;
}

/** Turns the day's raw key (32 random bytes in hex) into an HMAC key. */
export async function ipHashKey(hex: string): Promise<CryptoKey> {
  const bytes = new Uint8Array((hex.match(/../g) ?? []).map((h) => parseInt(h, 16)));
  return crypto.subtle.importKey('raw', bytes, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}

/** 32 random bytes in hex: a new day's key. */
export function newIpHashKey(): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Security R4-2: the day's key, cached only once it is *resolved*. `fetchEntry` asks the key object for `{day, key}`
 * and gets an abort signal that fires after `timeoutMs`; while nothing is cached every call asks on its own (a promise
 * made in one request and shared with the next could stay pending for good if the first request were cancelled). When
 * the object can't answer in time, a random key of this isolate is used meanwhile and the next call asks again.
 */
export function dailyKeyCache(fetchEntry: (signal: AbortSignal) => Promise<{ day: string; key: string }>, timeoutMs = 3000) {
  let cached: { day: string; key: CryptoKey } | null = null;
  let fallback: CryptoKey | null = null;
  return async function todaysKey(now = Date.now()): Promise<CryptoKey> {
    const day = new Date(now).toISOString().slice(0, 10);
    if (cached?.day === day) return cached.key;
    try {
      const signal = AbortSignal.timeout(timeoutMs);
      const entry = await new Promise<{ day: string; key: string }>((resolve, reject) => {
        // The abort decides even when the fetch ignores its signal.
        signal.addEventListener('abort', () => reject(signal.reason), { once: true });
        fetchEntry(signal).then(resolve, reject);
      });
      const key = await ipHashKey(entry.key);
      if (entry.day === day) cached = { day, key };
      return key;
    } catch {
      const own = fallback ?? (await ipHashKey(newIpHashKey()));
      fallback ??= own;
      return fallback;
    }
  };
}
