import type { Member } from '@swm/shared/protocol';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { color, sheet } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { thumbnail } from '../pictures.ts';
import { t } from '../../texts/index.ts';
import { seams, type Pages, type Seam } from './pages.ts';
import { broughtWords } from './pill.ts';

/** Where the window looks, on its way from page to page, and how far a finger pulls it. */
export interface Turning { look: SharedValue<number>; pull: SharedValue<number>; still: boolean }

/** A page the finger lets go of slips back. */
export const SLIDE = { duration: 260, easing: Easing.out(Easing.cubic) };
/** The roll turns on by one ticket. It slows down while the strip between the two is at the window's edge, so the name on it can be read. */
const ROLL = { duration: 620, easing: Easing.out(Easing.cubic) };
/** The strip between two Shorts of the roll. */
const SEAM = 44;

/** The window goes to page `at`. One page is a slide, further is a jump; with "reduce motion" everything is. */
export function useTurning(at: number): Turning {
  const still = useReducedMotion();
  const look = useSharedValue(at);
  const pull = useSharedValue(0);
  const before = useRef(at);
  useEffect(() => {
    if (before.current === at) return;
    const slides = !still && Math.abs(before.current - at) === 1;
    before.current = at;
    look.value = slides ? withTiming(at, ROLL) : at;
    pull.value = slides ? withTiming(0, ROLL) : 0;
  }, [at, still, look, pull]);
  return useMemo(() => ({ look, pull, still }), [look, pull, still]);
}

/** How far a page, or what is `off` it, lies from the window. */
const useLies = (page: number, height: number, { look, pull }: Turning, off = 0) => useAnimatedStyle(() => ({ transform: [{ translateY: (page - look.value) * (height + SEAM) + off + pull.value }] }));

/** One page in the window. At rest the one in sight is moved by nothing, whatever the window's height. */
export function Leaf({ page, height, turning, children }: { page: number; height: number; turning: Turning; children: ReactNode }) {
  return <Animated.View style={[StyleSheet.absoluteFill, useLies(page, height, turning)]}>{children}</Animated.View>;
}

const said = (who: Seam['who'], me: string | null): string | null => (who === 'over' ? t('shorts.over') : who === 'host' ? t('shorts.host') : broughtWords(who, me));

/** The roll's perforated strips over the window's page and under it, with who turned it. They lie between the pages, never on one. */
export function Roll({ pages, me, mine, waits, width, height, turning }: { pages: Pages; me: string | null; mine: Member | null; waits: boolean; width: number; height: number; turning: Turning }) {
  const [rests, setRests] = useState(pages.at);
  useEffect(() => {
    const timer = setTimeout(() => setRests(pages.at), ROLL.duration + 60);
    return () => clearTimeout(timer);
  }, [pages.at]);
  return seams(pages, rests !== pages.at, mine, waits).map(({ page, who }) => <Perforation key={page} page={page} words={said(who, me)} width={width} height={height} turning={turning} />);
}

/** A piece of the dotted line, beginning at its outer end: as many whole dots as fit; the others wrap out of sight. */
const Dots = ({ width, side }: { width: number; side: 'left' | 'right' | 'middle' }) => (
  <View style={[styles.dots, styles[side]]}>{Array.from({ length: Math.ceil(width / 11) }, (_, i) => <View key={i} style={styles.dot} />)}</View>
);
function Perforation({ page, words, width, height, turning }: { page: number; words: string | null; width: number; height: number; turning: Turning }) {
  return (
    <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.seam, useLies(page, height, turning, -SEAM)]}>
      <View style={[styles.notch, styles.near]} />
      <View style={[styles.notch, styles.far]} />
      {words ? (
        <>
          <Dots width={width / 2} side="left" />
          <Words kind="bold" lines={1} least={0.75} max={1.2} style={styles.who}>{words}</Words>
          <Dots width={width / 2} side="right" />
        </>
      ) : <Dots width={width} side="middle" />}
    </Animated.View>
  );
}

/** YouTube's own picture of a Short. The Short stands upright in its middle: filling the page shows just that. */
export function Still({ video }: { video: string }) {
  return <Image source={{ uri: thumbnail(video, 'hq') }} style={StyleSheet.absoluteFill} resizeMode="cover" fadeDuration={0} accessible={false} />;
}

const styles = sheet(() => ({
  seam: { position: 'absolute', left: 0, right: 0, top: 0, height: SEAM, paddingHorizontal: 21, flexDirection: 'row', alignItems: 'center', backgroundColor: color.night },
  notch: { position: 'absolute', top: SEAM / 2 - 9, width: 18, height: 18, borderRadius: 9, backgroundColor: color.amber },
  near: { left: -9 },
  far: { right: -9 },
  // The words take what they need, the dotted lines share the rest: no measuring, so the line never runs through a new name.
  // What is left over goes between the dots, so the line begins and ends at the same distance everywhere. One point of air: a round end on the edge would be cut.
  dots: { flex: 1, minWidth: 8, height: 3, paddingHorizontal: 1, flexWrap: 'wrap', columnGap: 5, justifyContent: 'space-between', overflow: 'hidden' },
  left: { flexDirection: 'row' },
  middle: { flexDirection: 'row' },
  right: { flexDirection: 'row-reverse' },
  dot: { width: 6, height: 3, borderRadius: 1.5, backgroundColor: color.amber },
  who: { flexShrink: 1, marginHorizontal: 8 },
}));
