/**
 * Card VIDEO-WHY (lazy: with the first pasted link): a YouTube or Vimeo link is asked about before it goes to
 * everybody. When the service says it is gone, or plays only there, a card under the link box says so; the link stays
 * in the box, and "Add anyway" is there because the service may be wrong.
 */
import type { Media } from '@swm/shared/protocol';
import type { LinkAnswer } from '@swm/shared/video-fault';
import { el } from '../dom.ts';
import { lang } from '../i18n.ts';
import { mediaUrl } from '../media-info.ts';
import { siteOf } from './site-name.ts';
import { underAddBox } from './music-link.ts';

const TEXT = {
  en: {
    gone: '{site} does not have this video, or no longer. Is the link complete?',
    locked: 'This one may only play on {site} itself: it is private, or its owner wants it so.',
    open: 'Open on {site}',
    anyway: 'Add anyway',
    close: 'Close',
  },
  tr: {
    gone: '{site}’da böyle bir video yok ya da kaldırılmış. Link eksik olmasın?',
    locked: 'Bu video belki sadece {site} sitesinde açılır: gizli ya da sahibi böyle istemiş.',
    open: '{site} sitesinde aç',
    anyway: 'Yine de ekle',
    close: 'Kapat',
  },
};

/** Nobody waits longer for an answer: the video is added without one. */
const WAIT_MS = 2500;

export async function askLink(media: Media): Promise<LinkAnswer> {
  if (media.kind !== 'youtube' && media.kind !== 'vimeo') return 'unknown';
  const query = new URLSearchParams({ kind: media.kind, id: media.id, ...(media.kind === 'vimeo' && media.hash ? { hash: media.hash } : {}) });
  try {
    const response = await fetch(`/api/link?${query}`, { signal: AbortSignal.timeout(WAIT_MS) });
    return response.ok ? ((await response.json()) as { answer: LinkAnswer }).answer : 'unknown';
  } catch {
    return 'unknown';
  }
}

export function showLinkCard(form: HTMLElement, media: Media, answer: 'gone' | 'locked', add: () => void): void {
  const site = siteOf(media)!;
  const tx = (key: keyof typeof TEXT.en) => TEXT[lang() === 'tr' ? 'tr' : 'en'][key].replace('{site}', site);
  const close = el('button', { type: 'button', class: 'icon-btn music-card-close', 'aria-label': tx('close'), title: tx('close') }, '✕');
  const anyway = el('button', { type: 'button', class: 'btn', 'data-link': 'anyway' }, tx('anyway'));
  const card = el(
    'div',
    { class: 'music-card', role: 'status', 'data-answer': answer },
    close,
    el('p', { class: 'music-card-text' }, tx(answer)),
    el('div', { class: 'music-card-actions' }, anyway, ...(answer === 'locked' ? [el('a', { class: 'btn', href: mediaUrl(media)!, target: '_blank', rel: 'noopener noreferrer' }, tx('open'))] : [])),
  );
  close.addEventListener('click', () => card.remove());
  anyway.addEventListener('click', () => {
    card.remove();
    add();
  });
  underAddBox(card, form);
}
