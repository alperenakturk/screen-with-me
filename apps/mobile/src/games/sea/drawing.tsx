import { memo, useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Path, Rect as Box, Text } from 'react-native-svg';
import type { SeaSideView } from '@swm/shared/games/sea';
import { film as color, font, sheet } from '../../ui/theme.ts';
import { board } from '../look.ts';
import { PLAIN_RIM, RIM } from './sea-layout.ts';
import type { Ship } from './sea-store.ts';
import { useWorn } from '../../ui/use-worn.ts';

const SIDE = 10;
const COLUMNS = 'ABCDEFGHIJ';

/** A ship seen from above, its bow to the right or down. Mine is cream; one that has gone under is night with an amber edge. */
export function Hull({ cells, cell, look }: { cells: readonly number[]; cell: number; look: 'mine' | 'sunk' | 'landing' }) {
  const [first, second] = cells;
  if (first === undefined) return null;
  const down = second !== undefined && second - first === SIDE;
  const long = cells.length * cell;
  const [a, b, t, u] = [cell * 0.09, long - cell * 0.06, cell * 0.15, cell * 0.85];
  const q = cell * 0.2;
  const hull = `M${a + q} ${t}H${b - cell * 0.62}Q${b - cell * 0.16} ${t} ${b} ${cell / 2}Q${b - cell * 0.16} ${u} ${b - cell * 0.62} ${u}H${a + q}Q${a} ${u} ${a} ${u - q}V${t + q}Q${a} ${t} ${a + q} ${t}z`;
  const fill = look === 'mine' ? board.x : look === 'sunk' ? board.o : 'none';
  const edge = look === 'mine' ? board.xEdge : look === 'sunk' ? board.oEdge : board.mark;
  // Turned around the middle of its first square.
  const place = `translate(${(first % SIDE) * cell} ${Math.floor(first / SIDE) * cell})${down ? ` rotate(90 ${cell / 2} ${cell / 2})` : ''}`;
  return (
    <G transform={place}>
      <Path d={hull} fill={fill} stroke={edge} strokeWidth={Math.max(1.4, cell * 0.06)} strokeLinejoin="round" strokeDasharray={look === 'landing' ? [cell * 0.16, cell * 0.12] : undefined} />
      {look === 'mine' && cells.map((c, i) => <Circle key={c} cx={(i + 0.5) * cell} cy={cell / 2} r={cell * 0.12} fill={board.xEdge} />)}
    </G>
  );
}

const middle = (id: number, cell: number): [number, number] => [((id % SIDE) + 0.5) * cell, (Math.floor(id / SIDE) + 0.5) * cell];

/** A hit: a burst. */
function Burst({ id, cell }: { id: number; cell: number }) {
  const [x, y] = middle(id, cell);
  const points = Array.from({ length: 16 }, (_, i) => {
    const r = cell * (i % 2 ? 0.19 : 0.38);
    const turn = (i * Math.PI) / 8;
    return `${(x + r * Math.sin(turn)).toFixed(1)} ${(y - r * Math.cos(turn)).toFixed(1)}`;
  });
  return <><Path d={`M${points.join('L')}z`} fill={board.mark} stroke={color.ink} strokeWidth={Math.max(1, cell * 0.04)} strokeLinejoin="round" /><Circle cx={x} cy={y} r={cell * 0.09} fill={color.ink} /></>;
}

/** What stands on the water: shots, ships, the water known to be empty. In points of the squares, without the edge. */
export function Water({ cell, shots, ships, known, bare }: { cell: number; shots: SeaSideView['shots']; ships: readonly Ship[]; /** Squares nobody has to shoot at any more. */ known?: ReadonlySet<number>; /** The ship under my finger is drawn elsewhere. */ bare?: number }) {
  const gone = new Set(ships.flatMap((s) => (s.sunk ? s.cells : [])));
  const shot = new Set(shots.map(([id]) => id));
  const line = Math.max(1.4, cell * 0.07);
  return (
    <>
      <Box width={SIDE * cell} height={SIDE * cell} rx={cell * 0.14} fill={board.light} opacity={0.75} />
      {Array.from({ length: SIDE * SIDE }, (_, id) => {
        const seen = shot.has(id) || known?.has(id);
        return <Box key={id} x={(id % SIDE) * cell + 0.6} y={Math.floor(id / SIDE) * cell + 0.6} width={cell - 1.2} height={cell - 1.2} rx={cell * 0.08} fill={seen && !gone.has(id) ? board.hole : board.dark} />;
      })}
      {ships.map((s, i) => i !== bare && <Hull key={i} cells={s.cells} cell={cell} look={s.sunk ? 'sunk' : 'mine'} />)}
      {known && [...known].filter((id) => !shot.has(id)).map((id) => { const [x, y] = middle(id, cell); return <Circle key={`k${id}`} cx={x} cy={y} r={cell * 0.055} fill={board.line} />; })}
      {shots.map(([id, hit]) => {
        const [x, y] = middle(id, cell);
        const r = cell * 0.17;
        if (gone.has(id)) return <Path key={`s${id}`} d={`M${x - r} ${y - r}l${2 * r} ${2 * r}M${x + r} ${y - r}l${-2 * r} ${2 * r}`} stroke={board.mark} strokeWidth={line * 1.2} strokeLinecap="round" />;
        return hit ? <Burst key={`s${id}`} id={id} cell={cell} /> : <Circle key={`s${id}`} cx={x} cy={y} r={r} fill="none" stroke={board.line} strokeWidth={line} />;
      })}
    </>
  );
}

