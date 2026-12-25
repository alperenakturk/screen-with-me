import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Image, StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { thumbnail } from '../pictures.ts';

/** Where the window looks, on its way from page to page, and how far a finger pulls it. */
export interface Turning { look: SharedValue<number>; pull: SharedValue<number>; still: boolean }

export const SLIDE = { duration: 260, easing: Easing.out(Easing.cubic) };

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
    look.value = slides ? withTiming(at, SLIDE) : at;
    pull.value = slides ? withTiming(0, SLIDE) : 0;
  }, [at, still, look, pull]);
  return useMemo(() => ({ look, pull, still }), [look, pull, still]);
}

/** One page in the window. At rest the one in sight is moved by nothing, whatever the window's height. */
export function Leaf({ page, height, turning: { look, pull }, children }: { page: number; height: number; turning: Turning; children: ReactNode }) {
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: (page - look.value) * height + pull.value }] }));
  return <Animated.View style={[StyleSheet.absoluteFill, style]}>{children}</Animated.View>;
}

/** YouTube's own picture of a Short. The Short stands upright in its middle: filling the page shows just that. */
export function Still({ video }: { video: string }) {
  return <Image source={{ uri: thumbnail(video, 'hq') }} style={StyleSheet.absoluteFill} resizeMode="cover" fadeDuration={0} accessible={false} />;
}
