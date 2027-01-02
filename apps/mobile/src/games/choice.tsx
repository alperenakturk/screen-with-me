import { Pressable, View } from 'react-native';
import { color, sheet } from '../ui/theme.ts';
import { Words } from '../ui/words.tsx';

/** One thing that can be chosen before a game: what it is, and all it can be, one tap each. */
export function Choice<T extends string | number>({ label, options, chosen, nameOf, onChoose, over }: { label: string; /** The label stands over them: too narrow for both beside each other. */ over?: boolean; options: readonly T[]; chosen: T; nameOf(option: T): string; onChoose(option: T): void }) {
  return (
    <View style={[choices.row, over && choices.over]} accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Words kind="small" tone="soft" lines={2} max={1.2} style={!over && choices.label}>{label}</Words>
      <View style={[choices.options, over && choices.all]}>
        {options.map((option) => (
          <Pressable key={option} accessibilityRole="radio" accessibilityState={{ checked: option === chosen }} accessibilityLabel={nameOf(option)} onPress={() => onChoose(option)} style={({ pressed }) => [choices.option, option === chosen && choices.chosen, pressed && choices.pressed]}>
            <Words kind="smallStrong" tone={option === chosen ? 'ink' : 'cream'} center lines={1} max={1.2}>{nameOf(option)}</Words>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

export const choices = sheet(() => ({
  list: { gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  over: { flexDirection: 'column', alignItems: 'stretch', gap: 2 },
  all: { flex: 0 },
  label: { width: 88 },
  options: { flex: 1, flexDirection: 'row', borderRadius: 24, backgroundColor: color.raise },
  // As wide as their words ask for, the rest shared: "Medium" needs more than "Easy".
  option: { flexGrow: 1, flexShrink: 1, minWidth: 44, minHeight: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 9 },
  chosen: { backgroundColor: color.cream },
  pressed: { opacity: 0.7 },
}));
