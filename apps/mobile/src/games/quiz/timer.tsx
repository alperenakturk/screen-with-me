import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import type { Rect } from '../../layout/room-layout.ts';
import { at } from '../../room/place.ts';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { feel } from '../feel.ts';
import { say } from './words.ts';

const FIGURE = 48;
const LAST = 5;

/** Whole seconds until `endsAt`; asks the table's clock four times a second. */
function useSeconds(left: () => number, endsAt: number | null): number {
  const [seconds, setSeconds] = useState(() => Math.ceil(left() / 1000));
  useEffect(() => {
    if (endsAt === null) return;
    const look = () => setSeconds(Math.ceil(left() / 1000));
    look();
    const timer = setInterval(look, 250);
    return () => clearInterval(timer);
  }, [left, endsAt]);
  return seconds;
}

export interface TimerProps {
  place: Rect;
  /** Over the beam: which question it is. */
  title: string;
  left(): number;
  /** `null`: nothing runs. */
  endsAt: number | null;
  total: number;
  still: boolean;
  /** I still have to do something: the last seconds are felt and said. */
  waiting: boolean;
  /** Between two questions: the beam alone, no figures. */
  quiet?: boolean;
}

/** The time: a beam of light that gets shorter, and the seconds in figures. The last five stand larger, on cream. */
export function Timer({ place, title, left, endsAt, total, still, waiting, quiet }: TimerProps) {
  const width = place.w - FIGURE - 12;
  const way = useRef(new Animated.Value(1)).current;
  const seconds = useSeconds(left, endsAt);
  const figures = endsAt !== null && !quiet;
  const last = figures && seconds <= LAST;
  useEffect(() => {
    if (endsAt === null) { way.setValue(0); return; }
    const rest = left();
    way.setValue(Math.min(1, rest / total));
    if (still) return;
    const run = Animated.timing(way, { toValue: 0, duration: rest, easing: Easing.linear, useNativeDriver: true });
    run.start();
    return () => run.stop();
  }, [way, left, endsAt, total, still]);
  useEffect(() => { if (still && endsAt !== null) way.setValue(Math.min(1, (seconds * 1000) / total)); }, [way, still, seconds, total, endsAt]);
  useEffect(() => { if (waiting && last && seconds > 0 && seconds <= 3) feel('tick'); }, [waiting, last, seconds]);
  return (
    <View style={[at(place), styles.row]}>
      <View style={styles.fill}>
        <Words kind="smallStrong" tone="soft" lines={1} max={1.3}>{title}</Words>
        <View style={[styles.track, { width }]} accessible={false}>
          <Animated.View style={[styles.beam, { width, transform: [{ translateX: way.interpolate({ inputRange: [0, 1], outputRange: [-width, 0] }) }] }]}><View style={styles.tip} /></Animated.View>
        </View>
      </View>
      <View style={[styles.figure, last && styles.last]} accessible={figures} accessibilityRole="timer" accessibilityLabel={say('seconds', { n: seconds })}>
        {figures && <Words kind={last ? 'title' : 'name'} tone={last ? 'ink' : 'cream'} center max={1.1}>{seconds}</Words>}
      </View>
      {waiting && seconds === LAST && <Words live style={styles.said}>{say('last', { n: LAST })}</Words>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  fill: { flex: 1, gap: 6 },
  track: { height: 12, borderRadius: 6, overflow: 'hidden', backgroundColor: color.raise },
  beam: { height: 12, borderRadius: 6, backgroundColor: color.gold, alignItems: 'flex-end' },
  tip: { width: 34, height: 12, borderRadius: 6, backgroundColor: color.cream },
  figure: { width: FIGURE, height: FIGURE, borderRadius: FIGURE / 2, alignItems: 'center', justifyContent: 'center' },
  last: { backgroundColor: color.cream },
  said: { position: 'absolute', width: 1, height: 1, opacity: 0 },
});
