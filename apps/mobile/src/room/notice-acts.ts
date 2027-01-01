import type { RoomSession } from '../core/room-session.ts';
import { t } from '../texts/index.ts';
import type { IconName } from '../ui/icon.tsx';
import type { Notice } from './notice.ts';
import { timeWords } from './words.ts';

export interface Act {
  icon: IconName;
  label: string;
  /** Said instead of the label, where the label alone is not clear. */
  say?: string;
  /** Not the one thing to do here. */
  quiet?: boolean;
  onPress(): void;
}

export interface ActsAbout {
  session: Pick<RoomSession, 'send' | 'play' | 'next' | 'retry' | 'jump'>;
  me: string | null;
  /** This phone still asks whether I want the file: that button stands first, starting it for everybody second. */
  asks?: boolean;
  /** Without it nobody is asked to add a video. */
  onAdd: (() => void) | null;
  onSay(words: string): void;
  /** To the cards of "Pick together". */
  onBoth(): void;
  /** Not in this round. */
  onLater(round: string): void;
  /** Watch the shown screen, or not now, or end my own. */
  onShow(what: 'watch' | 'later' | 'end'): void;
  /** The evening's recap: on my screen, off it, or not now (which question). */
  onRecap(what: 'open' | 'close' | 'later', key?: number): void;
}

/** What can be done about a notice: the same buttons under the video and beside it. */
export function actsOf(notice: Notice, { session, me, asks, onAdd, onSay, onBoth, onLater, onShow, onRecap }: ActsAbout): Act[] {
  const second = asks ? { quiet: true } : {};
  const go = () => { session.send({ t: 'go' }); };
  switch (notice.kind) {
    case 'lost': return [{ icon: 'again', label: t('say.lost.now'), onPress: session.retry }];
    case 'door': {
      const { id, name } = notice;
      const answer = (allow: boolean) => { if (session.send({ t: 'knock-answer', id, allow }) && !allow) onSay(t('say.door.refused', { name })); };
      const say = (word: string) => `${t('say.door', { name })}. ${word}`;
      return [
        { icon: 'x', label: t('say.door.no'), say: say(t('say.door.no')), quiet: true, onPress: () => answer(false) },
        { icon: 'check', label: t('say.door.yes'), say: say(t('say.door.yes')), onPress: () => answer(true) },
      ];
    }
    case 'both': {
      const { id, by } = notice;
      const join = () => { if (by === null || session.send({ t: 'both', op: 'join', id })) onBoth(); };
      return [
        { icon: 'x', label: t('both.later'), quiet: true, onPress: () => onLater(id) },
        { icon: 'check', label: t(by === null ? 'say.go' : 'both.join'), onPress: join },
      ];
    }
    case 'shown': return [
      { icon: 'x', label: t('both.later'), quiet: true, onPress: () => onShow('later') },
      { icon: 'screen', label: t('live.watch'), onPress: () => onShow('watch') },
    ];
    case 'recap':
      if (!notice.open) return [{ icon: 'play', label: t('live.watch'), say: t('recap.watch.say'), onPress: () => onRecap('open') }];
      if (notice.host) return [{ icon: 'undo', label: t('live.back'), say: t('recap.back.say'), onPress: () => { session.send({ t: 'recap-end' }); } }];
      return [{ icon: 'x', label: t(notice.day === null ? 'recap.close.mine' : 'recap.close'), say: t('recap.close.say'), quiet: true, onPress: () => onRecap('close') }];
    case 'asked': return [
      { icon: 'x', label: t('both.later'), quiet: true, onPress: () => onRecap('later', notice.key) },
      { icon: 'check', label: t('recap.show'), say: t('recap.show.say'), onPress: () => { session.send({ t: 'recap-show' }); } },
    ];
    case 'showing': return [{ icon: 'x', label: t('live.end'), say: t('live.end.say'), quiet: true, onPress: () => onShow('end') }];
    case 'friend': return notice.mine ? [{ icon: 'play', label: t('say.friend.now'), quiet: true, onPress: go }] : [];
    case 'held': return notice.mine ? [{ icon: 'play', label: t(notice.by !== null && notice.by.id === me ? 'say.back' : 'say.go'), ...second, onPress: go }] : [];
    case 'jumped': return notice.mine ? [{ icon: 'undo', label: t('say.undo'), say: t('say.undo.say', { time: timeWords(notice.from) }), onPress: () => session.jump(notice.from) }] : [];
    case 'paused': return notice.mine ? [{ icon: 'play', label: t('say.play'), ...second, onPress: session.play }] : [];
    case 'film': return notice.mine ? [{ icon: 'play', label: t('say.film.now'), say: t('say.play'), quiet: true, onPress: session.play }] : [];
    case 'over':
      if (notice.next) return notice.mine ? [{ icon: 'next', label: t('say.over.next'), onPress: session.next }] : [];
      return [
        ...(notice.mine ? [{ icon: 'again' as const, label: t('say.over.again'), say: t('say.over.again.say'), quiet: true, onPress: session.play }] : []),
        ...(onAdd ? [{ icon: 'plus' as const, label: t('say.over.add'), onPress: onAdd }] : []),
      ];
    case 'sound':
    case 'count': return [];
  }
}
