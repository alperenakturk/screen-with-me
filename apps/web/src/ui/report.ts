// SAFE1 (owner, 13 Nov 2026): "🚩 Report" from the person menu. A lazy chunk that reuses the feedback dialog's look
// (`feedback.css`). It posts to `/api/feedback` with `kind: 'report'` (Worker: a GitHub issue in the private repository,
// labelled `report`; the same Origin check, body cap and limits as feedback). It sends the room id, the person's shown
// name, the last chat lines they sent, a reason and an optional note: what the room already saw, never an id or IP.
// The person sees exactly what is sent before sending. BLOCK2: the phone app's reasons (`shared/report.ts`), the block in
// the same step, our e-mail address whenever it can't be sent here, and the way out at the end.
import { REPORT_LINES, type FeedbackAnswer } from '@swm/shared/feedback';
import { DANGER, noteMax, REASONS, reportOf, type Reason } from '@swm/shared/report';
import { el } from '../dom.ts';
import { lang } from '../i18n.ts';
import { isShell } from '../storage.ts';
import './feedback.css';

const TEXT = {
  en: {
    title: 'Report {name}',
    close: 'Close',
    why: 'What is wrong?',
    abuse: 'Insults, harassment or hate',
    sexual: 'Sexual content',
    child: 'A child may be at risk',
    danger: 'Someone is in danger',
    spam: 'Spam or flooding',
    other: 'Something else',
    now: 'In danger right now?',
    nowBody: 'Call the emergency number where you are. We cannot send help.',
    note: 'Anything to add? (optional)',
    see: 'See what is sent',
    sent: 'The room, their display name and their last {n} chat lines. Never your or their browser ID or internet address.',
    abuseLink: 'How we handle reports (72 hours)',
    block: 'Also block {name}',
    blocked: 'You no longer see what {name} writes or sends in this room, and you do not hear or see each other in voice and on camera. {name} is not told. You can unblock them in the list of people.',
    done: 'Done',
    went: 'Your report was sent',
    cancel: 'Cancel',
    send: 'Send report',
    sending: 'Sending…',
    thanks: 'Thank you. We look at every report within 72 hours.',
    remove: 'Remove {name}',
    leave: 'Leave the room',
    stay: 'Stay here',
    busy: 'You have sent a few already. Try again in an hour, or write to us:',
    off: 'We cannot take reports here right now. Write to us:',
    failed: 'Your report was not sent. Check the connection and try again, or write to us:',
  },
  tr: {
    title: '{name} adlı kişiyi bildir',
    close: 'Kapat',
    why: 'Sorun ne?',
    abuse: 'Hakaret, taciz ya da nefret',
    sexual: 'Cinsel içerik',
    child: 'Bir çocuk tehlikede olabilir',
    danger: 'Birinin canı tehlikede',
    spam: 'Spam ya da mesaj yağmuru',
    other: 'Başka bir şey',
    now: 'Şu an tehlike mi var?',
    nowBody: 'Bulunduğun yerin acil numarasını ara. Biz yardım gönderemeyiz.',
    note: 'Eklemek istediğin bir şey var mı? (isteğe bağlı)',
    see: 'Neler gönderilir',
    sent: 'Oda, ekranda görünen adı ve sohbetteki son {n} satırı. Senin ya da onun tarayıcı kimliği ya da internet adresi asla gönderilmez.',
    abuseLink: 'Bildirimleri nasıl ele alıyoruz (72 saat)',
    block: 'Ayrıca engelle: {name}',
    blocked: '{name} adlı kişinin bu odada yazdıklarını ve yolladıklarını artık görmezsin; seste ve kamerada da birbirinizi duymaz, görmezsiniz. Haberi olmaz. Engeli kişi listesinden kaldırabilirsin.',
    done: 'Tamam',
    went: 'Bildirimin gönderildi',
    cancel: 'Vazgeç',
    send: 'Bildirimi gönder',
    sending: 'Gönderiliyor…',
    thanks: 'Teşekkürler. Her bildirime 72 saat içinde bakıyoruz.',
    remove: 'Odadan çıkar: {name}',
    leave: 'Odadan ayrıl',
    stay: 'Burada kal',
    busy: 'Az önce birkaç tane gönderdin. Bir saat sonra yeniden dene ya da bize yaz:',
    off: 'Şu an buradan bildirim alamıyoruz. Bize yaz:',
    failed: 'Bildirimin gönderilemedi. Bağlantına bakıp yeniden dene ya da bize yaz:',
  },
} as const;

