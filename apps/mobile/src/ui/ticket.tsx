import { useState, type ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { color } from './theme.ts';

const NOTCH = 15;
const ROUND = 22;

/** One half of the ticket: the paper runs on from the upper half into the lower one, the bite of the notch is out of both. */
function Half({ width, height, whole, from, lower }: { width: number; height: number; whole: number; from: number; lower?: boolean }) {
  const [w, h, r, n] = [width, height, ROUND, NOTCH];
  const shape = lower
    ? `M0 ${n}A${n} ${n} 0 0 0 ${n} 0H${w - n}A${n} ${n} 0 0 0 ${w} ${n}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}z`
    : `M${r} 0H${w - r}Q${w} 0 ${w} ${r}V${h - n}A${n} ${n} 0 0 0 ${w - n} ${h}H${n}A${n} ${n} 0 0 0 0 ${h - n}V${r}Q0 0 ${r} 0z`;
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} accessible={false}>
      <Defs>
        <LinearGradient id="paper" x1={0} y1={-from} x2={w * 0.9} y2={whole - from} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor={color.cream} />
          <Stop offset="0.5" stopColor={color.gold} />
          <Stop offset="1" stopColor={color.amber} />
        </LinearGradient>
      </Defs>
      <Path d={shape} fill="url(#paper)" />
      {!lower && <Path d={`M26 ${h - 2.5}H${w - 26}`} stroke={color.perforation} strokeWidth={2.5} strokeDasharray="3 8" strokeLinecap="round" />}
    </Svg>
  );
}

/** A whole ticket as high as what stands on it, however large the phone's letters are. */
export function PaperTicket({ width, top, foot }: { width: number; top: ReactNode; foot: ReactNode }) {
  const [high, setHigh] = useState({ top: 0, foot: 0 });
  const measure = (part: 'top' | 'foot') => ({ nativeEvent: { layout } }: LayoutChangeEvent) => {
    const now = Math.round(layout.height);
    setHigh((before) => (before[part] === now ? before : { ...before, [part]: now }));
  };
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

const styles = StyleSheet.create({ foot: { marginTop: -1 } });

/** The paper behind the upper and the lower part; what stands on it are the children. */
export const TicketTop = ({ width, height, whole, children }: { width: number; height: number; whole: number; children: ReactNode }) => (
  <View style={{ width, height }}><Half width={width} height={height} whole={whole} from={0} />{children}</View>
);
export const TicketFoot = ({ width, height, whole, children }: { width: number; height: number; whole: number; children: ReactNode }) => (
  <View style={{ width, height }}><Half lower width={width} height={height} whole={whole} from={whole - height} />{children}</View>
);
