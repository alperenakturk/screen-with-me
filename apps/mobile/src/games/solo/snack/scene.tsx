import { memo, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, View } from 'react-native';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect as Box, Stop } from 'react-native-svg';
import type { DecorId, PlaceId } from '@swm/shared/games/snack-bar';
import { at } from '../../../room/place.ts';
import { figures } from '../../../ui/pictures.ts';
import { Stub } from '../../../ui/stub.tsx';
import { paper, sheet } from '../../../ui/theme.ts';
import { Words } from '../../../ui/words.tsx';
import { SIGN, type SnackPlaces } from './snack-layout.ts';
import type { Guest, SnackState } from './snack-store.ts';
import { Coin, Stand } from './stands.tsx';
import { coins, say } from './words.ts';

/** Every cinema has a foyer in other colours: the wall above and below, the panels, the door's light. */
const WALLS: Record<PlaceId, readonly [string, string, string, string]> = {
  lobby: ['#4a1f45', '#7a2f4a', '#35163a', '#ff9a45'], 'drive-in': ['#12284a', '#2a4f6b', '#0f2038', '#ffb75e'], rooftop: ['#1b1a4d', '#4a3a80', '#171540', '#ff8f9a'],
  'art-house': ['#1d3b36', '#35645a', '#142b28', '#ffd98a'], seaside: ['#1b4560', '#3f7f8f', '#14344a', '#ffcf7a'], planetarium: ['#0f0f35', '#2b2668', '#0c0b28', '#a987ff'],
};

