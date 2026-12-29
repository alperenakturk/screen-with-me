import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { lineLeft, paperPath, ROUND, TOOTH, type Side } from './tear.ts';
import { color } from './theme.ts';

/** The dotted line between the halves, `y` from the top of its drawing. */
const Dots = ({ width, y }: { width: number; y: number }) => <Path d={`M26 ${y}H${width - 26}`} stroke={color.perforation} strokeWidth={2.5} strokeDasharray="3 8" strokeLinecap="round" />;

/** One half of the ticket: the paper runs on from the upper half into the lower one. `tears`: it has teeth, and its dotted line is drawn apart. */
function Half({ width: w, height: h, whole, from, lower, tears }: { width: number; height: number; whole: number; from: number; lower?: boolean; tears?: boolean }) {
  // The teeth of the lower half stand above its own upper edge.
  const over = tears && lower ? TOOTH : 0;
  return (
    <Svg width={w} height={h + (tears ? TOOTH : 0)} viewBox={`0 ${-over} ${w} ${h + (tears ? TOOTH : 0)}`} style={[styles.paper, { top: -over }]} accessible={false}>
      <Defs>
        <LinearGradient id="paper" x1={0} y1={-from} x2={w * 0.9} y2={whole - from} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={color.cream} />
          <Stop offset="0.5" stopColor={color.gold} />
          <Stop offset="1" stopColor={color.amber} />
        </LinearGradient>
      </Defs>
      <Path d={paperPath(lower ? 'lower' : 'upper', w, h, !tears)} fill="url(#paper)" />
      {!lower && !tears && <Dots width={w} y={h - 2.5} />}
    </Svg>
  );
}

/** A whole ticket as high as what stands on it, however large the phone's letters are. */
export function PaperTicket({ width, top, foot, onHigh }: { width: number; top: ReactNode; foot: ReactNode; /** How high its halves have become. */ onHigh?: ((high: { top: number; foot: number }) => void) | undefined }) {
  const [high, setHigh] = useState({ top: 0, foot: 0 });
  const measure = (part: 'top' | 'foot') => ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    const now = Math.round(layout.height);
    setHigh((before) => (before[part] === now ? before : { ...before, [part]: now }));
  };
  useEffect(() => { onHigh?.(high); }, [high, onHigh]);
  const whole = high.top + high.foot;
  const ready = high.top > 2 * ROUND && high.foot > 2 * ROUND;
  return (
    <View style={{ width, opacity: ready ? 1 : 0 }}>
      <View onLayout={measure('top')}>{ready && <Half width={width} height={high.top} whole={whole} from={0} />}{top}</View>
      {/* One point over the upper half, so no line of the dark ground shows between them. */}
      <View onLayout={measure('foot')} style={styles.foot}>{ready && <Half lower width={width} height={high.foot} whole={whole} from={high.top} />}{foot}</View>
    </View>
  );
}

const LINE = 5;
/** The dotted line of a ticket that tears, over both halves, `at` from its top: what is torn of it is gone. */
export function TearLine({ width, at, torn, from }: { width: number; at: number; torn: SharedValue<number>; from: SharedValue<Side> }) {
  const hold = useAnimatedStyle(() => { const left = lineLeft(torn.value, from.value, width); return { left: left.x, width: left.width }; });
  const still = useAnimatedStyle(() => ({ left: -lineLeft(torn.value, from.value, width).x }));
  return (
    <Animated.View pointerEvents="none" style={[styles.line, { top: at - LINE / 2 }, hold]}>
      <Animated.View style={[styles.dots, still]}><Svg width={width} height={LINE} accessible={false}><Dots width={width} y={LINE / 2} /></Svg></Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  paper: { position: 'absolute', left: 0 },
  foot: { marginTop: -1 },
  line: { position: 'absolute', height: LINE, overflow: 'hidden' },
  dots: { position: 'absolute', top: 0 },
});

interface PartProps { width: number; height: number; whole: number; tears?: boolean; children: ReactNode }
/** The paper behind the upper and the lower part; what stands on it are the children. */
export const TicketTop = ({ width, height, whole, tears, children }: PartProps) => (
  <View style={{ width, height }}><Half width={width} height={height} whole={whole} from={0} tears={tears} />{children}</View>
);
export const TicketFoot = ({ width, height, whole, tears, children }: PartProps) => (
  <View style={{ width, height }}><Half lower width={width} height={height} whole={whole} from={whole - height} tears={tears} />{children}</View>
);
