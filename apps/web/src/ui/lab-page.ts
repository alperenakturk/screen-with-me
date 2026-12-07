/**
 * Room lab commands that only read the page, kept out of the room's chunk (its JS budget), registered by the lab
 * (ui/test-lab.ts) under the room's hook names.
 *
 * - `film.noext` (card NX5, moved here unchanged): the film page card without the extension.
 * - `app.staleChunk` (moved here unchanged): the "a new version" note after a missing chunk.
 * - `start.quiet` (card QUIET-START): whether my screen is "quiet" now (full screen with a game, a stream or my cameras
 *   in my frame), the item waiting for me to leave full screen, what my frame shows and whether a countdown shows.
 */
import { canInstallExtension } from '../device.ts';

const $ = (id: string) => document.getElementById(id);

export function filmNoext(): string {
  return JSON.stringify({
    shown: !$('external')!.hidden && !$('external-noext')!.hidden,
    installable: canInstallExtension(),
    text: $('external-noext-text')!.dataset.i18n ?? '',
    button: !$('external-get')!.hidden,
    open: !$('external-open')!.hidden,
    host: $('external-host')!.textContent,
  });
}

export function staleChunk(): string {
  const note = $('update-note');
  if (note) return JSON.stringify({ note: note.textContent, inRoom: true });
  dispatchEvent(new Event('vite:preloadError', { cancelable: true }));
  return 'sent';
}

export function startQuiet(): string {
  const html = document.documentElement;
  const full = !!(document.fullscreenElement || document.querySelector('.fake-fs'));
  const frame = html.dataset.frame ?? null;
  return JSON.stringify({
    full,
    fullElement: document.fullscreenElement?.id ?? null,
    frame,
    // DOCK2: a table with my video docked beside it is not "away" (room.ts's own test also asks that).
    quiet: full && (frame === 'stream' || frame === 'camera' || (frame === 'game' && !document.querySelector('.video-dock'))),
    waiting: html.dataset.quiet ?? null,
    countdown: !!document.querySelector('.player-wrap .countdown'),
    joinIn: $('frame-join')?.hidden === false,
  });
}
