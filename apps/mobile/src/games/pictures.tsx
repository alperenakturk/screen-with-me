import type { ReactNode } from 'react';
import Svg, { Circle, G, Path, Rect as Box } from 'react-native-svg';
import type { RoomGameKind } from '@swm/shared/protocol';
import { paper } from '../ui/theme.ts';
import { board } from './look.ts';
import { ChessDrawing } from './match/pieces.tsx';
import type { Pick } from './desk.ts';
import type { SoloGame } from './solo/solo.ts';
import { Water } from './sea/drawing.tsx';
import { ticketPath } from './solo/frames/frames-layout.ts';
import { CoinDrawing, StandDrawing } from './solo/snack/stands.tsx';
import { PotShape } from './solo/garden/art.tsx';

const W = 160;
const H = 104;
const disc = (x: number, y: number, r: number, cream: boolean, key?: string) => (
  <G key={key ?? `${x} ${y}`}>
    <Circle cx={x} cy={y} r={r} fill={cream ? board.x : board.o} stroke={cream ? board.xEdge : board.oEdge} strokeWidth={r * 0.13} />
    {!cream && <Circle cx={x} cy={y} r={r * 0.5} fill="none" stroke={board.oEdge} strokeWidth={r * 0.16} />}
  </G>
);
const squares = (cols: number, rows: number, side: number, x0 = 0, y0 = 0) =>
  Array.from({ length: cols * rows }, (_, i) => { const c = i % cols; const r = Math.floor(i / cols); return <Box key={i} x={x0 + c * side} y={y0 + r * side} width={side} height={side} fill={(c + r) % 2 ? board.dark : board.light} />; });

/** A square of the word games: in place, in the word, not in it. */
const tile = (x: number, y: number, mark: '+' | '~' | '-', key: number) => (
  <G key={key}>
    <Box x={x} y={y} width={25} height={25} rx={6} fill={mark === '+' ? paper.gold : mark === '~' ? board.hole : board.dark} stroke={mark === '~' ? paper.amber : 'none'} strokeWidth={3} />
    {mark === '+' && <Path d={`M${x + 7} ${y + 13}l4 4 7.5-8.5`} fill="none" stroke={paper.ink} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />}
    {mark === '~' && <Circle cx={x + 12.5} cy={y + 12.5} r={3.6} fill={paper.amber} />}
  </G>
);

