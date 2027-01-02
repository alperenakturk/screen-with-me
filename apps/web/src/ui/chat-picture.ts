// A picture for the room's chat, before it is sent, and the full-size view of one that arrived. A lazy chunk: most
// evenings open neither.
import { fileToChatImage } from '@swm/shared/sticker-file';
import { el } from '../dom.ts';
import { t, type I18nKey } from '../i18n.ts';
import '../i18n-more.ts';
import { confirmDialog, noticeDialog } from './confirm.ts';

/** Makes the file small and shows it with its caption. The picture's data after "Send", else null. */
export async function askPicture(file: File, caption: string | null): Promise<string | null> {
  let data: string;
  try {
    data = await fileToChatImage(file);
  } catch (error) {
    const code = error instanceof Error && ['type', 'too_big'].includes(error.message) ? error.message : 'broken';
    void noticeDialog(t(`chatImageError.${code}` as I18nKey));
    return null;
  }
  const extra = el(
    'div',
    { class: 'chat-image-confirm' },
    el('img', { class: 'chat-image-preview', src: data, alt: '' }),
    caption ? el('p', { class: 'small' }, caption) : '',
  );
  const ok = await confirmDialog({ icon: '🖼️', title: t('chatImage.title'), text: t('chatImage.note'), yes: t('chatImage.send'), extra });
  return ok ? data : null;
}

/** Full-size view; a click anywhere or Esc closes it. */
export function openViewer(data: string): void {
  const backdrop = el('div', { class: 'dialog-backdrop image-viewer', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('chatImage.alt') }, el('img', { src: data, alt: '' }));
  const close = () => {
    backdrop.remove();
    document.removeEventListener('keydown', onKey, true);
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    close();
  };
  backdrop.addEventListener('click', close);
  document.addEventListener('keydown', onKey, true);
  document.body.append(backdrop);
}
