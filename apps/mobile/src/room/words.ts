import type { Member } from '@swm/shared/protocol';
import type { ChatLine, RoomState } from '../core/room-store.ts';
import { t, type TextKey } from '../texts/index.ts';
import { whenWords } from './film-words.ts';

type Said = NonNullable<RoomState['notice']>['code'];

/** What the room's "no" means for a person. What nobody asked for (`null`) is not said. */
const NO: Partial<Record<Said, TextKey | null>> = {
  // The session asks again by itself.
  join_busy: null, not_joined: null,
  not_host: 'no.host', rate_limited: 'no.fast', flood: 'no.fast', queue_full: 'no.queue', bad_message: 'no.link', private_gone: 'no.gone', others_watching: 'no.film', private_unsure: 'no.unsure',
};
export function noWords(code: Said): string | null {
  const key = NO[code];
  return key === null ? null : t(key ?? 'no.other');
}

/** 65 → "1:05", 3700 → "1:01:40". */
export function timeWords(seconds: number): string {
  const whole = Math.max(0, Math.floor(seconds));
  const [h, m, s] = [Math.floor(whole / 3600), Math.floor(whole / 60) % 60, whole % 60];
  const two = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`;
}

/** A small line between the messages. */
export function lineWords(line: Exclude<ChatLine, { kind: 'said' }>, me: string | null): string {
  if (line.kind === 'opened') {
    const key = !line.who ? 'chat.opened.next' : line.who.id === me ? 'chat.opened.you' : 'chat.opened';
    const name = line.who?.name ?? '';
    return line.title ? t(key, { name, title: line.title }) : t(`${key}.some`, { name });
  }
  if (line.kind === 'pin') return t(`chat.pin${line.note ? '.note' : ''}${line.who.id === me ? '.you' : ''}`, { name: line.who.name, time: timeWords(line.second), note: line.note ?? '' });
  if (line.kind === 'film') return line.start !== null ? t('say.film', { when: whenWords(line.start, Date.now()) }) : t(line.begun ? 'chat.film.now' : 'chat.film.off');
  if (line.kind === 'party') return t(`chat.party.${line.on ? 'on' : 'off'}${line.who.id === me ? '.you' : ''}`, { name: line.who.name });
  if (line.kind === 'host' && line.who.id === me) return t('chat.host.you');
  return t(`chat.${line.kind}`, { name: line.who.name });
}

/** What somebody is busy with, for the list of people. */
export function stateWords(member: Member, { waiting, hostId, blocked }: Pick<RoomState, 'waiting' | 'hostId' | 'blocked'>): string {
  const all: TextKey[] = blocked.includes(member.id) ? ['people.blocked'] : [];
  if (member.id === hostId || (member.away && member.owner)) all.push('people.host');
  if (member.away) all.push('people.away');
  else if (member.ad) all.push('people.ad');
  else if (waiting.includes(member.id)) all.push('people.waiting');
  return all.map((key) => t(key)).join(', ');
}

/** Whoever stands in for a host whose phone is locked never removes them; the server refuses it too. */
export const mayRemove = (member: Member): boolean => member.owner !== true;

/** Who may do what here; the server decides, this only spares people a "no". */
export function mayOf({ settings, hostId, me }: Pick<RoomState, 'settings' | 'hostId' | 'me'>): { steer: boolean; queue: boolean; host: boolean; react: boolean } {
  const host = me !== null && hostId === me;
  return { host, steer: host || settings.hostOnly !== true, queue: host || settings.lockQueue !== true, react: settings.noReactions !== true };
}
