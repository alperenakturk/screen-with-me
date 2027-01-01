import { View } from 'react-native';
import Animated, { useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import { useEffect } from 'react';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { Loop } from '../room/recap/loop.tsx';
import { useWorn } from './use-worn.ts';
import { beam, color } from './theme.ts';

const Ring = Animated.createAnimatedComponent(Circle);
/** In a field of 100. */
const R = 47;
const ROUND = 2 * Math.PI * R;

/** A record: what a song looks like while nobody has its video yet. It turns while something is looked for; the gold ring says how far that is. */
export function Record({ size, turning = false, share = null }: { size: number; turning?: boolean; share?: number | null }) {
  useWorn();
  const far = useSharedValue(share ?? 0);
  useEffect(() => { far.value = withTiming(share ?? 0, { duration: 300 }); }, [far, share]);
  const ring = useAnimatedProps(() => ({ strokeDashoffset: ROUND * (1 - far.value) }));
  const disc = (
    <Svg width={size} height={size} viewBox="0 0 100 100" accessible={false}>
      <Circle cx={50} cy={50} r={42} fill={color.night} stroke={color.line} strokeWidth={1.5} />
      {[36, 31, 26].map((r) => <Circle key={r} cx={50} cy={50} r={r} fill="none" stroke={color.raise} strokeWidth={1.6} />)}
      {/* The light on the grooves: without it nobody would see it turn. */}
      <G opacity={0.5}>
        <Path d="M50 50L24 18A41 41 0 0 1 40 10.200z" fill={color.soft} opacity={0.35} />
        <Path d="M50 50L76 82A41 41 0 0 1 60 89.800z" fill={color.soft} opacity={0.35} />
      </G>
      <Circle cx={50} cy={50} r={17} fill={color.gold} />
      <Path d="M46.500 57.500V43.500l10-2.500v12.500" fill="none" stroke={color.ink} strokeWidth={2.600} strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={44} cy={57.500} r={3} fill={color.ink} />
      <Circle cx={54} cy={54} r={3} fill={color.ink} />
    </Svg>
  );
  return (
    <View style={{ width: size, height: size }}>
      {turning ? <Loop way="turn" ms={2600}>{disc}</Loop> : disc}
      {share !== null && (
        <Svg width={size} height={size} viewBox="0 0 100 100" accessible={false} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
          <Circle cx={50} cy={50} r={R} fill="none" stroke={color.raise} strokeWidth={4} />
          <Ring cx={50} cy={50} r={R} fill="none" stroke={beam.warm} strokeWidth={4} strokeLinecap="round" strokeDasharray={[ROUND, ROUND]} animatedProps={ring} />
        </Svg>
      )}
    </View>
  );
}
