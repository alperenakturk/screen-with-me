import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Path, Rect as Box } from 'react-native-svg';
import { BAR, CHECKERS, OFF, POINTS, ROLL, type BackgammonState } from '@swm/shared/games/backgammon';
import { other, type BoardState, type Mark } from '@swm/shared/games/board';
import type { Rect } from '../../layout/room-layout.ts';
import { at } from '../../room/place.ts';
import { Button } from '../../ui/button.tsx';
import { color } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { feel } from '../feel.ts';
import { board } from '../look.ts';
import { EMPTY, lift, press, slide, type Grip, type Hold } from '../touch/hold.ts';
import { backgammonShape, barOf, checkerAt, checkerMoves, own, pointAt, strip, trayOf } from './backgammon.ts';
import type { BoardProps } from './boards.tsx';
import { Disc } from './pieces.tsx';
import { SaidPlaces } from './squares.tsx';
import { say } from './words.ts';

const LIFTED = 1.35;
const count = (game: BackgammonState, point: number) => Math.abs(game.pts[point]!);

/** Backgammon on a board turned upright: tap a checker and a point, or drag the checker. */
export function BackgammonBoard({ game: state, side, bottom, can, places, onMove }: BoardProps) {
  const game = state as BackgammonState;
  const { cell } = places;
  const { rim } = backgammonShape;
  const [held, setHeld] = useState<Hold>(EMPTY);
  const moves = can ? checkerMoves(game) : new Map<number, number[]>();
  // With a checker on the bar there is nothing else to play: it is in the hand already.
  const hold = held.picked !== null && !moves.has(held.picked) ? EMPTY : held.picked === null && moves.has(BAR) ? { ...held, picked: BAR } : held;
  const latest = useRef(hold);
  latest.current = hold;
  const goals = hold.picked === null ? [] : moves.get(hold.picked) ?? [];
  const grip: Grip = { moves, hit: (ids, x, y) => pointAt(ids, bottom, cell, x, y) };
  const size = cell * 0.94;

  const set = (next: Hold) => {
    if (next.over !== null && next.over !== latest.current.over) feel('tick');
    latest.current = next;
    setHeld(next);
  };
  const point = ({ nativeEvent: { pageX, pageY } }: GestureResponderEvent) => [pageX - places.board.x - rim, pageY - places.board.y - rim] as const;
  const move = (from: number, to: number) => onMove(from * 32 + to);
  const release = () => {
    const { hold: next, play } = lift(latest.current);
    set(next);
    if (play) move(play.from, play.to);
  };
  const said = (id: number) => {
    if (hold.picked !== null && goals.includes(id)) { set(EMPTY); move(hold.picked, id); } else set({ ...EMPTY, picked: moves.has(id) ? id : null });
  };
  const areaOf = (id: number): Rect => (id === BAR ? barOf(side ?? bottom, bottom, cell) : id === OFF ? trayOf(side ?? bottom, bottom, cell) : strip(id, bottom, cell));
  const area = (id: number) => { const r = areaOf(id); return { position: 'absolute' as const, left: rim + r.x, top: rim + r.y, width: r.w, height: r.h }; };
  const spot = ({ x, y }: { x: number; y: number }, s = size) => ({ position: 'absolute' as const, left: rim + x - s / 2, top: rim + y - s / 2 });
  const where = (id: number) => (id === BAR ? say('bar') : id === OFF ? say('off') : say('point', { n: own(id, side ?? bottom) + 1 }));
  const holds = (id: number) => {
    const n = id === BAR ? game.bar[side ?? bottom] : id === OFF ? game.off[side ?? bottom] : count(game, id);
    if (id >= POINTS) return say('discs', { n });
    return n === 0 ? say('empty') : say('checkers', { n, side: say(game.pts[id]! > 0 ? 'x' : 'o') });
  };
  const label = (id: number) => `${say('square', { place: where(id), what: holds(id) })}${goals.includes(id) ? `, ${say('goal')}` : id === hold.picked ? `, ${say('picked')}` : moves.has(id) ? `, ${say('can.move')}` : ''}`;
  const top = (id: number) => (id === BAR ? barSpot(side ?? bottom, bottom, cell) : checkerAt(id, bottom, cell, count(game, id) - 1, count(game, id)));

  return (
    <View
      style={at(places.board)}
      onStartShouldSetResponder={() => can}
      onMoveShouldSetResponder={() => can}
      onResponderGrant={(event) => { const next = press(grip, latest.current, ...point(event)); if (next.picked !== null) feel('tick'); set(next); }}
      onResponderMove={(event) => set(slide(grip, latest.current, ...point(event)))}
      onResponderRelease={release}
      onResponderTerminate={() => set({ ...EMPTY, picked: latest.current.picked })}
      onResponderTerminationRequest={() => false}
    >
      <Table cell={cell} bottom={bottom} off={game.off} />
      {goals.map((id) => <View key={`g${id}`} pointerEvents="none" style={[area(id), styles.goal, id === hold.over && styles.over]} />)}
      {game.pts.map((n, id) => n !== 0 && Array.from({ length: Math.abs(n) }, (_, i) => {
        const last = i === Math.abs(n) - 1;
        return (
          <View key={`${id}-${i}`} pointerEvents="none" style={[spot(checkerAt(id, bottom, cell, i, Math.abs(n))), last && hold.drag && id === hold.picked && styles.gone]}>
            <Disc side={n > 0 ? 'X' : 'O'} size={size} />
            {last && Math.abs(n) > 5 && <View style={[StyleSheet.absoluteFill, styles.many]}><Words kind="bold" tone="ink" max={1} style={styles.number}>{Math.abs(n)}</Words></View>}
          </View>
        );
      }))}
      {([bottom, other(bottom)] as const).map((who) => game.bar[who] > 0 && (
        <View key={who} pointerEvents="none" style={spot(barSpot(who, bottom, cell))}>
          <Disc side={who} size={size} />
          {game.bar[who] > 1 && <View style={[StyleSheet.absoluteFill, styles.many]}><Words kind="bold" tone="ink" max={1} style={styles.number}>{game.bar[who]}</Words></View>}
        </View>
      ))}
      {!hold.drag && [...moves.keys()].map((id) => (hold.picked === null || id === hold.picked) && (
        <View key={`m${id}`} pointerEvents="none" style={[spot(top(id), size + 4), styles.ring, id === hold.picked && styles.picked, { width: size + 4, height: size + 4, borderRadius: size }]} />
      ))}
      {goals.filter((id) => id < POINTS).map((id) => {
        const n = game.pts[id]! * (side === 'X' ? 1 : -1) > 0 ? count(game, id) : 0;
        return <View key={`d${id}`} pointerEvents="none" style={[spot(checkerAt(id, bottom, cell, Math.min(n, 4), 1), cell * 0.4), styles.dot, { width: cell * 0.4, height: cell * 0.4, borderRadius: cell }]} />;
      })}
      {hold.drag && hold.picked !== null && <View pointerEvents="none" style={spot({ x: hold.drag.x, y: hold.drag.y - cell }, size * LIFTED)}><Disc side={side ?? bottom} size={size * LIFTED} /></View>}
      <SaidPlaces
        places={[...Array.from({ length: POINTS }, (_, id) => id), BAR, OFF].map((id) => ({ id, label: label(id), style: area(id), can: moves.has(id) || goals.includes(id), selected: id === hold.picked }))}
        onPress={said}
      />
    </View>
  );
}

