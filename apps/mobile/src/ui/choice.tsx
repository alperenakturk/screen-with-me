import { ScrollView, StyleSheet } from 'react-native';
import { Button } from './button.tsx';

export interface ChoiceProps<T> {
  /** What all of them are about, for a screen reader. */
  label: string;
  now: T;
  choices: readonly { value: T; label: string }[];
  onChange(value: T): void;
}

/** One of a few short values, in a row that slides where it does not fit. */
export function Choice<T extends string | number>({ label, now, choices, onChange }: ChoiceProps<T>) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" style={styles.pull} contentContainerStyle={styles.row}>
      {choices.map((one) => (
        <Button key={one.value} small look={one.value === now ? 'cream' : 'outline'} label={one.label} say={`${label}: ${one.label}`} selected={one.value === now} onPress={() => { if (one.value !== now) onChange(one.value); }} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  /** To the edges of the sheet. */
  pull: { marginHorizontal: -22 },
  row: { gap: 8, paddingHorizontal: 22 },
});
