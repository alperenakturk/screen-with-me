import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import { PROMOTIONS, type PieceKind } from '@swm/shared/games/chess';
import { at } from '../../room/place.ts';
import { film as color, sheet } from '../../ui/theme.ts';
import { Words } from '../../ui/words.tsx';
import { useBack } from '../back.ts';
import { feel } from '../feel.ts';
import { board } from '../look.ts';
import { EMPTY, lift, press, slide, type Grip, type Hold } from '../touch/hold.ts';
import type { BoardProps } from './boards.tsx';
import { cameFrom, chained, checked, encode, kindAt, leftFrom, mustTake, pairMoves, pairShape, promotes, seen, squareAt, type PairKind } from './pair.ts';
import { ChessPiece, Man } from './pieces.tsx';
import { placeName } from './single.ts';
import { Chequer, SaidPlaces } from './squares.tsx';
import { say } from './words.ts';

/** How much larger a piece is under the finger, and how far above it. */
const LIFTED = 1.5;
const ABOVE = 0.45;

/** Draughts and chess: tap a piece and a square, or drag the piece. Mine always stand at the bottom. */
export function PairBoard({ kind, game, bottom, can, places, still, onMove }: BoardProps & { kind: PairKind }) {
  const { cell } = places;
  const { rim } = pairShape;
  const [held, setHeld] = useState<Hold>(EMPTY);
  const [asked, setAsked] = useState<{ from: number; to: number } | null>(null);
  /** The square my own finger has just put a piece on: it does not travel there a second time. */
  const put = useRef<number | null>(null);
  const moves = can ? pairMoves(kind, game) : new Map<number, number[]>();
  const chain = chained(kind, game);
  // In a chain there is one piece to go on with: it is in the hand already.
  const hold = !can ? EMPTY : chain !== null && held.picked === null ? { ...held, picked: chain } : held;
  const latest = useRef(hold);
  latest.current = hold;
  const grip: Grip = { moves, hit: (ids, x, y) => squareAt(ids, bottom, cell, x, y) };
  const goals = hold.picked === null ? [] : moves.get(hold.picked) ?? [];
  const duty = can && mustTake(kind, game);
  const inCheck = checked(kind, game);
  const from = useFrom(kind, game);

  const box = (square: number) => {
    const id = seen(square, bottom);
    return { position: 'absolute' as const, left: rim + (id % 8) * cell, top: rim + Math.floor(id / 8) * cell, width: cell, height: cell, alignItems: 'center' as const, justifyContent: 'center' as const };
  };
  const set = (next: Hold) => {
    if (next.over !== null && next.over !== latest.current.over) feel('tick');
    latest.current = next;
    setHeld(next);
  };
  const point = ({ nativeEvent: { pageX, pageY } }: GestureResponderEvent) => [pageX - places.board.x - rim, pageY - places.board.y - rim] as const;
  const move = (a: number, b: number, dragged: boolean) => {
    if (promotes(kind, game, a, b)) return setAsked({ from: a, to: b });
    put.current = dragged ? b : null;
    onMove(encode(a, b));
  };
  const release = () => {
    const dragged = latest.current.drag !== null;
    const { hold: next, play } = lift(latest.current);
    set(next);
    if (play) move(play.from, play.to, dragged);
  };
  const said = (square: number) => {
    if (hold.picked !== null && goals.includes(square)) { set(EMPTY); move(hold.picked, square, false); } else set({ ...EMPTY, picked: moves.has(square) ? square : null });
  };
  const piece = (square: number, size: number, ghost?: boolean): ReactNode => {
    const who = game.board[square];
    const what = kindAt(kind, game, square);
    if (!who) return null;
    return kind === 'chess' ? <ChessPiece kind={what as PieceKind} side={who} size={size} ghost={ghost} /> : <Man king={what === 'king'} side={who} size={size} ghost={ghost} />;
  };
  const size = cell * (kind === 'chess' ? 0.94 : 0.84);
  const name = (square: number) => {
    const who = game.board[square];
    const what = who ? say(kindAt(kind, game, square)) : '';
    const goal = goals.includes(square);
    return say('square', {
      place: placeName(8, 8, square),
      what: goal ? (who ? say('goal.take', { kind: what }) : say('goal')) : who ? `${say(moves.has(square) ? 'piece.can' : 'piece', { side: say(who === 'X' ? 'x' : 'o'), kind: what })}${square === hold.picked ? `, ${say('picked')}` : ''}` : say('empty'),
    });
  };

  return (
    <>
      <View
        style={at(places.board)}
        onStartShouldSetResponder={() => can && !asked}
        onMoveShouldSetResponder={() => can && !asked}
        onResponderGrant={(event) => { const [x, y] = point(event); const next = press(grip, latest.current, x, y); if (next.picked !== null) feel('tick'); set(next); }}
        onResponderMove={(event) => { const [x, y] = point(event); set(slide(grip, latest.current, x, y)); }}
        onResponderRelease={release}
        onResponderTerminate={() => set({ ...EMPTY, picked: latest.current.picked })}
        onResponderTerminationRequest={() => false}
      >
        <Chequer shape={pairShape} cell={cell} />
        {[from, game.last].map((square, i) => square != null && <View key={`l${i}`} pointerEvents="none" style={box(square)}><View style={[styles.last, { width: cell - 2, height: cell - 2 }]} /></View>)}
        {inCheck !== null && <View pointerEvents="none" style={box(inCheck)}><View style={[styles.check, { width: cell - 2, height: cell - 2 }]} /></View>}
        {hold.picked !== null && <View pointerEvents="none" style={box(hold.picked)}><View style={[styles.picked, { width: cell - 2, height: cell - 2 }]} /></View>}
        {duty && hold.picked === null && [...moves.keys()].map((square) => <View key={`d${square}`} pointerEvents="none" style={box(square)}><View style={[styles.duty, { width: cell - 4, height: cell - 4, borderRadius: cell }]} /></View>)}
        {game.board.map((who, square) => who && (
          <View key={square} pointerEvents="none" style={[box(square), hold.drag && square === hold.picked && styles.gone]}>
            <Arrived key={`${who}${square === game.last}${kindAt(kind, game, square)}`} by={square === game.last && from !== null && put.current !== square ? travelled(from, square, bottom, cell) : null} still={still}>{piece(square, size)}</Arrived>
          </View>
        ))}
        {goals.map((square) => (
          <View key={`g${square}`} pointerEvents="none" style={box(square)}>
            {game.board[square] ? <View style={[styles.take, { width: cell - 3, height: cell - 3, borderRadius: cell }]} /> : <View style={[styles.goal, { width: cell * 0.3, height: cell * 0.3, borderRadius: cell }]} />}
          </View>
        ))}
        {hold.over !== null && <View pointerEvents="none" style={box(hold.over)}><View style={[styles.over, { width: cell - 2, height: cell - 2 }]} /></View>}
        {hold.drag && hold.picked !== null && (
          <View pointerEvents="none" style={{ position: 'absolute', left: rim + hold.drag.x - (size * LIFTED) / 2, top: rim + hold.drag.y - (size * LIFTED) / 2 - cell * ABOVE }}>{piece(hold.picked, size * LIFTED)}</View>
        )}
        <SaidPlaces places={game.board.map((_, square) => ({ id: square, label: name(square), style: box(square), can: moves.has(square) || goals.includes(square), selected: square === hold.picked }))} onPress={said} />
      </View>
      {asked && (
        <Promotion
          cell={cell} place={places.board} side={game.turn}
          onPick={(what) => { setAsked(null); onMove(encode(asked.from, asked.to, what)); }} onCancel={() => setAsked(null)}
        />
      )}
    </>
  );
}