const barSpot = (who: Mark, bottom: Mark, cell: number) => { const r = barOf(who, bottom, cell); return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; };

/** The board itself: lying triangles from both edges, the bar and the two trays across the middle. */
function Table({ cell, bottom, off }: { cell: number; bottom: Mark; off: BackgammonState['off'] }) {
  const { cols, rows, rim } = backgammonShape;
  const [w, h] = [cols * cell + 2 * rim, rows * cell + 2 * rim];
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} accessible={false}>
      <Box width={w} height={h} rx={16} fill={board.tray} />
      <Box x={rim} y={rim} width={cols * cell} height={6 * cell} rx={8} fill={board.hole} />
      <Box x={rim} y={rim + 7 * cell} width={cols * cell} height={6 * cell} rx={8} fill={board.hole} />
      {Array.from({ length: POINTS }, (_, id) => {
        const s = strip(id, bottom, cell);
        const [edge, tip] = s.right ? [rim + s.x + s.w, rim + s.x + 10] : [rim, rim + s.w - 10];
        return <Path key={id} d={`M${edge} ${rim + s.y + 1.5}L${tip} ${rim + s.y + s.h / 2}L${edge} ${rim + s.y + s.h - 1.5}z`} fill={id % 2 ? board.light : board.dark} />;
      })}
      {([bottom, other(bottom)] as const).map((who) => {
        const r = trayOf(who, bottom, cell);
        const step = (r.w - 14) / CHECKERS;
        return Array.from({ length: CHECKERS }, (_, i) => (
          <Box key={`${who}${i}`} x={rim + r.x + 7 + i * step} y={rim + r.y + cell * 0.2} width={Math.max(2, step - 1.6)} height={cell * 0.6} rx={1.5} fill={i < off[who] ? (who === 'X' ? board.x : board.oEdge) : board.hole} />
        ));
      })}
    </Svg>
  );
}