const Foyer = memo(function Foyer({ w, h, place, decor, lit }: { w: number; h: number; place: PlaceId; decor: string; lit: boolean }) {
  const [top, low, panel, glow] = WALLS[place];
  const has = (id: DecorId) => decor.split(' ').includes(id);
  const half = Math.min(w * 0.17, h * 0.36);
  const arch = h * 0.9 - half;
  const rail = h * 0.66;
  return (
    <Svg width={w} height={h} accessible={false}>
      <Defs>
        <LinearGradient id="snackWall" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={top} /><Stop offset="1" stopColor={low} /></LinearGradient>
        <LinearGradient id="snackHall" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={glow} /><Stop offset="1" stopColor="#ffd98a" /></LinearGradient>
      </Defs>
      <Box width={w} height={h} rx={12} fill="url(#snackWall)" />
      {Array.from({ length: Math.floor(w / 30) }, (_, i) => <Path key={i} d={`M${(i + 1) * 30} 0V${h}`} stroke="#fff" strokeWidth={1.2} opacity={0.045} />)}
      <Path d={`M0 ${rail}H${w}V${h}H0Z`} fill={panel} /><Path d={`M0 ${rail}H${w}`} stroke="#c98a5e" strokeWidth={3} />
      <Path d={`M${w / 2 - half - 9} ${h}V${h - arch}a${half + 9} ${half + 9} 0 0 1 ${2 * half + 18} 0V${h}Z`} fill="#120b2c" /><Path d={`M${w / 2 - half} ${h}V${h - arch}a${half} ${half} 0 0 1 ${2 * half} 0V${h}Z`} fill="url(#snackHall)" opacity={lit ? 1 : 0.35} />
      <G transform={`translate(${w * 0.85} 0)`}><Path d="M0 0V16" stroke="#120b2c" strokeWidth={3} /><Path d="M-17 32Q-15 14 0 14T17 32Z" fill={lit ? paper.gold : '#8a6a55'} />{lit && <Path d={`M-17 32H17L${w * 0.13} ${h}H${-w * 0.13}Z`} fill="#ffd98a" opacity={0.08} />}</G>
      {has('poster') && <G transform={`translate(${w * 0.665} ${h * 0.14})`}><Box width={h * 0.24} height={h * 0.34} rx={4} fill="#120b2c" /><Box x={4} y={4} width={h * 0.24 - 8} height={h * 0.34 - 8} rx={2} fill="#ff9a45" /></G>}
      {has('neon') && <G transform={`translate(${w * 0.04} ${h * 0.34}) scale(${h * 0.0042})`}><Path d="M12 24H44L40 58H16ZM12 24q-4-8 4-10q2-9 11-7q9-4 13 5q9 2 4 12M24 24v34M33 24v34" fill="none" stroke="#ff8fb4" strokeWidth={7} opacity={0.25} /><Path d="M12 24H44L40 58H16ZM12 24q-4-8 4-10q2-9 11-7q9-4 13 5q9 2 4 12M24 24v34M33 24v34" fill="none" stroke="#ffd3e0" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" /></G>}
      {has('marquee') && Array.from({ length: Math.floor(w / 24) }, (_, i) => <G key={i}><Circle cx={12 + i * 24} cy={h - 6} r={6.5} fill={paper.gold} opacity={0.18} /><Circle cx={12 + i * 24} cy={h - 6} r={3} fill={i % 2 ? '#fff0c4' : paper.gold} /></G>)}
      {has('rope') && [0.335, 0.665].map((x) => <G key={x}><Path d={`M${w * x} ${h * 0.52}V${h}`} stroke="#e0b060" strokeWidth={4} /><Circle cx={w * x} cy={h * 0.5} r={6} fill={paper.gold} /><Path d={`M${w * x} ${h * 0.56}Q${w * (x < 0.5 ? 0.17 : 0.83)} ${h * 0.82} ${w * (x < 0.5 ? 0 : 1)} ${h * 0.6}`} stroke="#b8475f" strokeWidth={7} fill="none" /></G>)}
    </Svg>
  );
});

/** Comes up behind the counter, or is simply there. */
function Person({ guest: { who, wish, key }, size, left, still, onServe }: { guest: Guest; size: number; left: number; still: boolean; onServe(key: number): void }) {
  const way = useRef(new Animated.Value(still ? 0 : 1)).current;
  useEffect(() => {
    if (still) return;
    const run = Animated.timing(way, { toValue: 0, duration: 340, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    run.start();
    return () => run.stop();
  }, [way, still]);
  const bubble = Math.max(38, size * 0.44);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={say('guest', { stand: say(`stand.${wish}`) })} onPress={() => onServe(key)} style={({ pressed }) => [styles.person, { left: left - size / 2, width: size + bubble * 0.5, height: size + 8 }, pressed && styles.pressed]}>
      <Animated.View style={{ transform: [{ translateY: way.interpolate({ inputRange: [0, 1], outputRange: [0, size] }) }] }}>
        <Image source={figures[who]} style={{ width: size, height: size, marginTop: 8 }} fadeDuration={0} accessible={false} />
        <View style={[styles.wish, { left: size * 0.68, width: bubble, height: bubble, borderRadius: bubble * 0.34 }]}><Stand id={wish} size={bubble * 0.72} /></View>
      </Animated.View>
    </Pressable>
  );
}

/** The foyer: the sign with my coins, and who stands at the counter. */
export function Scene({ places: { scene, guest, seats }, state: { save, rate, guests, company }, place, still, onServe }: { places: SnackPlaces; state: SnackState; place: PlaceId; still: boolean; onServe(key: number): void }) {
  return (
    <View style={[at(scene), styles.scene]}>
      <Foyer w={scene.w} h={scene.h} place={place} decor={save.decor.join(' ')} lit={company.others > 0} />
      {save.decor.includes('poster') && <View pointerEvents="none" style={{ position: 'absolute', left: scene.w * 0.665 + scene.h * 0.02, top: scene.h * 0.21 }}><Stub pose="happy" size={scene.h * 0.2} /></View>}
      {guests.map((g) => <Person key={g.key} guest={g} size={guest} left={seats[g.seat]!} still={still} onServe={onServe} />)}
      <View style={styles.sign} accessible accessibilityLabel={say('coins', { n: coins(save.coins), rate: coins(rate) })}>
        <Coin size={32} />
        <View><Words kind="name" max={1} lines={1} style={styles.sum}>{coins(save.coins)}</Words><Words kind="smallest" max={1} lines={1} style={styles.rate}>{say('rate', { n: coins(rate) })}</Words></View>
      </View>
    </View>
  );
}

/** "+12" goes up from where it was earned. */
export function Flying({ x, y, n }: { x: number; y: number; n: number }) {
  const way = useRef(new Animated.Value(0)).current;
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const run = Animated.timing(way, { toValue: 1, duration: 750, easing: Easing.out(Easing.quad), useNativeDriver: true });
    run.start(() => setGone(true));
    return () => run.stop();
  }, [way]);
  if (gone) return null;
  return (
    <Animated.View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.flying, { left: x - 50, top: y - 14, opacity: way.interpolate({ inputRange: [0, 0.6, 1], outputRange: [1, 1, 0] }), transform: [{ translateY: way.interpolate({ inputRange: [0, 1], outputRange: [0, -46] }) }] }]}>
      <View style={styles.gain}><Coin size={18} /><Words kind="smallStrong" max={1} tone="print">{`+${coins(n)}`}</Words></View>
    </Animated.View>
  );
}

const styles = sheet(() => ({
  scene: { overflow: 'hidden', borderTopLeftRadius: 12, borderTopRightRadius: 12 },
  person: { position: 'absolute', bottom: -4 },
  pressed: { opacity: 0.8 },
  wish: { position: 'absolute', top: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: '#4a3a80', borderWidth: 2, borderColor: paper.cream },
  sign: { position: 'absolute', left: 8, top: 6, minWidth: SIGN.w, height: SIGN.h, flexDirection: 'row', alignItems: 'center', gap: 7, paddingLeft: 7, paddingRight: 12, borderRadius: 10, backgroundColor: '#120b2c', borderWidth: 2, borderColor: '#c98a5e' },
  sum: { color: paper.cream, fontSize: 21, lineHeight: 25 },
  rate: { color: paper.gold, lineHeight: 17 },
  flying: { position: 'absolute', width: 100, alignItems: 'center' },
  gain: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 9, paddingVertical: 2, borderRadius: 13, backgroundColor: paper.cream },
}));
