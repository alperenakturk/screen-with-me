import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type GestureResponderEvent, type NativeTouchEvent } from 'react-native';
import { DRAW_COLOR_ORDER, DRAW_COLORS, DRAW_H, DRAW_SIZE_ORDER, DRAW_W } from '@swm/shared/games/draw';
import { at } from '../../room/place.ts';
import { Button } from '../../ui/button.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { feel } from '../feel.ts';
import type { DrawPlaces } from './draw-layout.ts';
import type { DrawSession } from './draw-session.ts';
import type { DrawState } from './draw-store.ts';
import { Drawing, type LiveLine } from './drawing.tsx';
import { ToolIcon } from './icons.tsx';
import { createPen, type Tool } from './pen.ts';
import { say } from './words.ts';

const WHITE = 1;
const ERASER_SIZE = 4;
/** How big each pen shows itself, by `DRAW_SIZE_ORDER`: no two alike. */
const DOTS = [3, 7, 12, 19, 27] as const;
const TICK_MS = 25;
const ASK_MS = 5000;

type Hand = Tool & { eraser: boolean };

/** Finger to paper to table. The pen lives as long as the easel stands. */
function usePen(session: DrawSession, tool: Tool) {
  const live = useRef<LiveLine>(null);
  const now = useRef(tool);
  const pen = useMemo(() => createPen({
    send: (s) => { session.mark({ t: 'stroke', s }); if (s.f) feel('land'); },
    undo: () => { session.mark({ t: 'undo' }); feel('tick'); },
    live: (points) => live.current?.show(points, now.current),
  }), [session]);
  useEffect(() => { now.current = tool; pen.use(tool); }, [pen, tool]);
  useEffect(() => {
    const timer = setInterval(() => pen.tick(Date.now()), TICK_MS);
    return () => { clearInterval(timer); pen.stop(); };
  }, [pen]);
  return { pen, live };
}

/** My drawing: the paper answers the finger, everything to choose from is in view. */
export function Easel({ session, state, places }: { session: DrawSession; state: DrawState; places: DrawPlaces }) {
  const [hand, setHand] = useState<Hand>({ kind: 'pen', color: 0, size: 1, eraser: false });
  const tool = useMemo<Tool>(() => (hand.eraser ? { kind: 'pen', color: WHITE, size: ERASER_SIZE } : { kind: hand.kind, color: hand.color, size: hand.size }), [hand]);
  const { pen, live } = usePen(session, tool);
  const finger = useRef<string | number | null>(null);
  const { paper } = places;

  const point = (t: NativeTouchEvent) => [((t.pageX - paper.x) * DRAW_W) / paper.w, ((t.pageY - paper.y) * DRAW_H) / paper.h] as const;
  /** A thumb that rests beside the paper counts for nothing. */
  const newest = (event: GestureResponderEvent) => event.nativeEvent.changedTouches[0] ?? event.nativeEvent;
  const onPaper = (t: NativeTouchEvent) => { const [x, y] = point(t); return x >= 0 && y >= 0 && x <= DRAW_W && y <= DRAW_H; };
  const mine = (event: GestureResponderEvent) => event.nativeEvent.touches.find((t) => t.identifier === finger.current);
  const lift = () => { finger.current = null; pen.up(Date.now()); };
  return (
    <>
      <Drawing place={paper} picture={state.picture} live={live} label={say('paper.mine')} />
      <View
        style={at(paper)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(event) => {
          const touch = newest(event);
          finger.current = touch.identifier;
          pen.down(...point(touch), Date.now());
        }}
        onResponderStart={(event) => { const touch = newest(event); if (touch.identifier !== finger.current && onPaper(touch)) pen.second(Date.now()); }}
        onResponderMove={(event) => { const touch = mine(event); if (touch) pen.move(...point(touch), Date.now()); }}
        onResponderEnd={(event) => { if (!mine(event)) lift(); }}
        onResponderRelease={lift}
        onResponderTerminate={() => { pen.stop(); lift(); }}
      />
      {places.tools && places.colors && <Tools place={places.tools} size={places.colors.w / places.colors.cols} hand={hand} state={state} session={session} onHand={setHand} />}
      {places.colors && <Colors place={places.colors} hand={hand} onHand={setHand} />}
    </>
  );
}

interface HandProps { hand: Hand; onHand(hand: Hand): void }