const PIPS: Record<number, readonly (readonly [number, number])[]> = {
  1: [[12, 12]], 2: [[7, 7], [17, 17]], 3: [[7, 7], [12, 12], [17, 17]], 4: [[7, 7], [17, 7], [7, 17], [17, 17]], 5: [[7, 7], [17, 7], [12, 12], [7, 17], [17, 17]], 6: [[7, 6.5], [17, 6.5], [7, 12], [17, 12], [7, 17.5], [17, 17.5]],
};

/** One die; it tumbles once when it is thrown. */
function Die({ value, used, size, still }: { value: number; used: boolean; size: number; still: boolean }) {
  const [way] = useState(() => new Animated.Value(still ? 1 : 0));
  useEffect(() => { Animated.timing(way, { toValue: 1, duration: 420, easing: Easing.out(Easing.back(1.4)), useNativeDriver: true }).start(); }, [way]);
  return (
    <Animated.View style={{ opacity: used ? 0.35 : 1, transform: [{ rotate: way.interpolate({ inputRange: [0, 1], outputRange: ['-200deg', '0deg'] }) }, { scale: way }] }}>
      <Svg width={size} height={size} viewBox="0 0 24 24" accessible={false}>
        <Box x={1} y={1} width={22} height={22} rx={5.5} fill={color.cream} />
        {PIPS[value]!.map(([x, y]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={2.2} fill={color.ink} />)}
      </Svg>
    </Animated.View>
  );
}

/** The row under the board: the button that rolls, then the dice, used ones pale. */
export function Dice({ game: state, can, still, height, onMove }: Pick<BoardProps, 'can' | 'still' | 'onMove'> & { game: BoardState; height: number }) {
  const game = state as BackgammonState;
  if (can && game.dice.length === 0) return <Button small label={say('roll')} onPress={() => onMove(ROLL)} style={styles.roll} />;
  const [a = 0, b = 0] = game.rolled;
  const left = [...game.dice];
  const dice = (a === b ? [a, a, a, a] : [a, b]).map((value) => {
    const i = left.indexOf(value);
    if (i >= 0) left.splice(i, 1);
    return { value, used: i < 0 };
  });
  return (
    <View style={styles.dice} accessible accessibilityLabel={say('rolled', { a, b })} accessibilityLiveRegion="polite">
      {dice.map(({ value, used }, i) => <Die key={`${game.turn}${a}${b}${i}`} value={value} used={used} size={Math.min(height - 6, 48)} still={still} />)}
    </View>
  );
}
/** There is something to roll or to see. */
export const hasDice = (game: BoardState, can: boolean): boolean => can || (game as BackgammonState).dice.length > 0;

const styles = StyleSheet.create({
  goal: { borderRadius: 8, borderWidth: 2, borderColor: board.mark },
  over: { backgroundColor: 'rgba(255,198,90,0.35)' },
  dot: { backgroundColor: board.mark, borderWidth: 1.5, borderColor: board.hole },
  ring: { borderWidth: 2.5, borderColor: board.mark },
  picked: { borderWidth: 4 },
  gone: { opacity: 0.25 },
  many: { alignItems: 'center', justifyContent: 'center' },
  number: { fontSize: 13, lineHeight: 18, minWidth: 20, textAlign: 'center', backgroundColor: color.cream, borderRadius: 9, overflow: 'hidden' },
  roll: { minWidth: 220 },
  dice: { flexDirection: 'row', gap: 12, alignItems: 'center' },
});
