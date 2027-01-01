import { SHOT_LINES_MAX } from '@swm/shared/shot-lines';
import { SONG_TEXT_MAX } from '@swm/shared/song-list';

/**
 * A screenshot of a song list is read by the website's own reader (card APP54): a page nobody sees loads it from our address
 * and is handed the picture, which stays in the phone: the page may load from our address and send nothing anywhere else.
 * The page itself stands at the app's address (only such a page may speak to the app, `plugins/safe-webview.js`).
 */
export type ReaderAnswer = { t: 'ready' } | { t: 'progress'; share: number } | { t: 'lines'; lines: string[] } | { t: 'problem' };

export function readerPage(origin: string): string {
  const may = `default-src 'none'; script-src ${origin}/ocr/ ${origin}/assets/ 'wasm-unsafe-eval'; worker-src blob:; connect-src ${origin}/ocr/`;
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${may}"><script type="module" src="${origin}/ocr/read-picture.js"></script></head><body></body></html>`;
}

const PICTURE = /^data:image\/(webp|jpeg|png|gif);base64,[A-Za-z0-9+/]+=*$/;

/** What is run in that page. `null`: that is no picture. */
export const readScript = (picture: string, languages: readonly ('eng' | 'tur')[]): string | null => (
  PICTURE.test(picture) ? `window.readPicture && window.readPicture(${JSON.stringify(picture)}, ${JSON.stringify(languages)}); true;` : null
);

/** What the page says, checked like anything that comes from outside. */
export function readerAnswer(raw: unknown): ReaderAnswer | null {
  if (typeof raw !== 'string' || raw.length > 40_000) return null;
  let said: unknown;
  try { said = JSON.parse(raw); } catch { return null; }
  if (typeof said !== 'object' || said === null) return null;
  const { t, share, lines } = said as { t?: unknown; share?: unknown; lines?: unknown };
  if (t === 'ready' || t === 'problem') return { t };
  if (t === 'progress') return typeof share === 'number' && share >= 0 && share <= 1 ? { t, share } : null;
  if (t !== 'lines' || !Array.isArray(lines)) return null;
  return { t, lines: lines.filter((line): line is string => typeof line === 'string').slice(0, SHOT_LINES_MAX).map((line) => line.slice(0, SONG_TEXT_MAX)) };
}
