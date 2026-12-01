// Card SEC8-7 (review 8 R8-8, the third way around the overlay guard): in the film tab's room layer (`isShell`) the film
// page can't touch our page, but it can put something of its own over it from the browser's top layer (a `<dialog>`,
// a popover) that lets clicks through: the person sees the page's decoy and clicks our Join voice, camera, mic or
// play / pause underneath. Only this page can tell, with IntersectionObserver v2 (`trackVisibility`): Chrome says
// whether the button is really seen (not covered, not faded, not transformed by anything above it, frames included).
// A click on one of these buttons while it is not seen does nothing and says why.

/** The buttons a hidden click must not press. */
const SENSITIVE = '#voice-join, #voice-cam, #voice-mic, #fs-play, #dock-play';

/**
 * The film page has a popover or dialog open (the extension's content script says so): Chrome draws it above our layer
 * and IntersectionObserver v2 doesn't count the top layer, so while it is open the buttons count as covered.
 */
let pageTopLayer = false;
export function setPageTopLayer(on: boolean): void {
  pageTopLayer = on;
  // The site's own mark (harnesses read it).
  document.documentElement.toggleAttribute('data-swm-page-top', on);
}

/** Something of this page's own is drawn over part of `button` (checked only when a click is refused, so rarely). */
function ownCover(button: HTMLElement): boolean {
  const r = button.getBoundingClientRect();
  for (const node of document.querySelectorAll<HTMLElement>('body *')) {
    if (node.contains(button) || button.contains(node)) continue;
    const style = getComputedStyle(node);
    if ((style.position !== 'fixed' && style.position !== 'absolute') || style.visibility !== 'visible' || style.opacity === '0') continue;
    const o = node.getBoundingClientRect();
    if (o.width && o.height && o.left < r.right && o.right > r.left && o.top < r.bottom && o.bottom > r.top) return true;
  }
  return false;
}

export function guardHiddenClicks(note: (button: HTMLElement) => void): void {
  const seen = new WeakMap<Element, boolean>();
  let observer: IntersectionObserver;
  try {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) seen.set(entry.target, (entry as IntersectionObserverEntry & { isVisible?: boolean }).isVisible !== false);
      },
      { trackVisibility: true, delay: 100 } as IntersectionObserverInit,
    );
  } catch {
    // No IntersectionObserver v2 (not Chromium): nothing to tell with.
    return;
  }
  const watch = () => {
    for (const button of document.querySelectorAll(SENSITIVE)) observer.observe(button);
  };
  watch();
  // Buttons that appear later (the dock, the call card) are watched from the first pointer move over the page on.
  addEventListener('pointerover', watch, { capture: true, passive: true });
  addEventListener(
    'click',
    (event) => {
      const button = (event.target as Element | null)?.closest?.<HTMLElement>(SENSITIVE);
      if (!button) return;
      // Not seen because of something of our own over it (a note bubble, a flying reaction): that's not the film page.
      if (!pageTopLayer && (seen.get(button) !== false || ownCover(button))) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      note(button);
    },
    true,
  );
}
