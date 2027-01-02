import { personOf, type Member } from '@swm/shared/protocol';
import { el } from '../dom.ts';
import { t } from '../i18n.ts';

/**
 * Card EXT9-3: where each person is, in plain words: on the film page (their tab is on the film site, the room view
 * around the video, `client: 'ext'`) or in the room (our site). The server only relays that coarse kind, never an
 * address. Said only while someone is on a film page; otherwise everyone is simply in the room and nothing is shown.
 * Card APP3: someone whose phone is locked or shows another app is "away" (they keep their place, nobody waits for them);
 * that is said whenever it is so.
 */
export type Where = 'away' | 'loading' | 'film' | 'room';

/** Card FROM-APP-2: whom the room waits for (by person; room.ts keeps it); `slow` = it went on without them. */
export const loading = new Set<string>();

const MARKS = { away: '🌙', loading: '⏳', film: '🎬', room: '🏠' } as const;
const WORDS = { away: 'where.away', loading: 'where.loading', film: 'where.film', room: 'where.room' } as const;
const TITLES = { away: 'where.awayTitle', loading: 'where.loadingTitle', film: 'where.filmTitle', room: 'where.roomTitle' } as const;

export function whereOf(member: Member, members: readonly Member[]): Where | null {
  if (member.tv) return null;
  if (member.away) return 'away';
  if (member.slow || loading.has(personOf(member))) return 'loading';
  if (!members.some((m) => m.client === 'ext')) return null;
  return member.client === 'ext' ? 'film' : 'room';
}

/** The People row's small label: "🌙 Away" / "🎬 Film" / "🏠 Room" (plain words, its title says the whole sentence). */
export function whereBadge(member: Member, members: readonly Member[]): HTMLElement | '' {
  const where = whereOf(member, members);
  if (!where) return '';
  const title = t(TITLES[where], { name: member.name });
  return el('span', { class: `where-badge where-${where}`, title, 'aria-label': title }, `${MARKS[where]} ${t(WORDS[where])}`);
}

/** The together card's avatar mark: a small 🎬 on the face of someone on a film page, 🌙 on an away one, ⏳ on one whose video is still loading (nothing for the room). */
export function whereMark(member: Member, members: readonly Member[]): HTMLElement | null {
  const where = whereOf(member, members);
  if (!where || where === 'room') return null;
  const title = t(TITLES[where], { name: member.name });
  return el('span', { class: 'where-mark', title, 'aria-label': title }, MARKS[where]);
}

/** The same in the face's own title ("Sam · Away"); empty when nothing is marked. */
export function whereWord(member: Member, members: readonly Member[]): string {
  const where = whereOf(member, members);
  return where && where !== 'room' ? t(WORDS[where]) : '';
}