export interface SeaPictureProps {
  cell: number;
  /** Letters above, numbers at the left. */
  letters?: boolean;
  shots: SeaSideView['shots'];
  ships: readonly Ship[];
  known?: ReadonlySet<number>;
  bare?: number;
  /** The square somebody points at: its row and its column light up. */
  aimed?: number | null;
}

/** A whole sea with its edge. */
export const SeaPicture = memo(function SeaPicture({ cell, letters, aimed = null, ...water }: SeaPictureProps) {
  useWorn();
  const [lead, tail] = letters ? [RIM.lead, RIM.tail] : [PLAIN_RIM, PLAIN_RIM];
  const side = SIDE * cell + lead + tail;
  const [col, row] = aimed === null ? [-1, -1] : [aimed % SIDE, Math.floor(aimed / SIDE)];
  return (
    <Svg width={side} height={side} style={StyleSheet.absoluteFill} accessible={false}>
      <Box width={side} height={side} rx={letters ? 14 : 8} fill={board.tray} />
      {letters && Array.from({ length: SIDE }, (_, i) => (
        <G key={i}>
          <Text x={lead + (i + 0.5) * cell} y={12} textAnchor="middle" fontFamily={font.bold} fontSize={11} fill={i === col ? color.gold : color.soft}>{COLUMNS[i]}</Text>
          <Text x={lead / 2 + 0.5} y={lead + (i + 0.5) * cell + 4} textAnchor="middle" fontFamily={font.bold} fontSize={11} fill={i === row ? color.gold : color.soft}>{i + 1}</Text>
        </G>
      ))}
      <G transform={`translate(${lead} ${lead})`}>
        <Water cell={cell} {...water} />
        {aimed !== null && <Aim id={aimed} cell={cell} bands />}
      </G>
    </Svg>
  );
});

function Aim({ id, cell, bands }: { id: number; cell: number; bands?: boolean }) {
  const x = (id % SIDE) * cell;
  const y = Math.floor(id / SIDE) * cell;
  return (
    <>
      {bands && <><Box x={x} width={cell} height={SIDE * cell} fill={color.cream} opacity={0.16} /><Box y={y} width={SIDE * cell} height={cell} fill={color.cream} opacity={0.16} /></>}
      <Box x={x + 1.5} y={y + 1.5} width={cell - 3} height={cell - 3} rx={cell * 0.16} fill="none" stroke={color.cream} strokeWidth={Math.max(2.5, cell * 0.08)} />
    </>
  );
}

/** The squares around the one under the finger, large. */
export function Glass({ id, size, square, ...water }: { id: number; size: number; /** Side of a square in the glass. */ square: number; shots: SeaSideView['shots']; ships: readonly Ship[]; known?: ReadonlySet<number> }) {
  const from = (at: number) => (at + 0.5) * square - size / 2;
  return (
    <Svg width={size} height={size} viewBox={`${from(id % SIDE)} ${from(Math.floor(id / SIDE))} ${size} ${size}`} accessible={false}>
      <Water cell={square} {...water} />
      <Aim id={id} cell={square} />
    </Svg>
  );
}

/** Where the last shot fell: a ring runs outwards once, then a thin frame stays. */
export function Splash({ id, cell, hit, still }: { id: number; cell: number; hit: boolean; still: boolean }) {
  const [way] = useState(() => new Animated.Value(still ? 1 : 0));
  useEffect(() => {
    const run = Animated.timing(way, { toValue: 1, duration: 620, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    run.start();
    return () => run.stop();
  }, [way]);
  const at = { left: RIM.lead + (id % SIDE) * cell, top: RIM.lead + Math.floor(id / SIDE) * cell, width: cell, height: cell };
  return (
    <View pointerEvents="none" style={[styles.shot, at]}>
      <View style={[styles.last, { borderRadius: cell * 0.18 }]} />
      <Animated.View style={[styles.ring, { borderRadius: cell, borderColor: hit ? color.gold : color.cream, opacity: way.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 0.7, 0] }), transform: [{ scale: way.interpolate({ inputRange: [0, 1], outputRange: [0.2, hit ? 2.6 : 1.8] }) }] }]} />
    </View>
  );
}

const styles = sheet(() => ({
  shot: { position: 'absolute' },
  last: { ...StyleSheet.absoluteFill, borderWidth: 2, borderColor: color.cream },
  ring: { ...StyleSheet.absoluteFill, borderWidth: 3 },
}));
