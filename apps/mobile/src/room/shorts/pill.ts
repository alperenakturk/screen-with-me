import type { Member, RoomGame } from '@swm/shared/protocol';
import type { RoomState } from '../../core/room-store.ts';
import { t } from '../../texts/index.ts';
import type { Notice } from '../notice.ts';
import { noticeWords, pictureWords } from '../words.ts';
import type { Pages } from './pages.ts';

/** The words under a Short that fills the window. The chat, and everything the room asks, is one tap away behind them. */
export interface Pill {
  title: string;
  line: string;
  /** The room wants something: it stands out. */
  urgent: boolean;
}

export interface PillAbout {
  notice: Notice | null;
  brought: Pages['brought'];
  /** Everybody once, me too. */
  people: readonly Member[];
  /** The newest reaction, while it is to be seen. */
  reaction: { by: string; emoji: string } | null;
  /** The game I left for a moment: what it says, and whether it waits for me. */
  mine: { title: string; line: string; turn: boolean } | null;
  /** The table somebody opened last, in words, and when. */
  opened: { line: string; at: number } | null;
}

/** "Sam swiped", "You went back". `long`: where it stands alone, on a tablet. */
export function broughtWords(brought: Pages['brought'], me: string | null, long = false): string | null {
  if (!brought) return null;
  const { by, how } = brought;
  const you = by.id === me ? '.you' : '';
  return t(long && how === 'next' ? `shorts.next${you}.long` as const : `shorts.${how}${you}` as const, { name: by.name });
}

export function pillOf({ lines, members, me, waiting }: Pick<RoomState, 'lines' | 'members' | 'me' | 'waiting'>, about: PillAbout): Pill {
  const { notice, brought, people, reaction, mine, opened } = about;
  const name = (id: string) => (id === me ? t('room.you') : members.find((m) => m.id === id)?.name ?? '');
  const said = lines.findLast((line) => line.kind === 'said' && !line.deleted);
  const newest = opened && !(said && said.at > opened.at) ? opened.line : said?.kind === 'said' ? `${name(said.who.id) || said.who.name}: ${[said.text, said.picture && pictureWords(said.text, said.who.id === me)].filter(Boolean).join(' ')}` : null;
  const others = people.filter((m) => m.id !== me);
  const line = reaction ? `${name(reaction.by)} ${reaction.emoji}` : newest ?? t(others.length === 0 ? 'shorts.invite' : 'shorts.write');
  const words = (title: string, urgent = false): Pill => ({ title, line, urgent });

  // Half of "Sam is sharing their screen" says less than all of "Sam is sharing".
  if (notice) return words(notice.kind === 'shown' ? t('live.shown.short', { name: notice.by.name }) : noticeWords(notice, me), true);
  if (mine?.turn) return { title: mine.title, line: mine.line, urgent: true };
  const late = waiting.find((id) => id !== me);
  if (late !== undefined && name(late)) return words(t('shorts.waiting', { name: name(late) }));
  if (others.length === 0) return words(t('people.count.one'));
  return words(broughtWords(brought, me) ?? others.map((m) => m.name).join(', '));
}
