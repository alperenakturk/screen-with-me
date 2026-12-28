import { Pressable, StyleSheet, View } from 'react-native';
import { color } from './theme.ts';
import { Words } from './words.tsx';

export interface TabsProps<Name extends string> {
  tabs: readonly { name: Name; label: string }[];
  now: Name;
  /** On a raised sheet the row is dark, on the ground of a page raised itself. */
  look: 'night' | 'raise';
  onChange(name: Name): void;
}

/** Two or three halves of one sheet beside each other; the one that shows is cream. */
export function Tabs<Name extends string>({ tabs, now, look, onChange }: TabsProps<Name>) {
  return (
    <View accessibilityRole="tablist" style={[styles.row, { backgroundColor: color[look] }]}>
      {tabs.map(({ name, label }) => (
        <Pressable key={name} accessibilityRole="tab" accessibilityState={{ selected: name === now }} onPress={() => { if (name !== now) onChange(name); }} style={({ pressed }) => [styles.tab, tabs.length > 2 ? styles.narrow : styles.half, name === now && styles.now, pressed && styles.pressed]}>
          <Words kind="bold" tone={name === now ? 'ink' : 'cream'} lines={1} max={tabs.length > 2 ? 1.1 : 1.5} style={styles.words}>{label}</Words>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', borderRadius: 26, padding: 3, marginHorizontal: 22, marginTop: 2, marginBottom: 14 },
  tab: { minHeight: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 },
  half: { flex: 1 },
  /** Three pages: each as wide as its word needs. */
  narrow: { flexGrow: 1, flexShrink: 1, flexBasis: 'auto', paddingHorizontal: 8 },
  now: { backgroundColor: color.cream },
  words: { fontSize: 16, lineHeight: 22 },
  pressed: { opacity: 0.8 },
});
