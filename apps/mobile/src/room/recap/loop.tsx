import { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { cancelAnimation, Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';

export type Way = 'fall' | 'rise' | 'jump' | 'turn' | 'back' | 'twinkle' | 'sway';

/**
 * One thing that moves behind the sign, over and over. `far`: how many points it travels. With the phone's "less motion"
 * it stands where it looks best.
 */
export function Loop({ way, ms, delay = 0, far = 0, style, children }: { way: Way; ms: number; delay?: number; far?: number; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const calm = useReducedMotion();
  const at = useSharedValue(calm ? 0.45 : 0);
  useEffect(() => {
    if (calm) return;
    const both = way === 'twinkle' || way === 'sway' || way === 'jump';
    at.value = withDelay(delay, withRepeat(withTiming(1, { duration: ms, easing: both ? Easing.inOut(Easing.quad) : Easing.linear }), -1, both));
    return () => cancelAnimation(at);
  }, [at, calm, way, ms, delay]);
  const moved = useAnimatedStyle(() => {
    const t = at.value;
    switch (way) {
      case 'fall': return { transform: [{ translateY: interpolate(t, [0, 1], [-far * 0.2, far * 1.05]) }, { rotate: `${interpolate(t, [0, 1], [-24, 24])}deg` }] };
      case 'rise': return { opacity: interpolate(t, [0, 0.12, 0.75, 1], [0, 1, 1, 0]), transform: [{ translateY: interpolate(t, [0, 1], [0, -far]) }] };
      case 'jump': return { transform: [{ translateY: interpolate(t, [0, 1], [0, -far]) }, { rotate: `${t * 70}deg` }] };
      case 'turn': return { transform: [{ rotate: `${t * 360}deg` }] };
      case 'back': return { transform: [{ rotate: `${-t * 360}deg` }] };
      case 'twinkle': return { opacity: interpolate(t, [0, 1], [0.25, 1]) };
      case 'sway': return { transform: [{ translateY: interpolate(t, [0, 1], [0, -far]) }] };
    }
  });
  return <Animated.View pointerEvents="none" style={[style, moved]}>{children}</Animated.View>;
}
