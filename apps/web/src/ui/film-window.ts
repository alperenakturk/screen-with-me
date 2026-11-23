// Card HW1: the film window's name and shape, outside the lazy hand-sync chunk. "🪟 Watch in a window" must open the
// window inside its own click (pop-up rules); when the click comes before the chunk has loaded (a slow network), the
// room opens the blank window here, in the click, and the chunk sends it to the film once it arrives.
import { isPhone } from '../device.ts';

/** The film window's name: a second "Open the film" reuses it instead of opening another. */
const FILM_WINDOW = 'seatlit-film';

/** A short name part per film page (a window name: letters and digits only). */
function nameOf(url: string): string {
  let h = 0;
  for (let i = 0; i < url.length; i++) h = (h * 31 + url.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

/**
 * Opens (or finds) the blank film window for `url`: on a computer a real window, two thirds of the screen wide on its
 * left (the room stays visible on the right); on a phone a tab. Returns null when the browser blocked it.
 */
export function openBlankFilmWindow(url: string): Window | null {
  const s = screen as Screen & { availLeft?: number; availTop?: number };
  const features = isPhone()
    ? ''
    : `popup,width=${Math.round(s.availWidth * (2 / 3))},height=${s.availHeight},left=${s.availLeft ?? 0},top=${s.availTop ?? 0}`;
  try {
    return window.open('', `${FILM_WINDOW}-${nameOf(url)}`, features);
  } catch {
    return null;
  }
}
