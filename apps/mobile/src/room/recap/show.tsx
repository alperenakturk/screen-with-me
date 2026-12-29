import { PHOTO_AGAIN_GAP_MS, PHOTO_TAKES, shotAt, type PhotoPose } from '@swm/shared/recap-photo';
import { FRAME_H, FRAME_W } from '@swm/shared/recap-photo';
import { premiereScreen } from '@swm/shared/recap-photo-art';
import { RECAP_SCENE_MS } from '@swm/shared/recap';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, FadeIn, FadeOut, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, ZoomIn } from 'react-native-reanimated';
import { gone, holding, letGo, partOf, type Mine, type Part } from '../../core/recap.ts';
import { feel } from '../../games/feel.ts';
import type { Rect } from '../../layout/room-layout.ts';
import { t } from '../../texts/index.ts';
import { Round } from '../../ui/button.tsx';
import { Face } from '../../ui/face.tsx';
import { Icon, type IconName } from '../../ui/icon.tsx';
import { useReader } from '../../ui/reader.ts';
import { film as color, font, sheet } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import type { Member } from '@swm/shared/protocol';
import { BackDrop } from './backs.tsx';
import { GroupPhoto } from './group-photo.tsx';
import type { Shot } from './photo.ts';
import { photoSaid, usePrint } from './print.tsx';
import { SignBoard } from './sign.tsx';
import type { Recaps, Run } from './use-recap.ts';
import { backOf, numbersOf, signOf } from './words.ts';
import { OnDark } from '../../ui/on-dark.ts';

const Picture = lazy(() => import('../../voice/picture.tsx'));

/** From this height three buttons stand under each other at the edge, where the photo has its curtain. */
const EDGE = 172;
/** So long the buttons stand on the photo; a tap brings them back. */
const STAY_MS = 4000;

const same = (a: Part, b: Part) => a.kind === b.kind && (a.kind === 'scene' ? a.scene === (b as typeof a).scene : a.kind === 'photo' ? a.take === (b as typeof a).take : a.left === (b as typeof a).left);

/** Looks at the clock often and tells only when something else is to be seen. */
function usePart({ show, now, crowd }: Run, mine: Mine | null): Part {
  const [part, setPart] = useState(() => partOf(show, { now: now(), mine, crowd }));
  useEffect(() => {
    const look = () => { const next = partOf(show, { now: now(), mine, crowd }); setPart((before) => (same(before, next) ? before : next)); };
    look();
    const clock = setInterval(look, 100);
    return () => clearInterval(clock);
  }, [show, now, crowd, mine]);
  return part;
}

/** How far the scene is: a line that fills, one for each. */
function Line({ state, done, held }: { state: 'before' | 'now' | 'after'; done: number; held: boolean }) {
  const at = useSharedValue(state === 'before' ? 1 : done);
  useEffect(() => {
    if (state !== 'now') { cancelAnimation(at); at.value = state === 'before' ? 1 : 0; return; }
    at.value = done;
    if (!held) at.value = withTiming(1, { duration: (1 - done) * RECAP_SCENE_MS, easing: Easing.linear });
    return () => cancelAnimation(at);
  }, [at, state, done, held]);
  const style = useAnimatedStyle(() => ({ width: `${at.value * 100}%` }));
  return <View style={styles.line}><Animated.View style={[styles.filled, style]} /></View>;
}

function Lines({ run, scene, mine }: { run: Run; scene: number; mine: Mine | null }) {
  const { show, now, crowd } = run;
  const [done, setDone] = useState(0);
  // Where it stands is read when the scene, or my finger on it, changes; from there the line runs by itself.
  useEffect(() => { const part = partOf(show, { now: now(), mine, crowd }); setDone(part.kind === 'scene' && part.scene === scene ? part.done : 0); }, [show, now, crowd, mine, scene]);
  return (
    <View style={styles.lines} pointerEvents="none">
      {show.facts.map((_, i) => <Line key={i} state={i < scene ? 'before' : i > scene ? 'after' : 'now'} done={i === scene ? done : 0} held={mine !== null && mine.held !== null} />)}
    </View>
  );
}

