import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, Path, Rect as Box } from 'react-native-svg';
import type { BoardState, Mark } from '@swm/shared/games/board';
import { dropRow } from '@swm/shared/games/four';
import { at } from '../../room/place.ts';
import { feel } from '../feel.ts';
import { board } from '../look.ts';
import type { BoardProps } from './boards.tsx';
import { Disc, Sign } from './pieces.tsx';
import { landing, moveAt, movesOf, placeName, singleShape, turned, type SingleKind } from './single.ts';
import { say } from './words.ts';

const sideName = (kind: SingleKind, side: Mark) => say(side === 'X' ? (kind === 'xox' ? 'x.xox' : 'x') : kind === 'xox' ? 'o.xox' : 'o');

/** Tic-tac-toe, Four in a Row, reversi: press to see your piece, slide to change, lift to play, slide away to take it back. */
export function SingleBoard({ kind, game, side, can, places, still, onMove }: BoardProps & { kind: SingleKind }) {
  const { cols, rows, rim } = singleShape[kind];
  const { cell } = places;
  const [aimed, setAimed] = useState<number | null>(null);
  const pressed = can ? aimed : null;
  const latest = useRef<number | null>(null);
  const hangs = kind === 'four' ? 1 : 0;
  const moves = can ? movesOf(kind, game) : [];
  const flips = pressed !== null && side ? turned(kind, game, side, pressed) : [];
  const spot = pressed === null ? null : landing(kind, game, pressed);

  const follow = (event: GestureResponderEvent) => {
    const { pageX, pageY } = event.nativeEvent;
    const next = moveAt(kind, game, cell, pageX - places.board.x, pageY - places.board.y);
    if (next !== latest.current && next !== null) feel('tick');
    latest.current = next;
    setAimed(next);
  };
  const stop = () => { latest.current = null; setAimed(null); };
  const lift = () => {
    const move = latest.current;
    stop();
    if (move !== null && can) onMove(move);
  };
  const box = (id: number) => ({ position: 'absolute' as const, left: rim + (id % cols) * cell, top: rim + (Math.floor(id / cols) + hangs) * cell, width: cell, height: cell, alignItems: 'center' as const, justifyContent: 'center' as const });
  const size = kind === 'xox' ? cell * 0.74 : cell * 0.84;
  const Piece = kind === 'xox' ? Sign : Disc;

  return (
    <View
      style={at(places.board)}
      onStartShouldSetResponder={() => can}
      onMoveShouldSetResponder={() => can}
      onResponderGrant={follow}
      onResponderMove={follow}
      onResponderRelease={lift}
      onResponderTerminate={stop}
      onResponderTerminationRequest={() => false}
    >
      <Under kind={kind} cell={cell} />
      {kind === 'reversi' && pressed === null && moves.map((id) => <View key={`m${id}`} pointerEvents="none" style={box(id)}><View style={[styles.dot, { width: cell * 0.26, height: cell * 0.26, borderRadius: cell }]} /></View>)}
      {kind === 'four' && pressed !== null && side && (
        <View pointerEvents="none" style={{ position: 'absolute', left: rim + pressed * cell, top: 0, width: cell, height: cell + rim, alignItems: 'center', justifyContent: 'center' }}><Disc side={side} size={size} /></View>
      )}
      {game.board.map((who, id) => who && (
        <View key={id} pointerEvents="none" style={box(id)}>
          <Landed key={who} from={kind === 'four' ? -(Math.floor(id / cols) + 1) * cell : 0} still={still || (id !== game.last && kind !== 'reversi')} flip={kind === 'reversi' && id !== game.last}>
            <Piece side={flips.includes(id) && side ? side : who} size={size} ghost={flips.includes(id)} />
          </Landed>
        </View>
      ))}
      {kind === 'four' && <Holes cell={cell} />}
      {spot !== null && side && <View pointerEvents="none" style={box(spot)}><Piece side={side} size={size} ghost /></View>}
      {game.last !== undefined && game.winner === null && <View pointerEvents="none" style={[box(game.last), styles.corner]}><View style={styles.lastMark} /></View>}
      {game.line && <Line ids={game.line} cols={cols} rows={rows - hangs} cell={cell} rim={rim} hangs={hangs} />}
      <Squares kind={kind} game={game} moves={moves} cell={cell} box={box} onMove={onMove} />
    </View>
  );
}

/** For a screen reader every square (in Four in a Row every column) is a button; a double tap plays it. */
function Squares({ kind, game, moves, cell, box, onMove }: { kind: SingleKind; game: BoardState; moves: readonly number[]; cell: number; box(id: number): object; onMove(move: number): void }) {
  const { cols, rows, rim } = singleShape[kind];
  const button = (id: number, label: string, style: object) => (
    <View
      key={id} accessible accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !moves.includes(id) }}
      accessibilityActions={moves.includes(id) ? [{ name: 'activate' }] : []} onAccessibilityAction={() => onMove(id)} style={style} pointerEvents="none"
    />
  );
  if (kind === 'four') {
    return Array.from({ length: cols }, (_, c) => {
      const left = dropRow(game.board, c) + 1;
      return button(c, left ? say('column', { n: c + 1, left }) : say('column.full', { n: c + 1 }), { position: 'absolute', left: rim + c * cell, top: 0, width: cell, height: rows * cell });
    });
  }
  return game.board.map((who, id) => button(id, say('square', { place: placeName(cols, rows, id), what: who ? sideName(kind, who) : say(moves.includes(id) ? 'can' : 'empty') }), box(id)));
}

