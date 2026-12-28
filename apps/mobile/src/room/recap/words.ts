import { STICKER_MARK, type Fact, type Recap, type RecapPerson } from '@swm/shared/recap';
import type { PhotoWords } from '@swm/shared/recap-photo-art';
import { momentOf, type Moment } from '../../core/moments.ts';
import { getLanguage, t, type TextKey } from '../../texts/index.ts';
import type { IconName } from '../../ui/icon.tsx';

/** One scene on the cinema's sign: a small line, the big one, a small one under it. The same words as on the website. */
export interface Sign {
  kicker: string;
  big: string;
  sub: string;
  /** `sub` with its emoji, as it is drawn; a screen reader says `sub`. */
  line?: string;
  /** Whom it is about: their face stands beside the name. */
  who?: Pick<RecapPerson, 'name' | 'avatar'>;
  emoji?: string;
}

/** What moves behind the sign. */
export type Back = 'night' | 'rain' | 'bubbles' | 'reel' | 'seats' | 'popcorn' | 'poster';
const BACKS: Record<Fact['kind'], Back> = {
  time: 'night', emoji: 'rain', reactor: 'rain', laugh: 'rain', sad: 'rain', talker: 'bubbles', videos: 'reel', speed: 'reel', crowd: 'seats', pins: 'seats', pauser: 'popcorn', seeker: 'popcorn', summary: 'poster',
};
export const backOf = ({ kind }: Pick<Fact, 'kind'>): Back => BACKS[kind];

/** "2 h 5 min". */
export function longWords(sec: number): string {
  const all = Math.max(1, Math.round(sec / 60));
  const [h, n] = [Math.floor(all / 60), all % 60];
  return h === 0 ? t('recap.min', { n }) : n === 0 ? t('recap.hour', { h }) : t('recap.hour.min', { h, n });
}
const many = (one: TextKey, more: TextKey, n: number) => t(n === 1 ? one : more, { n });
/** At one time there were `peak` of us; more may have come and gone. */
const crowdOf = ({ peak, people }: Recap) => Math.max(peak, people.length, 1);
export const crowdWords = (recap: Recap) => many('recap.person', 'recap.people', crowdOf(recap));

/** Who did something most, or the emoji everybody sent. The show says it, and the back of the ticket. */
export function momentSign({ kind, name = '', avatar, n, emoji }: Moment): Sign {
  if (kind === 'emoji') return { kicker: t('recap.emoji'), big: emoji ?? '', sub: t('recap.emoji.sub', { n }) };
  const top = kind === 'reactor' && emoji && emoji !== STICKER_MARK ? emoji : null;
  const sub = kind === 'talker' ? many('recap.talker.one', 'recap.talker.sub', n) : kind !== 'reactor' ? t(`recap.${kind}.sub`, { n }) : top ? t('recap.reactor.sub', { n, emoji: top }) : many('recap.reaction', 'recap.reactions', n);
  const sign = kind === 'sad' ? '😢' : kind === 'laugh' ? '😂' : null;
  const rain = sign ?? (kind === 'reactor' ? top ?? '🎉' : null);
  return { kicker: t(`recap.${kind}`), big: name, sub, who: { name, ...(avatar ? { avatar } : {}) }, ...(sign ? { line: `${sign} ${sub}` } : {}), ...(rain ? { emoji: rain } : {}) };
}

export function signOf(fact: Fact, recap: Recap): Sign {
  const moment = momentOf(fact);
  if (moment) return momentSign(moment);
  switch (fact.kind) {
    case 'time': return { kicker: t('recap.now'), big: t('recap.night'), sub: `${longWords(recap.watchSec)}, ${crowdWords(recap)}` };
    case 'videos': return { kicker: t('recap.different'), big: String(recap.videos), sub: recap.titles.slice(-3).join(', ') };
    case 'speed': return fact.rate > 1
      ? { kicker: t('recap.fast'), big: `${fact.rate}×`, sub: t('recap.fast.sub', { time: longWords(Math.abs(recap.videoSec - recap.watchSec)) }) }
      : { kicker: t('recap.slow'), big: `${fact.rate}×`, sub: t('recap.slow.sub') };
    case 'pins': return { kicker: t('recap.pinned'), big: String(recap.pins), sub: t('recap.pinned.sub', { name: fact.person.name, n: fact.person.pins }) };
    case 'crowd': return { kicker: t('recap.crowd'), big: String(recap.peak), sub: t('recap.crowd.sub', { n: recap.peak }) };
    default: return { kicker: t('recap.now'), big: t('recap.short'), sub: '' };
  }
}

/** The evening in numbers; what there was none of is left out. */
export function numbersOf(recap: Recap): { icon: IconName; words: string }[] {
  const { videos, chat, reactions, pins, watchSec } = recap;
  return [
    { icon: 'hourglass' as const, words: longWords(watchSec) },
    ...(videos ? [{ icon: 'video' as const, words: many('evening.video', 'evening.videos', videos) }] : []),
    ...(chat ? [{ icon: 'chat' as const, words: many('recap.message', 'recap.messages', chat) }] : []),
    ...(reactions ? [{ icon: 'smile' as const, words: many('recap.reaction', 'recap.reactions', reactions) }] : []),
    ...(pins ? [{ icon: 'pin' as const, words: many('recap.pin', 'recap.pins', pins) }] : []),
    { icon: 'friend' as const, words: crowdWords(recap) },
  ];
}

const TITLE_MAX = 48;
/** What stands on the photo. `room`: its name, if it has one of its own. */
export function photoWordsOf(recap: Recap, room: string | null): PhotoWords {
  const { titles, from, watchSec } = recap;
  const last = [...(titles.at(-1) ?? '')];
  const title = last.length > TITLE_MAX ? `${last.slice(0, TITLE_MAX - 1).join('').trimEnd()}…` : last.join('');
  const watched = title && t('recap.photo.watched', { title });
  return {
    room: room ?? t('recap.night'),
    remembers: t('recap.photo.remembers'),
    date: new Date(from).toLocaleDateString(getLanguage() === 'tr' ? 'tr' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
    together: t('recap.photo.together', { time: longWords(watchSec) }),
    watched: watched && titles.length > 1 ? t('recap.photo.more', { line: watched, n: titles.length - 1 }) : watched,
    admit: t('recap.photo.admit'), oneNight: t('recap.photo.one'),
    // For the website's other two designs.
    short: '', best: '', also: '', at: from,
  };
}