/** Where the last move began; draughts does not say it, so the board before this one is asked. */
function useFrom(kind: PairKind, game: BoardProps['game']): number | null {
  const seen = useRef({ game, from: null as number | null });
  if (String(seen.current.game.board) !== String(game.board)) seen.current = { game, from: leftFrom(seen.current.game, game) };
  return cameFrom(kind, game) ?? seen.current.from;
}

/** How far a piece came, in points on the screen. */
function travelled(from: number, to: number, bottom: BoardProps['bottom'], cell: number) {
  const [a, b] = [seen(from, bottom), seen(to, bottom)];
  return { x: ((a % 8) - (b % 8)) * cell, y: (Math.floor(a / 8) - Math.floor(b / 8)) * cell };
}

/** The piece of the last move glides from where it stood. */
function Arrived({ by, still, children }: { by: { x: number; y: number } | null; still: boolean; children: ReactNode }) {
  const [way] = useState(() => new Animated.Value(by && !still ? 1 : 0));
  useEffect(() => {
    Animated.timing(way, { toValue: 0, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [way]);
  if (!by) return children;
  return <Animated.View style={{ transform: [{ translateX: Animated.multiply(way, by.x) }, { translateY: Animated.multiply(way, by.y) }] }}>{children}</Animated.View>;
}

/** What the pawn becomes: four large pieces over the board, the way back is a tap beside them. */
function Promotion({ cell, place, side, onPick, onCancel }: { cell: number; place: BoardProps['places']['board']; side: 'X' | 'O'; onPick(what: (typeof PROMOTIONS)[number]): void; onCancel(): void }) {
  const size = Math.max(56, Math.min(cell * 1.6, 96));
  useBack(true, onCancel);
  return (
    <View style={[at(place), styles.veil]} accessibilityViewIsModal>
      {/* Beside the choice, not around it: a screen reader takes everything inside a button for one thing. */}
      <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} accessibilityRole="button" accessibilityLabel={say('promote.back')} />
      <View style={styles.choice}>
        <Words kind="bold" center>{say('promote')}</Words>
        <View style={styles.row}>
          {PROMOTIONS.map((what) => (
            <Pressable key={what} accessibilityRole="button" accessibilityLabel={say(what)} onPress={() => onPick(what)} style={({ pressed }) => [styles.one, { width: size, height: size }, pressed && styles.pressed]}>
              <ChessPiece kind={what} side={side} size={size * 0.84} />
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = sheet(() => ({
  last: { borderRadius: 5, borderWidth: 2.5, borderColor: 'rgba(255,243,214,0.85)' },
  picked: { borderRadius: 5, backgroundColor: 'rgba(255,198,90,0.5)' },
  check: { borderRadius: 5, backgroundColor: 'rgba(255,155,69,0.62)', borderWidth: 2.5, borderColor: color.cream },
  duty: { borderWidth: 2.5, borderColor: board.mark },
  goal: { backgroundColor: board.mark, borderWidth: 1.5, borderColor: board.hole },
  take: { borderWidth: 4, borderColor: board.mark },
  over: { borderRadius: 5, borderWidth: 3.5, borderColor: board.mark, backgroundColor: 'rgba(255,198,90,0.45)' },
  gone: { opacity: 0.25 },
  veil: { backgroundColor: 'rgba(8,6,26,0.72)', alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  choice: { gap: 14, padding: 16, borderRadius: 24, backgroundColor: color.raise },
  row: { flexDirection: 'row', gap: 8 },
  one: { borderRadius: 16, backgroundColor: board.light, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.7 },
}));
