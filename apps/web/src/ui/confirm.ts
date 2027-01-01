import { loadChunk, whenIdle } from './lazy.ts';

export interface ConfirmOptions {
  icon?: string;
  title: string;
  text: string;
  /** A node of mine when the words change while the dialog is open. */
  yes: string | Node;
  /** No "Cancel" button: a notice with one OK button (the browser's `alert()` in our own style, card UX7). */
  no?: string | false;
  /** Extra content under the text (e.g. the extension page link). */
  extra?: Node;
  /** The element focused when the dialog opens (default: the yes button; Cancel for `danger`). */
  focus?: HTMLElement;
  /**
   * Card GC2a: yes loses something (leaving or closing a game in progress). The dialog opens on Cancel, Enter outside a
   * button doesn't answer, and a held key (auto-repeat) presses nothing, so keys mashed in a game never confirm it.
   */
  danger?: boolean;
  /**
   * QA26: yes removes or ends something for good (kick, delete for everyone, close a table, stop saving, reset): the
   * button wears the theme's `--danger` colour, not the accent. Questions that lose nothing keep the accent.
   */
  destructive?: boolean;
}

/**
 * A small centred dialog in the site's style (card UX7: it replaces every native `confirm()`, `alert()` and `prompt()`).
 * Card JS1: drawn by the lazy ui/confirm-dialog.ts, loaded on the first question; no (false) if it can't load.
 */
const dialog = () => loadChunk(() => import('./confirm-dialog.ts'));
export const confirmDialog = (options: ConfirmOptions): Promise<boolean> => dialog().then((m) => !!m && m.confirmDialog(options));
// Fetched once the page is idle, so the first question opens at once (no gap for a second click before it covers the page).
whenIdle(() => void dialog());

// Card UX7: the rarer dialogs live in a lazy chunk (ui/confirm-more.ts); these load it when one is needed.
const more = () => loadChunk(() => import('./confirm-more.ts'));
/** A notice with one OK button, in place of the browser's `alert()`. */
export const noticeDialog = (title: string): Promise<void> => more().then((m) => m?.noticeDialog(title));
/** A text to copy by hand (clipboard refused), in place of `prompt(label, text)`. */
export const copyTextDialog = (title: string, text: string): Promise<void> => more().then((m) => m?.copyTextDialog(title, text));
/** "Remove Alex from the room?" naming the person and what happens; no if the chunk can't load. */
export const kickDialog = (name: string): Promise<boolean> => more().then((m) => !!m && m.kickDialog(name));
