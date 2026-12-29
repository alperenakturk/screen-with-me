import type { Avatar } from '@swm/shared/protocol';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { t } from '../texts/index.ts';
import { Face } from './face.tsx';
import { Icon } from './icon.tsx';
import { color, sheet } from './theme.ts';
import { Words } from './words.tsx';

/** The little film on both screens takes this long, then it begins again. */
const FILM_MS = 14_000;

/** One phone, lying: the same film as on the other one, at the same place. `at`: how far the film is, 0 to 1. */
function Phone({ width, at, playing, tilt, who, pressed, say, onPress }: {
  width: number; at: SharedValue<number>; playing: boolean; tilt: number; who: { name: string; avatar: Avatar | null }; pressed: boolean; say: string; onPress(): void;
}) {
  const height = Math.round(width * 0.58);
  const [w, h] = [width - 14, height - 14];
  const ground = h * 0.7;
  const moon = useAnimatedStyle(() => ({ transform: [{ translateX: (w - 26) * at.value }, { translateY: ground * (0.5 - 1.5 * at.value * (1 - at.value)) }] }));
  const line = useAnimatedStyle(() => ({ width: (w - 20) * at.value }));
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={say} onPress={onPress} style={{ width, height, transform: [{ rotate: `${tilt}deg` }] }}>
      <View style={[styles.phone, { borderRadius: width * 0.1 }]}>
        <View style={[styles.screen, { borderRadius: width * 0.06 }]}>
          <Svg width={w} height={h} style={StyleSheet.absoluteFill} accessible={false}>
            <Defs><LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={color.top} /><Stop offset="1" stopColor={color.warm} /></LinearGradient></Defs>
            <Rect width={w} height={h} fill="url(#sky)" />
            {[[0.14, 0.2], [0.34, 0.1], [0.62, 0.17], [0.86, 0.09], [0.76, 0.32]].map(([x, y]) => <Circle key={x} cx={w * x!} cy={h * y!} r={1.3} fill={color.cream} />)}
          </Svg>
          <Animated.View style={[styles.moon, moon]} />
          <Svg width={w} height={h} style={StyleSheet.absoluteFill} accessible={false}>
            <Path d={`M0 ${ground}Q${w * 0.2} ${h * 0.44} ${w * 0.42} ${ground}T${w} ${h * 0.58}V${h}H0z`} fill={color.seatLow} />
            <Path d={`M0 ${h * 0.86}Q${w * 0.32} ${h * 0.62} ${w * 0.62} ${h * 0.82}T${w} ${h * 0.76}V${h}H0z`} fill={color.night} />
          </Svg>
          {!playing && <View style={styles.stopped}><View style={[styles.sign, { width: h * 0.5, height: h * 0.5 }]}><Icon name="pause" size={Math.round(h * 0.34)} /></View></View>}
          <View style={styles.line}><Animated.View style={[styles.done, line]} /></View>
        </View>
      </View>
      <View style={styles.face}><Face name={who.name} avatar={who.avatar} size={Math.round(width * 0.27)} edge={color.night} lit={pressed} /></View>
    </Pressable>
  );
}

/** What this is for, to be tried out: whoever is tapped stops the film, and it stops on both screens. */
export function SameMoment({ width, me }: { width: number; me: { name: string; avatar: Avatar | null } | null }) {
  const calm = useReducedMotion();
  const at = useSharedValue(0.3);
  const [playing, setPlaying] = useState(true);
  const [last, setLast] = useState<'you' | 'friend' | null>(null);
  useEffect(() => {
    if (calm || !playing) return;
    const from = at.value;
    // To the end of the film first, then from its beginning, over and over.
    at.value = withTiming(1, { duration: (1 - from) * FILM_MS, easing: Easing.linear }, (whole) => {
      if (!whole) return;
      at.value = 0;
      at.value = withRepeat(withTiming(1, { duration: FILM_MS, easing: Easing.linear }), -1);
    });
    return () => cancelAnimation(at);
  }, [at, calm, playing]);
  const press = (who: 'you' | 'friend') => { setPlaying(!playing); setLast(who); };
  const phone = Math.round(width * 0.47);
  const side = { width: phone, at, playing };
  return (
    <View style={{ width, gap: 10 }}>
      <View style={styles.pair}>
        <Phone {...side} tilt={-4} who={me ?? { name: t('ticket.you'), avatar: 'astronaut' }} pressed={last === 'you'} say={t('what.press.you')} onPress={() => press('you')} />
        <Phone {...side} tilt={4} who={{ name: '', avatar: me?.avatar === 'robot' ? 'wizard' : 'robot' }} pressed={last === 'friend'} say={t('what.press.friend')} onPress={() => press('friend')} />
      </View>
      <Words kind="smallStrong" tone="gold" center live>{t(last ? `what.${last}.${playing ? 'go' : 'stop'}` : 'what.try')}</Words>
    </View>
  );
}

const styles = sheet(() => ({
  pair: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 },
  phone: { flex: 1, backgroundColor: color.line, padding: 7 },
  screen: { flex: 1, overflow: 'hidden', backgroundColor: color.night },
  moon: { position: 'absolute', left: 0, top: 0, width: 26, height: 26, borderRadius: 13, backgroundColor: color.gold },
  stopped: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  sign: { borderRadius: 99, backgroundColor: color.night, alignItems: 'center', justifyContent: 'center' },
  line: { position: 'absolute', left: 10, right: 10, bottom: 8, height: 4, borderRadius: 2, backgroundColor: color.seam },
  done: { height: 4, borderRadius: 2, backgroundColor: color.gold },
  face: { position: 'absolute', left: -4, bottom: -10 },
}));
