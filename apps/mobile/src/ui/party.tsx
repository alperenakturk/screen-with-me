import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, LinearGradient, RadialGradient, Rect, Stop } from 'react-native-svg';
import { color, party } from './theme.ts';

/**
 * The room's party lights, as on the website (`ui/party.ts` there): soft coloured light behind everything, as if a mirror
 * ball turned in a dark cinema. Four gels wander along the edges and the ball's flecks pass by.
 * Calm on purpose (photosensitive epilepsy): one drift takes over 40 seconds, a colour ten or more to come or go, on and
 * off fade over six. "Reduce motion": a still glow. Never in front of a face, a word or the video.
 */
const FADE_MS = 6000;
/** A gel is drawn this small and then made large: a soft light loses nothing by it, and the phone keeps a small picture. */
const DRAWN = 128;
/** The flecks too: they are drawn at a third. */
const FLECKS = 3;
/** One turn of the ball: the flecks move on by one window. */
const TURN_S = 170;

/** Where each gel stands, where it goes (shares of the window), and how many seconds the way and its glow take. */
const GELS = [
  { tint: 'gold', x: 0.12, y: 0.44, dx: 0.5, dy: 0.05, way: 52, glow: 34, from: 0.3 },
  { tint: 'rose', x: 0.98, y: 0.5, dx: -0.06, dy: 0.3, way: 61, glow: 41, from: 0.8 },
  { tint: 'teal', x: 0.02, y: 0.96, dx: 0.05, dy: -0.34, way: 58, glow: 37, from: 0.55 },
  { tint: 'plum', x: 0.92, y: 1.02, dx: -0.5, dy: -0.03, way: 47, glow: 44, from: 0.1 },
] as const;

/** There and back again without end, begun somewhere on the way. */
function useSwing(seconds: number, from: number, still: boolean) {
  const at = useSharedValue(still ? 0.6 : from);
  useEffect(() => {
    if (still) return;
    const easing = Easing.inOut(Easing.sin);
    // First the rest of the way, then the whole way again and again.
    at.value = withSequence(withTiming(1, { duration: (1 - from) * seconds * 1000, easing }), withRepeat(withTiming(0, { duration: seconds * 1000, easing }), -1, true));
  }, [at, seconds, from, still]);
  return at;
}

function Gel({ gel, width, height, still }: { gel: (typeof GELS)[number]; width: number; height: number; still: boolean }) {
  const way = useSwing(gel.way, gel.from, still);
  const glow = useSwing(gel.glow, 1 - gel.from, still);
  const scale = (0.95 * Math.max(width, height)) / DRAWN;
  const style = useAnimatedStyle(() => ({
    opacity: 0.45 + 0.55 * glow.value,
    transform: [{ translateX: way.value * gel.dx * width }, { translateY: way.value * gel.dy * height }, { scale }],
  }));
  const id = `gel-${gel.tint}`;
  return (
    <Animated.View style={[styles.gel, { left: gel.x * width - DRAWN / 2, top: gel.y * height - DRAWN / 2 }, style]}>
      <Svg width={DRAWN} height={DRAWN}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={party[gel.tint]} stopOpacity={party.light[gel.tint]} />
            <Stop offset="0.28" stopColor={party[gel.tint]} stopOpacity={party.light[gel.tint] * 0.72} />
            <Stop offset="0.6" stopColor={party[gel.tint]} stopOpacity={party.light[gel.tint] * 0.3} />
            <Stop offset="1" stopColor={party[gel.tint]} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx={DRAWN / 2} cy={DRAWN / 2} r={DRAWN / 2} fill={`url(#${id})`} />
      </Svg>
    </Animated.View>
  );
}

const TINTS = ['lamp', 'amber', 'blush'] as const;
/** The rows a turning ball throws; the same spots every time, so what one person sees the others see too. */
const SPOTS = Array.from({ length: 7 }, (_, r) => Array.from({ length: 5 + (r % 2) }, (_, i) => {
  const count = 5 + (r % 2);
  // A little out of step, as the ball's own small mirrors are.
  const jitter = Math.sin(r * 12.9 + i * 78.2);
  return {
    x: ((i + (r % 2) / 2 + jitter * 0.22 + 1) % count) / count,
    y: (r + 0.5) / 7 + Math.cos(r * 4.1 + i * 9.7) * 0.035,
    size: 0.8 + 0.5 * Math.abs((r + 0.5) / 7 - 0.5) + 0.3 * Math.abs(jitter),
    light: 0.55 + 0.45 * Math.abs(Math.sin(r * 3.7 + i * 2.3)),
    tint: TINTS[(r * 2 + i) % TINTS.length]!,
  };
})).flat();

