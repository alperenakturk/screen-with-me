import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { Face } from '../../ui/face.tsx';
import { titleSize } from '../../ui/fit.ts';
import { Icon } from '../../ui/icon.tsx';
import { film as color, font, sheet } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import type { numbersOf, Sign } from './words.ts';
import { useWorn } from '../../ui/use-worn.ts';

/** The gold rim the bulbs sit in. */
const RIM = 13;

/** The bulbs run around the sign: every third is lit. */
function Bulbs({ w, h, group, at }: { w: number; h: number; group: number; at: SharedValue<number> }) {
  const style = useAnimatedStyle(() => ({ opacity: Math.floor(at.value) % 3 === group ? 1 : 0.32 }));
  const [across, down] = [Math.max(6, Math.round((w - RIM) / 16)), Math.max(3, Math.round((h - RIM) / 16))];
  const [dx, dy] = [(w - RIM) / across, (h - RIM) / down];
  const m = RIM / 2;
  const all: [number, number][] = [
    ...Array.from({ length: across }, (_, i): [number, number] => [m + i * dx, m]),
    ...Array.from({ length: down }, (_, i): [number, number] => [w - m, m + i * dy]),
    ...Array.from({ length: across }, (_, i): [number, number] => [w - m - i * dx, h - m]),
    ...Array.from({ length: down }, (_, i): [number, number] => [m, h - m - i * dy]),
  ];
  return (
    <Animated.View style={[StyleSheet.absoluteFill, style]} pointerEvents="none">
      <Svg width={w} height={h}>{all.map(([x, y], i) => i % 3 === group && <Circle key={i} cx={x} cy={y} r={3} fill={color.cream} />)}</Svg>
    </Animated.View>
  );
}

/** A cinema's sign with running lights. */
const Frame = memo(function Frame({ w, h }: { w: number; h: number }) {
  useWorn();
  const calm = useReducedMotion();
  const at = useSharedValue(0);
  useEffect(() => {
    if (calm) return;
    at.value = withRepeat(withTiming(3, { duration: 960, easing: Easing.linear }), -1);
    return () => cancelAnimation(at);
  }, [at, calm]);
  return (
    <View style={[StyleSheet.absoluteFill, styles.frame]} pointerEvents="none">
      <View style={styles.board} />
      {[0, 1, 2].map((group) => <Bulbs key={group} w={w} h={h} group={group} at={at} />)}
    </View>
  );
});

export interface SignProps { sign: Sign; w: number; h: number; /** The evening in numbers, on the last one. */ numbers: ReturnType<typeof numbersOf> | null }

export function SignBoard({ sign, w, h, numbers }: SignProps) {
  const inside = { w: w - 2 * RIM - 20, h: h - 2 * RIM - 8 };
  // Everything on it grows with the place; the phone's large letters would not fit, so they count only a little.
  const k = Math.min(2, Math.max(0.62, inside.h / 98));
  const tiny = inside.h < 60;
  const face = sign.who && !tiny ? Math.round(inside.h * 0.44) : 0;
  const drawn = sign.kicker !== '' && [...sign.big].length <= 4 && !sign.who;
  // An emoji is taller than a letter of its size: with a number's line it loses its feet.
  const tall = drawn && /\p{Extended_Pictographic}/u.test(sign.big) ? 1.36 : 1.1;
  const lines = drawn || face || numbers ? 1 : 2;
  const big = titleSize(sign.big, inside.w - (face ? face + 12 : 0), { most: Math.round((tall > 1.2 ? 36 : drawn ? 46 : 32) * k), least: 15, lines, high: inside.h * 0.56, wide: 1 });
  const words = (size: number) => ({ fontSize: Math.max(11, size * k), lineHeight: Math.max(11, size * k) * 1.28 });
  return (
    <View style={{ width: w, height: h }} accessible accessibilityLiveRegion="polite" accessibilityLabel={[sign.kicker, sign.big, sign.sub, ...(numbers ?? []).map((n) => n.words)].filter(Boolean).join('. ')}>
      <Frame w={w} h={h} />
      <View style={styles.words} pointerEvents="none" importantForAccessibility="no-hide-descendants">
        {!tiny && <Words tone="gold" center lines={1} max={1.1} style={[styles.kicker, words(14)]}>{sign.kicker}</Words>}
        <View style={styles.row}>
          {face > 0 && sign.who && <Face avatar={sign.who.avatar} name={sign.who.name} size={face} lit />}
          <Words center lines={lines} max={1} style={[styles.big, { fontSize: big, lineHeight: big * tall }]}>{sign.big}</Words>
        </View>
        {numbers ? (
          <View style={styles.numbers}>
            {numbers.map((n) => (
              <View key={n.icon} style={[styles.number, { width: (inside.w - 8) / 2 }]}>
                <Icon name={n.icon} size={Math.max(13, 16 * k)} tint={color.gold} />
                <Words lines={1} max={1.1} style={[styles.count, words(14.5)]}>{n.words}</Words>
              </View>
            ))}
          </View>
        ) : sign.sub !== '' && <Words tone="soft" center lines={drawn || face ? 1 : 2} max={1.1} style={[styles.sub, words(14.5)]}>{sign.line ?? sign.sub}</Words>}
      </View>
    </View>
  );
}

const styles = sheet(() => ({
  frame: { borderRadius: 16, backgroundColor: color.gold },
  board: { position: 'absolute', left: RIM, top: RIM, right: RIM, bottom: RIM, borderRadius: 6, backgroundColor: color.night },
  words: { flex: 1, margin: RIM, paddingHorizontal: 10, paddingVertical: 4, alignItems: 'center', justifyContent: 'center', gap: 3 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, maxWidth: '100%' },
  kicker: { fontFamily: font.bold },
  big: { fontFamily: font.title, flexShrink: 1 },
  sub: { fontFamily: font.strong },
  numbers: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 8, rowGap: 1, marginTop: 2 },
  number: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  count: { fontFamily: font.strong, flexShrink: 1 },
}));
