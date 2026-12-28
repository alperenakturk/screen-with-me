import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { DOCK_GAP } from '../layout/room-layout.ts';
import { Icon, type IconName } from '../ui/icon.tsx';
import { color } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';
import { usePress, type MicPress, type Press } from './use-press.ts';

export interface DockItem {
  /** Where the drawing changes while the button stays the same one. */
  id?: string;
  icon: IconName;
  /** Under the drawing: one short word, in every language. */
  word: string;
  /** What a screen reader says, where the word alone is not enough. */
  say?: string;
  /** How many wait there; nothing is shown for 0. */
  count?: number;
  /** The one thing to do right now: it takes the colour of the light. */
  wanted?: boolean;
  /** I am heard through it: a ring in the colour of the light. */
  open?: boolean;
  disabled?: boolean;
  onPress(): void;
}

/** The microphone in this row. With push to talk (`hold`) a finger rests on it. */
export interface DockMic extends Omit<DockItem, 'onPress'> { hold: boolean; onMic: MicPress }

/**
 * The phone's buttons, all the same size, in the same place whatever else is on. A new one takes its share of the row (five
 * fit on the smallest phone); more than five belong into the sheets behind them.
 */
export function Dock({ items, width, height, button }: { items: readonly (DockItem | DockMic)[]; width: number; height: number; button: number }) {
  const { fontScale } = useWindowDimensions();
  // A low window, or a column beside a Short: drawings only, as many as have room (`roomLayout` shares the row between them and the faces).
  const tall = height > width;
  const low = tall || height <= button;
  const gap = low ? 6 : DOCK_GAP;
  const shown = low ? items.slice(0, Math.floor(((tall ? height : width) + gap) / (button + gap))) : items;
  // The longest word decides for all of them, so no button looks louder than its neighbour.
  const long = Math.max(...items.map(({ word }) => word.length));
  const letter = Math.min(15, Math.floor(((width - gap * (items.length - 1)) / items.length - 8) / (long * 0.58 * Math.min(1.5, fontScale))));
  return (
    <View style={[styles.row, tall && styles.tall, { gap }]}>
      {shown.map((item) => ('onMic' in item ? <Held key={item.id ?? item.icon} item={item} low={low} letter={letter} /> : <Tile key={item.id ?? item.icon} item={item} low={low} letter={letter} press={{ onPress: item.onPress }} />))}
    </View>
  );
}

function Held({ item, low, letter }: { item: DockMic; low: boolean; letter: number }) {
  // Under the finger it is the light itself: whoever holds it knows that they are heard.
  return <Tile item={item.hold && item.open ? { ...item, wanted: true, open: false } : item} low={low} letter={letter} press={usePress(item.hold, item.onMic)} />;
}

function Tile({ item: { icon, word, say, count = 0, wanted, open, disabled }, low, letter, press }: { item: Omit<DockItem, 'onPress'>; low: boolean; letter: number; press: Press }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={say ?? word}
      accessibilityState={{ disabled: disabled === true }}
      disabled={disabled}
      {...press}
      style={({ pressed }) => [styles.tile, low && styles.low, wanted && styles.wanted, open && styles.open, pressed && styles.pressed, disabled && styles.off]}
    >
      <View>
        <Icon name={icon} size={24} tint={wanted ? color.ink : open ? color.gold : color.cream} />
        {count > 0 && <View style={styles.count}><Words kind="smallest" tone="ink" max={1} style={styles.number}>{count > 99 ? '99' : String(count)}</Words></View>}
      </View>
      {!low && <Words kind="smallStrong" tone={wanted ? 'ink' : 'cream'} lines={1} max={1.5} style={{ fontSize: letter, lineHeight: 19 }}>{word}</Words>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row' },
  tall: { flexDirection: 'column' },
  // The rim is always there, or the gold one of a camera that is on would make its button wider than the others.
  tile: { flex: 1, borderWidth: 2, borderColor: color.raise, borderRadius: 20, backgroundColor: color.raise, alignItems: 'center', justifyContent: 'center', gap: 3 },
  low: { borderRadius: 24 },
  wanted: { backgroundColor: color.gold, borderColor: color.gold },
  open: { borderColor: color.gold },
  count: { position: 'absolute', left: 17, top: -5, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: color.gold, alignItems: 'center', justifyContent: 'center' },
  number: { fontSize: 13, lineHeight: 17 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.96 }] },
  off: { opacity: 0.45 },
});
