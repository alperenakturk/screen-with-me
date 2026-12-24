import type { Mark } from '@swm/shared/games/board';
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
