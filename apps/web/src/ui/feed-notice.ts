import type { FeedInfo } from '@swm/shared/feed';
import type { Member } from '@swm/shared/protocol';
import { el } from '../dom.ts';
import { lang } from '../i18n.ts';
import { avatarNode } from './avatar.ts';
import './feed-notice.css';

/** This chunk's own words (EN + TR; `check-game-text.mjs` checks the keys match). */
const TEXT = {
  en: {
    started: '{name} started a {kind}',
    steered: '{name} steered the {kind}',
    startedMe: 'You started a {kind}',
    steeredMe: 'You steered the {kind}',
    shorts: 'Shorts feed',
    videos: 'video feed',
    line: 'New videos come by themselves as the queue runs low. Pause or stop it in the Queue tab.',
    close: 'Close',
    someone: 'Someone',
  },
  tr: {
    started: '{name} bir {kind} başlattı',
    steered: '{name} akışı yeni bir yöne çevirdi',
    startedMe: 'Bir {kind} başlattın',
    steeredMe: 'Akışı yeni bir yöne çevirdin',
    shorts: 'Shorts akışı',
    videos: 'video akışı',
    line: 'Sıra azaldıkça yeni videolar kendiliğinden gelir. Sıra sekmesinden duraklatıp durdurabilirsin.',
    close: 'Kapat',
    someone: 'Biri',
  },
};
const tx = (key: keyof (typeof TEXT)['en']) => TEXT[lang() === 'tr' ? 'tr' : 'en'][key];

/** How long the notice stays (ms); a pointer over it or the focus in it keeps it. */
const SHOW_MS = 7000;

/**
 * Card ROOM2 (4, owner: "the new-feed notice comes up small at the bottom; it should reach everyone, nicer"): when a
 * feed starts or is steered, everyone in the room (the one who started it too) gets one card with who did it, the
 * feed's name and what it means. Never over the video: on a computer it sits in the empty column left of a Short
 * (top right, over the side panel, in the room view); on a phone above the tab bar. A newer feed replaces it.
 */
export function showFeedNotice(feed: FeedInfo, by: Member | undefined, steered: boolean, mine: boolean): void {
  document.getElementById('feed-notice')?.remove();
  const kind = tx(feed.kind === 'shorts' ? 'shorts' : 'videos');
  const head = tx(mine ? (steered ? 'steeredMe' : 'startedMe') : steered ? 'steered' : 'started')
    .replace('{name}', by?.name ?? tx('someone'))
    .replace('{kind}', kind);
  const close = el('button', { type: 'button', class: 'icon-btn feed-notice-x', title: tx('close'), 'aria-label': tx('close') }, '✕');
  const card = el(
    'div',
    { id: 'feed-notice', class: 'feed-notice card', role: 'status' },
    el('span', { class: 'feed-notice-icon', 'aria-hidden': 'true' }, feed.kind === 'shorts' ? '♾' : '▶'),
    el(
      'div',
      { class: 'feed-notice-text' },
      el('p', { class: 'feed-notice-head' }, by ? avatarNode(by.avatar, 'feed-notice-av') : '', el('span', {}, head)),
      el('p', { class: 'feed-notice-label' }, feed.label),
      el('p', { class: 'feed-notice-line muted small' }, tx('line')),
    ),
    close,
  );
  let timer = 0;
  const done = () => {
    clearTimeout(timer);
    card.classList.add('leaving');
    setTimeout(() => card.remove(), 250);
  };
  const wait = () => {
    clearTimeout(timer);
    timer = window.setTimeout(done, compact ? SHOW_MS - 3000 : SHOW_MS);
  };
  close.addEventListener('click', done);
  // Over a phone's bottom bar: a tap anywhere on it closes it, and it stays a shorter time.
  const compact = matchMedia('(max-width: 860px)').matches || document.documentElement.classList.contains('phone');
  if (compact) card.addEventListener('click', done);
  card.addEventListener('pointerenter', () => clearTimeout(timer));
  card.addEventListener('pointerleave', wait);
  card.addEventListener('focusin', () => clearTimeout(timer));
  card.addEventListener('focusout', wait);
  document.body.append(card);
  wait();
}
