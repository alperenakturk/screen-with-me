import type { FeedKind } from '@swm/shared/feed';
import type { Member } from '@swm/shared/protocol';
import type { ChatLine, RoomState } from '../core/room-store.ts';
import { LOW, mayAdd, mayFeed } from '../core/shorts-feed.ts';
import type { VoiceState } from '../core/voice.ts';
import { t, type TextKey } from '../texts/index.ts';
import { whenWords } from './film-words.ts';
import type { Notice } from './notice.ts';

type Said = NonNullable<RoomState['notice']>['code'];

/** What the room's "no" means for a person. What nobody asked for (`null`) is not said. */
const NO: Partial<Record<Said, TextKey | null>> = {
  // The session asks again by itself.
  join_busy: null, not_joined: null,
  not_host: 'no.host', rate_limited: 'no.fast', flood: 'no.fast', queue_full: 'no.queue', bad_message: 'no.link', private_gone: 'no.gone', others_watching: 'no.film', private_unsure: 'no.unsure', picture_unsent: 'no.picture', first: 'no.first', song_last: 'songs.last',
  recap_shown: 'recap.no.shown', recap_not_ready: 'recap.no.ready', recap_empty: 'recap.no.ready',
  feed_host: 'no.host', feed_end: 'no.row.end', feed_quota: 'no.row.quota', feed_off: 'no.row.off',
};
export function noWords(code: Said): string | null {
  const key = NO[code];
  return key === null ? null : t(key ?? 'no.other');
}

/** A picture where it cannot be seen. Beside words of somebody's own it must not read as a part of them. */
export const pictureWords = (text: string, mine: boolean): string => t(text ? 'chat.picture.with' : mine ? 'chat.picture.mine' : 'chat.picture');

/** 65 → "1:05", 3700 → "1:01:40". */
export function timeWords(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const [h, m, s] = [Math.floor(whole / 3600), Math.floor(whole / 60) % 60, whole % 60];
  const two = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}

/** Who chooses a video with cards; nobody is named when I do already. */
export const bothWords = ({ by, more }: { by: { name: string } | null; more: number }): string => (by === null ? t('say.both.mine') : t(more > 0 ? 'say.both.many' : 'say.both', { name: by.name, n: more }));

/** Who stands at the door. */
export const doorWords = ({ name, more, first }: { name: string; more: number; first?: boolean }): string => t(`say.door${first ? '.first' : ''}${more > 0 ? '.more' : ''}`, { name, n: more });

/** What is said above the chat, in one line. A film time is told on this phone's clock (`onPhone`). */
export function noticeWords(notice: Notice, me: string | null): string {
  switch (notice.kind) {
    case 'lost': return t('say.lost');
    case 'door': return doorWords(notice);
    case 'sound': return t('say.sound');
    case 'count': return t(notice.left === 'load' ? 'say.count.load' : 'say.count');
    case 'both': return bothWords(notice);
    case 'shown': return t(notice.what === 'camera' ? 'live.shown.cam' : 'live.shown', { name: notice.by.name });
    case 'recap': return notice.day !== null ? t('recap.alone', { day: notice.day }) : notice.by === null ? t('recap.title') : notice.by.id === me ? t('recap.shows.you') : t('recap.shows', { name: notice.by.name });
    case 'asked': return t('recap.asks', { name: notice.name });
    case 'showing': return notice.viewers > 0 ? t('live.showing.n', { n: notice.viewers }) : t('live.showing');
    case 'friend': return t('say.friend');
    case 'held': return notice.by !== null && notice.by.id === me ? t(`say.held.${notice.why}.you`) : t(`say.held.${notice.why}`, { name: notice.name });
    case 'paused': return !notice.by ? t('say.paused.room') : notice.by.id === me ? t('say.paused.you') : t('say.paused', { name: notice.by.name });
    case 'jumped': return t(notice.by.id === me ? 'say.jumped.you' : 'say.jumped', { name: notice.by.name, time: timeWords(notice.to) });
    case 'film': return t('say.film', { when: whenWords(notice.at, Date.now()) });
    case 'over': return t('say.over');
  }
}

