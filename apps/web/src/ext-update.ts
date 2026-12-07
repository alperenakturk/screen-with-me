// The installed extension's state as the bridge marked it on <html> (EXT9-1 / EXT9-1b). The version check that sets
// those marks and shows the update dot is the lazy ext-update-check.ts (card JS1), started by app.ts.

/**
 * Card EXT9-1: the installed extension is older than the site's (known once the check below has run). The film card
 * says so before "Go to the film": older extensions lose the room when a film site sends them on to a new address.
 * `<html data-swm-ext-old>` marks it, so the room hears it without importing this module's timing.
 */
/** Card EXT9-1b: the installed extension's contract number (`EXT_COMPAT`; extensions before it say none = 0). */
export function extensionCompat(): number {
  return Number(document.documentElement.dataset.swmCompat ?? 0) || 0;
}

export function extensionIsOld(): boolean {
  return document.documentElement.dataset.swmExtOld === '1';
}
