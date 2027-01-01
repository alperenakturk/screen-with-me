/**
 * Card VIDEO-WHY (lazy: only once a video fails): why the room's video does not play here and what one can do, in the
 * video's place. The player behind it is hidden meanwhile (video-fault.css), so nothing of ours lies over a player.
 */
import type { Media } from '@swm/shared/protocol';
import type { Fault, LinkAnswer } from '@swm/shared/video-fault';
import { el } from '../dom.ts';
import { lang } from '../i18n.ts';
import { mediaUrl } from '../media-info.ts';
import { askLink } from './link-ask.ts';
import { siteOf } from './site-name.ts';
import './video-fault.css';

const TEXT = {
  en: {
    refused: "{site} doesn't let this video play here.",
    gone: 'This video is private or no longer there.',
    stuck: "The video won't start.",
    file: "This file can't be played: the link may be broken, or this browser can't play its format.",
    here: "This video can't be played here.",
    again: 'Try again',
    next: 'Next video',
    open: 'Open on {site}',
  },
  tr: {
    refused: '{site} bu videonun burada oynamasına izin vermiyor.',
    gone: 'Bu video gizli ya da kaldırılmış.',
    stuck: 'Video başlamıyor.',
    file: 'Bu dosya oynatılamıyor: link bozuk olabilir ya da bu tarayıcı biçimini açamıyor.',
    here: 'Bu video burada oynatılamıyor.',
    again: 'Yeniden dene',
    next: 'Sıradaki video',
    open: '{site} sitesinde aç',
  },
};

/** What can be done: `next` is null when nothing waits in the queue or only the host may skip. */
export interface FaultActs {
  again: () => void;
  next: (() => void) | null;
}

/** The last video YouTube refused: it answers "not on other sites" for one that does not exist, too, so our server asks. */
let refused: { media: string; answer?: LinkAnswer } | null = null;

export function draw(box: HTMLElement, fault: Fault, media: Media, acts: FaultActs): void {
  let why = fault;
  if (why === 'refused') {
    const id = JSON.stringify(media);
    if (refused?.media !== id) {
      const asked: NonNullable<typeof refused> = (refused = { media: id });
      void askLink(media).then((answer) => {
        asked.answer = answer;
        // Still the same notice: with the better reason.
        if (answer === 'gone' && !box.hidden && box.dataset.fault?.includes(id)) draw(box, fault, media, acts);
      });
    } else if (refused.answer === 'gone') why = 'gone';
  }
  const site = siteOf(media);
  const tx = (key: keyof typeof TEXT.en) => TEXT[lang() === 'tr' ? 'tr' : 'en'][key].replace('{site}', site ?? '');
  // The same again (the queue changed somewhere else): a button that has the focus keeps it.
  const what = `${lang()} ${why} ${JSON.stringify(media)} ${acts.next !== null}`;
  if (box.dataset.fault === what && box.querySelector('.fault-acts')) return;
  box.dataset.fault = what;
  const button = (key: 'again' | 'next', press: () => void, primary: boolean) => {
    const b = el('button', { type: 'button', class: primary ? 'btn primary' : 'btn', 'data-fault': key }, tx(key));
    b.addEventListener('click', press);
    return b;
  };
  const mayAgain = why !== 'refused' && why !== 'gone';
  const url = why === 'gone' || !site ? null : mediaUrl(media);
  const buttons = [
    ...(mayAgain ? [button('again', acts.again, true)] : []),
    ...(acts.next ? [button('next', acts.next, !mayAgain)] : []),
    ...(url ? [el('a', { class: 'btn', href: url, target: '_blank', rel: 'noopener noreferrer', 'data-fault': 'open' }, tx('open'))] : []),
  ];
  box.replaceChildren(el('span', {}, tx(why)), ...(buttons.length ? [el('span', { class: 'fault-acts' }, ...buttons)] : []));
}