/** A small line between the messages. */
export function lineWords(line: Exclude<ChatLine, { kind: 'said' }>, me: string | null): string {
  if (line.kind === 'opened') {
    const key = !line.who ? 'chat.opened.next' : line.who.id === me ? 'chat.opened.you' : 'chat.opened';
    const name = line.who?.name ?? '';
    const words = line.title ? t(key, { name, title: line.title }) : t(`${key}.some`, { name });
    return line.from === null ? words : `${words}. ${t('chat.from', { time: timeWords(line.from) })}`;
  }
  if (line.kind === 'queued') {
    const key: `chat.queue.${typeof line.what}` = `chat.queue.${line.what}`;
    const about = line.what === 'move' ? '' : line.count > 1 ? '.many' : line.title ? '' : '.some';
    return t(`${key}${about}${line.who.id === me ? '.you' : ''}` as TextKey, { name: line.who.name, title: line.title ?? '', n: line.count });
  }
  if (line.kind === 'pin') return t(`chat.pin${line.note ? '.note' : ''}${line.who.id === me ? '.you' : ''}`, { name: line.who.name, time: timeWords(line.second), note: line.note ?? '' });
  if (line.kind === 'film') return line.start !== null ? t('say.film', { when: whenWords(line.start, Date.now()) }) : t(line.begun ? 'chat.film.now' : 'chat.film.off');
  if (line.kind === 'party') return t(`chat.party.${line.on ? 'on' : 'off'}${line.who.id === me ? '.you' : ''}`, { name: line.who.name });
  if (line.kind === 'voice') return t(line.on ? 'chat.voice.on' : 'chat.voice.off', { name: line.who.name });
  if (line.kind === 'host' && line.who.id === me) return t('chat.host.you');
  if (line.kind === 'came' && line.who.first) return t('chat.came.first', { name: line.who.name });
  return t(`chat.${line.kind}`, { name: line.who.name });
}

/** What somebody is busy with, for the list of people. `voice`: what this phone hears, while I am in voice. */
export function stateWords(member: Member, { waiting, hostId, blocked }: Pick<RoomState, 'waiting' | 'hostId' | 'blocked'>, voice?: Pick<VoiceState, 'talking' | 'unreached'> | null): string {
  const mine = blocked.includes(member.id);
  const all: TextKey[] = mine ? ['people.blocked'] : [];
  if (member.id === hostId || (member.away && member.owner)) all.push('people.host');
  if (member.away) all.push('people.away');
  else if (member.ad) all.push('people.ad');
  else if (member.slow || waiting.includes(member.id)) all.push('people.waiting');
  if (member.voice && !mine) all.push(voice?.unreached.includes(member.id) ? 'people.unreached' : voice?.talking.includes(member.id) ? 'people.talking' : member.voice.mic ? 'people.voice' : 'people.mute');
  if (member.live && !mine) all.push(member.live === 'camera' ? 'people.live' : 'people.screen');
  if (member.first) all.push('people.first');
  return all.map((key) => t(key)).join(', ');
}

/** What keeps the queue filled. A topic is told in my language; words of somebody I blocked are left out. */
export function rowWords({ feed, blocked, settings, hostId }: Pick<RoomState, 'feed' | 'blocked' | 'settings' | 'hostId'>): string | null {
  if (!feed) return null;
  const of = feed.source.kind === 'pool' ? t(`topic.${feed.source.pool}`) : blocked.includes(feed.by) ? null : feed.label;
  const locked = !mayAdd({ settings, hostId, me: feed.by });
  const does = t(locked ? 'row.locked' : feed.paused ? 'row.paused' : feed.kind === 'shorts' ? 'row.shorts' : 'row.videos');
  return of === null ? does : t('row.of', { of, does });
}

/** After a row was started: what it brings, or that it waits for the queue. What a row before had queued goes. */
export const cameWords = (kind: FeedKind, queue: RoomState['queue']): string => t(queue.filter((item) => !item.feed).length >= LOW[kind] ? 'flow.later' : kind === 'shorts' ? 'find.topics.on' : 'flow.on');

/** Whoever stands in for a host whose phone is locked never removes them; the server refuses it too. */
export const mayRemove = (member: Member): boolean => member.owner !== true;

/** Who may do what here; the server decides, this only spares people a "no". */
export function mayOf(room: Pick<RoomState, 'settings' | 'hostId' | 'me'>): { steer: boolean; queue: boolean; feed: boolean; host: boolean; react: boolean } {
  const { settings, hostId, me } = room;
  const host = me !== null && hostId === me;
  return { host, steer: host || settings.hostOnly !== true, queue: mayAdd(room), feed: mayFeed(room), react: settings.noReactions !== true };
}
