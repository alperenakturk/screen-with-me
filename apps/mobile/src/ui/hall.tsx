import type { Avatar } from '@swm/shared/protocol';
import { memo, useEffect, useMemo } from 'react';
import { Image, View } from 'react-native';
import Animated, { cancelAnimation, Easing, FadeInDown, FadeOut, LayoutAnimationConfig, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, ClipPath, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { t } from '../texts/index.ts';
import { figureTop, hallOf, more, seated, type Hall as Places, type Row } from './hall.ts';
import { figures } from './pictures.ts';
import { Stub } from './stub.tsx';
import { color, sheet, stage } from './theme.ts';
import { useWorn } from './use-worn.ts';
import { Words } from './words.tsx';

/** The curtains open once, when the app is opened; who comes back from a room finds them open. */
let seen = false;
const OPEN_MS = 1300;
/** The night train goes by, and after a while the next one. */
const [TRAIN_MS, TRAIN_REST_MS] = [15_000, 20_000];

export interface Guest { name: string; avatar: Avatar | null }

/** The film on the screen: an evening sky, hills before it. All numbers are of the picked drawing, 296 x 167. */
const Film = memo(function Film({ w, h }: { w: number; h: number }) {
  useWorn();
  return (
    <Svg width={w} height={h} viewBox="0 0 296 167" accessible={false}>
      <Defs>
        <LinearGradient id="film-sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={stage.high} /><Stop offset="0.38" stopColor={stage.middle} /><Stop offset="0.62" stopColor={stage.low} /><Stop offset="0.8" stopColor={stage.sun} />
        </LinearGradient>
        <RadialGradient id="film-sun" cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor="#fffbe9" /><Stop offset="0.5" stopColor={stage.sun} /><Stop offset="1" stopColor={stage.sun} stopOpacity="0" />
        </RadialGradient>
        {/* A real screen is a little curved: its upper and its lower edge bend outwards. */}
        <ClipPath id="film-shape"><Path d="M0 3Q148 -3 296 3V164Q148 170 0 164z" /></ClipPath>
      </Defs>
      <G clipPath="url(#film-shape)">
        <Rect width={296} height={167} fill="url(#film-sky)" />
        <Circle cx={189} cy={114} r={46} fill="url(#film-sun)" />
        <Circle cx={189} cy={114} r={19} fill="#fffbe9" />
        <Path d="M0 116l38-26 30 20 44-36 40 34 28-16 46 30 34-22 36 24v80H0z" fill={stage.far} />
        <Path d="M0 136l54-20 48 18 62-22 58 24 74-18v90H0z" fill={stage.hill} />
        <Path d="M0 146q150-14 296 2v40H0z" fill={stage.field} />
      </G>
    </Svg>
  );
});

const TRAIN_W = 212;
/** It goes by on its rails from left to right, its light ahead of it. Where things may not move it stands there as drawn; under another page it waits. */
function Train({ w, awake }: { w: number; awake: boolean }) {
  const still = useReducedMotion();
  const scale = w / 296;
  const way = useSharedValue(still ? 45 : -TRAIN_W);
  useEffect(() => {
    if (!awake) return cancelAnimation(way);
    way.value = still ? 45 : withDelay(seen ? 1500 : OPEN_MS, withRepeat(withSequence(withTiming(-TRAIN_W, { duration: 0 }), withTiming(310, { duration: TRAIN_MS, easing: Easing.linear }), withDelay(TRAIN_REST_MS, withTiming(310, { duration: 0 }))), -1));
  }, [awake, still, way]);
  const place = useAnimatedStyle(() => ({ transform: [{ translateX: way.value * scale }] }));
  return (
    <>
      <View style={[styles.layer, { top: 145 * scale, width: w, height: 1.6 * scale, backgroundColor: stage.train }]} />
    <Animated.View style={[styles.layer, { top: 129 * scale }, place]}>
      <Svg width={TRAIN_W * scale} height={20 * scale} viewBox={`0 0 ${TRAIN_W} 20`} accessible={false}>
        <Defs><LinearGradient id="train-light" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={stage.lamp} stopOpacity="0.8" /><Stop offset="1" stopColor={stage.lamp} stopOpacity="0" /></LinearGradient></Defs>
        <Path d="M150 8L212 2V16H150z" fill="url(#train-light)" />
        {[0, 53].map((x) => <Rect key={x} x={x} y={0} width={50} height={16} rx={3} fill={stage.train} />)}
        <Rect x={106} y={0} width={46} height={16} rx={6} fill={stage.train} />
        {[5, 15, 25, 35, 58, 68, 78, 88, 111, 121, 131].map((x) => <Rect key={x} x={x} y={4} width={6} height={5} rx={1} fill={stage.lamp} />)}
      </Svg>
    </Animated.View>
    </>
  );
}

/** One half of the curtain. Closed it reaches the middle; opening pushes its folds together beside the screen. */
function Curtain({ side, w, h, fold, dark, half, open }: { side: 'left' | 'right'; w: number; h: number; fold: number; /** So far down it hangs in the dark under the ceiling. */ dark: number; half: number; open: SharedValue<number> }) {
  const closed = half / w;
  const push = useAnimatedStyle(() => ({ transform: [{ scaleX: closed + (1 - closed) * open.value }] }));
  const count = Math.max(3, Math.round(w / fold));
  const wide = w / count;
  return (
    <Animated.View style={[styles.layer, side === 'left' ? styles.left : styles.right, { width: w, height: h, transformOrigin: side === 'left' ? 'left' : 'right' }, push]}>
      <Svg width={w} height={h} accessible={false}>
        <Defs>
          <LinearGradient id={`fold-${side}`} x1={side === 'left' ? '0' : '1'} y1="0" x2={side === 'left' ? '1' : '0'} y2="0">
            <Stop offset="0" stopColor={stage.fold} /><Stop offset="0.55" stopColor={stage.cloth} /><Stop offset="0.85" stopColor={stage.bright} /><Stop offset="1" stopColor={stage.shadow} />
          </LinearGradient>
          <LinearGradient id={`high-${side}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={color.dim} /><Stop offset="1" stopColor={color.dim} stopOpacity="0" /></LinearGradient>
        </Defs>
        {/* Half a point over the next fold, or a hair of the wall shows between them. */}
        {Array.from({ length: count }, (_, i) => <Path key={i} d={`M${i * wide} 0h${wide + 0.5}V${h - 12 + (i % 2) * 5}q${-wide / 2} 7 ${-wide - 0.5} 0z`} fill={`url(#fold-${side})`} />)}
        <Rect width={w} height={dark} fill={`url(#high-${side})`} />
      </Svg>
    </Animated.View>
  );
}

const seat = (x: number, y: number, w: number) => `M${x} ${y + w * 1.25}V${y + w * 0.34}Q${x} ${y} ${x + w * 0.34} ${y}H${x + w * 0.66}Q${x + w} ${y} ${x + w} ${y + w * 0.34}V${y + w * 1.25}z`;
const edge = (x: number, y: number, w: number) => `M${x + 1.5} ${y + w * 0.5}V${y + w * 0.34}Q${x + 1.5} ${y + 1.5} ${x + w * 0.34} ${y + 1.5}H${x + w * 0.66}Q${x + w - 1.5} ${y + 1.5} ${x + w - 1.5} ${y + w * 0.34}V${y + w * 0.5}`;

/** A row of seats with the light of the screen on their edges. */
function Seats({ row, width, mine, strong }: { row: Row; width: number; mine?: number; strong: number }) {
  const { x, y, size } = row;
  const top = y - 2;
  return (
    <Svg width={width} height={size * 1.3} style={[styles.layer, { top }]} accessible={false}>
      <Defs><LinearGradient id={`rim-${Math.round(size)}`} x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={stage.rim} /><Stop offset="1" stopColor={stage.rimLow} stopOpacity="0" /></LinearGradient></Defs>
      {x.map((at, i) => <Path key={i} d={seat(at, 2, size)} fill={i === mine ? stage.mine : mine === undefined ? stage.back : stage.front} />)}
      {x.map((at, i) => <Path key={`e${i}`} d={edge(at, 2, size)} fill="none" stroke={`url(#rim-${Math.round(size)})`} strokeWidth={size > 50 ? 2.2 : 1.8} strokeOpacity={i === mine ? 1 : strong} />)}
    </Svg>
  );
}

/** Somebody who sits there, without a name: the words under the hall say who they are. `and`: so many share the last seat. */
function Sitting({ guest, and, size }: { guest: Guest; and: number; size: number }) {
  if (and === 0 && guest.avatar && figures[guest.avatar]) return <Image source={figures[guest.avatar]} style={{ width: size, height: size }} fadeDuration={0} />;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={[styles.letter, { width: size * 0.7, height: size * 0.7, borderRadius: size }]}><Words kind="bold" max={1} style={{ fontSize: size * 0.32, lineHeight: size * 0.44 }}>{and > 0 ? `+${and}` : [...guest.name][0]?.toUpperCase() ?? '?'}</Words></View>
    </View>
  );
}

/** The light the screen throws into the dark, behind everything; under the ceiling it is dark, so the hall has no edge there. */
const Glow = memo(function Glow({ width, height, screen }: { width: number; height: number; screen: Places['screen'] }) {
  useWorn();
  const [cx, cy] = [width / 2, screen.y + screen.h * 0.6];
  return (
    <Svg width={width} height={height} style={styles.layer} accessible={false}>
      <Defs>
        <RadialGradient id="hall-glow" cx={cx} cy={cy} rx={screen.w} ry={screen.w} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={stage.glow} stopOpacity="0.6" /><Stop offset="0.45" stopColor={stage.middle} stopOpacity="0.3" /><Stop offset="1" stopColor={stage.high} stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id="hall-ceiling" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={color.dim} /><Stop offset="1" stopColor={color.dim} stopOpacity="0" /></LinearGradient>
      </Defs>
      <Rect width={width} height={height} fill="url(#hall-glow)" />
      <Rect width={width} height={Math.max(24, screen.y)} fill="url(#hall-ceiling)" />
    </Svg>
  );
});

/** Towards the walls the curtains go dark, and so the hall has no edge on the page. Whoever sits at the side stays in the light. */
const Walls = memo(function Walls({ width, height, screen }: { width: number; height: number; screen: Places['screen'] }) {
  useWorn();
  return (
    <Svg width={width} height={height} style={styles.layer} accessible={false}>
      <Defs>
        <LinearGradient id="hall-left" x1="0" y1="0" x2="1" y2="0"><Stop offset="0" stopColor={color.dim} stopOpacity="0.92" /><Stop offset="1" stopColor={color.dim} stopOpacity="0" /></LinearGradient>
        <LinearGradient id="hall-right" x1="1" y1="0" x2="0" y2="0"><Stop offset="0" stopColor={color.dim} stopOpacity="0.92" /><Stop offset="1" stopColor={color.dim} stopOpacity="0" /></LinearGradient>
      </Defs>
      <Rect width={screen.x} height={height} fill="url(#hall-left)" />
      <Rect x={width - screen.x} width={screen.x} height={height} fill="url(#hall-right)" />
    </Svg>
  );
});

/** The backs nearest to us, and the floor going dark under them. */
const Floor = memo(function Floor({ width, height, front }: { width: number; height: number; front: Row }) {
  useWorn();
  const floor = front.y + front.size * 0.72;
  return (
    <Svg width={width} height={height} style={styles.layer} accessible={false}>
      <Defs>
        <LinearGradient id="hall-floor" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor={color.dim} stopOpacity="0" /><Stop offset="0.6" stopColor={color.dim} stopOpacity="0.86" /><Stop offset="1" stopColor={color.dim} /></LinearGradient>
      </Defs>
      {front.x.map((x, i) => <Rect key={i} x={x - 2} y={floor} width={front.size + 4} height={front.size} rx={front.size * 0.19} fill={stage.near} stroke={stage.seam} strokeWidth={1.5} />)}
      <Rect y={floor - 2} width={width} height={height - floor + 2} fill="url(#hall-floor)" />
    </Svg>
  );
});

export interface HallProps {
  width: number;
  height: number;
  /** Who is in the room now, without me. */
  guests: readonly Guest[];
  /** What is on there: it stands on the screen. */
  title: string | null;
  /** Moviemigo cannot be reached: the screen is dark. */
  off: boolean;
  /** This page is the one that is looked at. */
  awake: boolean;
}

/** The hall of the first page: my seat is the lit one in the middle, whoever is in the room sits beside it. A picture of what the words under it say, so a screen reader passes it by. */
export function Hall({ width, height, guests, title, off, awake }: HallProps) {
  const still = useReducedMotion();
  const hall = useMemo(() => hallOf(width, height), [width, height]);
  const { screen, back, front, mine } = hall;
  const open = useSharedValue(seen || still ? 1 : 0);
  useEffect(() => {
    open.value = withDelay(seen ? 0 : 250, withTiming(1, { duration: seen || still ? 0 : OPEN_MS, easing: Easing.inOut(Easing.cubic) }));
    seen = true;
  }, [open, still]);
  const places = seated(hall, guests.length);
  const over = more(hall, guests.length);
  // Nobody there: Stub keeps the seat next to mine.
  const keeper = guests.length === 0 ? front.x[mine + 1]! : null;
  const sit = (row: 'front' | 'back', at: Row) => places.map((place, i) => (place.row !== row ? null : (
    <Animated.View key={`${row}${place.seat}`} entering={FadeInDown.delay(i * 70).duration(320)} exiting={FadeOut.duration(220)} style={[styles.layer, { left: at.x[place.seat], top: figureTop(row, at) }]}>
      <Sitting guest={guests[i]!} and={i === places.length - 1 ? over : 0} size={at.size} />
    </Animated.View>
  )));
  const letters = Math.max(13, Math.min(22, screen.w * 0.058));
  return (
    <View style={{ width, height, overflow: 'hidden' }} pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Glow width={width} height={height} screen={screen} />
      <View style={[styles.layer, styles.screen, { left: screen.x, top: screen.y, width: screen.w, height: screen.h }]}>
        <Film w={screen.w} h={screen.h} />
        {off ? <View style={[styles.layer, styles.off, { width: screen.w, height: screen.h }]} /> : title === null ? <Train w={screen.w} awake={awake} /> : (
          <View style={[styles.title, { height: screen.h * 0.5 }]}>
            {screen.h >= 130 && <Words center lines={1} max={1.2} kind="smallest" style={{ color: stage.words }}>{t('home.on')}</Words>}
            <Words center lines={2} max={1.3} kind="bold" style={{ color: stage.words, fontSize: letters, lineHeight: Math.round(letters * 1.25) }}>{title}</Words>
          </View>
        )}
      </View>
      {(['left', 'right'] as const).map((side) => <Curtain key={side} side={side} w={screen.x + 1} h={front.y + front.size * 0.8} fold={front.size * 0.24} dark={screen.y + screen.h * 0.35} half={width / 2 + 1} open={open} />)}
      <Walls width={width} height={height} screen={screen} />
      <LayoutAnimationConfig skipExiting>
        {back && <Seats row={back} width={width} strong={0.55} />}
        {back && sit('back', back)}
        <Seats row={front} width={width} mine={mine} strong={0.95} />
        {sit('front', front)}
      </LayoutAnimationConfig>
      {keeper !== null && <View style={[styles.layer, { left: keeper, top: front.y - front.size * 0.08 }]}><Stub inLook pose={off ? 'sorry' : 'happy'} size={front.size} /></View>}
      <View style={[styles.layer, styles.you, { left: front.x[mine], top: front.y, width: front.size, height: front.size * 0.72 }]}>
        <Words kind="smallStrong" max={1} style={{ fontSize: Math.min(20, Math.max(13, front.size * 0.22)) }}>{t('room.you')}</Words>
      </View>
      <Floor width={width} height={height} front={front} />
    </View>
  );
}

const styles = sheet(() => ({
  layer: { position: 'absolute' },
  left: { left: 0, top: 0 },
  right: { right: 0, top: 0 },
  screen: { overflow: 'hidden' },
  off: { backgroundColor: color.dim, opacity: 0.82 },
  title: { position: 'absolute', left: 14, right: 14, top: 0, justifyContent: 'center' },
  you: { alignItems: 'center', justifyContent: 'center' },
  letter: { backgroundColor: color.face, alignItems: 'center', justifyContent: 'center' },
}));
