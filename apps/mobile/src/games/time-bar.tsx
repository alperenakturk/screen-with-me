import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import type { Rect } from '../layout/room-layout.ts';
import { at } from '../room/place.ts';
import { color } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { feel } from './feel.ts';
import { words } from './texts/index.ts';

const say = words({
  en: { 's': '{n} s', 'seconds': '{n} seconds', 'last': '{n} seconds left' },
  tr: { 's': '{n} sn', 'seconds': '{n} saniye', 'last': '{n} saniye kaldı' },
});

const FIGURE = 62;
const BAR = 6;
const LAST = 5;

/** "2:58" where minutes are played for. */
const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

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

export interface TimeBarProps {
  /** 48 high. */
  place: Rect;
  /** Over the bar: which question or turn it is. */
  title: string;
  /** Milliseconds left, by the table's clock. */
  left(): number;
  /** `null`: nothing runs. */
  endsAt: number | null;
  total: number;
  /** "Reduce motion": the bar goes by whole seconds. */
  still: boolean;
  /** I still have to do something: the last seconds are felt and said. */
  waiting: boolean;
  /** Between two questions or turns, instead of the title and the figures: gets "5 s", gives "Next question in 5 s". */
  next?(time: string): string;
}

/** The time: a bar that gets shorter, and the seconds beside it. The last five stand larger, on cream. */
export function TimeBar({ place, title, left, endsAt, total, still, waiting, next }: TimeBarProps) {
  const width = next ? place.w : place.w - FIGURE - 12;
  const way = useRef(new Animated.Value(1)).current;
  const seconds = useSeconds(left, endsAt);
  const figures = endsAt !== null && !next;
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
        <Words kind="smallStrong" tone="soft" lines={1} max={1.3}>{next && endsAt !== null ? next(say('s', { n: seconds })) : title}</Words>
        <View style={[styles.track, { width }]} accessible={false}>
          <Animated.View style={[styles.bar, { width, transform: [{ translateX: way.interpolate({ inputRange: [0, 1], outputRange: [-width, 0] }) }] }]} />
        </View>
      </View>
      {!next && (
        <View collapsable={false} style={[styles.figure, last && styles.last]} accessible={figures} accessibilityRole="timer" accessibilityLabel={say('seconds', { n: seconds })}>
          {figures && <Words kind={last ? 'name' : 'bold'} tone={last ? 'ink' : 'cream'} center lines={1} max={1.1} style={styles.digits}>{total > 120_000 && !last ? clock(seconds) : say('s', { n: seconds })}</Words>}
        </View>
      )}
      {waiting && seconds === LAST && <Words live style={styles.said}>{say('last', { n: LAST })}</Words>}
    </View>
  );
}

/** Only the end of a time that otherwise says nothing: the seconds alone, once fewer than `from` are left. */
export function LastSeconds({ left, endsAt, from, waiting }: Pick<TimeBarProps, 'left' | 'endsAt' | 'waiting'> & { from: number }) {
  const seconds = useSeconds(left, endsAt);
  const on = endsAt !== null && seconds * 1000 <= from;
  useEffect(() => { if (on && waiting && seconds > 0 && seconds <= 3) feel('tick'); }, [on, waiting, seconds]);
  if (!on) return null;
  return (
    <View collapsable={false} style={[styles.short, waiting && styles.last]} accessible accessibilityRole="timer" accessibilityLabel={say('seconds', { n: seconds })}>
      <Words kind="smallStrong" tone={waiting ? 'ink' : 'cream'} center lines={1} max={1.1} style={styles.digits}>{say('s', { n: seconds })}</Words>
      {waiting && <Words live style={styles.said}>{say('last', { n: from / 1000 })}</Words>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  fill: { flex: 1, gap: 8 },
  track: { height: BAR, borderRadius: BAR / 2, overflow: 'hidden', backgroundColor: color.raise },
  bar: { height: BAR, borderRadius: BAR / 2, backgroundColor: color.gold },
  figure: { width: FIGURE, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  last: { backgroundColor: color.cream },
  short: { minWidth: 46, height: 24, borderRadius: 12, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: color.raise },
  digits: { fontVariant: ['tabular-nums'] },
  said: { position: 'absolute', width: 1, height: 1, opacity: 0 },
});
