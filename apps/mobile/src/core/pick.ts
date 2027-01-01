import { isChatImageData, STICKER_MAX_CHARS } from '@swm/shared/protocol';
import { stripGifMetadata } from '@swm/shared/sticker-file';

/** A picture for the chat, ready to go. `null`: nobody chose one. */
export type Picked = { data: string } | { problem: 'too_big' | 'broken' } | null;

const GIF = 'data:image/gif;base64,';

/** `ask`: the phone's own chooser. It brings one picture back, made small there (modules/phone, Pick.kt); a GIF comes as it is. */
export async function pickPicture(ask: () => Promise<string | null>): Promise<Picked> {
  try {
    let data = await ask();
    if (data === null) return null;
    if (data.startsWith(GIF)) data = GIF + letters(stripGifMetadata(Uint8Array.from(atob(data.slice(GIF.length)), (c) => c.charCodeAt(0))));
    if (data.length > STICKER_MAX_CHARS) return { problem: 'too_big' };
    return isChatImageData(data) ? { data } : { problem: 'broken' };
  } catch (why) {
    return { problem: (why as { code?: unknown }).code === 'ERR_TOO_BIG' ? 'too_big' : 'broken' };
  }
}

const SHOT = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$/;

/** A screenshot to read names out of: larger, because it goes nowhere. */
export async function pickShot(ask: () => Promise<string | null>): Promise<Picked> {
  try {
    const data = await ask();
    return data === null ? null : SHOT.test(data) ? { data } : { problem: 'broken' };
  } catch { return { problem: 'broken' }; }
}

function letters(bytes: Uint8Array): string {
  let all = '';
  for (let i = 0; i < bytes.length; i += 0x8000) all += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(all);
}
