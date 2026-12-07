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

/**
 * ROOM-POLISH: what the copy / look leftovers show now, as JSON: my open table's "· started by …" (mine says "you"),
 * the "Join in?" card's words and button (alone: "still playing … Watch it again?"), the Sources picker's search mark
 * (🔍 and what it means) and its tiles whose line is hidden, the queue toggle's label and whether it wraps, the docked
 * video's corner box against the rail, and an end card on the player against the rail.
 */
export function polishCopy(): string {
  const text = (sel: string) => document.querySelector<HTMLElement>(sel)?.textContent?.trim() ?? null;
  const box = (e: Element | null | undefined) => {
    const r = e?.getBoundingClientRect();
    return r && r.width > 0 ? { l: Math.round(r.left), r: Math.round(r.right), t: Math.round(r.top), b: Math.round(r.bottom) } : null;
  };
  const rail = box(document.getElementById('fs-dock'));
  const over = (b: ReturnType<typeof box>) => !!b && !!rail && b.l < rail.r && rail.l < b.r && b.t < rail.b && rail.t < b.b;
  const mark = document.querySelector<HTMLElement>('.srcp-check');
  const hiddenLines = [...document.querySelectorAll<HTMLElement>('.sources-tile .srcp-line')].filter((l) => getComputedStyle(l).display === 'none').length;
  const toggle = document.querySelector<HTMLElement>('#opt-autonext')?.closest('label')?.querySelector<HTMLElement>('.set-text b') ?? null;
  const lineH = toggle ? parseFloat(getComputedStyle(toggle).lineHeight) || 20 : 0;
  const endCard = document.querySelector('.player-wrap > .end-card');
  return JSON.stringify({
    tableBy: text('#game-stage:not([hidden]) .game-stage-title-by'),
    joinIn: document.getElementById('frame-join')?.hidden === false ? { text: document.getElementById('frame-join')?.textContent?.replace(text('#frame-join-btn') ?? '', '').trim() ?? null, button: text('#frame-join-btn') } : null,
    sourcesMark: mark ? { glyph: mark.textContent, title: mark.title } : null,
    sourcesHiddenLines: hiddenLines,
    queueToggle: toggle ? { text: toggle.textContent?.trim(), wraps: toggle.getBoundingClientRect().height > lineH * 1.6 } : null,
    endCardOverRail: endCard ? over(box(endCard)) : null,
  });
}
