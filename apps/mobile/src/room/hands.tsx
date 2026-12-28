import type { Member } from '@swm/shared/protocol';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';
import type { RoomSession } from '../core/room-session.ts';
import type { RoomState } from '../core/room-store.ts';
import { AGAIN_MS, GONE_MS, handOf, heldOf, untilBeat, type Held } from '@swm/shared/hand';
import { feelHand } from '../hand.ts';
import { t } from '../texts/index.ts';
import { color, sheet } from '../ui/theme.ts';

/** A hum is said again before the one before ends (modules/phone Hand.kt). */
const HUM_MS = 1000;
/** Who taps again and again is not announced every time. */
const QUIET_MS = 20_000;

export interface Hands {
  held: Held;
  /** Whose face I can hold now; `null`: nobody's. */
  other: string | null;
  hold(on: boolean): void;
  /** 0 at rest, up to 1 with a beat; the same moment on both phones. */
  beat: SharedValue<number>;
}

/** Card APP20, "Hold a hand": in a room of two. It ends with the finger, with the line, and when somebody else comes in. */
export function useHands(session: RoomSession, state: RoomState, people: readonly Member[], on: boolean, say: (words: string) => void): Hands {
  const [pressed, setPressed] = useState(false);
  const [old, setOld] = useState(0);
  const beat = useSharedValue(0);
  const told = useRef(0);
  const other = on && state.place === 'in' && state.link === 'open' ? handOf(people, state.me, (who) => state.blocked.includes(who.id)) : null;
  // The face under the finger can go away; nobody tells of the finger then.
  if (pressed && other === null) setPressed(false);
  const mine = pressed && other !== null;
  const word = state.touch?.key ?? 0;
  const theirs = word !== 0 && word !== old && other !== null;
  const held = heldOf(mine, theirs);

  useEffect(() => {
    if (!mine) return;
    session.send({ t: 'touch', on: true });
    const again = setInterval(() => session.send({ t: 'touch', on: true }), AGAIN_MS);
    return () => { clearInterval(again); session.send({ t: 'touch', on: false }); };
  }, [mine, session]);

  useEffect(() => {
    if (word === 0) return;
    const gone = setTimeout(() => setOld(word), GONE_MS);
    return () => clearTimeout(gone);
  }, [word]);

  useEffect(() => {
    if (held === 'theirs') {
      feelHand('hum');
      const hum = setInterval(() => feelHand('hum'), HUM_MS);
      return () => { clearInterval(hum); feelHand('still'); };
    }
    if (held !== 'both') return;
    let next: ReturnType<typeof setTimeout>;
    const wait = () => {
      next = setTimeout(() => {
        feelHand('beat');
        beat.value = withSequence(withTiming(1, { duration: 90 }), withTiming(0.2, { duration: 120 }), withTiming(0.6, { duration: 80 }), withTiming(0, { duration: 420 }));
        wait();
      }, untilBeat(Date.now() + session.facts().offset));
    };
    wait();
    return () => { clearTimeout(next); feelHand('still'); beat.value = withTiming(0, { duration: 200 }); };
  }, [held, session, beat]);

  const name = people.find((m) => m.id === other)?.name;
  useEffect(() => {
    if (held !== 'theirs' || !name || Date.now() - told.current < QUIET_MS) return;
    told.current = Date.now();
    say(t('hand.felt', { name }));
  }, [held, name, say]);

  return { held, other, hold: useCallback((next: boolean) => setPressed(next), []), beat };
}

/** A face as the light sees it: its middle and how wide it is. */
export interface Spot { x: number; y: number; size: number }

/** So far my light and theirs reach: a little over each other when both hold. */
const HALF = 0.72;
const ALONE = 0.4;

function Ring({ spot, on, beat }: { spot: Spot; on: boolean; beat: SharedValue<number> }) {
  const still = useReducedMotion();
  const seen = useSharedValue(0);
  useEffect(() => { seen.value = withTiming(on ? 1 : 0, { duration: on ? 260 : 160 }); }, [on, seen]);
  const style = useAnimatedStyle(() => ({ opacity: seen.value * (0.7 + 0.3 * beat.value), transform: [{ scale: still ? 1 : 1 + 0.1 * beat.value }] }));
  const wide = Math.round(spot.size * 1.12);
  return <Animated.View style={[styles.ring, { left: spot.x - wide / 2, top: spot.y - wide / 2, width: wide, height: wide, borderRadius: wide / 2, borderWidth: Math.max(3, Math.round(spot.size * 0.05)) }, style]} />;
}

/** The light between two faces: it goes from whoever holds towards the other, and is whole when both do. */
export function HandLight({ me, them, hands: { held, beat } }: { me: Spot; them: Spot; hands: Hands }) {
  const still = useReducedMotion();
  const [mine, theirs] = [held === 'mine' || held === 'both', held === 'theirs' || held === 'both'];
  const from = useSharedValue(0);
  const to = useSharedValue(0);
  useEffect(() => {
    const go = (on: boolean) => withTiming(on ? (held === 'both' ? HALF : ALONE) : 0, { duration: still ? 0 : on ? 420 : 180 });
    from.value = go(mine);
    to.value = go(theirs);
  }, [held, mine, theirs, still, from, to]);
  const [dx, dy] = [them.x - me.x, them.y - me.y];
  const far = Math.hypot(dx, dy);
  // It starts at the edge of each face, never on it.
  const long = Math.max(0, far - (me.size + them.size) / 2 - 4);
  const high = Math.max(12, Math.round(Math.min(me.size, them.size) * 0.2));
  const whole = useAnimatedStyle(() => ({ transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }, { scaleY: still ? 1 : 1 + 0.6 * beat.value }] }));
  // At rest not only pushed aside but unseen: a phone that turns or unfolds draws the new width a moment before the new place.
  const left = useAnimatedStyle(() => ({ opacity: from.value > 0 ? 1 : 0, transform: [{ translateX: -long * (1 - from.value) }] }));
  const right = useAnimatedStyle(() => ({ opacity: to.value > 0 ? 1 : 0, transform: [{ translateX: long * (1 - to.value) }] }));
  const end = { borderRadius: high / 2 };
  const core = <View style={[styles.core, { top: high * 0.3, bottom: high * 0.3, borderRadius: high / 2 }]} />;
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[styles.band, { left: (me.x + them.x) / 2 - long / 2, top: (me.y + them.y) / 2 - high / 2, width: long, height: high }, whole]}>
        <Animated.View style={[styles.half, end, left]}>{core}</Animated.View>
        <Animated.View style={[styles.half, end, right]}>{core}</Animated.View>
      </Animated.View>
      <Ring spot={them} on={mine} beat={beat} />
      <Ring spot={me} on={theirs} beat={beat} />
    </View>
  );
}

const styles = sheet(() => ({
  band: { position: 'absolute', overflow: 'hidden' },
  half: { ...StyleSheet.absoluteFill, backgroundColor: color.gold },
  /** Brighter in the middle, as a light is. */
  core: { position: 'absolute', left: 6, right: 6, backgroundColor: color.cream },
  ring: { position: 'absolute', borderColor: color.gold },
}));
