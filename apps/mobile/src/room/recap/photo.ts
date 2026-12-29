import { personOf, type Member } from '@swm/shared/protocol';
import { defaultPose, framePeople, type PhotoPose } from '@swm/shared/recap-photo';
import type { PhotoText, PhotoWords } from '@swm/shared/recap-photo-art';
import { titleWidth } from '../../ui/fit.ts';

/** What decides who is in the photo and how (card APP45). */
export interface Asked {
  /** One of each person. */
  people: readonly Member[];
  /** With every tab of theirs. */
  members: readonly Member[];
  me: string | null;
  /** What I chose, before the room has said it back. */
  mine: PhotoPose | null;
  poses: Readonly<Record<string, PhotoPose>>;
  /** The cameras I see, by their place in `people`. */
  cams: ReadonlyMap<string, string>;
  blocked: readonly string[];
}
export interface Framed { id: string; name: string; avatar?: Member['avatar'] | undefined; /** Their camera, for one picture of it. */ cam: string | null }
export interface Pictured extends Framed { /** That picture, as an address with the picture in it. */ picture: string | null }
/** One group photo. It lives in this phone's memory only. */
export interface Shot { take: number; /** After the click. Before it the picture still changes. */ done: boolean; people: readonly Pictured[]; words: PhotoWords }

const CAREFUL: readonly PhotoPose[] = ['out', 'avatar', 'cam'];

/** How somebody wants to be seen. Of two tabs of one person the more careful answer counts. */
export function poseOf(who: Member, { members, me, mine, poses, cams }: Asked): PhotoPose {
  if (who.id === me && mine) return mine;
  const said = members.filter((m) => personOf(m) === personOf(who)).map((m) => poses[m.id]);
  return CAREFUL.find((pose) => said.includes(pose)) ?? defaultPose(cams.has(who.id));
}

/** So long after the click a camera still shows the person who smiled for it. */
const FRESH_MS = 2500;
export const isLate = (clickedAt: number, now: number): boolean => now - clickedAt > FRESH_MS;

/**
 * A camera I do not see (off, covered by me, or I am not in voice) is their drawn face. So is every camera when the click
 * is long over (`late`: I opened the recap, or came in, after it): nobody is smiling for me any more, or knows.
 */
export function inFrame(asked: Asked, late = false): Framed[] {
  const seen = asked.people.filter((m) => !asked.blocked.includes(m.id));
  return framePeople([...seen], (m) => poseOf(m, asked)).spots.map(({ id, name, avatar, pose }) => ({ id, name, avatar, cam: pose === 'cam' && !late ? asked.cams.get(id) ?? null : null }));
}

/** One picture of every camera. One that does not come in time is there as it was a second before (`kept`), or a face. */
export function shotOf(people: readonly Framed[], grab: (at: string) => Promise<string | null>, ms = 700, kept = new Map<string, string>()): Promise<Pictured[]> {
  const late = new Promise<null>((done) => { setTimeout(() => done(null), ms); });
  const one = async (id: string, cam: string) => {
    const mine = grab(cam).then((picture) => { if (picture !== null) kept.set(id, picture); return picture; }, () => null);
    return (await Promise.race([mine, late])) ?? kept.get(id) ?? null;
  };
  return Promise.all(people.map(async (who) => ({ ...who, picture: who.cam === null ? null : await one(who.id, who.cam) })));
}

/** Smaller first, as far as `least`; then it ends with "…". */
export function fitted(s: string, { size, max, least, spacing = 0 }: Pick<PhotoText, 'size' | 'max' | 'least' | 'spacing'>): { s: string; size: number } {
  const wide = (words: string, at: number) => titleWidth(words) * at + spacing * [...words].length;
  if (max === undefined || wide(s, size) <= max) return { s, size };
  const small = Math.max(least ?? size * 0.6, Math.floor((size * max) / wide(s, size)));
  if (wide(s, small) <= max) return { s, size: small };
  const letters = [...s];
  while (letters.length > 1 && wide(`${letters.join('')}…`, small) > max) letters.pop();
  return { s: `${letters.join('').trimEnd()}…`, size: small };
}
