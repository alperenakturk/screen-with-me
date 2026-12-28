import type { ComponentType } from 'react';
import type { BoardState, Mark } from '@swm/shared/games/board';
import type { BackgammonState } from '@swm/shared/games/backgammon';
import type { ChessState } from '@swm/shared/games/chess';
import type { GameKind } from '@swm/shared/games/protocol';
import { counts, type ReversiState } from '@swm/shared/games/reversi';
import type { BoardPlaces, BoardShape } from '../table-layout.ts';
import { backgammonShape, lyingShape } from './backgammon.ts';
import { BackgammonBoard, Dice, hasDice, Rolled } from './backgammon-board.tsx';
import { PairBoard } from './pair-board.tsx';
import { checked, chained, mustTake, pairShape, type PairKind } from './pair.ts';
import { ChessPiece, Disc, Sign } from './pieces.tsx';
import { SingleBoard } from './single-board.tsx';
import { placeName, singleShape, type SingleKind } from './single.ts';
import { say } from './words.ts';
import { OnDark } from '../../ui/on-dark.ts';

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
  /** Its other form, for a place where it gets larger that way. */
  wide?: BoardShape;
  Board: ComponentType<BoardProps>;
  /** A side's piece on its plate. */
  Sign: ComponentType<{ side: Mark }>;
  /** A square, as it is said. */
  nameOf(square: number): string;
  /** The rules in a few lines: what wins, what a finger does, the rest. */
  how(): string[];
  /** How a finger plays it: one line, until the first move is made. */
  aim(): string;
  /** Why it ended, on the ticket. */
  end(game: BoardState): string;
  /** On a plate instead of "Your turn", "is thinking" or nothing, where there is more to say. */
  line?(game: BoardState, mine: boolean, turn: boolean, /** On a narrow plate. */ brief: boolean): string | undefined;
  /** Its own row under the board (dice), when it has something to show. */
  row?: { Row: ComponentType<Pick<BoardProps, 'game' | 'can' | 'still' | 'onMove'> & { height: number }>; shows(game: BoardState, can: boolean): boolean };
  /** On a side's plate: what it rolled. */
  Extra?: ComponentType<{ game: BoardState; side: Mark; small: boolean }>;
  /** At the right end of a side's plate, besides the wins. */
  count?(game: BoardState, side: Mark): { short: string; long: string; /** Not a score. */ small?: boolean };
}

const single = (kind: SingleKind): ComponentType<BoardProps> => function Single(props) { return <OnDark value><SingleBoard kind={kind} {...props} /></OnDark>; };

const pair = (kind: PairKind): ComponentType<BoardProps> => function Pair(props) { return <OnDark value><PairBoard kind={kind} {...props} /></OnDark>; };
const KingOf = ({ side }: { side: Mark }) => <ChessPiece kind="k" side={side} size={26} />;
const SignOf = ({ side }: { side: Mark }) => <Sign side={side} size={22} />;
const DiscOf = ({ side }: { side: Mark }) => <Disc side={side} size={24} />;

const passLine = (turn: boolean, brief: boolean) => (turn ? say(brief ? 'pass.other.brief' : 'pass.other') : say(brief ? 'pass.mine.brief' : 'pass.mine'));

export const boards: Partial<Record<GameKind, BoardGame>> = {
  dama: {
    shape: pairShape, Board: pair('dama'), Sign: DiscOf, nameOf: (s) => placeName(8, 8, s), how: () => [say('how.dama.1'), say('aim.pair'), say('how.dama.2'), say('how.dama.3')], aim: () => say('aim.pair'),
    end: (g) => say(g.winner === 'draw' ? 'end.dama.drawn' : g.board.every((c) => c === null || c === g.winner) ? 'end.dama.taken' : 'end.dama'), line: (g, mine, turn, brief) => (!mine || !turn ? undefined : chained('dama', g) !== null ? say(brief ? 'chain.brief' : 'chain') : mustTake('dama', g) ? say(brief ? 'must.brief' : 'must') : undefined),
    count: (g, side) => { const n = g.board.filter((c) => c === side).length; return { short: say('left', { n }), long: say('left', { n }), small: true }; },
  },
  chess: {
    shape: pairShape, Board: pair('chess'), Sign: KingOf, nameOf: (s) => placeName(8, 8, s), how: () => [say('how.chess.1'), say('aim.pair'), say('how.chess.2'), say('how.chess.3')], aim: () => say('aim.pair'),
    end: (g) => say(`end.${(g as ChessState).end ?? 'mate'}`), line: (g, mine, turn, brief) => (!turn || checked('chess', g) === null ? undefined : say(!mine ? 'check.other' : brief ? 'check.brief' : 'check')),
  },
  xox: { shape: singleShape.xox, Board: single('xox'), Sign: SignOf, nameOf: (s) => placeName(3, 3, s), how: () => [say('how.xox.1'), say('aim.xox'), say('how.xox.2')], aim: () => say('aim.xox'), end: (g) => say(g.winner === 'draw' ? 'end.drawn' : 'end.line') },
  four: { shape: singleShape.four, Board: single('four'), Sign: DiscOf, nameOf: (s) => say('column.said', { n: (s % 7) + 1 }), how: () => [say('how.four.1'), say('aim.four'), say('how.four.2')], aim: () => say('aim.four'), end: (g) => say(g.winner === 'draw' ? 'end.drawn' : 'end.four') },
  backgammon: {
    shape: backgammonShape, wide: lyingShape, Extra: Rolled, Board: BackgammonBoard, Sign: DiscOf, nameOf: (s) => say('point', { n: s + 1 }), how: () => [say('how.backgammon.1'), say('aim.backgammon'), say('how.backgammon.2'), say('how.backgammon.3')], aim: () => say('aim.backgammon'),
    end: () => say('end.backgammon'), row: { Row: Dice, shows: hasDice },
    line: (g, mine, turn, brief) => { const { passed } = g as BackgammonState; return passed === null || g.winner !== null || !mine ? undefined : passLine(turn, brief); },
  },
  reversi: {
    shape: singleShape.reversi, Board: single('reversi'), Sign: DiscOf, nameOf: (s) => placeName(8, 8, s), how: () => [say('how.reversi.1'), say('aim.reversi'), say('how.reversi.2')], aim: () => say('aim.reversi'),
    end: (g) => { const n = counts(g.board as ReversiState['board']); return say('end.discs', { x: Math.max(n.X, n.O), o: Math.min(n.X, n.O) }); },
    line: (g, mine, turn, brief) => (g.last === undefined || g.winner !== null || g.board[g.last] !== g.turn || !mine ? undefined : passLine(turn, brief)),
    count: (g, side) => { const n = counts(g.board as ReversiState['board'])[side]; return { short: String(n), long: say('discs', { n }) }; },
  },
};
