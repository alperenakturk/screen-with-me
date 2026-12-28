import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';
import { color, house } from './theme.ts';

/** They wait a moment, so a quick stop and start leaves the room dark, come up slowly and go down a little faster, as in a cinema. */
const [WAIT_MS, UP_MS, DOWN_MS] = [450, 1500, 900];
/** Drawn this small and then made large, like the party lights. */
const DRAWN = 128;

/** How far they are up, 0 to 1. It goes on from where it stands, so many pauses in a row never make it flicker. */
export function useHouse(on: boolean): SharedValue<number> {
  const still = useReducedMotion();
  const light = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    light.value = on
      ? withDelay(WAIT_MS, withTiming(1, { duration: still ? 0 : UP_MS, easing: Easing.out(Easing.quad) }))
      : withTiming(0, { duration: still ? 0 : DOWN_MS, easing: Easing.inOut(Easing.quad) });
  }, [on, still, light]);
  return light;
}

/** Two lamps on the walls beside the seats, behind everything; their light meets in the middle. `y`: how high they hang. */
export function HouseLights({ on, y, width, height }: { on: boolean; y: number; width: number; height: number }) {
  const light = useHouse(on);
  const [there, setThere] = useState(on);
  useEffect(() => {
    if (on) return setThere(true);
    const gone = setTimeout(() => setThere(false), DOWN_MS + 200);
    return () => clearTimeout(gone);
  }, [on]);
  const style = useAnimatedStyle(() => ({ opacity: light.value }));
  if (!there) return null;
  const size = Math.min(1.5 * width, 1.1 * height);
  return (
    <Animated.View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={[styles.all, { width, height }, style]}>
      {[0, width].map((x) => (
        <Svg key={x} width={DRAWN} height={DRAWN} style={[styles.lamp, { left: x - DRAWN / 2, top: y - DRAWN / 2, transform: [{ scale: size / DRAWN }] }]}>
          <Defs>
            <RadialGradient id="house" cx="50%" cy="50%" r="50%">
              {/* The lamp itself, at the very wall, where no word stands. */}
              <Stop offset="0" stopColor={color.gold} stopOpacity={0.8} />
              <Stop offset="0.02" stopColor={house.lamp} stopOpacity={0.5} />
              <Stop offset="0.055" stopColor={house.lamp} stopOpacity={house.light} />
              <Stop offset="0.35" stopColor={house.lamp} stopOpacity={house.light * 0.62} />
              <Stop offset="0.7" stopColor={house.lamp} stopOpacity={house.light * 0.2} />
              <Stop offset="1" stopColor={house.lamp} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={DRAWN / 2} cy={DRAWN / 2} r={DRAWN / 2} fill="url(#house)" />
        </Svg>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  all: { position: 'absolute', left: 0, top: 0, overflow: 'hidden' },
  lamp: { position: 'absolute' },
});
