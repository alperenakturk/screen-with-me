import { StyleSheet, View } from 'react-native';
import { Icon } from './icon.tsx';
import { color, paper } from './theme.ts';
import { Words } from './words.tsx';

/** What is on in a room, in one line. `say` is what a screen reader hears of it. */
export function Playing({ title, say, tone }: { title: string; say: string; tone: 'print' | 'cream' | 'soft' }) {
  return (
    <View accessible accessibilityLabel={say} style={styles.row}>
      <View style={styles.mark}><Icon name="play" size={15} tint={tone === 'print' ? paper.ink : color[tone]} /></View>
      <Words kind="small" tone={tone} lines={1} style={styles.title}>{title}</Words>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  /** The drawing has a little air on its left; so it begins where the words above it do. */
  mark: { marginLeft: -3 },
  title: { flexShrink: 1, fontSize: 15, lineHeight: 20 },
});