function Under({ kind, cell }: { kind: SingleKind; cell: number }) {
  const { cols, rows, rim } = singleShape[kind];
  const w = cols * cell + 2 * rim;
  const h = rows * cell + 2 * rim;
  if (kind === 'four') return <View pointerEvents="none" style={{ position: 'absolute', left: rim, right: rim, top: rim + cell, bottom: rim, backgroundColor: board.hole, borderRadius: 18 }} />;
  const gap = kind === 'xox' ? 5 : 1;
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill} accessible={false}>
      <Box width={w} height={h} rx={kind === 'xox' ? 26 : 14} fill={kind === 'xox' ? board.hole : board.tray} />
      {Array.from({ length: cols * rows }, (_, id) => (
        <Box
          key={id} x={rim + (id % cols) * cell + gap} y={rim + Math.floor(id / cols) * cell + gap} width={cell - 2 * gap} height={cell - 2 * gap} rx={kind === 'xox' ? 18 : 5}
          fill={(id + Math.floor(id / cols)) % 2 && kind !== 'xox' ? board.dark : kind === 'xox' ? board.dark : board.light}
        />
      ))}
    </Svg>
  );
}

/** The front of Four in a Row: a sheet with round holes; the discs fall behind it. */
function Holes({ cell }: { cell: number }) {
  const { cols, rows, rim } = singleShape.four;
  const w = cols * cell + 2 * rim;
  const h = (rows - 1) * cell + 2 * rim;
  const r = cell * 0.4;
  const holes = Array.from({ length: cols * (rows - 1) }, (_, id) => {
    const x = rim + ((id % cols) + 0.5) * cell;
    const y = rim + (Math.floor(id / cols) + 0.5) * cell;
    return `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
  }).join('');
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, top: cell }}>
      <Svg width={w} height={h} accessible={false}>
        <Path d={`M20 0H${w - 20}Q${w} 0 ${w} 20V${h - 20}Q${w} ${h} ${w - 20} ${h}H20Q0 ${h} 0 ${h - 20}V20Q0 0 20 0z${holes}`} fill={board.tray} fillRule="evenodd" />
      </Svg>
    </View>
  );
}

/** The line that won. */
function Line({ ids, cols, rows, cell, rim, hangs }: { ids: readonly number[]; cols: number; rows: number; cell: number; rim: number; hangs: number }) {
  const middle = (id: number) => ({ x: rim + ((id % cols) + 0.5) * cell, y: rim + (Math.floor(id / cols) + hangs + 0.5) * cell });
  const a = middle(ids[0]!);
  const b = middle(ids[ids.length - 1]!);
  return (
    <Svg pointerEvents="none" width={cols * cell + 2 * rim} height={(rows + hangs) * cell + 2 * rim} style={StyleSheet.absoluteFill} accessible={false}>
      <Path d={`M${a.x} ${a.y}L${b.x} ${b.y}`} stroke={board.hole} strokeWidth={13} strokeLinecap="round" />
      <Path d={`M${a.x} ${a.y}L${b.x} ${b.y}`} stroke={board.mark} strokeWidth={7} strokeLinecap="round" />
      {[a, b].map((p, i) => <Circle key={i} cx={p.x} cy={p.y} r={8} fill={board.mark} />)}
    </Svg>
  );
}

/** A piece comes down: it falls (`from` above its place), grows, or turns over. */
function Landed({ from, still, flip, children }: { from: number; still: boolean; flip: boolean; children: React.ReactNode }) {
  const [way] = useState(() => new Animated.Value(still ? 1 : 0));
  useEffect(() => {
    if (still) { way.setValue(1); return; }
    Animated.timing(way, { toValue: 1, duration: from ? 160 + Math.abs(from) * 0.8 : flip ? 260 : 180, easing: from ? Easing.bounce : Easing.out(Easing.back(1.6)), useNativeDriver: true }).start(() => { if (from) feel('land'); });
    // Only when it appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const transform = from ? [{ translateY: way.interpolate({ inputRange: [0, 1], outputRange: [from, 0] }) }] : flip ? [{ scaleX: way }] : [{ scale: way }];
  return <Animated.View style={{ transform }}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  dot: { backgroundColor: board.mark },
  corner: { alignItems: 'flex-end', justifyContent: 'flex-start' },
  lastMark: { width: 9, height: 9, borderRadius: 5, margin: 5, backgroundColor: board.mark, borderWidth: 1.5, borderColor: board.hole },
});
