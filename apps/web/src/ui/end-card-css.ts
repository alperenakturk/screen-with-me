// Card EC1: the "Video ended" dialog and its styles, loaded before it first opens (the room page's JS and CSS budget).
import './end-card.css';
import { el } from '../dom.ts';
import { lang, t } from '../i18n.ts';
// JS1: the English texts of this lazy chunk (i18n-more.ts).
import '../i18n-more.ts';

/** Card QA6 (1): this chunk's own texts (the room page's JS budget), EN and TR alike (`check-game-text.mjs`). */
const TEXT = {
  en: { queueEmpty: 'Nothing else in the queue.', watchAgain: '↻ Watch again' },
  tr: { queueEmpty: 'Sırada başka video yok.', watchAgain: '↻ Baştan izle' },
};
const tx = (key: keyof (typeof TEXT)['en']) => TEXT[lang() === 'tr' ? 'tr' : 'en'][key];

const AUTO_CLOSE_MS = 60_000;

/** Opens the dialog; returns its close function. `gone` runs once it is closed. */
export function openDialog(title: string, url: string | null, startNext: () => void, gone: () => void, last = false): () => void {
  // Card QA6 (1): `last` = nothing else is queued: the ended video's title, "Nothing else in the queue", "↻ Watch again".
  const next = el('button', { type: 'button', class: 'btn primary end-next' }, last ? tx('watchAgain') : t('startNext'));
  const close = el('button', { type: 'button', class: 'btn end-close' }, t('close'));
  const heading = el('p', { class: 'end-kicker muted small', id: 'end-dialog-title' }, t('videoEnded'));
  // Card QA27b: the title is the next video's, so it says so ("Up next: …").
  const name = last ? el('span', { class: 'end-title' }, title) : el('span', { class: 'end-title' }, el('span', { class: 'end-upnext' }, t('endUpNext')), ' ', title);
  const link = url ? el('a', { class: 'end-link', href: url, target: '_blank', rel: 'noopener noreferrer', title: t('endOpenLink'), 'aria-label': t('endOpenLink') }, '↗') : null;
  const dialog = el(
    'div',
    { class: 'end-dialog card', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'end-dialog-title' },
    heading,
    el('p', { class: 'end-title-row' }, name, ...(link ? [link] : [])),
    ...(last ? [el('p', { class: 'end-empty muted small' }, tx('queueEmpty'))] : []),
    el('div', { class: 'end-buttons' }, close, next),
  );
  const backdrop = el('div', { class: 'dialog-backdrop end-backdrop' }, dialog);
  const timer = setTimeout(() => done(), AUTO_CLOSE_MS);
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') done();
  };
  function done(): void {
    clearTimeout(timer);
    document.removeEventListener('keydown', onKey);
    backdrop.remove();
    gone();
  }
  close.addEventListener('click', done);
  next.addEventListener('click', () => {
    done();
    startNext();
  });
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) done();
  });
  document.addEventListener('keydown', onKey);
  document.body.append(backdrop);
  next.focus();
  return done;
}
