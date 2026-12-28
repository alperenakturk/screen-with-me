import { linkParts } from '@swm/shared/links';
import { el } from '../dom.ts';
import { t } from '../i18n.ts';
import { confirmDialog } from './confirm.ts';

/**
 * Links in chat (owner's feedback, 0.9.88): web addresses in a message become clickable (`linkParts` finds them). A click
 * first asks "you are leaving this page", then opens the address in a new tab; the room tab stays open. Text is never
 * written as HTML.
 */
export function linkify(text: string, open: (url: string) => void): Array<string | HTMLElement> {
  return linkParts(text).map(({ text: raw, href }) => {
    if (href === undefined) return raw;
    const link = el('a', { href, class: 'chat-link', rel: 'noopener noreferrer nofollow', target: '_blank' }, raw);
    link.addEventListener('click', (event) => {
      event.preventDefault();
      open(href);
    });
    return link;
  });
}

/** "You are leaving this page" → opens in a new tab. `beforeOpen` lets the film-page overlay tell the extension. */
export async function openExternalLink(url: string, beforeOpen?: () => void): Promise<void> {
  let host = url;
  try {
    host = new URL(url).host;
  } catch {
    // Keep the whole address.
  }
  const ok = await confirmDialog({
    icon: '🔗',
    title: t('link.leaveTitle'),
    text: t('link.leaveText', { host }),
    yes: t('link.open'),
    extra: el('p', { class: 'link-url small' }, url),
  });
  if (!ok) return;
  beforeOpen?.();
  window.open(url, '_blank', 'noopener,noreferrer');
}
