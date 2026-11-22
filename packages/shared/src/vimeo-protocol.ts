/**
 * Card SRC3-fix1: the wire side of Vimeo's embed player, kept apart from the DOM so it can be unit tested
 * (`vimeo-protocol.test.ts`). `apps/web/src/players/vimeo.ts` drives the iframe with it.
 *
 * Messages match what Vimeo's own player.js SDK sends and reads (checked against @vimeo/player 2.30, `src/player.js`
 * and `src/lib/postmessage.js`):
 * - out: `{ method, value }`; a call without arguments (`play`, `pause`) carries `value: {}` like player.js's
 *   `callMethod`; a getter (`getDuration`) and `ping` carry none.
 * - in, as an object or a JSON string: `{ event: 'ready' }` or the answer to our `ping` (`{ method: 'ping' }`) = ready;
 *   `{ event, data }` for events we subscribed to; `{ event: 'error', data: { name, message, method? } }` when a call
 *   failed; `{ method, value }` answers to getters.
 */

export type VimeoInbound =
  | { kind: 'ready' }
  | { kind: 'event'; name: string; info: Record<string, unknown> }
  | { kind: 'answer'; method: string; value: unknown };

/** Calls player.js makes with `callMethod(name)` and no arguments: it sends `value: {}` for them. */
const NO_ARG_CALLS = new Set(['play', 'pause', 'unload', 'destroy']);

export function vimeoCommand(method: string, value?: unknown): { method: string; value?: unknown } {
  if (value !== undefined) return { method, value };
  return NO_ARG_CALLS.has(method) ? { method, value: {} } : { method };
}

export function parseVimeoMessage(raw: unknown): VimeoInbound | null {
  let data = raw;
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data);
    } catch {
      return null;
    }
  }
  if (typeof data !== 'object' || data === null) return null;
  const message = data as { event?: unknown; method?: unknown; value?: unknown; data?: unknown };
  if (message.event === 'ready' || message.method === 'ping') return { kind: 'ready' };
  if (typeof message.event === 'string') {
    const info = (typeof message.data === 'object' && message.data !== null ? message.data : {}) as Record<string, unknown>;
    return { kind: 'event', name: message.event, info };
  }
  if (typeof message.method === 'string') return { kind: 'answer', method: message.method, value: message.value };
  return null;
}

/**
 * What a failed `play` means. Only the browser's own refusal (`NotAllowedError`, autoplay with sound before the person
 * touched the page) is "blocked": the room shows "Start watching". A password-protected or private video can never
 * play here ("error"). Anything else (the player was busy, still loading) is "retry": the sync engine asks again and
 * nobody sees a prompt for it.
 */
export function vimeoPlayFailure(info: Record<string, unknown>): 'blocked' | 'error' | 'retry' {
  if (info.name === 'NotAllowedError') return 'blocked';
  if (info.name === 'PasswordError' || info.name === 'PrivacyError') return 'error';
  return 'retry';
}