function Tools({ place, size, hand, state, session, onHand }: HandProps & { place: NonNullable<DrawPlaces['tools']>; /** As wide as a colour, so both stand in the same columns. */ size: number; state: DrawState; session: DrawSession }) {
  const [asking, setAsking] = useState(false);
  useEffect(() => {
    if (!asking) return;
    const timer = setTimeout(() => setAsking(false), ASK_MS);
    return () => clearTimeout(timer);
  }, [asking]);
  const high = Math.min(place.h, size);
  // Where only seven fit, the three pens in the middle; the thinnest and the thickest are for more room.
  const pens = place.w >= 9 * size ? DRAW_SIZE_ORDER : DRAW_SIZE_ORDER.slice(1, 4);
  const pen = hand.kind === 'pen' && !hand.eraser;

  // The table forgets a cleared drawing at once, undo does not bring it back: so this one asks.
  if (asking) {
    return (
      <View style={[at(place), styles.tools, styles.ask]}>
        <Words kind="bold" live lines={1} max={1.2} style={styles.fill}>{say('clear.ask')}</Words>
        <Button small label={say('clear.no')} look="bare" onPress={() => setAsking(false)} />
        <Button small label={say('clear.yes')} onPress={() => { setAsking(false); session.mark({ t: 'clear' }); onHand({ ...hand, eraser: false }); }} />
      </View>
    );
  }
  const act = (name: 'undo' | 'redo' | 'bin', label: string, on: boolean, press: () => void) => (
    <Pressable key={name} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !on }} disabled={!on} onPress={press} style={({ pressed }) => [styles.tool, { width: size, height: high }, pressed && styles.pressed, !on && styles.off]}>
      <ToolIcon name={name} tint={color.cream} />
    </Pressable>
  );
  return (
    <View style={[at(place), styles.tools]}>
      <View style={styles.group}>
        {pens.map((i) => {
          const on = pen && hand.size === i;
          const dot = DOTS[DRAW_SIZE_ORDER.indexOf(i)]!;
          return (
            <Pressable
              key={i} accessibilityRole="button" accessibilityLabel={say('size', { n: say(`size.${DRAW_SIZE_ORDER.indexOf(i) as 0 | 1 | 2 | 3 | 4}`) })} accessibilityState={{ selected: on }}
              onPress={() => onHand({ ...hand, kind: 'pen', size: i, eraser: false })} style={[styles.tool, { width: size, height: high }, on && styles.on]}
            >
              <View style={{ width: dot, height: dot, borderRadius: dot, backgroundColor: on ? color.ink : color.cream }} />
            </Pressable>
          );
        })}
        <Pressable
          accessibilityRole="button" accessibilityLabel={say('bucket')} accessibilityState={{ selected: hand.kind === 'fill' }}
          onPress={() => onHand({ ...hand, kind: 'fill', eraser: false })} style={[styles.tool, { width: size, height: high }, hand.kind === 'fill' && !hand.eraser && styles.on]}
        >
          <ToolIcon name="bucket" tint={hand.kind === 'fill' && !hand.eraser ? color.ink : color.cream} />
        </Pressable>
      </View>
      <View style={styles.group}>
        {act('undo', say('undo'), state.mayUndo, () => session.mark({ t: 'undo' }))}
        {act('redo', say('redo'), state.mayRedo, () => session.mark({ t: 'redo' }))}
        {act('bin', say('clear'), state.mayUndo, () => setAsking(true))}
      </View>
    </View>
  );
}

const colorName = (i: number) => say(`c${i}` as 'c0');

function Colors({ place, hand, onHand }: HandProps & { place: NonNullable<DrawPlaces['colors']> }) {
  const w = place.w / place.cols;
  const h = place.h / Math.ceil((DRAW_COLOR_ORDER.length + 1) / place.cols);
  const round = Math.min(w, h) - 12;
  const cell = { width: w, height: h };
  return (
    <View style={[at(place), styles.colors]}>
      {DRAW_COLOR_ORDER.map((i) => {
        const on = !hand.eraser && hand.color === i;
        return (
          <Pressable
            key={i} accessibilityRole="button" accessibilityLabel={say('color', { name: colorName(i) })} accessibilityState={{ selected: on }}
            onPress={() => { onHand({ ...hand, color: i, eraser: false }); feel('tick'); }} style={[styles.cell, cell]}
          >
            <View style={[styles.ring, { width: round + 9, height: round + 9 }, on && styles.ringOn]}>
              <View style={{ width: on ? round - 3 : round, height: on ? round - 3 : round, borderRadius: round, backgroundColor: DRAW_COLORS[i], borderWidth: 1.5, borderColor: color.line }} />
            </View>
          </Pressable>
        );
      })}
      <Pressable accessibilityRole="button" accessibilityLabel={say('eraser')} accessibilityState={{ selected: hand.eraser }} onPress={() => onHand({ ...hand, kind: 'pen', eraser: true })} style={[styles.cell, cell]}>
        <View style={[styles.eraser, { width: round + 9, height: round + 9 }, hand.eraser && styles.on]}><ToolIcon name="eraser" tint={hand.eraser ? color.ink : color.cream} /></View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  tools: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ask: { gap: 4, paddingLeft: 8 },
  fill: { flex: 1 },
  group: { flexDirection: 'row' },
  tool: { alignItems: 'center', justifyContent: 'center', borderRadius: 28 },
  on: { backgroundColor: color.cream },
  off: { opacity: 0.4 },
  pressed: { opacity: 0.6 },
  colors: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { alignItems: 'center', justifyContent: 'center' },
  ring: { alignItems: 'center', justifyContent: 'center', borderRadius: 40 },
  ringOn: { borderWidth: 3, borderColor: color.cream },
  eraser: { alignItems: 'center', justifyContent: 'center', borderRadius: 40, backgroundColor: color.raise },
});
