import type { Member } from '@swm/shared/protocol';
import { el } from '../dom.ts';
import { t } from '../i18n.ts';

/**
 * Card EXT9-3: where each person is, in plain words: on the film page (their tab is on the film site, the room view
 * around the video, `client: 'ext'`) or in the room (our site). The server only relays that coarse kind, never an
 * address. Said only while someone is on a film page; otherwise everyone is simply in the room and nothing is shown.
 */
export type Where = 'film' | 'room';

export function whereOf(member: Member, members: readonly Member[]): Where | null {
  if (member.tv || !members.some((m) => m.client === 'ext')) return null;
  return member.client === 'ext' ? 'film' : 'room';
}

/** The People row's small label: "🎬 Film" / "🏠 Room" (plain words, its title says the whole sentence). */
export function whereBadge(member: Member, members: readonly Member[]): HTMLElement | '' {
  const where = whereOf(member, members);
  if (!where) return '';
  const title = t(where === 'film' ? 'where.filmTitle' : 'where.roomTitle', { name: member.name });
  return el('span', { class: `where-badge where-${where}`, title, 'aria-label': title }, `${where === 'film' ? '🎬' : '🏠'} ${t(where === 'film' ? 'where.film' : 'where.room')}`);
}

/** The together card's avatar mark: a small 🎬 on the face of someone on a film page (nothing for the room). */
export function whereMark(member: Member, members: readonly Member[]): HTMLElement | null {
  if (whereOf(member, members) !== 'film') return null;
  const title = t('where.filmTitle', { name: member.name });
  return el('span', { class: 'where-mark', title, 'aria-label': title }, '🎬');
}
