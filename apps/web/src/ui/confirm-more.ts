/**
 * Card UX7: the rarer dialogs built on `confirmDialog`, a lazy chunk (with its own texts) so the room's first load stays
 * in its budget. `ui/confirm.ts` loads it through `noticeDialog`, `copyTextDialog` and `kickDialog`.
 */
import { el } from '../dom.ts';
import { lang } from '../i18n.ts';
import { isPhoneLayout } from '../device.ts';
import { confirmDialog } from './confirm-dialog.ts';

const TEXT = {
  en: {
    ok: 'OK',
    copyByHand: 'Copying didn’t work here. Select the text and copy it yourself (Ctrl+C).',
    kickTitle: 'Remove {name} from the room?',
    kickText: '{name} leaves the room right away and can’t come back in until you lift the ban (People tab → Removed).',
    kickTextPhone: '{name} leaves the room right away and can’t come back in until you lift the ban (tap the faces → People → Removed).',
    kickYes: 'Remove',
  },
  tr: {
    ok: 'Tamam',
    copyByHand: 'Burada kopyalanamadı. Yazıyı seçip kendin kopyala (Ctrl+C).',
    kickTitle: '{name} odadan çıkarılsın mı?',
    kickText: '{name} hemen odadan çıkar ve sen yasağı kaldırana kadar geri giremez (Kişiler sekmesi → Çıkarılanlar).',
    kickTextPhone: '{name} hemen odadan çıkar ve sen yasağı kaldırana kadar geri giremez (yüzlere dokun → Kişiler → Çıkarılanlar).',
    kickYes: 'Çıkar',
  },
};
type Key = keyof (typeof TEXT)['en'];
const tx = (key: Key, name = '') => TEXT[lang() === 'tr' ? 'tr' : 'en'][key].replace(/\{name\}/g, name);

/** A notice with one OK button, in place of the browser's `alert()`. */
export function noticeDialog(title: string): Promise<void> {
  return confirmDialog({ icon: '⚠️', title, text: '', yes: tx('ok'), no: false }).then(() => undefined);
}

/** A text to copy by hand (the clipboard was refused), in place of `prompt(label, text)`: a selected read-only field. */
export function copyTextDialog(title: string, text: string): Promise<void> {
  const field = el('input', { type: 'text', class: 'confirm-copy', readonly: '', 'aria-label': title }) as HTMLInputElement;
  field.value = text;
  field.addEventListener('focus', () => field.select());
  const done = confirmDialog({ icon: '🔗', title, text: tx('copyByHand'), yes: tx('ok'), no: false, extra: field, focus: field });
  field.select();
  return done.then(() => undefined);
}

/** "Remove Alex from the room?" in our own dialog, naming the person and what happens. */
export function kickDialog(name: string): Promise<boolean> {
  // QA26 (27 Nov sweep): a phone has no People tab; its People sheet opens from the faces under the video.
  return confirmDialog({ icon: '🚪', title: tx('kickTitle', name), text: tx(isPhoneLayout() ? 'kickTextPhone' : 'kickText', name), yes: tx('kickYes'), danger: true, destructive: true });
}
