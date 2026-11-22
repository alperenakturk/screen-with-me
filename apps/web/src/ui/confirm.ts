import { el } from '../dom.ts';
import { t } from '../i18n.ts';

export interface ConfirmOptions {
  icon?: string;
  title: string;
  text: string;
  yes: string;
  /** No "Cancel" button: a notice with one OK button (the browser's `alert()` in our own style, card UX7). */
  no?: string | false;
  /** Extra content under the text (e.g. the extension page link). */
  extra?: Node;
  /** The element focused when the dialog opens (default: the yes button). */
  focus?: HTMLElement;
}

/**
 * A small centred dialog in the site's style (card UX7: it replaces every native `confirm()`, `alert()` and
 * `prompt()`, whose "<address> says:" box looked foreign). Esc, a click outside and "Cancel" count as no; Enter
 * outside a button or field counts as yes. Tab stays inside it (ui/dialog-focus.ts, every `.dialog-backdrop`).
 */
export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    const yes = el('button', { type: 'button', class: 'btn primary', 'data-confirm': 'yes' }, options.yes);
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
    const finish = (value: boolean) => {
      backdrop.remove();
      document.removeEventListener('keydown', onKey, true);
      resolve(value);
    };
    const onKey = (event: KeyboardEvent) => {
      // Only the topmost dialog answers (a confirm opened over another dialog).
      const all = document.querySelectorAll('.dialog-backdrop:not([hidden])');
      if (all[all.length - 1] !== backdrop) return;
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
    (options.focus ?? yes).focus();
  });
}

/** A notice with one OK button, in place of the browser's `alert()`. */
export function noticeDialog(title: string, text = '', icon = '⚠️'): Promise<void> {
  return confirmDialog({ icon, title, text, yes: t('ok'), no: false }).then(() => undefined);
}

/**
 * Shows a text to copy by hand (when the clipboard is refused), in place of `prompt(label, text)`: a read-only field
 * with the text selected, and a Copy button that tries the clipboard once more.
 */
export function copyTextDialog(title: string, text: string): Promise<void> {
  const field = el('input', { type: 'text', class: 'confirm-copy', readonly: '', value: text, 'aria-label': title }) as HTMLInputElement;
  field.value = text;
  field.addEventListener('focus', () => field.select());
  const done = confirmDialog({ icon: '🔗', title, text: t('copyByHand'), yes: t('ok'), no: false, extra: field, focus: field });
  field.select();
  return done.then(() => undefined);
}

/** Card UX7: "Remove Alex from the room?" in our own dialog, naming the person and what happens. */
export function kickDialog(name: string): Promise<boolean> {
  return confirmDialog({ icon: '🚪', title: t('kickTitle', { name }), text: t('kickText', { name }), yes: t('kickYes') });
}