/** 3, 2, 1. */
function Digit({ left, size, ink }: { left: number; size: number; ink?: boolean }) {
  return <Animated.View key={left} entering={ZoomIn.duration(200)}><Words tone={ink ? 'ink' : 'gold'} center max={1} style={{ fontFamily: font.title, fontSize: size, lineHeight: size * 1.15 }}>{left}</Words></Animated.View>;
}

const POSES: readonly { pose: PhotoPose; icon: IconName }[] = [{ pose: 'cam', icon: 'cam' }, { pose: 'avatar', icon: 'smile' }, { pose: 'out', icon: 'hide' }];

/** How do I want to be seen? Everybody answers for themselves, and until the click it can be changed. */
function Poses({ left, w, h, pose, mayCam, cam, me, onPose }: { left: number; w: number; h: number; pose: PhotoPose; mayCam: boolean; cam: string | null; me: Member | null; onPose(pose: PhotoPose): void }) {
  const some = POSES.filter((p) => p.pose !== 'cam' || mayCam);
  const low = h < 150;
  const high = Math.min(h * 0.52, 190);
  const wide = Math.min((w - 24 - 10 * (some.length - 1)) / some.length, high * 1.5);
  const inside = high - (low ? 10 : 34);
  return (
    <View style={styles.poses}>
      <View accessible accessibilityLiveRegion="polite" accessibilityLabel={t('recap.photo.in', { n: left > 5 ? 10 : 5 })}><Words kind="bold" tone="gold" center lines={1} max={1.2}>{t('recap.photo.in', { n: left })}</Words></View>
      <View style={styles.tiles} accessibilityRole="radiogroup" accessibilityLabel={t('recap.photo.how')}>
        {some.map(({ pose: one, icon }) => {
          const on = one === pose;
          return (
            <Pressable key={one} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${t(`recap.pose.${one}`)}. ${t(`recap.pose.${one}.body`)}`} onPress={() => { feel('tick'); onPose(one); }} style={({ pressed }) => [styles.tile, { width: wide, height: high }, on && styles.chosen, pressed && styles.pressed]}>
              <View pointerEvents="none" style={styles.see}>
                {one === 'cam' && cam
                  ? <View style={{ width: inside * 0.84, height: inside }}><Suspense fallback={null}><Picture at={cam} mirror={false} /></Suspense></View>
                  : one === 'avatar' && me ? <Face avatar={me.avatar} name={me.name} size={inside * 0.86} /> : <Icon name={icon} size={inside * 0.6} tint={on ? color.gold : color.soft} />}
              </View>
              {on && <View pointerEvents="none" style={styles.tick}><Icon name="check" size={14} tint={color.ink} /></View>}
              {!low && <Words kind="smallStrong" tone={on ? 'gold' : 'cream'} center lines={1} max={1.2}>{t(`recap.pose.${one}`)}</Words>}
            </Pressable>
          );
        })}
      </View>
      {h >= 180 && <Words kind="smallest" tone="soft" center lines={2} max={1.1}>{t(`recap.pose.${pose}.body`)}</Words>}
    </View>
  );
}

/** The last seconds before the click, on the cinema's own screen: no face is covered. */
function Smile({ left, people, w, h }: { left: number; people: number; w: number; h: number }) {
  const k = Math.min(w / FRAME_W, h / FRAME_H);
  const screen = premiereScreen(people);
  const high = screen.h * k;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none" accessible accessibilityLiveRegion="assertive" accessibilityLabel={t('recap.photo.smile')}>
      <View style={[styles.screen, { left: (w - FRAME_W * k) / 2 + screen.x * k, top: (h - FRAME_H * k) / 2 + screen.y * k, width: screen.w * k, height: high, gap: high * 0.24 }]}>
        <Words tone="ink" max={1} lines={1} style={{ fontFamily: font.title, fontSize: high * 0.4, lineHeight: high * 0.54 }}>{t('recap.photo.smile')}</Words>
        <Digit left={left} size={high * 0.74} ink />
      </View>
    </View>
  );
}

/** White for a moment: the click. */
function Flash() {
  const calm = useReducedMotion();
  const at = useSharedValue(calm ? 0 : 0.95);
  useEffect(() => { at.value = withTiming(0, { duration: 520 }); }, [at]);
  const style = useAnimatedStyle(() => ({ opacity: at.value }));
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.flash, style]} />;
}

/** The photo with what can be done with it. */
function Taken({ shot, place, again, onAgain, onSay }: { shot: Shot; place: Rect; again: boolean; onAgain(): void; onSay(words: string): void }) {
  const { sheet, share, save } = usePrint(shot, onSay);
  const reads = useReader();
  const [touched, setTouched] = useState({ on: true, n: 0 });
  useEffect(() => {
    if (!touched.on) return;
    const wait = setTimeout(() => setTouched((now) => ({ ...now, on: false })), STAY_MS);
    return () => clearTimeout(wait);
  }, [touched]);
  const shown = touched.on || reads;
  const width = Math.min(place.w, (place.h * 16) / 9);
  const stay = (act: () => void) => () => { setTouched((now) => ({ on: true, n: now.n + 1 })); act(); };
  return (
    <>
      <GroupPhoto shot={shot} width={width} />
      <Flash key={shot.take} />
      <Pressable accessible accessibilityRole="image" accessibilityLabel={photoSaid(shot)} style={StyleSheet.absoluteFill} onPress={() => setTouched((now) => ({ on: !now.on, n: now.n + 1 }))} />
      {shown && (
        <Animated.View entering={FadeIn.duration(140)} exiting={FadeOut.duration(180)} pointerEvents="box-none" style={[styles.foot, place.h >= EDGE && styles.edge]}>
          <Round look="raise" icon="share" label={t('recap.photo.share')} onPress={stay(share)} />
          {save && <Round look="raise" icon="save" label={t('recap.photo.save')} onPress={stay(save)} />}
          {again && <Round look="raise" icon="snap" label={t('recap.photo.again')} onPress={stay(onAgain)} />}
        </Animated.View>
      )}
      {sheet}
    </>
  );
}

export interface RecapPlaceProps extends Pick<Recaps, 'pose' | 'mayCam' | 'shot' | 'onPose' | 'onTake'> { run: Run; place: Rect; me: Member | null; /** My own camera. */ cam: string | null; onAgain(): void; onSay(words: string): void }

/**
 * The evening's recap where the video stands otherwise (card APP45). The video is gone meanwhile, so nothing of ours lies
 * over YouTube's player. It goes on by itself, with the room; a tap goes on or back only for me, a resting finger holds it.
 */
export const RecapPlace = (props: RecapPlaceProps) => <OnDark value><Stage {...props} /></OnDark>;

function Stage({ run, place, me, cam, pose, mayCam, shot, onPose, onTake, onAgain, onSay }: RecapPlaceProps) {
  const { show, by, now } = run;
  const [mine, setMine] = useState<Mine | null>(null);
  const part = usePart(run, mine);
  const { w, h } = place;

  // While everybody smiles the picture is taken anew every second; the last one counts.
  const beat = part.kind === 'smile' ? part.left : part.kind === 'photo' ? 0 : null;
  const take = part.kind === 'photo' ? part.take : show.photo?.take ?? 1;
  const first = useRef(true);
  useEffect(() => {
    if (beat === null) return;
    onTake(take, beat === 0);
    if (!first.current || beat !== 0) feel('tick');
    first.current = false;
  }, [beat, take, onTake]);

  // "One more" can be asked for some time after the last click, not at once.
  const [again, setAgain] = useState(false);
  const taken = show.photo ? shotAt(show.photo) : 0;
  const mayAgain = part.kind === 'photo' && show.photo?.take === part.take && part.take < PHOTO_TAKES;
  useEffect(() => {
    setAgain(false);
    if (!mayAgain) return;
    const wait = setTimeout(() => setAgain(true), Math.max(0, taken + PHOTO_AGAIN_GAP_MS / 4 - now()));
    return () => clearTimeout(wait);
  }, [mayAgain, taken, now]);

  if (part.kind === 'photo' || part.kind === 'smile') {
    return (
      <View style={[styles.place, styles.middle]}>
        {!shot && <BackDrop kind="poster" w={w} h={h} emoji="" recap={show.recap} />}
        {shot && (part.kind === 'photo' && shot.done
          ? <Taken shot={shot} place={place} again={again} onAgain={onAgain} onSay={onSay} />
          : <GroupPhoto shot={shot} width={Math.min(w, (h * 16) / 9)} />)}
        {part.kind === 'smile' && <Smile left={part.left} people={shot?.people.length ?? 0} w={w} h={h} />}
      </View>
    );
  }
  if (part.kind === 'ready') {
    return (
      <View style={styles.place}>
        <BackDrop kind="poster" w={w} h={h} emoji="" recap={show.recap} />
        <Poses left={part.left} w={w} h={h} pose={pose} mayCam={mayCam} cam={cam} me={me} onPose={onPose} />
      </View>
    );
  }
  if (part.kind === 'count') {
    return (
      <View style={styles.place}>
        <BackDrop kind="poster" w={w} h={h} emoji="" recap={show.recap} />
        <View style={[StyleSheet.absoluteFill, styles.middle]} accessible accessibilityLiveRegion="polite" accessibilityLabel={t('recap.title')}>
          <Words kind="bold" center lines={1} max={1.2}>{t('recap.title')}</Words>
          <Digit left={part.left} size={Math.min(110, h * 0.42)} />
          {by && <Words kind="small" tone="soft" center lines={1} max={1.2}>{t('recap.by', { name: by.name })}</Words>}
        </View>
      </View>
    );
  }
  const fact = show.facts[part.scene]!;
  const sign = signOf(fact, show.recap);
  const last = fact.kind === 'summary';
  // Room under the sign for what moves there; the numbers at the end need more of it.
  const [high, wide] = last ? [h * 0.8, Math.min(w * 0.88, h * 1.75)] : [h * 0.62, Math.min(w * 0.78, h * 1.5)];
  const step = (way: 1 | -1) => { feel('tick'); setMine(gone(part, way, show.facts.length, now())); };
  const half = (way: 1 | -1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(way === 1 ? 'recap.next' : 'recap.before')}
      style={styles.half}
      delayLongPress={220}
      onPress={() => step(way)}
      onLongPress={() => { const at = now(); const here = partOf(show, { now: at, mine, crowd: run.crowd }); if (here.kind === 'scene') setMine(holding(here, at)); }}
      onPressOut={() => setMine((held) => (held && held.held !== null ? letGo(held, now()) : held))}
    />
  );
  return (
    <View style={styles.place}>
      <Animated.View key={`back${part.scene}`} entering={FadeIn.duration(280)} exiting={FadeOut.duration(280)} style={StyleSheet.absoluteFill}>
        <BackDrop kind={backOf(fact)} w={w} h={h} emoji={sign.emoji ?? (fact.kind === 'emoji' ? fact.emoji : '🎉')} recap={show.recap} />
      </Animated.View>
      <View style={[StyleSheet.absoluteFill, styles.middle, { paddingTop: last ? 10 : 0, paddingBottom: last ? 0 : h * 0.13 }]}>
        <Animated.View key={part.scene} entering={ZoomIn.duration(260)}><SignBoard sign={sign} w={wide} h={high} numbers={last ? numbersOf(show.recap) : null} /></Animated.View>
      </View>
      <View style={[StyleSheet.absoluteFill, styles.halves]}>{half(-1)}{half(1)}</View>
      <Lines run={run} scene={part.scene} mine={mine} />
    </View>
  );
}

const styles = sheet(() => ({
  place: { flex: 1, backgroundColor: color.night, overflow: 'hidden' },
  middle: { alignItems: 'center', justifyContent: 'center' },
  lines: { position: 'absolute', left: 10, right: 10, top: 6, flexDirection: 'row', gap: 4 },
  line: { flex: 1, height: 3, borderRadius: 2, backgroundColor: color.seam, overflow: 'hidden' },
  filled: { height: 3, backgroundColor: color.cream },
  halves: { flexDirection: 'row' },
  half: { flex: 1 },
  poses: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 12 },
  tiles: { flexDirection: 'row', gap: 10 },
  tile: { borderRadius: 18, borderWidth: 3, borderColor: color.seam, backgroundColor: color.raise, alignItems: 'center', justifyContent: 'center', gap: 2, padding: 3, paddingBottom: 7 },
  chosen: { borderColor: color.gold },
  pressed: { opacity: 0.8 },
  see: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  flash: { backgroundColor: color.white },
  screen: { position: 'absolute', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', borderRadius: 3, backgroundColor: color.cream },
  tick: { position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: color.gold },
  foot: { position: 'absolute', right: 8, bottom: 8, flexDirection: 'row', gap: 8 },
  edge: { right: 6, top: 8, bottom: undefined, flexDirection: 'column', gap: 6 },
}));