/** Two windows wide with the same spots in both halves, so moving on by one half never shows a seam. */
function Flecks({ width, height }: { width: number; height: number }) {
  const turn = useSharedValue(0);
  useEffect(() => { turn.value = withRepeat(withTiming(1, { duration: TURN_S * 1000, easing: Easing.linear }), -1); }, [turn]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: -turn.value * width }, { scale: FLECKS }] }));
  const [w, h] = [width / FLECKS, height / FLECKS];
  const large = 0.07 * Math.min(w, h * 0.6);
  return (
    <Animated.View style={[styles.flecks, { width: 2 * w, height: h, opacity: party.fleck }, style]}>
      <Svg width={2 * w} height={h}>
        <Defs>
          {TINTS.map((tint) => (
            <RadialGradient key={tint} id={`fleck-${tint}`} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={party[tint]} />
              <Stop offset="0.4" stopColor={party[tint]} stopOpacity={0.72} />
              <Stop offset="0.75" stopColor={party[tint]} stopOpacity={0.2} />
              <Stop offset="1" stopColor={party[tint]} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        {[-1, 0, 1, 2].flatMap((half) => SPOTS.map((spot, i) => (
          <Ellipse key={`${half}-${i}`} cx={(spot.x + half) * w} cy={spot.y * h} rx={large * spot.size} ry={large * spot.size * 0.72} opacity={spot.light} fill={`url(#fleck-${spot.tint})`} />
        )))}
      </Svg>
    </Animated.View>
  );
}

/** `dim`: the video is paused, the lamp goes down a little with it. */
export function PartyLights({ on, dim, width, height }: { on: boolean; dim: boolean; width: number; height: number }) {
  const still = useReducedMotion();
  const [there, setThere] = useState(on);
  const light = useSharedValue(0);
  useEffect(() => {
    if (on) setThere(true);
    light.value = withTiming(on ? (dim ? 0.6 : 1) : 0, { duration: FADE_MS, easing: Easing.linear });
    if (on) return;
    const gone = setTimeout(() => setThere(false), FADE_MS + 200);
    return () => clearTimeout(gone);
  }, [on, dim, light]);
  const style = useAnimatedStyle(() => ({ opacity: light.value }));
  if (!there) return null;
  return (
    <Animated.View style={[styles.all, { width, height }, style]} pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants">
      {GELS.map((gel) => <Gel key={gel.tint} gel={gel} width={width} height={height} still={still} />)}
      {!still && <Flecks width={width} height={height} />}
    </Animated.View>
  );
}

/** The mirror ball beside the switch; in the lamp's colours while the lights are on. */
export function Ball({ on, size = 26 }: { on: boolean; size?: number }) {
  const lines = [5, 9.5, 14.5, 19];
  return (
    <View pointerEvents="none">
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Defs>
          <LinearGradient id={`ball-${on}`} x1="0" y1="0" x2="1" y2="1">
            {(on ? [party.gold, party.rose, party.plum, party.teal] : [color.soft, color.line]).map((tint, i, all) => <Stop key={tint} offset={i / (all.length - 1)} stopColor={tint} />)}
          </LinearGradient>
        </Defs>
        <Circle cx={12} cy={12} r={10} fill={`url(#ball-${on})`} />
        {lines.map((y) => <Rect key={`y${y}`} x={12 - Math.sqrt(Math.max(0, 100 - (y - 12) ** 2))} y={y} width={2 * Math.sqrt(Math.max(0, 100 - (y - 12) ** 2))} height={0.8} fill={color.ink} opacity={0.45} />)}
        {[3.4, 7].map((rx) => <Ellipse key={rx} cx={12} cy={12} rx={rx} ry={10} fill="none" stroke={color.ink} strokeWidth={0.8} opacity={0.45} />)}
        <Circle cx={8.6} cy={7.6} r={1.7} fill={color.white} opacity={0.9} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  all: { position: 'absolute', left: 0, top: 0, overflow: 'hidden' },
  gel: { position: 'absolute', width: DRAWN, height: DRAWN },
  flecks: { position: 'absolute', left: 0, top: 0, transformOrigin: 'top left' },
});
