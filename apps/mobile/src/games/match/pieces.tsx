import type { Mark } from '@swm/shared/games/board';
import type { PieceKind } from '@swm/shared/games/chess';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { board } from '../look.ts';

const STAR = 'M12 6.2l1.7 3.6 3.9.5-2.9 2.7.8 3.9-3.5-1.9-3.5 1.9.8-3.9-2.9-2.7 3.9-.5z';

/** A disc: cream with a star, or night with an amber ring. Apart in brightness and in what is drawn on it. */
export function Disc({ side, size, ghost }: { side: Mark; size: number; ghost?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" opacity={ghost ? 0.5 : 1} accessible={false}>
      <Circle cx={12} cy={12} r={10.4} fill={side === 'X' ? board.x : board.o} stroke={side === 'X' ? board.xEdge : board.oEdge} strokeWidth={1.4} />
      {side === 'X' ? <Path d={STAR} fill={board.xEdge} /> : <Circle cx={12} cy={12} r={5.4} fill="none" stroke={board.oEdge} strokeWidth={1.8} />}
    </Svg>
  );
}

/** Tic-tac-toe: X or O, drawn with a thick round pen. */
export function Sign({ side, size, ghost }: { side: Mark; size: number; ghost?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" opacity={ghost ? 0.45 : 1} accessible={false}>
      <G fill="none" strokeLinecap="round" strokeWidth={4}>
        {side === 'X' ? <Path d="M6 6l12 12M18 6L6 18" stroke={board.x} /> : <Circle cx={12} cy={12} r={6.8} stroke={board.oEdge} />}
      </G>
    </Svg>
  );
}

const FOOT = 'M10.5 31h19a2 2 0 0 1 2 2v2.4h-23V33a2 2 0 0 1 2-2z';
const CROSS = 'M20 3.4v8.2M16.4 7h7.2';
/** Our own chess pieces on a field of 40: phones would show the letters of a chess font as emoji. */
const SHAPES: Record<PieceKind, { body: string; line?: string; dots?: readonly (readonly [number, number, number])[] }> = {
  p: { body: 'M20 7.2a5.6 5.6 0 0 1 3.4 10.1c.5 5.6 2 8.6 5.1 12.2h-17c3.1-3.6 4.6-6.6 5.1-12.2A5.6 5.6 0 0 1 20 7.2z', line: 'M15.4 18.4h9.2' },
  r: { body: 'M10.8 6.5h4.4v3h2.6v-3h4.4v3h2.6v-3h4.4v7.8l-3 2.6 1.2 12.6H12.6l1.2-12.6-3-2.6z', line: 'M14 17.2h12' },
  n: { body: 'M12 29.5c0-7.4 5.8-8.6 6.2-13.2-1.9 1-3.2 3.3-5.7 3.5-2.3.2-3.8-2-2.9-4.1l2.7-5.2c.8-1.6 2.3-2.7 4.1-3l.6-3.4 3.7 3.1C27 8.6 30.6 14 30.4 21c-.1 3.4-.7 5.8-1.4 8.5z', line: 'M24.6 12.6c1.7 2.4 2.5 5 2.4 8.4', dots: [[16.6, 12, 1.35]] },
  b: { body: 'M20 4a2.4 2.4 0 0 1 1.5 4.3c4.7 3.3 6.7 6.6 6.7 10.2 0 3-1.8 5.2-4 6.4l1.4 4.6H14.4l1.4-4.6c-2.2-1.2-4-3.4-4-6.4 0-3.6 2-6.9 6.7-10.2A2.4 2.4 0 0 1 20 4z', line: 'M20 13v7M16.5 16.5h7' },
  q: { body: 'M8.4 11.2l5.2 6.3 1.7-9.9L20 15.8l4.7-8.2 1.7 9.9 5.2-6.3-3.4 18.3H11.8z', line: 'M12.6 24.6h14.8', dots: [[8.4, 10, 2], [15.2, 6.6, 2], [24.8, 6.6, 2], [31.6, 10, 2]] },
  k: { body: 'M20 13.4c3.6-3.9 11.6-2.9 11.6 3.3 0 5.1-4.6 7.6-5.4 12.8H13.8c-.8-5.2-5.4-7.7-5.4-12.8 0-6.2 8-7.2 11.6-3.3z', line: CROSS },
};

/** The drawing alone, for a picture that holds more than one. */
export function ChessDrawing({ kind, side }: { kind: PieceKind; side: Mark }) {
  const { body, line, dots = [] } = SHAPES[kind];
  const [fill, edge] = side === 'X' ? [board.x, board.xInk] : [board.o, board.oEdge];
  return (
    <G stroke={edge} strokeWidth={1.7} strokeLinejoin="round" strokeLinecap="round">
      {dots.map(([x, y, r]) => kind === 'q' && <Circle key={x} cx={x} cy={y} r={r} fill={fill} />)}
      <Path d={body} fill={fill} />
      <Path d={FOOT} fill={fill} />
      {line && <Path d={line} fill="none" strokeWidth={kind === 'k' ? (side === 'X' ? 4.6 : 2.2) : 1.7} />}
      {kind === 'k' && side === 'X' && <Path d={CROSS} fill="none" stroke={fill} strokeWidth={2} />}
      {kind === 'n' && dots.map(([x, y, r]) => <Circle key={x} cx={x} cy={y} r={r} fill={edge} stroke="none" />)}
    </G>
  );
}

export const ChessPiece = ({ kind, side, size, ghost }: { kind: PieceKind; side: Mark; size: number; ghost?: boolean }) => (
  <Svg width={size} height={size} viewBox="0 0 40 40" opacity={ghost ? 0.45 : 1} accessible={false}><ChessDrawing kind={kind} side={side} /></Svg>
);

const CROWN = 'M6.6 15.6L5.6 8.4l3.6 2.8L12 6.6l2.8 4.6 3.6-2.8-1 7.2z';
/** Draughts: the disc of its side, a king with a crown. */
export function Man({ king, side, size, ghost }: { king: boolean; side: Mark; size: number; ghost?: boolean }) {
  if (!king) return <Disc side={side} size={size} ghost={ghost} />;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" opacity={ghost ? 0.5 : 1} accessible={false}>
      <Circle cx={12} cy={12} r={10.4} fill={side === 'X' ? board.x : board.o} stroke={side === 'X' ? board.xEdge : board.oEdge} strokeWidth={1.4} />
      <Path d={CROWN} fill={side === 'X' ? board.xInk : board.oEdge} />
    </Svg>
  );
}
