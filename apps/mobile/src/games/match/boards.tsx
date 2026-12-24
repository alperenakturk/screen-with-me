import type { ComponentType } from 'react';
import type { BoardState, Mark } from '@swm/shared/games/board';
import type { GameKind } from '@swm/shared/games/protocol';
import { counts, type ReversiState } from '@swm/shared/games/reversi';
import type { BoardPlaces, BoardShape } from '../table-layout.ts';
import { Disc, Sign } from './pieces.tsx';
import { SingleBoard } from './single-board.tsx';
import { placeName, singleShape, type SingleKind } from './single.ts';
import { say } from './words.ts';

export interface BoardProps {
  game: BoardState;
  /** Whose pieces I move; `null` = I watch. */
  side: Mark | null;
  /** The side drawn at the bottom. */
  bottom: Mark;
  /** I may move now. */
  can: boolean;
  places: BoardPlaces;
  still: boolean;
  onMove(move: number): void;
}

/** What the table needs to know about one board game. */
export interface BoardGame {
  shape: BoardShape;
  Board: ComponentType<BoardProps>;
  /** A side's piece on its plate. */
  Sign: ComponentType<{ side: Mark }>;
  /** A square, as it is said. */
  nameOf(square: number): string;
  /** The rules in a few lines. */
  how(): string[];
  /** How a finger plays it: one line, until the first move is made. */
  aim(): string;
  /** Why it ended, on the ticket. */
  end(game: BoardState): string;
  /** At the right end of a side's plate, besides the wins. */
  count?(game: BoardState, side: Mark): { short: string; long: string };
}

const single = (kind: SingleKind): ComponentType<BoardProps> => function Single(props) { return <SingleBoard kind={kind} {...props} />; };

const SignOf = ({ side }: { side: Mark }) => <Sign side={side} size={22} />;
const DiscOf = ({ side }: { side: Mark }) => <Disc side={side} size={24} />;

export const boards: Partial<Record<GameKind, BoardGame>> = {
  xox: { shape: singleShape.xox, Board: single('xox'), Sign: SignOf, nameOf: (s) => placeName(3, 3, s), how: () => [say('how.xox.1'), say('how.xox.2')], aim: () => say('aim.xox'), end: (g) => say(g.winner === 'draw' ? 'end.drawn' : 'end.line') },
  four: { shape: singleShape.four, Board: single('four'), Sign: DiscOf, nameOf: (s) => say('column.said', { n: (s % 7) + 1 }), how: () => [say('how.four.1'), say('how.four.2')], aim: () => say('aim.four'), end: (g) => say(g.winner === 'draw' ? 'end.drawn' : 'end.four') },
  reversi: {
    shape: singleShape.reversi, Board: single('reversi'), Sign: DiscOf, nameOf: (s) => placeName(8, 8, s), how: () => [say('how.reversi.1'), say('how.reversi.2')], aim: () => say('aim.reversi'),
    end: (g) => { const n = counts(g.board as ReversiState['board']); return say('end.discs', { x: Math.max(n.X, n.O), o: Math.min(n.X, n.O) }); },
    count: (g, side) => { const n = counts(g.board as ReversiState['board'])[side]; return { short: String(n), long: say('discs', { n }) }; },
  },
};
