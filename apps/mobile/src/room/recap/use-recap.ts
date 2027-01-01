import type { Member } from '@swm/shared/protocol';
import { chooseFacts, type Recap } from '@swm/shared/recap';
import { PHOTO_COUNT_MS, PHOTO_POSE_GAP_MS, PHOTO_READY_MS, shotAt, type PhotoPose } from '@swm/shared/recap-photo';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { dayWords } from '@swm/shared/evening-words';
import { hiddenNames } from '@swm/shared/evenings';
import { aged, veiled, type Show } from '../../core/recap.ts';
import type { RoomSession } from '../../core/room-session.ts';
import type { RoomState } from '../../core/room-store.ts';
import { onePicture } from '../../native.ts';
import { getLanguage, t } from '../../texts/index.ts';
import type { Evening } from '../notice.ts';
import { inFrame, isLate, poseOf, shotOf, type Asked, type Shot } from './photo.ts';
import { photoWordsOf } from './words.ts';

/** So long a camera may take while everybody smiles, and at the click itself. */
const SMILE_MS = 700;
const LAST_MS = 1300;

/** What runs in the video's place. */
export interface Run {
  id: string;
  show: Show;
  by: Member | null;
  /** The room's own clock; an earlier evening that plays only for me has mine. */
  now(): number;
  /** Have enough people been here for a photo? */
  crowd: number;
}

export interface Recaps {
  /** `null`: nothing of it stands on my screen. */
  run: Run | null;
  /** For the one thing said above the chat. */
  news: Evening | null;
  pose: PhotoPose;
  /** Their camera is on, so it can be chosen. */
  mayCam: boolean;
  /** The last photo of this room's evening. It stays until I leave the room, and only in this phone's memory. */
  shot: Shot | null;
  onPose(pose: PhotoPose): void;
  /** Takes the pictures: while everybody smiles once a second, at the click for good. */
  onTake(take: number, done: boolean): void;
  onRecap(what: 'open' | 'close' | 'later', key?: number): void;
  /** An earlier evening, only for me. */
  onPlay(recap: Recap): void;
}

/** The evening's recap (card APP45) as the room's page needs it. `seen`: the video's place is on my screen and I look at it. */
export function useRecap(session: RoomSession, state: RoomState, { people, cams, seen }: { people: readonly Member[]; cams: ReadonlyMap<string, string>; seen: boolean }): Recaps {
  const { recap: shown, members, me, blocked } = state;
  /** Which show I closed for me. */
  const [closed, setClosed] = useState<string | null>(null);
  const [alone, setAlone] = useState<{ id: string; show: Show; day: string } | null>(null);
  const [later, setLater] = useState<number | null>(null);
  if (shown && alone) setAlone(null);

  /** Before our clocks are measured the moment the show came counts. */
  const [came, setCame] = useState<{ id: string; ahead: number } | null>(null);
  if (shown && shown.id !== came?.id) setCame({ id: shown.id, ahead: (shown.now ?? Date.now()) - Date.now() });
  const ahead = came?.ahead ?? 0;
  const roomNow = useCallback(() => { const { offset, rtt } = session.facts(); return Date.now() + (rtt === null ? ahead : offset); }, [session, ahead]);

  const hidden = hiddenNames(members, blocked).join('\n');
  const show = useMemo((): Show | null => shown && veiled<Show>(shown, hidden === '' ? [] : hidden.split('\n'), t('recap.somebody')), [shown, hidden]);

  const [mine, setMine] = useState<{ id: string; pose: PhotoPose } | null>(null);
  const photo = shown?.photo;
  const poses = photo?.poses;
  const asked: Asked = { people, members, me, mine: mine !== null && mine.id === shown?.id ? mine.pose : null, poses: poses ?? {}, cams, blocked };
  const latest = useRef(asked);
  // In the layout step: the recap's own first effect, which may take the photo at once, comes after it.
  useLayoutEffect(() => { latest.current = asked; });

  // The room hears one answer a second; the last one always reaches it.
  const told = useRef(0);
  const telling = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(telling.current), []);
  const id = shown?.id ?? null;
  const onPose = useCallback((pose: PhotoPose) => {
    if (id === null) return;
    setMine({ id, pose });
    clearTimeout(telling.current);
    const wait = Math.max(0, told.current + PHOTO_POSE_GAP_MS + 100 - Date.now());
    telling.current = setTimeout(() => { told.current = Date.now(); session.send({ t: 'recap-pose', pose }); }, wait);
  }, [id, session]);

  const [shot, setShot] = useState<Shot | null>(null);
  const taking = useRef(0);
  /** The pictures of this take so far. */
  const kept = useRef({ take: '', pictures: new Map<string, string>() });
  const last = useRef(shot);
  useEffect(() => { last.current = shot; }, [shot]);
  const onTake = useCallback((take: number, done: boolean) => {
    const recap = show?.recap;
    // A photo that was taken stays as it is.
    if (!recap || (last.current?.done && last.current.take === take && last.current.words.at === recap.from)) return;
    const mark = ++taking.current;
    const words = last.current?.words.at === recap.from ? last.current.words : photoWordsOf(recap, state.settings.name ?? null);
    const at = `${recap.from}:${take}`;
    if (kept.current.take !== at) kept.current = { take: at, pictures: new Map() };
    const late = show.photo ? isLate(shotAt(show.photo), roomNow()) : false;
    void shotOf(inFrame(latest.current, late), onePicture, done ? LAST_MS : SMILE_MS, kept.current.pictures).then((framed) => { if (mark === taking.current) setShot({ take, done, people: framed, words }); });
  }, [show, state.settings.name, roomNow]);

  const run = useMemo((): Run | null => {
    if (shown && show) return closed === shown.id ? null : { id: shown.id, show, by: blocked.includes(shown.by) ? null : members.find((m) => m.id === shown.by) ?? null, now: roomNow, crowd: Math.max(people.length, shot?.done && shot.words.at === shown.recap.from ? 2 : 0) };
    return alone && { id: alone.id, show: alone.show, by: null, now: Date.now, crowd: 0 };
  }, [shown, show, closed, alone, members, blocked, roomNow, people.length, shot]);

  // My camera is on, but I cannot see the question how I want to be seen: then nobody gets a picture of me.
  const self = people.find((m) => m.id === me);
  const pose = self ? poseOf(self, asked) : 'out';
  const unasked = photo !== undefined && !(seen && run !== null) && pose === 'cam';
  const photoAt = photo ? shotAt(photo) : 0;
  useEffect(() => {
    if (!unasked) return;
    const wait = setTimeout(() => onPose('avatar'), Math.max(0, photoAt - PHOTO_COUNT_MS - PHOTO_READY_MS - roomNow()));
    return () => clearTimeout(wait);
  }, [unasked, photoAt, onPose, roomNow]);

  const onPlay = useCallback((recap: Recap) => {
    const old = aged(recap, Date.now());
    const day = dayWords(old.from, getLanguage());
    setAlone({ id: `alone:${old.id}`, day, show: { at: Date.now(), recap: old, facts: chooseFacts(old) } });
  }, []);
  const onRecap = useCallback((what: 'open' | 'close' | 'later', key?: number) => {
    if (what === 'later') return setLater(key ?? null);
    setAlone(null);
    setClosed(what === 'close' ? id : null);
  }, [id]);

  const day = shown ? null : alone?.day ?? null;
  const by = run?.by ?? null;
  const open = run !== null;
  const news = useMemo((): Evening => ({ open, by, day, later }), [open, by, day, later]);
  return { run, news, pose, mayCam: me !== null && cams.has(me), shot, onPose, onTake, onRecap, onPlay };
}
