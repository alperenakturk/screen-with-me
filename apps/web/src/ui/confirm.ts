import { el } from '../dom.ts';
import { t } from '../i18n.ts';
import { loadChunk } from './lazy.ts';
import { isPhoneLayout } from '../device.ts';

export interface ConfirmOptions {
  icon?: string;
  title: string;
  text: string;
  yes: string;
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
 * A small centred dialog in the site's style (card UX7: it replaces every native `confirm()`, `alert()` and
 * `prompt()`, whose "<address> says:" box looked foreign). Esc, a click outside, "Cancel" and (on a phone) the back
 * button count as no; Enter
 * outside a button or field counts as yes. Tab stays inside it (ui/dialog-focus.ts, every `.dialog-backdrop`).
 */
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    const yes = el('button', { type: 'button', class: options.destructive ? 'btn primary danger' : 'btn primary', 'data-confirm': 'yes' }, options.yes);
    const no = options.no === false ? null : el('button', { type: 'button', class: 'btn', 'data-confirm': 'no' }, options.no ?? t('cancel'));
    const dialog = el(
      'div',
      { class: 'confirm-dialog card', role: options.no === false ? 'alertdialog' : 'dialog', 'aria-modal': 'true', 'aria-label': options.title },
      options.icon ? el('div', { class: 'confirm-icon', 'aria-hidden': 'true' }, options.icon) : '',
      el('h3', {}, options.title),
      options.text ? el('p', { class: 'muted' }, options.text) : '',
      options.extra ?? '',
      el('div', { class: 'confirm-actions' }, ...(no ? [no] : []), yes),
    );
    const backdrop = el('div', { class: 'dialog-backdrop confirm-backdrop' }, dialog);
    // Card UI6c: on a phone the back button (Android's, a swipe back) answers no, as Esc does, instead of leaving the
    // page. The dialog takes a history entry of its own (marked with its id, so a dialog over a dialog or a phone sheet
    // keeps its own); answering with a button gives the entry back before the promise resolves, so code that navigates
    // after a yes never races the history step.
    const entry = isPhoneLayout() ? `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}` : null;
    let ended = false;
    const finish = (value: boolean, fromBack = false) => {
      if (ended) return;
      ended = true;
      backdrop.remove();
      document.removeEventListener('keydown', onKey, true);
      removeEventListener('popstate', onPop);
      if (entry && !fromBack && history.state?.swmConfirm === entry) {
        const done = () => {
          clearTimeout(timer);
          removeEventListener('popstate', done);
          resolve(value);
        };
        const timer = setTimeout(done, 400);
        addEventListener('popstate', done);
        history.back();
      } else resolve(value);
    };
    const onPop = () => {
      if (history.state?.swmConfirm !== entry) finish(false, true);
    };
    if (entry) {
      history.pushState({ ...(history.state ?? {}), swmConfirm: entry }, '');
      addEventListener('popstate', onPop);
    }
    const onKey = (event: KeyboardEvent) => {
      // Only the topmost dialog answers (a confirm opened over another dialog).
      const all = document.querySelectorAll('.dialog-backdrop:not([hidden])');
      if (all[all.length - 1] !== backdrop) return;
      if (options.danger && event.repeat && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        finish(false);
      } else if (event.key === 'Enter') {
        const target = event.target as HTMLElement | null;
        // A focused button answers by itself (Enter clicks it); a text field keeps its Enter.
        if (target && backdrop.contains(target) && target.matches('button, a, input, textarea, select')) return;
        event.preventDefault();
        event.stopPropagation();
        if (options.danger) return;
        finish(true);
      }
    };
    yes.addEventListener('click', () => finish(true));
    no?.addEventListener('click', () => finish(false));
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) finish(false);
    });
    document.addEventListener('keydown', onKey, true);
    document.body.append(backdrop);
    (options.focus ?? (options.danger && no ? no : yes)).focus();
  });
}

// Card UX7: the rarer dialogs live in a lazy chunk (ui/confirm-more.ts); these load it when one is needed.
const more = () => loadChunk(() => import('./confirm-more.ts'));
/** A notice with one OK button, in place of the browser's `alert()`. */
export const noticeDialog = (title: string): Promise<void> => more().then((m) => m?.noticeDialog(title));
/** A text to copy by hand (clipboard refused), in place of `prompt(label, text)`. */
export const copyTextDialog = (title: string, text: string): Promise<void> => more().then((m) => m?.copyTextDialog(title, text));
/** "Remove Alex from the room?" naming the person and what happens; no if the chunk can't load. */
export const kickDialog = (name: string): Promise<boolean> => more().then((m) => !!m && m.kickDialog(name));
