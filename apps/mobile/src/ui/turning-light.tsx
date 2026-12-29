import { useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { scheduleOnRN } from 'react-native-worklets';
import Animated, { FadeIn, FadeOut, LayoutAnimationConfig, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { t } from '../texts/index.ts';
import { angleTo, BEGIN, BELOW_NAME, giveWay, litAt, PITCH, PIVOT, REAR, ROUND, SOURCE, TALL, TIP, type Beam as BeamShape, type Fan } from './fan.ts';
import { FaceRow, type FaceProps } from './face.tsx';
import { titleSize } from './fit.ts';
import { Icon } from './icon.tsx';
import { Playing } from './playing.tsx';
import { beam, color, font, paper } from './theme.ts';
import { Words } from './words.tsx';

/** A name that is not in the light, at size 1. */
export const NAME_SIZE = 21;
const SPRING = { damping: 17, stiffness: 170 } as const;
/** A second tap this soon was meant for the light, not for the door. */
const AGAIN_MS = 600;

/** The logo blown up, turned by `angle` around the middle of its triangle. Drawn once and wider than the window; only the whole is turned. */
function Beam({ beam: place, angle }: { beam: BeamShape; angle: SharedValue<number> }) {
  const { width, scale, open, x, y } = place;
  const wide = Math.ceil(width * 1.3);
  const far = SOURCE * scale + ((open - SOURCE * scale) * (wide - BEGIN * scale)) / (width - BEGIN * scale);
  const half = Math.ceil(Math.max(far, 72 * scale));
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.value}rad` }] }));
  const [begin, source, tall, rear] = [BEGIN * scale, SOURCE * scale, TALL * scale, REAR * scale];
  return (
    <Animated.View pointerEvents="none" style={[styles.beam, { top: y - half, left: x - PIVOT * scale, width: wide, height: 2 * half, transformOrigin: [PIVOT * scale, half, 0] }, turn]}>
      <Svg width={wide} height={2 * half} accessible={false}>
        <Defs>
          <LinearGradient id="light" x1={60 * scale} x2={width} y1={0} y2={0} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={beam.core} />
            <Stop offset="0.5" stopColor={beam.warm} />
            <Stop offset="1" stopColor={beam.edge} />
          </LinearGradient>
        </Defs>
        <Path d={`M${begin} ${half - source}L${wide} ${half - far}V${half + far}L${begin} ${half + source}z`} fill="url(#light)" />
        <Path d={`M${rear} ${half - tall}L${TIP * scale} ${half}L${rear} ${half + tall}z`} fill={color.mark} stroke={color.mark} strokeWidth={2 * ROUND * scale} strokeLinejoin="round" />
      </Svg>
    </Animated.View>
  );
}

/** `now`: what is on in it, for the eye and for a screen reader. */
export interface LitRoom { id: string; name: string; now: { title: string; say: string } | null }

interface RowProps { name: string; now: LitRoom['now']; lit: boolean; y: number; high: number; left: number; width: number; size: number; there: string | null; onPress(): void; onForget(): void }

/** A room's name out of the light. In the light it is only the place to tap: what is written there stands in the light itself. */
function Row({ name, now, lit, y, high, left, width, size, there, onPress, onForget }: RowProps) {
  const at = useSharedValue(y);
  const seen = useSharedValue(lit ? 0 : 1);
  useEffect(() => { at.value = withSpring(y, SPRING); }, [at, y]);
  useEffect(() => { seen.value = withTiming(lit ? 0 : 1, { duration: lit ? 90 : 220 }); }, [lit, seen]);
  const place = useAnimatedStyle(() => ({ transform: [{ translateY: at.value - high / 2 }] }));
  const words = useAnimatedStyle(() => ({ opacity: seen.value }));
  return (
    <Animated.View style={[styles.row, { left, width, height: high }, place]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[name, lit && there, now?.say].filter(Boolean).join('. ')}
        accessibilityState={{ selected: lit }}
        accessibilityActions={[{ name: 'delete', label: t('home.forget.yes') }]}
        onAccessibilityAction={onForget}
        onPress={onPress}
        onLongPress={onForget}
        style={({ pressed }) => [styles.press, pressed && !lit && styles.pressed]}
      >
        <Animated.View style={[styles.name, words]}>
          <Words tone="soft" lines={1} max={1} style={{ fontFamily: font.title, fontSize: size, lineHeight: Math.round(size * 1.3), flexShrink: 1 }}>{name}</Words>
          {now && <Icon name="play" size={Math.round(size * 0.8)} tint={color.gold} />}
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

export interface TurningLightProps {
  fan: Fan;
  /** As many as the fan holds; `lit` is the one in the light. */
  rooms: readonly LitRoom[];
  lit: number;
  left: number;
  /** How wide the words may be. */
  room: number;
  top: number;
  /** Who is in the room in the light, once we know it. */
  people: readonly Pick<FaceProps, 'name' | 'avatar'>[];
  there: string | null;
  onTurn(id: string): void;
  onEnter(id: string): void;
  onForget(id: string): void;
}

/** The first screen's light with the last rooms around it: a finger or a tap turns it to one of them. */
export function TurningLight({ fan, rooms, lit, left, room, top, people, there, onTurn, onEnter, onForget }: TurningLightProps) {
  const still = useReducedMotion();
  const { scale, x: px, y: py, aim, high } = fan;
  const goal = fan.angles[lit]!;
  // When the app opens, the light swings to the last room: it can be turned.
  const angle = useSharedValue(still ? goal : goal + (fan.angles.at(-1)! - fan.angles[0]!) * 0.6);
  const held = useSharedValue(false);
  const turned = useRef(0);
  // The finger is ahead of React: here is which room it has turned to.
  const now = useSharedValue(lit);
  useEffect(() => {
    now.value = lit;
    if (!held.value) angle.value = withSpring(goal, SPRING);
  }, [angle, goal, held, lit, now]);

  const [angles, leave] = [fan.angles, fan.leave];
  const point = (index: number) => { const to = rooms[index]; if (to) onTurn(to.id); };
  const turn = Gesture.Pan().activeOffsetY([-8, 8]).maxPointers(1)
    .onStart(() => { held.value = true; })
    .onUpdate((e) => {
      const to = angleTo({ scale, x: px, y: py }, e.x, e.y + top);
      const next = litAt(leave, now.value, to);
      if (next !== now.value) { now.value = next; scheduleOnRN(point, next); }
      angle.value = withSpring(still ? angles[next]! : giveWay(angles, next, to), SPRING);
    })
    .onFinalize(() => {
      held.value = false;
      angle.value = withSpring(angles[now.value]!, SPRING);
    });

  const face = Math.round(36 * Math.max(1, scale * 0.85));
  const inLight = rooms[lit]!;
  // Two lines at most: with something on, who is there gets one of them.
  const lineOf = inLight.now ? 2 : there === null ? 1 : Math.min(2, Math.ceil((there.length * 7.4) / room));
  const rest = Math.max(BELOW_NAME * scale, face + 18 + 20 * lineOf);
  const title = titleSize(inLight.name, room, { most: Math.round(34 * Math.max(1, scale * 0.95)), least: 15, lines: 3, high: high - rest });
  // The words ride on the light's middle.
  const ride = useAnimatedStyle(() => ({ transform: [{ translateY: py + Math.tan(angle.value) * (aim - px) - high / 2 }] }));
  const rows = fan.rows(lit);
  const press = (id: string) => {
    if (id !== inLight.id) { turned.current = Date.now(); onTurn(id); } else if (Date.now() - turned.current > AGAIN_MS) onEnter(id);
  };

  return (
    <>
      <Beam beam={fan} angle={angle} />
      <LayoutAnimationConfig skipEntering>
        <Animated.View pointerEvents="none" style={[styles.words, { left, width: room, height: high }, ride]}>
          <Animated.View key={inLight.id} entering={FadeIn.duration(200)} exiting={FadeOut.duration(90)} style={styles.inside} accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <Words max={1} style={{ color: paper.ink, fontFamily: font.title, fontSize: title, lineHeight: Math.round(title * 1.02), letterSpacing: -title / 80 }}>{inLight.name}</Words>
            {people.length > 0 && <FaceRow people={people} size={face} edge={beam.warm} />}
            {there && (
              <View>
                <Words kind="bold" tone="print" lines={inLight.now ? 1 : 2} style={styles.there}>{there}</Words>
                {inLight.now && <Playing {...inLight.now} tone="print" />}
              </View>
            )}
          </Animated.View>
        </Animated.View>
      </LayoutAnimationConfig>
      <GestureDetector gesture={turn}>
        <View style={[styles.place, { top, height: fan.bottom - top }]}>
          {rooms.map((one, i) => (
            <Row
              key={one.id}
              name={one.name}
              now={one.now}
              lit={i === lit}
              y={rows[i]! - top}
              high={i === lit ? high : PITCH * Math.max(1, scale * 0.85)}
              left={left}
              width={room}
              size={NAME_SIZE * scale}
              there={there}
              onPress={() => press(one.id)}
              onForget={() => onForget(one.id)}
            />
          ))}
        </View>
      </GestureDetector>
    </>
  );
}

const styles = StyleSheet.create({
  beam: { position: 'absolute' },
  place: { position: 'absolute', left: 0, right: 0 },
  words: { position: 'absolute', top: 0 },
  inside: { flex: 1, justifyContent: 'center', gap: 9 },
  there: { fontSize: 15, lineHeight: 20 },
  row: { position: 'absolute', top: 0 },
  name: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  press: { flex: 1, justifyContent: 'center' },
  pressed: { opacity: 0.6 },
});
