import { useEffect } from 'react';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { beam, torch as stops, worn } from './theme.ts';
import { NEAR, torchOf } from './torch-shape.ts';

/** What floats in the light: from its middle, in face widths, and how large. It stands still, a phone in a quiet room draws nothing. */
const DUST = [[-0.16, -0.67, 2], [0.1, -0.56, 1.5], [-0.39, -0.35, 2], [0.34, -0.4, 2], [-0.7, -0.03, 2], [0.72, -0.15, 1.5], [0.66, 0.26, 2], [-0.82, 0.33, 1.5], [-0.61, 0.65, 2], [0.84, 0.5, 1.5]] as const;

/** The way down from the film: thin cones in each other, so that their edge is soft without a blur (a phone would work hard for one). */
const CONES = Array.from({ length: 16 }, (_, i) => 0.12 + (0.88 * i) / 15);

/** The light of a torch on a face of `size` whose middle is `down` under the film's lower edge. Only a drawing; it begins at that edge and never lies on the film. `pool`: only where it ends, without its way. */
export function Torch({ size, down, reach = 1, pool }: { size: number; down: number; reach?: number; pool?: boolean }) {
  const { width, height, x, y, rx, ry } = torchOf(size, down, reach);
  const far = !pool && y > size * 0.6;
  return (
    <Svg width={width} height={height} accessible={false}>
      <Defs>
        <RadialGradient id="torch" cx="50%" cy="50%" rx="50%" ry="50%">
          {stops.map(([at, tint, strong]) => <Stop key={at} offset={at} stopColor={tint} stopOpacity={strong} />)}
        </RadialGradient>
        <LinearGradient id="way" x1="0" y1="0" x2="0" y2={y} gradientUnits="userSpaceOnUse">
          <Stop offset={0} stopColor={beam.core} stopOpacity={0.14} />
          <Stop offset={0.5} stopColor={beam.warm} stopOpacity={0.075} />
          <Stop offset={1} stopColor={beam.edge} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      {far && CONES.map((part) => <Path key={part} d={`M${x - size * 0.3 * part} 0H${x + size * 0.3 * part}L${x + size * 0.95 * part} ${y}H${x - size * 0.95 * part}z`} fill="url(#way)" />)}
      <Ellipse cx={x} cy={y} rx={rx} ry={ry} fill="url(#torch)" />
      {far && size > 60 && DUST.map(([dx, dy, r], i) => <Circle key={i} cx={x + dx * size} cy={y + dy * size} r={r} fill={beam.core} opacity={0.45 + (i % 3) * 0.15} />)}
    </Svg>
  );
}

/** How high the waiting light is, its glow included. */
const REST = 30;

/** The light at rest: a thin line under the film and what falls from it. By day nobody sees it. */
function Line({ width }: { width: number }) {
  if (worn.light()) return null;
  return (
    <Svg width={width} height={REST} accessible={false}>
      <Defs>
        <LinearGradient id="line" x1="0" y1="0" x2="1" y2="0">
          <Stop offset={0} stopColor={beam.warm} stopOpacity={0} />
          <Stop offset={0.3} stopColor={beam.warm} stopOpacity={0.85} />
          <Stop offset={0.5} stopColor={beam.core} stopOpacity={0.9} />
          <Stop offset={0.7} stopColor={beam.warm} stopOpacity={0.85} />
          <Stop offset={1} stopColor={beam.warm} stopOpacity={0} />
        </LinearGradient>
        <RadialGradient id="fall" cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset={0} stopColor={beam.warm} stopOpacity={0.42} />
          <Stop offset={0.5} stopColor={beam.edge} stopOpacity={0.15} />
          <Stop offset={1} stopColor={beam.edge} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={width / 2} cy={2} rx={width / 2} ry={REST - 2} fill="url(#fall)" />
      <Rect x={0} y={1} width={width} height={3} rx={1.5} fill="url(#line)" />
    </Svg>
  );
}

/** The light on one of the faces under each other, from `left`; `y` = the middle of that face, `null` = on nobody. It goes along them, only as far as the names beside them. */
export function Pool({ x, y, size }: { x: number; y: number | null; size: number }) {
  const still = useReducedMotion();
  const { rx, ry } = torchOf(size, 0, NEAR.reach);
  const at = useSharedValue(y ?? 0);
  const on = useSharedValue(y === null ? 0 : 1);
  const lit = y !== null;
  useEffect(() => { if (y !== null) at.value = still ? y : withTiming(y, { duration: 280, easing: Easing.out(Easing.cubic) }); }, [at, y, still]);
  useEffect(() => { on.value = withTiming(lit ? 1 : 0, { duration: lit ? 220 : 450 }); }, [on, lit]);
  const style = useAnimatedStyle(() => ({ opacity: on.value, transform: [{ translateY: at.value - ry }] }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x - rx, top: 0 }, style]}><Torch size={size} down={ry} reach={NEAR.reach} pool /></Animated.View>;
}

/** The waiting line alone, over faces the light reaches without its way (`Pool`). */
export function Rest({ x, top, size, on }: { x: number; top: number; size: number; on: boolean }) {
  const line = Math.round(size * 1.45);
  const strong = useSharedValue(on ? 1 : 0);
  useEffect(() => { strong.value = withTiming(on ? 1 : 0, { duration: on ? 450 : 220 }); }, [strong, on]);
  const style = useAnimatedStyle(() => ({ opacity: strong.value }));
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x - line / 2, top }, style]}><Line width={line} /></Animated.View>;
}

/**
 * The light of the room. `x`: the middle of the face it is on; `null` = nobody did anything, it waits as a line under the
 * film where it was last (`rest`: before it was anywhere). It goes over to the next face instead of jumping there.
 */
export function Light({ x, rest, top, size, down, reach = 1 }: { x: number | null; rest: number; /** The film's lower edge, from our place. */ top: number; size: number; down: number; reach?: number }) {
  const still = useReducedMotion();
  const { width } = torchOf(size, down, reach);
  const line = Math.round(size * 1.45);
  const at = useSharedValue(x ?? rest);
  const on = useSharedValue(x === null ? 0 : 1);
  const lit = x !== null;
  useEffect(() => { if (x !== null) at.value = still ? x : withTiming(x, { duration: 280, easing: Easing.out(Easing.cubic) }); }, [at, x, still]);
  useEffect(() => { on.value = withTiming(lit ? 1 : 0, { duration: lit ? 220 : 450, easing: Easing.out(Easing.cubic) }); }, [on, lit]);
  const beam = useAnimatedStyle(() => ({ opacity: on.value, transform: [{ translateX: at.value - width / 2 }, { scaleY: still ? 1 : 0.06 + 0.94 * on.value }] }));
  const waits = useAnimatedStyle(() => ({ opacity: 1 - on.value, transform: [{ translateX: at.value - line / 2 }] }));
  const place = { position: 'absolute', left: 0, top, transformOrigin: 'top' } as const;
  return (
    <>
      <Animated.View pointerEvents="none" style={[place, waits]}><Line width={line} /></Animated.View>
      <Animated.View pointerEvents="none" style={[place, beam]}><Torch size={size} down={down} reach={reach} /></Animated.View>
    </>
  );
}