const CONTACT = 'screenwithme.app@gmail.com';
const ICONS: Record<Reason, string> = { abuse: '😠', sexual: '🔞', child: '🧒', danger: '🚨', spam: '📢', other: '💬' };

let openNow: HTMLElement | null = null;

export interface ReportTarget {
  room: string;
  /** Their shown name and at most so many of their last chat lines (oldest first). */
  name: string;
  lines: (most: number) => string[];
  /** Blocks them for me; missing when they already are. */
  block?: () => void;
  /** I am the host and they are here: removes them from the room. */
  remove?: () => void;
  /** The result (`ok`, `busy`, `off`, `failed`), for the Test Lab. */
  done?: (result: string) => void;
}

/** Opens the report dialog (one at a time); focus returns to where it was when it closes. */
export function openReport(target: ReportTarget): void {
  if (openNow) return;
  const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const tx = TEXT[lang() === 'tr' ? 'tr' : 'en'];
  const lines = target.lines(REPORT_LINES);
  const say = (key: 'title' | 'block' | 'blocked' | 'remove') => tx[key].split('{name}').join(target.name);
  let picked: Reason | null = null;
  const chips = REASONS.map((value) => {
    const chip = el('button', { type: 'button', class: 'fb-chip', role: 'radio', 'aria-checked': 'false', 'data-reason': value }, `${ICONS[value]} ${tx[value]}`);
    chip.addEventListener('click', () => {
      picked = value;
      for (const c of chips) c.setAttribute('aria-checked', String(c === chip));
      danger.hidden = !DANGER.includes(value);
      area.maxLength = noteMax(value);
      refresh();
    });
    return chip;
  });
  const danger = el('p', { class: 'fb-danger', role: 'status', hidden: 'hidden' }, el('b', {}, tx.now), ` ${tx.nowBody}`);
  const area = el('textarea', { id: 'report-note', maxlength: String(noteMax('other')), rows: '3' });
  const blockToo = el('input', { type: 'checkbox', id: 'report-block', checked: 'checked' });
  const preview = el('pre', { class: 'fb-preview' });
  const details = el('details', { class: 'fb-details' }, el('summary', {}, tx.see), el('p', { class: 'muted small' }, tx.sent.replace('{n}', String(lines.length))), preview);
  const note = el('p', { class: 'fb-note', role: 'alert', hidden: 'hidden' });
  const cancel = el('button', { type: 'button', class: 'btn' }, tx.cancel);
  const send = el('button', { type: 'submit', class: 'btn primary', id: 'report-send' }, tx.send);
  const closeX = el('button', { type: 'button', class: 'icon-btn', title: tx.close, 'aria-label': tx.close }, '✕');
  const links = el(
    'p',
    { class: 'fb-privacy muted small' },
    el('a', { href: `/terms.html?lang=${lang()}#abuse`, target: '_blank', rel: 'noopener' }, tx.abuseLink),
  );
  const form = el(
    'form',
    { class: 'fb-form' },
    // On a small phone this part scrolls; what went wrong and the buttons always stay in view.
    el(
      'div',
      { class: 'fb-scroll' },
      el('p', { class: 'fb-label' }, tx.why),
      el('div', { class: 'fb-chips', role: 'radiogroup', 'aria-label': tx.why }, ...chips),
      danger,
      el('label', { for: 'report-note', class: 'fb-label' }, tx.note),
      area,
      target.block ? el('label', { class: 'fb-attach' }, blockToo, ` ${say('block')}`) : '',
      details,
      links,
    ),
    note,
    el('div', { class: 'fb-buttons' }, cancel, send),
  );
  const title = say('title');
  const dialog = el('div', { class: 'feedback-dialog report-dialog card', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, el('div', { class: 'invite-head' }, el('h3', {}, title), closeX), form);
  const backdrop = el('div', { class: 'dialog-backdrop feedback-backdrop' }, dialog);

  let busy = false;
  const body = () => reportOf({ reason: picked ?? 'other', room: target.room, name: target.name, lines, note: area.value });
  function refresh(): void {
    const b = body();
    preview.textContent = [`room: ${b.room}`, `name: ${b.name}`, ...b.lines.map((l) => `> ${l}`), ...(b.note ? [`note: ${b.note}`] : [])].join('\n');
    send.disabled = busy || !picked || note.dataset.state === 'off';
  }
  function showNote(state: 'busy' | 'off' | 'failed' | null): void {
    note.dataset.state = state ?? '';
    note.hidden = !state;
    if (!state) return note.replaceChildren();
    note.replaceChildren(`${tx[state]} `, el('a', { class: 'fb-contact', href: `mailto:${CONTACT}?subject=${encodeURIComponent(`Report, room ${target.room}`)}` }, CONTACT));
  }
  const finish = () => {
    backdrop.remove();
    document.removeEventListener('keydown', onKey, true);
    openNow = null;
    if (opener?.isConnected) opener.focus();
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.stopImmediatePropagation();
      finish();
      return;
    }
    if (event.key !== 'Tab') return;
    const items = [...dialog.querySelectorAll<HTMLElement>('button:not([disabled]), textarea, summary, a[href]')].filter((n) => n.offsetParent !== null);
    if (!items.length) return;
    const first = items[0]!;
    const last = items[items.length - 1]!;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };
  area.addEventListener('input', refresh);
  closeX.addEventListener('click', finish);
  cancel.addEventListener('click', finish);
  backdrop.addEventListener('click', (event) => {
    if (event.target === backdrop) finish();
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (send.disabled || !picked) return;
    busy = true;
    showNote(null);
    send.textContent = tx.sending;
    area.readOnly = true;
    refresh();
    fetch('/api/feedback', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body()) })
      .then(async (res) => ((await res.json().catch(() => ({ error: 'failed' }))) as FeedbackAnswer))
      .catch((): FeedbackAnswer => ({ error: 'failed' }))
      .then((answer) => {
        busy = false;
        send.textContent = tx.send;
        area.readOnly = false;
        const result = 'ok' in answer ? 'ok' : answer.error === 'busy' || answer.error === 'off' ? answer.error : 'failed';
        target.done?.(result);
        if (result === 'ok') {
          const blocked = !!target.block && blockToo.checked;
          if (blocked) target.block!();
          const done = el('button', { type: 'button', class: 'btn primary' }, target.remove || isShell ? tx.done : tx.stay);
          done.addEventListener('click', finish);
          // The way out: for that person if I am the host, else for me (not from the film page, whose tab this is).
          const out = el('button', { type: 'button', class: 'btn', id: 'report-out' }, target.remove ? say('remove') : tx.leave);
          out.addEventListener('click', () => (target.remove ? (target.remove(), finish()) : location.assign('/')));
          form.replaceWith(el('div', { class: 'fb-sent' }, el('h4', {}, tx.went), el('p', {}, tx.thanks), blocked ? el('p', { class: 'muted' }, say('blocked')) : '', el('div', { class: 'fb-buttons' }, target.remove || !isShell ? out : '', done)));
          done.focus();
          return;
        }
        showNote(result as 'busy' | 'off' | 'failed');
        refresh();
      });
  });

  document.addEventListener('keydown', onKey, true);
  // First look: a note left over from "Block for me" must not sit over the dialog.
  for (const note of document.querySelectorAll('.hint-bubble')) note.remove();
  document.body.append(backdrop);
  openNow = backdrop;
  refresh();
  chips[0]!.focus();
}
