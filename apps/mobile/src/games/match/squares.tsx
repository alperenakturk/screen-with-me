import { StyleSheet, View } from 'react-native';
import Svg, { Rect as Box } from 'react-native-svg';
import { board } from '../look.ts';
import type { BoardShape } from '../table-layout.ts';

/** The tray and its squares in two violets. */
export function Chequer({ shape: { cols, rows, rim }, cell }: { shape: BoardShape; cell: number }) {
  return (
    <Svg width={cols * cell + 2 * rim} height={rows * cell + 2 * rim} style={StyleSheet.absoluteFill} accessible={false}>
      <Box width={cols * cell + 2 * rim} height={rows * cell + 2 * rim} rx={14} fill={board.tray} />
      {Array.from({ length: cols * rows }, (_, id) => (
        <Box key={id} x={rim + (id % cols) * cell + 1} y={rim + Math.floor(id / cols) * cell + 1} width={cell - 2} height={cell - 2} rx={5} fill={(id + Math.floor(id / cols)) % 2 ? board.dark : board.light} />
      ))}
    </Svg>
  );
}

export interface Said { id: number; label: string; style: object; can: boolean; selected?: boolean }
/** What a screen reader finds on a board: every place is a button, a double tap does what a finger would. */
export function SaidPlaces({ places, onPress }: { places: readonly Said[]; onPress(id: number): void }) {
  return places.map(({ id, label, style, can, selected }) => (
    <View
      key={id} pointerEvents="none" style={style} accessible accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !can, selected: selected === true }}
      accessibilityActions={can ? [{ name: 'activate' }] : []} onAccessibilityAction={() => onPress(id)}
    />
  ));
}
