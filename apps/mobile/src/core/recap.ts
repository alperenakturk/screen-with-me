import type { Member } from '@swm/shared/protocol';
import { RECAP_READY_MS, RECAP_SCENE_MS, type Fact, type Recap, type RecapPerson, type RecapShow } from '@swm/shared/recap';
import { PHOTO_COUNT_MS, PHOTO_MIN_PEOPLE, photoPhase, shotAt } from '@swm/shared/recap-photo';
import type { RoomState } from './room-store.ts';

/**
 * The evening's recap (card APP45): the host shows it to everybody, scene by scene on the room's clock, and a photo of all
 * of us ends it. The room counts and chooses the scenes; this says where the show is now and leaves out whom I blocked.
 */
export type Show = Pick<RecapShow, 'at' | 'facts' | 'recap' | 'photo'>;

/** I went to another scene, at this moment of the room's clock. `held`: since then it stands still under my finger. */
export interface Mine { scene: number; at: number; held: number | null }

export type Part =
  | { kind: 'count'; left: number }
  /** `done`: how much of its time is over, 0 to 1. */
  | { kind: 'scene'; scene: number; done: number }
  /** Everybody chooses how to be seen. */
  | { kind: 'ready'; left: number }
  | { kind: 'smile'; left: number }
  | { kind: 'photo'; take: number };

const seconds = (ms: number) => Math.max(1, Math.ceil(ms / 1000));

/** `crowd`: so many would be in the photo. Without at least two there is none, and the show ends on its last scene. */
export function partOf({ at, facts, photo }: Show, { now, mine, crowd }: { now: number; mine: Mine | null; crowd: number }): Part {
  if (photo && crowd >= PHOTO_MIN_PEOPLE) {
    const phase = photoPhase(photo, now);
    if (phase === 'done') return { kind: 'photo', take: photo.take };
    if (phase === 'count') return { kind: 'smile', left: seconds(shotAt(photo) - now) };
    if (phase === 'ready') return { kind: 'ready', left: seconds(shotAt(photo) - PHOTO_COUNT_MS - now) };
    // "One more" is on its way: the picture there is stays until then.
    if (photo.take > 1) return { kind: 'photo', take: photo.take - 1 };
  }
  if (mine === null && now < at) return { kind: 'count', left: seconds(at - now) };
  const gone = (mine ? (mine.held ?? now) - mine.at : now - at) / RECAP_SCENE_MS;
  const all = (mine?.scene ?? 0) + Math.max(0, gone);
  const last = facts.length - 1;
  return all >= last + 1 ? { kind: 'scene', scene: last, done: 1 } : { kind: 'scene', scene: Math.floor(all), done: Math.round((all % 1) * 1000) / 1000 };
}

/** How long we have watched together. The room says it once a minute; in between it goes on by itself. */
export function togetherSec({ together, playback, members }: Pick<RoomState, 'together' | 'playback' | 'members'>, now: number): number {
  if (!together) return 0;
  const on = playback?.item != null && !playback.paused && members.filter((m) => !m.away).length >= 2;
  return Math.floor(together.sec + (on ? Math.max(0, now - together.at) / 1000 : 0));
}

/** `early`: not two hours together yet. `shown`: this evening's was seen already. */
export interface Stage { is: 'early' | 'ready' | 'runs' | 'shown'; sec: number }
export function stageOf(state: Pick<RoomState, 'recap' | 'together' | 'playback' | 'members'>, now: number): Stage {
  const sec = togetherSec(state, now);
  return { is: state.recap ? 'runs' : state.together?.shown ? 'shown' : sec * 1000 >= RECAP_READY_MS ? 'ready' : 'early', sec };
}

const withPerson = (fact: Fact, change: (p: RecapPerson) => RecapPerson): Fact => ('person' in fact ? { ...fact, person: change(fact.person) } : fact);

/** Where I am after a tap: one scene on or back, only for me. */
export const gone = (part: Extract<Part, { kind: 'scene' }>, step: 1 | -1, scenes: number, now: number): Mine => ({ scene: Math.min(scenes - 1, Math.max(0, part.scene + step)), at: now, held: null });
/** My finger rests on it, or no longer. */
export const holding = (part: Extract<Part, { kind: 'scene' }>, now: number): Mine => ({ scene: part.scene, at: now - part.done * RECAP_SCENE_MS, held: now });
export const letGo = ({ scene, at, held }: Mine, now: number): Mine => ({ scene, at: at + (held === null ? 0 : now - held), held: null });

/** The recap knows people by their name only, and so does this: the names of those I blocked become `nobody`, without a face. */
export function veiled<T extends { recap: Recap; facts: readonly Fact[] }>(show: T, names: readonly string[], nobody: string): T {
  if (names.length === 0) return show;
  const veil = (p: RecapPerson): RecapPerson => {
    if (!names.includes(p.name)) return p;
    const { avatar: _, ...rest } = p;
    return { ...rest, name: nobody };
  };
  return { ...show, recap: { ...show.recap, people: show.recap.people.map(veil) }, facts: show.facts.map((fact) => withPerson(fact, veil)) };
}

/** The names of whom I blocked and who are here. */
export const hiddenNames = (members: readonly Member[], blocked: readonly string[]): string[] => members.filter((m) => blocked.includes(m.id)).map((m) => m.name);

/** YouTube's titles may be kept for 30 days; the room keeps an evening for 90. */
const TITLES_MS = 30 * 86_400_000;
export const aged = (recap: Recap, now: number): Recap => (now - recap.to > TITLES_MS ? { ...recap, titles: [] } : recap);