/** A close look at each game: a corner of its board, two or three pieces in the middle of something. */
const PICTURES: Record<Pick | SoloGame, () => ReactNode> = {
  xox: () => (
    <>
      {[0, 1, 2].flatMap((c) => [0, 1].map((r) => <Box key={`${c}${r}`} x={11 + c * 48} y={8 + r * 48} width={42} height={42} rx={10} fill={board.dark} />))}
      <G fill="none" strokeLinecap="round" strokeWidth={8}>
        <Path d="M24 21l16 16M40 21L24 37M120 69l16 16M136 69l-16 16" stroke={board.x} />
        <Circle cx={80} cy={29} r={9.5} stroke={board.oEdge} /><Circle cx={80} cy={77} r={9.5} stroke={board.oEdge} />
      </G>
    </>
  ),
  four: () => (
    <>
      {Array.from({ length: 15 }, (_, i) => { const [x, y] = [20 + (i % 5) * 30, 22 + Math.floor(i / 5) * 30]; const who = '.....' + '..XO.' + '.XOXO'; const c = who[i]; return c === '.' ? <Circle key={i} cx={x} cy={y} r={11.5} fill={board.hole} /> : disc(x, y, 11.5, c === 'X', String(i)); })}
    </>
  ),
  reversi: () => <>{squares(4, 3, 40)}{disc(60, 30, 15, true)}{disc(100, 30, 15, false)}{disc(60, 70, 15, false)}{disc(100, 70, 15, true)}{disc(20, 70, 15, true)}<Circle cx={140} cy={30} r={5} fill={board.mark} /></>,
  dama: () => <>{squares(4, 3, 40)}{disc(20, 24, 15, false)}{disc(100, 24, 15, false)}{disc(60, 66, 15, true)}{disc(140, 66, 16, true)}<Path d="M131 72l-2-11 5.4 4.2L140 58l5.6 7.2L151 61l-2 11z" fill={board.xInk} /></>,
  chess: () => <>{squares(3, 2, 56, -4, -4)}<G transform="translate(48 0) scale(1.62)"><ChessDrawing kind="n" side="X" /></G><G transform="translate(104 34) scale(1.35)"><ChessDrawing kind="q" side="O" /></G><G transform="translate(-4 42) scale(1.2)"><ChessDrawing kind="p" side="O" /></G></>,
  backgammon: () => (
    <>
      {[0, 1, 2, 3].map((r) => <Path key={r} d={`M0 ${r * 26}L74 ${r * 26 + 13}L0 ${r * 26 + 26}z`} fill={r % 2 ? board.light : board.dark} />)}
      {disc(14, 13, 11, false)}{disc(38, 13, 11, false)}{disc(14, 65, 11, true)}{disc(38, 65, 11, true)}{disc(62, 65, 11, true)}
      <G transform="translate(88 18) rotate(-10 16 16)"><Box width={34} height={34} rx={8} fill={paper.cream} />{[[9, 9], [25, 9], [17, 17], [9, 25], [25, 25]].map(([x, y]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={3.2} fill={paper.ink} />)}</G>
      <G transform="translate(112 54) rotate(14 16 16)"><Box width={34} height={34} rx={8} fill={paper.cream} />{[[9, 9], [25, 25]].map(([x, y]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={3.2} fill={paper.ink} />)}</G>
    </>
  ),
  draw: () => (
    <>
      <G transform="rotate(-4 70 52)"><Box x={18} y={12} width={108} height={82} rx={6} fill={'#ffffff'} />
        <G fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth={5}>
          <Path d="M40 78V52h38v26z" stroke="#2f6fdb" /><Path d="M34 54l25-22 25 22" stroke="#e2483d" /><Circle cx={104} cy={30} r={8} stroke="#f0a92b" />
        </G>
      </G>
      <G transform="translate(104 34) rotate(38)"><Path d="M0 0h13v44H0z" fill={paper.gold} /><Path d="M0 44h13L6.5 58z" fill={paper.cream} /><Path d="M4.4 53.4h4.2L6.5 58z" fill={paper.ink} /><Box y={-9} width={13} height={9} rx={3} fill={paper.amber} /></G>
    </>
  ),
  duel: () => (
    <>
      {([['+', 'W'], ['-', ''], ['~', 'R'], ['-', ''], ['+', 'D']] as const).map(([mark], i) => tile(10 + i * 28.5, 12, mark, i))}
      {([['+', 'W'], ['+', 'O'], ['+', 'R'], ['~', 'D'], ['-', '']] as const).map(([mark], i) => tile(10 + i * 28.5, 40, mark, i + 5))}
      {[0, 1, 2, 3, 4].map((i) => <Box key={i} x={11 + i * 28.5} y={69} width={24} height={24} rx={6} fill="none" stroke={board.line} strokeWidth={2} />)}
      <Path d={`M19 76l3.6 10 3.4-8 3.4 8 3.6-10`} transform="translate(-3 0)" fill="none" stroke={board.x} strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  // Two tickets of guesses, the next one lies dark below them.
  word: () => (
    <>
      {['-~--+', '+-~-+'].map((marks, r) => (
        <G key={marks} transform={`translate(8 ${8 + r * 33})`}>
          <Path d={ticketPath(146, 29, 20, 7)} fill={paper.cream} /><Path d="M20 7v15" stroke={paper.perforation} strokeWidth={1.6} strokeDasharray="2 3" />
          {[...marks].map((mark, i) => mark === '-' ? <Path key={i} d={`M${33.5 + i * 23.5} 11l7 7m0-7l-7 7`} stroke="#a3947c" strokeWidth={2.4} strokeLinecap="round" /> : <Box key={i} x={27 + i * 23.5} y={4.5} width={20} height={20} rx={5} fill={mark === '+' ? paper.gold : 'none'} stroke={mark === '~' ? '#c2560f' : 'none'} strokeWidth={2.6} />)}
        </G>
      ))}
      <G transform="translate(8 74)"><Path d={ticketPath(146, 29, 20, 7)} fill={board.dark} />{[0, 1, 2, 3, 4].map((i) => <Box key={i} x={27 + i * 23.5} y={4.5} width={20} height={20} rx={5} fill="none" stroke={board.line} strokeWidth={1.8} />)}</G>
    </>
  ),
  // Two pots on the sill at night.
  garden: () => (
    <>
      <Box width={W} height={H} fill="#20245c" /><Path d="M0 62H160V90H0Z" fill="#8a5a90" opacity={0.6} /><Path transform="translate(132 26) scale(.7)" d="M4 -20A20 20 0 1 0 19 8A16 16 0 0 1 4 -20Z" fill="#ffe9b8" />
      <Box y={88} width={W} height={16} fill="#d99a6c" />
      <PotShape transform="translate(50 92) scale(.5)" plant="sunbell" growth={1} clay="sky" /><PotShape transform="translate(108 92) scale(.5)" plant="mint" growth={0.7} clay="clay" />
    </>
  ),
  snack: () => (
    <>
      <Box width={W} height={H} fill="#5f2747" /><Box y={76} width={W} height={28} fill="#35163a" /><Box y={70} width={W} height={8} fill="#c98a5e" />
      <G transform="translate(6 20) scale(.78)"><StandDrawing id="popcorn" /></G><G transform="translate(56 20) scale(.78)"><StandDrawing id="soda" /></G><G transform="translate(104 20) scale(.78)"><StandDrawing id="nachos" /></G>
      <G transform="translate(68 79) scale(.34)"><CoinDrawing /></G>
    </>
  ),
  // The lower right of a sea: one ship sunk, one hit, two shots in the water.
  sea: () => (
    <G transform="translate(-52 -20)">
      <Water cell={36} shots={[[12, 1], [13, 1], [14, 0], [31, 1], [23, 0]]} ships={[{ cells: [12, 13], sunk: true }, { cells: [31, 32, 33, 34], sunk: false }]} />
    </G>
  ),
  quiz: () => (
    <>
      <Box x={14} y={14} width={96} height={7} rx={3.5} fill={paper.gold} /><Box x={114} y={14} width={32} height={7} rx={3.5} fill={board.dark} />
      {[0, 1, 2].map((i) => <Box key={i} x={14} y={31 + i * 23} width={132} height={18} rx={9} fill={i === 1 ? paper.cream : board.dark} />)}
      <Path d="M24 63l5 5 9-10" fill="none" stroke={paper.ink} strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" />
      {[[40, 60], [40, 44], [40, 72]].map(([x, w], i) => <Box key={i} x={i === 1 ? x! + 8 : 28} y={37.5 + i * 23} width={w} height={5} rx={2.5} fill={i === 1 ? paper.ink : board.line} />)}
    </>
  ),
};

/** `width` decides, the height follows. Not read out: the game's name stands beside it. */
export function GamePicture({ game, width }: { game: Pick | SoloGame; width: number }) {
  return (
    <Svg width={width} height={(width * H) / W} viewBox={`0 0 ${W} ${H}`} accessible={false}>
      <Box width={W} height={H} fill={board.tray} />
      {PICTURES[game]()}
    </Svg>
  );
}
/** A table says only its kind: all boards share one. */
export const pictureOf = (kind: RoomGameKind): Pick => (kind in PICTURES ? (kind as Pick) : 'chess');
