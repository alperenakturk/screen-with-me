import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import type { Rect } from '../../../layout/room-layout.ts';
import { at } from '../../../room/place.ts';
import { sheet } from '../../../ui/theme.ts';
import { feel } from '../../feel.ts';
import { Can } from './art.tsx';
import { spoutAt, turned, wetPot, type GardenPlaces } from './garden-layout.ts';
import { say } from './words.ts';

/** A finger that only taps still moves this much. */
const REST = 8;
const BOX = { w: 170, h: 130 };
const DROPS = [[-9, 62], [-3, 74], [4, 56], [9, 70]] as const;

const within = (r: Rect, x: number, y: number) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;

/** The window and the shelf under the finger: whoever drags has the can, and every pot below its spout drinks. */
export function Watering({ places, still, onWater, onAll, bare, children }: { places: GardenPlaces; still: boolean; onWater(pot: number): boolean; /** The can at rest was tapped. */ onAll(): void; /** Something else stands where the can would. */ bare: boolean; children: ReactNode }) {
  const { window, scale } = places;
  const [hand, setHand] = useState<{ left: boolean; over: number | null } | null>(null);
  const spot = useRef(new Animated.ValueXY()).current;
  const from = useRef<{ x: number; y: number } | null>(null);
  const over = useRef<number | null>(null);
  const size = Math.max(0.62, Math.min(1.2, scale));
  const holds = (x: number, y: number) => within(window, x, y) || within(places.can, x, y);

  const follow = ({ nativeEvent: { pageX, pageY } }: GestureResponderEvent) => {
    const { x, y } = spoutAt(places, pageX, pageY, size);
    spot.setValue({ x, y });
    const pot = wetPot(places, x, y);
    const left = turned(x, window.w);
    if (pot !== over.current) {
      over.current = pot;
      if (pot !== null && onWater(pot)) feel('land');
    }
    setHand((was) => (was && was.left === left && was.over === pot ? was : { left, over: pot }));
  };
  const drop = () => { from.current = null; over.current = null; setHand(null); };
  return (
    <View
      style={StyleSheet.absoluteFill} pointerEvents="box-none"
      onStartShouldSetResponderCapture={({ nativeEvent: { pageX, pageY } }) => { from.current = holds(pageX, pageY) ? { x: pageX, y: pageY } : null; return false; }}
      onMoveShouldSetResponderCapture={({ nativeEvent: { pageX, pageY } }) => from.current !== null && Math.hypot(pageX - from.current.x, pageY - from.current.y) > REST}
      onResponderGrant={follow} onResponderMove={follow} onResponderRelease={drop} onResponderTerminate={drop} onResponderTerminationRequest={() => false}
    >
      {children}
      {!hand && !bare && (
        <Pressable accessibilityRole="button" accessibilityLabel={say('water.all')} onPress={onAll} style={({ pressed }) => [at(places.can), styles.rest, pressed && styles.pressed]}>
          <Svg width={72} height={50} viewBox="-16 -26 168 116" accessible={false}><Can pours={false} /></Svg>
        </Pressable>
      )}
      {hand && (
        <Animated.View pointerEvents="none" style={[styles.can, { left: window.x, top: window.y, transform: [{ translateX: spot.x }, { translateY: spot.y }] }]}>
          {/* The spout is a thumb's height above the finger, or the hand would hide the water. */}
          <Svg width={2 * BOX.w * size} height={BOX.h * size} viewBox={`${-BOX.w} -62 ${2 * BOX.w} ${BOX.h}`} style={{ position: 'absolute', left: -BOX.w * size, top: (-62 - 46) * size }}>
            <G transform={hand.left ? 'scale(-1 1)' : undefined}><Can pours={hand.over !== null} /></G>
          </Svg>
          {hand.over !== null && <Rain size={size} still={still} />}
        </Animated.View>
      )}
    </View>
  );
}

function Rain({ size, still }: { size: number; still: boolean }) {
  const way = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) return;
    const run = Animated.loop(Animated.timing(way, { toValue: 1, duration: 420, easing: Easing.linear, useNativeDriver: true }));
    run.start();
    return () => run.stop();
  }, [way, still]);
  return (
    <View style={{ position: 'absolute', left: -16 * size, top: -34 * size, width: 32 * size, height: 84 * size, overflow: 'hidden' }}>
      <Animated.View style={{ transform: [{ translateY: way.interpolate({ inputRange: [0, 1], outputRange: [-17 * size, 0] }) }] }}>
        <Svg width={32 * size} height={101 * size} viewBox="-16 0 32 101">{DROPS.map(([x, h]) => <Path key={x} d={`M${x * 0.5} ${(h % 7) - 2}L${x} ${h + 24}`} stroke="#a9d8ff" strokeWidth={2.6} strokeLinecap="round" strokeDasharray="9 8" />)}</Svg>
      </Animated.View>
    </View>
  );
}

const styles = sheet(() => ({
  rest: { alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.7 },
  can: { position: 'absolute', width: 0, height: 0 },
}));
