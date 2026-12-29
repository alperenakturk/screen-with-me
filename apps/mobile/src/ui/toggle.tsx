import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { color, worn } from './theme.ts';
import { Words } from './words.tsx';

export interface ToggleProps { title: string; body?: string; value: boolean; disabled?: boolean; onChange(on: boolean): void }

/** Something that is on or off. The whole line can be pressed; a screen reader hears one switch. */
export function Toggle({ title, body, value, disabled = false, onChange }: ToggleProps) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={title}
      {...(body ? { accessibilityHint: body } : {})}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onChange(!value)}
      style={styles.row}
    >
      <View style={styles.words}>
        <Words kind="strong">{title}</Words>
        {body && <Words kind="small" tone="soft">{body}</Words>}
      </View>
      <View pointerEvents="none" style={disabled && styles.off} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Switch value={value} disabled={disabled} trackColor={{ true: color.gold, false: color.line }} thumbColor={worn.light() ? color.raise : color.cream} ios_backgroundColor={color.line} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 56, paddingVertical: 8, flexDirection: 'row', alignItems: 'center', gap: 12 },
  words: { flex: 1 },
  off: { opacity: 0.45 },
});
